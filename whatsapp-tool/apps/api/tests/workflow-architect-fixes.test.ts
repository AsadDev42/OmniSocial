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
});
