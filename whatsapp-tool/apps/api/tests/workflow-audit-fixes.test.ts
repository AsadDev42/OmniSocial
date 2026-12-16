import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import type { AppConfig } from "../src/config/env";
import { buildApp } from "../src/app";
import { createMemoryRepositories } from "../src/db/index";
import { AuthService, seedOwner } from "../src/auth/auth.service";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";
import { FixtureStoreBackend } from "../src/store/store.backend";
import { createRateLimiter } from "../src/lib/rate-limit";
import {
  FixtureChatProvider,
  FixtureOcrProvider,
  FixtureSttProvider,
  FixtureTtsProvider,
  FixtureVisionProvider,
  type AiProviders,
} from "../src/ai/providers";
import type { Request, Response } from "express";

function makeConfig(): AppConfig {
  return {
    port: 4000,
    nodeEnv: "test",
    isProduction: false,
    databaseUrl: "",
    redisUrl: "",
    jwtSecret: "test-secret-that-is-long-enough-123456",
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

async function bootApp(overrides: { aiProviders?: AiProviders; repos?: ReturnType<typeof createMemoryRepositories> } = {}) {
  const config = makeConfig();
  const repos = overrides.repos ?? createMemoryRepositories();
  await seedOwner(repos.users, config);
  const auth = new AuthService(repos.users, config.jwtSecret);
  const whatsapp = new StubWhatsAppAdapter();
  const storeBackend = new FixtureStoreBackend();
  const built = buildApp({ config, repos, auth, whatsapp, storeBackend, aiProviders: overrides.aiProviders });
  const server: Server = createServer(built.app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;
  const base = `http://127.0.0.1:${port}`;
  const loginRes = await fetch(`${base}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: config.owner.email, password: config.owner.password }),
  });
  const { token } = (await loginRes.json()) as { token: string };
  return {
    ...built,
    repos,
    whatsapp,
    base,
    token,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

describe("Workflow Audit Fixes — Companion API", () => {
  it("prevents in-flight AI auto-send from bypassing or unmuting a mid-generation human takeover", async () => {
    let releaseLlm!: () => void;
    const llmStarted = new Promise<void>((resolve) => {
      // resolved inside complete()
      void resolve;
    });
    let markStarted!: () => void;
    const started = new Promise<void>((resolve) => {
      markStarted = resolve;
    });
    const blocked = new Promise<void>((resolve) => {
      releaseLlm = resolve;
    });

    const slowProviders: AiProviders = {
      chat: {
        kind: "fixture",
        async complete() {
          markStarted();
          await blocked;
          return "Hello! We have several items in stock.";
        },
      },
      stt: new FixtureSttProvider(),
      tts: new FixtureTtsProvider(),
      vision: new FixtureVisionProvider(),
      ocr: new FixtureOcrProvider(),
    };

    const ctx = await bootApp({ aiProviders: slowProviders });
    try {
      await ctx.ai.assistant.setDraftMode(false);
      await ctx.ai.assistant.setAutoReplyAll(true);

      const inboundPromise = ctx.inbox.handleInbound({
        messageId: "wamid-race-1",
        fromWaId: "923001112233",
        profileName: "Ayesha",
        kind: "text",
        body: "Do you have sizes?",
        timestamp: Math.floor(Date.now() / 1000),
      });

      await started;
      const [conv] = await ctx.inbox.listConversations();
      expect(conv).toBeDefined();

      // Owner takes over while LLM is still generating
      await ctx.inbox.setBotMuted(conv.id, true);
      releaseLlm();
      await inboundPromise;

      const afterConv = await ctx.inbox.getConversation(conv.id);
      expect(afterConv?.botMuted).toBe(true);
      expect(afterConv?.state).toBe("handed_to_owner");

      const messages = await ctx.inbox.listMessages(conv.id);
      const outbound = (messages ?? []).filter((m) => m.direction === "outbound");
      expect(outbound).toHaveLength(0);

      const drafts = await ctx.ai.assistant.listDrafts({ conversationId: conv.id });
      expect(drafts.length).toBe(1);
      expect(drafts[0].status).toBe("pending");
      void llmStarted;
    } finally {
      await ctx.close();
    }
  });

  it("sanitizes unparseable OCR transactionTime to undefined instead of passing invalid timestamp syntax", async () => {
    const weirdOcrProviders: AiProviders = {
      chat: new FixtureChatProvider(),
      stt: new FixtureSttProvider(),
      tts: new FixtureTtsProvider(),
      vision: new FixtureVisionProvider(),
      ocr: {
        kind: "fixture",
        async readPaymentScreenshot() {
          return {
            amount: 1500,
            transactionTime: "Today 3:15pm (unparseable)",
            note: "OCR read localized date",
          };
        },
      },
    };
    const ctx = await bootApp({ aiProviders: weirdOcrProviders });
    try {
      await ctx.inbox.handleInbound({
        messageId: "wamid-ocr-1",
        fromWaId: "923009998877",
        profileName: "Bilal",
        kind: "image",
        mediaId: "media-ocr-1",
        mimeType: "image/jpeg",
        timestamp: Math.floor(Date.now() / 1000),
      });
      const records = await ctx.repos.paymentVerifications.list();
      expect(records).toHaveLength(1);
      expect(records[0].transactionTimeDetected).toBeUndefined();
      expect(records[0].fresh).toBe(false);
      expect(records[0].verdictNote).toContain("could not be parsed");
    } finally {
      await ctx.close();
    }
  });

  it("forwards unexpected async errors from store routes to Express error middleware (no hang/unhandledRejection)", async () => {
    const repos = createMemoryRepositories();
    repos.orders.list = async () => {
      throw new Error("simulated database disconnect");
    };
    const ctx = await bootApp({ repos });
    try {
      const res = await fetch(`${ctx.base}/store/orders`, {
        headers: { Authorization: `Bearer ${ctx.token}` },
      });
      expect(res.status).toBe(500);
      const body = (await res.json()) as { error?: { code?: string } };
      expect(body.error?.code).toBe("internal");
    } finally {
      await ctx.close();
    }
  });

  it("returns 400 (not 500) on non-string body fields in /auth/login and /inbox/conversations/:id/messages", async () => {
    const ctx = await bootApp();
    try {
      const badLogin = await fetch(`${ctx.base}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: 12345, password: "secret" }),
      });
      expect(badLogin.status).toBe(400);

      const badMsg = await fetch(`${ctx.base}/inbox/conversations/00000000-0000-4000-8000-000000000001/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ctx.token}` },
        body: JSON.stringify({ body: 12345 }),
      });
      expect(badMsg.status).toBe(400);
    } finally {
      await ctx.close();
    }
  });

  it("keeps createRateLimiter buckets bounded under distinct-key floods", () => {
    const limiter = createRateLimiter({ windowMs: 60_000, max: 5, name: "flood" });
    const fakeRes = {
      setHeader() {},
      status() {
        return this;
      },
      json() {},
    } as unknown as Response;
    for (let i = 0; i < 10_200; i++) {
      const req = { ip: `10.0.${Math.floor(i / 256)}.${i % 256}` } as Request;
      limiter(req, fakeRes, () => {});
    }
    expect(limiter.bucketCount()).toBeLessThanOrEqual(10_000);
  });
});
