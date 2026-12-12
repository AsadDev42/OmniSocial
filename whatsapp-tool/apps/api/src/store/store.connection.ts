// Store connection service: lets the owner point the tool at their own store
// from the dashboard instead of editing environment variables.
//
//   preview(url)   probe the address, detect the platform, show what would import
//   connect(url)   preview, save the connection, switch the live backend, replace
//                  the local catalogue with the new store's products
//   disconnect()   back to the environment-configured store (or the TEST fixture)
//
// Precedence at boot: a connection saved from the dashboard, then
// STORE_API_BASE_URL, then the built-in fixture. The connection is stored in
// the settings key/value table; an API key (custom API only) is encrypted with
// a key derived from JWT_SECRET and is never returned to the browser.

import type {
  CatalogSyncLog,
  StoreConnectionInfo,
  StoreConnectionPreview,
  StorePlatform,
} from "@wat/shared";
import type { AppConfig } from "../config/env";
import type { Repositories } from "../db/repositories";
import { HttpError } from "../lib/http-error";
import { createLogger } from "../lib/logger";
import { RemoteFetchError, parseStoreUrl } from "../lib/safe-fetch";
import { decryptSecret, encryptSecret } from "../lib/secret-box";
import { recordAudit } from "../ops/audit";
import type { CatalogService } from "./catalog.service";
import { createConnector, detectConnector, type StoreConnector } from "./connectors";
import type { FetchLike, StoreBackendClient, SwitchableStoreBackend } from "./store.backend";

const log = createLogger("store-connection");
const SETTINGS_KEY = "store.connection";
const PLATFORMS: ReadonlySet<string> = new Set(["shopify", "woocommerce", "custom"]);

interface SavedConnection {
  platform: StorePlatform;
  baseUrl: string;
  storeName: string;
  currency: string;
  /** Encrypted API key (custom API only). */
  apiKeyEnc?: string;
  connectedAt: string;
}

export interface ConnectInput {
  url: string;
  apiKey?: string;
  platform?: string;
  currency?: string;
}

export interface StoreConnectionDeps {
  repos: Repositories;
  catalog: CatalogService;
  backend: SwitchableStoreBackend;
  /** Backend used when nothing is saved: STORE_API_BASE_URL or the TEST fixture. */
  fallback: StoreBackendClient;
  config: AppConfig;
  /** SSRF-guarded fetch in production; canned responses in tests. */
  fetchFn: FetchLike;
}

function toHttpError(err: unknown): HttpError {
  if (err instanceof HttpError) return err;
  if (err instanceof RemoteFetchError) {
    const status = err.code === "unreachable" ? 502 : err.code === "unsafe_url" ? 400 : 422;
    return new HttpError(`store_${err.code}`, status, err.message);
  }
  return new HttpError(
    "store_request_failed",
    502,
    err instanceof Error ? err.message : "The store could not be read",
  );
}

export class StoreConnectionService {
  private saved: SavedConnection | null = null;
  /** Decrypted API key of the saved connection; memory only. */
  private apiKey = "";
  private busy = false;

  constructor(private readonly deps: StoreConnectionDeps) {}

