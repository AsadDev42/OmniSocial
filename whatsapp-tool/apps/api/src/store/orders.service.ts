// Orders service: the tool's own order records. Prices are ALWAYS resolved
// from the local synced catalogue at creation time; callers supply product
// ids and quantities only, never prices. Every order is also mirrored into
// the store backend through the StoreBackendClient (the backend stays the
// system of record for fulfilment); a backend failure never loses the local
// order, it is recorded on it as backendError for the owner to see.
//
// Lifecycle: pending -> confirmed -> shipped -> delivered, with cancellation
// allowed from pending or confirmed. Payment marking is separate from the
// fulfilment status: markPaid flips paymentStatus (Phase 4's verification
// flow calls the same endpoint/service method after a human confirms).

import { randomUUID } from "node:crypto";
import type {
  LocalOrder,
  LocalOrderItem,
  LocalOrderStatus,
  OrderSource,
  WsEvent,
} from "@wat/shared";
import type { AppConfig } from "../config/env";
import type { OrderListFilter, OrderRepository, ProductRepository } from "../db/repositories";
import { roundMoney } from "./money";
import { PaymentUnsupportedError, type StoreBackendClient } from "./store.backend";

/** Start of the backendError text when a verified payment could not be passed on. */
const PAYMENT_ERROR_PREFIX = "Payment not sent to the store:";

export class OrderError extends Error {
  constructor(
    readonly code: string,
    readonly httpStatus: number,
    message: string,
  ) {
    super(message);
  }
}

export const ORDER_TRANSITIONS: Record<LocalOrderStatus, LocalOrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export interface CreateOrderItemInput {
  productId: string;
  variantSku?: string;
  quantity: number;
}

export interface CreateOrderInput {
  waId: string;
  conversationId?: string;
  customerName: string;
  deliveryAddress?: string;
  items: CreateOrderItemInput[];
  source: OrderSource;
}

interface EventBroadcaster {
  broadcast(event: WsEvent): void;
}

export class OrdersService {
  constructor(
    private readonly orders: OrderRepository,
    private readonly products: ProductRepository,
    private readonly backend: StoreBackendClient,
    private readonly config: AppConfig,
    private readonly events?: EventBroadcaster,
  ) {}

  /** Flat fee below the free-delivery threshold; free at or above it. */
  deliveryFeeFor(subtotal: number): number {
    if (subtotal <= 0) return 0;
    return subtotal >= this.config.store.freeDeliveryAbove ? 0 : this.config.store.deliveryFee;
  }

  async createOrder(input: CreateOrderInput): Promise<LocalOrder> {
    if (!input.customerName.trim()) {
      throw new OrderError("bad_request", 400, "Customer name is required");
    }
    if (input.items.length === 0) {
      throw new OrderError("bad_request", 400, "An order needs at least one item");
    }
    const items = await this.resolveItems(input.items);
    const subtotal = roundMoney(items.reduce((sum, i) => sum + i.lineTotal, 0));
    const deliveryFee = this.deliveryFeeFor(subtotal);
    const currency = items[0]?.currency ?? "";
    const now = new Date().toISOString();

    // A new order waits here, "pending", until the owner confirms it (or the
    // assistant does, in Automatic mode). Only then does it reach the store.
    const order: LocalOrder = {
      id: randomUUID(),
      waId: input.waId,
      conversationId: input.conversationId,
      customerName: input.customerName.trim(),
      deliveryAddress: input.deliveryAddress?.trim() || undefined,
      items: items.map(({ currency: _currency, ...item }) => item),
      subtotal,
      deliveryFee,
      total: roundMoney(subtotal + deliveryFee),
      currency,
      status: "pending",
      source: input.source,
      paymentStatus: "unpaid",
      history: [{ at: now, event: "created", note: `source:${input.source}` }],
      createdAt: now,
      updatedAt: now,
    };

    const saved = await this.orders.save(order);
    this.events?.broadcast({ type: "order.updated", payload: saved });
    return saved;
  }

  async listOrders(filter?: OrderListFilter): Promise<LocalOrder[]> {
    return this.orders.list(filter);
  }

  async getOrder(id: string): Promise<LocalOrder | null> {
    return this.orders.findById(id);
  }

  /**
   * True once an order lives in the connected store's own admin panel: from
   * then on shipping, delivery and cancellation are done there and flow back
   * here (OrderStatusSyncService), so they are refused here. The built-in test
   * store and read-only platforms (Shopify / WooCommerce) have no such panel
   * the tool can follow, so those orders are still managed in the tool.
   */
  managedByStore(order: LocalOrder): boolean {
    return (
      this.backend.supportsOrders !== false &&
      this.backend.kind !== "fixture" &&
      Boolean(order.backendRef) &&
      order.status !== "pending"
    );
  }

