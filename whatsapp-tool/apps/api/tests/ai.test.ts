import { describe, expect, it } from "vitest";
import type { AppConfig } from "../src/config/env";
import { buildApp, type BuiltApp } from "../src/app";
import { createMemoryRepositories } from "../src/db/memory.repositories";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";
import { FixtureStoreBackend } from "../src/store/store.backend";
import type { InboundMessageEvent } from "../src/whatsapp/whatsapp.adapter";
import {
  createAiProviders,
  HttpAiProviders,
  type AiProviders,
} from "../src/ai/providers";
import { ASSISTANT_SYSTEM_PROMPT, buildChatMessages, validateGrounding } from "../src/ai/grounding";

// Phase 4 AI layer tests. Everything runs on fixture providers and the stub
// WhatsApp adapter: no real AI, Meta or store calls anywhere.

function makeConfig(): AppConfig {
  return {
    port: 4000,
    nodeEnv: "test",
    isProduction: false,
    databaseUrl: "",
    redisUrl: "",
    jwtSecret: "test-secret",
    owner: { email: "owner@example.com", password: "correct horse battery" },
    whatsapp: {
      token: "",
      phoneNumberId: "",
      businessAccountId: "",
      verifyToken: "",
      appSecret: "",
      graphVersion: "v21.0",
    },
    store: { apiBaseUrl: "", apiKey: "", name: "Test Store", deliveryFee: 200, freeDeliveryAbove: 3000 },
    ai: {
      mode: "fixture",
      apiBaseUrl: "",
      apiKey: "",
      chatModel: "fixture-chat",
      sttModel: "fixture-stt",
      ttsModel: "fixture-tts",
      ttsVoice: "fixture",
      visionModel: "fixture-vision",
      ocrModel: "fixture-ocr",
      paymentFreshnessMinutes: 1440,
      amountTolerance: 0,
    },
    hardening: {
      loginRateMax: 1000,
      loginRateWindowMs: 900000,
      webhookRateMax: 100000,
      webhookRateWindowMs: 60000,
      apiRateMax: 100000,
      apiRateWindowMs: 60000,
      jsonBodyLimit: "1mb",
      mediaMaxBytes: 26214400,
      shutdownTimeoutMs: 10000,
    },
  };
}

const WA = "923005555555";
let seq = 0;

function event(partial: Partial<InboundMessageEvent> & { kind: InboundMessageEvent["kind"] }): InboundMessageEvent {
  seq += 1;
  return {
    messageId: `wamid.AI${seq}`,
    from: WA,
    profileName: "Ayesha Test",
    body: "",
    timestamp: Math.floor(Date.now() / 1000),
    raw: {},
    ...partial,
  };
}

async function setup(aiProviders?: AiProviders): Promise<{
  built: BuiltApp;
  stub: StubWhatsAppAdapter;
  repos: ReturnType<typeof createMemoryRepositories>;
}> {
  const config = makeConfig();
  const repos = createMemoryRepositories();
  const stub = new StubWhatsAppAdapter();
  const built = buildApp({
    config,
    whatsapp: stub,
    repos,
    storeBackend: new FixtureStoreBackend(),
    ...(aiProviders ? { aiProviders } : {}),
  });
  await built.store.catalog.sync();
  return { built, stub, repos };
}

async function conversationId(repos: ReturnType<typeof createMemoryRepositories>): Promise<string> {
  const conversation = await repos.conversations.findByWaId(WA);
  if (!conversation) throw new Error("conversation missing");
  return conversation.id;
}

describe("grounding validation", () => {
  it("flags amounts that are not in the retrieved context and passes real ones", () => {
    const context = "PRODUCT: TEST Product Alpha | price: PKR 1500 | stock: in stock";
    expect(validateGrounding("It costs PKR 1500.", context)).toEqual([]);
    const flags = validateGrounding("It costs PKR 9999 today.", context);
    expect(flags.length).toBeGreaterThan(0);
    expect(flags[0]).toContain("9999");
    // Small numbers (quantities, days) are not treated as prices.
    expect(validateGrounding("Delivery takes 2 to 4 working days.", context)).toEqual([]);
  });
});

describe("assistant language", () => {
  it("is told to answer Pakistani customers in Roman Urdu, and still to hand over when unsure", () => {
    expect(ASSISTANT_SYSTEM_PROMPT).toContain("Roman Urdu");
    expect(ASSISTANT_SYSTEM_PROMPT).toContain("Pakistani");
    expect(ASSISTANT_SYSTEM_PROMPT).toContain("HANDOVER");
    const messages = buildChatMessages("Yeh kitne ka hai?", "PRODUCT: TEST Product Alpha | price: PKR 1500");
    expect(messages[0].content).toBe(ASSISTANT_SYSTEM_PROMPT);
    expect(messages[1].content).toContain("Yeh kitne ka hai?");
  });
});

