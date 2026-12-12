// Payments page (Phase 4): the payment verification queue. The assistant
// reads each customer payment screenshot and PROPOSES a verdict; nothing is
// marked paid or created until the owner approves here (the human gate).
import { useCallback, useEffect, useState } from "react";
import type { PaymentVerificationRecord, PaymentVerificationStatus } from "@wat/shared";
import {
  ApiError,
  approvePayment,
  fetchMediaObjectUrl,
  listPayments,
  rejectPayment,
} from "../api/client";

const FILTERS: Array<{ key: PaymentVerificationStatus | ""; label: string }> = [
  { key: "", label: "All" },
  { key: "awaiting_owner", label: "Awaiting owner" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

function formatTime(iso?: string): string {
  if (!iso) return "not read";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

interface PaymentsProps {
  onUnauthorized: () => void;
}

export function Payments({ onUnauthorized }: PaymentsProps) {
  const [filter, setFilter] = useState<PaymentVerificationStatus | "">("awaiting_owner");
  const [records, setRecords] = useState<PaymentVerificationRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);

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

  const reload = useCallback(async () => {
    try {
      const data = await listPayments(filter || undefined);
      setRecords(data);
      setError(null);
    } catch (err) {
      handleError(err);
    }
  }, [filter, handleError]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const selected = records.find((r) => r.id === selectedId) ?? null;

  // Load the screenshot for the selected record through the authed media route.
  useEffect(() => {
    setScreenshotUrl(null);
    if (!selected?.mediaId) return;
    let cancelled = false;
    let url: string | null = null;
    void (async () => {
      try {
        url = await fetchMediaObjectUrl(selected.mediaId);
        if (!cancelled) setScreenshotUrl(url);
      } catch (err) {
        if (!cancelled) handleError(err);
      }
    })();
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [selected?.id, selected?.mediaId, handleError]);

  const decide = async (action: "approve" | "reject") => {
    if (!selected) return;
    setBusy(true);
    try {
      const updated =
        action === "approve"
          ? await approvePayment(selected.id, note.trim() || undefined)
          : await rejectPayment(selected.id, note.trim() || undefined);
      setRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setNote("");
      setError(null);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1>Payments</h1>
      <p className="subtitle">
        Payment screenshots the assistant has read. It only proposes a verdict — an order is
        marked paid or created when you approve.
      </p>
      {error && <p className="form-error">{error}</p>}

      <div className="toolbar">
        {FILTERS.map((f) => (
          <button
            key={f.key || "all"}
            type="button"
            className={filter === f.key ? "chip active" : "chip"}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
        <button type="button" className="chip" onClick={() => void reload()}>
          Refresh
        </button>
      </div>

      {records.length === 0 ? (
        <div className="empty-note">
          No payment verifications in this view. When a customer sends a payment screenshot, the
          assistant's reading and verdict will appear here for your decision.
        </div>
      ) : (
        <div className="orders-layout">
          <div className="conv-list">
            {records.map((record) => (
              <button
                key={record.id}
                type="button"
                className={record.id === selectedId ? "conv-item active" : "conv-item"}
                onClick={() => setSelectedId(record.id)}
              >
                <span className="conv-head">
                  <span className="conv-name">{record.waId}</span>
                  <span className={`pill pill-verdict-${record.verdict}`}>
                    {record.verdict.replace("_", " ")}
                  </span>
                </span>
                <span className="conv-meta">
                  amount: {record.amountDetected ?? "not read"} · expected:{" "}
                  {record.expectedAmount ?? "—"} · {record.fresh ? "fresh" : "NOT fresh"} ·{" "}
                  {record.status.replace("_", " ")}
                </span>
              </button>
            ))}
          </div>

          {selected ? (
            <div className="card order-detail">
              <h2>Verification {selected.id}</h2>
              {screenshotUrl ? (
                <img className="screenshot" src={screenshotUrl} alt="Customer payment screenshot" />
              ) : (
                <p className="conv-meta">Screenshot preview unavailable.</p>
              )}
              <div className="line-items">
                <div className="line-item">
                  <span>Amount read</span>
                  <span>{selected.amountDetected ?? "not read"}</span>
                </div>
                <div className="line-item">
                  <span>Expected amount</span>
                  <span>{selected.expectedAmount ?? "—"}</span>
                </div>
                <div className="line-item">
                  <span>Transaction time</span>
                  <span>{formatTime(selected.transactionTimeDetected)}</span>
                </div>
                <div className="line-item">
                  <span>Fresh (inside the window)</span>
                  <span>{selected.fresh ? "yes" : "no"}</span>
                </div>
                <div className="line-item">
                  <span>Sender hint</span>
                  <span>{selected.senderHint ?? "—"}</span>
                </div>
                <div className="line-item">
                  <span>Receiver hint</span>
                  <span>{selected.receiverHint ?? "—"}</span>
                </div>
                <div className="line-item">
                  <span>Matched order</span>
                  <span>{selected.matchedOrderId ?? "none (standalone)"}</span>
                </div>
                {selected.createdOrderId && (
                  <div className="line-item">
                    <span>Order created on approval</span>
                    <span>{selected.createdOrderId}</span>
                  </div>
                )}
                <div className="line-item">
                  <span>Status</span>
                  <span>{selected.status.replace("_", " ")}</span>
                </div>
              </div>
              <p>{selected.verdictNote}</p>
              {selected.decisionNote && (
                <p className="conv-meta">
                  Your note: {selected.decisionNote} · decided {formatTime(selected.decidedAt)}
                </p>
              )}
              {selected.status === "awaiting_owner" && (
                <>
                  <div className="send-box">
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Optional note for this decision..."
                      rows={2}
                    />
                  </div>
                  <div className="toolbar">
                    <button
                      type="button"
                      className="small-button"
                      disabled={busy}
                      onClick={() => void decide("approve")}
                    >
                      {selected.matchedOrderId
                        ? "Approve — mark order paid"
                        : "Approve — create order and mark paid"}
                    </button>
                    <button
                      type="button"
                      className="small-button"
                      disabled={busy}
                      onClick={() => void decide("reject")}
                    >
                      Reject
                    </button>
                  </div>
                  <p className="conv-meta">
                    Rejecting also drafts a polite message to the customer in the inbox; it is
                    sent only when you approve that draft.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="empty-note">Select a verification to review the screenshot and decide.</div>
          )}
        </div>
      )}
    </div>
  );
}
