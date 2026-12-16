// WhatsApp (Meta) catalogue: the owner chooses which store products appear in
// the catalogue customers can browse inside WhatsApp, and adds or removes them
// from the dashboard. The store stays the source of truth: the products come from
// the synced store catalogue, and prices, stock and names are re-sent whenever the
// store is synced.
//
//   check       asks Meta whether the Catalog ID is visible to the token
//   connect     saves it and switches the catalogue on for the connected number
//   add/remove  Meta's catalogue batch endpoint (POST /<catalog>/items_batch)
//   refresh     reads what Meta really holds, replacing the local "added" list
//
// It reuses the WhatsApp access token (no extra secret is stored); that token
// needs the catalog_management permission. Meta processes batches in the
// background, so an added product shows up in WhatsApp a few minutes later.

import type {
  CatalogProduct,
  StoreConnectionInfo,
  WhatsAppCatalogChange,
  WhatsAppCatalogCheck,
  WhatsAppCatalogConnectResult,
  WhatsAppCatalogProduct,
  WhatsAppCatalogView,
} from "@wat/shared";
import type { AppConfig } from "../config/env";
import type { Repositories } from "../db/repositories";
import { HttpError } from "../lib/http-error";
import { createLogger } from "../lib/logger";
import { recordAudit } from "../ops/audit";
import type { CatalogService } from "../store/catalog.service";

const log = createLogger("whatsapp-catalog");
const CATALOG_KEY = "settings.catalog";
/** Meta accepts up to 5000 items per call and recommends staying under 3000. */
const BATCH_SIZE = 500;
const MAX_PAGES = 20;

interface StoredCatalog {
  catalogId: string;
  name?: string;
  productUrlTemplate?: string;
  connectedAt: string;
  /** Product id -> when it was sent to Meta. */
  published: Record<string, string>;
  lastError?: string;
}

export interface WhatsAppCatalogDeps {
  repos: Repositories;
  config: AppConfig;
  catalog: CatalogService;
  storeInfo: () => StoreConnectionInfo;
  /** Test seam for Meta's Graph API. */
  graphFetch?: typeof fetch;
}

/** Which products a call is about: the ones named, or every one that can be listed. */
export type CatalogSelection = { productIds: string[] } | { all: true };

type BatchRequest = { method: "UPDATE" | "DELETE"; data: Record<string, unknown> };

interface ValidationStatus {
  retailer_id?: string;
  /** 1-based position in the request, when Meta reports that instead of the id. */
  row_number?: number;
  errors?: Array<{ message?: string }>;
}

function bad(message: string, code = "bad_request"): HttpError {
  return new HttpError(code, 400, message);
}

