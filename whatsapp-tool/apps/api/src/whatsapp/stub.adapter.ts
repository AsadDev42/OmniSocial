// In-memory stub adapter. Used when WHATSAPP_TOKEN is not configured, so the
// app, the tests and the smoke script can run the whole pipeline without a
// Meta account. It never touches the network: sends are recorded in memory
// and returned with fake message ids. Webhook parsing is the real shared
// parser, so simulated Cloud API payloads behave exactly like live ones.

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { parseWebhookPayload } from "./webhook-parser";
import type {
  DownloadedMedia,
  InboundMessageEvent,
  InboundStatusEvent,
  MediaInfo,
  SendAudioInput,
  SendDocumentInput,
  SendImageInput,
  SendMediaInput,
  SendResult,
  SendTemplateInput,
  SendTextInput,
  WhatsAppAdapter,
} from "./whatsapp.adapter";

export class StubWhatsAppAdapter implements WhatsAppAdapter {
  readonly name = "stub";
  readonly sent: Array<{ kind: string; to: string; body?: string }> = [];
  /**
   * Per-media-id download fixtures (Phase 4): tests and the smoke script
   * register the bytes a given inbound media id "contains", so the AI
   * providers' fixture directives can steer transcription, vision and OCR.
   */
  readonly mediaFixtures = new Map<string, { buffer: Buffer; mimeType: string }>();
  private counter = 0;
  private static readonly MAX_SENT_HISTORY = 500;

  /**
   * The configured webhook verify token (WHATSAPP_VERIFY_TOKEN), when the
   * composition root supplies it. Empty means "nothing to verify against"
   * and every verification attempt is rejected, exactly like the Cloud
   * adapter behaves without a token.
   */
  constructor(
    private readonly verifyToken: string = "",
    private readonly isProduction: boolean = false,
  ) {}

  setMediaFixture(mediaId: string, buffer: Buffer, mimeType: string): void {
    this.mediaFixtures.set(mediaId, { buffer, mimeType });
  }

  private nextId(): string {
    this.counter += 1;
    return `stub-msg-${this.counter}`;
  }

  private recordSent(entry: { kind: string; to: string; body?: string }): void {
    this.sent.push(entry);
    if (this.sent.length > StubWhatsAppAdapter.MAX_SENT_HISTORY) {
      this.sent.splice(0, this.sent.length - StubWhatsAppAdapter.MAX_SENT_HISTORY);
    }
  }

  async sendText(input: SendTextInput): Promise<SendResult> {
    this.recordSent({ kind: "text", to: input.to, body: input.body });
    return { messageId: this.nextId() };
  }

  async sendImage(input: SendImageInput): Promise<SendResult> {
    this.recordSent({ kind: "image", to: input.to, body: input.caption });
    return { messageId: this.nextId() };
  }

  async sendDocument(input: SendDocumentInput): Promise<SendResult> {
    this.recordSent({ kind: "document", to: input.to, body: input.caption ?? input.filename });
    return { messageId: this.nextId() };
  }

  async sendAudio(input: SendAudioInput): Promise<SendResult> {
    void input;
    this.recordSent({ kind: "audio", to: input.to });
    return { messageId: this.nextId() };
  }

  async sendMedia(input: SendMediaInput): Promise<SendResult> {
    this.recordSent({ kind: input.kind, to: input.to, body: input.caption });
    return { messageId: this.nextId() };
  }

  async sendTemplate(input: SendTemplateInput): Promise<SendResult> {
    this.recordSent({ kind: "template", to: input.to, body: input.templateName });
    return { messageId: this.nextId() };
  }

  async uploadMedia(_filePath: string, _mimeType: string): Promise<{ mediaId: string }> {
    return { mediaId: `stub-media-${this.nextId()}` };
  }

  async getMediaInfo(mediaId: string): Promise<MediaInfo> {
    const fixture = this.mediaFixtures.get(mediaId);
    return {
      id: mediaId,
      mimeType: fixture?.mimeType ?? "application/octet-stream",
      downloadUrl: "https://example.invalid/stub-media",
    };
  }

  async downloadMedia(mediaId: string): Promise<DownloadedMedia> {
    const fixture = this.mediaFixtures.get(mediaId);
    if (fixture) {
      return { buffer: fixture.buffer, mimeType: fixture.mimeType, fileSize: fixture.buffer.length };
    }
    return { buffer: Buffer.from("stub-media-bytes"), mimeType: "application/octet-stream", fileSize: 16 };
  }

  verifyWebhook(mode: string, token: string, challenge: string): string | null {
    // Mirror the Cloud adapter exactly (Phase 5 QA): the challenge is only
    // returned when a verify token is configured AND the caller's token
    // matches it. Accepting any token here would teach a false lesson in
    // development that breaks the day the real Meta verification runs.
    if (mode !== "subscribe" || !this.verifyToken || !token) return null;
    const a = createHash("sha256").update(token).digest();
    const b = createHash("sha256").update(this.verifyToken).digest();
    return timingSafeEqual(a, b) ? challenge : null;
  }

  verifySignature(_rawBody: Buffer, _signatureHeader: string | undefined): boolean {
    return !this.isProduction;
  }

  parseInbound(payload: unknown): InboundMessageEvent[] {
    return parseWebhookPayload(payload).messages;
  }

  parseStatuses(payload: unknown): InboundStatusEvent[] {
    return parseWebhookPayload(payload).statuses;
  }
}
