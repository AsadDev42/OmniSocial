'use strict';

// PZ-057: SSRF-Safe Outbound HMAC-SHA256 Signed Webhooks & Retry Dispatcher
// Zero external runtime dependencies; integrates with JobStore for durable retries/DLQ.

const crypto = require('node:crypto');
const dns = require('node:dns');
const { encryptToken, decryptToken } = require('./crypto-box');
const { validatePublicHttpsUrl, verifyPublicDnsHost } = require('./direct-publishers');
const { createJobStore } = require('./job-store');
const { safeFetch } = require('./pinned-fetch');

const WEBHOOK_EVENTS = Object.freeze([
  'post.published',
  'post.failed',
  'post.review_requested',
  'post.approved',
  'rss.item_imported',
  'agent.trust_alert',
  'webhook.test',
]);

const SUBSCRIBABLE_EVENTS = Object.freeze(WEBHOOK_EVENTS.filter((e) => e !== 'webhook.test'));
const DEFAULT_TIMEOUT_MS = 10000;
const MAX_WEBHOOKS_PER_WORKSPACE = 50;
const MAX_PAYLOAD_BYTES = 131072; // 128 KiB

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(9).toString('hex')}`;
}

function generateSigningSecret() {
  return `whsec_${crypto.randomBytes(24).toString('hex')}`;
}

function signWebhookPayload(secret, timestampSec, rawBody) {
  const ts = String(timestampSec);
  const body = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody ?? {});
  const digest = crypto
    .createHmac('sha256', String(secret))
    .update(`${ts}.${body}`, 'utf8')
    .digest('hex');
  return `t=${ts},v1=${digest}`;
}

function verifyWebhookSignature(secret, signatureHeader, rawBody, maxSkewSeconds = 300, nowSec = Math.floor(Date.now() / 1000)) {
  if (!secret || typeof signatureHeader !== 'string') return { valid: false, reason: 'missing_signature' };
  const parts = Object.create(null);
  for (const segment of signatureHeader.split(',')) {
    const idx = segment.indexOf('=');
    if (idx <= 0) continue;
    const k = segment.slice(0, idx).trim();
    const v = segment.slice(idx + 1).trim();
    if (k && v) parts[k] = v;
  }
  if (!parts.t || !parts.v1 || !/^\d+$/.test(parts.t) || !/^[0-9a-f]{64}$/i.test(parts.v1)) {
    return { valid: false, reason: 'malformed_signature_header' };
  }
  const ts = Number(parts.t);
  if (Math.abs(nowSec - ts) > maxSkewSeconds) {
    return { valid: false, reason: 'timestamp_out_of_range' };
  }
  const body = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody ?? {});
  const expected = crypto
    .createHmac('sha256', String(secret))
    .update(`${parts.t}.${body}`, 'utf8')
    .digest('hex');
  const a = Buffer.from(parts.v1.toLowerCase(), 'hex');
  const b = Buffer.from(expected, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'signature_mismatch' };
  }
  return { valid: true, timestamp: ts };
}

function normalizeWebhookEvents(events) {
  if (events === undefined || events === null) return [...SUBSCRIBABLE_EVENTS];
  if (!Array.isArray(events) || events.length === 0 || events.length > SUBSCRIBABLE_EVENTS.length) {
    return null;
  }
  const clean = [];
  for (const raw of events) {
    if (typeof raw !== 'string') return null;
    const ev = raw.trim();
    if (!SUBSCRIBABLE_EVENTS.includes(ev)) return null;
    if (!clean.includes(ev)) clean.push(ev);
  }
  return clean.length ? clean : null;
}

function validateWebhookUrl(rawUrl) {
  return validatePublicHttpsUrl(rawUrl, { label: 'Webhook URL', maxLength: 1024 });
}

function hydrateWebhook(row, db = null) {
  if (!row) return null;
  let events = [];
  try {
    const parsed = JSON.parse(row.events_json || '[]');
    if (Array.isArray(parsed)) events = parsed;
  } catch { events = []; }

  const out = {
    id: row.id,
    workspace_id: row.workspace_id,
    name: row.name,
    url: row.url,
    events,
    enabled: Boolean(row.enabled),
    created_at: row.created_at,
  };

  if (db) {
    try {
      const stats = db.prepare(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END) AS succeeded,
                SUM(CASE WHEN success = 0 THEN 1 ELSE 0 END) AS failed,
                MAX(delivered_at) AS last_delivered_at
         FROM webhook_deliveries WHERE webhook_id = ?`
      ).get(row.id);
      out.recent_deliveries = {
        total: Number(stats.total || 0),
        succeeded: Number(stats.succeeded || 0),
        failed: Number(stats.failed || 0),
        last_delivered_at: stats.last_delivered_at || null,
      };
    } catch { /* ignore */ }
  }
  return out;
}

