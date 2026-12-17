'use strict';

// PZ-115: Server-Persisted In-App Notifications, Batched Email Digests & Pluggable Mailers
// Zero new runtime dependencies: supports disabled ($0 default), console, Resend (fetch),
// SMTP (pure node:net/node:tls), and AWS SES v2 (pure Node SigV4 fetch).

const crypto = require('node:crypto');
const net = require('node:net');
const tls = require('node:tls');

const NOTIFICATION_EVENT_TYPES = Object.freeze([
  'post.published',
  'post.failed',
  'approval.requested',
  'agent.trust_alert',
  'workspace.invited',
  'system.announcement',
]);

const USER_PREF_EVENT_TYPES = Object.freeze([
  'post.published',
  'post.failed',
  'approval.requested',
  'agent.trust_alert',
  'workspace.invited',
]);

const DIGEST_FREQUENCIES = Object.freeze(['instant', 'daily', 'weekly', 'off']);
const MAIL_DRIVERS = Object.freeze(['disabled', 'console', 'resend', 'smtp', 'ses']);

const EVENT_LABELS = Object.freeze({
  'post.published': 'Published Posts',
  'post.failed': 'Publish Failures',
  'approval.requested': 'Approval Requests',
  'agent.trust_alert': 'Agent Trust Alerts',
  'workspace.invited': 'Workspace Invitations',
  'system.announcement': 'System Announcements',
});

