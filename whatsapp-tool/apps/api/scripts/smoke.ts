// End-to-end smoke test. Boots the real API on an ephemeral port with the
// stub WhatsApp adapter and in-memory repositories, then walks the whole
// Phase 2 flow over HTTP:
//   health -> login (bad + good) -> auth guard -> simulated WhatsApp webhook
//   -> live WebSocket event -> inbox reads -> owner reply via API -> status
//   webhook -> mark read -> media download route.
// Then the Phase 3 store walk, also over HTTP and webhooks:
//   catalogue sync -> customer types SHOP -> browses -> adds -> checks out
//   -> details -> confirms -> order pending -> owner confirms -> PDF invoice.
// Then the Phase 4 AI walk (fixture providers + stub adapter media fixtures):
//   text question -> grounded draft -> approve -> sent; voice note -> voice
//   draft -> approve -> voice reply; photo -> product draft; payment
//   screenshot -> verification queue -> approve -> order paid; standalone
//   payer -> approval creates the order; wrong amount -> reject + note draft;
//   stale screenshot -> flagged not fresh.
// No credentials, no network beyond localhost. Run: npm run smoke -w @wat/api

process.env.JWT_SECRET = "smoke-secret-not-for-production";
process.env.OWNER_EMAIL = "owner@example.com";
process.env.OWNER_PASSWORD = "smoke-password-123";
delete process.env.DATABASE_URL;
delete process.env.WHATSAPP_TOKEN;
delete process.env.WHATSAPP_PHONE_NUMBER_ID;

import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { WebSocket } from "ws";
import { loadConfig } from "../src/config/env";
import { buildApp } from "../src/app";
import { createMemoryRepositories } from "../src/db/memory.repositories";
import { seedOwner } from "../src/auth/auth.service";
import { StubWhatsAppAdapter } from "../src/whatsapp/stub.adapter";
import { WsHub } from "../src/ws/ws.server";

let failures = 0;

function check(name: string, condition: boolean, detail?: unknown): void {
  if (condition) {
    console.log(`  PASS ${name}`);
  } else {
    failures += 1;
    console.error(`  FAIL ${name}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ""}`);
  }
}

interface JsonResponse {
  status: number;
  body: Record<string, any>;
}

