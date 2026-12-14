// Order lifecycle tests: a WhatsApp order waits for the owner, who can confirm
// (it is then created in the store's admin panel), reject, re-confirm or follow
// up, each with a message to the customer; Automatic mode confirms by itself;
// and whatever the store's admin panel does afterwards flows back here, where the
// assistant reads it. No network: the "store" and WhatsApp are in-process fakes.

import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { LocalOrder } from "@wat/shared";
import type { AppConfig } from "../src/config/env";
import { buildApp, type BuiltApp } from "../src/app";
import { createMemoryRepositories } from "../src/db/index";
import { seedOwner } from "../src/auth/auth.service";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";
import type { InboundMessageEvent, SendResult, SendTextInput } from "../src/whatsapp/whatsapp.adapter";
import {
  FixtureStoreBackend,
  type BackendCreateOrderInput,
  type BackendCreateOrderResult,
  type BackendOrderState,
  type BackendPaymentInput,
  type BackendPaymentResult,
  type StoreBackendClient,
} from "../src/store/store.backend";
import { mapStoreStatus } from "../src/store/order-status-sync";
import { buildContextText, validateGrounding } from "../src/ai/grounding";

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

/**
 * A store with an admin panel: it takes orders, can refuse them, and reports
 * the status someone set there (`inner.orderStatuses`), like a real store panel does.
 */
class PanelStore implements StoreBackendClient {
  readonly kind = "custom";
  createError: Error | null = null;
  statusError: Error | null = null;
  readonly inner = new FixtureStoreBackend();

  listProducts() {
    return this.inner.listProducts();
  }
  getProduct(id: string) {
    return this.inner.getProduct(id);
  }
  async createOrder(input: BackendCreateOrderInput): Promise<BackendCreateOrderResult> {
    if (this.createError) throw this.createError;
    return this.inner.createOrder(input);
  }
  recordPayment(input: BackendPaymentInput): Promise<BackendPaymentResult> {
    return this.inner.recordPayment(input);
  }
  async getOrderStates(ids: string[]): Promise<BackendOrderState[]> {
    if (this.statusError) throw this.statusError;
    return this.inner.getOrderStates(ids);
  }
}

/** The stub WhatsApp engine, which can be told to refuse messages. */
class MoodyWhatsApp extends StubWhatsAppAdapter {
  failWith: string | null = null;
  override async sendText(input: SendTextInput): Promise<SendResult> {
    if (this.failWith) throw new Error(this.failWith);
    return super.sendText(input);
  }
}

const WA = "923007777777";
let seq = 0;
const inbound = (body: string): InboundMessageEvent => {
  seq += 1;
  return {
    messageId: `wamid.OA${seq}`,
    from: WA,
    profileName: "Ayesha Test",
    kind: "text",
    body,
    timestamp: Math.floor(Date.now() / 1000),
    raw: {},
  };
};

async function setup(storeBackend: StoreBackendClient = new PanelStore()) {
  const repos = createMemoryRepositories();
  const whatsapp = new MoodyWhatsApp();
  const built = buildApp({ config: makeConfig(), whatsapp, repos, storeBackend });
  await built.store.catalog.sync();
  const store = storeBackend as PanelStore;
  /** Everything the customer was sent as text. */
  const texts = () => whatsapp.sent.filter((s) => s.to === WA && s.kind === "text").map((s) => s.body ?? "");
  return { repos, whatsapp, built, store, texts };
}

/** A WhatsApp order for 2 x Alpha (3000, free delivery), waiting for the owner. */
const place = (built: BuiltApp, extra: Partial<Parameters<BuiltApp["store"]["orders"]["createOrder"]>[0]> = {}) =>
  built.store.orders.createOrder({
    waId: WA,
    customerName: "Ayesha",
    deliveryAddress: "House 9, Street 9, Lahore",
    items: [{ productId: "test-prod-alpha", quantity: 2 }],
    source: "whatsapp-flow",
    ...extra,
  });
const chat = (built: BuiltApp) => built.inbox.handleInbound(inbound("hello"));
const events = (order: LocalOrder) => order.history.map((h) => h.event);

