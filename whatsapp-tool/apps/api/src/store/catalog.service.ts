// Catalogue service: owns the tool's local copy of the store catalogue.
// The store backend is the single source of truth; sync pulls from it and
// upserts locally. Everything customer-facing (chat flow, dashboard, AI in
// later phases) reads the local copy, so prices in messages always come from
// synced backend data, never from hand-typed values.

import { randomUUID } from "node:crypto";
import type { CatalogProduct, CatalogSyncLog } from "@wat/shared";
import type { ProductRepository, SyncLogRepository } from "../db/repositories";
import type { BackendProduct, StoreBackendClient } from "./store.backend";

export class CatalogService {
  private readonly syncListeners: Array<() => Promise<void>> = [];

  constructor(
    private readonly products: ProductRepository,
    private readonly syncLog: SyncLogRepository,
    private readonly backend: StoreBackendClient,
  ) {}

  /** Runs after every sync, in the background: a failure here never affects the sync itself. */
  onSynced(listener: () => Promise<void>): void {
    this.syncListeners.push(listener);
  }

  /** Pulls every product from the store backend and upserts it locally. */
  async sync(): Promise<CatalogSyncLog> {
    const startedAt = new Date().toISOString();
    const errors: string[] = [];
    let seen = 0;
    let upserted = 0;
    try {
      const remote = await this.backend.listProducts();
      seen = remote.length;
      for (const product of remote) {
        try {
          await this.products.upsert(mapBackendProduct(product));
          upserted += 1;
        } catch (err) {
          errors.push(`product ${product.id}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      // A product the store no longer lists (archived, hidden, deleted) must stop
      // being offered in chat. It is hidden here, not deleted, so carts and
      // orders that reference it keep working. Only after a clean, non-empty
      // sync, so a flaky feed can never hide the whole catalogue.
      if (remote.length > 0 && errors.length === 0) {
        const live = new Set(remote.map((p) => p.id));
        for (const local of await this.products.list()) {
          if (!live.has(local.id) && (local.active || local.inStock)) {
            await this.products.upsert({ ...local, active: false, inStock: false, updatedAt: new Date().toISOString() });
          }
        }
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
    const entry: CatalogSyncLog = {
      id: randomUUID(),
      startedAt,
      finishedAt: new Date().toISOString(),
      source: this.backend.kind,
      productsSeen: seen,
      productsUpserted: upserted,
      errors,
    };
    await this.syncLog.add(entry);
    for (const listener of this.syncListeners) {
      void Promise.resolve()
        .then(listener)
        .catch(() => undefined);
    }
    return entry;
  }

  async list(options?: { activeOnly?: boolean }): Promise<CatalogProduct[]> {
    return this.products.list(options);
  }

  async get(id: string): Promise<CatalogProduct | null> {
    return this.products.findById(id);
  }

  /** Case-insensitive substring search over name and description. */
  async search(query: string): Promise<CatalogProduct[]> {
    const needle = query.trim().toLowerCase();
    const all = await this.products.list({ activeOnly: true });
    if (!needle) return all;
    return all.filter(
      (p) => p.name.toLowerCase().includes(needle) || p.description.toLowerCase().includes(needle),
    );
  }

  async recentSyncs(limit?: number): Promise<CatalogSyncLog[]> {
    return this.syncLog.list(limit);
  }
}

export function mapBackendProduct(product: BackendProduct): CatalogProduct {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    currency: product.currency,
    imageUrl: product.imageUrl,
    variants: product.variants.map((v) => ({ ...v })),
    inStock: product.inStock,
    active: product.active,
    category: product.category,
    updatedAt: new Date().toISOString(),
  };
}
