'use strict';

// PZ-117: SuperAdmin Diagnostics, Secret-Redacted Post Debug Export & System Announcements
// Strictly gated by OMNI_SUPERADMIN_EMAILS (fail-closed when unset/empty).

const crypto = require('node:crypto');

const ANNOUNCEMENT_SEVERITIES = Object.freeze(['info', 'warning', 'error']);

const SENSITIVE_KEY_RE = /(?:^|_|-)(?:token|secret|password|passwd|pwd|api[-_]?key|authorization|auth[-_]?header|cookie|private[-_]?key|nsec|credential|client[-_]?secret|access[-_]?key|webhook[-_]?secret|signing[-_]?key|refresh[-_]?token|access[-_]?token|state[-_]?hash|reset[-_]?token|verify[-_]?token)(?:$|_|-)|_enc$/i;

const SECRET_VALUE_PATTERNS = Object.freeze([
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /\bBasic\s+[A-Za-z0-9+/=]{8,}/gi,
  /\b(?:sk_live|sk_test|pk_live|pk_test|rk_live|rk_test|whsec|omni_live|omni_sec|omni_oauth|omni_code|ghp|gho|ghu|ghs|ghr|re)_[A-Za-z0-9_-]{8,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\bnsec1[a-z0-9]{20,}\b/gi,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  /\bv1\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{4,}\b/g,
  /\b(?:https?:\/\/)([^:@\s/]+):([^@\s/]+)@/gi,
]);

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

function parseSuperAdminEmails(env = process.env) {
  const raw = String((env && env.OMNI_SUPERADMIN_EMAILS) || '').trim();
  if (!raw) return new Set();
  const out = new Set();
  for (const part of raw.split(/[\s,;]+/)) {
    const clean = part.trim().toLowerCase();
    if (clean && clean.includes('@')) out.add(clean);
  }
  return out;
}

function isSuperAdminUser(db, userId, env = process.env) {
  const allowSet = parseSuperAdminEmails(env);
  if (allowSet.size === 0 || !userId) return { isSuperAdmin: false, email: null };
  const row = db.prepare('SELECT id, email, email_verified_at FROM users WHERE id = ?').get(userId);
  if (!row || !row.email) return { isSuperAdmin: false, email: null };
  const email = String(row.email).trim().toLowerCase();
  // Anyone can register an address. Only a confirmed one proves who the person is.
  return { isSuperAdmin: allowSet.has(email) && Boolean(row.email_verified_at), email };
}

function redactSecretStrings(text) {
  let out = String(text ?? '');
  for (const pattern of SECRET_VALUE_PATTERNS) {
    out = out.replace(pattern, (match) => {
      if (/^https?:\/\//i.test(match)) {
        const proto = match.slice(0, match.indexOf('://') + 3);
        return `${proto}[REDACTED]@`;
      }
      return '[REDACTED]';
    });
  }
  return out;
}

function redactDebugPayload(value, depth = 0) {
  if (depth > 16) return '[TRUNCATED]';
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    // If a string looks like a JSON object/array, parse, redact recursively, and keep redacted structure.
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        const parsed = JSON.parse(trimmed);
        return JSON.stringify(redactDebugPayload(parsed, depth + 1));
      } catch { /* treat as plain string */ }
    }
    return redactSecretStrings(value);
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactDebugPayload(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEY_RE.test(key)) {
        out[key] = '[REDACTED]';
      } else {
        out[key] = redactDebugPayload(val, depth + 1);
      }
    }
    return out;
  }
  return String(value);
}

function hasTable(db, tableName) {
  const row = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(tableName);
  return Boolean(row);
}

function groupCountMap(rows, keyCol) {
  const out = {};
  for (const row of rows) {
    out[String(row[keyCol] ?? 'unknown')] = Number(row.c || 0);
  }
  return out;
}

