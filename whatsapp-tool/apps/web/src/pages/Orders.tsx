// Orders page: every order from the WhatsApp checkout starts here, waiting for
// the owner. Confirming creates it in the connected store's admin panel (and
// tells the customer); rejecting never reaches the store. The owner can also
// ask the customer to re-confirm or send a follow-up. Once an order is in the
// store, its status is managed in the store's admin panel and flows back here
// by itself, so the buttons for shipping and cancelling only show for stores
// the tool cannot follow (the built-in test store, read-only platforms).
import { useCallback, useEffect, useState } from "react";
import type { LocalOrder, LocalOrderStatus, OrderActionResult, StoreConnectionInfo } from "@wat/shared";
import {
  ApiError,
  confirmOrder,
  downloadInvoice,
  getOrderTemplates,
  getStoreConnection,
  listLocalOrders,
  markOrderPaid,
  messageOrderCustomer,
  rejectOrder,
  syncOrderBackend,
  syncOrderStatuses,
  transitionOrder,
} from "../api/client";

const FILTERS: Array<{ key: LocalOrderStatus | ""; label: string }> = [
  { key: "", label: "All" },
  { key: "pending", label: "Needs confirmation" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

/** Fulfilment steps the owner takes here, only for orders the store does not manage. */
const LOCAL_ACTIONS: Partial<Record<LocalOrderStatus, Array<{ to: LocalOrderStatus; label: string }>>> = {
  confirmed: [
    { to: "shipped", label: "Mark shipped" },
    { to: "cancelled", label: "Cancel" },
  ],
  shipped: [{ to: "delivered", label: "Mark delivered" }],
};

const REFRESH_MS = 30_000;

type ComposeMode = "reject" | "reconfirm" | "followup";

interface Compose {
  mode: ComposeMode;
  text: string;
  loading: boolean;
}

interface Notice {
  tone: "ok" | "warn";
  text: string;
}

const COMPOSE_COPY: Record<ComposeMode, { title: string; hint: string; send: string; placeholder?: string }> = {
  reject: {
    title: "Reason for the customer (optional)",
    hint: "The customer is told you cannot take this order. Leave it empty to send the standard message.",
    send: "Reject order",
    placeholder: "e.g. This item is out of stock",
  },
  reconfirm: {
    title: "Message asking the customer to confirm again",
    hint: "Edit it if you like. The order stays as it is until you confirm it.",
    send: "Send to customer",
  },
  followup: {
    title: "Follow-up message",
    hint: "Edit it if you like. The order stays as it is until you confirm it.",
    send: "Send to customer",
  },
};

function money(amount: number, currency: string): string {
  return `${currency} ${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}

/** What the customer and the owner call the order: the store's number once it has one. */
function orderRef(order: LocalOrder): string {
  return order.backendRef ?? `#${order.id.slice(0, 8).toUpperCase()}`;
}

/** Mirrors the API rule: once an order is in a store with an admin panel, that panel owns its status. */
function managedByStore(order: LocalOrder, connection: StoreConnectionInfo | null): boolean {
  return (
    Boolean(connection?.canCreateOrders) &&
    connection?.platform !== "fixture" &&
    Boolean(order.backendRef) &&
    order.status !== "pending"
  );
}

function statusLabel(order: LocalOrder): string {
  if (order.status === "pending") return "needs confirmation";
  // Cancelled before it ever reached the store: the owner rejected it.
  if (order.status === "cancelled" && !order.backendRef) return "rejected";
  return order.status;
}

/** What the connected store has received for an order, read from its history. */
function storeSyncState(order: LocalOrder) {
  const events = new Set(order.history.map((h) => h.event));
  const onStore = Boolean(order.backendRef);
  let payment: { label: string; tone: string } | null = null;
  if (order.paymentStatus === "paid" && onStore) {
    if (events.has("backend_payment_synced") || events.has("store:payment:paid")) {
      payment = { label: "Recorded on the store", tone: "pill-ok" };
    } else if (events.has("backend_payment_unsupported")) {
      payment = { label: "Store doesn't take payments", tone: "pill-muted" };
    } else {
      payment = { label: "Not sent yet", tone: "pill-warn" };
    }
  }
  const needsRetry = Boolean(order.backendError) || payment?.tone === "pill-warn";
  return { onStore, payment, needsRetry, visible: onStore || Boolean(order.backendError) };
}

function StoreSync({ order, busy, onRetry }: { order: LocalOrder; busy: boolean; onRetry: () => void }) {
  const state = storeSyncState(order);
  if (!state.visible) return null;
  return (
    <div className="sync-box">
      <div className="sync-row">
        <span>Order on the store</span>
        {state.onStore ? (
          <span className="pill pill-ok">{order.backendRef}</span>
        ) : (
          <span className="pill pill-bad">Not sent</span>
        )}
      </div>
      {state.payment && (
        <div className="sync-row">
          <span>Payment on the store</span>
          <span className={`pill ${state.payment.tone}`}>{state.payment.label}</span>
        </div>
      )}
      {order.backendError && <p className="form-error">{order.backendError}</p>}
      {state.needsRetry && (
        <div>
          <button type="button" className="small-button" disabled={busy} onClick={onRetry}>
            Retry store sync
          </button>
        </div>
      )}
    </div>
  );
}

/** Says, in plain words, where the order stands and who moves it next. */
function WhoMovesIt({ order, managed, connection }: { order: LocalOrder; managed: boolean; connection: StoreConnectionInfo | null }) {
  if (order.status === "pending") {
    const target =
      connection && connection.platform !== "fixture" && connection.canCreateOrders
        ? `Confirming creates it in ${connection.storeName || "your store"}'s admin panel`
        : connection && !connection.canCreateOrders
          ? "Your store is read-only here, so confirming only marks it confirmed in this tool"
          : "Confirming creates it in your store";
    return (
      <div className="notice notice-warn">
        <strong>Waiting for your confirmation.</strong> Nothing has been sent to your store yet. {target} and tells the
        customer. Rejecting tells the customer and never sends it to the store.
      </div>
    );
  }
  if (managed) {
    return (
      <div className="notice notice-ok">
        <strong>Managed in your store's admin panel.</strong> Ship, deliver or cancel it there; this page follows within a
        minute (or press Refresh). The assistant answers customers from this status.
      </div>
    );
  }
  if (order.status === "confirmed" || order.status === "shipped") {
    return (
      <div className="notice">
        Your store has no admin panel this tool can follow, so you move this order along here.
      </div>
    );
  }
  return null;
}

interface OrdersProps {
  onUnauthorized: () => void;
  /** Opens this customer's WhatsApp chat in the Inbox. */
  onOpenChat: (target: { conversationId?: string; waId: string }) => void;
}

export function Orders({ onUnauthorized, onOpenChat }: OrdersProps) {
  const [filter, setFilter] = useState<LocalOrderStatus | "">("");
  const [orders, setOrders] = useState<LocalOrder[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [connection, setConnection] = useState<StoreConnectionInfo | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [compose, setCompose] = useState<Compose | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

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
      setOrders(await listLocalOrders());
      setError(null);
    } catch (err) {
      handleError(err);
    } finally {
      setLoaded(true);
    }
  }, [handleError]);

  useEffect(() => {
    void reload();
    getStoreConnection()
      .then(setConnection)
      .catch(() => setConnection(null));
  }, [reload]);

  // Changes made in the store's admin panel are pulled in by the server every
  // minute; this keeps the page showing them without a manual refresh.
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) void reload();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload]);

  const waiting = orders.filter((o) => o.status === "pending").length;
  const visible = filter ? orders.filter((o) => o.status === filter) : orders;
  const selected = orders.find((o) => o.id === selectedId) ?? null;
  const managed = selected ? managedByStore(selected, connection) : false;

  const select = (id: string) => {
    setSelectedId(id);
    setCompose(null);
    setNotice(null);
    setError(null);
  };

  const replace = (updated: LocalOrder) => {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
  };

  /** Plain updates (ship, deliver, mark paid, retry sync). */
  const act = async (action: () => Promise<LocalOrder>) => {
    setBusy(true);
    setNotice(null);
    try {
      replace(await action());
      setError(null);
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  /** Owner actions that also message the customer: report what happened to the message too. */
  const perform = async (action: () => Promise<OrderActionResult>, done: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await action();
      replace(result.order);
      setError(null);
      setCompose(null);
      const message = result.message;
      if (message && !message.sent) {
        setNotice({
          tone: "warn",
          text: `${done} The customer was not messaged: ${message.error ?? "WhatsApp did not accept the message"}. You can write to them from the Inbox.`,
        });
      } else {
        setNotice({ tone: "ok", text: message ? `${done} The customer was told.` : done });
      }
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(false);
    }
  };

  const openCompose = async (order: LocalOrder, mode: ComposeMode) => {
    setNotice(null);
    setError(null);
    if (mode === "reject") {
      setCompose({ mode, text: "", loading: false });
      return;
    }
    setCompose({ mode, text: "", loading: true });
    try {
      const templates = await getOrderTemplates(order.id);
      setCompose((current) => (current && current.mode === mode ? { mode, text: templates[mode], loading: false } : current));
    } catch (err) {
      setCompose(null);
      handleError(err);
    }
  };

  const submitCompose = (order: LocalOrder) => {
    if (!compose) return;
    const { mode, text } = compose;
    if (mode === "reject") {
      void perform(() => rejectOrder(order.id, text), "Order rejected. It was never sent to your store.");
    } else {
      void perform(() => messageOrderCustomer(order.id, mode, text), "Message sent.");
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    setNotice(null);
    try {
      const { updated } = await syncOrderStatuses();
      await reload();
      setNotice({
        tone: "ok",
        text: updated > 0 ? `${updated} order(s) updated from your store.` : "Up to date with your store.",
      });
    } catch (err) {
      handleError(err);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div>
      <h1>Orders</h1>
      <p className="subtitle">
        New WhatsApp orders wait here for you. Confirm one and it goes to your store's admin panel; after that, any status
        you change there shows up here too.
      </p>
      {error && <p className="form-error">{error}</p>}
      {notice && <div className={`notice notice-${notice.tone} order-notice`}>{notice.text}</div>}

      {waiting > 0 && filter !== "pending" && (
        <div className="notice notice-warn order-notice">
          <strong>
            {waiting} order{waiting === 1 ? " is" : "s are"} waiting for your confirmation.
          </strong>
          <div className="toolbar">
            <button type="button" className="small-button" onClick={() => setFilter("pending")}>
              Review them
            </button>
          </div>
        </div>
      )}

      <div className="toolbar">
        {FILTERS.map((f) => (
          <button
            key={f.key || "all"}
            type="button"
            className={filter === f.key ? "chip active" : "chip"}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
            {f.key === "pending" && waiting > 0 ? ` (${waiting})` : ""}
          </button>
        ))}
        <button type="button" className="chip" disabled={refreshing} onClick={() => void refresh()}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {loaded && orders.length === 0 ? (
        <div className="empty-note">
          No orders yet. When a customer finishes checkout in WhatsApp, the order shows up here first and waits for your
          confirmation.
        </div>
      ) : visible.length === 0 ? (
        <div className="empty-note">No orders in this view.</div>
      ) : (
        <div className="orders-layout">
          <div className="conv-list">
            {visible.map((order) => (
              <button
                key={order.id}
                type="button"
                className={order.id === selectedId ? "conv-item active" : "conv-item"}
                onClick={() => select(order.id)}
              >
                <span className="conv-head">
                  <span className="conv-name">{order.customerName}</span>
                  <span>
                    {order.backendError && (
                      <span className="pill pill-warn" title={order.backendError}>
                        Sync issue
                      </span>
                    )}{" "}
                    <span className={`pill pill-${order.status}`}>{statusLabel(order)}</span>
                  </span>
                </span>
                <span className="conv-meta">
                  {orderRef(order)} · {money(order.total, order.currency)} · {order.items.length} item(s) ·{" "}
                  {new Date(order.createdAt).toLocaleString()} · payment: {order.paymentStatus}
                </span>
              </button>
            ))}
          </div>

          {selected ? (
            <div className="card order-detail">
              <h2>Order {orderRef(selected)}</h2>
              <p>
                Customer: {selected.customerName} ({selected.waId})
                <br />
                Source: {selected.source} · Status: {statusLabel(selected)} · Payment: {selected.paymentStatus}
                {selected.deliveryAddress && (
                  <>
                    <br />
                    Delivery: {selected.deliveryAddress}
                  </>
                )}
              </p>

              <WhoMovesIt order={selected} managed={managed} connection={connection} />

              {selected.status === "pending" ? (
                selected.backendError && <p className="form-error order-error">{selected.backendError}</p>
              ) : (
                <StoreSync
                  order={selected}
                  busy={busy}
                  onRetry={() => void act(() => syncOrderBackend(selected.id))}
                />
              )}

              <div className="line-items">
                {selected.items.map((item, i) => (
                  <div className="line-item" key={i}>
                    <span>
                      {item.name}
                      {item.variantLabel ? ` (${item.variantLabel})` : ""} x{item.quantity}
                    </span>
                    <span>{money(item.lineTotal, selected.currency)}</span>
                  </div>
                ))}
                <div className="line-item">
                  <span>Subtotal</span>
                  <span>{money(selected.subtotal, selected.currency)}</span>
                </div>
                <div className="line-item">
                  <span>Delivery</span>
                  <span>{money(selected.deliveryFee, selected.currency)}</span>
                </div>
                <div className="line-item total">
                  <span>Total</span>
                  <span>{money(selected.total, selected.currency)}</span>
                </div>
              </div>

              <div className="toolbar">
                <button
                  type="button"
                  className="small-button"
                  title="See everything this customer wrote, and reply"
                  onClick={() => onOpenChat({ conversationId: selected.conversationId, waId: selected.waId })}
                >
                  Open chat
                </button>
                {selected.status === "pending" && (
                  <>
                    <button
                      type="button"
                      className="primary-button"
                      disabled={busy}
                      onClick={() => void perform(() => confirmOrder(selected.id), "Order confirmed.")}
                    >
                      Confirm order
                    </button>
                    <button
                      type="button"
                      className="danger-button"
                      disabled={busy}
                      onClick={() => void openCompose(selected, "reject")}
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      className="small-button"
                      disabled={busy}
                      onClick={() => void openCompose(selected, "reconfirm")}
                    >
                      Ask customer to re-confirm
                    </button>
                    <button
                      type="button"
                      className="small-button"
                      disabled={busy}
                      onClick={() => void openCompose(selected, "followup")}
                    >
                      Follow up
                    </button>
                  </>
                )}
                {!managed &&
                  (LOCAL_ACTIONS[selected.status] ?? []).map((action) => (
                    <button
                      key={action.to}
                      type="button"
                      className="small-button"
                      disabled={busy}
                      onClick={() => void act(() => transitionOrder(selected.id, action.to))}
                    >
                      {action.label}
                    </button>
                  ))}
                {selected.paymentStatus === "unpaid" && selected.status !== "cancelled" && (
                  <button
                    type="button"
                    className="small-button"
                    disabled={busy}
                    onClick={() => void act(() => markOrderPaid(selected.id))}
                  >
                    Mark paid
                  </button>
                )}
                <button
                  type="button"
                  className="small-button"
                  disabled={busy}
                  onClick={() => {
                    void downloadInvoice(selected.id).catch(handleError);
                  }}
                >
                  Download invoice (PDF)
                </button>
              </div>

              {compose && selected.status === "pending" && (
                <div className="compose-box">
                  <label className="field">
                    <span>{COMPOSE_COPY[compose.mode].title}</span>
                    <textarea
                      rows={compose.mode === "reject" ? 3 : 5}
                      value={compose.loading ? "Loading…" : compose.text}
                      disabled={compose.loading || busy}
                      maxLength={1000}
                      placeholder={COMPOSE_COPY[compose.mode].placeholder}
                      onChange={(e) => setCompose({ ...compose, text: e.target.value })}
                    />
                    <span className="field-hint">
                      {COMPOSE_COPY[compose.mode].hint} WhatsApp only delivers a free-text message within 24 hours of the
                      customer's last message.
                    </span>
                  </label>
                  <div className="toolbar">
                    <button
                      type="button"
                      className={compose.mode === "reject" ? "danger-button" : "primary-button"}
                      disabled={busy || compose.loading || (compose.mode !== "reject" && !compose.text.trim())}
                      onClick={() => submitCompose(selected)}
                    >
                      {COMPOSE_COPY[compose.mode].send}
                    </button>
                    <button type="button" className="ghost-button" disabled={busy} onClick={() => setCompose(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {selected.history.length > 0 && (
                <div className="history">
                  {selected.history.map((entry, i) => (
                    <div className="conv-meta" key={i}>
                      {new Date(entry.at).toLocaleString()} — {entry.event}
                      {entry.note ? ` (${entry.note})` : ""}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="empty-note">
              {waiting > 0
                ? "Select an order to confirm or reject it."
                : "Select an order to see its detail."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