  /**
   * Moves an order along. Confirming (pending -> confirmed) is the moment the
   * order is created in the store: if the store refuses it (out of stock, offline)
   * the order stays pending and the reason is thrown, so "confirmed" always means
   * "it is in the admin panel".
   */
  async transition(id: string, to: LocalOrderStatus, note?: string): Promise<LocalOrder> {
    const order = await this.orders.findById(id);
    if (!order) throw new OrderError("not_found", 404, "Order not found");
    if (order.status === to) return order;
    if (!ORDER_TRANSITIONS[order.status].includes(to)) {
      throw new OrderError(
        "invalid_transition",
        409,
        `Order cannot move from ${order.status} to ${to}`,
      );
    }
    if (this.managedByStore(order)) {
      throw new OrderError(
        "managed_by_store",
        409,
        "This order is managed in your store's admin panel. Change its status there and it updates here by itself.",
      );
    }

    const at = new Date().toISOString();
    let next: LocalOrder = order;
    if (to === "confirmed") next = await this.createOnStore(order);
    next = {
      ...next,
      status: to,
      updatedAt: at,
      history: [...next.history, { at, event: `status:${order.status}->${to}`, note }],
    };
    // Confirming a paid order also hands the payment to the store.
    if (to === "confirmed") next = await this.reconcile(next);
    const saved = await this.orders.save(next);
    this.events?.broadcast({ type: "order.updated", payload: saved });
    return saved;
  }

  /**
   * An approved payment confirms its order (the owner has verified the money).
   * If the store cannot take the order the payment stays recorded, the order
   * stays pending and the reason is kept on it for the owner.
   */
  async confirmAfterPayment(id: string): Promise<LocalOrder | null> {
    const order = await this.orders.findById(id);
    if (!order || order.status !== "pending") return order;
    try {
      return await this.transition(id, "confirmed", "Payment approved by the owner");
    } catch (err) {
      if (!(err instanceof OrderError) || err.code !== "store_unavailable") throw err;
      const saved = await this.orders.save({ ...order, backendError: err.message, updatedAt: new Date().toISOString() });
      this.events?.broadcast({ type: "order.updated", payload: saved });
      return saved;
    }
  }

  /** Adds a line to the order's history (messages sent to the customer, notes). */
  async recordEvent(id: string, event: string, note?: string): Promise<LocalOrder> {
    const order = await this.orders.findById(id);
    if (!order) throw new OrderError("not_found", 404, "Order not found");
    const at = new Date().toISOString();
    const saved = await this.orders.save({ ...order, updatedAt: at, history: [...order.history, { at, event, note }] });
    this.events?.broadcast({ type: "order.updated", payload: saved });
    return saved;
  }

