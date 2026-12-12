// Phase 3 store tests: catalogue sync, cart arithmetic, the guided checkout
// state machine end to end, the order lifecycle, and the invoice endpoint.
// Everything runs on the in-memory repositories and the fixture store
// backend: no network, no real store data (fixture products are labelled
// TEST and priced with round numbers).

import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AppConfig } from "../src/config/env";
import { buildApp } from "../src/app";
import { createMemoryRepositories, type Repositories } from "../src/db/index";
import { seedOwner } from "../src/auth/auth.service";
import { FixtureStoreBackend } from "../src/store/store.backend";
import { CatalogService } from "../src/store/catalog.service";
import { CartError, CartService, cartTotals } from "../src/store/cart.service";
import { OrderError, OrdersService } from "../src/store/orders.service";
import { CheckoutFlowService } from "../src/store/checkout.flow";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";

function makeConfig(): AppConfig {
  return {
    port: 4000,
    nodeEnv: "test",
    isProduction: false,
    databaseUrl: "",
    redisUrl: "",
    jwtSecret: "test-secret",
    owner: { email: "owner@example.com", password: "correct horse battery" },
    whatsapp: {
      token: "",
      phoneNumberId: "",
      businessAccountId: "",
      verifyToken: "",
      appSecret: "",
      graphVersion: "v21.0",
    },
    store: { apiBaseUrl: "", apiKey: "", name: "Test Store", deliveryFee: 200, freeDeliveryAbove: 3000 },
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

async function setup() {
  const config = makeConfig();
  const repos = createMemoryRepositories();
  const backend = new FixtureStoreBackend();
  const catalog = new CatalogService(repos.products, repos.syncLog, backend);
  const carts = new CartService(repos.carts, repos.products);
  const orders = new OrdersService(repos.orders, repos.products, backend, config);
  const sent: Array<{ conversationId: string; body: string }> = [];
  const flow = new CheckoutFlowService(
    repos.checkoutSessions,
    catalog,
    carts,
    orders,
    config,
    async (conversationId, body) => {
      sent.push({ conversationId, body });
    },
  );
  return { config, repos, backend, catalog, carts, orders, flow, sent };
}

const CONV = "conv-1";
const WA = "923001111111";
const lastBody = (sent: Array<{ body: string }>) => sent[sent.length - 1]?.body ?? "";

describe("catalogue sync", () => {
  it("pulls the fixture catalogue and is idempotent on re-sync", async () => {
    const { repos, catalog } = await setup();
    const first = await catalog.sync();
    expect(first.source).toBe("fixture");
    expect(first.productsSeen).toBe(4);
    expect(first.productsUpserted).toBe(4);
    expect(first.errors).toEqual([]);

    const all = await catalog.list();
    expect(all.map((p) => p.id)).toEqual([
      "test-prod-alpha",
      "test-prod-beta",
      "test-prod-delta",
      "test-prod-gamma",
    ]);
    const offered = await catalog.list({ activeOnly: true });
    expect(offered.map((p) => p.id)).not.toContain("test-prod-delta");

    // Re-sync overwrites in place: no duplicates, one log entry per run.
    const second = await catalog.sync();
    expect(second.productsUpserted).toBe(4);
    expect(await catalog.list()).toHaveLength(4);
    expect(await repos.syncLog.list()).toHaveLength(2);

    const beta = await catalog.get("test-prod-beta");
    expect(beta?.variants).toHaveLength(3);
    expect(beta?.variants[1]).toMatchObject({ sku: "TEST-BETA-M", price: 2400 });
  });
});

describe("cart service", () => {
  it("adds, merges, prices from the catalogue, and totals correctly", async () => {
    const { catalog, carts } = await setup();
    await catalog.sync();

    let cart = await carts.addItem(CONV, WA, "test-prod-alpha", undefined, 1);
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0]).toMatchObject({ name: "TEST Product Alpha", unitPrice: 1500, quantity: 1 });

    cart = await carts.addItem(CONV, WA, "test-prod-alpha", undefined, 2);
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0].quantity).toBe(3);
    expect(cartTotals(cart)).toMatchObject({ subtotal: 4500, itemCount: 3, currency: "PKR" });

    cart = await carts.setQuantity(CONV, WA, 1, 1);
    expect(cartTotals(cart).subtotal).toBe(1500);

    cart = await carts.removeItem(CONV, WA, 1);
    expect(cart.items).toHaveLength(0);
    expect(cartTotals(cart).subtotal).toBe(0);
  });

  it("rejects missing variants, out-of-stock variants, and bad quantities", async () => {
    const { catalog, carts } = await setup();
    await catalog.sync();
    await expect(carts.addItem(CONV, WA, "test-prod-beta", undefined, 1)).rejects.toMatchObject({
      code: "variant_required",
    });
    await expect(carts.addItem(CONV, WA, "test-prod-beta", "TEST-BETA-L", 1)).rejects.toMatchObject({
      code: "out_of_stock",
    });
    await expect(carts.addItem(CONV, WA, "test-prod-gamma", undefined, 1)).rejects.toMatchObject({
      code: "out_of_stock",
    });
    await expect(carts.addItem(CONV, WA, "test-prod-alpha", undefined, 0)).rejects.toBeInstanceOf(CartError);
    await expect(carts.addItem(CONV, WA, "nope", undefined, 1)).rejects.toMatchObject({
      code: "product_unavailable",
    });
  });
});