async function jsonFetch(base: string, path: string, init: RequestInit = {}): Promise<JsonResponse> {
  const res = await fetch(`${base}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, any>;
  return { status: res.status, body };
}

function webhookPayload(value: Record<string, unknown>): string {
  return JSON.stringify({
    object: "whatsapp_business_account",
    entry: [{ id: "123", changes: [{ field: "messages", value }] }],
  });
}

const customerValue = {
  messaging_product: "whatsapp",
  metadata: { display_phone_number: "15550001234", phone_number_id: "999" },
  contacts: [{ profile: { name: "Ayesha Khan" }, wa_id: "923001234567" }],
};

async function main(): Promise<void> {
  const config = loadConfig();
  const repos = createMemoryRepositories();
  await seedOwner(repos.users, config);

  const stub = new StubWhatsAppAdapter();
  const { app, events, auth: authService } = buildApp({
    config,
    whatsapp: stub,
    repos,
  });
  const server: Server = createServer(app);
  const wsHub = new WsHub(server, events, {
    verifyToken: (t) => authService.verifyToken(t) !== null,
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;
  console.log(`[smoke] api on ${base}`);

  try {
    // 1. Health
    const health = await jsonFetch(base, "/health");
    check("GET /health is ok", health.status === 200 && health.body.status === "ok", health.body);

    // 2. Login: wrong password rejected, right password returns a token.
    const badLogin = await jsonFetch(base, "/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "owner@example.com", password: "wrong" }),
    });
    check("login with wrong password is 401", badLogin.status === 401, badLogin.body);

    const login = await jsonFetch(base, "/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "owner@example.com", password: "smoke-password-123" }),
    });
    check("login returns a token", login.status === 200 && typeof login.body.token === "string", login.body);
    const auth = { Authorization: `Bearer ${login.body.token as string}` };

    const me = await jsonFetch(base, "/auth/me", { headers: auth });
    check("GET /auth/me returns the owner", me.status === 200 && me.body.user?.email === "owner@example.com", me.body);

    // 3. Inbox is guarded.
    const guarded = await jsonFetch(base, "/inbox/conversations");
    check("inbox without token is 401", guarded.status === 401, guarded.body);

    // 4. Connect a WebSocket client before the webhook lands.
    const wsEvents: Array<Record<string, any>> = [];
    const socket = new WebSocket(`ws://127.0.0.1:${port}/ws`, ["wat.v1", `wat.auth.${login.body.token as string}`]);
    socket.on("message", (data) => {
      try {
        wsEvents.push(JSON.parse(String(data)) as Record<string, any>);
      } catch {
        // ignore non-JSON frames
      }
    });
    await new Promise<void>((resolve, reject) => {
      socket.once("open", resolve);
      socket.once("error", reject);
    });

    // 4b. The live stream is owner-only: a socket without a valid token is
    // closed with 4401 and receives nothing (Phase 5 QA fix).
    const probeEvents: Array<Record<string, any>> = [];
    const probe = new WebSocket(`ws://127.0.0.1:${port}/ws`);
    probe.on("message", (data) => {
      try {
        probeEvents.push(JSON.parse(String(data)) as Record<string, any>);
      } catch {
        // ignore non-JSON frames
      }
    });
    const probeCloseCode = await new Promise<number>((resolve) => {
      probe.once("close", (code) => resolve(code));
      setTimeout(() => resolve(-1), 3000);
    });
    check(
      "unauthenticated WebSocket is closed with 4401",
      probeCloseCode === 4401,
      probeCloseCode,
    );

    // 5. Simulated inbound WhatsApp text message.
    const webhook = await jsonFetch(base, "/webhooks/whatsapp", {
      method: "POST",
      body: webhookPayload({
        ...customerValue,
        messages: [
          {
            from: "923001234567",
            id: "wamid.SMOKE1",
            timestamp: "1730900000",
            type: "text",
            text: { body: "Hi, is size 38 available?" },
          },
        ],
      }),
    });
    check("inbound webhook accepted", webhook.status === 200, webhook.body);

    // 6. The conversation appears in the inbox with one unread message.
    const list = await jsonFetch(base, "/inbox/conversations", { headers: auth });
    const conversations = (list.body.conversations ?? []) as Array<Record<string, any>>;
    check("one conversation listed", list.status === 200 && conversations.length === 1, list.body);
    const conversation = conversations[0] ?? {};
    check(
      "conversation carries the customer name and unread count",
      conversation.displayName === "Ayesha Khan" && conversation.unreadCount === 1,
      conversation,
    );

    // 7. The thread contains the inbound message.
    const thread = await jsonFetch(base, `/inbox/conversations/${conversation.id}/messages`, { headers: auth });
    const messages = (thread.body.messages ?? []) as Array<Record<string, any>>;
    check(
      "thread shows the inbound message",
      messages.length === 1 && messages[0].body === "Hi, is size 38 available?" && messages[0].direction === "inbound",
      messages,
    );

    // 8. The WebSocket client saw the live event.
    await new Promise((resolve) => setTimeout(resolve, 150));
    check(
      "websocket pushed message.created",
      wsEvents.some((e) => e.type === "message.created" && e.payload?.id === "wamid.SMOKE1"),
      wsEvents,
    );

    // 9. Owner replies through the API; the stub adapter records the send.
    const reply = await jsonFetch(base, `/inbox/conversations/${conversation.id}/messages`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({ body: "Yes, size 38 is in stock." }),
    });
    check("owner reply accepted", reply.status === 201, reply.body);
    const outboundId = reply.body.message?.id as string;
    check(
      "reply went through the stub adapter",
      stub.sent.some((s) => s.kind === "text" && s.to === "923001234567" && s.body === "Yes, size 38 is in stock."),
      stub.sent,
    );

    // 10. Delivery status webhook updates the outbound message.
    const statusHook = await jsonFetch(base, "/webhooks/whatsapp", {
      method: "POST",
      body: webhookPayload({
        ...customerValue,
        statuses: [{ id: outboundId, status: "delivered", timestamp: "1730900100", recipient_id: "923001234567" }],
      }),
    });
    check("status webhook accepted", statusHook.status === 200, statusHook.body);
    const thread2 = await jsonFetch(base, `/inbox/conversations/${conversation.id}/messages`, { headers: auth });
    const outbound = ((thread2.body.messages ?? []) as Array<Record<string, any>>).find((m) => m.id === outboundId);
    check("outbound message is now delivered", outbound?.status === "delivered", outbound);

    // 11. An inbound photo lands as a media message, downloadable via the API.
    const photoHook = await jsonFetch(base, "/webhooks/whatsapp", {
      method: "POST",
      body: webhookPayload({
        ...customerValue,
        messages: [
          {
            from: "923001234567",
            id: "wamid.SMOKE2",
            timestamp: "1730900200",
            type: "image",
            image: { id: "media-smoke-1", mime_type: "image/jpeg", caption: "This one, please" },
          },
        ],
      }),
    });
    check("photo webhook accepted", photoHook.status === 200, photoHook.body);
    const thread3 = await jsonFetch(base, `/inbox/conversations/${conversation.id}/messages`, { headers: auth });
    const photo = ((thread3.body.messages ?? []) as Array<Record<string, any>>).find((m) => m.id === "wamid.SMOKE2");
    check("photo stored as image message with media id", photo?.kind === "image" && photo?.mediaId === "media-smoke-1", photo);

    const mediaRes = await fetch(`${base}/inbox/media/media-smoke-1`, { headers: auth });
    const mediaText = await mediaRes.text();
    check("media download route returns bytes", mediaRes.status === 200 && mediaText === "stub-media-bytes", mediaText);

    // 12. Mark read clears the unread counter.
    const read = await jsonFetch(base, `/inbox/conversations/${conversation.id}/read`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({}),
    });
    check("mark read clears unread", read.status === 200 && read.body.conversation?.unreadCount === 0, read.body);

    // ---- Phase 3: store walk ------------------------------------------------

    // 13. Sync the catalogue from the (fixture) store backend.
    const sync = await jsonFetch(base, "/store/sync", { method: "POST", headers: auth, body: JSON.stringify({}) });
    check(
      "catalogue sync upserts the fixture products",
      sync.status === 200 && sync.body.sync?.productsUpserted === 4 && sync.body.sync?.source === "fixture",
      sync.body,
    );

    // 14. A second customer shops entirely through simulated webhooks; every
    // reply is read back from the stub adapter's sent log.
    const shopWaId = "923007654321";
    const shopValue = {
      messaging_product: "whatsapp",
      metadata: { display_phone_number: "15550001234", phone_number_id: "999" },
      contacts: [{ profile: { name: "Bilal Smoke" }, wa_id: shopWaId }],
    };
    let stamp = 1730901000;
    const customerSays = async (id: string, body: string): Promise<string> => {
      stamp += 100;
      const res = await jsonFetch(base, "/webhooks/whatsapp", {
        method: "POST",
        body: webhookPayload({
          ...shopValue,
          messages: [{ from: shopWaId, id, timestamp: String(stamp), type: "text", text: { body } }],
        }),
      });
      if (res.status !== 200) throw new Error(`webhook for "${body}" failed: ${JSON.stringify(res.body)}`);
      const sent = stub.sent.filter((s) => s.to === shopWaId);
      return sent[sent.length - 1]?.body ?? "";
    };

    const catalogue = await customerSays("wamid.SHOP1", "shop");
    check(
      "SHOP returns the catalogue with shoppable products only",
      catalogue.includes("TEST Product Alpha") && catalogue.includes("TEST Product Beta") && !catalogue.includes("Gamma"),
      catalogue,
    );

    const detail = await customerSays("wamid.SHOP2", "1");
    check("product pick shows the catalogue price", detail.includes("TEST Product Alpha") && detail.includes("PKR 1500"), detail);

    const review = await customerSays("wamid.SHOP3", "add");
    check(
      "cart review totals subtotal + delivery fee",
      review.includes("Subtotal: PKR 1500") && review.includes("Delivery: PKR 200") && review.includes("Total: PKR 1700"),
      review,
    );

    const nameAsk = await customerSays("wamid.SHOP4", "checkout");
    check("checkout asks for the delivery name", nameAsk.includes("poora naam"), nameAsk);

    const addressAsk = await customerSays("wamid.SHOP5", "Bilal Smoke");
    check("name accepted, address asked", addressAsk.includes("delivery address"), addressAsk);

    const summary = await customerSays("wamid.SHOP6", "House 5, Street 5, Smoke City");
    check(
      "order summary shows the final total before confirming",
      summary.includes("apna order confirm karein") && summary.includes("Total: PKR 1700"),
      summary,
    );

    const placed = await customerSays("wamid.SHOP7", "confirm");
    check("confirm places the order", placed.includes("Order reference"), placed);

    // 15. The order exists locally as pending, priced from the catalogue, and has
    // not reached the store: it waits for the owner.
    const pending = await jsonFetch(base, `/store/orders?status=pending&waId=${shopWaId}`, { headers: auth });
    const pendingOrders = (pending.body.orders ?? []) as Array<Record<string, any>>;
    check(
      "order is pending with catalogue totals, whatsapp-flow source, and not yet in the store",
      pendingOrders.length === 1 &&
        pendingOrders[0].total === 1700 &&
        pendingOrders[0].source === "whatsapp-flow" &&
        pendingOrders[0].backendRef === undefined,
      pendingOrders,
    );
    const orderId = pendingOrders[0]?.id as string;

    // 16. The owner confirms: the order is created in the store and the customer is told.
    const confirmRes = await jsonFetch(base, `/store/orders/${orderId}/confirm`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({}),
    });
    check(
      "owner confirms the order: it reaches the store and the customer is told",
      confirmRes.status === 200 &&
        confirmRes.body.order?.status === "confirmed" &&
        confirmRes.body.order?.backendRef === "test-backend-order-1" &&
        confirmRes.body.message?.sent === true,
      confirmRes.body,
    );

    // 17. The invoice downloads as a real PDF.
    const invoiceRes = await fetch(`${base}/store/orders/${orderId}/invoice`, { headers: auth });
    const invoiceBytes = Buffer.from(await invoiceRes.arrayBuffer());
    check(
      "invoice downloads as a PDF",
      invoiceRes.status === 200 &&
        (invoiceRes.headers.get("content-type") ?? "").includes("application/pdf") &&
        invoiceBytes.subarray(0, 4).toString("latin1") === "%PDF",
      { status: invoiceRes.status, contentType: invoiceRes.headers.get("content-type") },
    );

    // ---- Phase 4: AI walk -----------------------------------------------------

    const waMessage = async (
      value: Record<string, unknown>,
      message: Record<string, unknown>,
    ): Promise<void> => {
      const res = await jsonFetch(base, "/webhooks/whatsapp", {
        method: "POST",
        body: webhookPayload({ ...value, messages: [message] }),
      });
      if (res.status !== 200) throw new Error(`AI walk webhook failed: ${JSON.stringify(res.body)}`);
    };

    // 18. AI status: fixture providers everywhere, draft mode on.
    const aiStatus = await jsonFetch(base, "/ai/status", { headers: auth });
    check(
      "AI status shows fixture providers and draft mode on",
      aiStatus.status === 200 &&
        aiStatus.body.status?.draftMode === true &&
        aiStatus.body.status?.providers?.chat === "fixture" &&
        aiStatus.body.status?.providers?.ocr === "fixture",
      aiStatus.body,
    );

    // 19. The FAQ knowledge base is seeded for the owner to edit.
    const kb = await jsonFetch(base, "/ai/knowledge", { headers: auth });
    check(
      "knowledge base is seeded with FAQs",
      kb.status === 200 && (kb.body.entries ?? []).length >= 4,
      kb.body,
    );

    // 20. Text question -> grounded draft -> owner approve -> sent.
    await waMessage(customerValue, {
      from: "923001234567",
      id: "wamid.AI1",
      timestamp: "1730902000",
      type: "text",
      text: { body: "What is the price of TEST Product Alpha?" },
    });
    const draftsNow = async (): Promise<Array<Record<string, any>>> => {
      const res = await jsonFetch(base, `/ai/drafts?status=pending&conversationId=${conversation.id}`, {
        headers: auth,
      });
      return (res.body.drafts ?? []) as Array<Record<string, any>>;
    };
    const priceDraft = (await draftsNow()).find((d) => (d.text ?? "").includes("PKR 1500"));
    check(
      "text question creates a grounded pending draft",
      Boolean(priceDraft) && priceDraft?.groundingFlags?.length === 0,
      priceDraft,
    );
    check(
      "draft mode sends nothing before approval",
      !stub.sent.some((s) => s.to === "923001234567" && (s.body ?? "").includes("PKR 1500")),
      stub.sent,
    );
    const approveDraftRes = await jsonFetch(base, `/ai/drafts/${priceDraft?.id}/approve`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({}),
    });
    check(
      "approving the draft sends it to the customer",
      approveDraftRes.status === 200 &&
        approveDraftRes.body.draft?.status === "sent" &&
        stub.sent.some((s) => s.kind === "text" && s.to === "923001234567" && (s.body ?? "").includes("PKR 1500")),
      approveDraftRes.body,
    );

    // 21. Voice note in -> voice draft with transcript -> approve -> voice out.
    stub.setMediaFixture(
      "media-voice-smoke",
      Buffer.from("FIXTURE-STT: What is the price of TEST Product Alpha?"),
      "audio/ogg; codecs=opus",
    );
    await waMessage(customerValue, {
      from: "923001234567",
      id: "wamid.AI2",
      timestamp: "1730902100",
      type: "audio",
      audio: { id: "media-voice-smoke", mime_type: "audio/ogg; codecs=opus" },
    });
    const voiceDraft = (await draftsNow()).find((d) => d.kind === "voice_reply");
    check(
      "voice note becomes a voice draft carrying the transcript",
      Boolean(voiceDraft) && voiceDraft?.transcript === "What is the price of TEST Product Alpha?",
      voiceDraft,
    );
    const voiceApprove = await jsonFetch(base, `/ai/drafts/${voiceDraft?.id}/approve`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({}),
    });
    check(
      "approving the voice draft sends a voice note back",
      voiceApprove.status === 200 && stub.sent.some((s) => s.kind === "audio" && s.to === "923001234567"),
      voiceApprove.body,
    );

    // 22. Photo -> product draft priced from the catalogue.
    stub.setMediaFixture("media-photo-smoke", Buffer.from("FIXTURE-VISION: test-prod-beta:0.92"), "image/jpeg");
    await waMessage(customerValue, {
      from: "923001234567",
      id: "wamid.AI3",
      timestamp: "1730902200",
      type: "image",
      image: { id: "media-photo-smoke", mime_type: "image/jpeg" },
    });
    const photoDraft = (await draftsNow()).find(
      (d) => d.kind === "photo_match" && (d.text ?? "").includes("PKR 2200"),
    );
    check(
      "photo creates a product draft with the catalogue price",
      Boolean(photoDraft) && (photoDraft?.text ?? "").includes("TEST Product Beta"),
      photoDraft,
    );

    // 23. Payment screenshot for Bilal's unpaid order -> queue -> approve -> paid.
    stub.setMediaFixture(
      "media-pay-smoke",
      Buffer.from(`FIXTURE-OCR: amount=1700; time=${new Date().toISOString()}`),
      "image/png",
    );
    await waMessage(shopValue, {
      from: shopWaId,
      id: "wamid.AI4",
      timestamp: "1730902300",
      type: "image",
      image: { id: "media-pay-smoke", mime_type: "image/png" },
    });
    const queue1 = await jsonFetch(base, "/ai/payments?status=awaiting_owner", { headers: auth });
    const matched = ((queue1.body.verifications ?? []) as Array<Record<string, any>>).find(
      (v) => v.matchedOrderId === orderId,
    );
    check(
      "payment screenshot queues a matching verification",
      Boolean(matched) && matched?.verdict === "match" && matched?.fresh === true,
      matched,
    );
    const beforePay = await jsonFetch(base, `/store/orders?waId=${shopWaId}`, { headers: auth });
    check(
      "order is still unpaid before owner approval (human gate)",
      ((beforePay.body.orders ?? []) as Array<Record<string, any>>).find((o) => o.id === orderId)
        ?.paymentStatus === "unpaid",
      beforePay.body,
    );
    const payApprove = await jsonFetch(base, `/ai/payments/${matched?.id}/approve`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({}),
    });
    const afterPay = await jsonFetch(base, `/store/orders?waId=${shopWaId}`, { headers: auth });
    check(
      "owner approval marks the order paid",
      payApprove.status === 200 &&
        payApprove.body.verification?.status === "approved" &&
        ((afterPay.body.orders ?? []) as Array<Record<string, any>>).find((o) => o.id === orderId)
          ?.paymentStatus === "paid",
      payApprove.body,
    );

    // 24. Standalone payer (cart, no order): approval creates the order, paid.
    const saraWaId = "923009999999";
    const saraValue = {
      messaging_product: "whatsapp",
      metadata: { display_phone_number: "15550001234", phone_number_id: "999" },
      contacts: [{ profile: { name: "Sara Smoke" }, wa_id: saraWaId }],
    };
    let saraStamp = 1730903000;
    const saraSays = async (id: string, body: string): Promise<void> => {
      saraStamp += 100;
      await waMessage(saraValue, {
        from: saraWaId,
        id,
        timestamp: String(saraStamp),
        type: "text",
        text: { body },
      });
    };
    await saraSays("wamid.SARA1", "shop");
    await saraSays("wamid.SARA2", "1");
    await saraSays("wamid.SARA3", "add");
    stub.setMediaFixture(
      "media-pay-sara",
      Buffer.from(`FIXTURE-OCR: amount=1700; time=${new Date().toISOString()}`),
      "image/png",
    );
    await waMessage(saraValue, {
      from: saraWaId,
      id: "wamid.SARA4",
      timestamp: "1730903400",
      type: "image",
      image: { id: "media-pay-sara", mime_type: "image/png" },
    });
    const queue2 = await jsonFetch(base, "/ai/payments?status=awaiting_owner", { headers: auth });
    const saraRec = ((queue2.body.verifications ?? []) as Array<Record<string, any>>).find(
      (v) => v.waId === saraWaId,
    );
    check(
      "standalone screenshot queues as a match with no order yet",
      Boolean(saraRec) && saraRec?.verdict === "match" && !saraRec?.matchedOrderId,
      saraRec,
    );
    const saraApprove = await jsonFetch(base, `/ai/payments/${saraRec?.id}/approve`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({}),
    });
    const saraOrders = await jsonFetch(base, `/store/orders?waId=${saraWaId}`, { headers: auth });
    const saraOrderList = (saraOrders.body.orders ?? []) as Array<Record<string, any>>;
    check(
      "standalone approval creates the order already paid",
      saraApprove.status === 200 &&
        Boolean(saraApprove.body.verification?.createdOrderId) &&
        saraOrderList.length === 1 &&
        saraOrderList[0].total === 1700 &&
        saraOrderList[0].paymentStatus === "paid",
      saraApprove.body,
    );

    // 25. Wrong amount -> no_match; owner rejection drafts a polite note.
    const order2 = await jsonFetch(base, "/store/orders", {
      method: "POST",
      headers: auth,
      body: JSON.stringify({
        waId: shopWaId,
        customerName: "Bilal Smoke",
        items: [{ productId: "test-prod-beta", variantSku: "TEST-BETA-S", quantity: 1 }],
      }),
    });
    check(
      "second unpaid order created for the rejection walk",
      order2.status < 300 && order2.body.order?.total === 2400 && order2.body.order?.paymentStatus === "unpaid",
      order2.body,
    );
    stub.setMediaFixture(
      "media-pay-bad",
      Buffer.from(`FIXTURE-OCR: amount=999; time=${new Date().toISOString()}`),
      "image/png",
    );
    await waMessage(shopValue, {
      from: shopWaId,
      id: "wamid.AI5",
      timestamp: "1730903500",
      type: "image",
      image: { id: "media-pay-bad", mime_type: "image/png" },
    });
    const queue3 = await jsonFetch(base, "/ai/payments?status=awaiting_owner", { headers: auth });
    const badRec = ((queue3.body.verifications ?? []) as Array<Record<string, any>>).find(
      (v) => v.amountDetected === 999,
    );
    check("wrong amount proposes no_match", Boolean(badRec) && badRec?.verdict === "no_match", badRec);
    const rejectRes = await jsonFetch(base, `/ai/payments/${badRec?.id}/reject`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({ note: "Amount does not match the order." }),
    });
    const convList2 = await jsonFetch(base, "/inbox/conversations", { headers: auth });
    const bilalConv = ((convList2.body.conversations ?? []) as Array<Record<string, any>>).find(
      (c) => c.waId === shopWaId,
    );
    const bilalDrafts = await jsonFetch(
      base,
      `/ai/drafts?status=pending&conversationId=${bilalConv?.id}`,
      { headers: auth },
    );
    check(
      "rejection is recorded and drafts a polite customer note",
      rejectRes.status === 200 &&
        rejectRes.body.verification?.status === "rejected" &&
        ((bilalDrafts.body.drafts ?? []) as Array<Record<string, any>>).some((d) => d.kind === "payment_note"),
      rejectRes.body,
    );

    // 26. Stale screenshot: flagged not fresh, verdict uncertain.
    const staleIso = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString();
    stub.setMediaFixture(
      "media-pay-stale",
      Buffer.from(`FIXTURE-OCR: amount=2400; time=${staleIso}`),
      "image/png",
    );
    await waMessage(shopValue, {
      from: shopWaId,
      id: "wamid.AI6",
      timestamp: "1730903600",
      type: "image",
      image: { id: "media-pay-stale", mime_type: "image/png" },
    });
    const queue4 = await jsonFetch(base, "/ai/payments?status=awaiting_owner", { headers: auth });
    const staleRec = ((queue4.body.verifications ?? []) as Array<Record<string, any>>).find(
      (v) => v.amountDetected === 2400,
    );
    check(
      "stale screenshot is flagged not fresh with an uncertain verdict",
      Boolean(staleRec) && staleRec?.fresh === false && staleRec?.verdict === "uncertain",
      staleRec,
    );

    // ---- Phase 5: hardening walk -------------------------------------------
    // 27. Readiness distinguishes stub mode from live configuration.
    const ready = await jsonFetch(base, "/ready");
    check(
      "GET /ready reports stub mode with a memory database",
      ready.status === 200 &&
        ready.body.status === "ready" &&
        ready.body.mode === "stub" &&
        ready.body.checks?.database === "memory" &&
        ready.body.checks?.whatsappEngine === "stub" &&
        Array.isArray(ready.body.configWarnings) &&
        ready.body.configWarnings.length > 0,
      ready.body,
    );

    // 28. Security headers + request id on responses, no x-powered-by.
    const healthRaw = await fetch(`${base}/health`);
    check(
      "responses carry security headers and a request id",
      healthRaw.headers.get("x-content-type-options") === "nosniff" &&
        healthRaw.headers.get("x-frame-options") === "DENY" &&
        Boolean(healthRaw.headers.get("x-request-id")) &&
        healthRaw.headers.get("x-powered-by") === null,
    );

    // 29. Metrics are owner-only and count the live data.
    const metricsGuarded = await jsonFetch(base, "/metrics");
    const metrics = await jsonFetch(base, "/metrics", { headers: auth });
    check(
      "GET /metrics is guarded and counts conversations",
      metricsGuarded.status === 401 &&
        metrics.status === 200 &&
        metrics.body.mode === "stub" &&
        metrics.body.conversations?.total >= 2 &&
        metrics.body.messages?.total > 0,
      metrics.body,
    );

    // 30. The login landed in the general audit log; the log is owner-only.
    const auditGuarded = await jsonFetch(base, "/audit");
    const audit = await jsonFetch(base, "/audit?limit=50", { headers: auth });
    const auditEntries = (audit.body.entries ?? []) as Array<Record<string, any>>;
    check(
      "GET /audit is guarded and contains the owner login",
      auditGuarded.status === 401 &&
        audit.status === 200 &&
        auditEntries.some((e) => e.action === "auth.login" && e.actor === "owner"),
      audit.body,
    );

    // 31. Malformed JSON gets a precise 400, not a stack trace.
    const badJsonRes = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{definitely not json",
    });
    const badJsonBody = (await badJsonRes.json().catch(() => ({}))) as Record<string, any>;
    check(
      "malformed JSON body is a 400 invalid_json",
      badJsonRes.status === 400 && badJsonBody.error?.code === "invalid_json",
      badJsonBody,
    );

    // 32. Takeover hard stop over HTTP: muting a conversation stops the
    // assistant from drafting on it; unmuting resumes automation.
    const muteRes = await jsonFetch(base, `/inbox/conversations/${bilalConv?.id}/mute`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({}),
    });
    check(
      "owner can pause automation on a conversation",
      muteRes.status === 200 && muteRes.body.conversation?.botMuted === true,
      muteRes.body,
    );
    const draftsBefore = await jsonFetch(
      base,
      `/ai/drafts?status=pending&conversationId=${bilalConv?.id}`,
      { headers: auth },
    );
    const draftCountBefore = ((draftsBefore.body.drafts ?? []) as Array<Record<string, any>>).length;
    await waMessage(shopValue, {
      from: shopWaId,
      id: "wamid.HS1",
      timestamp: "1730903700",
      type: "text",
      text: { body: "What is the price of TEST Product Alpha?" },
    });
    const draftsAfterMute = await jsonFetch(
      base,
      `/ai/drafts?status=pending&conversationId=${bilalConv?.id}`,
      { headers: auth },
    );
    check(
      "muted conversation gets no AI draft (hard stop)",
      ((draftsAfterMute.body.drafts ?? []) as Array<Record<string, any>>).length === draftCountBefore,
      draftsAfterMute.body,
    );
    const unmuteRes = await jsonFetch(base, `/inbox/conversations/${bilalConv?.id}/unmute`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify({}),
    });
    check(
      "owner can resume automation on a conversation",
      unmuteRes.status === 200 && unmuteRes.body.conversation?.botMuted === false,
      unmuteRes.body,
    );

    socket.close();
  } finally {
    wsHub.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  if (failures > 0) {
    console.error(`[smoke] ${failures} check(s) failed`);
    process.exit(1);
  }
  console.log("[smoke] all checks passed");
}

main().catch((err) => {
  console.error("[smoke] crashed", err);
  process.exit(1);
});