function hydrateDelivery(row) {
  if (!row) return null;
  let payload = {};
  try { payload = JSON.parse(row.payload_json || '{}'); } catch { payload = {}; }
  return {
    id: row.id,
    webhook_id: row.webhook_id,
    workspace_id: row.workspace_id,
    event_type: row.event_type,
    payload,
    status_code: row.status_code ?? null,
    attempt: row.attempt,
    success: Boolean(row.success),
    error: row.error || '',
    delivered_at: row.delivered_at,
  };
}

function createWebhook(db, { workspaceId, name, url, events, enabled = true, encryptionKey }) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!cleanName || cleanName.length > 100) {
    throw new Error('Webhook name must be 1-100 characters.');
  }
  const urlCheck = validateWebhookUrl(url);
  if (!urlCheck.ok) throw new Error(urlCheck.error);
  const cleanEvents = normalizeWebhookEvents(events);
  if (!cleanEvents) {
    throw new Error(`events must be a non-empty subset of: ${SUBSCRIBABLE_EVENTS.join(', ')}`);
  }
  const count = db.prepare('SELECT COUNT(*) AS n FROM webhooks WHERE workspace_id = ?').get(workspaceId).n;
  if (count >= MAX_WEBHOOKS_PER_WORKSPACE) {
    throw new Error(`Maximum of ${MAX_WEBHOOKS_PER_WORKSPACE} webhooks reached for this workspace.`);
  }
  const secret = generateSigningSecret();
  const secretEnc = encryptToken(secret, encryptionKey);
  const id = makeId('wh');
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO webhooks (id, workspace_id, name, url, secret_enc, events_json, enabled, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, workspaceId, cleanName, urlCheck.url, secretEnc, JSON.stringify(cleanEvents), enabled ? 1 : 0, nowIso);
  const row = db.prepare('SELECT * FROM webhooks WHERE id = ?').get(id);
  return {
    webhook: hydrateWebhook(row, db),
    signing_secret: secret,
  };
}

function listWebhooks(db, workspaceId) {
  const rows = db.prepare(
    `SELECT * FROM webhooks WHERE workspace_id = ? ORDER BY created_at DESC, id DESC`
  ).all(workspaceId);
  return rows.map((r) => hydrateWebhook(r, db));
}

function updateWebhook(db, id, patch = {}) {
  const existing = db.prepare('SELECT * FROM webhooks WHERE id = ?').get(id);
  if (!existing) return null;
  const updates = [];
  const params = [];

  if (Object.hasOwn(patch, 'name')) {
    const cleanName = typeof patch.name === 'string' ? patch.name.trim() : '';
    if (!cleanName || cleanName.length > 100) throw new Error('Webhook name must be 1-100 characters.');
    updates.push('name = ?');
    params.push(cleanName);
  }
  if (Object.hasOwn(patch, 'url')) {
    const urlCheck = validateWebhookUrl(patch.url);
    if (!urlCheck.ok) throw new Error(urlCheck.error);
    updates.push('url = ?');
    params.push(urlCheck.url);
  }
  if (Object.hasOwn(patch, 'events')) {
    const cleanEvents = normalizeWebhookEvents(patch.events);
    if (!cleanEvents) throw new Error(`events must be a non-empty subset of: ${SUBSCRIBABLE_EVENTS.join(', ')}`);
    updates.push('events_json = ?');
    params.push(JSON.stringify(cleanEvents));
  }
  if (Object.hasOwn(patch, 'enabled')) {
    if (typeof patch.enabled !== 'boolean') throw new Error('enabled must be a boolean.');
    updates.push('enabled = ?');
    params.push(patch.enabled ? 1 : 0);
  }
  if (!updates.length) throw new Error('Provide at least one field to update.');
  db.prepare(`UPDATE webhooks SET ${updates.join(', ')} WHERE id = ?`).run(...params, existing.id);
  return hydrateWebhook(db.prepare('SELECT * FROM webhooks WHERE id = ?').get(existing.id), db);
}

