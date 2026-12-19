// OmniSocial mailer (2026-12-19) — the transport behind
// email-templates.js sendEmail(mailer, {to, template, data, prefs}).
// createMailer(env, fetchFn) returns an async fn({to, subject, text, html})
// or null when nothing is configured. null is honest: sendEmail then
// returns {ok:false, code:"not_connected"} — email is never faked as sent.
//
// Apna system pehle (Asad, 2026-12-19): default transport is OUR OWN SMTP
// client below — original code, Node builtins only (net/tls), no third-party
// library, nothing copied (licence-clean). Resend is ONLY an optional
// transport when the owner sets its key and no SMTP is configured, or when
// MAIL_TRANSPORT=resend is chosen explicitly.
// Priority:
//   1. SMTP (own) — SMTP_HOST (+ SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM)
//   2. Resend (optional) — RESEND_API_KEY (+ RESEND_FROM | MAIL_FROM | SMTP_FROM)
//   3. null    — not connected
// No secrets in code; everything via env. Keys/passwords are never put in
// error messages or return values.
"use strict";

const net = require("net");
const tls = require("tls");

const cleanHeader = v => String(v ?? "").replace(/[\r\n]+/g, " ").trim();
// "Name <a@b.c>" -> "a@b.c"; bare address passes through.
const addrOnly = v => {
  const m = /<([^<>]+)>/.exec(String(v || ""));
  return cleanHeader(m ? m[1] : v);
};
const asList = to => (Array.isArray(to) ? to : [to]).map(cleanHeader).filter(Boolean);

function mailerStatus(env = process.env) {
  const chosen = pickTransport(env);
  if (chosen === "smtp") return { connected: true, provider: "smtp", own: true, host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT) || 587, auth: !!(env.SMTP_USER && env.SMTP_PASS) };
  if (chosen === "resend") return { connected: true, provider: "resend", own: false, optional: true };
  return { connected: false, provider: null, code: "not_connected",
    message: "Mailer not connected. Set SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/SMTP_FROM (own SMTP, default) or optionally RESEND_API_KEY." };
}

// Own SMTP wins by default; Resend only if explicitly chosen or SMTP absent.
function pickTransport(env = {}) {
  const explicit = String(env.MAIL_TRANSPORT || "").toLowerCase();
  if (explicit === "resend" && env.RESEND_API_KEY) return "resend";
  if (explicit === "smtp" && env.SMTP_HOST) return "smtp";
  if (env.SMTP_HOST) return "smtp";
  if (env.RESEND_API_KEY) return "resend";
  return null;
}

function validate({ to, subject, text, html }) {
  const recipients = asList(to);
  if (!recipients.length) throw Object.assign(new Error("Recipient email required."), { code: "no_recipient" });
  if (!cleanHeader(subject)) throw Object.assign(new Error("Email subject required."), { code: "no_subject" });
  if (!text && !html) throw Object.assign(new Error("Email text or html required."), { code: "no_body" });
  return recipients;
}