/** The customer shops and checks out in the chat: 1 x Alpha, total 1700. */
async function checkoutInChat(built: BuiltApp): Promise<void> {
  for (const text of ["shop", "1", "add", "checkout", "Ayesha Test", "House 9, Street 9, Lahore", "confirm"]) {
    await built.inbox.handleInbound(inbound(text));
  }
}

describe("confirming an order", () => {
  it("creates it in the store, tells the customer, and records the message", async () => {
    const { built, store, texts } = await setup();
    await chat(built);
    const order = await place(built);
    expect(order.status).toBe("pending");
    expect(store.inner.createdOrders).toHaveLength(0);

    const { order: confirmed, message } = await built.store.actions.confirm(order.id);
    expect(confirmed).toMatchObject({ status: "confirmed", backendRef: "test-backend-order-1" });
    expect(store.inner.createdOrders).toHaveLength(1);
    expect(store.inner.createdOrders[0]).toMatchObject({ reference: order.id, total: 3000 });
    expect(message.sent).toBe(true);
    expect(message.text).toContain("Aap ka order test-backend-order-1 confirm ho gaya hai");
    expect(message.text).toContain("PKR 3000");
    expect(texts()[texts().length - 1]).toBe(message.text);
    expect(events(confirmed)).toEqual(expect.arrayContaining(["status:pending->confirmed", "message:confirmed"]));
  });

  it("keeps the order pending, sends nothing and says why when the store refuses it", async () => {
    const { built, store, texts } = await setup();
    await chat(built);
    const order = await place(built);
    store.createError = new Error("Out of stock: TEST Product Alpha");

    await expect(built.store.actions.confirm(order.id)).rejects.toMatchObject({
      code: "store_unavailable",
      httpStatus: 502,
      message: expect.stringContaining("Out of stock: TEST Product Alpha"),
    });
    expect(texts()).toHaveLength(0);
    expect((await built.store.orders.getOrder(order.id))?.status).toBe("pending");

    // Once the store can take it, the same order goes through.
    store.createError = null;
    expect((await built.store.actions.confirm(order.id)).order.status).toBe("confirmed");
  });

  it("still confirms when the customer cannot be messaged, and reports why", async () => {
    const { built, whatsapp } = await setup();
    await chat(built);
    const order = await place(built);
    whatsapp.failWith = "Message failed: outside the 24 hour window";

    const result = await built.store.actions.confirm(order.id);
    expect(result.order.status).toBe("confirmed");
    expect(result.message).toMatchObject({ sent: false, error: expect.stringContaining("24 hour") });
    expect(events(result.order)).toContain("message_failed:confirmed");
  });

  it("says so when there is no chat with the customer", async () => {
    const { built, texts } = await setup(); // nobody has written yet
    const order = await place(built);
    const result = await built.store.actions.confirm(order.id);
    expect(result.order.status).toBe("confirmed");
    expect(result.message).toMatchObject({ sent: false, error: expect.stringContaining("no chat") });
    expect(texts()).toHaveLength(0);
  });
});

describe("rejecting an order", () => {
  it("cancels it without ever reaching the store, and tells the customer why", async () => {
    const { built, store, texts } = await setup();
    await chat(built);
    const order = await place(built);

    const { order: rejected, message } = await built.store.actions.reject(order.id, "Out of stock today.");
    expect(rejected.status).toBe("cancelled");
    expect(rejected.backendRef).toBeUndefined();
    expect(store.inner.createdOrders).toHaveLength(0);
    expect(message.sent).toBe(true);
    expect(message.text).toContain("Out of stock today. Agar aap kuch aur order karna chahein");
    expect(texts()[texts().length - 1]).toBe(message.text);
    expect(events(rejected)).toEqual(expect.arrayContaining(["status:pending->cancelled", "message:rejected"]));
  });

  it("uses the standard message when no reason is given", async () => {
    const { built } = await setup();
    await chat(built);
    const order = await place(built);
    const { message } = await built.store.actions.reject(order.id);
    expect(message.text).toContain("hum abhi aap ka order");
    expect(message.text).toContain("nahi le sakte");
  });

  it("only rejects an order that is still waiting, and a rejected order cannot be confirmed", async () => {
    const { built } = await setup();
    await chat(built);
    const waiting = await place(built);
    await built.store.actions.reject(waiting.id);
    await expect(built.store.actions.reject(waiting.id)).rejects.toMatchObject({ code: "invalid_transition", httpStatus: 409 });
    await expect(built.store.actions.confirm(waiting.id)).rejects.toMatchObject({ code: "invalid_transition", httpStatus: 409 });

    const accepted = await place(built);
    await built.store.actions.confirm(accepted.id);
    await expect(built.store.actions.reject(accepted.id)).rejects.toMatchObject({ code: "invalid_transition", httpStatus: 409 });
    await expect(built.store.actions.reject("missing")).rejects.toMatchObject({ code: "not_found", httpStatus: 404 });
  });
});

