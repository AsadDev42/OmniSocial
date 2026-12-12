// WhatsApp (Meta) catalogue tests: connecting a catalogue, adding and removing
// store products from the dashboard, what Meta is sent, what happens when Meta
// refuses something, and keeping the catalogue in step with the store. Meta's
// Graph API is an in-process fake that keeps its own item list; no network.

import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AppConfig } from "../src/config/env";
import { buildApp, type BuiltApp } from "../src/app";
import { createMemoryRepositories, type Repositories } from "../src/db/index";
import { seedOwner } from "../src/auth/auth.service";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";
import {
  FixtureStoreBackend,
  type BackendCreateOrderInput,
  type BackendCreateOrderResult,
  type StoreBackendClient,
} from "../src/store/store.backend";

const TOKEN = "EAAGm0PX4ZCpsBAFakeTokenForTestsOnly1234567890";
const PHONE_ID = "109876543210987";
const CATALOG = "123456789012345";
const TEMPLATE = "https://shop.test/product/{id}";

function makeConfig(whatsappToken = TOKEN): AppConfig {
  return {
    port: 4000,
    nodeEnv: "test",
    isProduction: false,
    databaseUrl: "",
    redisUrl: "",
    jwtSecret: "test-secret-for-catalog",
    owner: { email: "owner@example.com", password: "correct horse battery" },
    whatsapp: {
      token: whatsappToken,
      phoneNumberId: whatsappToken ? PHONE_ID : "",
      businessAccountId: "",
      verifyToken: "",
      appSecret: "",
      graphVersion: "v21.0",
    },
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

/** The test store's products with photos (except Gamma), and a way to change or hide them. */
class PhotoStore implements StoreBackendClient {
  readonly kind = "custom";
  hidden = new Set<string>();
  priceBump = 0;
  private readonly inner = new FixtureStoreBackend();

  async listProducts() {
    return (await this.inner.listProducts())
      .filter((p) => !this.hidden.has(p.id))
      .map((p) => ({
        ...p,
        price: p.price + this.priceBump,
        imageUrl: p.id === "test-prod-gamma" ? undefined : `https://img.test/${p.id}.jpg`,
      }));
  }
  getProduct(id: string) {
    return this.inner.getProduct(id);
  }
  createOrder(input: BackendCreateOrderInput): Promise<BackendCreateOrderResult> {
    return this.inner.createOrder(input);
  }
}

interface MetaCall {
  method: string;
  path: string;
  query: string;
  body: Record<string, string>;
  auth: string;
}

/** A fake Meta Graph API that keeps the catalogue's items, like Meta does. */
function fakeMeta() {
  const state = {
    items: new Map<string, Record<string, any>>(),
    calls: [] as MetaCall[],
    reject: new Set<string>(),
    unplacedError: false,
    visibilityFails: false,
    denyPermission: false,
    down: false,
  };
  const reply = (status: number, data: unknown) => new Response(JSON.stringify(data), { status });
  const fn = (async (url: string, init?: RequestInit) => {
    if (state.down) throw new TypeError("network down");
    const parsed = new URL(String(url));
    const path = parsed.pathname.replace(/^\/v[\d.]+\//, "");
    const method = init?.method ?? "GET";
    const auth = String((init?.headers as Record<string, string> | undefined)?.Authorization ?? "");
    const body = init?.body ? Object.fromEntries(new URLSearchParams(String(init.body))) : {};
    state.calls.push({ method, path, query: parsed.search, body, auth });

    if (auth !== `Bearer ${TOKEN}`) return reply(401, { error: { message: "Invalid OAuth access token.", code: 190 } });
    if (state.denyPermission) return reply(400, { error: { message: "(#200) Requires catalog_management permission", code: 200 } });

    if (method === "GET" && path === CATALOG) return reply(200, { name: "Candy Catalog", product_count: state.items.size, id: CATALOG });
    if (method === "GET" && path === `${CATALOG}/products`) {
      return reply(200, { data: [...state.items.keys()].map((id) => ({ retailer_id: id })), paging: {} });
    }
    if (method === "POST" && path === `${CATALOG}/items_batch`) {
      const requests = JSON.parse(body.requests) as Array<{ method: string; data: Record<string, any> }>;
      const validation: Array<Record<string, unknown>> = [];
      for (const r of requests) {
        if (r.method === "DELETE") {
          state.items.delete(r.data.id);
        } else if (state.reject.has(r.data.id)) {
          validation.push({ retailer_id: r.data.id, errors: [{ message: "Image could not be fetched" }] });
        } else {
          state.items.set(r.data.id, r.data);
        }
      }
      if (state.unplacedError) validation.push({ errors: [{ message: "Something is wrong with this batch" }] });
      return reply(200, { handles: ["handle-1"], validation_status: validation });
    }
    if (method === "POST" && path === `${PHONE_ID}/whatsapp_commerce_settings`) {
      return state.visibilityFails
        ? reply(400, { error: { message: "(#100) This catalogue is not connected to your WhatsApp account", code: 100 } })
        : reply(200, { success: true });
    }
    return reply(400, { error: { message: "Unsupported request", code: 100 } });
  }) as typeof fetch;
  return { fetch: fn, state };
}

interface Harness {
  built: BuiltApp;
  meta: ReturnType<typeof fakeMeta>;
  store: PhotoStore;
  repos: Repositories;
  base: string;
  server: Server;
  token: string;
  call: (method: string, path: string, body?: unknown, auth?: boolean) => Promise<{ status: number; body: Record<string, any> }>;
}

async function harness(options: { whatsappToken?: string; repos?: Repositories } = {}): Promise<Harness> {
  const config = makeConfig(options.whatsappToken);
  const repos = options.repos ?? createMemoryRepositories();
  await seedOwner(repos.users, config);
  const meta = fakeMeta();
  const store = new PhotoStore();
  const built = buildApp({ config, whatsapp: new StubWhatsAppAdapter(), repos, storeBackend: store, graphFetch: meta.fetch });
  await built.store.catalog.sync();
  await built.whatsappCatalog.init();
  const server = createServer(built.app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const login = await fetch(`${base}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "owner@example.com", password: "correct horse battery" }),
  });
  const token = ((await login.json()) as { token: string }).token;
  const call: Harness["call"] = async (method, path, body, auth = true) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(auth ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    return { status: res.status, body: (await res.json()) as Record<string, any> };
  };
  return { built, meta, store, repos, base, server, token, call };
}

const servers: Server[] = [];
async function setup(options: Parameters<typeof harness>[0] = {}): Promise<Harness> {
  const h = await harness(options);
  servers.push(h.server);
  return h;
}
afterAll(async () => {
  await Promise.all(servers.map((s) => new Promise<void>((resolve) => s.close(() => resolve()))));
});

const connect = (h: Harness) => h.built.whatsappCatalog.connect({ catalogId: CATALOG, productUrlTemplate: TEMPLATE });
const batches = (h: Harness) => h.meta.state.calls.filter((c) => c.path === `${CATALOG}/items_batch`);

describe("connecting a catalogue", () => {
  it("asks Meta about the Catalog ID with the WhatsApp token and shows its name", async () => {
    const h = await setup();
    expect(await h.built.whatsappCatalog.check(CATALOG)).toEqual({ name: "Candy Catalog", productCount: 0 });
    expect(h.meta.state.calls[0]).toMatchObject({ method: "GET", path: CATALOG, auth: `Bearer ${TOKEN}` });
    expect(h.meta.state.calls[0].query).toBe("?fields=name,product_count");
  });

  it("explains each way Meta can say no", async () => {
    const h = await setup();
    await expect(h.built.whatsappCatalog.check("abc")).rejects.toMatchObject({ httpStatus: 400, code: "bad_request" });
    await expect(h.built.whatsappCatalog.check("999999999999")).rejects.toMatchObject({ code: "catalog_not_found", httpStatus: 422 });

    h.meta.state.denyPermission = true;
    await expect(h.built.whatsappCatalog.check(CATALOG)).rejects.toMatchObject({
      code: "catalog_permission",
      message: expect.stringContaining("catalog_management"),
    });
    h.meta.state.denyPermission = false;

    h.meta.state.down = true;
    await expect(h.built.whatsappCatalog.check(CATALOG)).rejects.toMatchObject({ code: "whatsapp_unreachable", httpStatus: 502 });
  });

  it("needs the WhatsApp number connected first, because it uses the same token", async () => {
    const h = await setup({ whatsappToken: "" });
    await expect(h.built.whatsappCatalog.check(CATALOG)).rejects.toMatchObject({ code: "whatsapp_not_connected", httpStatus: 409 });
    expect(h.built.whatsappCatalog.view().whatsappReady).toBe(false);
    expect(h.meta.state.calls).toHaveLength(0);
  });

  it("saves it, switches it on for the number, and remembers it after a restart", async () => {
    const repos = createMemoryRepositories();
    const h = await setup({ repos });
    expect(h.built.whatsappCatalog.view().connected).toBe(false);

    const result = await connect(h);
    expect(result.visibleInChats).toBe(true);
    expect(result.catalog).toMatchObject({ connected: true, catalogId: CATALOG, name: "Candy Catalog", productUrlTemplate: TEMPLATE });
    const switchOn = h.meta.state.calls.find((c) => c.path === `${PHONE_ID}/whatsapp_commerce_settings`);
    expect(switchOn).toMatchObject({ method: "POST", query: "?is_catalog_visible=true" });

    const restarted = await setup({ repos });
    expect(restarted.built.whatsappCatalog.view()).toMatchObject({ connected: true, catalogId: CATALOG, productUrlTemplate: TEMPLATE });
  });

  it("keeps the catalogue even when Meta will not switch it on for the number, and says why", async () => {
    const h = await setup();
    h.meta.state.visibilityFails = true;
    const result = await connect(h);
    expect(result.catalog.connected).toBe(true);
    expect(result.visibleInChats).toBe(false);
    expect(result.visibilityNote).toContain("not connected to your WhatsApp account");
  });

  it("refuses a product page address that is not a web address", async () => {
    const h = await setup();
    await expect(h.built.whatsappCatalog.connect({ catalogId: CATALOG, productUrlTemplate: "not a url/{id}" })).rejects.toMatchObject({
      httpStatus: 400,
    });
    expect(h.built.whatsappCatalog.view().connected).toBe(false);
  });

  it("forgets the catalogue without touching Meta's items", async () => {
    const h = await setup();
    await connect(h);
    await h.built.whatsappCatalog.add({ productIds: ["test-prod-alpha"] });
    const view = await h.built.whatsappCatalog.disconnect();
    expect(view.connected).toBe(false);
    expect(h.meta.state.items.has("test-prod-alpha")).toBe(true);
    await expect(h.built.whatsappCatalog.add({ productIds: ["test-prod-alpha"] })).rejects.toMatchObject({ code: "catalog_not_connected" });
  });
});

describe("adding and removing products", () => {
  it("lists every store product with whether it is in the catalogue and what stops it going in", async () => {
    const h = await setup();
    await connect(h);
    const list = await h.built.whatsappCatalog.products();
    // The hidden product (Delta) is not offered.
    expect(list.map((p) => p.id).sort()).toEqual(["test-prod-alpha", "test-prod-beta", "test-prod-gamma"]);
    expect(list.find((p) => p.id === "test-prod-alpha")).toMatchObject({ published: false, problem: undefined, price: 1500 });
    expect(list.find((p) => p.id === "test-prod-gamma")?.problem).toContain("Needs a photo");
  });

  it("sends Meta the product the way Meta wants it", async () => {
    const h = await setup();
    await connect(h);
    const change = await h.built.whatsappCatalog.add({ productIds: ["test-prod-alpha", "test-prod-beta"] });
    expect(change).toEqual({ requested: 2, sent: 2, failed: [] });

    const call = batches(h)[0];
    expect(call).toMatchObject({ method: "POST", body: { item_type: "PRODUCT_ITEM", allow_upsert: "true" } });
    expect(h.meta.state.items.get("test-prod-alpha")).toMatchObject({
      id: "test-prod-alpha",
      title: "TEST Product Alpha",
      availability: "in stock",
      condition: "new",
      price: "1500 PKR",
      link: "https://shop.test/product/test-prod-alpha",
      image_link: "https://img.test/test-prod-alpha.jpg",
      brand: "Test Store",
    });
    // A product with options lists them, since the catalogue holds one item per product.
    expect(h.meta.state.items.get("test-prod-beta")?.description).toContain("Options: Small, Medium, Large");

    const list = await h.built.whatsappCatalog.products();
    expect(list.filter((p) => p.published).map((p) => p.id).sort()).toEqual(["test-prod-alpha", "test-prod-beta"]);
    expect(h.built.whatsappCatalog.view().publishedCount).toBe(2);
  });

  it("does not send a product that cannot be accepted, and says why", async () => {
    const h = await setup();
    await connect(h);
    const change = await h.built.whatsappCatalog.add({ productIds: ["test-prod-gamma", "test-prod-delta"] });
    expect(change.sent).toBe(0);
    expect(change.failed.map((f) => f.productId).sort()).toEqual(["test-prod-delta", "test-prod-gamma"]);
    expect(change.failed.find((f) => f.productId === "test-prod-delta")?.reason).toContain("Hidden");
    expect(batches(h)).toHaveLength(0);
  });

  it("adds everything that can be added with one request", async () => {
    const h = await setup();
    await connect(h);
    const change = await h.built.whatsappCatalog.add({ all: true });
    // Alpha and Beta; Gamma has no photo, Delta is hidden.
    expect(change.sent).toBe(2);
    expect(batches(h)).toHaveLength(1);
    expect([...h.meta.state.items.keys()].sort()).toEqual(["test-prod-alpha", "test-prod-beta"]);
  });

  it("reports the products Meta refuses and records only the ones it took", async () => {
    const h = await setup();
    await connect(h);
    h.meta.state.reject.add("test-prod-alpha");
    const change = await h.built.whatsappCatalog.add({ productIds: ["test-prod-alpha", "test-prod-beta"] });
    expect(change.sent).toBe(1);
    expect(change.failed).toEqual([{ productId: "test-prod-alpha", name: "TEST Product Alpha", reason: "Image could not be fetched" }]);
    const published = (await h.built.whatsappCatalog.products()).filter((p) => p.published).map((p) => p.id);
    expect(published).toEqual(["test-prod-beta"]);
  });

  it("never reports success for an error Meta did not tie to a product", async () => {
    const h = await setup();
    await connect(h);
    h.meta.state.unplacedError = true;
    const change = await h.built.whatsappCatalog.add({ productIds: ["test-prod-alpha", "test-prod-beta"] });
    expect(change.sent).toBe(0);
    expect(change.failed).toHaveLength(2);
    expect(change.failed[0].reason).toBe("Something is wrong with this batch");
    expect(h.built.whatsappCatalog.view().publishedCount).toBe(0);
  });

  it("removes products from the catalogue, one or all", async () => {
    const h = await setup();
    await connect(h);
    await h.built.whatsappCatalog.add({ all: true });
    expect(h.meta.state.items.size).toBe(2);

    const one = await h.built.whatsappCatalog.remove({ productIds: ["test-prod-alpha"] });
    expect(one).toEqual({ requested: 1, sent: 1, failed: [] });
    expect([...h.meta.state.items.keys()]).toEqual(["test-prod-beta"]);
    const del = JSON.parse(batches(h)[1].body.requests);
    expect(del).toEqual([{ method: "DELETE", data: { id: "test-prod-alpha" } }]);

    const rest = await h.built.whatsappCatalog.remove({ all: true });
    expect(rest.sent).toBe(1);
    expect(h.meta.state.items.size).toBe(0);
    expect(h.built.whatsappCatalog.view().publishedCount).toBe(0);

    // Nothing left to remove: Meta is not even asked.
    const calls = batches(h).length;
    expect((await h.built.whatsappCatalog.remove({ all: true })).sent).toBe(0);
    expect(batches(h)).toHaveLength(calls);
  });

  it("can still remove a product the store no longer has", async () => {
    const h = await setup();
    await connect(h);
    await h.built.whatsappCatalog.add({ productIds: ["test-prod-alpha"] });
    const change = await h.built.whatsappCatalog.remove({ productIds: ["deleted-in-store"] });
    expect(change.sent).toBe(1);
    expect(JSON.parse(batches(h)[1].body.requests)).toEqual([{ method: "DELETE", data: { id: "deleted-in-store" } }]);
  });
});

describe("checking with Meta", () => {
  it("makes the list match what Meta really holds", async () => {
    const h = await setup();
    await connect(h);
    await h.built.whatsappCatalog.add({ all: true });
    // Someone removed Beta in Commerce Manager, and added a product this tool does not know.
    h.meta.state.items.delete("test-prod-beta");
    h.meta.state.items.set("made-elsewhere", { id: "made-elsewhere" });

    expect(await h.built.whatsappCatalog.refresh()).toEqual({ inCatalog: 1 });
    const published = (await h.built.whatsappCatalog.products()).filter((p) => p.published).map((p) => p.id);
    expect(published).toEqual(["test-prod-alpha"]);
  });
});

describe("keeping the catalogue in step with the store", () => {
  const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

  it("re-sends the new price after a store sync", async () => {
    const h = await setup();
    await connect(h);
    await h.built.whatsappCatalog.add({ productIds: ["test-prod-alpha"] });
    expect(h.meta.state.items.get("test-prod-alpha")?.price).toBe("1500 PKR");

    h.store.priceBump = 100;
    await h.built.store.catalog.sync();
    await settle();
    expect(h.meta.state.items.get("test-prod-alpha")?.price).toBe("1600 PKR");
  });

  it("takes a product out of the catalogue when the store stops selling it", async () => {
    const h = await setup();
    await connect(h);
    await h.built.whatsappCatalog.add({ all: true });

    h.store.hidden.add("test-prod-beta");
    await h.built.store.catalog.sync();
    await settle();
    expect([...h.meta.state.items.keys()]).toEqual(["test-prod-alpha"]);
    expect(h.built.whatsappCatalog.view().publishedCount).toBe(1);
  });

  it("does nothing when nothing was added, and never fails the sync when Meta is down", async () => {
    const h = await setup();
    await connect(h);
    const before = h.meta.state.calls.length;
    await h.built.store.catalog.sync();
    await settle();
    expect(h.meta.state.calls).toHaveLength(before);

    await h.built.whatsappCatalog.add({ productIds: ["test-prod-alpha"] });
    h.meta.state.down = true;
    const sync = await h.built.store.catalog.sync();
    await settle();
    expect(sync.errors).toEqual([]);
    const view = h.built.whatsappCatalog.view();
    expect(view.publishedCount).toBe(1); // still believed to be there
    expect(view.lastError).toContain("Could not reach Meta");

    // The next successful sync clears the warning.
    h.meta.state.down = false;
    await h.built.store.catalog.sync();
    await settle();
    expect(h.built.whatsappCatalog.view().lastError).toBeUndefined();
  });
});

describe("catalogue routes", () => {
  let h: Harness;
  beforeAll(async () => {
    h = await setup();
  });

  it("needs the owner to be signed in", async () => {
    for (const [method, path, body] of [
      ["GET", "/settings/catalog", undefined],
      ["POST", "/settings/catalog/check", { catalogId: CATALOG }],
      ["PUT", "/settings/catalog", { catalogId: CATALOG }],
      ["DELETE", "/settings/catalog", undefined],
      ["POST", "/settings/catalog/add", { all: true }],
      ["POST", "/settings/catalog/remove", { all: true }],
      ["POST", "/settings/catalog/refresh", {}],
    ] as const) {
      expect((await h.call(method, path, body, false)).status).toBe(401);
    }
    expect(h.meta.state.calls).toHaveLength(0);
  });

  it("walks from nothing to products in WhatsApp", async () => {
    const start = await h.call("GET", "/settings/catalog");
    expect(start.status).toBe(200);
    expect(start.body.catalog).toMatchObject({ connected: false, whatsappReady: true });
    expect(start.body.products).toHaveLength(3);

    expect((await h.call("POST", "/settings/catalog/add", { all: true })).status).toBe(409); // not connected yet

    const check = await h.call("POST", "/settings/catalog/check", { catalogId: CATALOG });
    expect(check.body.result).toEqual({ name: "Candy Catalog", productCount: 0 });
    expect((await h.call("POST", "/settings/catalog/check", { catalogId: "x" })).status).toBe(400);

    const saved = await h.call("PUT", "/settings/catalog", { catalogId: CATALOG, productUrlTemplate: TEMPLATE });
    expect(saved.status).toBe(200);
    expect(saved.body).toMatchObject({ visibleInChats: true, catalog: { connected: true, name: "Candy Catalog" } });

    const added = await h.call("POST", "/settings/catalog/add", { productIds: ["test-prod-alpha"] });
    expect(added.status).toBe(200);
    expect(added.body.change).toEqual({ requested: 1, sent: 1, failed: [] });
    expect(added.body.products.find((p: { id: string }) => p.id === "test-prod-alpha").published).toBe(true);
    expect(added.body.catalog.publishedCount).toBe(1);

    const refreshed = await h.call("POST", "/settings/catalog/refresh", {});
    expect(refreshed.body.result).toEqual({ inCatalog: 1 });

    const removed = await h.call("POST", "/settings/catalog/remove", { productIds: ["test-prod-alpha"] });
    expect(removed.body.change.sent).toBe(1);
    expect(removed.body.catalog.publishedCount).toBe(0);

    expect((await h.call("DELETE", "/settings/catalog")).body.catalog.connected).toBe(false);
  });

  it("asks for at least one product", async () => {
    await h.call("PUT", "/settings/catalog", { catalogId: CATALOG, productUrlTemplate: TEMPLATE });
    for (const body of [{}, { productIds: [] }, { productIds: [1, 2] }, { all: "yes" }]) {
      const res = await h.call("POST", "/settings/catalog/add", body);
      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe("Choose at least one product");
    }
  });

  it("records the changes in the audit trail", async () => {
    const entries = (await h.call("GET", "/audit")).body.entries as Array<{ action: string }>;
    const actions = entries.map((e) => e.action);
    expect(actions).toEqual(expect.arrayContaining(["settings.catalog_connected", "settings.catalog_add", "settings.catalog_remove"]));
    expect(JSON.stringify(entries)).not.toContain(TOKEN);
  });
});
