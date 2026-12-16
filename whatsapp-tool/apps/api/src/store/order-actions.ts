// Owner actions on an order that is waiting for confirmation, each with a
// message to the customer:
//
//   confirm     the order is created in the store (its admin panel) and the
//               customer is told it is confirmed
//   reject      the order is cancelled here and never reaches the store; the
//               customer is told politely
//   reconfirm   asks the customer to check the details and confirm again
//   followup    a gentle nudge about an order that has gone quiet
//
// In Automatic mode the assistant does the confirming itself the moment a
// customer finishes checkout in the chat. A message that cannot be delivered
// (WhatsApp only allows free text within 24 hours of the customer's last
// message) never undoes the action: it is reported back instead.

import type { LocalOrder, OrderActionResult, OrderMessageKind, OrderMessageOutcome } from "@wat/shared";
import type { AppConfig } from "../config/env";
import type { Repositories } from "../db/repositories";
import type { InboxService } from "../inbox/inbox.service";
import { formatMoney } from "./money";
import { OrderError, type OrdersService } from "./orders.service";

export interface OrderActionsDeps {
  orders: OrdersService;
  inbox: InboxService;
  repos: Repositories;
  config: AppConfig;
  /** True while the owner has chosen "Automatic" replies and orders. */
  isAutomatic: () => Promise<boolean>;
}

export class OrderActionsService {
  constructor(private readonly deps: OrderActionsDeps) {}

  /** What the customer would be sent for each kind, so the owner can edit it first. */
  templates(order: LocalOrder): Record<OrderMessageKind, string> {
    const store = this.deps.config.store.name;
    const ref = reference(order);
    const total = formatMoney(order.total, order.currency);
    const items = order.items.map((i) => `${i.name}${i.variantLabel ? ` (${i.variantLabel})` : ""} x${i.quantity}`).join(", ");
    // Roman Urdu: the customers are mostly Pakistani women. The owner can edit any of these before sending.
    return {
      confirmed: `Aap ka order ${ref} confirm ho gaya hai. Total: ${total}${order.paymentStatus === "paid" ? " (paid)" : ""}. Order ship hone par hum aap ko bata dein ge. ${store} se shopping karne ka shukriya.`,
      rejected: `Maazrat, hum abhi aap ka order ${ref} nahi le sakte. Agar aap kuch aur order karna chahein to hamein message kar dein.`,
      reconfirm: `Assalam o Alaikum ${order.customerName}, barah-e-meherbani apna order ${ref} dobara confirm karein: ${items}. Total ${total}${order.deliveryAddress ? `, delivery address: ${order.deliveryAddress}` : ""}. Confirm karne ke liye YES likhein, ya agar kuch badalna ho to bata dein.`,
      followup: `Assalam o Alaikum ${order.customerName}, aap ke order ${ref} (${total}) ke baare mein poochna tha. Agar aap order aage barhana chahein ya koi madad chahiye ho to bata dein.`,
    };
  }

  async confirm(id: string): Promise<OrderActionResult> {
    const confirmed = await this.deps.orders.transition(id, "confirmed", "Confirmed by the owner");
    return this.afterAction(confirmed, "confirmed");
  }

  async reject(id: string, reason?: string): Promise<OrderActionResult> {
    const current = await this.deps.orders.getOrder(id);
    if (!current) throw new OrderError("not_found", 404, "Order not found");
    if (current.status !== "pending") {
      throw new OrderError("invalid_transition", 409, "Only an order that is waiting for confirmation can be rejected");
    }
    const cleaned = reason?.trim();
    const rejected = await this.deps.orders.transition(id, "cancelled", cleaned ? `Rejected: ${cleaned}` : "Rejected by the owner");
    const text = cleaned
      ? `Maazrat, hum abhi aap ka order ${reference(rejected)} nahi le sakte: ${cleaned.replace(/[.!\s]+$/, "")}. Agar aap kuch aur order karna chahein to hamein message kar dein.`
      : undefined;
    return this.afterAction(rejected, "rejected", text);
  }

  /** Re-confirm or follow up: a message to the customer, nothing else changes. */
  async message(id: string, kind: "reconfirm" | "followup", text?: string): Promise<OrderActionResult> {
    const order = await this.deps.orders.getOrder(id);
    if (!order) throw new OrderError("not_found", 404, "Order not found");
    return this.afterAction(order, kind, text?.trim() || undefined);
  }

  /** Called right after a customer finishes checkout in the chat. */
  async afterCustomerPlaced(order: LocalOrder): Promise<void> {
    if (order.source !== "whatsapp-flow" || !(await this.deps.isAutomatic())) return;
    try {
      await this.confirm(order.id);
    } catch (err) {
      // The order stays pending for the owner; say why on the order.
      await this.deps.orders.recordEvent(
        order.id,
        "auto_confirm_failed",
        err instanceof Error ? err.message.slice(0, 200) : String(err),
      );
    }
  }

  private async afterAction(order: LocalOrder, kind: OrderMessageKind, text?: string): Promise<OrderActionResult> {
    const outcome = await this.deliver(order, text ?? this.templates(order)[kind]);
    const recorded = await this.deps.orders.recordEvent(
      order.id,
      outcome.sent ? `message:${kind}` : `message_failed:${kind}`,
      outcome.sent ? outcome.text.slice(0, 120) : (outcome.error ?? "not sent"),
    );
    return { order: recorded, message: outcome };
  }

  private async deliver(order: LocalOrder, text: string): Promise<OrderMessageOutcome> {
    const conversationId =
      order.conversationId ?? (await this.deps.repos.conversations.findByWaId(order.waId))?.id;
    if (!conversationId) {
      return { sent: false, text, error: "There is no chat with this customer yet, so nothing was sent." };
    }
    try {
      const sent = await this.deps.inbox.sendMessage(conversationId, text, { preserveBotMuted: true });
      if (!sent) return { sent: false, text, error: "The chat could not be found." };
      return { sent: true, text };
    } catch (err) {
      return {
        sent: false,
        text,
        error: err instanceof Error ? err.message.slice(0, 200) : "WhatsApp did not accept the message",
      };
    }
  }
}

/** What the customer calls the order: the store's order number once it has one. */
function reference(order: LocalOrder): string {
  return order.backendRef ?? `#${order.id.slice(0, 8).toUpperCase()}`;
}
