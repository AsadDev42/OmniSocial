// AI provider interfaces and implementations.
//
// Architecture rule (mirrors the WhatsApp adapter and the store backend
// client): every external AI capability sits behind an injectable interface.
// Two implementation families exist:
//   - Fixture providers: deterministic, in-process, zero credentials. They
//     power local runs, the test suite and the smoke script. Media fixtures
//     may carry a directive line in their bytes (documented per provider
//     below) so tests can steer them; without a directive they behave in a
//     fixed, documented way.
//   - HttpAiProviders: an OpenAI-compatible HTTP implementation, selected by
//     AI_PROVIDER_MODE=http plus AI_API_BASE_URL. The API key comes from the
//     environment only and is never logged or included in errors.
//
// The assistant only ever calls these interfaces; no provider output is
// trusted blindly (see grounding.ts for the validation layer).

import type { AppConfig } from "../config/env";
import { createSafeFetch } from "../lib/safe-fetch";

/** Returned by a chat model when the store context cannot answer safely. */
export const HANDOVER_TOKEN = "HANDOVER";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatModelProvider {
  readonly kind: string;
  complete(messages: ChatMessage[]): Promise<string>;
}

export interface SpeechToTextProvider {
  readonly kind: string;
  transcribe(audio: Buffer, mimeType: string): Promise<{ text: string }>;
}

export interface TextToSpeechProvider {
  readonly kind: string;
  /** Voice notes on the Cloud API are ogg/opus; see the returned mimeType. */
  synthesize(text: string): Promise<{ audio: Buffer; mimeType: string }>;
}

export interface VisionCandidate {
  productId: string;
  name: string;
  description: string;
  category?: string;
}

export interface VisionProductMatch {
  productId: string;
  /** 0..1 confidence assigned by the provider. */
  confidence: number;
  reason: string;
}

export interface VisionProvider {
  readonly kind: string;
  matchProducts(
    image: Buffer,
    mimeType: string,
    candidates: VisionCandidate[],
  ): Promise<{ description: string; matches: VisionProductMatch[] }>;
}

export interface PaymentScreenshotReading {
  amount?: number;
  currency?: string;
  /** ISO 8601 transaction time, when the screenshot shows one. */
  transactionTime?: string;
  senderHint?: string;
  receiverHint?: string;
  reference?: string;
  /** What the reader could or could not see, for the owner's verdict note. */
  note: string;
}

export interface OcrProvider {
  readonly kind: string;
  readPaymentScreenshot(image: Buffer, mimeType: string): Promise<PaymentScreenshotReading>;
}

export interface AiProviders {
  chat: ChatModelProvider;
  stt: SpeechToTextProvider;
  tts: TextToSpeechProvider;
  vision: VisionProvider;
  ocr: OcrProvider;
}

// ---- Fixture providers (deterministic test doubles) -------------------------

function bufferText(buffer: Buffer): string {
  return buffer.toString("utf8");
}

/**
 * Fixture chat model. It reads the assistant's prompt format (a "Customer
 * question:" line plus context lines produced by grounding.ts) and answers
 * with simple deterministic rules over that context only — exactly the
 * grounding discipline the real model is instructed to follow. When no rule
 * matches it returns the HANDOVER token.
 */
export class FixtureChatProvider implements ChatModelProvider {
  readonly kind = "fixture";

