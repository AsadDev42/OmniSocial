// Connect the AI that reads customer messages and writes replies (any
// OpenAI-compatible service), and choose how much it may do on its own. The
// connection is tested with a real one-line request before it is saved.
import { useEffect, useState, type FormEvent } from "react";
import type { AiSettingsView, AutomationMode } from "@wat/shared";
import { checkAi, connectAi, disconnectAi, setAutomationMode, type AiForm } from "../../api/client";
import { IconBot, IconInbox } from "../icons";
import { Notice, SettingsCard, reportError, type CardProps } from "./parts";

const MODELS = {
  chatModel: "gpt-4o-mini",
  sttModel: "whisper-1",
  ttsModel: "tts-1",
  ttsVoice: "alloy",
  visionModel: "gpt-4o-mini",
  ocrModel: "gpt-4o-mini",
};

const PRESETS = {
  openai: { label: "OpenAI", baseUrl: "https://api.openai.com/v1", ...MODELS },
  other: { label: "Other (OpenAI-compatible)", baseUrl: "", ...MODELS },
} as const;
type PresetKey = keyof typeof PRESETS;

type Busy = "checking" | "saving" | "disconnecting" | null;

export function AiCard({ view, onChanged, onUnauthorized }: CardProps & { view: AiSettingsView }) {
  const initialPreset: PresetKey = !view.baseUrl || view.baseUrl.includes("api.openai.com") ? "openai" : "other";
  const [preset, setPreset] = useState<PresetKey>(initialPreset);
  const [apiKey, setApiKey] = useState("");
  const [fields, setFields] = useState<Required<Omit<AiForm, "apiKey">>>({
    baseUrl: view.baseUrl || PRESETS.openai.baseUrl,
    chatModel: view.chatModel,
    sttModel: view.sttModel,
    ttsModel: view.ttsModel,
    ttsVoice: view.ttsVoice,
    visionModel: view.visionModel,
    ocrModel: view.ocrModel,
  });
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [tested, setTested] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);

  // After connect/disconnect the server's values are the truth.
  useEffect(() => {
    setFields({
      baseUrl: view.baseUrl || PRESETS.openai.baseUrl,
      chatModel: view.chatModel,
      sttModel: view.sttModel,
      ttsModel: view.ttsModel,
      ttsVoice: view.ttsVoice,
      visionModel: view.visionModel,
      ocrModel: view.ocrModel,
    });
  }, [view]);

  const live = view.mode === "live";
  const form = (): AiForm => ({ ...fields, apiKey });
  const set = (key: keyof typeof fields, value: string) => setFields((prev) => ({ ...prev, [key]: value }));

  const choosePreset = (key: PresetKey) => {
    setPreset(key);
    const { label: _label, ...values } = PRESETS[key];
    setFields(values);
  };

  const run = async (kind: Exclude<Busy, null>, action: () => Promise<void>) => {
    setBusy(kind);
    setError(null);
    setSaved(false);
    try {
      await action();
    } catch (err) {
      setError(reportError(err, onUnauthorized));
    } finally {
      setBusy(null);
    }
  };

  const test = () =>
    run("checking", async () => {
      const result = await checkAi(form());
      setTested(result.reply);
    });

  const save = (event: FormEvent) => {
    event.preventDefault();
    void run("saving", async () => {
      await connectAi(form());
      setTested(null);
      setApiKey("");
      setSaved(true);
      onChanged();
    });
  };

  const disconnect = () =>
    run("disconnecting", async () => {
      setConfirmOff(false);
      await disconnectAi();
      setTested(null);
      onChanged();
    });

  return (
    <SettingsCard
      icon={IconBot}
      title="AI assistant"
      subtitle="Reads customer messages (text, voice notes, photos, payment screenshots) and writes the replies."
      status={live ? { label: `Live · ${view.chatModel}`, tone: "ok" } : { label: "Demo answers only", tone: "warn" }}
    >
      {error && <p className="form-error">{error}</p>}
      {!live && (
        <Notice tone="warn">
          Without a connected AI the bot only gives built-in demo answers. Connect your OpenAI (or compatible) account to
          make it really understand and reply to customers.
        </Notice>
      )}
      {saved && <Notice tone="ok">Connected. The assistant is using your AI account now, no restart needed.</Notice>}

      <form onSubmit={save}>
        <div className="field-grid">
          <label className="field">
            AI provider
            <select value={preset} onChange={(e) => choosePreset(e.target.value as PresetKey)}>
              {Object.entries(PRESETS).map(([key, p]) => (
                <option key={key} value={key}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            API key
            <input
              type="password"
              autoComplete="new-password"
              placeholder={view.hasApiKey ? `Saved (${view.keyHint}). Leave blank to keep` : "sk-…"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </label>
        </div>

        <details className="advanced">
          <summary>Addresses and model names</summary>
          <div className="advanced-grid">
            <label className="field">
              Provider address
              <input value={fields.baseUrl} onChange={(e) => set("baseUrl", e.target.value)} placeholder="https://…/v1" />
            </label>
            <label className="field">
              Chat model
              <input value={fields.chatModel} onChange={(e) => set("chatModel", e.target.value)} />
            </label>
            <label className="field">
              Photo &amp; payment-screenshot model
              <input
                value={fields.visionModel}
                onChange={(e) => {
                  set("visionModel", e.target.value);
                  set("ocrModel", e.target.value);
                }}
              />
            </label>
            <label className="field">
              Voice note → text model
              <input value={fields.sttModel} onChange={(e) => set("sttModel", e.target.value)} />
            </label>
            <label className="field">
              Text → voice model
              <input value={fields.ttsModel} onChange={(e) => set("ttsModel", e.target.value)} />
            </label>
            <label className="field">
              Voice
              <input value={fields.ttsVoice} onChange={(e) => set("ttsVoice", e.target.value)} />
            </label>
          </div>
        </details>

        {tested !== null && (
          <Notice tone="ok">
            The AI answered: <strong>“{tested}”</strong>. Press Save &amp; connect to use it.
          </Notice>
        )}

        <div className="toolbar">
          <button type="button" className="small-button" disabled={busy !== null} onClick={() => void test()}>
            {busy === "checking" ? <span className="spinner" /> : null}
            Test connection
          </button>
          <button type="submit" className="primary-button" disabled={busy !== null}>
            {busy === "saving" ? <span className="spinner" /> : null}
            {busy === "saving" ? "Connecting…" : live ? "Save changes" : "Save & connect"}
          </button>
          {view.source === "dashboard" &&
            (confirmOff ? (
              <>
                <span className="conv-meta">The bot goes back to demo answers.</span>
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
    </SettingsCard>
  );
}

/** How much the assistant may do without asking: review every reply, or reply on its own. */
export function AutomationCard({
  mode: initial,
  onChanged,
  onUnauthorized,
}: CardProps & { mode: AutomationMode }) {
  const [mode, setMode] = useState<AutomationMode>(initial);
  const [confirmAuto, setConfirmAuto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setMode(initial), [initial]);

  const apply = async (next: AutomationMode) => {
    setBusy(true);
    setError(null);
    try {
      setMode(await setAutomationMode(next));
      setConfirmAuto(false);
      onChanged();
    } catch (err) {
      setError(reportError(err, onUnauthorized));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsCard
      icon={IconInbox}
      title="Replies & orders"
      subtitle="Decide how much the bot does by itself."
      status={mode === "auto" ? { label: "Bot replies by itself", tone: "ok" } : { label: "You approve replies", tone: "muted" }}
    >
      {error && <p className="form-error">{error}</p>}
      <div className="mode-cards">
        <button
          type="button"
          className={mode === "review" ? "mode-card active" : "mode-card"}
          disabled={busy}
          onClick={() => void apply("review")}
        >
          <strong>Review first</strong>
          <span>
            The bot writes a draft and you approve every reply in the Inbox and confirm every order on the Orders page.
            Safest while you are testing.
          </span>
        </button>
        <button
          type="button"
          className={mode === "auto" ? "mode-card active" : "mode-card"}
          disabled={busy}
          onClick={() => (mode === "auto" ? undefined : setConfirmAuto(true))}
        >
          <strong>Automatic</strong>
          <span>The bot answers customers, shows products and confirms the orders they place, on its own in every chat.</span>
        </button>
      </div>

      {confirmAuto && (
        <Notice tone="warn">
          The bot will now message your customers without asking you first. A reply that mentions a price or stock it
          cannot find in your store is still held back for you.
          <div className="toolbar">
            <button type="button" className="primary-button" disabled={busy} onClick={() => void apply("auto")}>
              Yes, let the bot reply on its own
            </button>
            <button type="button" className="ghost-button" onClick={() => setConfirmAuto(false)}>
              Cancel
            </button>
          </div>
        </Notice>
      )}

      <ul className="rules">
        <li>
          An order a customer places in the chat waits on the <strong>Orders</strong> page until you confirm it (or reject
          it, or ask the customer to re-confirm). Confirmed orders are created on your website and show in your admin
          panel; in Automatic mode the bot confirms them for you.
        </li>
        <li>
          After that, <strong>your admin panel decides the status</strong> (shipped, delivered, cancelled). It shows up
          here by itself, and the bot tells customers the real status when they ask.
        </li>
        <li>
          The bot sells at the <strong>real prices from your store</strong> and cannot give discounts.
        </li>
        <li>
          <strong>Payments are always confirmed by you.</strong> A payment screenshot waits in Payments until you approve
          it; approving it confirms the order and marks it paid on your website too.
        </li>
        <li>If the bot is unsure, it hands the chat to you and stays quiet until you reply.</li>
      </ul>
    </SettingsCard>
  );
}
