// Inbox service: the message pipeline behind the webhook and the dashboard.
// Inbound: webhook event -> contact + conversation upsert -> message stored
// (deduplicated by engine id) -> unread count -> WebSocket broadcast.
// Outbound: owner reply -> adapter send -> stored with the engine id ->
// status webhooks move it sent -> delivered -> read.

import { randomBytes } from "node:crypto";
import type { Conversation, MessageStatus, WhatsAppMessage, WsEvent } from "@wat/shared";
import { HttpError } from "../lib/http-error";
import { KeyedLock } from "../lib/keyed-lock";
import type { Repositories } from "../db/repositories";
import type {
  InboundMessageEvent,
  InboundStatusEvent,
  WhatsAppAdapter,
} from "../whatsapp/whatsapp.adapter";

export interface EventBroadcaster {
  broadcast(event: WsEvent): void;
}

const STATUS_RANK: Partial<Record<MessageStatus, number>> = {
  queued: 0,
  sent: 1,
  delivered: 2,
  read: 3,
};

export class InboxService {
  private inboundHook?: (event: InboundMessageEvent, conversation: Conversation) => Promise<void>;
  private readonly inboundHookLock = new KeyedLock();
  private readonly pendingHooks = new Set<Promise<void>>();

  constructor(
    private readonly repos: Repositories,
    private readonly whatsapp: WhatsAppAdapter,
    private readonly events: EventBroadcaster,
  ) {}

  /** Number of deferred inbound automation hooks still running in the background. */
  get pendingHookCount(): number {
    return this.pendingHooks.size;
  }

