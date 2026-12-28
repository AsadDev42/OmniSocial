'use strict';

// PZ-090, PZ-091, PZ-096: OAuth2 Provider + RFC 7591 Dynamic Client Registration (DCR),
// RFC 8414 / RFC 9728 Discovery Metadata, PKCE S256 Authorize/Token/Revoke,
// Approved Apps management, and Cloud-to-Self-Hosted MCP Relay registration.

const crypto = require('node:crypto');
const { encryptToken, decryptToken } = require('./crypto-box');
const { validatePublicHttpsUrl } = require('./direct-publishers');
const { isScopeAllowedForRole, getLiveWorkspaceRole } = require('./agent-trust');

const OAUTH_SCOPES_SUPPORTED = Object.freeze([
  'mcp.read',
  'mcp.write',
  'post.read',
  'post.draft',
  'post.review',
  'post.ready',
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
]);

const DEFAULT_OAUTH_SCOPES = Object.freeze([
  'mcp.read',
  'mcp.write',
  'post.read',
  'post.draft',
  'post.review',
  'channel.read',
  'analytics.read',
  'slot.read',
]);

const CODE_TTL_MS = 5 * 60 * 1000;        // 5 minutes
const ACCESS_TTL_MS = 60 * 60 * 1000;     // 1 hour
const REFRESH_TTL_MS = 30 * 86400 * 1000; // 30 days
const MAX_RELAYS_PER_WORKSPACE = 20;

function sha256(val) {
  return crypto.createHash('sha256').update(String(val), 'utf8').digest('hex');
}

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(9).toString('hex')}`;
}

function computePkceS256(codeVerifier) {
  return crypto.createHash('sha256').update(String(codeVerifier), 'utf8').digest('base64url');
}

function isAllowedRedirectUri(rawUri) {
  if (typeof rawUri !== 'string' || !rawUri.trim() || rawUri.length > 1024) return false;
  if (/[\u0000-\u001F\u007F\\]/.test(rawUri)) return false;
  let u;
  try { u = new URL(rawUri.trim()); } catch { return false; }
  if (u.username || u.password || u.hash) return false;
  if (u.protocol === 'https:') {
    const host = u.hostname.toLowerCase();
    if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
      return false;
    }
    return true;
  }
  // RFC 8252 loopback redirect allowed for native CLI/desktop MCP clients (Claude Desktop, Cursor, VS Code)
  if (u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname.toLowerCase())) {
    return true;
  }
  return false;
}

function parseScopes(rawScope) {
  if (Array.isArray(rawScope)) {
    const clean = [...new Set(rawScope.map((s) => String(s || '').trim()).filter((s) => OAUTH_SCOPES_SUPPORTED.includes(s)))];
    return clean.length ? clean : [...DEFAULT_OAUTH_SCOPES];
  }
  if (typeof rawScope === 'string' && rawScope.trim()) {
    const list = rawScope.trim().split(/[\s,]+/).filter(Boolean);
    const clean = [...new Set(list.filter((s) => OAUTH_SCOPES_SUPPORTED.includes(s)))];
    return clean.length ? clean : null;
  }
  return [...DEFAULT_OAUTH_SCOPES];
}

function originOfReq(req) {
  const proto = req.protocol || 'http';
  const host = (typeof req.get === 'function' && req.get('host')) || '127.0.0.1:3000';
  return `${proto}://${host}`;
}

function verifyOAuthAccessToken(db, rawToken, now = new Date()) {
  if (typeof rawToken !== 'string' || !rawToken.startsWith('omni_oauth_')) return null;
  const hash = sha256(rawToken);
  const row = db.prepare(
    `SELECT t.*, a.name AS app_name, a.is_dcr
     FROM oauth_tokens t
     JOIN oauth_apps a ON a.client_id = t.client_id
     WHERE t.access_token_hash = ?`
  ).get(hash);
  if (!row || row.revoked_at) return null;
  const expMs = Date.parse(row.expires_at);
  if (!Number.isFinite(expMs) || expMs <= now.getTime()) return null;
  // Access ends when the person leaves the team.
  if (row.workspace_id && !getLiveWorkspaceRole(db, row.workspace_id, row.user_id)) return null;
  let scopes = [];
  try { scopes = JSON.parse(row.scopes_json || '[]'); } catch { scopes = []; }
  return {
    tokenId: row.id,
    clientId: row.client_id,
    appName: row.app_name,
    userId: row.user_id,
    workspaceId: row.workspace_id,
    agentId: row.agent_id,
    scopes,
    expiresAt: row.expires_at,
  };
}

