// Payment verification service (owner spec, Phase 4).
//
// Pipeline: a customer sends a payment screenshot -> the OCR provider reads
// the amount and transaction time -> the reading is checked for freshness
// and matched against the customer's pending orders (or, for a WhatsApp-only
// buyer, against their cart total) -> a PaymentVerificationRecord is stored
// with the AI's PROPOSED verdict and status "awaiting_owner".
//
// HUMAN GATE (v1, mandatory): nothing in this pipeline marks an order paid
// or creates one. Only approve() — called from the owner-authenticated
// dashboard route — does that:
//   - matched order  -> OrdersService.markPaid
//   - standalone     -> order created from the customer's cart through
//                       OrdersService.createOrder, then marked paid
// Rejection records the decision and drafts a polite customer message; the
// draft itself still needs owner approval before it is sent (draft mode).
// Every step writes an AI audit entry.

import { randomUUID } from "node:crypto";
import type {
  AiDraft,
  Conversation,
  PaymentVerificationRecord,
  WsEvent,
} from "@wat/shared";
import type { AppConfig } from "../config/env";
import type { Repositories } from "../db/repositories";
import type { InboundMessageEvent, WhatsAppAdapter } from "../whatsapp/whatsapp.adapter";
import { cartTotals } from "../store/cart.service";
import { roundMoney } from "../store/money";
import type { OrdersService } from "../store/orders.service";
import { KeyedLock } from "../lib/keyed-lock";
import type { OcrProvider, PaymentScreenshotReading } from "./providers";

export class PaymentError extends Error {
  constructor(
    readonly code: string,
    readonly httpStatus: number,
    message: string,
  ) {
    super(message);
  }
}

interface EventBroadcaster {
  broadcast(event: WsEvent): void;
}

export interface PaymentsDeps {
  repos: Repositories;
  whatsapp: WhatsAppAdapter;
  ocr: OcrProvider;
  orders: OrdersService;
  config: AppConfig;
  events?: EventBroadcaster;
}

/** Small clock-skew allowance: a screenshot may read a few minutes ahead. */
const FUTURE_SKEW_MS = 5 * 60 * 1000;

function normalizeCurrency(raw?: string): string {
  const clean = (raw ?? "").trim().toUpperCase().replace(/\.$/, "");
  if (!clean) return "";
  if (clean === "RS" || clean === "RUPEE" || clean === "RUPEES" || clean === "PKR") return "PKR";
  if (clean === "$" || clean === "US$" || clean === "USD") return "USD";
  if (clean === "AED" || clean === "DHS" || clean === "DIRHAM") return "AED";
  if (clean === "€" || clean === "EUR") return "EUR";
  if (clean === "£" || clean === "GBP") return "GBP";
  return clean;
}

function currenciesCompatible(detected: string, expected: string): boolean {
  if (!detected || !expected) return true;
  return detected === expected;
}

export class PaymentsService {
  /** Serialises approve/reject per verification id (double-click race guard). */
  private readonly decisionLock = new KeyedLock();
  constructor(private readonly deps: PaymentsDeps) {}

  private async audit(
    actor: "ai" | "owner" | "system",
    action: string,
    entityId: string,
    detail: string,
  ): Promise<void> {
    try {
      await this.deps.repos.aiAudit.add({
        id: randomUUID(),
        at: new Date().toISOString(),
        actor,
        action,
        entityType: "payment",
        entityId,
        detail,
      });
    } catch (err) {
      console.error("[ai] audit write failed", err);
    }
  }

  /** Downloads + OCRs one inbound screenshot, then records the verification. */
  async processScreenshot(
    conversation: Conversation,
    event: InboundMessageEvent,
  ): Promise<PaymentVerificationRecord> {
    const { whatsapp, ocr } = this.deps;
    if (!event.mediaId) {
      throw new PaymentError("bad_request", 400, "Screenshot message carries no media id");
    }
    const media = await whatsapp.downloadMedia(event.mediaId);
    const reading = await ocr.readPaymentScreenshot(media.buffer, media.mimeType);
    return this.recordVerification(conversation, event, reading);
  }