describe("assistant text pipeline (draft mode first)", () => {
  it("creates a grounded pending draft and sends only after owner approval", async () => {
    const { built, stub, repos } = await setup();
    expect(await built.ai.assistant.getDraftMode()).toBe(true);

    await built.inbox.handleInbound(
      event({ kind: "text", body: "What is the price of TEST Product Alpha?" }),
    );
    const convId = await conversationId(repos);
    const drafts = await repos.drafts.list({ status: "pending", conversationId: convId });
    expect(drafts).toHaveLength(1);
    expect(drafts[0].kind).toBe("text_reply");
    expect(drafts[0].text).toContain("PKR 1500");
    expect(drafts[0].groundingFlags).toEqual([]);
    // Draft mode: nothing was sent to the customer yet.
    expect(stub.sent.filter((s) => s.to === WA)).toHaveLength(0);

    const sent = await built.ai.assistant.approveDraft(drafts[0].id);
    expect(sent.status).toBe("sent");
    expect(stub.sent.some((s) => s.kind === "text" && s.to === WA && (s.body ?? "").includes("PKR 1500"))).toBe(true);

    // A decided draft cannot be approved or rejected again.
    await expect(built.ai.assistant.approveDraft(drafts[0].id)).rejects.toMatchObject({ httpStatus: 409 });
  });

  it("answers delivery questions from the seeded FAQ knowledge", async () => {
    const { built, repos } = await setup();
    await built.inbox.handleInbound(event({ kind: "text", body: "How long does delivery take?" }));
    const convId = await conversationId(repos);
    const drafts = await repos.drafts.list({ conversationId: convId });
    expect(drafts).toHaveLength(1);
    expect(drafts[0].text).toContain("2 to 4 working days");
    expect(drafts[0].groundingFlags).toEqual([]);
    // The FAQ set was seeded into the knowledge base.
    const knowledge = await repos.knowledge.list();
    expect(knowledge.length).toBeGreaterThanOrEqual(4);
  });

  it("hands the conversation to the owner when the data cannot answer", async () => {
    const { built, repos } = await setup();
    await built.inbox.handleInbound(event({ kind: "text", body: "What is the meaning of life?" }));
    const convId = await conversationId(repos);
    expect(await repos.drafts.list({ conversationId: convId })).toHaveLength(0);
    const conversation = await repos.conversations.findById(convId);
    expect(conversation?.state).toBe("handed_to_owner");
  });

  it("never auto-sends a flagged (hallucinated price) draft, even with auto-send on", async () => {
    const config = makeConfig();
    const providers = createAiProviders(config);
    providers.chat = {
      kind: "liar-fixture",
      complete: async () => "TEST Product Alpha costs PKR 9999 if you order today.",
    };
    const { built, stub, repos } = await setup(providers);

    // First message creates the conversation; then the owner enables
    // auto-send for it and turns draft mode off.
    await built.inbox.handleInbound(event({ kind: "text", body: "hello" }));
    const convId = await conversationId(repos);
    await built.ai.assistant.setDraftMode(false);
    await built.ai.assistant.setAutoSend(convId, true);
    await repos.drafts.list({ conversationId: convId }); // greeting draft exists

    await built.inbox.handleInbound(
      event({ kind: "text", body: "What is the price of TEST Product Alpha?" }),
    );
    const drafts = await repos.drafts.list({ conversationId: convId, status: "pending" });
    const flagged = drafts.find((d) => d.text.includes("9999"));
    expect(flagged).toBeDefined();
    expect(flagged!.groundingFlags.length).toBeGreaterThan(0);
    expect(stub.sent.filter((s) => (s.body ?? "").includes("9999"))).toHaveLength(0);
  });
});

describe("voice pipeline", () => {
  it("transcribes a voice note, drafts a voice reply, and sends audio on approval", async () => {
    const { built, stub, repos } = await setup();
    stub.setMediaFixture(
      "media-voice-1",
      Buffer.from("FIXTURE-STT: What is the price of TEST Product Alpha?"),
      "audio/ogg; codecs=opus",
    );
    await built.inbox.handleInbound(
      event({ kind: "audio", mediaId: "media-voice-1", mimeType: "audio/ogg; codecs=opus" }),
    );
    const convId = await conversationId(repos);
    const drafts = await repos.drafts.list({ conversationId: convId, status: "pending" });
    expect(drafts).toHaveLength(1);
    expect(drafts[0].kind).toBe("voice_reply");
    expect(drafts[0].transcript).toBe("What is the price of TEST Product Alpha?");
    expect(drafts[0].text).toContain("PKR 1500");

    const sent = await built.ai.assistant.approveDraft(drafts[0].id);
    expect(sent.status).toBe("sent");
    expect(stub.sent.some((s) => s.kind === "audio" && s.to === WA)).toBe(true);
    const messages = await repos.messages.listByConversation(convId);
    expect(messages.some((m) => m.kind === "audio" && m.direction === "outbound")).toBe(true);
  });
});