  async complete(messages: ChatMessage[]): Promise<string> {
    const user = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
    const question = (user.match(/Customer question:\s*([\s\S]*?)(?:\n\nStore context|$)/)?.[1] ?? "")
      .trim()
      .toLowerCase();
    const context = user.split("Store context").slice(1).join("Store context");

    const productLines = context.split("\n").filter((l) => l.startsWith("PRODUCT:"));
    for (const line of productLines) {
      const name = line.slice("PRODUCT:".length).split("|")[0].trim();
      if (name && question.includes(name.toLowerCase())) {
        const price = line.match(/price:\s*(\S+)\s+([\d,]+(?:\.\d+)?)/);
        const outOfStock = line.includes("stock: out of stock");
        if (outOfStock) {
          return `${name} is currently out of stock. I can let the team know you asked about it, or you can type SHOP to see what else is available.`;
        }
        const priceText = price ? `${price[1]} ${price[2]}` : "its listed price";
        let reply = `Yes, ${name} is in stock and costs ${priceText}.`;
        const variants = line.match(/variants:\s*([^|]+)/)?.[1]?.trim();
        if (variants && variants !== "none" && /size|option|variant/.test(question)) {
          reply += ` Available options: ${variants}.`;
        }
        reply += " Type SHOP if you would like to order it.";
        return reply;
      }
    }

    const faqLines = context.split("\n").filter((l) => l.startsWith("FAQ:"));
    const faqAnswer = (needle: RegExp): string | null => {
      const line = faqLines.find((l) => needle.test(l));
      if (!line) return null;
      return line.slice("FAQ:".length).split("—").slice(1).join("—").trim();
    };
    if (/deliver|shipping|ship\b/.test(question)) {
      const answer = faqAnswer(/deliver/i);
      if (answer) return answer;
    }
    if (/exchange|return|refund/.test(question)) {
      const answer = faqAnswer(/exchange|return/i);
      if (answer) return answer;
    }
    if (/pay|payment|bank transfer|cash on delivery|cod\b/.test(question)) {
      const answer = faqAnswer(/pay/i);
      if (answer) return answer;
    }

    const orderLine = context.split("\n").find((l) => l.startsWith("ORDER:"));
    if (orderLine && /order/.test(question) && /status|track|where|shipped|delivered/.test(question)) {
      const id = orderLine.match(/store order number:\s*(\S+)/)?.[1] ?? orderLine.match(/id\s+(\S+)/)?.[1] ?? "";
      const total = orderLine.match(/total:\s*(\S+)\s+([\d,]+(?:\.\d+)?)/);
      const status = orderLine.match(/status:\s*(\S+)/)?.[1] ?? "";
      const payment = orderLine.match(/payment:\s*(\S+)/)?.[1] ?? "";
      const totalText = total ? ` Its total is ${total[1]} ${total[2]}.` : "";
      return `Your order ${id} is currently ${status} and its payment is ${payment}.${totalText}`;
    }

    if (/^(hi|hello|hey|salam|assalam)[!. ]*$/.test(question)) {
      return "Hello! How can I help you today? You can ask me about products, prices or delivery, or type SHOP to browse.";
    }

    return HANDOVER_TOKEN;
  }
}

/**
 * Fixture speech-to-text. A media buffer whose text contains a line
 * "FIXTURE-STT: <words>" transcribes to those words; anything else
 * transcribes to a fixed test sentence.
 */
export class FixtureSttProvider implements SpeechToTextProvider {
  readonly kind = "fixture";

  async transcribe(audio: Buffer, _mimeType: string): Promise<{ text: string }> {
    const match = bufferText(audio).match(/FIXTURE-STT:\s*(.+)/);
    if (match) return { text: match[1].trim() };
    return { text: "Hello, this is a test voice message." };
  }
}

/**
 * Fixture text-to-speech. Returns deterministic pseudo-audio bytes tagged
 * with the spoken text; the mimeType is the ogg/opus type a real provider
 * (and the Cloud API voice-note recipe) produces.
 */
export class FixtureTtsProvider implements TextToSpeechProvider {
  readonly kind = "fixture";

  async synthesize(text: string): Promise<{ audio: Buffer; mimeType: string }> {
    return { audio: Buffer.from(`FIXTURE-TTS-OGG\n${text}`), mimeType: "audio/ogg; codecs=opus" };
  }
}

/**
 * Fixture vision. Directives in the image bytes:
 *   FIXTURE-VISION: <productId>:<confidence>   (repeatable) -> those matches
 *   FIXTURE-VISION-NONE                        -> no matches
 * Without a directive there are no matches, which drives the assistant's
 * low-confidence clarification path.
 */
export class FixtureVisionProvider implements VisionProvider {
  readonly kind = "fixture";

