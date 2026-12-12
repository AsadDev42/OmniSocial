// Dashboard home (Phase 5): real operational state, nothing decorative.
// Shows whether the tool is LIVE (real WhatsApp number) or still on the stub
// engine, the live counts from /metrics, any configuration warnings from
// /ready, and the latest audit-log entries (logins, settings, orders,
// payments) so the owner can see at a glance what the system and the AI did.
import { useCallback, useEffect, useState, type ComponentType, type SVGProps } from "react";
import type { AuditLogEntry, MetricsResponse, ReadinessResponse } from "@wat/shared";
import { ApiError, getMetrics, getReadiness, listAudit } from "../api/client";
import { IconBot, IconChat, IconOrders, IconPayments, IconWallet, IconInbox } from "../components/icons";

interface StatProps {
  label: string;
  value: number;
  sub: string;
  tone?: "" | "info" | "warn" | "teal";
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
}

function Stat({ label, value, sub, tone = "", Icon }: StatProps) {
  return (
    <div className="stat">
      <div className="stat-top">
        {label}
        <span className={`stat-icon ${tone}`}>
          <Icon />
        </span>
      </div>
      <div className="stat-value">{value.toLocaleString()}</div>
      <div className="stat-sub">{sub}</div>
    </div>
  );
}

function ConnectionRow({ label, value, good }: { label: string; value: string; good: boolean }) {
  return (
    <div className="line-item">
      <span>{label}</span>
      <span>
        <span className={`pill ${good ? "pill-ok" : "pill-warn"}`}>{value}</span>
      </span>
    </div>
  );
}

export function Dashboard() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [readiness, setReadiness] = useState<ReadinessResponse | null>(null);
  const [audit, setAudit] = useState<AuditLogEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [m, r, a] = await Promise.all([getMetrics(), getReadiness(), listAudit(12)]);
      setMetrics(m);
      setReadiness(r);
      setAudit(a);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load the dashboard.");
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 30000);
    return () => clearInterval(timer);
  }, [load]);

  const orderBreakdown = metrics
    ? Object.entries(metrics.orders.byStatus)
        .map(([status, count]) => `${count} ${status}`)
        .join(" · ") || "No orders yet"
    : "";

  return (
    <div>
      <h1>Dashboard</h1>
      <p className="subtitle">Live state of your WhatsApp store assistant.</p>

      {error && <div className="error-banner">{error}</div>}

      {readiness && (
        <div className={readiness.mode === "live" ? "live-banner" : "stub-banner"}>
          {readiness.mode === "live" ? (
            <span>
              <strong>Live.</strong> Connected to the real WhatsApp number through the Cloud API.
              Database: {readiness.checks.database}.
            </span>
          ) : (
            <span>
              <strong>Test mode.</strong> No real WhatsApp number is connected yet, so messages go to
              the built-in test engine. Open <strong>Settings</strong> to connect your store, your
              WhatsApp number and the AI.
            </span>
          )}
        </div>
      )}

      {metrics && (
        <div className="stat-grid">
          <Stat
            label="Conversations"
            value={metrics.conversations.total}
            sub={`${metrics.conversations.handedToOwner} handed to you · ${metrics.conversations.botMuted} paused`}
            Icon={IconInbox}
          />
          <Stat label="Messages" value={metrics.messages.total} sub="Recorded across all chats" tone="info" Icon={IconChat} />
          <Stat label="Orders" value={metrics.orders.total} sub={orderBreakdown} tone="teal" Icon={IconOrders} />
          <Stat label="Unpaid orders" value={metrics.orders.unpaid} sub="Waiting for payment" tone="warn" Icon={IconWallet} />
          <Stat label="AI drafts" value={metrics.ai.pendingDrafts} sub="Waiting for your approval" Icon={IconBot} />
          <Stat
            label="Payments to confirm"
            value={metrics.ai.awaitingPayments}
            sub="Screenshots need your decision"
            tone="warn"
            Icon={IconPayments}
          />
        </div>
      )}

      {readiness && readiness.configWarnings.length > 0 && (
        <div className="card">
          <h2>Needs attention</h2>
          <ul className="callout-list">
            {readiness.configWarnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="two-col">
        {readiness && (
          <div className="card">
            <h2>Connections</h2>
            <p>What the tool is talking to right now.</p>
            <div className="line-items">
              <ConnectionRow
                label="WhatsApp"
                value={readiness.mode === "live" ? "Cloud API" : "Test engine"}
                good={readiness.mode === "live"}
              />
              <ConnectionRow
                label="Database"
                value={readiness.checks.database === "memory" ? "In memory" : readiness.checks.database}
                good={readiness.checks.database === "ok"}
              />
              <ConnectionRow
                label="Store catalogue"
                value={readiness.checks.storeBackend === "fixture" ? "Test data" : readiness.checks.storeBackend}
                good={readiness.checks.storeBackend !== "fixture"}
              />
              <ConnectionRow
                label="AI assistant"
                value={readiness.checks.aiMode === "fixture" ? "Test mode" : readiness.checks.aiMode}
                good={readiness.checks.aiMode !== "fixture"}
              />
            </div>
          </div>
        )}

        <div className="card">
          <h2>Recent activity</h2>
          {audit.length === 0 ? (
            <p>Nothing yet. Logins, settings changes, order moves and payment decisions appear here.</p>
          ) : (
            <ul className="timeline">
              {audit.map((entry) => (
                <li key={entry.id}>
                  <span className="audit-time">{new Date(entry.at).toLocaleString()}</span>
                  <strong>{entry.action}</strong> ({entry.actor}) {entry.detail}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
