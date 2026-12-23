'use strict';

// OmniSocial Phase 4 — Unified Tier-2 OAuth2 Channels Express Router
// Endpoints:
//   - GET/POST/DELETE /api/oauth-apps/byok             (Workspace BYOK OAuth credentials; zero secret leakage)
//   - POST /api/oauth/connect/:provider/start          (OAuth2 + PKCE S256 start with 15m single-use state)
//   - GET  /api/oauth/connect/:provider/callback       (PKCE S256 verify, anti-replay, token vault / multiAdd)
//   - POST /api/oauth/connect/:provider/pages          (PZ-038 multiAdd atomic multi-page save + dedup)
//   - GET/POST/DELETE /api/integrations/connect-link   (PZ-039 1-Hr shareable client connect link management)
//   - GET/POST /api/integrations/connect/:token        (PZ-039 passwordless client OAuth onboarding)
//   - GET  /api/connections/:id/scope-check            (PZ-041 incremental scope diff & feature flags)
//   - POST /api/connections/:id/migrate                (PZ-041 in-place provider migration preserving ID & posts)
//   - POST /api/connections/:id/refresh                (Token auto-refresh with AES-256-GCM re-encryption)
//   - GET  /api/posts/:id/missing                      (PZ-042 fetch candidate live releases)
//   - PUT  /api/posts/:id/release-id                   (PZ-042 bind verified external release ID)
//   - GET  /api/channels/:id/mentions                  (PZ-049 cached native @mentions lookup)

const express = require('express');
const { loadKey } = require('../crypto-box');
const { verifyToken } = require('../auth');
const { ensureWorkspace, memberRole } = require('../connect-team');
const {
  listWorkspaceOAuthApps,
  upsertWorkspaceOAuthApp,
  deleteWorkspaceOAuthApp,
  startOAuthFlow,
  completeOAuthCallback,
  consumePendingPageSelection,
  previewFacebookPageSelection,
  previewLinkedInstagramSelection,
  previewAccountSelection,
  saveLinkedInstagramSelection,
  saveProviderPages,
  createClientConnectLink,
  inspectClientConnectLink,
  redeemClientConnectLink,
  revokeClientConnectLink,
  renewClientConnectLink,
  listClientConnectLinks,
  finishClientConnectLink,
  releaseClientConnectLink,
  readClientSelection,
  saveClientSelection,
  checkConnectionScopes,
  migrateProviderInPlace,
  refreshOAuthConnection,
  fetchMissingReleasesForPost,
  reconcilePostReleaseId,
  searchChannelMentions,
  normalizeOAuthProvider,
  isSafeRedirectUri,
  OAUTH_PROVIDERS,
  resolveOAuthCredentials,
} = require('./oauth-vault');
const { CHANNEL_LIST } = require('./registry');
const { OAUTH_SETUP } = require('../connect-catalog');
const clientPage = require('./client-connect-page');

const ROLE_RANK = Object.freeze({ viewer: 1, editor: 2, admin: 3, owner: 4 });

const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function strictId(v) {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 1000000000) return v;
  if (typeof v === 'string' && /^\d+$/.test(v.trim())) {
    const n = Number(v.trim());
    if (n >= 1 && n <= 1000000000) return n;
  }
  return null;
}

function baseOriginOf(req) {
  const proto = req.protocol || 'http';
  const host = (typeof req.get === 'function' && req.get('host')) || '127.0.0.1:3000';
  return `${proto}://${host}`;
}

/* Only this same app may be the place a person returns to. */
function appReturnUrlOf(req, res, value) {
  if (typeof value !== 'string' || !value.endsWith('#connect')) return '';
  const beforeHash = value.slice(0, -'#connect'.length);
  if (!isSafeRedirectUri(beforeHash)) return '';
  const url = new URL(beforeHash);
  const acceptedCorsOrigin = res.get('Access-Control-Allow-Origin');
  const front = typeof acceptedCorsOrigin === 'string' && acceptedCorsOrigin === req.get('origin')
    ? acceptedCorsOrigin : null;
  if (url.origin !== baseOriginOf(req) && url.origin !== front) return '';
  if (url.search || !/(?:\/|\/index\.html)$/.test(url.pathname)) return '';
  return url.toString();
}

/* Behind a proxy the server may not see its own public address; the owner can set it once. */
const publicBase = (req, env) => {
  const fixed = String((env && env.OMNI_OAUTH_REDIRECT_BASE) || '').trim().replace(/\/+$/, '');
  return /^https?:\/\/[^\s?#]+$/i.test(fixed) ? fixed : baseOriginOf(req);
};
const callbackAddress = (req, provider, env) => `${publicBase(req, env)}/api/oauth/connect/${provider}/callback`;
const isLoopback = (url) => { try { return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname); } catch { return false; } };

