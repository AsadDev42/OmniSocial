import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import WebSocket from "ws";
import { buildApp } from "../src/app";
import { loadConfig } from "../src/config/env";
import { createMemoryRepositories } from "../src/db/memory.repositories";
import { InboxService } from "../src/inbox/inbox.service";
import { createSafeFetch, isPrivateAddress, RemoteFetchError } from "../src/lib/safe-fetch";
import { PaymentsService } from "../src/ai/payments.service";
import type { OcrProvider } from "../src/ai/providers";
import { FixtureStoreBackend } from "../src/store/store.backend";
import { OrdersService } from "../src/store/orders.service";
import { OrderStatusSyncService } from "../src/store/order-status-sync";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";
import { WsHub } from "../src/ws/ws.server";

afterEach(() => vi.unstubAllEnvs());

const noopEvents = { broadcast: () => undefined };

describe("Workflow Architect regression fixes (whatsapp-tool)", () => {
  it("WF-W1: botMuted takeover survives inbound & automated sends, and unmute resets handed_to_owner -> open", async () => {
    const repos = createMemoryRepositories();
    const stub = new StubWhatsAppAdapter();
    const inbox = new InboxService(repos, stub, noopEvents);

    await inbox.handleInbound({
      messageId: "in-1",
      from: "+923001112233",
      profileName: "Amina",
      kind: "text",
      body: "Need help with my order",
      timestamp: Math.floor(Date.now() / 1000),
    });
    const conv = await repos.conversations.findByWaId("+923001112233");
    expect(conv).not.toBeNull();
    const convId = conv!.id;

    // Owner enables human takeover (mutes bot)
    const muted = await inbox.setBotMuted(convId, true);
    expect(muted?.botMuted).toBe(true);
    expect(muted?.state).toBe("handed_to_owner");

    // Subsequent inbound message MUST preserve handed_to_owner state while botMuted is true
    await inbox.handleInbound({
      messageId: "in-2",
      from: "+923001112233",
      profileName: "Amina",
      kind: "text",
      body: "Are you there?",
      timestamp: Math.floor(Date.now() / 1000),
    });
    const afterInbound = await repos.conversations.findById(convId);
    expect(afterInbound?.botMuted).toBe(true);
    expect(afterInbound?.state).toBe("handed_to_owner");

    // Automated text send with preserveBotMuted: true keeps botMuted intact
    await inbox.sendMessage(convId, "Automated order notice", { preserveBotMuted: true });
    const afterAuto = await repos.conversations.findById(convId);
    expect(afterAuto?.botMuted).toBe(true);

    // Unmuting bot resets state from handed_to_owner -> open
    const unmuted = await inbox.setBotMuted(convId, false);
    expect(unmuted?.botMuted).toBe(false);
    expect(unmuted?.state).toBe("open");
  });

  it("WF-W2: PaymentsService drops unparseable non-ISO OCR timestamps safely instead of passing raw strings to TIMESTAMPTZ", async () => {
    const repos = createMemoryRepositories();
    const config = loadConfig();
    const stub = new StubWhatsAppAdapter();
    const storeBackend = new FixtureStoreBackend();
    const orders = new OrdersService(repos.orders, repos.products, storeBackend, config, noopEvents);
    const inbox = new InboxService(repos, stub, noopEvents);

    const imgEvent = {
      messageId: "pay-in-1",
      from: "+923009998877",
      profileName: "Bilal",
      kind: "image" as const,
      mediaId: "media-receipt-1",
      mimeType: "image/jpeg",
      timestamp: Math.floor(Date.now() / 1000),
    };
    await inbox.handleInbound(imgEvent);
    const conv = (await repos.conversations.findByWaId("+923009998877"))!;

    const fakeOcr: OcrProvider = {
      name: "test-ocr",
      readPaymentScreenshot: async () => ({
        amount: 4500,
        currency: "PKR",
        reference: "TXN-998877",
        transactionTime: "today around 3:15pm PKT", // Non-ISO OCR string that used to crash Postgres TIMESTAMPTZ
        note: "Looks valid",
      }),
    };

    const payments = new PaymentsService({
      repos,
      whatsapp: stub,
      ocr: fakeOcr,
      orders,
      config,
      events: noopEvents,
    });
    const verification = await payments.processScreenshot(conv, imgEvent);

    expect(verification.transactionTimeDetected).toBeUndefined();
    expect(verification.amountDetected).toBe(4500);
  });

  it("WF-W3: persistOutboundMessage avoids stub PK collisions across restarts", async () => {
    const repos = createMemoryRepositories();
    const stub1 = new StubWhatsAppAdapter();
    const inbox1 = new InboxService(repos, stub1, noopEvents);

    await inbox1.handleInbound({
      messageId: "in-restart-1",
      from: "+923007776655",
      profileName: "Tariq",
      kind: "text",
      body: "Hello",
      timestamp: Math.floor(Date.now() / 1000),
    });
    const conv = (await repos.conversations.findByWaId("+923007776655"))!;

    const msg1 = await inbox1.sendMessage(conv.id, "First reply");
    expect(msg1?.id).toBe("stub-msg-1");

    // Simulate process restart: fresh StubWhatsAppAdapter starts counter at 1 again, sharing the same persisted repo
    const stub2 = new StubWhatsAppAdapter();
    const inbox2 = new InboxService(repos, stub2, noopEvents);
    const msg2 = await inbox2.sendMessage(conv.id, "Reply after restart");
    expect(msg2?.id).not.toBe("stub-msg-1");
    expect(msg2?.id.startsWith("stub-msg-")).toBe(true);
  });

  it("WF-W4: OrderStatusSyncService preserves concurrent markPaid() against stale backend unpaid status", async () => {
    const repos = createMemoryRepositories();
    const config = loadConfig();
    const storeBackend = new FixtureStoreBackend();
    const products = await storeBackend.listProducts();
    for (const p of products) await repos.products.upsert(p);
    const orders = new OrdersService(repos.orders, repos.products, storeBackend, config, noopEvents);

    const conv = await repos.conversations.upsertByWaId("+923004445566", "Sara");
    const created = await orders.createOrder({
      waId: "+923004445566",
      conversationId: conv.id,
      customerName: "Sara",
      items: [{ productId: products[0].id, quantity: 1 }],
      source: "whatsapp",
    });
    // Mark confirmed with a backendRef so OrderStatusSyncService polls it
    await repos.orders.save({
      ...created,
      status: "confirmed",
      backendRef: "remote-101",
      paymentStatus: "unpaid",
    });

    // Backend poll pauses so owner marks the order paid mid-flight
    let resolveBackend!: () => void;
    const gate = new Promise<void>((r) => { resolveBackend = r; });
    const racingBackend: FixtureStoreBackend = Object.assign(new FixtureStoreBackend(), {
      getOrderStates: async () => {
        await gate;
        return [{ id: "remote-101", status: "confirmed", paymentStatus: "unpaid" as const }];
      },
    });
    const syncSvc = new OrderStatusSyncService(repos.orders, racingBackend, noopEvents);
    const syncPromise = syncSvc.run();

    // Owner marks paid while backend poll is in flight
    await orders.markPaid(created.id, "cod");
    resolveBackend();
    await syncPromise;

    const latest = await repos.orders.findById(created.id);
    expect(latest?.paymentStatus).toBe("paid");
    expect(latest?.status).toBe("confirmed");
  });

  it("WF-W5: SSRF IPv6 checks, non-GET cross-origin redirect block, WS subprotocol non-echo & /internal 404", async () => {
    // 1) IPv6 SSRF ranges blocked
    expect(isPrivateAddress("::127.0.0.1")).toBe(true);
    expect(isPrivateAddress("::7f00:1")).toBe(true);
    expect(isPrivateAddress("64:ff9b::127.0.0.1")).toBe(true);
    expect(isPrivateAddress("fec0::1")).toBe(true);
    expect(isPrivateAddress("2001:4860:4860::8888")).toBe(false);

    // 2) Cross-origin redirect on POST rejected
    const guardedFetch = createSafeFetch({
      lookupFn: async () => ["93.184.216.34"],
      fetchImpl: async () => new Response(null, {
        status: 307,
        headers: { location: "https://shop-b.example/steal" },
      }),
    });
    await expect(
      guardedFetch("https://shop-a.example/webhook", {
        method: "POST",
        body: "{}",
      }),
    ).rejects.toThrow(RemoteFetchError);

    // 3) App routes: unknown /internal/* -> 404 (not SPA HTML) & WS never echoes wat.auth.* token
    vi.stubEnv("OWNER_JWT_SECRET", "s".repeat(48));
    const repos = createMemoryRepositories();
    const config = loadConfig();
    const built = buildApp({
      config,
      repos,
      whatsapp: new StubWhatsAppAdapter(),
      storeBackend: new FixtureStoreBackend(),
    });
    const server = createServer(built.app);
    const wsHub = new WsHub(server, built.events, {
      verifyToken: (t) => t === "valid-jwt-token",
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as AddressInfo).port;
    const base = `http://127.0.0.1:${port}`;
    try {
      const internal404 = await fetch(`${base}/internal/does-not-exist`);
      expect(internal404.status).toBe(404);
      const internalText = await internal404.text();
      expect(internalText).not.toContain("<!doctype html>");

      // WS upgrade with only wat.auth.<token> must NOT echo token in Sec-WebSocket-Protocol response header
      const wsHeaders = await new Promise<Record<string, string | string[] | undefined>>((resolve, reject) => {
        const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, ["wat.auth.valid-jwt-token"]);
        ws.once("upgrade", (res) => {
          resolve(res.headers);
          ws.close();
        });
        ws.once("error", reject);
      });
      expect(String(wsHeaders["sec-websocket-protocol"] ?? "")).not.toContain("valid-jwt-token");
    } finally {
      wsHub.close();
      await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    }
  });

  it("WF-W6: W-63 Companion Ops GET /audit truncates float limit and GET /ready handles ping throws as 503 not_ready", async () => {
    vi.stubEnv("JWT_SECRET", "s".repeat(48));
    const repos = createMemoryRepositories();
    const origAuditList = repos.auditLog.list.bind(repos.auditLog);
    let capturedLimit: number | undefined;
    repos.auditLog.list = async (filter) => {
      capturedLimit = filter?.limit;
      return origAuditList(filter);
    };
    const config = loadConfig();
    const built = buildApp({
      config,
      repos,
      whatsapp: new StubWhatsAppAdapter(),
      storeBackend: new FixtureStoreBackend(),
    });
    const token = built.auth.issueToken({ id: "owner", email: "owner@example.com", role: "owner" });
    const server = createServer(built.app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as AddressInfo).port;
    const base = `http://127.0.0.1:${port}`;
    try {
      const auditRes = await fetch(`${base}/audit?limit=12.7`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(auditRes.status).toBe(200);
      expect(capturedLimit).toBe(12);
      expect(Number.isInteger(capturedLimit)).toBe(true);

      // Force repos.ping() to reject -> /ready must return 503 not_ready (not unhandled 500)
      repos.ping = async () => {
        throw new Error("Simulated Postgres connection refused");
      };
      const readyRes = await fetch(`${base}/ready`);
      expect(readyRes.status).toBe(503);
      const readyBody = (await readyRes.json()) as { status: string };
      expect(readyBody.status).toBe("not_ready");
    } finally {
      await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    }
  });

  it("WF-RC10A: POST /internal/omni-inbox/conversations/:id/reply deduplicates sequential & concurrent retries via Idempotency-Key and rejects mismatched payloads with 409", async () => {
    const serviceKey = "R".repeat(48);
    vi.stubEnv("JWT_SECRET", "s".repeat(48));
    vi.stubEnv("OMNI_WHATSAPP_WORKSPACE_ID", "7");
    vi.stubEnv("OMNI_WHATSAPP_INSTALLATION_ID", "inst-rc10a");
    vi.stubEnv("OMNI_WHATSAPP_SERVICE_KEY", serviceKey);

    const repos = createMemoryRepositories();
    const conv = await repos.conversations.upsertByWaId("923001112233", "Ayesha");
    const stub = new StubWhatsAppAdapter();
    let sendCount = 0;
    const origSendText = stub.sendText.bind(stub);
    stub.sendText = async (input) => {
      sendCount += 1;
      await new Promise((r) => setTimeout(r, 35));
      return origSendText(input);
    };

    const config = loadConfig();
    const built = buildApp({
      config,
      repos,
      whatsapp: stub,
      storeBackend: new FixtureStoreBackend(),
    });
    const server = createServer(built.app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as AddressInfo).port;
    const base = `http://127.0.0.1:${port}`;
    const headers = (idemKey?: string): Record<string, string> => ({
      "Content-Type": "application/json",
      Authorization: `Bearer ${serviceKey}`,
      "X-Omni-Workspace-Id": "7",
      "X-Omni-Installation-Id": "inst-rc10a",
      ...(idemKey ? { "Idempotency-Key": idemKey } : {}),
    });

    try {
      // Invalid key & conflicting header/body rejected with 400
      const bad = await fetch(`${base}/internal/omni-inbox/conversations/${conv.id}/reply`, {
        method: "POST",
        headers: headers("short"),
        body: JSON.stringify({ mode: "text", body: "Hello" }),
      });
      expect(bad.status).toBe(400);

      const mismatch = await fetch(`${base}/internal/omni-inbox/conversations/${conv.id}/reply`, {
        method: "POST",
        headers: headers("idem-key-11111111"),
        body: JSON.stringify({ mode: "text", body: "Hello", requestId: "idem-key-22222222" }),
      });
      expect(mismatch.status).toBe(400);

      // 1) Sequential replay with identical key + payload -> 201 then 200 idempotentReplay, 1 send total
      const r1 = await fetch(`${base}/internal/omni-inbox/conversations/${conv.id}/reply`, {
        method: "POST",
        headers: headers("idem-key-seq-0001"),
        body: JSON.stringify({ mode: "text", body: "Your parcel is ready." }),
      });
      expect(r1.status).toBe(201);
      const b1 = (await r1.json()) as { id: string; timestamp: string; idempotentReplay?: boolean };
      expect(b1.idempotentReplay).toBeUndefined();
      expect(sendCount).toBe(1);

      const r2 = await fetch(`${base}/internal/omni-inbox/conversations/${conv.id}/reply`, {
        method: "POST",
        headers: headers("idem-key-seq-0001"),
        body: JSON.stringify({ mode: "text", body: "Your parcel is ready." }),
      });
      expect(r2.status).toBe(200);
      const b2 = (await r2.json()) as { id: string; timestamp: string; idempotentReplay?: boolean };
      expect(b2.idempotentReplay).toBe(true);
      expect(b2.id).toBe(b1.id);
      expect(b2.timestamp).toBe(b1.timestamp);
      expect(sendCount).toBe(1);

      // 2) Same key with different payload -> 409 conflict, no extra send
      const rConflict = await fetch(`${base}/internal/omni-inbox/conversations/${conv.id}/reply`, {
        method: "POST",
        headers: headers("idem-key-seq-0001"),
        body: JSON.stringify({ mode: "text", body: "Different message body" }),
      });
      expect(rConflict.status).toBe(409);
      expect(sendCount).toBe(1);

      // 3) Concurrent duplicate race -> serialized via KeyedLock, adapter called exactly once
      const [c1, c2] = await Promise.all([
        fetch(`${base}/internal/omni-inbox/conversations/${conv.id}/reply`, {
          method: "POST",
          headers: headers("idem-key-race-0002"),
          body: JSON.stringify({ mode: "text", body: "Concurrent retry test" }),
        }),
        fetch(`${base}/internal/omni-inbox/conversations/${conv.id}/reply`, {
          method: "POST",
          headers: headers("idem-key-race-0002"),
          body: JSON.stringify({ mode: "text", body: "Concurrent retry test" }),
        }),
      ]);
      const statuses = [c1.status, c2.status].sort();
      expect(statuses).toEqual([200, 201]);
      const cb1 = (await c1.json()) as { id: string };
      const cb2 = (await c2.json()) as { id: string };
      expect(cb1.id).toBe(cb2.id);
      expect(sendCount).toBe(2);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    }
  });

  it("WF-RC10B: POST /webhooks/whatsapp ACKs 200 immediately after persistence in async mode, preserves per-conversation order, and honors takeover mute", async () => {
    vi.stubEnv("JWT_SECRET", "s".repeat(48));
    const repos = createMemoryRepositories();
    const config = loadConfig();

    let hookStarted!: () => void;
    const startedPromise = new Promise<void>((resolve) => {
      hookStarted = resolve;
    });
    let releaseFirstHook!: () => void;
    const gateFirstHook = new Promise<void>((resolve) => {
      releaseFirstHook = resolve;
    });
    const processedBodies: string[] = [];

    const built = buildApp({
      config,
      repos,
      whatsapp: new StubWhatsAppAdapter(),
      storeBackend: new FixtureStoreBackend(),
      webhookAsyncProcessing: true,
    });
    built.inbox.setInboundHook(async (event) => {
      processedBodies.push(event.body);
      if (event.messageId === "wamid.async.1") {
        hookStarted();
        await gateFirstHook;
      }
    });

    const server = createServer(built.app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as AddressInfo).port;
    const base = `http://127.0.0.1:${port}`;

    const postWebhook = (id: string, body: string) =>
      fetch(`${base}/webhooks/whatsapp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          object: "whatsapp_business_account",
          entry: [
            {
              changes: [
                {
                  value: {
                    messaging_product: "whatsapp",
                    contacts: [{ profile: { name: "Async Customer" }, wa_id: "923009991122" }],
                    messages: [
                      {
                        from: "923009991122",
                        id,
                        timestamp: String(Math.floor(Date.now() / 1000)),
                        type: "text",
                        text: { body },
                      },
                    ],
                  },
                },
              ],
            },
          ],
        }),
      });

    try {
      // First webhook must ACK 200 immediately while the slow AI/media hook is still blocked on gateFirstHook
      const res1 = await postWebhook("wamid.async.1", "First slow message");
      expect(res1.status).toBe(200);
      const json1 = (await res1.json()) as { received: boolean; async?: boolean };
      expect(json1).toEqual({ received: true, async: true });

      // Message is already persisted in the DB before 200 returned
      const stored1 = await repos.messages.findById("wamid.async.1");
      expect(stored1?.body).toBe("First slow message");

      await startedPromise;
      expect(built.inbox.pendingHookCount).toBe(1);

      // Enqueue a second message for the same conversation while the first hook is still running
      const res2 = await postWebhook("wamid.async.2", "Second queued message");
      expect(res2.status).toBe(200);
      // Enqueue a third message, then toggle human takeover BEFORE the first finishes
      const res3 = await postWebhook("wamid.async.3", "Third after takeover");
      expect(res3.status).toBe(200);

      // Second message must NOT have started before first finishes (per-conversation KeyedLock ordering)
      expect(processedBodies).toEqual(["First slow message"]);

      // Enable human takeover while messages 2 and 3 are still queued behind message 1
      const [conv] = await built.inbox.listConversations();
      expect(conv).toBeDefined();
      await built.inbox.setBotMuted(conv.id, true);

      // Release first hook and drain pending work
      releaseFirstHook();
      const drained = await built.inbox.drainPendingHooks(5000);
      expect(drained).toBe(true);
      expect(built.inbox.pendingHookCount).toBe(0);

      // Messages 2 and 3 were persisted in inbox, but their deferred automation hooks respected human takeover!
      expect(await repos.messages.findById("wamid.async.2")).not.toBeNull();
      expect(await repos.messages.findById("wamid.async.3")).not.toBeNull();
      expect(processedBodies).toEqual(["First slow message"]);
    } finally {
      releaseFirstHook();
      await built.inbox.drainPendingHooks(2000);
      await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    }
  });
});