const EMAIL_RE = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(9).toString('hex')}`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeaderValue(value) {
  const s = String(value ?? '');
  if (/[\r\n\u0000]/.test(s)) {
    throw new Error('Email header contains disallowed CR/LF or null control characters.');
  }
  return s.trim();
}

function isValidEmail(raw) {
  if (typeof raw !== 'string') return false;
  const s = raw.trim();
  return s.length > 0 && s.length <= 254 && EMAIL_RE.test(s);
}

function isSafeLink(raw) {
  if (!raw) return true;
  if (typeof raw !== 'string' || raw.length > 1024 || /[\u0000-\u001F\u007F]/.test(raw)) return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function defaultEventsMap() {
  return {
    'post.published': true,
    'post.failed': true,
    'approval.requested': true,
    'agent.trust_alert': true,
    'workspace.invited': true,
  };
}

function hydratePrefs(userId, row) {
  let events = defaultEventsMap();
  if (row && row.events_json) {
    try {
      const parsed = JSON.parse(row.events_json);
      if (parsed && typeof parsed === 'object') {
        for (const ev of USER_PREF_EVENT_TYPES) {
          if (typeof parsed[ev] === 'boolean') events[ev] = parsed[ev];
        }
      }
    } catch { /* keep defaults */ }
  }
  return {
    user_id: userId,
    digest_frequency: (row && DIGEST_FREQUENCIES.includes(row.digest_frequency)) ? row.digest_frequency : 'daily',
    email_enabled: row ? Boolean(row.email_enabled) : true,
    in_app_enabled: row ? Boolean(row.in_app_enabled) : true,
    events,
    quiet_hours_start: (row && row.quiet_hours_start) || '',
    quiet_hours_end: (row && row.quiet_hours_end) || '',
    timezone: (row && row.timezone) || 'UTC',
    last_digest_sent_at: (row && row.last_digest_sent_at) || null,
    updated_at: (row && row.updated_at) || null,
  };
}

function getNotificationPrefs(db, userId) {
  const row = db.prepare('SELECT * FROM user_notification_prefs WHERE user_id = ?').get(userId);
  return hydratePrefs(userId, row);
}

function updateNotificationPrefs(db, userId, patch = {}, now = new Date()) {
  const current = getNotificationPrefs(db, userId);
  const next = { ...current, events: { ...current.events } };

  if (Object.hasOwn(patch, 'digest_frequency')) {
    const freq = String(patch.digest_frequency || '').trim().toLowerCase();
    if (!DIGEST_FREQUENCIES.includes(freq)) {
      throw new Error(`digest_frequency must be one of: ${DIGEST_FREQUENCIES.join(', ')}`);
    }
    next.digest_frequency = freq;
  }
  if (Object.hasOwn(patch, 'email_enabled')) {
    if (typeof patch.email_enabled !== 'boolean') throw new Error('email_enabled must be a boolean.');
    next.email_enabled = patch.email_enabled;
  }
  if (Object.hasOwn(patch, 'in_app_enabled')) {
    if (typeof patch.in_app_enabled !== 'boolean') throw new Error('in_app_enabled must be a boolean.');
    next.in_app_enabled = patch.in_app_enabled;
  }
  if (Object.hasOwn(patch, 'events')) {
    if (!patch.events || typeof patch.events !== 'object' || Array.isArray(patch.events)) {
      throw new Error('events must be an object mapping event types to booleans.');
    }
    for (const [key, val] of Object.entries(patch.events)) {
      if (!USER_PREF_EVENT_TYPES.includes(key)) {
        throw new Error(`Unknown notification event type "${key}".`);
      }
      if (typeof val !== 'boolean') {
        throw new Error(`Preference for "${key}" must be a boolean.`);
      }
      next.events[key] = val;
    }
  }
  if (Object.hasOwn(patch, 'timezone')) {
    const tz = String(patch.timezone || '').trim();
    if (!tz || tz.length > 64 || /[\u0000-\u001F\u007F]/.test(tz)) {
      throw new Error('timezone must be a valid IANA timezone string.');
    }
    next.timezone = tz;
  }
  if (Object.hasOwn(patch, 'quiet_hours_start')) {
    const q = String(patch.quiet_hours_start || '').trim();
    if (q !== '' && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(q)) {
      throw new Error('quiet_hours_start must be HH:MM or empty.');
    }
    next.quiet_hours_start = q;
  }
  if (Object.hasOwn(patch, 'quiet_hours_end')) {
    const q = String(patch.quiet_hours_end || '').trim();
    if (q !== '' && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(q)) {
      throw new Error('quiet_hours_end must be HH:MM or empty.');
    }
    next.quiet_hours_end = q;
  }

  const nowIso = now.toISOString();
  db.prepare(
    `INSERT INTO user_notification_prefs (
       user_id, digest_frequency, email_enabled, in_app_enabled, events_json,
       quiet_hours_start, quiet_hours_end, timezone, last_digest_sent_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       digest_frequency = excluded.digest_frequency,
       email_enabled = excluded.email_enabled,
       in_app_enabled = excluded.in_app_enabled,
       events_json = excluded.events_json,
       quiet_hours_start = excluded.quiet_hours_start,
       quiet_hours_end = excluded.quiet_hours_end,
       timezone = excluded.timezone,
       updated_at = excluded.updated_at`
  ).run(
    userId,
    next.digest_frequency,
    next.email_enabled ? 1 : 0,
    next.in_app_enabled ? 1 : 0,
    JSON.stringify(next.events),
    next.quiet_hours_start,
    next.quiet_hours_end,
    next.timezone,
    next.last_digest_sent_at,
    nowIso
  );

  return getNotificationPrefs(db, userId);
}

// ---- Pure-Node AWS Signature Version 4 (for AWS SES v2) ----

function hmacSha256(key, data) {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data, 'utf8').digest('hex');
}

function signAwsSigV4({
  method,
  url,
  region,
  service = 'ses',
  accessKeyId,
  secretAccessKey,
  sessionToken = '',
  body = '',
  date = new Date(),
}) {
  const parsed = new URL(url);
  const amzDate = date.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body);

  const canonicalHeadersObj = {
    'content-type': 'application/json',
    host: parsed.host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  };
  if (sessionToken) {
    canonicalHeadersObj['x-amz-security-token'] = sessionToken;
  }

  const headerKeys = Object.keys(canonicalHeadersObj).sort();
  const canonicalHeaders = headerKeys.map((k) => `${k}:${String(canonicalHeadersObj[k]).trim()}\n`).join('');
  const signedHeaders = headerKeys.join(';');
  const canonicalRequest = [
    method.toUpperCase(),
    parsed.pathname || '/',
    parsed.search ? parsed.search.slice(1) : '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign, 'utf8').digest('hex');

  const headers = {
    'Content-Type': 'application/json',
    'X-Amz-Date': amzDate,
    'X-Amz-Content-Sha256': payloadHash,
    Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
  if (sessionToken) headers['X-Amz-Security-Token'] = sessionToken;
  return headers;
}

// ---- Pure-Node Minimal SMTP Client (net/tls) ----

function sendViaSmtp(config, mail, { connectImpl = null } = {}) {
  const host = sanitizeHeaderValue(config.host || '');
  const port = Number(config.port || 587);
  const secure = Boolean(config.secure) || port === 465;
  const user = config.user ? String(config.user) : '';
  const pass = config.pass ? String(config.pass) : '';
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
    return Promise.reject(new Error('Invalid SMTP host or port configuration.'));
  }

  const from = sanitizeHeaderValue(mail.from);
  const to = sanitizeHeaderValue(mail.to);
  const subject = sanitizeHeaderValue(mail.subject);
  const messageId = `<${crypto.randomBytes(12).toString('hex')}@${host.replace(/[^a-zA-Z0-9.-]/g, '') || 'omnisocial.local'}>`;
  const boundary = `omni_${crypto.randomBytes(10).toString('hex')}`;

  const mimeLines = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    `Message-ID: ${messageId}`,
    `Date: ${new Date().toUTCString()}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    String(mail.text || ''),
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset=utf-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    String(mail.html || ''),
    '',
    `--${boundary}--`,
  ];
  // RFC 5321 dot-stuffing
  const bodyPayload = mimeLines
    .join('\r\n')
    .replace(/\r?\n/g, '\r\n')
    .replace(/(^|\r\n)\./g, '$1..');

  return new Promise((resolve, reject) => {
    let settled = false;
    let socket = null;
    let buffer = '';
    const waiters = [];

    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      try { if (socket && !socket.destroyed) socket.destroy(); } catch { /* ignore */ }
      if (err) reject(err);
      else resolve(val);
    };

    const readResponse = () => new Promise((res, rej) => {
      const tryFlush = () => {
        const lines = buffer.split('\r\n');
        for (let i = 0; i < lines.length - 1; i++) {
          const line = lines[i];
          if (/^\d{3} /.test(line)) {
            const consumed = lines.slice(0, i + 1).join('\r\n');
            buffer = lines.slice(i + 1).join('\r\n');
            return { code: Number(line.slice(0, 3)), text: consumed };
          }
        }
        return null;
      };
      const immediate = tryFlush();
      if (immediate) return res(immediate);
      waiters.push({ res, rej, tryFlush });
    });

    const attachSocketListeners = (sock) => {
      sock.setTimeout(10000);
      sock.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        while (waiters.length > 0) {
          const hit = waiters[0].tryFlush();
          if (!hit) break;
          const w = waiters.shift();
          w.res(hit);
        }
      });
      sock.on('timeout', () => finish(new Error('SMTP connection timed out.')));
      sock.on('error', (err) => finish(err));
    };

    const cmd = async (line, expectedCodes) => {
      socket.write(`${line}\r\n`);
      const resp = await readResponse();
      if (!expectedCodes.includes(resp.code)) {
        throw new Error(`SMTP error (${resp.code}) on command.`);
      }
      return resp;
    };

    const runProtocol = async () => {
      const greeting = await readResponse();
      if (greeting.code !== 220) throw new Error(`SMTP server rejected connection (${greeting.code}).`);
      const ehlo = await cmd('EHLO omnisocial.local', [250]);

      if (!secure && /STARTTLS/i.test(ehlo.text) && !connectImpl) {
        await cmd('STARTTLS', [220]);
        socket = await new Promise((res, rej) => {
          const upgraded = tls.connect({ socket, servername: host }, () => res(upgraded));
          upgraded.once('error', rej);
        });
        buffer = '';
        attachSocketListeners(socket);
        await cmd('EHLO omnisocial.local', [250]);
      }

      if (user && pass) {
        const authToken = Buffer.from(`\0${user}\0${pass}`, 'utf8').toString('base64');
        await cmd(`AUTH PLAIN ${authToken}`, [235]);
      }

      await cmd(`MAIL FROM:<${from}>`, [250]);
      await cmd(`RCPT TO:<${to}>`, [250, 251]);
      await cmd('DATA', [354]);
      socket.write(`${bodyPayload}\r\n.\r\n`);
      const dataResp = await readResponse();
      if (dataResp.code !== 250) throw new Error(`SMTP DATA failed (${dataResp.code}).`);
      await cmd('QUIT', [221, 250]).catch(() => {});
      finish(null, { ok: true, delivered: true, driver: 'smtp', messageId });
    };

    try {
      if (typeof connectImpl === 'function') {
        socket = connectImpl({ host, port, secure });
        attachSocketListeners(socket);
        runProtocol().catch((e) => finish(e));
      } else {
        socket = secure
          ? tls.connect({ host, port, servername: host })
          : net.connect({ host, port });
        attachSocketListeners(socket);
        socket.once(secure ? 'secureConnect' : 'connect', () => {
          runProtocol().catch((e) => finish(e));
        });
      }
    } catch (err) {
      finish(err);
    }
  });
}

