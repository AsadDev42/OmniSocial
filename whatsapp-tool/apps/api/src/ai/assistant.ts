// AI customer assistant (Phase 4).
//
// Pipelines, all wired through the inbox webhook hook in app.ts:
//   text message  -> grounded answer (products / FAQ / own orders / cart)
//   voice note    -> STT -> grounded answer -> TTS ogg/opus voice reply
//   photo         -> payment screenshot? (pending order or OCR fields)
//                    -> payment verification queue (payments.service.ts)
//                    otherwise -> vision product match against the catalogue
//
// Grounding discipline (build plan hard rule): the assistant answers ONLY
// from tool data. Retrieval + the hallucination firewall live in
// grounding.ts; a reply whose amounts are not in the retrieved context is
// flagged and can never be auto-sent.
//
// Draft mode first: replies are stored as drafts for owner approval. A
// per-conversation auto-send toggle exists but ships OFF, and the global
// draft-mode setting (default ON) overrides it. When the data cannot
// answer, the conversation is handed to the owner instead of guessing.

import { randomUUID } from "node:crypto";
import { writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type {
  AiDraft,
  AiDraftKind,
  AiStatus,
  Conversation,
  KnowledgeEntry,
  WsEvent,
} from "@wat/shared";
import type { AppConfig } from "../config/env";
import type { Repositories } from "../db/repositories";
import type { InboxService } from "../inbox/inbox.service";
import type { InboundMessageEvent, WhatsAppAdapter } from "../whatsapp/whatsapp.adapter";
import { cartTotals } from "../store/cart.service";
import { formatMoney } from "../store/money";
import type { OrdersService } from "../store/orders.service";
import {
  HANDOVER_TOKEN,
  type AiProviders,
  type PaymentScreenshotReading,
  type VisionProductMatch,
} from "./providers";
import {
  buildChatMessages,
  buildContextText,
  retrieveContext,
  validateGrounding,
  type AssistantContext,
} from "./grounding";
import type { PaymentsService } from "./payments.service";
import { KeyedLock } from "../lib/keyed-lock";

export class AiError extends Error {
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

export interface AssistantDeps {
  repos: Repositories;
  whatsapp: WhatsAppAdapter;
  inbox: InboxService;
  providers: AiProviders;
  orders: OrdersService;
  config: AppConfig;
  events?: EventBroadcaster;
  payments: PaymentsService;
}

const DRAFT_MODE_KEY = "draft_mode";
const AUTO_REPLY_ALL_KEY = "auto_reply_all";
const autoSendKey = (conversationId: string): string => `autosend:${conversationId}`;
/** Vision matches at or above this confidence are answered directly. */
export const PHOTO_MATCH_THRESHOLD = 0.6;

export class AssistantService {
  /** Serialises approve/reject per draft id (double-click race guard). */
  private readonly decisionLock = new KeyedLock();
  private knowledgeSeedAttempted = false;

  constructor(private readonly deps: AssistantDeps) {}

  // ---- settings -------------------------------------------------------------

  async getDraftMode(): Promise<boolean> {
    const value = await this.deps.repos.aiSettings.get(DRAFT_MODE_KEY);
    // Draft mode ships ON: nothing auto-sends until the owner turns it off.
    return value === null ? true : value === "true";
  }

  async setDraftMode(on: boolean): Promise<void> {
    await this.deps.repos.aiSettings.set(DRAFT_MODE_KEY, on ? "true" : "false");
    await this.audit("owner", "settings.draft_mode", "conversation", "", `draft_mode=${on}`);
  }

  /**
   * Global "reply in every chat" switch (ships OFF). With draft mode OFF it lets
   * the assistant send its own replies in all conversations, not only those
   * whose auto-send toggle the owner enabled one by one.
   */
  async getAutoReplyAll(): Promise<boolean> {
    return (await this.deps.repos.aiSettings.get(AUTO_REPLY_ALL_KEY)) === "true";
  }

  async setAutoReplyAll(on: boolean): Promise<void> {
    await this.deps.repos.aiSettings.set(AUTO_REPLY_ALL_KEY, on ? "true" : "false");
    await this.audit("owner", "settings.auto_reply_all", "conversation", "", `auto_reply_all=${on}`);
  }

  async getAutoSend(conversationId: string): Promise<boolean> {
    const value = await this.deps.repos.aiSettings.get(autoSendKey(conversationId));
    // Per-conversation auto-send ships OFF.
    return value === "true";
  }

  async setAutoSend(conversationId: string, on: boolean): Promise<void> {
    await this.deps.repos.aiSettings.set(autoSendKey(conversationId), on ? "true" : "false");
    await this.audit("owner", "settings.autosend", "conversation", conversationId, `autosend=${on}`);
  }

  async status(): Promise<AiStatus> {
    const { repos, providers, config } = this.deps;
    const [draftMode, pendingDrafts, awaitingPayments] = await Promise.all([
      this.getDraftMode(),
      repos.drafts.list({ status: "pending" }),
      repos.paymentVerifications.list({ status: "awaiting_owner" }),
    ]);
    return {
      providers: {
        chat: providers.chat.kind,
        speechToText: providers.stt.kind,
        textToSpeech: providers.tts.kind,
        vision: providers.vision.kind,
        ocr: providers.ocr.kind,
      },
      draftMode,
      paymentFreshnessMinutes: config.ai.paymentFreshnessMinutes,
      amountTolerance: config.ai.amountTolerance,
      pendingDrafts: pendingDrafts.length,
      awaitingPayments: awaitingPayments.length,
    };
  }

  // ---- knowledge base ---------------------------------------------------------

  async listKnowledge(): Promise<KnowledgeEntry[]> {
    await this.ensureKnowledge();
    return this.deps.repos.knowledge.list();
  }

  async createKnowledge(input: {
    title: string;
    content: string;
    tags?: string[];
    active?: boolean;
  }): Promise<KnowledgeEntry> {
    if (!input.title.trim() || !input.content.trim()) {
      throw new AiError("bad_request", 400, "A knowledge entry needs a title and content");
    }
    const now = new Date().toISOString();
    const entry: KnowledgeEntry = {
      id: randomUUID(),
      title: input.title.trim(),
      content: input.content.trim(),
      tags: (input.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean),
      active: input.active ?? true,
      createdAt: now,
      updatedAt: now,
    };
    const saved = await this.deps.repos.knowledge.save(entry);
    await this.audit("owner", "knowledge.created", "knowledge", saved.id, saved.title);
    return saved;
  }

  async updateKnowledge(
    id: string,
    patch: Partial<Pick<KnowledgeEntry, "title" | "content" | "tags" | "active">>,
  ): Promise<KnowledgeEntry> {
    const existing = await this.deps.repos.knowledge.findById(id);
    if (!existing) throw new AiError("not_found", 404, "Knowledge entry not found");
    const updated: KnowledgeEntry = {
      ...existing,
      ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
      ...(patch.content !== undefined ? { content: patch.content.trim() } : {}),
      ...(patch.tags !== undefined
        ? { tags: patch.tags.map((t) => t.trim().toLowerCase()).filter(Boolean) }
        : {}),
      ...(patch.active !== undefined ? { active: patch.active } : {}),
      updatedAt: new Date().toISOString(),
    };
    const saved = await this.deps.repos.knowledge.save(updated);
    await this.audit("owner", "knowledge.updated", "knowledge", saved.id, saved.title);
    return saved;
  }

  async deleteKnowledge(id: string): Promise<void> {
    const deleted = await this.deps.repos.knowledge.delete(id);
    if (!deleted) throw new AiError("not_found", 404, "Knowledge entry not found");
    await this.audit("owner", "knowledge.deleted", "knowledge", id, "");
  }

  /**
   * Seeds a small set of owner-editable default FAQs on first use. Amounts
   * come from config (delivery fee rule), never from invented store data;
   * the owner replaces these texts with the real store policies.
   */
  private async ensureKnowledge(): Promise<void> {
    if (this.knowledgeSeedAttempted) return;
    this.knowledgeSeedAttempted = true;
    const { repos, config } = this.deps;
    if ((await repos.knowledge.list()).length > 0) return;
    const now = new Date().toISOString();
    const fee = config.store.deliveryFee;
    const freeAbove = config.store.freeDeliveryAbove;
    const seeds: Array<Omit<KnowledgeEntry, "id" | "createdAt" | "updatedAt">> = [
      {
        title: "Delivery",
        tags: ["delivery", "shipping", "deliver", "ship"],
        content: `Delivery takes 2 to 4 working days in major cities and 3 to 5 working days in other areas. The delivery fee is ${fee}, and delivery is free on orders of ${freeAbove} or more.`,
        active: true,
      },
      {
        title: "Exchange and returns",
        tags: ["exchange", "return", "refund", "change"],
        content:
          "Unused items with their tags attached can be exchanged within 7 days of delivery. Message us here on WhatsApp to start an exchange and we will guide you through it.",
        active: true,
      },
      {
        title: "How to pay",
        tags: ["pay", "payment", "bank", "transfer", "cod"],
        content:
          "You can pay by bank transfer. After paying, send the payment screenshot here on WhatsApp and we will verify it before dispatch. If you need another payment option, ask us here and we will confirm what is possible for your order.",
        active: true,
      },
      {
        title: "How to order",
        tags: ["order", "buy", "shop", "purchase"],
        content:
          "Type SHOP to browse the catalogue, pick a product, add it to your cart and check out. We confirm every order here on WhatsApp.",
        active: true,
      },
    ];
    for (const seed of seeds) {
      await repos.knowledge.save({ ...seed, id: randomUUID(), createdAt: now, updatedAt: now });
    }
  }

  // ---- inbound pipelines ------------------------------------------------------

  /** Text question -> grounded draft (or auto-send when fully enabled). */
  async handleTextMessage(conversation: Conversation, event: InboundMessageEvent): Promise<void> {
    await this.answerQuestion(conversation, event.body, {
      kind: "text_reply",
      inReplyToMessageId: event.messageId,
    });
  }

  /** Voice note -> transcript -> grounded answer -> voice draft/reply. */
  async handleAudioMessage(conversation: Conversation, event: InboundMessageEvent): Promise<void> {
    if (!event.mediaId) {
      await this.handover(conversation, "A voice note arrived without media to transcribe.");
      return;
    }
    let transcript: string;
    try {
      const media = await this.deps.whatsapp.downloadMedia(event.mediaId);
      const result = await this.deps.providers.stt.transcribe(media.buffer, media.mimeType);
      transcript = result.text.trim();
    } catch (err) {
      await this.audit(
        "ai",
        "voice.transcription_failed",
        "conversation",
        conversation.id,
        err instanceof Error ? err.message : String(err),
      );
      await this.handover(conversation, "A voice note could not be transcribed; please listen to it directly.");
      return;
    }
    if (!transcript) {
      await this.handover(conversation, "A voice note transcribed to empty text.");
      return;
    }
    await this.audit("ai", "voice.transcribed", "conversation", conversation.id, transcript);
    await this.answerQuestion(conversation, transcript, {
      kind: "voice_reply",
      inReplyToMessageId: event.messageId,
      transcript,
    });
  }

  /**
   * Photo -> payment verification when the conversation is awaiting a
   * payment or the OCR finds transaction fields; otherwise product match.
   */
  async handleImageMessage(conversation: Conversation, event: InboundMessageEvent): Promise<void> {
    if (!event.mediaId) return;
    let media: { buffer: Buffer; mimeType: string };
    try {
      media = await this.deps.whatsapp.downloadMedia(event.mediaId);
    } catch (err) {
      await this.handover(
        conversation,
        `A photo could not be downloaded for processing: ${err instanceof Error ? err.message : String(err)}`,
      );
      return;
    }

    let reading: PaymentScreenshotReading | undefined;
    try {
      reading = await this.deps.providers.ocr.readPaymentScreenshot(media.buffer, media.mimeType);
    } catch {
      reading = undefined; // OCR failure must not block the product-match path.
    }
    const unpaid = (await this.deps.repos.orders.list({ waId: conversation.waId })).filter(
      (o) => o.paymentStatus === "unpaid" && o.status !== "cancelled",
    );
    const looksLikePayment =
      unpaid.length > 0 || reading?.amount !== undefined || reading?.transactionTime !== undefined;
    if (looksLikePayment && reading) {
      await this.deps.payments.recordVerification(conversation, event, reading);
      return;
    }
    if (looksLikePayment && !reading) {
      await this.handover(conversation, "A likely payment screenshot could not be read; please review it directly.");
      return;
    }
    await this.answerPhoto(conversation, event, media.buffer, media.mimeType);
  }

  /** Vision product match -> draft about the matched product (or a question). */
  private async answerPhoto(
    conversation: Conversation,
    event: InboundMessageEvent,
    image: Buffer,
    mimeType: string,
  ): Promise<void> {
    const products = await this.deps.repos.products.list({ activeOnly: true });
    let matches: VisionProductMatch[] = [];
    let description = "";
    try {
      const result = await this.deps.providers.vision.matchProducts(
        image,
        mimeType,
        products.map((p) => ({
          productId: p.id,
          name: p.name,
          description: p.description,
          category: p.category,
        })),
      );
      matches = result.matches;
      description = result.description;
    } catch (err) {
      await this.handover(
        conversation,
        `A product photo could not be analysed: ${err instanceof Error ? err.message : String(err)}`,
      );
      return;
    }
    await this.audit(
      "ai",
      "photo.matched",
      "conversation",
      conversation.id,
      `${description} matches=${matches.map((m) => `${m.productId}:${m.confidence}`).join(",") || "none"}`,
    );

    const top = matches[0];
    const product = top ? products.find((p) => p.id === top.productId) : undefined;
    if (top && product && top.confidence >= PHOTO_MATCH_THRESHOLD) {
      const variants =
        product.variants.length > 0
          ? ` Options: ${product.variants.map((v) => v.label).join(", ")}.`
          : "";
      const text = product.inStock
        ? `Yeh hamara ${product.name} lagta hai. Is ki qeemat ${formatMoney(product.price, product.currency)} hai.${variants} Order karne ke liye SHOP likhein, ya is ke baare mein kuch bhi poochein.`
        : `Yeh hamara ${product.name} (${formatMoney(product.price, product.currency)}) lagta hai, lekin abhi stock mein nahi hai. Available items dekhne ke liye SHOP likhein.`;
      const contextText = buildContextText({
        products: [product],
        knowledge: [],
        orders: [],
        cart: null,
        cartTotals: null,
      });
      await this.createDraft(conversation, {
        kind: "photo_match",
        text,
        inReplyToMessageId: event.messageId,
        groundingFlags: validateGrounding(text, contextText),
      });
      return;
    }

    // Low confidence: ask, naming the best candidates we have.
    const candidateIds = matches.length > 0 ? matches.map((m) => m.productId) : products.slice(0, 3).map((p) => p.id);
    const names = candidateIds
      .map((id) => products.find((p) => p.id === id)?.name)
      .filter((n): n is string => Boolean(n))
      .slice(0, 3);
    const text =
      names.length > 0
        ? `Photo bhejne ka shukriya. Main ise saaf pehchan nahi saki, kya yeh in mein se koi hai? ${names.join(", ")}? Ya message mein product bata dein, hum check kar lein ge.`
        : "Photo bhejne ka shukriya. Main ise saaf pehchan nahi saki. Barah-e-meherbani message mein product ke baare mein bata dein, hum check kar lein ge.";
    await this.createDraft(conversation, {
      kind: "photo_match",
      text,
      inReplyToMessageId: event.messageId,
      groundingFlags: [],
    });
  }

  // ---- answering core ---------------------------------------------------------

  private async buildContext(conversation: Conversation, question: string): Promise<AssistantContext> {
    const { repos, orders } = this.deps;
    const [products, knowledge, customerOrders, cart] = await Promise.all([
      repos.products.list({ activeOnly: true }),
      repos.knowledge.list({ activeOnly: true }),
      repos.orders.list({ waId: conversation.waId }),
      repos.carts.findByConversation(conversation.id),
    ]);
    let cartTotalsForContext = null;
    if (cart && cart.items.length > 0) {
      const totals = cartTotals(cart);
      const deliveryFee = orders.deliveryFeeFor(totals.subtotal);
      cartTotalsForContext = {
        subtotal: totals.subtotal,
        deliveryFee,
        total: totals.subtotal + deliveryFee,
        currency: totals.currency,
      };
    }
    return retrieveContext({
      question,
      products,
      knowledge,
      orders: customerOrders,
      cart,
      cartTotals: cartTotalsForContext,
    });
  }

  private async answerQuestion(
    conversation: Conversation,
    question: string,
    opts: { kind: AiDraftKind; inReplyToMessageId?: string; transcript?: string },
  ): Promise<AiDraft | null> {
    await this.ensureKnowledge();
    const context = await this.buildContext(conversation, question);
    let raw: string;
    try {
      raw = await this.deps.providers.chat.complete(buildChatMessages(question, context.contextText));
    } catch (err) {
      await this.audit(
        "ai",
        "chat.failed",
        "conversation",
        conversation.id,
        err instanceof Error ? err.message : String(err),
      );
      await this.handover(conversation, "The assistant provider failed; this chat needs a human reply.");
      return null;
    }
    const reply = raw.trim();
    if (!reply || reply === HANDOVER_TOKEN) {
      await this.audit("ai", "handover", "conversation", conversation.id, `Unanswerable question: ${question}`);
      await this.handover(conversation, "The assistant could not answer this from store data.");
      return null;
    }
    const flags = validateGrounding(reply, context.contextText);
    const draft = await this.createDraft(conversation, {
      kind: opts.kind,
      text: reply,
      transcript: opts.transcript,
      inReplyToMessageId: opts.inReplyToMessageId,
      groundingFlags: flags,
    });
    if (flags.length > 0) {
      await this.audit("ai", "draft.flagged", "draft", draft.id, flags.join(", "));
      await this.alertOwner(conversation, "draft_flagged", `A drafted reply was flagged: ${flags.join(", ")}`);
    }
    return draft;
  }

  /** Stores a draft, broadcasts it, and auto-sends when fully enabled. */
  private async createDraft(
    conversation: Conversation,
    input: {
      kind: AiDraftKind;
      text: string;
      transcript?: string;
      inReplyToMessageId?: string;
      groundingFlags: string[];
    },
  ): Promise<AiDraft> {
    const now = new Date().toISOString();
    const draft: AiDraft = {
      id: randomUUID(),
      conversationId: conversation.id,
      waId: conversation.waId,
      inReplyToMessageId: input.inReplyToMessageId,
      kind: input.kind,
      text: input.text,
      transcript: input.transcript,
      groundingFlags: input.groundingFlags,
      status: "pending",
      edited: false,
      createdAt: now,
      updatedAt: now,
    };
    const saved = await this.deps.repos.drafts.save(draft);
    this.deps.events?.broadcast({ type: "draft.created", payload: saved });
    await this.audit("ai", "draft.created", "draft", saved.id, `${saved.kind} for conversation ${conversation.id}`);
    await this.maybeAutoSend(saved);
    return (await this.deps.repos.drafts.findById(saved.id)) ?? saved;
  }

  /**
   * Auto-send is possible only when ALL of these hold: draft mode is off, the
   * conversation is covered (its own auto-send toggle, or the global "reply in
   * every chat" switch), and the draft is unflagged by the grounding check.
   */
  private async maybeAutoSend(draft: AiDraft): Promise<void> {
    if (draft.groundingFlags.length > 0) return;
    if (await this.getDraftMode()) return;
    const covered = (await this.getAutoSend(draft.conversationId)) || (await this.getAutoReplyAll());
    if (!covered) return;
    // Re-read fresh conversation state: an owner may have enabled human takeover
    // while STT/LLM generation was in flight. Never auto-send or unmute a muted chat.
    const latestConv = await this.deps.repos.conversations.findById(draft.conversationId);
    if (!latestConv || latestConv.botMuted) return;
    try {
      await this.deliverDraft(draft, { isAutoSend: true });
    } catch (err) {
      // Voice synthesis is the fragile step: degrade to a pending text draft
      // (the spec's failure rule) instead of losing the reply entirely.
      if (draft.kind === "voice_reply") {
        const degraded: AiDraft = {
          ...draft,
          kind: "text_reply",
          updatedAt: new Date().toISOString(),
        };
        await this.deps.repos.drafts.save(degraded);
        this.deps.events?.broadcast({ type: "draft.updated", payload: degraded });
        await this.audit(
          "ai",
          "voice.send_failed_degraded_to_text_draft",
          "draft",
          draft.id,
          err instanceof Error ? err.message : String(err),
        );
        return;
      }
      await this.audit(
        "ai",
        "draft.autosend_failed",
        "draft",
        draft.id,
        err instanceof Error ? err.message : String(err),
      );
    }
  }

  /** Performs the actual send for a draft and marks it sent. */
  private async deliverDraft(draft: AiDraft, options?: { isAutoSend?: boolean }): Promise<AiDraft> {
    let sentMessageId: string | undefined;
    if (draft.kind === "voice_reply") {
      sentMessageId = await this.sendVoiceReply(draft, options);
    } else {
      if (options?.isAutoSend) {
        const fresh = await this.deps.repos.conversations.findById(draft.conversationId);
        if (!fresh || fresh.botMuted) return draft;
      }
      const message = await this.deps.inbox.sendMessage(draft.conversationId, draft.text, {
        preserveBotMuted: Boolean(options?.isAutoSend),
      });
      if (!message) throw new AiError("not_found", 404, "Conversation not found for this draft");
      sentMessageId = message.id;
    }
    const sent: AiDraft = {
      ...draft,
      status: "sent",
      sentMessageId,
      updatedAt: new Date().toISOString(),
    };
    const saved = await this.deps.repos.drafts.save(sent);
    this.deps.events?.broadcast({ type: "draft.updated", payload: saved });
    await this.audit("ai", "draft.sent", "draft", saved.id, `message=${sentMessageId}`);
    return saved;
  }

  /** TTS -> temp file -> adapter upload -> voice note send. */
  private async sendVoiceReply(draft: AiDraft, options?: { isAutoSend?: boolean }): Promise<string> {
    const { audio, mimeType } = await this.deps.providers.tts.synthesize(draft.text);
    if (options?.isAutoSend) {
      const fresh = await this.deps.repos.conversations.findById(draft.conversationId);
      if (!fresh || fresh.botMuted) {
        throw new AiError("conflict", 409, "Conversation muted for human takeover");
      }
    }
    const filePath = path.join(tmpdir(), `wat-tts-${randomUUID()}.ogg`);
    await writeFile(filePath, audio);
    try {
      const { mediaId } = await this.deps.whatsapp.uploadMedia(filePath, mimeType);
      const message = await this.deps.inbox.sendAudioMessage(draft.conversationId, mediaId);
      if (!message) throw new AiError("not_found", 404, "Conversation not found for this draft");
      return message.id;
    } finally {
      await unlink(filePath).catch(() => undefined);
    }
  }

  // ---- owner draft actions ------------------------------------------------------

  async listDrafts(filter?: { status?: AiDraft["status"]; conversationId?: string }): Promise<AiDraft[]> {
    return this.deps.repos.drafts.list(filter);
  }

  async approveDraft(id: string, editedText?: string): Promise<AiDraft> {
    return this.decisionLock.run(`draft:${id}`, () => this.approveDraftLocked(id, editedText));
  }

  private async approveDraftLocked(id: string, editedText?: string): Promise<AiDraft> {
    const draft = await this.deps.repos.drafts.findById(id);
    if (!draft) throw new AiError("not_found", 404, "Draft not found");
    if (draft.status !== "pending") {
      throw new AiError("already_decided", 409, `This draft is already ${draft.status}`);
    }
    let toSend = draft;
    if (editedText !== undefined && editedText.trim() !== "" && editedText.trim() !== draft.text) {
      // The owner is the authority on their own edit; the firewall re-runs across
      // all draft kinds (text, voice, photo) so the flags on record always reflect
      // the text that actually goes out.
      await this.ensureKnowledge();
      let originalQuestion = draft.transcript ?? "";
      if (!originalQuestion && draft.inReplyToMessageId) {
        const inbound = await this.deps.repos.messages.findById(draft.inReplyToMessageId);
        if (inbound?.body) originalQuestion = inbound.body;
      }
      const query = [originalQuestion, editedText.trim()].filter(Boolean).join(" ");
      const context = await this.buildContext(
        { id: draft.conversationId, waId: draft.waId } as Conversation,
        query,
      );
      toSend = {
        ...draft,
        text: editedText.trim(),
        edited: true,
        groundingFlags: validateGrounding(editedText.trim(), context.contextText),
        updatedAt: new Date().toISOString(),
      };
      await this.deps.repos.drafts.save(toSend);
      await this.audit("owner", "draft.edited", "draft", draft.id, "Owner edited the draft before approving.");
    }
    try {
      const sent = await this.deliverDraft(toSend);
      await this.audit("owner", "draft.approved", "draft", draft.id, `Sent as message ${sent.sentMessageId ?? ""}`);
      return sent;
    } catch (err) {
      if (toSend.kind === "voice_reply") {
        // Owner-approved voice reply whose synthesis failed: send the text
        // instead of failing the approval, and keep the audit trail honest.
        await this.audit(
          "ai",
          "voice.send_failed_fallback_text",
          "draft",
          draft.id,
          err instanceof Error ? err.message : String(err),
        );
        const message = await this.deps.inbox.sendMessage(toSend.conversationId, toSend.text);
        if (!message) throw new AiError("not_found", 404, "Conversation not found for this draft");
        const sent: AiDraft = {
          ...toSend,
          status: "sent",
          sentMessageId: message.id,
          updatedAt: new Date().toISOString(),
        };
        const saved = await this.deps.repos.drafts.save(sent);
        this.deps.events?.broadcast({ type: "draft.updated", payload: saved });
        return saved;
      }
      throw err;
    }
  }

  async rejectDraft(id: string): Promise<AiDraft> {
    return this.decisionLock.run(`draft:${id}`, () => this.rejectDraftLocked(id));
  }

  private async rejectDraftLocked(id: string): Promise<AiDraft> {
    const draft = await this.deps.repos.drafts.findById(id);
    if (!draft) throw new AiError("not_found", 404, "Draft not found");
    if (draft.status !== "pending") {
      throw new AiError("already_decided", 409, `This draft is already ${draft.status}`);
    }
    const rejected: AiDraft = { ...draft, status: "rejected", updatedAt: new Date().toISOString() };
    const saved = await this.deps.repos.drafts.save(rejected);
    this.deps.events?.broadcast({ type: "draft.updated", payload: saved });
    await this.audit("owner", "draft.rejected", "draft", draft.id, "");
    return saved;
  }

  // ---- handover + helpers -------------------------------------------------------

  private async handover(conversation: Conversation, reason: string): Promise<void> {
    const updated = await this.deps.repos.conversations.update(conversation.id, {
      state: "handed_to_owner",
      // Hard stop (Phase 5): the flag is what the inbound pipeline checks;
      // the state alone never stopped later messages from being answered.
      botMuted: true,
    });
    if (updated) this.deps.events?.broadcast({ type: "conversation.updated", payload: updated });
    await this.alertOwner(conversation, "ai_handover", reason);
  }

  private async alertOwner(conversation: Conversation, kind: string, reason: string): Promise<void> {
    this.deps.events?.broadcast({
      type: "owner.alert",
      payload: { kind, conversationId: conversation.id, reason },
    });
  }

  private async audit(
    actor: "ai" | "owner" | "system",
    action: string,
    entityType: "draft" | "payment" | "conversation" | "knowledge",
    entityId: string,
    detail: string,
  ): Promise<void> {
    try {
      await this.deps.repos.aiAudit.add({
        id: randomUUID(),
        at: new Date().toISOString(),
        actor,
        action,
        entityType,
        entityId,
        detail,
      });
    } catch (err) {
      console.error("[ai] audit write failed", err);
    }
  }
}
