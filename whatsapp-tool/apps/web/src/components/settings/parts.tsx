// Small building blocks shared by the Settings cards.
import { useState, type ComponentType, type ReactNode, type SVGProps } from "react";
import { ApiError } from "../../api/client";

export type Tone = "ok" | "warn" | "muted";

export interface CardProps {
  /** Called when the API says the login expired. */
  onUnauthorized: () => void;
  /** Called after a change so the page can refresh its summary. */
  onChanged: () => void;
}

/** Turns a failed call into text for the screen, or signs the owner out on a 401. */
export function reportError(err: unknown, onUnauthorized: () => void): string | null {
  if (err instanceof ApiError && err.status === 401) {
    onUnauthorized();
    return null;
  }
  return err instanceof Error ? err.message : "Something went wrong";
}

export function SettingsCard(props: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  subtitle?: string;
  status?: { label: string; tone: Tone };
  children: ReactNode;
}) {
  const { icon: Icon, title, subtitle, status, children } = props;
  return (
    <section className="card settings-card">
      <header className="settings-head">
        <span className="settings-icon">
          <Icon width={20} height={20} />
        </span>
        <div className="settings-title">
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {status && <span className={`pill pill-${status.tone}`}>{status.label}</span>}
      </header>
      <div className="settings-body">{children}</div>
    </section>
  );
}

/** A read-only value with a Copy button (webhook URL, verify token). */
export function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard access can be blocked (insecure origin); selecting the text still works.
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className="field">
      {label}
      <div className="copy-field">
        <input readOnly value={value} onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="small-button" onClick={() => void copy()}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

export function Notice({ tone, children }: { tone: "ok" | "warn" | "bad"; children: ReactNode }) {
  return <div className={`notice notice-${tone}`}>{children}</div>;
}
