"use strict";
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("crypto"), fs = require("fs"), os = require("os"), path = require("path");
const WA = require("../src/whatsapp-automation");

test("whatsapp webhook verify + signature + parse", () => {
  const env = { WHATSAPP_VERIFY_TOKEN: "vt", WHATSAPP_APP_SECRET: "sec" };
  assert.deepStrictEqual(WA.verifyWebhook({ "hub.mode": "subscribe", "hub.verify_token": "vt", "hub.challenge": "42" }, env),
    { ok: true, challenge: "42" });
  assert.strictEqual(WA.verifyWebhook({ "hub.mode": "subscribe", "hub.verify_token": "no" }, env).ok, false);
  const raw = JSON.stringify({ a: 1 });
  const sig = "sha256=" + crypto.createHmac("sha256", "sec").update(raw).digest("hex");
  assert.ok(WA.verifySignature(raw, sig, env).ok);
  assert.strictEqual(WA.verifySignature(raw, "sha256=bad", env).ok, false);
  const { messages, statuses } = WA.parseWebhook({ entry: [{ changes: [{ value: {
    metadata: { phone_number_id: "123" }, contacts: [{ wa_id: "92300", profile: { name: "Ali" } }],
    messages: [{ id: "w1", from: "92300", type: "text", text: { body: "price?" }, timestamp: "1766000000" }],
    statuses: [{ id: "w0", recipient_id: "92300", status: "delivered" }] } }] }] });
  assert.strictEqual(messages[0].text, "price?"); assert.strictEqual(messages[0].name, "Ali");
  assert.strictEqual(statuses[0].status, "delivered");
});

test("whatsapp automation: welcome/keyword/away/takeover/limit/opt-out", () => {
  assert.strictEqual(WA.automationReply({ text: "hi" }, { isFirstMessage: true }).via, "welcome");
  const kw = WA.automationReply({ text: "price batao", name: "Ali" },
    { rules: { keyword: { enabled: true, rules: [{ keyword: "price", reply: "Hi {name}, price list bhej raha hun — {agent}" }] } } });
  assert.strictEqual(kw.via, "keyword"); assert.ok(kw.reply.includes("Ali"));
  assert.strictEqual(WA.automationReply({ text: "hi" }, { humanTakeover: true }).action, "human");
  assert.strictEqual(WA.automationReply({ text: "hi" }, { usageToday: 200 }).reason, "daily_limit");
  assert.strictEqual(WA.automationReply({ text: "STOP" }, {}).action, "opt_out");
  assert.strictEqual(WA.automationReply({ text: "hi" }, { optedOut: true }).reason, "opted_out");
  const away = WA.automationReply({ text: "hi" }, { now: "2026-12-19T23:30:00",
    rules: { away: { enabled: true, text: "away", startHour: 22, endHour: 8 } } });
  assert.strictEqual(away.via, "away");
});

test("whatsapp QR client: env na ho to null, ho to asal service call", async () => {
  assert.strictEqual(WA.createQrClient({}), null);
  const calls = [];
  const qr = WA.createQrClient({ WHATSAPP_QR_SERVICE_URL: "https://qr.own.example/", WHATSAPP_QR_SERVICE_TOKEN: "t" },
    async (url, opts) => { calls.push([url, opts]); return { ok: true, json: async () => ({ sessionId: "s1", qr: "data:image/png;base64,x", status: "awaiting_scan" }) }; });
  const out = await qr.start("ws1");
  assert.ok(out.ok && out.qr.startsWith("data:image"));
  assert.strictEqual(calls[0][0], "https://qr.own.example/session/start");
  assert.strictEqual(WA.QR_NOT_CONNECTED.pending, "backend_live");
});

test("email: third-party nahi, sirf company SMTP", () => {
  const { createMailer, mailerStatus, companyFrom } = require("../src/mailer");
  assert.strictEqual(createMailer({ RESEND_API_KEY: "x" }), null); // Resend khatam
  assert.strictEqual(mailerStatus({}).thirdParty, false);
  assert.strictEqual(mailerStatus({}).pending, "backend_live");
  const m = createMailer({ SMTP_HOST: "mail.company.example", COMPANY_EMAIL: "OmniSocial <hello@company.example>" });
  assert.strictEqual(m.provider, "smtp");
  assert.strictEqual(companyFrom({ COMPANY_EMAIL: "hello@company.example" }), "hello@company.example");
  assert.ok(mailerStatus({ SMTP_HOST: "h", COMPANY_EMAIL: "a@b.c" }).connected);
});

test("inbox/comments: sab 25 platforms status ke saath, omit nahi", async () => {
  const { createNativeDeps, PLATFORMS } = require("../src/native-engine");
  const deps = createNativeDeps({ accounts: {}, env: {} });
  const inbox = await deps.fetchInbox({ accounts: {} });
  const seen = new Set(inbox.map(t => t.platform));
  for (const p of PLATFORMS) assert.ok(seen.has(p), "inbox missing " + p);
  const comments = await deps.fetchComments({ accounts: {} });
  const seenC = new Set(comments.map(t => t.platform));
  for (const p of PLATFORMS) assert.ok(seenC.has(p), "comments missing " + p);
});

test("store: whatsapp state restart survive", () => {
  const { createCompleteStore } = require("../src/complete-store");
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "omni-")), "s.json");
  createCompleteStore({ filePath: file }).setWhatsApp("wa:ws1:state", { workspaceId: "ws1", agent: { name: "A" } });
  const again = createCompleteStore({ filePath: file });
  assert.strictEqual(again.getWhatsApp("wa:ws1:state").agent.name, "A");
  assert.ok(again.listWhatsApp("wa:ws1:")["wa:ws1:state"]);
});
