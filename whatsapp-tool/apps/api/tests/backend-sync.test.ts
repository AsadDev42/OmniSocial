// Store sync tests: orders are mirrored into the store backend, and a payment
// the owner verifies is passed on so the store's own records show it as paid.
// Failures are kept on the order (never lost) and can be retried; nothing is
// ever sent twice. No network: backends are in-process fakes.

import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AppConfig } from "../src/config/env";
import { buildApp } from "../src/app";
import { createMemoryRepositories } from "../src/db/index";
import { seedOwner } from "../src/auth/auth.service";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";
import {
  FixtureStoreBackend,
  HttpStoreBackend,
  PaymentUnsupportedError,
  type BackendCreateOrderInput,
  type BackendCreateOrderResult,
  type BackendPaymentInput,
  type BackendPaymentResult,
  type FetchLike,
  type StoreBackendClient,
} from "../src/store/store.backend";
import { CatalogService } from "../src/store/catalog.service";
import { OrdersService } from "../src/store/orders.service";
import { detectConnector } from "../src/store/connectors";

function makeConfig(): AppConfig {
  return {
    port: 4000,
    nodeEnv: "test",
    isProduction: false,
    databaseUrl: "",
    redisUrl: "",
    jwtSecret: "test-secret",
    owner: { email: "owner@example.com", password: "correct horse battery" },
    whatsapp: { token: "", phoneNumberId: "", businessAccountId: "", verifyToken: "", appSecret: "", graphVersion: "v26.0" },
    store: { apiBaseUrl: "", apiKey: "", name: "Test Store", deliveryFee: 200, freeDeliveryAbove: 3000, allowPrivateHosts: false },
    ai: {
      mode: "fixture",
      apiBaseUrl: "",
      apiKey: "",
      chatModel: "fixture-chat",
      sttModel: "fixture-stt",
      ttsModel: "fixture-tts",
      ttsVoice: "fixture",
      visionModel: "fixture-vision",
      ocrModel: "fixture-ocr",
      paymentFreshnessMinutes: 1440,
      amountTolerance: 0,
    },
    hardening: {
      loginRateMax: 1000,
      loginRateWindowMs: 900000,
      webhookRateMax: 100000,
      webhookRateWindowMs: 60000,
      apiRateMax: 100000,
      apiRateWindowMs: 60000,
      jsonBodyLimit: "1mb",
      mediaMaxBytes: 26214400,
      shutdownTimeoutMs: 10000,
    },
  };
}

/** A fixture store whose order/payment calls can be made to fail or behave differently. */
class ScriptedBackend implements StoreBackendClient {
  readonly kind = "scripted";
  supportsOrders: boolean | undefined = undefined;
  createCalls: BackendCreateOrderInput[] = [];
  paymentCalls: BackendPaymentInput[] = [];
  createError: Error | null = null;
  paymentError: Error | null = null;
  backendTotal: number | undefined;
  private readonly inner = new FixtureStoreBackend();

  listProducts() {
    return this.inner.listProducts();
  }
  getProduct(id: string) {
    return this.inner.getProduct(id);
  }
  async createOrder(input: BackendCreateOrderInput): Promise<BackendCreateOrderResult> {
    this.createCalls.push(input);
    if (this.createError) throw this.createError;
    return { backendOrderId: "#CND-10001", ...(this.backendTotal !== undefined ? { backendTotal: this.backendTotal } : {}) };
  }
  async recordPayment(input: BackendPaymentInput): Promise<BackendPaymentResult> {
    this.paymentCalls.push(input);
    if (this.paymentError) throw this.paymentError;
    return {};
  }
}

async function setup(backend: StoreBackendClient = new ScriptedBackend()) {
  const config = makeConfig();
  const repos = createMemoryRepositories();
  const catalog = new CatalogService(repos.products, repos.syncLog, backend);
  await catalog.sync();
  const orders = new OrdersService(repos.orders, repos.products, backend, config);
  return { config, repos, backend, catalog, orders };
}

const WA = "923001111111";
const newOrder = (orders: OrdersService) =>
  orders.createOrder({
    waId: WA,
    customerName: "Ayesha",
    deliveryAddress: "House 9, Street 9, Lahore",
    items: [{ productId: "test-prod-alpha", quantity: 2 }],
    source: "whatsapp-flow",
  });
