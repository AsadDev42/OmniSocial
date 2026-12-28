'use strict';

// Phase 6 Standalone Enterprise Router & Purely Additive SQLite Migration
// Exports:
//   - ENTERPRISE_MIGRATION_SQL (7 additive tables: notifications, user_notification_prefs,
//     system_announcements, tenant_branding, oidc_states, stripe_webhook_events, workspace_subscriptions)
//   - applyEnterpriseMigration(db)
//   - createEnterpriseRouter(db, deps)

const express = require('express');
const dns = require('node:dns');
const { verifyToken } = require('./auth');
const { loadKey } = require('./crypto-box');
const registration = require('./registration');
const { ensureWorkspace, memberRole } = require('./connect-team');

const {
  listConfiguredSsoProviders,
  startSsoLogin,
  completeSsoCallback,
} = require('./oauth-login');

const {
  getNotificationPrefs,
  updateNotificationPrefs,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  formatDigestEmail,
  sendBatchedDigestForUser,
  sendWorkspaceInviteEmail,
} = require('./notifications-mailer');

const {
  isSuperAdminUser,
  getAdminHealthOverview,
  buildRedactedPostDebugExport,
  listAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
} = require('./admin-ops');

const {
  isEnterpriseEmbedEnabled,
  getTenantBranding,
  resolveTenantBrandingByDomain,
  upsertTenantBranding,
  issueEmbedToken,
  verifyEmbedToken,
} = require('./enterprise-api');

const {
  isSaasBillingEnabled,
  getWorkspaceEntitlements,
  processStripeWebhook,
  processRevenueCatWebhook,
} = require('./billing-live');

const ENTERPRISE_MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('post.published','post.failed','approval.requested','agent.trust_alert','workspace.invited','system.announcement')),
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '',
  metadata_json TEXT NOT NULL DEFAULT '{}',
  read_at TEXT,
  emailed_at TEXT,
  digest_included_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC, id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, read_at);
CREATE INDEX IF NOT EXISTS idx_notifications_digest ON notifications(user_id, digest_included_at, created_at);

