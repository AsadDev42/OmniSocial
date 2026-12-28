// OmniSocial mailer (2026-12-19) — the transport behind
// email-templates.js sendEmail(mailer, {to, template, data, prefs}).
// createMailer(env, fetchFn) returns an async fn({to, subject, text, html})
// or null when nothing is configured. null is honest: sendEmail then
// returns {ok:false, code:"not_connected"} — email is never faked as sent.
//
// Company email hi bhejegai (Asad, 2026-12-19): koi third-party mail
// service NAHI (Resend waghera khatam). Transport sirf apna SMTP client hai
// — original code, Node builtins only (net/tls), no third-party library.
// From = company email (COMPANY_EMAIL / MAIL_FROM / SMTP_FROM), To = user
// ki signup/sign-in email (routes enforce karte hain). Company mail server
// deploy/live par connect hoga; tab tak honest not_connected, fake sent nahi.
// Env: SMTP_HOST (+ SMTP_PORT, SMTP_USER, SMTP_PASS, COMPANY_EMAIL)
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

function companyFrom(env = {}) {
  return cleanHeader(env.COMPANY_EMAIL || env.MAIL_FROM || env.SMTP_FROM
    || (env.SMTP_USER && env.SMTP_USER.includes("@") ? env.SMTP_USER : ""));
}
function mailerStatus(env = process.env) {
  if (env.SMTP_HOST) return { connected: true, provider: "company_smtp", own: true, thirdParty: false,
    from: companyFrom(env) || null, host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT) || 587, auth: !!(env.SMTP_USER && env.SMTP_PASS) };
  return { connected: false, provider: null, own: true, thirdParty: false, code: "not_connected",
    pending: "backend_live",
    message: "Company email is not connected yet. A live deployment needs a company mail server (SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS + COMPANY_EMAIL), after which templates will be sent to the signup email. Email NOT sent." };
}
function pickTransport(env = {}) { return env.SMTP_HOST ? "smtp" : null; }

function validate({ to, subject, text, html }) {
  const recipients = asList(to);
  if (!recipients.length) throw Object.assign(new Error("Recipient email required."), { code: "no_recipient" });
  if (!cleanHeader(subject)) throw Object.assign(new Error("Email subject required."), { code: "no_subject" });
  if (!text && !html) throw Object.assign(new Error("Email text or html required."), { code: "no_body" });
  return recipients;
}

// ---- Minimal SMTP client (net/tls, AUTH LOGIN, STARTTLS when offered) ----
// Deliberately small: one message per connection, no pooling/queue/retry.
// Callers that need retries wrap this. Limits are reported, not hidden.
function encodeSubject(subject) {
  const s = cleanHeader(subject);
  // RFC 2047 encoded-word for non-ASCII subjects (Urdu etc.).
  if (/^[\x20-\x7e]*$/.test(s)) return s;
  // One encoded word holds at most 75 characters, so a long subject is a folded row of them.
  const parts = [];
  let part = "";
  for (const ch of s) {
    if (Buffer.byteLength(part + ch, "utf8") > 45) { parts.push(part); part = ""; }
    part += ch;
  }
  parts.push(part);
  return parts.map(x => `=?UTF-8?B?${Buffer.from(x, "utf8").toString("base64")}?=`).join("\r\n ");
}
// Extra headers a message may carry. Any other name is left out, and a value stays on one line.
const EXTRA_HEADERS = ["Message-ID", "List-Unsubscribe", "List-Unsubscribe-Post", "Auto-Submitted"];
const extraHeaders = headers => EXTRA_HEADERS.filter(name => headers && headers[name])
  .map(name => `${name}: ${cleanHeader(headers[name]).replace(/[^\x20-\x7e]/g, "")}`);
const b64Lines = s => Buffer.from(String(s), "utf8").toString("base64").replace(/.{76}/g, "$&\r\n");