describe("checkout flow state machine", () => {
  it("walks browse -> variant -> add -> details -> confirm -> order, surviving bad input", async () => {
    const { repos, backend, catalog, flow, sent } = await setup();

    // Catalogue not synced yet: the flow says so instead of inventing data,
    // and ordinary chat is left alone entirely.
    expect(await flow.handleMessage(CONV, WA, "hello there")).toBe(false);
    expect(await flow.handleMessage(CONV, WA, "shop")).toBe(true);
    expect(lastBody(sent)).toContain("catalogue abhi load nahi hua");
    expect(await repos.checkoutSessions.findByConversation(CONV)).toBeNull();

    await catalog.sync();
    sent.length = 0;

    // Start: only shoppable products are listed (Gamma out of stock, Delta inactive).
    await flow.handleMessage(CONV, WA, "shop");
    expect(lastBody(sent)).toContain("TEST Product Alpha");
    expect(lastBody(sent)).toContain("TEST Product Beta");
    expect(lastBody(sent)).not.toContain("Gamma");
    expect(lastBody(sent)).not.toContain("Delta");
    let session = await repos.checkoutSessions.findByConversation(CONV);
    expect(session?.state).toBe("browsing");

    // Invalid transition attempt: CHECKOUT with an empty cart stays browsing.
    await flow.handleMessage(CONV, WA, "checkout");
    expect(lastBody(sent)).toContain("cart khali hai");
    session = await repos.checkoutSessions.findByConversation(CONV);
    expect(session?.state).toBe("browsing");

    // Pick Beta (2): variant step first.
    await flow.handleMessage(CONV, WA, "2");
    expect(lastBody(sent)).toContain("Small");
    expect(lastBody(sent)).toContain("Large");
    session = await repos.checkoutSessions.findByConversation(CONV);
    expect(session?.state).toBe("product");
    expect(session?.productStep).toBe("variant");

    // Bad pick and out-of-stock pick are re-asked, state unchanged.
    await flow.handleMessage(CONV, WA, "9");
    expect(lastBody(sent)).toContain("option ka number");
    await flow.handleMessage(CONV, WA, "3"); // Large, out of stock
    expect(lastBody(sent)).toContain("stock mein nahi");
    session = await repos.checkoutSessions.findByConversation(CONV);
    expect(session?.productStep).toBe("variant");

    // Medium, then ADD 2: 2 x 2400 = 4800, free delivery over 3000.
    await flow.handleMessage(CONV, WA, "2");
    expect(lastBody(sent)).toContain("Medium option");
    await flow.handleMessage(CONV, WA, "add 2");
    expect(lastBody(sent)).toContain("Subtotal: PKR 4800");
    expect(lastBody(sent)).toContain("Delivery: FREE");
    expect(lastBody(sent)).toContain("Total: PKR 4800");
    session = await repos.checkoutSessions.findByConversation(CONV);
    expect(session?.state).toBe("cart_review");

    // Remove the only line: back to browsing with an empty cart.
    await flow.handleMessage(CONV, WA, "remove 1");
    expect(lastBody(sent)).toContain("cart ab khali hai");
    session = await repos.checkoutSessions.findByConversation(CONV);
    expect(session?.state).toBe("browsing");

    // Alpha x1: 1500 subtotal, 200 delivery fee, 1700 total.
    await flow.handleMessage(CONV, WA, "1");
    await flow.handleMessage(CONV, WA, "add");
    expect(lastBody(sent)).toContain("Total: PKR 1700");

    // CONFIRM too early is not a valid transition from cart_review.
    await flow.handleMessage(CONV, WA, "confirm");
    session = await repos.checkoutSessions.findByConversation(CONV);
    expect(session?.state).toBe("cart_review");

    // Details: too-short name and address are re-asked.
    await flow.handleMessage(CONV, WA, "checkout");
    expect(lastBody(sent)).toContain("poora naam");
    await flow.handleMessage(CONV, WA, "X");
    expect(lastBody(sent)).toContain("poora naam");
    await flow.handleMessage(CONV, WA, "Test Buyer");
    expect(lastBody(sent)).toContain("delivery address");
    await flow.handleMessage(CONV, WA, "short");
    expect(lastBody(sent)).toContain("chhota");
    await flow.handleMessage(CONV, WA, "House 1, Street 2, Test City");
    expect(lastBody(sent)).toContain("apna order confirm karein");
    expect(lastBody(sent)).toContain("Total: PKR 1700");

    // Confirm: the order is created pending and held for the owner (the store
    // hears about it only once the owner confirms), cart cleared.
    await flow.handleMessage(CONV, WA, "confirm");
    expect(lastBody(sent)).toContain("Order reference");
    session = await repos.checkoutSessions.findByConversation(CONV);
    expect(session?.state).toBe("done");

    const orders = await repos.orders.list();
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({
      waId: WA,
      customerName: "Test Buyer",
      deliveryAddress: "House 1, Street 2, Test City",
      subtotal: 1500,
      deliveryFee: 200,
      total: 1700,
      currency: "PKR",
      status: "pending",
      source: "whatsapp-flow",
      paymentStatus: "unpaid",
    });
    expect(orders[0].backendRef).toBeUndefined();
    expect(orders[0].items).toEqual([
      expect.objectContaining({ productId: "test-prod-alpha", quantity: 1, unitPrice: 1500, lineTotal: 1500 }),
    ]);
    expect(backend.createdOrders).toHaveLength(0);
    const cart = await repos.carts.findByConversation(CONV);
    expect(cart?.items).toHaveLength(0);

    // A done session can start over.
    await flow.handleMessage(CONV, WA, "shop");
    expect(lastBody(sent)).toContain("catalogue");
    session = await repos.checkoutSessions.findByConversation(CONV);
    expect(session?.state).toBe("browsing");

    // CANCEL ends the session.
    await flow.handleMessage(CONV, WA, "cancel");
    expect(lastBody(sent)).toContain("shopping band kar di");
    session = await repos.checkoutSessions.findByConversation(CONV);
    expect(session?.state).toBe("done");
  });
});