function getAdminHealthOverview(db, now = new Date()) {
  const usersCount = Number(db.prepare('SELECT COUNT(*) AS c FROM users').get().c || 0);
  const workspacesCount = Number(db.prepare('SELECT COUNT(*) AS c FROM workspaces').get().c || 0);
  const postsCount = Number(db.prepare('SELECT COUNT(*) AS c FROM posts').get().c || 0);
  const connectionsCount = Number(db.prepare('SELECT COUNT(*) AS c FROM social_connections').get().c || 0);

  const postsByStatus = groupCountMap(
    db.prepare('SELECT status, COUNT(*) AS c FROM posts GROUP BY status').all(),
    'status'
  );
  const publishQueueByState = groupCountMap(
    db.prepare('SELECT state, COUNT(*) AS c FROM publish_queue GROUP BY state').all(),
    'state'
  );
  const connectionsByStatus = groupCountMap(
    db.prepare('SELECT status, COUNT(*) AS c FROM social_connections GROUP BY status').all(),
    'status'
  );

  let workflowJobsByState = {};
  if (hasTable(db, 'workflow_jobs')) {
    workflowJobsByState = groupCountMap(
      db.prepare('SELECT state, COUNT(*) AS c FROM workflow_jobs GROUP BY state').all(),
      'state'
    );
  }
  let deadLetterCount = 0;
  if (hasTable(db, 'workflow_dead_letters')) {
    deadLetterCount = Number(db.prepare('SELECT COUNT(*) AS c FROM workflow_dead_letters').get().c || 0);
  }
  let activeAnnouncements = 0;
  if (hasTable(db, 'system_announcements')) {
    const nowIso = now.toISOString();
    activeAnnouncements = Number(
      db.prepare(
        `SELECT COUNT(*) AS c FROM system_announcements
         WHERE active = 1
           AND (starts_at IS NULL OR starts_at <= ?)
           AND (ends_at IS NULL OR ends_at >= ?)`
      ).get(nowIso, nowIso).c || 0
    );
  }

  const rawFailures = db.prepare(
    `SELECT q.id AS queue_id, q.post_id, p.workspace_id, p.platform, q.state, q.detail, q.due_at, q.processed_at
     FROM publish_queue q
     LEFT JOIN posts p ON p.id = q.post_id
     WHERE q.state = 'failed'
     ORDER BY q.id DESC
     LIMIT 25`
  ).all();

  const recentFailures = rawFailures.map((row) => ({
    queue_id: row.queue_id,
    post_id: row.post_id,
    workspace_id: row.workspace_id ?? null,
    platform: row.platform || '',
    state: row.state,
    detail: redactSecretStrings(row.detail || ''),
    due_at: row.due_at || '',
    processed_at: row.processed_at || null,
  }));

  return {
    ok: true,
    generated_at: now.toISOString(),
    totals: {
      users: usersCount,
      workspaces: workspacesCount,
      posts: postsCount,
      connections: connectionsCount,
      active_announcements: activeAnnouncements,
    },
    posts_by_status: postsByStatus,
    publish_queue_by_state: publishQueueByState,
    workflow_jobs_by_state: workflowJobsByState,
    dead_letter_count: deadLetterCount,
    connections_by_status: connectionsByStatus,
    recent_failures: recentFailures,
  };
}

function buildRedactedPostDebugExport(db, postId, now = new Date()) {
  const id = Number(postId);
  if (!Number.isInteger(id) || id < 1) return null;

  const postRow = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
  if (!postRow) return null;

  const authorRow = db.prepare('SELECT id, email, name, created_at FROM users WHERE id = ?').get(postRow.user_id);
  const workspaceRow = postRow.workspace_id
    ? db.prepare('SELECT id, name, owner_id, created_at FROM workspaces WHERE id = ?').get(postRow.workspace_id)
    : null;

  // Explicitly select only non-secret connection columns, then still run deep redactor.
  const connectionRows = postRow.workspace_id
    ? db.prepare(
      `SELECT id, workspace_id, provider, platform, handle, external_account_id,
              status, token_expires_at, scopes, connected_at, last_checked_at, last_refreshed_at,
              updated_at
       FROM social_connections
       WHERE workspace_id = ? AND lower(platform) = lower(?)
       ORDER BY id ASC`
    ).all(postRow.workspace_id, postRow.platform || '')
    : [];

  const queueRows = db.prepare(
    `SELECT id, post_id, user_id, due_at, state, detail, created_at, processed_at, updated_at
     FROM publish_queue
     WHERE post_id = ?
     ORDER BY id DESC`
  ).all(id);

  let workflowJobs = [];
  if (hasTable(db, 'workflow_jobs')) {
    const allJobs = db.prepare(
      `SELECT id, job_type, workspace_id, channel_key, run_at_utc, attempt, max_attempts,
              idempotency_key, state, verify_hold, payload_json, result_json, last_error, created_at, updated_at
       FROM workflow_jobs
       WHERE (workspace_id = ? OR workspace_id IS NULL) AND CASE WHEN json_valid(payload_json)
             THEN CAST(COALESCE(json_extract(payload_json, '$.post_id'), json_extract(payload_json, '$.postId')) AS INTEGER) = ? ELSE 0 END
       ORDER BY id DESC
       LIMIT 500`
    ).all(postRow.workspace_id ?? -1, id);
    workflowJobs = allJobs.filter((j) => {
      try {
        const payload = JSON.parse(j.payload_json || '{}');
        return Number(payload.post_id ?? payload.postId) === id;
      } catch {
        return false;
      }
    });
  }

  let auditTrail = [];
  if (postRow.workspace_id && hasTable(db, 'audit_log')) {
    auditTrail = db.prepare(
      `SELECT id, workspace_id, actor_user_id, action, target, detail, created_at
       FROM audit_log
       WHERE workspace_id = ? AND target IN (?, ?)
       ORDER BY id DESC
       LIMIT 50`
    ).all(postRow.workspace_id, `post:${id}`, `post ${id}`);
  }

  const rawBundle = {
    ok: true,
    exported_at: now.toISOString(),
    redaction_applied: true,
    post: postRow,
    workspace: workspaceRow || null,
    author: authorRow || null,
    connections: connectionRows,
    publish_queue: queueRows,
    workflow_jobs: workflowJobs,
    audit_trail: auditTrail,
  };

  return redactDebugPayload(rawBundle);
}