const events = (order: { history: Array<{ event: string }> }) => order.history.map((h) => h.event);
/** An order the owner has confirmed, i.e. one that has reached the store. */
const confirmedOrder = async (orders: OrdersService) => {
  const order = await newOrder(orders);
  return orders.transition(order.id, "confirmed");
};

describe("order mirroring", () => {
  it("sends nothing to the store until the owner confirms, then sends the tool's id as the idempotency reference", async () => {
    const { backend, orders } = await setup();
    const scripted = backend as ScriptedBackend;
    const placed = await newOrder(orders);
    expect(placed.status).toBe("pending");
    expect(placed.backendRef).toBeUndefined();
    expect(scripted.createCalls).toHaveLength(0);

    const order = await orders.transition(placed.id, "confirmed");
    expect(order.status).toBe("confirmed");
    expect(order.backendRef).toBe("#CND-10001");
    expect(order.backendError).toBeUndefined();
    expect(scripted.createCalls).toHaveLength(1);
    expect(scripted.createCalls[0]).toMatchObject({
      customerWaId: WA,
      customerName: "Ayesha",
      deliveryAddress: "House 9, Street 9, Lahore",
      items: [{ productId: "test-prod-alpha", variantSku: undefined, quantity: 2 }],
      total: 3000, // 2 x 1500, free delivery from 3000
      currency: "PKR",
      source: "whatsapp-flow",
      reference: order.id,
    });
  });

  it("keeps the order pending and says why when the store refuses it, then confirms on a retry", async () => {
    const { backend, orders } = await setup();
    const scripted = backend as ScriptedBackend;
    scripted.createError = new Error("store backend request failed: POST /orders -> HTTP 503");
    const order = await newOrder(orders);
    await expect(orders.transition(order.id, "confirmed")).rejects.toMatchObject({
      code: "store_unavailable",
      httpStatus: 502,
      message: expect.stringContaining("HTTP 503"),
    });
    const waiting = await orders.getOrder(order.id);
    expect(waiting).toMatchObject({ status: "pending" });
    expect(waiting?.backendRef).toBeUndefined();

    scripted.createError = null;
    const retried = await orders.transition(order.id, "confirmed");
    expect(retried.status).toBe("confirmed");
    expect(retried.backendRef).toBe("#CND-10001");
    expect(retried.backendError).toBeUndefined();
    // The same reference both times, so the store can recognise a retry.
    expect(scripted.createCalls.map((c) => c.reference)).toEqual([order.id, order.id]);
  });

  it("never sends a rejected order to the store", async () => {
    const { backend, orders } = await setup();
    const scripted = backend as ScriptedBackend;
    const order = await newOrder(orders);
    const rejected = await orders.transition(order.id, "cancelled", "Rejected by the owner");
    expect(rejected.status).toBe("cancelled");
    expect(scripted.createCalls).toHaveLength(0);
    // Not even a late payment can resurrect it on the store.
    await orders.markPaid(order.id);
    expect(scripted.createCalls).toHaveLength(0);
    expect(scripted.paymentCalls).toHaveLength(0);
  });

  it("warns when the store computed a different total than the tool quoted", async () => {
    const { backend, orders } = await setup();
    (backend as ScriptedBackend).backendTotal = 3500;
    const order = await confirmedOrder(orders);
    expect(order.backendRef).toBe("#CND-10001");
    expect(order.backendError).toContain("priced this order at 3500");
    expect(events(order)).toContain("backend_total_differs");

    // A matching total raises no warning.
    const clean = await setup();
    (clean.backend as ScriptedBackend).backendTotal = 3000;
    expect((await confirmedOrder(clean.orders)).backendError).toBeUndefined();
  });

  it("does nothing for read-only stores, and keeps those orders manageable in the tool", async () => {
    const { backend, orders } = await setup();
    const scripted = backend as ScriptedBackend;
    scripted.supportsOrders = false;
    const order = await confirmedOrder(orders);
    await orders.markPaid(order.id);
    expect(scripted.createCalls).toHaveLength(0);
    expect(scripted.paymentCalls).toHaveLength(0);
    expect((await orders.getOrder(order.id))?.backendError).toBeUndefined();
    // There is no admin panel to follow, so fulfilment is still done here.
    expect((await orders.transition(order.id, "shipped")).status).toBe("shipped");
  });
});

