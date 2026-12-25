'use strict';

// Phase 4 Engagement Plugs Engine (PZ-053 @Plug & PZ-054 @PostPlug)
// - Exports PLUGS_AUTOMATIONS_MIGRATION_SQL for all 5 Phase 4 tables:
//   plug_rules, plug_executions, automations, automation_runs, automation_opt_outs.
// - @Plug: evaluates live post engagement metrics (likes/reposts/delay_minutes)
//   and executes idempotent auto-reply CTA / auto-repost via channel adapter + JobStore,
//   strictly deduplicated via plug_executions so a post is NEVER double-plugged.
// - @PostPlug: schedules naturally staggered cross-account boosts (like/repost/comment)
//   from opted-in workspace channels B, C via JobStore with jitter and channel rate-lock safety.

const crypto = require('node:crypto');
const { createJobStore } = require('./job-store');
const { POST_RULE_COLUMNS } = require('./db');
const { maybeSent } = require('./delivery-errors');
const { rollbackIfActive } = require('./sqlite-transactions');
const { normalizePlatformName } = require('./channels/registry');
const { VERIFY_DELIVERY_PREFIX, needsDeliveryVerification } = require('./scheduler');

const PLUGS_AUTOMATIONS_MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS plug_rules (
  id TEXT PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  plug_type TEXT NOT NULL CHECK (plug_type IN ('auto_plug', 'auto_repost', 'post_plug')),
  source_connection_id INTEGER REFERENCES social_connections(id) ON DELETE CASCADE,
  platform TEXT NOT NULL DEFAULT '',
  channel_key TEXT NOT NULL DEFAULT '',
  action_type TEXT NOT NULL DEFAULT 'reply' CHECK (action_type IN ('reply', 'repost', 'like', 'comment')),
  boost_actions_json TEXT NOT NULL DEFAULT '[]',
  trigger_mode TEXT NOT NULL DEFAULT 'threshold_or_delay'
    CHECK (trigger_mode IN ('likes_threshold', 'reposts_threshold', 'delay_minutes', 'threshold_or_delay', 'on_publish')),
  min_likes INTEGER NOT NULL DEFAULT 0 CHECK (min_likes >= 0),
  min_reposts INTEGER NOT NULL DEFAULT 0 CHECK (min_reposts >= 0),
  delay_minutes INTEGER NOT NULL DEFAULT 0 CHECK (delay_minutes BETWEEN 0 AND 1440),
  window_hours INTEGER NOT NULL DEFAULT 18 CHECK (window_hours BETWEEN 1 AND 168),
  reply_text TEXT NOT NULL DEFAULT '',
  reply_variants_json TEXT NOT NULL DEFAULT '[]',
  target_connection_ids_json TEXT NOT NULL DEFAULT '[]',
  stagger_min_seconds INTEGER NOT NULL DEFAULT 60 CHECK (stagger_min_seconds BETWEEN 5 AND 86400),
  stagger_max_seconds INTEGER NOT NULL DEFAULT 300 CHECK (stagger_max_seconds BETWEEN 5 AND 86400),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_plug_rules_ws ON plug_rules(workspace_id, enabled, plug_type);
CREATE INDEX IF NOT EXISTS idx_plug_rules_source ON plug_rules(source_connection_id, enabled);

CREATE TABLE IF NOT EXISTS plug_executions (
  id TEXT PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  rule_id TEXT NOT NULL REFERENCES plug_rules(id) ON DELETE CASCADE,
  post_id INTEGER REFERENCES posts(id) ON DELETE SET NULL,
  external_post_id TEXT NOT NULL DEFAULT '',
  post_ref TEXT NOT NULL,
  actor_connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
  actor_key TEXT NOT NULL DEFAULT 'source',
  action_type TEXT NOT NULL CHECK (action_type IN ('reply', 'repost', 'like', 'comment')),
  trigger_reason TEXT NOT NULL DEFAULT '',
  metrics_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'executed', 'skipped', 'failed', 'verify_hold')),
  job_id INTEGER,
  idempotency_key TEXT NOT NULL UNIQUE,
  provider_action_id TEXT NOT NULL DEFAULT '',
  scheduled_for_utc TEXT,
  executed_at_utc TEXT,
  error TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (rule_id, post_ref, actor_key, action_type)
);
CREATE INDEX IF NOT EXISTS idx_plug_exec_ws ON plug_executions(workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_plug_exec_rule ON plug_executions(rule_id, status);
CREATE INDEX IF NOT EXISTS idx_plug_exec_post ON plug_executions(post_id, status);
CREATE INDEX IF NOT EXISTS idx_plug_exec_ext ON plug_executions(rule_id, external_post_id) WHERE external_post_id != '';

CREATE TABLE IF NOT EXISTS automations (
  id TEXT PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'Instagram' CHECK (platform IN ('Instagram', 'Facebook Page')),
  connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
  channel_key TEXT NOT NULL DEFAULT '',
  target_post_id TEXT NOT NULL DEFAULT '',
  match_type TEXT NOT NULL DEFAULT 'keyword_contains'
    CHECK (match_type IN ('keyword_contains', 'keyword_exact', 'regex', 'any_comment')),
  keywords_json TEXT NOT NULL DEFAULT '[]',
  regex_pattern TEXT NOT NULL DEFAULT '',
  case_sensitive INTEGER NOT NULL DEFAULT 0 CHECK (case_sensitive IN (0, 1)),
  public_reply_templates_json TEXT NOT NULL DEFAULT '[]',
  dm_templates_json TEXT NOT NULL DEFAULT '[]',
  send_public_reply INTEGER NOT NULL DEFAULT 1 CHECK (send_public_reply IN (0, 1)),
  send_dm INTEGER NOT NULL DEFAULT 1 CHECK (send_dm IN (0, 1)),
  pacing_seconds INTEGER NOT NULL DEFAULT 5 CHECK (pacing_seconds BETWEEN 5 AND 300),
  opt_out_keywords_json TEXT NOT NULL DEFAULT '["STOP","UNSUBSCRIBE","OPT OUT"]',
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_automations_ws ON automations(workspace_id, enabled, platform);
CREATE INDEX IF NOT EXISTS idx_automations_channel ON automations(channel_key, enabled);

CREATE TABLE IF NOT EXISTS automation_runs (
  id TEXT PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  automation_id TEXT REFERENCES automations(id) ON DELETE CASCADE,
  platform TEXT NOT NULL DEFAULT '',
  channel_key TEXT NOT NULL DEFAULT '',
  external_post_id TEXT NOT NULL DEFAULT '',
  external_comment_id TEXT NOT NULL DEFAULT '',
  sender_id_hash TEXT NOT NULL DEFAULT '',
  sender_handle_redacted TEXT NOT NULL DEFAULT '',
  comment_excerpt_redacted TEXT NOT NULL DEFAULT '',
  matched_rule_detail TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL
    CHECK (status IN (
      'queued', 'sent', 'replied_only', 'skipped_opt_out', 'opt_out_recorded',
      'skipped_duplicate', 'skipped_no_match', 'failed', 'verify_hold'
    )),
  public_reply_status TEXT NOT NULL DEFAULT 'none'
    CHECK (public_reply_status IN ('none', 'queued', 'sent', 'failed', 'skipped')),
  dm_status TEXT NOT NULL DEFAULT 'none'
    CHECK (dm_status IN ('none', 'queued', 'sent', 'failed', 'skipped_opt_out', 'skipped')),
  job_id INTEGER,
  scheduled_for_utc TEXT,
  executed_at_utc TEXT,
  provider_reply_id TEXT NOT NULL DEFAULT '',
  provider_dm_id TEXT NOT NULL DEFAULT '',
  error_redacted TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_automation_runs_auto ON automation_runs(automation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_automation_runs_ws ON automation_runs(workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_automation_runs_comment ON automation_runs(automation_id, external_comment_id);

CREATE TABLE IF NOT EXISTS automation_opt_outs (
  id TEXT PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  platform TEXT NOT NULL DEFAULT 'all',
  sender_key TEXT NOT NULL,
  sender_handle_key TEXT NOT NULL DEFAULT '',
  sender_label_redacted TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT 'user_stop',
  source_message_redacted TEXT NOT NULL DEFAULT '',
  opted_out_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (workspace_id, platform, sender_key)
);
CREATE INDEX IF NOT EXISTS idx_automation_opt_outs_lookup
  ON automation_opt_outs(workspace_id, sender_key, platform);
CREATE INDEX IF NOT EXISTS idx_automation_opt_outs_handle
  ON automation_opt_outs(workspace_id, sender_handle_key, platform) WHERE sender_handle_key != '';
`;

const PLUG_TYPES = Object.freeze(['auto_plug', 'auto_repost', 'post_plug']);
const PLUG_ACTION_TYPES = Object.freeze(['reply', 'repost', 'like', 'comment']);
const POST_PLUG_BOOST_ACTIONS = Object.freeze(['like', 'repost', 'comment']);
const PLUG_TRIGGER_MODES = Object.freeze([
  'likes_threshold',
  'reposts_threshold',
  'delay_minutes',
  'threshold_or_delay',
  'on_publish',
]);
const PLUG_EXECUTION_STATUSES = Object.freeze([
  'scheduled',
  'executed',
  'skipped',
  'failed',
  'verify_hold',
]);

const MAX_PLUG_RULES_PER_WORKSPACE = 100;
const MAX_TARGET_CONNECTIONS = 25;
const MAX_REPLY_VARIANTS = 10;
const MAX_REPLY_LENGTH = 2000;
const DEFAULT_WINDOW_HOURS = 18;
const DEFAULT_STAGGER_MIN_SECONDS = 60;
const DEFAULT_STAGGER_MAX_SECONDS = 300;
const DEFAULT_CHANNEL_PACING_MS = 5000;
const PLUG_JOB_TYPE = 'plug_execute';
const POST_PLUG_JOB_TYPE = 'post_plug_boost';

const BAD_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/;
const SECRET_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /\b(?:EAA|IGQ|IGA)[A-Za-z0-9_-]{12,}/g,
  /\b(?:omni_live_|omni_oauth_|whsec_|sk_live_|sk_test_)[A-Za-z0-9_-]{8,}/g,
];

function ensurePlugsAutomationsSchema(db) {
  if (!db || typeof db.exec !== 'function') {
    throw new TypeError('ensurePlugsAutomationsSchema requires an open SQLite database instance.');
  }
  db.exec(PLUGS_AUTOMATIONS_MIGRATION_SQL);
  const existing = new Set(db.prepare('PRAGMA table_info(automations)').all().map((col) => col.name));
  for (const [name, def] of POST_RULE_COLUMNS) {
    if (!existing.has(name)) db.exec(`ALTER TABLE automations ADD COLUMN ${name} ${def}`);
  }
}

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

function redactPlugError(text, extraSecrets = []) {
  let out = String(text ?? '').replace(BAD_CHARS_RE, ' ');
  for (const re of SECRET_PATTERNS) {
    out = out.replace(re, '[redacted]');
  }
  const ordered = [...new Set(extraSecrets.filter((s) => typeof s === 'string' && s.length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const s of ordered) {
    if (out.includes(s)) out = out.split(s).join('[redacted]');
  }
  return out.trim().slice(0, 1000);
}

function normalizeChannelKey(raw, fallbackPlatform = '', fallbackConnId = null) {
  if (typeof raw === 'string' && raw.trim()) {
    const clean = raw.trim().slice(0, 200);
    if (BAD_CHARS_RE.test(clean)) throw new Error('channel_key contains invalid control characters.');
    return clean;
  }
  if (fallbackPlatform && fallbackConnId) {
    return `${fallbackPlatform}:conn:${fallbackConnId}`;
  }
  if (fallbackPlatform) return fallbackPlatform;
  if (fallbackConnId) return `conn:${fallbackConnId}`;
  return '';
}

function buildPostRef(post) {
  if (!post || typeof post !== 'object') {
    throw new Error('post object is required.');
  }
  const postId = Number.isInteger(post.id) && post.id > 0
    ? post.id
    : (Number.isInteger(post.post_id) && post.post_id > 0 ? post.post_id : null);
  const extId = typeof post.external_post_id === 'string' && post.external_post_id.trim()
    ? post.external_post_id.trim().slice(0, 200)
    : (typeof post.release_id === 'string' && post.release_id.trim()
      ? post.release_id.trim().slice(0, 200)
      : '');
  if (!postId && !extId) {
    throw new Error('post must include a positive integer id or non-empty external_post_id.');
  }
  return {
    postId,
    externalPostId: extId,
    postRef: postId ? `post:${postId}` : `ext:${extId}`,
  };
}

function cleanReplyVariants(rawVariants, primaryText = '') {
  const out = [];
  if (rawVariants !== undefined && rawVariants !== null) {
    if (!Array.isArray(rawVariants) || rawVariants.length > MAX_REPLY_VARIANTS) {
      throw new Error(`reply_variants must be an array of at most ${MAX_REPLY_VARIANTS} strings.`);
    }
    for (const item of rawVariants) {
      if (typeof item !== 'string') throw new Error('Each reply variant must be a string.');
      const t = item.trim();
      if (!t) continue;
      if (t.length > MAX_REPLY_LENGTH || BAD_CHARS_RE.test(t)) {
        throw new Error(`Each reply variant must be <= ${MAX_REPLY_LENGTH} characters with no control characters.`);
      }
      if (!out.includes(t)) out.push(t);
    }
  }
  if (primaryText && !out.includes(primaryText)) {
    out.unshift(primaryText);
  }
  return out.slice(0, MAX_REPLY_VARIANTS);
}

function cleanTargetConnectionIds(rawIds, workspaceId, sourceConnectionId, db) {
  if (rawIds === undefined || rawIds === null) return [];
  if (!Array.isArray(rawIds) || rawIds.length > MAX_TARGET_CONNECTIONS) {
    throw new Error(`target_connection_ids must be an array of at most ${MAX_TARGET_CONNECTIONS} connection IDs.`);
  }
  const clean = [];
  for (const v of rawIds) {
    const id = typeof v === 'number' && Number.isInteger(v)
      ? v
      : (typeof v === 'string' && /^\d+$/.test(v.trim()) ? Number(v.trim()) : null);
    if (!id || id < 1) {
      throw new Error('Every target_connection_id must be a positive integer.');
    }
    if (sourceConnectionId && id === sourceConnectionId) {
      throw new Error('target_connection_ids cannot include source_connection_id (a channel cannot cross-boost itself).');
    }
    if (!clean.includes(id)) clean.push(id);
  }
  if (db && clean.length > 0) {
    const placeholders = clean.map(() => '?').join(',');
    const found = db.prepare(
      `SELECT id FROM social_connections WHERE workspace_id = ? AND id IN (${placeholders})`
    ).all(workspaceId, ...clean);
    const foundSet = new Set(found.map((r) => r.id));
    for (const id of clean) {
      if (!foundSet.has(id)) {
        throw new Error(`Target connection ${id} was not found in workspace ${workspaceId}.`);
      }
    }
  }
  return clean;
}

function cleanBoostActions(rawActions, primaryAction, plugType) {
  if (plugType !== 'post_plug') return [];
  if (rawActions === undefined || rawActions === null) {
    return POST_PLUG_BOOST_ACTIONS.includes(primaryAction) ? [primaryAction] : ['repost'];
  }
  if (!Array.isArray(rawActions) || rawActions.length === 0 || rawActions.length > POST_PLUG_BOOST_ACTIONS.length) {
    throw new Error(`boost_actions must be a non-empty subset of: ${POST_PLUG_BOOST_ACTIONS.join(', ')}`);
  }
  const clean = [];
  for (const a of rawActions) {
    const s = typeof a === 'string' ? a.trim().toLowerCase() : '';
    if (!POST_PLUG_BOOST_ACTIONS.includes(s)) {
      throw new Error(`Unsupported boost action "${a}". Allowed: ${POST_PLUG_BOOST_ACTIONS.join(', ')}`);
    }
    if (!clean.includes(s)) clean.push(s);
  }
  return clean;
}

function hydratePlugRule(row) {
  if (!row) return null;
  const replyVariants = safeJsonParse(row.reply_variants_json, []);
  const targetConnectionIds = safeJsonParse(row.target_connection_ids_json, []);
  const boostActions = safeJsonParse(row.boost_actions_json, []);
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    user_id: row.user_id ?? null,
    name: row.name,
    plug_type: row.plug_type,
    source_connection_id: row.source_connection_id ?? null,
    platform: row.platform || '',
    channel_key: row.channel_key || '',
    action_type: row.action_type,
    boost_actions: Array.isArray(boostActions) && boostActions.length
      ? boostActions
      : (row.plug_type === 'post_plug' ? [row.action_type] : []),
    trigger_mode: row.trigger_mode,
    min_likes: Number(row.min_likes || 0),
    min_reposts: Number(row.min_reposts || 0),
    delay_minutes: Number(row.delay_minutes || 0),
    window_hours: Number(row.window_hours || DEFAULT_WINDOW_HOURS),
    reply_text: row.reply_text || '',
    reply_variants: Array.isArray(replyVariants) ? replyVariants : [],
    target_connection_ids: Array.isArray(targetConnectionIds) ? targetConnectionIds : [],
    stagger_min_seconds: Number(row.stagger_min_seconds || DEFAULT_STAGGER_MIN_SECONDS),
    stagger_max_seconds: Number(row.stagger_max_seconds || DEFAULT_STAGGER_MAX_SECONDS),
    enabled: Boolean(row.enabled),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function hydratePlugExecution(row) {
  if (!row) return null;
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    rule_id: row.rule_id,
    post_id: row.post_id ?? null,
    external_post_id: row.external_post_id || '',
    post_ref: row.post_ref,
    actor_connection_id: row.actor_connection_id ?? null,
    actor_key: row.actor_key,
    action_type: row.action_type,
    trigger_reason: row.trigger_reason || '',
    metrics: safeJsonParse(row.metrics_json, {}),
    status: row.status,
    job_id: row.job_id ?? null,
    idempotency_key: row.idempotency_key,
    provider_action_id: row.provider_action_id || '',
    scheduled_for_utc: row.scheduled_for_utc ?? null,
    executed_at_utc: row.executed_at_utc ?? null,
    error: row.error || '',
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function pickVariant(variants, fallbackText = '', randomFn = null) {
  const list = Array.isArray(variants) && variants.length
    ? variants.filter((x) => typeof x === 'string' && x.trim())
    : [];
  if (!list.length) return String(fallbackText || '').trim();
  if (list.length === 1) return list[0];
  let idx;
  if (typeof randomFn === 'function') {
    const r = Number(randomFn());
    idx = Number.isFinite(r) ? Math.min(list.length - 1, Math.max(0, Math.floor(r * list.length))) : 0;
  } else {
    idx = crypto.randomInt(0, list.length);
  }
  return list[idx];
}

function randomIntInclusive(min, max, randomFn = null) {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  if (lo >= hi) return lo;
  if (typeof randomFn === 'function') {
    const r = Number(randomFn());
    const clamped = Number.isFinite(r) ? Math.min(0.999999999, Math.max(0, r)) : 0;
    return lo + Math.floor(clamped * (hi - lo + 1));
  }
  return crypto.randomInt(lo, hi + 1);
}

// ---- CRUD for plug_rules ----

function createPlugRule(db, input = {}) {
  const workspaceId = Number(input.workspaceId ?? input.workspace_id);
  if (!Number.isInteger(workspaceId) || workspaceId < 1) {
    throw new Error('workspace_id must be a positive integer.');
  }
  const userId = input.userId ?? input.user_id ?? null;
  const cleanName = typeof input.name === 'string' ? input.name.trim() : '';
  if (!cleanName || cleanName.length > 120 || BAD_CHARS_RE.test(cleanName)) {
    throw new Error('Plug rule name must be 1-120 visible characters.');
  }

  const plugType = typeof (input.plugType ?? input.plug_type) === 'string'
    ? String(input.plugType ?? input.plug_type).trim().toLowerCase()
    : 'auto_plug';
  if (!PLUG_TYPES.includes(plugType)) {
    throw new Error(`plug_type must be one of: ${PLUG_TYPES.join(', ')}`);
  }

  let sourceConnectionId = input.sourceConnectionId ?? input.source_connection_id ?? null;
  if (sourceConnectionId !== null && sourceConnectionId !== undefined && sourceConnectionId !== '') {
    const parsedConn = Number(sourceConnectionId);
    if (!Number.isInteger(parsedConn) || parsedConn < 1) {
      throw new Error('source_connection_id must be a positive integer.');
    }
    const connRow = db.prepare(
      'SELECT id, platform, handle FROM social_connections WHERE id = ? AND workspace_id = ?'
    ).get(parsedConn, workspaceId);
    if (!connRow) {
      throw new Error(`Source connection ${parsedConn} was not found in workspace ${workspaceId}.`);
    }
    sourceConnectionId = connRow.id;
    if (!input.platform) input = { ...input, platform: connRow.platform };
  } else {
    sourceConnectionId = null;
  }

  let platform = '';
  if (input.platform !== undefined && input.platform !== null && String(input.platform).trim() !== '') {
    const norm = normalizePlatformName(String(input.platform).trim());
    if (!norm) throw new Error(`Unsupported platform "${input.platform}".`);
    platform = norm;
  }

  const defaultAction = plugType === 'auto_repost'
    ? 'repost'
    : (plugType === 'post_plug' ? 'repost' : 'reply');
  const actionType = typeof (input.actionType ?? input.action_type) === 'string'
    ? String(input.actionType ?? input.action_type).trim().toLowerCase()
    : defaultAction;
  if (!PLUG_ACTION_TYPES.includes(actionType)) {
    throw new Error(`action_type must be one of: ${PLUG_ACTION_TYPES.join(', ')}`);
  }
  if (plugType === 'auto_repost' && actionType !== 'repost') {
    throw new Error('auto_repost rules must use action_type "repost".');
  }
  if (plugType === 'auto_plug' && !['reply', 'comment'].includes(actionType)) {
    throw new Error('auto_plug rules must use action_type "reply" or "comment".');
  }
  if (plugType === 'post_plug' && !POST_PLUG_BOOST_ACTIONS.includes(actionType)) {
    throw new Error(`post_plug rules must use action_type in: ${POST_PLUG_BOOST_ACTIONS.join(', ')}`);
  }

  const boostActions = cleanBoostActions(input.boostActions ?? input.boost_actions, actionType, plugType);

  const defaultTrigger = plugType === 'post_plug' ? 'on_publish' : 'threshold_or_delay';
  const triggerMode = typeof (input.triggerMode ?? input.trigger_mode) === 'string'
    ? String(input.triggerMode ?? input.trigger_mode).trim().toLowerCase()
    : defaultTrigger;
  if (!PLUG_TRIGGER_MODES.includes(triggerMode)) {
    throw new Error(`trigger_mode must be one of: ${PLUG_TRIGGER_MODES.join(', ')}`);
  }

  const minLikes = Number(input.minLikes ?? input.min_likes ?? 0);
  if (!Number.isInteger(minLikes) || minLikes < 0 || minLikes > 100000000) {
    throw new Error('min_likes must be a non-negative integer.');
  }
  const minReposts = Number(input.minReposts ?? input.min_reposts ?? 0);
  if (!Number.isInteger(minReposts) || minReposts < 0 || minReposts > 100000000) {
    throw new Error('min_reposts must be a non-negative integer.');
  }
  const delayMinutes = Number(input.delayMinutes ?? input.delay_minutes ?? 0);
  if (!Number.isInteger(delayMinutes) || delayMinutes < 0 || delayMinutes > 1440) {
    throw new Error('delay_minutes must be an integer between 0 and 1440.');
  }
  const windowHours = Number(input.windowHours ?? input.window_hours ?? DEFAULT_WINDOW_HOURS);
  if (!Number.isInteger(windowHours) || windowHours < 1 || windowHours > 168) {
    throw new Error('window_hours must be an integer between 1 and 168.');
  }

  const rawReply = input.replyText ?? input.reply_text ?? '';
  if (typeof rawReply !== 'string' || rawReply.length > MAX_REPLY_LENGTH || BAD_CHARS_RE.test(rawReply)) {
    throw new Error(`reply_text must be a string <= ${MAX_REPLY_LENGTH} chars with no control characters.`);
  }
  const replyText = rawReply.trim();
  const replyVariants = cleanReplyVariants(input.replyVariants ?? input.reply_variants, replyText);

  const needsText = plugType === 'auto_plug'
    || (plugType === 'post_plug' && boostActions.includes('comment'));
  if (needsText && !replyText && replyVariants.length === 0) {
    throw new Error('reply_text (or reply_variants) is required for auto_plug and comment boost rules.');
  }

  const targetConnectionIds = cleanTargetConnectionIds(
    input.targetConnectionIds ?? input.target_connection_ids,
    workspaceId,
    sourceConnectionId,
    db
  );
  if (plugType === 'post_plug' && targetConnectionIds.length === 0) {
    throw new Error('post_plug rules require at least one opted-in target_connection_ids entry.');
  }

  const staggerMin = Number(input.staggerMinSeconds ?? input.stagger_min_seconds ?? DEFAULT_STAGGER_MIN_SECONDS);
  const staggerMax = Number(input.staggerMaxSeconds ?? input.stagger_max_seconds ?? DEFAULT_STAGGER_MAX_SECONDS);
  if (!Number.isInteger(staggerMin) || staggerMin < 5 || staggerMin > 86400) {
    throw new Error('stagger_min_seconds must be an integer between 5 and 86400.');
  }
  if (!Number.isInteger(staggerMax) || staggerMax < 5 || staggerMax > 86400 || staggerMax < staggerMin) {
    throw new Error('stagger_max_seconds must be >= stagger_min_seconds and <= 86400.');
  }

  const enabled = input.enabled === undefined ? true : Boolean(input.enabled);
  const channelKey = normalizeChannelKey(input.channelKey ?? input.channel_key, platform, sourceConnectionId);

  const count = db.prepare('SELECT COUNT(*) AS n FROM plug_rules WHERE workspace_id = ?').get(workspaceId).n;
  if (count >= MAX_PLUG_RULES_PER_WORKSPACE) {
    throw new Error(`Maximum of ${MAX_PLUG_RULES_PER_WORKSPACE} plug rules reached for this workspace.`);
  }

  const id = makeId('plug');
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO plug_rules (
       id, workspace_id, user_id, name, plug_type, source_connection_id, platform, channel_key,
       action_type, boost_actions_json, trigger_mode, min_likes, min_reposts, delay_minutes,
       window_hours, reply_text, reply_variants_json, target_connection_ids_json,
       stagger_min_seconds, stagger_max_seconds, enabled, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    workspaceId,
    Number.isInteger(Number(userId)) && Number(userId) > 0 ? Number(userId) : null,
    cleanName,
    plugType,
    sourceConnectionId,
    platform,
    channelKey,
    actionType,
    JSON.stringify(boostActions),
    triggerMode,
    minLikes,
    minReposts,
    delayMinutes,
    windowHours,
    replyText || replyVariants[0] || '',
    JSON.stringify(replyVariants),
    JSON.stringify(targetConnectionIds),
    staggerMin,
    staggerMax,
    enabled ? 1 : 0,
    nowIso,
    nowIso
  );

  return hydratePlugRule(db.prepare('SELECT * FROM plug_rules WHERE id = ?').get(id));
}

function getPlugRule(db, id) {
  if (typeof id !== 'string' || !id.trim()) return null;
  const row = db.prepare('SELECT * FROM plug_rules WHERE id = ?').get(id.trim());
  return hydratePlugRule(row);
}

function listPlugRules(db, workspaceId, filters = {}) {
  const where = ['workspace_id = ?'];
  const params = [Number(workspaceId)];
  if (filters.plugType || filters.plug_type) {
    const pt = String(filters.plugType ?? filters.plug_type).trim().toLowerCase();
    if (PLUG_TYPES.includes(pt)) {
      where.push('plug_type = ?');
      params.push(pt);
    }
  }
  if (filters.enabled !== undefined && filters.enabled !== null && filters.enabled !== '') {
    const flag = filters.enabled === true || filters.enabled === '1' || filters.enabled === 'true' ? 1 : 0;
    where.push('enabled = ?');
    params.push(flag);
  }
  if (filters.platform) {
    const norm = normalizePlatformName(String(filters.platform));
    if (norm) {
      where.push('platform = ?');
      params.push(norm);
    }
  }
  if (filters.sourceConnectionId || filters.source_connection_id) {
    const cid = Number(filters.sourceConnectionId ?? filters.source_connection_id);
    if (Number.isInteger(cid) && cid > 0) {
      where.push('source_connection_id = ?');
      params.push(cid);
    }
  }
  const rows = db.prepare(
    `SELECT * FROM plug_rules WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id DESC`
  ).all(...params);
  return rows.map(hydratePlugRule);
}

function updatePlugRule(db, id, patch = {}) {
  const existingRow = db.prepare('SELECT * FROM plug_rules WHERE id = ?').get(id);
  if (!existingRow) return null;
  const existing = hydratePlugRule(existingRow);

  const updates = [];
  const params = [];

  if (Object.hasOwn(patch, 'name')) {
    const n = typeof patch.name === 'string' ? patch.name.trim() : '';
    if (!n || n.length > 120 || BAD_CHARS_RE.test(n)) {
      throw new Error('Plug rule name must be 1-120 visible characters.');
    }
    updates.push('name = ?');
    params.push(n);
  }

  if (Object.hasOwn(patch, 'trigger_mode') || Object.hasOwn(patch, 'triggerMode')) {
    const tm = String(patch.trigger_mode ?? patch.triggerMode ?? '').trim().toLowerCase();
    if (!PLUG_TRIGGER_MODES.includes(tm)) {
      throw new Error(`trigger_mode must be one of: ${PLUG_TRIGGER_MODES.join(', ')}`);
    }
    updates.push('trigger_mode = ?');
    params.push(tm);
  }

  if (Object.hasOwn(patch, 'min_likes') || Object.hasOwn(patch, 'minLikes')) {
    const v = Number(patch.min_likes ?? patch.minLikes);
    if (!Number.isInteger(v) || v < 0 || v > 100000000) throw new Error('min_likes must be a non-negative integer.');
    updates.push('min_likes = ?');
    params.push(v);
  }

  if (Object.hasOwn(patch, 'min_reposts') || Object.hasOwn(patch, 'minReposts')) {
    const v = Number(patch.min_reposts ?? patch.minReposts);
    if (!Number.isInteger(v) || v < 0 || v > 100000000) throw new Error('min_reposts must be a non-negative integer.');
    updates.push('min_reposts = ?');
    params.push(v);
  }

  if (Object.hasOwn(patch, 'delay_minutes') || Object.hasOwn(patch, 'delayMinutes')) {
    const v = Number(patch.delay_minutes ?? patch.delayMinutes);
    if (!Number.isInteger(v) || v < 0 || v > 1440) throw new Error('delay_minutes must be between 0 and 1440.');
    updates.push('delay_minutes = ?');
    params.push(v);
  }

  if (Object.hasOwn(patch, 'window_hours') || Object.hasOwn(patch, 'windowHours')) {
    const v = Number(patch.window_hours ?? patch.windowHours);
    if (!Number.isInteger(v) || v < 1 || v > 168) throw new Error('window_hours must be between 1 and 168.');
    updates.push('window_hours = ?');
    params.push(v);
  }

  if (Object.hasOwn(patch, 'reply_text') || Object.hasOwn(patch, 'replyText')
      || Object.hasOwn(patch, 'reply_variants') || Object.hasOwn(patch, 'replyVariants')) {
    const rawReply = Object.hasOwn(patch, 'reply_text') || Object.hasOwn(patch, 'replyText')
      ? String(patch.reply_text ?? patch.replyText ?? '')
      : existing.reply_text;
    if (rawReply.length > MAX_REPLY_LENGTH || BAD_CHARS_RE.test(rawReply)) {
      throw new Error(`reply_text must be <= ${MAX_REPLY_LENGTH} chars with no control characters.`);
    }
    const cleanReply = rawReply.trim();
    const rawVars = Object.hasOwn(patch, 'reply_variants') || Object.hasOwn(patch, 'replyVariants')
      ? (patch.reply_variants ?? patch.replyVariants)
      : existing.reply_variants;
    const cleanVars = cleanReplyVariants(rawVars, cleanReply);
    if (existing.plug_type === 'auto_plug' && !cleanReply && cleanVars.length === 0) {
      throw new Error('auto_plug rules require non-empty reply_text or reply_variants.');
    }
    updates.push('reply_text = ?', 'reply_variants_json = ?');
    params.push(cleanReply || cleanVars[0] || '', JSON.stringify(cleanVars));
  }

  if (Object.hasOwn(patch, 'target_connection_ids') || Object.hasOwn(patch, 'targetConnectionIds')) {
    const cleanTargets = cleanTargetConnectionIds(
      patch.target_connection_ids ?? patch.targetConnectionIds,
      existing.workspace_id,
      existing.source_connection_id,
      db
    );
    if (existing.plug_type === 'post_plug' && cleanTargets.length === 0) {
      throw new Error('post_plug rules require at least one target_connection_ids entry.');
    }
    updates.push('target_connection_ids_json = ?');
    params.push(JSON.stringify(cleanTargets));
  }

  if (Object.hasOwn(patch, 'boost_actions') || Object.hasOwn(patch, 'boostActions')) {
    const cleanActions = cleanBoostActions(
      patch.boost_actions ?? patch.boostActions,
      existing.action_type,
      existing.plug_type
    );
    updates.push('boost_actions_json = ?');
    params.push(JSON.stringify(cleanActions));
  }

  const nextMin = Object.hasOwn(patch, 'stagger_min_seconds') || Object.hasOwn(patch, 'staggerMinSeconds')
    ? Number(patch.stagger_min_seconds ?? patch.staggerMinSeconds)
    : existing.stagger_min_seconds;
  const nextMax = Object.hasOwn(patch, 'stagger_max_seconds') || Object.hasOwn(patch, 'staggerMaxSeconds')
    ? Number(patch.stagger_max_seconds ?? patch.staggerMaxSeconds)
    : existing.stagger_max_seconds;
  if (Object.hasOwn(patch, 'stagger_min_seconds') || Object.hasOwn(patch, 'staggerMinSeconds')
      || Object.hasOwn(patch, 'stagger_max_seconds') || Object.hasOwn(patch, 'staggerMaxSeconds')) {
    if (!Number.isInteger(nextMin) || nextMin < 5 || nextMin > 86400
        || !Number.isInteger(nextMax) || nextMax < nextMin || nextMax > 86400) {
      throw new Error('stagger_min_seconds (5..86400) must be <= stagger_max_seconds (5..86400).');
    }
    updates.push('stagger_min_seconds = ?', 'stagger_max_seconds = ?');
    params.push(nextMin, nextMax);
  }

  if (Object.hasOwn(patch, 'enabled')) {
    if (typeof patch.enabled !== 'boolean') throw new Error('enabled must be a boolean.');
    updates.push('enabled = ?');
    params.push(patch.enabled ? 1 : 0);
  }

  if (!updates.length) {
    throw new Error('Provide at least one field to update.');
  }

  updates.push('updated_at = ?');
  params.push(new Date().toISOString());
  db.prepare(`UPDATE plug_rules SET ${updates.join(', ')} WHERE id = ?`).run(...params, existing.id);
  return hydratePlugRule(db.prepare('SELECT * FROM plug_rules WHERE id = ?').get(existing.id));
}

function deletePlugRule(db, id) {
  const res = db.prepare('DELETE FROM plug_rules WHERE id = ?').run(id);
  return res.changes > 0;
}

function listPlugExecutions(db, workspaceId, filters = {}) {
  const where = ['workspace_id = ?'];
  const params = [Number(workspaceId)];
  if (filters.ruleId || filters.rule_id) {
    where.push('rule_id = ?');
    params.push(String(filters.ruleId ?? filters.rule_id).trim());
  }
  if (filters.postId || filters.post_id) {
    const pid = Number(filters.postId ?? filters.post_id);
    if (Number.isInteger(pid) && pid > 0) {
      where.push('post_id = ?');
      params.push(pid);
    }
  }
  if (filters.status && PLUG_EXECUTION_STATUSES.includes(String(filters.status))) {
    where.push('status = ?');
    params.push(String(filters.status));
  }
  const limit = Math.min(200, Math.max(1, Number(filters.limit) || 50));
  const offset = Math.max(0, Number(filters.offset) || 0);
  const total = db.prepare(`SELECT COUNT(*) AS n FROM plug_executions WHERE ${where.join(' AND ')}`).get(...params).n;
  const rows = db.prepare(
    `SELECT * FROM plug_executions WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`
  ).all(...params, limit, offset);
  return { executions: rows.map(hydratePlugExecution), total, limit, offset };
}

// ---- PZ-053: @Plug Condition Evaluation & Idempotent Scheduling ----

function evaluatePlugCondition(rule, metrics = {}, postContext = {}, nowDate = new Date()) {
  const nowMs = nowDate instanceof Date ? nowDate.getTime() : Date.parse(nowDate);
  const likes = Number.isFinite(Number(metrics.likes)) ? Number(metrics.likes) : 0;
  const reposts = Number.isFinite(Number(metrics.reposts ?? metrics.shares ?? metrics.retweets))
    ? Number(metrics.reposts ?? metrics.shares ?? metrics.retweets)
    : 0;

  let elapsedMinutes = null;
  if (metrics.elapsed_minutes !== undefined && metrics.elapsed_minutes !== null && Number.isFinite(Number(metrics.elapsed_minutes))) {
    elapsedMinutes = Number(metrics.elapsed_minutes);
  } else {
    const publishedAt = postContext.published_at || postContext.publishedAt || metrics.published_at;
    if (publishedAt) {
      const pubMs = Date.parse(publishedAt);
      if (Number.isFinite(pubMs)) {
        elapsedMinutes = (nowMs - pubMs) / 60000;
      }
    }
  }

  const metricsSnapshot = {
    likes,
    reposts,
    elapsed_minutes: elapsedMinutes === null ? null : Math.round(elapsedMinutes * 100) / 100,
  };

  if (!postContext.ignoreWindow && elapsedMinutes !== null && elapsedMinutes > (rule.window_hours || DEFAULT_WINDOW_HOURS) * 60) {
    return { triggered: false, reason: 'window_expired', metricsSnapshot };
  }

  const minLikes = Number(rule.min_likes || 0);
  const minReposts = Number(rule.min_reposts || 0);
  const delayMinutes = Number(rule.delay_minutes || 0);

  if (rule.trigger_mode === 'on_publish') {
    return { triggered: true, reason: 'on_publish', metricsSnapshot };
  }
  if (rule.trigger_mode === 'likes_threshold') {
    if (likes >= minLikes) return { triggered: true, reason: `likes>=${minLikes}`, metricsSnapshot };
    return { triggered: false, reason: `likes_below_threshold (${likes}/${minLikes})`, metricsSnapshot };
  }
  if (rule.trigger_mode === 'reposts_threshold') {
    if (reposts >= minReposts) return { triggered: true, reason: `reposts>=${minReposts}`, metricsSnapshot };
    return { triggered: false, reason: `reposts_below_threshold (${reposts}/${minReposts})`, metricsSnapshot };
  }
  if (rule.trigger_mode === 'delay_minutes') {
    if (elapsedMinutes !== null && elapsedMinutes >= delayMinutes) {
      return { triggered: true, reason: `delay_minutes>=${delayMinutes}`, metricsSnapshot };
    }
    return { triggered: false, reason: 'delay_not_elapsed', metricsSnapshot };
  }

  // Default: threshold_or_delay (fires if ANY configured condition is met)
  const hasAnyGate = minLikes > 0 || minReposts > 0 || delayMinutes > 0;
  if (!hasAnyGate) {
    return { triggered: true, reason: 'immediate', metricsSnapshot };
  }
  if (minLikes > 0 && likes >= minLikes) {
    return { triggered: true, reason: `likes>=${minLikes}`, metricsSnapshot };
  }
  if (minReposts > 0 && reposts >= minReposts) {
    return { triggered: true, reason: `reposts>=${minReposts}`, metricsSnapshot };
  }
  if (delayMinutes > 0 && elapsedMinutes !== null && elapsedMinutes >= delayMinutes) {
    return { triggered: true, reason: `delay_minutes>=${delayMinutes}`, metricsSnapshot };
  }
  return { triggered: false, reason: 'threshold_not_met', metricsSnapshot };
}

function ruleMatchesSourcePost(rule, post, sourceConnectionId = null) {
  if (!rule.enabled) return false;
  if (rule.source_connection_id && sourceConnectionId && rule.source_connection_id !== sourceConnectionId) {
    return false;
  }
  if (rule.source_connection_id && !sourceConnectionId && post.source_connection_id && rule.source_connection_id !== post.source_connection_id) {
    return false;
  }
  if (rule.platform && post.platform) {
    const postPlatform = normalizePlatformName(post.platform) || post.platform;
    if (rule.platform !== postPlatform) return false;
  }
  return true;
}

function isChannelPaused(db, connectionId) {
  if (!connectionId) return false;
  try {
    const row = db.prepare('SELECT paused FROM channel_publishing WHERE connection_id = ?').get(connectionId);
    return Boolean(row && row.paused);
  } catch {
    return false;
  }
}

function getNextSafeChannelSlotMs(db, channelKey, desiredMs, minSpacingMs = DEFAULT_CHANNEL_PACING_MS) {
  let slotMs = desiredMs;
  if (!channelKey) return slotMs;
  try {
    const lock = db.prepare('SELECT lock_until_utc FROM channel_rate_locks WHERE channel_key = ?').get(channelKey);
    if (lock && lock.lock_until_utc) {
      const lockMs = Date.parse(lock.lock_until_utc);
      if (Number.isFinite(lockMs) && lockMs > slotMs) {
        slotMs = lockMs;
      }
    }
    const latest = db.prepare(
      `SELECT MAX(run_at_utc) AS max_run
       FROM workflow_jobs
       WHERE channel_key = ? AND state IN ('pending', 'leased')`
    ).get(channelKey);
    if (latest && latest.max_run) {
      const latestMs = Date.parse(latest.max_run);
      if (Number.isFinite(latestMs) && latestMs + minSpacingMs > slotMs) {
        slotMs = latestMs + minSpacingMs;
      }
    }
  } catch {
    // workflow_jobs / channel_rate_locks unavailable -> fall back to desiredMs
  }
  return slotMs;
}

async function evaluatePlugRulesForPost(db, {
  workspaceId,
  post,
  metrics = null,
  sourceConnectionId = null,
  now = new Date(),
  jobStore = null,
  adapterExecutor = null,
  fetchMetricsImpl = null,
  executeImmediately = false,
  randomFn = null,
} = {}) {
  const wsId = Number(workspaceId);
  if (!Number.isInteger(wsId) || wsId < 1) {
    throw new Error('workspaceId must be a positive integer.');
  }
  const { postId, externalPostId, postRef } = buildPostRef(post);
  const store = jobStore || createJobStore(db);
  const nowDate = now instanceof Date ? now : new Date(now);
  const nowIso = toIsoUtc(nowDate);
  const resolvedSourceConnId = sourceConnectionId ?? post.source_connection_id ?? null;

  const rules = db.prepare(
    `SELECT * FROM plug_rules
     WHERE workspace_id = ? AND enabled = 1 AND plug_type IN ('auto_plug', 'auto_repost')
     ORDER BY created_at ASC, id ASC`
  ).all(wsId).map(hydratePlugRule);

  const evaluations = [];
  const scheduled = [];
  const skipped = [];

  for (const rule of rules) {
    if (!ruleMatchesSourcePost(rule, post, resolvedSourceConnId)) continue;

    const actorConnId = rule.source_connection_id || resolvedSourceConnId || null;
    const actorKey = actorConnId ? `conn:${actorConnId}` : 'source';

    // Deduplication check before fetching metrics or firing
    const existingExec = db.prepare(
      `SELECT * FROM plug_executions
       WHERE rule_id = ? AND actor_key = ? AND action_type = ?
         AND (post_ref = ? OR (? != '' AND external_post_id = ?))
       LIMIT 1`
    ).get(rule.id, actorKey, rule.action_type, postRef, externalPostId, externalPostId);

    if (existingExec) {
      const entry = {
        rule_id: rule.id,
        rule_name: rule.name,
        plug_type: rule.plug_type,
        status: 'skipped_duplicate',
        existing_execution_id: existingExec.id,
        existing_status: existingExec.status,
      };
      evaluations.push(entry);
      skipped.push(entry);
      continue;
    }

    if (actorConnId && isChannelPaused(db, actorConnId)) {
      const entry = {
        rule_id: rule.id,
        rule_name: rule.name,
        plug_type: rule.plug_type,
        status: 'skipped_channel_paused',
      };
      evaluations.push(entry);
      skipped.push(entry);
      continue;
    }

    let liveMetrics = metrics;
    if (!liveMetrics && typeof fetchMetricsImpl === 'function') {
      liveMetrics = await fetchMetricsImpl(post, rule);
    }
    const cond = evaluatePlugCondition(rule, liveMetrics || {}, post, nowDate);
    if (!cond.triggered) {
      const entry = {
        rule_id: rule.id,
        rule_name: rule.name,
        plug_type: rule.plug_type,
        status: 'not_triggered',
        reason: cond.reason,
        metrics: cond.metricsSnapshot,
      };
      evaluations.push(entry);
      skipped.push(entry);
      continue;
    }

    const executionId = makeId('pex');
    const idemKey = `plug_exec:${rule.id}:${postRef}:${actorKey}:${rule.action_type}`;
    const channelKey = normalizeChannelKey(
      rule.channel_key,
      rule.platform || normalizePlatformName(post.platform) || '',
      actorConnId
    );
    const chosenText = rule.plug_type === 'auto_plug'
      ? pickVariant(rule.reply_variants, rule.reply_text, randomFn)
      : '';
    const scheduledMs = getNextSafeChannelSlotMs(db, channelKey, nowDate.getTime(), DEFAULT_CHANNEL_PACING_MS);
    const scheduledIso = new Date(scheduledMs).toISOString();

    let insertedRow = null;
    let duplicated = false;
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(
        `INSERT INTO plug_executions (
           id, workspace_id, rule_id, post_id, external_post_id, post_ref,
           actor_connection_id, actor_key, action_type, trigger_reason, metrics_json,
           status, idempotency_key, scheduled_for_utc, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, ?)`
      ).run(
        executionId,
        wsId,
        rule.id,
        postId,
        externalPostId,
        postRef,
        actorConnId,
        actorKey,
        rule.action_type,
        cond.reason,
        JSON.stringify(cond.metricsSnapshot),
        idemKey,
        scheduledIso,
        nowIso,
        nowIso
      );
      insertedRow = db.prepare('SELECT * FROM plug_executions WHERE id = ?').get(executionId);
      db.exec('COMMIT');
    } catch (err) {
      rollbackIfActive(db);
      if (String(err.message).includes('UNIQUE')) {
        duplicated = true;
      } else {
        throw err;
      }
    }

    if (duplicated || !insertedRow) {
      const entry = {
        rule_id: rule.id,
        rule_name: rule.name,
        plug_type: rule.plug_type,
        status: 'skipped_duplicate',
      };
      evaluations.push(entry);
      skipped.push(entry);
      continue;
    }

    const job = store.enqueue({
      jobType: PLUG_JOB_TYPE,
      workspaceId: wsId,
      userId: rule.user_id,
      channelKey,
      runAtUtc: scheduledIso,
      idempotencyKey: idemKey,
      payload: {
        execution_id: executionId,
        rule_id: rule.id,
        plug_type: rule.plug_type,
        post_id: postId,
        external_post_id: externalPostId,
        post_ref: postRef,
        actor_connection_id: actorConnId,
        platform: rule.platform || normalizePlatformName(post.platform) || '',
        action_type: rule.action_type,
        reply_text: chosenText,
        trigger_reason: cond.reason,
      },
    });

    db.prepare('UPDATE plug_executions SET job_id = ?, updated_at = ? WHERE id = ?')
      .run(job.id, nowIso, executionId);

    const hydratedExec = hydratePlugExecution(
      db.prepare('SELECT * FROM plug_executions WHERE id = ?').get(executionId)
    );
    const resultEntry = {
      rule_id: rule.id,
      rule_name: rule.name,
      plug_type: rule.plug_type,
      status: 'scheduled',
      trigger_reason: cond.reason,
      execution: hydratedExec,
      job_id: job.id,
    };
    evaluations.push(resultEntry);
    scheduled.push(resultEntry);
  }

  let executed = [];
  if (executeImmediately && scheduled.length > 0 && typeof adapterExecutor === 'function') {
    const runOut = await processPlugJobs(db, {
      workerId: `plug-eval-${crypto.randomBytes(4).toString('hex')}`,
      jobStore: store,
      adapterExecutor,
      now: nowDate,
      limit: scheduled.length + 10,
    });
    executed = runOut.processed;
  }

  return {
    ok: true,
    post_ref: postRef,
    evaluated: evaluations.length,
    scheduled_count: scheduled.length,
    skipped_count: skipped.length,
    evaluations,
    scheduled,
    skipped,
    executed,
  };
}

// ---- PZ-054: @PostPlug Cross-Account Boost Staggered Scheduler ----

function schedulePostPlugBoosts(db, {
  workspaceId,
  post,
  sourceConnectionId = null,
  now = new Date(),
  jobStore = null,
  randomFn = null,
} = {}) {
  const wsId = Number(workspaceId);
  if (!Number.isInteger(wsId) || wsId < 1) {
    throw new Error('workspaceId must be a positive integer.');
  }
  const { postId, externalPostId, postRef } = buildPostRef(post);
  const store = jobStore || createJobStore(db);
  const nowDate = now instanceof Date ? now : new Date(now);
  const nowMs = nowDate.getTime();
  const nowIso = toIsoUtc(nowDate);
  const resolvedSourceConnId = sourceConnectionId ?? post.source_connection_id ?? null;

  const rules = db.prepare(
    `SELECT * FROM plug_rules
     WHERE workspace_id = ? AND enabled = 1 AND plug_type = 'post_plug'
     ORDER BY created_at ASC, id ASC`
  ).all(wsId).map(hydratePlugRule);

  const scheduled = [];
  const skipped = [];

  for (const rule of rules) {
    if (!ruleMatchesSourcePost(rule, post, resolvedSourceConnId)) continue;

    const targetIds = (rule.target_connection_ids || []).filter((cid) => cid !== resolvedSourceConnId);
    if (!targetIds.length) continue;

    const placeholders = targetIds.map(() => '?').join(',');
    const connRows = db.prepare(
      `SELECT id, workspace_id, platform, handle, external_account_id, status, COALESCE(disabled, 0) AS disabled
       FROM social_connections
       WHERE workspace_id = ? AND id IN (${placeholders})`
    ).all(wsId, ...targetIds);
    const connById = new Map(connRows.map((c) => [c.id, c]));

    const actions = rule.boost_actions && rule.boost_actions.length
      ? rule.boost_actions
      : [rule.action_type];

    // Maintain a monotonically increasing stagger cursor so opted-in accounts B, C, ...
    // boost naturally over time and NEVER fire simultaneously.
    let cursorMs = nowMs + (rule.delay_minutes || 0) * 60000;
    const minJitterMs = Math.max(5, rule.stagger_min_seconds || DEFAULT_STAGGER_MIN_SECONDS) * 1000;
    const maxJitterMs = Math.max(minJitterMs, (rule.stagger_max_seconds || DEFAULT_STAGGER_MAX_SECONDS) * 1000);

    for (const targetConnId of targetIds) {
      const conn = connById.get(targetConnId);
      if (!conn || conn.status !== 'connected' || Number(conn.disabled) === 1) {
        skipped.push({
          rule_id: rule.id,
          actor_connection_id: targetConnId,
          reason: 'booster_channel_not_connected_or_disabled',
        });
        continue;
      }
      if (isChannelPaused(db, conn.id)) {
        skipped.push({
          rule_id: rule.id,
          actor_connection_id: conn.id,
          reason: 'booster_channel_paused',
        });
        continue;
      }

      const actorKey = `conn:${conn.id}`;
      const channelKey = `${conn.platform}:conn:${conn.id}`;

      for (const action of actions) {
        const existingExec = db.prepare(
          `SELECT id, status FROM plug_executions
           WHERE rule_id = ? AND actor_key = ? AND action_type = ?
             AND (post_ref = ? OR (? != '' AND external_post_id = ?))
           LIMIT 1`
        ).get(rule.id, actorKey, action, postRef, externalPostId, externalPostId);

        if (existingExec) {
          skipped.push({
            rule_id: rule.id,
            actor_connection_id: conn.id,
            action_type: action,
            reason: 'skipped_duplicate',
            existing_execution_id: existingExec.id,
          });
          continue;
        }

        const jitterMs = randomIntInclusive(minJitterMs, maxJitterMs, randomFn);
        const desiredMs = cursorMs + jitterMs;
        const safeMs = getNextSafeChannelSlotMs(db, channelKey, desiredMs, DEFAULT_CHANNEL_PACING_MS);
        cursorMs = safeMs;
        const runAtIso = new Date(safeMs).toISOString();

        const executionId = makeId('pex');
        const idemKey = `post_plug:${rule.id}:${postRef}:${actorKey}:${action}`;
        const commentText = action === 'comment'
          ? pickVariant(rule.reply_variants, rule.reply_text, randomFn)
          : '';

        let inserted = false;
        db.exec('BEGIN IMMEDIATE');
        try {
          db.prepare(
            `INSERT INTO plug_executions (
               id, workspace_id, rule_id, post_id, external_post_id, post_ref,
               actor_connection_id, actor_key, action_type, trigger_reason, metrics_json,
               status, idempotency_key, scheduled_for_utc, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'on_publish', '{}', 'scheduled', ?, ?, ?, ?)`
          ).run(
            executionId,
            wsId,
            rule.id,
            postId,
            externalPostId,
            postRef,
            conn.id,
            actorKey,
            action,
            idemKey,
            runAtIso,
            nowIso,
            nowIso
          );
          inserted = true;
          db.exec('COMMIT');
        } catch (err) {
          rollbackIfActive(db);
          if (String(err.message).includes('UNIQUE')) {
            skipped.push({
              rule_id: rule.id,
              actor_connection_id: conn.id,
              action_type: action,
              reason: 'skipped_duplicate',
            });
            continue;
          }
          throw err;
        }

        if (!inserted) continue;

        const job = store.enqueue({
          jobType: POST_PLUG_JOB_TYPE,
          workspaceId: wsId,
          userId: rule.user_id,
          channelKey,
          runAtUtc: runAtIso,
          idempotencyKey: idemKey,
          payload: {
            execution_id: executionId,
            rule_id: rule.id,
            plug_type: 'post_plug',
            post_id: postId,
            external_post_id: externalPostId,
            post_ref: postRef,
            source_connection_id: resolvedSourceConnId,
            actor_connection_id: conn.id,
            actor_handle: conn.handle || '',
            platform: conn.platform,
            action_type: action,
            reply_text: commentText,
          },
        });

        db.prepare('UPDATE plug_executions SET job_id = ?, updated_at = ? WHERE id = ?')
          .run(job.id, nowIso, executionId);

        const execHydrated = hydratePlugExecution(
          db.prepare('SELECT * FROM plug_executions WHERE id = ?').get(executionId)
        );
        scheduled.push({
          rule_id: rule.id,
          rule_name: rule.name,
          actor_connection_id: conn.id,
          actor_handle: conn.handle || '',
          platform: conn.platform,
          action_type: action,
          channel_key: channelKey,
          run_at_utc: runAtIso,
          job_id: job.id,
          execution: execHydrated,
        });
      }
    }
  }

  return {
    ok: true,
    post_ref: postRef,
    scheduled_count: scheduled.length,
    skipped_count: skipped.length,
    scheduled,
    skipped,
  };
}

// ---- Durable JobStore Worker for plug_execute & post_plug_boost ----

const NO_ANSWER = `${VERIFY_DELIVERY_PREFIX} The server stopped before the platform answered. Check the post before you run it again.`;

async function processPlugJobs(db, {
  workerId = `plug-worker-${process.pid}`,
  jobStore = null,
  adapterExecutor = null,
  now = new Date(),
  limit = 20,
  pacingSeconds = 5,
} = {}) {
  const store = jobStore || createJobStore(db);
  const nowDate = now instanceof Date ? now : new Date(now);
  const nowIso = toIsoUtc(nowDate);
  const pacingMs = Math.max(5000, Number(pacingSeconds || 5) * 1000);

  const reclaimed = store.reclaimExpiredLeases(nowIso);
  // Sending had started when the server stopped: say so in the list of plugs.
  db.prepare(`UPDATE plug_executions SET status = 'verify_hold', error = ?, updated_at = ?
    WHERE status = 'scheduled' AND job_id IN (SELECT id FROM workflow_jobs WHERE job_type IN (?, ?) AND state = 'verify_hold')`)
    .run(NO_ANSWER, nowIso, PLUG_JOB_TYPE, POST_PLUG_JOB_TYPE);
  const claimed = store.claimDue({
    workerId,
    limit,
    nowIso,
    jobTypes: [PLUG_JOB_TYPE, POST_PLUG_JOB_TYPE],
  });

  const processed = [];

  for (const job of claimed) {
    const payload = job.payload || {};
    const execId = payload.execution_id;
    const execRow = execId ? db.prepare('SELECT * FROM plug_executions WHERE id = ?').get(execId) : null;

    if (!execRow) {
      store.complete(job.id, workerId, { state: 'skipped', reason: 'execution_missing' }, nowIso);
      processed.push({ job_id: job.id, status: 'skipped', reason: 'execution_missing' });
      continue;
    }

    // Idempotency guard: never execute twice if already executed
    if (execRow.status === 'executed') {
      store.complete(job.id, workerId, { state: 'already_executed', execution_id: execRow.id }, nowIso);
      processed.push({ job_id: job.id, execution_id: execRow.id, status: 'already_executed' });
      continue;
    }

    const ruleRow = db.prepare('SELECT * FROM plug_rules WHERE id = ?').get(execRow.rule_id);
    if (!ruleRow || !ruleRow.enabled) {
      db.prepare("UPDATE plug_executions SET status = 'skipped', error = 'rule_disabled_or_deleted', updated_at = ? WHERE id = ?")
        .run(nowIso, execRow.id);
      store.complete(job.id, workerId, { state: 'skipped', reason: 'rule_disabled_or_deleted' }, nowIso);
      processed.push({ job_id: job.id, execution_id: execRow.id, status: 'skipped' });
      continue;
    }

    if (execRow.actor_connection_id && isChannelPaused(db, execRow.actor_connection_id)) {
      const nextRun = new Date(nowDate.getTime() + 15 * 60000).toISOString();
      store.scheduleRetry(job.id, workerId, {
        nextRunAtUtc: nextRun,
        error: 'Channel publishing is paused.',
        nowIso,
      });
      processed.push({ job_id: job.id, execution_id: execRow.id, status: 'deferred_paused' });
      continue;
    }

    // Per-channel rate lock enforcement before external adapter dispatch
    if (job.channel_key) {
      const lockUntil = new Date(nowDate.getTime() + pacingMs).toISOString();
      const lockRes = store.acquireChannelLock(job.channel_key, lockUntil, workerId, nowIso);
      if (!lockRes.acquired) {
        const retryAt = lockRes.lock && lockRes.lock.lock_until_utc
          ? lockRes.lock.lock_until_utc
          : new Date(nowDate.getTime() + pacingMs).toISOString();
        store.scheduleRetry(job.id, workerId, {
          nextRunAtUtc: retryAt,
          error: 'Channel rate lock active.',
          nowIso,
        });
        processed.push({ job_id: job.id, execution_id: execRow.id, status: 'deferred_rate_lock', retry_at: retryAt });
        continue;
      }
    }

    if (typeof adapterExecutor !== 'function') {
      const errMsg = 'No channel adapterExecutor configured for plug dispatch.';
      db.prepare("UPDATE plug_executions SET status = 'failed', error = ?, updated_at = ? WHERE id = ?")
        .run(errMsg, nowIso, execRow.id);
      const retry = store.scheduleRetry(job.id, workerId, { error: errMsg, nowIso });
      processed.push({
        job_id: job.id,
        execution_id: execRow.id,
        status: retry.deadLettered ? 'dead_letter' : 'retry_scheduled',
        error: errMsg,
      });
      continue;
    }

    const connRow = execRow.actor_connection_id
      ? db.prepare('SELECT id, workspace_id, platform, handle, external_account_id, status FROM social_connections WHERE id = ?')
        .get(execRow.actor_connection_id)
      : null;
    const postRow = execRow.post_id
      ? db.prepare('SELECT * FROM posts WHERE id = ?').get(execRow.post_id)
      : null;

    if (!store.markDispatchStarted(job.id, workerId, { reason: NO_ANSWER, nowIso }).ok) {
      processed.push({ job_id: job.id, execution_id: execRow.id, status: 'lease_lost' });
      continue;
    }
    try {
      const outcome = await adapterExecutor({
        job,
        execution: hydratePlugExecution(execRow),
        rule: hydratePlugRule(ruleRow),
        connection: connRow || null,
        post: postRow || { id: execRow.post_id, external_post_id: execRow.external_post_id, platform: payload.platform },
        actionType: execRow.action_type,
        text: payload.reply_text || '',
      });

      if (outcome && outcome.ok) {
        const providerActionId = String(outcome.provider_action_id || outcome.id || '').slice(0, 200);
        db.prepare(
          `UPDATE plug_executions
           SET status = 'executed', provider_action_id = ?, executed_at_utc = ?, error = '', updated_at = ?
           WHERE id = ?`
        ).run(providerActionId, nowIso, nowIso, execRow.id);
        store.complete(job.id, workerId, {
          ok: true,
          execution_id: execRow.id,
          provider_action_id: providerActionId,
        }, nowIso);
        processed.push({
          job_id: job.id,
          execution_id: execRow.id,
          action_type: execRow.action_type,
          status: 'executed',
          provider_action_id: providerActionId,
        });
      } else {
        const rawErr = (outcome && (outcome.error || outcome.detail)) || 'Plug adapter execution failed.';
        const redactedErr = redactPlugError(rawErr);
        if (needsDeliveryVerification(redactedErr) || (outcome && outcome.uncertain)) {
          const reason = redactedErr.startsWith(VERIFY_DELIVERY_PREFIX)
            ? redactedErr
            : `${VERIFY_DELIVERY_PREFIX} ${redactedErr}`;
          db.prepare("UPDATE plug_executions SET status = 'verify_hold', error = ?, updated_at = ? WHERE id = ?")
            .run(reason, nowIso, execRow.id);
          store.holdForVerification(job.id, workerId, {
            reason,
            verifyAfterUtc: new Date(nowDate.getTime() + 60000).toISOString(),
            nowIso,
          });
          processed.push({ job_id: job.id, execution_id: execRow.id, status: 'verify_hold', error: reason });
        } else {
          db.prepare("UPDATE plug_executions SET status = 'failed', error = ?, updated_at = ? WHERE id = ?")
            .run(redactedErr, nowIso, execRow.id);
          const retry = store.scheduleRetry(job.id, workerId, { error: redactedErr, nowIso });
          processed.push({
            job_id: job.id,
            execution_id: execRow.id,
            status: retry.deadLettered ? 'dead_letter' : 'retry_scheduled',
            error: redactedErr,
          });
        }
      }
    } catch (err) {
      const redactedErr = redactPlugError(err && err.message ? err.message : 'Plug execution threw an error.');
      if (maybeSent(err) || needsDeliveryVerification(redactedErr)) {
        const reason = redactedErr.startsWith(VERIFY_DELIVERY_PREFIX)
          ? redactedErr
          : `${VERIFY_DELIVERY_PREFIX} ${redactedErr}`;
        db.prepare("UPDATE plug_executions SET status = 'verify_hold', error = ?, updated_at = ? WHERE id = ?")
          .run(reason, nowIso, execRow.id);
        store.holdForVerification(job.id, workerId, {
          reason,
          verifyAfterUtc: new Date(nowDate.getTime() + 60000).toISOString(),
          nowIso,
        });
        processed.push({ job_id: job.id, execution_id: execRow.id, status: 'verify_hold', error: reason });
      } else {
        db.prepare("UPDATE plug_executions SET status = 'failed', error = ?, updated_at = ? WHERE id = ?")
          .run(redactedErr, nowIso, execRow.id);
        const retry = store.scheduleRetry(job.id, workerId, { error: redactedErr, nowIso });
        processed.push({
          job_id: job.id,
          execution_id: execRow.id,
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
  PLUG_TYPES,
  PLUG_ACTION_TYPES,
  POST_PLUG_BOOST_ACTIONS,
  PLUG_TRIGGER_MODES,
  PLUG_EXECUTION_STATUSES,
  PLUG_JOB_TYPE,
  POST_PLUG_JOB_TYPE,
  MAX_PLUG_RULES_PER_WORKSPACE,
  DEFAULT_WINDOW_HOURS,
  DEFAULT_STAGGER_MIN_SECONDS,
  DEFAULT_STAGGER_MAX_SECONDS,
  redactPlugError,
  normalizeChannelKey,
  buildPostRef,
  pickVariant,
  evaluatePlugCondition,
  createPlugRule,
  getPlugRule,
  listPlugRules,
  updatePlugRule,
  deletePlugRule,
  listPlugExecutions,
  evaluatePlugRulesForPost,
  schedulePostPlugBoosts,
  processPlugJobs,
};
