// Connect the business WhatsApp number (official Meta Cloud API) from the
// dashboard. The values are checked against Meta before they are saved, the
// number goes live immediately, and the store's catalogue is pulled in
// automatically. Secrets are sent once and never shown again.
import { useEffect, useState, type FormEvent } from "react";
import type { CatalogueSyncOutcome, WhatsAppCheckResult, WhatsAppSettingsView } from "@wat/shared";
import { checkWhatsApp, connectWhatsApp, disconnectWhatsApp } from "../../api/client";
import { IconChat } from "../icons";
import { CopyField, Notice, SettingsCard, reportError, type CardProps } from "./parts";

type Busy = "checking" | "saving" | "disconnecting" | null;

export function WhatsAppCard({
  view,
  onChanged,
  onUnauthorized,
}: CardProps & { view: WhatsAppSettingsView }) {
  const [token, setToken] = useState("");
  const [appSecret, setAppSecret] = useState("");
  const [phoneNumberId, setPhoneNumberId] = useState(view.phoneNumberId);
  const [businessAccountId, setBusinessAccountId] = useState(view.businessAccountId);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<WhatsAppCheckResult | null>(null);
  const [outcome, setOutcome] = useState<CatalogueSyncOutcome | null>(null);
  const [confirmOff, setConfirmOff] = useState(false);

  // Keep the visible IDs in step with what the server holds (after save/disconnect).
  useEffect(() => {
    setPhoneNumberId(view.phoneNumberId);
    setBusinessAccountId(view.businessAccountId);
  }, [view.phoneNumberId, view.businessAccountId]);

  const live = view.mode === "live";
  // Behind a forwarding website the tool lives under /whatsapp-automation-tool, and so does Meta's webhook.
  const origin = window.location.origin;
  const publicBase = `${origin}${import.meta.env.BASE_URL.replace(/\/$/, "")}`;
  const isLocalAddress = /^https?:\/\/(localhost|127\.|\[::1\])/.test(origin);

  const form = () => ({ token, phoneNumberId, businessAccountId, appSecret });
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

  const check = () =>
    run("checking", async () => {
      setChecked(await checkWhatsApp(form()));
      setOutcome(null);
    });

  const save = (event: FormEvent) => {
    event.preventDefault();
    void run("saving", async () => {
      const result = await connectWhatsApp(form());
      setChecked(null);
      setOutcome(result.catalogue);
      setToken("");
      setAppSecret("");
      onChanged();
    });
  };

  const disconnect = () =>
    run("disconnecting", async () => {
      setConfirmOff(false);
      await disconnectWhatsApp();
      setChecked(null);
      setOutcome(null);
      onChanged();
    });

  return (
    <SettingsCard
      icon={IconChat}
      title="WhatsApp number"
      subtitle="The business number your customers chat with."
      status={
        live
          ? { label: `Live · ${view.displayPhoneNumber || view.phoneNumberId}`, tone: "ok" }
          : { label: "Not connected", tone: "warn" }
      }
    >
      {error && <p className="form-error">{error}</p>}

      {outcome && (
        <Notice tone={outcome.ran && outcome.errors.length === 0 ? "ok" : "warn"}>
          {outcome.ran
            ? `Connected. ${outcome.productsUpserted} of ${outcome.productsSeen} products were pulled from your store automatically.${
                outcome.errors.length ? ` ${outcome.errors.length} problem(s): ${outcome.errors.slice(0, 2).join("; ")}` : ""
              }`
            : "Connected. Connect your store above so the bot has products to sell: they load automatically."}
        </Notice>
      )}

      {!live && (
        <details className="guide" open>
          <summary>How to get these values from Meta</summary>
          <ol>
            <li>
              Open <strong>developers.facebook.com</strong> → My Apps → create an app (type <em>Business</em>) and add the
              <strong> WhatsApp</strong> product.
            </li>
            <li>
              WhatsApp → <strong>API Setup</strong>: copy the <strong>Phone number ID</strong> (digits, not the phone number).
            </li>
            <li>
              Create a <strong>permanent access token</strong> (Business settings → System users → generate token with the{" "}
              <em>whatsapp_business_messaging</em> permission). The temporary token expires in a day.
            </li>
            <li>
              App settings → Basic → copy the <strong>App secret</strong>.
            </li>
            <li>Paste them below, press <strong>Check number</strong>, then <strong>Save &amp; connect</strong>.</li>
            <li>
              Then copy the <strong>Webhook URL</strong> and <strong>Verify token</strong> shown here into WhatsApp →
              Configuration → Webhook, and subscribe to <strong>messages</strong>.
            </li>
          </ol>
        </details>
      )}

      <form onSubmit={save}>
        <div className="field-grid">
          <label className="field">
            Access token
            <input
              type="password"
              autoComplete="new-password"
              placeholder={view.hasToken ? `Saved (${view.tokenHint}). Leave blank to keep` : "Permanent token from Meta"}
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </label>
          <label className="field">
            Phone number ID
            <input
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 109876543210987"
              value={phoneNumberId}
              onChange={(e) => setPhoneNumberId(e.target.value)}
            />
          </label>
          <label className="field">
            App secret
            <input
              type="password"
              autoComplete="new-password"
              placeholder={view.hasAppSecret ? "Saved. Leave blank to keep" : "From App settings → Basic"}
              value={appSecret}
              onChange={(e) => setAppSecret(e.target.value)}
            />
          </label>
          <label className="field">
            Business account ID <span className="field-hint">(optional)</span>
            <input
              inputMode="numeric"
              autoComplete="off"
              value={businessAccountId}
              onChange={(e) => setBusinessAccountId(e.target.value)}
            />
          </label>
        </div>

        {checked && (
          <Notice tone="ok">
            Meta confirmed this number: <strong>{checked.displayPhoneNumber || "(number hidden)"}</strong>
            {checked.verifiedName ? ` · ${checked.verifiedName}` : ""}
            {checked.qualityRating ? ` · quality ${checked.qualityRating.toLowerCase()}` : ""}. Press Save &amp; connect to
            use it.
          </Notice>
        )}

        <div className="toolbar">
          <button type="button" className="small-button" disabled={busy !== null} onClick={() => void check()}>
            {busy === "checking" ? <span className="spinner" /> : null}
            Check number
          </button>
          <button type="submit" className="primary-button" disabled={busy !== null}>
            {busy === "saving" ? <span className="spinner" /> : null}
            {busy === "saving" ? "Connecting…" : live ? "Save changes" : "Save & connect"}
          </button>
          {view.source === "dashboard" &&
            (confirmOff ? (
              <>
                <span className="conv-meta">Customers won't be able to chat until you reconnect.</span>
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

      {live && (
        <div className="webhook-box">
          <h3>Webhook for Meta</h3>
          <p>
            In WhatsApp → Configuration → Webhook, paste these two values and subscribe to <strong>messages</strong>. Meta
            only accepts a public https address.
          </p>
          <CopyField label="Callback URL" value={`${publicBase}${view.webhookPath}`} />
          <CopyField label="Verify token" value={view.verifyToken} />
          {isLocalAddress && (
            <Notice tone="warn">
              This dashboard is open on <strong>{origin}</strong>, which Meta cannot reach. Open the tool on its public
              address (after hosting it) to copy the right Callback URL.
            </Notice>
          )}
        </div>
      )}
    </SettingsCard>
  );
}
