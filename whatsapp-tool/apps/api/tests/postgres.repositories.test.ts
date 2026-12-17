import { beforeAll, describe, expect, it } from "vitest";
import { DataType, newDb } from "pg-mem";
import { runMigrations, type SqlExecutor } from "../src/db/migrate";
import { createPostgresRepositories } from "../src/db/postgres.repositories";
import type { Repositories } from "../src/db/repositories";

// Runs the real Postgres repository code (and the real migration files)
// against pg-mem, an in-process PostgreSQL emulator, because no live
// Postgres server is available in this environment.

let repos: Repositories;
let exec: SqlExecutor;

beforeAll(async () => {
  // noAstCoverageCheck: pg-mem's planner does not fully read some inline
  // column constraints (PRIMARY KEY / DEFAULT now()) that real Postgres
  // accepts; the DDL itself is valid production SQL.
  const db = newDb({ noAstCoverageCheck: true });
  // pg-mem models timestamps at millisecond precision and lacks PostgreSQL to_char.
  db.public.registerFunction({
    name: "to_char", args: [DataType.timestamptz, DataType.text], returns: DataType.text,
    implementation: (value: Date) => value.toISOString(),
  });
  const { Pool } = db.adapters.createPg();
  const pool = new Pool();
  exec = pool as unknown as SqlExecutor;
  const applied = await runMigrations(exec);
  expect(applied).toContain("0001_initial.sql");
  expect(applied).toContain("0002_store.sql");
  expect(applied).toContain("0003_ai.sql");
  expect(applied).toContain("0004_hardening.sql");
  expect(applied).toContain("0005_whatsapp_opt_outs.sql");
  // Second run is a no-op.
  expect(await runMigrations(exec)).toEqual([]);
  repos = createPostgresRepositories(exec);
});