/** Meta wants "2200 PKR" / "19.99 USD": the amount, a space, the ISO currency. */
function metaPrice(amount: number, currency: string): string {
  return `${Number.isInteger(amount) ? amount : amount.toFixed(2)} ${currency || "PKR"}`;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export class WhatsAppCatalogService {
  private stored: StoredCatalog | null = null;

  constructor(private readonly deps: WhatsAppCatalogDeps) {
    // Keep what is in WhatsApp in step with the store after every product sync.
    deps.catalog.onSynced(() => this.resync());
  }

  /** Loads what the owner saved. Never throws. */
  async init(): Promise<void> {
    try {
      const raw = await this.deps.repos.aiSettings.get(CATALOG_KEY);
      if (raw) this.stored = JSON.parse(raw) as StoredCatalog;
    } catch (err) {
      log.warn("saved WhatsApp catalogue settings unreadable; starting without one", { error: err });
    }
  }

  // ---- views -----------------------------------------------------------------

  view(): WhatsAppCatalogView {
    const { config } = this.deps;
    const saved = this.stored;
    return {
      connected: Boolean(saved),
      catalogId: saved?.catalogId ?? "",
      name: saved?.name,
      productUrlTemplate: saved?.productUrlTemplate || this.defaultTemplate(),
      defaultProductUrlTemplate: this.defaultTemplate(),
      connectedAt: saved?.connectedAt,
      publishedCount: saved ? Object.keys(saved.published).length : 0,
      whatsappReady: Boolean(config.whatsapp.token),
      lastError: saved?.lastError,
    };
  }

  /** Every store product the owner can add, and whether it is in the catalogue now. */
  async products(): Promise<WhatsAppCatalogProduct[]> {
    const published = this.stored?.published ?? {};
    const all = await this.deps.catalog.list();
    return all
      .filter((p) => p.active || published[p.id])
      .map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        currency: p.currency,
        imageUrl: p.imageUrl,
        inStock: p.inStock,
        published: Boolean(published[p.id]),
        publishedAt: published[p.id],
        problem: this.problemWith(p),
      }));
  }

  // ---- connect ---------------------------------------------------------------

  /** Asks Meta whether this Catalog ID can be read with the connected token. Nothing is saved. */
  async check(catalogId: string): Promise<WhatsAppCatalogCheck> {
    const id = this.cleanId(catalogId);
    const body = await this.call<{ name?: string; product_count?: number }>("GET", `${id}?fields=name,product_count`);
    return { name: body.name ?? "", productCount: Number(body.product_count ?? 0) };
  }

  async connect(input: { catalogId: string; productUrlTemplate?: string }): Promise<WhatsAppCatalogConnectResult> {
    const { repos, config } = this.deps;
    const id = this.cleanId(input.catalogId);
    const template = (input.productUrlTemplate ?? "").trim();
    if (template && !isHttpUrl(template.replaceAll("{id}", "x"))) {
      throw bad("The product page address must start with https:// (use {id} where the product id goes).");
    }
    const checked = await this.check(id);

    const sameCatalog = this.stored?.catalogId === id;
    this.stored = {
      catalogId: id,
      name: checked.name || undefined,
      productUrlTemplate: template && template !== this.defaultTemplate() ? template : undefined,
      connectedAt: new Date().toISOString(),
      published: sameCatalog ? (this.stored?.published ?? {}) : {},
    };
    await this.persist();
    recordAudit(repos, {
      actor: "owner",
      action: "settings.catalog_connected",
      entityType: "settings",
      entityId: "catalog",
      detail: `Connected the WhatsApp catalogue ${checked.name || id}`,
    });

    // Switch the catalogue on for the number, so customers see it in their chats.
    let visibleInChats = false;
    let visibilityNote: string | undefined;
    if (!config.whatsapp.phoneNumberId) {
      visibilityNote = "Connect your WhatsApp number first, then save the catalogue again to show it in chats.";
    } else {
      try {
        await this.call("POST", `${config.whatsapp.phoneNumberId}/whatsapp_commerce_settings?is_catalog_visible=true`, undefined, true);
        visibleInChats = true;
      } catch (err) {
        visibilityNote =
          err instanceof HttpError
            ? `The catalogue is saved, but Meta would not switch it on for your number: ${err.message}`
            : "The catalogue is saved, but it could not be switched on for your number.";
      }
    }
    return { catalog: this.view(), visibleInChats, visibilityNote };
  }

  /** Forgets the catalogue here. Products already in Meta stay there unless they were removed first. */
  async disconnect(): Promise<WhatsAppCatalogView> {
    this.stored = null;
    await this.deps.repos.aiSettings.set(CATALOG_KEY, "");
    recordAudit(this.deps.repos, {
      actor: "owner",
      action: "settings.catalog_disconnected",
      entityType: "settings",
      entityId: "catalog",
      detail: "Disconnected the WhatsApp catalogue",
    });
    return this.view();
  }

  // ---- add / remove ----------------------------------------------------------

  async add(selection: CatalogSelection): Promise<WhatsAppCatalogChange> {
    const saved = this.requireConnected();
    const wanted = await this.resolve(selection, (p) => !this.problemWith(p));
    const failed: WhatsAppCatalogChange["failed"] = [];
    const sendable: CatalogProduct[] = [];
    for (const product of wanted) {
      const problem = this.problemWith(product);
      if (problem) failed.push({ productId: product.id, name: product.name, reason: problem });
      else sendable.push(product);
    }

    const accepted = await this.send(
      sendable.map((p) => ({ product: p, request: { method: "UPDATE" as const, data: this.itemFor(p) } })),
      failed,
    );
    const now = new Date().toISOString();
    for (const id of accepted) saved.published[id] = saved.published[id] ?? now;
    await this.persist();
    this.audit("catalog_add", `Added ${accepted.length} product(s) to the WhatsApp catalogue`);
    return { requested: wanted.length, sent: accepted.length, failed };
  }

  async remove(selection: CatalogSelection): Promise<WhatsAppCatalogChange> {
    const saved = this.requireConnected();
    const failed: WhatsAppCatalogChange["failed"] = [];
    // Removing works from the ids alone, so a product that has since been
    // deleted from the store can still be taken out of the catalogue.
    const ids =
      "all" in selection
        ? Object.keys(saved.published)
        : [...new Set(selection.productIds.filter((id) => typeof id === "string" && id))];
    const known = new Map((await this.deps.catalog.list()).map((p) => [p.id, p.name]));
    const removed = await this.send(
      ids.map((id) => ({
        product: { id, name: known.get(id) ?? id } as Pick<CatalogProduct, "id" | "name">,
        request: { method: "DELETE" as const, data: { id } },
      })),
      failed,
    );
    for (const id of removed) delete saved.published[id];
    await this.persist();
    this.audit("catalog_remove", `Removed ${removed.length} product(s) from the WhatsApp catalogue`);
    return { requested: ids.length, sent: removed.length, failed };
  }

  /** Reads what Meta really holds and makes the local "added" list match it. */
  async refresh(): Promise<{ inCatalog: number }> {
    const saved = this.requireConnected();
    const known = new Set((await this.deps.catalog.list()).map((p) => p.id));
    const inMeta = new Set<string>();
    let path: string | null = `${saved.catalogId}/products?fields=retailer_id&limit=500`;
    for (let page = 0; path && page < MAX_PAGES; page += 1) {
      const body: { data?: Array<{ retailer_id?: string }>; paging?: { next?: string } } = await this.call("GET", path);
      for (const item of body.data ?? []) if (item.retailer_id && known.has(item.retailer_id)) inMeta.add(item.retailer_id);
      const next = body.paging?.next;
      // Meta returns an absolute URL; accept only canonical Meta Graph paging URLs.
      path =
        typeof next === "string" && /^https:\/\/graph\.facebook\.com\/v\d+\.\d+\//.test(next)
          ? next.replace(/^https:\/\/graph\.facebook\.com\/v\d+\.\d+\//, "")
          : null;
    }
    const now = new Date().toISOString();
    saved.published = Object.fromEntries([...inMeta].map((id) => [id, saved.published[id] ?? now]));
    await this.persist();
    return { inCatalog: inMeta.size };
  }

  // ---- keeping up with the store ---------------------------------------------

  /**
   * Runs after every store sync: re-sends price, stock and name for what is in the
   * catalogue, and takes out products the store no longer sells. Never throws; a
   * failure is kept for the dashboard to show.
   */
  async resync(): Promise<void> {
    const saved = this.stored;
    if (!saved || Object.keys(saved.published).length === 0 || !this.deps.config.whatsapp.token) return;
    const pinnedCatalogId = saved.catalogId;
    const stillPinned = (): boolean => this.stored === saved && this.stored?.catalogId === pinnedCatalogId;
    try {
      const byId = new Map((await this.deps.catalog.list()).map((p) => [p.id, p]));
      if (!stillPinned()) return;
      const update: Array<{ product: CatalogProduct; request: BatchRequest }> = [];
      const drop: Array<{ product: Pick<CatalogProduct, "id" | "name">; request: BatchRequest }> = [];
      for (const id of Object.keys(saved.published)) {
        const product = byId.get(id);
        if (!product || this.problemWith(product)) {
          drop.push({ product: { id, name: product?.name ?? id }, request: { method: "DELETE", data: { id } } });
        } else {
          update.push({ product, request: { method: "UPDATE", data: this.itemFor(product) } });
        }
      }
      const failed: WhatsAppCatalogChange["failed"] = [];
      if (!stillPinned()) return;
      await this.send(update, failed);
      if (!stillPinned()) return;
      const removed = await this.send(drop, failed);
      if (!stillPinned()) return;
      for (const id of removed) delete saved.published[id];
      saved.lastError = failed.length > 0 ? `${failed[0].name}: ${failed[0].reason}` : undefined;
      await this.persist();
    } catch (err) {
      if (!stillPinned()) return;
      saved.lastError = err instanceof Error ? err.message.slice(0, 200) : "Could not update the WhatsApp catalogue";
      await this.persist().catch(() => undefined);
      log.warn("could not update the WhatsApp catalogue after a store sync", { error: err });
    }
  }

  // ---- helpers ---------------------------------------------------------------

  private requireConnected(): StoredCatalog {
    if (!this.stored) {
      throw new HttpError("catalog_not_connected", 409, "Save your Catalog ID first, then add products.");
    }
    return this.stored;
  }

  private cleanId(value: string): string {
    const id = (value ?? "").trim();
    if (!/^\d{5,25}$/.test(id)) {
      throw bad("The Catalog ID is a number. Copy it from Meta Commerce Manager → your catalogue → Settings.");
    }
    return id;
  }

  private async persist(): Promise<void> {
    await this.deps.repos.aiSettings.set(CATALOG_KEY, this.stored ? JSON.stringify(this.stored) : "");
  }

  private audit(action: string, detail: string): void {
    recordAudit(this.deps.repos, { actor: "owner", action: `settings.${action}`, entityType: "settings", entityId: "catalog", detail });
  }

  /** Where a product's page is on the store, unless the owner set their own pattern. */
  private defaultTemplate(): string {
    const info = this.deps.storeInfo();
    let origin = "";
    try {
      origin = new URL(info.baseUrl).origin;
    } catch {
      return "";
    }
    if (info.platform === "woocommerce") return `${origin}/?p={id}`;
    if (info.platform === "custom") return `${origin}/product/{id}`;
    return origin;
  }

  private linkFor(product: CatalogProduct): string {
    const template = this.stored?.productUrlTemplate || this.defaultTemplate();
    return template.replaceAll("{id}", encodeURIComponent(product.id));
  }

  /** Why a product cannot go into the catalogue right now (Meta needs a photo and a page). */
  private problemWith(product: CatalogProduct): string | undefined {
    if (!product.active) return "Hidden in your store";
    if (!product.imageUrl || !isHttpUrl(product.imageUrl)) return "Needs a photo: Meta will not accept a product without one";
    if (!isHttpUrl(this.linkFor(product))) return "The product page address is not set";
    return undefined;
  }

  private itemFor(product: CatalogProduct): Record<string, unknown> {
    const options = product.variants.length > 0 ? ` Options: ${product.variants.map((v) => v.label).join(", ")}.` : "";
    return {
      id: product.id,
      title: product.name.slice(0, 150),
      description: `${product.description || product.name}${options}`.slice(0, 5000),
      availability: product.inStock ? "in stock" : "out of stock",
      condition: "new",
      price: metaPrice(product.price, product.currency),
      link: this.linkFor(product),
      image_link: product.imageUrl,
      brand: (this.deps.config.store.name || "Store").slice(0, 100),
      ...(product.category ? { product_type: product.category.slice(0, 750) } : {}),
    };
  }

  private async resolve(selection: CatalogSelection, usable: (p: CatalogProduct) => boolean): Promise<CatalogProduct[]> {
    const all = await this.deps.catalog.list();
    if ("all" in selection) return all.filter((p) => p.active && usable(p));
    const wanted = new Set(selection.productIds);
    return all.filter((p) => wanted.has(p.id));
  }

  /**
   * Sends requests to Meta in batches. Returns the product ids Meta accepted;
   * ones it rejected are added to `failed` with Meta's reason.
   */
  private async send(
    entries: Array<{ product: Pick<CatalogProduct, "id" | "name">; request: BatchRequest }>,
    failed: WhatsAppCatalogChange["failed"],
  ): Promise<string[]> {
    const saved = this.requireConnected();
    const accepted: string[] = [];
    for (let i = 0; i < entries.length; i += BATCH_SIZE) {
      const chunk = entries.slice(i, i + BATCH_SIZE);
      const body = await this.call<{ validation_status?: ValidationStatus[] }>("POST", `${saved.catalogId}/items_batch`, {
        item_type: "PRODUCT_ITEM",
        allow_upsert: "true",
        requests: JSON.stringify(chunk.map((e) => e.request)),
      });
      const status = body.validation_status ?? [];
      const reasons = new Map<string, string>();
      let unplaced: string | undefined;
      status.forEach((s, index) => {
        const message = s.errors?.find((e) => e.message)?.message?.slice(0, 200);
        if (!message) return;
        // Meta names the item, or its row in the request; failing both, entries line up with the request.
        const id =
          s.retailer_id ??
          (typeof s.row_number === "number" ? chunk[s.row_number - 1]?.product.id : undefined) ??
          (status.length === chunk.length ? chunk[index].product.id : undefined);
        if (id) reasons.set(id, message);
        else unplaced = unplaced ?? message;
      });
      for (const { product } of chunk) {
        // An error Meta did not tie to an item must not be reported as a success.
        const reason = reasons.get(product.id) ?? unplaced;
        if (reason) failed.push({ productId: product.id, name: product.name, reason });
        else accepted.push(product.id);
      }
    }
    return accepted;
  }

  /**
   * One Graph API call with the WhatsApp token; Meta's errors become messages the owner can act on.
   * `quoteMeta` keeps Meta's own wording for "not found" style errors, for calls that are not about the catalogue itself.
   */
  private async call<T>(method: "GET" | "POST", path: string, form?: Record<string, string>, quoteMeta = false): Promise<T> {
    const { config, graphFetch } = this.deps;
    if (!config.whatsapp.token) {
      throw new HttpError(
        "whatsapp_not_connected",
        409,
        "Connect your WhatsApp number first. The catalogue uses the same Meta access token (it needs the catalog_management permission).",
      );
    }
    const url = `https://graph.facebook.com/${config.whatsapp.graphVersion}/${path}`;
    let res: Response;
    try {
      res = await (graphFetch ?? fetch)(url, {
        method,
        headers: {
          Authorization: `Bearer ${config.whatsapp.token}`,
          ...(form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
        },
        ...(form ? { body: new URLSearchParams(form).toString() } : {}),
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new HttpError("whatsapp_unreachable", 502, "Could not reach Meta (graph.facebook.com). Check the internet connection and try again.");
    }
    const body = (await res.json().catch(() => ({}))) as { error?: { message?: string; code?: number } } & Record<string, unknown>;
    if (!res.ok) throw this.metaError(res.status, body.error, quoteMeta);
    return body as T;
  }

  private metaError(status: number, error?: { message?: string; code?: number }, quoteMeta = false): HttpError {
    const message = (error?.message ?? "").slice(0, 200);
    if (quoteMeta && error?.code !== 190) {
      return new HttpError("catalog_failed", 422, `Meta said: ${message || `HTTP ${status}`}`);
    }
    if (error?.code === 190) {
      return new HttpError("whatsapp_token_rejected", 422, "Meta rejected the access token (wrong or expired). Reconnect your WhatsApp number with a new token.");
    }
    if (error?.code === 200 || error?.code === 10 || /permission/i.test(message)) {
      return new HttpError(
        "catalog_permission",
        422,
        "Your Meta access token is not allowed to manage catalogues. Create a new token in Meta Business settings → System users with catalog_management and business_management ticked, then reconnect your number.",
      );
    }
    if (error?.code === 100 || error?.code === 803 || status === 404) {
      return new HttpError(
        "catalog_not_found",
        422,
        "Meta could not find that catalogue for this token. Check the Catalog ID, and that the catalogue belongs to the same Meta business as your WhatsApp number.",
      );
    }
    return new HttpError("catalog_failed", 422, `Meta said: ${message || `HTTP ${status}`}`);
  }
}
