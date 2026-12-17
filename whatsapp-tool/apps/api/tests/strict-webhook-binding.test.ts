import { createHmac } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app";
import { seedOwner } from "../src/auth/auth.service";
import { loadConfig } from "../src/config/env";
import { validateConfig } from "../src/config/validate";
import { createMemoryRepositories } from "../src/db/memory.repositories";
import { encryptSecret } from "../src/lib/secret-box";
import { FixtureStoreBackend } from "../src/store/store.backend";
import { CloudApiAdapter } from "../src/whatsapp/cloud-api.adapter";

const ACCOUNT = "123000000000001", PHONE = "123000000000002";
const OTHER_ACCOUNT = "123000000000003", OTHER_PHONE = "123000000000004";
const SECRET = "synthetic-webhook-hmac-not-a-provider-secret";
const inbound = { id: "fixture.inbound", from: "15550100123", timestamp: "1797513203", type: "text", text: { body: "STOP" } };
const status = { id: "fixture.outbound", status: "delivered", timestamp: "1797513204", recipient_id: "fixture-sender" };
const change = (phone: string | null = PHONE) => ({
  field: "messages",
  value: { metadata: phone === null ? {} : { phone_number_id: phone }, messages: [inbound], statuses: [status] },
});
const payload = (id: string | null = ACCOUNT, ...changes: ReturnType<typeof change>[]) => ({
  object: "whatsapp_business_account", entry: [{ ...(id === null ? {} : { id }), changes: changes.length ? changes : [change()] }],
});

function configFixture(strict: boolean) {
  const config = loadConfig();
  config.isProduction = false;
  config.jwtSecret = "synthetic-strict-binding-login-secret";
  config.owner = { email: "strict-binding@example.invalid", password: "Example fixture password 19" };
  config.whatsapp = {
    token: "synthetic-not-a-provider-token-0123456",
    appSecret: SECRET,
    verifyToken: "synthetic-fixture-token",
    businessAccountId: ACCOUNT,
    phoneNumberId: PHONE,
    graphVersion: "v26.0",
    strictWebhookBinding: strict,
    strictInstallation: { workspaceId: "42", installationId: "isolated-wa-fixture" },
  };
  return config;
}

async function specimen(strict = true, ephemeralFixture = true) {
  const config = configFixture(strict);
  const repos = createMemoryRepositories();
  await seedOwner(repos.users, config);
  const graph = vi.fn(async () => { throw Error("The fixture forbids external calls"); });
  const wa = new CloudApiAdapter(config, graph);
  const built = buildApp({ config, repos, whatsapp: wa, storeBackend: new FixtureStoreBackend(),
    webhookAsyncProcessing: false, allowEphemeralStrictOptOuts: ephemeralFixture });
  const hook = vi.fn(async () => {});
  built.inbox.setInboundHook(hook);
  const touchInbound = vi.spyOn(built.inbox, "handleInbound");
  const touchStatus = vi.spyOn(built.inbox, "handleStatus");
  const server = createServer(built.app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
  const webhook = async (data: unknown, sign = true) => {
    const body = JSON.stringify(data);
    const signature = createHmac("sha256", SECRET).update(body).digest("hex");
    return fetch(base + "/webhooks/whatsapp", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-hub-signature-256": "sha256=" + (sign ? signature : "x") },
      body,
    });
  };
  return { config, repos, built, hook, touchInbound, touchStatus, graph, webhook, base,
    close: () => new Promise<void>(resolve => server.close(() => resolve())),
  };
}

const ledgerScope = { workspaceId: "42", installationId: "isolated-wa-fixture", businessAccountId: ACCOUNT,
  destinationPhoneNumberId: PHONE, senderWaId: inbound.from };
function command(text: string, id: string, sender = inbound.from, kind = "text") {
  const matching = change();
  return payload(ACCOUNT, { ...matching, value: { ...matching.value, statuses: [], messages: [{
    ...inbound, id, from: sender, type: kind, text: { body: text },
    ...(kind === "interactive" ? { interactive: { button_reply: { title: text } } } : {}),
  }] } });
}