// ---- System Announcements ----

function hydrateAnnouncement(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    severity: row.severity,
    starts_at: row.starts_at || null,
    ends_at: row.ends_at || null,
    active: Boolean(row.active),
    dismissible: Boolean(row.dismissible),
    created_by: row.created_by ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function listAnnouncements(db, { includeInactive = false, now = new Date() } = {}) {
  if (includeInactive) {
    return db.prepare('SELECT * FROM system_announcements ORDER BY created_at DESC, id DESC').all()
      .map(hydrateAnnouncement);
  }
  const nowIso = now.toISOString();
  return db.prepare(
    `SELECT * FROM system_announcements
     WHERE active = 1
       AND (starts_at IS NULL OR starts_at <= ?)
       AND (ends_at IS NULL OR ends_at >= ?)
     ORDER BY created_at DESC, id DESC`
  ).all(nowIso, nowIso).map(hydrateAnnouncement);
}

function createAnnouncement(db, {
  title,
  message,
  severity = 'info',
  starts_at = null,
  ends_at = null,
  active = true,
  dismissible = true,
  createdBy = null,
  now = new Date(),
} = {}) {
  const cleanTitle = String(title || '').trim();
  const cleanMessage = String(message || '').trim();
  if (!cleanTitle || cleanTitle.length > 160) {
    throw new Error('Announcement title must be 1-160 characters.');
  }
  if (!cleanMessage || cleanMessage.length > 2000) {
    throw new Error('Announcement message must be 1-2000 characters.');
  }
  const cleanSeverity = String(severity || 'info').trim().toLowerCase();
  if (!ANNOUNCEMENT_SEVERITIES.includes(cleanSeverity)) {
    throw new Error(`severity must be one of: ${ANNOUNCEMENT_SEVERITIES.join(', ')}`);
  }

  let startIso = null;
  if (starts_at !== null && starts_at !== undefined && starts_at !== '') {
    const ms = Date.parse(String(starts_at));
    if (!Number.isFinite(ms)) throw new Error('starts_at must be a valid ISO timestamp.');
    startIso = new Date(ms).toISOString();
  }
  let endIso = null;
  if (ends_at !== null && ends_at !== undefined && ends_at !== '') {
    const ms = Date.parse(String(ends_at));
    if (!Number.isFinite(ms)) throw new Error('ends_at must be a valid ISO timestamp.');
    endIso = new Date(ms).toISOString();
  }
  if (startIso && endIso && Date.parse(endIso) <= Date.parse(startIso)) {
    throw new Error('ends_at must be later than starts_at.');
  }

  const id = makeId('ann');
  const nowIso = now.toISOString();
  db.prepare(
    `INSERT INTO system_announcements (
       id, title, message, severity, starts_at, ends_at, active, dismissible, created_by, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    cleanTitle,
    cleanMessage,
    cleanSeverity,
    startIso,
    endIso,
    active ? 1 : 0,
    dismissible ? 1 : 0,
    createdBy,
    nowIso,
    nowIso
  );

  return hydrateAnnouncement(db.prepare('SELECT * FROM system_announcements WHERE id = ?').get(id));
}

function deleteAnnouncement(db, id) {
  const cleanId = String(id || '').trim();
  if (!cleanId) return false;
  const res = db.prepare('DELETE FROM system_announcements WHERE id = ?').run(cleanId);
  return res.changes > 0;
}

module.exports = {
  ANNOUNCEMENT_SEVERITIES,
  parseSuperAdminEmails,
  isSuperAdminUser,
  redactSecretStrings,
  redactDebugPayload,
  getAdminHealthOverview,
  buildRedactedPostDebugExport,
  listAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
};
