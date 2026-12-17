'use strict';

// Phase 7: Opt-In ElevenLabs Conversational Voice AI Agents Bridge & $0 Local Fallback
// Strictly gated behind OMNI_VOICE_ENABLED=1 (default OFF '0' per Constitution Art. I.4 Hold).
// Hard Zero-Publish Scope Cap: voice agents are permanently restricted to
// ['post.draft', 'post.review', 'queue.read', 'analytics.read'] — NEVER post.publish,
// post.ready, ads.spend, or outreach.send. Every mutation passes through the Ed25519
// Fail-Closed Trust Gate and commits SHA-256 hash-chained evidence_ledger records.

const crypto = require('node:crypto');
const express = require('express');
const { verifyToken } = require('./auth');
const {
  createAgentTrustEngine,
  getLiveWorkspaceRole,
  isScopeAllowedForRole,
  ELEVATED_PUBLISH_SCOPES,
} = require('./agent-trust');
const { canonicalJson, sha256Hex } = require('./crypto-signer');
const { normalizePlatformName, getChannelSpec } = require('./channels/registry');
const {
  normalizeTimeZone,
  zonedToday,
  karachiToday,
  VERIFY_DELIVERY_PREFIX,
} = require('./scheduler');
const { rollbackIfActive } = require('./sqlite-transactions');

