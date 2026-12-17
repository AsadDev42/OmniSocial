'use strict';

// Phase 4 Live Analytics Express Router (`PZ-106`, `PZ-107`, `PZ-108`)
// Standalone router ready to mount directly in `app.js` or isolated test harnesses:
//   - GET    /api/analytics/live/channels
//   - POST   /api/analytics/live/channels/:id/sync
//   - GET    /api/analytics/live/posts/:id
//   - GET    /api/analytics/github/repos
//   - POST   /api/analytics/github/repos
//   - DELETE /api/analytics/github/repos/:id
//   - POST   /api/analytics/github/repos/:id/sync
//   - GET    /api/analytics/github/repos/:id/trend

const express = require('express');
const { verifyToken } = require('./auth');
const {
  LIVE_ANALYTICS_MIGRATION_SQL,
  getChannelAnalyticsSummary,
  syncChannelAnalytics,
  getPostAnalytics,
  syncPostAnalytics,
  addGithubRepo,
  listGithubRepos,
  deleteGithubRepo,
  syncGithubRepo,
  getGithubRepoTrend,
} = require('./live-analytics');

const ROLE_RANK = Object.freeze({ viewer: 1, editor: 2, admin: 3, owner: 4 });

function strictPositiveInt(raw) {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 1 && raw <= 1000000000) return raw;
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
    const n = Number(raw.trim());
    if (Number.isInteger(n) && n >= 1 && n <= 1000000000) return n;
  }
  return null;
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function resolveNow(nowOpt) {
  if (typeof nowOpt === 'function') return nowOpt();
  if (nowOpt instanceof Date) return nowOpt;
  return new Date();
}

function baseOriginOf(req) {
  const proto = req.protocol || 'http';
  const host = (typeof req.get === 'function' && req.get('host')) || '127.0.0.1:3000';
  return `${proto}://${host}`;
}

function buildDefaultRequireAuth(db, jwtSecret) {
  return (req, res, next) => {
    const header = req.headers.authorization || '';
    const bearer = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(header);
    const payload = bearer && jwtSecret ? verifyToken(bearer[1], jwtSecret) : null;
    if (!payload) {
      return res.status(401).json({ ok: false, error: 'Authentication required.' });
    }
    const user = db.prepare('SELECT id, token_version FROM users WHERE id = ?').get(payload.sub);
    if (!user || (payload.tv || 0) !== user.token_version) {
      return res.status(401).json({ ok: false, error: 'Session expired. Please sign in again.' });
    }
    req.userId = user.id;
    req.tokenVersion = payload.tv || 0;
    next();
  };
}

function buildDefaultResolveWorkspaceFor(db) {
  return (req, res, minRole = 'viewer', explicitWsId = undefined) => {
    const rawId = explicitWsId !== undefined
      ? explicitWsId
      : (isPlainObject(req.body) && req.body.workspace_id !== undefined ? req.body.workspace_id : req.query?.workspace_id);
    if (rawId !== undefined && rawId !== null && rawId !== '') {
      const wsId = strictPositiveInt(rawId);
      if (!wsId) {
        res.status(404).json({ ok: false, error: 'Workspace not found.' });
        return null;
      }
      const ws = db.prepare('SELECT * FROM workspaces WHERE id = ?').get(wsId);
      if (!ws) {
        res.status(404).json({ ok: false, error: 'Workspace not found.' });
        return null;
      }
      const mem = db.prepare(
        `SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND status = 'active'`
      ).get(ws.id, req.userId);
      const role = mem ? mem.role : (ws.owner_id === req.userId ? 'owner' : null);
      if (!role || (ROLE_RANK[role] || 0) < (ROLE_RANK[minRole] || 1)) {
        res.status(403).json({ ok: false, error: 'You do not have permission for this workspace action.' });
        return null;
      }
      return { ws, role };
    }

    // Default to user's first active workspace (or owned workspace)
    let ws = db.prepare(
      `SELECT w.*, m.role AS member_role
       FROM workspaces w
       JOIN workspace_members m ON m.workspace_id = w.id
       WHERE m.user_id = ? AND m.status = 'active'
       ORDER BY w.id ASC
       LIMIT 1`
    ).get(req.userId);
    if (!ws) {
      ws = db.prepare(`SELECT *, 'owner' AS member_role FROM workspaces WHERE owner_id = ? ORDER BY id ASC LIMIT 1`).get(req.userId);
    }
    if (!ws) {
      res.status(404).json({ ok: false, error: 'Workspace not found.' });
      return null;
    }
    const role = ws.member_role || 'viewer';
    if ((ROLE_RANK[role] || 0) < (ROLE_RANK[minRole] || 1)) {
      res.status(403).json({ ok: false, error: 'You do not have permission for this workspace action.' });
      return null;
    }
    return { ws, role };
  };
}

