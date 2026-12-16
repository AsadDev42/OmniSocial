// "Connect your store" tests: the SSRF-guarded fetch, the secret box, the
// Shopify / WooCommerce / custom connectors, and the whole HTTP flow
// (preview, connect, restart, disconnect). No network: every store is a
// canned response behind a fake fetch.

import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AppConfig } from "../src/config/env";
import { STORE_FIXTURE_WARNING } from "../src/config/validate";
import { buildApp } from "../src/app";
import { createMemoryRepositories, type Repositories } from "../src/db/index";
import { seedOwner } from "../src/auth/auth.service";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";
import {
  RemoteFetchError,
  assertSafeUrl,
  createSafeFetch,
  isPrivateAddress,
  parseStoreUrl,
} from "../src/lib/safe-fetch";
import { decryptSecret, encryptSecret } from "../src/lib/secret-box";
import {
  WooCommerceBackend,
  detectConnector,
  htmlToText,
  mapShopifyProduct,
  mapWooProduct,
} from "../src/store/connectors";
import type { FetchLike } from "../src/store/store.backend";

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

// ---- fake store plumbing -----------------------------------------------------

interface Canned {
  status?: number;
  json?: unknown;
  text?: string;
  headers?: Record<string, string>;
}
type Handler = Canned | ((url: string, headers: Record<string, string>) => Canned);

