import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config/env";
import { createMemoryRepositories } from "../src/db/memory.repositories";
import { FixtureStoreBackend } from "../src/store/store.backend";
import { CloudApiAdapter } from "../src/whatsapp/cloud-api.adapter";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";
import type { WhatsAppAdapter } from "../src/whatsapp/whatsapp.adapter";

const key = "t".repeat(48);
const path = "/internal/omni-inbox/conversations";
const headers = {
  Authorization: `Bearer ${key}`,
  "X-Omni-Workspace-Id": "42",
  "X-Omni-Installation-Id": "fixture",
};

async function run(
  enabled: boolean,
  fn: (args: {
    repos: ReturnType<typeof createMemoryRepositories>;
    stub: StubWhatsAppAdapter;
    built: ReturnType<typeof buildApp>;
    req: (
      targetPath: string,
      supplied?: Record<string, string>,
      method?: string,
      body?: unknown,
    ) => Promise<Response>;
  }) => Promise<void>,
  options?: { whatsapp?: WhatsAppAdapter },
) {
  vi.stubEnv("OMNI_WHATSAPP_WORKSPACE_ID", "42");
  vi.stubEnv("OMNI_WHATSAPP_INSTALLATION_ID", enabled ? "fixture" : "");
  vi.stubEnv("OMNI_WHATSAPP_SERVICE_KEY", key);
  const repos = createMemoryRepositories();
  const config = loadConfig();
  const stub = new StubWhatsAppAdapter();
  const built = buildApp({
    config,
    repos,
    whatsapp: options?.whatsapp ?? stub,
    storeBackend: new FixtureStoreBackend(),
  });
  const server = createServer(built.app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    await fn({
      repos,
      stub,
      built,
      req: (targetPath, supplied = headers, method = "GET", body?: unknown) =>
        fetch(base + targetPath, {
          headers: body !== undefined ? { "Content-Type": "application/json", ...supplied } : supplied,
          method,
          ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        }),
    });
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

afterEach(() => vi.unstubAllEnvs());

describe("OmniSocial companion inbox (real HTTP)", () => {
  it("pages an inbox beyond 100 conversations using the original activity boundary", async () => {
    await run(true, async ({ repos, req }) => {
      const lastMessageAt = "2026-12-17T13:00:00.000Z";
      const conversations = [];
      for (let i = 0; i < 205; i++) {
        const c = await repos.conversations.upsertByWaId(`15557${String(i).padStart(6,"0")}`, `Contact ${i}`);
        await repos.conversations.update(c.id, { lastMessageAt });
        conversations.push(c.id);
      }
      conversations.sort();
      const first = await (await req(path)).json();
      expect(first.conversations.map((c: {id: string}) => c.id)).toEqual(conversations.slice(0, 100));
      expect(first.nextCursor).toMatch(/^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/);
      expect(first.conversations.every((c: Record<string, unknown>) => !("waId" in c))).toBe(true);
      const follow = `${path}?before=${first.nextCursor}`;
      expect((await req(`${follow}&before=${first.nextCursor}`)).status).toBe(400);
      expect((await req(`${path}/${conversations[0]}/messages?before=${first.nextCursor}`)).status).toBe(400);
      // New activity on the anchor must not shift the boundary for this walk.
      await repos.conversations.update(conversations[99], { lastMessageAt: "2026-12-17T14:00:00.000Z" });
      const second = await (await req(follow)).json();
      expect(second.conversations.map((c: {id: string}) => c.id)).toEqual(conversations.slice(100, 200));
      const last = await (await req(`${path}?before=${second.nextCursor}`)).json();
      expect(last.conversations.map((c: {id: string}) => c.id)).toEqual(conversations.slice(200));
      expect(last.nextCursor).toBeNull();
    });
  });

  it("pages older messages without gaps while new messages arrive, and binds the cursor to the thread", async () => {
    await run(true, async ({ repos, req }) => {
      const first = await repos.conversations.upsertByWaId("15551234501");
      const other = await repos.conversations.upsertByWaId("15551234502");
      const ids = Array.from({ length: 231 }, (_, i) => `history-${String(i).padStart(3, "0")}`);
      const add = (id: string, conversation = first.id, timestamp = "2026-12-17T13:00:00.000Z") =>
        repos.messages.createIfAbsent({ id, conversationId: conversation, direction: "inbound",
          kind: "text", body: "fixture", status: "received", timestamp });
      for (const id of [...ids].reverse()) await add(id);
      await add("other-thread-only", other.id);
      const thread = `${path}/${first.id}/messages`;
      const page = await req(thread);
      expect(page.status).toBe(200);
      expect(page.headers.get("cache-control")).toBe("no-store");
      const recent = await page.json();
      expect(recent.messages.map((m: { id: string }) => m.id)).toEqual(ids.slice(-100));
      expect(recent.nextCursor).toMatch(/^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/);
      const older = `${thread}?before=${recent.nextCursor}`;
      expect((await req(`${path}/${other.id}/messages?before=${recent.nextCursor}`)).status).toBe(400);
      expect((await req(`${path}?before=${recent.nextCursor}`)).status).toBe(400);
      expect((await req(`${older}&before=${recent.nextCursor}`)).status).toBe(400);
      expect((await req(`${thread}?before=${recent.nextCursor.replace(/v1\./, "v1.A")}`)).status).toBe(400);
      expect((await req(older, { ...headers, "X-Omni-Installation-Id": "other" })).status).toBe(403);
      await add("new-arrival", first.id, "2026-12-17T13:01:00.000Z");
      const second = await (await req(older)).json();
      expect(second.messages.map((m: { id: string }) => m.id)).toEqual(ids.slice(-200,-100));
      const oldest = await (await req(`${thread}?before=${second.nextCursor}`)).json();
      expect(oldest.messages.map((m: { id: string }) => m.id)).toEqual(ids.slice(0,-200));
      expect(oldest.nextCursor).toBeNull();
    });
  });

  it("defaults WHATSAPP_GRAPH_VERSION to v26.0", () => {
    vi.stubEnv("WHATSAPP_GRAPH_VERSION", "");
    expect(loadConfig().whatsapp.graphVersion).toBe("v26.0");
  });

  it("denies disabled, unauthenticated, wrong key and wrong or absent scope on GET and POST", async () => {
    const missingId = "11111111-1111-1111-1111-111111111111";
    await run(false, async ({ req }) => {
      expect((await req(path)).status).toBe(404);
      expect((await req(`${path}/${missingId}/reply`, headers, "POST", { body: "hi" })).status).toBe(404);
      expect((await req(`${path}/${missingId}/takeover`, headers, "POST", { botMuted: true })).status).toBe(404);
    });
    await run(true, async ({ req }) => {
      expect((await req(path, {})).status).toBe(401);
      expect((await req(path, { ...headers, Authorization: "Bearer wrong" })).status).toBe(401);
      expect((await req(path, { ...headers, "X-Omni-Workspace-Id": "43" })).status).toBe(403);
      expect((await req(path, { ...headers, "X-Omni-Installation-Id": "" })).status).toBe(403);
      expect((await req("/inbox/conversations")).status).toBe(401);

      expect((await req(`${path}/${missingId}/reply`, {}, "POST", { body: "hi" })).status).toBe(401);
      expect(
        (await req(`${path}/${missingId}/reply`, { ...headers, Authorization: "Bearer wrong" }, "POST", { body: "hi" })).status,
      ).toBe(401);
      expect(
        (await req(`${path}/${missingId}/reply`, { ...headers, "X-Omni-Workspace-Id": "43" }, "POST", { body: "hi" })).status,
      ).toBe(403);
      expect(
        (await req(`${path}/${missingId}/reply`, { ...headers, "X-Omni-Installation-Id": "other" }, "POST", { body: "hi" })).status,
      ).toBe(403);

      expect((await req(`${path}/${missingId}/takeover`, {}, "POST", { botMuted: true })).status).toBe(401);
      expect(
        (await req(`${path}/${missingId}/takeover`, { ...headers, Authorization: "Bearer wrong" }, "POST", { botMuted: true })).status,
      ).toBe(401);
      expect(
        (await req(`${path}/${missingId}/takeover`, { ...headers, "X-Omni-Workspace-Id": "43" }, "POST", { botMuted: true })).status,
      ).toBe(403);

      const postList = await req(path, headers, "POST");
      expect(postList.status).toBe(405);
      expect(postList.headers.get("allow")).toBe("GET");
      const getReply = await req(`${path}/${missingId}/reply`, headers, "GET");
      expect(getReply.status).toBe(405);
      expect(getReply.headers.get("allow")).toBe("POST");
      const getTakeover = await req(`${path}/${missingId}/takeover`, headers, "GET");
      expect(getTakeover.status).toBe(405);
      expect(getTakeover.headers.get("allow")).toBe("POST");
      expect((await req(`${path}/${missingId}/reply`, headers, "DELETE")).status).toBe(405);
    });
  });

  it("returns only bounded projections of the latest requested thread and no CORS", async () => {
    await run(true, async ({ repos, req }) => {
      const empty = await req(path, { ...headers, Origin: "http://localhost:3000" });
      expect(empty.headers.get("access-control-allow-origin")).toBeNull();
      expect(empty.headers.get("cache-control")).toBe("no-store");
      expect(await empty.json()).toEqual({ conversations: [], nextCursor: null });
      expect((await req(`${path}/invalid/messages`)).status).toBe(400);
      expect((await req(`${path}/11111111-1111-1111-1111-111111111111/messages`)).status).toBe(404);
      const { id } = await repos.conversations.upsertByWaId("123456789", "Test customer");
      const other = await repos.conversations.upsertByWaId("876543210", "Other");
      expect(await (await req(`${path}/${id}/messages`)).json()).toEqual({ messages: [], nextCursor: null });
      for (let i = 0; i < 102; i++) {
        await repos.messages.createIfAbsent({
          id: `message-${i}`, conversationId: id, direction: "inbound",
          kind: "text", body: "x".repeat(5000), mediaId: "private", filename: "private",
          status: "received", timestamp: new Date(i * 1000).toISOString(),
        });
      }
      await repos.messages.createIfAbsent({
        id: "other", conversationId: other.id, direction: "inbound",
        kind: "text", body: "not this thread", status: "received", timestamp: new Date().toISOString(),
      });
      const { conversations } = await (await req(path)).json();
      expect(conversations).toHaveLength(2);
      expect(conversations.find((row: { id: string }) => row.id === id)).toEqual({
        id, displayName: "Test customer", state: "open", botMuted: false,
        lastMessageAt: expect.any(String), unreadCount: 0,
      });
      const { messages } = await (await req(`${path}/${id}/messages`)).json();
      expect(messages).toHaveLength(100);
      expect(messages[0]).toEqual({
        id: "message-2", conversationId: id, direction: "inbound", kind: "text",
        body: "x".repeat(4096), status: "received", timestamp: new Date(2000).toISOString(),
      });
      expect(messages.at(-1).id).toBe("message-101");
      expect(messages.every((row: { conversationId: string }) => row.conversationId === id)).toBe(true);
    });
  });

  it("validates and sends text and template replies in dry-run safe mode and persists history", async () => {
    await run(true, async ({ repos, stub, req }) => {
      const { id } = await repos.conversations.upsertByWaId("923001234567", "Ayesha");

      expect((await req(`${path}/not-a-uuid/reply`, headers, "POST", { body: "hi" })).status).toBe(400);
      expect((await req(`${path}/11111111-1111-1111-1111-111111111111/reply`, headers, "POST", { body: "hi" })).status).toBe(404);
      expect((await req(`${path}/${id}/reply`, headers, "POST", {})).status).toBe(400);
      expect((await req(`${path}/${id}/reply`, headers, "POST", { body: "   " })).status).toBe(400);
      expect((await req(`${path}/${id}/reply`, headers, "POST", { body: "x".repeat(4097) })).status).toBe(400);
      expect((await req(`${path}/${id}/reply`, headers, "POST", { body: "hi", mode: "audio" })).status).toBe(400);
      expect((await req(`${path}/${id}/reply`, headers, "POST", { mode: "template", body: "missing name" })).status).toBe(400);
      expect((await req(`${path}/${id}/reply`, headers, "POST", { mode: "template", templateName: "bad name!" })).status).toBe(400);
      expect((await req(`${path}/${id}/reply`, headers, "POST", { mode: "template", templateName: "ok_tpl", languageCode: "bad lang" })).status).toBe(400);
      expect((await req(`${path}/${id}/reply`, headers, "POST", { mode: "template", templateName: "ok_tpl", parameters: [123] })).status).toBe(400);

      // Text reply matching backend/src/whatsapp-inbox.js payload
      const textRes = await req(
        `${path}/${id}/reply`,
        { ...headers, Origin: "http://localhost:3000" },
        "POST",
        { body: "Thanks for reaching out!", mode: "text" },
      );
      expect(textRes.status).toBe(201);
      expect(textRes.headers.get("cache-control")).toBe("no-store");
      expect(textRes.headers.get("access-control-allow-origin")).toBeNull();
      const textJson = await textRes.json();
      expect(textJson).toMatchObject({
        ok: true,
        id: "stub-msg-1",
        conversationId: id,
        direction: "outbound",
        kind: "text",
        mode: "text",
        body: "Thanks for reaching out!",
        status: "dry_run",
        timestamp: expect.any(String),
        dryRun: true,
        engine: "stub",
      });
      expect(JSON.stringify(textJson)).not.toContain("923001234567");

      // Text reply using `{ text }` payload shape
      const altTextRes = await req(`${path}/${id}/reply`, headers, "POST", { text: "Sending details now." });
      expect(altTextRes.status).toBe(201);
      expect(await altTextRes.json()).toMatchObject({ ok: true, id: "stub-msg-2", mode: "text", body: "Sending details now." });

      // Template reply matching backend/src/whatsapp-inbox.js payload
      const tplRes = await req(`${path}/${id}/reply`, headers, "POST", {
        body: "Hi! Checking in on your request.",
        mode: "template",
        templateName: "follow_up_check_in",
      });
      expect(tplRes.status).toBe(201);
      expect(await tplRes.json()).toMatchObject({
        ok: true,
        id: "stub-msg-3",
        conversationId: id,
        mode: "template",
        templateName: "follow_up_check_in",
        body: "Hi! Checking in on your request.",
        status: "dry_run",
        dryRun: true,
        engine: "stub",
      });

      // Structured template payload without preview body text
      const structuredTplRes = await req(`${path}/${id}/reply`, headers, "POST", {
        template: { name: "order_ready", languageCode: "en_US", parameters: ["ORD-42"] },
      });
      expect(structuredTplRes.status).toBe(201);
      expect(await structuredTplRes.json()).toMatchObject({
        ok: true,
        id: "stub-msg-4",
        mode: "template",
        templateName: "order_ready",
        body: "[template:order_ready]",
        status: "dry_run",
      });

      expect(stub.sent).toEqual([
        { kind: "text", to: "923001234567", body: "Thanks for reaching out!" },
        { kind: "text", to: "923001234567", body: "Sending details now." },
        { kind: "template", to: "923001234567", body: "follow_up_check_in" },
        { kind: "template", to: "923001234567", body: "order_ready" },
      ]);

      const { messages } = await (await req(`${path}/${id}/messages`)).json();
      expect(messages.every((m: { status: string }) => m.status === "dry_run")).toBe(true);
      expect(messages.map((m: { id: string; direction: string; body: string }) => [m.id, m.direction, m.body])).toEqual([
        ["stub-msg-1", "outbound", "Thanks for reaching out!"],
        ["stub-msg-2", "outbound", "Sending details now."],
        ["stub-msg-3", "outbound", "Hi! Checking in on your request."],
        ["stub-msg-4", "outbound", "[template:order_ready]"],
      ]);
    });
  });

  it("delivers via CloudApiAdapter on v26.0 when live and maps provider errors to 502 without leaking secrets", async () => {
    const graphCalls: Array<{ url: string; body: unknown }> = [];
    const secretToken = "EAAG-secret-live-token-never-leak-12345";
    let failNext = false;
    const fakeGraphFetch = (async (url: string | URL, init?: RequestInit) => {
      graphCalls.push({ url: String(url), body: init?.body ? JSON.parse(String(init.body)) : null });
      if (failNext) {
        return new Response(
          JSON.stringify({ error: { message: `Rejected token ${secretToken}`, code: 190 } }),
          { status: 401 },
        );
      }
      return new Response(
        JSON.stringify({ messaging_product: "whatsapp", messages: [{ id: "wamid.LIVE1" }] }),
        { status: 200 },
      );
    }) as typeof fetch;

    vi.stubEnv("WHATSAPP_GRAPH_VERSION", "");
    const liveConfig = loadConfig();
    liveConfig.whatsapp.token = secretToken;
    liveConfig.whatsapp.phoneNumberId = "10987654321";
    const liveAdapter = new CloudApiAdapter(liveConfig, fakeGraphFetch);

    await run(
      true,
      async ({ repos, req }) => {
        const { id } = await repos.conversations.upsertByWaId("923001112233", "Live Customer");
        const okRes = await req(`${path}/${id}/reply`, headers, "POST", { body: "Live hello", mode: "text" });
        expect(okRes.status).toBe(201);
        expect(await okRes.json()).toMatchObject({
          ok: true,
          id: "wamid.LIVE1",
          dryRun: false,
          engine: "cloud-api",
          status: "accepted",
        });
        expect(graphCalls[0].url).toBe("https://graph.facebook.com/v26.0/10987654321/messages");

        failNext = true;
        const errRes = await req(`${path}/${id}/reply`, headers, "POST", { body: "Will fail", mode: "text" });
        expect(errRes.status).toBe(502);
        const errText = await errRes.text();
        expect(errText).not.toContain(secretToken);
      },
      { whatsapp: liveAdapter },
    );
  });

  it("persists human takeover botMuted state, mutes AI auto-replies across human replies, and resumes on unmute", async () => {
    await run(true, async ({ repos, built, req }) => {
      await built.store.catalog.sync();
      const { id } = await repos.conversations.upsertByWaId("923009998877", "Takeover Customer");

      expect((await req(`${path}/bad-id/takeover`, headers, "POST", { botMuted: true })).status).toBe(400);
      expect((await req(`${path}/11111111-1111-1111-1111-111111111111/takeover`, headers, "POST", { botMuted: true })).status).toBe(404);
      expect((await req(`${path}/${id}/takeover`, headers, "POST", {})).status).toBe(400);
      expect((await req(`${path}/${id}/takeover`, headers, "POST", { botMuted: "true" })).status).toBe(400);
      expect((await req(`${path}/${id}/takeover`, headers, "POST", { botMuted: true, reason: 42 })).status).toBe(400);

      // Enable human takeover
      const muteRes = await req(`${path}/${id}/takeover`, headers, "POST", {
        botMuted: true,
        ownerId: "agent-7",
        reason: "Customer requested human specialist",
      });
      expect(muteRes.status).toBe(200);
      expect(muteRes.headers.get("cache-control")).toBe("no-store");
      expect(await muteRes.json()).toEqual({ ok: true, conversationId: id, botMuted: true });

      const afterMute = await repos.conversations.findById(id);
      expect(afterMute?.botMuted).toBe(true);
      expect(afterMute?.state).toBe("handed_to_owner");

      // Inbound customer message during takeover produces zero AI drafts
      await built.inbox.handleInbound({
        messageId: "wamid.OMNI_IN1",
        from: "923009998877",
        profileName: "Takeover Customer",
        kind: "text",
        body: "What is the price of TEST Product Alpha?",
        timestamp: Math.floor(Date.now() / 1000),
        raw: {},
      });
      expect(await repos.drafts.list({ conversationId: id })).toHaveLength(0);

      // Sending a human reply via companion bridge keeps takeover active (bot stays muted)
      const replyRes = await req(`${path}/${id}/reply`, headers, "POST", {
        body: "I am checking your order manually.",
        mode: "text",
      });
      expect(replyRes.status).toBe(201);
      expect((await repos.conversations.findById(id))?.botMuted).toBe(true);

      // Another inbound message STILL stays muted until explicit unmute
      await built.inbox.handleInbound({
        messageId: "wamid.OMNI_IN2",
        from: "923009998877",
        profileName: "Takeover Customer",
        kind: "text",
        body: "What is the price of TEST Product Alpha?",
        timestamp: Math.floor(Date.now() / 1000) + 5,
        raw: {},
      });
      expect(await repos.drafts.list({ conversationId: id })).toHaveLength(0);

      // Resume automation (also verifies updatedBy forwarded by backend/src/whatsapp-inbox.js)
      const unmuteRes = await req(`${path}/${id}/takeover`, headers, "POST", {
        botMuted: false,
        updatedBy: 42,
        reason: "Resolved by human",
      });
      expect(unmuteRes.status).toBe(200);
      expect(await unmuteRes.json()).toEqual({ ok: true, conversationId: id, botMuted: false });
      expect((await repos.conversations.findById(id))?.botMuted).toBe(false);

      // Inbound customer message now triggers the AI assistant again
      await built.inbox.handleInbound({
        messageId: "wamid.OMNI_IN3",
        from: "923009998877",
        profileName: "Takeover Customer",
        kind: "text",
        body: "What is the price of TEST Product Alpha?",
        timestamp: Math.floor(Date.now() / 1000) + 10,
        raw: {},
      });
      expect(await repos.drafts.list({ conversationId: id })).toHaveLength(1);
    });
  });

  it("accepts standard base64 OMNI_WHATSAPP_SERVICE_KEY (+, /, =) and rejects invalid keys", async () => {
    const base64Key = "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789+/==";
    vi.stubEnv("OMNI_WHATSAPP_WORKSPACE_ID", "42");
    vi.stubEnv("OMNI_WHATSAPP_INSTALLATION_ID", "fixture");
    vi.stubEnv("OMNI_WHATSAPP_SERVICE_KEY", base64Key);

    const repos = createMemoryRepositories();
    const built = buildApp({
      config: loadConfig(),
      repos,
      whatsapp: new StubWhatsAppAdapter(),
      storeBackend: new FixtureStoreBackend(),
    });
    const server = createServer(built.app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const okRes = await fetch(base + path, {
        headers: {
          Authorization: `Bearer ${base64Key}`,
          "X-Omni-Workspace-Id": "42",
          "X-Omni-Installation-Id": "fixture",
        },
      });
      expect(okRes.status).toBe(200);
      expect(await okRes.json()).toEqual({ conversations: [], nextCursor: null });
    } finally {
      await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    }

    // Keys with disallowed whitespace or too short still disable the bridge (404)
    vi.stubEnv("OMNI_WHATSAPP_SERVICE_KEY", "bad key with spaces " + "a".repeat(32));
    const disabledBuilt = buildApp({
      config: loadConfig(),
      repos: createMemoryRepositories(),
      whatsapp: new StubWhatsAppAdapter(),
      storeBackend: new FixtureStoreBackend(),
    });
    const disabledServer = createServer(disabledBuilt.app);
    await new Promise<void>((resolve) => disabledServer.listen(0, "127.0.0.1", resolve));
    const disabledBase = `http://127.0.0.1:${(disabledServer.address() as AddressInfo).port}`;
    try {
      const res = await fetch(disabledBase + path, {
        headers: {
          Authorization: `Bearer bad key with spaces ${"a".repeat(32)}`,
          "X-Omni-Workspace-Id": "42",
          "X-Omni-Installation-Id": "fixture",
        },
      });
      expect(res.status).toBe(404);
    } finally {
      await new Promise<void>((resolve, reject) => disabledServer.close((err) => (err ? reject(err) : resolve())));
    }
  });
});