describe("orders service", () => {
  it("prices from the catalogue, applies the delivery rule, and walks the lifecycle", async () => {
    const { catalog, orders } = await setup();
    await catalog.sync();

    const cheap = await orders.createOrder({
      waId: WA,
      customerName: "Api Buyer",
      items: [{ productId: "test-prod-alpha", quantity: 1 }],
      source: "api",
    });
    expect(cheap).toMatchObject({ subtotal: 1500, deliveryFee: 200, total: 1700, status: "pending" });

    const bulk = await orders.createOrder({
      waId: WA,
      customerName: "Api Buyer",
      items: [{ productId: "test-prod-beta", variantSku: "TEST-BETA-M", quantity: 2 }],
      source: "manual",
    });
    expect(bulk).toMatchObject({ subtotal: 4800, deliveryFee: 0, total: 4800 });
    expect(bulk.items[0]).toMatchObject({ variantLabel: "Medium", unitPrice: 2400 });

    // Invalid transitions are refused with a 409-style error.
    await expect(orders.transition(cheap.id, "shipped")).rejects.toMatchObject({
      code: "invalid_transition",
      httpStatus: 409,
    });
    await expect(orders.transition(cheap.id, "delivered")).rejects.toBeInstanceOf(OrderError);

    const confirmed = await orders.transition(cheap.id, "confirmed");
    expect(confirmed.status).toBe("confirmed");
    expect(confirmed.history.map((h) => h.event)).toContain("status:pending->confirmed");
    const shipped = await orders.transition(cheap.id, "shipped");
    expect(shipped.status).toBe("shipped");
    const delivered = await orders.transition(cheap.id, "delivered");
    expect(delivered.status).toBe("delivered");
    await expect(orders.transition(cheap.id, "cancelled")).rejects.toMatchObject({
      code: "invalid_transition",
    });

    // Payment marking is independent of fulfilment status.
    const paid = await orders.markPaid(bulk.id, "verified in dashboard");
    expect(paid.paymentStatus).toBe("paid");
    expect(paid.status).toBe("pending");
    expect(paid.history.map((h) => h.event)).toContain("payment:paid");

    await expect(
      orders.createOrder({
        waId: WA,
        customerName: "Api Buyer",
        items: [{ productId: "missing", quantity: 1 }],
        source: "api",
      }),
    ).rejects.toMatchObject({ code: "product_unavailable" });
    await expect(orders.transition("missing-id", "confirmed")).rejects.toMatchObject({
      code: "not_found",
      httpStatus: 404,
    });
  });

  it("holds a new order locally and keeps it pending when the store rejects it on confirm", async () => {
    const { config, repos, catalog } = await setup();
    await catalog.sync();
    let storeCalls = 0;
    const brokenBackend = {
      kind: "broken",
      listProducts: async () => [],
      getProduct: async () => null,
      createOrder: async () => {
        storeCalls += 1;
        throw new Error("backend down");
      },
    };
    const orders = new OrdersService(repos.orders, repos.products, brokenBackend, config);
    const order = await orders.createOrder({
      waId: WA,
      customerName: "Api Buyer",
      items: [{ productId: "test-prod-alpha", quantity: 1 }],
      source: "api",
    });
    expect(order.status).toBe("pending");
    expect(storeCalls).toBe(0); // the store is not asked before the owner confirms

    await expect(orders.transition(order.id, "confirmed")).rejects.toMatchObject({
      code: "store_unavailable",
      httpStatus: 502,
      message: expect.stringContaining("backend down"),
    });
    expect(storeCalls).toBe(1);
    const after = await orders.getOrder(order.id);
    expect(after?.status).toBe("pending");
    expect(after?.backendRef).toBeUndefined();
  });
});

