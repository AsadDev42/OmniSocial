// Official Meta WhatsApp Cloud API adapter.
// All traffic goes to graph.facebook.com with the permanent token from the
// environment. Payload shapes follow the Cloud API messages/media endpoints
// (checked against the MIT-licensed whatsapp-api-js / meta-cloud-api client
// shapes; this implementation is our own code).
//
// The fetch implementation is injectable so unit tests can capture requests
// without any network. Nothing in this file logs the token.

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config/env";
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

type FetchFn = typeof fetch;

interface GraphErrorBody {
  error?: { message?: string; code?: number; type?: string };
}

export class CloudApiAdapter implements WhatsAppAdapter {
  readonly name = "cloud-api";

  constructor(
    private readonly config: AppConfig,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  private get baseUrl(): string {
    return `https://graph.facebook.com/${this.config.whatsapp.graphVersion}`;
  }

  private get messagesUrl(): string {
    return `${this.baseUrl}/${this.config.whatsapp.phoneNumberId}/messages`;
  }

  private get mediaUrl(): string {
    return `${this.baseUrl}/${this.config.whatsapp.phoneNumberId}/media`;
  }

  private authHeaders(extra?: Record<string, string>): Record<string, string> {
    return { Authorization: `Bearer ${this.config.whatsapp.token}`, ...extra };
  }

  /** Runs a Graph API call and unwraps the JSON body, mapping errors. */
  private async graphJson<T>(url: string, init: RequestInit): Promise<T> {
    const res = await this.fetchFn(url, {
      ...init,
      redirect: "error",
      signal: init.signal ?? AbortSignal.timeout(20_000),
    });
    const body = (await res.json().catch(() => ({}))) as T & GraphErrorBody;
    if (!res.ok) {
      const detail = body.error?.message ?? `HTTP ${res.status}`;
      const code = body.error?.code !== undefined ? ` (code ${body.error.code})` : "";
      throw new Error(`Cloud API request failed: ${detail}${code}`);
    }
    return body as T;
  }

  private async postMessage(payload: Record<string, unknown>): Promise<SendResult> {
    const body = await this.graphJson<{ messages?: Array<{ id?: string }> }>(this.messagesUrl, {
      method: "POST",
      headers: this.authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", ...payload }),
    });
    const id = body.messages?.[0]?.id;
    if (!id) throw new Error("Cloud API send returned no message id");
    return { messageId: id };
  }

  async sendText(input: SendTextInput): Promise<SendResult> {
    const payload: Record<string, unknown> = {
      to: input.to,
      type: "text",
      text: { body: input.body, preview_url: false },
    };
    if (input.replyToMessageId) payload.context = { message_id: input.replyToMessageId };
    return this.postMessage(payload);
  }

  async sendImage(input: SendImageInput): Promise<SendResult> {
    const image: Record<string, unknown> = {};
    if (input.mediaId) image.id = input.mediaId;
    else if (input.mediaUrl) image.link = input.mediaUrl;
    else throw new Error("sendImage requires mediaId or mediaUrl");
    if (input.caption) image.caption = input.caption;
    return this.postMessage({ to: input.to, type: "image", image });
  }

  async sendDocument(input: SendDocumentInput): Promise<SendResult> {
    const document: Record<string, unknown> = {};
    if (input.mediaId) document.id = input.mediaId;
    else if (input.mediaUrl) document.link = input.mediaUrl;
    else throw new Error("sendDocument requires mediaId or mediaUrl");
    if (input.caption) document.caption = input.caption;
    if (input.filename) document.filename = input.filename;
    return this.postMessage({ to: input.to, type: "document", document });
  }

  async sendAudio(input: SendAudioInput): Promise<SendResult> {
    const audio: Record<string, unknown> = {};
    if (input.mediaId) audio.id = input.mediaId;
    else if (input.mediaUrl) audio.link = input.mediaUrl;
    else throw new Error("sendAudio requires mediaId or mediaUrl");
    // Voice notes on the Cloud API are audio messages whose file is ogg/opus;
    // the API renders them as voice notes automatically.
    return this.postMessage({ to: input.to, type: "audio", audio });
  }

  async sendMedia(input: SendMediaInput): Promise<SendResult> {
    switch (input.kind) {
      case "image":
        return this.sendImage(input);
      case "document":
        return this.sendDocument(input);
      case "audio":
        return this.sendAudio(input);
      case "video": {
        const video: Record<string, unknown> = {};
        if (input.mediaId) video.id = input.mediaId;
        else if (input.mediaUrl) video.link = input.mediaUrl;
        else throw new Error("sendMedia(video) requires mediaId or mediaUrl");
        if (input.caption) video.caption = input.caption;
        return this.postMessage({ to: input.to, type: "video", video });
      }
      case "sticker": {
        const sticker: Record<string, unknown> = {};
        if (input.mediaId) sticker.id = input.mediaId;
        else if (input.mediaUrl) sticker.link = input.mediaUrl;
        else throw new Error("sendMedia(sticker) requires mediaId or mediaUrl");
        return this.postMessage({ to: input.to, type: "sticker", sticker });
      }
      default:
        throw new Error(`sendMedia does not support kind: ${String(input.kind)}`);
    }
  }

  async sendTemplate(input: SendTemplateInput): Promise<SendResult> {
    const template: Record<string, unknown> = {
      name: input.templateName,
      language: { code: input.languageCode },
    };
    if (input.parameters && input.parameters.length > 0) {
      template.components = [
        {
          type: "body",
          parameters: input.parameters.map((text) => ({ type: "text", text })),
        },
      ];
    }
    return this.postMessage({ to: input.to, type: "template", template });
  }

  async uploadMedia(filePath: string, mimeType: string): Promise<{ mediaId: string }> {
    const data = await readFile(filePath);
    const form = new FormData();
    form.append("messaging_product", "whatsapp");
    form.append("type", mimeType);
    form.append("file", new Blob([data], { type: mimeType }), path.basename(filePath));
    const body = await this.graphJson<{ id?: string }>(this.mediaUrl, {
      method: "POST",
      headers: this.authHeaders(),
      body: form,
    });
    if (!body.id) throw new Error("Cloud API media upload returned no media id");
    return { mediaId: body.id };
  }

  async getMediaInfo(mediaId: string): Promise<MediaInfo> {
    if (!/^[A-Za-z0-9._-]{1,128}$/.test(mediaId)) {
      throw new Error("Invalid media id");
    }
    const body = await this.graphJson<{
      id?: string;
      url?: string;
      mime_type?: string;
      file_size?: number;
    }>(`${this.baseUrl}/${encodeURIComponent(mediaId)}`, { method: "GET", headers: this.authHeaders() });
    if (!body.url) throw new Error("Cloud API media lookup returned no download URL");
    return {
      id: body.id ?? mediaId,
      mimeType: body.mime_type ?? "application/octet-stream",
      fileSize: body.file_size,
      downloadUrl: body.url,
    };
  }

  /** Downloads the bytes behind an inbound media id (two-step Graph flow). */
  async downloadMedia(mediaId: string): Promise<DownloadedMedia> {
    const info = await this.getMediaInfo(mediaId);
    const maxBytes = this.config.hardening.mediaMaxBytes;
    // Refuse oversized media BEFORE the download: Meta reports the size in
    // the metadata call, so a hostile or corrupt multi-GB "screenshot" never
    // reaches memory. The post-download length check covers a lying header.
    if (typeof info.fileSize === "number" && info.fileSize > maxBytes) {
      throw new Error(
        `Media ${mediaId} is ${info.fileSize} bytes, above the ${maxBytes}-byte limit`,
      );
    }
    const res = await this.fetchFn(info.downloadUrl, {
      method: "GET",
      headers: this.authHeaders(),
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      throw new Error(`Cloud API media download failed: HTTP ${res.status}`);
    }
    const declaredLength = Number(res.headers?.get("content-length") ?? 0);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      await res.body?.cancel().catch(() => undefined);
      throw new Error(
        `Media ${mediaId} is ${declaredLength} bytes, above the ${maxBytes}-byte limit`,
      );
    }
    let buffer: Buffer;
    if (res.body && typeof res.body.getReader === "function") {
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => undefined);
          throw new Error(
            `Media ${mediaId} downloaded ${total} bytes, above the ${maxBytes}-byte limit`,
          );
        }
        chunks.push(value);
      }
      buffer = Buffer.concat(chunks, total);
    } else {
      buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.byteLength > maxBytes) {
        throw new Error(
          `Media ${mediaId} downloaded ${buffer.byteLength} bytes, above the ${maxBytes}-byte limit`,
        );
      }
    }
    return { buffer, mimeType: info.mimeType, fileSize: info.fileSize ?? buffer.length };
  }

  verifyWebhook(mode: string, token: string, challenge: string): string | null {
    const expected = this.config.whatsapp.verifyToken;
    if (mode !== "subscribe" || !expected || !token) return null;
    const a = createHash("sha256").update(token).digest();
    const b = createHash("sha256").update(expected).digest();
    return timingSafeEqual(a, b) ? challenge : null;
  }

  verifySignature(rawBody: Buffer, signatureHeader: string | undefined): boolean {
    const secret = this.config.whatsapp.appSecret;
    if (!secret || !signatureHeader) return false;
    const expected = "sha256=" + createHmac("sha256", secret).update(rawBody).digest("hex");
    const a = Buffer.from(expected);
    const b = Buffer.from(signatureHeader);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  parseInbound(payload: unknown): InboundMessageEvent[] {
    return parseWebhookPayload(payload).messages;
  }

  parseStatuses(payload: unknown): InboundStatusEvent[] {
    return parseWebhookPayload(payload).statuses;
  }
}
