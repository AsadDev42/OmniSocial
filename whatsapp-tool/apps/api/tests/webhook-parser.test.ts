import { describe, expect, it } from "vitest";
import { parseWebhookPayload } from "../src/whatsapp/webhook-parser";

function payloadWith(value: Record<string, unknown>): unknown {
  return {
    object: "whatsapp_business_account",
    entry: [{ id: "123", changes: [{ field: "messages", value }] }],
  };
}

const baseValue = {
  messaging_product: "whatsapp",
  metadata: { display_phone_number: "15550001234", phone_number_id: "999" },
  contacts: [{ profile: { name: "Ayesha Khan" }, wa_id: "923001234567" }],
};

describe("webhook parser: messages", () => {
  it("parses a text message with the sender profile name", () => {
    const { messages, statuses } = parseWebhookPayload(
      payloadWith({
        ...baseValue,
        messages: [
          {
            from: "923001234567",
            id: "wamid.TEXT1",
            timestamp: "1730900000",
            type: "text",
            text: { body: "Hi, do you have size 38 in stock?" },
          },
        ],
      }),
    );
    expect(statuses).toEqual([]);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      messageId: "wamid.TEXT1",
      from: "923001234567",
      profileName: "Ayesha Khan",
      kind: "text",
      body: "Hi, do you have size 38 in stock?",
      timestamp: 1730900000,
    });
  });

  it("parses image, audio and document messages with media fields", () => {
    const { messages } = parseWebhookPayload(
      payloadWith({
        ...baseValue,
        messages: [
          {
            from: "923001234567",
            id: "wamid.IMG1",
            timestamp: "1730900010",
            type: "image",
            image: { id: "media-img-1", mime_type: "image/jpeg", caption: "Is this the one?" },
          },
          {
            from: "923001234567",
            id: "wamid.AUD1",
            timestamp: "1730900020",
            type: "audio",
            audio: { id: "media-aud-1", mime_type: "audio/ogg; codecs=opus", voice: true },
          },
          {
            from: "923001234567",
            id: "wamid.DOC1",
            timestamp: "1730900030",
            type: "document",
            document: { id: "media-doc-1", mime_type: "application/pdf", filename: "receipt.pdf" },
          },
        ],
      }),
    );
    expect(messages.map((m) => m.kind)).toEqual(["image", "audio", "document"]);
    expect(messages[0]).toMatchObject({ mediaId: "media-img-1", mimeType: "image/jpeg", body: "Is this the one?" });
    expect(messages[1]).toMatchObject({ mediaId: "media-aud-1", mimeType: "audio/ogg; codecs=opus", body: "" });
    expect(messages[2]).toMatchObject({ mediaId: "media-doc-1", filename: "receipt.pdf" });
  });

  it("parses location messages and unknown types without throwing", () => {
    const { messages } = parseWebhookPayload(
      payloadWith({
        ...baseValue,
        messages: [
          {
            from: "923001234567",
            id: "wamid.LOC1",
            timestamp: "1730900040",
            type: "location",
            location: { latitude: 31.5, longitude: 74.3, name: "Gulberg, Lahore" },
          },
          {
            from: "923001234567",
            id: "wamid.UNK1",
            timestamp: "1730900050",
            type: "order",
            order: { catalog_id: "x" },
          },
        ],
      }),
    );
    expect(messages[0]).toMatchObject({ kind: "location", body: "Gulberg, Lahore" });
    expect(messages[1]).toMatchObject({ kind: "unknown" });
  });
});