function sendRouteError(res, err) {
  const status = Number.isInteger(err && err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
  const payload = {
    ok: false,
    error: status < 500 || (err && err.code)
      ? String((err && err.message) || 'Request failed.')
      : 'Internal analytics error.',
  };
  if (err && err.code) payload.code = err.code;
  return res.status(status).json(payload);
}

function createLiveAnalyticsRouter(db, deps = {}) {
  const router = express.Router();
  router.use(express.json({ limit: '256kb', type: ['application/json', 'application/*+json'] }));

  const requireAuth = typeof deps.requireAuth === 'function'
    ? deps.requireAuth
    : buildDefaultRequireAuth(db, deps.jwtSecret || process.env.JWT_SECRET);
  const resolveWorkspaceFor = typeof deps.resolveWorkspaceFor === 'function'
    ? deps.resolveWorkspaceFor
    : buildDefaultResolveWorkspaceFor(db);

  const encryptionKey = deps.encryptionKey || null;
  const fetchImpl = deps.fetchImpl || null;
  const lookupImpl = deps.lookupImpl || null;
  const adapters = deps.adapters || null;
  const adapterResolver = deps.adapterResolver || null;
  const githubToken = deps.githubToken || null;
  const getNow = () => resolveNow(deps.now);

  // PZ-106: GET /api/analytics/live/channels
  router.get('/api/analytics/live/channels', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    try {
      const periodParam = req.query.period !== undefined ? req.query.period : req.query.days;
      const topLimitRaw = req.query.top_posts_limit;
      let topPostsLimit = 10;
      if (topLimitRaw !== undefined && topLimitRaw !== '') {
        const parsedLimit = strictPositiveInt(topLimitRaw);
        if (!parsedLimit || parsedLimit > 50) {
          return res.status(400).json({ ok: false, error: 'top_posts_limit must be an integer between 1 and 50.' });
        }
        topPostsLimit = parsedLimit;
      }
      const summary = getChannelAnalyticsSummary(db, ctx.ws.id, {
        period: periodParam,
        platform: req.query.platform ?? null,
        connectionId: req.query.connection_id ?? null,
        topPostsLimit,
        now: getNow(),
      });
      return res.json(summary);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  // PZ-106: POST /api/analytics/live/channels/:id/sync
  router.post('/api/analytics/live/channels/:id/sync', requireAuth, async (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    const connectionId = strictPositiveInt(req.params.id);
    if (!connectionId) {
      return res.status(400).json({ ok: false, error: 'Channel connection id must be a positive integer.' });
    }
    const verifyActor = () => {
      const user = db.prepare('SELECT token_version FROM users WHERE id=?').get(req.userId);
      const member = db.prepare("SELECT role FROM workspace_members WHERE workspace_id=? AND user_id=? AND status='active'").get(ctx.ws.id, req.userId);
      if (!user || (Number.isInteger(req.tokenVersion) && req.tokenVersion !== user.token_version)
          || !['editor','admin','owner'].includes(member?.role)) {
        throw Object.assign(new Error('Workspace access changed; no channel metrics were saved for this request.'), { status:403, code:'ANALYTICS_ACCESS_CHANGED' });
      }
    };
    try {
      verifyActor();
      const body = isPlainObject(req.body) ? req.body : {};
      const periodParam = body.period !== undefined ? body.period : (req.query.period ?? 30);
      const result = await syncChannelAnalytics(db, ctx.ws.id, connectionId, {
        period: periodParam,
        adapters,
        adapterResolver,
        encryptionKey,
        fetchImpl,
        lookupImpl,
        now: getNow(),
        verifyActor,
      });
      verifyActor();
      return res.json({ ...result, workspace_id: ctx.ws.id });
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  // PZ-107: GET /api/analytics/live/posts/:id
  router.get('/api/analytics/live/posts/:id', requireAuth, async (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const postId = strictPositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ ok: false, error: 'Post id must be a positive integer.' });
    }
    try {
      const wantSync = String(req.query.sync || '').trim().toLowerCase();
      if (wantSync === '1' || wantSync === 'true') {
        if ((ROLE_RANK[ctx.role] || 0) < ROLE_RANK.editor) {
          return res.status(403).json({ ok: false, error: 'Editor role required to trigger live post analytics sync.' });
        }
        const synced = await syncPostAnalytics(db, ctx.ws.id, postId, {
          userId: req.userId,
          adapters,
          adapterResolver,
          encryptionKey,
          fetchImpl,
          lookupImpl,
          now: getNow(),
          baseOrigin: baseOriginOf(req),
        });
        return res.json(synced);
      }
      const data = getPostAnalytics(db, ctx.ws.id, postId, {
        userId: req.userId,
        baseOrigin: baseOriginOf(req),
      });
      return res.json(data);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  // PZ-108: GET /api/analytics/github/repos
  router.get('/api/analytics/github/repos', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    try {
      const repos = listGithubRepos(db, ctx.ws.id);
      return res.json({
        ok: true,
        workspace_id: ctx.ws.id,
        repos,
        total: repos.length,
      });
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  // PZ-108: POST /api/analytics/github/repos
  router.post('/api/analytics/github/repos', requireAuth, async (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ ok: false, error: 'Request body must be a JSON object.' });
    }
    try {
      const repo = addGithubRepo(db, ctx.ws.id, req.body, {
        userId: req.userId,
        encryptionKey,
        now: getNow(),
      });
      let syncResult = null;
      if (req.body.auto_sync === true) {
        try {
          syncResult = await syncGithubRepo(db, ctx.ws.id, repo.id, {
            encryptionKey,
            githubToken,
            fetchImpl,
            lookupImpl,
            now: getNow(),
          });
        } catch (syncErr) {
          syncResult = {
            ok: false,
            error: syncErr && syncErr.message ? syncErr.message : 'Initial GitHub sync failed.',
          };
        }
      }
      return res.status(201).json({
        ok: true,
        repo: syncResult && syncResult.ok ? syncResult.repo : repo,
        ...(syncResult ? { sync: syncResult } : {}),
      });
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  // PZ-108: DELETE /api/analytics/github/repos/:id
  router.delete('/api/analytics/github/repos/:id', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    try {
      const deleted = deleteGithubRepo(db, ctx.ws.id, req.params.id);
      if (!deleted) {
        return res.status(404).json({ ok: false, error: 'Tracked GitHub repository not found in this workspace.' });
      }
      return res.json({ ok: true, deleted: true, id: req.params.id });
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  // PZ-108: POST /api/analytics/github/repos/:id/sync
  router.post('/api/analytics/github/repos/:id/sync', requireAuth, async (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    try {
      const result = await syncGithubRepo(db, ctx.ws.id, req.params.id, {
        encryptionKey,
        githubToken,
        fetchImpl,
        lookupImpl,
        now: getNow(),
      });
      return res.json(result);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  // PZ-108: GET /api/analytics/github/repos/:id/trend
  router.get('/api/analytics/github/repos/:id/trend', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    try {
      const periodParam = req.query.period !== undefined ? req.query.period : req.query.days;
      const trend = getGithubRepoTrend(db, ctx.ws.id, req.params.id, {
        period: periodParam,
        now: getNow(),
      });
      return res.json(trend);
    } catch (err) {
      return sendRouteError(res, err);
    }
  });

  return router;
}

module.exports = {
  LIVE_ANALYTICS_MIGRATION_SQL,
  createLiveAnalyticsRouter,
};
