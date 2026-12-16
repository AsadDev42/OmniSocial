// Store backend client: the tool's only integration point with the
// store backend, which is the single source of truth for products,
// prices and store-side orders.
//
// Two implementations behind one interface:
//   - FixtureStoreBackend: an in-process test catalogue, used whenever
//     STORE_API_BASE_URL is not configured. Its products are clearly labelled
//     TEST data; nothing here is a real store product or a real price.
//   - HttpStoreBackend: talks to the real backend over HTTP. The API key
//     comes from the environment only (AppConfig) and is never logged.
//
// Selection happens in createStoreBackend(): HTTP when a base URL is set,
// fixture otherwise.

import type { AppConfig } from "../config/env";

/** Product shape exactly as supplied by the store backend. */
export interface BackendProduct {
  id: string;
  name: string;
  description: string;
  /** Decimal amount in `currency`; variants carry their own price. */
  price: number;
  currency: string;
  imageUrl?: string;
  category?: string;
  inStock: boolean;
  active: boolean;
  variants: Array<{ sku: string; label: string; price: number; inStock: boolean }>;
}

export interface BackendCreateOrderInput {
  customerWaId: string;
  customerName?: string;
  deliveryAddress?: string;
  items: Array<{ productId: string; variantSku?: string; quantity: number }>;
  /** Decimal total in `currency`, computed by the tool from catalogue prices. */
  total: number;
  currency: string;
  source: string;
  /**
   * The tool's own order id. Backends should treat it as an idempotency key:
   * a retried request returns the order already created instead of a second one.
   */
  reference?: string;
}

export interface BackendCreateOrderResult {
  /** Order id assigned by the store backend. */
  backendOrderId: string;
  /** The total the store computed for the order, when it reports one. */
  backendTotal?: number;
}

/** A payment the owner verified in WhatsApp, to be recorded on the store's order. */
export interface BackendPaymentInput {
  backendOrderId: string;
  amount: number;
  currency: string;
  /** Idempotency key: recording the same reference twice must change nothing. */
  reference: string;
  method: string;
  note?: string;
  /** ISO 8601 time the owner confirmed the payment. */
  paidAt: string;
}

export interface BackendPaymentResult {
  /** True when the store had already recorded this reference. */
  duplicate?: boolean;
}

/** Where an order stands in the store's own admin panel. */
export interface BackendOrderState {
  /** The store's order id, as returned when the order was created. */
  id: string;
  /** The store's own status word, e.g. "SHIPPED" or "out_for_delivery". */
  status: string;
  /** "paid" / "unpaid" / "refunded", whatever the store calls it. */
  paymentStatus: string;
}

/** The store backend has no payment endpoint (older or minimal custom APIs). */
export class PaymentUnsupportedError extends Error {
  constructor() {
    super("The store backend does not accept payment updates");
    this.name = "PaymentUnsupportedError";
  }
}

export interface StoreBackendClient {
  /** Stable backend kind for sync logs and diagnostics: "fixture" | "http" | "shopify" | "woocommerce". */
  readonly kind: string;
  /**
   * False for read-only platforms (public Shopify / WooCommerce feeds): the
   * catalogue imports fine but orders cannot be created in the store, so the
   * orders service keeps them local without flagging a mirroring error.
   * Treated as true when absent.
   */
  readonly supportsOrders?: boolean;
  listProducts(): Promise<BackendProduct[]>;
  getProduct(id: string): Promise<BackendProduct | null>;
  createOrder(input: BackendCreateOrderInput): Promise<BackendCreateOrderResult>;
  /**
   * Records a verified payment on the store's order so the store's own admin
   * shows it as paid. Absent on backends that cannot take payment updates.
   */
  recordPayment?(input: BackendPaymentInput): Promise<BackendPaymentResult>;
  /**
   * Current status of the given store order ids, so status changes made in the
   * store's admin panel flow back here. Unknown ids are simply left out.
   * Absent on backends that cannot report it.
   */
  getOrderStates?(ids: string[]): Promise<BackendOrderState[]>;
}

// ---- Fixture backend (test data only) ---------------------------------------

const TEST_CURRENCY = "PKR";

/**
 * Test catalogue. Every product is explicitly labelled TEST and priced with
 * round fixture numbers. DO NOT replace these with real store data here:
 * real products only ever arrive through the HTTP backend sync.
 */
