'use strict';

// Phase 4 Express Router: Engagement Plugs (@Plug & @PostPlug) + Live Meta Comment-to-DM Automations
// Exports createPlugsAutomationsRouter(db, deps):
//   - GET/POST/PATCH/DELETE /api/plugs
//   - GET /api/plugs/executions
//   - POST /api/plugs/evaluate
//   - GET/POST/PATCH/DELETE /api/automations
//   - GET /api/automations/:id/runs
//   - GET/POST/DELETE /api/automations/opt-outs (+ DELETE /api/automations/opt-outs/:id)
//   - GET/POST /api/webhooks/meta/comments (Meta verification challenge + HMAC-SHA256 signed ingress)
//
// Integrator note for POST /api/webhooks/meta/comments:
//   Mount BEFORE global express.json() OR configure express.json({ verify: (req, _res, buf) => { req.rawBody = buf; } })
//   so exact raw wire bytes are preserved for timing-safe X-Hub-Signature-256 verification.

const express = require('express');
const { verifyToken } = require('./auth');
const { createJobStore } = require('./job-store');
const { ensureWorkspace: defaultEnsureWorkspace, memberRole: defaultMemberRole, audit: defaultAudit } = require('./connect-team');
const {
  PLUGS_AUTOMATIONS_MIGRATION_SQL,
  ensurePlugsAutomationsSchema,
  createPlugRule,
  getPlugRule,
  listPlugRules,
  updatePlugRule,
  deletePlugRule,
  listPlugExecutions,
  evaluatePlugRulesForPost,
  schedulePostPlugBoosts,
} = require('./plugs-engine');
const {
  verifyMetaWebhookSignature,
  verifyMetaWebhookChallenge,
  createAutomation,
  getAutomation,
  listAutomations,
  listMetaAutomationConnections,
  updateAutomation,
  deleteAutomation,
  listAutomationRuns,
  recordOptOut,
  listOptOuts,
  removeOptOut,
  handleMetaCommentWebhook,
  findTargetPost,
  NOT_TURNED_ON,
} = require('./automations-engine');
const { listPostRules, ruleState, approvePostRule, postForRule } = require('./comment-dm');
const { cleanPostLink } = require('./meta-post-link');

const ROLE_RANK = Object.freeze({ viewer: 1, editor: 2, admin: 3, owner: 4 });
const VALID_ID_RE = /^[A-Za-z0-9_-]{3,80}$/;

const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function validIdParam(raw) {
  return typeof raw === 'string' && VALID_ID_RE.test(raw.trim()) ? raw.trim() : null;
}

function createDefaultRequireAuth(db, jwtSecret) {
  return function defaultRequireAuth(req, res, next) {
    const secret = jwtSecret || process.env.JWT_SECRET;
    if (!secret) {
      return res.status(503).json({ ok: false, error: 'Authentication secret is not configured.' });
    }
    const header = req.headers.authorization || '';
    const bearer = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(header);
    const payload = bearer ? verifyToken(bearer[1], secret) : null;
    if (!payload) {
      return res.status(401).json({ ok: false, error: 'Authentication required.' });
    }
    const u = db.prepare('SELECT token_version FROM users WHERE id = ?').get(payload.sub);
    if (!u || (payload.tv || 0) !== u.token_version) {
      return res.status(401).json({ ok: false, error: 'Session expired. Sign in again.' });
    }
    req.userId = payload.sub;
    req.tokenVersion = payload.tv || 0;
    return next();
  };
}

function createDefaultResolveWorkspace(db, { memberRole, ensureWorkspace }) {
  return function defaultResolveWorkspace(req, res, minRole = 'viewer', explicitWsId = undefined) {
    const rawId = explicitWsId !== undefined
      ? explicitWsId
      : ((req.body && req.body.workspace_id) ?? (req.query && req.query.workspace_id));
    const hasRaw = rawId !== undefined && rawId !== null && rawId !== '';
    const idOk = (typeof rawId === 'number' && Number.isInteger(rawId) && rawId >= 1)
      || (typeof rawId === 'string' && /^\d+$/.test(rawId.trim()) && Number(rawId) >= 1);
    if (hasRaw && !idOk) {
      res.status(404).json({ ok: false, error: 'Workspace not found.' });
      return null;
    }
    const workspaceId = hasRaw ? Number(rawId) : null;
    const ws = workspaceId
      ? db.prepare('SELECT * FROM workspaces WHERE id = ?').get(workspaceId)
      : ensureWorkspace(db, req.userId);
    if (!ws) {
      res.status(404).json({ ok: false, error: 'Workspace not found.' });
      return null;
    }
    const role = memberRole(db, ws.id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK[minRole]) {
      res.status(403).json({ ok: false, error: 'You do not have permission for this workspace action.' });
      return null;
    }
    return { ws, role };
  };
}