  /**
   * Matching + record creation for an already-OCR-read screenshot. Split
   * from processScreenshot so the assistant can OCR an image once, decide
   * whether it is a payment at all, and only then land here.
   */
  async recordVerification(
    conversation: Conversation,
    event: InboundMessageEvent,
    reading: PaymentScreenshotReading,
  ): Promise<PaymentVerificationRecord> {
    const { repos, orders, config } = this.deps;

    const windowMinutes = config.ai.paymentFreshnessMinutes;
    const tolerance = config.ai.amountTolerance;
    const now = Date.now();
    const detectedAmount =
      reading.amount !== undefined && Number.isFinite(reading.amount) && reading.amount > 0
        ? reading.amount
        : undefined;
    const detectedCurrency = normalizeCurrency(reading.currency);
    let fresh = false;
    let parsedTxMs: number | undefined;
    let parsedTxIso: string | undefined;
    let ageNote = "No transaction time could be read from the screenshot.";
    if (reading.transactionTime) {
      const tx = Date.parse(reading.transactionTime);
      if (Number.isFinite(tx)) {
        parsedTxMs = tx;
        parsedTxIso = new Date(tx).toISOString();
        const ageMs = now - tx;
        fresh = ageMs >= -FUTURE_SKEW_MS && ageMs <= windowMinutes * 60 * 1000;
        ageNote = fresh
          ? `Transaction time is within the ${windowMinutes} minute freshness window.`
          : `Transaction time is outside the ${windowMinutes} minute freshness window.`;
      } else {
        ageNote = `The transaction time read from the screenshot ("${reading.transactionTime.slice(0, 64)}") could not be parsed.`;
      }
    }

    const unpaidOrders = (await repos.orders.list({ waId: conversation.waId })).filter(
      (o) => o.paymentStatus === "unpaid" && o.status !== "cancelled",
    );
    let matchedOrder = undefined as (typeof unpaidOrders)[number] | undefined;
    let bestDiff = Number.POSITIVE_INFINITY;
    let tiedOrders: Array<(typeof unpaidOrders)[number]> = [];
    let currencyConflictOrder = undefined as (typeof unpaidOrders)[number] | undefined;
    if (detectedAmount !== undefined) {
      const roundedDetected = roundMoney(detectedAmount);
      for (const order of unpaidOrders) {
        const diff = roundMoney(Math.abs(roundMoney(order.total) - roundedDetected));
        if (diff <= tolerance) {
          if (!currenciesCompatible(detectedCurrency, normalizeCurrency(order.currency))) {
            currencyConflictOrder ??= order;
            continue;
          }
          if (diff < bestDiff) {
            bestDiff = diff;
            matchedOrder = order;
            tiedOrders = [order];
          } else if (diff === bestDiff) {
            tiedOrders.push(order);
          }
        }
      }
      if (tiedOrders.length > 1) {
        matchedOrder = undefined;
      }
    }

    const cart = await repos.carts.findByConversation(conversation.id);
    const cartTotal =
      cart && cart.items.length > 0
        ? roundMoney(cartTotals(cart).subtotal + orders.deliveryFeeFor(cartTotals(cart).subtotal))
        : undefined;
    const cartCurrency = cart ? normalizeCurrency(cart.currency) : "";

    // Check against ALL previously approved payment verifications for same-customer
    // and cross-customer/second-SIM duplicate or replay screenshots.
    const priorApproved = await repos.paymentVerifications.list({ status: "approved" });
    const refTrimmed = reading.reference?.trim();
    const refNorm = refTrimmed?.toLowerCase() ?? "";
    const senderNorm = reading.senderHint?.trim().toLowerCase() ?? "";
    const extractRecordedRef = (noteText: string): string => {
      const match = noteText.match(/(?:^|\s)Ref:\s*([^\n]+?)\.(?:\s|$)/i);
      return match ? match[1].trim().toLowerCase() : "";
    };
    const replayOf = priorApproved.find((prev) => {
      if (refNorm) {
        const prevRef = extractRecordedRef(prev.verdictNote);
        if (prevRef && prevRef === refNorm) {
          return true;
        }
      }
      if (
        detectedAmount !== undefined &&
        parsedTxMs !== undefined &&
        prev.amountDetected !== undefined &&
        prev.transactionTimeDetected
      ) {
        const prevTx = Date.parse(prev.transactionTimeDetected);
        const sameAmountAndTime =
          Number.isFinite(prevTx) &&
          prevTx === parsedTxMs &&
          roundMoney(prev.amountDetected) === roundMoney(detectedAmount);
        if (sameAmountAndTime) {
          const prevSenderNorm = prev.senderHint?.trim().toLowerCase() ?? "";
          const sameCustomerOrSender =
            prev.waId === conversation.waId || (Boolean(senderNorm) && prevSenderNorm === senderNorm);
          if (sameCustomerOrSender) return true;
        }
      }
      return false;
    });

    const expectedAmount =
      matchedOrder?.total ?? tiedOrders[0]?.total ?? currencyConflictOrder?.total ?? unpaidOrders[0]?.total ?? cartTotal;

    let verdict: PaymentVerificationRecord["verdict"];
    const notes: string[] = [reading.note, ageNote];
    if (refTrimmed) notes.push(`Ref: ${refTrimmed}.`);
    if (detectedAmount === undefined || parsedTxMs === undefined) {
      verdict = "uncertain";
      notes.push(
        detectedAmount === undefined
          ? "No valid positive amount could be read, so nothing can be matched automatically."
          : !reading.transactionTime
            ? "No transaction time could be read, so freshness cannot be confirmed."
            : "Transaction time could not be parsed, so freshness cannot be confirmed.",
      );
    } else if (replayOf) {
      verdict = "uncertain";
      notes.push(
        `Possible duplicate payment screenshot: matches previously approved verification ${replayOf.id}. Owner must verify independently.`,
      );
    } else if (tiedOrders.length > 1) {
      verdict = "uncertain";
      notes.push(
        `Ambiguous match: multiple pending orders (${tiedOrders.map((o) => o.id).join(", ")}) match amount ${detectedAmount} equally closely. Owner must confirm which order this payment covers.`,
      );
    } else if (matchedOrder) {
      verdict = fresh ? "match" : "uncertain";
      notes.push(
        fresh
          ? `Amount matches pending order ${matchedOrder.id} (total ${matchedOrder.total}).`
          : `Amount matches pending order ${matchedOrder.id}, but the screenshot is not fresh.`,
      );
    } else if (currencyConflictOrder) {
      verdict = "no_match";
      notes.push(
        `Currency mismatch: screenshot shows ${detectedCurrency} ${detectedAmount}, but pending order ${currencyConflictOrder.id} is in ${currencyConflictOrder.currency}.`,
      );
    } else if (unpaidOrders.length > 0) {
      verdict = "no_match";
      notes.push(
        `Amount ${detectedAmount} does not match any pending order total (${unpaidOrders.map((o) => o.total).join(", ")}).`,
      );
    } else if (cartTotal !== undefined) {
      const currencyOk = currenciesCompatible(detectedCurrency, cartCurrency);
      const amountMatches = Math.abs(cartTotal - roundMoney(detectedAmount)) <= tolerance;
      if (!currencyOk) {
        verdict = "no_match";
        notes.push(
          `Standalone payment currency mismatch: screenshot shows ${detectedCurrency} ${detectedAmount}, but cart is in ${cart?.currency}.`,
        );
      } else {
        verdict = amountMatches ? (fresh ? "match" : "uncertain") : "no_match";
        notes.push(
          amountMatches
            ? `Standalone payment: amount matches the customer's cart total ${cartTotal}.`
            : `Standalone payment: amount ${detectedAmount} does not match the cart total ${cartTotal}.`,
        );
      }
    } else {
      verdict = "uncertain";
      notes.push("The customer has no pending order and no cart to match this payment against.");
    }

    const timestamp = new Date().toISOString();
    const record: PaymentVerificationRecord = {
      id: randomUUID(),
      conversationId: conversation.id,
      waId: conversation.waId,
      messageId: event.messageId,
      mediaId: event.mediaId ?? "",
      amountDetected: detectedAmount,
      transactionTimeDetected: parsedTxIso,
      senderHint: reading.senderHint,
      receiverHint: reading.receiverHint,
      fresh,
      expectedAmount,
      matchedOrderId: matchedOrder?.id,
      verdict,
      verdictNote: notes.join(" "),
      status: "awaiting_owner",
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const saved = await repos.paymentVerifications.save(record);
    this.deps.events?.broadcast({ type: "payment.created", payload: saved });
    this.deps.events?.broadcast({
      type: "owner.alert",
      payload: {
        kind: "payment_verification",
        conversationId: conversation.id,
        paymentId: saved.id,
        verdict: saved.verdict,
      },
    });
    await this.audit(
      "ai",
      "payment.verification_created",
      saved.id,
      `verdict=${saved.verdict} amount=${reading.amount ?? "unread"} fresh=${fresh}`,
    );
    return saved;
  }

  async listVerifications(filter?: {
    status?: PaymentVerificationRecord["status"];
    waId?: string;
  }): Promise<PaymentVerificationRecord[]> {
    return this.deps.repos.paymentVerifications.list(filter);
  }

  async getVerification(id: string): Promise<PaymentVerificationRecord | null> {
    return this.deps.repos.paymentVerifications.findById(id);
  }

  /**
   * Owner approval — the ONLY path that marks an order paid or creates one
   * from a verified payment. Throws PaymentError on invalid state.
   */
  async approve(id: string, note?: string): Promise<PaymentVerificationRecord> {
    return this.decisionLock.run(`payment:${id}`, () => this.approveLocked(id, note));
  }

  private async approveLocked(id: string, note?: string): Promise<PaymentVerificationRecord> {
    const { repos, orders } = this.deps;
    const record = await repos.paymentVerifications.findById(id);
    if (!record) throw new PaymentError("not_found", 404, "Payment verification not found");
    if (record.status !== "awaiting_owner") {
      throw new PaymentError("already_decided", 409, `This verification is already ${record.status}`);
    }

    let createdOrderId: string | undefined;
    if (record.matchedOrderId) {
      await orders.markPaid(record.matchedOrderId, `Payment verification ${record.id} approved`);
      // The owner has verified the money, so the order is confirmed too (and so
      // reaches the store's admin panel, with its payment).
      await orders.confirmAfterPayment(record.matchedOrderId);
    } else {
      const cart = await repos.carts.findByConversation(record.conversationId);
      if (!cart || cart.items.length === 0) {
        throw new PaymentError(
          "no_items",
          422,
          "No cart items are known for this customer, so an order cannot be created from this payment. Ask the customer what they bought, create the order manually, then approve again.",
        );
      }
      const conversation = await repos.conversations.findById(record.conversationId);
      const order = await orders.createOrder({
        waId: record.waId,
        conversationId: record.conversationId,
        customerName: conversation?.displayName ?? "WhatsApp customer",
        items: cart.items.map((i) => ({
          productId: i.productId,
          variantSku: i.variantSku,
          quantity: i.quantity,
        })),
        source: "api",
      });
      await orders.markPaid(order.id, `Payment verification ${record.id} approved`);
      await orders.confirmAfterPayment(order.id);
      createdOrderId = order.id;
      await repos.carts.save({ ...cart, items: [], currency: "", updatedAt: new Date().toISOString() });
    }

    const decided: PaymentVerificationRecord = {
      ...record,
      status: "approved",
      createdOrderId: createdOrderId ?? record.createdOrderId,
      decisionNote: note,
      decidedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const saved = await repos.paymentVerifications.save(decided);
    this.deps.events?.broadcast({ type: "payment.updated", payload: saved });
    await this.audit(
      "owner",
      "payment.approved",
      saved.id,
      createdOrderId
        ? `Standalone payment approved; order ${createdOrderId} created and marked paid.`
        : `Payment approved; order ${record.matchedOrderId} marked paid.`,
    );
    return saved;
  }

  /** Owner rejection: records the decision and drafts a polite reply. */
  async reject(id: string, note?: string): Promise<PaymentVerificationRecord> {
    return this.decisionLock.run(`payment:${id}`, () => this.rejectLocked(id, note));
  }

  private async rejectLocked(id: string, note?: string): Promise<PaymentVerificationRecord> {
    const { repos } = this.deps;
    const record = await repos.paymentVerifications.findById(id);
    if (!record) throw new PaymentError("not_found", 404, "Payment verification not found");
    if (record.status !== "awaiting_owner") {
      throw new PaymentError("already_decided", 409, `This verification is already ${record.status}`);
    }
    const decided: PaymentVerificationRecord = {
      ...record,
      status: "rejected",
      decisionNote: note,
      decidedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const saved = await repos.paymentVerifications.save(decided);
    this.deps.events?.broadcast({ type: "payment.updated", payload: saved });
    await this.audit("owner", "payment.rejected", saved.id, note ?? "Rejected without a note.");

    // A polite customer message is DRAFTED (never sent directly): the owner
    // approves it in the inbox like any other draft.
    const timestamp = new Date().toISOString();
    const draft: AiDraft = {
      id: randomUUID(),
      conversationId: record.conversationId,
      waId: record.waId,
      kind: "payment_note",
      text: "Assalam o Alaikum, payment screenshot bhejne ka shukriya. Hum isay abhi verify nahi kar sake. Barah-e-meherbani aisa screenshot dobara yahan bhejein jis mein mukammal transaction, amount aur waqt saaf nazar aaye. Hum fauran check kar lein ge.",
      groundingFlags: [],
      status: "pending",
      edited: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const savedDraft = await repos.drafts.save(draft);
    this.deps.events?.broadcast({ type: "draft.created", payload: savedDraft });
    await this.auditDraft(savedDraft.id, "Payment rejection message drafted for owner approval.");
    return saved;
  }

  private async auditDraft(draftId: string, detail: string): Promise<void> {
    try {
      await this.deps.repos.aiAudit.add({
        id: randomUUID(),
        at: new Date().toISOString(),
        actor: "ai",
        action: "draft.created",
        entityType: "draft",
        entityId: draftId,
        detail,
      });
    } catch (err) {
      console.error("[ai] audit write failed", err);
    }
  }
}