function registerOAuthProvider(app, db, {
  requireAuth,
  resolveWorkspaceFor,
  encryptionKey,
  trustEngine,
}) {
  // RFC 8414: OAuth 2.0 Authorization Server Metadata
  app.get('/.well-known/oauth-authorization-server', (req, res) => {
    const base = originOfReq(req);
    res.json({
      issuer: base,
      authorization_endpoint: `${base}/api/oauth/authorize`,
      token_endpoint: `${base}/api/oauth/token`,
      registration_endpoint: `${base}/api/oauth/register`,
      revocation_endpoint: `${base}/api/oauth/revoke`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['client_secret_post', 'client_secret_basic', 'none'],
      scopes_supported: OAUTH_SCOPES_SUPPORTED,
    });
  });

  // RFC 9728: OAuth 2.0 Protected Resource Metadata (for Streamable HTTP MCP discovery)
  app.get('/.well-known/oauth-protected-resource', (req, res) => {
    const base = originOfReq(req);
    res.json({
      resource: `${base}/api/mcp`,
      authorization_servers: [base],
      bearer_methods_supported: ['header'],
      scopes_supported: OAUTH_SCOPES_SUPPORTED,
      resource_documentation: `${base}/api/v1/openapi.json`,
    });
  });

  // RFC 7591: Dynamic Client Registration (DCR)
  app.post('/api/oauth/register', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const clientName = typeof body.client_name === 'string' ? body.client_name.trim() : '';
    if (!clientName || clientName.length > 120) {
      return res.status(400).json({ error: 'invalid_client_metadata', error_description: 'client_name must be 1-120 characters.' });
    }
    const redirectUris = Array.isArray(body.redirect_uris) ? body.redirect_uris : [];
    if (!redirectUris.length || redirectUris.length > 10 || !redirectUris.every(isAllowedRedirectUri)) {
      return res.status(400).json({
        error: 'invalid_redirect_uri',
        error_description: 'redirect_uris must contain 1-10 valid HTTPS or localhost loopback URIs.',
      });
    }
    const scopes = parseScopes(body.scope || body.scopes);
    if (!scopes) {
      return res.status(400).json({ error: 'invalid_scope', error_description: 'One or more requested scopes are unsupported.' });
    }
    const authMethod = typeof body.token_endpoint_auth_method === 'string'
      ? body.token_endpoint_auth_method.trim()
      : 'client_secret_post';
    if (!['client_secret_post', 'client_secret_basic', 'none'].includes(authMethod)) {
      return res.status(400).json({ error: 'invalid_client_metadata', error_description: 'Unsupported token_endpoint_auth_method.' });
    }

    const id = makeId('oapp');
    const clientId = `omni_app_${crypto.randomBytes(12).toString('hex')}`;
    const isPublic = authMethod === 'none';
    const clientSecret = isPublic ? null : `omni_sec_${crypto.randomBytes(24).toString('hex')}`;
    const secretEnc = clientSecret ? encryptToken(clientSecret, encryptionKey) : null;
    const nowIso = new Date().toISOString();

    db.prepare(
      `INSERT INTO oauth_apps (
         id, workspace_id, owner_user_id, client_id, client_secret_enc,
         name, redirect_uris_json, scopes_json, is_dcr, created_at
       ) VALUES (?, NULL, NULL, ?, ?, ?, ?, ?, 1, ?)`
    ).run(id, clientId, secretEnc, clientName, JSON.stringify(redirectUris), JSON.stringify(scopes), nowIso);

    return res.status(201).json({
      id,
      client_id: clientId,
      ...(clientSecret ? { client_secret: clientSecret } : {}),
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: authMethod,
      scope: scopes.join(' '),
      client_id_issued_at: Math.floor(Date.now() / 1000),
    });
  });

  // OAuth2 PKCE Authorization Endpoint (GET or POST by authenticated user)
  const handleAuthorize = (req, res) => {
    const src = req.method === 'POST' ? (req.body || {}) : (req.query || {});
    const clientId = typeof src.client_id === 'string' ? src.client_id.trim() : '';
    const redirectUri = typeof src.redirect_uri === 'string' ? src.redirect_uri.trim() : '';
    const responseType = typeof src.response_type === 'string' ? src.response_type.trim() : 'code';
    const codeChallenge = typeof src.code_challenge === 'string' ? src.code_challenge.trim() : '';
    const codeChallengeMethod = typeof src.code_challenge_method === 'string' ? src.code_challenge_method.trim() : 'S256';
    const state = typeof src.state === 'string' ? src.state.slice(0, 256) : '';

    if (responseType !== 'code') {
      return res.status(400).json({ error: 'unsupported_response_type', error_description: 'Only response_type=code is supported.' });
    }
    if (!clientId || !redirectUri) {
      return res.status(400).json({ error: 'invalid_request', error_description: 'client_id and redirect_uri are required.' });
    }
    const appRow = db.prepare('SELECT * FROM oauth_apps WHERE client_id = ?').get(clientId);
    if (!appRow) {
      return res.status(400).json({ error: 'invalid_client', error_description: 'Unknown OAuth client_id.' });
    }
    let registeredUris = [];
    try { registeredUris = JSON.parse(appRow.redirect_uris_json || '[]'); } catch { registeredUris = []; }
    if (!registeredUris.includes(redirectUri)) {
      return res.status(400).json({ error: 'invalid_redirect_uri', error_description: 'redirect_uri does not match registered client URIs.' });
    }
    if (codeChallengeMethod !== 'S256' || !/^[A-Za-z0-9_-]{43,128}$/.test(codeChallenge)) {
      return res.status(400).json({ error: 'invalid_request', error_description: 'PKCE S256 code_challenge (43-128 base64url chars) is required.' });
    }

    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;

    const requestedScopes = parseScopes(src.scope || src.scopes);
    if (!requestedScopes) {
      return res.status(400).json({ error: 'invalid_scope', error_description: 'Requested scope is invalid.' });
    }
    // Enforce live workspace role ceiling on granted scopes!
    const liveRole = getLiveWorkspaceRole(db, ctx.ws.id, req.userId);
    const allowedScopes = requestedScopes.filter((s) => isScopeAllowedForRole(liveRole, s));
    if (!allowedScopes.length) {
      return res.status(403).json({ error: 'access_denied', error_description: 'Your workspace role does not permit the requested scopes.' });
    }

    // Bind app to workspace/owner on first authorization if it came from public DCR.
    // Only an owner or admin claims it; for anyone else the app stays unclaimed.
    if (!appRow.workspace_id && ['owner', 'admin'].includes(liveRole)) {
      db.prepare('UPDATE oauth_apps SET workspace_id = ?, owner_user_id = ? WHERE id = ? AND workspace_id IS NULL')
        .run(ctx.ws.id, req.userId, appRow.id);
    }

    // Mint a scoped server-managed Ed25519 agent identity for this OAuth app authorization
    let agentId = null;
    if (trustEngine) {
      const issued = trustEngine.issueAgentIdentity({
        workspaceId: ctx.ws.id,
        ownerUserId: req.userId,
        name: `OAuth: ${appRow.name}`.slice(0, 120),
        agentType: 'mcp_client',
        scopes: allowedScopes,
        channelConstraints: ['*'],
        ttlDays: 30,
        serverManaged: true,
        autonomousPublishOptIn: false,
      });
      agentId = issued.agent.id;
    }

    const code = `omni_code_${crypto.randomBytes(24).toString('hex')}`;
    const tokenId = makeId('otok');
    const now = Date.now();
    db.prepare(
      `INSERT INTO oauth_tokens (
         id, client_id, workspace_id, user_id, agent_id,
         access_token_hash, refresh_token_hash, code_hash, code_challenge,
         redirect_uri, scopes_json, expires_at, revoked_at, created_at
       ) VALUES (?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, NULL, ?)`
    ).run(
      tokenId,
      appRow.client_id,
      ctx.ws.id,
      req.userId,
      agentId,
      sha256(code),
      codeChallenge,
      redirectUri,
      JSON.stringify(allowedScopes),
      new Date(now + CODE_TTL_MS).toISOString(),
      new Date(now).toISOString()
    );

    if (String(src.redirect || '') === '1') {
      const target = new URL(redirectUri);
      target.searchParams.set('code', code);
      if (state) target.searchParams.set('state', state);
      return res.redirect(302, target.href);
    }
    return res.status(200).json({
      ok: true,
      code,
      state,
      redirect_uri: redirectUri,
      workspace_id: ctx.ws.id,
      agent_id: agentId,
      scope: allowedScopes.join(' '),
      expires_in: Math.floor(CODE_TTL_MS / 1000),
    });
  };

  app.get('/api/oauth/authorize', requireAuth, handleAuthorize);
  app.post('/api/oauth/authorize', requireAuth, handleAuthorize);

  // OAuth2 Token Exchange Endpoint (authorization_code + PKCE S256 OR refresh_token)
  app.post('/api/oauth/token', (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const grantType = typeof body.grant_type === 'string' ? body.grant_type.trim() : '';

    // Support client_secret_basic as well as client_secret_post
    let clientId = typeof body.client_id === 'string' ? body.client_id.trim() : '';
    let clientSecret = typeof body.client_secret === 'string' ? body.client_secret.trim() : '';
    const authHdr = req.headers && typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
    if (authHdr.startsWith('Basic ')) {
      try {
        const decoded = Buffer.from(authHdr.slice(6).trim(), 'base64').toString('utf8');
        const colon = decoded.indexOf(':');
        if (colon > 0) {
          clientId = clientId || decoded.slice(0, colon);
          clientSecret = clientSecret || decoded.slice(colon + 1);
        }
      } catch { /* ignore */ }
    }

    const appRow = clientId ? db.prepare('SELECT * FROM oauth_apps WHERE client_id = ?').get(clientId) : null;
    if (!appRow) {
      return res.status(401).json({ error: 'invalid_client', error_description: 'Unknown client_id.' });
    }
    if (appRow.client_secret_enc) {
      const expected = decryptToken(appRow.client_secret_enc, encryptionKey);
      if (!expected || !clientSecret || expected.length !== clientSecret.length
          || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(clientSecret))) {
        return res.status(401).json({ error: 'invalid_client', error_description: 'Client authentication failed.' });
      }
    }

    const nowMs = Date.now();
    if (grantType === 'authorization_code') {
      const code = typeof body.code === 'string' ? body.code.trim() : '';
      const redirectUri = typeof body.redirect_uri === 'string' ? body.redirect_uri.trim() : '';
      const codeVerifier = typeof body.code_verifier === 'string' ? body.code_verifier.trim() : '';
      if (!code || !redirectUri || !codeVerifier) {
        return res.status(400).json({ error: 'invalid_request', error_description: 'code, redirect_uri, and code_verifier are required.' });
      }
      const tokenRow = db.prepare('SELECT * FROM oauth_tokens WHERE code_hash = ?').get(sha256(code));
      if (!tokenRow || tokenRow.revoked_at || tokenRow.client_id !== appRow.client_id) {
        return res.status(400).json({ error: 'invalid_grant', error_description: 'Authorization code is invalid or already used.' });
      }
      if (Date.parse(tokenRow.expires_at) <= nowMs) {
        return res.status(400).json({ error: 'invalid_grant', error_description: 'Authorization code has expired.' });
      }
      if (tokenRow.redirect_uri !== redirectUri) {
        return res.status(400).json({ error: 'invalid_grant', error_description: 'redirect_uri mismatch.' });
      }
      const computed = computePkceS256(codeVerifier);
      if (!tokenRow.code_challenge || computed.length !== tokenRow.code_challenge.length
          || !crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(tokenRow.code_challenge))) {
        return res.status(400).json({ error: 'invalid_grant', error_description: 'PKCE code_verifier verification failed.' });
      }

      const accessToken = `omni_oauth_${crypto.randomBytes(24).toString('hex')}`;
      const refreshToken = `omni_ref_${crypto.randomBytes(24).toString('hex')}`;
      const expiresAt = new Date(nowMs + ACCESS_TTL_MS).toISOString();

      // The code itself is part of the condition, so two servers on one database cannot both spend it.
      const spent = db.prepare(
        `UPDATE oauth_tokens
         SET code_hash = NULL, code_challenge = NULL,
             access_token_hash = ?, refresh_token_hash = ?, expires_at = ?
         WHERE id = ? AND code_hash = ? AND revoked_at IS NULL`
      ).run(sha256(accessToken), sha256(refreshToken), expiresAt, tokenRow.id, sha256(code));
      if (Number(spent.changes) !== 1) {
        return res.status(400).json({ error: 'invalid_grant', error_description: 'Authorization code is invalid or already used.' });
      }

      let scopes = [];
      try { scopes = JSON.parse(tokenRow.scopes_json || '[]'); } catch { scopes = []; }
      return res.json({
        access_token: accessToken,
        token_type: 'Bearer',
        expires_in: Math.floor(ACCESS_TTL_MS / 1000),
        refresh_token: refreshToken,
        scope: scopes.join(' '),
        workspace_id: tokenRow.workspace_id,
        agent_id: tokenRow.agent_id,
      });
    }

    if (grantType === 'refresh_token') {
      const refresh = typeof body.refresh_token === 'string' ? body.refresh_token.trim() : '';
      if (!refresh) {
        return res.status(400).json({ error: 'invalid_request', error_description: 'refresh_token is required.' });
      }
      const tokenRow = db.prepare('SELECT * FROM oauth_tokens WHERE refresh_token_hash = ?').get(sha256(refresh));
      if (!tokenRow || tokenRow.revoked_at || tokenRow.client_id !== appRow.client_id) {
        return res.status(400).json({ error: 'invalid_grant', error_description: 'Refresh token is invalid or revoked.' });
      }
      if (tokenRow.workspace_id && !getLiveWorkspaceRole(db, tokenRow.workspace_id, tokenRow.user_id)) {
        return res.status(400).json({ error: 'invalid_grant', error_description: 'This person is no longer in the workspace.' });
      }
      const createdMs = Date.parse(tokenRow.created_at);
      if (Number.isFinite(createdMs) && nowMs - createdMs > REFRESH_TTL_MS) {
        return res.status(400).json({ error: 'invalid_grant', error_description: 'Refresh token has expired.' });
      }
      const nextAccess = `omni_oauth_${crypto.randomBytes(24).toString('hex')}`;
      const nextRefresh = `omni_ref_${crypto.randomBytes(24).toString('hex')}`;
      const expiresAt = new Date(nowMs + ACCESS_TTL_MS).toISOString();

      const rotated = db.prepare(
        `UPDATE oauth_tokens SET access_token_hash = ?, refresh_token_hash = ?, expires_at = ?
         WHERE id = ? AND refresh_token_hash = ? AND revoked_at IS NULL`
      ).run(sha256(nextAccess), sha256(nextRefresh), expiresAt, tokenRow.id, sha256(refresh));
      if (Number(rotated.changes) !== 1) {
        return res.status(400).json({ error: 'invalid_grant', error_description: 'Refresh token is invalid or revoked.' });
      }

      let scopes = [];
      try { scopes = JSON.parse(tokenRow.scopes_json || '[]'); } catch { scopes = []; }
      return res.json({
        access_token: nextAccess,
        token_type: 'Bearer',
        expires_in: Math.floor(ACCESS_TTL_MS / 1000),
        refresh_token: nextRefresh,
        scope: scopes.join(' '),
      });
    }

    return res.status(400).json({ error: 'unsupported_grant_type', error_description: 'Supported grant types: authorization_code, refresh_token.' });
  });

  // OAuth2 Token Revocation (RFC 7009)
  app.post('/api/oauth/revoke', (req, res) => {
    const token = req.body && typeof req.body.token === 'string' ? req.body.token.trim() : '';
    if (!token) return res.status(400).json({ error: 'invalid_request', error_description: 'token is required.' });
    const h = sha256(token);
    const nowIso = new Date().toISOString();
    const row = db.prepare(
      'SELECT id, workspace_id, agent_id FROM oauth_tokens WHERE access_token_hash = ? OR refresh_token_hash = ?'
    ).get(h, h);
    if (row) {
      db.prepare('UPDATE oauth_tokens SET revoked_at = ? WHERE id = ?').run(nowIso, row.id);
      if (row.agent_id && row.workspace_id && trustEngine) {
        try { trustEngine.revokeAgentIdentity(row.workspace_id, row.agent_id, 'oauth_token_revoked'); } catch { /* ignore */ }
      }
    }
    return res.json({ ok: true, revoked: true });
  });

  // Approved OAuth Apps Management
  app.get('/api/oauth/apps', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const rows = db.prepare(
      `SELECT a.id, a.workspace_id, a.owner_user_id, a.client_id, a.name,
              a.redirect_uris_json, a.scopes_json, a.is_dcr, a.created_at,
              (SELECT COUNT(*) FROM oauth_tokens t WHERE t.client_id = a.client_id AND t.revoked_at IS NULL
                 AND (a.workspace_id IS NOT NULL OR t.workspace_id = ?)) AS active_tokens
       FROM oauth_apps a
       WHERE a.workspace_id = ? OR a.owner_user_id = ?
          OR (a.workspace_id IS NULL AND EXISTS (SELECT 1 FROM oauth_tokens t
                WHERE t.client_id = a.client_id AND t.workspace_id = ? AND t.revoked_at IS NULL))
       ORDER BY a.created_at DESC, a.id DESC`
    ).all(ctx.ws.id, ctx.ws.id, req.userId, ctx.ws.id);
    const apps = rows.map((r) => ({
      id: r.id,
      workspace_id: r.workspace_id,
      client_id: r.client_id,
      name: r.name,
      redirect_uris: JSON.parse(r.redirect_uris_json || '[]'),
      scopes: JSON.parse(r.scopes_json || '[]'),
      is_dcr: Boolean(r.is_dcr),
      active_tokens: Number(r.active_tokens || 0),
      created_at: r.created_at,
    }));
    res.json({ ok: true, workspace_id: ctx.ws.id, apps, total: apps.length });
  });

  app.delete('/api/oauth/apps/:id', requireAuth, (req, res) => {
    const id = String(req.params.id || '').trim();
    const appRow = db.prepare('SELECT * FROM oauth_apps WHERE id = ?').get(id);
    if (!appRow) return res.status(404).json({ error: 'OAuth app not found.' });
    if (appRow.workspace_id) {
      const role = getLiveWorkspaceRole(db, appRow.workspace_id, req.userId);
      if (!role || !['admin', 'owner'].includes(role)) {
        return res.status(403).json({ error: 'Admin or owner permission required to revoke OAuth apps.' });
      }
    } else if (appRow.owner_user_id !== req.userId) {
      // Nobody has claimed this app, and other teams may use it. An admin ends the access to their own teams only.
      const own = db.prepare('SELECT id, workspace_id, agent_id FROM oauth_tokens WHERE client_id = ? AND revoked_at IS NULL').all(appRow.client_id)
        .filter((t) => t.workspace_id && ['admin', 'owner'].includes(getLiveWorkspaceRole(db, t.workspace_id, req.userId)));
      const nowIso = new Date().toISOString();
      for (const t of own) {
        db.prepare('UPDATE oauth_tokens SET revoked_at = ? WHERE id = ?').run(nowIso, t.id);
        if (t.agent_id && trustEngine) {
          try { trustEngine.revokeAgentIdentity(t.workspace_id, t.agent_id, 'oauth_app_deleted'); } catch { /* ignore */ }
        }
      }
      if (own.length) return res.json({ ok: true, revoked: true, id: appRow.id });
      return res.status(403).json({ error: 'Not authorized to revoke this OAuth app.' });
    }
    const tokens = db.prepare('SELECT workspace_id, agent_id FROM oauth_tokens WHERE client_id = ? AND revoked_at IS NULL').all(appRow.client_id);
    for (const t of tokens) {
      if (t.agent_id && t.workspace_id && trustEngine) {
        try { trustEngine.revokeAgentIdentity(t.workspace_id, t.agent_id, 'oauth_app_deleted'); } catch { /* ignore */ }
      }
    }
    db.prepare('DELETE FROM oauth_apps WHERE id = ?').run(appRow.id);
    res.json({ ok: true, revoked: true, id: appRow.id });
  });

  // PZ-096: Cloud -> Self-Hosted MCP Relay Token Registration
  app.get('/api/mcp/relays', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const rows = db.prepare(
      `SELECT id, workspace_id, target_url, label, enabled, last_seen_at, created_at
       FROM oauth_self_hosted_relays WHERE workspace_id = ? ORDER BY created_at DESC, id DESC`
    ).all(ctx.ws.id);
    const relays = rows.map((r) => ({ ...r, enabled: Boolean(r.enabled) }));
    res.json({ ok: true, workspace_id: ctx.ws.id, relays, total: relays.length });
  });

  app.post('/api/mcp/relays', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const targetCheck = validatePublicHttpsUrl(body.target_url, { label: 'Relay target_url', maxLength: 1024 });
    if (!targetCheck.ok) return res.status(400).json({ error: targetCheck.error });
    const label = typeof body.label === 'string' ? body.label.trim().slice(0, 120) : 'Self-Hosted Relay';
    const count = db.prepare('SELECT COUNT(*) AS n FROM oauth_self_hosted_relays WHERE workspace_id = ?').get(ctx.ws.id).n;
    if (count >= MAX_RELAYS_PER_WORKSPACE) {
      return res.status(400).json({ error: `Maximum of ${MAX_RELAYS_PER_WORKSPACE} MCP relays reached.` });
    }
    const id = makeId('rly');
    const relayToken = `omni_relay_${crypto.randomBytes(24).toString('hex')}`;
    const nowIso = new Date().toISOString();
    db.prepare(
      `INSERT INTO oauth_self_hosted_relays (id, workspace_id, relay_token_hash, target_url, label, enabled, last_seen_at, created_at)
       VALUES (?, ?, ?, ?, ?, 1, NULL, ?)`
    ).run(id, ctx.ws.id, sha256(relayToken), targetCheck.url, label || 'Self-Hosted Relay', nowIso);
    const saved = db.prepare(
      'SELECT id, workspace_id, target_url, label, enabled, last_seen_at, created_at FROM oauth_self_hosted_relays WHERE id = ?'
    ).get(id);
    res.status(201).json({
      ok: true,
      relay: { ...saved, enabled: Boolean(saved.enabled) },
      relay_token: relayToken,
      warning: 'Store this relay token now; it will not be shown again.',
    });
  });

  app.post('/api/mcp/relays/heartbeat', (req, res) => {
    const auth = req.headers && typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token.startsWith('omni_relay_')) return res.status(401).json({ error: 'Valid relay bearer token required.' });
    const row = db.prepare('SELECT id, workspace_id, enabled FROM oauth_self_hosted_relays WHERE relay_token_hash = ?').get(sha256(token));
    if (!row || !row.enabled) return res.status(401).json({ error: 'Relay token invalid or disabled.' });
    const nowIso = new Date().toISOString();
    db.prepare('UPDATE oauth_self_hosted_relays SET last_seen_at = ? WHERE id = ?').run(nowIso, row.id);
    res.json({ ok: true, id: row.id, workspace_id: row.workspace_id, last_seen_at: nowIso });
  });

  app.delete('/api/mcp/relays/:id', requireAuth, (req, res) => {
    const id = String(req.params.id || '').trim();
    const row = db.prepare('SELECT id, workspace_id FROM oauth_self_hosted_relays WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'MCP relay not found.' });
    const role = getLiveWorkspaceRole(db, row.workspace_id, req.userId);
    if (!role || !['admin', 'owner'].includes(role)) {
      return res.status(403).json({ error: 'Admin or owner permission required to delete MCP relays.' });
    }
    db.prepare('DELETE FROM oauth_self_hosted_relays WHERE id = ?').run(row.id);
    res.json({ ok: true, deleted: true, id: row.id });
  });
}

module.exports = {
  OAUTH_SCOPES_SUPPORTED,
  DEFAULT_OAUTH_SCOPES,
  computePkceS256,
  isAllowedRedirectUri,
  verifyOAuthAccessToken,
  registerOAuthProvider,
};