  /** Loads a connection saved by an earlier run, if any. Never throws. */
  async init(): Promise<void> {
    try {
      const raw = await this.deps.repos.aiSettings.get(SETTINGS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedConnection>;
      if (!parsed.platform || !PLATFORMS.has(parsed.platform) || !parsed.baseUrl) return;
      const saved = parsed as SavedConnection;
      let apiKey = "";
      if (saved.apiKeyEnc) {
        try {
          apiKey = decryptSecret(saved.apiKeyEnc, this.deps.config.jwtSecret);
        } catch {
          log.warn("saved store API key could not be decrypted; the owner must re-enter it");
        }
      }
      this.saved = saved;
      this.apiKey = apiKey;
      this.deps.backend.swap(
        createConnector(saved.platform, saved.baseUrl, { apiKey, currency: saved.currency }, this.deps.fetchFn),
      );
      log.info("loaded saved store connection", { platform: saved.platform, host: new URL(saved.baseUrl).hostname });
    } catch (err) {
      log.warn("saved store connection unreadable; using the default store", { error: err });
    }
  }

  info(): StoreConnectionInfo {
    const { config } = this.deps;
    if (this.saved) {
      return {
        source: "saved",
        platform: this.saved.platform,
        baseUrl: this.saved.baseUrl,
        storeName: this.saved.storeName,
        currency: this.saved.currency,
        hasApiKey: Boolean(this.apiKey),
        canCreateOrders: this.saved.platform === "custom",
        connectedAt: this.saved.connectedAt,
      };
    }
    if (config.store.apiBaseUrl) {
      let origin = config.store.apiBaseUrl;
      try {
        origin = new URL(config.store.apiBaseUrl).origin;
      } catch {
        // Show the raw value; boot validation already warned about it.
      }
      return {
        source: "env",
        platform: "custom",
        baseUrl: origin,
        storeName: config.store.name,
        currency: "",
        hasApiKey: Boolean(config.store.apiKey),
        canCreateOrders: true,
      };
    }
    return {
      source: "fixture",
      platform: "fixture",
      baseUrl: "",
      storeName: config.store.name,
      currency: "",
      hasApiKey: false,
      canCreateOrders: true,
    };
  }

  async preview(input: ConnectInput): Promise<StoreConnectionPreview> {
    try {
      return (await this.probe(input)).preview;
    } catch (err) {
      throw toHttpError(err);
    }
  }

  async connect(input: ConnectInput): Promise<{ connection: StoreConnectionInfo; sync: CatalogSyncLog }> {
    if (this.busy) throw new HttpError("store_busy", 409, "A store connection is already in progress");
    this.busy = true;
    try {
      const { preview, connector, apiKey } = await this.probe(input);
      if (preview.productCount === 0) {
        throw new HttpError("store_no_products", 422, "This store has no published products to import yet");
      }
      const saved: SavedConnection = {
        platform: preview.platform,
        baseUrl: preview.baseUrl,
        storeName: preview.storeName,
        currency: preview.currency,
        ...(apiKey ? { apiKeyEnc: encryptSecret(apiKey, this.deps.config.jwtSecret) } : {}),
        connectedAt: new Date().toISOString(),
      };
      await this.deps.repos.aiSettings.set(SETTINGS_KEY, JSON.stringify(saved));
      this.saved = saved;
      this.apiKey = apiKey;
      this.deps.backend.swap(connector);

      // The new store replaces the old catalogue outright: mixing products
      // from two stores in one chat catalogue would quote the wrong prices.
      await this.deps.repos.products.clear();
      const sync = await this.deps.catalog.sync();
      recordAudit(this.deps.repos, {
        actor: "owner",
        action: "store.connect",
        entityType: "store",
        entityId: new URL(saved.baseUrl).hostname,
        detail: `Connected ${saved.platform} store ${new URL(saved.baseUrl).hostname}: ${sync.productsUpserted} product(s) imported`,
      });
      return { connection: this.info(), sync };
    } catch (err) {
      throw toHttpError(err);
    } finally {
      this.busy = false;
    }
  }

  async disconnect(): Promise<{ connection: StoreConnectionInfo; sync: CatalogSyncLog }> {
    if (this.busy) throw new HttpError("store_busy", 409, "A store connection is already in progress");
    this.busy = true;
    try {
      const previous = this.saved;
      await this.deps.repos.aiSettings.set(SETTINGS_KEY, "");
      this.saved = null;
      this.apiKey = "";
      this.deps.backend.swap(this.deps.fallback);
      await this.deps.repos.products.clear();
      const sync = await this.deps.catalog.sync();
      recordAudit(this.deps.repos, {
        actor: "owner",
        action: "store.disconnect",
        entityType: "store",
        entityId: previous ? new URL(previous.baseUrl).hostname : "",
        detail: `Disconnected the store; catalogue reset from ${sync.source}`,
      });
      return { connection: this.info(), sync };
    } catch (err) {
      throw toHttpError(err);
    } finally {
      this.busy = false;
    }
  }

  private async probe(
    input: ConnectInput,
  ): Promise<{ preview: StoreConnectionPreview; connector: StoreConnector; apiKey: string }> {
    const url = parseStoreUrl(String(input.url ?? ""));
    const platform = input.platform ? String(input.platform) : undefined;
    if (platform && !PLATFORMS.has(platform)) {
      throw new HttpError("bad_request", 400, "Unknown store platform");
    }
    const currency = input.currency?.trim().toUpperCase();
    if (currency && !/^[A-Z]{3}$/.test(currency)) {
      throw new HttpError("bad_request", 400, "Currency must be a 3-letter code such as PKR or USD");
    }
    // Re-saving the same store without retyping the key keeps the stored one.
    const typedKey = input.apiKey?.trim() ?? "";
    const sameStore = this.saved !== null && new URL(this.saved.baseUrl).origin === url.origin;
    const apiKey = typedKey || (sameStore ? this.apiKey : "");

    const connector = await detectConnector(
      { url, apiKey, platform: platform as StorePlatform | undefined, currency },
      this.deps.fetchFn,
    );
    const preview = await connector.describe();
    return { preview, connector, apiKey: connector.platform === "custom" ? apiKey : "" };
  }
}