describe("re-confirming and following up", () => {
  it("offers a message to edit, and sends it without changing the order", async () => {
    const { built, texts } = await setup();
    await chat(built);
    const order = await place(built);
    const templates = built.store.actions.templates(order);
    expect(Object.keys(templates).sort()).toEqual(["confirmed", "followup", "reconfirm", "rejected"]);
    expect(templates.reconfirm).toContain("TEST Product Alpha x2");
    expect(templates.reconfirm).toContain("House 9, Street 9, Lahore");
    expect(templates.reconfirm).toContain("YES likhein");

    const sent = await built.store.actions.message(order.id, "reconfirm");
    expect(sent.message).toMatchObject({ sent: true, text: templates.reconfirm });
    expect(sent.order.status).toBe("pending");
    expect(events(sent.order)).toContain("message:reconfirm");

    // The owner's own wording is sent as typed.
    const custom = await built.store.actions.message(order.id, "followup", "  Salam! Is the address still right?  ");
    expect(custom.message).toMatchObject({ sent: true, text: "Salam! Is the address still right?" });
    expect(texts()[texts().length - 1]).toBe("Salam! Is the address still right?");
    expect(events(custom.order)).toContain("message:followup");
    expect(custom.order.status).toBe("pending");
  });

  it("reports a message that WhatsApp refused, and refuses an unknown order", async () => {
    const { built, whatsapp } = await setup();
    await chat(built);
    const order = await place(built);
    whatsapp.failWith = "Message failed: outside the 24 hour window";
    const result = await built.store.actions.message(order.id, "followup");
    expect(result.message.sent).toBe(false);
    expect(result.message.error).toContain("24 hour");
    expect(events(result.order)).toContain("message_failed:followup");

    await expect(built.store.actions.message("missing", "followup")).rejects.toMatchObject({ code: "not_found", httpStatus: 404 });
  });
});

describe("what happens when the customer finishes checkout in the chat", () => {
  it("holds the order for the owner by default", async () => {
    const { built, repos, store, texts } = await setup();
    await checkoutInChat(built);
    const orders = await repos.orders.list({ waId: WA });
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({ status: "pending", total: 1700, source: "whatsapp-flow" });
    expect(store.inner.createdOrders).toHaveLength(0);
    expect(texts().some((t) => t.includes("Order reference"))).toBe(true);
    expect(texts().some((t) => t.includes("confirm ho gaya"))).toBe(false);
  });

  it.each(["haan", "Ji", "ji haan"])("takes '%s' as a yes on the last checkout step", async (word) => {
    const { built, repos } = await setup();
    for (const text of ["shop", "1", "add", "checkout", "Ayesha Khan", "House 9, Street 9, Lahore", word]) {
      await built.inbox.handleInbound(inbound(text));
    }
    expect(await repos.orders.list({ waId: WA })).toHaveLength(1);
  });

  it("confirms it straight away in Automatic mode and tells the customer", async () => {
    const { built, repos, store, texts } = await setup();
    await built.ai.assistant.setDraftMode(false);
    await built.ai.assistant.setAutoReplyAll(true);
    await checkoutInChat(built);

    const [order] = await repos.orders.list({ waId: WA });
    expect(order).toMatchObject({ status: "confirmed", backendRef: "test-backend-order-1" });
    expect(store.inner.createdOrders).toHaveLength(1);
    expect(texts().some((t) => t.includes("Order reference"))).toBe(true);
    expect(texts().some((t) => t.includes("Aap ka order test-backend-order-1 confirm ho gaya hai"))).toBe(true);
  });

  it("leaves the order pending, with the reason, if the store cannot take it in Automatic mode", async () => {
    const { built, repos, store } = await setup();
    await built.ai.assistant.setDraftMode(false);
    await built.ai.assistant.setAutoReplyAll(true);
    store.createError = new Error("store is offline");
    await checkoutInChat(built);

    const [order] = await repos.orders.list({ waId: WA });
    expect(order.status).toBe("pending");
    expect(events(order)).toContain("auto_confirm_failed");
    expect(order.history.find((h) => h.event === "auto_confirm_failed")?.note).toContain("store is offline");
  });

  it("never auto-confirms an order that did not come from the chat", async () => {
    const { built } = await setup();
    await built.ai.assistant.setDraftMode(false);
    await built.ai.assistant.setAutoReplyAll(true);
    for (const source of ["manual", "api"] as const) {
      const order = await place(built, { source });
      await built.store.actions.afterCustomerPlaced(order);
      expect((await built.store.orders.getOrder(order.id))?.status).toBe("pending");
    }
  });
});

