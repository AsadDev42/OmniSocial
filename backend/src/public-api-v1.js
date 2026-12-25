'use strict';

// PZ-095: OmniSocial Public REST API v1 (36 Endpoints) + Scoped API Keys + Streamable HTTP MCP (/api/mcp)
// Supports Bearer omni_live_... API keys, OAuth2 omni_oauth_... tokens, optional Ed25519 request signing
// (X-Omni-Agent-Sig / X-Omni-Nonce), per-key RPM rate limits, and Fail-Closed Trust Gate enforcement.

const crypto = require('node:crypto');
const { verifyToken } = require('./auth');
const { verifyOAuthAccessToken } = require('./oauth-provider');
const {
  getCatalogPayload,
  getChannelSpec,
  normalizePlatformName,
  validatePlatformMeta,
} = require('./channels/registry');
const {
  findNextOpenSlot,
  normalizeTimeZone,
  zonedToday,
  karachiToday,
  addDaysToIsoDate,
} = require('./scheduler');
const {
  isScopeAllowedForRole,
  getLiveWorkspaceRole,
  scopeCovers,
} = require('./agent-trust');
const { verifyBytes, sha256Hex } = require('./crypto-signer');
const { listRssFeeds, createRssFeed, pollFeedById } = require('./rss-poller');
const { listWebhooks, createWebhook, testWebhook, enqueueWebhookEvent } = require('./webhooks-dispatcher');
const { listShortLinks, createShortLink, getShortLinkStats } = require('./shortlinks');
const { postOut } = require('./mcp-core');
const { TEAM_VIDEO_CONFLICT } = require('./team-video-draft');

const DEFAULT_API_KEY_SCOPES = Object.freeze([
  'post.read',
  'post.draft',
  'post.review',
  'channel.read',
  'analytics.read',
  'slot.read',
  'rss.read',
  'webhook.read',
  'shortlink.read',
  'trust.read',
  'mcp.read',
  'mcp.write',
]);

const ALLOWED_API_KEY_SCOPES = Object.freeze([
  '*',
  'post.read',
  'post.draft',
  'post.review',
  'post.ready',
  'post.publish',
  'post.approve',
  'post.delete',
  'channel.read',
  'analytics.read',
  'queue.read',
  'slot.read',
  'rss.read',
  'rss.write',
  'webhook.read',
  'webhook.write',
  'shortlink.read',
  'shortlink.write',
  'trust.read',
  'trust.admin',
  'mcp.read',
  'mcp.write',
]);

const MAX_KEYS_PER_WORKSPACE = 50;

