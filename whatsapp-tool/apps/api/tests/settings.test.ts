// Settings tests: connecting WhatsApp and the AI from the dashboard (checked
// against fake Meta / AI endpoints), encrypted storage, live switching without a
// restart, the automatic catalogue sync when a number connects, business
// details, and the automation mode. No network.

import { createHmac } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AppConfig } from "../src/config/env";
import { buildApp, type BuiltApp } from "../src/app";
import { createMemoryRepositories, type Repositories } from "../src/db/index";
import { seedOwner } from "../src/auth/auth.service";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";
import { FixtureStoreBackend, type FetchLike } from "../src/store/store.backend";
import type { InboundMessageEvent } from "../src/whatsapp/whatsapp.adapter";
import { createAiProviders, type AiProviders } from "../src/ai/providers";

function makeConfig(): AppConfig {
  return {
    port: 4000,
    nodeEnv: "test",
    isProduction: false,
    databaseUrl: "",
    redisUrl: "",
    jwtSecret: "test-secret-for-settings",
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

const TOKEN = "EAAGm0PX4ZCpsBAFakeTokenForTestsOnly1234567890";
const APP_SECRET = "0123456789abcdef0123456789abcdef";
const PHONE_ID = "109876543210987";

/** A fake Meta Graph API: answers like Meta does for a good token, a bad token, or a wrong id. */
function fakeGraph(): typeof fetch & { calls: Array<{ url: string; auth: string }> } {
  const calls: Array<{ url: string; auth: string }> = [];
  const fn = (async (url: string, init?: RequestInit) => {
    const auth = String((init?.headers as Record<string, string> | undefined)?.Authorization ?? "");
    calls.push({ url: String(url), auth });
    if (auth !== `Bearer ${TOKEN}`) {
      return new Response(JSON.stringify({ error: { message: "Invalid OAuth access token.", code: 190 } }), { status: 401 });
    }
    if (!String(url).includes(`/${PHONE_ID}?`)) {
      return new Response(JSON.stringify({ error: { message: "Unsupported get request.", code: 100 } }), { status: 400 });
    }
    return new Response(
      JSON.stringify({ display_phone_number: "+92 300 1234567", verified_name: "Candy Bra", quality_rating: "GREEN" }),
      { status: 200 },
    );
  }) as typeof fetch & { calls: typeof calls };
  fn.calls = calls;
  return fn;
}

const AI_KEY = "sk-test-key-0123456789";

/** A fake OpenAI-compatible endpoint. */
function fakeAi(status = 200): FetchLike & { calls: Array<{ url: string; body: any; auth: string }> } {
  const calls: Array<{ url: string; body: any; auth: string }> = [];
  const fn = (async (url: string, init?: { headers?: Record<string, string>; body?: string }) => {
    const auth = init?.headers?.Authorization ?? "";
    calls.push({ url, body: init?.body ? JSON.parse(init.body) : null, auth });
    const ok = status === 200 && auth === `Bearer ${AI_KEY}`;
    const code = status === 200 ? (auth === `Bearer ${AI_KEY}` ? 200 : 401) : status;
    const body = ok ? { choices: [{ message: { content: "OK" } }] } : {};
    return { ok, status: code, json: async () => body, text: async () => JSON.stringify(body) };
  }) as FetchLike & { calls: typeof calls };
  fn.calls = calls;
  return fn;
}

const SHOP = {
  "https://shop.example.com/products.json": { products: [
    { id: 1, title: "Silk Scarf", body_html: "", images: [], variants: [{ id: 11, title: "Default Title", sku: "", price: "1500.00", available: true }] },
    { id: 2, title: "Kurta", body_html: "", images: [], variants: [{ id: 21, title: "S", sku: "K-S", price: "3000.00", available: true }, { id: 22, title: "M", sku: "K-M", price: "3200.00", available: true }] },
  ] },
  "https://shop.example.com/meta.json": { name: "Example Shop", currency: "PKR", published_products_count: 2 },
};
const storeFetch: FetchLike = async (url) => {
  const key = Object.keys(SHOP).find((k) => url.startsWith(k));
  const json = key ? SHOP[key as keyof typeof SHOP] : {};
  const status = key ? 200 : 404;
  return { ok: status === 200, status, json: async () => json, text: async () => JSON.stringify(json) };
};

interface Harness {
  built: BuiltApp;
  stub: StubWhatsAppAdapter;
  repos: Repositories;
  config: AppConfig;
  graph: ReturnType<typeof fakeGraph>;
  ai: ReturnType<typeof fakeAi>;
  base: string;
  server: Server;
  token: string;
}

async function harness(options: { repos?: Repositories; aiProviders?: AiProviders } = {}): Promise<Harness> {
  const config = makeConfig();
  const repos = options.repos ?? createMemoryRepositories();
  await seedOwner(repos.users, config);
  const stub = new StubWhatsAppAdapter();
  const graph = fakeGraph();
  const ai = fakeAi();
  const built = buildApp({
    config,
    whatsapp: stub,
    repos,
    storeBackend: new FixtureStoreBackend(),
    storeFetch,
    graphFetch: graph,
    aiFetch: ai,
    ...(options.aiProviders ? { aiProviders: options.aiProviders } : {}),
  });
  await built.store.catalog.sync();
  const server = createServer(built.app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const login = await fetch(`${base}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "owner@example.com", password: "correct horse battery" }),
  });
  const token = ((await login.json()) as { token: string }).token;
  return { built, stub, repos, config, graph, ai, base, server, token };
}

const call = async (h: Harness, method: string, path: string, body?: unknown, auth = true) => {
  const res = await fetch(`${h.base}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(auth ? { Authorization: `Bearer ${h.token}` } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let json: any = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  return { status: res.status, body: json, text };
};

const connectBody = { token: TOKEN, phoneNumberId: PHONE_ID, appSecret: APP_SECRET };

async function close(h: Harness): Promise<void> {
  await new Promise<void>((resolve) => h.server.close(() => resolve()));
}

describe("settings: access and defaults", () => {
  let h: Harness;
  beforeAll(async () => {
    h = await harness();
  });
  afterAll(async () => close(h));

  it("requires the owner login", async () => {
    expect((await call(h, "GET", "/settings", undefined, false)).status).toBe(401);
    expect((await call(h, "PUT", "/settings/whatsapp", connectBody, false)).status).toBe(401);
    expect((await call(h, "PUT", "/settings/ai", {}, false)).status).toBe(401);
  });

  it("starts on the test engine and the built-in demo AI, with no secrets in the view", async () => {
    const { body } = await call(h, "GET", "/settings");
    expect(body.settings.whatsapp).toMatchObject({
      mode: "test",
      source: "none",
      hasToken: false,
      hasAppSecret: false,
      webhookPath: "/webhooks/whatsapp",
    });
    expect(body.settings.ai).toMatchObject({ mode: "test", source: "none", hasApiKey: false });
    expect(body.settings.business).toMatchObject({ storeName: "Test Store", deliveryFee: 200, freeDeliveryAbove: 3000 });
    expect(body.settings.automation.mode).toBe("review");
  });
});

describe("settings: connect WhatsApp", () => {
  let h: Harness;
  beforeAll(async () => {
    h = await harness();
  });
  afterAll(async () => close(h));

  it("explains what is wrong with a token or number before saving anything", async () => {
    const wrongToken = await call(h, "POST", "/settings/whatsapp/check", { token: `${TOKEN}x`, phoneNumberId: PHONE_ID });
    expect(wrongToken.status).toBe(422);
    expect(wrongToken.body.error.code).toBe("whatsapp_token_rejected");

    const wrongId = await call(h, "POST", "/settings/whatsapp/check", { token: TOKEN, phoneNumberId: "999999999999" });
    expect(wrongId.status).toBe(422);
    expect(wrongId.body.error.code).toBe("whatsapp_number_not_found");

    const notDigits = await call(h, "POST", "/settings/whatsapp/check", { token: TOKEN, phoneNumberId: "+92 300 1234567" });
    expect(notDigits.status).toBe(400);
    expect(notDigits.body.error.message).toContain("Phone number ID");

    const ok = await call(h, "POST", "/settings/whatsapp/check", { token: TOKEN, phoneNumberId: PHONE_ID });
    expect(ok.body.result).toEqual({ displayPhoneNumber: "+92 300 1234567", verifiedName: "Candy Bra", qualityRating: "GREEN" });
    expect((await call(h, "GET", "/settings")).body.settings.whatsapp.mode).toBe("test"); // a check changes nothing
  });

  it("refuses incomplete or malformed values without calling Meta", async () => {
    const before = h.graph.calls.length;
    for (const [bad, text] of [
      [{ ...connectBody, token: "short" }, "token looks too short"],
      [{ ...connectBody, appSecret: "" }, "App secret"],
      [{ ...connectBody, appSecret: "tiny" }, "App secret looks wrong"],
      [{ ...connectBody, phoneNumberId: "abc" }, "digits only"],
      [{ ...connectBody, businessAccountId: "abc" }, "Business account ID"],
      [{ ...connectBody, verifyToken: "no spaces allowed" }, "Verify token"],
    ] as const) {
      const res = await call(h, "PUT", "/settings/whatsapp", bad);
      expect(res.status, JSON.stringify(bad)).toBe(400);
      expect(res.body.error.message).toContain(text);
    }
    expect(h.graph.calls.length).toBe(before);
  });

  it("with no store connected, connecting a number says there was nothing to sync", async () => {
    const res = await call(h, "PUT", "/settings/whatsapp", connectBody);
    expect(res.status).toBe(200);
    expect(res.body.catalogue).toEqual({ ran: false, productsUpserted: 0, productsSeen: 0, errors: [] });
    await call(h, "DELETE", "/settings/whatsapp");
  });

  it("goes live at once, stores the secrets encrypted, and syncs the catalogue automatically", async () => {
    await call(h, "PUT", "/store/connection", { url: "shop.example.com" });
    expect((await call(h, "GET", "/store/products")).body.products).toHaveLength(2);
    await h.built.store.orders; // (store connected; products are the shop's)

    const res = await call(h, "PUT", "/settings/whatsapp", { ...connectBody, businessAccountId: "112233445566" });
    expect(res.status).toBe(200);
    expect(res.body.whatsapp).toMatchObject({
      mode: "live",
      source: "dashboard",
      phoneNumberId: PHONE_ID,
      businessAccountId: "112233445566",
      displayPhoneNumber: "+92 300 1234567",
      verifiedName: "Candy Bra",
      hasToken: true,
      hasAppSecret: true,
    });
    expect(res.body.whatsapp.tokenHint).toBe(`…${TOKEN.slice(-4)}`);
    expect(res.body.whatsapp.verifyToken).toMatch(/^[A-Za-z0-9_-]{8,}$/); // generated for the owner to paste into Meta
    // The catalogue was pulled from the connected store the moment the number connected.
    expect(res.body.catalogue).toMatchObject({ ran: true, productsUpserted: 2, productsSeen: 2, errors: [] });

    // Nothing secret goes to the browser or sits unencrypted in the database.
    expect(res.text).not.toContain(TOKEN);
    expect(res.text).not.toContain(APP_SECRET);
    const raw = (await h.repos.aiSettings.get("settings.whatsapp")) ?? "";
    expect(raw).toContain("tokenEnc");
    expect(raw).not.toContain(TOKEN);
    expect(raw).not.toContain(APP_SECRET);

    // The running server switched engines: no restart.
    expect(h.built.whatsapp.name).toBe("cloud-api");
    const ready = (await (await fetch(`${h.base}/ready`)).json()) as { mode: string; checks: { whatsappEngine: string }; configWarnings: string[] };
    expect(ready.mode).toBe("live");
    expect(ready.checks.whatsappEngine).toBe("cloud-api");
    expect(ready.configWarnings.some((w) => w.startsWith("WhatsApp"))).toBe(false);
    expect(((await call(h, "GET", "/metrics")).body as { mode: string }).mode).toBe("live");
  });

  it("the live webhook uses the verify token and app secret that were just saved", async () => {
    const view = (await call(h, "GET", "/settings")).body.settings.whatsapp;
    const verify = (token: string) =>
      fetch(`${h.base}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=${encodeURIComponent(token)}&hub.challenge=abc123`);
    const accepted = await verify(view.verifyToken);
    expect(accepted.status).toBe(200);
    expect(await accepted.text()).toBe("abc123");
    expect((await verify("wrong-token")).status).toBe(403);

    const payload = JSON.stringify({ object: "whatsapp_business_account", entry: [] });
    const sign = (secret: string) => `sha256=${createHmac("sha256", secret).update(payload).digest("hex")}`;
    const post = (signature: string) =>
      fetch(`${h.base}/webhooks/whatsapp`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-hub-signature-256": signature },
        body: payload,
      });
    expect((await post(sign(APP_SECRET))).status).toBe(200);
    expect((await post(sign("another-secret-another-secret-12"))).status).toBe(401);
  });

  it("keeps a saved connection across a restart and can be disconnected", async () => {
    // "Restart": a new app on the same database, then init() as index.ts does at boot.
    const restarted = await harness({ repos: h.repos });
    expect(restarted.built.whatsapp.name).toBe("stub");
    await restarted.built.settings.init();
    expect(restarted.built.whatsapp.name).toBe("cloud-api");
    const view = (await call(restarted, "GET", "/settings")).body.settings.whatsapp;
    expect(view).toMatchObject({ mode: "live", source: "dashboard", phoneNumberId: PHONE_ID, hasToken: true });
    await close(restarted);

    const off = await call(h, "DELETE", "/settings/whatsapp");
    expect(off.body.whatsapp).toMatchObject({ mode: "test", source: "none", hasToken: false, hasAppSecret: false });
    expect(h.built.whatsapp.name).toBe("stub");
    expect(h.config.whatsapp.token).toBe("");
    expect((await h.repos.aiSettings.get("settings.whatsapp")) ?? "").toBe("");
    const afterRestart = await harness({ repos: h.repos });
    await afterRestart.built.settings.init();
    expect(afterRestart.built.whatsapp.name).toBe("stub");
    await close(afterRestart);
  });

  it("re-saving without retyping the secrets keeps them", async () => {
    await call(h, "PUT", "/settings/whatsapp", connectBody);
    const first = (await call(h, "GET", "/settings")).body.settings.whatsapp.verifyToken;
    const again = await call(h, "PUT", "/settings/whatsapp", { phoneNumberId: PHONE_ID, businessAccountId: "" });
    expect(again.status).toBe(200);
    expect(again.body.whatsapp.verifyToken).toBe(first);
    expect(again.body.whatsapp.hasToken).toBe(true);
    expect(again.body.whatsapp.hasAppSecret).toBe(true);
  });
});

describe("settings: connect the AI", () => {
  let h: Harness;
  beforeAll(async () => {
    h = await harness();
  });
  afterAll(async () => close(h));

  const body = { baseUrl: "https://api.openai.com/v1/", apiKey: AI_KEY, chatModel: "gpt-4o-mini" };

  it("tests the provider with one chat request and explains failures", async () => {
    const ok = await call(h, "POST", "/settings/ai/check", body);
    expect(ok.body.result).toEqual({ reply: "OK" });
    const sent = h.ai.calls[0];
    expect(sent.url).toBe("https://api.openai.com/v1/chat/completions");
    expect(sent.auth).toBe(`Bearer ${AI_KEY}`);
    expect(sent.body.model).toBe("gpt-4o-mini");

    const wrongKey = await call(h, "POST", "/settings/ai/check", { ...body, apiKey: "sk-wrong-key-123456" });
    expect(wrongKey.status).toBe(422);
    expect(wrongKey.body.error.message).toContain("rejected the API key");

    expect((await call(h, "POST", "/settings/ai/check", { ...body, apiKey: "" })).status).toBe(400);
    expect((await call(h, "POST", "/settings/ai/check", { ...body, baseUrl: "" })).status).toBe(400);
    expect((await call(h, "GET", "/settings")).body.settings.ai.mode).toBe("test"); // checking changes nothing
  });

  it("refuses an address that points at a private network", async () => {
    // No aiFetch override here: this uses the production guarded fetch.
    const guarded = await harnessWithoutAiFetch();
    const res = await call(guarded, "POST", "/settings/ai/check", { ...body, baseUrl: "http://127.0.0.1:9/v1" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("ai_unsafe_url");
    await close(guarded);
  });

  it("switches the assistant to the provider live and keeps the key encrypted", async () => {
    expect(h.built.ai.providers.chat.kind).toBe("fixture");
    const res = await call(h, "PUT", "/settings/ai", body);
    expect(res.status).toBe(200);
    expect(res.body.ai).toMatchObject({
      mode: "live",
      source: "dashboard",
      baseUrl: "https://api.openai.com/v1",
      hasApiKey: true,
      keyHint: `…${AI_KEY.slice(-4)}`,
      chatModel: "gpt-4o-mini",
    });
    expect(res.text).not.toContain(AI_KEY);
    const raw = (await h.repos.aiSettings.get("settings.ai")) ?? "";
    expect(raw).toContain("apiKeyEnc");
    expect(raw).not.toContain(AI_KEY);

    // The same provider bundle the assistant already holds now talks HTTP.
    expect(h.built.ai.providers.chat.kind).toBe("http");
    expect(h.built.ai.providers.ocr.kind).toBe("http");
    expect((await call(h, "GET", "/ai/status")).body.status.providers.chat).toBe("http");

    // Saving again without retyping the key keeps it.
    const again = await call(h, "PUT", "/settings/ai", { chatModel: "gpt-4o" });
    expect(again.status).toBe(200);
    expect(again.body.ai).toMatchObject({ hasApiKey: true, chatModel: "gpt-4o" });
  });

  it("survives a restart and goes back to the demo AI when disconnected", async () => {
    const restarted = await harness({ repos: h.repos });
    expect(restarted.built.ai.providers.chat.kind).toBe("fixture");
    await restarted.built.settings.init();
    expect(restarted.built.ai.providers.chat.kind).toBe("http");
    await close(restarted);

    const off = await call(h, "DELETE", "/settings/ai");
    expect(off.body.ai).toMatchObject({ mode: "test", source: "none", hasApiKey: false });
    expect(h.built.ai.providers.chat.kind).toBe("fixture");
    expect(h.built.ai.providers.ocr.kind).toBe("fixture");
  });
});

async function harnessWithoutAiFetch(): Promise<Harness> {
  const config = makeConfig();
  const repos = createMemoryRepositories();
  await seedOwner(repos.users, config);
  const stub = new StubWhatsAppAdapter();
  const built = buildApp({ config, whatsapp: stub, repos, storeBackend: new FixtureStoreBackend() });
  const server = createServer(built.app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const login = await fetch(`${base}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "owner@example.com", password: "correct horse battery" }),
  });
  const token = ((await login.json()) as { token: string }).token;
  return { built, stub, repos, config, graph: fakeGraph(), ai: fakeAi(), base, server, token };
}

describe("settings: business details", () => {
  let h: Harness;
  beforeAll(async () => {
    h = await harness();
  });
  afterAll(async () => close(h));

  it("validates, applies at once to pricing and invoices, and persists", async () => {
    expect(h.built.store.orders.deliveryFeeFor(1000)).toBe(200);
    const res = await call(h, "PUT", "/settings/business", {
      storeName: "Candy",
      deliveryFee: 350,
      freeDeliveryAbove: 5000,
      paymentFreshnessMinutes: 60,
      amountTolerance: 5,
    });
    expect(res.status).toBe(200);
    expect(res.body.business).toEqual({
      storeName: "Candy",
      deliveryFee: 350,
      freeDeliveryAbove: 5000,
      paymentFreshnessMinutes: 60,
      amountTolerance: 5,
    });
    expect(h.built.store.orders.deliveryFeeFor(1000)).toBe(350);
    expect(h.built.store.orders.deliveryFeeFor(5000)).toBe(0);
    expect((await call(h, "GET", "/ai/status")).body.status).toMatchObject({ paymentFreshnessMinutes: 60, amountTolerance: 5 });

    const restarted = await harness({ repos: h.repos });
    await restarted.built.settings.init();
    expect(restarted.config.store.deliveryFee).toBe(350);
    expect(restarted.config.store.name).toBe("Candy");
    await close(restarted);
  });

  it("rejects values that make no sense and changes nothing", async () => {
    const before = (await call(h, "GET", "/settings")).body.settings.business;
    for (const bad of [{ deliveryFee: -1 }, { deliveryFee: "abc" }, { storeName: "   " }, { storeName: "x".repeat(81) }, { paymentFreshnessMinutes: 0 }]) {
      expect((await call(h, "PUT", "/settings/business", bad)).status, JSON.stringify(bad)).toBe(400);
    }
    expect((await call(h, "GET", "/settings")).body.settings.business).toEqual(before);
  });

  it("accepts a partial update", async () => {
    const res = await call(h, "PUT", "/settings/business", { deliveryFee: "400" });
    expect(res.body.business).toMatchObject({ deliveryFee: 400, storeName: "Candy" });
  });
});

describe("settings: automation mode", () => {
  const WA = "923007778888";
  const question = (id: string): InboundMessageEvent => ({
    messageId: id,
    from: WA,
    profileName: "Ayesha",
    kind: "text",
    body: "What is the price of TEST Product Alpha?",
    timestamp: Math.floor(Date.now() / 1000),
    raw: {},
  });

  it("review mode keeps every reply for the owner; auto mode sends grounded replies itself", async () => {
    const h = await harness();
    try {
      expect((await call(h, "GET", "/settings")).body.settings.automation.mode).toBe("review");
      await h.built.inbox.handleInbound(question("wamid.REVIEW1"));
      const conversation = await h.repos.conversations.findByWaId(WA);
      expect(await h.repos.drafts.list({ status: "pending", conversationId: conversation!.id })).toHaveLength(1);
      expect(h.stub.sent.filter((s) => (s.body ?? "").includes("1500"))).toHaveLength(0);

      const auto = await call(h, "PUT", "/settings/automation", { mode: "auto" });
      expect(auto.body.automation.mode).toBe("auto");
      expect(await h.built.ai.assistant.getDraftMode()).toBe(false);
      expect(await h.built.ai.assistant.getAutoReplyAll()).toBe(true);

      await h.built.inbox.handleInbound(question("wamid.AUTO1"));
      // No approval step: the grounded answer went straight to the customer.
      expect(h.stub.sent.filter((s) => (s.body ?? "").includes("PKR 1500")).length).toBeGreaterThan(0);

      const back = await call(h, "PUT", "/settings/automation", { mode: "review" });
      expect(back.body.automation.mode).toBe("review");
      expect(await h.built.ai.assistant.getDraftMode()).toBe(true);
      expect(await h.built.ai.assistant.getAutoReplyAll()).toBe(false);

      expect((await call(h, "PUT", "/settings/automation", { mode: "chaos" })).status).toBe(400);
      expect((await call(h, "PUT", "/settings/automation", {})).status).toBe(400);
    } finally {
      await close(h);
    }
  });

  it("never auto-sends a reply the grounding check flagged, even in auto mode", async () => {
    // An AI that invents a price the store never gave.
    const providers = createAiProviders(makeConfig());
    providers.chat = {
      kind: "liar-fixture",
      complete: async () => "TEST Product Alpha costs PKR 9999 if you order today.",
    };
    const h = await harness({ aiProviders: providers });
    try {
      await call(h, "PUT", "/settings/automation", { mode: "auto" });
      await h.built.inbox.handleInbound(question("wamid.FLAG1"));
      const conversation = await h.repos.conversations.findByWaId(WA);
      const pending = await h.repos.drafts.list({ status: "pending", conversationId: conversation!.id });
      const flagged = pending.find((d) => d.text.includes("9999"));
      expect(flagged).toBeDefined();
      expect(flagged!.groundingFlags.length).toBeGreaterThan(0);
      expect(h.stub.sent.filter((s) => (s.body ?? "").includes("9999"))).toHaveLength(0);
    } finally {
      await close(h);
    }
  });
});

describe("settings: audit trail", () => {
  it("records each change without any secret", async () => {
    const h = await harness();
    try {
      await call(h, "PUT", "/settings/whatsapp", connectBody);
      await call(h, "PUT", "/settings/ai", { baseUrl: "https://api.openai.com/v1", apiKey: AI_KEY });
      await call(h, "PUT", "/settings/business", { deliveryFee: 250 });
      await call(h, "PUT", "/settings/automation", { mode: "auto" });
      const entries = await h.repos.auditLog.list({ actionPrefix: "settings." });
      const actions = entries.map((e) => e.action);
      expect(actions).toEqual(
        expect.arrayContaining([
          "settings.whatsapp_connected",
          "settings.ai_connected",
          "settings.business_updated",
          "settings.automation_auto",
        ]),
      );
      const text = JSON.stringify(entries);
      for (const secret of [TOKEN, APP_SECRET, AI_KEY]) expect(text).not.toContain(secret);
    } finally {
      await close(h);
    }
  });
});