function deleteWebhook(db, id) {
  const res = db.prepare('DELETE FROM webhooks WHERE id = ?').run(id);
  return res.changes > 0;
}

function listWebhookDeliveries(db, webhookId, { limit = 50, offset = 0 } = {}) {
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 50));
  const safeOffset = Math.max(0, Number(offset) || 0);
  const total = db.prepare('SELECT COUNT(*) AS n FROM webhook_deliveries WHERE webhook_id = ?').get(webhookId).n;
  const rows = db.prepare(
    `SELECT * FROM webhook_deliveries WHERE webhook_id = ? ORDER BY id DESC LIMIT ? OFFSET ?`
  ).all(webhookId, safeLimit, safeOffset);
  return { deliveries: rows.map(hydrateDelivery), total };
}

async function deliverWebhook(db, webhookRow, eventType, payload = {}, opts = {}) {
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  const lookupImpl = opts.lookupImpl || ((host, o) => dns.promises.lookup(host, o));
  const encryptionKey = opts.encryptionKey;
  const attempt = Number.isInteger(opts.attempt) && opts.attempt >= 1 ? opts.attempt : 1;
  const timeoutMs = Number.isFinite(Number(opts.timeoutMs)) ? Math.min(30000, Math.max(200, Number(opts.timeoutMs))) : DEFAULT_TIMEOUT_MS;
  const deliveryId = opts.deliveryId || makeId('whd');
  const nowDate = opts.now instanceof Date ? opts.now : new Date();
  const timestampSec = Math.floor(nowDate.getTime() / 1000);
  const deliveredAt = nowDate.toISOString();

  const envelope = {
    id: deliveryId,
    event: eventType,
    workspace_id: webhookRow.workspace_id,
    created_at: deliveredAt,
    data: payload && typeof payload === 'object' ? payload : { value: payload },
  };
  const rawBody = JSON.stringify(envelope);
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_PAYLOAD_BYTES) {
    throw new Error('Webhook payload exceeds 128 KiB limit.');
  }

  let statusCode = null;
  let success = false;
  let errorText = '';

  const urlCheck = validateWebhookUrl(webhookRow.url);
  if (!urlCheck.ok) {
    errorText = urlCheck.error;
  } else {
    const dnsCheck = await verifyPublicDnsHost(urlCheck.url, lookupImpl);
    if (!dnsCheck.ok) {
      errorText = dnsCheck.error;
    } else {
      const secret = decryptToken(webhookRow.secret_enc, encryptionKey);
      if (!secret) {
        errorText = 'Could not decrypt webhook signing secret.';
      } else {
        const sigHeader = signWebhookPayload(secret, timestampSec, rawBody);
        try {
          const res = await safeFetch(fetchImpl)(urlCheck.url, {
            method: 'POST',
            redirect: 'error',
            headers: {
              'Content-Type': 'application/json',
              'User-Agent': 'OmniSocial-Webhooks/1.0',
              'X-Omni-Event': eventType,
              'X-Omni-Delivery': deliveryId,
              'X-Omni-Timestamp': String(timestampSec),
              'X-Omni-Signature-256': sigHeader,
            },
            body: rawBody,
            signal: AbortSignal.timeout(timeoutMs),
          });
          statusCode = Number(res && res.status) || 0;
          if (statusCode >= 200 && statusCode < 300) {
            success = true;
          } else {
            errorText = `Webhook target responded with HTTP ${statusCode}.`;
          }
          if (res && res.body && typeof res.body.cancel === 'function') {
            await res.body.cancel().catch(() => {});
          }
        } catch (err) {
          errorText = String((err && err.message) || 'Webhook network request failed.').slice(0, 500);
        }
      }
    }
  }

  const info = db.prepare(
    `INSERT INTO webhook_deliveries (
       webhook_id, workspace_id, event_type, payload_json,
       status_code, attempt, success, error, delivered_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    webhookRow.id,
    webhookRow.workspace_id,
    eventType,
    rawBody,
    statusCode,
    attempt,
    success ? 1 : 0,
    errorText.slice(0, 500),
    deliveredAt
  );

  const saved = db.prepare('SELECT * FROM webhook_deliveries WHERE id = ?').get(Number(info.lastInsertRowid));
  return hydrateDelivery(saved);
}

function enqueueWebhookEvent(db, { workspaceId, eventType, payload = {}, idempotencySuffix = '', now = new Date() } = {}) {
  if (!workspaceId || !WEBHOOK_EVENTS.includes(eventType)) return { queued: 0, jobs: [] };
  let rows = [];
  try {
    rows = db.prepare(
      `SELECT id, events_json FROM webhooks WHERE workspace_id = ? AND enabled = 1`
    ).all(workspaceId);
  } catch (err) {
    console.error('Webhooks could not be read, so this event was not sent:', eventType, err && err.message);
    return { queued: 0, jobs: [] };
  }
  const matching = rows.filter((r) => {
    try {
      const evs = JSON.parse(r.events_json || '[]');
      return Array.isArray(evs) && evs.includes(eventType);
    } catch { return false; }
  });
  if (!matching.length) return { queued: 0, jobs: [] };

  const store = createJobStore(db);
  const runAtUtc = (now instanceof Date ? now : new Date(now)).toISOString();
  const jobs = [];
  for (const wh of matching) {
    const idem = idempotencySuffix
      ? `webhook:${wh.id}:${eventType}:${idempotencySuffix}`
      : null;
    const job = store.enqueue({
      jobType: 'webhook_delivery',
      workspaceId,
      channelKey: `webhook:${wh.id}`,
      runAtUtc,
      idempotencyKey: idem,
      maxAttempts: 5,
      payload: {
        webhook_id: wh.id,
        event_type: eventType,
        data: payload,
      },
    });
    jobs.push(job);
  }
  return { queued: jobs.length, jobs };
}

async function processWebhookDeliveryJob(db, job, opts = {}) {
  const payload = job.payload || {};
  const webhookRow = payload.webhook_id
    ? db.prepare('SELECT * FROM webhooks WHERE id = ?').get(payload.webhook_id)
    : null;
  if (!webhookRow || !webhookRow.enabled) {
    return { ok: true, skipped: true, reason: 'webhook_missing_or_disabled' };
  }
  const delivery = await deliverWebhook(db, webhookRow, payload.event_type || 'post.published', payload.data || {}, {
    ...opts,
    attempt: job.attempt || 1,
    deliveryId: makeId('whd'),
  });
  return {
    ok: delivery.success,
    delivery,
    error: delivery.error,
  };
}

async function testWebhook(db, webhookId, opts = {}) {
  const webhookRow = db.prepare('SELECT * FROM webhooks WHERE id = ?').get(webhookId);
  if (!webhookRow) return null;
  return deliverWebhook(db, webhookRow, 'webhook.test', {
    message: 'OmniSocial webhook connectivity test event.',
    webhook_id: webhookRow.id,
    webhook_name: webhookRow.name,
  }, { ...opts, attempt: 1 });
}

module.exports = {
  WEBHOOK_EVENTS,
  SUBSCRIBABLE_EVENTS,
  signWebhookPayload,
  verifyWebhookSignature,
  normalizeWebhookEvents,
  validateWebhookUrl,
  createWebhook,
  listWebhooks,
  updateWebhook,
  deleteWebhook,
  listWebhookDeliveries,
  deliverWebhook,
  enqueueWebhookEvent,
  processWebhookDeliveryJob,
  testWebhook,
};
