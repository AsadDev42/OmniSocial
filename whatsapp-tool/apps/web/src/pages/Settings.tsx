// Settings: everything the owner needs to put the tool to work, in the order they
// need it: connect the store, connect the WhatsApp number, connect the AI,
// choose how automatic the bot is, set the business details, and keep the shop
// rules the bot answers from. Every change applies at once (no restart) and
// secrets are never shown again after they are saved.
import { useCallback, useEffect, useState } from "react";
import type { SettingsSnapshot, StoreConnectionInfo } from "@wat/shared";
import { ApiError, getSettings, getStoreConnection } from "../api/client";
import { StoreConnect } from "../components/StoreConnect";
import { AiCard, AutomationCard } from "../components/settings/AiCard";
import { BusinessCard } from "../components/settings/BusinessCard";
import { CatalogCard } from "../components/settings/CatalogCard";
import { KnowledgeCard } from "../components/settings/KnowledgeCard";
import { WhatsAppCard } from "../components/settings/WhatsAppCard";
import { IconCheck } from "../components/icons";

interface SettingsProps {
  onUnauthorized: () => void;
}

function SetupProgress({ steps }: { steps: Array<{ label: string; done: boolean }> }) {
  const left = steps.filter((s) => !s.done).length;
  return (
    <div className="setup">
      <div className="setup-steps">
        {steps.map((step, i) => (
          <div className={step.done ? "setup-step done" : "setup-step"} key={step.label}>
            <span className="setup-dot">{step.done ? <IconCheck width={14} height={14} strokeWidth={2.6} /> : i + 1}</span>
            {step.label}
          </div>
        ))}
      </div>
      <p className="setup-note">
        {left === 0
          ? "Everything is connected. Your bot is ready to take orders."
          : `${left} step${left === 1 ? "" : "s"} left before the bot can serve real customers.`}
      </p>
    </div>
  );
}

export function Settings({ onUnauthorized }: SettingsProps) {
  const [snapshot, setSnapshot] = useState<SettingsSnapshot | null>(null);
  const [store, setStore] = useState<StoreConnectionInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Bumped on every reload, so cards that read their own data (the WhatsApp catalogue) read it again.
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(async () => {
    try {
      const [settings, connection] = await Promise.all([getSettings(), getStoreConnection()]);
      setSnapshot(settings);
      setStore(connection);
      setReloadKey((n) => n + 1);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : "Could not load the settings");
    }
  }, [onUnauthorized]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const refresh = () => void reload();

  return (
    <div>
      <h1>Settings</h1>
      <p className="subtitle">
        Connect your store, WhatsApp number and AI. Changes take effect immediately, no restart needed.
      </p>
      {error && <p className="form-error">{error}</p>}

      {snapshot && store && (
        <SetupProgress
          steps={[
            { label: "Store", done: store.source !== "fixture" },
            { label: "WhatsApp number", done: snapshot.whatsapp.mode === "live" },
            { label: "AI assistant", done: snapshot.ai.mode === "live" },
            { label: "Automatic replies", done: snapshot.automation.mode === "auto" },
          ]}
        />
      )}

      <StoreConnect onCatalogueChanged={refresh} onUnauthorized={onUnauthorized} />

      {snapshot ? (
        <>
          <WhatsAppCard view={snapshot.whatsapp} onChanged={refresh} onUnauthorized={onUnauthorized} />
          <CatalogCard onUnauthorized={onUnauthorized} reloadKey={reloadKey} />
          <AiCard view={snapshot.ai} onChanged={refresh} onUnauthorized={onUnauthorized} />
          <AutomationCard mode={snapshot.automation.mode} onChanged={refresh} onUnauthorized={onUnauthorized} />
          <BusinessCard value={snapshot.business} onChanged={refresh} onUnauthorized={onUnauthorized} />
          <KnowledgeCard onUnauthorized={onUnauthorized} />
        </>
      ) : (
        !error && <p className="conv-meta">Loading your settings…</p>
      )}
    </div>
  );
}