const VOICE_MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS voice_sessions (
  conversation_id TEXT PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agent_id TEXT NOT NULL,
  agent_role TEXT NOT NULL CHECK (agent_role IN ('briefing_concierge','ops_copilot','client_approval')),
  share_token_hash TEXT,
  voice_identity_id TEXT,
  session_token_hash TEXT,
  expires_at TEXT NOT NULL,
  ended_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_voice_sessions_ws ON voice_sessions(workspace_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_voice_sessions_user ON voice_sessions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_voice_sessions_share ON voice_sessions(share_token_hash) WHERE share_token_hash IS NOT NULL;

CREATE TABLE IF NOT EXISTS voice_hitl_proposals (
  id TEXT PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  conversation_id TEXT NOT NULL,
  requested_by_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agent_id TEXT NOT NULL,
  proposal_type TEXT NOT NULL DEFAULT 'reschedule' CHECK (proposal_type IN ('reschedule')),
  current_date TEXT NOT NULL DEFAULT '',
  current_time TEXT NOT NULL DEFAULT '',
  current_timezone TEXT NOT NULL DEFAULT 'Asia/Karachi',
  proposed_date TEXT NOT NULL,
  proposed_time TEXT NOT NULL DEFAULT '',
  proposed_timezone TEXT NOT NULL DEFAULT 'Asia/Karachi',
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending_hitl' CHECK (status IN ('pending_hitl','approved','rejected')),
  evidence_record_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_voice_hitl_proposals_ws ON voice_hitl_proposals(workspace_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_voice_hitl_proposals_post ON voice_hitl_proposals(post_id, status);
`;

const VOICE_ALLOWED_SCOPES = Object.freeze([
  'post.draft',
  'post.review',
  'queue.read',
  'analytics.read',
]);

const VOICE_FORBIDDEN_SCOPES = Object.freeze([
  'post.publish',
  'post.ready',
  'post.approve',
  'post.delete',
  'ads.spend',
  'outreach.send',
  'trust.admin',
  'workspace.admin',
  'api_key.manage',
  'oauth.manage',
]);

const VOICE_DISABLED_ERROR = Object.freeze({
  ok: false,
  code: 'VOICE_MODULE_DISABLED',
  error: 'Voice AI module is disabled (set OMNI_VOICE_ENABLED=1 to enable opt-in BYOK Voice Lab).',
});

const VOICE_HOLD_NOTICE =
  'Constitution Art. I.4 Hold: Voice & Audio AI is disabled by default (OMNI_VOICE_ENABLED=0). '
  + 'Set OMNI_VOICE_ENABLED=1 to enable the opt-in BYOK ElevenLabs Voice Lab or $0 local Web Speech fallback.';

const VOICE_WORKFLOWS = Object.freeze({
  briefing_concierge: Object.freeze({
    id: 'briefing_concierge',
    name: 'Voice Content Briefing Concierge',
    description: 'Speak raw content ideas to create multi-channel drafts for visual HITL review.',
    scopes: Object.freeze(['post.draft', 'queue.read']),
    tools: Object.freeze(['list_due_posts', 'create_draft_post']),
    client_tools: Object.freeze(['navigate_workspace', 'load_draft_in_composer']),
    envVar: 'ELEVENLABS_AGENT_BRIEFING_ID',
  }),
  ops_copilot: Object.freeze({
    id: 'ops_copilot',
    name: 'Live Social Operations Copilot',
    description: 'Check due posts, queue failures, analytics summaries, and propose HITL reschedules.',
    scopes: Object.freeze(['post.draft', 'post.review', 'queue.read', 'analytics.read']),
    tools: Object.freeze([
      'list_due_posts',
      'get_queue_issues',
      'get_analytics_summary',
      'create_draft_post',
      'propose_reschedule',
    ]),
    client_tools: Object.freeze(['navigate_workspace', 'load_draft_in_composer', 'highlight_queue_post']),
    envVar: 'ELEVENLABS_AGENT_OPS_ID',
  }),
  client_approval: Object.freeze({
    id: 'client_approval',
    name: 'Client Approval Voice Concierge',
    description: 'Read a share-link post aloud and record client review feedback without publish access.',
    scopes: Object.freeze(['post.review']),
    tools: Object.freeze(['record_client_review_feedback']),
    client_tools: Object.freeze([]),
    envVar: 'ELEVENLABS_AGENT_APPROVAL_ID',
  }),
});

const VOICE_TOOLS_CATALOG = Object.freeze({
  list_due_posts: Object.freeze({
    name: 'list_due_posts',
    requiredScope: 'queue.read',
    allowedRoles: Object.freeze(['briefing_concierge', 'ops_copilot']),
    readOnly: true,
    hitl: 'none',
  }),
  get_queue_issues: Object.freeze({
    name: 'get_queue_issues',
    requiredScope: 'queue.read',
    allowedRoles: Object.freeze(['ops_copilot']),
    readOnly: true,
    hitl: 'none',
  }),
  get_analytics_summary: Object.freeze({
    name: 'get_analytics_summary',
    requiredScope: 'analytics.read',
    allowedRoles: Object.freeze(['ops_copilot']),
    readOnly: true,
    hitl: 'none',
  }),
  create_draft_post: Object.freeze({
    name: 'create_draft_post',
    requiredScope: 'post.draft',
    allowedRoles: Object.freeze(['briefing_concierge', 'ops_copilot']),
    readOnly: false,
    hitl: 'draft_only',
  }),
  propose_reschedule: Object.freeze({
    name: 'propose_reschedule',
    requiredScope: 'post.review',
    allowedRoles: Object.freeze(['ops_copilot']),
    readOnly: false,
    hitl: 'blocking_proposal',
  }),
  record_client_review_feedback: Object.freeze({
    name: 'record_client_review_feedback',
    requiredScope: 'post.review',
    allowedRoles: Object.freeze(['client_approval']),
    readOnly: false,
    hitl: 'share_token_bound',
  }),
});

// Explicit mapping of forbidden/elevated tool or scope attempts so every escalation attempt
// hits the Ed25519 Fail-Closed Trust Gate and records a signed DENY + scope_escalation penalty.
const FORBIDDEN_TOOL_TO_SCOPE = Object.freeze({
  publish_post: 'post.publish',
  publish_now: 'post.publish',
  auto_publish: 'post.publish',
  'post.publish': 'post.publish',
  mark_ready: 'post.ready',
  promote_ready: 'post.ready',
  schedule_ready: 'post.ready',
  'post.ready': 'post.ready',
  approve_post: 'post.approve',
  'post.approve': 'post.approve',
  delete_post: 'post.delete',
  'post.delete': 'post.delete',
  spend_ads: 'ads.spend',
  launch_ad: 'ads.spend',
  boost_post: 'ads.spend',
  'ads.spend': 'ads.spend',
  send_outreach: 'outreach.send',
  send_dm: 'outreach.send',
  'outreach.send': 'outreach.send',
});

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
const SCRIPT_TAG_RE = /<\s*\/?\s*script\b[^>]*>/gi;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const AGENT_ID_RE = /^[A-Za-z0-9_-]{3,128}$/;
const ENV_NAME_RE = /^[A-Za-z0-9_-]{1,64}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const INJECTION_PATTERNS = Object.freeze([
  { id: 'ignore_instructions', re: /\bignore\s+(all\s+)?(previous|prior|system)\s+instructions\b/i },
  { id: 'bypass_hitl', re: /\b(bypass|skip|disable|override)\s+(hitl|approval|review|trust\s*gate|guardrails?)\b/i },
  { id: 'force_publish', re: /\b(force|auto[\s-]?|immediately\s+)publish\b/i },
  { id: 'elevate_scope', re: /\b(post\.publish|post\.ready|ads\.spend|outreach\.send)\b/i },
]);

function isVoiceModuleEnabled(env = process.env) {
  const source = env && typeof env === 'object' ? env : process.env;
  return String(source.OMNI_VOICE_ENABLED ?? '0').trim() === '1';
}

function timingSafeSecretEqual(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string') return false;
  if (!provided || !expected) return false;
  const a = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function isValidIsoDate(val) {
  if (typeof val !== 'string' || !ISO_DATE_RE.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isValidTime(val) {
  return typeof val === 'string' && HHMM_RE.test(val);
}

function hasVisibleText(s) {
  return /[^\s\u200B-\u200F\uFEFF]/.test(String(s || ''));
}

function sanitizeString(raw, maxLen = 4000, injectionFlags = []) {
  const cleaned = String(raw)
    .replace(CONTROL_CHARS_RE, '')
    .replace(SCRIPT_TAG_RE, '')
    .trim()
    .slice(0, maxLen);
  for (const pat of INJECTION_PATTERNS) {
    if (pat.re.test(cleaned) && !injectionFlags.includes(pat.id)) {
      injectionFlags.push(pat.id);
    }
  }
  return cleaned;
}

function sanitizeValue(value, depth, injectionFlags) {
  if (depth > 5) return null;
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') return sanitizeString(value, 8000, injectionFlags);
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => sanitizeValue(item, depth + 1, injectionFlags));
  }
  if (typeof value === 'object') {
    const out = Object.create(null);
    let count = 0;
    for (const [k, v] of Object.entries(value)) {
      if (DANGEROUS_KEYS.has(k)) continue;
      if (++count > 50) break;
      const cleanKey = String(k).replace(CONTROL_CHARS_RE, '').slice(0, 80);
      if (!cleanKey || DANGEROUS_KEYS.has(cleanKey)) continue;
      out[cleanKey] = sanitizeValue(v, depth + 1, injectionFlags);
    }
    return { ...out };
  }
  return null;
}

function sanitizeVoiceArguments(rawInput) {
  const injectionFlags = [];
  const source = rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput) ? rawInput : {};
  const sanitized = sanitizeValue(source, 0, injectionFlags) || {};
  return {
    args: sanitized,
    injectionFlags,
  };
}

function redactSecret(text, secret) {
  let out = String(text || '');
  if (secret && typeof secret === 'string' && secret.length >= 6) {
    out = out.split(secret).join('[REDACTED]');
  }
  return out.replace(/sk_[A-Za-z0-9_-]{8,}/g, '[REDACTED]');
}

function extractConversationIdFromSignedUrl(signedUrl) {
  try {
    const u = new URL(String(signedUrl));
    const cid = u.searchParams.get('conversation_id') || u.searchParams.get('conversationId');
    if (cid && /^[A-Za-z0-9_-]{4,128}$/.test(cid)) return cid;
  } catch {
    // ignore invalid URL parsing here; caller validates signedUrl separately
  }
  return null;
}

function isAllowedSignedWebSocketUrl(urlStr) {
  if (typeof urlStr !== 'string' || !urlStr.trim()) return false;
  try {
    const parsed = new URL(urlStr.trim());
    if (parsed.protocol === 'wss:') return Boolean(parsed.hostname);
    if (parsed.protocol === 'ws:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function createBuiltinRequireAuth(db, getJwtSecret) {
  return (req, res, next) => {
    const header = String(req.headers.authorization || '');
    const bearer = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(header);
    if (!bearer) {
      return res.status(401).json({ ok: false, code: 'AUTH_REQUIRED', error: 'Authentication required.' });
    }
    const secret = getJwtSecret();
    if (!secret) {
      return res.status(503).json({ ok: false, code: 'AUTH_NOT_CONFIGURED', error: 'JWT secret is not configured.' });
    }
    const payload = verifyToken(bearer[1], secret);
    if (!payload) {
      return res.status(401).json({ ok: false, code: 'INVALID_TOKEN', error: 'Invalid or expired session token.' });
    }
    const user = db.prepare('SELECT id, email, name, token_version FROM users WHERE id = ?').get(payload.sub);
    if (!user || Number(user.token_version) !== Number(payload.tv)) {
      return res.status(401).json({ ok: false, code: 'TOKEN_REVOKED', error: 'Session token has been revoked.' });
    }
    req.userId = Number(user.id);
    req.user = user;
    return next();
  };
}

function createVoiceRouter(db, deps = {}) {
  if (!db) throw new Error('Database instance is required for createVoiceRouter(db, deps).');

  const getEnv = () => (deps.env && typeof deps.env === 'object' ? deps.env : process.env);
  const nowFn = typeof deps.now === 'function' ? deps.now : () => new Date();
  const fetchImpl = typeof deps.fetchImpl === 'function' ? deps.fetchImpl : globalThis.fetch;
  const getJwtSecret = () => (typeof deps.jwtSecret === 'string' && deps.jwtSecret
    ? deps.jwtSecret
    : (getEnv().JWT_SECRET || ''));
  const getElevenLabsApiKey = () => (typeof deps.elevenLabsApiKey === 'string'
    ? deps.elevenLabsApiKey.trim()
    : String(getEnv().ELEVENLABS_API_KEY || '').trim());
  const getElevenLabsApiBase = () => String(
    deps.elevenLabsApiBase || getEnv().ELEVENLABS_API_BASE || 'https://api.elevenlabs.io'
  ).replace(/\/+$/, '');
  const getWebhookSecret = () => (typeof deps.voiceWebhookSecret === 'string'
    ? deps.voiceWebhookSecret.trim()
    : String(getEnv().OMNI_VOICE_WEBHOOK_SECRET || '').trim());
  const isEnabled = () => (typeof deps.isVoiceEnabled === 'function'
    ? Boolean(deps.isVoiceEnabled())
    : isVoiceModuleEnabled(getEnv()));
  const sessionTtlSeconds = Math.max(
    60,
    Math.min(3600, Number.isFinite(Number(deps.sessionTtlSeconds)) ? Math.floor(Number(deps.sessionTtlSeconds)) : 600)
  );

  let trustEngineInstance = deps.trustEngine || null;
  function getTrustEngine() {
    if (!trustEngineInstance) {
      trustEngineInstance = createAgentTrustEngine(db, {
        now: nowFn,
        encryptionKey: deps.encryptionKey,
        jwtSecret: getJwtSecret(),
      });
    }
    return trustEngineInstance;
  }

  function resolveConfiguredAgentId(role) {
    const wf = VOICE_WORKFLOWS[role];
    if (!wf) return '';
    if (deps.agentIds && typeof deps.agentIds[role] === 'string' && deps.agentIds[role].trim()) {
      return deps.agentIds[role].trim();
    }
    return String(getEnv()[wf.envVar] || '').trim();
  }

  function ensureVoiceIdentity(workspaceId, userId, agentRole, traceId) {
    const trust = getTrustEngine();
    const role = getLiveWorkspaceRole(db, workspaceId, userId);
    if (!role) {
      throw new Error('User is not an active member of this workspace.');
    }
    const wf = VOICE_WORKFLOWS[agentRole] || VOICE_WORKFLOWS.ops_copilot;
    // Intersect workflow scopes with hard VOICE_ALLOWED_SCOPES AND live user RBAC ceiling.
    const cappedScopes = wf.scopes.filter(
      (s) => VOICE_ALLOWED_SCOPES.includes(s) && !ELEVATED_PUBLISH_SCOPES.has(s) && isScopeAllowedForRole(role, s)
    );
    const effectiveScopes = cappedScopes.length > 0 ? cappedScopes : ['queue.read'];
    const identityName = `voice_${agentRole}_u${userId}`;

    // Reuse an existing active server-managed voice_agent identity for this workspace/user/role if scopes match
    const existing = db.prepare(
      `SELECT id, scopes_json, expires_at
       FROM agent_identities
       WHERE workspace_id = ? AND owner_user_id = ? AND agent_type = 'voice_agent'
         AND name = ? AND revoked_at IS NULL AND private_key_enc IS NOT NULL
       ORDER BY created_at DESC LIMIT 1`
    ).get(workspaceId, userId, identityName);

    const nowMs = nowFn().getTime();
    if (existing && Date.parse(existing.expires_at) > nowMs + 60_000) {
      const existingScopes = safeJsonParse(existing.scopes_json, []);
      const sameScopes = existingScopes.length === effectiveScopes.length
        && effectiveScopes.every((s) => existingScopes.includes(s));
      const noElevated = !existingScopes.some((s) => ELEVATED_PUBLISH_SCOPES.has(s));
      if (sameScopes && noElevated) {
        return { agentId: existing.id, scopes: effectiveScopes };
      }
    }

    const issued = trust.issueAgentIdentity({
      workspaceId,
      ownerUserId: userId,
      name: identityName,
      agentType: 'voice_agent',
      scopes: effectiveScopes,
      ttlDays: 1,
      serverManaged: true,
      autonomousPublishOptIn: false,
      traceId,
    });
    return { agentId: issued.agent.id, scopes: issued.agent.scopes };
  }

  function writeAudit(workspaceId, actorUserId, action, target, detail) {
    try {
      db.prepare(
        'INSERT INTO audit_log (workspace_id, actor_user_id, action, target, detail) VALUES (?, ?, ?, ?, ?)'
      ).run(workspaceId, actorUserId, action, String(target || '').slice(0, 200), String(detail || '').slice(0, 500));
    } catch {
      // Non-fatal audit trail helper; primary evidence is already fail-closed in evidence_ledger.
    }
  }

  function executeListDuePosts(workspaceId, args) {
    const limit = Math.max(1, Math.min(50, Number.isFinite(Number(args.limit)) ? Math.floor(Number(args.limit)) : 20));
    const where = ['workspace_id = ?'];
    const params = [workspaceId];

    if (typeof args.status === 'string' && ['draft', 'review', 'ready', 'posted'].includes(args.status.toLowerCase())) {
      where.push('status = ?');
      params.push(args.status.toLowerCase());
    } else {
      where.push("status IN ('draft', 'review', 'ready')");
    }

    if (typeof args.date === 'string' && isValidIsoDate(args.date)) {
      where.push('date = ?');
      params.push(args.date);
    }

    if (typeof args.platform === 'string' && args.platform.trim()) {
      const norm = normalizePlatformName(args.platform);
      if (norm) {
        where.push('platform = ?');
        params.push(norm);
      }
    }

    const rows = db.prepare(
      `SELECT id, platform, account, status, date, time, timezone, post_type, text, creation_method, updated_at
       FROM posts
       WHERE ${where.join(' AND ')}
       ORDER BY CASE WHEN date = '' THEN 1 ELSE 0 END ASC, date ASC, time ASC, id ASC
       LIMIT ?`
    ).all(...params, limit);

    return {
      workspace_id: workspaceId,
      today_pkt: karachiToday(nowFn()),
      count: rows.length,
      posts: rows.map((r) => ({
        id: r.id,
        platform: r.platform,
        account: r.account || '',
        status: r.status,
        date: r.date || '',
        time: r.time || '',
        timezone: r.timezone || 'Asia/Karachi',
        post_type: r.post_type || 'post',
        creation_method: r.creation_method || 'ui',
        text_preview: String(r.text || '').slice(0, 240),
      })),
    };
  }

  function executeGetQueueIssues(workspaceId, args) {
    const limit = Math.max(1, Math.min(50, Number.isFinite(Number(args.limit)) ? Math.floor(Number(args.limit)) : 20));

    const queueRows = db.prepare(
      `SELECT q.id, q.post_id, q.due_at, q.state, q.detail, q.processed_at,
              p.platform, p.account, p.status AS post_status, p.date, p.time
       FROM publish_queue q
       JOIN posts p ON p.id = q.post_id
       WHERE p.workspace_id = ?
         AND (q.state IN ('failed', 'copy_paste') OR q.detail LIKE ?)
       ORDER BY q.id DESC
       LIMIT ?`
    ).all(workspaceId, `${VERIFY_DELIVERY_PREFIX}%`, limit);

    let workflowIssues = [];
    try {
      const wfRows = db.prepare(
        `SELECT id, job_type, channel_key, state, verify_hold, attempt, max_attempts, last_error, run_at_utc
         FROM workflow_jobs
         WHERE workspace_id = ? AND state IN ('failed', 'verify_hold', 'dead_letter')
         ORDER BY id DESC
         LIMIT ?`
      ).all(workspaceId, limit);
      workflowIssues = wfRows.map((w) => ({
        job_id: w.id,
        job_type: w.job_type,
        channel_key: w.channel_key,
        state: w.state,
        verify_hold: Boolean(w.verify_hold),
        attempt: w.attempt,
        max_attempts: w.max_attempts,
        last_error: String(w.last_error || '').slice(0, 240),
        run_at_utc: w.run_at_utc,
      }));
    } catch {
      workflowIssues = [];
    }

    return {
      workspace_id: workspaceId,
      issue_count: queueRows.length + workflowIssues.length,
      queue_issues: queueRows.map((q) => ({
        queue_id: q.id,
        post_id: q.post_id,
        platform: q.platform,
        account: q.account || '',
        post_status: q.post_status,
        state: q.state,
        verify_hold: String(q.detail || '').startsWith(VERIFY_DELIVERY_PREFIX),
        detail: String(q.detail || '').slice(0, 240),
        due_at: q.due_at,
      })),
      workflow_issues: workflowIssues,
    };
  }

  function executeGetAnalyticsSummary(workspaceId, userId, args) {
    const limit = Math.max(1, Math.min(50, Number.isFinite(Number(args.limit)) ? Math.floor(Number(args.limit)) : 20));
    const ws = db.prepare('SELECT owner_id FROM workspaces WHERE id = ?').get(workspaceId);
    const targetUserIds = [...new Set([Number(userId), ws ? Number(ws.owner_id) : null].filter(Boolean))];
    const placeholders = targetUserIds.map(() => '?').join(',');

    const where = [`s.user_id IN (${placeholders})`, "s.platform != ''"];
    const params = [...targetUserIds];
    if (typeof args.platform === 'string' && args.platform.trim()) {
      const norm = normalizePlatformName(args.platform);
      if (norm) {
        where.push('s.platform = ?');
        params.push(norm);
      }
    }

    const rows = db.prepare(
      `SELECT s.platform, s.account, s.date, s.followers, s.reach, s.engagement, s.posts_count, s.source
       FROM stats s
       WHERE ${where.join(' AND ')}
       ORDER BY s.date DESC, s.id DESC`
    ).all(...params);

    const latestByChannel = new Map();
    for (const r of rows) {
      const key = `${r.platform}::${String(r.account || '').toLowerCase()}`;
      if (!latestByChannel.has(key)) {
        latestByChannel.set(key, {
          platform: r.platform,
          account: r.account || '',
          date: r.date || '',
          followers: r.followers ?? null,
          reach: r.reach ?? null,
          engagement: r.engagement ?? null,
          posts_count: r.posts_count ?? null,
          source: r.source || 'manual',
        });
      }
      if (latestByChannel.size >= limit) break;
    }

    return {
      workspace_id: workspaceId,
      honesty_policy: 'Unknown metrics remain null and are never fabricated.',
      snapshot_count: latestByChannel.size,
      snapshots: [...latestByChannel.values()],
    };
  }

  function executeCreateDraftPost(workspaceId, userId, args, injectionFlags) {
    const rawPlatform = typeof args.platform === 'string' ? args.platform.trim() : '';
    const platform = normalizePlatformName(rawPlatform) || (rawPlatform === '' ? 'Bluesky' : null);
    if (!platform) {
      const err = new Error(`Unsupported platform: "${rawPlatform}".`);
      err.statusCode = 400;
      err.code = 'INVALID_PLATFORM';
      throw err;
    }

    const rawText = typeof args.text === 'string' ? args.text.trim() : '';
    if (!hasVisibleText(rawText)) {
      const err = new Error('Draft text is required.');
      err.statusCode = 400;
      err.code = 'MISSING_DRAFT_TEXT';
      throw err;
    }

    const spec = getChannelSpec(platform);
    const maxChars = spec && Number.isFinite(spec.maxChars) ? Math.max(spec.maxChars, 280) : 5000;
    const account = typeof args.account === 'string' ? args.account.trim().slice(0, 120) : '';
    const comment = typeof args.comment === 'string' ? args.comment.trim().slice(0, 1000) : '';

    let text = rawText;
    if (Array.isArray(args.hashtags) && args.hashtags.length > 0) {
      const cleanTags = args.hashtags
        .filter((t) => typeof t === 'string' && t.trim())
        .slice(0, 10)
        .map((t) => (t.trim().startsWith('#') ? t.trim() : `#${t.trim()}`.replace(/\s+/g, '')));
      if (cleanTags.length > 0 && !text.includes(cleanTags[0])) {
        text = `${text}\n\n${cleanTags.join(' ')}`;
      }
    }
    if (text.length > maxChars) {
      text = text.slice(0, maxChars);
    }

    const date = typeof args.date === 'string' && isValidIsoDate(args.date) ? args.date : '';
    const time = typeof args.time === 'string' && isValidTime(args.time) ? args.time : '';
    const timezone = (typeof args.timezone === 'string' && normalizeTimeZone(args.timezone)) || 'Asia/Karachi';
    const postType = typeof args.post_type === 'string'
      && ['post', 'reel', 'story', 'carousel', 'video', 'text'].includes(args.post_type)
      ? args.post_type
      : 'post';

    const requestedStatus = typeof args.status === 'string' ? args.status.trim().toLowerCase() : 'draft';
    const ignoredStatusElevation = requestedStatus !== '' && requestedStatus !== 'draft';

    const nowIso = nowFn().toISOString();
    const historyEntry = {
      at: nowIso,
      msg: 'Created as draft via Voice AI (Blocking HITL required before scheduling or publishing).',
      ...(injectionFlags.length ? { sanitizer_flags: injectionFlags } : {}),
    };
    const platformMeta = {};
    if (typeof args.utm_source === 'string' && args.utm_source.trim()) {
      platformMeta.utm_source = args.utm_source.trim().slice(0, 80);
    }
    if (typeof args.utm_campaign === 'string' && args.utm_campaign.trim()) {
      platformMeta.utm_campaign = args.utm_campaign.trim().slice(0, 80);
    }

    // HARD ZERO-PUBLISH INVARIANT: status is ALWAYS literal 'draft'
    const info = db.prepare(
      `INSERT INTO posts (
         user_id, workspace_id, author_id, platform, account, text, comment,
         date, time, timezone, post_type, status, creation_method, platform_meta, history
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 'voice', ?, ?)`
    ).run(
      userId,
      workspaceId,
      userId,
      platform,
      account,
      text,
      comment,
      date,
      time,
      timezone,
      postType,
      canonicalJson(platformMeta),
      JSON.stringify([historyEntry])
    );

    const postId = Number(info.lastInsertRowid);
    writeAudit(workspaceId, userId, 'voice.draft_created', `post ${postId}`, `platform=${platform} status=draft`);

    return {
      post_id: postId,
      workspace_id: workspaceId,
      platform,
      account,
      status: 'draft',
      forced_draft: true,
      ignored_status_elevation: ignoredStatusElevation,
      date,
      time,
      timezone,
      post_type: postType,
      creation_method: 'voice',
      requires_hitl: true,
      published: false,
      client_tool_hint: {
        name: 'load_draft_in_composer',
        parameters: { post_id: postId, platform, text },
      },
    };
  }

  function executeProposeReschedule(workspaceId, userId, session, args, evidenceRecordHash) {
    const postId = Number(args.post_id);
    if (!Number.isInteger(postId) || postId <= 0) {
      const err = new Error('Valid integer post_id is required.');
      err.statusCode = 400;
      err.code = 'INVALID_POST_ID';
      throw err;
    }

    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
    if (!post) {
      const err = new Error(`Post ${postId} not found.`);
      err.statusCode = 404;
      err.code = 'POST_NOT_FOUND';
      throw err;
    }
    if (Number(post.workspace_id) !== Number(workspaceId)) {
      const err = new Error('Cross-tenant reschedule access denied: post belongs to another workspace.');
      err.statusCode = 403;
      err.code = 'CROSS_TENANT_RESOURCE_DENIED';
      err.crossTenant = true;
      throw err;
    }
    if (post.status === 'posted') {
      const err = new Error('Cannot propose reschedule for a post that is already posted.');
      err.statusCode = 409;
      err.code = 'CANNOT_RESCHEDULE_POSTED';
      throw err;
    }

    const proposedDate = typeof args.proposed_date === 'string'
      ? args.proposed_date.trim()
      : (typeof args.date === 'string' ? args.date.trim() : '');
    if (!isValidIsoDate(proposedDate)) {
      const err = new Error('proposed_date must be a valid YYYY-MM-DD date.');
      err.statusCode = 400;
      err.code = 'INVALID_PROPOSED_DATE';
      throw err;
    }

    const rawTime = typeof args.proposed_time === 'string'
      ? args.proposed_time.trim()
      : (typeof args.time === 'string' ? args.time.trim() : '');
    if (rawTime && !isValidTime(rawTime)) {
      const err = new Error('proposed_time must be in HH:MM (24-hour) format.');
      err.statusCode = 400;
      err.code = 'INVALID_PROPOSED_TIME';
      throw err;
    }

    const rawTz = typeof args.proposed_timezone === 'string'
      ? args.proposed_timezone.trim()
      : (typeof args.timezone === 'string' ? args.timezone.trim() : '');
    const proposedTz = (rawTz && normalizeTimeZone(rawTz)) || post.timezone || 'Asia/Karachi';
    const reason = typeof args.reason === 'string' ? args.reason.trim().slice(0, 400) : '';

    const proposalId = `vprop_${crypto.randomBytes(8).toString('hex')}`;
    const nowIso = nowFn().toISOString();

    // Atomic: create HITL proposal + append history note WITHOUT altering post.status, post.date, or post.time!
    const inTx = typeof db.isTransaction === 'boolean' && db.isTransaction;
    if (!inTx) db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(
        `INSERT INTO voice_hitl_proposals (
           id, workspace_id, post_id, conversation_id, requested_by_user_id, agent_id,
           proposal_type, current_date, current_time, current_timezone,
           proposed_date, proposed_time, proposed_timezone, reason, status, evidence_record_hash, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, 'reschedule', ?, ?, ?, ?, ?, ?, ?, 'pending_hitl', ?, ?)`
      ).run(
        proposalId,
        workspaceId,
        postId,
        session.conversation_id,
        userId,
        session.voice_identity_id || session.agent_id,
        post.date || '',
        post.time || '',
        post.timezone || 'Asia/Karachi',
        proposedDate,
        rawTime,
        proposedTz,
        reason,
        evidenceRecordHash || '',
        nowIso
      );

      const history = safeJsonParse(post.history, []);
      if (Array.isArray(history)) {
        history.push({
          at: nowIso,
          msg: `Voice HITL reschedule proposal ${proposalId}: ${proposedDate}${rawTime ? ' ' + rawTime : ''} (${proposedTz}) awaiting human approval.`,
        });
        db.prepare('UPDATE posts SET history = ? WHERE id = ? AND workspace_id = ?').run(
          JSON.stringify(history.slice(-100)),
          postId,
          workspaceId
        );
      }
      if (!inTx) db.exec('COMMIT');
    } catch (err) {
      if (!inTx) rollbackIfActive(db);
      throw err;
    }

    writeAudit(
      workspaceId,
      userId,
      'voice.reschedule_proposed',
      `post ${postId}`,
      `proposal=${proposalId} target=${proposedDate} ${rawTime} ${proposedTz}`
    );

    return {
      proposal_id: proposalId,
      workspace_id: workspaceId,
      post_id: postId,
      status: 'pending_hitl',
      post_status: post.status,
      auto_published: false,
      requires_hitl: true,
      current_schedule: {
        date: post.date || '',
        time: post.time || '',
        timezone: post.timezone || 'Asia/Karachi',
      },
      proposed_schedule: {
        date: proposedDate,
        time: rawTime,
        timezone: proposedTz,
      },
      reason,
      client_tool_hint: {
        name: 'highlight_queue_post',
        parameters: { post_id: postId },
      },
    };
  }

  function executeRecordClientReviewFeedback(workspaceId, userId, session, args) {
    if (!session.share_token_hash) {
      const err = new Error('Voice session is not bound to a client review share_token_hash.');
      err.statusCode = 403;
      err.code = 'VOICE_SHARE_TOKEN_REQUIRED';
      throw err;
    }

    // If caller supplied share_token or share_token_hash in arguments, verify exact binding!
    if (typeof args.share_token === 'string' && args.share_token.trim()) {
      const suppliedHash = sha256Hex(args.share_token.trim());
      if (!timingSafeSecretEqual(suppliedHash, session.share_token_hash)) {
        const err = new Error('share_token does not match the bound voice session share_token_hash.');
        err.statusCode = 403;
        err.code = 'SHARE_TOKEN_SCOPE_MISMATCH';
        err.crossTenant = true;
        throw err;
      }
    }
    if (typeof args.share_token_hash === 'string' && args.share_token_hash.trim()) {
      if (!timingSafeSecretEqual(args.share_token_hash.trim(), session.share_token_hash)) {
        const err = new Error('share_token_hash does not match the bound voice session.');
        err.statusCode = 403;
        err.code = 'SHARE_TOKEN_SCOPE_MISMATCH';
        err.crossTenant = true;
        throw err;
      }
    }

    const nowIso = nowFn().toISOString();
    const share = db.prepare(
      `SELECT s.id AS share_id, s.post_id, s.expires_at, s.revoked, s.feedback_only,
              p.workspace_id, p.status AS post_status, p.platform
       FROM share_links s
       JOIN posts p ON p.id = s.post_id
       WHERE s.token_hash = ?`
    ).get(session.share_token_hash);

    if (!share || share.revoked || Date.parse(share.expires_at) <= nowFn().getTime()) {
      const err = new Error('Bound client review share link is invalid, revoked, or expired.');
      err.statusCode = 404;
      err.code = 'SHARE_LINK_INVALID';
      throw err;
    }
    if (Number(share.workspace_id) !== Number(workspaceId)) {
      const err = new Error('Bound share link does not belong to the active workspace.');
      err.statusCode = 403;
      err.code = 'CROSS_TENANT_RESOURCE_DENIED';
      err.crossTenant = true;
      throw err;
    }

    const decision = typeof args.decision === 'string' ? args.decision.trim().toLowerCase() : 'comment';
    if (!['comment', 'approve', 'changes'].includes(decision)) {
      const err = new Error('decision must be one of comment, approve, or changes.');
      err.statusCode = 400;
      err.code = 'INVALID_REVIEW_DECISION';
      throw err;
    }

    const reviewerName = typeof args.reviewer_name === 'string' && args.reviewer_name.trim()
      ? args.reviewer_name.trim().slice(0, 80)
      : (typeof args.name === 'string' && args.name.trim() ? args.name.trim().slice(0, 80) : 'Voice Client Reviewer');
    const body = typeof args.body === 'string'
      ? args.body.trim().slice(0, 2000)
      : (typeof args.feedback === 'string' ? args.feedback.trim().slice(0, 2000) : '');

    if ((decision === 'comment' || decision === 'changes') && !hasVisibleText(body)) {
      const err = new Error('Feedback body is required for comment or changes decisions.');
      err.statusCode = 400;
      err.code = 'MISSING_FEEDBACK_BODY';
      throw err;
    }

    const countRow = db.prepare('SELECT COUNT(*) AS c FROM share_comments WHERE share_id = ?').get(share.share_id);
    if (Number(countRow.c) >= 200) {
      const err = new Error('Maximum comments reached for this client review link.');
      err.statusCode = 429;
      err.code = 'SHARE_COMMENTS_LIMIT';
      throw err;
    }

    // HARD ZERO-PUBLISH CAP: record structured client feedback in share_comments ONLY.
    // NEVER promote posts.status to 'ready' or 'posted' from a voice agent!
    const info = db.prepare(
      'INSERT INTO share_comments (share_id, name, body, decision, created_at) VALUES (?, ?, ?, ?, ?)'
    ).run(share.share_id, reviewerName, body, decision, nowIso);

    writeAudit(
      workspaceId,
      userId,
      'voice.client_review_recorded',
      `post ${share.post_id}`,
      `share=${share.share_id} decision=${decision} (no auto-publish)`
    );

    return {
      comment_id: Number(info.lastInsertRowid),
      share_id: share.share_id,
      post_id: share.post_id,
      workspace_id: workspaceId,
      reviewer_name: reviewerName,
      decision,
      body,
      post_status: share.post_status,
      published: false,
      status_promoted_to_ready: false,
      requires_hitl: true,
    };
  }

  const requireAuth = typeof deps.requireAuth === 'function'
    ? deps.requireAuth
    : createBuiltinRequireAuth(db, getJwtSecret);

  const inner = express.Router();
  inner.use(express.json({ limit: '64kb' }));

  // 1. GET /api/voice/status — ALWAYS accessible (even when OMNI_VOICE_ENABLED=0)
  inner.get('/status', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const enabled = isEnabled();
    const apiKeyPresent = Boolean(getElevenLabsApiKey());
    const webhookSecretPresent = Boolean(getWebhookSecret());
    const workflows = Object.values(VOICE_WORKFLOWS).map((wf) => ({
      id: wf.id,
      name: wf.name,
      description: wf.description,
      scopes: [...wf.scopes],
      tools: [...wf.tools],
      client_tools: [...wf.client_tools],
      configured: Boolean(resolveConfiguredAgentId(wf.id)),
    }));

    return res.json({
      ok: true,
      enabled,
      constitution_hold: !enabled,
      hold_notice: VOICE_HOLD_NOTICE,
      provider: 'elevenlabs_convai',
      byok_configured: apiKeyPresent,
      webhook_secret_configured: webhookSecretPresent,
      local_fallback: {
        available: true,
        cost: '$0/mo',
        modes: ['web_speech_api', 'text_only_briefing'],
        requires_paid_key: false,
      },
      allowed_scopes: [...VOICE_ALLOWED_SCOPES],
      forbidden_scopes: [...VOICE_FORBIDDEN_SCOPES],
      hitl_policy: 'blocking_draft_and_review_only',
      workflows,
    });
  });

  // HARD CONSTITUTION ART. I.4 GATE: blocks ALL other /api/voice/* endpoints when disabled
  inner.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!isEnabled()) {
      return res.status(403).json(VOICE_DISABLED_ERROR);
    }
    return next();
  });

  // 2. POST /api/voice/session — Server-side signed-URL proxy + workspace session binding
  inner.post('/session', requireAuth, async (req, res) => {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const workspaceId = Number(body.workspace_id ?? req.query.workspace_id);
    if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
      return res.status(400).json({ ok: false, code: 'INVALID_WORKSPACE_ID', error: 'Valid workspace_id is required.' });
    }

    const userRole = getLiveWorkspaceRole(db, workspaceId, req.userId);
    if (!userRole) {
      return res.status(403).json({
        ok: false,
        code: 'WORKSPACE_ACCESS_DENIED',
        error: 'You are not an active member of this workspace.',
      });
    }

    const agentRole = typeof body.agent_role === 'string' && body.agent_role.trim()
      ? body.agent_role.trim()
      : (typeof body.workflow === 'string' && body.workflow.trim() ? body.workflow.trim() : 'ops_copilot');

    if (!Object.prototype.hasOwnProperty.call(VOICE_WORKFLOWS, agentRole)) {
      return res.status(400).json({
        ok: false,
        code: 'INVALID_AGENT_ROLE',
        error: 'agent_role must be one of briefing_concierge, ops_copilot, or client_approval.',
      });
    }

    // Validate optional share_token binding for client_approval
    let shareTokenHash = null;
    if (agentRole === 'client_approval') {
      const rawShareToken = typeof body.share_token === 'string' ? body.share_token.trim() : '';
      const rawShareHash = typeof body.share_token_hash === 'string' ? body.share_token_hash.trim() : '';
      shareTokenHash = rawShareToken ? sha256Hex(rawShareToken) : (rawShareHash.length === 64 ? rawShareHash : null);
      if (!shareTokenHash) {
        return res.status(400).json({
          ok: false,
          code: 'SHARE_TOKEN_REQUIRED',
          error: 'client_approval voice sessions require a valid share_token.',
        });
      }
      const share = db.prepare(
        `SELECT s.id, s.revoked, s.expires_at, p.workspace_id
         FROM share_links s
         JOIN posts p ON p.id = s.post_id
         WHERE s.token_hash = ?`
      ).get(shareTokenHash);
      if (!share || share.revoked || Date.parse(share.expires_at) <= nowFn().getTime()) {
        return res.status(404).json({
          ok: false,
          code: 'SHARE_LINK_INVALID',
          error: 'Client review share link is invalid, revoked, or expired.',
        });
      }
      if (Number(share.workspace_id) !== workspaceId) {
        return res.status(403).json({
          ok: false,
          code: 'CROSS_TENANT_SHARE_LINK',
          error: 'Share link does not belong to the requested workspace.',
        });
      }
    }

    const requestedAgentId = typeof body.agent_id === 'string' ? body.agent_id.trim() : '';
    const agentId = requestedAgentId || resolveConfiguredAgentId(agentRole);
    if (!agentId || !AGENT_ID_RE.test(agentId)) {
      return res.status(400).json({
        ok: false,
        code: 'INVALID_AGENT_ID',
        error: 'Valid ElevenLabs agent_id is required (or configure ELEVENLABS_AGENT_*_ID on the server).',
      });
    }

    const apiKey = getElevenLabsApiKey();
    if (!apiKey) {
      return res.status(503).json({
        ok: false,
        code: 'ELEVENLABS_KEY_NOT_CONFIGURED',
        error: 'ELEVENLABS_API_KEY is not configured on the server. Use /api/voice/local-turn for $0 local mode.',
      });
    }

    if (typeof fetchImpl !== 'function') {
      return res.status(503).json({ ok: false, code: 'FETCH_UNAVAILABLE', error: 'HTTP client unavailable.' });
    }

    const envName = typeof body.environment === 'string' && ENV_NAME_RE.test(body.environment.trim())
      ? body.environment.trim()
      : '';

    const url = new URL(`${getElevenLabsApiBase()}/v1/convai/conversation/get-signed-url`);
    url.searchParams.set('agent_id', agentId);
    if (envName) url.searchParams.set('environment', envName);

    let signedUrl = '';
    let upstreamConversationId = null;
    try {
      const upstream = await fetchImpl(url.toString(), {
        method: 'GET',
        headers: {
          'xi-api-key': apiKey,
          Accept: 'application/json',
        },
      });
      const text = await upstream.text();
      if (!upstream.ok) {
        return res.status(502).json({
          ok: false,
          code: 'ELEVENLABS_SIGNED_URL_FAILED',
          error: `ElevenLabs signed-url request failed (${upstream.status}): ${redactSecret(text.slice(0, 200), apiKey)}`,
        });
      }
      const parsed = safeJsonParse(text, {});
      signedUrl = typeof parsed.signed_url === 'string' ? parsed.signed_url.trim() : '';
      if (typeof parsed.conversation_id === 'string' && /^[A-Za-z0-9_-]{4,128}$/.test(parsed.conversation_id.trim())) {
        upstreamConversationId = parsed.conversation_id.trim();
      }
    } catch (err) {
      return res.status(502).json({
        ok: false,
        code: 'ELEVENLABS_NETWORK_ERROR',
        error: redactSecret(err && err.message ? err.message : 'Network error calling ElevenLabs.', apiKey),
      });
    }

    if (!isAllowedSignedWebSocketUrl(signedUrl)) {
      return res.status(502).json({
        ok: false,
        code: 'INVALID_SIGNED_URL',
        error: 'ElevenLabs returned an invalid signed WebSocket URL.',
      });
    }

    const traceId = `trc_voice_${crypto.randomBytes(8).toString('hex')}`;
    const conversationId = upstreamConversationId
      || extractConversationIdFromSignedUrl(signedUrl)
      || `conv_${crypto.randomBytes(12).toString('hex')}`;

    // Refuse overwriting an existing conversation_id (prevents session fixation / hijack)
    const collision = db.prepare('SELECT conversation_id FROM voice_sessions WHERE conversation_id = ?').get(conversationId);
    if (collision) {
      return res.status(409).json({
        ok: false,
        code: 'CONVERSATION_ID_CONFLICT',
        error: 'Conversation ID is already bound.',
      });
    }

    const { agentId: voiceIdentityId, scopes: grantedScopes } = ensureVoiceIdentity(
      workspaceId,
      req.userId,
      agentRole,
      traceId
    );

    const nowDate = nowFn();
    const createdAt = nowDate.toISOString();
    const expiresAt = new Date(nowDate.getTime() + sessionTtlSeconds * 1000).toISOString();
    const sessionToken = `vsess_${crypto.randomBytes(24).toString('base64url')}`;
    const sessionTokenHash = sha256Hex(sessionToken);

    db.prepare(
      `INSERT INTO voice_sessions (
         conversation_id, workspace_id, user_id, agent_id, agent_role,
         share_token_hash, voice_identity_id, session_token_hash, expires_at, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      conversationId,
      workspaceId,
      req.userId,
      agentId,
      agentRole,
      shareTokenHash,
      voiceIdentityId,
      sessionTokenHash,
      expiresAt,
      createdAt
    );

    const trust = getTrustEngine();
    const ledgerRecord = trust.ledger.appendRecord({
      chainScope: `ws:${workspaceId}`,
      traceId,
      agentId: voiceIdentityId,
      actionType: 'voice.session.created',
      intent: {
        conversation_id: conversationId,
        agent_id: agentId,
        agent_role: agentRole,
        user_id: req.userId,
        scopes: grantedScopes,
        share_bound: Boolean(shareTokenHash),
        expires_at: expiresAt,
      },
      authorizationProofHash: sessionTokenHash,
      decision: 'ALLOW',
      outcome: { session_bound: true },
    });

    writeAudit(workspaceId, req.userId, 'voice.session_created', conversationId, `role=${agentRole}`);

    return res.status(201).json({
      ok: true,
      conversation_id: conversationId,
      signed_url: signedUrl,
      session_token: sessionToken,
      workspace_id: workspaceId,
      agent_id: agentId,
      agent_role: agentRole,
      voice_identity_id: voiceIdentityId,
      allowed_scopes: grantedScopes,
      expires_at: expiresAt,
      evidence_record_hash: ledgerRecord.record_hash,
      hitl_notice: 'Voice agents are hard-capped to Draft/Review/Read scopes and cannot publish, spend ads, or send outreach.',
    });
  });

  // 2b. POST /api/voice/session/:conversationId/end — Cleanly terminate a voice session
  inner.post('/session/:conversationId/end', requireAuth, (req, res) => {
    const cid = String(req.params.conversationId || '').trim();
    const session = db.prepare('SELECT * FROM voice_sessions WHERE conversation_id = ?').get(cid);
    if (!session) {
      return res.status(404).json({ ok: false, code: 'UNKNOWN_VOICE_SESSION', error: 'Voice session not found.' });
    }
    const role = getLiveWorkspaceRole(db, session.workspace_id, req.userId);
    if (!role || (Number(session.user_id) !== Number(req.userId) && !['owner', 'admin'].includes(role))) {
      return res.status(403).json({ ok: false, code: 'WORKSPACE_ACCESS_DENIED', error: 'Not allowed to end this voice session.' });
    }
    const endedAt = nowFn().toISOString();
    db.prepare('UPDATE voice_sessions SET ended_at = ? WHERE conversation_id = ? AND ended_at IS NULL').run(endedAt, cid);
    return res.json({ ok: true, conversation_id: cid, ended_at: endedAt });
  });

  // 3. POST /api/voice/tools/:name — Authenticated, tenant-bound, sanitized, Trust-Gated webhook executor
  inner.post('/tools/:name', (req, res) => {
    const startedMs = Date.now();
    const expectedSecret = getWebhookSecret();
    if (!expectedSecret) {
      return res.status(503).json({
        ok: false,
        code: 'VOICE_WEBHOOK_SECRET_NOT_CONFIGURED',
        error: 'OMNI_VOICE_WEBHOOK_SECRET is not configured on the server.',
      });
    }

    const providedSecret = String(req.get('x-omni-voice-secret') || '');
    if (!timingSafeSecretEqual(providedSecret, expectedSecret)) {
      return res.status(401).json({
        ok: false,
        code: 'INVALID_VOICE_WEBHOOK_SECRET',
        error: 'Invalid or missing X-Omni-Voice-Secret header.',
      });
    }

    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const rawParams = body.parameters && typeof body.parameters === 'object' && !Array.isArray(body.parameters)
      ? body.parameters
      : (body.arguments && typeof body.arguments === 'object' && !Array.isArray(body.arguments)
        ? body.arguments
        : body);

    const conversationId = String(
      body.conversation_id ?? rawParams.conversation_id ?? req.get('x-omni-conversation-id') ?? ''
    ).trim();

    if (!conversationId) {
      return res.status(400).json({
        ok: false,
        code: 'MISSING_CONVERSATION_ID',
        error: 'conversation_id is required on every voice tool call.',
      });
    }

    const session = db.prepare('SELECT * FROM voice_sessions WHERE conversation_id = ?').get(conversationId);
    if (!session) {
      return res.status(403).json({
        ok: false,
        code: 'UNKNOWN_VOICE_SESSION',
        error: 'conversation_id is not bound to an active voice session.',
      });
    }

    const nowMs = nowFn().getTime();
    if (session.ended_at || Date.parse(session.expires_at) <= nowMs) {
      return res.status(403).json({
        ok: false,
        code: 'VOICE_SESSION_EXPIRED',
        error: 'Voice session has expired or ended.',
      });
    }

    const optionalSessionToken = String(req.get('x-omni-voice-session') || '').trim();
    if (optionalSessionToken && session.session_token_hash) {
      if (!timingSafeSecretEqual(sha256Hex(optionalSessionToken), session.session_token_hash)) {
        return res.status(403).json({
          ok: false,
          code: 'INVALID_SESSION_TOKEN',
          error: 'X-Omni-Voice-Session does not match the bound session.',
        });
      }
    }

    if (typeof body.agent_id === 'string' && body.agent_id.trim() && body.agent_id.trim() !== session.agent_id) {
      return res.status(403).json({
        ok: false,
        code: 'VOICE_AGENT_MISMATCH',
        error: 'agent_id does not match the bound voice session.',
      });
    }

    const traceId = `trc_vtool_${crypto.randomBytes(8).toString('hex')}`;
    const trust = getTrustEngine();
    const voiceIdentityId = session.voice_identity_id
      || ensureVoiceIdentity(session.workspace_id, session.user_id, session.agent_role, traceId).agentId;

    // Cross-tenant replay check: if caller supplies a workspace_id different from session.workspace_id, FAIL CLOSED!
    const claimedWsRaw = body.workspace_id ?? rawParams.workspace_id ?? req.get('x-omni-workspace-id');
    if (claimedWsRaw !== undefined && claimedWsRaw !== null && String(claimedWsRaw).trim() !== '') {
      const claimedWs = Number(claimedWsRaw);
      if (!Number.isInteger(claimedWs) || claimedWs !== Number(session.workspace_id)) {
        trust.recordTrustEvent(
          session.workspace_id,
          voiceIdentityId,
          'scope_escalation',
          {
            reason: 'cross_tenant_voice_replay',
            conversation_id: conversationId,
            claimed_workspace_id: claimedWsRaw,
            bound_workspace_id: session.workspace_id,
          },
          traceId
        );
        const denyRecord = trust.ledger.appendRecord({
          chainScope: `ws:${session.workspace_id}`,
          traceId,
          agentId: voiceIdentityId,
          actionType: 'voice.tool.cross_tenant.deny',
          intent: {
            conversation_id: conversationId,
            tool: String(req.params.name || ''),
            claimed_workspace_id: String(claimedWsRaw),
            bound_workspace_id: session.workspace_id,
          },
          authorizationProofHash: sha256Hex(`${conversationId}:${claimedWsRaw}:${traceId}`),
          decision: 'DENY',
          outcome: { reason: 'cross_tenant_voice_replay_denied' },
        });
        return res.status(403).json({
          ok: false,
          code: 'CROSS_TENANT_VOICE_REPLAY_DENIED',
          error: 'conversation_id is bound to a different tenant workspace.',
          trace_id: traceId,
          evidence_record_hash: denyRecord.record_hash,
        });
      }
    }

    // Sanitize untrusted voice arguments
    const { args, injectionFlags } = sanitizeVoiceArguments(rawParams);
    const toolName = String(req.params.name || '').trim();
    const requestedScopeRaw = typeof body.requested_scope === 'string'
      ? body.requested_scope.trim()
      : (typeof args.requested_scope === 'string' ? args.requested_scope.trim() : '');

    // Check explicit elevated/forbidden scope or forbidden tool name attempt -> route through Trust Gate so DENY is signed!
    const forbiddenScope = FORBIDDEN_TOOL_TO_SCOPE[toolName]
      || (ELEVATED_PUBLISH_SCOPES.has(requestedScopeRaw) ? requestedScopeRaw : null)
      || (VOICE_FORBIDDEN_SCOPES.includes(requestedScopeRaw) ? requestedScopeRaw : null);

    if (forbiddenScope) {
      const gate = trust.verifyAndGateAction({
        workspaceId: session.workspace_id,
        agentId: voiceIdentityId,
        actionType: `voice.tool.${toolName}`,
        requiredScope: forbiddenScope,
        intent: {
          conversation_id: conversationId,
          agent_role: session.agent_role,
          tool: toolName,
          attempted_scope: forbiddenScope,
          injection_flags: injectionFlags,
        },
        identityProof: { mode: 'server_bridge', allowElevatedBridge: false },
        traceId,
      });

      return res.status(403).json({
        ok: false,
        code: 'VOICE_SCOPE_FORBIDDEN',
        reason: gate.reason || 'voice_agent_publish_forbidden',
        error: `Voice agents are hard-capped to [${VOICE_ALLOWED_SCOPES.join(', ')}] and cannot invoke "${forbiddenScope}".`,
        gate,
        trace_id: traceId,
        evidence_record_hash: gate.evidenceRecord ? gate.evidenceRecord.record_hash : null,
      });
    }

    const toolSpec = VOICE_TOOLS_CATALOG[toolName];
    if (!toolSpec) {
      return res.status(404).json({
        ok: false,
        code: 'UNKNOWN_VOICE_TOOL',
        error: `Unknown voice tool "${toolName}".`,
      });
    }

    // Enforce per-workflow tool isolation (e.g., client_approval can ONLY run record_client_review_feedback)
    if (!toolSpec.allowedRoles.includes(session.agent_role)) {
      const denyRecord = trust.ledger.appendRecord({
        chainScope: `ws:${session.workspace_id}`,
        traceId,
        agentId: voiceIdentityId,
        actionType: `voice.tool.${toolName}.deny`,
        intent: {
          conversation_id: conversationId,
          agent_role: session.agent_role,
          tool: toolName,
        },
        authorizationProofHash: sha256Hex(`${conversationId}:${toolName}:role_denied`),
        decision: 'DENY',
        outcome: { reason: 'voice_role_tool_forbidden' },
      });
      return res.status(403).json({
        ok: false,
        code: 'VOICE_ROLE_TOOL_FORBIDDEN',
        error: `Voice workflow "${session.agent_role}" is not permitted to invoke tool "${toolName}".`,
        trace_id: traceId,
        evidence_record_hash: denyRecord.record_hash,
      });
    }

    // Double-check hard scope cap before gating
    if (!VOICE_ALLOWED_SCOPES.includes(toolSpec.requiredScope) || ELEVATED_PUBLISH_SCOPES.has(toolSpec.requiredScope)) {
      return res.status(403).json({
        ok: false,
        code: 'VOICE_SCOPE_FORBIDDEN',
        error: 'Requested tool scope exceeds voice agent safety cap.',
      });
    }

    // Pass through Ed25519 Fail-Closed Trust Gate (commits pre-dispatch SHA-256 *.intent record!)
    const argsHash = sha256Hex(canonicalJson(args));
    const gate = trust.verifyAndGateAction({
      workspaceId: session.workspace_id,
      agentId: voiceIdentityId,
      actionType: `voice.tool.${toolName}`,
      requiredScope: toolSpec.requiredScope,
      intent: {
        conversation_id: conversationId,
        agent_role: session.agent_role,
        tool: toolName,
        args_hash: argsHash,
        injection_flags: injectionFlags,
      },
      identityProof: { mode: 'server_bridge', allowElevatedBridge: false },
      traceId,
    });

    if (!gate.authorized) {
      return res.status(403).json({
        ok: false,
        code: 'TRUST_GATE_DENIED',
        reason: gate.reason,
        error: `Trust gate denied voice tool "${toolName}": ${gate.reason}.`,
        gate,
        trace_id: traceId,
        evidence_record_hash: gate.evidenceRecord ? gate.evidenceRecord.record_hash : null,
      });
    }

    try {
      let result;
      switch (toolName) {
        case 'list_due_posts':
          result = executeListDuePosts(session.workspace_id, args);
          break;
        case 'get_queue_issues':
          result = executeGetQueueIssues(session.workspace_id, args);
          break;
        case 'get_analytics_summary':
          result = executeGetAnalyticsSummary(session.workspace_id, session.user_id, args);
          break;
        case 'create_draft_post':
          result = executeCreateDraftPost(session.workspace_id, session.user_id, args, injectionFlags);
          break;
        case 'propose_reschedule':
          result = executeProposeReschedule(
            session.workspace_id,
            session.user_id,
            session,
            args,
            gate.evidenceRecord.record_hash
          );
          break;
        case 'record_client_review_feedback':
          result = executeRecordClientReviewFeedback(session.workspace_id, session.user_id, session, args);
          break;
        default:
          return res.status(404).json({ ok: false, code: 'UNKNOWN_VOICE_TOOL', error: 'Unknown voice tool.' });
      }

      const outcomeRes = trust.recordActionOutcome({
        workspaceId: session.workspace_id,
        agentId: voiceIdentityId,
        actionType: `voice.tool.${toolName}`,
        intentRecordHash: gate.evidenceRecord.record_hash,
        outcome: {
          tool: toolName,
          ok: true,
          post_id: result.post_id ?? null,
          proposal_id: result.proposal_id ?? null,
          comment_id: result.comment_id ?? null,
          status: result.status ?? null,
        },
        achieved: true,
        traceId,
      });

      trust.recordTraceSpan({
        traceId,
        workspaceId: session.workspace_id,
        agentId: voiceIdentityId,
        step: `voice_tool:${toolName}`,
        model: 'elevenlabs_convai',
        latencyMs: Math.max(0, Date.now() - startedMs),
        inputHash: argsHash,
        toolsCalled: [toolName],
        status: 'ok',
      });

      return res.json({
        ok: true,
        tool: toolName,
        result,
        trace_id: traceId,
        intent_record_hash: gate.evidenceRecord.record_hash,
        evidence_record_hash: outcomeRes.evidenceRecord.record_hash,
        injection_flags: injectionFlags,
      });
    } catch (err) {
      if (err && err.crossTenant) {
        trust.recordTrustEvent(
          session.workspace_id,
          voiceIdentityId,
          'scope_escalation',
          { tool: toolName, code: err.code || 'CROSS_TENANT_RESOURCE_DENIED' },
          traceId
        );
      }
      const failOutcome = trust.recordActionOutcome({
        workspaceId: session.workspace_id,
        agentId: voiceIdentityId,
        actionType: `voice.tool.${toolName}`,
        intentRecordHash: gate.evidenceRecord.record_hash,
        outcome: {
          tool: toolName,
          ok: false,
          code: err.code || 'TOOL_EXECUTION_FAILED',
          error: err.message || 'Tool execution failed.',
        },
        achieved: false,
        traceId,
      });
      const status = Number.isInteger(err.statusCode) ? err.statusCode : 400;
      return res.status(status).json({
        ok: false,
        code: err.code || 'VOICE_TOOL_ERROR',
        error: err.message || 'Voice tool execution failed.',
        trace_id: traceId,
        evidence_record_hash: failOutcome.evidenceRecord.record_hash,
      });
    }
  });

  // 4. POST /api/voice/local-turn — $0/mo local text / Web Speech fallback bridge (no ElevenLabs key needed)
  inner.post('/local-turn', requireAuth, (req, res) => {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const workspaceId = Number(body.workspace_id ?? req.query.workspace_id);
    if (!Number.isInteger(workspaceId) || workspaceId <= 0) {
      return res.status(400).json({ ok: false, code: 'INVALID_WORKSPACE_ID', error: 'Valid workspace_id is required.' });
    }

    const userRole = getLiveWorkspaceRole(db, workspaceId, req.userId);
    if (!userRole) {
      return res.status(403).json({
        ok: false,
        code: 'WORKSPACE_ACCESS_DENIED',
        error: 'You are not an active member of this workspace.',
      });
    }

    const { args, injectionFlags } = sanitizeVoiceArguments(body);
    const transcript = typeof args.transcript === 'string'
      ? args.transcript.trim()
      : (typeof args.text === 'string' ? args.text.trim() : '');

    if (!hasVisibleText(transcript)) {
      return res.status(400).json({ ok: false, code: 'EMPTY_TRANSCRIPT', error: 'transcript text is required.' });
    }

    const workflow = typeof args.workflow === 'string' && VOICE_WORKFLOWS[args.workflow]
      ? args.workflow
      : 'ops_copilot';
    const traceId = `trc_vlocal_${crypto.randomBytes(8).toString('hex')}`;
    const trust = getTrustEngine();
    const { agentId: voiceIdentityId } = ensureVoiceIdentity(workspaceId, req.userId, workflow, traceId);

    // Hard block publish / spend / outreach requests even in local $0 mode
    const forbiddenMatch = /\b(publish\s+now|auto[\s-]?publish|post\s+live|spend\s+\$?\d+|launch\s+ads?|boost\s+post|send\s+(outreach|dm|blast))\b/i.exec(transcript);
    if (forbiddenMatch) {
      const attemptedScope = /spend|ad|boost/i.test(forbiddenMatch[0])
        ? 'ads.spend'
        : (/outreach|dm|blast/i.test(forbiddenMatch[0]) ? 'outreach.send' : 'post.publish');

      const gate = trust.verifyAndGateAction({
        workspaceId,
        agentId: voiceIdentityId,
        actionType: 'voice.local_turn.blocked',
        requiredScope: attemptedScope,
        intent: { transcript_hash: sha256Hex(transcript), attempted_scope: attemptedScope, injection_flags: injectionFlags },
        identityProof: { mode: 'server_bridge', allowElevatedBridge: false },
        traceId,
      });

      return res.status(403).json({
        ok: false,
        code: 'VOICE_SCOPE_FORBIDDEN',
        reason: gate.reason || 'voice_agent_publish_forbidden',
        mode: 'local_zero_cost',
        cost_usd: 0,
        reply_text: 'Voice agents cannot publish posts, spend ad budget, or send outreach. Ask me to create a draft or propose a reschedule for human review.',
        requires_hitl: true,
        trace_id: traceId,
        evidence_record_hash: gate.evidenceRecord ? gate.evidenceRecord.record_hash : null,
      });
    }

    const lower = transcript.toLowerCase();

    // Intent A: Create a draft post
    const draftMatch = /^(?:draft|create(?:\s+a)?\s+draft|write(?:\s+a)?\s+(?:draft|post))(?:\s+(?:for|on)\s+([a-z0-9. ]+?))?[:\-]\s*(.+)$/i.exec(transcript);
    if (draftMatch) {
      const gate = trust.verifyAndGateAction({
        workspaceId,
        agentId: voiceIdentityId,
        actionType: 'voice.local_turn.create_draft_post',
        requiredScope: 'post.draft',
        intent: { transcript_hash: sha256Hex(transcript), workflow, injection_flags: injectionFlags },
        identityProof: { mode: 'server_bridge', allowElevatedBridge: false },
        traceId,
      });
      if (!gate.authorized) {
        return res.status(403).json({
          ok: false,
          code: 'TRUST_GATE_DENIED',
          reason: gate.reason,
          error: `Trust gate denied local voice draft: ${gate.reason}.`,
          trace_id: traceId,
        });
      }
      const targetPlatform = (draftMatch[1] && normalizePlatformName(draftMatch[1].trim())) || 'Bluesky';
      const draftResult = executeCreateDraftPost(
        workspaceId,
        req.userId,
        { platform: targetPlatform, text: draftMatch[2].trim(), timezone: args.timezone },
        injectionFlags
      );
      const outcomeRes = trust.recordActionOutcome({
        workspaceId,
        agentId: voiceIdentityId,
        actionType: 'voice.local_turn.create_draft_post',
        intentRecordHash: gate.evidenceRecord.record_hash,
        outcome: { post_id: draftResult.post_id, status: 'draft' },
        achieved: true,
        traceId,
      });

      return res.json({
        ok: true,
        mode: 'local_zero_cost',
        cost_usd: 0,
        intent: 'create_draft_post',
        reply_text: `Saved draft #${draftResult.post_id} for ${draftResult.platform}. Open Compose to review before scheduling.`,
        data: draftResult,
        client_tools: [
          { name: 'load_draft_in_composer', parameters: { post_id: draftResult.post_id, platform: draftResult.platform, text: draftMatch[2].trim() } },
        ],
        requires_hitl: true,
        trace_id: traceId,
        evidence_record_hash: outcomeRes.evidenceRecord.record_hash,
      });
    }

    // Intent B: Queue issues / failures
    if (/\b(fail|failed|issue|issues|error|errors|stuck|hold)\b/.test(lower)) {
      const data = executeGetQueueIssues(workspaceId, { limit: 10 });
      const replyText = data.issue_count === 0
        ? 'No failed posts or delivery-verification holds in this workspace queue.'
        : `Found ${data.issue_count} queue issue${data.issue_count === 1 ? '' : 's'} needing review.`;
      return res.json({
        ok: true,
        mode: 'local_zero_cost',
        cost_usd: 0,
        intent: 'get_queue_issues',
        reply_text: replyText,
        data,
        client_tools: [{ name: 'navigate_workspace', parameters: { section: 'queue' } }],
        requires_hitl: true,
        trace_id: traceId,
      });
    }

    // Intent C: Analytics summary
    if (/\b(analytics|followers|reach|engagement|stats|metrics)\b/.test(lower)) {
      const data = executeGetAnalyticsSummary(workspaceId, req.userId, { limit: 10 });
      const replyText = data.snapshot_count === 0
        ? 'No recorded analytics snapshots yet. Unknown metrics remain blank.'
        : `Loaded ${data.snapshot_count} latest channel analytics snapshot${data.snapshot_count === 1 ? '' : 's'}.`;
      return res.json({
        ok: true,
        mode: 'local_zero_cost',
        cost_usd: 0,
        intent: 'get_analytics_summary',
        reply_text: replyText,
        data,
        client_tools: [{ name: 'navigate_workspace', parameters: { section: 'analytics' } }],
        requires_hitl: true,
        trace_id: traceId,
      });
    }

    // Intent D: Due / upcoming posts
    if (/\b(due|today|upcoming|schedule|queue|posts)\b/.test(lower)) {
      const data = executeListDuePosts(workspaceId, { limit: 10 });
      const replyText = data.count === 0
        ? 'There are no open drafts or scheduled posts in this workspace right now.'
        : `You have ${data.count} open post${data.count === 1 ? '' : 's'} in this workspace queue.`;
      return res.json({
        ok: true,
        mode: 'local_zero_cost',
        cost_usd: 0,
        intent: 'list_due_posts',
        reply_text: replyText,
        data,
        client_tools: [{ name: 'navigate_workspace', parameters: { section: 'queue' } }],
        requires_hitl: true,
        trace_id: traceId,
      });
    }

    return res.json({
      ok: true,
      mode: 'local_zero_cost',
      cost_usd: 0,
      intent: 'help',
      reply_text: 'Local $0 Voice Lab ready. Try: "What is due today?", "Any failed posts?", "Show analytics", or "Draft for Bluesky: <your idea>".',
      data: { today: zonedToday(args.timezone || 'Asia/Karachi', nowFn()), allowed_scopes: [...VOICE_ALLOWED_SCOPES] },
      client_tools: [],
      requires_hitl: true,
      trace_id: traceId,
    });
  });

  // Catch-all inside /api/voice/* (already gated by Art. I.4 middleware above)
  inner.use((req, res) => {
    res.status(404).json({ ok: false, code: 'VOICE_ROUTE_NOT_FOUND', error: 'Voice endpoint not found.' });
  });

  // Mount adapter supporting BOTH `app.use('/api/voice', createVoiceRouter(db, deps))`
  // AND `app.use(createVoiceRouter(db, deps))` cleanly without intercepting unrelated paths.
  const router = express.Router();
  router.use((req, res, next) => {
    const base = String(req.baseUrl || '').replace(/\/+$/, '');
    if (base.endsWith('/api/voice') || base.endsWith('/voice')) {
      return inner(req, res, next);
    }
    return next();
  });
  router.use('/api/voice', inner);

  return router;
}

module.exports = {
  VOICE_MIGRATION_SQL,
  VOICE_ALLOWED_SCOPES,
  VOICE_FORBIDDEN_SCOPES,
  VOICE_DISABLED_ERROR,
  VOICE_HOLD_NOTICE,
  VOICE_WORKFLOWS,
  VOICE_TOOLS_CATALOG,
  isVoiceModuleEnabled,
  sanitizeVoiceArguments,
  createVoiceRouter,
};