describe("orders the store manages", () => {
  it("refuses local fulfilment changes once the order lives in the store's admin panel", async () => {
    const { orders } = await setup();
    const order = await confirmedOrder(orders);
    expect(orders.managedByStore(order)).toBe(true);
    for (const to of ["shipped", "cancelled"] as const) {
      await expect(orders.transition(order.id, to)).rejects.toMatchObject({
        code: "managed_by_store",
        httpStatus: 409,
      });
    }
    expect((await orders.getOrder(order.id))?.status).toBe("confirmed");
  });

  it("does not treat a waiting order or the built-in test store as store-managed", async () => {
    const { orders } = await setup();
    expect(orders.managedByStore(await newOrder(orders))).toBe(false);

    const fixture = await setup(new FixtureStoreBackend());
    expect(fixture.orders.managedByStore(await confirmedOrder(fixture.orders))).toBe(false);
  });
});

describe("payment sync", () => {
  it("passes a verified payment to the store exactly once", async () => {
    const { backend, orders } = await setup();
    const scripted = backend as ScriptedBackend;
    const order = await confirmedOrder(orders);
    const paid = await orders.markPaid(order.id, "Payment verification abc approved");

    expect(paid.paymentStatus).toBe("paid");
    expect(scripted.paymentCalls).toHaveLength(1);
    expect(scripted.paymentCalls[0]).toMatchObject({
      backendOrderId: "#CND-10001",
      amount: 3000,
      currency: "PKR",
      reference: `wat-${order.id}`,
      method: "WhatsApp (verified by owner)",
      note: "Payment verification abc approved",
    });
    expect(Number.isNaN(Date.parse(scripted.paymentCalls[0].paidAt))).toBe(false);
    expect(events(paid)).toEqual(expect.arrayContaining(["payment:paid", "backend_payment_synced"]));

    // Marking it paid again, or retrying the sync, never sends a second payment.
    await orders.markPaid(order.id);
    await orders.syncBackend(order.id);
    expect(scripted.paymentCalls).toHaveLength(1);
  });

  it("holds a payment on a waiting order and passes it on when the owner confirms", async () => {
    const { backend, orders } = await setup();
    const scripted = backend as ScriptedBackend;
    const order = await newOrder(orders);
    const paid = await orders.markPaid(order.id, "Payment verification abc approved");
    expect(paid.paymentStatus).toBe("paid");
    expect(paid.status).toBe("pending");
    expect(scripted.createCalls).toHaveLength(0);
    expect(scripted.paymentCalls).toHaveLength(0);

    const confirmed = await orders.transition(order.id, "confirmed");
    expect(confirmed.backendRef).toBe("#CND-10001");
    expect(scripted.paymentCalls).toHaveLength(1);
    expect(scripted.paymentCalls[0]).toMatchObject({ backendOrderId: "#CND-10001", amount: 3000 });
    expect(events(confirmed)).toContain("backend_payment_synced");
  });

  it("confirms the order when its payment is approved, or keeps it pending if the store is down", async () => {
    const { backend, orders } = await setup();
    const scripted = backend as ScriptedBackend;

    const ok = await newOrder(orders);
    await orders.markPaid(ok.id);
    const confirmed = await orders.confirmAfterPayment(ok.id);
    expect(confirmed?.status).toBe("confirmed");
    expect(confirmed?.backendRef).toBe("#CND-10001");

    scripted.createError = new Error("offline");
    const stuck = await newOrder(orders);
    await orders.markPaid(stuck.id);
    const held = await orders.confirmAfterPayment(stuck.id);
    expect(held?.status).toBe("pending");
    expect(held?.paymentStatus).toBe("paid");
    expect(held?.backendError).toContain("offline");

    // Already confirmed or missing orders are left alone.
    expect((await orders.confirmAfterPayment(ok.id))?.status).toBe("confirmed");
    expect(await orders.confirmAfterPayment("missing")).toBeNull();
  });

  it("keeps the payment recorded locally and shows why the store refused it", async () => {
    const { backend, orders } = await setup();
    const scripted = backend as ScriptedBackend;
    const order = await confirmedOrder(orders);
    scripted.paymentError = new Error("the store rejected the payment: Paid 3000 but the order total is 3200");

    const paid = await orders.markPaid(order.id);
    expect(paid.paymentStatus).toBe("paid");
    expect(paid.backendError).toBe(
      "Payment not sent to the store: the store rejected the payment: Paid 3000 but the order total is 3200",
    );
    expect(events(paid)).toContain("backend_payment_failed");
    expect(events(paid)).not.toContain("backend_payment_synced");

    // Fixing the cause and retrying sends it and clears the error.
    scripted.paymentError = null;
    const retried = await orders.syncBackend(order.id);
    expect(retried.backendError).toBeUndefined();
    expect(events(retried)).toContain("backend_payment_synced");
    expect(scripted.paymentCalls).toHaveLength(2);
    expect(scripted.paymentCalls[1].reference).toBe(scripted.paymentCalls[0].reference);
  });

  it("creates the order on the store first when it was confirmed before a store was connected, then records the payment", async () => {
    const { backend, orders } = await setup();
    const scripted = backend as ScriptedBackend;
    scripted.supportsOrders = false; // confirmed while no store could take orders
    const order = await confirmedOrder(orders);
    expect(order.status).toBe("confirmed");
    expect(order.backendRef).toBeUndefined();
    expect(scripted.createCalls).toHaveLength(0);

    scripted.supportsOrders = undefined; // a store that takes orders is connected now
    const paid = await orders.markPaid(order.id);
    expect(paid.backendRef).toBe("#CND-10001");
    expect(paid.backendError).toBeUndefined();
    expect(scripted.createCalls).toHaveLength(1);
    expect(scripted.paymentCalls).toHaveLength(1);
  });

  it("does not report an error when the store has no payment endpoint", async () => {
    const { backend, orders } = await setup();
    const scripted = backend as ScriptedBackend;
    scripted.paymentError = new PaymentUnsupportedError();
    const order = await confirmedOrder(orders);
    const paid = await orders.markPaid(order.id);
    expect(paid.backendError).toBeUndefined();
    expect(events(paid)).toContain("backend_payment_unsupported");
    await orders.syncBackend(order.id);
    expect(scripted.paymentCalls).toHaveLength(1); // not retried forever
  });

  it("does not wipe a pricing warning when the payment goes through", async () => {
    const { backend, orders } = await setup();
    (backend as ScriptedBackend).backendTotal = 3500;
    const order = await confirmedOrder(orders);
    const paid = await orders.markPaid(order.id);
    expect(events(paid)).toContain("backend_payment_synced");
    expect(paid.backendError).toContain("priced this order at 3500");
  });

  it("works with the built-in test store", async () => {
    const fixture = new FixtureStoreBackend();
    const { orders } = await setup(fixture);
    const order = await confirmedOrder(orders);
    await orders.markPaid(order.id);
    expect(fixture.recordedPayments).toHaveLength(1);
    expect(fixture.recordedPayments[0].reference).toBe(`wat-${order.id}`);
  });
});