describe("photo pipeline", () => {
  it("drafts a catalogue-priced reply for a high-confidence match", async () => {
    const { built, stub, repos } = await setup();
    stub.setMediaFixture("media-photo-1", Buffer.from("FIXTURE-VISION: test-prod-beta:0.92"), "image/jpeg");
    await built.inbox.handleInbound(event({ kind: "image", mediaId: "media-photo-1", mimeType: "image/jpeg" }));
    const convId = await conversationId(repos);
    const drafts = await repos.drafts.list({ conversationId: convId });
    expect(drafts).toHaveLength(1);
    expect(drafts[0].kind).toBe("photo_match");
    expect(drafts[0].text).toContain("TEST Product Beta");
    expect(drafts[0].text).toContain("PKR 2200");
    expect(drafts[0].groundingFlags).toEqual([]);
  });

  it("asks for clarification without prices on a low-confidence match", async () => {
    const { built, stub, repos } = await setup();
    stub.setMediaFixture("media-photo-2", Buffer.from("FIXTURE-VISION: test-prod-beta:0.3"), "image/jpeg");
    await built.inbox.handleInbound(event({ kind: "image", mediaId: "media-photo-2", mimeType: "image/jpeg" }));
    const convId = await conversationId(repos);
    const drafts = await repos.drafts.list({ conversationId: convId });
    expect(drafts).toHaveLength(1);
    expect(drafts[0].text).toContain("saaf pehchan nahi saki");
    expect(drafts[0].text).toContain("TEST Product Beta");
    expect(drafts[0].text).not.toContain("2200");
  });
});

describe("payment verification (human gate)", () => {
  async function pendingOrder(built: BuiltApp) {
    return built.store.orders.createOrder({
      waId: WA,
      customerName: "Ayesha Test",
      items: [{ productId: "test-prod-alpha", quantity: 1 }],
      source: "api",
    });
  }

  it("matches a screenshot to a pending order but marks paid ONLY after owner approval", async () => {
    const { built, stub, repos } = await setup();
    const order = await pendingOrder(built);
    expect(order.total).toBe(1700);
    expect(order.paymentStatus).toBe("unpaid");

    const nowIso = new Date().toISOString();
    stub.setMediaFixture("media-pay-1", Buffer.from(`FIXTURE-OCR: amount=1700; time=${nowIso}`), "image/png");
    await built.inbox.handleInbound(event({ kind: "image", mediaId: "media-pay-1", mimeType: "image/png" }));

    const records = await repos.paymentVerifications.list({ status: "awaiting_owner" });
    expect(records).toHaveLength(1);
    expect(records[0].verdict).toBe("match");
    expect(records[0].fresh).toBe(true);
    expect(records[0].matchedOrderId).toBe(order.id);
    expect(records[0].amountDetected).toBe(1700);

    // The gate: still unpaid until the owner decides.
    expect((await repos.orders.findById(order.id))?.paymentStatus).toBe("unpaid");

    const approved = await built.ai.payments.approve(records[0].id);
    expect(approved.status).toBe("approved");
    expect((await repos.orders.findById(order.id))?.paymentStatus).toBe("paid");
    await expect(built.ai.payments.approve(records[0].id)).rejects.toMatchObject({ httpStatus: 409 });
  });

  it("creates the order for a standalone payer only after owner approval", async () => {
    const { built, stub, repos } = await setup();
    // The customer builds a cart through the WhatsApp shopping flow but
    // never checks out: shop -> pick Alpha -> add.
    await built.inbox.handleInbound(event({ kind: "text", body: "shop" }));
    await built.inbox.handleInbound(event({ kind: "text", body: "1" }));
    await built.inbox.handleInbound(event({ kind: "text", body: "add" }));
    expect(await repos.orders.list({ waId: WA })).toHaveLength(0);

    const nowIso = new Date().toISOString();
    stub.setMediaFixture("media-pay-2", Buffer.from(`FIXTURE-OCR: amount=1700; time=${nowIso}`), "image/png");
    await built.inbox.handleInbound(event({ kind: "image", mediaId: "media-pay-2", mimeType: "image/png" }));

    const records = await repos.paymentVerifications.list({ status: "awaiting_owner" });
    expect(records).toHaveLength(1);
    expect(records[0].verdict).toBe("match");
    expect(records[0].matchedOrderId).toBeUndefined();
    // Still no order exists: creation waits for the owner.
    expect(await repos.orders.list({ waId: WA })).toHaveLength(0);

    const approved = await built.ai.payments.approve(records[0].id);
    expect(approved.createdOrderId).toBeTruthy();
    const orders = await repos.orders.list({ waId: WA });
    expect(orders).toHaveLength(1);
    expect(orders[0].id).toBe(approved.createdOrderId);
    expect(orders[0].total).toBe(1700);
    expect(orders[0].paymentStatus).toBe("paid");
  });

  it("proposes no_match for a wrong amount and drafts a polite note on rejection", async () => {
    const { built, stub, repos } = await setup();
    const order = await pendingOrder(built);
    const nowIso = new Date().toISOString();
    stub.setMediaFixture("media-pay-3", Buffer.from(`FIXTURE-OCR: amount=999; time=${nowIso}`), "image/png");
    await built.inbox.handleInbound(event({ kind: "image", mediaId: "media-pay-3", mimeType: "image/png" }));

    const records = await repos.paymentVerifications.list({ status: "awaiting_owner" });
    expect(records).toHaveLength(1);
    expect(records[0].verdict).toBe("no_match");

    const rejected = await built.ai.payments.reject(records[0].id, "Amount does not match the order.");
    expect(rejected.status).toBe("rejected");
    expect((await repos.orders.findById(order.id))?.paymentStatus).toBe("unpaid");

    const convId = await conversationId(repos);
    const drafts = await repos.drafts.list({ conversationId: convId });
    const note = drafts.find((d) => d.kind === "payment_note");
    expect(note).toBeDefined();
    expect(note!.status).toBe("pending");
  });

  it("flags a stale screenshot as not fresh with an uncertain verdict", async () => {
    const { built, stub, repos } = await setup();
    await pendingOrder(built);
    const staleIso = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    stub.setMediaFixture("media-pay-4", Buffer.from(`FIXTURE-OCR: amount=1700; time=${staleIso}`), "image/png");
    await built.inbox.handleInbound(event({ kind: "image", mediaId: "media-pay-4", mimeType: "image/png" }));

    const records = await repos.paymentVerifications.list({ status: "awaiting_owner" });
    expect(records).toHaveLength(1);
    expect(records[0].fresh).toBe(false);
    expect(records[0].verdict).toBe("uncertain");
  });
});

