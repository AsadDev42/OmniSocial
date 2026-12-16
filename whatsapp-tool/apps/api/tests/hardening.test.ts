// Phase 5 hardening tests: config validation, log redaction, rate limiting,
// readiness/metrics/audit endpoints, security headers, body-size guards, the
// central error envelope, and the human-takeover hard stop (bot_muted).
// Everything runs in memory with the stub adapter; no network, no secrets.

import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import jwt from "jsonwebtoken";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AppConfig } from "../src/config/env";
import { validateConfig } from "../src/config/validate";
import { redactString, redactValue } from "../src/lib/logger";
import { createRateLimiter } from "../src/lib/rate-limit";
import { buildApp } from "../src/app";
import { createMemoryRepositories } from "../src/db/index";
import { AuthService, seedOwner } from "../src/auth/auth.service";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";
import { CloudApiAdapter } from "../src/whatsapp/cloud-api.adapter";
import { FixtureStoreBackend } from "../src/store/store.backend";
import type { InboundMessageEvent } from "../src/whatsapp/whatsapp.adapter";

function makeConfig(patch: Partial<AppConfig> = {}): AppConfig {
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
    ...patch,
  };
}

describe("config validation", () => {
  it("accepts the zero-secret development config with warnings, no errors", () => {
    const result = validateConfig(makeConfig());
    expect(result.errors).toEqual([]);
    expect(result.warnings.join(" ").toLowerCase()).toContain("stub engine");
  });

  it("fails loudly on half-configured WhatsApp credentials", () => {
    const config = makeConfig();
    config.whatsapp.token = "token-only";
    const result = validateConfig(config);
    expect(result.errors.join(" ")).toContain("WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID");
  });

  it("requires the app secret and verify token with the Cloud API engine", () => {
    const config = makeConfig();
    config.whatsapp.token = "tok";
    config.whatsapp.phoneNumberId = "123";
    const result = validateConfig(config);
    expect(result.errors.join(" ")).toContain("WHATSAPP_APP_SECRET");
    expect(result.errors.join(" ")).toContain("WHATSAPP_VERIFY_TOKEN");
    config.whatsapp.appSecret = "secret";
    config.whatsapp.verifyToken = "verify";
    expect(validateConfig(config).errors).toEqual([]);
  });

  it("requires a strong JWT secret in production and API credentials for http AI", () => {
    const prod = makeConfig({ isProduction: true, nodeEnv: "production", jwtSecret: "" });
    expect(validateConfig(prod).errors.join(" ")).toContain("JWT_SECRET");
    prod.jwtSecret = "short";
    expect(validateConfig(prod).errors.join(" ")).toContain("at least 32 characters");
    prod.jwtSecret = "a".repeat(40);
    prod.ai.mode = "http";
    const errors = validateConfig(prod).errors.join(" ");
    expect(errors).toContain("AI_API_BASE_URL");
    expect(errors).toContain("AI_API_KEY");
  });

  it("rejects non-numeric and out-of-range numbers", () => {
    const config = makeConfig({ port: Number.NaN });
    expect(validateConfig(config).errors.join(" ")).toContain("PORT");
    const fee = makeConfig();
    fee.store.deliveryFee = -5;
    expect(validateConfig(fee).errors.join(" ")).toContain("STORE_DELIVERY_FEE");
  });
});

describe("log redaction", () => {
  it("redacts secret-shaped keys, bearer tokens and JWTs", () => {
    const out = redactValue({
      token: "abc123",
      nested: { whatsappToken: "zzz", note: "ok" },
      header: "Bearer abc.def.ghi",
      jwt: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signature-part",
    }) as Record<string, unknown>;
    expect(out.token).toBe("[redacted]");
    expect((out.nested as Record<string, unknown>).whatsappToken).toBe("[redacted]");
    expect((out.nested as Record<string, unknown>).note).toBe("ok");
    expect(String(out.header)).not.toContain("abc.def.ghi");
    expect(String(out.jwt)).not.toContain("eyJ");
    expect(redactString("Authorization: Bearer xyz12345")).toBe("Authorization: Bearer [redacted]");
  });
});