// ---- Pluggable Mail Transport Factory ----

function createMailTransport({
  env = process.env,
  fetchImpl = globalThis.fetch,
  smtpConnectImpl = null,
  logger = console,
  now = () => new Date(),
} = {}) {
  const rawDriver = String(env.OMNI_MAIL_DRIVER || 'disabled').trim().toLowerCase();
  const driver = MAIL_DRIVERS.includes(rawDriver) ? rawDriver : 'disabled';
  const defaultFrom = String(env.OMNI_MAIL_FROM || 'no-reply@omnisocial.local').trim();

  async function send({ to, from = defaultFrom, subject, text, html }) {
    const cleanTo = sanitizeHeaderValue(to);
    const cleanFrom = sanitizeHeaderValue(from);
    const cleanSubject = sanitizeHeaderValue(subject);
    if (!isValidEmail(cleanTo)) throw new Error('Invalid recipient email address.');

    if (driver === 'disabled') {
      return {
        ok: true,
        delivered: false,
        skipped: true,
        driver: 'disabled',
        reason: 'mail_driver_disabled_zero_cost_default',
      };
    }

    if (driver === 'console') {
      const messageId = makeId('msg_console');
      if (logger && typeof logger.info === 'function') {
        logger.info(`[mailer:console] to=${cleanTo} subject=${JSON.stringify(cleanSubject)} id=${messageId}`);
      }
      return { ok: true, delivered: true, driver: 'console', messageId };
    }

    if (driver === 'resend') {
      const apiKey = String(env.RESEND_API_KEY || '').trim();
      if (!apiKey) throw new Error('RESEND_API_KEY is required when OMNI_MAIL_DRIVER=resend.');
      const res = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          from: cleanFrom,
          to: [cleanTo],
          subject: cleanSubject,
          text: String(text || ''),
          html: String(html || ''),
        }),
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        throw new Error(`Resend API error (HTTP ${res.status}).`);
      }
      const data = await res.json().catch(() => ({}));
      return {
        ok: true,
        delivered: true,
        driver: 'resend',
        messageId: String(data.id || makeId('msg_resend')),
      };
    }

    if (driver === 'ses') {
      const region = String(env.AWS_SES_REGION || env.AWS_REGION || 'us-east-1').trim();
      const accessKeyId = String(env.AWS_SES_ACCESS_KEY_ID || env.AWS_ACCESS_KEY_ID || '').trim();
      const secretAccessKey = String(env.AWS_SES_SECRET_ACCESS_KEY || env.AWS_SECRET_ACCESS_KEY || '').trim();
      const sessionToken = String(env.AWS_SESSION_TOKEN || '').trim();
      if (!/^[a-z0-9-]+$/.test(region)) throw new Error('Invalid AWS SES region.');
      if (!accessKeyId || !secretAccessKey) {
        throw new Error('AWS SES credentials are required when OMNI_MAIL_DRIVER=ses.');
      }
      const url = `https://email.${region}.amazonaws.com/v2/email/outbound-emails`;
      const payload = JSON.stringify({
        FromEmailAddress: cleanFrom,
        Destination: { ToAddresses: [cleanTo] },
        Content: {
          Simple: {
            Subject: { Data: cleanSubject, Charset: 'UTF-8' },
            Body: {
              Text: { Data: String(text || ''), Charset: 'UTF-8' },
              Html: { Data: String(html || ''), Charset: 'UTF-8' },
            },
          },
        },
      });
      const headers = signAwsSigV4({
        method: 'POST',
        url,
        region,
        service: 'ses',
        accessKeyId,
        secretAccessKey,
        sessionToken,
        body: payload,
        date: now(),
      });
      const res = await fetchImpl(url, {
        method: 'POST',
        headers,
        body: payload,
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        throw new Error(`AWS SES API error (HTTP ${res.status}).`);
      }
      const data = await res.json().catch(() => ({}));
      return {
        ok: true,
        delivered: true,
        driver: 'ses',
        messageId: String(data.MessageId || makeId('msg_ses')),
      };
    }

    if (driver === 'smtp') {
      return sendViaSmtp(
        {
          host: env.SMTP_HOST,
          port: Number(env.SMTP_PORT || 587),
          secure: env.SMTP_SECURE === '1' || env.SMTP_SECURE === 'true',
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
        { to: cleanTo, from: cleanFrom, subject: cleanSubject, text, html },
        { connectImpl: smtpConnectImpl }
      );
    }

    throw new Error(`Unsupported mail driver "${driver}".`);
  }

  return { driver, from: defaultFrom, send };
}