describe("HTTP store contract", () => {
  function recorder(handler: (url: string, init: any) => { status: number; json?: unknown }) {
    const calls: Array<{ url: string; init: any }> = [];
    const fetchFn = (async (url: string, init: any) => {
      calls.push({ url, init });
      const { status, json } = handler(url, init);
      return { ok: status >= 200 && status < 300, status, json: async () => json ?? {}, text: async () => JSON.stringify(json ?? {}) };
    }) as unknown as FetchLike;
    return { calls, fetchFn };
  }
  const backendFor = (fetchFn: FetchLike) =>
    new HttpStoreBackend({ store: { apiBaseUrl: "https://candybra.test/api/whatsapp-tool/", apiKey: "secret-key-1234" } }, fetchFn);
  const payment: BackendPaymentInput = {
    backendOrderId: "#CND-10001",
    amount: 3200,
    currency: "PKR",
    reference: "wat-abc-123",
    method: "WhatsApp (verified by owner)",
    note: "ok",
    paidAt: "2026-11-03T12:00:00.000Z",
  };

  it("posts the payment to /orders/:id/payment with the key, URL-encoding the order number", async () => {
    const { calls, fetchFn } = recorder(() => ({ status: 200, json: { success: true, duplicate: true } }));
    const result = await backendFor(fetchFn).recordPayment(payment);
    expect(result).toEqual({ duplicate: true });
    expect(calls[0].url).toBe("https://candybra.test/api/whatsapp-tool/orders/%23CND-10001/payment");
    expect(calls[0].init.method).toBe("POST");
    expect(calls[0].init.headers.Authorization).toBe("Bearer secret-key-1234");
    expect(JSON.parse(calls[0].init.body)).toEqual({
      amount: 3200,
      currency: "PKR",
      reference: "wat-abc-123",
      method: "WhatsApp (verified by owner)",
      note: "ok",
      paidAt: "2026-11-03T12:00:00.000Z",
    });
  });

  it("tells a missing endpoint apart from an order the store does not know", async () => {
    for (const status of [404, 405, 501]) {
      const { fetchFn } = recorder(() => ({ status, json: { error: "nope" } }));
      await expect(backendFor(fetchFn).recordPayment(payment)).rejects.toBeInstanceOf(PaymentUnsupportedError);
    }
    const unknown = recorder(() => ({ status: 404, json: { success: false, code: "order_not_found", error: "Order not found" } }));
    await expect(backendFor(unknown.fetchFn).recordPayment(payment)).rejects.toThrow(/Order not found/);
  });

  it("surfaces the store's reason without leaking the key", async () => {
    const { fetchFn } = recorder(() => ({ status: 422, json: { code: "amount_mismatch", error: "Paid 3000 but the order total is 3200" } }));
    const error = await backendFor(fetchFn).recordPayment(payment).catch((e: Error) => e);
    expect((error as Error).message).toBe("the store rejected the payment: Paid 3000 but the order total is 3200");
    expect((error as Error).message).not.toContain("secret-key-1234");

    const bare = recorder(() => ({ status: 500 }));
    await expect(backendFor(bare.fetchFn).recordPayment(payment)).rejects.toThrow("HTTP 500");
  });

  it("reads the order id and the store's total from the create-order response", async () => {
    for (const json of [{ order: { id: "#CND-10002", total: 4400 } }, { id: "#CND-10002", total: 4400 }]) {
      const { calls, fetchFn } = recorder(() => ({ status: 200, json }));
      const result = await backendFor(fetchFn).createOrder({
        customerWaId: WA,
        items: [{ productId: "p1", variantSku: "v1", quantity: 1 }],
        total: 4400,
        currency: "PKR",
        source: "whatsapp-flow",
        reference: "11111111-2222-3333-4444-555555555555",
      });
      expect(result).toEqual({ backendOrderId: "#CND-10002", backendTotal: 4400 });
      expect(JSON.parse(calls[0].init.body).reference).toBe("11111111-2222-3333-4444-555555555555");
    }
    // Older backends that report no total still work.
    const { fetchFn } = recorder(() => ({ status: 200, json: { order: { id: 77 } } }));
    expect(await backendFor(fetchFn).createOrder({ customerWaId: WA, items: [], total: 1, currency: "PKR", source: "api" })).toEqual({
      backendOrderId: "77",
    });
  });

  it("finds a site that serves the contract under /api/whatsapp-tool from just its address and key", async () => {
    const fetchFn = (async (url: string, init: any) => {
      const authed = init?.headers?.Authorization === "Bearer secret-key-1234";
      const hit = url.startsWith("https://candybra.test/api/whatsapp-tool/products");
      const status = hit ? (authed ? 200 : 401) : 404;
      const json = hit && authed ? { products: [{ id: "p1", name: "Amorina", price: 2200, currency: "PKR", variants: [] }] } : {};
      return { ok: status === 200, status, json: async () => json, text: async () => JSON.stringify(json) };
    }) as unknown as FetchLike;

    const found = await detectConnector({ url: new URL("https://candybra.test"), apiKey: "secret-key-1234" }, fetchFn);
    expect(found.platform).toBe("custom");
    expect(found.baseUrl).toBe("https://candybra.test/api/whatsapp-tool");
    expect(typeof found.recordPayment).toBe("function");

    await expect(detectConnector({ url: new URL("https://candybra.test") }, fetchFn)).rejects.toMatchObject({
      code: "store_needs_key",
    });
  });
});