describe("rate limiter", () => {
  function fakeReqRes(ip: string) {
    const headers = new Map<string, string>();
    const res = {
      statusCode: 200,
      body: undefined as unknown,
      setHeader: (k: string, v: string) => headers.set(k, v),
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(payload: unknown) {
        this.body = payload;
        return this;
      },
    };
    return { req: { ip } as never, res: res as never, rawRes: res, headers };
  }

  it("allows up to the cap, then answers 429 with Retry-After", () => {
    const limiter = createRateLimiter({ name: "test", max: 2, windowMs: 60000 });
    const first = fakeReqRes("1.2.3.4");
    let passed = 0;
    const next = () => {
      passed += 1;
    };
    limiter(first.req, first.res, next);
    limiter(first.req, first.res, next);
    expect(passed).toBe(2);
    const third = fakeReqRes("1.2.3.4");
    limiter(third.req, third.res, next);
    expect(passed).toBe(2);
    expect(third.rawRes.statusCode).toBe(429);
    expect(Number(third.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((third.rawRes.body as { error: { code: string } }).error.code).toBe("rate_limited");
    // A different IP has its own bucket.
    const other = fakeReqRes("5.6.7.8");
    limiter(other.req, other.res, next);
    expect(passed).toBe(3);
  });
});

describe("hardened HTTP surface", () => {
  let server: Server;
  let base: string;
  let token: string;

  beforeAll(async () => {
    const config = makeConfig();
    config.hardening.jsonBodyLimit = "1kb";
    const repos = createMemoryRepositories();
    await seedOwner(repos.users, config);
    const { app } = buildApp({ config, whatsapp: new StubWhatsAppAdapter(), repos });
    server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const login = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "owner@example.com", password: "correct horse battery" }),
    });
    token = ((await login.json()) as { token: string }).token;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  const auth = () => ({ Authorization: `Bearer ${token}`, "Content-Type": "application/json" });

  it("serves /ready distinguishing stub mode and memory database", async () => {
    const res = await fetch(`${base}/ready`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      status: string;
      mode: string;
      checks: { database: string; whatsappEngine: string };
      configWarnings: string[];
    };
    expect(body.status).toBe("ready");
    expect(body.mode).toBe("stub");
    expect(body.checks.database).toBe("memory");
    expect(body.checks.whatsappEngine).toBe("stub");
    expect(body.configWarnings.length).toBeGreaterThan(0);
  });

  it("sets security headers and a request id, and hides x-powered-by", async () => {
    const res = await fetch(`${base}/health`);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("x-request-id")).toBeTruthy();
    expect(res.headers.get("x-powered-by")).toBeNull();
  });

  it("guards /metrics and /audit, and the login lands in the audit log", async () => {
    expect((await fetch(`${base}/metrics`)).status).toBe(401);
    expect((await fetch(`${base}/audit`)).status).toBe(401);
    const metrics = await fetch(`${base}/metrics`, { headers: auth() });
    expect(metrics.status).toBe(200);
    const body = (await metrics.json()) as { mode: string; conversations: { total: number } };
    expect(body.mode).toBe("stub");
    expect(body.conversations.total).toBe(0);

    const audit = await fetch(`${base}/audit`, { headers: auth() });
    const entries = ((await audit.json()) as { entries: Array<{ action: string; actor: string }> }).entries;
    expect(entries.some((e) => e.action === "auth.login" && e.actor === "owner")).toBe(true);
  });

  it("renders malformed JSON as a precise 400 and oversized bodies as 413", async () => {
    const bad = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not json",
    });
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as { error: { code: string } }).error.code).toBe("invalid_json");

    const big = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "a@b.c", password: "x".repeat(4096) }),
    });
    expect(big.status).toBe(413);
    expect(((await big.json()) as { error: { code: string } }).error.code).toBe("payload_too_large");
  });

  it("answers unknown routes with the standard 404 envelope", async () => {
    const res = await fetch(`${base}/no-such-route`);
    expect(res.status).toBe(404);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("not_found");
  });
});