function sha256(val) {
  return crypto.createHash('sha256').update(String(val), 'utf8').digest('hex');
}

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(9).toString('hex')}`;
}

function safeJson(raw, fallback) {
  try { return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}

function buildOpenApiSpec(baseUrl = '') {
  const paths = {
    '/api/v1/openapi.json': { get: { summary: 'OpenAPI 3.1 specification manifest', tags: ['Meta'] } },
    '/api/v1/channels': { get: { summary: 'List all supported publishing channels and capabilities', tags: ['Channels'] } },
    '/api/v1/channels/{platform}/schema': { get: { summary: 'Get channel limits and platform_meta JSON Schema', tags: ['Channels'] } },
    '/api/v1/connections': { get: { summary: 'List workspace social connections (tokens redacted)', tags: ['Channels'] } },
    '/api/v1/posts': {
      get: { summary: 'List posts with optional status/platform filter', tags: ['Posts'] },
      post: { summary: 'Create a draft, review, or scheduled post (Trust-gated)', tags: ['Posts'] },
    },
    '/api/v1/posts/{id}': {
      get: { summary: 'Fetch a single post by ID', tags: ['Posts'] },
      patch: { summary: 'Update post content, schedule, or platform_meta (Trust-gated)', tags: ['Posts'] },
      delete: { summary: 'Delete a post by ID (Trust-gated)', tags: ['Posts'] },
    },
    '/api/v1/posts/{id}/schedule': { post: { summary: 'Schedule a post to ready status with date/time/timezone', tags: ['Posts'] } },
    '/api/v1/posts/{id}/reschedule': { patch: { summary: 'Reschedule a non-posted post (409 if already posted)', tags: ['Posts'] } },
    '/api/v1/posts/{id}/review': { post: { summary: 'Submit a post for internal review', tags: ['Posts'] } },
    '/api/v1/posts/{id}/approve': { post: { summary: 'Approve a review post to ready (Admin/Owner)', tags: ['Posts'] } },
    '/api/v1/slots/find-next': { post: { summary: 'Find the next open publishing slot for a channel', tags: ['Scheduling'] } },
    '/api/v1/customers': { get: { summary: 'List workspace customer/client groups', tags: ['Agency'] } },
    '/api/v1/channel-sets': { get: { summary: 'List workspace channel sets', tags: ['Agency'] } },
    '/api/v1/signatures': { get: { summary: 'List workspace post signatures', tags: ['Agency'] } },
    '/api/v1/tags': { get: { summary: 'List workspace color tags', tags: ['Agency'] } },
    '/api/v1/rss-feeds': {
      get: { summary: 'List workspace RSS/Atom auto-post feeds', tags: ['Automations'] },
      post: { summary: 'Create an SSRF-validated RSS/Atom feed', tags: ['Automations'] },
    },
    '/api/v1/rss-feeds/{id}/poll': { post: { summary: 'Trigger an immediate RSS/Atom poll', tags: ['Automations'] } },
    '/api/v1/webhooks': {
      get: { summary: 'List outbound webhooks (secrets redacted)', tags: ['Automations'] },
      post: { summary: 'Create an HMAC-SHA256 signed outbound webhook', tags: ['Automations'] },
    },
    '/api/v1/webhooks/{id}/test': { post: { summary: 'Send a signed test delivery to a webhook', tags: ['Automations'] } },
    '/api/v1/short-links': {
      get: { summary: 'List workspace shortlinks', tags: ['Shortlinks'] },
      post: { summary: 'Create a tracked /r/:slug or BYOK shortlink', tags: ['Shortlinks'] },
    },
    '/api/v1/short-links/{id}/stats': { get: { summary: 'Get zero-PII click stats for a shortlink', tags: ['Shortlinks'] } },
    '/api/v1/analytics/summary': { get: { summary: 'Latest verified analytics per platform and account', tags: ['Analytics'] } },
    '/api/v1/analytics/streak': { get: { summary: 'Current and longest confirmed posting streaks', tags: ['Analytics'] } },
    '/api/v1/trust/identities': { get: { summary: 'List Ed25519 agent identities and penalty trust scores', tags: ['Zero-Trust'] } },
    '/api/v1/trust/delegations': { get: { summary: 'List multi-hop cryptographic delegations', tags: ['Zero-Trust'] } },
    '/api/v1/trust/evidence': { get: { summary: 'Query immutable SHA-256 hash-chained evidence ledger', tags: ['Zero-Trust'] } },
    '/api/v1/trust/evidence/verify': { get: { summary: 'Verify workspace SHA-256 + Ed25519 evidence chain integrity', tags: ['Zero-Trust'] } },
    '/api/v1/trust/evidence/export': { get: { summary: 'Export offline compliance bundle JSON', tags: ['Zero-Trust'] } },
    '/api/v1/trust/traces': { get: { summary: 'List structured agent_trace_spans observability rows', tags: ['Zero-Trust'] } },
    '/api/v1/mcp/tools/call': { post: { summary: 'Invoke any of the 36 MCP tools directly over REST v1', tags: ['MCP'] } },
  };
  return {
    openapi: '3.1.0',
    info: {
      title: 'OmniSocial Public REST API v1',
      version: '1.0.0',
      description: 'Zero-trust governed social publishing, scheduling, RSS, webhooks, shortlinks, analytics, and MCP API.',
    },
    servers: baseUrl ? [{ url: baseUrl }] : [{ url: '/' }],
    components: {
      securitySchemes: {
        bearerApiKey: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'omni_live_... | omni_oauth_... | JWT',
        },
      },
    },
    security: [{ bearerApiKey: [] }],
    paths,
  };
}

function createKeyRateLimiter() {
  const buckets = new Map();
  return function checkRate(keyId, rpm) {
    const limit = Math.max(1, Math.min(6000, Number(rpm) || 60));
    const now = Date.now();
    const cutoff = now - 60000;
    let list = buckets.get(keyId);
    if (!list) {
      list = [];
      buckets.set(keyId, list);
    }
    while (list.length && list[0] <= cutoff) list.shift();
    if (list.length >= limit) {
      return { allowed: false, limit, remaining: 0, retryAfterSec: Math.max(1, Math.ceil((list[0] + 60000 - now) / 1000)) };
    }
    list.push(now);
    return { allowed: true, limit, remaining: Math.max(0, limit - list.length) };
  };
}

function verifyApiKeyToken(db, rawKey, now = new Date()) {
  if (typeof rawKey !== 'string' || !rawKey.startsWith('omni_live_')) return null;
  const hash = sha256(rawKey);
  const row = db.prepare('SELECT * FROM api_keys WHERE key_hash = ?').get(hash);
  if (!row || row.revoked_at) return null;
  if (row.expires_at && Date.parse(row.expires_at) <= now.getTime()) return null;
  // A key ends when its maker leaves the team.
  if (!getLiveWorkspaceRole(db, row.workspace_id, row.user_id)) return null;
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    userId: row.user_id,
    agentId: row.agent_id,
    name: row.name,
    keyPrefix: row.key_prefix,
    scopes: safeJson(row.scopes_json, []),
    channelConstraints: safeJson(row.channel_constraints_json, ['*']),
    rateLimitRpm: Number(row.rate_limit_rpm || 60),
    expiresAt: row.expires_at,
  };
}

function registerPublicApiV1(app, db, {
  requireAuth,
  resolveWorkspaceFor,
  jwtSecret,
  encryptionKey,
  trustEngine,
  mcpEngine,
  fetchImpl,
  lookupImpl,
}) {
  const checkKeyRate = createKeyRateLimiter();
  const seenHttpNonces = new Map();

  function verifyEd25519HttpHeaders(req, agentId, workspaceId) {
    const sig = req.headers['x-omni-agent-sig'];
    const nonce = req.headers['x-omni-nonce'];
    if (!sig && !nonce) return { present: false, ok: true };
    if (typeof sig !== 'string' || !sig.trim() || typeof nonce !== 'string' || !nonce.trim()) {
      return { present: true, ok: false, error: 'Both X-Omni-Agent-Sig and X-Omni-Nonce headers are required when signing requests.' };
    }
    const targetAgentId = (typeof req.headers['x-omni-agent-id'] === 'string' && req.headers['x-omni-agent-id'].trim()) || agentId;
    if (!targetAgentId) {
      return { present: true, ok: false, error: 'No agent identity bound for Ed25519 signature verification.' };
    }
    const agentRow = db.prepare('SELECT * FROM agent_identities WHERE workspace_id = ? AND id = ?').get(workspaceId, targetAgentId);
    if (!agentRow || agentRow.revoked_at) {
      return { present: true, ok: false, error: 'Signing agent identity is unknown or revoked.' };
    }
    const nowMs = Date.now();
    const nonceKey = `${workspaceId}:${targetAgentId}:${nonce}`;
    const existingExp = seenHttpNonces.get(nonceKey);
    if (existingExp && existingExp > nowMs) {
      return { present: true, ok: false, error: 'Replayed X-Omni-Nonce header rejected.' };
    }
    const rawBody = req.method === 'GET' || req.method === 'HEAD' || req.body === undefined
      ? ''
      : (typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
    const bodyHash = sha256Hex(rawBody);
    const reqPath = req.originalUrl || req.url;
    const signingInput = `${req.method.toUpperCase()}\n${reqPath}\n${nonce}\n${bodyHash}`;
    const valid = verifyBytes(agentRow.alg, agentRow.public_key_pem, sig.trim(), Buffer.from(signingInput, 'utf8'));
    if (!valid) {
      return { present: true, ok: false, error: 'Invalid X-Omni-Agent-Sig cryptographic request signature.' };
    }
    if (seenHttpNonces.size > 4096) seenHttpNonces.clear();
    seenHttpNonces.set(nonceKey, nowMs + 5 * 60 * 1000);
    return { present: true, ok: true, agentId: targetAgentId, signedHeaderProof: true };
  }

  function parseDelegationHeader(req) {
    const raw = req.headers['x-omni-delegation-chain'];
    if (typeof raw !== 'string' || !raw.trim()) return null;
    try {
      const jsonStr = raw.trim().startsWith('[')
        ? raw.trim()
        : Buffer.from(raw.trim(), 'base64url').toString('utf8');
      const parsed = JSON.parse(jsonStr);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  // Unified Auth Middleware for /api/v1/* and /api/mcp (API Key OR OAuth2 Token OR User JWT)
  function requireApiV1Auth(req, res, next) {
    const auth = req.headers && typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Authorization: Bearer <omni_live_... | omni_oauth_... | jwt> required.' });
    }

    // 1. Scoped API Key (omni_live_...)
    if (token.startsWith('omni_live_')) {
      const keyInfo = verifyApiKeyToken(db, token);
      if (!keyInfo) return res.status(401).json({ error: 'API key is invalid, expired, or revoked.' });
      const rl = checkKeyRate(keyInfo.id, keyInfo.rateLimitRpm);
      res.set('X-RateLimit-Limit', String(rl.limit));
      res.set('X-RateLimit-Remaining', String(rl.remaining));
      if (!rl.allowed) {
        res.set('Retry-After', String(rl.retryAfterSec));
        return res.status(429).json({ error: 'API key rate limit exceeded.', retry_after_seconds: rl.retryAfterSec });
      }
      const sigCheck = verifyEd25519HttpHeaders(req, keyInfo.agentId, keyInfo.workspaceId);
      if (!sigCheck.ok) return res.status(401).json({ error: sigCheck.error });

      try {
        db.prepare('UPDATE api_keys SET last_used_at = ? WHERE id = ?').run(new Date().toISOString(), keyInfo.id);
      } catch { /* non-fatal */ }

      req.apiAuth = {
        mode: 'api_key',
        keyId: keyInfo.id,
        userId: keyInfo.userId,
        workspaceId: keyInfo.workspaceId,
        agentId: sigCheck.agentId || keyInfo.agentId,
        scopes: keyInfo.scopes,
        channelConstraints: keyInfo.channelConstraints,
        delegationChain: parseDelegationHeader(req),
        signedHeaderProof: Boolean(sigCheck.signedHeaderProof),
      };
      req.userId = keyInfo.userId;
      return next();
    }

    // 2. OAuth2 Access Token (omni_oauth_...)
    if (token.startsWith('omni_oauth_')) {
      const oauth = verifyOAuthAccessToken(db, token);
      if (!oauth) return res.status(401).json({ error: 'OAuth access token is invalid, expired, or revoked.' });
      const sigCheck = verifyEd25519HttpHeaders(req, oauth.agentId, oauth.workspaceId);
      if (!sigCheck.ok) return res.status(401).json({ error: sigCheck.error });
      req.apiAuth = {
        mode: 'oauth',
        tokenId: oauth.tokenId,
        userId: oauth.userId,
        workspaceId: oauth.workspaceId,
        agentId: sigCheck.agentId || oauth.agentId,
        scopes: oauth.scopes,
        channelConstraints: ['*'],
        delegationChain: parseDelegationHeader(req),
        signedHeaderProof: Boolean(sigCheck.signedHeaderProof),
      };
      req.userId = oauth.userId;
      return next();
    }

    // 3. Standard User JWT session token
    const payload = verifyToken(token, jwtSecret);
    if (!payload || !payload.sub) {
      return res.status(401).json({ error: 'Invalid or expired bearer token.' });
    }
    const user = db.prepare('SELECT id, token_version FROM users WHERE id = ?').get(payload.sub);
    if (!user || Number(user.token_version || 0) !== Number(payload.tv || 0)) {
      return res.status(401).json({ error: 'Session token is no longer active.' });
    }
    const rawWs = (req.query && req.query.workspace_id) || (req.body && req.body.workspace_id);
    let wsId = null;
    if (rawWs !== undefined && rawWs !== null && String(rawWs).trim() !== '') {
      const parsedWs = Number(rawWs);
      if (!Number.isInteger(parsedWs) || parsedWs < 1 || !getLiveWorkspaceRole(db, parsedWs, user.id)) {
        return res.status(403).json({ error: 'Not a member of the requested workspace.' });
      }
      wsId = parsedWs;
    } else {
      const first = db.prepare("SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' ORDER BY workspace_id ASC LIMIT 1").get(user.id);
      wsId = first ? first.workspace_id : null;
    }
    const sigCheck = wsId ? verifyEd25519HttpHeaders(req, null, wsId) : { ok: true };
    if (!sigCheck.ok) return res.status(401).json({ error: sigCheck.error });

    req.apiAuth = {
      mode: 'jwt',
      userId: user.id,
      workspaceId: wsId,
      agentId: sigCheck.agentId || null,
      scopes: ['*'],
      channelConstraints: ['*'],
      delegationChain: parseDelegationHeader(req),
      signedHeaderProof: Boolean(sigCheck.signedHeaderProof),
    };
    req.userId = user.id;
    return next();
  }

  function requireScope(scope) {
    return (req, res, next) => {
      if (!req.apiAuth) return res.status(401).json({ error: 'Unauthorized.' });
      if (!scopeCovers(req.apiAuth.scopes, scope)) {
        return res.status(403).json({ error: `Insufficient scope: requires "${scope}".` });
      }
      return next();
    };
  }

  function baseOriginOf(req) {
    return `${req.protocol || 'http'}://${(typeof req.get === 'function' && req.get('host')) || '127.0.0.1:3000'}`;
  }

  const API_ROLE_RANK = { viewer: 1, editor: 2, admin: 3, owner: 4 };
  // The same rule as in the app: an editor changes only their own posts, and never one that is out.
  function editorMayNot(req, res, post, { deleting = false } = {}) {
    if (getLiveWorkspaceRole(db, req.apiAuth.workspaceId, req.apiAuth.userId) !== 'editor') return false;
    if (post.author_id !== req.apiAuth.userId && post.user_id !== req.apiAuth.userId) {
      res.status(403).json({ error: 'Editors can only change their own posts.' });
      return true;
    }
    if (post.status === 'posted' && !deleting) {
      res.status(403).json({ error: 'Only an admin or owner can change a posted record.' });
      return true;
    }
    return false;
  }
  // An approval counts for what was approved. After a change by an editor the post goes back to review.
  function backToReviewAfterEditor(req, post) {
    if (post.status !== 'ready' || getLiveWorkspaceRole(db, req.apiAuth.workspaceId, req.apiAuth.userId) !== 'editor') return;
    db.prepare("UPDATE posts SET status = 'review', approved_by = NULL WHERE id = ? AND status = 'ready'").run(post.id);
  }

  function gateApiWrite(req, res, { actionType, requiredScope, channelKey = null, intent = {}, minRole = 'editor' }) {
    const auth = req.apiAuth;
    const wsId = auth.workspaceId;
    const traceId = req.requestId || `trc_${crypto.randomBytes(8).toString('hex')}`;
    if (!wsId) {
      res.status(400).json({ error: 'A workspace context is required for API v1 writes.' });
      return null;
    }
    const role = getLiveWorkspaceRole(db, wsId, auth.userId);
    if (!role || API_ROLE_RANK[role] < API_ROLE_RANK[minRole]) {
      res.status(403).json({ error: minRole === 'admin' ? 'Admin or owner role required.' : 'Editor, admin, or owner role required.' });
      return null;
    }
    if (!auth.agentId) {
      // JWT call without explicit agentId: still commit immutable evidence under user principal
      const intentRecord = trustEngine.ledger.appendRecord({
        chainScope: `ws:${wsId}`,
        traceId,
        agentId: `api:user:${auth.userId}`,
        actionType: `${actionType}.intent`,
        intent: { action_type: actionType, required_scope: requiredScope, channel_key: channelKey, payload: intent },
        authorizationProofHash: sha256Hex(`ws:${wsId}:user:${auth.userId}:${traceId}`),
        decision: 'ALLOW',
        outcome: null,
      });
      return { wsId, agentId: `api:user:${auth.userId}`, traceId, evidenceRecord: intentRecord, isUserSession: true };
    }

    const gate = trustEngine.verifyAndGateAction({
      workspaceId: wsId,
      agentId: auth.agentId,
      actionType,
      requiredScope,
      channelKey,
      intent,
      identityProof: {
        mode: 'server_bridge',
        allowElevatedBridge: auth.signedHeaderProof || auth.mode === 'api_key',
        nonce: crypto.randomBytes(12).toString('hex'),
      },
      delegationChain: auth.delegationChain,
      traceId,
    });
    if (!gate.authorized) {
      enqueueWebhookEvent(db, {
        workspaceId: wsId,
        eventType: 'agent.trust_alert',
        payload: { agent_id: auth.agentId, action_type: actionType, reason: gate.reason, trace_id: traceId },
      });
      res.status(403).json({
        error: `Trust Gate denied ${actionType}: ${gate.reason}`,
        code: 'TRUST_GATE_DENIED',
        reason: gate.reason,
        checks: gate.checks,
        trust: gate.trust,
        trace_id: traceId,
      });
      return null;
    }
    return { wsId, agentId: auth.agentId, traceId, evidenceRecord: gate.evidenceRecord, isUserSession: false };
  }

  function finishApiOutcome(gateCtx, actionType, outcome, achieved = true) {
    if (!gateCtx) return;
    const intentHash = gateCtx.evidenceRecord && gateCtx.evidenceRecord.record_hash;
    try {
      if (!gateCtx.isUserSession) {
        trustEngine.recordActionOutcome({
          workspaceId: gateCtx.wsId,
          agentId: gateCtx.agentId,
          actionType,
          intentRecordHash: intentHash,
          outcome,
          achieved,
          traceId: gateCtx.traceId,
        });
      } else {
        trustEngine.ledger.appendRecord({
          chainScope: `ws:${gateCtx.wsId}`,
          traceId: gateCtx.traceId,
          agentId: gateCtx.agentId,
          actionType: `${actionType}.outcome`,
          intent: { intent_record_hash: intentHash || null },
          authorizationProofHash: intentHash || sha256Hex(gateCtx.traceId),
          decision: achieved ? 'SUCCEEDED' : 'FAILED',
          outcome,
        });
      }
    } catch { /* non-fatal */ }
  }

  // =========================================================================
  // 1. Scoped Workspace API Key Management (/api/api-keys) — JWT session auth
  // =========================================================================
  app.get('/api/api-keys', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const rows = db.prepare(
      `SELECT id, workspace_id, user_id, agent_id, name, key_prefix, scopes_json,
              channel_constraints_json, rate_limit_rpm, last_used_at, expires_at, revoked_at, created_at
       FROM api_keys WHERE workspace_id = ? ORDER BY created_at DESC, id DESC`
    ).all(ctx.ws.id);
    const apiKeys = rows.map((r) => ({
      id: r.id,
      workspace_id: r.workspace_id,
      user_id: r.user_id,
      agent_id: r.agent_id,
      name: r.name,
      key_prefix: r.key_prefix,
      scopes: safeJson(r.scopes_json, []),
      channel_constraints: safeJson(r.channel_constraints_json, ['*']),
      rate_limit_rpm: Number(r.rate_limit_rpm || 60),
      last_used_at: r.last_used_at || null,
      expires_at: r.expires_at || null,
      revoked_at: r.revoked_at || null,
      created_at: r.created_at,
    }));
    res.json({ ok: true, workspace_id: ctx.ws.id, api_keys: apiKeys, total: apiKeys.length });
  });

  app.post('/api/api-keys', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name || name.length > 100) {
      return res.status(400).json({ error: 'API key name must be 1-100 characters.' });
    }
    const count = db.prepare('SELECT COUNT(*) AS n FROM api_keys WHERE workspace_id = ? AND revoked_at IS NULL').get(ctx.ws.id).n;
    if (count >= MAX_KEYS_PER_WORKSPACE) {
      return res.status(400).json({ error: `Maximum of ${MAX_KEYS_PER_WORKSPACE} active API keys per workspace reached.` });
    }
    const rawScopes = Array.isArray(body.scopes) && body.scopes.length ? body.scopes : [...DEFAULT_API_KEY_SCOPES];
    const cleanScopes = [...new Set(rawScopes.map((s) => String(s || '').trim()).filter(Boolean))];
    if (!cleanScopes.every((s) => ALLOWED_API_KEY_SCOPES.includes(s))) {
      return res.status(400).json({ error: `Unsupported scope requested. Allowed: ${ALLOWED_API_KEY_SCOPES.join(', ')}` });
    }
    const liveRole = getLiveWorkspaceRole(db, ctx.ws.id, req.userId);
    for (const s of cleanScopes) {
      if (!isScopeAllowedForRole(liveRole, s)) {
        return res.status(403).json({ error: `Your workspace role (${liveRole}) cannot grant scope "${s}".` });
      }
    }
    const channelConstraints = Array.isArray(body.channel_constraints) && body.channel_constraints.length
      ? [...new Set(body.channel_constraints.map((c) => String(c || '').trim()).filter(Boolean))].slice(0, 50)
      : ['*'];
    const rpm = Number.isInteger(body.rate_limit_rpm) && body.rate_limit_rpm >= 1 && body.rate_limit_rpm <= 6000
      ? body.rate_limit_rpm
      : 60;
    const ttlDays = Number.isFinite(Number(body.ttl_days)) && Number(body.ttl_days) > 0 && Number(body.ttl_days) <= 90
      ? Number(body.ttl_days)
      : 90;

    // Automatically bridge API key to a real Ed25519 agent identity!
    const issuedAgent = trustEngine.issueAgentIdentity({
      workspaceId: ctx.ws.id,
      ownerUserId: req.userId,
      name: `API Key: ${name}`.slice(0, 120),
      agentType: 'api_key',
      scopes: cleanScopes,
      channelConstraints,
      ttlDays,
      serverManaged: true,
      autonomousPublishOptIn: false,
    });

    const id = makeId('key');
    const secret = `omni_live_${crypto.randomBytes(24).toString('hex')}`;
    const keyPrefix = secret.slice(0, 16);
    const nowIso = new Date().toISOString();
    const expiresAt = issuedAgent.agent.expires_at;

    db.prepare(
      `INSERT INTO api_keys (
         id, workspace_id, user_id, agent_id, name, key_prefix, key_hash,
         scopes_json, channel_constraints_json, rate_limit_rpm, last_used_at, expires_at, revoked_at, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, NULL, ?)`
    ).run(
      id, ctx.ws.id, req.userId, issuedAgent.agent.id, name, keyPrefix, sha256(secret),
      JSON.stringify(cleanScopes), JSON.stringify(channelConstraints), rpm, expiresAt, nowIso
    );

    res.status(201).json({
      ok: true,
      api_key: {
        id,
        workspace_id: ctx.ws.id,
        user_id: req.userId,
        agent_id: issuedAgent.agent.id,
        name,
        key_prefix: keyPrefix,
        scopes: cleanScopes,
        channel_constraints: channelConstraints,
        rate_limit_rpm: rpm,
        last_used_at: null,
        expires_at: expiresAt,
        revoked_at: null,
        created_at: nowIso,
      },
      secret,
      warning: 'Store this key now; it will not be shown again.',
    });
  });

  app.delete('/api/api-keys/:id', requireAuth, (req, res) => {
    const id = String(req.params.id || '').trim();
    const row = db.prepare('SELECT * FROM api_keys WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'API key not found.' });
    const role = getLiveWorkspaceRole(db, row.workspace_id, req.userId);
    if (!role || (role !== 'owner' && role !== 'admin' && row.user_id !== req.userId)) {
      return res.status(403).json({ error: 'Not authorized to revoke this API key.' });
    }
    const nowIso = new Date().toISOString();
    db.prepare('UPDATE api_keys SET revoked_at = ? WHERE id = ?').run(nowIso, row.id);
    if (row.agent_id) {
      try { trustEngine.revokeAgentIdentity(row.workspace_id, row.agent_id, 'api_key_revoked'); } catch { /* ignore */ }
    }
    res.json({ ok: true, revoked: true, id: row.id });
  });

  // =========================================================================
  // 2. Streamable HTTP MCP (/api/mcp) & SSE Stream (/api/mcp/sse)
  // =========================================================================
  app.post('/api/mcp', requireApiV1Auth, async (req, res, next) => {
    try {
      const auth = req.apiAuth;
      const sessionId = req.headers['mcp-session-id'] || makeId('mcps');
      res.set('Mcp-Session-Id', String(sessionId));
      const rpcOut = await mcpEngine.handleJsonRpc(req.body, {
        userId: auth.userId,
        workspaceId: auth.workspaceId,
        agentId: auth.agentId,
        tokenScopes: auth.mode === 'jwt' ? null : auth.scopes,
        delegationChain: auth.delegationChain,
        allowElevatedBridge: auth.signedHeaderProof || auth.mode === 'api_key',
        baseOrigin: baseOriginOf(req),
        traceId: req.requestId || `trc_${crypto.randomBytes(8).toString('hex')}`,
      });
      if (rpcOut === null) return res.status(202).end();
      const accept = String(req.headers.accept || '');
      if (accept.includes('text/event-stream') && !accept.includes('application/json')) {
        res.set('Content-Type', 'text/event-stream; charset=utf-8');
        res.set('Cache-Control', 'no-cache, no-transform');
        return res.status(200).send(`event: message\ndata: ${JSON.stringify(rpcOut)}\n\n`);
      }
      return res.status(200).json(rpcOut);
    } catch (err) {
      return next(err);
    }
  });

  const handleMcpSse = (req, res) => {
    const sessionId = req.headers['mcp-session-id'] || makeId('mcps');
    res.status(200);
    res.set('Content-Type', 'text/event-stream; charset=utf-8');
    res.set('Cache-Control', 'no-cache, no-transform');
    res.set('Connection', 'keep-alive');
    res.set('Mcp-Session-Id', String(sessionId));
    res.write(`event: endpoint\ndata: ${JSON.stringify({ endpoint: '/api/mcp', session_id: sessionId })}\n\n`);
    res.write(`event: ready\ndata: ${JSON.stringify({ ok: true, tools_count: mcpEngine.TOOLS.length, widgets_count: 4 })}\n\n`);
    if (String(req.query.once || '') === '1') {
      return res.end();
    }
    const heartbeat = setInterval(() => {
      try { res.write(': keepalive\n\n'); } catch { clearInterval(heartbeat); }
    }, 25000);
    heartbeat.unref();
    req.on('close', () => clearInterval(heartbeat));
  };
  app.get('/api/mcp', requireApiV1Auth, handleMcpSse);
  app.get('/api/mcp/sse', requireApiV1Auth, handleMcpSse);

  // =========================================================================
  // 3. Public REST API v1 (/api/v1/* — 36 endpoints)
  // =========================================================================

  // #1 OpenAPI 3.1 Manifest (publicly discoverable)
  app.get('/api/v1/openapi.json', (req, res) => {
    res.json(buildOpenApiSpec(baseOriginOf(req)));
  });

  // #2 Channels Catalog
  app.get('/api/v1/channels', requireApiV1Auth, requireScope('channel.read'), (req, res) => {
    const platforms = getCatalogPayload();
    res.json({ ok: true, count: platforms.length, platforms });
  });

  // #3 Single Channel Schema
  app.get('/api/v1/channels/:platform/schema', requireApiV1Auth, requireScope('channel.read'), (req, res) => {
    const spec = getChannelSpec(req.params.platform);
    if (!spec) return res.status(404).json({ error: `Unknown channel: ${req.params.platform}` });
    res.json({ ok: true, platform: spec });
  });

  // #4 Social Connections (tokens never returned)
  app.get('/api/v1/connections', requireApiV1Auth, requireScope('channel.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const rows = wsId
      ? db.prepare(
          `SELECT id, workspace_id, provider, platform, handle, status, custom_name, disabled,
                  customer_id, token_expires_at, connected_at, last_checked_at
           FROM social_connections WHERE workspace_id = ? ORDER BY platform, handle, id`
        ).all(wsId)
      : [];
    res.json({ ok: true, workspace_id: wsId, connections: rows.map((r) => ({ ...r, disabled: Boolean(r.disabled) })), total: rows.length });
  });

  // #5 List Posts
  app.get('/api/v1/posts', requireApiV1Auth, requireScope('post.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const where = wsId ? ['workspace_id = ?'] : ['user_id = ? AND workspace_id IS NULL'];
    const params = [wsId || req.apiAuth.userId];
    if (req.query.status && ['draft', 'review', 'ready', 'posted'].includes(String(req.query.status))) {
      where.push('status = ?');
      params.push(String(req.query.status));
    }
    if (req.query.platform) {
      const p = normalizePlatformName(String(req.query.platform));
      if (!p) return res.status(400).json({ error: 'Invalid platform filter.' });
      where.push('platform = ?');
      params.push(p);
    }
    const whereSql = where.join(' AND ');
    const total = db.prepare(`SELECT COUNT(*) AS n FROM posts WHERE ${whereSql}`).get(...params).n;
    const rows = db.prepare(`SELECT * FROM posts WHERE ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
    res.json({ ok: true, workspace_id: wsId, posts: rows.map(postOut), total, limit, offset });
  });

  const handleStreakV1 = (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const tz = req.query.timezone ? (normalizeTimeZone(String(req.query.timezone)) || 'Asia/Karachi') : 'Asia/Karachi';
    const today = zonedToday(tz);
    const rows = wsId
      ? db.prepare("SELECT DISTINCT date FROM posts WHERE workspace_id = ? AND status = 'posted' AND date != '' ORDER BY date DESC").all(wsId)
      : db.prepare("SELECT DISTINCT date FROM posts WHERE user_id = ? AND workspace_id IS NULL AND status = 'posted' AND date != '' ORDER BY date DESC").all(req.apiAuth.userId);
    const dates = rows.map((r) => r.date).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
    const set = new Set(dates);
    const postedToday = set.has(today);
    let current = 0;
    let cur = postedToday ? today : addDaysToIsoDate(today, -1);
    while (cur && set.has(cur)) { current += 1; cur = addDaysToIsoDate(cur, -1); }
    let longest = 0;
    const asc = [...set].sort();
    let run = 0;
    for (let i = 0; i < asc.length; i++) {
      run = i === 0 || asc[i] === addDaysToIsoDate(asc[i - 1], 1) ? run + 1 : 1;
      if (run > longest) longest = run;
    }
    res.json({
      ok: true,
      workspace_id: wsId,
      timezone: tz,
      current_streak: current,
      longest_streak: longest,
      total_posted: dates.length,
      posted_today: postedToday,
      last_posted_date: dates[0] || null,
    });
  };
  // Register /api/v1/posts/streak BEFORE /api/v1/posts/:id so "streak" is never captured as :id
  app.get('/api/v1/posts/streak', requireApiV1Auth, requireScope('analytics.read'), handleStreakV1);

  // #6 Get Single Post
  app.get('/api/v1/posts/:id', requireApiV1Auth, requireScope('post.read'), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid post ID.' });
    const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'Post not found.' });
    if (row.workspace_id ? row.workspace_id !== req.apiAuth.workspaceId : row.user_id !== req.apiAuth.userId) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    res.json({ ok: true, post: postOut(row) });
  });

  // #7 Create Post
  app.post('/api/v1/posts', requireApiV1Auth, (req, res) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const platform = normalizePlatformName(String(b.platform || ''));
    if (!platform) return res.status(400).json({ error: 'Valid platform is required.' });
    const text = typeof b.text === 'string' ? b.text : '';
    if (!text.trim() || text.length > 70000) return res.status(400).json({ error: 'text must be 1-70,000 characters.' });
    const status = typeof b.status === 'string' && ['draft', 'review', 'ready'].includes(b.status) ? b.status : 'draft';
    if (b.status && !['draft', 'review', 'ready'].includes(b.status)) {
      return res.status(400).json({ error: 'status must be draft, review, or ready.' });
    }
    const date = typeof b.date === 'string' ? b.date.trim() : '';
    const time = typeof b.time === 'string' ? b.time.trim() : '';
    if (status === 'ready' && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'date (YYYY-MM-DD) is required when status is ready.' });
    }
    const timezone = b.timezone ? normalizeTimeZone(String(b.timezone)) : 'Asia/Karachi';
    if (!timezone) return res.status(400).json({ error: 'Invalid IANA timezone.' });
    const account = typeof b.account === 'string' ? b.account.trim().slice(0, 120) : '';
    const comment = typeof b.comment === 'string' ? b.comment.slice(0, 5000) : '';
    const media = typeof b.media === 'string' ? b.media.trim().slice(0, 500) : '';
    const metaVal = validatePlatformMeta(platform, b.platform_meta);
    if (!metaVal.ok) return res.status(400).json({ error: metaVal.error });

    const reqScope = status === 'ready' ? 'post.ready' : status === 'review' ? 'post.review' : 'post.draft';
    if (!scopeCovers(req.apiAuth.scopes, reqScope)) {
      return res.status(403).json({ error: `Insufficient scope: requires "${reqScope}".` });
    }
    const role = getLiveWorkspaceRole(db, req.apiAuth.workspaceId, req.apiAuth.userId);
    if (!role || role === 'viewer') return res.status(403).json({ error: 'Editor, admin, or owner role required.' });
    if (role === 'editor' && status === 'ready') {
      return res.status(403).json({ error: 'Editors cannot set status ready directly; submit for review.' });
    }

    const gateCtx = gateApiWrite(req, res, {
      actionType: 'api.post.create',
      requiredScope: reqScope,
      channelKey: account ? `${platform}:${account}` : platform,
      intent: { platform, account, status, date, time, timezone },
    });
    if (!gateCtx) return;

    const info = db.prepare(
      `INSERT INTO posts (
         user_id, platform, account, text, comment, media, date, time, status,
         workspace_id, author_id, approved_by, post_type, timezone, platform_meta, creation_method, sort_order
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'api',
         (SELECT MIN(100000000, COALESCE(MAX(sort_order), -1) + 1) FROM posts WHERE workspace_id = ?))`
    ).run(
      req.apiAuth.userId, platform, account, text, comment, media, date, time, status,
      gateCtx.wsId, req.apiAuth.userId, status === 'ready' ? req.apiAuth.userId : null,
      typeof b.post_type === 'string' && ['post', 'reel', 'story', 'carousel', 'video', 'text'].includes(b.post_type) ? b.post_type : 'post',
      timezone, metaVal.json, gateCtx.wsId
    );
    const created = postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(info.lastInsertRowid)));
    finishApiOutcome(gateCtx, 'api.post.create', { post_id: created.id, status: created.status }, true);
    if (status === 'review') {
      enqueueWebhookEvent(db, {
        workspaceId: gateCtx.wsId,
        eventType: 'post.review_requested',
        payload: { post_id: created.id, platform, account, status },
      });
    }
    res.status(201).json({ ok: true, post: created });
  });

  // #8 Update Post
  app.patch('/api/v1/posts/:id', requireApiV1Auth, requireScope('post.draft'), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid post ID.' });
    const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    if (!existing || existing.workspace_id !== req.apiAuth.workspaceId) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    if (editorMayNot(req, res, existing)) return;
    const nextText = typeof b.text === 'string' && b.text.trim() ? b.text : existing.text;
    const nextComment = b.comment !== undefined ? String(b.comment || '').slice(0, 5000) : existing.comment;
    const nextMedia = b.media !== undefined ? String(b.media || '').trim().slice(0, 500) : existing.media;
    if (existing.team_video_asset_id && nextMedia)
      return res.status(409).json({ code: 'team_video_draft_only', error: TEAM_VIDEO_CONFLICT });
    const nextDate = b.date !== undefined ? String(b.date || '').trim() : existing.date;
    const nextTime = b.time !== undefined ? String(b.time || '').trim() : existing.time;
    const nextTz = b.timezone ? (normalizeTimeZone(String(b.timezone)) || existing.timezone) : existing.timezone;
    let nextMeta = existing.platform_meta || '{}';
    if (b.platform_meta !== undefined) {
      const mv = validatePlatformMeta(existing.platform, b.platform_meta);
      if (!mv.ok) return res.status(400).json({ error: mv.error });
      nextMeta = mv.json;
    }

    const gateCtx = gateApiWrite(req, res, {
      actionType: 'api.post.update',
      requiredScope: existing.status === 'ready' ? 'post.ready' : 'post.draft',
      channelKey: existing.account ? `${existing.platform}:${existing.account}` : existing.platform,
      intent: { post_id: id },
    });
    if (!gateCtx) return;

    db.prepare(
      `UPDATE posts SET text = ?, comment = ?, media = ?, date = ?, time = ?, timezone = ?,
         platform_meta = ?, updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?`
    ).run(nextText, nextComment, nextMedia, nextDate, nextTime, nextTz, nextMeta, id);
    backToReviewAfterEditor(req, existing);
    const updated = postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(id));
    finishApiOutcome(gateCtx, 'api.post.update', { post_id: id }, true);
    res.json({ ok: true, post: updated });
  });

  // #9 Delete Post
  app.delete('/api/v1/posts/:id', requireApiV1Auth, requireScope('post.delete'), (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid post ID.' });
    const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    if (!existing || existing.workspace_id !== req.apiAuth.workspaceId) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    if (editorMayNot(req, res, existing, { deleting: true })) return;
    const gateCtx = gateApiWrite(req, res, {
      actionType: 'api.post.delete',
      requiredScope: 'post.delete',
      channelKey: existing.account ? `${existing.platform}:${existing.account}` : existing.platform,
      intent: { post_id: id },
    });
    if (!gateCtx) return;

    db.prepare('DELETE FROM posts WHERE id = ?').run(id);
    finishApiOutcome(gateCtx, 'api.post.delete', { post_id: id, deleted: true }, true);
    res.json({ ok: true, deleted: true, id });
  });

  // #10 Schedule Post (status -> ready)
  app.post('/api/v1/posts/:id/schedule', requireApiV1Auth, requireScope('post.ready'), (req, res) => {
    const id = Number(req.params.id);
    const existing = Number.isInteger(id) && id > 0 ? db.prepare('SELECT * FROM posts WHERE id = ?').get(id) : null;
    if (!existing || existing.workspace_id !== req.apiAuth.workspaceId) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    const role = getLiveWorkspaceRole(db, req.apiAuth.workspaceId, req.apiAuth.userId);
    if (!role || !['admin', 'owner'].includes(role)) {
      return res.status(403).json({ error: 'Admin or owner permission required to schedule posts as ready.' });
    }
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const date = typeof b.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.date.trim()) ? b.date.trim() : existing.date;
    if (!date) return res.status(400).json({ error: 'date (YYYY-MM-DD) is required to schedule.' });
    const time = typeof b.time === 'string' && /^\d{2}:\d{2}$/.test(b.time.trim()) ? b.time.trim() : (existing.time || '09:00');
    const tz = b.timezone ? normalizeTimeZone(String(b.timezone)) : (existing.timezone || 'Asia/Karachi');
    if (!tz) return res.status(400).json({ error: 'Invalid IANA timezone.' });

    if (existing.team_video_asset_id)
      return res.status(409).json({ code: 'team_video_draft_only', error: TEAM_VIDEO_CONFLICT });
    const gateCtx = gateApiWrite(req, res, {
      actionType: 'api.post.schedule',
      requiredScope: 'post.ready',
      channelKey: existing.account ? `${existing.platform}:${existing.account}` : existing.platform,
      intent: { post_id: id, date, time, timezone: tz },
    });
    if (!gateCtx) return;

    db.prepare(
      `UPDATE posts SET status = 'ready', date = ?, time = ?, timezone = ?, approved_by = ?,
         updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?`
    ).run(date, time, tz, req.apiAuth.userId, id);
    const scheduled = postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(id));
    finishApiOutcome(gateCtx, 'api.post.schedule', { post_id: id, date, time, timezone: tz }, true);
    res.json({ ok: true, post: scheduled });
  });

  // #11 Reschedule Post (409 on posted)
  app.patch('/api/v1/posts/:id/reschedule', requireApiV1Auth, requireScope('post.draft'), (req, res) => {
    const id = Number(req.params.id);
    const existing = Number.isInteger(id) && id > 0 ? db.prepare('SELECT * FROM posts WHERE id = ?').get(id) : null;
    if (!existing || existing.workspace_id !== req.apiAuth.workspaceId) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    if (existing.status === 'posted') {
      return res.status(409).json({ code: 'POST_ALREADY_PUBLISHED', error: 'Already posted records cannot be rescheduled.' });
    }
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const date = typeof b.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.date.trim()) ? b.date.trim() : '';
    if (!date) return res.status(400).json({ error: 'Valid date (YYYY-MM-DD) is required.' });
    const time = typeof b.time === 'string' && /^\d{2}:\d{2}$/.test(b.time.trim()) ? b.time.trim() : (existing.time || '09:00');
    const tz = b.timezone ? normalizeTimeZone(String(b.timezone)) : (existing.timezone || 'Asia/Karachi');
    if (!tz) return res.status(400).json({ error: 'Invalid IANA timezone.' });

    if (editorMayNot(req, res, existing)) return;
    const gateCtx = gateApiWrite(req, res, {
      actionType: 'api.post.reschedule',
      requiredScope: existing.status === 'ready' ? 'post.ready' : 'post.draft',
      channelKey: existing.account ? `${existing.platform}:${existing.account}` : existing.platform,
      intent: { post_id: id, date, time, timezone: tz },
    });
    if (!gateCtx) return;

    db.prepare(
      `UPDATE posts SET date = ?, time = ?, timezone = ?, updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?`
    ).run(date, time, tz, id);
    backToReviewAfterEditor(req, existing);
    const updated = postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(id));
    finishApiOutcome(gateCtx, 'api.post.reschedule', { post_id: id, date, time }, true);
    res.json({ ok: true, post: updated });
  });

  // #12 Submit Post for Review
  app.post('/api/v1/posts/:id/review', requireApiV1Auth, requireScope('post.review'), (req, res) => {
    const id = Number(req.params.id);
    const existing = Number.isInteger(id) && id > 0 ? db.prepare('SELECT * FROM posts WHERE id = ?').get(id) : null;
    if (!existing || existing.workspace_id !== req.apiAuth.workspaceId) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    if (existing.team_video_asset_id)
      return res.status(409).json({ code: 'team_video_draft_only', error: TEAM_VIDEO_CONFLICT });
    if (editorMayNot(req, res, existing)) return;
    const gateCtx = gateApiWrite(req, res, {
      actionType: 'api.post.review',
      requiredScope: 'post.review',
      channelKey: existing.account ? `${existing.platform}:${existing.account}` : existing.platform,
      intent: { post_id: id },
    });
    if (!gateCtx) return;

    db.prepare("UPDATE posts SET status = 'review', approved_by = NULL, updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?").run(id);
    const updated = postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(id));
    finishApiOutcome(gateCtx, 'api.post.review', { post_id: id, status: 'review' }, true);
    enqueueWebhookEvent(db, {
      workspaceId: gateCtx.wsId,
      eventType: 'post.review_requested',
      payload: { post_id: id, platform: existing.platform, account: existing.account },
    });
    res.json({ ok: true, post: updated });
  });

  // #13 Approve Post (review -> ready)
  app.post('/api/v1/posts/:id/approve', requireApiV1Auth, requireScope('post.approve'), (req, res) => {
    const id = Number(req.params.id);
    const existing = Number.isInteger(id) && id > 0 ? db.prepare('SELECT * FROM posts WHERE id = ?').get(id) : null;
    if (!existing || existing.workspace_id !== req.apiAuth.workspaceId) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    const role = getLiveWorkspaceRole(db, req.apiAuth.workspaceId, req.apiAuth.userId);
    if (!role || !['admin', 'owner'].includes(role)) {
      return res.status(403).json({ error: 'Admin or owner permission required to approve posts.' });
    }
    if (!existing.date) return res.status(400).json({ error: 'Post requires a date before approval to ready.' });

    if (existing.team_video_asset_id)
      return res.status(409).json({ code: 'team_video_draft_only', error: TEAM_VIDEO_CONFLICT });
    const gateCtx = gateApiWrite(req, res, {
      actionType: 'api.post.approve',
      requiredScope: 'post.approve',
      channelKey: existing.account ? `${existing.platform}:${existing.account}` : existing.platform,
      intent: { post_id: id },
    });
    if (!gateCtx) return;

    db.prepare(
      `UPDATE posts SET status = 'ready', approved_by = ?, updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?`
    ).run(req.apiAuth.userId, id);
    const updated = postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(id));
    finishApiOutcome(gateCtx, 'api.post.approve', { post_id: id, approved_by: req.apiAuth.userId }, true);
    enqueueWebhookEvent(db, {
      workspaceId: gateCtx.wsId,
      eventType: 'post.approved',
      payload: { post_id: id, platform: existing.platform, approved_by: req.apiAuth.userId },
    });
    res.json({ ok: true, post: updated });
  });

  // #14 Find Next Open Slot
  app.post('/api/v1/slots/find-next', requireApiV1Auth, requireScope('slot.read'), (req, res) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const channelKey = typeof b.channel_key === 'string' ? b.channel_key.trim() : '';
    const platform = b.platform ? normalizePlatformName(String(b.platform)) : '';
    if (!channelKey && !platform) return res.status(400).json({ error: 'Provide channel_key or platform.' });
    const tz = b.timezone ? normalizeTimeZone(String(b.timezone)) : 'Asia/Karachi';
    if (!tz) return res.status(400).json({ error: 'Invalid IANA timezone.' });
    const slot = findNextOpenSlot(db, {
      workspaceId: req.apiAuth.workspaceId,
      userId: req.apiAuth.workspaceId ? null : req.apiAuth.userId,
      channelKey: channelKey || platform,
      platform,
      account: typeof b.account === 'string' ? b.account.trim() : '',
      timezone: tz,
      fromUtc: b.from_utc ? new Date(String(b.from_utc)) : new Date(Date.now() + 60000),
      lookaheadDays: Number.isInteger(b.lookahead_days) ? b.lookahead_days : 30,
    });
    res.json({ ok: true, ...slot });
  });

  // #15-18 Customers, Channel Sets, Signatures, Tags
  app.get('/api/v1/customers', requireApiV1Auth, requireScope('channel.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const rows = wsId ? db.prepare('SELECT id, workspace_id, name, color, notes FROM customers WHERE workspace_id = ? ORDER BY name ASC').all(wsId) : [];
    res.json({ ok: true, workspace_id: wsId, customers: rows, total: rows.length });
  });

  app.get('/api/v1/channel-sets', requireApiV1Auth, requireScope('channel.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const rows = wsId ? db.prepare('SELECT id, workspace_id, name, description, channels_json FROM channel_sets WHERE workspace_id = ? ORDER BY id DESC').all(wsId) : [];
    res.json({
      ok: true,
      workspace_id: wsId,
      channel_sets: rows.map((r) => ({ id: r.id, workspace_id: r.workspace_id, name: r.name, description: r.description, channels: safeJson(r.channels_json, []) })),
      total: rows.length,
    });
  });

  app.get('/api/v1/signatures', requireApiV1Auth, requireScope('channel.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const rows = wsId ? db.prepare('SELECT id, workspace_id, name, content, auto_add, is_default FROM signatures WHERE workspace_id = ? ORDER BY id DESC').all(wsId) : [];
    res.json({
      ok: true,
      workspace_id: wsId,
      signatures: rows.map((s) => ({ ...s, auto_add: Boolean(s.auto_add), is_default: Boolean(s.is_default) })),
      total: rows.length,
    });
  });

  app.get('/api/v1/tags', requireApiV1Auth, requireScope('channel.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const rows = wsId ? db.prepare('SELECT id, workspace_id, name, color FROM tags WHERE workspace_id = ? ORDER BY name ASC').all(wsId) : [];
    res.json({ ok: true, workspace_id: wsId, tags: rows, total: rows.length });
  });

  // #19-21 RSS Feeds
  app.get('/api/v1/rss-feeds', requireApiV1Auth, requireScope('rss.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const feeds = wsId ? listRssFeeds(db, wsId) : [];
    res.json({ ok: true, workspace_id: wsId, feeds, total: feeds.length });
  });

  app.post('/api/v1/rss-feeds', requireApiV1Auth, requireScope('rss.write'), (req, res) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const gateCtx = gateApiWrite(req, res, {
      actionType: 'api.rss.create',
      requiredScope: 'rss.write',
      intent: { name: b.name, url: b.url },
    });
    if (!gateCtx) return;
    try {
      const feed = createRssFeed(db, {
        workspaceId: gateCtx.wsId,
        userId: req.apiAuth.userId,
        name: b.name,
        url: b.url,
        channelKeys: b.channel_keys,
        mode: b.mode || 'template',
        template: b.template,
        targetStatus: b.target_status || 'draft',
        pollIntervalMinutes: b.poll_interval_minutes || 60,
        enabled: b.enabled !== false,
      });
      finishApiOutcome(gateCtx, 'api.rss.create', { feed_id: feed.id }, true);
      res.status(201).json({ ok: true, feed });
    } catch (err) {
      finishApiOutcome(gateCtx, 'api.rss.create', { error: err.message }, false);
      res.status(400).json({ error: err.message });
    }
  });

  const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

  app.post('/api/v1/rss-feeds/:id/poll', requireApiV1Auth, requireScope('rss.write'), asyncRoute(async (req, res) => {
    const row = db.prepare('SELECT id, workspace_id FROM rss_feeds WHERE id = ?').get(req.params.id);
    if (!row || row.workspace_id !== req.apiAuth.workspaceId) return res.status(404).json({ error: 'RSS feed not found.' });
    const gateCtx = gateApiWrite(req, res, { actionType: 'api.rss.poll', requiredScope: 'rss.write', intent: { feed_id: row.id } });
    if (!gateCtx) return;
    const out = await pollFeedById(db, row.id, { fetchImpl, lookupImpl });
    finishApiOutcome(gateCtx, 'api.rss.poll', { feed_id: row.id, imported: out.imported }, out.ok);
    res.json(out);
  }));

  // #22-24 Webhooks
  app.get('/api/v1/webhooks', requireApiV1Auth, requireScope('webhook.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const webhooks = wsId ? listWebhooks(db, wsId) : [];
    res.json({ ok: true, workspace_id: wsId, webhooks, total: webhooks.length });
  });

  app.post('/api/v1/webhooks', requireApiV1Auth, requireScope('webhook.write'), (req, res) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const gateCtx = gateApiWrite(req, res, { actionType: 'api.webhook.create', requiredScope: 'webhook.write', minRole: 'admin', intent: { name: b.name, url: b.url } });
    if (!gateCtx) return;
    try {
      const created = createWebhook(db, {
        workspaceId: gateCtx.wsId,
        name: b.name,
        url: b.url,
        events: b.events,
        enabled: b.enabled !== false,
        encryptionKey,
      });
      finishApiOutcome(gateCtx, 'api.webhook.create', { webhook_id: created.webhook.id }, true);
      res.status(201).json({
        ok: true,
        webhook: created.webhook,
        signing_secret: created.signing_secret,
        warning: 'Store this signing secret now; it will not be shown again.',
      });
    } catch (err) {
      finishApiOutcome(gateCtx, 'api.webhook.create', { error: err.message }, false);
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/v1/webhooks/:id/test', requireApiV1Auth, requireScope('webhook.write'), asyncRoute(async (req, res) => {
    const row = db.prepare('SELECT id, workspace_id FROM webhooks WHERE id = ?').get(req.params.id);
    if (!row || row.workspace_id !== req.apiAuth.workspaceId) return res.status(404).json({ error: 'Webhook not found.' });
    const gateCtx = gateApiWrite(req, res, { actionType: 'api.webhook.test', requiredScope: 'webhook.write', minRole: 'admin', intent: { webhook_id: row.id } });
    if (!gateCtx) return;
    const delivery = await testWebhook(db, row.id, { encryptionKey, fetchImpl, lookupImpl });
    finishApiOutcome(gateCtx, 'api.webhook.test', { webhook_id: row.id, success: delivery.success }, delivery.success);
    res.json({ ok: true, delivery });
  }));

  // #25-27 Shortlinks
  app.get('/api/v1/short-links', requireApiV1Auth, requireScope('shortlink.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const data = wsId ? listShortLinks(db, wsId, { baseOrigin: baseOriginOf(req) }) : { short_links: [], total: 0 };
    res.json({ ok: true, workspace_id: wsId, ...data });
  });

  app.post('/api/v1/short-links', requireApiV1Auth, requireScope('shortlink.write'), asyncRoute(async (req, res) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const gateCtx = gateApiWrite(req, res, { actionType: 'api.shortlink.create', requiredScope: 'shortlink.write', intent: { target_url: b.target_url } });
    if (!gateCtx) return;
    try {
      const link = await createShortLink(db, {
        workspaceId: gateCtx.wsId,
        postId: Number.isInteger(b.post_id) ? b.post_id : null,
        targetUrl: b.target_url,
        slug: b.slug || null,
        provider: b.provider || 'local',
        providerApiKey: b.provider_api_key || null,
        domain: b.domain || null,
        baseOrigin: baseOriginOf(req),
        fetchImpl,
        lookupImpl,
      });
      finishApiOutcome(gateCtx, 'api.shortlink.create', { short_link_id: link.id, slug: link.slug }, true);
      res.status(201).json({ ok: true, short_link: link });
    } catch (err) {
      finishApiOutcome(gateCtx, 'api.shortlink.create', { error: err.message }, false);
      res.status(err.status || 400).json({ error: err.message });
    }
  }));

  app.get('/api/v1/short-links/:id/stats', requireApiV1Auth, requireScope('shortlink.read'), (req, res) => {
    const row = db.prepare('SELECT id, workspace_id FROM short_links WHERE id = ? AND deleted_at IS NULL').get(req.params.id);
    if (!row || row.workspace_id !== req.apiAuth.workspaceId) return res.status(404).json({ error: 'Shortlink not found.' });
    const stats = getShortLinkStats(db, row.id, { baseOrigin: baseOriginOf(req) });
    res.json({ ok: true, ...stats });
  });

  // #28-29 Analytics Summary & Posting Streak
  app.get('/api/v1/analytics/summary', requireApiV1Auth, requireScope('analytics.read'), (req, res) => {
    const today = karachiToday();
    const rows = db.prepare(
      `SELECT s.* FROM stats s WHERE s.user_id = ? AND s.platform != '' AND s.date != '' AND s.date <= ?
         AND s.id = (SELECT id FROM stats WHERE user_id = s.user_id AND platform = s.platform
           AND omni_norm(account) = omni_norm(s.account) AND date != '' AND date <= ?
           ORDER BY date DESC, id DESC LIMIT 1)
       ORDER BY s.platform, omni_norm(s.account), s.id LIMIT 200`
    ).all(req.apiAuth.userId, today, today);
    res.json({ ok: true, accounts: rows, total: rows.length });
  });

  app.get('/api/v1/analytics/streak', requireApiV1Auth, requireScope('analytics.read'), handleStreakV1);

  // #30-35 Trust Identities, Delegations, Evidence, Verify, Export, Traces
  const handleTrustIdentitiesV1 = (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const agents = wsId ? trustEngine.listAgentIdentities(wsId) : [];
    res.json({ ok: true, workspace_id: wsId, agents, total: agents.length });
  };
  app.get('/api/v1/trust/identities', requireApiV1Auth, requireScope('trust.read'), handleTrustIdentitiesV1);
  app.get('/api/v1/trust/agents', requireApiV1Auth, requireScope('trust.read'), handleTrustIdentitiesV1);

  app.get('/api/v1/trust/delegations', requireApiV1Auth, requireScope('trust.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const delegations = wsId ? trustEngine.listDelegations(wsId) : [];
    res.json({ ok: true, workspace_id: wsId, delegations, total: delegations.length });
  });

  app.get('/api/v1/trust/evidence', requireApiV1Auth, requireScope('trust.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const chainScope = wsId ? `ws:${wsId}` : `personal:${req.apiAuth.userId}`;
    const data = trustEngine.ledger.listRecords(chainScope, {
      limit: Number(req.query.limit) || 50,
      offset: Number(req.query.offset) || 0,
      agentId: req.query.agent_id || undefined,
      actionType: req.query.action_type || undefined,
      traceId: req.query.trace_id || undefined,
    });
    res.json({ ok: true, workspace_id: wsId, chain_scope: chainScope, ...data });
  });

  app.get('/api/v1/trust/evidence/verify', requireApiV1Auth, requireScope('trust.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const chainScope = wsId ? `ws:${wsId}` : `personal:${req.apiAuth.userId}`;
    const report = trustEngine.ledger.verifyChain(chainScope);
    res.json({ ok: true, workspace_id: wsId, chain_scope: chainScope, checked: report.checkedCount, broken_at: report.failedAtSeq, ...report });
  });

  app.get('/api/v1/trust/evidence/export', requireApiV1Auth, requireScope('trust.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const chainScope = wsId ? `ws:${wsId}` : `personal:${req.apiAuth.userId}`;
    const bundle = trustEngine.ledger.exportComplianceBundle(chainScope);
    res.json(bundle);
  });

  app.get('/api/v1/trust/traces', requireApiV1Auth, requireScope('trust.read'), (req, res) => {
    const wsId = req.apiAuth.workspaceId;
    const data = wsId
      ? trustEngine.listTraceSpans(wsId, {
          limit: Number(req.query.limit) || 50,
          offset: Number(req.query.offset) || 0,
          traceId: req.query.trace_id || null,
          agentId: req.query.agent_id || null,
        })
      : { spans: [], total: 0 };
    res.json({ ok: true, workspace_id: wsId, traces: data.spans, spans: data.spans, total: data.total });
  });

  // #36 Invoke MCP Tool over Public REST API v1
  const handleMcpInvokeV1 = async (req, res) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const name = typeof b.name === 'string' ? b.name.trim() : (typeof b.tool === 'string' ? b.tool.trim() : '');
    if (!name) return res.status(400).json({ error: 'Tool name is required.' });
    const args = b.arguments && typeof b.arguments === 'object' && !Array.isArray(b.arguments) ? b.arguments : {};
    try {
      const result = await mcpEngine.callTool(name, args, {
        userId: req.apiAuth.userId,
        workspaceId: req.apiAuth.workspaceId,
        agentId: req.apiAuth.agentId,
        tokenScopes: req.apiAuth.mode === 'jwt' ? null : req.apiAuth.scopes,
        delegationChain: req.apiAuth.delegationChain,
        allowElevatedBridge: req.apiAuth.signedHeaderProof || req.apiAuth.mode === 'api_key',
        baseOrigin: baseOriginOf(req),
        traceId: req.requestId || `trc_${crypto.randomBytes(8).toString('hex')}`,
      });
      res.json({ ok: true, tool: name, result });
    } catch (err) {
      res.status(err.trustDenied ? 403 : 400).json({
        error: err.message,
        ...(err.trustDenied ? { code: 'TRUST_GATE_DENIED', gate: err.gate } : {}),
      });
    }
  };
  app.post('/api/v1/mcp/tools/call', requireApiV1Auth, handleMcpInvokeV1);
  app.post('/api/v1/mcp/invoke', requireApiV1Auth, handleMcpInvokeV1);
}

module.exports = {
  DEFAULT_API_KEY_SCOPES,
  ALLOWED_API_KEY_SCOPES,
  buildOpenApiSpec,
  verifyApiKeyToken,
  registerPublicApiV1,
};
