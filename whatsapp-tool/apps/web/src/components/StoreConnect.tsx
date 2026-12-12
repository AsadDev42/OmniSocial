// "Connect your store": the owner pastes their store's website address, the
// API detects the platform (Shopify, WooCommerce or a custom API), shows what
// would be imported, and only then replaces the local catalogue.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { CatalogSyncLog, StoreConnectionInfo, StoreConnectionPreview, StorePlatform } from "@wat/shared";
import {
  ApiError,
  connectStore,
  disconnectStore,
  getStoreConnection,
  listCatalogProducts,
  listSyncLog,
  previewStoreConnection,
  syncCatalog,
  type StoreConnectionInput,
} from "../api/client";
import { IconImage, IconStore } from "./icons";

const PLATFORM_LABEL: Record<StoreConnectionInfo["platform"], string> = {
  shopify: "Shopify",
  woocommerce: "WooCommerce",
  custom: "Custom API",
  fixture: "Test data",
};

function money(amount: number, currency: string): string {
  return `${currency} ${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}

interface StoreConnectProps {
  /** Called after the catalogue changed so the page can reload its table. */
  onCatalogueChanged: () => void;
  onUnauthorized: () => void;
}

type Busy = "checking" | "connecting" | "disconnecting" | null;

export function StoreConnect({ onCatalogueChanged, onUnauthorized }: StoreConnectProps) {
  const [connection, setConnection] = useState<StoreConnectionInfo | null>(null);
  const [url, setUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [platform, setPlatform] = useState<StorePlatform | "">("");
  const [currency, setCurrency] = useState("");
  const [preview, setPreview] = useState<StoreConnectionPreview | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ message: string; errors: string[] } | null>(null);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : "Something went wrong");
    },
    [onUnauthorized],
  );

  useEffect(() => {
    getStoreConnection().then(setConnection).catch(handleError);
  }, [handleError]);

  // How many products the bot can sell right now, and when they were last pulled in.
  const [catalogue, setCatalogue] = useState<{ ready: number; updatedAt: string | null } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const loadCatalogue = useCallback(async () => {
    try {
      const [items, syncs] = await Promise.all([listCatalogProducts(), listSyncLog()]);
      setCatalogue({ ready: items.filter((p) => p.active && p.inStock).length, updatedAt: syncs[0]?.finishedAt ?? null });
    } catch (err) {
      handleError(err);
    }
  }, [handleError]);
  useEffect(() => {
    void loadCatalogue();
  }, [loadCatalogue]);

  const refresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const sync = await syncCatalog();
      setResult({
        message: `Products refreshed: ${sync.productsUpserted} of ${sync.productsSeen} updated from ${connection?.storeName ?? "the store"}.`,
        errors: sync.errors,
      });
      await loadCatalogue();
      onCatalogueChanged();
    } catch (err) {
      handleError(err);
    } finally {
      setRefreshing(false);
    }
  };

  const input = (): StoreConnectionInput => ({
    url: url.trim(),
    ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
    ...(platform ? { platform } : {}),
    ...(currency.trim() ? { currency: currency.trim() } : {}),
  });

  const check = async (event: FormEvent) => {
    event.preventDefault();
    if (!url.trim()) return;
    setBusy("checking");
    setError(null);
    setResult(null);
    setPreview(null);
    try {
      setPreview(await previewStoreConnection(input()));
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(null);
    }
  };

  const summarise = (sync: CatalogSyncLog, name: string) => ({
    message: `Imported ${sync.productsUpserted} of ${sync.productsSeen} products from ${name}.`,
    errors: sync.errors,
  });

  const connect = async () => {
    setBusy("connecting");
    setError(null);
    try {
      const done = await connectStore(input());
      setConnection(done.connection);
      setResult(summarise(done.sync, done.connection.storeName));
      setPreview(null);
      setUrl("");
      setApiKey("");
      void loadCatalogue();
      onCatalogueChanged();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(null);
    }
  };

  const disconnect = async () => {
    setConfirmingDisconnect(false);
    setBusy("disconnecting");
    setError(null);
    try {
      const done = await disconnectStore();
      setConnection(done.connection);
      setResult({ message: "Store disconnected. The test catalogue is back.", errors: done.sync.errors });
      void loadCatalogue();
      onCatalogueChanged();
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(null);
    }
  };

  const saved = connection?.source === "saved";
  const name = connection?.storeName || "Store";
  const sourceText =
    connection?.source === "saved"
      ? connection.baseUrl
      : connection?.source === "env"
        ? `${connection.baseUrl} (set by the server configuration)`
        : "Built-in sample products. Not a real store.";

  return (
    <div className="card store-card">
      <div className="store-head">
        <div className="store-identity">
          <span className="store-avatar">
            {saved ? name.charAt(0).toUpperCase() : <IconStore width={22} height={22} />}
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="store-name">
              {connection ? (saved || connection.source === "env" ? name : "Test store") : "Loading…"}
              {connection && (
                <span className={`pill ${connection.source === "fixture" ? "pill-warn" : "pill-ok"}`}>
                  {connection.source === "fixture" ? "Test data" : PLATFORM_LABEL[connection.platform]}
                </span>
              )}
            </div>
            <div className="store-url">{connection ? sourceText : ""}</div>
          </div>
        </div>
        {saved &&
          (confirmingDisconnect ? (
            <div className="toolbar" style={{ margin: 0 }}>
              <span className="conv-meta" style={{ margin: 0 }}>
                Removes this store's products from the tool.
              </span>
              <button type="button" className="danger-button" disabled={busy !== null} onClick={() => void disconnect()}>
                Yes, disconnect
              </button>
              <button type="button" className="ghost-button" onClick={() => setConfirmingDisconnect(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="danger-button"
              disabled={busy !== null}
              onClick={() => setConfirmingDisconnect(true)}
            >
              {busy === "disconnecting" ? <span className="spinner" /> : null}
              Disconnect
            </button>
          ))}
      </div>

      <div className="store-body">
        {catalogue && (
          <div className="catalogue-line">
            <span>
              <strong>{catalogue.ready}</strong> product{catalogue.ready === 1 ? "" : "s"} ready for the bot
              {catalogue.updatedAt ? ` · updated ${new Date(catalogue.updatedAt).toLocaleString()}` : ""}
            </span>
            <button type="button" className="small-button" disabled={refreshing || busy !== null} onClick={() => void refresh()}>
              {refreshing ? <span className="spinner" /> : null}
              Refresh products
            </button>
          </div>
        )}
        <h3>{saved ? "Connect another store" : "Connect your store"}</h3>
        <p>
          Products and prices are managed in your store's own admin panel. Paste the store's website address to pull them in;
          Shopify and WooCommerce need nothing else.
          {saved && " Connecting another store replaces the current products."}
        </p>

        {error && <p className="form-error">{error}</p>}
        {result && (
          <div className="live-banner" style={{ marginBottom: 14 }}>
            <span>
              {result.message}
              {result.errors.length > 0 && ` ${result.errors.length} problem(s): ${result.errors.slice(0, 3).join("; ")}`}
            </span>
          </div>
        )}

        <form onSubmit={(e) => void check(e)}>
          <div className="input-row">
            <input
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="mystore.com"
              aria-label="Store website address"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <button type="submit" className="primary-button" disabled={busy !== null || !url.trim()}>
              {busy === "checking" ? <span className="spinner" /> : null}
              {busy === "checking" ? "Checking…" : "Check store"}
            </button>
          </div>

          <details className="advanced">
            <summary>Advanced options</summary>
            <div className="advanced-grid">
              <label className="field">
                Platform
                <select value={platform} onChange={(e) => setPlatform(e.target.value as StorePlatform | "")}>
                  <option value="">Detect automatically</option>
                  <option value="shopify">Shopify</option>
                  <option value="woocommerce">WooCommerce</option>
                  <option value="custom">Custom API</option>
                </select>
              </label>
              <label className="field">
                API key
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder={saved && connection?.hasApiKey ? "Saved (leave blank to keep)" : "Custom API only"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </label>
              <label className="field">
                Currency
                <input
                  type="text"
                  maxLength={3}
                  placeholder="Auto (e.g. PKR)"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                />
              </label>
            </div>
          </details>
        </form>

        <div className="platform-badges">
          Works with
          <span className="pill pill-muted">Shopify</span>
          <span className="pill pill-muted">WooCommerce</span>
          <span className="pill pill-muted">Custom API</span>
        </div>

        {preview && (
          <div className="preview">
            <div className="preview-head">
              <div>
                <div className="preview-title">{preview.storeName}</div>
                <div className="preview-facts">
                  <span className="pill pill-ok">{PLATFORM_LABEL[preview.platform]}</span>
                  <span className="pill pill-info">
                    {preview.productCount.toLocaleString()}
                    {preview.exact ? "" : "+"} products
                  </span>
                  <span className="pill pill-muted">{preview.currency}</span>
                </div>
              </div>
              <div className="toolbar" style={{ margin: 0 }}>
                <button type="button" className="primary-button" disabled={busy !== null} onClick={() => void connect()}>
                  {busy === "connecting" ? <span className="spinner" /> : null}
                  {busy === "connecting" ? "Importing…" : "Import products"}
                </button>
                <button type="button" className="ghost-button" disabled={busy !== null} onClick={() => setPreview(null)}>
                  Cancel
                </button>
              </div>
            </div>

            {preview.sample.length > 0 && (
              <div className="sample-grid">
                {preview.sample.map((product) => (
                  <div className="sample" key={product.name}>
                    <div
                      className="sample-img"
                      style={product.imageUrl ? { backgroundImage: `url("${product.imageUrl}")` } : undefined}
                    >
                      {!product.imageUrl && (
                        <span style={{ display: "grid", placeItems: "center", height: "100%", color: "var(--muted)" }}>
                          <IconImage width={26} height={26} />
                        </span>
                      )}
                    </div>
                    <div className="sample-info">
                      <div className="sample-name">{product.name}</div>
                      <div className="sample-price">{money(product.price, product.currency)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="preview-note">
              Importing replaces the current product catalogue with this store's products.
              {!preview.canCreateOrders &&
                " This store can't receive orders from the tool, so WhatsApp orders are kept here in the Orders page."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