describe("login rate limiting over HTTP", () => {
  it("throttles repeated login attempts per IP", async () => {
    const config = makeConfig();
    config.hardening.loginRateMax = 3;
    const repos = createMemoryRepositories();
    await seedOwner(repos.users, config);
    const { app } = buildApp({ config, whatsapp: new StubWhatsAppAdapter(), repos });
    const limited = createServer(app);
    await new Promise<void>((resolve) => limited.listen(0, "127.0.0.1", resolve));
    const limitedBase = `http://127.0.0.1:${(limited.address() as AddressInfo).port}`;
    const attempt = () =>
      fetch(`${limitedBase}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "owner@example.com", password: "wrong" }),
      });
    expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(401);
    expect((await attempt()).status).toBe(401);
    const fourth = await attempt();
    expect(fourth.status).toBe(429);
    expect(fourth.headers.get("retry-after")).toBeTruthy();
    await new Promise<void>((resolve) => limited.close(() => resolve()));
  });
});

const WA = "923007777777";
let seq = 0;
function event(partial: Partial<InboundMessageEvent> & { kind: InboundMessageEvent["kind"] }): InboundMessageEvent {
  seq += 1;
  return {
    messageId: `wamid.HS${seq}`,
    from: WA,
    profileName: "Hard Stop Test",
    body: "",
    timestamp: Math.floor(Date.now() / 1000),
    raw: {},
    ...partial,
  };
}

describe("human-takeover hard stop (bot_muted)", () => {
  it("stops all automation after a handover until the owner replies", async () => {
    const config = makeConfig();
    const repos = createMemoryRepositories();
    const stub = new StubWhatsAppAdapter();
    const built = buildApp({
      config,
      whatsapp: stub,
      repos,
      storeBackend: new FixtureStoreBackend(),
    });
    await built.store.catalog.sync();

    // An unanswerable question hands the chat to the owner.
    await built.inbox.handleInbound(event({ kind: "text", body: "What is the meaning of life?" }));
    const conversation = await repos.conversations.findByWaId(WA);
    expect(conversation).not.toBeNull();
    expect(conversation?.state).toBe("handed_to_owner");
    expect(conversation?.botMuted).toBe(true);

    // A perfectly answerable question now produces NOTHING: no draft, no send.
    await built.inbox.handleInbound(
      event({ kind: "text", body: "What is the price of TEST Product Alpha?" }),
    );
    expect(await repos.drafts.list({ conversationId: conversation!.id })).toHaveLength(0);
    expect(stub.sent.filter((s) => s.to === WA)).toHaveLength(0);
    // ...but the message itself is stored for the owner.
    const thread = await repos.messages.listByConversation(conversation!.id);
    expect(thread.some((m) => (m.body ?? "").includes("TEST Product Alpha"))).toBe(true);

    // The owner replies: takeover ends, automation resumes.
    await built.inbox.sendMessage(conversation!.id, "Let me check that for you myself.");
    const after = await repos.conversations.findById(conversation!.id);
    expect(after?.botMuted).toBe(false);

    await built.inbox.handleInbound(
      event({ kind: "text", body: "What is the price of TEST Product Alpha?" }),
    );
    expect(await repos.drafts.list({ conversationId: conversation!.id })).toHaveLength(1);
  });

  it("manual mute/unmute via the inbox service also gates automation", async () => {
    const config = makeConfig();
    const repos = createMemoryRepositories();
    const stub = new StubWhatsAppAdapter();
    const built = buildApp({
      config,
      whatsapp: stub,
      repos,
      storeBackend: new FixtureStoreBackend(),
    });
    await built.store.catalog.sync();

    await built.inbox.handleInbound(event({ kind: "text", body: "hello" }));
    const conversation = await repos.conversations.findByWaId(WA);
    // The opening "hello" already produced its own draft; the mute gate is
    // judged by whether the count moves afterwards.
    const baseline = (await repos.drafts.list({ conversationId: conversation!.id })).length;
    const muted = await built.inbox.setBotMuted(conversation!.id, true);
    expect(muted?.botMuted).toBe(true);
    expect(muted?.state).toBe("handed_to_owner");

    await built.inbox.handleInbound(
      event({ kind: "text", body: "What is the price of TEST Product Alpha?" }),
    );
    expect(await repos.drafts.list({ conversationId: conversation!.id })).toHaveLength(baseline);

    const unmuted = await built.inbox.setBotMuted(conversation!.id, false);
    expect(unmuted?.botMuted).toBe(false);
    await built.inbox.handleInbound(
      event({ kind: "text", body: "What is the price of TEST Product Alpha?" }),
    );
    expect(await repos.drafts.list({ conversationId: conversation!.id })).toHaveLength(baseline + 1);

    expect(await built.inbox.setBotMuted("missing-id", true)).toBeNull();
  });
});

describe("concurrent double-approval races", () => {
  it("two simultaneous draft approvals send exactly once", async () => {
    const config = makeConfig();
    const repos = createMemoryRepositories();
    const stub = new StubWhatsAppAdapter();
    const built = buildApp({
      config,
      whatsapp: stub,
      repos,
      storeBackend: new FixtureStoreBackend(),
    });
    await built.store.catalog.sync();
    await built.inbox.handleInbound(
      event({ kind: "text", body: "What is the price of TEST Product Alpha?" }),
    );
    const conversation = await repos.conversations.findByWaId(WA);
    const drafts = await repos.drafts.list({ status: "pending", conversationId: conversation!.id });
    expect(drafts).toHaveLength(1);
    const results = await Promise.allSettled([
      built.ai.assistant.approveDraft(drafts[0].id),
      built.ai.assistant.approveDraft(drafts[0].id),
    ]);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(stub.sent.filter((s) => s.to === WA)).toHaveLength(1);
  });

  it("two simultaneous payment approvals create exactly one order", async () => {
    const config = makeConfig();
    const repos = createMemoryRepositories();
    const stub = new StubWhatsAppAdapter();
    const built = buildApp({
      config,
      whatsapp: stub,
      repos,
      storeBackend: new FixtureStoreBackend(),
    });
    await built.store.catalog.sync();
    // Standalone payer: builds a cart in chat, never checks out, then sends
    // a payment screenshot. Approval is what creates the order.
    await built.inbox.handleInbound(event({ kind: "text", body: "shop" }));
    await built.inbox.handleInbound(event({ kind: "text", body: "1" }));
    await built.inbox.handleInbound(event({ kind: "text", body: "add" }));
    const nowIso = new Date().toISOString();
    stub.setMediaFixture(
      "media-pay-race",
      Buffer.from(`FIXTURE-OCR: amount=1700; time=${nowIso}`),
      "image/png",
    );
    await built.inbox.handleInbound(
      event({ kind: "image", mediaId: "media-pay-race", mimeType: "image/png" }),
    );
    const records = await repos.paymentVerifications.list({ status: "awaiting_owner" });
    expect(records).toHaveLength(1);
    const results = await Promise.allSettled([
      built.ai.payments.approve(records[0].id),
      built.ai.payments.approve(records[0].id),
    ]);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    expect(fulfilled).toHaveLength(1);
    expect(await repos.orders.list({ waId: WA })).toHaveLength(1);
  });
});

describe("websocket stream authentication", () => {
  it("closes unauthenticated, query-string, and disallowed-origin sockets, and serves verified header/subprotocol ones", async () => {
    const { createServer } = await import("node:http");
    const { WebSocket } = await import("ws");
    const { WsHub } = await import("../src/ws/ws.server");
    const { EventHub } = await import("../src/ws/event-hub");
    const hub = new EventHub();
    const httpServer = createServer((_req, res) => {
      res.statusCode = 404;
      res.end();
    });
    const wsHub = new WsHub(httpServer, hub, {
      verifyToken: (t) => t === "good-token",
      allowedOrigins: ["https://omni.example"],
    });
    await new Promise<void>((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
    const port = (httpServer.address() as { port: number }).port;

    const closeCode = (socket: InstanceType<typeof WebSocket>) =>
      new Promise<number>((resolve) => {
        socket.once("close", (code) => resolve(code));
        setTimeout(() => resolve(-1), 3000);
      });

    // Missing token -> 4401
    const anon = new WebSocket(`ws://127.0.0.1:${port}/ws`);
    await expect(closeCode(anon)).resolves.toBe(4401);

    // Query-string token is no longer accepted -> 4401
    const queryTok = new WebSocket(`ws://127.0.0.1:${port}/ws?token=good-token`);
    await expect(closeCode(queryTok)).resolves.toBe(4401);

    // Bad subprotocol token -> 4401
    const bad = new WebSocket(`ws://127.0.0.1:${port}/ws`, ["wat.v1", "wat.auth.nope"]);
    await expect(closeCode(bad)).resolves.toBe(4401);

    // Disallowed Origin -> 4403 even with a valid token
    const badOrigin = new WebSocket(`ws://127.0.0.1:${port}/ws`, ["wat.v1", "wat.auth.good-token"], {
      headers: { Origin: "https://evil.example" },
    });
    await expect(closeCode(badOrigin)).resolves.toBe(4403);

    // Valid Sec-WebSocket-Protocol with allowed CORS Origin -> opens and selects wat.v1 (never echoes token)
    const goodProto = new WebSocket(`ws://127.0.0.1:${port}/ws`, ["wat.v1", "wat.auth.good-token"], {
      headers: { Origin: "https://omni.example" },
    });
    await new Promise<void>((resolve, reject) => {
      goodProto.once("open", resolve);
      goodProto.once("error", reject);
    });
    expect(goodProto.protocol).toBe("wat.v1");

    // Valid Authorization header with loopback Origin -> opens
    const goodHeader = new WebSocket(`ws://127.0.0.1:${port}/ws`, {
      headers: {
        Authorization: "Bearer good-token",
        Origin: "http://localhost:5173",
      },
    });
    await new Promise<void>((resolve, reject) => {
      goodHeader.once("open", resolve);
      goodHeader.once("error", reject);
    });

    const received = new Promise<string>((resolve) => {
      goodProto.once("message", (data) => resolve(String(data)));
    });
    hub.broadcast({
      type: "message.created",
      payload: { id: "m1" },
    } as never);
    expect(await received).toContain("message.created");
    expect(wsHub.clientCount).toBe(2);
    goodProto.close();
    goodHeader.close();
    wsHub.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  });

  it("fails closed with 4401 when verifyToken is omitted", async () => {
    const { createServer } = await import("node:http");
    const { WebSocket } = await import("ws");
    const { WsHub } = await import("../src/ws/ws.server");
    const { EventHub } = await import("../src/ws/event-hub");
    const httpServer = createServer((_req, res) => {
      res.statusCode = 404;
      res.end();
    });
    const wsHub = new WsHub(httpServer, new EventHub());
    await new Promise<void>((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
    const port = (httpServer.address() as { port: number }).port;

    const socket = new WebSocket(`ws://127.0.0.1:${port}/ws`, {
      headers: { Authorization: "Bearer anything" },
    });
    const code = await new Promise<number>((resolve) => {
      socket.once("close", (c) => resolve(c));
      setTimeout(() => resolve(-1), 3000);
    });
    expect(code).toBe(4401);
    expect(wsHub.clientCount).toBe(0);
    wsHub.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  });
});

describe("auth service JWT algorithm pinning and constant-time login", () => {
  it("pins HS256 in verifyToken and rejects alg:none and non-HS256 tokens", () => {
    const config = makeConfig();
    const auth = new AuthService(config);
    const valid = auth.issueToken({ id: "owner-1", email: "owner@example.com", role: "owner" });
    expect(auth.verifyToken(valid)?.email).toBe("owner@example.com");

    // Unsigned alg:none token must be rejected
    const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(
      JSON.stringify({ sub: "owner-1", email: "owner@example.com", role: "owner" }),
    ).toString("base64url");
    expect(auth.verifyToken(`${header}.${payload}.`)).toBeNull();

    // HS512 token signed with the same secret must be rejected when HS256 is pinned
    const hs512 = jwt.sign(
      { sub: "owner-1", email: "owner@example.com", role: "owner" },
      config.jwtSecret,
      { algorithm: "HS512", expiresIn: "1h" },
    );
    expect(auth.verifyToken(hs512)).toBeNull();
  });

  it("executes dummy scrypt verification when email does not exist", async () => {
    const config = makeConfig();
    const repos = createMemoryRepositories();
    await seedOwner(repos.users, config);
    const auth = new AuthService(config, repos.users);

    // Measure both nonexistent email and wrong password: both must perform scrypt work
    const startMissing = performance.now();
    const missing = await auth.login("does-not-exist@example.com", "any-password");
    const missingMs = performance.now() - startMissing;
    expect(missing).toBeNull();
    // N=16384 scrypt takes at least several milliseconds (vs <0.2ms for an early return)
    expect(missingMs).toBeGreaterThanOrEqual(5);
  });
});

describe("media download error mapping", () => {
  it("maps provider failures to 502 and oversized media to 413, never a bare 500", async () => {
    const repos = createMemoryRepositories();
    const failing = new StubWhatsAppAdapter();
    failing.downloadMedia = async () => {
      throw new Error("Cloud API media lookup returned no download URL");
    };
    const { InboxService } = await import("../src/inbox/inbox.service");
    const { EventHub } = await import("../src/ws/event-hub");
    const inbox = new InboxService(repos, failing, new EventHub());
    await expect(inbox.downloadMedia("gone")).rejects.toMatchObject({
      code: "media_unavailable",
      httpStatus: 502,
    });
    const oversized = new StubWhatsAppAdapter();
    oversized.downloadMedia = async () => {
      throw new Error("Media m1 is 99999999 bytes, above the 26214400-byte limit");
    };
    const inbox2 = new InboxService(repos, oversized, new EventHub());
    await expect(inbox2.downloadMedia("m1")).rejects.toMatchObject({
      code: "media_too_large",
      httpStatus: 413,
    });
  });
});

describe("stub webhook verification mirrors the Cloud adapter", () => {
  it("rejects any token when none is configured, and wrong tokens otherwise", () => {
    const unconfigured = new StubWhatsAppAdapter();
    expect(unconfigured.verifyWebhook("subscribe", "anything", "42")).toBeNull();
    const configured = new StubWhatsAppAdapter("verify-me");
    expect(configured.verifyWebhook("subscribe", "verify-me", "42")).toBe("42");
    expect(configured.verifyWebhook("subscribe", "wrong", "42")).toBeNull();
    expect(configured.verifyWebhook("unsubscribe", "verify-me", "42")).toBeNull();
  });
});

describe("cloud media size cap", () => {
  it("refuses oversized media from metadata before downloading", async () => {
    const config = makeConfig();
    config.whatsapp.token = "tok";
    config.whatsapp.phoneNumberId = "1234567890";
    config.whatsapp.appSecret = "secret";
    config.whatsapp.verifyToken = "verify";
    config.hardening.mediaMaxBytes = 10;
    let calls = 0;
    const fakeFetch = (async (url: string) => {
      calls += 1;
      void url;
      return new Response(
        JSON.stringify({ url: "https://download.example/file", mime_type: "image/png", file_size: 99999 }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as typeof fetch;
    const adapter = new CloudApiAdapter(config, fakeFetch);
    await expect(adapter.downloadMedia("media-big")).rejects.toThrow(/above the 10-byte limit/);
    // Only the metadata call happened; the download URL was never fetched.
    expect(calls).toBe(1);
  });
});