describe("catalogue sync hides what the store no longer lists", () => {
  it("deactivates vanished products but never on an empty or failing sync", async () => {
    const { repos, catalog, backend } = await setup(new FixtureStoreBackend());
    expect((await repos.products.list({ activeOnly: true })).map((p) => p.id)).toContain("test-prod-beta");

    // The store now lists only alpha.
    const fixture = backend as FixtureStoreBackend;
    const alpha = (await fixture.listProducts()).filter((p) => p.id === "test-prod-alpha");
    const only = new CatalogService(repos.products, repos.syncLog, { ...fixture, kind: "fixture", listProducts: async () => alpha, getProduct: async () => null, createOrder: fixture.createOrder.bind(fixture) });
    await only.sync();
    const beta = await repos.products.findById("test-prod-beta");
    expect(beta).toMatchObject({ active: false, inStock: false });
    expect((await repos.products.findById("test-prod-alpha"))?.active).toBe(true);

    // An empty feed must not hide anything.
    const empty = new CatalogService(repos.products, repos.syncLog, { kind: "x", listProducts: async () => [], getProduct: async () => null, createOrder: fixture.createOrder.bind(fixture) });
    await empty.sync();
    expect((await repos.products.findById("test-prod-alpha"))?.active).toBe(true);

    // A broken feed must not either.
    const broken = new CatalogService(repos.products, repos.syncLog, {
      kind: "x",
      listProducts: async () => {
        throw new Error("down");
      },
      getProduct: async () => null,
      createOrder: fixture.createOrder.bind(fixture),
    });
    expect((await broken.sync()).errors).toHaveLength(1);
    expect((await repos.products.findById("test-prod-alpha"))?.active).toBe(true);
  });
});