// ---- Batched Digest & Invite Email Formatters ----

function formatDigestEmail({
  user = {},
  notifications = [],
  frequency = 'daily',
  brandName = 'OmniSocial',
  appOrigin = '',
} = {}) {
  const safeBrand = String(brandName || 'OmniSocial').trim().slice(0, 80);
  const items = Array.isArray(notifications) ? notifications : [];
  const countsByType = {};
  const grouped = new Map();

  for (const item of items) {
    const type = item.event_type || 'system.announcement';
    countsByType[type] = (countsByType[type] || 0) + 1;
    if (!grouped.has(type)) grouped.set(type, []);
    grouped.get(type).push(item);
  }

  const freqLabel = frequency === 'weekly' ? 'Weekly' : (frequency === 'instant' ? 'Instant' : 'Daily');
  const subject = `[${safeBrand}] ${freqLabel} Digest: ${items.length} notification${items.length === 1 ? '' : 's'}`;
  const greetingName = user.name || user.email || 'Operator';

  const textLines = [
    `Hi ${greetingName},`,
    '',
    `Here is your ${freqLabel.toLowerCase()} ${safeBrand} notification digest (${items.length} item${items.length === 1 ? '' : 's'}):`,
    '',
  ];

  const htmlSections = [];
  for (const [type, list] of grouped.entries()) {
    const label = EVENT_LABELS[type] || type;
    textLines.push(`== ${label} (${list.length}) ==`);
    const liHtml = [];
    for (const n of list) {
      const fullLink = n.link && appOrigin && n.link.startsWith('/') ? `${appOrigin.replace(/\/+$/, '')}${n.link}` : (n.link || '');
      textLines.push(`- ${n.title}${n.body ? `: ${n.body}` : ''}${fullLink ? ` (${fullLink})` : ''} [${n.created_at || ''}]`);
      const linkHtml = fullLink && isSafeLink(fullLink)
        ? ` — <a href="${escapeHtml(fullLink)}">View</a>`
        : '';
      liHtml.push(
        `<li><strong>${escapeHtml(n.title)}</strong>${n.body ? `: ${escapeHtml(n.body)}` : ''}${linkHtml} <small>(${escapeHtml(n.created_at || '')})</small></li>`
      );
    }
    textLines.push('');
    htmlSections.push(`<section><h2>${escapeHtml(label)} (${list.length})</h2><ul>${liHtml.join('')}</ul></section>`);
  }

  textLines.push(`Manage digest preferences inside ${safeBrand} Settings -> Notifications.`);

  const html = [
    '<!DOCTYPE html>',
    '<html lang="en"><head><meta charset="utf-8"><title>',
    escapeHtml(subject),
    '</title></head><body>',
    `<h1>${escapeHtml(safeBrand)} — ${escapeHtml(freqLabel)} Digest</h1>`,
    `<p>Hi ${escapeHtml(greetingName)}, you have ${items.length} notification${items.length === 1 ? '' : 's'}.</p>`,
    htmlSections.join(''),
    `<hr><p>Manage preferences in ${escapeHtml(safeBrand)} Settings.</p>`,
    '</body></html>',
  ].join('');

  return {
    subject,
    text: textLines.join('\n'),
    html,
    itemCount: items.length,
    countsByType,
    notificationIds: items.map((n) => n.id),
  };
}