  /**
   * Waits for all deferred inbound hooks to settle (used by graceful shutdown
   * and tests). Returns true when fully drained before timeoutMs.
   */
  async drainPendingHooks(timeoutMs = 10_000): Promise<boolean> {
    const deadline = Date.now() + Math.max(0, timeoutMs);
    while (this.pendingHooks.size > 0) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) return false;
      const batch = [...this.pendingHooks];
      let timer: ReturnType<typeof setTimeout> | undefined;
      const finished = await Promise.race([
        Promise.allSettled(batch).then(() => true),
        new Promise<boolean>((resolve) => {
          timer = setTimeout(() => resolve(false), remaining);
          timer.unref?.();
        }),
      ]);
      if (timer) clearTimeout(timer);
      if (!finished) return false;
    }
    return true;
  }

  private async runInboundHook(event: InboundMessageEvent, conversation: Conversation, recheckMute: boolean): Promise<void> {
    if (!this.inboundHook) return;
    try {
      let target = conversation;
      if (recheckMute) {
        const latest = await this.repos.conversations.findById(conversation.id);
        if (!latest || latest.botMuted) return;
        target = latest;
      }
      await this.inboundHook(event, target);
    } catch (err) {
      console.error("[inbox] inbound hook failed", err);
    }
  }

  /**
   * Registers the consumer run after a NEW inbound message has been stored
   * (the guided checkout flow). Hook errors are logged, never propagated:
   * a webhook retry would find the message already stored and skip the hook,
   * so failing the request could lose the flow's reply for good.
   */
  setInboundHook(hook: (event: InboundMessageEvent, conversation: Conversation) => Promise<void>): void {
    this.inboundHook = hook;
  }

  async handleInbound(event: InboundMessageEvent, options?: { deferHook?: boolean; storeOnly?: boolean }): Promise<void> {
    await this.repos.contacts.upsertByWaId(event.from, event.profileName);
    const conversation = await this.repos.conversations.upsertByWaId(event.from, event.profileName);

    const tsMs = Number.isFinite(event.timestamp) ? event.timestamp * 1000 : NaN;
    const safeIso = Number.isFinite(tsMs) && Math.abs(tsMs) <= 8.64e15
      ? new Date(tsMs).toISOString()
      : new Date().toISOString();
    const message: WhatsAppMessage = {
      id: event.messageId,
      conversationId: conversation.id,
      direction: "inbound",
      kind: event.kind,
      body: event.body,
      mediaId: event.mediaId,
      mimeType: event.mimeType,
      filename: event.filename,
      status: "received",
      timestamp: safeIso,
    };
    const { created } = await this.repos.messages.createIfAbsent(message);
    if (!created) {
      // Webhook retry of an already-stored message: no double count, no
      // duplicate broadcast.
      return;
    }

    const updated = await this.repos.conversations.update(conversation.id, {
      lastMessageAt: message.timestamp,
      unreadCount: conversation.unreadCount + 1,
      state: conversation.botMuted ? "handed_to_owner" : "awaiting_owner",
    });
    this.events.broadcast({ type: "message.created", payload: message });
    if (updated) this.events.broadcast({ type: "conversation.updated", payload: updated });

    // Human-takeover hard stop (Phase 5): while the owner holds this chat,
    // the message is stored and shown, but NO automation runs on it —
    // neither the checkout flow nor the AI assistant may answer.
    const current = updated ?? conversation;
    if (options?.storeOnly || current.botMuted || !this.inboundHook) {
      return;
    }

    if (options?.deferHook) {
      // Dispatch slow checkout/AI/media pipelines off the HTTP webhook path so
      // Meta receives a fast 200 ACK (<5s) while preserving per-conversation
      // ordering and re-checking human takeover before executing.
      const task = this.inboundHookLock
        .run(current.id, () => this.runInboundHook(event, current, true))
        .finally(() => {
          this.pendingHooks.delete(task);
        });
      this.pendingHooks.add(task);
      return;
    }

    await this.runInboundHook(event, current, false);
  }

  async handleStatus(event: InboundStatusEvent): Promise<void> {
    const existing = await this.repos.messages.findById(event.messageId);
    if (!existing) return; // Status for a message we never sent or stored.
    if (existing.status === "failed" || existing.status === "read") return;
    if (event.status !== "failed") {
      const current = STATUS_RANK[existing.status] ?? 0;
      const next = STATUS_RANK[event.status] ?? 0;
      if (next <= current) return; // Out-of-order or duplicate status.
    }
    const updated = await this.repos.messages.updateStatus(event.messageId, event.status);
    if (updated) this.events.broadcast({ type: "message.updated", payload: updated });
  }

  async listConversations(): Promise<Conversation[]> {
    return this.repos.conversations.list();
  }

  async getConversation(id: string): Promise<Conversation | null> {
    return this.repos.conversations.findById(id);
  }

  async listMessages(conversationId: string): Promise<WhatsAppMessage[] | null> {
    const conversation = await this.repos.conversations.findById(conversationId);
    if (!conversation) return null;
    return this.repos.messages.listByConversation(conversationId);
  }

  /** Active WhatsApp engine name ("stub" in dry-run/local safe mode, "cloud-api" when live). */
  get engineName(): string {
    return this.whatsapp.name;
  }

  private async persistOutboundMessage(message: WhatsAppMessage): Promise<WhatsAppMessage> {
    let result = await this.repos.messages.createIfAbsent(message);
    if (!result.created && this.whatsapp.name === "stub") {
      const unique: WhatsAppMessage = {
        ...message,
        id: `stub-msg-${randomBytes(4).toString("hex")}-${Date.now()}`,
      };
      result = await this.repos.messages.createIfAbsent(unique);
    }
    return result.message;
  }

  /** Sends an owner reply through the engine adapter and stores it. */
  async sendMessage(
    conversationId: string,
    body: string,
    options?: { preserveBotMuted?: boolean },
  ): Promise<WhatsAppMessage | null> {
    const conversation = await this.repos.conversations.findById(conversationId);
    if (!conversation) return null;
    const result = await this.whatsapp.sendText({ to: conversation.waId, body });
    const message: WhatsAppMessage = {
      id: result.messageId,
      conversationId: conversation.id,
      direction: "outbound",
      kind: "text",
      body,
      status: "sent",
      timestamp: new Date().toISOString(),
    };
    const stored = await this.persistOutboundMessage(message);
    const keepMuted = Boolean(options?.preserveBotMuted && conversation.botMuted);
    const updated = await this.repos.conversations.update(conversation.id, {
      lastMessageAt: message.timestamp,
      state: keepMuted ? "handed_to_owner" : "awaiting_customer",
      // An owner-side reply ends a takeover unless the caller explicitly preserves mute.
      ...(!keepMuted && conversation.botMuted ? { botMuted: false } : {}),
    });
    this.events.broadcast({ type: "message.created", payload: stored });
    if (updated) this.events.broadcast({ type: "conversation.updated", payload: updated });
    return stored;
  }

  /** Sends a template reply through the engine adapter and stores it in thread history. */
  async sendTemplateMessage(
    conversationId: string,
    input: {
      templateName: string;
      languageCode?: string;
      parameters?: string[];
      body?: string;
      preserveBotMuted?: boolean;
    },
  ): Promise<WhatsAppMessage | null> {
    const conversation = await this.repos.conversations.findById(conversationId);
    if (!conversation) return null;
    const result = await this.whatsapp.sendTemplate({
      to: conversation.waId,
      templateName: input.templateName,
      languageCode: input.languageCode ?? "en",
      parameters: input.parameters,
    });
    const storedBody = input.body?.trim() || `[template:${input.templateName}]`;
    const message: WhatsAppMessage = {
      id: result.messageId,
      conversationId: conversation.id,
      direction: "outbound",
      kind: "text",
      body: storedBody,
      status: "sent",
      timestamp: new Date().toISOString(),
    };
    const stored = await this.persistOutboundMessage(message);
    const keepMuted = Boolean(input.preserveBotMuted && conversation.botMuted);
    const updated = await this.repos.conversations.update(conversation.id, {
      lastMessageAt: message.timestamp,
      state: keepMuted ? "handed_to_owner" : "awaiting_customer",
      ...(!keepMuted && conversation.botMuted ? { botMuted: false } : {}),
    });
    this.events.broadcast({ type: "message.created", payload: stored });
    if (updated) this.events.broadcast({ type: "conversation.updated", payload: updated });
    return stored;
  }

  /**
   * Sends an already-uploaded audio file as a voice note (Phase 4 voice
   * replies: TTS output is uploaded through the adapter, then sent here)
   * and stores it in the thread like any other outbound message.
   */
  async sendAudioMessage(
    conversationId: string,
    mediaId: string,
    options?: { preserveBotMuted?: boolean },
  ): Promise<WhatsAppMessage | null> {
    const conversation = await this.repos.conversations.findById(conversationId);
    if (!conversation) return null;
    const result = await this.whatsapp.sendAudio({ to: conversation.waId, mediaId, voice: true });
    const message: WhatsAppMessage = {
      id: result.messageId,
      conversationId: conversation.id,
      direction: "outbound",
      kind: "audio",
      body: "",
      mediaId,
      mimeType: "audio/ogg; codecs=opus",
      status: "sent",
      timestamp: new Date().toISOString(),
    };
    const stored = await this.persistOutboundMessage(message);
    const keepMuted = Boolean(options?.preserveBotMuted && conversation.botMuted);
    const updated = await this.repos.conversations.update(conversation.id, {
      lastMessageAt: message.timestamp,
      state: keepMuted ? "handed_to_owner" : "awaiting_customer",
      ...(!keepMuted && conversation.botMuted ? { botMuted: false } : {}),
    });
    this.events.broadcast({ type: "message.created", payload: stored });
    if (updated) this.events.broadcast({ type: "conversation.updated", payload: updated });
    return stored;
  }

  /**
   * Pauses or resumes ALL automation for one conversation (Phase 5). Muting
   * is the owner's manual takeover; unmuting hands the chat back to the
   * checkout flow and the assistant. Muting also marks the chat as handed
   * to the owner so the dashboard state stays truthful.
   */
  async setBotMuted(conversationId: string, muted: boolean): Promise<Conversation | null> {
    const conversation = await this.repos.conversations.findById(conversationId);
    if (!conversation) return null;
    if (conversation.botMuted === muted) return conversation;
    const updated = await this.repos.conversations.update(conversationId, {
      botMuted: muted,
      ...(muted
        ? { state: "handed_to_owner" as const }
        : conversation.state === "handed_to_owner"
          ? { state: "open" as const }
          : {}),
    });
    if (updated) this.events.broadcast({ type: "conversation.updated", payload: updated });
    return updated;
  }

  async markRead(conversationId: string): Promise<Conversation | null> {
    const conversation = await this.repos.conversations.findById(conversationId);
    if (!conversation) return null;
    if (conversation.unreadCount === 0) return conversation;
    const updated = await this.repos.conversations.update(conversationId, { unreadCount: 0 });
    if (updated) this.events.broadcast({ type: "conversation.updated", payload: updated });
    return updated;
  }

  /**
   * Downloads inbound media bytes through the adapter (owner route).
   * Adapter failures are mapped to honest statuses (Phase 5 QA): an
   * oversized file is a 413, and anything else (expired or unknown media at
   * the provider, network failure) is a 502, never a bare 500 that would
   * send the owner hunting for a server bug that does not exist.
   */
  async downloadMedia(mediaId: string): Promise<{ buffer: Buffer; mimeType: string }> {
    try {
      const media = await this.whatsapp.downloadMedia(mediaId);
      return { buffer: media.buffer, mimeType: media.mimeType };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/above the .* limit/i.test(message)) {
        throw new HttpError("media_too_large", 413, "This media file is larger than the download limit.");
      }
      throw new HttpError(
        "media_unavailable",
        502,
        "The media file could not be downloaded. It may have expired at WhatsApp; ask the customer to send it again.",
      );
    }
  }
}