  async matchProducts(
    image: Buffer,
    _mimeType: string,
    candidates: VisionCandidate[],
  ): Promise<{ description: string; matches: VisionProductMatch[] }> {
    const text = bufferText(image);
    if (text.includes("FIXTURE-VISION-NONE")) {
      return { description: "Fixture image with no recognisable product.", matches: [] };
    }
    const matches: VisionProductMatch[] = [];
    for (const match of text.matchAll(/FIXTURE-VISION:\s*([A-Za-z0-9_-]+):([0-9]*\.?[0-9]+)/g)) {
      const productId = match[1];
      if (!candidates.some((c) => c.productId === productId)) continue;
      matches.push({
        productId,
        confidence: Math.min(1, Math.max(0, Number(match[2]))),
        reason: "Fixture directive match",
      });
    }
    matches.sort((a, b) => b.confidence - a.confidence);
    return {
      description:
        matches.length > 0
          ? "Fixture image matched by directive."
          : "Fixture image with no directive; nothing recognised.",
      matches,
    };
  }
}

/**
 * Fixture OCR for payment screenshots. Directive in the image bytes:
 *   FIXTURE-OCR: amount=1700; time=2026-11-04T10:00:00.000Z; sender=...; receiver=...
 * Without a directive, no transaction fields are found.
 */
export class FixtureOcrProvider implements OcrProvider {
  readonly kind = "fixture";

  async readPaymentScreenshot(image: Buffer, _mimeType: string): Promise<PaymentScreenshotReading> {
    const directive = bufferText(image).match(/FIXTURE-OCR:\s*(.+)/)?.[1];
    if (!directive) {
      return { note: "Fixture OCR found no transaction fields in this image." };
    }
    const fields = new Map<string, string>();
    for (const part of directive.split(";")) {
      const eq = part.indexOf("=");
      if (eq > 0) fields.set(part.slice(0, eq).trim().toLowerCase(), part.slice(eq + 1).trim());
    }
    const amountRaw = fields.get("amount");
    const amount = amountRaw !== undefined ? Number(amountRaw.replace(/,/g, "")) : undefined;
    return {
      amount: amount !== undefined && Number.isFinite(amount) ? amount : undefined,
      currency: fields.get("currency"),
      transactionTime: fields.get("time"),
      senderHint: fields.get("sender"),
      receiverHint: fields.get("receiver"),
      reference: fields.get("reference"),
      note: "Fixture OCR reading from directive.",
    };
  }
}

// ---- HTTP providers (OpenAI-compatible, real-provider skeleton) -------------

type FetchLike = (
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string | FormData;
    signal?: AbortSignal;
    redirect?: "error" | "follow" | "manual";
  },
) => Promise<{
  ok: boolean;
  status: number;
  body?: { cancel(): Promise<unknown> } | null;
  json(): Promise<unknown>;
  text(): Promise<string>;
  arrayBuffer?(): Promise<ArrayBuffer>;
}>;

/** Extracts the first balanced JSON object from a model reply, tolerating prose and trailing braces. */
function parseJsonObject(text: string): Record<string, unknown> | null {
  for (let start = text.indexOf("{"); start >= 0; start = text.indexOf("{", start + 1)) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < text.length; i += 1) {
      const ch = text[i];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (ch === "\\") {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
        continue;
      }
      if (ch === '"') {
        inString = true;
      } else if (ch === "{") {
        depth += 1;
      } else if (ch === "}") {
        depth -= 1;
        if (depth === 0) {
          try {
            const parsed: unknown = JSON.parse(text.slice(start, i + 1));
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
              return parsed as Record<string, unknown>;
            }
          } catch {
            // Try the next opening brace if this span was not valid JSON.
          }
          break;
        }
      }
    }
  }
  return null;
}

function parseConfidence(raw: unknown): number {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (/^\d+(?:\.\d+)?%$/.test(trimmed)) {
      const pct = Number(trimmed.slice(0, -1)) / 100;
      return Number.isFinite(pct) ? Math.min(1, Math.max(0, pct)) : 0;
    }
    if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
      const num = Number(trimmed);
      return Number.isFinite(num) ? Math.min(1, Math.max(0, num)) : 0;
    }
  }
  return 0;
}