function hydrateNotification(row) {
  if (!row) return null;
  let metadata = {};
  try { metadata = JSON.parse(row.metadata_json || '{}'); } catch { metadata = {}; }
  return {
    id: row.id,
    user_id: row.user_id,
    workspace_id: row.workspace_id ?? null,
    event_type: row.event_type,
    title: row.title,
    body: row.body || '',
    link: row.link || '',
    metadata,
    read: Boolean(row.read_at),
    read_at: row.read_at || null,
    emailed_at: row.emailed_at || null,
    digest_included_at: row.digest_included_at || null,
    created_at: row.created_at,
  };
}

async function createNotification(db, {
  userId,
  workspaceId = null,
  eventType,
  title,
  body = '',
  link = '',
  metadata = {},
  env = process.env,
  fetchImpl = globalThis.fetch,
  mailer = null,
  brandName = 'OmniSocial',
  now = () => new Date(),
} = {}) {
  if (!NOTIFICATION_EVENT_TYPES.includes(eventType)) {
    throw new Error(`Unsupported notification eventType "${eventType}".`);
  }
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle || cleanTitle.length > 200) {
    throw new Error('Notification title must be 1-200 characters.');
  }
  const cleanBody = String(body || '').trim().slice(0, 2000);
  const cleanLink = String(link || '').trim();
  if (!isSafeLink(cleanLink)) {
    throw new Error('Notification link must be a relative path or http(s) URL.');
  }

  const prefs = getNotificationPrefs(db, userId);
  const eventAllowed = Object.hasOwn(prefs.events, eventType) ? prefs.events[eventType] : true;

  const id = makeId('ntf');
  const nowIso = now().toISOString();
  let notification = null;

  if (prefs.in_app_enabled && eventAllowed) {
    db.prepare(
      `INSERT INTO notifications (
         id, user_id, workspace_id, event_type, title, body, link, metadata_json, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, userId, workspaceId, eventType, cleanTitle, cleanBody, cleanLink, JSON.stringify(metadata || {}), nowIso);
    notification = hydrateNotification(db.prepare('SELECT * FROM notifications WHERE id = ?').get(id));
  }

  let emailResult = { delivered: false, skipped: true, reason: 'batched_or_disabled' };
  if (prefs.email_enabled && eventAllowed && prefs.digest_frequency === 'instant') {
    const user = db.prepare('SELECT id, email, name FROM users WHERE id = ?').get(userId);
    if (user && isValidEmail(user.email)) {
      const transport = mailer || createMailTransport({ env, fetchImpl, now });
      const formatted = formatDigestEmail({
        user,
        notifications: [
          notification || { id, event_type: eventType, title: cleanTitle, body: cleanBody, link: cleanLink, created_at: nowIso },
        ],
        frequency: 'instant',
        brandName,
        appOrigin: env.PUBLIC_ORIGIN || '',
      });
      emailResult = await transport.send({
        to: user.email,
        subject: formatted.subject,
        text: formatted.text,
        html: formatted.html,
      });
      if (emailResult.delivered && notification) {
        db.prepare('UPDATE notifications SET emailed_at = ?, digest_included_at = ? WHERE id = ?')
          .run(nowIso, nowIso, id);
        notification.emailed_at = nowIso;
        notification.digest_included_at = nowIso;
      }
    }
  }

  return { notification, email: emailResult };
}

function listNotifications(db, userId, { unreadOnly = false, eventType = '', limit = 50, offset = 0 } = {}) {
  const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 200);
  const safeOffset = Math.max(0, Number(offset) || 0);
  const clauses = ['user_id = ?'];
  const params = [userId];
  if (unreadOnly) clauses.push('read_at IS NULL');
  if (eventType && NOTIFICATION_EVENT_TYPES.includes(eventType)) {
    clauses.push('event_type = ?');
    params.push(eventType);
  }
  const rows = db.prepare(
    `SELECT * FROM notifications
     WHERE ${clauses.join(' AND ')}
     ORDER BY created_at DESC, id DESC
     LIMIT ? OFFSET ?`
  ).all(...params, safeLimit, safeOffset);

  const unread = db.prepare('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND read_at IS NULL').get(userId).c;
  return {
    notifications: rows.map(hydrateNotification),
    unread_count: Number(unread || 0),
  };
}

function markNotificationRead(db, userId, id, now = new Date()) {
  const nowIso = now.toISOString();
  const res = db.prepare('UPDATE notifications SET read_at = COALESCE(read_at, ?) WHERE id = ? AND user_id = ?')
    .run(nowIso, id, userId);
  if (res.changes === 0) return null;
  return hydrateNotification(db.prepare('SELECT * FROM notifications WHERE id = ?').get(id));
}

function markAllNotificationsRead(db, userId, now = new Date()) {
  const nowIso = now.toISOString();
  const res = db.prepare('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL')
    .run(nowIso, userId);
  return { updated: Number(res.changes || 0) };
}

async function sendBatchedDigestForUser(db, userId, {
  frequency = null,
  force = false,
  brandName = 'OmniSocial',
  env = process.env,
  fetchImpl = globalThis.fetch,
  mailer = null,
  now = () => new Date(),
} = {}) {
  const user = db.prepare('SELECT id, email, name FROM users WHERE id = ?').get(userId);
  if (!user || !isValidEmail(user.email)) {
    return { ok: false, delivered: false, reason: 'user_not_found' };
  }
  const prefs = getNotificationPrefs(db, userId);
  const effectiveFreq = frequency || prefs.digest_frequency;
  if (!force && (!prefs.email_enabled || effectiveFreq === 'off')) {
    return { ok: true, delivered: false, skipped: true, reason: 'email_digest_disabled' };
  }

  const rows = db.prepare(
    `SELECT * FROM notifications
     WHERE user_id = ? AND digest_included_at IS NULL
     ORDER BY created_at ASC, id ASC
     LIMIT 100`
  ).all(userId);
  const items = rows.map(hydrateNotification).filter((n) => (
    Object.hasOwn(prefs.events, n.event_type) ? prefs.events[n.event_type] : true
  ));

  if (!items.length) {
    return { ok: true, delivered: false, skipped: true, reason: 'no_pending_notifications', itemCount: 0 };
  }

  const digest = formatDigestEmail({
    user,
    notifications: items,
    frequency: effectiveFreq,
    brandName,
    appOrigin: env.PUBLIC_ORIGIN || '',
  });

  const transport = mailer || createMailTransport({ env, fetchImpl, now });
  const delivery = await transport.send({
    to: user.email,
    subject: digest.subject,
    text: digest.text,
    html: digest.html,
  });

  if (delivery.delivered) {
    const nowIso = now().toISOString();
    const markStmt = db.prepare('UPDATE notifications SET digest_included_at = ?, emailed_at = COALESCE(emailed_at, ?) WHERE id = ?');
    for (const id of digest.notificationIds) {
      markStmt.run(nowIso, nowIso, id);
    }
    db.prepare(
      `INSERT INTO user_notification_prefs (user_id, last_digest_sent_at, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET last_digest_sent_at = excluded.last_digest_sent_at, updated_at = excluded.updated_at`
    ).run(userId, nowIso, nowIso);
  }

  return {
    ok: true,
    delivered: Boolean(delivery.delivered),
    skipped: Boolean(delivery.skipped),
    driver: delivery.driver,
    messageId: delivery.messageId || null,
    digest,
  };
}

async function runPendingDigests(db, {
  frequency = 'daily',
  env = process.env,
  fetchImpl = globalThis.fetch,
  mailer = null,
  now = () => new Date(),
} = {}) {
  const users = db.prepare(
    `SELECT DISTINCT n.user_id
     FROM notifications n
     LEFT JOIN user_notification_prefs p ON p.user_id = n.user_id
     WHERE n.digest_included_at IS NULL
       AND COALESCE(p.email_enabled, 1) = 1
       AND COALESCE(p.digest_frequency, 'daily') = ?`
  ).all(frequency);

  const results = [];
  for (const row of users) {
    const res = await sendBatchedDigestForUser(db, row.user_id, { frequency, env, fetchImpl, mailer, now });
    results.push({ user_id: row.user_id, ...res });
  }
  return { ok: true, frequency, processed: results.length, results };
}

async function sendWorkspaceInviteEmail(db, {
  workspaceId,
  workspaceName,
  inviterName = '',
  inviteeEmail,
  role = 'editor',
  inviteUrl,
  brandName = 'OmniSocial',
  env = process.env,
  fetchImpl = globalThis.fetch,
  mailer = null,
  now = () => new Date(),
} = {}) {
  const cleanEmail = sanitizeHeaderValue(inviteeEmail || '').toLowerCase();
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Invalid invitee email address.');
  }
  const cleanWsName = String(workspaceName || 'Workspace').trim().slice(0, 120);
  const cleanRole = ['owner', 'admin', 'editor', 'viewer'].includes(role) ? role : 'editor';
  const cleanInviteUrl = String(inviteUrl || '').trim();
  if (!cleanInviteUrl || !isSafeLink(cleanInviteUrl)) {
    throw new Error('inviteUrl must be a valid http(s) URL or relative path.');
  }

  const safeBrand = String(brandName || 'OmniSocial').trim().slice(0, 80);
  const subject = `[${safeBrand}] You were invited to join "${cleanWsName}"`;
  const byWho = inviterName ? `${inviterName} invited` : 'You have been invited';
  const text = [
    `${byWho} you to join the "${cleanWsName}" workspace on ${safeBrand} as a ${cleanRole}.`,
    '',
    `Accept your invitation: ${cleanInviteUrl}`,
    '',
    'If you did not expect this invitation, you can safely ignore this email.',
  ].join('\n');

  const html = [
    '<!DOCTYPE html>',
    `<html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head><body>`,
    `<h1>Join ${escapeHtml(cleanWsName)} on ${escapeHtml(safeBrand)}</h1>`,
    `<p>${escapeHtml(byWho)} you to join <strong>${escapeHtml(cleanWsName)}</strong> as <strong>${escapeHtml(cleanRole)}</strong>.</p>`,
    `<p><a href="${escapeHtml(cleanInviteUrl)}">Accept Workspace Invitation</a></p>`,
    '<p>If you did not expect this invitation, you can safely ignore this email.</p>',
    '</body></html>',
  ].join('');

  const transport = mailer || createMailTransport({ env, fetchImpl, now });
  const delivery = await transport.send({ to: cleanEmail, subject, text, html });

  // Also create an in-app notification if the invitee already has an OmniSocial account.
  const existingUser = db.prepare('SELECT id FROM users WHERE lower(email) = ?').get(cleanEmail);
  let notification = null;
  if (existingUser) {
    const id = makeId('ntf');
    const nowIso = now().toISOString();
    db.prepare(
      `INSERT INTO notifications (
         id, user_id, workspace_id, event_type, title, body, link, metadata_json, emailed_at, digest_included_at, created_at
       ) VALUES (?, ?, ?, 'workspace.invited', ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      existingUser.id,
      workspaceId || null,
      `Invited to ${cleanWsName}`,
      `${byWho} you as ${cleanRole}.`,
      cleanInviteUrl,
      JSON.stringify({ workspace_id: workspaceId, role: cleanRole }),
      delivery.delivered ? nowIso : null,
      delivery.delivered ? nowIso : null,
      nowIso
    );
    notification = hydrateNotification(db.prepare('SELECT * FROM notifications WHERE id = ?').get(id));
  }

  return {
    ok: true,
    email: delivery,
    notification,
    preview: { to: cleanEmail, subject, text, html },
  };
}

module.exports = {
  NOTIFICATION_EVENT_TYPES,
  USER_PREF_EVENT_TYPES,
  DIGEST_FREQUENCIES,
  MAIL_DRIVERS,
  escapeHtml,
  sanitizeHeaderValue,
  signAwsSigV4,
  createMailTransport,
  getNotificationPrefs,
  updateNotificationPrefs,
  createNotification,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  formatDigestEmail,
  sendBatchedDigestForUser,
  runPendingDigests,
  sendWorkspaceInviteEmail,
};