describe("status changes made in the store's admin panel", () => {
  it("understands the words stores use", () => {
    const table: Array<[string, string]> = [
      ["PENDING", "confirmed"],
      ["Confirmed", "confirmed"],
      ["processing", "confirmed"],
      ["SHIPPED", "shipped"],
      ["out for delivery", "shipped"],
      ["out-for-delivery", "shipped"],
      ["DELIVERED", "delivered"],
      ["completed", "delivered"],
      ["CANCELLED", "cancelled"],
      ["canceled", "cancelled"],
      ["refunded", "cancelled"],
      ["something new", "confirmed"],
    ];
    for (const [word, expected] of table) expect(mapStoreStatus(word)).toBe(expected);
  });

  it("flows shipped, delivered and cancelled back into the tool", async () => {
    const { built, store } = await setup();
    await chat(built);
    const shipping = (await built.store.actions.confirm((await place(built)).id)).order;
    const cancelled = (await built.store.actions.confirm((await place(built)).id)).order;
    const untouched = (await built.store.actions.confirm((await place(built)).id)).order;

    // Nothing changed in the panel yet: all three are asked about, none changes.
    expect(await built.store.statusSync.run()).toEqual({ checked: 3, updated: 0 });

    store.inner.orderStatuses.set(shipping.backendRef!, "SHIPPED");
    store.inner.orderStatuses.set(cancelled.backendRef!, "Cancelled");
    expect(await built.store.statusSync.run()).toEqual({ checked: 3, updated: 2 });
    const afterShip = await built.store.orders.getOrder(shipping.id);
    expect(afterShip?.status).toBe("shipped");
    expect(events(afterShip!)).toContain("store:status:confirmed->shipped");
    expect((await built.store.orders.getOrder(cancelled.id))?.status).toBe("cancelled");
    expect((await built.store.orders.getOrder(untouched.id))?.status).toBe("confirmed");

    store.inner.orderStatuses.set(shipping.backendRef!, "Delivered");
    expect(await built.store.statusSync.run()).toEqual({ checked: 2, updated: 1 }); // the cancelled one is finished
    expect((await built.store.orders.getOrder(shipping.id))?.status).toBe("delivered");
    // A delivered order is finished: it is not asked about again.
    expect(await built.store.statusSync.run()).toEqual({ checked: 1, updated: 0 });
  });

  it("follows a payment the store recorded, and never undoes one", async () => {
    const { built, store } = await setup();
    await chat(built);
    const order = (await built.store.actions.confirm((await place(built)).id)).order;
    expect(order.paymentStatus).toBe("unpaid");

    // The shop owner marks it paid in the admin panel.
    store.inner.orderStatuses.set(order.backendRef!, "processing");
    await store.inner.recordPayment({
      backendOrderId: order.backendRef!,
      amount: 3000,
      currency: "PKR",
      reference: "panel-1",
      method: "Cash",
      paidAt: new Date().toISOString(),
    });
    expect((await built.store.statusSync.run()).updated).toBe(1);
    const paid = await built.store.orders.getOrder(order.id);
    expect(paid?.paymentStatus).toBe("paid");
    expect(events(paid!)).toContain("store:payment:paid");

    // Payment recorded here but not (yet) in the store: the sync leaves it alone.
    const local = (await built.store.actions.confirm((await place(built)).id)).order;
    await built.store.orders.markPaid(local.id);
    store.inner.orderStatuses.set(local.backendRef!, "processing");
    await built.store.statusSync.run();
    expect((await built.store.orders.getOrder(local.id))?.paymentStatus).toBe("paid");
  });

  it("does not touch orders that were never confirmed or never reached the store", async () => {
    const { built, store } = await setup();
    const waiting = await place(built);
    const rejected = (await built.store.actions.reject((await place(built)).id)).order;
    store.inner.orderStatuses.set("test-backend-order-1", "SHIPPED");
    expect(await built.store.statusSync.run()).toEqual({ checked: 0, updated: 0 });
    expect((await built.store.orders.getOrder(waiting.id))?.status).toBe("pending");
    expect((await built.store.orders.getOrder(rejected.id))?.status).toBe("cancelled");
  });

  it("survives a store that cannot be reached, and a store that cannot report statuses", async () => {
    const { built, store } = await setup();
    await chat(built);
    const order = (await built.store.actions.confirm((await place(built)).id)).order;
    store.statusError = new Error("HTTP 503");
    await expect(built.store.statusSync.run()).resolves.toEqual({ checked: 1, updated: 0 });
    expect((await built.store.orders.getOrder(order.id))?.status).toBe("confirmed");

    // The built-in test store has no admin panel: orders there are managed in the
    // tool, and a status sync must not undo what the owner did here.
    const fixture = await setup(new FixtureStoreBackend());
    const local = await fixture.built.store.orders.transition((await place(fixture.built)).id, "confirmed");
    expect(fixture.built.store.orders.managedByStore(local)).toBe(false);
    await fixture.built.store.orders.transition(local.id, "shipped");
    await fixture.built.store.statusSync.run();
    expect((await fixture.built.store.orders.getOrder(local.id))?.status).toBe("shipped");
  });

  it("makes the tool read-only for orders the store manages", async () => {
    const { built } = await setup();
    await chat(built);
    const order = (await built.store.actions.confirm((await place(built)).id)).order;
    await expect(built.store.orders.transition(order.id, "shipped")).rejects.toMatchObject({
      code: "managed_by_store",
      httpStatus: 409,
    });
    await expect(built.store.orders.transition(order.id, "cancelled")).rejects.toMatchObject({ code: "managed_by_store" });
  });
});