function normalizeAmountDigits(raw: string): string {
  return raw.replace(/[\u0660-\u0669\u06F0-\u06F9\uFF10-\uFF19]/g, (ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
    if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0);
    return String(code - 0xff10);
  });
}

function parsePositiveAmount(raw: unknown): number | undefined {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0 ? raw : undefined;
  }
  if (typeof raw === "string") {
    const normalized = normalizeAmountDigits(raw).trim();
    const match = normalized.match(
      /^(?:(?:pkr|rs\.?|rupees?|usd|aed|gbp|eur|\$|€|£)\s*)?(\d{1,3}(?:,\d{2,3})+|\d+)(?:\.(\d+))?(?:\s*\/-)?(?:\s*(?:pkr|rs\.?|rupees?|usd|aed|gbp|eur|\$|€|£))?(?:\s*\/-)?$/i,
    );
    if (!match) return undefined;
    const value = Number(`${match[1].replace(/,/g, "")}${match[2] ? `.${match[2]}` : ""}`);
    return Number.isFinite(value) && value > 0 ? value : undefined;
  }
  return undefined;
}

/**
 * OpenAI-compatible HTTP providers. One class implements every capability
 * against AI_API_BASE_URL (chat completions for chat/vision/OCR, audio
 * endpoints for STT/TTS with ogg/opus output per the voice-note recipe).
 * The API key is attached per request from config and never logged.
 */