/** Answers by longest matching URL prefix; anything else is a 404. */
function fakeFetch(routes: Record<string, Handler>): FetchLike & { calls: Array<{ url: string; headers: Record<string, string> }> } {
  const prefixes = Object.keys(routes).sort((a, b) => b.length - a.length);
  const calls: Array<{ url: string; headers: Record<string, string> }> = [];
  const fn = (async (url: string, init?: { headers?: Record<string, string> }) => {
    const headers = init?.headers ?? {};
    calls.push({ url, headers });
    const prefix = prefixes.find((p) => url.startsWith(p));
    const handler = prefix ? routes[prefix] : undefined;
    const canned: Canned = typeof handler === "function" ? handler(url, headers) : (handler ?? { status: 404, text: "not found" });
    const status = canned.status ?? 200;
    const text = canned.text ?? JSON.stringify(canned.json ?? {});
    const responseHeaders = new Map(Object.entries(canned.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => JSON.parse(text) as unknown,
      text: async () => text,
      headers: { get: (name: string) => responseHeaders.get(name.toLowerCase()) ?? null },
    };
  }) as FetchLike & { calls: typeof calls };
  fn.calls = calls;
  return fn;
}

const SHOPIFY_PRODUCTS = {
  products: [
    {
      id: 1,
      title: "Silk Scarf",
      body_html: "<p>Soft &amp; light</p>",
      product_type: "Scarves",
      images: [{ src: "https://cdn.example.com/scarf.png" }],
      variants: [{ id: 11, title: "Default Title", sku: "", price: "1500.00", available: true }],
    },
    {
      id: 2,
      title: "Kurta",
      body_html: "",
      images: [],
      variants: [
        { id: 21, title: "S", sku: "K-S", price: "3000.00", available: true },
        { id: 22, title: "M", sku: "K-S", price: "3200.00", available: false },
      ],
    },
  ],
};

function shopifyStore(host = "shop.example.com", products: unknown[] = SHOPIFY_PRODUCTS.products) {
  return {
    [`https://${host}/products.json`]: { json: { products } },
    [`https://${host}/meta.json`]: {
      json: { name: "Example Shop", currency: "PKR", published_products_count: products.length },
    },
  };
}

// ---- safe fetch --------------------------------------------------------------

describe("store address guard", () => {
  it("classifies private, loopback, link-local and public addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.9", "172.31.255.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "::ffff:7f00:1"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
    for (const ip of ["93.184.216.34", "8.8.8.8", "172.32.0.1", "2606:4700:4700::1111"]) {
      expect(isPrivateAddress(ip), ip).toBe(false);
    }
  });

  it("parses what an owner types and rejects unsafe forms", () => {
    expect(parseStoreUrl("shop.example.com/").toString()).toBe("https://shop.example.com/");
    expect(parseStoreUrl(" http://shop.example.com/shop ").protocol).toBe("http:");
    expect(() => parseStoreUrl("")).toThrow(RemoteFetchError);
    expect(() => parseStoreUrl("ftp://shop.example.com")).toThrow(/http/);
    expect(() => parseStoreUrl("https://user:pass@shop.example.com")).toThrow(/username/);
  });

  it("blocks hostnames that resolve to private addresses unless allowed", async () => {
    const lookupFn = async (host: string) => (host === "evil.example" ? ["10.0.0.5"] : ["93.184.216.34"]);
    await expect(assertSafeUrl(new URL("https://evil.example"), lookupFn, false)).rejects.toMatchObject({ code: "unsafe_url" });
    await expect(assertSafeUrl(new URL("http://localhost:3000"), async () => ["127.0.0.1"], false)).rejects.toMatchObject({ code: "unsafe_url" });
    await expect(assertSafeUrl(new URL("http://[::1]/"), lookupFn, false)).rejects.toMatchObject({ code: "unsafe_url" });
    await expect(assertSafeUrl(new URL("https://good.example"), lookupFn, false)).resolves.toBeUndefined();
    await expect(assertSafeUrl(new URL("https://evil.example"), lookupFn, true)).resolves.toBeUndefined();
  });

  it("re-checks every redirect hop and caps size and hops", async () => {
    const lookupFn = async () => ["93.184.216.34"];
    const toMetadata = createSafeFetch({
      lookupFn,
      fetchImpl: async () => new Response(null, { status: 302, headers: { location: "http://169.254.169.254/latest" } }),
    });
    await expect(toMetadata("https://good.example/products.json")).rejects.toMatchObject({ code: "unsafe_url" });

    const loop = createSafeFetch({
      lookupFn,
      maxRedirects: 2,
      fetchImpl: async () => new Response(null, { status: 301, headers: { location: "https://good.example/again" } }),
    });
    await expect(loop("https://good.example/")).rejects.toMatchObject({ code: "too_many_redirects" });

    const big = createSafeFetch({ lookupFn, maxBytes: 10, fetchImpl: async () => new Response("x".repeat(500)) });
    await expect(big("https://good.example/")).rejects.toMatchObject({ code: "too_large" });

    const ok = createSafeFetch({ lookupFn, fetchImpl: async () => new Response('{"a":1}', { status: 200 }) });
    const res = await ok("https://good.example/");
    expect(res.ok).toBe(true);
    expect(await res.json()).toEqual({ a: 1 });
  });

  it("retries a failed GET once, then reports why it failed", async () => {
    const lookupFn = async () => ["93.184.216.34"];
    let calls = 0;
    const flaky = createSafeFetch({
      lookupFn,
      retryDelayMs: 0,
      fetchImpl: async () => {
        calls += 1;
        if (calls === 1) throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ECONNRESET" } });
        return new Response("{}");
      },
    });
    expect((await flaky("https://good.example/")).ok).toBe(true);
    expect(calls).toBe(2);

    let throttled = 0;
    const rateLimited = createSafeFetch({
      lookupFn,
      retryDelayMs: 0,
      fetchImpl: async () => new Response(throttled++ === 0 ? "slow down" : "{}", { status: throttled === 1 ? 429 : 200 }),
    });
    expect((await rateLimited("https://good.example/")).status).toBe(200);

    const dead = createSafeFetch({
      lookupFn,
      retryDelayMs: 0,
      fetchImpl: async () => {
        throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } });
      },
    });
    await expect(dead("https://good.example/")).rejects.toMatchObject({
      code: "unreachable",
      message: expect.stringContaining("ENOTFOUND"),
    });

    // Only GETs are retried: a POST must never be sent twice.
    let posts = 0;
    const post = createSafeFetch({
      lookupFn,
      retryDelayMs: 0,
      fetchImpl: async () => {
        posts += 1;
        throw new TypeError("fetch failed");
      },
    });
    await expect(post("https://good.example/orders", { method: "POST", body: "{}" })).rejects.toBeInstanceOf(RemoteFetchError);
    expect(posts).toBe(1);
  });

  it("drops Authorization, Cookie, and X-API-Key when a redirect leaves the origin", async () => {
    const seen: Array<Record<string, string>> = [];
    let hop = 0;
    const guarded = createSafeFetch({
      lookupFn: async () => ["93.184.216.34"],
      fetchImpl: async (_url, init) => {
        seen.push({ ...((init?.headers as Record<string, string>) ?? {}) });
        hop += 1;
        return hop === 1
          ? new Response(null, { status: 302, headers: { location: "https://other.example/data" } })
          : new Response("{}");
      },
    });
    await guarded("https://good.example/", {
      headers: {
        Authorization: "Bearer k",
        Cookie: "session=secret",
        "X-API-Key": "api-secret",
        Accept: "application/json",
      },
    });
    expect(seen[0].Authorization).toBe("Bearer k");
    expect(seen[0].Cookie).toBe("session=secret");
    expect(seen[0]["X-API-Key"]).toBe("api-secret");
    expect(seen[1].Authorization).toBeUndefined();
    expect(seen[1].Cookie).toBeUndefined();
    expect(seen[1]["X-API-Key"]).toBeUndefined();
    expect(seen[1].Accept).toBe("application/json");
  });

  it("rejects non-http(s) protocols and embedded credentials on redirect hops even when private hosts are allowed", async () => {
    const lookupFn = async () => ["93.184.216.34"];

    await expect(assertSafeUrl(new URL("file:///etc/passwd"), lookupFn, true)).rejects.toMatchObject({
      code: "unsafe_url",
    });
    await expect(assertSafeUrl(new URL("https://user:pass@good.example/"), lookupFn, true)).rejects.toMatchObject({
      code: "unsafe_url",
    });

    const toFile = createSafeFetch({
      allowPrivateHosts: true,
      lookupFn,
      fetchImpl: async () => new Response(null, { status: 302, headers: { location: "file:///etc/passwd" } }),
    });
    await expect(toFile("https://good.example/start")).rejects.toMatchObject({ code: "unsafe_url" });

    const toFtp = createSafeFetch({
      lookupFn,
      fetchImpl: async () => new Response(null, { status: 302, headers: { location: "ftp://good.example/file" } }),
    });
    await expect(toFtp("https://good.example/start")).rejects.toMatchObject({ code: "unsafe_url" });

    const toCreds = createSafeFetch({
      allowPrivateHosts: true,
      lookupFn,
      fetchImpl: async () =>
        new Response(null, { status: 302, headers: { location: "https://admin:secret@good.example/data" } }),
    });
    await expect(toCreds("https://good.example/start")).rejects.toMatchObject({ code: "unsafe_url" });
  });
});