describe("the assistant answers from the synced status", () => {
  it("puts the store order number and the real status in what the model may use", async () => {
    const { built, store } = await setup();
    await chat(built);
    const order = (await built.store.actions.confirm((await place(built)).id)).order;
    store.inner.orderStatuses.set(order.backendRef!, "Shipped");
    await built.store.statusSync.run();
    const shipped = (await built.store.orders.getOrder(order.id))!;

    const context = buildContextText({ products: [], knowledge: [], orders: [shipped], cart: null, cartTotals: null });
    expect(context).toContain(`store order number: ${order.backendRef}`);
    expect(context).toContain("status: shipped (handed over for delivery)");

    const waiting = await place(built);
    const waitingContext = buildContextText({ products: [], knowledge: [], orders: [waiting], cart: null, cartTotals: null });
    expect(waitingContext).toContain("status: pending (received, waiting for the store to confirm it)");
    expect(waitingContext).not.toContain("store order number");
  });

  it("answers a customer asking about their order with the status the store set", async () => {
    const { built, store, repos } = await setup();
    await chat(built);
    const order = (await built.store.actions.confirm((await place(built)).id)).order;
    store.inner.orderStatuses.set(order.backendRef!, "SHIPPED");
    await built.store.statusSync.run();

    await built.inbox.handleInbound(inbound("where is my order status?"));
    const drafts = await repos.drafts.list({ status: "pending" });
    const answer = drafts.find((d) => (d.text ?? "").includes("currently"));
    expect(answer?.text).toContain(`Your order ${order.backendRef} is currently shipped`);
    expect(answer?.groundingFlags).toEqual([]);
  });

  it("lets a reply quote the store's order number", () => {
    const context = "ORDER: id abc | store order number: #CND-10001 | total: PKR 3000 | status: shipped (handed over for delivery)";
    expect(validateGrounding("Your order #CND-10001 has been shipped. Total PKR 3000.", context)).toEqual([]);
  });
});