CREATE TABLE IF NOT EXISTS user_notification_prefs (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  digest_frequency TEXT NOT NULL DEFAULT 'daily' CHECK (digest_frequency IN ('instant','daily','weekly','off')),
  email_enabled INTEGER NOT NULL DEFAULT 1 CHECK (email_enabled IN (0, 1)),
  in_app_enabled INTEGER NOT NULL DEFAULT 1 CHECK (in_app_enabled IN (0, 1)),
  events_json TEXT NOT NULL DEFAULT '{"post.published":true,"post.failed":true,"approval.requested":true,"agent.trust_alert":true,"workspace.invited":true}',
  quiet_hours_start TEXT NOT NULL DEFAULT '',
  quiet_hours_end TEXT NOT NULL DEFAULT '',
  timezone TEXT NOT NULL DEFAULT 'UTC',
  last_digest_sent_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS system_announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info','warning','error')),
  starts_at TEXT,
  ends_at TEXT,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  dismissible INTEGER NOT NULL DEFAULT 1 CHECK (dismissible IN (0, 1)),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_system_announcements_active ON system_announcements(active, created_at DESC);

CREATE TABLE IF NOT EXISTS tenant_branding (
  workspace_id INTEGER PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL DEFAULT 'OmniSocial',
  support_url TEXT NOT NULL DEFAULT '',
  custom_domain TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  accent_color TEXT NOT NULL DEFAULT '#6938dc',
  hide_powered_by INTEGER NOT NULL DEFAULT 0 CHECK (hide_powered_by IN (0, 1)),
  embed_allowed_origins_json TEXT NOT NULL DEFAULT '[]',
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_tenant_branding_domain ON tenant_branding(custom_domain);

CREATE TABLE IF NOT EXISTS oidc_states (
  state_hash TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('google','github','apple','oidc')),
  nonce_hash TEXT NOT NULL,
  code_verifier_enc TEXT NOT NULL,
  redirect_uri TEXT NOT NULL DEFAULT '',
  return_to TEXT NOT NULL DEFAULT '/',
  workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_oidc_states_expires ON oidc_states(expires_at);

CREATE TABLE IF NOT EXISTS stripe_webhook_events (
  event_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL DEFAULT 'stripe' CHECK (provider IN ('stripe','revenuecat')),
  event_type TEXT NOT NULL,
  workspace_id INTEGER REFERENCES workspaces(id) ON DELETE SET NULL,
  payload_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'processed' CHECK (status IN ('processed','ignored','failed')),
  received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_stripe_webhook_events_ws ON stripe_webhook_events(workspace_id, received_at DESC);

CREATE TABLE IF NOT EXISTS workspace_subscriptions (
  workspace_id INTEGER PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('self_hosted_unlimited','free','starter','pro','team','enterprise')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','trialing','past_due','canceled','incomplete','paused')),
  provider TEXT NOT NULL DEFAULT 'self_hosted' CHECK (provider IN ('self_hosted','stripe','revenuecat','manual')),
  external_customer_id TEXT NOT NULL DEFAULT '',
  external_subscription_id TEXT NOT NULL DEFAULT '',
  seats_limit INTEGER,
  channels_limit INTEGER,
  webhooks_limit INTEGER,
  monthly_posts_limit INTEGER,
  price_monthly_usd INTEGER NOT NULL DEFAULT 0,
  current_period_end TEXT,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0 CHECK (cancel_at_period_end IN (0, 1)),
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_workspace_subscriptions_ext ON workspace_subscriptions(external_subscription_id);
`;

const ROLE_RANK = Object.freeze({ viewer: 1, editor: 2, admin: 3, owner: 4 });

function applyEnterpriseMigration(db) {
  db.exec(ENTERPRISE_MIGRATION_SQL);
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function asyncRoute(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch((err) => {
    const status = Number.isInteger(err && err.status) && err.status >= 400 && err.status < 600
      ? err.status
      : 400;
    // A fault of the database or the machine is not the caller's, and its words can name tables and files.
    if (err && (/^(ERR_|SQLITE_)/.test(String(err.code || '')) || err.syscall || err instanceof TypeError || err instanceof ReferenceError) && !Number.isInteger(err.status)) {
      console.error('Enterprise request failed:', err);
      return res.status(500).json({ ok: false, error: 'Something went wrong on the server. Try again shortly.' });
    }
    return res.status(status).json({
      ok: false,
      ...(err && err.code ? { code: err.code } : {}),
      error: (err && err.message) || 'Enterprise request failed.',
    });
  });
}

function createEnterpriseRouter(db, deps = {}) {
  const router = express.Router();
  const getEnv = () => (typeof deps.env === 'function' ? deps.env() : (deps.env || process.env));
  const jwtSecret = deps.jwtSecret || getEnv().JWT_SECRET || '';
  const encryptionKey = deps.encryptionKey
    ? (Buffer.isBuffer(deps.encryptionKey) ? deps.encryptionKey : loadKey(deps.encryptionKey, jwtSecret))
    : loadKey(undefined, jwtSecret || 'omnisocial-dev-fallback-key-material-32b');
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const lookupImpl = deps.lookupImpl || dns.promises.lookup;
  const mailer = deps.mailer || null;
  const now = typeof deps.now === 'function' ? deps.now : () => new Date();

  const jsonBodyParser = express.json({ limit: '1mb', type: ['application/json', 'application/*+json'] });
  const formBodyParser = express.urlencoded({ extended: false, limit: '256kb' });
  const rawBodyParser = express.raw({ type: '*/*', limit: '2mb' });

  const ensureJsonBody = (req, res, next) => {
    if (req.body !== undefined) return next();
    return jsonBodyParser(req, res, (err) => {
      if (err) return res.status(400).json({ ok: false, code: 'INVALID_JSON', error: 'Invalid JSON request body.' });
      if (req.body === undefined || req.body === null) req.body = {};
      return next();
    });
  };

  const ensureJsonOrFormBody = (req, res, next) => {
    if (req.body !== undefined) return next();
    const ct = String(req.headers['content-type'] || '').toLowerCase();
    if (ct.includes('application/x-www-form-urlencoded')) {
      return formBodyParser(req, res, next);
    }
    return ensureJsonBody(req, res, next);
  };

  const ensureRawBody = (req, res, next) => {
    if (req.rawBody !== undefined || Buffer.isBuffer(req.body) || typeof req.body === 'string') {
      return next();
    }
    if (req.body !== undefined && isPlainObject(req.body)) {
      return res.status(400).json({
        ok: false,
        code: 'RAW_BODY_REQUIRED',
        error: 'Stripe webhook requires exact raw request bytes for HMAC-SHA256 verification.',
      });
    }
    return rawBodyParser(req, res, next);
  };

  const extractAuthUserId = (req) => {
    if (req.userId) return req.userId;
    const header = String(req.headers.authorization || '');
    const bearer = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(header);
    if (!bearer || !jwtSecret) return null;
    const payload = verifyToken(bearer[1], jwtSecret);
    if (!payload) return null;
    const u = db.prepare('SELECT token_version FROM users WHERE id = ?').get(payload.sub);
    if (!u || (payload.tv || 0) !== u.token_version) return null;
    req.userId = payload.sub;
    req.tokenVersion = payload.tv || 0;
    return payload.sub;
  };

  const requireAuth = deps.requireAuth || ((req, res, next) => {
    const uid = extractAuthUserId(req);
    if (!uid) {
      return res.status(401).json({ ok: false, code: 'AUTH_REQUIRED', error: 'Authentication required.' });
    }
    return next();
  });

  const opensThisApp = (raw) => {
    const env = getEnv();
    const origins = [...(deps.linkOrigins || []), env.OMNI_PUBLIC_ORIGIN, env.PUBLIC_ORIGIN, env.OMNI_APP_URL]
      .map((v) => { try { return new URL(v).origin; } catch { return ''; } }).filter((v) => /^https?:/.test(v));
    try {
      const u = new URL(String(raw || '').trim(), 'https://relative.invalid');
      return !u.username && !u.password && (u.origin === 'https://relative.invalid' || origins.includes(u.origin));
    } catch { return false; }
  };

  const requireSuperAdmin = (req, res, next) => {
    requireAuth(req, res, () => {
      const check = isSuperAdminUser(db, req.userId, getEnv());
      if (!check.isSuperAdmin) {
        return res.status(403).json({
          ok: false,
          code: 'SUPERADMIN_REQUIRED',
          error: 'SuperAdmin privileges are required for this endpoint.',
        });
      }
      req.superAdminEmail = check.email;
      return next();
    });
  };

  const resolveWorkspaceFor = deps.resolveWorkspaceFor || ((req, res, minRole = 'viewer', explicitWsId = undefined) => {
    const rawId = explicitWsId !== undefined ? explicitWsId : (req.body?.workspace_id ?? req.query?.workspace_id);
    const idOk = (typeof rawId === 'number' && Number.isInteger(rawId) && rawId >= 1)
      || (typeof rawId === 'string' && /^\d+$/.test(rawId.trim()) && Number(rawId) >= 1);
    if (rawId !== undefined && rawId !== null && rawId !== '' && !idOk) {
      res.status(404).json({ ok: false, error: 'Workspace not found.' });
      return null;
    }
    const workspaceId = Number(rawId) || null;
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
  });

  // =========================================================================
  // 1. SSO / OIDC Auth (PZ-113, PZ-114)
  // =========================================================================

  router.get('/api/auth/sso/providers', (req, res) => {
    res.json({
      ok: true,
      providers: listConfiguredSsoProviders(getEnv()),
    });
  });

  const handleSsoStart = asyncRoute(async (req, res) => {
    const src = req.method === 'POST' && isPlainObject(req.body) ? req.body : (req.query || {});
    const env = getEnv();
    const proto = req.protocol || 'http';
    const host = typeof req.get === 'function' ? req.get('host') : '';
    const inferredRedirect = host ? `${proto}://${host}/api/auth/sso/${encodeURIComponent(req.params.provider)}/callback` : '';
    // The answer of the provider comes back to this server's own address and to no other one the caller names.
    const ownBase = String(env.OMNI_OAUTH_REDIRECT_BASE || env.PUBLIC_ORIGIN || '').trim().replace(/\/+$/, '');
    const ownCallback = ownBase ? `${ownBase}/api/auth/sso/${encodeURIComponent(req.params.provider)}/callback` : inferredRedirect;
    if (src.redirect_uri && String(src.redirect_uri).trim() !== ownCallback) {
      return res.status(400).json({ ok: false, code: 'INVALID_REDIRECT_URI', error: 'redirect_uri must be the sign-in address of this server.' });
    }
    const result = await startSsoLogin(db, {
      provider: req.params.provider,
      redirectUri: src.redirect_uri || ((env.OMNI_OAUTH_REDIRECT_BASE || env.PUBLIC_ORIGIN)
        ? undefined
        : inferredRedirect),
      returnTo: src.return_to || '/',
      workspaceId: src.workspace_id ? Number(src.workspace_id) : null,
      encryptionKey,
      env,
      fetchImpl,
      lookupImpl,
      now,
    });
    res.json({
      ok: true,
      provider: result.provider,
      label: result.label,
      authorization_url: result.authorization_url,
      state: result.state,
      code_challenge: result.code_challenge,
      code_challenge_method: result.code_challenge_method,
      expires_at: result.expires_at,
    });
  });
  router.get('/api/auth/sso/:provider/start', handleSsoStart);
  router.post('/api/auth/sso/:provider/start', ensureJsonBody, handleSsoStart);

  const handleSsoCallback = asyncRoute(async (req, res) => {
    const src = req.method === 'POST' && isPlainObject(req.body) ? req.body : (req.query || {});
    const env = getEnv();
    const registrationOpen = deps.registrationOpen !== undefined
      ? Boolean(deps.registrationOpen)
      : registration.registrationOpen(db, env);
    const result = await completeSsoCallback(db, {
      provider: req.params.provider,
      code: src.code,
      state: src.state,
      redirectUri: src.redirect_uri,
      encryptionKey,
      jwtSecret,
      env,
      fetchImpl,
      lookupImpl,
      registrationOpen,
      now,
    });
    res.json(result);
  });
  router.get('/api/auth/sso/:provider/callback', handleSsoCallback);
  router.post('/api/auth/sso/:provider/callback', ensureJsonOrFormBody, handleSsoCallback);

  // =========================================================================
  // 2. Notifications & Batched Email Digests (PZ-115)
  // =========================================================================

  router.get('/api/notifications', requireAuth, (req, res) => {
    const unreadOnly = req.query.unread_only === '1' || req.query.unread_only === 'true';
    const eventType = typeof req.query.event_type === 'string' ? req.query.event_type.trim() : '';
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const offset = req.query.offset ? Number(req.query.offset) : 0;
    const list = listNotifications(db, req.userId, { unreadOnly, eventType, limit, offset });
    const prefs = getNotificationPrefs(db, req.userId);
    res.json({
      ok: true,
      notifications: list.notifications,
      unread_count: list.unread_count,
      prefs,
    });
  });

  router.get('/api/notifications/prefs', requireAuth, (req, res) => {
    res.json({ ok: true, prefs: getNotificationPrefs(db, req.userId) });
  });

  router.put('/api/notifications/prefs', requireAuth, ensureJsonBody, asyncRoute(async (req, res) => {
    const body = isPlainObject(req.body) ? req.body : {};
    const prefs = updateNotificationPrefs(db, req.userId, body, now());
    res.json({ ok: true, prefs });
  }));

  const handleMarkRead = (req, res) => {
    const updated = markNotificationRead(db, req.userId, req.params.id, now());
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Notification not found.' });
    }
    return res.json({ ok: true, notification: updated });
  };
  router.post('/api/notifications/:id/read', requireAuth, handleMarkRead);
  router.patch('/api/notifications/:id/read', requireAuth, handleMarkRead);
  router.put('/api/notifications/:id/read', requireAuth, handleMarkRead);

  router.post('/api/notifications/read-all', requireAuth, (req, res) => {
    const result = markAllNotificationsRead(db, req.userId, now());
    res.json({ ok: true, ...result });
  });

  router.post('/api/notifications/digest/preview', requireAuth, ensureJsonBody, (req, res) => {
    const user = db.prepare('SELECT id, email, name FROM users WHERE id = ?').get(req.userId);
    const prefs = getNotificationPrefs(db, req.userId);
    const list = listNotifications(db, req.userId, { limit: 100 });
    const pending = list.notifications.filter((n) => !n.digest_included_at);
    const digest = formatDigestEmail({
      user,
      notifications: pending,
      frequency: (isPlainObject(req.body) && req.body.frequency) || prefs.digest_frequency,
      appOrigin: getEnv().PUBLIC_ORIGIN || '',
    });
    res.json({ ok: true, digest });
  });

  router.post('/api/notifications/digest/send', requireAuth, ensureJsonBody, asyncRoute(async (req, res) => {
    const body = isPlainObject(req.body) ? req.body : {};
    const result = await sendBatchedDigestForUser(db, req.userId, {
      frequency: body.frequency || null,
      force: Boolean(body.force),
      env: getEnv(),
      fetchImpl,
      mailer,
      now,
    });
    res.json(result);
  }));

  router.post('/api/notifications/invite', requireAuth, ensureJsonBody, asyncRoute(async (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const body = isPlainObject(req.body) ? req.body : {};
    // The mail carries our name, so its link may only open this app.
    if (!opensThisApp(body.invite_url)) {
      return res.status(400).json({ ok: false, code: 'INVITE_LINK_NOT_ALLOWED', error: 'The invite link must open this app.' });
    }
    const inviter = db.prepare('SELECT name, email FROM users WHERE id = ?').get(req.userId);
    const branding = getTenantBranding(db, ctx.ws.id);
    const result = await sendWorkspaceInviteEmail(db, {
      workspaceId: ctx.ws.id,
      workspaceName: ctx.ws.name,
      inviterName: (inviter && (inviter.name || inviter.email)) || '',
      inviteeEmail: body.email,
      role: body.role || 'editor',
      inviteUrl: body.invite_url,
      brandName: branding.brand_name,
      env: getEnv(),
      fetchImpl,
      mailer,
      now,
    });
    res.status(201).json(result);
  }));

  // =========================================================================
  // 3. SuperAdmin Ops & System Announcements (PZ-117)
  // =========================================================================

  router.get('/api/announcements', (req, res) => {
    const wantInactive = req.query.include_inactive === '1' || req.query.include_inactive === 'true';
    let includeInactive = false;
    if (wantInactive) {
      const uid = extractAuthUserId(req);
      if (uid && isSuperAdminUser(db, uid, getEnv()).isSuperAdmin) {
        includeInactive = true;
      }
    }
    res.json({
      ok: true,
      announcements: listAnnouncements(db, { includeInactive, now: now() }),
    });
  });

  router.post('/api/announcements', requireSuperAdmin, ensureJsonBody, asyncRoute(async (req, res) => {
    const body = isPlainObject(req.body) ? req.body : {};
    const announcement = createAnnouncement(db, {
      ...body,
      createdBy: req.userId,
      now: now(),
    });
    res.status(201).json({ ok: true, announcement });
  }));

  router.delete('/api/announcements/:id', requireSuperAdmin, (req, res) => {
    const deleted = deleteAnnouncement(db, req.params.id);
    if (!deleted) {
      return res.status(404).json({ ok: false, error: 'Announcement not found.' });
    }
    return res.json({ ok: true, deleted: true, id: req.params.id });
  });

  const handleAdminStatus = (req, res) => {
    const env = getEnv();
    const check = isSuperAdminUser(db, req.userId, env);
    res.json({
      ok: true,
      is_superadmin: check.isSuperAdmin,
      embed_enabled: isEnterpriseEmbedEnabled(env),
      saas_billing_enabled: isSaasBillingEnabled(env),
    });
  };
  router.get('/api/admin/status', requireAuth, handleAdminStatus);
  router.get('/api/admin/capabilities', requireAuth, handleAdminStatus);

  const handleAdminOverview = (req, res) => {
    res.json(getAdminHealthOverview(db, now()));
  };
  router.get('/api/admin/overview', requireSuperAdmin, handleAdminOverview);
  router.get('/api/admin/health', requireSuperAdmin, handleAdminOverview);

  router.get('/api/admin/posts/:id/debug', requireSuperAdmin, (req, res) => {
    if (!/^\d+$/.test(String(req.params.id || ''))) {
      return res.status(400).json({ ok: false, error: 'Post ID must be a positive integer.' });
    }
    const exported = buildRedactedPostDebugExport(db, Number(req.params.id), now());
    if (!exported) {
      return res.status(404).json({ ok: false, error: 'Post not found.' });
    }
    return res.json(exported);
  });

  // =========================================================================
  // 4. Headless Embedding & Self-Hosted White-Label Config (PZ-119)
  // =========================================================================

  router.get('/api/enterprise/branding/resolve', (req, res) => {
    const domain = String(req.query.domain || '').trim();
    const resolved = resolveTenantBrandingByDomain(db, domain);
    if (!resolved) {
      return res.status(404).json({ ok: false, error: 'No custom branding configured for that domain.' });
    }
    return res.json({ ok: true, branding: resolved });
  });

  router.get('/api/enterprise/branding', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    res.json({
      ok: true,
      branding: getTenantBranding(db, ctx.ws.id),
      embed_enabled: isEnterpriseEmbedEnabled(getEnv()),
    });
  });

  router.put('/api/enterprise/branding', requireAuth, ensureJsonBody, asyncRoute(async (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const body = isPlainObject(req.body) ? req.body : {};
    const branding = upsertTenantBranding(db, ctx.ws.id, body, { updatedBy: req.userId, now: now() });
    res.json({ ok: true, branding });
  }));

  router.post('/api/enterprise/embed/token', requireAuth, ensureJsonBody, asyncRoute(async (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const body = isPlainObject(req.body) ? req.body : {};
    const issued = issueEmbedToken(db, {
      workspaceId: ctx.ws.id,
      issuedByUserId: req.userId,
      scopes: body.scopes,
      ttlSeconds: body.ttl_seconds,
      origin: body.origin,
      externalUserId: body.external_user_id,
      jwtSecret,
      env: getEnv(),
      now,
    });
    res.status(201).json(issued);
  }));

  router.post('/api/enterprise/embed/verify', ensureJsonBody, (req, res) => {
    const body = isPlainObject(req.body) ? req.body : {};
    const header = String(req.headers.authorization || '');
    const bearer = /^Bearer\s+([^\s]+)$/i.exec(header);
    const rawToken = body.token || (bearer && bearer[1]) || '';
    const check = verifyEmbedToken(rawToken, {
      jwtSecret,
      expectedWorkspaceId: body.workspace_id ?? null,
      requiredScope: body.required_scope || null,
      origin: body.origin || req.headers.origin || null,
      env: getEnv(),
      nowSec: Math.floor(now().getTime() / 1000),
    });
    if (!check.valid) {
      const status = check.code === 'ENTERPRISE_EMBED_DISABLED' ? 403 : 401;
      return res.status(status).json({ ok: false, valid: false, code: check.code || 'INVALID_EMBED_TOKEN', reason: check.reason });
    }
    return res.json({ ok: true, valid: true, claims: check.claims });
  });

  // =========================================================================
  // 5. Opt-In SaaS Billing Entitlements & Live Webhooks (PZ-120)
  // =========================================================================

  router.get('/api/billing/entitlements', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const entitlements = getWorkspaceEntitlements(db, ctx.ws.id, getEnv());
    res.json({ ok: true, ...entitlements });
  });

  router.post('/api/billing/webhooks/stripe', ensureRawBody, (req, res) => {
    const rawBody = req.rawBody !== undefined ? req.rawBody : req.body;
    const signatureHeader = req.headers['stripe-signature'] || '';
    const result = processStripeWebhook(db, {
      rawBody,
      signatureHeader,
      env: getEnv(),
      now,
    });
    res.status(result.status || (result.ok ? 200 : 400)).json(result);
  });

  router.post('/api/billing/webhooks/revenuecat', ensureJsonBody, (req, res) => {
    const result = processRevenueCatWebhook(db, {
      authHeader: req.headers.authorization || '',
      body: req.body,
      env: getEnv(),
      now,
    });
    res.status(result.status || (result.ok ? 200 : 400)).json(result);
  });

  return router;
}

module.exports = {
  ENTERPRISE_MIGRATION_SQL,
  applyEnterpriseMigration,
  createEnterpriseRouter,
};