describe("postgres repositories", () => {
  it("stores and finds users, deduplicated by email", async () => {
    const user = await repos.users.create({ email: "Owner@Example.com", passwordHash: "scrypt$hash" });
    expect(user.email).toBe("owner@example.com");
    const again = await repos.users.create({ email: "owner@example.com", passwordHash: "scrypt$other" });
    expect(again.id).toBe(user.id);
    expect(await repos.users.count()).toBe(1);
    expect((await repos.users.findByEmail("owner@example.com"))?.passwordHash).toBe("scrypt$hash");
    expect(await repos.users.findByEmail("ghost@example.com")).toBeNull();
  });

  it("upserts contacts and conversations by wa id", async () => {
    const contact = await repos.contacts.upsertByWaId("923001234567", "Ayesha Khan");
    expect(contact.displayName).toBe("Ayesha Khan");
    const renamed = await repos.contacts.upsertByWaId("923001234567", "Ayesha K.");
    expect(renamed.id).toBe(contact.id);
    expect(renamed.displayName).toBe("Ayesha K.");
    // A nameless upsert must not erase the known name.
    const kept = await repos.contacts.upsertByWaId("923001234567");
    expect(kept.displayName).toBe("Ayesha K.");
    expect(await repos.contacts.list()).toHaveLength(1);

    const conversation = await repos.conversations.upsertByWaId("923001234567", "Ayesha K.");
    const same = await repos.conversations.upsertByWaId("923001234567");
    expect(same.id).toBe(conversation.id);
    expect((await repos.conversations.findByWaId("923001234567"))?.id).toBe(conversation.id);
  });

  it("stores messages idempotently and updates status", async () => {
    const conversation = await repos.conversations.upsertByWaId("923001234567");
    const message = {
      id: "wamid.PG1",
      conversationId: conversation.id,
      direction: "inbound" as const,
      kind: "text" as const,
      body: "Hello from pg",
      status: "received" as const,
      timestamp: "2024-11-07T00:00:00.000Z",
    };
    const first = await repos.messages.createIfAbsent(message);
    expect(first.created).toBe(true);
    const dupe = await repos.messages.createIfAbsent(message);
    expect(dupe.created).toBe(false);
    expect(dupe.message.id).toBe("wamid.PG1");

    const listed = await repos.messages.listByConversation(conversation.id);
    expect(listed).toHaveLength(1);
    expect(listed[0]).toMatchObject({ body: "Hello from pg", timestamp: "2024-11-07T00:00:00.000Z" });

    const updated = await repos.messages.updateStatus("wamid.PG1", "read");
    expect(updated?.status).toBe("read");
    expect(await repos.messages.updateStatus("wamid.MISSING", "read")).toBeNull();
  });

  it("pages conversations in newest-first activity order with a stable ID tie-break", async () => {
    const activity = "2024-01-01T00:00:00.111Z";
    const first = await repos.conversations.upsertByWaId("15551234591");
    const second = await repos.conversations.upsertByWaId("15551234592");
    const third = await repos.conversations.upsertByWaId("15551234593");
    for (const { id } of [first, second, third]) await repos.conversations.update(id, { lastMessageAt: activity });
    const ids = [first.id, second.id, third.id].sort();
    const [head] = await repos.conversations.listPage(1, { id: "", at: activity });
    expect(head.conversation.id).toBe(ids[0]);
    expect(Date.parse(head.at)).toBe(Date.parse(activity));
    const next = await repos.conversations.listPage(2, { id: ids[0], at: head.at });
    expect(next.map(row => row.conversation.id)).toEqual(ids.slice(1));
    // These fixture rows must not change the expected first result in the legacy list test.
    for (const id of ids) await repos.conversations.update(id, { lastMessageAt: "2023-01-01T00:00:00.000Z" });
  });

  it("uses a thread-scoped older-message anchor, including tied timestamps", async () => {
    const conversation = await repos.conversations.upsertByWaId("15551234598");
    const other = await repos.conversations.upsertByWaId("15551234599");
    for (const { id } of [conversation, other]) {
      await repos.conversations.update(id, { lastMessageAt: "2023-01-01T00:00:00.000Z" });
    }
    const add = (id: string, conversationId: string, timestamp: string) =>
      repos.messages.createIfAbsent({ id, conversationId, direction: "inbound", kind: "text",
        body: "fixture", status: "received", timestamp });
    await add("a-boundary", conversation.id, "2026-12-17T08:00:00.000Z");
    await add("b-boundary", conversation.id, "2026-12-17T08:00:00.000Z");
    await add("c-boundary", conversation.id, "2026-12-17T08:00:00.000Z");
    await add("later-boundary", conversation.id, "2026-12-17T08:00:01.000Z");
    await add("foreign-boundary", other.id, "2026-12-17T08:00:01.000Z");
    expect((await repos.messages.listByConversation(conversation.id, 2)).map(m => m.id))
      .toEqual(["c-boundary", "later-boundary"]);
    expect((await repos.messages.listByConversation(conversation.id, 2, "c-boundary")).map(m => m.id))
      .toEqual(["a-boundary", "b-boundary"]);
    expect(await repos.messages.listByConversation(conversation.id, 2, "foreign-boundary")).toEqual([]);
  });

  it("round-trips the phase 3 store repositories", async () => {
    const product = await repos.products.upsert({
      id: "test-prod-alpha",
      name: "TEST Product Alpha",
      description: "fixture",
      price: 1500,
      currency: "PKR",
      variants: [{ sku: "TEST-A-1", label: "One", price: 1500, inStock: true }],
      inStock: true,
      active: true,
      updatedAt: "2024-11-07T00:00:00.000Z",
    });
    expect(product.price).toBe(1500);
    const repriced = await repos.products.upsert({ ...product, price: 1600 });
    expect(repriced.price).toBe(1600);
    expect(await repos.products.list()).toHaveLength(1);
    expect((await repos.products.findById("test-prod-alpha"))?.variants[0].sku).toBe("TEST-A-1");
    expect(await repos.products.list({ activeOnly: true })).toHaveLength(1);

    const conversation = await repos.conversations.upsertByWaId("923001234567");
    const cart = await repos.carts.save({
      id: "cart-1",
      conversationId: conversation.id,
      waId: "923001234567",
      currency: "PKR",
      items: [{ productId: "test-prod-alpha", name: "TEST Product Alpha", unitPrice: 1600, quantity: 2 }],
      createdAt: "2024-11-07T00:00:00.000Z",
      updatedAt: "2024-11-07T00:00:00.000Z",
    });
    expect((await repos.carts.findByConversation(conversation.id))?.items[0].quantity).toBe(2);
    const emptied = await repos.carts.save({ ...cart, items: [] });
    expect(emptied.items).toEqual([]);

    const session = await repos.checkoutSessions.save({
      id: "session-1",
      conversationId: conversation.id,
      waId: "923001234567",
      state: "details_name",
      listingIds: ["test-prod-alpha"],
      customerName: undefined,
      createdAt: "2024-11-07T00:00:00.000Z",
      updatedAt: "2024-11-07T00:00:00.000Z",
    });
    expect(session.state).toBe("details_name");
    const moved = await repos.checkoutSessions.save({ ...session, state: "confirm", customerName: "Pg Buyer" });
    expect(moved.customerName).toBe("Pg Buyer");
    expect((await repos.checkoutSessions.findByConversation(conversation.id))?.state).toBe("confirm");

    const order = await repos.orders.save({
      id: "order-1",
      waId: "923001234567",
      customerName: "Pg Buyer",
      items: [
        { productId: "test-prod-alpha", name: "TEST Product Alpha", quantity: 2, unitPrice: 1600, lineTotal: 3200 },
      ],
      subtotal: 3200,
      deliveryFee: 0,
      total: 3200,
      currency: "PKR",
      status: "pending",
      source: "api",
      paymentStatus: "unpaid",
      history: [{ at: "2024-11-07T00:00:00.000Z", event: "created" }],
      createdAt: "2024-11-07T00:00:00.000Z",
      updatedAt: "2024-11-07T00:00:00.000Z",
    });
    expect(order.total).toBe(3200);
    expect((await repos.orders.list({ status: "pending" })).map((o) => o.id)).toEqual(["order-1"]);
    expect(await repos.orders.list({ status: "shipped" })).toEqual([]);
    const confirmed = await repos.orders.save({ ...order, status: "confirmed" });
    expect(confirmed.status).toBe("confirmed");

    const log = await repos.syncLog.add({
      id: "sync-1",
      startedAt: "2024-11-07T00:00:00.000Z",
      finishedAt: "2024-11-07T00:00:01.000Z",
      source: "fixture",
      productsSeen: 4,
      productsUpserted: 4,
      errors: [],
    });
    expect(log.productsUpserted).toBe(4);
    expect(await repos.syncLog.list()).toHaveLength(1);
  });

  it("patches conversations", async () => {
    const conversation = await repos.conversations.upsertByWaId("923001234567");
    const patched = await repos.conversations.update(conversation.id, {
      unreadCount: 3,
      state: "awaiting_owner",
      lastMessageAt: "2024-11-07T01:00:00.000Z",
    });
    expect(patched).toMatchObject({ unreadCount: 3, state: "awaiting_owner" });
    expect(await repos.conversations.update("missing-id", { unreadCount: 1 })).toBeNull();
    const [first] = await repos.conversations.list();
    expect(first.id).toBe(conversation.id);
  });

  it("round-trips the Phase 4 AI repositories", async () => {
    const now = "2026-11-04T00:00:00.000Z";
    const entry = await repos.knowledge.save({
      id: "kb-1",
      title: "Delivery",
      content: "Delivery takes 2 to 4 working days.",
      tags: ["delivery"],
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    expect(entry.title).toBe("Delivery");
    expect(await repos.knowledge.list({ activeOnly: true })).toHaveLength(1);
    expect((await repos.knowledge.findById("kb-1"))?.content).toContain("2 to 4");
    expect(await repos.knowledge.delete("kb-1")).toBe(true);
    expect(await repos.knowledge.list()).toHaveLength(0);

    const draft = await repos.drafts.save({
      id: "draft-1",
      conversationId: "conv-1",
      waId: "923001234567",
      kind: "text_reply",
      text: "TEST Product Alpha costs PKR 1500.",
      groundingFlags: [],
      status: "pending",
      edited: false,
      createdAt: now,
      updatedAt: now,
    });
    expect(draft.status).toBe("pending");
    expect(await repos.drafts.list({ status: "pending", conversationId: "conv-1" })).toHaveLength(1);
    const sent = await repos.drafts.save({ ...draft, status: "sent", sentMessageId: "wamid.OUT1" });
    expect(sent.sentMessageId).toBe("wamid.OUT1");
    expect(await repos.drafts.list({ status: "pending" })).toHaveLength(0);

    const record = await repos.paymentVerifications.save({
      id: "pay-1",
      conversationId: "conv-1",
      waId: "923001234567",
      messageId: "wamid.PAY1",
      mediaId: "media-pay-1",
      amountDetected: 1700,
      transactionTimeDetected: now,
      fresh: true,
      expectedAmount: 1700,
      verdict: "match",
      verdictNote: "Amount matches.",
      status: "awaiting_owner",
      createdAt: now,
      updatedAt: now,
    });
    expect(record.verdict).toBe("match");
    expect(await repos.paymentVerifications.list({ status: "awaiting_owner" })).toHaveLength(1);
    const approved = await repos.paymentVerifications.save({ ...record, status: "approved" });
    expect(approved.status).toBe("approved");

    await repos.aiSettings.set("draft_mode", "true");
    expect(await repos.aiSettings.get("draft_mode")).toBe("true");
    await repos.aiSettings.set("draft_mode", "false");
    expect(await repos.aiSettings.get("draft_mode")).toBe("false");
    expect(await repos.aiSettings.get("missing")).toBeNull();

    await repos.aiAudit.add({
      id: "audit-1",
      at: now,
      actor: "ai",
      action: "draft.created",
      entityType: "draft",
      entityId: "draft-1",
      detail: "test entry",
    });
    const audit = await repos.aiAudit.list({ limit: 10 });
    expect(audit).toHaveLength(1);
    expect(audit[0].action).toBe("draft.created");
  });

  it("round-trips the Phase 5 hardening schema (bot_muted + audit_log)", async () => {
    const conversation = await repos.conversations.upsertByWaId("923009990001", "Pg Tester");
    expect(conversation.botMuted).toBe(false);
    const muted = await repos.conversations.update(conversation.id, {
      botMuted: true,
      state: "handed_to_owner",
    });
    expect(muted?.botMuted).toBe(true);
    const reread = await repos.conversations.findByWaId("923009990001");
    expect(reread?.botMuted).toBe(true);
    const unmuted = await repos.conversations.update(conversation.id, { botMuted: false });
    expect(unmuted?.botMuted).toBe(false);

    const now = new Date().toISOString();
    await repos.auditLog.add({
      id: "gaudit-1",
      at: now,
      actor: "owner",
      action: "auth.login",
      entityType: "user",
      entityId: "user-1",
      detail: "Dashboard login succeeded",
    });
    await repos.auditLog.add({
      id: "gaudit-2",
      at: now,
      actor: "owner",
      action: "order.transition",
      entityType: "order",
      entityId: "order-1",
      detail: "Order moved to confirmed",
    });
    const all = await repos.auditLog.list();
    expect(all).toHaveLength(2);
    const logins = await repos.auditLog.list({ actionPrefix: "auth." });
    expect(logins).toHaveLength(1);
    expect(logins[0].action).toBe("auth.login");
    expect(await repos.ping()).toBe(true);
  });

  // Keep last: it empties the catalogue the earlier store test filled.
  it("clears the whole product catalogue (store switch)", async () => {
    expect((await repos.products.list()).length).toBeGreaterThan(0);
    await repos.products.clear();
    expect(await repos.products.list()).toEqual([]);
  });
});

it("keeps the first strict opt-out after reopening the SQL repositories and isolates exact scopes", async () => {
  const scope = { workspaceId: "633", installationId: "fixture-persisted", businessAccountId: "13200000001",
    destinationPhoneNumberId: "13200000002", senderWaId: "15550100212" };
  expect(repos.whatsappOptOuts.persistence).toBe("postgres");
  await repos.whatsappOptOuts.revoke(scope, "fixture.first-stop");
  const prior = await repos.whatsappOptOuts.get(scope);
  expect(prior).toMatchObject({ sourceMessageId: "fixture.first-stop" });
  const reopened = createPostgresRepositories(exec);
  await Promise.all([
    reopened.whatsappOptOuts.revoke(scope, "fixture.first-stop"),
    reopened.whatsappOptOuts.revoke(scope, "fixture.later-stop"),
  ]);
  expect(await reopened.whatsappOptOuts.get(scope)).toEqual(prior);
  for (const key of Object.keys(scope) as Array<keyof typeof scope>) {
    expect(await reopened.whatsappOptOuts.get({ ...scope, [key]: "9999999" })).toBeNull();
  }
});