describe("order action routes", () => {
  let server: Server;
  let base: string;
  let token: string;
  let ctx: Awaited<ReturnType<typeof setup>>;

  beforeAll(async () => {
    ctx = await setup();
    await seedOwner(ctx.repos.users, makeConfig());
    await chat(ctx.built);
    server = createServer(ctx.built.app);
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
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    return { status: res.status, body: (await res.json()) as Record<string, any> };
  };
  const newPending = async () => (await place(ctx.built)).id;

  it("requires the owner to be signed in", async () => {
    const id = await newPending();
    for (const [method, path, body] of [
      ["POST", `/store/orders/${id}/confirm`, {}],
      ["POST", `/store/orders/${id}/reject`, {}],
      ["POST", `/store/orders/${id}/message`, { kind: "followup" }],
      ["GET", `/store/orders/${id}/templates`, undefined],
      ["POST", "/store/orders/sync-status", {}],
    ] as const) {
      expect((await call(method, path, body, false)).status).toBe(401);
    }
    expect((await ctx.built.store.orders.getOrder(id))?.status).toBe("pending");
  });

  it("answers 404 for an order that does not exist, and 400 for a message kind it does not know", async () => {
    expect((await call("POST", "/store/orders/missing/confirm", {})).status).toBe(404);
    expect((await call("POST", "/store/orders/missing/reject", {})).status).toBe(404);
    expect((await call("POST", "/store/orders/missing/message", { kind: "followup" })).status).toBe(404);
    expect((await call("GET", "/store/orders/missing/templates")).status).toBe(404);

    const id = await newPending();
    const bad = await call("POST", `/store/orders/${id}/message`, { kind: "shout" });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe("bad_request");
  });

  it("confirms, shows what was sent, and then leaves fulfilment to the store", async () => {
    const id = await newPending();
    const templates = await call("GET", `/store/orders/${id}/templates`);
    expect(templates.status).toBe(200);
    expect(Object.keys(templates.body.templates).sort()).toEqual(["confirmed", "followup", "reconfirm", "rejected"]);

    const confirmed = await call("POST", `/store/orders/${id}/confirm`, {});
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.order.status).toBe("confirmed");
    expect(confirmed.body.order.backendRef).toMatch(/^test-backend-order-/);
    expect(confirmed.body.message.sent).toBe(true);

    const moved = await call("POST", `/store/orders/${id}/transition`, { to: "shipped" });
    expect(moved.status).toBe(409);
    expect(moved.body.error.code).toBe("managed_by_store");

    // The shop owner ships it in the admin panel; refreshing brings it here.
    ctx.store.inner.orderStatuses.set(confirmed.body.order.backendRef, "SHIPPED");
    const synced = await call("POST", "/store/orders/sync-status", {});
    expect(synced.status).toBe(200);
    expect(synced.body.updated).toBeGreaterThanOrEqual(1);
    expect((await call("GET", `/store/orders/${id}`)).body.order.status).toBe("shipped");
  });

  it("rejects with a reason and sends the follow-up the owner typed", async () => {
    const rejectId = await newPending();
    const rejected = await call("POST", `/store/orders/${rejectId}/reject`, { reason: "We are closed this week" });
    expect(rejected.status).toBe(200);
    expect(rejected.body.order.status).toBe("cancelled");
    expect(rejected.body.message.text).toContain("We are closed this week");
    expect((await call("POST", `/store/orders/${rejectId}/reject`, {})).status).toBe(409);

    const followId = await newPending();
    const followed = await call("POST", `/store/orders/${followId}/message`, { kind: "followup", text: "Still want it?" });
    expect(followed.status).toBe(200);
    expect(followed.body.message).toMatchObject({ sent: true, text: "Still want it?" });
    expect(followed.body.order.status).toBe("pending");
  });

  it("reports a store that refused the order as 502 and keeps the order waiting", async () => {
    const id = await newPending();
    ctx.store.createError = new Error("Out of stock: TEST Product Alpha");
    const refused = await call("POST", `/store/orders/${id}/confirm`, {});
    ctx.store.createError = null;
    expect(refused.status).toBe(502);
    expect(refused.body.error.code).toBe("store_unavailable");
    expect(refused.body.error.message).toContain("Out of stock: TEST Product Alpha");
    expect((await call("GET", `/store/orders/${id}`)).body.order.status).toBe("pending");
  });
});
