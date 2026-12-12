// Store name and the numbers the bot and invoices use: delivery fee, the order
// size that ships free, and how strictly payment screenshots are checked.
import { useEffect, useState, type FormEvent } from "react";
import type { BusinessSettings } from "@wat/shared";
import { saveBusiness } from "../../api/client";
import { IconWallet } from "../icons";
import { Notice, SettingsCard, reportError, type CardProps } from "./parts";

export function BusinessCard({ value, onChanged, onUnauthorized }: CardProps & { value: BusinessSettings }) {
  const [form, setForm] = useState({
    storeName: value.storeName,
    deliveryFee: String(value.deliveryFee),
    freeDeliveryAbove: String(value.freeDeliveryAbove),
    paymentFreshnessMinutes: String(value.paymentFreshnessMinutes),
    amountTolerance: String(value.amountTolerance),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm({
      storeName: value.storeName,
      deliveryFee: String(value.deliveryFee),
      freeDeliveryAbove: String(value.freeDeliveryAbove),
      paymentFreshnessMinutes: String(value.paymentFreshnessMinutes),
      amountTolerance: String(value.amountTolerance),
    });
  }, [value]);

  const set = (key: keyof typeof form, text: string) => {
    setSaved(false);
    setForm((prev) => ({ ...prev, [key]: text }));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await saveBusiness(form);
      setSaved(true);
      onChanged();
    } catch (err) {
      setError(reportError(err, onUnauthorized));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsCard
      icon={IconWallet}
      title="Business & payments"
      subtitle="Used in chats, orders, invoices and payment checks."
    >
      {error && <p className="form-error">{error}</p>}
      {saved && <Notice tone="ok">Saved. New chats and orders use these values now.</Notice>}
      <form onSubmit={(e) => void submit(e)}>
        <div className="field-grid">
          <label className="field">
            Store name
            <input value={form.storeName} onChange={(e) => set("storeName", e.target.value)} />
          </label>
          <label className="field">
            Delivery fee
            <input inputMode="decimal" value={form.deliveryFee} onChange={(e) => set("deliveryFee", e.target.value)} />
          </label>
          <label className="field">
            Free delivery on orders of
            <input
              inputMode="decimal"
              value={form.freeDeliveryAbove}
              onChange={(e) => set("freeDeliveryAbove", e.target.value)}
            />
            <span className="field-hint">Keep these two equal to your website's shipping settings.</span>
          </label>
          <label className="field">
            Payment screenshot is fresh for (minutes)
            <input
              inputMode="numeric"
              value={form.paymentFreshnessMinutes}
              onChange={(e) => set("paymentFreshnessMinutes", e.target.value)}
            />
          </label>
          <label className="field">
            Allowed amount difference
            <input inputMode="decimal" value={form.amountTolerance} onChange={(e) => set("amountTolerance", e.target.value)} />
            <span className="field-hint">0 means the screenshot must match the order total exactly.</span>
          </label>
        </div>
        <div className="toolbar">
          <button type="submit" className="primary-button" disabled={busy}>
            {busy ? <span className="spinner" /> : null}
            Save details
          </button>
        </div>
      </form>
    </SettingsCard>
  );
}