describe("HTTP provider skeleton (fake fetch, no network)", () => {
  it("talks to an OpenAI-compatible API for chat and OCR", async () => {
    const config = makeConfig();
    config.ai = {
      ...config.ai,
      mode: "http",
      apiBaseUrl: "https://ai.example.invalid/v1",
      apiKey: "test-key-not-real",
      chatModel: "chat-x",
      ocrModel: "ocr-x",
    };
    const calls: Array<{ url: string; body: string }> = [];
    const fakeFetch = async (url: string, init?: { body?: string | FormData }) => {
      const bodyText = typeof init?.body === "string" ? init.body : "";
      calls.push({ url, body: bodyText });
      const isOcr = bodyText.includes("transaction");
      const content = isOcr
        ? JSON.stringify({ amount: 1700, transactionTime: "2026-11-04T10:00:00.000Z", note: "read ok" })
        : "Hello from the fake model.";
      return {
        ok: true,
        status: 200,
        json: async () => ({ choices: [{ message: { content } }] }),
        text: async () => content,
        arrayBuffer: async () => new ArrayBuffer(0),
      };
    };
    const providers = new HttpAiProviders(config, fakeFetch as never);
    expect(providers.kind).toBe("http");

    const reply = await providers.complete([{ role: "user", content: "hi" }]);
    expect(reply).toBe("Hello from the fake model.");
    expect(calls[0].url).toBe("https://ai.example.invalid/v1/chat/completions");

    const reading = await providers.readPaymentScreenshot(Buffer.from("img"), "image/png");
    expect(reading.amount).toBe(1700);
    expect(reading.transactionTime).toBe("2026-11-04T10:00:00.000Z");
  });

  it("createAiProviders stays on fixtures unless http mode has a base URL", () => {
    const config = makeConfig();
    expect(createAiProviders(config).chat.kind).toBe("fixture");
    config.ai.mode = "http";
    expect(createAiProviders(config).chat.kind).toBe("fixture");
    config.ai.apiBaseUrl = "https://ai.example.invalid/v1";
    expect(createAiProviders(config).chat.kind).toBe("http");
  });
});