function buildMime({ from, recipients, subject, text, html, replyTo, headers: extra }) {
  const headers = [
    `From: ${cleanHeader(from)}`,
    `To: ${recipients.join(", ")}`,
    ...(replyTo ? [`Reply-To: ${cleanHeader(replyTo)}`] : []),
    `Subject: ${encodeSubject(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    ...extraHeaders(extra),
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
  const from = companyFrom(env);
  const implicitTls = /^(1|true|yes)$/i.test(env.SMTP_SECURE || "") || port === 465;
  const wantStartTls = !/^(0|false|no)$/i.test(env.SMTP_STARTTLS || "");
  const timeoutMs = Number(env.SMTP_TIMEOUT_MS) || 15000;
  const ehloName = cleanHeader(env.SMTP_EHLO || "omnisocial.app");

  const mailer = ({ to, subject, text, html, replyTo, headers } = {}) => new Promise((resolve, reject) => {
    let recipients;
    try {
      recipients = validate({ to, subject, text, html });
      if (!from) throw Object.assign(new Error("COMPANY_EMAIL not set (mail is only sent from the company email)."), { code: "mailer_not_configured" });
    } catch (e) { return reject(e); }

    // bodySent: the whole message left this machine, so without an answer nobody knows whether it arrived.
    let socket = null, buffer = "", waiter = null, settled = false, bodySent = false;
    const fail = e => {
      if (settled) return; settled = true; clearTimeout(timer);
      try { socket && socket.destroy(); } catch { /* already gone */ }
      reject(Object.assign(e instanceof Error ? e : new Error(String(e)),
        { code: e.code || "mailer_send_failed", provider: "smtp", ...(bodySent && !e.smtpCode ? { maybeSent: true } : {}) }));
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
      s.on("data", chunk => { buffer += chunk; if (buffer.length > 65536) return fail(new Error("The mail server sent too much.")); if (waiter) waiter(); });
      s.on("error", fail);
      s.on("close", () => { if (!settled) fail(new Error("SMTP connection closed early.")); });
    };
    // label: what a failed step is called. The two login lines are a name and a password, so they are never repeated.
    const refused = (label, reply) => Object.assign(new Error(`SMTP ${label} failed: ${reply.code} ${reply.text.split("\n").pop()}`),
      { smtpCode: reply.code, smtpCommand: label });
    const cmd = async (line, expect, label = line.split(" ")[0]) => {
      socket.write(line + "\r\n");
      const reply = await readReply();
      const ok = Array.isArray(expect) ? expect.includes(reply.code) : reply.code === expect;
      if (!ok) throw refused(label, reply);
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
      if (!implicitTls && wantStartTls && /^250[ -]STARTTLS\s*$/im.test(ehlo.text)) {
        await cmd("STARTTLS", 220);
        const plain = socket;
        plain.removeAllListeners("data"); plain.removeAllListeners("error"); plain.removeAllListeners("close");
        buffer = "";
        attach(tls.connect({ socket: plain, servername: host }));
        await new Promise((res, rej) => { socket.once("secureConnect", res); socket.once("error", rej); });
        ehlo = await cmd(`EHLO ${ehloName}`, 250);
      }
      // The login is never sent in plain text over a network. Only the same machine, or SMTP_STARTTLS=0, may do without TLS.
      const sameMachine = /^(localhost|127(?:\.\d{1,3}){3}|::1)$/i.test(host);
      if (user && pass && !socket.encrypted && wantStartTls && !sameMachine)
        throw Object.assign(new Error("The mail server offers no encrypted connection, so the login was not sent."), { code: "mailer_no_tls" });
      if (user && pass) {
        await cmd("AUTH LOGIN", 334);
        await cmd(Buffer.from(user, "utf8").toString("base64"), 334, "AUTH");
        await cmd(Buffer.from(pass, "utf8").toString("base64"), 235, "AUTH");
      }
      await cmd(`MAIL FROM:<${addrOnly(from)}>`, 250);
      for (const rcpt of recipients) await cmd(`RCPT TO:<${addrOnly(rcpt)}>`, [250, 251]);
      await cmd("DATA", 354);
      socket.write(buildMime({ from, recipients, subject, text, html, replyTo, headers }));
      bodySent = true;
      const done = await readReply();
      if (done.code !== 250) throw refused("DATA", done);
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

function createMailer(env = process.env) {
  return pickTransport(env || {}) === "smtp" ? smtpMailer(env) : null; // honest not_connected
}

module.exports = { createMailer, mailerStatus, pickTransport, companyFrom };