describe("retry over HTTP", () => {
  let server: Server;
  let base: string;
  let token: string;
  const scripted = new ScriptedBackend();

  beforeAll(async () => {
    const config = makeConfig();
    const repos = createMemoryRepositories();
    await seedOwner(repos.users, config);
    const built = buildApp({ config, whatsapp: new StubWhatsAppAdapter(), repos, storeBackend: scripted });
    await built.store.catalog.sync();
    server = createServer(built.app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const login = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "owner@example.com", password: "correct horse battery" }),
    });
    token = ((await login.json()) as { token: string }).token;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  const call = async (method: string, path: string, body?: unknown, auth = true) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(auth ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: res.status, body: (await res.json()) as Record<string, any> };
  };

  it("marks paid, shows a payment the store refused, and lets the owner retry it", async () => {
    const created = await call("POST", "/store/orders", {
      waId: WA,
      customerName: "Http Buyer",
      items: [{ productId: "test-prod-alpha", quantity: 1 }],
    });
    expect(created.status).toBe(201);
    const id = created.body.order.id as string;
    expect(created.body.order.status).toBe("pending");

    const confirmed = await call("POST", `/store/orders/${id}/confirm`, {});
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.order.status).toBe("confirmed");
    expect(confirmed.body.order.backendRef).toBe("#CND-10001");

    scripted.paymentError = new Error("the store rejected the payment: Paid 1700 but the order total is 1800");
    const paid = await call("POST", `/store/orders/${id}/mark-paid`, {});
    expect(paid.status).toBe(200);
    expect(paid.body.order.paymentStatus).toBe("paid");
    expect(paid.body.order.backendError).toContain("Payment not sent to the store");

    scripted.paymentError = null;
    const retried = await call("POST", `/store/orders/${id}/sync-backend`, {});
    expect(retried.status).toBe(200);
    expect(retried.body.order.backendError).toBeUndefined();
    expect(retried.body.order.history.some((h: { event: string }) => h.event === "backend_payment_synced")).toBe(true);

    expect((await call("POST", "/store/orders/missing/sync-backend", {})).status).toBe(404);
    expect((await call("POST", `/store/orders/${id}/sync-backend`, {}, false)).status).toBe(401);
  });
});
