// The catalogue customers can browse inside WhatsApp (Meta Commerce). The owner
// connects a Catalog ID once, then adds products from the store to it, or removes
// them, with one button each. Products and prices are still changed in the
// store's admin panel; this only chooses what shows up in WhatsApp, and price and
// stock follow the store automatically.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { WhatsAppCatalogChange, WhatsAppCatalogCheck } from "@wat/shared";
import {
  addToWhatsAppCatalog,
  checkWhatsAppCatalog,
  connectWhatsAppCatalog,
  disconnectWhatsAppCatalog,
  getWhatsAppCatalog,
  refreshWhatsAppCatalog,
  removeFromWhatsAppCatalog,
  type WhatsAppCatalogSelection,
  type WhatsAppCatalogState,
} from "../../api/client";
import { IconProducts } from "../icons";
import { Notice, SettingsCard, reportError, type Tone } from "./parts";

interface CatalogCardProps {
  onUnauthorized: () => void;
  /** Bumped when the store's products change, so the list is read again. */
  reloadKey?: number;
}

type Busy = "checking" | "saving" | "disconnecting" | "all" | "removing-all" | "refreshing" | string | null;

function money(amount: number, currency: string): string {
  return `${currency} ${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}

export function CatalogCard({ onUnauthorized, reloadKey = 0 }: CatalogCardProps) {
  const [state, setState] = useState<WhatsAppCatalogState | null>(null);
  const [catalogId, setCatalogId] = useState("");
  const [template, setTemplate] = useState("");
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<WhatsAppCatalogCheck | null>(null);
  const [saved, setSaved] = useState<{ visibleInChats: boolean; note?: string } | null>(null);
  const [change, setChange] = useState<{ verb: string; result: WhatsAppCatalogChange } | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [confirmRemoveAll, setConfirmRemoveAll] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);

  const load = useCallback(async () => {
    try {
      const next = await getWhatsAppCatalog();
      setState(next);
      setCatalogId((current) => current || next.catalog.catalogId);
      setTemplate((current) => current || (next.catalog.productUrlTemplate !== next.catalog.defaultProductUrlTemplate ? next.catalog.productUrlTemplate : ""));
    } catch (err) {
      setError(reportError(err, onUnauthorized));
    }
  }, [onUnauthorized]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const run = async (kind: Exclude<Busy, null>, action: () => Promise<void>) => {
    setBusy(kind);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(reportError(err, onUnauthorized));
    } finally {
      setBusy(null);
    }
  };

  const catalog = state?.catalog;
  const products = state?.products ?? [];
  const connected = Boolean(catalog?.connected);
  const ready = Boolean(catalog?.whatsappReady);

  const check = () =>
    run("checking", async () => {
      setChecked(await checkWhatsAppCatalog(catalogId));
      setSaved(null);
    });

  const save = (event: FormEvent) => {
    event.preventDefault();
    void run("saving", async () => {
      const result = await connectWhatsAppCatalog({ catalogId, productUrlTemplate: template || undefined });
      setChecked(null);
      setSaved({ visibleInChats: result.visibleInChats, note: result.visibilityNote });
      await load();
    });
  };

  const apply = (kind: Busy, verb: string, action: () => Promise<WhatsAppCatalogState & { change: WhatsAppCatalogChange }>) =>
    run(kind ?? "all", async () => {
      const result = await action();
      setState({ catalog: result.catalog, products: result.products });
      setChange({ verb, result: result.change });
      setInfo(null);
      setSaved(null);
    });

  const add = (selection: WhatsAppCatalogSelection, kind: Busy) => void apply(kind, "added", () => addToWhatsAppCatalog(selection));
  const remove = (selection: WhatsAppCatalogSelection, kind: Busy) =>
    void apply(kind, "removed", () => removeFromWhatsAppCatalog(selection));

  const refresh = () =>
    run("refreshing", async () => {
      const result = await refreshWhatsAppCatalog();
      setState({ catalog: result.catalog, products: result.products });
      setChange(null);
      setInfo(`Meta holds ${result.result.inCatalog} of your products right now.`);
    });

  const disconnect = () =>
    run("disconnecting", async () => {
      setConfirmOff(false);
      await disconnectWhatsAppCatalog();
      setChange(null);
      setInfo(null);
      await load();
    });

  const status: { label: string; tone: Tone } = !ready
    ? { label: "Connect your number first", tone: "warn" }
    : connected
      ? { label: `${catalog?.publishedCount ?? 0} in WhatsApp`, tone: "ok" }
      : { label: "Not connected", tone: "muted" };

  return (
    <SettingsCard
      icon={IconProducts}
      title="WhatsApp catalogue"
      subtitle="Choose which products customers can browse inside WhatsApp."
      status={status}
    >
      {error && <p className="form-error">{error}</p>}

      {state && !ready && (
        <Notice tone="warn">
          Connect your WhatsApp number above first. The catalogue uses the same Meta access token, and that token needs the{" "}
          <strong>catalog_management</strong> permission.
        </Notice>
      )}

      {saved && (
        <Notice tone={saved.visibleInChats ? "ok" : "warn"}>
          {saved.visibleInChats
            ? "Catalogue saved and switched on for your WhatsApp number. Add products below."
            : (saved.note ?? "Catalogue saved.")}
        </Notice>
      )}

      {state && ready && !connected && (
        <details className="guide" open>
          <summary>How to get your Catalog ID</summary>
          <ol>
            <li>
              Open <strong>business.facebook.com/commerce</strong> (Commerce Manager) and create a catalogue (type{" "}
              <em>E-commerce</em>), or use the one you already have.
            </li>
            <li>
              Connect it to your WhatsApp account: <strong>WhatsApp Manager → Catalog</strong>, or Commerce Manager → Settings →{" "}
              <em>WhatsApp</em>.
            </li>
            <li>
              Copy the <strong>Catalog ID</strong> (Commerce Manager → your catalogue → Settings) and paste it below.
            </li>
            <li>
              Your access token must include <strong>catalog_management</strong> and <strong>business_management</strong>. If
              Meta refuses, make a new token with those two ticked and save it in the WhatsApp number card.
            </li>
          </ol>
        </details>
      )}

      {state && ready && (
        <form onSubmit={save}>
          <div className="field-grid">
            <label className="field">
              Catalog ID
              <input
                inputMode="numeric"
                autoComplete="off"
                placeholder="e.g. 123456789012345"
                value={catalogId}
                onChange={(e) => setCatalogId(e.target.value)}
              />
            </label>
            <label className="field">
              Product page address <span className="field-hint">(optional)</span>
              <input
                autoComplete="off"
                placeholder={catalog?.defaultProductUrlTemplate || "https://yourstore.com/product/{id}"}
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
              />
              <span className="field-hint">
                Where a product's page is on your website; <code>{"{id}"}</code> is replaced by the product. Leave empty to use{" "}
                {catalog?.defaultProductUrlTemplate || "your store's address"}.
              </span>
            </label>
          </div>

          {checked && (
            <Notice tone="ok">
              Meta found the catalogue <strong>{checked.name || "(no name)"}</strong> with {checked.productCount} product
              {checked.productCount === 1 ? "" : "s"}. Press Save to use it.
            </Notice>
          )}

          <div className="toolbar">
            <button type="button" className="small-button" disabled={busy !== null || !catalogId.trim()} onClick={() => void check()}>
              {busy === "checking" ? <span className="spinner" /> : null}
              Check catalogue
            </button>
            <button type="submit" className="primary-button" disabled={busy !== null || !catalogId.trim()}>
              {busy === "saving" ? <span className="spinner" /> : null}
              {busy === "saving" ? "Saving…" : connected ? "Save changes" : "Save & connect"}
            </button>
            {connected &&
              (confirmOff ? (
                <>
                  <span className="conv-meta">Products already in Meta stay there unless you remove them first.</span>
                  <button type="button" className="danger-button" disabled={busy !== null} onClick={() => void disconnect()}>
                    Yes, disconnect
                  </button>
                  <button type="button" className="ghost-button" onClick={() => setConfirmOff(false)}>
                    Cancel
                  </button>
                </>
              ) : (
                <button type="button" className="danger-button" disabled={busy !== null} onClick={() => setConfirmOff(true)}>
                  Disconnect
                </button>
              ))}
          </div>
        </form>
      )}

      {connected && ready && (
        <>
          {catalog?.lastError && (
            <Notice tone="warn">
              The last automatic update of your WhatsApp catalogue had a problem: {catalog.lastError}. Press{" "}
              <strong>Check with Meta</strong>, or add the product again.
            </Notice>
          )}

          {change && (
            <Notice tone={change.result.failed.length > 0 ? "warn" : "ok"}>
              {change.result.sent} product{change.result.sent === 1 ? "" : "s"} {change.verb}.
              {change.verb === "added" && change.result.sent > 0 ? " Meta shows them in WhatsApp within a few minutes." : ""}
              {change.result.failed.length > 0 && (
                <ul className="catalog-problems">
                  {change.result.failed.slice(0, 6).map((f) => (
                    <li key={f.productId}>
                      <strong>{f.name}</strong>: {f.reason}
                    </li>
                  ))}
                  {change.result.failed.length > 6 && <li>…and {change.result.failed.length - 6} more.</li>}
                </ul>
              )}
            </Notice>
          )}
          {info && <Notice tone="ok">{info}</Notice>}

          <div className="toolbar">
            <button type="button" className="primary-button" disabled={busy !== null} onClick={() => add({ all: true }, "all")}>
              {busy === "all" ? <span className="spinner" /> : null}
              Add all products
            </button>
            {confirmRemoveAll ? (
              <>
                <span className="conv-meta">Remove every product from your WhatsApp catalogue?</span>
                <button
                  type="button"
                  className="danger-button"
                  disabled={busy !== null}
                  onClick={() => {
                    setConfirmRemoveAll(false);
                    remove({ all: true }, "removing-all");
                  }}
                >
                  Yes, remove all
                </button>
                <button type="button" className="ghost-button" onClick={() => setConfirmRemoveAll(false)}>
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                className="small-button"
                disabled={busy !== null || (catalog?.publishedCount ?? 0) === 0}
                onClick={() => setConfirmRemoveAll(true)}
              >
                Remove all
              </button>
            )}
            <button type="button" className="small-button" disabled={busy !== null} onClick={() => void refresh()}>
              {busy === "refreshing" ? <span className="spinner" /> : null}
              Check with Meta
            </button>
          </div>

          {products.length === 0 ? (
            <div className="empty-note">No products yet. Connect your store above, or press Refresh products there.</div>
          ) : (
            <table className="table catalog-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>In WhatsApp</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="product-cell">
                        <span
                          className="product-thumb"
                          style={p.imageUrl ? { backgroundImage: `url("${p.imageUrl}")` } : undefined}
                          aria-hidden="true"
                        />
                        <span>
                          <span className="product-name">{p.name}</span>
                          {p.problem && !p.published && <span className="product-desc">{p.problem}</span>}
                        </span>
                      </div>
                    </td>
                    <td>
                      {money(p.price, p.currency)}
                      {!p.inStock && <span className="conv-meta"> · out of stock</span>}
                    </td>
                    <td>
                      <span className={p.published ? "pill pill-ok" : "pill pill-muted"}>{p.published ? "Added" : "Not added"}</span>
                    </td>
                    <td className="catalog-action">
                      {p.published ? (
                        <button
                          type="button"
                          className="small-button"
                          disabled={busy !== null}
                          onClick={() => remove({ productIds: [p.id] }, p.id)}
                        >
                          {busy === p.id ? <span className="spinner" /> : null}
                          Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="small-button"
                          disabled={busy !== null || Boolean(p.problem)}
                          title={p.problem}
                          onClick={() => add({ productIds: [p.id] }, p.id)}
                        >
                          {busy === p.id ? <span className="spinner" /> : null}
                          Add
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <p className="field-hint">
            Price, stock and name follow your store automatically whenever the products are refreshed. A customer who sends an
            order from the WhatsApp cart shows up in the Inbox as an unsupported message for now: reply to them, or ask them to
            type SHOP so the bot takes the order.
          </p>
        </>
      )}
    </SettingsCard>
  );
}
