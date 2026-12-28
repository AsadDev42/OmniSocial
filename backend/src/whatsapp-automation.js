// OmniSocial WhatsApp automation (2026-12-19) — apna system, original code.
// Do raaste, dono premium add-on (separate pricing):
//  1) Meta API: official Cloud API. Incoming = webhook receiver yahan hai
//     (verify token + HMAC signature + message parse + store + automation).
//     Sending native-engine whatsappSend se hota hai (deps.sendWhatsApp).
//  2) QR scan: apni whatsapp-tool service (deploy par chalegi) se session.
//     WHATSAPP_QR_SERVICE_URL + WHATSAPP_QR_SERVICE_TOKEN env lage to QR
//     start/status/send/logout asal call hotay hain; na lage to honest
//     not_connected — fake "connected" kabhi nahi.
// Automation: welcome / keyword / away / followup rules + personalized
// agent (name, tone, guide, daily limit), live human takeover (agent pause),
// opt-out (STOP), message fine-tune hook. State complete-store mein persist.
"use strict";
const crypto = require("crypto");

const DEFAULT_AGENT = { enabled: true, name: "OmniSocial Agent", tone: "friendly",
  guide: "", dailyLimit: 200, humanTakeover: false };
const DEFAULT_RULES = {
  welcome: { enabled: true, text: "Assalamualaikum! Thanks for messaging us. How can we help you today?" },
  keyword: { enabled: true, rules: [] }, // [{keyword, reply}]
  away: { enabled: false, text: "We are away right now and will reply soon.", startHour: 22, endHour: 8 },
  followup: { enabled: false, afterHours: 24, text: "Just checking in — do you still need help?" },
};
const OPT_OUT = /^\s*(stop|unsubscribe|band karo|mat bhejo)\s*$/i;

function verifyWebhook(query = {}, env = process.env) {
  const mode = query["hub.mode"], token = String(query["hub.verify_token"] ?? ""), challenge = query["hub.challenge"];
  const expected = String(env.WHATSAPP_VERIFY_TOKEN || "");
  if (mode !== "subscribe" || !expected || !token) return { ok: false, code: "verify_failed" };
  const a = Buffer.from(token), b = Buffer.from(expected);
  if (a.length === b.length && crypto.timingSafeEqual(a, b))
    return { ok: true, challenge: String(challenge ?? "") };
  return { ok: false, code: "verify_failed" };
}
function verifySignature(rawBody, signature, env = process.env) {
  const secret = env.WHATSAPP_APP_SECRET || env.META_APP_SECRET;
  if (!secret) return { ok: false, code: "no_app_secret", note: "Set WHATSAPP_APP_SECRET at deploy to verify Meta signatures." };
  if (!signature) return { ok: false, code: "no_signature" };
  const expected = "sha256=" + crypto.createHmac("sha256", secret)
    .update(Buffer.isBuffer(rawBody) ? rawBody : String(rawBody ?? "")).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(String(signature));
  return { ok: a.length === b.length && crypto.timingSafeEqual(a, b) };
}
// Meta webhook payload -> flat incoming messages (text + media note + statuses alag)
function parseWebhook(body = {}) {
  const messages = [], statuses = [];
  for (const entry of body.entry || [])
    for (const change of entry.changes || []) {
      const v = change.value || {};
      const names = Object.fromEntries((v.contacts || []).map(c => [c.wa_id, c.profile?.name || null]));
      for (const m of v.messages || [])
        messages.push({ id: m.id, from: m.from, name: names[m.from] || null,
          text: m.text?.body || m.button?.text || m.interactive?.button_reply?.title || "",
          type: m.type || "text", at: m.timestamp ? new Date(Number(m.timestamp) * 1000).toISOString() : null,
          phoneNumberId: v.metadata?.phone_number_id || null, platform: "WhatsApp Business" });
      for (const s of v.statuses || [])
        statuses.push({ id: s.id, to: s.recipient_id, status: s.status, at: s.timestamp || null });
    }
  return { messages, statuses };
}