describe("webhook parser: statuses", () => {
  it("parses delivery statuses and skips unknown ones", () => {
    const { messages, statuses } = parseWebhookPayload(
      payloadWith({
        ...baseValue,
        statuses: [
          { id: "wamid.OUT1", status: "sent", timestamp: "1730900100", recipient_id: "923001234567" },
          { id: "wamid.OUT1", status: "delivered", timestamp: "1730900110", recipient_id: "923001234567" },
          { id: "wamid.OUT1", status: "read", timestamp: "1730900120", recipient_id: "923001234567" },
          { id: "wamid.OUT2", status: "failed", timestamp: "1730900130", recipient_id: "923001234567" },
          { id: "wamid.OUT3", status: "played", timestamp: "1730900140", recipient_id: "923001234567" },
        ],
      }),
    );
    expect(messages).toEqual([]);
    expect(statuses.map((s) => [s.messageId, s.status])).toEqual([
      ["wamid.OUT1", "sent"],
      ["wamid.OUT1", "delivered"],
      ["wamid.OUT1", "read"],
      ["wamid.OUT2", "failed"],
    ]);
    expect(statuses[0].timestamp).toBe(1730900100);
  });

  it("returns empty results for garbage payloads", () => {
    expect(parseWebhookPayload(null)).toEqual({ messages: [], statuses: [] });
    expect(parseWebhookPayload("nope")).toEqual({ messages: [], statuses: [] });
    expect(parseWebhookPayload({ entry: "x" })).toEqual({ messages: [], statuses: [] });
    expect(parseWebhookPayload({ entry: [{ changes: [{ value: { messages: [{ type: "text" }] } }] }] })).toEqual({
      messages: [],
      statuses: [],
    });
  });
});

describe("webhook parser: account identity metadata", () => {
  const inbound = {
    id: "fixture.inbound", from: "15550005555", timestamp: "1730900200", type: "text",
    text: { body: "Synthetic inquiry" },
    businessAccountId: "777", destinationPhoneNumberId: "888",
  };
  const status = {
    id: "fixture.outbound", status: "delivered", timestamp: "1730900201", recipient_id: "15550006666",
    businessAccountId: "777", destinationPhoneNumberId: "888",
  };
  const change = (metadata?: unknown) => ({
    field: "messages", value: { metadata, messages: [inbound], statuses: [status] },
  });

  it("takes precise decimal strings from each containing entry and change, not message fields", () => {
    const { messages, statuses } = parseWebhookPayload({
      object: "whatsapp_business_account",
      entry: [
        { id: "99999999999999999999", changes: [
          change({ phone_number_id: "15550007777" }),
          change({ phone_number_id: "55555555555555555555" }),
          change({ display_phone_number: "15550009999" }),
        ] },
        { id: "2222", changes: [change({ phone_number_id: "3333" })] },
      ],
    });
    for (const events of [messages, statuses]) {
      expect(events.map(e => [e.businessAccountId, e.destinationPhoneNumberId])).toEqual([
        ["99999999999999999999", "15550007777"],
        ["99999999999999999999", "55555555555555555555"],
        ["99999999999999999999", undefined],
        ["2222", "3333"],
      ]);
      expect(events[2]).not.toHaveProperty("destinationPhoneNumberId");
    }
  });

  it("leaves malformed or missing IDs absent without discarding ordinary events", () => {
    for (const bad of [undefined, null, 123, "0", "0101", "1e4", " 123", "123\n", "-5", "9".repeat(21), ["123"], { id: "123" }]) {
      const { messages, statuses } = parseWebhookPayload({
        object: "whatsapp_business_account", entry: [{ id: bad, changes: [change({ phone_number_id: bad })] }],
      });
      expect(messages).toHaveLength(1);
      expect(statuses).toHaveLength(1);
      for (const event of [...messages, ...statuses]) {
        expect(event).not.toHaveProperty("businessAccountId");
        expect(event).not.toHaveProperty("destinationPhoneNumberId");
      }
    }
    const partial = parseWebhookPayload({
      object: "whatsapp_business_account", entry: [{ changes: [change({ phone_number_id: "123" })] }],
    });
    for (const event of [...partial.messages, ...partial.statuses]) {
      expect(event.destinationPhoneNumberId).toBe("123");
      expect(event).not.toHaveProperty("businessAccountId");
    }
  });

  it("never promotes unrecognized envelopes to scoped event metadata", () => {
    const { messages, statuses } = parseWebhookPayload({
      object: "different_product", entry: [{ id: "123", changes: [change({ phone_number_id: "456" })] }],
    });
    expect(messages).toHaveLength(1);
    expect(statuses).toHaveLength(1);
    for (const event of [...messages, ...statuses]) {
      expect(event).not.toHaveProperty("businessAccountId");
      expect(event).not.toHaveProperty("destinationPhoneNumberId");
    }
  });
});
