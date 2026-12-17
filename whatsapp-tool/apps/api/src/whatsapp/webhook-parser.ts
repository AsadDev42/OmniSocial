// Pure parser for Meta WhatsApp webhook payloads (Cloud API shape).
// Shared by the Cloud API adapter and the stub adapter, so tests and smoke
// runs exercise the exact parsing the live engine uses. No I/O, no config.
//
// Payload shape (trimmed):
// {
//   object: "whatsapp_business_account",
//   entry: [{ id: business_account_id, changes: [{ field: "messages", value: {
//     metadata: { phone_number_id },
//     contacts: [{ wa_id, profile: { name } }],
//     messages: [{ id, from, timestamp, type, text?/image?/audio?/... }],
//     statuses: [{ id, status, timestamp, recipient_id }]
//   } }] }]
// }

import type { MessageKind, MessageStatus } from "@wat/shared";
import type { InboundMessageEvent, InboundStatusEvent, WhatsAppWebhookAccountScope } from "./whatsapp.adapter";

type Dict = Record<string, unknown>;

function isDict(value: unknown): value is Dict {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** The exact account a strict staging deployment expects to receive. */
export interface WhatsAppWebhookBinding {
  businessAccountId: string;
  destinationPhoneNumberId: string;
}

export function isWhatsAppProviderId(value: unknown): value is string {
  // Graph identifiers are kept as decimal strings, never rounded JSON numbers.
  return typeof value === "string" && /^[1-9][0-9]{0,19}$/.test(value);
}

export function matchesWhatsAppWebhookBinding(payload: unknown, binding: WhatsAppWebhookBinding): boolean {
  if (!isDict(payload) || payload.object !== "whatsapp_business_account" ||
      !Array.isArray(payload.entry) || !payload.entry.length) return false;
  return payload.entry.every(entry => {
    if (!isDict(entry) || entry.id !== binding.businessAccountId ||
        !Array.isArray(entry.changes) || !entry.changes.length) return false;
    return entry.changes.every(change => {
      if (!isDict(change) || change.field !== "messages" || !isDict(change.value)) return false;
      const metadata = change.value.metadata;
      return isDict(metadata) && metadata.phone_number_id === binding.destinationPhoneNumberId;
    });
  });
}

function providerId(value: unknown): string | undefined {
  return isWhatsAppProviderId(value) ? value : undefined;
}

function unixSeconds(value: unknown): number {
  const n = typeof value === "string" ? Number(value) : typeof value === "number" ? value : NaN;
  return Number.isFinite(n) ? Math.trunc(n) : Math.floor(Date.now() / 1000);
}

interface ParsedWebhook {
  messages: InboundMessageEvent[];
  statuses: InboundStatusEvent[];
}

function parseMessage(raw: Dict, profileName: string | undefined, scope: WhatsAppWebhookAccountScope): InboundMessageEvent {
  const type = str(raw.type);
  const base = {
    ...scope,
    messageId: str(raw.id),
    from: str(raw.from),
    profileName,
    timestamp: unixSeconds(raw.timestamp),
    raw,
  };

  switch (type) {
    case "text": {
      const text = isDict(raw.text) ? raw.text : {};
      return { ...base, kind: "text", body: str(text.body) };
    }
    case "image": {
      const image = isDict(raw.image) ? raw.image : {};
      return {
        ...base,
        kind: "image",
        body: str(image.caption),
        mediaId: str(image.id) || undefined,
        mimeType: str(image.mime_type) || undefined,
      };
    }
    case "audio": {
      const audio = isDict(raw.audio) ? raw.audio : {};
      return {
        ...base,
        kind: "audio",
        body: "",
        mediaId: str(audio.id) || undefined,
        mimeType: str(audio.mime_type) || undefined,
      };
    }
    case "video": {
      const video = isDict(raw.video) ? raw.video : {};
      return {
        ...base,
        kind: "video",
        body: str(video.caption),
        mediaId: str(video.id) || undefined,
        mimeType: str(video.mime_type) || undefined,
      };
    }
    case "document": {
      const doc = isDict(raw.document) ? raw.document : {};
      return {
        ...base,
        kind: "document",
        body: str(doc.caption),
        mediaId: str(doc.id) || undefined,
        mimeType: str(doc.mime_type) || undefined,
        filename: str(doc.filename) || undefined,
      };
    }
    case "sticker": {
      const sticker = isDict(raw.sticker) ? raw.sticker : {};
      return {
        ...base,
        kind: "sticker",
        body: "",
        mediaId: str(sticker.id) || undefined,
        mimeType: str(sticker.mime_type) || undefined,
      };
    }
    case "location": {
      const loc = isDict(raw.location) ? raw.location : {};
      const name = str(loc.name);
      const address = str(loc.address);
      const coords =
        typeof loc.latitude === "number" && typeof loc.longitude === "number"
          ? `${loc.latitude},${loc.longitude}`
          : "";
      return { ...base, kind: "location" as MessageKind, body: name || address || coords };
    }
    case "interactive": {
      // Button and list replies: normalise to a text event carrying the
      // tapped option's title (falling back to its id), so the guided
      // checkout flow and future consumers see them exactly like typed text.
      const interactive = isDict(raw.interactive) ? raw.interactive : {};
      const reply = isDict(interactive.button_reply)
        ? interactive.button_reply
        : isDict(interactive.list_reply)
          ? interactive.list_reply
          : {};
      return { ...base, kind: "text", body: str(reply.title) || str(reply.id) };
    }
    case "reaction": {
      const reaction = isDict(raw.reaction) ? raw.reaction : {};
      return { ...base, kind: "unknown", body: str(reaction.emoji) };
    }
    default:
      return { ...base, kind: "unknown", body: "" };
  }
}

const KNOWN_STATUSES: ReadonlySet<string> = new Set(["sent", "delivered", "read", "failed"]);

export function parseWebhookPayload(payload: unknown): ParsedWebhook {
  const messages: InboundMessageEvent[] = [];
  const statuses: InboundStatusEvent[] = [];
  if (!isDict(payload)) return { messages, statuses };

  const isWhatsAppEnvelope = payload.object === "whatsapp_business_account";
  for (const entry of asArray(payload.entry)) {
    if (!isDict(entry)) continue;
    const businessAccountId = isWhatsAppEnvelope ? providerId(entry.id) : undefined;
    for (const change of asArray(entry.changes)) {
      if (!isDict(change)) continue;
      const value = isDict(change.value) ? change.value : {};
      const destinationPhoneNumberId = isWhatsAppEnvelope && isDict(value.metadata) ?
        providerId(value.metadata.phone_number_id) : undefined;
      const scope: WhatsAppWebhookAccountScope = {
        ...(businessAccountId ? { businessAccountId } : {}),
        ...(destinationPhoneNumberId ? { destinationPhoneNumberId } : {}),
      };

      const nameByWaId = new Map<string, string>();
      for (const contact of asArray(value.contacts)) {
        if (!isDict(contact)) continue;
        const profile = isDict(contact.profile) ? contact.profile : {};
        const name = str(profile.name);
        const waId = str(contact.wa_id);
        if (waId && name) nameByWaId.set(waId, name);
      }

      for (const rawMessage of asArray(value.messages)) {
        if (!isDict(rawMessage)) continue;
        const event = parseMessage(rawMessage, nameByWaId.get(str(rawMessage.from)), scope);
        if (event.messageId && event.from) messages.push(event);
      }

      for (const rawStatus of asArray(value.statuses)) {
        if (!isDict(rawStatus)) continue;
        const status = str(rawStatus.status);
        const id = str(rawStatus.id);
        if (!id || !KNOWN_STATUSES.has(status)) continue;
        statuses.push({
          ...scope,
          messageId: id,
          status: status as MessageStatus,
          timestamp: unixSeconds(rawStatus.timestamp),
          raw: rawStatus,
        });
      }
    }
  }
  return { messages, statuses };
}