describe("secret box", () => {
  it("round-trips, randomises, and refuses the wrong secret", () => {
    const a = encryptSecret("sk-live-123", "server-secret");
    const b = encryptSecret("sk-live-123", "server-secret");
    expect(a).not.toBe(b);
    expect(a).not.toContain("sk-live-123");
    expect(decryptSecret(a, "server-secret")).toBe("sk-live-123");
    expect(() => decryptSecret(a, "other-secret")).toThrow();
    expect(() => decryptSecret("garbage", "server-secret")).toThrow();
  });
});

// ---- connectors --------------------------------------------------------------

describe("connectors", () => {
  it("maps Shopify products: default variant folds away, duplicate SKUs fall back to ids", () => {
    const [scarf, kurta] = SHOPIFY_PRODUCTS.products.map((p) => mapShopifyProduct(p, "PKR"));
    expect(scarf).toMatchObject({
      id: "1",
      name: "Silk Scarf",
      description: "Soft & light",
      price: 1500,
      currency: "PKR",
      category: "Scarves",
      imageUrl: "https://cdn.example.com/scarf.png",
      variants: [],
      inStock: true,
      active: true,
    });
    expect(kurta?.price).toBe(3000);
    expect(kurta?.inStock).toBe(true);
    expect(kurta?.variants).toEqual([
      { sku: "K-S", label: "S", price: 3000, inStock: true },
      { sku: "22", label: "M", price: 3200, inStock: false },
    ]);
    expect(mapShopifyProduct({ id: 3, title: "Broken", variants: [{ id: 1, price: "abc" }] }, "PKR")).toBeNull();
    expect(mapShopifyProduct({ id: 4, title: "No variants", variants: [] }, "PKR")).toBeNull();
  });

  it("maps WooCommerce prices from minor units and refuses to guess variable prices", () => {
    const prices = { price: "150000", currency_code: "PKR", currency_minor_unit: 2 };
    expect(mapWooProduct({ id: 1, name: "Mug &amp; Plate", type: "simple", prices, is_in_stock: true }, null)).toMatchObject({
      id: "1",
      name: "Mug & Plate",
      price: 1500,
      currency: "PKR",
      active: true,
      inStock: true,
    });
    expect(
      mapWooProduct({ id: 2, name: "Zero decimals", type: "simple", prices: { price: "1500", currency_code: "JPY", currency_minor_unit: 0 } }, null)?.price,
    ).toBe(1500);

    const variable = { id: 3, name: "Tee", type: "variable", prices: { ...prices, price_range: { min_amount: "200000", max_amount: "300000" } } };
    expect(mapWooProduct(variable, null)).toMatchObject({ price: 2000, active: false, variants: [] });
    const withVariants = mapWooProduct(variable, [
      { sku: "TEE-S", label: "S", price: 2000, inStock: true },
      { sku: "TEE-L", label: "L", price: 2500, inStock: false },
    ]);
    expect(withVariants).toMatchObject({ price: 2000, active: true, inStock: true });
    expect(withVariants?.variants).toHaveLength(2);

    expect(mapWooProduct({ id: 4, name: "Affiliate", type: "external", prices }, null)?.active).toBe(false);
    expect(mapWooProduct({ id: 5, name: "No currency", type: "simple", prices: { price: "100" } }, null)).toBeNull();
  });

  it("loads WooCommerce variations per variable product", async () => {
    const prices = { currency_code: "PKR", currency_minor_unit: 2 };
    const fetchFn = fakeFetch({
      "https://woo.example.com/wp-json/wc/store/v1/products?per_page=100&page=1": {
        json: [
          {
            id: 7,
            name: "Tee",
            type: "variable",
            prices: { ...prices, price: "200000" },
            variations: [
              { id: 71, attributes: [{ name: "Size", value: "Small" }] },
              { id: 72, attributes: [{ name: "Size", value: "Large" }] },
            ],
          },
          { id: 8, name: "Cap", type: "simple", prices: { ...prices, price: "90000" }, is_in_stock: true },
        ],
      },
      "https://woo.example.com/wp-json/wc/store/v1/products?type=variation&parent=7": {
        json: [
          { id: 71, sku: "TEE-S", prices: { ...prices, price: "200000" }, is_in_stock: true },
          { id: 72, sku: "", prices: { ...prices, price: "250000" }, is_in_stock: false },
        ],
      },
    });
    const products = await new WooCommerceBackend("https://woo.example.com", fetchFn).listProducts();
    expect(products.map((p) => p.id)).toEqual(["7", "8"]);
    expect(products[0].variants).toEqual([
      { sku: "TEE-S", label: "Small", price: 2000, inStock: true },
      { sku: "72", label: "Large", price: 2500, inStock: false },
    ]);
    expect(products[1]).toMatchObject({ price: 900, active: true });
  });

  it("detects the platform, honours an explicit one, and explains failures", async () => {
    const shopify = await detectConnector({ url: new URL("https://shop.example.com/") }, fakeFetch(shopifyStore()));
    expect(shopify.platform).toBe("shopify");
    expect(shopify.baseUrl).toBe("https://shop.example.com");

    const woo = await detectConnector(
      { url: new URL("https://woo.example.com/shop/") },
      fakeFetch({ "https://woo.example.com/shop/wp-json/wc/store/v1/products": { json: [] } }),
    );
    expect(woo.platform).toBe("woocommerce");
    expect(woo.baseUrl).toBe("https://woo.example.com/shop");

    // An HTML page (password wall, marketing site) is not a product feed.
    const html = fakeFetch({ "https://plain.example.com": { text: "<html>hi</html>" } });
    await expect(detectConnector({ url: new URL("https://plain.example.com") }, html)).rejects.toMatchObject({
      code: "store_not_detected",
      httpStatus: 422,
    });

    // With an API key the custom contract is tried first.
    const custom = fakeFetch({
      "https://api.example.com/products": (_url, headers) =>
        headers.Authorization === "Bearer k1" ? { json: { products: [{ id: "a", name: "A", price: 5, currency: "PKR" }] } } : { status: 401 },
    });
    expect((await detectConnector({ url: new URL("https://api.example.com"), apiKey: "k1" }, custom)).platform).toBe("custom");
    // Without the key the site answers 401: say a key is needed rather than "no feed here".
    await expect(detectConnector({ url: new URL("https://api.example.com") }, custom)).rejects.toMatchObject({ code: "store_needs_key" });
    // A wrong key on an explicit platform is a plain "can't read it".
    await expect(
      detectConnector({ url: new URL("https://api.example.com"), apiKey: "wrong", platform: "custom" }, custom),
    ).rejects.toMatchObject({ code: "store_not_detected" });
    await expect(
      detectConnector({ url: new URL("https://shop.example.com"), platform: "woocommerce" }, fakeFetch(shopifyStore())),
    ).rejects.toThrow(/woocommerce/);
  });

  it("says when a store is throttling us instead of claiming it has no feed", async () => {
    const throttled = fakeFetch({ "https://busy.example.com": { status: 429, text: "slow down" } });
    await expect(detectConnector({ url: new URL("https://busy.example.com") }, throttled)).rejects.toMatchObject({
      code: "store_feed_unavailable",
      httpStatus: 502,
    });

    // Detected fine, then the product page itself is throttled: the status is in the message.
    const fetchFn = fakeFetch({
      "https://shop.example.com/products.json?limit=1": { json: { products: [] } },
      "https://shop.example.com/products.json?limit=250": { status: 429 },
      "https://shop.example.com/meta.json": { json: { name: "Example Shop", currency: "PKR" } },
    });
    const connector = await detectConnector({ url: new URL("https://shop.example.com") }, fetchFn);
    await expect(connector.describe()).rejects.toThrow(/HTTP 429/);
  });

  it("asks for a currency when the store does not publish one", async () => {
    const fetchFn = fakeFetch({
      "https://shop.example.com/products.json": { json: { products: SHOPIFY_PRODUCTS.products } },
    });
    const connector = await detectConnector({ url: new URL("https://shop.example.com") }, fetchFn);
    await expect(connector.describe()).rejects.toMatchObject({ code: "currency_required" });
    const withCurrency = await detectConnector({ url: new URL("https://shop.example.com"), currency: "usd" }, fetchFn);
    expect((await withCurrency.describe()).currency).toBe("USD");
  });

  it("turns store HTML into short plain text", () => {
    expect(htmlToText("<p>Hello&nbsp;<b>world</b></p><script>x()</script><br/>It&#39;s &lt;fine&gt;")).toBe("Hello world It's <fine>");
    expect(htmlToText("a".repeat(500), 50)).toHaveLength(50);
  });
});

