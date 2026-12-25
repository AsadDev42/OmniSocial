'use strict';

// Phase 4 Live Meta IG/FB Comment-to-DM & Auto-Reply Automation Engine (PZ-055)
// - Timing-safe HMAC-SHA256 Meta webhook signature verification (X-Hub-Signature-256: sha256=...)
// - Meta GET webhook hub challenge verification (hub.mode === 'subscribe')
// - Rule matching: keyword_contains, keyword_exact, regex (ReDoS-guarded), any_comment, optional target_post_id
// - Hard Safety Guardrails:
//   1. Checks persistent automation_opt_outs BEFORE every DM (ingest + pre-dispatch TOCTOU check)
//   2. Detects STOP / UNSUBSCRIBE / OPT OUT replies & comments and immediately persists opt-out + cancels pending DMs
//   3. Enforces >= 5-second per-channel pacing via JobStore + channel_rate_locks (never bursts Meta Graph API)
//   4. Records every run in automation_runs with full secret & PII redaction

const crypto = require('node:crypto');
const { createJobStore } = require('./job-store');
const { decryptToken, loadKey } = require('./crypto-box');
const { cleanPostLink, findPostIdByLink } = require('./meta-post-link');
const { neverSent, maybeSent, unclearStatus } = require('./delivery-errors');
const { rollbackIfActive } = require('./sqlite-transactions');
const { normalizePlatformName } = require('./channels/registry');
const { parseExpiry } = require('./connect-team');
const { VERIFY_DELIVERY_PREFIX, needsDeliveryVerification } = require('./scheduler');
const {
  PLUGS_AUTOMATIONS_MIGRATION_SQL,
  ensurePlugsAutomationsSchema,
  pickVariant,
} = require('./plugs-engine');

const AUTOMATION_PLATFORMS = Object.freeze(['Instagram', 'Facebook Page']);
const AUTOMATION_MATCH_TYPES = Object.freeze([
  'keyword_contains',
  'keyword_exact',
  'regex',
  'any_comment',
]);
const AUTOMATION_RUN_STATUSES = Object.freeze([
  'queued',
  'sent',
  'replied_only',
  'skipped_opt_out',
  'opt_out_recorded',
  'skipped_duplicate',
  'skipped_no_match',
  'failed',
  'verify_hold',
]);

const HARD_OPT_OUT_KEYWORDS = Object.freeze([
  'STOP',
  'STOPALL',
  'UNSUBSCRIBE',
  'OPT OUT',
  'OPT-OUT',
  'OPTOUT',
  'DO NOT MESSAGE',
  'REMOVE ME',
]);

const HARD_OPT_OUT_RE = /(?:^|[^\p{L}\p{N}])(?:stop|stopall|unsubscribe|opt[\s-]?out|do\s+not\s+message|remove\s+me)(?:$|[^\p{L}\p{N}])/iu;

const MIN_PACING_SECONDS = 5;
const MAX_PACING_SECONDS = 300;
const MAX_AUTOMATIONS_PER_WORKSPACE = 100;
const MAX_KEYWORDS = 50;
const MAX_TEMPLATES = 10;
const MAX_TEMPLATE_LENGTH = 2000;
const MAX_REGEX_LENGTH = 200;
const AUTOMATION_JOB_TYPE = 'automation_dispatch';
// Meta accepts a private reply for 7 days after the comment.
const MAX_COMMENT_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const COMMENT_TOO_OLD = 'This comment is older than 7 days, so Meta does not allow a message. No reply was sent.';
const PAUSED_BY_HAND = 'Paused by hand.';
const NOT_TURNED_ON = 'Not turned on yet.';
const POST_NOT_KNOWN = 'Meta\'s ID of this post is not known yet, so the rule cannot be turned on.';
const META_GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';

