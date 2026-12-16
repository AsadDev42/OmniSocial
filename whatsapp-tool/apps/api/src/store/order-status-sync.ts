// Brings status changes made in the store's admin panel back into the tool, so
// the Orders page always shows what the store shows and the assistant answers
// "where is my order?" from the real status.
//
// Only orders that are in the store (they have its order number) and not yet
// finished are asked about, a batch at a time. The store is the boss: whatever
// it says wins, including a cancellation. A payment is only ever moved forward
// (unpaid -> paid), never undone from here.

import type { LocalOrder, LocalOrderStatus, WsEvent } from "@wat/shared";
import { createLogger } from "../lib/logger";
import type { OrderRepository } from "../db/repositories";
import type { StoreBackendClient } from "./store.backend";

const log = createLogger("order-status-sync");
const BATCH = 40;

/** Maps a store's status word (any casing / separators) to the tool's five states. */
export function mapStoreStatus(status: string): LocalOrderStatus {
  switch (status.trim().toLowerCase().replace(/[\s-]+/g, "_")) {
    case "shipped":
    case "out_for_delivery":
      return "shipped";
    case "delivered":
    case "completed":
      return "delivered";
    case "cancelled":
    case "canceled":
    case "refunded":
      return "cancelled";
    default:
      // pending, confirmed, processing, packed, ...: accepted, not yet on its way.
      return "confirmed";
  }
}

interface Broadcaster {
  broadcast(event: WsEvent): void;
}

export class OrderStatusSyncService {
  private running = false;
  private lastRunAt = 0;

  constructor(
    private readonly orders: OrderRepository,
    private readonly backend: StoreBackendClient,
    private readonly events?: Broadcaster,
  ) {}

  /**
   * A pass only when the last one is older than `maxAgeMs`, waiting at most
   * `waitMs` for it. Hosts that put an idle server to sleep (Prisma Compute) do not run
   * the minute timer, so the Orders page calls this to stay current while it is open.
   */
  async runIfStale(maxAgeMs: number, waitMs = 4000): Promise<void> {
    if (Date.now() - this.lastRunAt < maxAgeMs) return;
    await Promise.race([this.run(), new Promise<void>((resolve) => setTimeout(resolve, waitMs).unref())]);
  }

  /** One pass. Never throws; returns how many orders were looked at and changed. */
  async run(): Promise<{ checked: number; updated: number }> {
    if (this.running || !this.backend.getOrderStates) return { checked: 0, updated: 0 };
    this.running = true;
    let checked = 0;
    let updated = 0;
    try {
      const open = (await this.orders.list()).filter(
        (o) => Boolean(o.backendRef) && (o.status === "confirmed" || o.status === "shipped"),
      );
      checked = open.length;
      for (let i = 0; i < open.length; i += BATCH) {
        const chunk = open.slice(i, i + BATCH);
        const states = await this.backend.getOrderStates(chunk.map((o) => o.backendRef as string));
        const byId = new Map(states.map((s) => [s.id, s]));
        for (const order of chunk) {
          const state = byId.get(order.backendRef as string);
          if (!state) continue;
          // Re-read the latest order so concurrent markPaid() or transitions are never clobbered.
          const fresh = (await this.orders.findById(order.id)) ?? order;
          const next = this.apply(fresh, state.status, state.paymentStatus);
          if (next) {
            const saved = await this.orders.save(next);
            this.events?.broadcast({ type: "order.updated", payload: saved });
            updated += 1;
          }
        }
      }
      this.lastRunAt = Date.now();
    } catch (err) {
      log.warn("could not read order statuses from the store", { error: err });
    } finally {
      this.running = false;
    }
    return { checked, updated };
  }

  private apply(order: LocalOrder, storeStatus: string, storePayment: string): LocalOrder | null {
    const status = mapStoreStatus(storeStatus);
    const paid = storePayment.trim().toLowerCase() === "paid";
    const statusChanged = status !== order.status;
    const paymentChanged = paid && order.paymentStatus !== "paid";
    if (!statusChanged && !paymentChanged) return null;
    const at = new Date().toISOString();
    const history = [...order.history];
    if (statusChanged) history.push({ at, event: `store:status:${order.status}->${status}`, note: storeStatus });
    if (paymentChanged) history.push({ at, event: "store:payment:paid" });
    return {
      ...order,
      status,
      paymentStatus: paymentChanged ? "paid" : order.paymentStatus,
      updatedAt: at,
      history,
    };
  }
}