describe("strict WhatsApp account binding (signed loopback webhooks only)", () => {
  it("rejects wrong, missing, mixed, and invalidly signed envelopes without touching either inbox path", async () => {
    const run = await specimen();
    try {
      await run.repos.messages.createIfAbsent({
        id: "fixture.outbound", conversationId: "synthetic-thread", direction: "outbound", kind: "text",
        body: "Old fixture", status: "sent", timestamp: "2026-12-17T10:00:00.000Z",
      });
      for (const input of [
        payload(OTHER_ACCOUNT), payload(ACCOUNT, change(OTHER_PHONE)),
        payload(null), payload(ACCOUNT, change(null)),
        payload(ACCOUNT, change(), change(OTHER_PHONE)),
        { object: "whatsapp_business_account", entry: [...payload().entry, ...payload(OTHER_ACCOUNT).entry] },
        { object: "whatsapp_business_account", entry: [] },
      ]) {
        const result = await run.webhook(input);
        expect(result.status).toBe(403);
        const text = await result.text();
        expect(text).toContain("webhook_binding_mismatch");
        for (const id of [ACCOUNT, PHONE, OTHER_ACCOUNT, OTHER_PHONE]) expect(text).not.toContain(id);
      }
      expect((await run.webhook(payload(), false)).status).toBe(401);
      expect(run.touchInbound).not.toHaveBeenCalled();
      expect(run.touchStatus).not.toHaveBeenCalled();
      expect(run.hook).not.toHaveBeenCalled();
      expect(await run.repos.conversations.list()).toEqual([]);
      expect((await run.repos.messages.findById("fixture.outbound"))?.status).toBe("sent");
      expect(run.graph).not.toHaveBeenCalled();
    } finally { await run.close(); }
  });

  it("stores traffic for the exact number without starting Checkout/AI or a sender", async () => {
    const run = await specimen();
    try {
      await run.repos.messages.createIfAbsent({
        id: "fixture.outbound", conversationId: "synthetic-thread", direction: "outbound", kind: "text",
        body: "Old fixture", status: "sent", timestamp: "2026-12-17T10:00:00.000Z",
      });
      const result = await run.webhook(payload());
      expect(result.status).toBe(200);
      expect(await result.json()).toEqual({ received: true });
      expect(run.touchInbound).toHaveBeenCalledWith(expect.objectContaining({
        businessAccountId: ACCOUNT, destinationPhoneNumberId: PHONE,
      }), { deferHook: false, storeOnly: true });
      expect(run.touchStatus).toHaveBeenCalledTimes(1);
      expect(await run.repos.messages.findById(inbound.id)).toMatchObject({ direction: "inbound", body: "STOP" });
      expect((await run.repos.messages.findById(status.id))?.status).toBe("delivered");
      expect(run.hook).not.toHaveBeenCalled();
      expect(run.graph).not.toHaveBeenCalled();
      expect(await run.repos.whatsappOptOuts.get(ledgerScope)).toMatchObject({ sourceMessageId: inbound.id });
    } finally { await run.close(); }
  });

  it("records only independent exact text commands, preserves original evidence, and never replies", async () => {
    const run = await specimen();
    try {
      for (const [index, text] of ["Stop", "  unsubscribe  ", "opt out"].entries()) {
        const sender = String(15550100123 + index), fixture = command(text, "fixture.opt-out-" + index, sender);
        expect((await run.webhook(fixture)).status).toBe(200);
        const scope = { ...ledgerScope, senderWaId: sender };
        const saved = await run.repos.whatsappOptOuts.get(scope);
        expect(saved).toMatchObject({ sourceMessageId: "fixture.opt-out-" + index });
        expect((await run.webhook(fixture)).status).toBe(200);
        expect((await run.webhook(command("STOP", "fixture.repeat-" + index, sender))).status).toBe(200);
        expect(await run.repos.whatsappOptOuts.get(scope)).toEqual(saved);
        expect(await run.repos.whatsappOptOuts.get({ ...scope, installationId: "other-installation" })).toBeNull();
      }
      for (const [index, text] of ["CANCEL", "STOP please", "STOP.", "OPT  OUT", "START"].entries()) {
        const sender = String(15550100141 + index);
        expect((await run.webhook(command(text, "fixture.normal-" + index, sender))).status).toBe(200);
        expect(await run.repos.whatsappOptOuts.get({ ...ledgerScope, senderWaId: sender })).toBeNull();
      }
      expect((await run.webhook(command("STOP", "fixture.button", "15550100180", "interactive"))).status).toBe(200);
      expect(await run.repos.whatsappOptOuts.get({ ...ledgerScope, senderWaId: "15550100180" })).toBeNull();
      expect(run.hook).not.toHaveBeenCalled();
      expect(run.graph).not.toHaveBeenCalled();
    } finally { await run.close(); }
  });

  it("does not acknowledge or touch an inbox when the ledger is unavailable", async () => {
    const run = await specimen();
    try {
      const original = vi.spyOn(run.repos.whatsappOptOuts, "revoke").mockRejectedValueOnce(new Error("Synthetic DB outage"));
      const optOut = command("STOP", "fixture.outage");
      const failed = await run.webhook(optOut);
      expect(failed.status).toBe(503);
      expect(await failed.text()).toContain("strict_opt_out_unavailable");
      expect(run.touchInbound).not.toHaveBeenCalled();
      expect(run.touchStatus).not.toHaveBeenCalled();
      expect(await run.repos.whatsappOptOuts.get(ledgerScope)).toBeNull();
      expect((await run.webhook(optOut)).status).toBe(200);
      expect(original).toHaveBeenCalledTimes(2);
      expect(await run.repos.whatsappOptOuts.get(ledgerScope)).toMatchObject({ sourceMessageId: "fixture.outage" });
      expect(run.graph).not.toHaveBeenCalled();
    } finally { await run.close(); }
  });

  it("keeps the revocation if inbox capture is interrupted and replayed", async () => {
    const run = await specimen();
    try {
      run.touchInbound.mockRejectedValueOnce(new Error("Synthetic crash after ledger write"));
      const optOut = command("STOP", "fixture.interrupted-capture");
      expect((await run.webhook(optOut)).status).toBe(500);
      const first = await run.repos.whatsappOptOuts.get(ledgerScope);
      expect(first).toMatchObject({ sourceMessageId: "fixture.interrupted-capture" });
      expect(await run.repos.messages.findById("fixture.interrupted-capture")).toBeNull();
      expect((await run.webhook(optOut)).status).toBe(200);
      expect(await run.repos.whatsappOptOuts.get(ledgerScope)).toEqual(first);
      expect(await run.repos.messages.findById("fixture.interrupted-capture")).toMatchObject({ direction: "inbound" });
      expect(run.hook).not.toHaveBeenCalled();
      expect(run.graph).not.toHaveBeenCalled();
    } finally { await run.close(); }
  });

  it("refuses ephemeral strict storage unless selected by a test harness", async () => {
    const run = await specimen(true, false);
    try {
      expect((await run.webhook(payload())).status).toBe(503);
      expect(run.touchInbound).not.toHaveBeenCalled();
      expect(run.touchStatus).not.toHaveBeenCalled();
    } finally { await run.close(); }
  });

  it("does not adopt saved credentials, denies dashboard retargets, and fails closed on runtime drift", async () => {
    const run = await specimen();
    try {
      const oldSettings = JSON.stringify({
        businessAccountId: OTHER_ACCOUNT, phoneNumberId: OTHER_PHONE, verifyToken: "other-token",
        tokenEnc: encryptSecret("other-synthetic-token", run.config.jwtSecret),
        appSecretEnc: encryptSecret("other-synthetic-secret", run.config.jwtSecret),
        connectedAt: "2026-12-17T10:00:00.000Z",
      });
      await run.repos.aiSettings.set("settings.whatsapp", oldSettings);
      await run.built.settings.init();
      expect(run.config.whatsapp.phoneNumberId).toBe(PHONE);
      expect(run.config.whatsapp.businessAccountId).toBe(ACCOUNT);
      expect(run.built.settings.whatsappView()).toMatchObject({ phoneNumberId: "", businessAccountId: "", verifyToken: "" });
      const login = await fetch(run.base + "/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(run.config.owner),
      });
      const { token } = await login.json();
      expect(login.status).toBe(200);
      const headers = { "Content-Type": "application/json", Authorization: "Bearer " + token };
      for (const [path, method] of [["/settings/whatsapp/check","POST"],["/settings/whatsapp","PUT"],["/settings/whatsapp","DELETE"]]) {
        const res = await fetch(run.base + path, {
          method, headers, body: method === "DELETE" ? undefined : JSON.stringify({ phoneNumberId: OTHER_PHONE }),
        });
        expect(res.status).toBe(409);
        expect(await res.text()).toContain("whatsapp_binding_locked");
      }
      expect(await run.repos.aiSettings.get("settings.whatsapp")).toBe(oldSettings);
      run.config.whatsapp.phoneNumberId = OTHER_PHONE;
      expect((await run.webhook(payload())).status).toBe(503);
      expect(run.touchInbound).not.toHaveBeenCalled();
      expect(run.touchStatus).not.toHaveBeenCalled();
      expect(run.graph).not.toHaveBeenCalled();
    } finally { await run.close(); }
  });

  it("keeps legacy intake unchanged when mode is off and rejects incomplete strict boot config", async () => {
    const config = configFixture(true);
    config.whatsapp.businessAccountId = "";
    expect(validateConfig(config).errors).toContain("Strict WhatsApp webhook binding requires a configured token and valid business account and phone-number IDs.");
    const run = await specimen(false);
    try {
      expect((await run.webhook(payload(null, change(null)))).status).toBe(200);
      expect(run.hook).toHaveBeenCalledTimes(1);
      expect(await run.repos.whatsappOptOuts.get(ledgerScope)).toBeNull();
      expect(run.touchInbound).toHaveBeenCalledWith(expect.objectContaining({ messageId: inbound.id }), { deferHook: false });
      expect(run.graph).not.toHaveBeenCalled();
    } finally { await run.close(); }
  });
});
