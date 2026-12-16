// Store connectors: turn "a website address" into a StoreBackendClient.
//
//   shopify      public storefront feed  GET /products.json   (+ /meta.json)
//   woocommerce  public Store API        GET /wp-json/wc/store/v1/products
//   custom       the tool's own contract GET /products, POST /orders
//                (a custom store backend; optional bearer API key)
//
// Shopify and WooCommerce feeds are read-only: products and prices import,
// but orders cannot be created in the store (supportsOrders = false), so the
// orders service keeps those orders local. Nothing here needs the store
// owner to hand over a secret; the custom API is the only one that takes a key.
//
// detectConnector() probes the address and picks the platform, or honours an
// explicit choice. All HTTP goes through the injected FetchLike so production
// uses the SSRF-guarded fetch and tests use canned responses.

import type { StoreConnectionPreview, StorePlatform } from "@wat/shared";
import { HttpError } from "../lib/http-error";
import type {
  BackendCreateOrderInput,
  BackendCreateOrderResult,
  BackendOrderState,
  BackendPaymentInput,
  BackendPaymentResult,
  BackendProduct,
  FetchLike,
  StoreBackendClient,
} from "./store.backend";
import { HttpStoreBackend } from "./store.backend";

export interface StoreConnector extends StoreBackendClient {
  readonly platform: StorePlatform;
  /** Normalised address the connector reads from (no trailing slash). */
  readonly baseUrl: string;
  /** Cheap look at the store (first page only) for the connect preview. */
  describe(): Promise<StoreConnectionPreview>;
}

export interface ConnectorInput {
  url: URL;
  apiKey?: string;
  platform?: StorePlatform;
  /** ISO currency code override, for stores that don't publish theirs. */
  currency?: string;
}

const SHOPIFY_PAGE_SIZE = 250;
const WOO_PAGE_SIZE = 100;
const MAX_PAGES = 20;
const SAMPLE_SIZE = 5;

// ---- helpers ----------------------------------------------------------------

interface JsonResult {
  /** True only for a 2xx response whose body parsed as JSON. */
  ok: boolean;
  status: number;
  /** Parsed body; undefined for non-2xx or non-JSON (HTML pages, login walls). */
  data: unknown;
  headers?: { get(name: string): string | null };
}

async function getJson(
  fetchFn: FetchLike,
  url: string,
  headers: Record<string, string> = {},
): Promise<JsonResult> {
  const res = await fetchFn(url, { headers: { Accept: "application/json", ...headers } });
  if (!res.ok) return { ok: false, status: res.status, data: undefined, headers: res.headers };
  try {
    return { ok: true, status: res.status, data: await res.json(), headers: res.headers };
  } catch {
    return { ok: false, status: res.status, data: undefined, headers: res.headers };
  }
}

/** A readable reason a store's product feed could not be read. */
function feedProblem(res: JsonResult): string {
  if (res.status === 429) return "The store is limiting how fast we can read it (HTTP 429). Wait a minute and try again.";
  if (res.status === 401 || res.status === 403) return `The store refused access to its product feed (HTTP ${res.status}).`;
  if (res.status >= 500) return `The store's server had a problem (HTTP ${res.status}). Try again in a moment.`;
  if (res.ok) return "The store returned a web page instead of product data.";
  return `The store's product feed isn't available (HTTP ${res.status}).`;
}