export const FIXTURE_PRODUCTS: BackendProduct[] = [
  {
    id: "test-prod-alpha",
    name: "TEST Product Alpha",
    description: "Test fixture product A. Not a real store product.",
    price: 1500,
    currency: TEST_CURRENCY,
    category: "test",
    inStock: true,
    active: true,
    variants: [],
  },
  {
    id: "test-prod-beta",
    name: "TEST Product Beta",
    description: "Test fixture product B with size variants. Not a real store product.",
    price: 2200,
    currency: TEST_CURRENCY,
    category: "test",
    inStock: true,
    active: true,
    variants: [
      { sku: "TEST-BETA-S", label: "Small", price: 2200, inStock: true },
      { sku: "TEST-BETA-M", label: "Medium", price: 2400, inStock: true },
      { sku: "TEST-BETA-L", label: "Large", price: 2400, inStock: false },
    ],
  },
  {
    id: "test-prod-gamma",
    name: "TEST Product Gamma",
    description: "Test fixture product C, currently out of stock.",
    price: 5000,
    currency: TEST_CURRENCY,
    category: "test",
    inStock: false,
    active: true,
    variants: [],
  },
  {
    id: "test-prod-delta",
    name: "TEST Product Delta",
    description: "Test fixture product D, inactive in the backend.",
    price: 999,
    currency: TEST_CURRENCY,
    category: "test",
    inStock: true,
    active: false,
    variants: [],
  },
];

export class FixtureStoreBackend implements StoreBackendClient {
  readonly kind = "fixture";
  /** Every order this backend was asked to create, for tests and smoke runs. */
  readonly createdOrders: BackendCreateOrderInput[] = [];
  /** Every payment this backend was asked to record, for tests and smoke runs. */
  readonly recordedPayments: BackendPaymentInput[] = [];
  private counter = 0;
  private readonly products: BackendProduct[];

  constructor(products: BackendProduct[] = FIXTURE_PRODUCTS) {
    this.products = products;
  }

  async listProducts(): Promise<BackendProduct[]> {
    return this.products.map((p) => ({ ...p, variants: p.variants.map((v) => ({ ...v })) }));
  }

  async getProduct(id: string): Promise<BackendProduct | null> {
    const product = this.products.find((p) => p.id === id);
    return product ? { ...product, variants: product.variants.map((v) => ({ ...v })) } : null;
  }

  async createOrder(input: BackendCreateOrderInput): Promise<BackendCreateOrderResult> {
    this.createdOrders.push(input);
    this.counter += 1;
    return { backendOrderId: `test-backend-order-${this.counter}`, backendTotal: input.total };
  }

  async recordPayment(input: BackendPaymentInput): Promise<BackendPaymentResult> {
    const duplicate = this.recordedPayments.some((p) => p.reference === input.reference);
    if (!duplicate) this.recordedPayments.push(input);
    return { duplicate };
  }

  /**
   * Status words a test sets to play "the admin panel changed this order". The
   * built-in store has no admin panel, so it only reports orders someone set a
   * status for; the rest are managed in the tool and must not be touched.
   */
  readonly orderStatuses = new Map<string, string>();

  async getOrderStates(ids: string[]): Promise<BackendOrderState[]> {
    const paid = new Set(this.recordedPayments.map((p) => p.backendOrderId));
    return ids
      .filter((id) => this.orderStatuses.has(id))
      .map((id) => ({
        id,
        status: this.orderStatuses.get(id) as string,
        paymentStatus: paid.has(id) ? "PAID" : "UNPAID",
      }));
  }
}

// ---- HTTP backend (real store integration) --------------------------------

export type FetchLike = (
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string | FormData;
    signal?: AbortSignal;
    redirect?: "error" | "follow" | "manual";
  },
) => Promise<{
  ok: boolean;
  status: number;
  body?: { cancel(): Promise<unknown> } | null;
  json(): Promise<unknown>;
  text(): Promise<string>;
  arrayBuffer?(): Promise<ArrayBuffer>;
  /** Present on real responses; connectors read paging totals from it. */
  headers?: { get(name: string): string | null };
}>;

/** The slice of AppConfig an HTTP store backend needs (url + key only). */
export type HttpStoreOptions = { store: Pick<AppConfig["store"], "apiBaseUrl" | "apiKey"> };

export class HttpStoreBackend implements StoreBackendClient {
  readonly kind = "http";
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly fetchFn: FetchLike;

  constructor(config: HttpStoreOptions, fetchFn: FetchLike = fetch as unknown as FetchLike) {
    this.baseUrl = config.store.apiBaseUrl.replace(/\/+$/, "");
    this.apiKey = config.store.apiKey;
    this.fetchFn = fetchFn;
  }