// ---- Resend (https://resend.com/docs/api-reference/emails/send-email) ----
function resendMailer(env, fetchFn) {
  const from = cleanHeader(env.RESEND_FROM || env.MAIL_FROM || env.SMTP_FROM
    || "OmniSocial <onboarding@resend.dev>");
  const mailer = async ({ to, subject, text, html, replyTo, cc, bcc } = {}) => {
    const recipients = validate({ to, subject, text, html });
    const body = { from, to: recipients, subject: cleanHeader(subject) };
    if (text) body.text = String(text);
    if (html) body.html = String(html);
    if (replyTo) body.reply_to = cleanHeader(replyTo);
    if (cc) body.cc = asList(cc);
    if (bcc) body.bcc = asList(bcc);
    let res;
    try {
      res = await fetchFn("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch (e) {
      throw Object.assign(new Error(`Resend request failed: ${e.message}`),
        { code: "mailer_network_error", provider: "resend" });
    }
    let data = null;
    try { data = typeof res.json === "function" ? await res.json() : null; } catch { /* non-JSON body */ }
    if (!res.ok) {
      const detail = (data && (data.message || data.name)) || `HTTP ${res.status}`;
      throw Object.assign(new Error(`Resend send failed: ${detail}`),
        { code: "mailer_send_failed", provider: "resend", status: res.status });
    }
    return { ok: true, provider: "resend", id: (data && data.id) || null, status: res.status };
  };
  mailer.provider = "resend";
  mailer.from = from;
  return mailer;
}

// ---- Minimal SMTP client (net/tls, AUTH LOGIN, STARTTLS when offered) ----
// Deliberately small: one message per connection, no pooling/queue/retry.
// Callers that need retries wrap this. Limits are reported, not hidden.
function encodeSubject(subject) {
  const s = cleanHeader(subject);
  // RFC 2047 encoded-word for non-ASCII subjects (Urdu etc.).
  return /^[\x20-\x7e]*$/.test(s) ? s
    : `=?UTF-8?B?${Buffer.from(s, "utf8").toString("base64")}?=`;
}
const b64Lines = s => Buffer.from(String(s), "utf8").toString("base64").replace(/.{76}/g, "$&\r\n");

function buildMime({ from, recipients, subject, text, html, replyTo }) {
  const headers = [
    `From: ${cleanHeader(from)}`,
    `To: ${recipients.join(", ")}`,
    ...(replyTo ? [`Reply-To: ${cleanHeader(replyTo)}`] : []),
    `Subject: ${encodeSubject(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
  ];
  let body;
  if (text && html) {
    const boundary = "omni_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    headers.push(`Content-Type: multipart/alternative; boundary="${boundary}"`);
    body = [`--${boundary}`,
      'Content-Type: text/plain; charset="utf-8"', "Content-Transfer-Encoding: base64", "", b64Lines(text),
      `--${boundary}`,
      'Content-Type: text/html; charset="utf-8"', "Content-Transfer-Encoding: base64", "", b64Lines(html),
      `--${boundary}--`, ""].join("\r\n");
  } else if (html) {
    headers.push('Content-Type: text/html; charset="utf-8"', "Content-Transfer-Encoding: base64");
    body = b64Lines(html);
  } else {
    headers.push('Content-Type: text/plain; charset="utf-8"', "Content-Transfer-Encoding: base64");
    body = b64Lines(text);
  }
  // Dot-stuffing: a line starting with "." must not end DATA early.
  const stuffed = (headers.join("\r\n") + "\r\n\r\n" + body)
    .replace(/\r?\n/g, "\r\n").replace(/^\./gm, "..");
  return stuffed + (stuffed.endsWith("\r\n") ? "" : "\r\n") + ".\r\n";
}

function smtpMailer(env) {
  const host = env.SMTP_HOST;
  const port = Number(env.SMTP_PORT) || 587;
  const user = env.SMTP_USER || null;
  const pass = env.SMTP_PASS || null;
  const from = cleanHeader(env.SMTP_FROM || env.MAIL_FROM || (user && user.includes("@") ? user : ""));
  const implicitTls = /^(1|true|yes)$/i.test(env.SMTP_SECURE || "") || port === 465;
  const wantStartTls = !/^(0|false|no)$/i.test(env.SMTP_STARTTLS || "");
  const timeoutMs = Number(env.SMTP_TIMEOUT_MS) || 15000;
  const ehloName = cleanHeader(env.SMTP_EHLO || "omnisocial.app");

  const mailer = ({ to, subject, text, html, replyTo } = {}) => new Promise((resolve, reject) => {
    let recipients;
    try {
      recipients = validate({ to, subject, text, html });
      if (!from) throw Object.assign(new Error("SMTP_FROM not set."), { code: "mailer_not_configured" });
    } catch (e) { return reject(e); }

    let socket = null, buffer = "", waiter = null, settled = false;
    const fail = e => {
      if (settled) return; settled = true;
      try { socket && socket.destroy(); } catch { /* already gone */ }
      reject(Object.assign(e instanceof Error ? e : new Error(String(e)),
        { code: e.code || "mailer_send_failed", provider: "smtp" }));
    };
    const timer = setTimeout(() => fail(Object.assign(
      new Error(`SMTP timed out after ${timeoutMs}ms (${host}:${port})`), { code: "mailer_timeout" })), timeoutMs);

    // Read one (possibly multiline) SMTP reply: "250-..." lines until "250 ...".
    const readReply = () => new Promise((res, rej) => {
      const tryParse = () => {
        const lines = buffer.split("\r\n");
        for (let i = 0; i < lines.length - 1; i++) {
          const m = /^(\d{3})([ -])(.*)$/.exec(lines[i]);
          if (m && m[2] === " ") {
            const reply = { code: Number(m[1]), text: lines.slice(0, i + 1).join("\n") };
            buffer = lines.slice(i + 1).join("\r\n");
            waiter = null; return res(reply);
          }
          if (!m && lines[i]) { waiter = null; return rej(new Error(`Bad SMTP reply: ${lines[i]}`)); }
        }
        waiter = tryParse;
      };
      tryParse();
    });
    const attach = s => {
      socket = s;
      s.setEncoding("utf8");
      s.on("data", chunk => { buffer += chunk; if (waiter) waiter(); });
      s.on("error", fail);
      s.on("close", () => { if (!settled) fail(new Error("SMTP connection closed early.")); });
    };
    const cmd = async (line, expect) => {
      socket.write(line + "\r\n");
      const reply = await readReply();
      const ok = Array.isArray(expect) ? expect.includes(reply.code) : reply.code === expect;
      if (!ok) throw new Error(`SMTP ${line.split(" ")[0]} failed: ${reply.code} ${reply.text.split("\n").pop()}`);
      return reply;
    };

    (async () => {
      attach(implicitTls
        ? tls.connect({ host, port, servername: host })
        : net.connect({ host, port }));
      await new Promise((res, rej) => {
        socket.once(implicitTls ? "secureConnect" : "connect", res);
        socket.once("error", rej);
      });
      const greeting = await readReply();
      if (greeting.code !== 220) throw new Error(`SMTP greeting failed: ${greeting.code}`);
      let ehlo = await cmd(`EHLO ${ehloName}`, 250);
      if (!implicitTls && wantStartTls && /STARTTLS/i.test(ehlo.text)) {
        await cmd("STARTTLS", 220);
        const plain = socket;
        plain.removeAllListeners("data"); plain.removeAllListeners("error"); plain.removeAllListeners("close");
        buffer = "";
        attach(tls.connect({ socket: plain, servername: host }));
        await new Promise((res, rej) => { socket.once("secureConnect", res); socket.once("error", rej); });
        ehlo = await cmd(`EHLO ${ehloName}`, 250);
      }
      if (user && pass) {
        await cmd("AUTH LOGIN", 334);
        await cmd(Buffer.from(user, "utf8").toString("base64"), 334);
        await cmd(Buffer.from(pass, "utf8").toString("base64"), 235);
      }
      await cmd(`MAIL FROM:<${addrOnly(from)}>`, 250);
      for (const rcpt of recipients) await cmd(`RCPT TO:<${addrOnly(rcpt)}>`, [250, 251]);
      await cmd("DATA", 354);
      socket.write(buildMime({ from, recipients, subject, text, html, replyTo }));
      const done = await readReply();
      if (done.code !== 250) throw new Error(`SMTP DATA failed: ${done.code} ${done.text}`);
      try { await cmd("QUIT", 221); } catch { /* message already accepted */ }
      settled = true; clearTimeout(timer);
      try { socket.end(); } catch { /* ignore */ }
      resolve({ ok: true, provider: "smtp", response: done.text.split("\n").pop() });
    })().catch(e => { clearTimeout(timer); fail(e); });
  });
  mailer.provider = "smtp";
  mailer.from = from || null;
  return mailer;
}

function createMailer(env = process.env, fetchFn = globalThis.fetch) {
  const chosen = pickTransport(env || {});
  if (chosen === "smtp") return smtpMailer(env); // own system, default
  if (chosen === "resend") {
    if (typeof fetchFn !== "function") return null; // cannot call Resend honestly
    return resendMailer(env, fetchFn); // optional transport only
  }
  return null; // honest not_connected — sendEmail reports it, nothing faked
}

module.exports = { createMailer, mailerStatus, pickTransport };