  /** Creates the order in the store (idempotent on the tool's order id). Throws when it refuses. */
  private async createOnStore(order: LocalOrder): Promise<LocalOrder> {
    if (this.backend.supportsOrders === false || order.backendRef) return order;
    try {
      const result = await this.backend.createOrder({
        customerWaId: order.waId,
        customerName: order.customerName,
        deliveryAddress: order.deliveryAddress,
        items: order.items.map((i) => ({ productId: i.productId, variantSku: i.variantSku, quantity: i.quantity })),
        total: order.total,
        currency: order.currency,
        source: order.source,
        reference: order.id,
      });
      let next: LocalOrder = { ...order, backendRef: result.backendOrderId, backendError: undefined };
      if (result.backendTotal !== undefined && Math.abs(result.backendTotal - next.total) > 0.5) {
        next = {
          ...next,
          backendError: `The store priced this order at ${result.backendTotal} ${next.currency} but it is ${next.total} ${next.currency} here. Check the delivery fee settings before taking payment.`,
          history: [
            ...next.history,
            { at: new Date().toISOString(), event: "backend_total_differs", note: String(result.backendTotal) },
          ],
        };
      }
      return next;
    } catch (err) {
      throw new OrderError(
        "store_unavailable",
        502,
        `Your store could not take this order: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  /**
   * Records a payment as received and passes it on to the store backend so the
   * store's own records show it as paid. Does not change the fulfilment status.
   * A backend failure is kept on the order (backendError), never lost: the
   * payment itself is already recorded here.
   */
  async markPaid(id: string, note?: string): Promise<LocalOrder> {
    const order = await this.orders.findById(id);
    if (!order) throw new OrderError("not_found", 404, "Order not found");
    if (order.paymentStatus === "paid") return order;
    const paid: LocalOrder = {
      ...order,
      paymentStatus: "paid",
      updatedAt: new Date().toISOString(),
      history: [...order.history, { at: new Date().toISOString(), event: "payment:paid", note }],
    };
    const saved = await this.orders.save(await this.reconcile(paid, note));
    this.events?.broadcast({ type: "order.updated", payload: saved });
    return saved;
  }

  /**
   * Retries whatever the store backend is still missing for this order: the
   * order itself, then its payment. Safe to repeat: both calls are idempotent
   * on the store side (keyed by the tool's order id).
   */
  async syncBackend(id: string): Promise<LocalOrder> {
    const order = await this.orders.findById(id);
    if (!order) throw new OrderError("not_found", 404, "Order not found");
    const reconciled = await this.reconcile(order);
    if (reconciled === order) return order;
    const saved = await this.orders.save({ ...reconciled, updatedAt: new Date().toISOString() });
    this.events?.broadcast({ type: "order.updated", payload: saved });
    return saved;
  }

  /**
   * Brings the store backend up to date with this order: creates it there when
   * it is not mirrored yet, then records its payment when paid. Returns the
   * same object when there was nothing to do. Read-only stores (public Shopify
   * / WooCommerce feeds) have nowhere to mirror to, so orders stay local.
   */
  private async reconcile(order: LocalOrder, note?: string): Promise<LocalOrder> {
    if (this.backend.supportsOrders === false) return order;
    // Nothing reaches the store before the owner confirms the order, and a
    // rejected order never does.
    if (order.status === "pending" || order.status === "cancelled") return order;
    let next = order;
    const at = () => new Date().toISOString();

    if (!next.backendRef) {
      try {
        const result = await this.backend.createOrder({
          customerWaId: next.waId,
          customerName: next.customerName,
          deliveryAddress: next.deliveryAddress,
          items: next.items.map((i) => ({ productId: i.productId, variantSku: i.variantSku, quantity: i.quantity })),
          total: next.total,
          currency: next.currency,
          source: next.source,
          reference: next.id,
        });
        next = { ...next, backendRef: result.backendOrderId, backendError: undefined };
        if (result.backendTotal !== undefined && Math.abs(result.backendTotal - next.total) > 0.5) {
          next = {
            ...next,
            backendError: `The store priced this order at ${result.backendTotal} ${next.currency} but it is ${next.total} ${next.currency} here. Check the delivery fee settings before taking payment.`,
            history: [...next.history, { at: at(), event: "backend_total_differs", note: String(result.backendTotal) }],
          };
        }
      } catch (err) {
        return {
          ...next,
          backendError: err instanceof Error ? err.message : String(err),
          history: [...next.history, { at: at(), event: "backend_create_failed" }],
        };
      }
    }

    const paymentDone = next.history.some(
      (h) => h.event === "backend_payment_synced" || h.event === "backend_payment_unsupported",
    );
    if (next.paymentStatus === "paid" && next.backendRef && this.backend.recordPayment && !paymentDone) {
      try {
        await this.backend.recordPayment({
          backendOrderId: next.backendRef,
          amount: next.total,
          currency: next.currency,
          reference: `wat-${next.id}`,
          method: "WhatsApp (verified by owner)",
          note,
          paidAt: at(),
        });
        next = {
          ...next,
          // A payment error is resolved now; a pricing warning stays until the owner deals with it.
          backendError: next.backendError?.startsWith(PAYMENT_ERROR_PREFIX) ? undefined : next.backendError,
          history: [...next.history, { at: at(), event: "backend_payment_synced", note }],
        };
      } catch (err) {
        if (err instanceof PaymentUnsupportedError) {
          next = { ...next, history: [...next.history, { at: at(), event: "backend_payment_unsupported" }] };
        } else {
          next = {
            ...next,
            backendError: `${PAYMENT_ERROR_PREFIX} ${err instanceof Error ? err.message : String(err)}`,
            history: [...next.history, { at: at(), event: "backend_payment_failed" }],
          };
        }
      }
    }
    return next;
  }

  /** Validates items against the catalogue and freezes catalogue prices. */
  private async resolveItems(
    inputs: CreateOrderItemInput[],
  ): Promise<Array<LocalOrderItem & { currency: string }>> {
    const resolved: Array<LocalOrderItem & { currency: string }> = [];
    for (const input of inputs) {
      if (!Number.isInteger(input.quantity) || input.quantity < 1) {
        throw new OrderError("bad_request", 400, "Each item needs a quantity of at least 1");
      }
      const product = await this.products.findById(input.productId);
      if (!product || !product.active) {
        throw new OrderError("product_unavailable", 422, `Product ${input.productId} is not available`);
      }
      if (!product.inStock) {
        throw new OrderError("out_of_stock", 422, `${product.name} is out of stock`);
      }
      let unitPrice = product.price;
      let variantLabel: string | undefined;
      if (product.variants.length > 0) {
        const variant = product.variants.find((v) => v.sku === input.variantSku);
        if (!variant) {
          throw new OrderError("variant_required", 422, `Please choose an option for ${product.name}`);
        }
        if (!variant.inStock) {
          throw new OrderError("out_of_stock", 422, `${product.name} (${variant.label}) is out of stock`);
        }
        unitPrice = variant.price;
        variantLabel = variant.label;
      }
      resolved.push({
        productId: product.id,
        variantSku: input.variantSku,
        name: product.name,
        variantLabel,
        quantity: input.quantity,
        unitPrice,
        lineTotal: roundMoney(unitPrice * input.quantity),
        currency: product.currency,
      });
    }
    return resolved;
  }
}