const BAD_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/;
// Reject common ReDoS nested quantifier constructs (e.g. (a+)+, (.*)*, (a|aa)+, (.+){2,})
const UNSAFE_REGEX_RE = /\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)[+*{]|(?:\.\*){2,}|\(\?[^:=!]/;

const REDACTION_PATTERNS = [
  [/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, 'Bearer [redacted]'],
  [/\b(?:EAA|IGQ|IGA)[A-Za-z0-9_-]{12,}/g, '[redacted-meta-token]'],
  [/\b(?:omni_live_|omni_oauth_|whsec_|sk_live_|sk_test_)[A-Za-z0-9_-]{8,}/g, '[redacted-secret]'],
  [/\baccess_token=[^&\s]+/gi, 'access_token=[redacted]'],
  [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[redacted-email]'],
  [/(?:^|[^\d])(?:\+?\d[\d\s().-]{7,}\d)(?!\d)/g, ' [redacted-phone]'],
];

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(9).toString('hex')}`;
}

function safeJsonParse(raw, fallback) {
  if (raw === null || raw === undefined || raw === '') return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function toIsoUtc(value, fallback = new Date()) {
  if (value === undefined || value === null || value === '') {
    return (fallback instanceof Date ? fallback : new Date(fallback)).toISOString();
  }
  const d = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(d.getTime())) {
    throw new Error(`Invalid UTC timestamp: ${String(value)}`);
  }
  return d.toISOString();
}

function normalizeSenderKey(raw) {
  return String(raw ?? '')
    .trim()
    .replace(/^@+/, '')
    .normalize('NFC')
    .toLowerCase()
    .slice(0, 160);
}

function hashSenderIdentifier(senderKey, workspaceId) {
  const norm = normalizeSenderKey(senderKey);
  if (!norm) return '';
  return crypto
    .createHash('sha256')
    .update(`ws:${Number(workspaceId) || 0}:${norm}`, 'utf8')
    .digest('hex');
}

function redactSenderHandle(raw) {
  const clean = String(raw ?? '').trim().replace(BAD_CHARS_RE, '');
  if (!clean) return '';
  const hasAt = clean.startsWith('@');
  const core = hasAt ? clean.slice(1) : clean;
  if (core.length <= 2) return `${hasAt ? '@' : ''}***`;
  if (core.length <= 5) return `${hasAt ? '@' : ''}${core[0]}***${core[core.length - 1]}`;
  return `${hasAt ? '@' : ''}${core.slice(0, 2)}***${core.slice(-2)}`;
}

function redactAutomationText(text, extraSecrets = [], maxLength = 240) {
  let out = String(text ?? '').replace(BAD_CHARS_RE, ' ');
  for (const [re, replacement] of REDACTION_PATTERNS) {
    out = out.replace(re, replacement);
  }
  const ordered = [...new Set(extraSecrets.filter((s) => typeof s === 'string' && s.length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const s of ordered) {
    if (out.includes(s)) out = out.split(s).join('[redacted]');
  }
  out = out.replace(/\s+/g, ' ').trim();
  if (out.length <= maxLength) return out;
  return `${out.slice(0, Math.max(0, maxLength - 3))}...`;
}

function normalizeAutomationPlatform(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const norm = normalizePlatformName(raw.trim());
  if (norm && AUTOMATION_PLATFORMS.includes(norm)) return norm;
  const low = raw.trim().toLowerCase();
  if (low === 'ig' || low === 'instagram') return 'Instagram';
  if (low === 'fb' || low === 'page' || low === 'facebook' || low === 'facebook_page' || low === 'facebook page') {
    return 'Facebook Page';
  }
  return null;
}

// The existing dispatcher uses Facebook Graph, not the standalone Instagram host
// or a publishing broker. A connected badge alone does not authorize comments or DMs.
const META_AUTOMATION_SCOPES = {
  Instagram: ['instagram', ['instagram_basic', 'instagram_manage_comments', 'pages_read_engagement'], ['pages_messaging', 'instagram_manage_messages']],
  'Facebook Page': ['facebook', ['pages_read_engagement', 'pages_manage_engagement'], ['pages_messaging']],
};

function exactConnectionId(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  if (!(typeof raw === 'number' || (typeof raw === 'string' && /^[1-9][0-9]*$/.test(raw)))) {
    throw new Error('Choose a valid connection.');
  }
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('Choose a valid connection.');
  return id;
}

function findMetaAutomationConnections(db, workspaceId, connectionId = null) {
  return db.prepare(
    'SELECT c.*, COALESCE(q.paused, 0) AS publishing_paused FROM social_connections c' +
    ' JOIN workspace_members m ON m.workspace_id = c.workspace_id AND m.user_id = c.connected_by' +
    " AND m.status = 'active' AND m.role IN ('admin', 'owner')" +
    ' LEFT JOIN channel_publishing q ON q.connection_id = c.id' +
    ' WHERE c.workspace_id = ? AND (? IS NULL OR c.id = ?) ORDER BY c.id'
  ).all(workspaceId, connectionId, connectionId);
}

function metaAutomationCapabilities(conn, now = new Date()) {
  const platform = normalizeAutomationPlatform(conn?.platform);
  const [provider, comments, messages] = META_AUTOMATION_SCOPES[platform] || [];
  const expiry = parseExpiry(conn?.token_expires_at);
  const scopes = new Set(String(conn?.scopes || '').split(/[\s,]+/));
  const usable = Boolean(provider && conn?.provider === provider && conn.status === 'connected'
    && !conn.disabled && !conn.publishing_paused && conn.access_token_enc && conn.external_account_id
    && (!conn.token_expires_at || (expiry && expiry > now)));
  const canReply = usable && comments.every(scope => scopes.has(scope));
  return { platform, can_reply: canReply, can_dm: canReply && messages.every(scope => scopes.has(scope)) };
}

function listMetaAutomationConnections(db, workspaceId, now) {
  return findMetaAutomationConnections(db, workspaceId).flatMap((conn) => {
    const caps = metaAutomationCapabilities(conn, now);
    return caps.can_reply ? [{ id: conn.id, label: conn.custom_name || conn.handle, ...caps }] : [];
  });
}

function boundMetaAutomationConnection(db, rule, now, accountId) {
  if (!rule.connection_id) return null;
  const conn = findMetaAutomationConnections(db, rule.workspace_id, rule.connection_id)[0];
  const caps = metaAutomationCapabilities(conn, now);
  if (caps.platform !== rule.platform || !caps.can_reply || (rule.send_dm && !caps.can_dm)
      || (accountId !== undefined && accountId !== conn.external_account_id)) return null;
  return conn;
}

const INELIGIBLE_META_AUTOMATION = 'Choose an eligible Meta account in this workspace with permission for the selected actions. Reconnect it or grant the missing permissions in Connections.';

// ---- Meta Webhook Signature & Challenge Verification ----

function signMetaWebhookPayload(rawBody, appSecret) {
  if (typeof appSecret !== 'string' || !appSecret.trim()) {
    throw new Error('appSecret is required to sign a Meta webhook payload.');
  }
  const buf = Buffer.isBuffer(rawBody)
    ? rawBody
    : Buffer.from(typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody ?? {}), 'utf8');
  const hex = crypto.createHmac('sha256', appSecret).update(buf).digest('hex');
  return `sha256=${hex}`;
}

function verifyMetaWebhookSignature(rawBody, signatureHeader, appSecret) {
  if (typeof appSecret !== 'string' || !appSecret.trim()) {
    return { valid: false, reason: 'app_secret_not_configured' };
  }
  if (typeof signatureHeader !== 'string' || !signatureHeader.trim()) {
    return { valid: false, reason: 'missing_signature_header' };
  }
  const match = /^sha256=([0-9a-f]{64})$/i.exec(signatureHeader.trim());
  if (!match) {
    return { valid: false, reason: 'malformed_signature_header' };
  }
  if (!Buffer.isBuffer(rawBody) && typeof rawBody !== 'string') {
    return { valid: false, reason: 'missing_raw_body' };
  }
  const bodyBuf = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody, 'utf8');
  const expectedBuf = crypto.createHmac('sha256', appSecret).update(bodyBuf).digest();
  const providedBuf = Buffer.from(match[1].toLowerCase(), 'hex');
  if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    return { valid: false, reason: 'signature_mismatch' };
  }
  return { valid: true };
}

function verifyMetaWebhookChallenge(query, verifyToken) {
  if (typeof verifyToken !== 'string' || !verifyToken.trim()) {
    return { ok: false, status: 503, error: 'Meta webhook verify token is not configured on this server.' };
  }
  const q = query && typeof query === 'object' ? query : {};
  const mode = q['hub.mode'] ?? (q.hub && q.hub.mode);
  const token = q['hub.verify_token'] ?? (q.hub && q.hub.verify_token);
  const challenge = q['hub.challenge'] ?? (q.hub && q.hub.challenge);

  if (mode !== 'subscribe') {
    return { ok: false, status: 400, error: 'hub.mode must be "subscribe".' };
  }
  if (typeof token !== 'string' || !token) {
    return { ok: false, status: 403, error: 'Missing hub.verify_token.' };
  }
  // Compare SHA-256 digests with timingSafeEqual so token length never leaks
  const expectedHash = crypto.createHash('sha256').update(verifyToken, 'utf8').digest();
  const providedHash = crypto.createHash('sha256').update(token, 'utf8').digest();
  if (!crypto.timingSafeEqual(expectedHash, providedHash)) {
    return { ok: false, status: 403, error: 'Invalid Meta webhook verify token.' };
  }
  if (typeof challenge !== 'string' || !challenge || challenge.length > 512 || BAD_CHARS_RE.test(challenge)) {
    return { ok: false, status: 400, error: 'Invalid or missing hub.challenge.' };
  }
  return { ok: true, status: 200, challenge };
}

// ---- Hard Opt-Out Detection & Persistent Store ----

function isOptOutMessage(text, customKeywords = []) {
  if (typeof text !== 'string' || !text.trim()) return false;
  const trimmed = text.trim();
  if (HARD_OPT_OUT_RE.test(trimmed)) return true;

  const normalized = trimmed
    .toLowerCase()
    .replace(/[!?.:,;'"`~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return false;

  const extras = Array.isArray(customKeywords) ? customKeywords : [];
  for (const rawKw of extras) {
    if (typeof rawKw !== 'string' || !rawKw.trim()) continue;
    const kw = rawKw.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!kw) continue;
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?:$|[^\\p{L}\\p{N}])`, 'iu');
    if (re.test(normalized)) return true;
  }
  return false;
}

function hydrateOptOut(row) {
  if (!row) return null;
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    platform: row.platform,
    sender_key: row.sender_key,
    sender_handle_key: row.sender_handle_key || '',
    sender_label_redacted: row.sender_label_redacted || '',
    reason: row.reason || 'user_stop',
    source_message_redacted: row.source_message_redacted || '',
    opted_out_at: row.opted_out_at,
  };
}

function cancelPendingJobsForSender(db, workspaceId, senderKeys, nowIso) {
  if (!senderKeys.length) return 0;
  const keySet = new Set(senderKeys);
  let cancelled = 0;
  try {
    const pendingJobs = db.prepare(
      `SELECT id, payload_json FROM workflow_jobs
       WHERE workspace_id = ? AND job_type = ? AND state = 'pending'`
    ).all(Number(workspaceId), AUTOMATION_JOB_TYPE);

    const cancelJobStmt = db.prepare(
      `UPDATE workflow_jobs
       SET state = 'cancelled', last_error = 'sender_opted_out', updated_at = ?
       WHERE id = ? AND state = 'pending'`
    );
    const updateRunStmt = db.prepare(
      `UPDATE automation_runs
       SET status = 'skipped_opt_out', dm_status = 'skipped_opt_out', public_reply_status = 'skipped',
           error_redacted = 'Blocked by sender opt-out', updated_at = ?
       WHERE job_id = ? AND status = 'queued'`
    );

    for (const j of pendingJobs) {
      const payload = safeJsonParse(j.payload_json, {});
      const jobSenderKey = normalizeSenderKey(payload.sender_id || payload.sender_key || '');
      const jobHandleKey = normalizeSenderKey(payload.sender_handle || '');
      if ((jobSenderKey && keySet.has(jobSenderKey)) || (jobHandleKey && keySet.has(jobHandleKey))) {
        const res = cancelJobStmt.run(nowIso, j.id);
        if (res.changes > 0) {
          cancelled += 1;
          updateRunStmt.run(nowIso, j.id);
        }
      }
    }
  } catch {
    // Ignore if workflow_jobs not present
  }
  return cancelled;
}

function recordOptOut(db, {
  workspaceId,
  platform = 'all',
  senderId = '',
  senderHandle = '',
  reason = 'user_stop',
  sourceMessage = '',
  now = new Date(),
} = {}) {
  const wsId = Number(workspaceId);
  if (!Number.isInteger(wsId) || wsId < 1) {
    throw new Error('workspaceId must be a positive integer.');
  }
  const primaryKey = normalizeSenderKey(senderId || senderHandle);
  if (!primaryKey) {
    throw new Error('sender_id or sender_handle is required to record an opt-out.');
  }
  const handleKey = senderHandle && normalizeSenderKey(senderHandle) !== primaryKey
    ? normalizeSenderKey(senderHandle)
    : '';
  const cleanPlatform = platform === 'all'
    ? 'all'
    : (normalizeAutomationPlatform(platform) || 'all');
  const labelRedacted = redactSenderHandle(senderHandle || senderId);
  const msgRedacted = redactAutomationText(sourceMessage, [], 160);
  const cleanReason = String(reason || 'user_stop').replace(BAD_CHARS_RE, '').trim().slice(0, 120) || 'user_stop';
  const nowIso = toIsoUtc(now);
  const id = makeId('opt');

  let savedRow = null;
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare(
      `INSERT INTO automation_opt_outs (
         id, workspace_id, platform, sender_key, sender_handle_key,
         sender_label_redacted, reason, source_message_redacted, opted_out_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(workspace_id, platform, sender_key) DO UPDATE SET
         sender_handle_key = CASE WHEN excluded.sender_handle_key != '' THEN excluded.sender_handle_key ELSE automation_opt_outs.sender_handle_key END,
         sender_label_redacted = CASE WHEN excluded.sender_label_redacted != '' THEN excluded.sender_label_redacted ELSE automation_opt_outs.sender_label_redacted END,
         reason = excluded.reason,
         source_message_redacted = CASE WHEN excluded.source_message_redacted != '' THEN excluded.source_message_redacted ELSE automation_opt_outs.source_message_redacted END,
         opted_out_at = excluded.opted_out_at`
    ).run(id, wsId, cleanPlatform, primaryKey, handleKey, labelRedacted, cleanReason, msgRedacted, nowIso);

    savedRow = db.prepare(
      'SELECT * FROM automation_opt_outs WHERE workspace_id = ? AND platform = ? AND sender_key = ?'
    ).get(wsId, cleanPlatform, primaryKey);

    const keysToCancel = [primaryKey, ...(handleKey ? [handleKey] : [])];
    cancelPendingJobsForSender(db, wsId, keysToCancel, nowIso);
    db.exec('COMMIT');
  } catch (err) {
    rollbackIfActive(db);
    throw err;
  }

  return hydrateOptOut(savedRow);
}

function isSenderOptedOut(db, workspaceId, { platform = 'all', senderId = '', senderHandle = '' } = {}) {
  const wsId = Number(workspaceId);
  if (!Number.isInteger(wsId) || wsId < 1) return false;
  const keys = [...new Set([
    normalizeSenderKey(senderId),
    normalizeSenderKey(senderHandle),
  ].filter(Boolean))];
  if (!keys.length) return false;

  const cleanPlatform = platform && platform !== 'all'
    ? (normalizeAutomationPlatform(platform) || String(platform))
    : 'all';
  const placeholders = keys.map(() => '?').join(',');
  const row = db.prepare(
    `SELECT * FROM automation_opt_outs
     WHERE workspace_id = ?
       AND platform IN (?, 'all')
       AND (
         sender_key IN (${placeholders})
         OR (sender_handle_key != '' AND sender_handle_key IN (${placeholders}))
       )
     LIMIT 1`
  ).get(wsId, cleanPlatform, ...keys, ...keys);

  return row ? hydrateOptOut(row) : false;
}

function listOptOuts(db, workspaceId, { platform = null, limit = 100, offset = 0 } = {}) {
  const wsId = Number(workspaceId);
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 100));
  const safeOffset = Math.max(0, Number(offset) || 0);
  const where = ['workspace_id = ?'];
  const params = [wsId];
  if (platform && platform !== 'all') {
    const cleanP = normalizeAutomationPlatform(platform);
    if (cleanP) {
      where.push("platform IN (?, 'all')");
      params.push(cleanP);
    }
  }
  const total = db.prepare(`SELECT COUNT(*) AS n FROM automation_opt_outs WHERE ${where.join(' AND ')}`).get(...params).n;
  const rows = db.prepare(
    `SELECT * FROM automation_opt_outs WHERE ${where.join(' AND ')} ORDER BY opted_out_at DESC, id DESC LIMIT ? OFFSET ?`
  ).all(...params, safeLimit, safeOffset);
  return { opt_outs: rows.map(hydrateOptOut), total, limit: safeLimit, offset: safeOffset };
}

function removeOptOut(db, workspaceId, { id = null, senderKey = null, platform = null } = {}) {
  const wsId = Number(workspaceId);
  if (id && typeof id === 'string' && id.trim()) {
    const res = db.prepare('DELETE FROM automation_opt_outs WHERE workspace_id = ? AND id = ?').run(wsId, id.trim());
    return res.changes > 0;
  }
  const normKey = normalizeSenderKey(senderKey);
  if (!normKey) return false;
  if (platform) {
    const cleanP = platform === 'all' ? 'all' : (normalizeAutomationPlatform(platform) || platform);
    const res = db.prepare(
      'DELETE FROM automation_opt_outs WHERE workspace_id = ? AND platform = ? AND (sender_key = ? OR sender_handle_key = ?)'
    ).run(wsId, cleanP, normKey, normKey);
    return res.changes > 0;
  }
  const res = db.prepare(
    'DELETE FROM automation_opt_outs WHERE workspace_id = ? AND (sender_key = ? OR sender_handle_key = ?)'
  ).run(wsId, normKey, normKey);
  return res.changes > 0;
}

// ---- Automation Rule Validation & CRUD ----

function validateSafeRegex(pattern) {
  if (typeof pattern !== 'string' || !pattern.trim()) {
    throw new Error('regex_pattern is required when match_type is "regex".');
  }
  const clean = pattern.trim();
  if (clean.length > MAX_REGEX_LENGTH || BAD_CHARS_RE.test(clean)) {
    throw new Error(`regex_pattern must be 1-${MAX_REGEX_LENGTH} characters with no control characters.`);
  }
  if (UNSAFE_REGEX_RE.test(clean)) {
    throw new Error('regex_pattern rejected for ReDoS safety (avoid nested quantifiers).');
  }
  try {
    // eslint-disable-next-line no-new
    new RegExp(clean, 'iu');
  } catch (err) {
    throw new Error(`Invalid regex_pattern: ${err.message}`);
  }
  return clean;
}

function cleanKeywordsList(rawKeywords) {
  if (rawKeywords === undefined || rawKeywords === null) return [];
  if (typeof rawKeywords === 'string') {
    rawKeywords = rawKeywords.split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (!Array.isArray(rawKeywords) || rawKeywords.length > MAX_KEYWORDS) {
    throw new Error(`keywords must be an array of at most ${MAX_KEYWORDS} strings.`);
  }
  const clean = [];
  for (const item of rawKeywords) {
    if (typeof item !== 'string') throw new Error('Each keyword must be a string.');
    const t = item.trim();
    if (!t) continue;
    if (t.length > 120 || BAD_CHARS_RE.test(t)) {
      throw new Error('Each keyword must be 1-120 characters with no control characters.');
    }
    if (!clean.includes(t)) clean.push(t);
  }
  return clean;
}

function cleanTemplatesList(rawTemplates, label) {
  if (rawTemplates === undefined || rawTemplates === null) return [];
  if (typeof rawTemplates === 'string') {
    rawTemplates = rawTemplates.trim() ? [rawTemplates.trim()] : [];
  }
  if (!Array.isArray(rawTemplates) || rawTemplates.length > MAX_TEMPLATES) {
    throw new Error(`${label} must be an array of at most ${MAX_TEMPLATES} template strings.`);
  }
  const clean = [];
  for (const item of rawTemplates) {
    if (typeof item !== 'string') throw new Error(`Each entry in ${label} must be a string.`);
    const t = item.trim();
    if (!t) continue;
    if (t.length > MAX_TEMPLATE_LENGTH || BAD_CHARS_RE.test(t)) {
      throw new Error(`Each entry in ${label} must be <= ${MAX_TEMPLATE_LENGTH} characters with no control characters.`);
    }
    if (!clean.includes(t)) clean.push(t);
  }
  return clean;
}

function mergeOptOutKeywords(rawCustom) {
  const custom = cleanKeywordsList(rawCustom);
  const merged = [...HARD_OPT_OUT_KEYWORDS];
  for (const kw of custom) {
    const up = kw.toUpperCase();
    if (!merged.includes(up)) merged.push(up);
  }
  return merged;
}

function hydrateAutomation(row) {
  if (!row) return null;
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    user_id: row.user_id ?? null,
    name: row.name,
    platform: row.platform,
    connection_id: row.connection_id ?? null,
    channel_key: row.channel_key || '',
    target_post_id: row.target_post_id || '',
    match_type: row.match_type,
    keywords: safeJsonParse(row.keywords_json, []),
    regex_pattern: row.regex_pattern || '',
    case_sensitive: Boolean(row.case_sensitive),
    public_reply_templates: safeJsonParse(row.public_reply_templates_json, []),
    dm_templates: safeJsonParse(row.dm_templates_json, []),
    send_public_reply: Boolean(row.send_public_reply),
    send_dm: Boolean(row.send_dm),
    pacing_seconds: Math.max(MIN_PACING_SECONDS, Number(row.pacing_seconds || MIN_PACING_SECONDS)),
    opt_out_keywords: mergeOptOutKeywords(safeJsonParse(row.opt_out_keywords_json, [])),
    enabled: Boolean(row.enabled),
    post_id: row.post_id ?? null,
    target_post_link: row.target_post_link || '',
    whole_word: Boolean(row.whole_word),
    blocked_reason: row.enabled ? '' : (row.blocked_reason || PAUSED_BY_HAND),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function hydrateAutomationRun(row) {
  if (!row) return null;
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    automation_id: row.automation_id ?? null,
    platform: row.platform || '',
    channel_key: row.channel_key || '',
    external_post_id: row.external_post_id || '',
    external_comment_id: row.external_comment_id || '',
    sender_id_hash: row.sender_id_hash || '',
    sender_handle_redacted: row.sender_handle_redacted || '',
    comment_excerpt_redacted: row.comment_excerpt_redacted || '',
    matched_rule_detail: row.matched_rule_detail || '',
    status: row.status,
    public_reply_status: row.public_reply_status,
    dm_status: row.dm_status,
    job_id: row.job_id ?? null,
    scheduled_for_utc: row.scheduled_for_utc ?? null,
    executed_at_utc: row.executed_at_utc ?? null,
    provider_reply_id: row.provider_reply_id || '',
    provider_dm_id: row.provider_dm_id || '',
    error_redacted: row.error_redacted || '',
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function createAutomation(db, input = {}, { blockedReason = '', postId = null } = {}) {
  const workspaceId = Number(input.workspaceId ?? input.workspace_id);
  if (!Number.isInteger(workspaceId) || workspaceId < 1) {
    throw new Error('workspace_id must be a positive integer.');
  }
  const userId = input.userId ?? input.user_id ?? null;
  const cleanName = typeof input.name === 'string' ? input.name.trim() : '';
  if (!cleanName || cleanName.length > 120 || BAD_CHARS_RE.test(cleanName)) {
    throw new Error('Automation name must be 1-120 visible characters.');
  }

  const platform = normalizeAutomationPlatform(input.platform || 'Instagram');
  if (!platform) {
    throw new Error(`platform must be one of: ${AUTOMATION_PLATFORMS.join(', ')}`);
  }

  const connectionId = exactConnectionId(input.connectionId ?? input.connection_id ?? null);
  if (connectionId && !db.prepare('SELECT 1 FROM social_connections WHERE id = ? AND workspace_id = ?').get(connectionId, workspaceId)) {
    throw new Error(INELIGIBLE_META_AUTOMATION);
  }

  const rawChannelKey = input.channelKey ?? input.channel_key ?? '';
  let channelKey = typeof rawChannelKey === 'string' ? rawChannelKey.trim().slice(0, 200) : '';
  if (BAD_CHARS_RE.test(channelKey)) throw new Error('channel_key contains invalid control characters.');

  const targetPostId = typeof (input.targetPostId ?? input.target_post_id ?? '') === 'string'
    ? String(input.targetPostId ?? input.target_post_id ?? '').trim().slice(0, 160)
    : '';
  if (BAD_CHARS_RE.test(targetPostId)) {
    throw new Error('target_post_id contains invalid control characters.');
  }

  const matchType = typeof (input.matchType ?? input.match_type) === 'string'
    ? String(input.matchType ?? input.match_type).trim().toLowerCase()
    : 'keyword_contains';
  if (!AUTOMATION_MATCH_TYPES.includes(matchType)) {
    throw new Error(`match_type must be one of: ${AUTOMATION_MATCH_TYPES.join(', ')}`);
  }

  const keywords = cleanKeywordsList(input.keywords);
  let regexPattern = '';
  if (matchType === 'regex') {
    regexPattern = validateSafeRegex(input.regexPattern ?? input.regex_pattern);
  } else if (matchType === 'keyword_contains' || matchType === 'keyword_exact') {
    if (keywords.length === 0) {
      throw new Error(`keywords must be non-empty when match_type is "${matchType}".`);
    }
  }

  const caseSensitive = Boolean(input.caseSensitive ?? input.case_sensitive ?? false);
  const publicReplyTemplates = cleanTemplatesList(
    input.publicReplyTemplates ?? input.public_reply_templates ?? input.public_reply,
    'public_reply_templates'
  );
  const dmTemplates = cleanTemplatesList(
    input.dmTemplates ?? input.dm_templates ?? input.dm_message,
    'dm_templates'
  );

  const sendPublicReply = input.sendPublicReply !== undefined
    ? Boolean(input.sendPublicReply)
    : (input.send_public_reply !== undefined ? Boolean(input.send_public_reply) : publicReplyTemplates.length > 0);
  const sendDm = input.sendDm !== undefined
    ? Boolean(input.sendDm)
    : (input.send_dm !== undefined ? Boolean(input.send_dm) : dmTemplates.length > 0);

  if (!sendPublicReply && !sendDm) {
    throw new Error('Automation must enable at least one action: send_public_reply or send_dm.');
  }
  if (sendPublicReply && publicReplyTemplates.length === 0) {
    throw new Error('public_reply_templates must be non-empty when send_public_reply is enabled.');
  }
  if (sendDm && dmTemplates.length === 0) {
    throw new Error('dm_templates must be non-empty when send_dm is enabled.');
  }

  const rawPacing = input.pacingSeconds ?? input.pacing_seconds ?? MIN_PACING_SECONDS;
  const pacingSeconds = Number(rawPacing);
  if (!Number.isInteger(pacingSeconds) || pacingSeconds < MIN_PACING_SECONDS || pacingSeconds > MAX_PACING_SECONDS) {
    throw new Error(`pacing_seconds must be an integer between ${MIN_PACING_SECONDS} and ${MAX_PACING_SECONDS} (5-second safety floor enforced).`);
  }

  const optOutKeywords = mergeOptOutKeywords(input.optOutKeywords ?? input.opt_out_keywords);
  if (input.enabled !== undefined && typeof input.enabled !== 'boolean') throw new Error('enabled must be a boolean.');
  const enabled = input.enabled === true;
  if (enabled) {
    const conn = boundMetaAutomationConnection(db, {
      workspace_id: workspaceId, platform, connection_id: connectionId, send_dm: sendDm,
    });
    if (!conn) throw new Error(INELIGIBLE_META_AUTOMATION);
    channelKey = platform + ':' + conn.external_account_id;
  }

  const targetPostLink = cleanPostLink(platform, input.target_post_link);
  if (enabled && targetPostLink && !targetPostId) throw new Error(POST_NOT_KNOWN);

  const count = db.prepare('SELECT COUNT(*) AS n FROM automations WHERE workspace_id = ? AND post_id IS NULL').get(workspaceId).n;
  if (count >= MAX_AUTOMATIONS_PER_WORKSPACE) {
    throw new Error(`Maximum of ${MAX_AUTOMATIONS_PER_WORKSPACE} automations reached for this workspace.`);
  }

  const id = makeId('auto');
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO automations (
       id, workspace_id, user_id, name, platform, connection_id, channel_key, target_post_id,
       match_type, keywords_json, regex_pattern, case_sensitive,
       public_reply_templates_json, dm_templates_json, send_public_reply, send_dm,
       pacing_seconds, opt_out_keywords_json, enabled, whole_word, blocked_reason,
       target_post_link, post_id, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    workspaceId,
    Number.isInteger(Number(userId)) && Number(userId) > 0 ? Number(userId) : null,
    cleanName,
    platform,
    connectionId,
    channelKey,
    targetPostId,
    matchType,
    JSON.stringify(keywords),
    regexPattern,
    caseSensitive ? 1 : 0,
    JSON.stringify(publicReplyTemplates),
    JSON.stringify(dmTemplates),
    sendPublicReply ? 1 : 0,
    sendDm ? 1 : 0,
    pacingSeconds,
    JSON.stringify(optOutKeywords),
    enabled ? 1 : 0,
    input.whole_word === true ? 1 : 0,
    enabled ? '' : blockedReason || NOT_TURNED_ON,
    targetPostLink,
    postId,
    nowIso,
    nowIso
  );

  return hydrateAutomation(db.prepare('SELECT * FROM automations WHERE id = ?').get(id));
}

function getAutomation(db, id) {
  if (typeof id !== 'string' || !id.trim()) return null;
  return hydrateAutomation(db.prepare('SELECT * FROM automations WHERE id = ?').get(id.trim()));
}

function listAutomations(db, workspaceId, filters = {}) {
  const where = ['workspace_id = ?'];
  const params = [Number(workspaceId)];
  if (filters.platform) {
    const p = normalizeAutomationPlatform(String(filters.platform));
    if (p) {
      where.push('platform = ?');
      params.push(p);
    }
  }
  if (filters.enabled !== undefined && filters.enabled !== null && filters.enabled !== '') {
    const flag = filters.enabled === true || filters.enabled === '1' || filters.enabled === 'true' ? 1 : 0;
    where.push('enabled = ?');
    params.push(flag);
  }
  const rows = db.prepare(
    `SELECT * FROM automations WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id DESC`
  ).all(...params);
  return rows.map(hydrateAutomation);
}

function updateAutomation(db, id, patch = {}, { blockedReason = '' } = {}) {
  const existingRow = db.prepare('SELECT * FROM automations WHERE id = ?').get(id);
  if (!existingRow) return null;
  const existing = hydrateAutomation(existingRow);
  // The same short names POST accepts.
  patch = { ...patch };
  for (const [short, field] of [['dm_message', 'dm_templates'], ['public_reply', 'public_reply_templates']]) {
    if (!Object.hasOwn(patch, short) || Object.hasOwn(patch, field)) continue;
    patch[field] = patch[short];
    const send = short === 'dm_message' ? 'send_dm' : 'send_public_reply';
    if (!Object.hasOwn(patch, send)) patch[send] = cleanTemplatesList(patch[short], field).length > 0;
  }
  if (Object.hasOwn(patch, 'platform') && normalizeAutomationPlatform(patch.platform) !== existing.platform) {
    throw new Error('The platform of a rule cannot be changed. Make a new rule.');
  }

  const updates = [];
  const params = [];

  if (Object.hasOwn(patch, 'name')) {
    const n = typeof patch.name === 'string' ? patch.name.trim() : '';
    if (!n || n.length > 120 || BAD_CHARS_RE.test(n)) {
      throw new Error('Automation name must be 1-120 visible characters.');
    }
    updates.push('name = ?');
    params.push(n);
  }

  let nextTarget = existing.target_post_id;
  let nextLink = existing.target_post_link;
  if (Object.hasOwn(patch, 'target_post_id') || Object.hasOwn(patch, 'targetPostId')) {
    nextTarget = String(patch.target_post_id ?? patch.targetPostId ?? '').trim().slice(0, 160);
    if (BAD_CHARS_RE.test(nextTarget)) throw new Error('target_post_id contains invalid control characters.');
    updates.push('target_post_id = ?');
    params.push(nextTarget);
    // Another post by ID: the old link no longer belongs to it.
    if (nextLink && nextTarget && nextTarget !== existing.target_post_id && !Object.hasOwn(patch, 'target_post_link')) patch.target_post_link = '';
  }
  if (Object.hasOwn(patch, 'target_post_link')) {
    nextLink = cleanPostLink(existing.platform, patch.target_post_link);
    updates.push('target_post_link = ?');
    params.push(nextLink);
  }
  if (existing.post_id && !nextTarget && !nextLink) throw new Error('This rule belongs to one post, so target_post_id cannot be blank.');

  const hasChannelKey = Object.hasOwn(patch, 'channel_key') || Object.hasOwn(patch, 'channelKey');
  const nextChannelKey = hasChannelKey ? String(patch.channel_key ?? patch.channelKey ?? '').trim().slice(0, 200) : existing.channel_key;
  if (BAD_CHARS_RE.test(nextChannelKey)) throw new Error('channel_key contains invalid control characters.');
  const hasConnectionId = Object.hasOwn(patch, 'connection_id') || Object.hasOwn(patch, 'connectionId');
  const nextConnectionId = hasConnectionId ? exactConnectionId(patch.connection_id ?? patch.connectionId ?? null) : existing.connection_id;
  if (hasConnectionId) {
    if (nextConnectionId && !db.prepare('SELECT 1 FROM social_connections WHERE id = ? AND workspace_id = ?').get(nextConnectionId, existing.workspace_id)) {
      throw new Error(INELIGIBLE_META_AUTOMATION);
    }
    if (existing.enabled && patch.enabled !== false && nextConnectionId !== existing.connection_id) {
      throw new Error('Pause this rule before changing its connection.');
    }
    updates.push('connection_id = ?');
    params.push(nextConnectionId);
  }

  const nextMatchType = Object.hasOwn(patch, 'match_type') || Object.hasOwn(patch, 'matchType')
    ? String(patch.match_type ?? patch.matchType ?? '').trim().toLowerCase()
    : existing.match_type;
  if (Object.hasOwn(patch, 'match_type') || Object.hasOwn(patch, 'matchType')) {
    if (!AUTOMATION_MATCH_TYPES.includes(nextMatchType)) {
      throw new Error(`match_type must be one of: ${AUTOMATION_MATCH_TYPES.join(', ')}`);
    }
    updates.push('match_type = ?');
    params.push(nextMatchType);
  }

  const nextKeywords = Object.hasOwn(patch, 'keywords')
    ? cleanKeywordsList(patch.keywords)
    : existing.keywords;
  if (Object.hasOwn(patch, 'keywords')) {
    updates.push('keywords_json = ?');
    params.push(JSON.stringify(nextKeywords));
  }

  const nextRegex = Object.hasOwn(patch, 'regex_pattern') || Object.hasOwn(patch, 'regexPattern')
    ? String(patch.regex_pattern ?? patch.regexPattern ?? '')
    : existing.regex_pattern;
  if (nextMatchType === 'regex') {
    const validRe = validateSafeRegex(nextRegex);
    if (Object.hasOwn(patch, 'regex_pattern') || Object.hasOwn(patch, 'regexPattern') || nextMatchType !== existing.match_type) {
      updates.push('regex_pattern = ?');
      params.push(validRe);
    }
  } else if ((nextMatchType === 'keyword_contains' || nextMatchType === 'keyword_exact') && nextKeywords.length === 0) {
    throw new Error(`keywords must be non-empty when match_type is "${nextMatchType}".`);
  }

  if (Object.hasOwn(patch, 'case_sensitive') || Object.hasOwn(patch, 'caseSensitive')) {
    updates.push('case_sensitive = ?');
    params.push((patch.case_sensitive ?? patch.caseSensitive) ? 1 : 0);
  }

  const nextPublicTemplates = Object.hasOwn(patch, 'public_reply_templates') || Object.hasOwn(patch, 'publicReplyTemplates')
    ? cleanTemplatesList(patch.public_reply_templates ?? patch.publicReplyTemplates, 'public_reply_templates')
    : existing.public_reply_templates;
  if (Object.hasOwn(patch, 'public_reply_templates') || Object.hasOwn(patch, 'publicReplyTemplates')) {
    updates.push('public_reply_templates_json = ?');
    params.push(JSON.stringify(nextPublicTemplates));
  }

  const nextDmTemplates = Object.hasOwn(patch, 'dm_templates') || Object.hasOwn(patch, 'dmTemplates')
    ? cleanTemplatesList(patch.dm_templates ?? patch.dmTemplates, 'dm_templates')
    : existing.dm_templates;
  if (Object.hasOwn(patch, 'dm_templates') || Object.hasOwn(patch, 'dmTemplates')) {
    updates.push('dm_templates_json = ?');
    params.push(JSON.stringify(nextDmTemplates));
  }

  const nextSendReply = Object.hasOwn(patch, 'send_public_reply') || Object.hasOwn(patch, 'sendPublicReply')
    ? Boolean(patch.send_public_reply ?? patch.sendPublicReply)
    : existing.send_public_reply;
  const nextSendDm = Object.hasOwn(patch, 'send_dm') || Object.hasOwn(patch, 'sendDm')
    ? Boolean(patch.send_dm ?? patch.sendDm)
    : existing.send_dm;
  if (!nextSendReply && !nextSendDm) {
    throw new Error('Automation must enable at least one of send_public_reply or send_dm.');
  }
  if (nextSendReply && nextPublicTemplates.length === 0) {
    throw new Error('public_reply_templates must be non-empty when send_public_reply is enabled.');
  }
  if (nextSendDm && nextDmTemplates.length === 0) {
    throw new Error('dm_templates must be non-empty when send_dm is enabled.');
  }
  if (Object.hasOwn(patch, 'send_public_reply') || Object.hasOwn(patch, 'sendPublicReply')) {
    updates.push('send_public_reply = ?');
    params.push(nextSendReply ? 1 : 0);
  }
  if (Object.hasOwn(patch, 'send_dm') || Object.hasOwn(patch, 'sendDm')) {
    updates.push('send_dm = ?');
    params.push(nextSendDm ? 1 : 0);
  }

  if (Object.hasOwn(patch, 'pacing_seconds') || Object.hasOwn(patch, 'pacingSeconds')) {
    const p = Number(patch.pacing_seconds ?? patch.pacingSeconds);
    if (!Number.isInteger(p) || p < MIN_PACING_SECONDS || p > MAX_PACING_SECONDS) {
      throw new Error(`pacing_seconds must be an integer between ${MIN_PACING_SECONDS} and ${MAX_PACING_SECONDS}.`);
    }
    updates.push('pacing_seconds = ?');
    params.push(p);
  }

  if (Object.hasOwn(patch, 'opt_out_keywords') || Object.hasOwn(patch, 'optOutKeywords')) {
    updates.push('opt_out_keywords_json = ?');
    params.push(JSON.stringify(mergeOptOutKeywords(patch.opt_out_keywords ?? patch.optOutKeywords)));
  }

  if (Object.hasOwn(patch, 'whole_word')) {
    if (typeof patch.whole_word !== 'boolean') throw new Error('whole_word must be a boolean.');
    updates.push('whole_word = ?');
    params.push(patch.whole_word ? 1 : 0);
  }

  if (Object.hasOwn(patch, 'enabled')) {
    if (typeof patch.enabled !== 'boolean') throw new Error('enabled must be a boolean.');
    updates.push('enabled = ?');
    params.push(patch.enabled ? 1 : 0);
  }

  const willEnable = patch.enabled ?? existing.enabled;
  if (blockedReason || willEnable !== existing.enabled) {
    updates.push('blocked_reason = ?');
    params.push(willEnable ? '' : blockedReason || PAUSED_BY_HAND);
  }
  if (willEnable) {
    if (nextLink && !nextTarget) throw new Error(POST_NOT_KNOWN);
    const conn = boundMetaAutomationConnection(db, { ...existing, connection_id: nextConnectionId, send_dm: nextSendDm });
    if (!conn) throw new Error(INELIGIBLE_META_AUTOMATION);
    updates.push('channel_key = ?');
    params.push(existing.platform + ':' + conn.external_account_id);
  } else if (hasChannelKey) {
    updates.push('channel_key = ?');
    params.push(nextChannelKey);
  }
  if (!updates.length) {
    throw new Error('Provide at least one field to update.');
  }

  updates.push('updated_at = ?');
  params.push(new Date().toISOString());
  db.prepare(`UPDATE automations SET ${updates.join(', ')} WHERE id = ?`).run(...params, existing.id);
  return hydrateAutomation(db.prepare('SELECT * FROM automations WHERE id = ?').get(existing.id));
}

function deleteAutomation(db, id) {
  const res = db.prepare('DELETE FROM automations WHERE id = ?').run(id);
  return res.changes > 0;
}

function listAutomationRuns(db, automationId, { limit = 50, offset = 0, status = null } = {}) {
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 50));
  const safeOffset = Math.max(0, Number(offset) || 0);
  const where = ['automation_id = ?'];
  const params = [String(automationId)];
  if (status && AUTOMATION_RUN_STATUSES.includes(String(status))) {
    where.push('status = ?');
    params.push(String(status));
  }
  const total = db.prepare(`SELECT COUNT(*) AS n FROM automation_runs WHERE ${where.join(' AND ')}`).get(...params).n;
  const rows = db.prepare(
    `SELECT * FROM automation_runs WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`
  ).all(...params, safeLimit, safeOffset);
  return { runs: rows.map(hydrateAutomationRun), total, limit: safeLimit, offset: safeOffset };
}

function listWorkspaceAutomationRuns(db, workspaceId, { automationId = null, status = null, limit = 50, offset = 0 } = {}) {
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 50));
  const safeOffset = Math.max(0, Number(offset) || 0);
  const where = ['workspace_id = ?'];
  const params = [Number(workspaceId)];
  if (automationId) {
    where.push('automation_id = ?');
    params.push(String(automationId));
  }
  if (status && AUTOMATION_RUN_STATUSES.includes(String(status))) {
    where.push('status = ?');
    params.push(String(status));
  }
  const total = db.prepare(`SELECT COUNT(*) AS n FROM automation_runs WHERE ${where.join(' AND ')}`).get(...params).n;
  const rows = db.prepare(
    `SELECT * FROM automation_runs WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`
  ).all(...params, safeLimit, safeOffset);
  return { runs: rows.map(hydrateAutomationRun), total, limit: safeLimit, offset: safeOffset };
}

// ---- Rule Matching Engine ----

function channelMatchesRule(rule, event) {
  if (!rule.channel_key) return true;
  const rk = rule.channel_key.trim().toLowerCase();
  const candidates = [
    event.channelKey,
    event.accountId ? `${event.platform}:${event.accountId}` : '',
    event.accountId,
  ]
    .filter(Boolean)
    .map((s) => String(s).trim().toLowerCase());
  return candidates.includes(rk);
}

// These scripts put no space between words, so the word edges come from Intl.Segmenter.
const UNSPACED_SCRIPT_RE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

// "guide" matches "GUIDE please!", not "guidelines". The same promise as matches() in post-parts.js.
function containsWholeWord(text, word, caseSensitive = false) {
  // Emoji selectors and keycaps are not part of a word.
  const clean = (v) => String(v || '').normalize('NFC').replace(/[\uFE00-\uFE0F\u20E3]+/g, ' ');
  const haystack = clean(text);
  const needle = clean(word).trim();
  if (!needle) return false;
  const edge = '[^\\p{L}\\p{N}\\p{M}]';
  const literal = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`(?:^|${edge})${literal}(?:$|${edge})`, caseSensitive ? 'u' : 'iu').test(haystack)) return true;
  if (!UNSPACED_SCRIPT_RE.test(needle)) return false;
  const edges = new Set([haystack.length]);
  for (const part of new Intl.Segmenter(undefined, { granularity: 'word' }).segment(haystack)) edges.add(part.index);
  for (const found of haystack.matchAll(new RegExp(literal, caseSensitive ? 'gu' : 'giu'))) {
    if (edges.has(found.index) && edges.has(found.index + found[0].length)) return true;
  }
  return false;
}

// A Facebook post ID may come with or without "PAGEID_" in front.
function sameExternalPost(target, event) {
  const bare = (id) => (event.accountId && id.startsWith(`${event.accountId}_`) ? id.slice(event.accountId.length + 1) : id);
  return eventPostIds(event).some((id) => bare(id) === bare(target));
}
const eventPostIds = (event) => [...new Set([event.postId, ...(event.postIds || [])].map((id) => String(id || '')).filter(Boolean))];

function matchAutomationRule(rule, event) {
  if (!rule || !rule.enabled) return { matched: false, detail: 'rule_disabled' };
  if (rule.platform && event.platform && rule.platform !== event.platform) {
    return { matched: false, detail: 'platform_mismatch' };
  }
  if (!channelMatchesRule(rule, event)) {
    return { matched: false, detail: 'channel_mismatch' };
  }
  if (rule.target_post_id ? !sameExternalPost(rule.target_post_id, event) : rule.post_id || rule.target_post_link) {
    return { matched: false, detail: 'target_post_mismatch' };
  }

  const rawText = typeof event.text === 'string' ? event.text.trim() : '';
  if (!rawText) return { matched: false, detail: 'empty_comment' };

  if (rule.match_type === 'any_comment') {
    return { matched: true, detail: 'any_comment', matchedKeyword: '' };
  }

  const haystack = rule.case_sensitive ? rawText : rawText.toLowerCase();
  const keywords = Array.isArray(rule.keywords) ? rule.keywords : [];

  if (rule.match_type === 'keyword_exact') {
    const stripped = haystack.replace(/^[!?.,\s]+|[!?.,\s]+$/g, '');
    for (const kw of keywords) {
      const needle = rule.case_sensitive ? kw.trim() : kw.trim().toLowerCase();
      if (needle && (haystack === needle || stripped === needle)) {
        return { matched: true, detail: `keyword_exact:${kw}`, matchedKeyword: kw };
      }
    }
    return { matched: false, detail: 'keyword_exact_no_match' };
  }

  if (rule.match_type === 'keyword_contains' && rule.whole_word) {
    const kw = keywords.find((word) => containsWholeWord(rawText, word, rule.case_sensitive));
    return kw ? { matched: true, detail: `whole_word:${kw}`, matchedKeyword: kw }
      : { matched: false, detail: 'whole_word_no_match' };
  }

  if (rule.match_type === 'keyword_contains') {
    for (const kw of keywords) {
      const needle = rule.case_sensitive ? kw.trim() : kw.trim().toLowerCase();
      if (needle && haystack.includes(needle)) {
        return { matched: true, detail: `keyword_contains:${kw}`, matchedKeyword: kw };
      }
    }
    return { matched: false, detail: 'keyword_contains_no_match' };
  }

  if (rule.match_type === 'regex') {
    if (!rule.regex_pattern || UNSAFE_REGEX_RE.test(rule.regex_pattern)) {
      return { matched: false, detail: 'unsafe_or_empty_regex' };
    }
    try {
      const flags = rule.case_sensitive ? 'u' : 'iu';
      const re = new RegExp(rule.regex_pattern, flags);
      const m = re.exec(rawText);
      if (m) {
        return { matched: true, detail: `regex:${rule.regex_pattern}`, matchedKeyword: m[0] || '' };
      }
      return { matched: false, detail: 'regex_no_match' };
    } catch {
      return { matched: false, detail: 'regex_compile_error' };
    }
  }

  return { matched: false, detail: 'unsupported_match_type' };
}

// ---- Meta IG/FB Webhook Payload Parser ----

// Meta sends seconds, milliseconds or ISO text. null = the time is not known.
function commentTimeMs(...values) {
  for (const value of values) {
    if (value === undefined || value === null || value === '') continue;
    const n = Number(value);
    const ms = Number.isFinite(n) ? (n < 1e11 ? n * 1000 : n)
      : Date.parse(String(value).replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
    if (Number.isFinite(ms) && ms > 0) return ms;
  }
  return null;
}
const idList = (...values) => values.filter((v) => v !== undefined && v !== null && v !== '').map((v) => String(v).trim());

function parseMetaCommentWebhookPayload(payload) {
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.entry)) {
    return [];
  }
  const objType = String(payload.object || '').trim().toLowerCase();
  const defaultPlatform = objType === 'instagram'
    ? 'Instagram'
    : (objType === 'page' || objType === 'facebook' ? 'Facebook Page' : '');

  const events = [];

  for (const entry of payload.entry) {
    if (!entry || typeof entry !== 'object') continue;
    const accountId = entry.id !== undefined && entry.id !== null ? String(entry.id).trim() : '';

    // 1. Comment changes (IG comments & FB Page feed comments)
    if (Array.isArray(entry.changes)) {
      for (const change of entry.changes) {
        if (!change || typeof change !== 'object' || !change.value || typeof change.value !== 'object') continue;
        const field = String(change.field || '').toLowerCase();
        const val = change.value;

        if (field === 'comments') {
          const platform = defaultPlatform || 'Instagram';
          const commentId = String(val.id || '').trim();
          const postId = String((val.media && val.media.id) || val.media_id || val.post_id || '').trim();
          const senderId = String((val.from && val.from.id) || val.sender_id || '').trim();
          const senderHandle = String((val.from && (val.from.username || val.from.name)) || '').trim();
          const text = typeof val.text === 'string' ? val.text : (typeof val.message === 'string' ? val.message : '');
          // Guard against self-reply infinite loops
          if (accountId && senderId && accountId === senderId) continue;
          events.push({
            eventType: 'comment',
            platform,
            accountId,
            channelKey: accountId ? `${platform}:${accountId}` : platform,
            postId,
            postIds: idList(val.media && val.media.original_media_id),
            commentId: commentId || makeId('cmt'),
            senderId,
            senderHandle,
            text,
            timestamp: entry.time || Date.now(),
            commentedAtMs: commentTimeMs(val.timestamp, val.created_time, entry.time),
          });
        } else if (field === 'feed' && String(val.item || '').toLowerCase() === 'comment') {
          const verb = String(val.verb || 'add').toLowerCase();
          if (verb !== 'add') continue;
          const platform = defaultPlatform || 'Facebook Page';
          const commentId = String(val.comment_id || val.id || '').trim();
          const postId = String(val.post_id || '').trim();
          const senderId = String((val.from && val.from.id) || '').trim();
          const senderHandle = String((val.from && (val.from.name || val.from.username)) || '').trim();
          const text = typeof val.message === 'string' ? val.message : (typeof val.text === 'string' ? val.text : '');
          if (accountId && senderId && accountId === senderId) continue;
          events.push({
            eventType: 'comment',
            platform,
            accountId,
            channelKey: accountId ? `${platform}:${accountId}` : platform,
            postId,
            postIds: idList(val.photo_id, val.video_id),
            commentId: commentId || makeId('cmt'),
            senderId,
            senderHandle,
            text,
            timestamp: val.created_time || entry.time || Date.now(),
            commentedAtMs: commentTimeMs(val.created_time, entry.time),
          });
        }
      }
    }

    // 2. DM replies (IG Messaging / FB Messenger) — critical for STOP / UNSUBSCRIBE / OPT OUT persistence!
    if (Array.isArray(entry.messaging)) {
      for (const msgEvent of entry.messaging) {
        if (!msgEvent || typeof msgEvent !== 'object') continue;
        const msg = msgEvent.message;
        if (!msg || typeof msg !== 'object' || msg.is_echo) continue;
        const senderId = String((msgEvent.sender && msgEvent.sender.id) || '').trim();
        if (!senderId || (accountId && senderId === accountId)) continue;
        const platform = defaultPlatform || 'Instagram';
        const text = typeof msg.text === 'string' ? msg.text : '';
        events.push({
          eventType: 'dm_reply',
          platform,
          accountId,
          channelKey: accountId ? `${platform}:${accountId}` : platform,
          postId: '',
          commentId: String(msg.mid || makeId('mid')).trim(),
          senderId,
          senderHandle: String((msgEvent.sender && msgEvent.sender.username) || '').trim(),
          text,
          timestamp: msgEvent.timestamp || entry.time || Date.now(),
        });
      }
    }
  }

  return events;
}

// ---- 5-Second Per-Channel Pacing Slot Reservation ----

function computeNextPacedRunAtMs(db, channelKey, nowMs, pacingMs) {
  const minPacing = Math.max(MIN_PACING_SECONDS * 1000, pacingMs);
  let nextMs = nowMs;

  if (!channelKey) return nextMs;

  const lock = db.prepare('SELECT lock_until_utc FROM channel_rate_locks WHERE channel_key = ?').get(channelKey);
  if (lock && lock.lock_until_utc) {
    const lockMs = Date.parse(lock.lock_until_utc);
    if (Number.isFinite(lockMs) && lockMs > nextMs) {
      nextMs = lockMs;
    }
  }

  const latest = db.prepare(
    `SELECT MAX(run_at_utc) AS max_run
     FROM workflow_jobs
     WHERE channel_key = ? AND job_type = ? AND state IN ('pending', 'leased')`
  ).get(channelKey, AUTOMATION_JOB_TYPE);

  if (latest && latest.max_run) {
    const latestMs = Date.parse(latest.max_run);
    if (Number.isFinite(latestMs) && latestMs + minPacing > nextMs) {
      nextMs = latestMs + minPacing;
    }
  }

  return nextMs;
}

// ---- Live Meta Webhook Ingress Handler ----

function resolveEventWorkspaces(db, event, explicitWorkspaceId = null) {
  if (explicitWorkspaceId && Number.isInteger(Number(explicitWorkspaceId)) && Number(explicitWorkspaceId) > 0) {
    return [Number(explicitWorkspaceId)];
  }
  const wsIds = new Set();
  if (event.accountId) {
    const connRows = db.prepare(
      `SELECT DISTINCT workspace_id FROM social_connections
       WHERE external_account_id = ? AND status = 'connected'`
    ).all(event.accountId);
    for (const r of connRows) wsIds.add(r.workspace_id);

    const autoRows = db.prepare(
      `SELECT DISTINCT workspace_id FROM automations
       WHERE enabled = 1 AND (channel_key = ? OR channel_key = ?)`
    ).all(event.channelKey, event.accountId);
    for (const r of autoRows) wsIds.add(r.workspace_id);
  }
  if (!wsIds.size && event.platform) {
    const autoRows = db.prepare(
      `SELECT DISTINCT workspace_id FROM automations
       WHERE enabled = 1 AND platform = ? AND channel_key = ''`
    ).all(event.platform);
    for (const r of autoRows) wsIds.add(r.workspace_id);
  }
  return [...wsIds];
}

// A DM that is waiting, sent, unconfirmed or still being retried. The rule's own runs also
// count, because an ad made from a post carries another post ID.
function findEarlierDm(db, workspaceId, rule, event, senderIdHash) {
  const ids = eventPostIds(event);
  if (!ids.length || !senderIdHash) return null;
  return db.prepare(
    `SELECT r.id, r.external_comment_id FROM automation_runs r LEFT JOIN workflow_jobs j ON j.id = r.job_id
     WHERE r.workspace_id = ? AND r.platform = ? AND r.sender_id_hash = ?
       AND (r.external_post_id IN (${ids.map(() => '?').join(',')}) OR (? <> '' AND r.automation_id = ?))
       AND ((r.status IN ('queued', 'sent', 'verify_hold') AND r.dm_status IN ('queued', 'sent'))
         OR (r.status = 'failed' AND r.dm_status = 'failed' AND j.state IN ('pending', 'leased')))
     ORDER BY r.external_comment_id = ? DESC LIMIT 1`
  ).get(workspaceId, event.platform, senderIdHash, ...ids, rule.target_post_id, rule.id, event.commentId) || null;
}

function handleMetaCommentWebhook(db, payload, {
  workspaceId = null,
  jobStore = null,
  now = new Date(),
} = {}) {
  const store = jobStore || createJobStore(db);
  const nowDate = now instanceof Date ? now : new Date(now);
  const nowMs = nowDate.getTime();
  const nowIso = toIsoUtc(nowDate);

  const events = parseMetaCommentWebhookPayload(payload);
  const results = [];
  let queuedCount = 0;
  let optOutRecordedCount = 0;
  let blockedOptOutCount = 0;

  for (const event of events) {
    const wsIds = resolveEventWorkspaces(db, event, workspaceId);
    for (const wsId of wsIds) {
      const senderIdHash = hashSenderIdentifier(event.senderId || event.senderHandle, wsId);
      const handleRedacted = redactSenderHandle(event.senderHandle || event.senderId);
      const excerptRedacted = redactAutomationText(event.text, [], 180);

      // Load workspace custom opt-out keywords (merged with immutable HARD_OPT_OUT_KEYWORDS)
      const activeRules = db.prepare(
        // A rule for this one post goes before a rule for every post.
        `SELECT * FROM automations WHERE workspace_id = ? AND enabled = 1 AND platform = ?
         ORDER BY target_post_id = '', created_at ASC, id ASC`
      ).all(wsId, event.platform).map(hydrateAutomation);

      const customOptOutWords = [];
      for (const r of activeRules) {
        for (const kw of (r.opt_out_keywords || [])) {
          if (!customOptOutWords.includes(kw)) customOptOutWords.push(kw);
        }
      }

      // GUARDRAIL 1: Detect STOP / UNSUBSCRIBE / OPT OUT in comments OR DM replies immediately!
      if (isOptOutMessage(event.text, customOptOutWords)) {
        const optOutRow = recordOptOut(db, {
          workspaceId: wsId,
          platform: 'all',
          senderId: event.senderId,
          senderHandle: event.senderHandle,
          reason: event.eventType === 'dm_reply'
            ? `webhook_dm_stop:${event.platform}`
            : `webhook_comment_stop:${event.platform}`,
          sourceMessage: event.text,
          now: nowDate,
        });

        const runId = makeId('arun');
        db.prepare(
          `INSERT INTO automation_runs (
             id, workspace_id, automation_id, platform, channel_key, external_post_id, external_comment_id,
             sender_id_hash, sender_handle_redacted, comment_excerpt_redacted, matched_rule_detail,
             status, public_reply_status, dm_status, created_at, updated_at
           ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, 'hard_opt_out_detected', 'opt_out_recorded', 'skipped', 'skipped_opt_out', ?, ?)`
        ).run(
          runId,
          wsId,
          event.platform,
          event.channelKey,
          event.postId,
          event.commentId,
          senderIdHash,
          handleRedacted,
          excerptRedacted,
          nowIso,
          nowIso
        );

        optOutRecordedCount += 1;
        results.push({
          workspace_id: wsId,
          event_type: event.eventType,
          comment_id: event.commentId,
          status: 'opt_out_recorded',
          opt_out_id: optOutRow.id,
          run_id: runId,
        });
        continue;
      }

      // Non-opt-out DM replies do not trigger comment automations
      if (event.eventType !== 'comment') continue;

      for (const rule of activeRules) {
        const conn = boundMetaAutomationConnection(db, rule, nowDate, event.accountId);
        if (!conn) continue;
        const match = matchAutomationRule(rule, event);
        if (!match.matched) continue;

        // Deduplicate redelivered webhook for the exact same (automation_id, external_comment_id)
        const existingRun = db.prepare(
          `SELECT id, status FROM automation_runs
           WHERE automation_id = ? AND external_comment_id = ? LIMIT 1`
        ).get(rule.id, event.commentId);
        if (existingRun) {
          results.push({
            workspace_id: wsId,
            automation_id: rule.id,
            comment_id: event.commentId,
            status: 'skipped_duplicate',
            existing_run_id: existingRun.id,
          });
          continue;
        }

        // GUARDRAIL 2: Check persistent automation_opt_outs BEFORE scheduling ANY DM!
        const optOutRecord = isSenderOptedOut(db, wsId, {
          platform: event.platform,
          senderId: event.senderId,
          senderHandle: event.senderHandle,
        });

        if (optOutRecord) {
          const runId = makeId('arun');
          db.prepare(
            `INSERT INTO automation_runs (
               id, workspace_id, automation_id, platform, channel_key, external_post_id, external_comment_id,
               sender_id_hash, sender_handle_redacted, comment_excerpt_redacted, matched_rule_detail,
               status, public_reply_status, dm_status, error_redacted, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'skipped_opt_out', 'skipped', 'skipped_opt_out', ?, ?, ?)`
          ).run(
            runId,
            wsId,
            rule.id,
            event.platform,
            event.channelKey,
            event.postId,
            event.commentId,
            senderIdHash,
            handleRedacted,
            excerptRedacted,
            match.detail,
            `Blocked: sender opted out (${optOutRecord.reason})`,
            nowIso,
            nowIso
          );

          blockedOptOutCount += 1;
          results.push({
            workspace_id: wsId,
            automation_id: rule.id,
            comment_id: event.commentId,
            status: 'skipped_opt_out',
            run_id: runId,
          });
          continue;
        }

        // GUARDRAIL 3: nothing for old comments, and one DM per person per post. Meta counts per comment
        // (one private reply, within 7 days). Another comment of the same person still gets the public reply.
        const commentedAtMs = event.commentedAtMs ?? nowMs;
        const tooOld = nowMs - commentedAtMs > MAX_COMMENT_AGE_MS;
        const earlierDm = !tooOld && rule.send_dm ? findEarlierDm(db, wsId, rule, event, senderIdHash) : null;
        const answerOnly = Boolean(earlierDm && rule.send_public_reply && earlierDm.external_comment_id !== event.commentId);
        if (tooOld || (earlierDm && !answerOnly)) {
          const runId = makeId('arun');
          const status = tooOld ? 'skipped_no_match' : 'skipped_duplicate';
          db.prepare(
            `INSERT INTO automation_runs (
               id, workspace_id, automation_id, platform, channel_key, external_post_id, external_comment_id,
               sender_id_hash, sender_handle_redacted, comment_excerpt_redacted, matched_rule_detail,
               status, public_reply_status, dm_status, error_redacted, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'skipped', 'skipped', ?, ?, ?)`
          ).run(
            runId, wsId, rule.id, event.platform, event.channelKey, event.postId, event.commentId,
            senderIdHash, handleRedacted, excerptRedacted, match.detail, status,
            tooOld ? COMMENT_TOO_OLD : 'This person already got a message for this post.',
            nowIso, nowIso
          );
          results.push({
            workspace_id: wsId,
            automation_id: rule.id,
            comment_id: event.commentId,
            status: tooOld ? 'skipped_too_old' : 'skipped_duplicate',
            run_id: runId,
            ...(earlierDm ? { existing_run_id: earlierDm.id } : {}),
          });
          continue;
        }

        // GUARDRAIL 4: Enforce >= 5-second per-channel pacing via JobStore + channel_rate_locks
        const pacingSeconds = Math.max(MIN_PACING_SECONDS, rule.pacing_seconds || MIN_PACING_SECONDS);
        const pacingMs = pacingSeconds * 1000;
        const effectiveChannelKey = event.channelKey || rule.channel_key || `${event.platform}:ws:${wsId}`;
        const runId = makeId('arun');
        const idemKey = `auto_dispatch:${rule.id}:${event.commentId}`;

        // Compute paced slot and insert run + job atomically in a single transaction boundary
        const scheduledMs = computeNextPacedRunAtMs(db, effectiveChannelKey, nowMs, pacingMs);
        const scheduledIso = new Date(scheduledMs).toISOString();

        const job = store.enqueue({
          jobType: AUTOMATION_JOB_TYPE,
          workspaceId: wsId,
          userId: rule.user_id,
          channelKey: effectiveChannelKey,
          runAtUtc: scheduledIso,
          idempotencyKey: idemKey,
          payload: {
            run_id: runId,
            automation_id: rule.id,
            workspace_id: wsId,
            platform: event.platform,
            account_id: event.accountId,
            connection_id: conn.id,
            channel_key: effectiveChannelKey,
            post_id: event.postId,
            comment_id: event.commentId,
            sender_id: event.senderId,
            sender_handle: event.senderHandle,
            matched_keyword: match.matchedKeyword || '',
            commented_at: new Date(Math.min(commentedAtMs, nowMs)).toISOString(),
            pacing_seconds: pacingSeconds,
          },
        });

        if (job.deduplicated) {
          results.push({
            workspace_id: wsId,
            automation_id: rule.id,
            comment_id: event.commentId,
            status: 'skipped_duplicate',
            job_id: job.id,
          });
          continue;
        }

        db.prepare(
          `INSERT INTO automation_runs (
             id, workspace_id, automation_id, platform, channel_key, external_post_id, external_comment_id,
             sender_id_hash, sender_handle_redacted, comment_excerpt_redacted, matched_rule_detail,
             status, public_reply_status, dm_status, job_id, scheduled_for_utc, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'queued', ?, ?, ?, ?, ?, ?)`
        ).run(
          runId,
          wsId,
          rule.id,
          event.platform,
          effectiveChannelKey,
          event.postId,
          event.commentId,
          senderIdHash,
          handleRedacted,
          excerptRedacted,
          match.detail,
          rule.send_public_reply ? 'queued' : 'none',
          answerOnly ? 'skipped' : rule.send_dm ? 'queued' : 'none',
          job.id,
          scheduledIso,
          nowIso,
          nowIso
        );

        queuedCount += 1;
        results.push({
          workspace_id: wsId,
          automation_id: rule.id,
          comment_id: event.commentId,
          status: 'queued',
          run_id: runId,
          job_id: job.id,
          channel_key: effectiveChannelKey,
          scheduled_for_utc: scheduledIso,
          ...(answerOnly ? { public_reply_only: true, existing_run_id: earlierDm.id } : {}),
        });
      }
    }
  }

  return {
    ok: true,
    events_received: events.length,
    queued_count: queuedCount,
    opt_out_recorded_count: optOutRecordedCount,
    blocked_opt_out_count: blockedOptOutCount,
    results,
  };
}

// ---- Template Interpolation & Default Meta Graph API Dispatcher ----

function renderAutomationTemplate(template, vars = {}) {
  return String(template || '')
    .replace(/\{\{\s*username\s*\}\}/gi, vars.username ? `@${String(vars.username).replace(/^@+/, '')}` : 'there')
    .replace(/\{\{\s*keyword\s*\}\}/gi, String(vars.keyword || ''))
    .trim();
}

function readMetaToken(conn, encryptionKey) {
  try {
    const raw = decryptToken(conn.access_token_enc, Buffer.isBuffer(encryptionKey) ? encryptionKey : loadKey(encryptionKey));
    if (!raw) return '';
    try {
      const parsed = JSON.parse(raw);
      return parsed.accessToken || parsed.access_token || raw;
    } catch {
      return raw;
    }
  } catch {
    return '';
  }
}

// { id } of the post behind a public link, or { reason }. Reading posts needs no message permission.
async function findTargetPost(db, { workspace_id, platform, connection_id }, link, { encryptionKey, fetchImpl, now } = {}) {
  const metaPlatform = normalizeAutomationPlatform(platform);
  const conn = metaPlatform && boundMetaAutomationConnection(db,
    { workspace_id, platform: metaPlatform, connection_id: exactConnectionId(connection_id), send_dm: false }, now);
  if (!conn) return { reason: `Choose a connected ${metaPlatform || 'Meta'} account, then turn the rule on.` };
  const token = encryptionKey ? readMetaToken(conn, encryptionKey) : '';
  if (!token) return { reason: `Reconnect this ${metaPlatform} account in Connections, then turn the rule on.` };
  return findPostIdByLink({ platform: metaPlatform, accountId: conn.external_account_id, link: cleanPostLink(metaPlatform, link), token, fetchImpl });
}

async function defaultMetaDispatcher({
  db,
  rule,
  payload,
  publicReplyText,
  dmText,
  encryptionKey,
  fetchImpl = globalThis.fetch,
}) {
  const conn = boundMetaAutomationConnection(db, rule, undefined, payload.account_id);
  if (!conn || payload.connection_id !== conn.id) {
    return { ok: false, error: INELIGIBLE_META_AUTOMATION };
  }
  if (!encryptionKey) {
    return { ok: false, error: 'Server encryptionKey is required to decrypt Meta credentials.' };
  }

  const token = readMetaToken(conn, encryptionKey);
  if (!token) return { ok: false, error: 'Failed to decrypt Meta channel token.' };

  const secrets = [token];
  const accountId = conn.external_account_id;
  let providerReplyId = '';
  let providerDmId = '';

  try {
    if (publicReplyText && payload.comment_id) {
      // A Facebook Comment's replies are on its comments edge. The Instagram
      // IG Comment uses the separate replies edge.
      const publicReplyEdge = rule.platform === 'Facebook Page' ? 'comments' : 'replies';
      const replyUrl = `${META_GRAPH_API_BASE}/${encodeURIComponent(payload.comment_id)}/${publicReplyEdge}`;
      const res = await fetchImpl(replyUrl, {
        method: 'POST',
        redirect: 'error',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: publicReplyText }),
        signal: AbortSignal.timeout(10000),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          uncertain: unclearStatus(res.status),
          error: redactAutomationText(json.error?.message || `Meta comment reply failed (HTTP ${res.status})`, secrets),
        };
      }
      providerReplyId = String(json.id || '');
    }

    if (dmText && accountId && payload.comment_id) {
      const dmUrl = `${META_GRAPH_API_BASE}/${encodeURIComponent(accountId)}/messages`;
      const res = await fetchImpl(dmUrl, {
        method: 'POST',
        redirect: 'error',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipient: { comment_id: payload.comment_id },
          message: { text: dmText },
        }),
        signal: AbortSignal.timeout(10000),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          provider_reply_id: providerReplyId,
          uncertain: unclearStatus(res.status),
          error: redactAutomationText(json.error?.message || `Meta Private Reply DM failed (HTTP ${res.status})`, secrets),
        };
      }
      providerDmId = String(json.message_id || json.id || '');
    }

    return { ok: true, provider_reply_id: providerReplyId, provider_dm_id: providerDmId };
  } catch (err) {
    return {
      ok: false,
      provider_reply_id: providerReplyId,
      uncertain: !neverSent(err), // the request may have arrived before the connection broke
      error: redactAutomationText(err && err.message ? err.message : 'Meta Graph API call failed', secrets),
    };
  }
}

// ---- Durable 5-Second Paced Job Worker ----

function deferJobForRateLock(db, jobId, workerId, nextRunAtIso, nowIso) {
  db.exec('BEGIN IMMEDIATE');
  try {
    // Release lease back to pending without burning retry attempts on benign pacing waits
    db.prepare(
      `UPDATE workflow_jobs
       SET state = 'pending',
           lease_owner = NULL,
           lease_until = NULL,
           attempt = CASE WHEN attempt > 0 THEN attempt - 1 ELSE 0 END,
           run_at_utc = ?,
           last_error = 'channel_pacing_lock_deferred',
           updated_at = ?
       WHERE id = ? AND state = 'leased' AND lease_owner = ?`
    ).run(nextRunAtIso, nowIso, Number(jobId), workerId);
    db.exec('COMMIT');
  } catch (err) {
    rollbackIfActive(db);
    throw err;
  }
}

const NO_ANSWER = `${VERIFY_DELIVERY_PREFIX} The server stopped before Meta answered. Check the comment before you send it again.`;

async function processAutomationJobs(db, {
  workerId = `auto-worker-${process.pid}`,
  jobStore = null,
  metaDispatcher = null,
  encryptionKey = null,
  fetchImpl = globalThis.fetch,
  now = new Date(),
  limit = 20,
  randomFn = null,
} = {}) {
  const store = jobStore || createJobStore(db);
  const nowDate = now instanceof Date ? now : new Date(now);
  const nowMs = nowDate.getTime();
  const nowIso = toIsoUtc(nowDate);

  const reclaimed = store.reclaimExpiredLeases(nowIso);
  // Sending had started when the server stopped: say so in the list of runs.
  db.prepare(`UPDATE automation_runs SET status = 'verify_hold', error_redacted = ?, updated_at = ?
    WHERE status IN ('queued', 'failed') AND job_id IN (SELECT id FROM workflow_jobs WHERE job_type = ? AND state = 'verify_hold')`)
    .run(NO_ANSWER, nowIso, AUTOMATION_JOB_TYPE);
  const claimed = store.claimDue({
    workerId,
    limit,
    nowIso,
    jobTypes: [AUTOMATION_JOB_TYPE],
  });

  const processed = [];

  for (const job of claimed) {
    const payload = job.payload || {};
    const runId = payload.run_id;
    const runRow = runId ? db.prepare('SELECT * FROM automation_runs WHERE id = ?').get(runId) : null;
    const rule = payload.automation_id ? getAutomation(db, payload.automation_id) : null;

    if (!runRow || !rule || !rule.enabled) {
      if (runRow) {
        db.prepare(
          `UPDATE automation_runs SET status = 'skipped_no_match', error_redacted = 'Rule disabled or deleted',
             public_reply_status = CASE WHEN public_reply_status = 'queued' THEN 'skipped' ELSE public_reply_status END,
             dm_status = CASE WHEN dm_status = 'queued' THEN 'skipped' ELSE dm_status END, updated_at = ? WHERE id = ?`
        ).run(nowIso, runRow.id);
      }
      store.complete(job.id, workerId, { state: 'skipped', reason: 'rule_or_run_missing' }, nowIso);
      processed.push({ job_id: job.id, run_id: runId, status: 'skipped' });
      continue;
    }

    // TOCTOU HARD GUARDRAIL: Re-check persistent automation_opt_outs immediately before dispatch!
    const optOut = isSenderOptedOut(db, rule.workspace_id, {
      platform: payload.platform || rule.platform,
      senderId: payload.sender_id || '',
      senderHandle: payload.sender_handle || '',
    });
    if (optOut) {
      db.prepare(
        `UPDATE automation_runs
         SET status = 'skipped_opt_out', public_reply_status = 'skipped', dm_status = 'skipped_opt_out',
             error_redacted = ?, updated_at = ?
         WHERE id = ?`
      ).run(`Blocked pre-dispatch: sender opted out (${optOut.reason})`, nowIso, runRow.id);
      store.complete(job.id, workerId, { state: 'skipped_opt_out' }, nowIso);
      processed.push({ job_id: job.id, run_id: runRow.id, status: 'skipped_opt_out' });
      continue;
    }

    // Jobs authorized for another destination, or before an account lost its
    // permission, cannot follow edits or reconnects to a different account.
    const conn = boundMetaAutomationConnection(db, rule, nowDate, payload.account_id);
    if (!conn || payload.connection_id !== conn.id || job.workspace_id !== rule.workspace_id
        || payload.workspace_id !== rule.workspace_id || runRow.workspace_id !== rule.workspace_id
        || runRow.automation_id !== rule.id || payload.platform !== rule.platform) {
      const reason = 'The original Meta account is no longer eligible for this rule. No reply was sent.';
      db.prepare(
        "UPDATE automation_runs SET status = 'skipped_no_match', public_reply_status = 'skipped', dm_status = 'skipped'," +
        ' error_redacted = ?, updated_at = ? WHERE id = ?'
      ).run(reason, nowIso, runRow.id);
      store.complete(job.id, workerId, { state: 'skipped', reason: 'connection_not_eligible' }, nowIso);
      processed.push({ job_id: job.id, run_id: runId, status: 'skipped', error: reason });
      continue;
    }

    // A paused worker or a long queue must not send after Meta's limit.
    const commentedAt = Date.parse(payload.commented_at || runRow.created_at);
    if (Number.isFinite(commentedAt) && nowMs - commentedAt > MAX_COMMENT_AGE_MS) {
      db.prepare(
        `UPDATE automation_runs SET status = 'skipped_no_match', error_redacted = ?, updated_at = ?,
           public_reply_status = CASE WHEN public_reply_status = 'queued' THEN 'skipped' ELSE public_reply_status END,
           dm_status = CASE WHEN dm_status = 'queued' THEN 'skipped' ELSE dm_status END WHERE id = ?`
      ).run(COMMENT_TOO_OLD, nowIso, runRow.id);
      store.complete(job.id, workerId, { state: 'skipped', reason: 'comment_too_old' }, nowIso);
      processed.push({ job_id: job.id, run_id: runRow.id, status: 'skipped', error: COMMENT_TOO_OLD });
      continue;
    }

    // HARD 5-SECOND PER-CHANNEL PACING LOCK (per-job unique owner blocks even same-worker catch-up bursts!)
    const pacingSeconds = Math.max(MIN_PACING_SECONDS, Number(payload.pacing_seconds || rule.pacing_seconds || MIN_PACING_SECONDS));
    const pacingMs = pacingSeconds * 1000;
    const channelKey = job.channel_key || payload.channel_key || `${rule.platform}:ws:${rule.workspace_id}`;
    const lockOwner = `${workerId}:job:${job.id}`;
    const lockUntilIso = new Date(nowMs + pacingMs).toISOString();

    const lockRes = store.acquireChannelLock(channelKey, lockUntilIso, lockOwner, nowIso);
    if (!lockRes.acquired) {
      const existingUntilMs = lockRes.lock && lockRes.lock.lock_until_utc
        ? Date.parse(lockRes.lock.lock_until_utc)
        : nowMs + pacingMs;
      const deferToIso = new Date(Math.max(nowMs + pacingMs, existingUntilMs)).toISOString();
      deferJobForRateLock(db, job.id, workerId, deferToIso, nowIso);
      db.prepare('UPDATE automation_runs SET scheduled_for_utc = ?, updated_at = ? WHERE id = ?')
        .run(deferToIso, nowIso, runRow.id);
      processed.push({
        job_id: job.id,
        run_id: runRow.id,
        status: 'deferred_pacing_lock',
        retry_at_utc: deferToIso,
      });
      continue;
    }

    const templateVars = {
      username: payload.sender_handle || '',
      keyword: payload.matched_keyword || '',
    };
    // A retry after a failed DM must not post the public reply a second time.
    const replyDone = runRow.public_reply_status === 'sent';
    const publicReplyText = rule.send_public_reply && !replyDone
      ? renderAutomationTemplate(pickVariant(rule.public_reply_templates, '', randomFn), templateVars)
      : '';
    const sendDm = rule.send_dm && runRow.dm_status !== 'skipped'; // skipped: this person already got it for this post
    const dmText = sendDm
      ? renderAutomationTemplate(pickVariant(rule.dm_templates, '', randomFn), templateVars)
      : '';

    if (!store.markDispatchStarted(job.id, workerId, { reason: NO_ANSWER, nowIso }).ok) {
      processed.push({ job_id: job.id, run_id: runRow.id, status: 'lease_lost' });
      continue;
    }
    const dispatcher = typeof metaDispatcher === 'function' ? metaDispatcher : defaultMetaDispatcher;
    let outcome;
    try {
      outcome = await dispatcher({
        db,
        job,
        rule,
        run: hydrateAutomationRun(runRow),
        payload,
        publicReplyText,
        dmText,
        encryptionKey,
        fetchImpl,
      });
    } catch (err) {
      outcome = {
        ok: false,
        uncertain: maybeSent(err),
        error: redactAutomationText(err && err.message ? err.message : 'Automation dispatch failed'),
      };
    }

    if (outcome && outcome.ok) {
      const replyStatus = rule.send_public_reply || replyDone ? 'sent' : 'none';
      const dmStatus = sendDm ? 'sent' : rule.send_dm ? 'skipped' : 'none';
      const finalStatus = sendDm ? 'sent' : 'replied_only';
      const providerReplyId = String(outcome.provider_reply_id || runRow.provider_reply_id || '').slice(0, 160);
      const providerDmId = String(outcome.provider_dm_id || '').slice(0, 160);

      db.prepare(
        `UPDATE automation_runs
         SET status = ?, public_reply_status = ?, dm_status = ?,
             provider_reply_id = ?, provider_dm_id = ?, executed_at_utc = ?,
             error_redacted = '', updated_at = ?
         WHERE id = ?`
      ).run(finalStatus, replyStatus, dmStatus, providerReplyId, providerDmId, nowIso, nowIso, runRow.id);

      store.complete(job.id, workerId, {
        ok: true,
        run_id: runRow.id,
        status: finalStatus,
        provider_reply_id: providerReplyId,
        provider_dm_id: providerDmId,
        lock_until_utc: lockUntilIso,
      }, nowIso);

      processed.push({
        job_id: job.id,
        run_id: runRow.id,
        status: finalStatus,
        provider_reply_id: providerReplyId,
        provider_dm_id: providerDmId,
        lock_until_utc: lockUntilIso,
      });
    } else {
      const redactedErr = redactAutomationText((outcome && outcome.error) || 'Automation dispatch failed');
      if (outcome && outcome.provider_reply_id) {
        db.prepare("UPDATE automation_runs SET public_reply_status = 'sent', provider_reply_id = ? WHERE id = ?")
          .run(String(outcome.provider_reply_id).slice(0, 160), runRow.id);
      }
      if (needsDeliveryVerification(redactedErr) || (outcome && outcome.uncertain)) {
        const reason = redactedErr.startsWith(VERIFY_DELIVERY_PREFIX)
          ? redactedErr
          : `${VERIFY_DELIVERY_PREFIX} ${redactedErr}`;
        db.prepare(
          `UPDATE automation_runs
           SET status = 'verify_hold', error_redacted = ?, updated_at = ?
           WHERE id = ?`
        ).run(reason, nowIso, runRow.id);
        store.holdForVerification(job.id, workerId, {
          reason,
          verifyAfterUtc: new Date(nowMs + 60000).toISOString(),
          nowIso,
        });
        processed.push({ job_id: job.id, run_id: runRow.id, status: 'verify_hold', error: reason });
      } else {
        db.prepare(
          `UPDATE automation_runs
           SET status = 'failed',
               public_reply_status = CASE WHEN public_reply_status = 'queued' THEN 'failed' ELSE public_reply_status END,
               dm_status = CASE WHEN dm_status = 'queued' THEN 'failed' ELSE dm_status END,
               error_redacted = ?, updated_at = ?
           WHERE id = ?`
        ).run(redactedErr, nowIso, runRow.id);
        const retry = store.scheduleRetry(job.id, workerId, { error: redactedErr, nowIso });
        processed.push({
          job_id: job.id,
          run_id: runRow.id,
          status: retry.deadLettered ? 'dead_letter' : 'retry_scheduled',
          error: redactedErr,
        });
      }
    }
  }

  return { ok: true, reclaimed: reclaimed.total, processed };
}

module.exports = {
  PLUGS_AUTOMATIONS_MIGRATION_SQL,
  ensurePlugsAutomationsSchema,
  AUTOMATION_PLATFORMS,
  AUTOMATION_MATCH_TYPES,
  AUTOMATION_RUN_STATUSES,
  HARD_OPT_OUT_KEYWORDS,
  MIN_PACING_SECONDS,
  MAX_PACING_SECONDS,
  AUTOMATION_JOB_TYPE,
  normalizeSenderKey,
  hashSenderIdentifier,
  redactSenderHandle,
  redactAutomationText,
  signMetaWebhookPayload,
  verifyMetaWebhookSignature,
  verifyMetaWebhookChallenge,
  isOptOutMessage,
  recordOptOut,
  isSenderOptedOut,
  listOptOuts,
  removeOptOut,
  createAutomation,
  getAutomation,
  listAutomations,
  listMetaAutomationConnections,
  boundMetaAutomationConnection,
  normalizeAutomationPlatform,
  INELIGIBLE_META_AUTOMATION,
  PAUSED_BY_HAND,
  NOT_TURNED_ON,
  findTargetPost,
  containsWholeWord,
  updateAutomation,
  deleteAutomation,
  listAutomationRuns,
  listWorkspaceAutomationRuns,
  matchAutomationRule,
  MAX_COMMENT_AGE_MS,
  parseMetaCommentWebhookPayload,
  handleMetaCommentWebhook,
  processAutomationJobs,
};