describe("store HTTP API", () => {
  let server: Server;
  let base: string;
  let token: string;
  let repos: Repositories;

  beforeAll(async () => {
    const config = makeConfig();
    repos = createMemoryRepositories();
    await seedOwner(repos.users, config);
    const { app } = buildApp({ config, whatsapp: new StubWhatsAppAdapter(), repos });
    server = createServer(app);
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

  const auth = () => ({ Authorization: `Bearer ${token}`, "Content-Type": "application/json" });

  it("syncs, creates an order, refuses a bad transition, and serves a PDF invoice", async () => {
    const guarded = await fetch(`${base}/store/orders`);
    expect(guarded.status).toBe(401);

    const sync = await fetch(`${base}/store/sync`, { method: "POST", headers: auth() });
    expect(sync.status).toBe(200);
    const syncBody = (await sync.json()) as { sync: { productsUpserted: number } };
    expect(syncBody.sync.productsUpserted).toBe(4);

    const products = await fetch(`${base}/store/products`, { headers: auth() });
    const productsBody = (await products.json()) as { products: Array<{ id: string }> };
    expect(productsBody.products).toHaveLength(4);

    const created = await fetch(`${base}/store/orders`, {
      method: "POST",
      headers: auth(),
      body: JSON.stringify({
        waId: WA,
        customerName: "Http Buyer",
        deliveryAddress: "House 9, Street 9, Test City",
        items: [{ productId: "test-prod-alpha", quantity: 1 }],
      }),
    });
    expect(created.status).toBe(201);
    const { order } = (await created.json()) as { order: { id: string; total: number; status: string } };
    expect(order).toMatchObject({ total: 1700, status: "pending" });

    // pending -> shipped skips confirm: refused.
    const badTransition = await fetch(`${base}/store/orders/${order.id}/transition`, {
      method: "POST",
      headers: auth(),
      body: JSON.stringify({ to: "shipped" }),
    });
    expect(badTransition.status).toBe(409);

    const confirmed = await fetch(`${base}/store/orders/${order.id}/transition`, {
      method: "POST",
      headers: auth(),
      body: JSON.stringify({ to: "confirmed" }),
    });
    expect(confirmed.status).toBe(200);

    const paid = await fetch(`${base}/store/orders/${order.id}/mark-paid`, {
      method: "POST",
      headers: auth(),
      body: JSON.stringify({}),
    });
    const paidBody = (await paid.json()) as { order: { paymentStatus: string } };
    expect(paidBody.order.paymentStatus).toBe("paid");

    const invoice = await fetch(`${base}/store/orders/${order.id}/invoice`, { headers: auth() });
    expect(invoice.status).toBe(200);
    expect(invoice.headers.get("content-type")).toContain("application/pdf");
    const bytes = Buffer.from(await invoice.arrayBuffer());
    expect(bytes.subarray(0, 4).toString("latin1")).toBe("%PDF");

    const list = await fetch(`${base}/store/orders?status=confirmed`, { headers: auth() });
    const listBody = (await list.json()) as { orders: Array<{ id: string }> };
    expect(listBody.orders.map((o) => o.id)).toEqual([order.id]);
    void repos;
  });
});