// ---- HTTP flow ---------------------------------------------------------------

describe("connect your store over HTTP", () => {
  let server: Server;
  let base: string;
  let token: string;
  let repos: Repositories;
  let store: ReturnType<typeof buildApp>["store"];
  let apiKeySeen: string[] = [];

  const storeFetch = fakeFetch({
    ...shopifyStore(),
    ...shopifyStore("empty.example.com", []),
    "https://api.example.com/products": (_url, headers) => {
      apiKeySeen.push(headers.Authorization ?? "");
      return headers.Authorization === "Bearer secret-key-123"
        ? { json: { products: [{ id: "c1", name: "Custom Thing", description: "", price: 700, currency: "PKR", inStock: true, active: true, variants: [] }] } }
        : { status: 401 };
    },
  });

  beforeAll(async () => {
    const config = makeConfig();
    repos = createMemoryRepositories();
    await seedOwner(repos.users, config);
    const built = buildApp({ config, whatsapp: new StubWhatsAppAdapter(), repos, storeFetch });
    store = built.store;
    server = createServer(built.app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const login = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "owner@example.com", password: "correct horse battery" }),
    });
    token = ((await login.json()) as { token: string }).token;
    // Start from the TEST fixture catalogue, as a fresh install does.
    await store.catalog.sync();
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  const headers = () => ({ Authorization: `Bearer ${token}`, "Content-Type": "application/json" });
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await fetch(`${base}${path}`, { method, headers: headers(), ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: res.status, body: (await res.json()) as Record<string, any> };
  };

  it("requires the owner login", async () => {
    expect((await fetch(`${base}/store/connection`)).status).toBe(401);
    expect((await fetch(`${base}/store/connection`, { method: "PUT" })).status).toBe(401);
  });

  it("starts on the TEST fixture and says so", async () => {
    const info = await call("GET", "/store/connection");
    expect(info.body.connection).toMatchObject({ source: "fixture", platform: "fixture", hasApiKey: false });
    const ready = await fetch(`${base}/ready`);
    const readyBody = (await ready.json()) as { checks: { storeBackend: string }; configWarnings: string[] };
    expect(readyBody.checks.storeBackend).toBe("fixture");
    expect(readyBody.configWarnings).toContain(STORE_FIXTURE_WARNING);
  });

  it("previews a store without saving anything", async () => {
    const preview = await call("POST", "/store/connection/preview", { url: "shop.example.com" });
    expect(preview.status).toBe(200);
    expect(preview.body.preview).toMatchObject({
      platform: "shopify",
      storeName: "Example Shop",
      currency: "PKR",
      productCount: 2,
      canCreateOrders: false,
    });
    expect(preview.body.preview.sample[0]).toMatchObject({ name: "Silk Scarf", price: 1500 });
    expect((await call("GET", "/store/connection")).body.connection.source).toBe("fixture");
    expect((await call("GET", "/store/products")).body.products).toHaveLength(4);
  });

  it("rejects bad input with clear errors and leaves the catalogue alone", async () => {
    const notFound = await call("PUT", "/store/connection", { url: "nothing.example.com" });
    expect(notFound.status).toBe(422);
    expect(notFound.body.error.code).toBe("store_not_detected");

    const empty = await call("PUT", "/store/connection", { url: "empty.example.com" });
    expect(empty.status).toBe(422);
    expect(empty.body.error.code).toBe("store_no_products");

    expect((await call("PUT", "/store/connection", { url: "" })).status).toBe(400);
    expect((await call("PUT", "/store/connection", { url: "shop.example.com", platform: "magento" })).status).toBe(400);
    expect((await call("PUT", "/store/connection", { url: "shop.example.com", currency: "RUPEES" })).status).toBe(400);
    expect((await call("GET", "/store/products")).body.products).toHaveLength(4);
  });

  it("connects a Shopify store, replaces the catalogue, and keeps orders local", async () => {
    const connected = await call("PUT", "/store/connection", { url: "https://shop.example.com/" });
    expect(connected.status).toBe(200);
    expect(connected.body.connection).toMatchObject({
      source: "saved",
      platform: "shopify",
      storeName: "Example Shop",
      currency: "PKR",
      canCreateOrders: false,
    });
    expect(connected.body.sync).toMatchObject({ source: "shopify", productsUpserted: 2, errors: [] });

    const products = (await call("GET", "/store/products")).body.products as Array<{ id: string }>;
    expect(products.map((p) => p.id).sort()).toEqual(["1", "2"]); // the TEST products are gone

    const ready = (await (await fetch(`${base}/ready`)).json()) as { checks: { storeBackend: string }; configWarnings: string[] };
    expect(ready.checks.storeBackend).toBe("shopify");
    expect(ready.configWarnings).not.toContain(STORE_FIXTURE_WARNING);

    const order = await call("POST", "/store/orders", {
      waId: "923001111111",
      customerName: "Buyer",
      items: [{ productId: "1", quantity: 2 }],
    });
    expect(order.status).toBe(201);
    expect(order.body.order).toMatchObject({ subtotal: 3000, currency: "PKR", status: "pending" });
    expect(order.body.order.backendError).toBeUndefined();
    expect(order.body.order.backendRef).toBeUndefined();

    const audit = await repos.auditLog.list({ actionPrefix: "store." });
    expect(audit.some((e) => e.action === "store.connect" && e.detail.includes("shop.example.com"))).toBe(true);
  });

  it("re-loads the saved store after a restart", async () => {
    const reboot = buildApp({ config: makeConfig(), whatsapp: new StubWhatsAppAdapter(), repos, storeFetch });
    expect(reboot.store.connection.info().source).toBe("fixture");
    await reboot.store.connection.init();
    expect(reboot.store.connection.info()).toMatchObject({ source: "saved", platform: "shopify", baseUrl: "https://shop.example.com" });
    expect(reboot.store.backend.kind).toBe("shopify");
  });

  it("connects a custom API with a key that is encrypted at rest and never returned", async () => {
    apiKeySeen = [];
    const wrong = await call("PUT", "/store/connection", { url: "https://api.example.com", apiKey: "wrong" });
    expect(wrong.status).toBe(422);

    const connected = await call("PUT", "/store/connection", { url: "https://api.example.com", apiKey: "secret-key-123" });
    expect(connected.status).toBe(200);
    expect(connected.body.connection).toMatchObject({ platform: "custom", hasApiKey: true, canCreateOrders: true });
    expect(JSON.stringify(connected.body)).not.toContain("secret-key-123");
    expect(JSON.stringify((await call("GET", "/store/connection")).body)).not.toContain("secret-key-123");

    const stored = (await repos.aiSettings.get("store.connection")) ?? "";
    expect(stored).toContain("apiKeyEnc");
    expect(stored).not.toContain("secret-key-123");

    // After a restart the key is decrypted and still used.
    const reboot = buildApp({ config: makeConfig(), whatsapp: new StubWhatsAppAdapter(), repos, storeFetch });
    await reboot.store.connection.init();
    apiKeySeen = [];
    await reboot.store.catalog.sync();
    expect(apiKeySeen).toEqual(["Bearer secret-key-123"]);

    // Re-saving the same store without retyping the key keeps the stored one.
    const resaved = await call("PUT", "/store/connection", { url: "https://api.example.com" });
    expect(resaved.status).toBe(200);
    expect(resaved.body.connection.hasApiKey).toBe(true);
  });

  it("disconnects back to the TEST fixture", async () => {
    const gone = await call("DELETE", "/store/connection");
    expect(gone.status).toBe(200);
    expect(gone.body.connection).toMatchObject({ source: "fixture", platform: "fixture" });
    expect(gone.body.sync.source).toBe("fixture");
    expect((await call("GET", "/store/products")).body.products).toHaveLength(4);
    expect(await repos.aiSettings.get("store.connection")).toBe("");

    const reboot = buildApp({ config: makeConfig(), whatsapp: new StubWhatsAppAdapter(), repos, storeFetch });
    await reboot.store.connection.init();
    expect(reboot.store.connection.info().source).toBe("fixture");
  });

  it("refuses private-network addresses with the real guard", async () => {
    // No storeFetch override: this app uses the production SSRF-guarded fetch.
    const guarded = buildApp({ config: makeConfig(), whatsapp: new StubWhatsAppAdapter(), repos });
    const srv = createServer(guarded.app);
    await new Promise<void>((resolve) => srv.listen(0, "127.0.0.1", resolve));
    try {
      const url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
      for (const target of ["http://127.0.0.1:9", "http://169.254.169.254", "http://localhost"]) {
        const res = await fetch(`${url}/store/connection/preview`, {
          method: "POST",
          headers: headers(),
          body: JSON.stringify({ url: target }),
        });
        expect(res.status, target).toBe(400);
        expect(((await res.json()) as { error: { code: string } }).error.code).toBe("store_unsafe_url");
      }
    } finally {
      await new Promise<void>((resolve) => srv.close(() => resolve()));
    }
  });
});