// Automation decision: pure logic, testable. ctx: {agent, rules, usageToday,
// isFirstMessage, optedOut, now}
function automationReply(message, ctx = {}) {
  const agent = { ...DEFAULT_AGENT, ...(ctx.agent || {}) };
  const rules = { ...DEFAULT_RULES, ...(ctx.rules || {}) };
  const text = String(message?.text || "");
  if (OPT_OUT.test(text)) return { action: "opt_out", reply: "You have been unsubscribed. Reply START anytime to opt back in." };
  if (ctx.optedOut && !/^\s*start\s*$/i.test(text)) return { action: "none", reason: "opted_out" };
  if (!agent.enabled) return { action: "none", reason: "agent_off" };
  if (agent.humanTakeover || ctx.humanTakeover) return { action: "human", reason: "human_takeover" };
  if ((ctx.usageToday || 0) >= (agent.dailyLimit ?? 200)) return { action: "none", reason: "daily_limit" };
  const kw = (rules.keyword?.rules || []).find(r => r.keyword && text.toLowerCase().includes(String(r.keyword).toLowerCase()));
  if (rules.keyword?.enabled && kw) return { action: "reply", via: "keyword", reply: personalize(kw.reply, agent, message) };
  const hour = (ctx.now ? new Date(ctx.now) : new Date()).getHours();
  const away = rules.away;
  if (away?.enabled && inWindow(hour, away.startHour ?? 22, away.endHour ?? 8))
    return { action: "reply", via: "away", reply: personalize(away.text, agent, message) };
  if (ctx.isFirstMessage && rules.welcome?.enabled)
    return { action: "reply", via: "welcome", reply: personalize(rules.welcome.text, agent, message) };
  if (agent.guide) return { action: "reply", via: "agent", reply: personalize(agent.guide, agent, message) };
  return { action: "none", reason: "no_rule_matched" };
}
function inWindow(hour, start, end) { return start <= end ? hour >= start && hour < end : hour >= start || hour < end; }
function personalize(tpl, agent, message) {
  return String(tpl || "").replaceAll("{agent}", agent.name || "Agent")
    .replaceAll("{name}", message?.name || "there").replaceAll("{tone}", agent.tone || "friendly");
}
function followupDue(conversation, rules = DEFAULT_RULES, now = new Date()) {
  const f = rules.followup;
  if (!f?.enabled || !conversation?.lastIncomingAt || conversation.followupSentAt) return false;
  return new Date(now) - new Date(conversation.lastIncomingAt) >= (f.afterHours ?? 24) * 3600e3;
}

// QR session client — apni whatsapp-tool service. Env na ho to honest null-ish.
function createQrClient(env = process.env, fetchFn = globalThis.fetch) {
  const rawBase = String(env.WHATSAPP_QR_SERVICE_URL || "").trim().replace(/\/$/, "");
  if (!rawBase || typeof fetchFn !== "function") return null;
  let parsed;
  try { parsed = new URL(rawBase); } catch { return null; }
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) return null;
  const base = rawBase;
  const timeoutMs = Number(env.WHATSAPP_QR_TIMEOUT_MS) || 15000;
  const call = async (path, body) => {
    const init = {
      method: body ? "POST" : "GET",
      redirect: "error",
      headers: { "content-type": "application/json",
        ...(env.WHATSAPP_QR_SERVICE_TOKEN ? { authorization: `Bearer ${env.WHATSAPP_QR_SERVICE_TOKEN}` } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    };
    if (timeoutMs > 0 && typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
      try { init.signal = AbortSignal.timeout(timeoutMs); } catch {}
    }
    const r = await fetchFn(base + path, init);
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return { ok: false, code: "qr_service_error", status: r.status, message: data.message || `QR service HTTP ${r.status}` };
    return { ok: true, ...data };
  };
  // "." and ".." stay as they are when encoded and would lead to another address of the service.
  const seg = (id) => { if (/^\.{0,2}$/.test(String(id ?? ""))) throw Object.assign(new Error("Unknown WhatsApp session."), { status: 400 }); return encodeURIComponent(id); };
  return {
    start: (workspaceId) => call("/session/start", { workspaceId }),       // -> {sessionId, qr, status:"awaiting_scan"}
    status: async (sessionId) => call(`/session/${seg(sessionId)}/status`),
    send: async (sessionId, to, text) => call(`/session/${seg(sessionId)}/send`, { to, text }),
    logout: async (sessionId) => call(`/session/${seg(sessionId)}/logout`, {}),
  };
}
const QR_NOT_CONNECTED = { ok: false, code: "not_connected", method: "qr_scan",
  message: "QR connect needs your own whatsapp-tool service running on the deployment (WHATSAPP_QR_SERVICE_URL). It is not connected yet, and a fake QR is never shown.",
  pending: "backend_live" };
const META_NOT_CONNECTED = { ok: false, code: "not_connected", method: "meta_api",
  message: "The Meta API needs WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_VERIFY_TOKEN in the deployment environment. It is not connected yet.",
  pending: "backend_live" };

module.exports = { DEFAULT_AGENT, DEFAULT_RULES, verifyWebhook, verifySignature,
  parseWebhook, automationReply, followupDue, createQrClient, QR_NOT_CONNECTED, META_NOT_CONNECTED };