  private async request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
    const res = await this.fetchFn(`${this.baseUrl}${path}`, {
      method: init.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
      },
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      // The store's own explanation ("out of stock", ...) helps the owner; the API
      // key and request headers never go into the error.
      const body = (await res.json().catch(() => ({}))) as { error?: unknown };
      const reason = typeof body.error === "string" && body.error ? `: ${body.error.slice(0, 200)}` : "";
      throw new Error(`store backend request failed: ${init.method ?? "GET"} ${path} -> HTTP ${res.status}${reason}`);
    }
    return (await res.json()) as T;
  }

  async listProducts(): Promise<BackendProduct[]> {
    const data = await this.request<{ products: BackendProduct[] } | BackendProduct[]>("/products");
    return Array.isArray(data) ? data : data.products;
  }

  async getProduct(id: string): Promise<BackendProduct | null> {
    try {
      const data = await this.request<{ product: BackendProduct } | BackendProduct>(
        `/products/${encodeURIComponent(id)}`,
      );
      return "product" in (data as Record<string, unknown>)
        ? (data as { product: BackendProduct }).product
        : (data as BackendProduct);
    } catch {
      return null;
    }
  }

  async createOrder(input: BackendCreateOrderInput): Promise<BackendCreateOrderResult> {
    const data = await this.request<{ order: { id: string; total?: number } } | { id: string; total?: number }>(
      "/orders",
      { method: "POST", body: input },
    );
    const order = "order" in (data as Record<string, unknown>)
      ? (data as { order: { id: string; total?: number } }).order
      : (data as { id: string; total?: number });
    const total = Number(order.total);
    return {
      backendOrderId: String(order.id),
      ...(order.total !== undefined && Number.isFinite(total) ? { backendTotal: total } : {}),
    };
  }

  /**
   * POST /orders/:id/payment. A 404 without the explicit `order_not_found`
   * code, or a 405 / 501, means the store has no payment endpoint at all and is
   * reported as PaymentUnsupportedError rather than a failure. Anything else
   * non-2xx is an error carrying the store's own explanation (never headers).
   */
  async recordPayment(input: BackendPaymentInput): Promise<BackendPaymentResult> {
    const path = `/orders/${encodeURIComponent(input.backendOrderId)}/payment`;
    const res = await this.fetchFn(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
      },
      body: JSON.stringify({
        amount: input.amount,
        currency: input.currency,
        reference: input.reference,
        method: input.method,
        note: input.note,
        paidAt: input.paidAt,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) {
      const data = (await res.json().catch(() => ({}))) as { duplicate?: unknown };
      return { duplicate: data?.duplicate === true };
    }
    const body = (await res.json().catch(() => ({}))) as { code?: unknown; error?: unknown };
    if ((res.status === 404 && body.code !== "order_not_found") || res.status === 405 || res.status === 501) {
      throw new PaymentUnsupportedError();
    }
    const reason = typeof body.error === "string" && body.error ? body.error.slice(0, 200) : `HTTP ${res.status}`;
    throw new Error(`the store rejected the payment: ${reason}`);
  }

  /**
   * GET /orders?ids=a,b,c -> { orders: [{ id, status, paymentStatus }] }. A store
   * without this endpoint (404 / 405 / 501) simply reports nothing.
   */
  async getOrderStates(ids: string[]): Promise<BackendOrderState[]> {
    if (ids.length === 0) return [];
    const query = ids.map((id) => encodeURIComponent(id)).join(",");
    const res = await this.fetchFn(`${this.baseUrl}/orders?ids=${query}`, {
      headers: {
        Accept: "application/json",
        ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
      },
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
    if (res.status === 404 || res.status === 405 || res.status === 501) {
      await res.body?.cancel().catch(() => undefined);
      return [];
    }
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      throw new Error(`store backend request failed: GET /orders -> HTTP ${res.status}`);
    }
    const body = (await res.json().catch(() => ({}))) as { orders?: unknown };
    const list = Array.isArray(body.orders) ? body.orders : [];
    const states: BackendOrderState[] = [];
    for (const raw of list) {
      const o = (raw ?? {}) as Record<string, unknown>;
      if (typeof o.id === "string" && typeof o.status === "string") {
        states.push({ id: o.id, status: o.status, paymentStatus: typeof o.paymentStatus === "string" ? o.paymentStatus : "" });
      }
    }
    return states;
  }
}

/**
 * Delegates to whichever backend is current, so the owner can connect a
 * different store from the dashboard without restarting the API. The catalogue
 * and orders services hold this wrapper, never a concrete backend.
 */
export class SwitchableStoreBackend implements StoreBackendClient {
  constructor(private current: StoreBackendClient) {}

  swap(next: StoreBackendClient): void {
    this.current = next;
  }

  get kind(): string {
    return this.current.kind;
  }

  get supportsOrders(): boolean | undefined {
    return this.current.supportsOrders;
  }

  listProducts(): Promise<BackendProduct[]> {
    return this.current.listProducts();
  }

  getProduct(id: string): Promise<BackendProduct | null> {
    return this.current.getProduct(id);
  }

  createOrder(input: BackendCreateOrderInput): Promise<BackendCreateOrderResult> {
    return this.current.createOrder(input);
  }

  /** Only present while the current backend can take payment updates. */
  get recordPayment(): StoreBackendClient["recordPayment"] {
    const current = this.current;
    return current.recordPayment ? (input) => current.recordPayment!(input) : undefined;
  }

  /** Only present while the current backend can report order statuses. */
  get getOrderStates(): StoreBackendClient["getOrderStates"] {
    const current = this.current;
    return current.getOrderStates ? (ids) => current.getOrderStates!(ids) : undefined;
  }
}

/** HTTP backend when STORE_API_BASE_URL is configured, fixture otherwise. */
export function createStoreBackend(config: AppConfig): StoreBackendClient {
  return config.store.apiBaseUrl ? new HttpStoreBackend(config) : new FixtureStoreBackend();
}
