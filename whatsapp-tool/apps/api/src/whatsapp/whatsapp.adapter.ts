// WhatsApp engine adapter interface.
//
// Architecture rule (build decision 2026-11-04): the rest of the app only ever
// talks to this interface, never to a specific engine. Engine number 1 is the
// official Meta Cloud API (cloud-api.adapter.ts). An unofficial engine could
// be added later behind the same interface without touching inbox, store or
// AI code, but the live business number stays on the official API.

import type { MessageKind, MessageStatus } from "@wat/shared";

export interface SendTextInput {
  /** Customer WhatsApp id, digits only, international format. */
  to: string;
  body: string;
  /** Optional id of the message being replied to. */
  replyToMessageId?: string;
}

export interface SendImageInput {
  to: string;
  /** Uploaded media id, or a public URL when the engine supports link sends. */
  mediaId?: string;
  mediaUrl?: string;
  caption?: string;
}

export interface SendDocumentInput {
  to: string;
  mediaId?: string;
  mediaUrl?: string;
  caption?: string;
  filename?: string;
}

export interface SendAudioInput {
  to: string;
  mediaId?: string;
  mediaUrl?: string;
  /** True when the audio is a voice note (Cloud API: ogg/opus codec). */
  voice?: boolean;
}

export interface SendMediaInput {
  to: string;
  kind: Exclude<MessageKind, "text" | "location" | "unknown">;
  /** Media id previously uploaded to the engine, or a public URL when supported. */
  mediaId?: string;
  mediaUrl?: string;
  caption?: string;
  filename?: string;
}

export interface SendTemplateInput {
  to: string;
  templateName: string;
  languageCode: string;
  /** Ordered template body parameters. */
  parameters?: string[];
}

export interface SendResult {
  /** Engine-side message id (wamid for the Cloud API). */
  messageId: string;
}

export interface MediaInfo {
  id: string;
  mimeType: string;
  fileSize?: number;
  /** Short-lived download URL provided by the engine. */
  downloadUrl: string;
}

export interface DownloadedMedia {
  buffer: Buffer;
  mimeType: string;
  fileSize?: number;
}

/** Originating webhook metadata. Presence is not a verified connection or permission to send. */
export interface WhatsAppWebhookAccountScope {
  businessAccountId?: string;
  destinationPhoneNumberId?: string;
}

/** Normalised inbound event, whatever the engine. */
export interface InboundMessageEvent extends WhatsAppWebhookAccountScope {
  messageId: string;
  from: string;
  /** Sender profile name from the webhook contacts block, when present. */
  profileName?: string;
  kind: MessageKind;
  body: string;
  mediaId?: string;
  mimeType?: string;
  filename?: string;
  /** Unix seconds as reported by the engine. */
  timestamp: number;
  raw: unknown;
}

/** Normalised delivery status update for one of our outbound messages. */
export interface InboundStatusEvent extends WhatsAppWebhookAccountScope {
  messageId: string;
  status: MessageStatus;
  /** Unix seconds as reported by the engine. */
  timestamp: number;
  raw: unknown;
}

export interface WhatsAppAdapter {
  /** Stable engine name for logs, e.g. "cloud-api". */
  readonly name: string;

  sendText(input: SendTextInput): Promise<SendResult>;
  sendImage(input: SendImageInput): Promise<SendResult>;
  sendDocument(input: SendDocumentInput): Promise<SendResult>;
  /** Sends an audio file; voice notes are ogg/opus (see SendAudioInput.voice). */
  sendAudio(input: SendAudioInput): Promise<SendResult>;
  sendMedia(input: SendMediaInput): Promise<SendResult>;
  sendTemplate(input: SendTemplateInput): Promise<SendResult>;

  /** Uploads local media (for example a generated voice note) and returns its id. */
  uploadMedia(filePath: string, mimeType: string): Promise<{ mediaId: string }>;
  /** Resolves a downloadable URL for an inbound media id. */
  getMediaInfo(mediaId: string): Promise<MediaInfo>;
  /** Downloads the actual bytes of an inbound media id. */
  downloadMedia(mediaId: string): Promise<DownloadedMedia>;

  /** Verifies a webhook subscription challenge; returns the challenge or null. */
  verifyWebhook(mode: string, token: string, challenge: string): string | null;
  /** Verifies the webhook payload signature header against the raw body. */
  verifySignature(rawBody: Buffer, signatureHeader: string | undefined): boolean;
  /** Parses a raw webhook payload into normalised inbound message events. */
  parseInbound(payload: unknown): InboundMessageEvent[];
  /** Parses a raw webhook payload into normalised status update events. */
  parseStatuses(payload: unknown): InboundStatusEvent[];
}