function conditionalJsonParser() {
  const parser = express.json({ limit: '1mb', type: ['application/json', 'application/*+json'] });
  return function parseIfNeeded(req, res, next) {
    if (req._body) {
      if (req.body === null || req.body === undefined) req.body = {};
      return next();
    }
    return parser(req, res, (err) => {
      if (err) {
        if (err.type === 'entity.too.large') return res.status(413).json({ ok: false, error: 'Request payload is too large.' });
        return res.status(400).json({ ok: false, error: 'Malformed JSON body.' });
      }
      if (req.body === null || req.body === undefined) req.body = {};
      return next();
    });
  };
}

function captureMetaRawBody() {
  const rawParser = express.raw({
    limit: '1mb',
    type: () => true,
  });
  return function metaRawBodyMiddleware(req, res, next) {
    if (req.rawBody !== undefined) return next();
    if (Buffer.isBuffer(req.body)) {
      req.rawBody = req.body;
      return next();
    }
    if (req._body || req.readableEnded) {
      // Upstream already consumed body without capturing rawBody; fail closed in handler.
      return next();
    }
    return rawParser(req, res, (err) => {
      if (err) {
        if (err.type === 'entity.too.large') {
          return res.status(413).json({ ok: false, error: 'Webhook payload is too large.' });
        }
        return res.status(400).json({ ok: false, error: 'Failed to read webhook body.' });
      }
      req.rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('', 'utf8');
      return next();
    });
  };
}