/* The platform sends a person's browser here. Without an app to return to, show words instead of code. */
const wantsPage = (req) => typeof req.accepts === 'function' && req.accepts(['json', 'html']) === 'html';
function sendCallbackPage(res, status, title, text) {
  res.set('Referrer-Policy', 'no-referrer');
  res.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  return res.status(status).type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><h1>${title}</h1><p>${text}</p><p>You can close this page and go back to OmniSocial.</p></html>`);
}

function defaultRequireAuth(db, jwtSecret) {
  return (req, res, next) => {
    if (Number.isInteger(req.userId) && req.userId >= 1) return next();
    const header = (req.headers && req.headers.authorization) || '';
    const bearer = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(header);
    const payload = bearer && jwtSecret ? verifyToken(bearer[1], jwtSecret) : null;
    if (!payload) return res.status(401).json({ ok: false, error: 'Authentication required.' });
    const u = db.prepare('SELECT token_version FROM users WHERE id = ?').get(payload.sub);
    if (!u || (payload.tv || 0) !== u.token_version) {
      return res.status(401).json({ ok: false, error: 'Session expired. Please sign in again.' });
    }
    req.userId = payload.sub;
    req.tokenVersion = payload.tv || 0;
    return next();
  };
}

function defaultResolveWorkspaceFor(db) {
  return (req, res, minRole = 'viewer', explicitWsId = undefined) => {
    const rawId = explicitWsId !== undefined
      ? explicitWsId
      : (req.body?.workspace_id ?? req.query?.workspace_id);
    if (rawId !== undefined && rawId !== null && rawId !== '') {
      const parsed = strictId(rawId);
      if (!parsed) {
        res.status(404).json({ ok: false, error: 'Workspace not found.' });
        return null;
      }
      const ws = db.prepare('SELECT * FROM workspaces WHERE id = ?').get(parsed);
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
    }
    const ws = ensureWorkspace(db, req.userId);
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

function sendVaultError(res, err) {
  const status = Number.isInteger(err && err.status) && err.status >= 400 && err.status < 600
    ? err.status
    : 500;
  const payload = {
    ok: false,
    code: (err && err.code) || (status === 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST'),
    error: status === 500 ? 'Internal OAuth vault error.' : String((err && err.message) || 'Request failed.'),
  };
  if (err && err.details && status < 500) {
    payload.details = err.details;
  }
  return res.status(status).json(payload);
}

function createOAuthChannelsRouter(db, deps = {}) {
  const router = express.Router();
  const jwtSecret = deps.jwtSecret || process.env.JWT_SECRET || '';
  const encKey = deps.encryptionKey
    ? (Buffer.isBuffer(deps.encryptionKey) ? deps.encryptionKey : loadKey(deps.encryptionKey, jwtSecret))
    : (deps.key
      ? (Buffer.isBuffer(deps.key) ? deps.key : loadKey(deps.key, jwtSecret))
      : loadKey(undefined, jwtSecret));

  const requireAuth = deps.requireAuth || defaultRequireAuth(db, jwtSecret);
  const resolveWorkspaceFor = deps.resolveWorkspaceFor || defaultResolveWorkspaceFor(db);
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const env = deps.env || process.env;
  const now = deps.now;
  const adapters = deps.adapters || null;

  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // ==========================================================================
  // 1. Workspace BYOK OAuth Apps (/api/oauth-apps/byok) — Zero Secret Leakage
  // ==========================================================================

  router.get('/api/oauth-apps/byok', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    try {
      const data = listWorkspaceOAuthApps(db, ctx.ws.id, { env, adapters });
      return res.json({
        ok: true,
        workspace_id: ctx.ws.id,
        apps: data.apps,
        total: data.apps.length,
        env_fallback_providers: data.env_fallback_providers,
      });
    } catch (err) {
      return sendVaultError(res, err);
    }
  });

  router.post('/api/oauth-apps/byok', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      const saved = upsertWorkspaceOAuthApp(db, {
        workspaceId: ctx.ws.id,
        provider: b.provider,
        clientId: b.client_id,
        clientSecret: b.client_secret,
        redirectUri: b.redirect_uri ?? '',
        scopesOverride: b.scopes_override ?? b.scopes ?? '',
        extraConfig: b.extra_config,
        enabled: b.enabled !== false,
        userId: req.userId,
        encryptionKey: encKey,
        now,
      });
      return res.status(saved.created ? 201 : 200).json({
        ok: true,
        created: saved.created,
        app: saved.app,
      });
    } catch (err) {
      return sendVaultError(res, err);
    }
  });

  const handleDeleteByok = (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const target = req.params.providerOrId
      || req.query.provider
      || req.query.id
      || (req.body && (req.body.provider || req.body.id))
      || '';
    if (!String(target).trim()) {
      return res.status(400).json({ ok: false, code: 'PROVIDER_REQUIRED', error: 'provider or id is required to delete a BYOK OAuth app.' });
    }
    try {
      const out = deleteWorkspaceOAuthApp(db, ctx.ws.id, target, { userId: req.userId });
      if (!out.deleted) {
        return res.status(404).json({ ok: false, code: 'BYOK_APP_NOT_FOUND', error: 'Workspace BYOK OAuth app not found.' });
      }
      return res.json({ ok: true, deleted: true, id: out.id, provider: out.provider });
    } catch (err) {
      return sendVaultError(res, err);
    }
  };
  router.delete('/api/oauth-apps/byok', requireAuth, handleDeleteByok);
  router.delete('/api/oauth-apps/byok/:providerOrId', requireAuth, handleDeleteByok);

  // How each platform connects on this server, what is still missing and the exact address to register.
  // Says whether an app id and secret exist, never their values.
  router.get('/api/connections/options', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const platforms = {};
    for (const ch of CHANNEL_LIST) {
      if (ch.directSupported) { platforms[ch.name] = { kind: 'direct', fields: ch.directFields }; continue; }
      const provider = ch.id === 'x' || ch.authMode === 'oauth2' ? normalizeOAuthProvider(ch.id) : '';
      const setup = provider ? OAUTH_SETUP[provider] : null;
      if (!setup) { platforms[ch.name] = { kind: ch.id === 'whatsapp' ? 'whatsapp' : 'manual' }; continue; }
      let creds = null;
      let broken = false;
      try { creds = resolveOAuthCredentials(db, ctx.ws.id, provider, { encryptionKey: encKey, env, adapters }); } catch { broken = true; }
      const redirectUri = (creds && creds.redirectUri) || callbackAddress(req, provider, env);
      platforms[ch.name] = {
        kind: 'oauth', provider, configured: Boolean(creds), unreadable: broken,
        source: creds ? (creds.source === 'server_env' ? 'server' : 'workspace') : '',
        redirect_uri: redirectUri,
        custom_redirect: Boolean(creds && creds.redirectUri),
        needs_public_https: !redirectUri.startsWith('https://') && !(setup.localOk && isLoopback(redirectUri)),
        chooser: Boolean(OAUTH_PROVIDERS[provider].multiAdd), setup,
      };
    }
    return res.json({ ok: true, workspace_id: ctx.ws.id, role: ctx.role, can_connect: ROLE_RANK[ctx.role] >= ROLE_RANK.admin, platforms });
  });

  // ==========================================================================
  // 2. Unified OAuth2 + PKCE Connect Start, Callback & multiAdd Pages
  // ==========================================================================

  // For a client without a login. The address the platform returns to is ours to decide, never the visitor's.
  const redeemFor = (req, token, wanted) => {
    const inspected = inspectClientConnectLink(db, token, { now, env, adapters });
    const provider = normalizeOAuthProvider(wanted) || (wanted ? String(wanted) : inspected.provider) || '';
    const out = redeemClientConnectLink(db, token, {
      provider, defaultRedirectUri: callbackAddress(req, provider || 'oauth', env),
      startOAuth: true, encryptionKey: encKey, env, now, adapters,
    });
    const { workspace_name, provider: used, use_count, max_uses, remaining_uses, expires_at } = out.link;
    return { ...out, link: { workspace_name, provider: used, use_count, max_uses, remaining_uses, expires_at } };
  };

  router.post('/api/oauth/connect/:provider/start', (req, res, next) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    // Allow passwordless client onboarding when a valid client_connect_token is supplied
    if (typeof b.client_connect_token === 'string' && b.client_connect_token.trim()) {
      try {
        const redeemed = redeemFor(req, b.client_connect_token.trim(), req.params.provider);
        return res.json({ ok: true, ...redeemed.oauth, client_connect_link: redeemed.link });
      } catch (err) {
        return sendVaultError(res, err);
      }
    }
    return requireAuth(req, res, () => {
      const ctx = resolveWorkspaceFor(req, res, 'admin');
      if (!ctx) return;
      try {
        const normProv = normalizeOAuthProvider(req.params.provider);
        let reconnectId = null;
        if (b.reconnect_connection_id !== undefined && b.reconnect_connection_id !== null && b.reconnect_connection_id !== '') {
          reconnectId = strictId(b.reconnect_connection_id);
          if (!reconnectId) {
            return res.status(400).json({ ok: false, code: 'INVALID_CONNECTION_ID', error: 'reconnect_connection_id must be a positive integer.' });
          }
        }
        const exactMetaReturn = ['facebook','instagram','instagram-standalone'].includes(normProv);
        const managerReturn = exactMetaReturn && b.return_url
          ? appReturnUrlOf(req, res, b.return_url) : '';
        if (exactMetaReturn && b.return_url && !managerReturn) {
          return res.status(400).json({ ok: false, code: normProv === 'facebook' ? 'FACEBOOK_RETURN_URL_INVALID' : 'INSTAGRAM_RETURN_URL_INVALID', error: 'Return to the same OmniSocial app to finish connecting the account.' });
        }
        // The other platforms may still pass an outside address for their own scripts; only a checked one is followed.
        const appReturn = managerReturn || (!exactMetaReturn && b.return_url ? appReturnUrlOf(req, res, b.return_url) : '');
        if (!exactMetaReturn && String(b.return_url || '').includes('#') && !appReturn) {
          return res.status(400).json({ ok: false, code: 'RETURN_URL_INVALID', error: 'Return to the same OmniSocial app to finish connecting the account.' });
        }
        const started = startOAuthFlow(db, {
          workspaceId: ctx.ws.id,
          userId: req.userId,
          provider: req.params.provider,
          redirectUri: b.redirect_uri || '',
          defaultRedirectUri: callbackAddress(req, normProv || req.params.provider, env),
          scopes: b.scopes || null,
          reconnectConnectionId: reconnectId,
          targetProvider: b.target_provider || null,
          customerId: b.customer_id || null,
          returnUrl: appReturn || (exactMetaReturn ? '' : b.return_url || ''),
          facebookManagerReturn: !!managerReturn,
          appReturn: !!appReturn,
          facebookMessenger: normProv === 'facebook' && b.facebook_messenger === true,
          instagramMessenger: normProv === 'instagram' && b.instagram_messenger === true,
          instagramComments: normProv === 'instagram-standalone' && b.instagram_comments === true,
          encryptionKey: encKey,
          env,
          now,
          adapters,
        });
        return res.json(started);
      } catch (err) {
        return sendVaultError(res, err);
      }
    });
  });

  // Fragments stay in the browser: a selection token never lands in a query address, a referrer or a log.
  // The app reloads the real connection list, so nothing here counts as proof of a connection.
  const backToApp = (res, returnUrl, values) => {
    const target = new URL(returnUrl);
    target.hash = 'connect?' + new URLSearchParams(values).toString();
    res.set('Referrer-Policy', 'no-referrer');
    return res.redirect(302, target.toString());
  };

  const clientProblem = (res, err) => clientPage.sendProblem(res, Number.isInteger(err && err.status) ? err.status : 500, String((err && err.code) || ''));
  const showChooser = (res, token, missing = false) => {
    const { provider, label, workspaceName, pages } = readClientSelection(db, token, { encryptionKey: encKey, now });
    return clientPage.sendChooser(res, { workspace: workspaceName, provider, name: label, selectionToken: token, missing,
      pages: pages.map((p) => ({ id: p.id, name: p.name || p.handle, detail: p.handle !== p.name ? p.handle : '' })) });
  };

  router.get('/api/oauth/connect/:provider/callback', asyncRoute(async (req, res) => {
    try {
      const result = await completeOAuthCallback(db, {
        provider: req.params.provider,
        code: typeof req.query.code === 'string' ? req.query.code : '',
        state: typeof req.query.state === 'string' ? req.query.state : '',
        error: typeof req.query.error === 'string' ? req.query.error : '',
        errorDescription: typeof req.query.error_description === 'string' ? req.query.error_description : '',
        encryptionKey: encKey,
        fetchImpl,
        env,
        now,
        adapters,
      });
      const clientOf = result.client_workspace_name;
      delete result.client_workspace_name;
      if (clientOf !== undefined && wantsPage(req)) {
        return result.requires_page_selection
          ? showChooser(res, result.selection_token)
          : clientPage.sendDone(res, { workspace: clientOf, handles: [result.connection && result.connection.handle].filter(Boolean) });
      }
      if (result.app_return_url) {
        return backToApp(res, result.app_return_url, {
          connected: result.provider,
          ...(result.requires_page_selection && result.selection_token ? { selection_token: result.selection_token } : {}),
          ...(result.connection ? { connection: String(result.connection.id) } : {}),
        });
      }
      if (String(req.query.redirect || '') === '1' && result.return_url && isSafeRedirectUri(result.return_url)
          && !(result.provider === 'instagram' && result.requires_page_selection)) {
        const target = new URL(result.return_url);
        target.searchParams.set('connected', result.provider);
        if (result.requires_page_selection && result.selection_token) {
          target.searchParams.set('selection_token', result.selection_token);
        }
        return res.redirect(302, target.toString());
      }
      if (wantsPage(req) && !result.requires_page_selection) {
        return sendCallbackPage(res, 200, 'Account connected', 'OmniSocial saved the connection.');
      }
      return res.json(result);
    } catch (err) {
      const provider = normalizeOAuthProvider(req.params.provider);
      if (wantsPage(req) && err && err.fromClient) return clientProblem(res, err);
      if (wantsPage(req) && err && err.appReturnUrl) {
        return backToApp(res, err.appReturnUrl, { connect_error: String(err.code || 'UNKNOWN').slice(0, 60), ...(provider ? { provider } : {}) });
      }
      if (wantsPage(req)) {
        return sendCallbackPage(res, Number.isInteger(err?.status) ? err.status : 500, 'Account not connected',
          err?.code === 'OAUTH_ACCESS_DENIED' ? 'The platform says access was not approved. Nothing was saved.'
            : 'This approval link is no longer valid, or the platform refused it. Nothing was saved. Start again from OmniSocial.');
      }
      return sendVaultError(res, err);
    }
  }));

  // Manager chooser: credentials and selection token remain server-side/body-only.
  router.post('/api/oauth/connect/facebook/pages/preview', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    try {
      const result = previewFacebookPageSelection(db, req.body?.selection_token, {
        expectedWorkspaceId: ctx.ws.id, facebookActorId: req.userId, encryptionKey: encKey, now,
      });
      return res.json(result);
    } catch (err) {
      return sendVaultError(res, err);
    }
  });

  router.post('/api/oauth/connect/instagram/pages/preview', requireAuth, (req,res) => {
    const ctx = resolveWorkspaceFor(req,res,'admin');
    if (!ctx) return;
    const token = req.body?.selection_token;
    if (typeof token !== 'string' || !/^omni_sel_[A-Za-z0-9_-]{32}$/.test(token)) {
      return res.status(400).json({ok:false,code:'SELECTION_TOKEN_INVALID',error:'Use a valid one-time Instagram selection code.'});
    }
    try {
      res.set('Cache-Control','no-store');
      return res.json(previewLinkedInstagramSelection(db,token,{
        expectedWorkspaceId:ctx.ws.id,facebookActorId:req.userId,encryptionKey:encKey,now,
      }));
    } catch (err) { return sendVaultError(res,err); }
  });

  router.post('/api/oauth/connect/:provider/pages/preview', requireAuth, (req, res, next) => {
    const provider = normalizeOAuthProvider(req.params.provider);
    if (!OAUTH_PROVIDERS[provider]?.multiAdd) return next();
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    try {
      return res.json(previewAccountSelection(db, req.body?.selection_token, {
        provider, actorId: req.userId, expectedWorkspaceId: ctx.ws.id, encryptionKey: encKey, now,
      }));
    } catch (err) { return sendVaultError(res, err); }
  });

  router.post('/api/oauth/connect/:provider/pages',(req,res,next) => {
    if (normalizeOAuthProvider(req.params.provider) !== 'instagram') return next();
    const b = req.body || {};
    if (typeof b.selection_token !== 'string' || !/^omni_sel_[A-Za-z0-9_-]{32}$/.test(b.selection_token)
        || !Array.isArray(b.selected_ids) || b.selected_ids.length < 1 || b.selected_ids.length > 8
        || new Set(b.selected_ids).size !== b.selected_ids.length
        || b.selected_ids.some(id=>typeof id !== 'string' || !/^[1-9][0-9]{0,79}$/.test(id)) || b.pages !== undefined) {
      return res.status(400).json({ok:false,code:'INSTAGRAM_LINKED_SELECTION_REQUIRED',
        error:'Select up to eight authorized Instagram accounts from the active selection.'});
    }
    const save = async (ctx,userId) => {
      try {
        const out = await saveLinkedInstagramSelection(db,b.selection_token,b.selected_ids,{
          expectedWorkspaceId:ctx?.ws.id ?? null,facebookActorId:userId,encryptionKey:encKey,fetchImpl,now,adapters,
        });
        res.set('Cache-Control','no-store');
        return res.status(201).json(out);
      } catch (err) { return sendVaultError(res,err); }
    };
    if (!req.headers.authorization && !Number.isInteger(req.userId)) return save(null,null);
    return requireAuth(req,res,() => {
      const ctx = resolveWorkspaceFor(req,res,'admin');
      if (ctx) return save(ctx,req.userId);
    });
  });

  // PZ-038: multiAdd — atomic multi-page/account persistence with safe reconnect deduplication
  router.post('/api/oauth/connect/:provider/pages', (req, res) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const hasSelToken = typeof b.selection_token === 'string' && b.selection_token.trim() !== '';
    const exactFacebookPages = normalizeOAuthProvider(req.params.provider) === 'facebook';
    if (exactFacebookPages && (!hasSelToken || !/^omni_sel_[A-Za-z0-9_-]{32}$/.test(b.selection_token.trim()) ||
        !Array.isArray(b.selected_ids) || !b.selected_ids.length || b.selected_ids.length > 100 ||
        b.selected_ids.some(id => typeof id !== 'string' || !/^[1-9][0-9]{0,39}$/.test(id)) ||
        b.pages !== undefined)) {
      return res.status(400).json({
        ok: false, code: 'FACEBOOK_PAGE_SELECTION_REQUIRED', error: 'Choose Pages from an authorized Facebook Page selection.',
      });
    }

    const runSave = ({ workspaceId, userId, defaultSession = null, clientLinkId = null }) => {
      let saved = false;
      const done = (out) => {
        saved = true;
        finishClientConnectLink(db, clientLinkId, out.connections);
        return res.status(201).json(out);
      };
      try {
        if (exactFacebookPages) {
          const chosen = new Set(b.selected_ids.map(String));
          const serverPages = Array.isArray(defaultSession?.pages) ? defaultSession.pages : [];
          const pages = serverPages.filter(p => chosen.has(p.external_account_id) &&
            /^\d{1,40}$/.test(p.external_account_id) && p.platform === 'Facebook Page' && !!p.access_token);
          if (pages.length !== chosen.size) {
            return res.status(400).json({
              ok: false, code: 'FACEBOOK_PAGE_SELECTION_INVALID', error: 'Select only Pages shown by Facebook for this authorization.',
            });
          }
          const selected = saveProviderPages(db, workspaceId, 'facebook', pages, {
            exactFacebookPages: true, encryptionKey: encKey, userId,
            customerId: defaultSession.customerId || null,
            maxChannels: Number.isInteger(b.max_channels) ? b.max_channels : undefined,
            tokenExpiresAt: defaultSession.tokenExpiresAt || null,
            now, adapters,
          });
          return done(selected);
        }
        let pagesToSave = Array.isArray(b.pages) ? b.pages : [];
        if (defaultSession && Array.isArray(b.selected_ids) && b.selected_ids.length > 0 && pagesToSave.length === 0) {
          const wanted = new Set(b.selected_ids.map((x) => String(x)));
          pagesToSave = (defaultSession.pages || []).filter((p) =>
            wanted.has(String(p.external_account_id || p.externalAccountId || p.id || ''))
          );
        }
        // Enrich selected pages with server-held encrypted page tokens from selection session (never round-tripped to client!)
        if (defaultSession && Array.isArray(defaultSession.pages) && pagesToSave.length > 0) {
          const byExtId = new Map(
            defaultSession.pages.map((p) => [String(p.external_account_id || p.externalAccountId || p.id || ''), p])
          );
          pagesToSave = pagesToSave.map((item) => {
            const key = String(item.external_account_id || item.externalAccountId || item.id || '');
            const serverPage = key ? byExtId.get(key) : null;
            return {
              ...(serverPage || {}),
              ...item,
              access_token: (serverPage && (serverPage.access_token || serverPage.accessToken))
                || item.access_token
                || defaultSession.accessToken,
              refresh_token: (serverPage && (serverPage.refresh_token || serverPage.refreshToken))
                || item.refresh_token
                || defaultSession.refreshToken,
              token_expires_at: item.token_expires_at || defaultSession.tokenExpiresAt,
              scopes: item.scopes || defaultSession.scopes,
            };
          });
        }

        const out = saveProviderPages(db, workspaceId, req.params.provider, pagesToSave, {
          encryptionKey: encKey,
          userId,
          customerId: b.customer_id || (defaultSession && defaultSession.customerId) || null,
          maxChannels: Number.isInteger(b.max_channels) ? b.max_channels : undefined,
          scopes: b.scopes || (defaultSession && defaultSession.scopes) || '',
          tokenExpiresAt: b.token_expires_at || (defaultSession && defaultSession.tokenExpiresAt) || null,
          defaultAccessToken: defaultSession ? defaultSession.accessToken : null,
          defaultRefreshToken: defaultSession ? defaultSession.refreshToken : null,
          now,
          adapters,
        });
        return done(out);
      } catch (err) {
        return sendVaultError(res, err);
      } finally {
        if (clientLinkId && !saved) releaseClientConnectLink(db, clientLinkId);
      }
    };

    // If selection_token is present without Authorization header, allow passwordless client connect completion
    const hasAuthHeader = Boolean((req.headers && req.headers.authorization) || Number.isInteger(req.userId));
    if (hasSelToken && !hasAuthHeader) {
      try {
        const consumed = consumePendingPageSelection(db, b.selection_token, {
          expectedProvider: req.params.provider,
          encryptionKey: encKey,
          now,
        });
        return runSave({
          workspaceId: consumed.workspaceId,
          userId: consumed.userId,
          clientLinkId: consumed.meta?.clientLinkId || null,
          defaultSession: { ...consumed.session, customerId: consumed.meta?.customerId || null },
        });
      } catch (err) {
        return sendVaultError(res, err);
      }
    }

    return requireAuth(req, res, () => {
      const ctx = resolveWorkspaceFor(req, res, 'admin');
      if (!ctx) return;
      let defaultSession = null;
      if (hasSelToken) {
        try {
          const consumed = consumePendingPageSelection(db, b.selection_token, {
            expectedWorkspaceId: ctx.ws.id,
            expectedProvider: req.params.provider,
            facebookActorId: req.userId,
            encryptionKey: encKey,
            now,
          });
          defaultSession = { ...consumed.session, customerId: consumed.meta?.customerId || null };
        } catch (err) {
          return sendVaultError(res, err);
        }
      }
      return runSave({ workspaceId: ctx.ws.id, userId: req.userId, defaultSession });
    });
  });

  // ==========================================================================
  // 3. Client Connect Links (PZ-039): "Invite a client to connect"
  // ==========================================================================

  router.get('/api/integrations/connect-link', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const rows = listClientConnectLinks(db, ctx.ws.id, { now });
    return res.json({ ok: true, workspace_id: ctx.ws.id, links: rows, total: rows.length });
  });

  router.post('/api/integrations/connect-link', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      const created = createClientConnectLink(db, {
        workspaceId: ctx.ws.id,
        createdBy: req.userId,
        provider: b.provider ?? '',
        customerId: b.customer_id ?? null,
        label: b.label ?? '',
        redirectUrl: b.redirect_url ?? b.redirectUrl ?? '',
        allowMultiple: Boolean(b.allow_multiple ?? b.allowMultiple),
        maxUses: b.max_uses ?? b.maxUses ?? null,
        ttlSeconds: b.ttl_seconds ?? b.ttlSeconds ?? 3600,
        baseOrigin: publicBase(req, env),
        now,
      });
      return res.status(201).json({
        ...created,
        api_path: `/api/integrations/connect/${created.token}`,
      });
    } catch (err) {
      return sendVaultError(res, err);
    }
  });

  router.post('/api/integrations/connect-link/:id/renew', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    try {
      return res.json(renewClientConnectLink(db, ctx.ws.id, req.params.id, { userId: req.userId, baseOrigin: publicBase(req, env), now }));
    } catch (err) { return sendVaultError(res, err); }
  });

  router.delete('/api/integrations/connect-link/:id', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const out = revokeClientConnectLink(db, ctx.ws.id, req.params.id, { userId: req.userId, now });
    if (!out.revoked) {
      return res.status(404).json({ ok: false, code: 'LINK_NOT_FOUND', error: 'Client connect link not found.' });
    }
    return res.json({ ok: true, ...out });
  });

  // Public (no login): what the link is for, without the owner's label, client file or ids.
  const publicLink = (l) => ({
    ok: true, valid: true, workspace_name: l.workspace_name, provider: l.provider, remaining_uses: l.remaining_uses,
    expires_at: l.expires_at, available_providers: l.available_providers,
  });
  router.get('/api/integrations/connect/:token', (req, res) => {
    const token = String(req.params.token || '');
    const redirect = String(req.query.redirect || '') === '1';
    const inspected = inspectClientConnectLink(db, token, { now, env, adapters });
    if (!inspected.ok) return res.status(inspected.status).json({ ok: false, code: inspected.code, error: inspected.error });
    if (!redirect && String(req.query.start || '') !== '1') return res.json(publicLink(inspected));
    try {
      const redeemed = redeemFor(req, token, typeof req.query.provider === 'string' ? req.query.provider : '');
      return redirect ? res.redirect(302, redeemed.oauth.authorization_url) : res.json(redeemed);
    } catch (err) {
      return sendVaultError(res, err);
    }
  });

  router.post('/api/integrations/connect/:token/start', (req, res) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      return res.json(redeemFor(req, String(req.params.token || ''), typeof b.provider === 'string' ? b.provider : ''));
    } catch (err) {
      return sendVaultError(res, err);
    }
  });

  // The pages the client really sees. Opening the link changes nothing, so previews in mail and chat cannot use it up.
  router.get('/integrations/connect/:token', (req, res) => {
    const link = inspectClientConnectLink(db, req.params.token, { now, env, adapters });
    if (!link.ok) return clientPage.sendProblem(res, link.status, link.code);
    const both = link.available_providers.includes('instagram') && link.available_providers.includes('instagram-standalone');
    const platforms = link.available_providers.map((id) => ({ id, name: OAUTH_PROVIDERS[id].platform + (both && id === 'instagram' ? ' through Facebook' : '') }));
    if (!platforms.length) return clientPage.sendProblem(res, 503, 'NOT_READY');
    return clientPage.sendInvite(res, { token: req.params.token, workspace: link.workspace_name, platforms,
      expiresAt: link.expires_at, uses: link.remaining_uses, nowMs: (now ? new Date(typeof now === 'function' ? now() : now) : new Date()).getTime() });
  });

  router.post('/integrations/connect/:token/start', (req, res) => {
    try {
      const provider = req.body && typeof req.body.provider === 'string' ? req.body.provider : '';
      const { oauth, link } = redeemFor(req, String(req.params.token || ''), provider);
      return clientPage.sendLeave(res, { name: OAUTH_PROVIDERS[link.provider].platform, url: oauth.authorization_url });
    } catch (err) { return clientProblem(res, err); }
  });

  router.post('/integrations/connect-choose', asyncRoute(async (req, res) => {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const token = typeof b.selection_token === 'string' ? b.selection_token : '';
    const ids = [].concat(b.account === undefined ? [] : b.account).map(String);
    try {
      if (!ids.length) return showChooser(res, token, true);
      const { workspaceName } = readClientSelection(db, token, { encryptionKey: encKey, now });
      const saved = await saveClientSelection(db, token, ids, { encryptionKey: encKey, fetchImpl, now, adapters });
      return clientPage.sendDone(res, { workspace: workspaceName, handles: saved.connections.map((c) => c.handle) });
    } catch (err) { return clientProblem(res, err); }
  }));

  // ==========================================================================
  // 4. Incremental Scope Check, In-Place Provider Migration & Refresh (PZ-041)
  // ==========================================================================

  router.get('/api/connections/:id/scope-check', requireAuth, (req, res) => {
    const connId = strictId(req.params.id);
    if (!connId) return res.status(400).json({ ok: false, code: 'INVALID_CONNECTION_ID', error: 'Invalid connection ID.' });
    const row = db.prepare('SELECT id, workspace_id FROM social_connections WHERE id = ?').get(connId);
    if (!row) return res.status(404).json({ ok: false, code: 'CONNECTION_NOT_FOUND', error: 'Connection not found.' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role) return res.status(403).json({ ok: false, code: 'FORBIDDEN', error: 'Workspace membership required.' });
    try {
      const report = checkConnectionScopes(db, row.workspace_id, connId, { env, adapters });
      return res.json(report);
    } catch (err) {
      return sendVaultError(res, err);
    }
  });

  router.post('/api/connections/:id/migrate', requireAuth, (req, res) => {
    const connId = strictId(req.params.id);
    if (!connId) return res.status(400).json({ ok: false, code: 'INVALID_CONNECTION_ID', error: 'Invalid connection ID.' });
    const row = db.prepare('SELECT id, workspace_id FROM social_connections WHERE id = ?').get(connId);
    if (!row) return res.status(404).json({ ok: false, code: 'CONNECTION_NOT_FOUND', error: 'Connection not found.' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK.admin) {
      return res.status(403).json({ ok: false, code: 'FORBIDDEN', error: 'Admin or owner permission required to migrate connections.' });
    }
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const targetProvider = b.target_provider || b.targetProvider || b.provider || '';
    try {
      const result = migrateProviderInPlace(db, row.workspace_id, connId, targetProvider, {
        accessToken: b.access_token || null,
        refreshToken: b.refresh_token || null,
        tokenExpiresAt: b.token_expires_at,
        scopes: b.scopes,
        externalAccountId: b.external_account_id,
        markReconnectIfScopesMissing: Boolean(b.mark_reconnect_if_scopes_missing),
        encryptionKey: encKey,
        actorUserId: req.userId,
        env,
        now,
        adapters,
      });
      return res.json(result);
    } catch (err) {
      return sendVaultError(res, err);
    }
  });

  router.post('/api/connections/:id/refresh', requireAuth, asyncRoute(async (req, res) => {
    const connId = strictId(req.params.id);
    if (!connId) return res.status(400).json({ ok: false, code: 'INVALID_CONNECTION_ID', error: 'Invalid connection ID.' });
    const row = db.prepare('SELECT id, workspace_id FROM social_connections WHERE id = ?').get(connId);
    if (!row) return res.status(404).json({ ok: false, code: 'CONNECTION_NOT_FOUND', error: 'Connection not found.' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK.admin) {
      return res.status(403).json({ ok: false, code: 'FORBIDDEN', error: 'Admin or owner permission required to refresh connections.' });
    }
    try {
      const out = await refreshOAuthConnection(db, row.workspace_id, connId, {
        encryptionKey: encKey,
        fetchImpl,
        env,
        actorUserId: req.userId,
        now,
        adapters,
      });
      return res.status(out.ok ? 200 : 400).json(out);
    } catch (err) {
      return sendVaultError(res, err);
    }
  }));

  // ==========================================================================
  // 5. Missing-Release Reconciliation (PZ-042)
  // ==========================================================================

  router.get('/api/posts/:id/missing', requireAuth, asyncRoute(async (req, res) => {
    const postId = strictId(req.params.id);
    if (!postId) return res.status(400).json({ ok: false, code: 'INVALID_POST_ID', error: 'Invalid post ID.' });
    const post = db.prepare('SELECT id, user_id, workspace_id FROM posts WHERE id = ?').get(postId);
    if (!post) return res.status(404).json({ ok: false, code: 'POST_NOT_FOUND', error: 'Post not found.' });
    let wsId = post.workspace_id;
    if (wsId) {
      const role = memberRole(db, wsId, req.userId);
      if (!role) return res.status(403).json({ ok: false, code: 'FORBIDDEN', error: 'Workspace membership required.' });
    } else {
      if (post.user_id !== req.userId) return res.status(403).json({ ok: false, code: 'FORBIDDEN', error: 'Not authorized for this post.' });
      const personalWs = ensureWorkspace(db, req.userId);
      wsId = personalWs ? personalWs.id : null;
    }
    try {
      const out = await fetchMissingReleasesForPost(db, {
        workspaceId: wsId,
        userId: req.userId,
        postId,
        encryptionKey: encKey,
        fetchImpl,
        adapters,
      });
      return res.json(out);
    } catch (err) {
      return sendVaultError(res, err);
    }
  }));

  router.put('/api/posts/:id/release-id', requireAuth, (req, res) => {
    const postId = strictId(req.params.id);
    if (!postId) return res.status(400).json({ ok: false, code: 'INVALID_POST_ID', error: 'Invalid post ID.' });
    const post = db.prepare('SELECT id, user_id, workspace_id FROM posts WHERE id = ?').get(postId);
    if (!post) return res.status(404).json({ ok: false, code: 'POST_NOT_FOUND', error: 'Post not found.' });
    let wsId = post.workspace_id;
    if (wsId) {
      const role = memberRole(db, wsId, req.userId);
      if (!role || ROLE_RANK[role] < ROLE_RANK.editor) {
        return res.status(403).json({ ok: false, code: 'FORBIDDEN', error: 'Editor, admin, or owner permission required.' });
      }
    } else if (post.user_id !== req.userId) {
      return res.status(403).json({ ok: false, code: 'FORBIDDEN', error: 'Not authorized for this post.' });
    }
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      const out = reconcilePostReleaseId(db, {
        workspaceId: wsId,
        userId: req.userId,
        postId,
        releaseId: b.release_id ?? b.releaseId ?? '',
        releaseUrl: b.release_url ?? b.releaseUrl ?? null,
        now,
      });
      return res.json(out);
    } catch (err) {
      return sendVaultError(res, err);
    }
  });

  // ==========================================================================
  // 6. Cached Native @Mentions Lookup (PZ-049)
  // ==========================================================================

  router.get('/api/channels/:id/mentions', requireAuth, asyncRoute(async (req, res) => {
    const connId = strictId(req.params.id);
    if (!connId) return res.status(400).json({ ok: false, code: 'INVALID_CHANNEL_ID', error: 'Invalid channel ID.' });
    const conn = db.prepare('SELECT id, workspace_id FROM social_connections WHERE id = ?').get(connId);
    if (!conn) return res.status(404).json({ ok: false, code: 'CONNECTION_NOT_FOUND', error: 'Channel connection not found.' });
    const role = memberRole(db, conn.workspace_id, req.userId);
    if (!role) return res.status(403).json({ ok: false, code: 'FORBIDDEN', error: 'Workspace membership required.' });
    const query = typeof req.query.q === 'string'
      ? req.query.q
      : (typeof req.query.query === 'string' ? req.query.query : '');
    const forceRefresh = String(req.query.refresh || '') === '1' || String(req.query.refresh || '') === 'true';
    try {
      const out = await searchChannelMentions(db, {
        workspaceId: conn.workspace_id,
        connectionId: connId,
        query,
        forceRefresh,
        encryptionKey: encKey,
        fetchImpl,
        adapters,
        now,
      });
      return res.json(out);
    } catch (err) {
      return sendVaultError(res, err);
    }
  }));

  return router;
}

module.exports = {
  createOAuthChannelsRouter,
};
