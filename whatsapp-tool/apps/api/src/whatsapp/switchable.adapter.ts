// Delegates every call to whichever WhatsApp engine is current, so the owner can
// connect (or disconnect) a real number from the dashboard without restarting
// the server. The inbox, the AI and the webhook routes all hold this wrapper,
// never a concrete engine.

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

export class SwitchableWhatsAppAdapter implements WhatsAppAdapter {
  constructor(private current: WhatsAppAdapter) {}

  swap(next: WhatsAppAdapter): void {
    this.current = next;
  }

  /** The engine in use right now. */
  get engine(): WhatsAppAdapter {
    return this.current;
  }

  get name(): string {
    return this.current.name;
  }

  sendText(input: SendTextInput): Promise<SendResult> {
    return this.current.sendText(input);
  }
  sendImage(input: SendImageInput): Promise<SendResult> {
    return this.current.sendImage(input);
  }
  sendDocument(input: SendDocumentInput): Promise<SendResult> {
    return this.current.sendDocument(input);
  }
  sendAudio(input: SendAudioInput): Promise<SendResult> {
    return this.current.sendAudio(input);
  }
  sendMedia(input: SendMediaInput): Promise<SendResult> {
    return this.current.sendMedia(input);
  }
  sendTemplate(input: SendTemplateInput): Promise<SendResult> {
    return this.current.sendTemplate(input);
  }
  uploadMedia(filePath: string, mimeType: string): Promise<{ mediaId: string }> {
    return this.current.uploadMedia(filePath, mimeType);
  }
  getMediaInfo(mediaId: string): Promise<MediaInfo> {
    return this.current.getMediaInfo(mediaId);
  }
  downloadMedia(mediaId: string): Promise<DownloadedMedia> {
    return this.current.downloadMedia(mediaId);
  }
  verifyWebhook(mode: string, token: string, challenge: string): string | null {
    return this.current.verifyWebhook(mode, token, challenge);
  }
  verifySignature(rawBody: Buffer, signatureHeader: string | undefined): boolean {
    return this.current.verifySignature(rawBody, signatureHeader);
  }
  parseInbound(payload: unknown): InboundMessageEvent[] {
    return this.current.parseInbound(payload);
  }
  parseStatuses(payload: unknown): InboundStatusEvent[] {
    return this.current.parseStatuses(payload);
  }
}