export class HttpAiProviders
  implements ChatModelProvider, SpeechToTextProvider, TextToSpeechProvider, VisionProvider, OcrProvider
{
  readonly kind = "http";
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly fetchFn: FetchLike;

  constructor(
    private readonly config: AppConfig,
    fetchFn?: FetchLike,
  ) {
    this.baseUrl = config.ai.apiBaseUrl.replace(/\/+$/, "");
    this.apiKey = config.ai.apiKey;
    this.fetchFn =
      fetchFn ??
      createSafeFetch({
        allowPrivateHosts: config.store.allowPrivateHosts ?? false,
        timeoutMs: 30_000,
        maxBytes: Math.max(5 * 1024 * 1024, config.hardening.mediaMaxBytes),
      });
  }

  private async request(path: string, init: { method?: string; body?: string | FormData }): Promise<{
    ok: boolean;
    status: number;
    json(): Promise<unknown>;
    text(): Promise<string>;
    arrayBuffer?(): Promise<ArrayBuffer>;
  }> {
    const res = await this.fetchFn(`${this.baseUrl}${path}`, {
      method: init.method ?? "POST",
      headers: {
        ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
        ...(typeof init.body === "string" ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body,
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      // Status and path only: never the key, headers or response secrets.
      throw new Error(`AI provider request failed: ${init.method ?? "POST"} ${path} -> HTTP ${res.status}`);
    }
    return res;
  }

  async complete(messages: ChatMessage[]): Promise<string> {
    const res = await this.request("/chat/completions", {
      body: JSON.stringify({ model: this.config.ai.chatModel, messages }),
    });
    const body = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = body.choices?.[0]?.message?.content;
    if (typeof content !== "string") throw new Error("AI chat response carried no content");
    return content;
  }

  async transcribe(audio: Buffer, mimeType: string): Promise<{ text: string }> {
    const form = new FormData();
    form.append("model", this.config.ai.sttModel);
    form.append("file", new Blob([audio], { type: mimeType }), "voice-note.ogg");
    const res = await this.request("/audio/transcriptions", { body: form });
    const body = (await res.json()) as { text?: string };
    if (typeof body.text !== "string") throw new Error("AI transcription response carried no text");
    return { text: body.text };
  }

  async synthesize(text: string): Promise<{ audio: Buffer; mimeType: string }> {
    const res = await this.request("/audio/speech", {
      body: JSON.stringify({
        model: this.config.ai.ttsModel,
        voice: this.config.ai.ttsVoice,
        input: text,
        // ogg/opus is the WhatsApp voice-note format (32k/24kHz opus recipe).
        response_format: "opus",
      }),
    });
    const bytes = res.arrayBuffer
      ? Buffer.from(await res.arrayBuffer())
      : Buffer.from(await res.text(), "binary");
    return { audio: bytes, mimeType: "audio/ogg; codecs=opus" };
  }

  private async visionJson(
    model: string,
    image: Buffer,
    mimeType: string,
    instruction: string,
  ): Promise<Record<string, unknown>> {
    const dataUrl = `data:${mimeType};base64,${image.toString("base64")}`;
    const res = await this.request("/chat/completions", {
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: instruction },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
      }),
    });
    const body = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = body.choices?.[0]?.message?.content ?? "";
    const parsed = parseJsonObject(content);
    if (!parsed) throw new Error("AI vision response was not JSON");
    return parsed;
  }

  async matchProducts(
    image: Buffer,
    mimeType: string,
    candidates: VisionCandidate[],
  ): Promise<{ description: string; matches: VisionProductMatch[] }> {
    const catalogue = candidates
      .map((c) => `- ${c.productId}: ${c.name} — ${c.description}${c.category ? ` (category: ${c.category})` : ""}`)
      .join("\n");
    const parsed = await this.visionJson(
      this.config.ai.visionModel,
      image,
      mimeType,
      `You match a customer photo to a store product. Products:\n${catalogue}\n` +
        `Reply with JSON only: {"description": string, "matches": [{"productId": string, "confidence": number 0..1, "reason": string}]}. ` +
        `Only include products from the list; use an empty matches array when nothing fits.`,
    );
    const rawMatches = Array.isArray(parsed.matches) ? parsed.matches : [];
    const byProduct = new Map<string, VisionProductMatch>();
    for (const raw of rawMatches) {
      const item = raw as { productId?: unknown; confidence?: unknown; reason?: unknown };
      if (typeof item.productId !== "string") continue;
      if (!candidates.some((c) => c.productId === item.productId)) continue;
      const confidence = parseConfidence(item.confidence);
      const existing = byProduct.get(item.productId);
      if (!existing || confidence > existing.confidence) {
        byProduct.set(item.productId, {
          productId: item.productId,
          confidence,
          reason: typeof item.reason === "string" ? item.reason : "",
        });
      }
    }
    const matches = [...byProduct.values()].sort((a, b) => b.confidence - a.confidence);
    return {
      description: typeof parsed.description === "string" ? parsed.description : "",
      matches,
    };
  }

  async readPaymentScreenshot(image: Buffer, mimeType: string): Promise<PaymentScreenshotReading> {
    const parsed = await this.visionJson(
      this.config.ai.ocrModel,
      image,
      mimeType,
      `Read this payment screenshot. Reply with JSON only: {"amount": number|null, "currency": string|null, ` +
        `"transactionTime": string|null (ISO 8601), "senderHint": string|null, "receiverHint": string|null, ` +
        `"reference": string|null, "note": string}. Use null for anything you cannot read; never guess a value.`,
    );
    const amount = parsePositiveAmount(parsed.amount);
    const str = (value: unknown): string | undefined =>
      typeof value === "string" && value !== "" ? value : undefined;
    return {
      amount,
      currency: str(parsed.currency),
      transactionTime: str(parsed.transactionTime),
      senderHint: str(parsed.senderHint),
      receiverHint: str(parsed.receiverHint),
      reference: str(parsed.reference),
      note: str(parsed.note) ?? "Read by the HTTP OCR provider.",
    };
  }
}

/** Fixture providers unless AI_PROVIDER_MODE=http with a base URL set. */
export function createAiProviders(config: AppConfig, fetchFn?: FetchLike): AiProviders {
  if (config.ai.mode === "http" && config.ai.apiBaseUrl) {
    const http = new HttpAiProviders(config, fetchFn);
    return { chat: http, stt: http, tts: http, vision: http, ocr: http };
  }
  return {
    chat: new FixtureChatProvider(),
    stt: new FixtureSttProvider(),
    tts: new FixtureTtsProvider(),
    vision: new FixtureVisionProvider(),
    ocr: new FixtureOcrProvider(),
  };
}