function feedUnavailable(res: JsonResult): HttpError {
  return new HttpError("store_feed_unavailable", 502, feedProblem(res));
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function str(value: unknown): string {
  return typeof value === "string" ? value : value === undefined || value === null ? "" : String(value);
}

/** Strips tags/entities from store HTML so descriptions read as plain chat text. */
export function htmlToText(html: string, maxLength = 400): string {
  const text = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/p>|<\/li>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1).trimEnd()}…` : text;
}

function normaliseCurrency(code: string | undefined): string | undefined {
  const upper = code?.trim().toUpperCase();
  return upper && /^[A-Z]{3}$/.test(upper) ? upper : undefined;
}

function currencyRequired(): HttpError {
  return new HttpError(
    "currency_required",
    422,
    "We couldn't detect your store's currency. Enter it (for example PKR or USD) and try again.",
  );
}

function hostOf(baseUrl: string): string {
  return new URL(baseUrl).hostname.replace(/^www\./, "");
}

function previewOf(
  connector: Pick<StoreConnector, "platform" | "baseUrl" | "supportsOrders">,
  details: { storeName: string; currency: string; products: BackendProduct[]; total?: number; hasMore: boolean },
): StoreConnectionPreview {
  const { products } = details;
  return {
    platform: connector.platform,
    baseUrl: connector.baseUrl,
    storeName: details.storeName,
    currency: details.currency,
    productCount: details.total ?? products.length,
    exact: details.total !== undefined || !details.hasMore,
    canCreateOrders: connector.supportsOrders !== false,
    sample: products
      .filter((p) => p.active)
      .slice(0, SAMPLE_SIZE)
      .map((p) => ({ name: p.name, price: p.price, currency: p.currency, imageUrl: p.imageUrl })),
  };
}

// ---- Shopify ----------------------------------------------------------------

export function mapShopifyProduct(raw: unknown, currency: string): BackendProduct | null {
  const p = asRecord(raw);
  const title = str(p.title).trim();
  const id = str(p.id);
  const rawVariants = Array.isArray(p.variants) ? p.variants.map(asRecord) : [];
  if (!id || !title || rawVariants.length === 0) return null;

  const priced = rawVariants.map((v) => ({
    id: str(v.id),
    sku: str(v.sku).trim(),
    label: str(v.title).trim(),
    price: Number(v.price),
    inStock: v.available !== false,
  }));
  if (priced.some((v) => !Number.isFinite(v.price) || v.price < 0)) return null;

  const single = priced.length === 1 && (priced[0].label === "" || /^default title$/i.test(priced[0].label));
  const seen = new Set<string>();
  const variants = single
    ? []
    : priced.map((v) => {
        // SKUs are optional in Shopify and not always unique; fall back to the variant id.
        const sku = v.sku && !seen.has(v.sku) ? v.sku : v.id;
        seen.add(sku);
        return { sku, label: v.label || sku, price: v.price, inStock: v.inStock };
      });

  const images = Array.isArray(p.images) ? p.images.map(asRecord) : [];
  return {
    id,
    name: title,
    description: htmlToText(str(p.body_html)),
    price: Math.min(...priced.map((v) => v.price)),
    currency,
    imageUrl: str(images[0]?.src) || undefined,
    category: str(p.product_type).trim() || undefined,
    inStock: priced.some((v) => v.inStock),
    active: true,
    variants,
  };
}

export class ShopifyBackend implements StoreConnector {
  readonly kind = "shopify";
  readonly platform = "shopify" as const;
  readonly supportsOrders = false;
  private metaCache: { name?: string; currency?: string; count?: number } | null = null;

  constructor(
    readonly baseUrl: string,
    private readonly fetchFn: FetchLike,
    private readonly currencyOverride?: string,
  ) {}

  private async meta(): Promise<{ name?: string; currency?: string; count?: number }> {
    if (this.metaCache) return this.metaCache;
    let result: { name?: string; currency?: string; count?: number } = {};
    try {
      const res = await getJson(this.fetchFn, `${this.baseUrl}/meta.json`);
      const m = asRecord(res.data);
      const count = Number(m.published_products_count);
      result = {
        name: str(m.name).trim() || undefined,
        currency: normaliseCurrency(str(m.currency)),
        count: Number.isFinite(count) && count > 0 ? count : undefined,
      };
    } catch {
      // meta.json is a nicety; fall through with what we have.
    }
    this.metaCache = result;
    return result;
  }

  private async currency(): Promise<string> {
    const currency = normaliseCurrency(this.currencyOverride) ?? (await this.meta()).currency;
    if (!currency) throw currencyRequired();
    return currency;
  }

  private async page(n: number, limit: number): Promise<unknown[]> {
    const res = await getJson(this.fetchFn, `${this.baseUrl}/products.json?limit=${limit}&page=${n}`);
    const products = asRecord(res.data).products;
    if (!Array.isArray(products)) throw feedUnavailable(res);
    return products;
  }

  async listProducts(): Promise<BackendProduct[]> {
    const currency = await this.currency();
    const out: BackendProduct[] = [];
    for (let n = 1; n <= MAX_PAGES; n += 1) {
      const items = await this.page(n, SHOPIFY_PAGE_SIZE);
      for (const raw of items) {
        const product = mapShopifyProduct(raw, currency);
        if (product) out.push(product);
      }
      if (items.length < SHOPIFY_PAGE_SIZE) break;
    }
    return out;
  }

  async getProduct(id: string): Promise<BackendProduct | null> {
    return (await this.listProducts()).find((p) => p.id === id) ?? null;
  }

  async createOrder(): Promise<never> {
    throw new Error("Shopify's public feed is read-only: orders stay in this tool");
  }

  async describe(): Promise<StoreConnectionPreview> {
    const [meta, currency, items] = await Promise.all([this.meta(), this.currency(), this.page(1, SHOPIFY_PAGE_SIZE)]);
    const products = items.map((raw) => mapShopifyProduct(raw, currency)).filter((p): p is BackendProduct => p !== null);
    return previewOf(this, {
      storeName: meta.name ?? hostOf(this.baseUrl),
      currency,
      products,
      total: meta.count,
      hasMore: items.length >= SHOPIFY_PAGE_SIZE,
    });
  }
}

// ---- WooCommerce ------------------------------------------------------------

function wooMoney(prices: Record<string, unknown>, field: string): number {
  const rawMinor = prices.currency_minor_unit;
  const parsedMinor = rawMinor === null || rawMinor === undefined || rawMinor === "" ? NaN : Number(rawMinor);
  const minorUnit = Number.isInteger(parsedMinor) && parsedMinor >= 0 && parsedMinor <= 6 ? parsedMinor : 2;
  const rawAmount = prices[field];
  if (rawAmount === null || rawAmount === undefined || rawAmount === "") return NaN;
  const amount = Number(rawAmount);
  if (!Number.isFinite(amount)) return NaN;
  return Number((amount / 10 ** minorUnit).toFixed(minorUnit));
}

export interface WooVariation {
  sku: string;
  label: string;
  price: number;
  inStock: boolean;
}

export function mapWooProduct(
  raw: unknown,
  variations: WooVariation[] | null,
  currencyOverride?: string,
): BackendProduct | null {
  const p = asRecord(raw);
  const id = str(p.id);
  const name = htmlToText(str(p.name), 200);
  const prices = asRecord(p.prices);
  const currency = normaliseCurrency(currencyOverride) ?? normaliseCurrency(str(prices.currency_code));
  if (!id || !name || !currency) return null;

  const type = str(p.type) || "simple";
  const images = Array.isArray(p.images) ? p.images.map(asRecord) : [];
  const categories = Array.isArray(p.categories) ? p.categories.map(asRecord) : [];
  const base = {
    id,
    name,
    description: htmlToText(str(p.short_description) || str(p.description)),
    currency,
    imageUrl: str(images[0]?.src) || undefined,
    category: htmlToText(str(categories[0]?.name), 80) || undefined,
  };
  const purchasable = p.is_purchasable !== false;

  if (type === "variable") {
    // A variable product is only safe to sell when every variant has its own
    // price. Without them it is imported inactive rather than mispriced.
    if (!variations || variations.length === 0) {
      const range = asRecord(prices.price_range);
      const min = Number(range.min_amount);
      const minorUnit = Number.isFinite(Number(prices.currency_minor_unit)) ? Number(prices.currency_minor_unit) : 2;
      return {
        ...base,
        price: Number.isFinite(min) ? min / 10 ** minorUnit : wooMoney(prices, "price"),
        inStock: p.is_in_stock !== false,
        active: false,
        variants: [],
      };
    }
    return {
      ...base,
      price: Math.min(...variations.map((v) => v.price)),
      inStock: variations.some((v) => v.inStock),
      active: purchasable,
      variants: variations,
    };
  }

  const price = wooMoney(prices, "price");
  if (!Number.isFinite(price) || price < 0) return null;
  return {
    ...base,
    price,
    inStock: p.is_in_stock !== false,
    // Grouped and external (affiliate) products can't be bought in a chat.
    active: purchasable && type === "simple",
    variants: [],
  };
}

export class WooCommerceBackend implements StoreConnector {
  readonly kind = "woocommerce";
  readonly platform = "woocommerce" as const;
  readonly supportsOrders = false;

  constructor(
    readonly baseUrl: string,
    private readonly fetchFn: FetchLike,
    private readonly currencyOverride?: string,
  ) {}

  private api(path: string): string {
    return `${this.baseUrl}/wp-json/wc/store/v1${path}`;
  }

  private async page(n: number): Promise<{ items: unknown[]; total?: number }> {
    const res = await getJson(this.fetchFn, this.api(`/products?per_page=${WOO_PAGE_SIZE}&page=${n}`));
    if (!Array.isArray(res.data)) throw feedUnavailable(res);
    const total = Number(res.headers?.get("x-wp-total"));
    return { items: res.data, total: Number.isFinite(total) && total >= 0 ? total : undefined };
  }

  private async variationsOf(raw: unknown): Promise<WooVariation[] | null> {
    const p = asRecord(raw);
    const res = await getJson(this.fetchFn, this.api(`/products?type=variation&parent=${encodeURIComponent(str(p.id))}&per_page=${WOO_PAGE_SIZE}`));
    if (!Array.isArray(res.data) || res.data.length === 0) return null;
    // The parent lists each variation's attribute choices ("Large", "Red").
    const labels = new Map<string, string>();
    for (const v of Array.isArray(p.variations) ? p.variations.map(asRecord) : []) {
      const attrs = Array.isArray(v.attributes) ? v.attributes.map(asRecord) : [];
      labels.set(str(v.id), attrs.map((a) => str(a.value)).filter(Boolean).join(" / "));
    }
    const out: WooVariation[] = [];
    for (const item of res.data.map(asRecord)) {
      const prices = asRecord(item.prices);
      const price = wooMoney(prices, "price");
      if (!Number.isFinite(price) || price < 0) return null;
      const id = str(item.id);
      const sku = str(item.sku).trim() || id;
      out.push({
        sku,
        label: labels.get(id) || htmlToText(str(item.variation) || str(item.name), 80) || sku,
        price,
        inStock: item.is_in_stock !== false,
      });
    }
    return out;
  }

  private async mapAll(items: unknown[], withVariations: boolean): Promise<BackendProduct[]> {
    const out: BackendProduct[] = [];
    for (const raw of items) {
      const variations = withVariations && str(asRecord(raw).type) === "variable" ? await this.variationsOf(raw) : null;
      const product = mapWooProduct(raw, variations, this.currencyOverride);
      if (product) out.push(product);
    }
    return out;
  }

  async listProducts(): Promise<BackendProduct[]> {
    const out: BackendProduct[] = [];
    for (let n = 1; n <= MAX_PAGES; n += 1) {
      const { items } = await this.page(n);
      out.push(...(await this.mapAll(items, true)));
      if (items.length < WOO_PAGE_SIZE) break;
    }
    return out;
  }

  async getProduct(id: string): Promise<BackendProduct | null> {
    return (await this.listProducts()).find((p) => p.id === id) ?? null;
  }

  async createOrder(): Promise<never> {
    throw new Error("WooCommerce's public Store API is read-only: orders stay in this tool");
  }

  async describe(): Promise<StoreConnectionPreview> {
    const { items, total } = await this.page(1);
    // Variations are not fetched for the preview: it only needs names and prices.
    const products = await this.mapAll(items, false);
    const currency = normaliseCurrency(this.currencyOverride) ?? products[0]?.currency;
    if (!currency) throw currencyRequired();
    let storeName = hostOf(this.baseUrl);
    try {
      const root = await getJson(this.fetchFn, `${this.baseUrl}/wp-json?_fields=name`);
      storeName = str(asRecord(root.data).name).trim() || storeName;
    } catch {
      // The site title is a nicety.
    }
    return previewOf(this, { storeName, currency, products, total, hasMore: items.length >= WOO_PAGE_SIZE });
  }
}

// ---- Custom API (the tool's own contract) -----------------------------------

export class CustomApiBackend implements StoreConnector {
  readonly kind = "http";
  readonly platform = "custom" as const;
  private readonly inner: HttpStoreBackend;

  constructor(
    readonly baseUrl: string,
    apiKey: string,
    fetchFn: FetchLike,
  ) {
    this.inner = new HttpStoreBackend({ store: { apiBaseUrl: baseUrl, apiKey } }, fetchFn);
  }

  listProducts(): Promise<BackendProduct[]> {
    return this.inner.listProducts();
  }

  getProduct(id: string): Promise<BackendProduct | null> {
    return this.inner.getProduct(id);
  }

  createOrder(input: BackendCreateOrderInput): Promise<BackendCreateOrderResult> {
    return this.inner.createOrder(input);
  }

  recordPayment(input: BackendPaymentInput): Promise<BackendPaymentResult> {
    return this.inner.recordPayment(input);
  }

  getOrderStates(ids: string[]): Promise<BackendOrderState[]> {
    return this.inner.getOrderStates(ids);
  }

  async describe(): Promise<StoreConnectionPreview> {
    const products = await this.listProducts();
    return previewOf(this, {
      storeName: hostOf(this.baseUrl),
      currency: products[0]?.currency ?? "",
      products,
      total: products.length,
      hasMore: false,
    });
  }
}

// ---- detection --------------------------------------------------------------

function candidateBases(url: URL): string[] {
  const clean = new URL(url.toString());
  clean.search = "";
  clean.hash = "";
  const withPath = clean.toString().replace(/\/+$/, "");
  return [...new Set([withPath, clean.origin])];
}

/** Builds a connector for a known platform without probing the address. */
export function createConnector(
  platform: StorePlatform,
  baseUrl: string,
  options: { apiKey?: string; currency?: string },
  fetchFn: FetchLike,
): StoreConnector {
  if (platform === "shopify") return new ShopifyBackend(baseUrl, fetchFn, options.currency);
  if (platform === "woocommerce") return new WooCommerceBackend(baseUrl, fetchFn, options.currency);
  return new CustomApiBackend(baseUrl, options.apiKey ?? "", fetchFn);
}

type Probe = (base: string) => Promise<boolean>;

export async function detectConnector(input: ConnectorInput, fetchFn: FetchLike): Promise<StoreConnector> {
  const apiKey = input.apiKey?.trim() ?? "";
  const bases = candidateBases(input.url);
  const currency = normaliseCurrency(input.currency);

  // Statuses that mean "the store answered but not with what we need" and are
  // worth telling the owner about, as opposed to a plain 404 for the wrong platform.
  const trouble = new Set<number>();
  const probeJson = async (url: string, headers?: Record<string, string>): Promise<JsonResult> => {
    const res = await getJson(fetchFn, url, headers);
    if (!res.ok && res.status !== 404) trouble.add(res.status);
    return res;
  };

  const probes: Record<StorePlatform, Probe> = {
    shopify: async (base) => {
      const res = await probeJson(`${base}/products.json?limit=1`);
      return Array.isArray(asRecord(res.data).products);
    },
    woocommerce: async (base) => {
      const res = await probeJson(`${base}/wp-json/wc/store/v1/products?per_page=1`);
      return Array.isArray(res.data);
    },
    custom: async (base) => {
      const res = await probeJson(`${base}/products`, apiKey ? { Authorization: `Bearer ${apiKey}` } : {});
      const list = Array.isArray(res.data) ? res.data : asRecord(res.data).products;
      return Array.isArray(list) && list.every((item) => asRecord(item).name !== undefined);
    },
  };

  const build = (platform: StorePlatform, base: string): StoreConnector =>
    createConnector(platform, base, { apiKey, currency }, fetchFn);

  const order: StorePlatform[] = input.platform
    ? [input.platform]
    : apiKey
      ? ["custom", "shopify", "woocommerce"]
      : ["shopify", "woocommerce", "custom"];

  // Sites built for this tool serve the custom contract under /api/whatsapp-tool,
  // so entering just "mystore.com" plus the API key is enough for them.
  const customBases = [...bases, `${input.url.origin}/api/whatsapp-tool`];

  for (const platform of order) {
    for (const base of platform === "custom" ? customBases : bases) {
      if (await probes[platform](base)) return build(platform, base);
    }
  }

  const host = input.url.hostname;
  if (!apiKey && !input.platform && (trouble.has(401) || trouble.has(403))) {
    throw new HttpError(
      "store_needs_key",
      422,
      `${host} refused access without credentials. If this is your own store's API, open Advanced options and enter its API key.`,
    );
  }
  if (trouble.has(429) || [...trouble].some((status) => status >= 500)) {
    throw new HttpError(
      "store_feed_unavailable",
      502,
      `${host} isn't answering properly right now (${[...trouble].join(", ")}). Wait a minute and try again.`,
    );
  }
  throw new HttpError(
    "store_not_detected",
    422,
    input.platform
      ? `We couldn't read a ${input.platform} product feed at ${host}. Check the address${
          input.platform === "custom" ? " and API key" : ""
        }.`
      : `We couldn't find a product feed at ${host}. Shopify and WooCommerce stores work with just the website address (a password-protected store won't). Any other store needs an API that serves GET /products.`,
  );
}