function createPlugsAutomationsRouter(db, deps = {}) {
  if (!db || typeof db.prepare !== 'function') {
    throw new TypeError('createPlugsAutomationsRouter requires an open SQLite database instance.');
  }

  const memberRole = deps.memberRole || defaultMemberRole;
  const ensureWorkspace = deps.ensureWorkspace || defaultEnsureWorkspace;
  const audit = deps.audit || defaultAudit;
  const requireAuth = deps.requireAuth || createDefaultRequireAuth(db, deps.jwtSecret);
  const resolveWorkspaceFor = deps.resolveWorkspaceFor || createDefaultResolveWorkspace(db, { memberRole, ensureWorkspace });
  const jobStore = deps.jobStore || createJobStore(db);
  const nowFn = typeof deps.nowFn === 'function' ? deps.nowFn : () => new Date();
  const jsonBody = conditionalJsonParser();

  const safeAudit = (wsId, userId, action, target, detail) => {
    try {
      audit(db, wsId, userId, action, target, detail);
    } catch {
      // Non-fatal if audit_log unavailable in minimal test fixtures
    }
  };

  const router = express.Router();

  // ============================================================================
  // 1. ENGAGEMENT PLUGS (@Plug & @PostPlug) — /api/plugs*
  // ============================================================================

  router.get('/api/plugs', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const plugs = listPlugRules(db, ctx.ws.id, {
      plugType: req.query.plug_type,
      enabled: req.query.enabled,
      platform: req.query.platform,
      sourceConnectionId: req.query.source_connection_id,
    });
    res.json({ ok: true, workspace_id: ctx.ws.id, plugs, total: plugs.length });
  });

  router.post('/api/plugs', jsonBody, requireAuth, (req, res) => {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ ok: false, error: 'Request body must be a JSON object.' });
    }
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    try {
      const plug = createPlugRule(db, {
        ...req.body,
        workspaceId: ctx.ws.id,
        userId: req.userId,
      });
      safeAudit(ctx.ws.id, req.userId, 'plug.created', plug.name, plug.id);
      return res.status(201).json({ ok: true, plug });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  // Register static sub-paths BEFORE /api/plugs/:id
  router.get('/api/plugs/executions', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const data = listPlugExecutions(db, ctx.ws.id, {
      ruleId: req.query.rule_id,
      postId: req.query.post_id,
      status: req.query.status,
      limit: req.query.limit,
      offset: req.query.offset,
    });
    return res.json({ ok: true, workspace_id: ctx.ws.id, ...data });
  });

  router.post('/api/plugs/evaluate', jsonBody, requireAuth, asyncRoute(async (req, res) => {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ ok: false, error: 'Request body must be a JSON object.' });
    }
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;

    const mode = typeof req.body.mode === 'string' ? req.body.mode.trim().toLowerCase() : 'auto_plug';
    if (!['auto_plug', 'post_plug', 'all'].includes(mode)) {
      return res.status(400).json({ ok: false, error: 'mode must be one of: auto_plug, post_plug, all.' });
    }

    let postObj = isPlainObject(req.body.post) ? { ...req.body.post } : null;
    if (!postObj && req.body.post_id !== undefined) {
      const pid = Number(req.body.post_id);
      if (!Number.isInteger(pid) || pid < 1) {
        return res.status(400).json({ ok: false, error: 'post_id must be a positive integer.' });
      }
      const row = db.prepare('SELECT * FROM posts WHERE id = ? AND workspace_id = ?').get(pid, ctx.ws.id);
      if (!row) {
        return res.status(404).json({ ok: false, error: 'Post not found in this workspace.' });
      }
      postObj = row;
    } else if (postObj && postObj.id !== undefined) {
      const pid = Number(postObj.id);
      if (Number.isInteger(pid) && pid > 0) {
        const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(pid);
        if (row && row.workspace_id !== null && row.workspace_id !== ctx.ws.id) {
          return res.status(403).json({ ok: false, error: 'Post does not belong to this workspace.' });
        }
      }
    }

    if (!postObj) {
      return res.status(400).json({ ok: false, error: 'Provide post object or post_id to evaluate plugs.' });
    }

    const nowDate = req.body.now_utc ? new Date(req.body.now_utc) : nowFn();
    if (!Number.isFinite(nowDate.getTime())) {
      return res.status(400).json({ ok: false, error: 'now_utc must be a valid ISO-8601 timestamp.' });
    }

    const sourceConnectionId = req.body.source_connection_id !== undefined && req.body.source_connection_id !== null
      ? Number(req.body.source_connection_id)
      : (postObj.source_connection_id ?? null);

    try {
      const response = { ok: true, workspace_id: ctx.ws.id, mode };
      if (mode === 'auto_plug' || mode === 'all') {
        response.auto_plug = await evaluatePlugRulesForPost(db, {
          workspaceId: ctx.ws.id,
          post: postObj,
          metrics: isPlainObject(req.body.metrics) ? req.body.metrics : null,
          sourceConnectionId,
          now: nowDate,
          jobStore,
          adapterExecutor: deps.adapterExecutor,
          fetchMetricsImpl: deps.fetchMetricsImpl,
          executeImmediately: Boolean(req.body.execute_immediately),
          randomFn: deps.randomFn,
        });
      }
      if (mode === 'post_plug' || mode === 'all') {
        response.post_plug = schedulePostPlugBoosts(db, {
          workspaceId: ctx.ws.id,
          post: postObj,
          sourceConnectionId,
          now: nowDate,
          jobStore,
          randomFn: deps.randomFn,
        });
      }
      return res.json(response);
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  }));

  router.get('/api/plugs/:id', requireAuth, (req, res) => {
    const id = validIdParam(req.params.id);
    const existing = id ? getPlugRule(db, id) : null;
    if (!existing) return res.status(404).json({ ok: false, error: 'Plug rule not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role) return res.status(403).json({ ok: false, error: 'Workspace membership required.' });
    return res.json({ ok: true, plug: existing });
  });

  router.patch('/api/plugs/:id', jsonBody, requireAuth, (req, res) => {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ ok: false, error: 'Request body must be a JSON object.' });
    }
    const id = validIdParam(req.params.id);
    const existing = id ? getPlugRule(db, id) : null;
    if (!existing) return res.status(404).json({ ok: false, error: 'Plug rule not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK.editor) {
      return res.status(403).json({ ok: false, error: 'Editor, admin, or owner permission required.' });
    }
    try {
      const plug = updatePlugRule(db, existing.id, req.body);
      safeAudit(existing.workspace_id, req.userId, 'plug.updated', plug.name, plug.id);
      return res.json({ ok: true, plug });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  router.delete('/api/plugs/:id', requireAuth, (req, res) => {
    const id = validIdParam(req.params.id);
    const existing = id ? getPlugRule(db, id) : null;
    if (!existing) return res.status(404).json({ ok: false, error: 'Plug rule not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK.editor) {
      return res.status(403).json({ ok: false, error: 'Editor, admin, or owner permission required.' });
    }
    deletePlugRule(db, existing.id);
    safeAudit(existing.workspace_id, req.userId, 'plug.deleted', existing.name, existing.id);
    return res.json({ ok: true, deleted: true, id: existing.id });
  });

  // ============================================================================
  // 2. COMMENT-TO-DM AUTOMATIONS & OPT-OUTS — /api/automations*
  // ============================================================================

  // Register /api/automations/opt-outs BEFORE /api/automations/:id!
  router.get('/api/automations/opt-outs', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const data = listOptOuts(db, ctx.ws.id, {
      platform: req.query.platform || null,
      limit: req.query.limit,
      offset: req.query.offset,
    });
    return res.json({ ok: true, workspace_id: ctx.ws.id, ...data });
  });

  router.post('/api/automations/opt-outs', jsonBody, requireAuth, (req, res) => {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ ok: false, error: 'Request body must be a JSON object.' });
    }
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    try {
      const optOut = recordOptOut(db, {
        workspaceId: ctx.ws.id,
        platform: req.body.platform || 'all',
        senderId: req.body.sender_id || req.body.sender_key || '',
        senderHandle: req.body.sender_handle || '',
        reason: req.body.reason || 'manual_opt_out',
        sourceMessage: req.body.source_message || '',
        now: nowFn(),
      });
      safeAudit(ctx.ws.id, req.userId, 'automation.opt_out_added', optOut.sender_label_redacted || optOut.id, optOut.id);
      return res.status(201).json({ ok: true, opt_out: optOut });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  router.delete('/api/automations/opt-outs', jsonBody, requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    const body = isPlainObject(req.body) ? req.body : {};
    const id = req.query.id || body.id || null;
    const senderKey = req.query.sender_key || req.query.sender_id || body.sender_key || body.sender_id || null;
    const platform = req.query.platform || body.platform || null;
    if (!id && !senderKey) {
      return res.status(400).json({ ok: false, error: 'Provide id or sender_key to remove an opt-out.' });
    }
    const deleted = removeOptOut(db, ctx.ws.id, { id, senderKey, platform });
    if (!deleted) {
      return res.status(404).json({ ok: false, error: 'Opt-out record not found.' });
    }
    safeAudit(ctx.ws.id, req.userId, 'automation.opt_out_removed', String(id || 'sender_key'), '');
    return res.json({ ok: true, deleted: true });
  });

  router.delete('/api/automations/opt-outs/:id', requireAuth, (req, res) => {
    const id = validIdParam(req.params.id);
    if (!id) return res.status(404).json({ ok: false, error: 'Opt-out record not found.' });
    const row = db.prepare('SELECT id, workspace_id FROM automation_opt_outs WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ ok: false, error: 'Opt-out record not found.' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK.editor) {
      return res.status(403).json({ ok: false, error: 'Editor, admin, or owner permission required.' });
    }
    removeOptOut(db, row.workspace_id, { id: row.id });
    safeAudit(row.workspace_id, req.userId, 'automation.opt_out_removed', row.id, '');
    return res.json({ ok: true, deleted: true, id: row.id });
  });

  router.get('/api/automations', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const automations = listAutomations(db, ctx.ws.id, {
      platform: req.query.platform,
      enabled: req.query.enabled,
    });
    const canEnable = ROLE_RANK[ctx.role] >= ROLE_RANK.admin;
    const connections = listMetaAutomationConnections(db, ctx.ws.id, nowFn());
    const readiness = automations.map(a => {
      const { state, reason } = ruleState(db, a, nowFn());
      return { ...a, state, blocked_reason: reason,
        connection_ready: connections.some(c => c.id === a.connection_id && c.platform === a.platform && (!a.send_dm || c.can_dm)) };
    });
    return res.json({
      ok: true, workspace_id: ctx.ws.id, automations: readiness, total: readiness.length,
      can_enable: canEnable, connections: canEnable ? connections : [],
      post_rules: listPostRules(db, { workspaceId: ctx.ws.id, userId: req.userId, now: nowFn() }),
    });
  });

  // A post published outside OmniSocial is known only by its link. Meta says which ID it has.
  // Not found: the rule is saved paused with the reason.
  const resolvePostLink = async (rule, body) => {
    const found = await findTargetPost(db, rule, rule.target_post_link, {
      encryptionKey: deps.encryptionKey, fetchImpl: deps.fetchImpl || globalThis.fetch, now: nowFn(),
    });
    return found.id ? { body: { ...body, target_post_id: found.id }, reason: '' }
      : { body: { ...body, target_post_id: '', enabled: false }, reason: found.reason };
  };

  router.post('/api/automations', jsonBody, requireAuth, async (req, res) => {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ ok: false, error: 'Request body must be a JSON object.' });
    }
    const ctx = resolveWorkspaceFor(req, res, req.body.enabled === true ? 'admin' : 'editor');
    if (!ctx) return;
    try {
      let body = req.body;
      let reason = '';
      const post = () => postForRule(db, { postId: req.body.post_id, platform: req.body.platform || 'Instagram', workspaceId: ctx.ws.id, userId: req.userId });
      post();
      if (body.target_post_link && !(body.target_post_id ?? body.targetPostId)) {
        ({ body, reason } = await resolvePostLink({ workspace_id: ctx.ws.id, platform: body.platform || 'Instagram',
          connection_id: body.connection_id ?? body.connectionId ?? null, target_post_link: body.target_post_link }, body));
        // The role may have changed while Meta answered.
        const role = memberRole(db, ctx.ws.id, req.userId);
        if (!role || ROLE_RANK[role] < ROLE_RANK[req.body.enabled === true ? 'admin' : 'editor']) {
          return res.status(403).json({ ok: false, error: 'Your role in this workspace has changed.' });
        }
      }
      const automation = createAutomation(db, {
        ...body,
        workspaceId: ctx.ws.id,
        userId: req.userId,
      }, { blockedReason: reason, postId: post() });
      if (automation.post_id && automation.enabled) approvePostRule(db, automation.post_id, req.userId);
      safeAudit(ctx.ws.id, req.userId, 'automation.created', automation.name, automation.id);
      return res.status(201).json({ ok: true, automation, ...(reason ? { reason } : {}) });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  router.get('/api/automations/:id', requireAuth, (req, res) => {
    const id = validIdParam(req.params.id);
    const existing = id ? getAutomation(db, id) : null;
    if (!existing) return res.status(404).json({ ok: false, error: 'Automation not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role) return res.status(403).json({ ok: false, error: 'Workspace membership required.' });
    return res.json({ ok: true, automation: existing });
  });

  router.patch('/api/automations/:id', jsonBody, requireAuth, async (req, res) => {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ ok: false, error: 'Request body must be a JSON object.' });
    }
    const id = validIdParam(req.params.id);
    const allowed = () => {
      const existing = id ? getAutomation(db, id) : null;
      if (!existing) return void res.status(404).json({ ok: false, error: 'Automation not found.' });
      const role = memberRole(db, existing.workspace_id, req.userId);
      if (!role || ROLE_RANK[role] < ROLE_RANK.editor) {
        return void res.status(403).json({ ok: false, error: 'Editor, admin, or owner permission required.' });
      }
      const editingEnabled = existing.enabled && req.body.enabled !== false;
      if ((req.body.enabled === true || editingEnabled) && ROLE_RANK[role] < ROLE_RANK.admin) {
        return void res.status(403).json({ ok: false, error: 'Only a workspace owner or admin can enable or change an enabled rule.' });
      }
      return existing;
    };
    let existing = allowed();
    if (!existing) return undefined;
    try {
      let body = req.body;
      let reason = '';
      const link = cleanPostLink(existing.platform, body.target_post_link ?? existing.target_post_link);
      const target = String(body.target_post_id ?? body.targetPostId ?? existing.target_post_id).trim();
      const connectionId = body.connection_id ?? body.connectionId ?? existing.connection_id;
      const moved = link !== existing.target_post_link || Number(connectionId) !== Number(existing.connection_id);
      if (link && (!target || (moved && target === existing.target_post_id))) {
        ({ body, reason } = await resolvePostLink({ ...existing, connection_id: connectionId, target_post_link: link }, body));
        // The rule or the role may have changed while Meta answered.
        existing = allowed();
        if (!existing) return undefined;
        if (!reason && !existing.target_post_id && body.enabled !== true) reason = NOT_TURNED_ON;
      }
      if (existing.post_id && body.enabled === true) approvePostRule(db, existing.post_id, req.userId);
      const automation = updateAutomation(db, existing.id, body, { blockedReason: reason });
      safeAudit(existing.workspace_id, req.userId, 'automation.updated', automation.name, automation.id);
      return res.json({ ok: true, automation, ...(reason && !automation.enabled ? { reason } : {}) });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
  });

  router.delete('/api/automations/:id', requireAuth, (req, res) => {
    const id = validIdParam(req.params.id);
    const existing = id ? getAutomation(db, id) : null;
    if (!existing) return res.status(404).json({ ok: false, error: 'Automation not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK.editor) {
      return res.status(403).json({ ok: false, error: 'Editor, admin, or owner permission required.' });
    }
    deleteAutomation(db, existing.id);
    safeAudit(existing.workspace_id, req.userId, 'automation.deleted', existing.name, existing.id);
    return res.json({ ok: true, deleted: true, id: existing.id });
  });

  router.get('/api/automations/:id/runs', requireAuth, (req, res) => {
    const id = validIdParam(req.params.id);
    const existing = id ? getAutomation(db, id) : null;
    if (!existing) return res.status(404).json({ ok: false, error: 'Automation not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role) return res.status(403).json({ ok: false, error: 'Workspace membership required.' });
    const data = listAutomationRuns(db, existing.id, {
      limit: req.query.limit,
      offset: req.query.offset,
      status: req.query.status || null,
    });
    return res.json({ ok: true, automation_id: existing.id, ...data });
  });

  // ============================================================================
  // 3. META IG/FB COMMENTS WEBHOOK — GET/POST /api/webhooks/meta/comments
  // ============================================================================

  router.get('/api/webhooks/meta/comments', (req, res) => {
    const verifyToken = typeof deps.getMetaVerifyToken === 'function'
      ? deps.getMetaVerifyToken(req)
      : (deps.metaVerifyToken ?? process.env.META_WEBHOOK_VERIFY_TOKEN ?? '');
    const check = verifyMetaWebhookChallenge(req.query, verifyToken);
    if (!check.ok) {
      return res.status(check.status).json({ ok: false, error: check.error });
    }
    res.set('Cache-Control', 'no-store');
    res.set('Content-Type', 'text/plain; charset=utf-8');
    return res.status(200).send(check.challenge);
  });

  router.post('/api/webhooks/meta/comments', captureMetaRawBody(), (req, res) => {
    const appSecret = typeof deps.getMetaAppSecret === 'function'
      ? deps.getMetaAppSecret(req)
      : (deps.metaAppSecret ?? process.env.META_APP_SECRET ?? '');

    if (!appSecret) {
      return res.status(503).json({ ok: false, error: 'META_APP_SECRET is not configured on this server.' });
    }

    const rawBody = req.rawBody;
    if (rawBody === undefined || rawBody === null) {
      return res.status(400).json({
        ok: false,
        error: 'Raw request body unavailable for HMAC verification. Preserve req.rawBody before JSON parsing.',
      });
    }

    const signatureHeader = req.headers['x-hub-signature-256'] || '';
    const sigCheck = verifyMetaWebhookSignature(rawBody, signatureHeader, appSecret);
    if (!sigCheck.valid) {
      return res.status(401).json({
        ok: false,
        error: 'Invalid Meta webhook signature.',
        reason: sigCheck.reason,
      });
    }

    let payload;
    try {
      const text = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody);
      payload = text.trim() ? JSON.parse(text) : {};
    } catch {
      return res.status(400).json({ ok: false, error: 'Malformed Meta webhook JSON payload.' });
    }

    if (!isPlainObject(payload)) {
      return res.status(400).json({ ok: false, error: 'Webhook payload must be a JSON object.' });
    }

    let explicitWsId = deps.defaultWorkspaceId ?? null;
    if (req.query && req.query.workspace_id !== undefined && req.query.workspace_id !== '') {
      const parsedWs = Number(req.query.workspace_id);
      if (!Number.isInteger(parsedWs) || parsedWs < 1) {
        return res.status(400).json({ ok: false, error: 'Invalid workspace_id query parameter.' });
      }
      explicitWsId = parsedWs;
    }

    const outcome = handleMetaCommentWebhook(db, payload, {
      workspaceId: explicitWsId,
      jobStore,
      now: nowFn(),
    });

    return res.status(200).json(outcome);
  });

  return router;
}

module.exports = {
  createPlugsAutomationsRouter,
  PLUGS_AUTOMATIONS_MIGRATION_SQL,
  ensurePlugsAutomationsSchema,
};
