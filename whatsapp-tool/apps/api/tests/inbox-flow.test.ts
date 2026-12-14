import { describe, expect, it } from "vitest";
import type { WsEvent } from "@wat/shared";
import type { AppConfig } from "../src/config/env";
import { AuthService, seedOwner } from "../src/auth/auth.service";
import { createMemoryRepositories } from "../src/db/memory.repositories";
import { EventHub } from "../src/ws/event-hub";
import { InboxService } from "../src/inbox/inbox.service";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";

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
      graphVersion: "v26.0",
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

async function setup() {
  const config = makeConfig();
  const repos = createMemoryRepositories();
  const events: WsEvent[] = [];
  const hub = new EventHub();
  hub.subscribe((e) => events.push(e));
  const adapter = new StubWhatsAppAdapter();
  const inbox = new InboxService(repos, adapter, hub);
  return { config, repos, events, adapter, inbox };
}

const textEvent = {
  messageId: "wamid.IN1",
  from: "923001234567",
  profileName: "Ayesha Khan",
  kind: "text" as const,
  body: "Hi, is size 38 available?",
  timestamp: 1730900000,
  raw: {},
};

describe("owner auth", () => {
  it("seeds the owner and verifies credentials", async () => {
    const { config, repos } = await setup();
    await seedOwner(repos.users, config);
    expect(await repos.users.count()).toBe(1);

    // The stored value is a scrypt hash, never the plain password.
    const stored = await repos.users.findByEmail("owner@example.com");
    expect(stored?.passwordHash).toMatch(/^scrypt\$/);
    expect(stored?.passwordHash).not.toContain("correct horse");

    const auth = new AuthService(config, repos.users);
    const ok = await auth.login("owner@example.com", "correct horse battery");
    expect(ok?.user.email).toBe("owner@example.com");
    expect(ok?.token).toBeTruthy();
    expect(auth.verifyToken(ok!.token)?.email).toBe("owner@example.com");

    expect(await auth.login("owner@example.com", "wrong password")).toBeNull();
    expect(await auth.login("nobody@example.com", "correct horse battery")).toBeNull();

    // Seeding twice does not duplicate the owner.
    await seedOwner(repos.users, config);
    expect(await repos.users.count()).toBe(1);
  });
});

describe("inbox message flow", () => {
  it("stores an inbound message, builds contact + conversation, counts unread once", async () => {
    const { repos, events, inbox } = await setup();
    await inbox.handleInbound(textEvent);

    const contact = await repos.contacts.findByWaId("923001234567");
    expect(contact?.displayName).toBe("Ayesha Khan");

    const conversations = await inbox.listConversations();
    expect(conversations).toHaveLength(1);
    expect(conversations[0]).toMatchObject({
      waId: "923001234567",
      displayName: "Ayesha Khan",
      unreadCount: 1,
      state: "awaiting_owner",
    });

    const messages = await inbox.listMessages(conversations[0].id);
    expect(messages).toHaveLength(1);
    expect(messages?.[0]).toMatchObject({ id: "wamid.IN1", direction: "inbound", kind: "text", status: "received" });
    expect(events.filter((e) => e.type === "message.created")).toHaveLength(1);

    // Webhook retry with the same engine id: no duplicate, no extra unread.
    await inbox.handleInbound(textEvent);
    expect(await inbox.listMessages(conversations[0].id)).toHaveLength(1);
    expect((await inbox.listConversations())[0].unreadCount).toBe(1);
  });

  it("sends an owner reply through the adapter and tracks its status", async () => {
    const { adapter, inbox } = await setup();
    await inbox.handleInbound(textEvent);
    const [conversation] = await inbox.listConversations();

    const sent = await inbox.sendMessage(conversation.id, "Yes, size 38 is in stock.");
    expect(sent).toMatchObject({ direction: "outbound", kind: "text", status: "sent" });
    expect(adapter.sent).toEqual([
      { kind: "text", to: "923001234567", body: "Yes, size 38 is in stock." },
    ]);

    await inbox.handleStatus({ messageId: sent!.id, status: "delivered", timestamp: 1730900100, raw: {} });
    await inbox.handleStatus({ messageId: sent!.id, status: "read", timestamp: 1730900200, raw: {} });
    // A late "delivered" must not downgrade a read message.
    await inbox.handleStatus({ messageId: sent!.id, status: "delivered", timestamp: 1730900300, raw: {} });

    const messages = await inbox.listMessages(conversation.id);
    const outbound = messages?.find((m) => m.id === sent!.id);
    expect(outbound?.status).toBe("read");
    expect((await inbox.listConversations())[0].state).toBe("awaiting_customer");
  });

  it("stores inbound media messages with their media id", async () => {
    const { inbox } = await setup();
    await inbox.handleInbound({
      messageId: "wamid.IMG1",
      from: "923009999999",
      profileName: "Fatima",
      kind: "image",
      body: "Is this dress available?",
      mediaId: "media-img-1",
      mimeType: "image/jpeg",
      timestamp: 1730900500,
      raw: {},
    });
    const [conversation] = await inbox.listConversations();
    const messages = await inbox.listMessages(conversation.id);
    expect(messages?.[0]).toMatchObject({
      kind: "image",
      mediaId: "media-img-1",
      mimeType: "image/jpeg",
      body: "Is this dress available?",
    });
  });

  it("marks a conversation read", async () => {
    const { inbox } = await setup();
    await inbox.handleInbound(textEvent);
    const [conversation] = await inbox.listConversations();
    const updated = await inbox.markRead(conversation.id);
    expect(updated?.unreadCount).toBe(0);
    expect(await inbox.markRead("does-not-exist")).toBeNull();
    expect(await inbox.sendMessage("does-not-exist", "hi")).toBeNull();
  });
});
