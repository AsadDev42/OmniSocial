'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const express = require('express');

const { openDb } = require('../src/db');
const { loadKey, encryptToken, decryptToken } = require('../src/crypto-box');
const { signToken } = require('../src/auth');
const { ensureWorkspace } = require('../src/connect-team');
const {
  OAUTH_VAULT_MIGRATION_SQL,
  generatePkcePair,
  verifyPkceS256,
  resolveOAuthCredentials,
  upsertWorkspaceOAuthApp,
  saveProviderPages,
  createClientConnectLink,
  redeemClientConnectLink,
  computeMissingScopes,
  migrateProviderInPlace,
  refreshOAuthConnection,
} = require('../src/channels/oauth-vault');
const { createOAuthChannelsRouter } = require('../src/channels/oauth-routes');

function createIsolatedVaultEnv({ fetchImpl, env = {}, now, adapters } = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-p4-oauth-'));
  const dbPath = path.join(tmpDir, 'vault-test.sqlite');
  const db = openDb(dbPath);
  db.exec(OAUTH_VAULT_MIGRATION_SQL);

  const jwtSecret = crypto.randomBytes(32).toString('hex');
  const encKeyHex = crypto.randomBytes(32).toString('hex');
  const encKey = loadKey(encKeyHex);

  const app = express();
  app.use(express.json());
  app.use(createOAuthChannelsRouter(db, {
    jwtSecret,
    encryptionKey: encKey,
    fetchImpl,
    env,
    now,
    adapters,
  }));

  const createUserAndWorkspace = (email, name = 'Tester') => {
    const info = db.prepare(
      `INSERT INTO users (email, password_hash, name) VALUES (?, 'hash_placeholder', ?)`
    ).run(email, name);
    const userId = Number(info.lastInsertRowid);
    const ws = ensureWorkspace(db, userId);
    const token = signToken({ sub: userId, email, tv: 0 }, jwtSecret);
    return { userId, workspaceId: ws.id, token, authHeader: { Authorization: `Bearer ${token}` } };
  };

  const addMember = (workspaceId, email, role) => {
    const info = db.prepare(
      `INSERT INTO users (email, password_hash, name) VALUES (?, 'hash_placeholder', ?)`
    ).run(email, role);
    const userId = Number(info.lastInsertRowid);
    db.prepare(
      `INSERT INTO workspace_members (workspace_id, user_id, email, role, status, accepted_at)
       VALUES (?, ?, ?, ?, 'active', datetime('now'))`
    ).run(workspaceId, userId, email, role);
    const token = signToken({ sub: userId, email, tv: 0 }, jwtSecret);
    return { userId, token, authHeader: { Authorization: `Bearer ${token}` } };
  };

  const cleanup = () => {
    try { db.close(); } catch { /* ignore */ }
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
  };

  return { db, app, encKey, jwtSecret, createUserAndWorkspace, addMember, cleanup };
}

async function startServer(app) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  return { server, base };
}

async function httpJson(base, method, reqPath, body, headers = {}) {
  const res = await fetch(`${base}${reqPath}`, {
    method,
    redirect: 'manual',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  return { status: res.status, headers: res.headers, text, json };
}

function mockJsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() { return JSON.stringify(body); },
    async json() { return body; },
  };
}

// ============================================================================
// 1. Migration Idempotency & PKCE S256 Primitives
// ============================================================================

test('OAUTH_VAULT_MIGRATION_SQL is idempotent and PKCE S256 generates & verifies cleanly', () => {
  const ctx = createIsolatedVaultEnv();
  try {
    // Re-running migration SQL must succeed idempotently
    ctx.db.exec(OAUTH_VAULT_MIGRATION_SQL);
    const tables = ctx.db.prepare(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (
        'workspace_oauth_apps', 'oauth_pkce_states', 'client_connect_tokens', 'mentions_cache'
      )`
    ).all().map((r) => r.name).sort();
    assert.deepEqual(tables, [
      'client_connect_tokens',
      'mentions_cache',
      'oauth_pkce_states',
      'workspace_oauth_apps',
    ]);

    const pair = generatePkcePair();
    assert.equal(pair.codeChallengeMethod, 'S256');
    assert.match(pair.codeVerifier, /^[A-Za-z0-9_-]{43}$/);
    assert.match(pair.codeChallenge, /^[A-Za-z0-9_-]{43}$/);
    assert.notEqual(pair.codeVerifier, pair.codeChallenge);
    assert.equal(verifyPkceS256(pair.codeVerifier, pair.codeChallenge), true);

    // Tampered verifier or challenge must fail
    assert.equal(verifyPkceS256(pair.codeVerifier + 'x', pair.codeChallenge), false);
    assert.equal(verifyPkceS256(pair.codeVerifier, 'A'.repeat(43)), false);
    assert.equal(verifyPkceS256('short', pair.codeChallenge), false);
    assert.equal(verifyPkceS256(null, pair.codeChallenge), false);
  } finally {
    ctx.cleanup();
  }
});

// ============================================================================
// 2. Workspace BYOK AES-256-GCM Secret Isolation, Priority Fallback & Redaction
// ============================================================================

test('Workspace BYOK OAuth apps enforce AES-256-GCM encryption, tenant isolation, env fallback & zero secret leakage', async () => {
  const serverEnv = {
    OMNI_OAUTH_INSTAGRAM_CLIENT_ID: 'env_ig_client_id',
    OMNI_OAUTH_INSTAGRAM_SECRET: 'env_ig_super_secret_999',
  };
  const ctx = createIsolatedVaultEnv({ env: serverEnv });
  const { server, base } = await startServer(ctx.app);
  try {
    const wsA = ctx.createUserAndWorkspace('ownerA@agency.test', 'Owner A');
    const wsB = ctx.createUserAndWorkspace('ownerB@agency.test', 'Owner B');
    const editorA = ctx.addMember(wsA.workspaceId, 'editorA@agency.test', 'editor');

    const byokSecret = 'wsA_live_byok_secret_DO_NOT_LEAK_777';

    // Editor cannot configure workspace BYOK OAuth apps
    const editorPost = await httpJson(base, 'POST', '/api/oauth-apps/byok', {
      workspace_id: wsA.workspaceId,
      provider: 'instagram',
      client_id: 'wsA_client_id',
      client_secret: byokSecret,
    }, editorA.authHeader);
    assert.equal(editorPost.status, 403);

    // Owner A saves workspace BYOK credentials for Instagram
    const created = await httpJson(base, 'POST', '/api/oauth-apps/byok', {
      workspace_id: wsA.workspaceId,
      provider: 'instagram',
      client_id: 'wsA_client_id',
      client_secret: byokSecret,
      redirect_uri: 'https://agency-a.example.com/api/oauth/connect/instagram/callback',
    }, wsA.authHeader);
    assert.equal(created.status, 201, created.text);
    assert.equal(created.json.app.client_id, 'wsA_client_id');
    assert.equal(created.json.app.has_secret, true);
    assert.equal(created.text.includes(byokSecret), false, 'Plaintext secret must never appear in POST response');
    assert.equal(created.json.app.client_secret, undefined);
    assert.equal(created.json.app.client_secret_enc, undefined);

    // Raw DB column must contain AES-256-GCM v1 ciphertext, never plaintext
    const rawRow = ctx.db.prepare('SELECT client_secret_enc FROM workspace_oauth_apps WHERE workspace_id = ?').get(wsA.workspaceId);
    assert.ok(rawRow.client_secret_enc.startsWith('v1.'));
    assert.equal(rawRow.client_secret_enc.includes(byokSecret), false);
    assert.equal(decryptToken(rawRow.client_secret_enc, ctx.encKey), byokSecret);

    // GET /api/oauth-apps/byok never leaks secret and isolates Workspace B
    const listA = await httpJson(base, 'GET', `/api/oauth-apps/byok?workspace_id=${wsA.workspaceId}`, undefined, wsA.authHeader);
    assert.equal(listA.status, 200);
    assert.equal(listA.json.apps.length, 1);
    assert.equal(listA.text.includes(byokSecret), false);
    assert.equal(listA.text.includes(rawRow.client_secret_enc), false);

    const listB = await httpJson(base, 'GET', `/api/oauth-apps/byok?workspace_id=${wsB.workspaceId}`, undefined, wsB.authHeader);
    assert.equal(listB.status, 200);
    assert.equal(listB.json.apps.length, 0);
    assert.ok(listB.json.env_fallback_providers.includes('instagram'));

    // Priority resolution: Workspace A -> BYOK, Workspace B -> server_env
    const resolvedA = resolveOAuthCredentials(ctx.db, wsA.workspaceId, 'instagram', { encryptionKey: ctx.encKey, env: serverEnv });
    assert.equal(resolvedA.source, 'workspace_byok');
    assert.equal(resolvedA.clientId, 'wsA_client_id');
    assert.equal(resolvedA.clientSecret, byokSecret);

    const resolvedB = resolveOAuthCredentials(ctx.db, wsB.workspaceId, 'instagram', { encryptionKey: ctx.encKey, env: serverEnv });
    assert.equal(resolvedB.source, 'server_env');
    assert.equal(resolvedB.clientId, 'env_ig_client_id');
    assert.equal(resolvedB.clientSecret, 'env_ig_super_secret_999');

    // Cross-tenant delete by Workspace B against Workspace A's BYOK app must be blocked (403)
    const crossDel = await httpJson(base, 'DELETE', `/api/oauth-apps/byok/instagram?workspace_id=${wsA.workspaceId}`, undefined, wsB.authHeader);
    assert.equal(crossDel.status, 403);

    // Owner A deletes BYOK -> cleanly falls back to server_env
    const delA = await httpJson(base, 'DELETE', `/api/oauth-apps/byok/instagram?workspace_id=${wsA.workspaceId}`, undefined, wsA.authHeader);
    assert.equal(delA.status, 200);
    assert.equal(delA.json.deleted, true);

    const resolvedAfterDel = resolveOAuthCredentials(ctx.db, wsA.workspaceId, 'instagram', { encryptionKey: ctx.encKey, env: serverEnv });
    assert.equal(resolvedAfterDel.source, 'server_env');
    assert.equal(resolvedAfterDel.clientId, 'env_ig_client_id');
  } finally {
    server.close();
    ctx.cleanup();
  }
});

// ============================================================================
// 3. Full OAuth2 PKCE S256 Callback, Single-Use Anti-Replay State, 15m TTL & Secret Redaction
// ============================================================================

test('OAuth2 PKCE S256 callback verifies verifier, blocks replay (409) & 15m expiry (410), and redacts secrets', async () => {
  let clockMs = Date.parse('2026-12-17T10:00:00.000Z');
  const tokenCalls = [];
  const serverEnv = {
    OMNI_OAUTH_THREADS_CLIENT_ID: 'threads_cid_1',
    OMNI_OAUTH_THREADS_SECRET: 'threads_sec_SUPER_SECRET_XYZ',
  };

  const fetchImpl = async (url, init) => {
    const bodyParams = new URLSearchParams(String(init.body || ''));
    tokenCalls.push({ url, method: init.method, params: Object.fromEntries(bodyParams.entries()) });
    if (bodyParams.get('code') === 'fail_with_secret_echo') {
      return mockJsonResponse({
        error: 'invalid_grant',
        error_description: `Bad grant for ${bodyParams.get('client_secret')} verifier=${bodyParams.get('code_verifier')}`,
      }, 400);
    }
    return mockJsonResponse({
      access_token: 'threads_live_access_token_ABC123',
      refresh_token: 'threads_live_refresh_token_DEF456',
      expires_in: 3600,
      scope: 'threads_basic,threads_content_publish',
      user_id: 'th_user_42',
      username: '@omni_threads',
    });
  };

  const ctx = createIsolatedVaultEnv({ fetchImpl, env: serverEnv, now: () => clockMs });
  const { server, base } = await startServer(ctx.app);
  try {
    const owner = ctx.createUserAndWorkspace('pkce@agency.test');

    // Start flow
    const start = await httpJson(base, 'POST', '/api/oauth/connect/threads/start', {
      workspace_id: owner.workspaceId,
      redirect_uri: 'https://app.example.com/api/oauth/connect/threads/callback',
    }, owner.authHeader);
    assert.equal(start.status, 200, start.text);
    assert.equal(start.json.code_challenge_method, 'S256');
    assert.equal(start.json.credential_source, 'server_env');
    assert.equal(start.json.code_verifier, undefined, 'code_verifier must stay encrypted server-side');

    const authUrl = new URL(start.json.authorization_url);
    assert.equal(authUrl.searchParams.get('code_challenge_method'), 'S256');
    assert.equal(authUrl.searchParams.get('code_challenge'), start.json.code_challenge);
    assert.equal(authUrl.searchParams.get('state'), start.json.state);

    // State in DB must be hashed (never plaintext)
    const stateRow = ctx.db.prepare('SELECT state_hash, code_verifier_enc, consumed_at FROM oauth_pkce_states WHERE id = ?').get(start.json.state_id);
    assert.notEqual(stateRow.state_hash, start.json.state);
    assert.ok(stateRow.code_verifier_enc.startsWith('v1.'));
    assert.equal(stateRow.consumed_at, null);

    // Wrong provider callback must reject before consuming state
    const wrongProv = await httpJson(
      base,
      'GET',
      `/api/oauth/connect/instagram/callback?code=auth_code_1&state=${encodeURIComponent(start.json.state)}`
    );
    assert.equal(wrongProv.status, 400);
    assert.equal(wrongProv.json.code, 'STATE_PROVIDER_MISMATCH');
    assert.equal(tokenCalls.length, 0);

    // Valid callback completes exchange with valid PKCE verifier
    const cb = await httpJson(
      base,
      'GET',
      `/api/oauth/connect/threads/callback?code=auth_code_1&state=${encodeURIComponent(start.json.state)}`
    );
    assert.equal(cb.status, 200, cb.text);
    assert.equal(cb.json.ok, true);
    assert.equal(cb.json.connection.handle, '@omni_threads');
    assert.equal(cb.json.connection.has_token, true);
    assert.equal(cb.text.includes('threads_live_access_token_ABC123'), false, 'Access token must never leak in response');
    assert.equal(cb.text.includes('threads_live_refresh_token_DEF456'), false, 'Refresh token must never leak in response');

    // Verify PKCE code_verifier sent to provider matches original S256 challenge!
    assert.equal(tokenCalls.length, 1);
    assert.equal(verifyPkceS256(tokenCalls[0].params.code_verifier, start.json.code_challenge), true);
    // Incremental scope check runs immediately on callback (missing insights & replies)
    assert.equal(cb.json.scope_check.reconnectSuggested, true);
    assert.ok(cb.json.scope_check.missingScopes.includes('threads_manage_insights'));

    // Verify encrypted tokens persisted in social_connections
    const connRow = ctx.db.prepare('SELECT access_token_enc, refresh_token_enc FROM social_connections WHERE id = ?').get(cb.json.connection.id);
    assert.equal(decryptToken(connRow.access_token_enc, ctx.encKey), 'threads_live_access_token_ABC123');
    assert.equal(decryptToken(connRow.refresh_token_enc, ctx.encKey), 'threads_live_refresh_token_DEF456');

    // Replaying the exact same state MUST fail with 409 STATE_REPLAYED and zero extra upstream calls
    const replay = await httpJson(
      base,
      'GET',
      `/api/oauth/connect/threads/callback?code=auth_code_1&state=${encodeURIComponent(start.json.state)}`
    );
    assert.equal(replay.status, 409);
    assert.equal(replay.json.code, 'STATE_REPLAYED');
    assert.equal(tokenCalls.length, 1);

    // Test 15-minute state expiry (410 STATE_EXPIRED)
    const start2 = await httpJson(base, 'POST', '/api/oauth/connect/threads/start', {
      workspace_id: owner.workspaceId,
      redirect_uri: 'https://app.example.com/api/oauth/connect/threads/callback',
    }, owner.authHeader);
    assert.equal(start2.status, 200);
    clockMs += 15 * 60 * 1000 + 1000; // 15m + 1s later
    const expiredCb = await httpJson(
      base,
      'GET',
      `/api/oauth/connect/threads/callback?code=auth_code_2&state=${encodeURIComponent(start2.json.state)}`
    );
    assert.equal(expiredCb.status, 410);
    assert.equal(expiredCb.json.code, 'STATE_EXPIRED');

    // Test secret redaction when upstream error echoes client_secret & code_verifier
    const start3 = await httpJson(base, 'POST', '/api/oauth/connect/threads/start', {
      workspace_id: owner.workspaceId,
      redirect_uri: 'https://app.example.com/api/oauth/connect/threads/callback',
    }, owner.authHeader);
    const errCb = await httpJson(
      base,
      'GET',
      `/api/oauth/connect/threads/callback?code=fail_with_secret_echo&state=${encodeURIComponent(start3.json.state)}`
    );
    assert.equal(errCb.status, 502);
    assert.equal(errCb.text.includes('threads_sec_SUPER_SECRET_XYZ'), false);
    assert.equal(errCb.text.includes(tokenCalls[1].params.code_verifier), false);
    assert.ok(errCb.json.error.includes('[redacted]'));
  } finally {
    server.close();
    ctx.cleanup();
  }
});

// ============================================================================
// 4. multiAdd (PZ-038): Multi-Page Selection, Reconnect Deduplication & Atomic Rollback
// ============================================================================

test('multiAdd (PZ-038) saves multiple pages atomically, deduplicates reconnects without extra slots, and rolls back on cap', async () => {
  const serverEnv = {
    OMNI_OAUTH_FACEBOOK_CLIENT_ID: 'fb_cid_1',
    OMNI_OAUTH_FACEBOOK_SECRET: 'fb_sec_1',
  };
  let listedPages = [
    { id: '100', name: 'Brand Studio', access_token: 'pg_tok_100_SECRET', tasks: ['MESSAGING'] },
    { id: '200', name: 'Brand Studio', access_token: 'pg_tok_200_SECRET', tasks: ['CREATE_CONTENT'] },
    { id: '300', name: 'Brand Three Labs', access_token: 'pg_tok_300_SECRET', tasks: ['MODERATE'] },
    { id: '400', name: 'Page without a token', tasks: ['MESSAGING'] },
  ];
  const fetchImpl = async (url, opts) => {
    const path = new URL(url).pathname;
    if (path.endsWith('/oauth/access_token')) return mockJsonResponse({
      access_token: 'fb_user_master_token_SECRET',
      refresh_token: 'fb_user_refresh_SECRET',
      user_id: '900',
      expires_in: 5184000,
    });
    assert.equal(opts.headers.Authorization, 'Bearer fb_user_master_token_SECRET');
    if (path.endsWith('/me/permissions')) return mockJsonResponse({ data: [
      { permission: 'pages_show_list', status: 'granted' },
      { permission: 'pages_manage_posts', status: 'granted' },
      { permission: 'pages_messaging', status: 'granted' },
      { permission: 'pages_manage_metadata', status: 'declined' },
    ] });
    assert.ok(path.endsWith('/me/accounts'), path);
    return mockJsonResponse({ data: listedPages });
  };

  const ctx = createIsolatedVaultEnv({ fetchImpl, env: serverEnv });
  const { server, base } = await startServer(ctx.app);
  try {
    const owner = ctx.createUserAndWorkspace('multiadd@agency.test');

    // Step 1: OAuth callback returns selection_token + sanitized candidate pages (no tokens leaked!)
    const start = await httpJson(base, 'POST', '/api/oauth/connect/facebook/start', {
      workspace_id: owner.workspaceId,
      redirect_uri: 'https://app.example.com/api/oauth/connect/facebook/callback',
    }, owner.authHeader);
    const cb = await httpJson(
      base,
      'GET',
      `/api/oauth/connect/facebook/callback?code=fb_code&state=${encodeURIComponent(start.json.state)}`
    );
    assert.equal(cb.status, 200, cb.text);
    assert.equal(cb.json.requires_page_selection, true);
    assert.ok(cb.json.selection_token);
    assert.equal(cb.json.pages.length, 3);
    assert.ok(!new URL(start.json.authorization_url).searchParams.get('scope').includes('pages_messaging'),
      'Ordinary Facebook publishing does not request Messenger access');
    assert.deepEqual(cb.json.pages.map(page => page.external_account_id), ['100', '200', '300']);
    assert.notEqual(cb.json.pages[0].handle, cb.json.pages[1].handle);
    const otherAdmin = ctx.addMember(owner.workspaceId, 'other-admin@agency.test', 'admin');
    const handoff = { workspace_id: owner.workspaceId, selection_token: cb.json.selection_token, selected_ids: ['100'] };
    assert.equal((await httpJson(base, 'POST', '/api/oauth/connect/facebook/pages', handoff, otherAdmin.authHeader)).status, 403);
    assert.equal((await httpJson(base, 'POST', '/api/oauth/connect/facebook/pages', handoff)).status, 403);
    const previewPath = '/api/oauth/connect/facebook/pages/preview';
    assert.equal((await httpJson(base, 'POST', previewPath, handoff)).status, 401);
    assert.equal((await httpJson(base, 'POST', previewPath, handoff, otherAdmin.authHeader)).status, 403);
    for (let i = 0; i < 2; i++) {
      const preview = await httpJson(base, 'POST', previewPath, handoff, owner.authHeader);
      assert.equal(preview.status, 200, preview.text);
      assert.equal(preview.headers.get('cache-control'), 'no-store');
      assert.deepEqual(preview.json.pages.map(p => p.external_account_id), ['100', '200', '300']);
      assert.ok(preview.json.pages.every(p => Object.keys(p).sort().join(',') === 'external_account_id,handle,name,platform'));
      assert.ok(!preview.text.includes('SECRET'));
    }
    assert.equal(cb.text.includes('pg_tok_100_SECRET'), false);
    assert.equal(cb.text.includes('fb_user_master_token_SECRET'), false);

    // Step 2: Persist 2 selected pages via POST /api/oauth/connect/facebook/pages using selection_token
    const saveFirst = await httpJson(base, 'POST', '/api/oauth/connect/facebook/pages', {
      workspace_id: owner.workspaceId,
      selection_token: cb.json.selection_token,
      selected_ids: ['100', '200'],
    }, owner.authHeader);
    assert.equal(saveFirst.status, 201, saveFirst.text);
    assert.equal(saveFirst.json.created_count, 2);
    assert.equal(saveFirst.json.updated_count, 0);
    assert.equal(saveFirst.text.includes('pg_tok_100_SECRET'), false);
    assert.equal((await httpJson(base, 'POST', previewPath, handoff, owner.authHeader)).status, 409);

    const firstId100 = saveFirst.json.connections.find((c) => c.external_account_id === '100').id;
    const firstId200 = saveFirst.json.connections.find((c) => c.external_account_id === '200').id;
    const readRow = id => ctx.db.prepare('SELECT * FROM social_connections WHERE id = ?').get(id);
    const raw100 = readRow(firstId100);
    assert.equal(decryptToken(raw100.access_token_enc, ctx.encKey), 'pg_tok_100_SECRET');
    assert.equal(decryptToken(readRow(firstId200).access_token_enc, ctx.encKey), 'pg_tok_200_SECRET');
    assert.equal(raw100.refresh_token_enc, null);
    assert.ok(!raw100.scopes.includes('pages_messaging'));
    assert.ok(raw100.token_expires_at);

    const reconnect = async () => {
      const start = await httpJson(base, 'POST', '/api/oauth/connect/facebook/start', {
        workspace_id: owner.workspaceId, reconnect_connection_id: firstId100,
        redirect_uri: 'https://app.example.com/api/oauth/connect/facebook/callback',
        scopes: 'pages_show_list,pages_manage_posts,pages_messaging,pages_manage_metadata',
      }, owner.authHeader);
      assert.equal(start.status, 200, start.text);
      return httpJson(base, 'GET',
        `/api/oauth/connect/facebook/callback?code=fb_reconnect&state=${encodeURIComponent(start.json.state)}`);
    };
    const original = listedPages;
    listedPages = original.filter(p => p.id !== '100');
    assert.equal((await reconnect()).status, 409);
    assert.equal(readRow(firstId100).access_token_enc, raw100.access_token_enc);
    listedPages = original.map(p => p.id === '100' ? { ...p, access_token: 'page-100-reconnect-secret' } : p);
    const refreshed = await reconnect();
    assert.equal(refreshed.status, 200, refreshed.text);
    assert.equal(refreshed.json.connection.id, firstId100);
    assert.equal(readRow(firstId100).external_account_id, '100');
    assert.equal(decryptToken(readRow(firstId100).access_token_enc, ctx.encKey), 'page-100-reconnect-secret');
    assert.ok(readRow(firstId100).scopes.split(' ').includes('pages_messaging'));
    assert.ok(!readRow(firstId100).scopes.split(' ').includes('pages_manage_metadata'));
    assert.equal(readRow(firstId100).refresh_token_enc, null);
    assert.equal(decryptToken(readRow(firstId200).access_token_enc, ctx.encKey), 'pg_tok_200_SECRET');

    const managerBody = {
      workspace_id: owner.workspaceId,
      redirect_uri: 'https://app.example.com/api/oauth/connect/facebook/callback',
      return_url: `${base}/index.html#connect`,
    };
    const rejectedReturn = await httpJson(base, 'POST', '/api/oauth/connect/facebook/start', {
      ...managerBody, return_url: 'https://unrelated.example/index.html#connect',
    }, owner.authHeader);
    assert.equal(rejectedReturn.status, 400);
    const managerStart = await httpJson(base, 'POST', '/api/oauth/connect/facebook/start', managerBody, owner.authHeader);
    assert.equal(managerStart.status, 200, managerStart.text);
    const redirected = await httpJson(base, 'GET',
      `/api/oauth/connect/facebook/callback?code=fb_manager&state=${encodeURIComponent(managerStart.json.state)}`);
    assert.equal(redirected.status, 302, redirected.text);
    assert.equal(redirected.headers.get('referrer-policy'), 'no-referrer');
    const redirect = new URL(redirected.headers.get('location'));
    assert.equal(redirect.origin, base);
    assert.equal(redirect.search, '');
    assert.match(redirect.hash, /^#connect\?connected=facebook&selection_token=omni_sel_/);
    const returnedToken = new URLSearchParams(redirect.hash.split('?')[1]).get('selection_token');
    assert.equal((await httpJson(base, 'POST', previewPath, {
      workspace_id: owner.workspaceId, selection_token: returnedToken,
    }, owner.authHeader)).status, 200);

    // Step 3: Re-select pg_100 (existing by external_account_id) + duplicate in batch + brand-new pg_300 with maxChannels=3
    // Must update pg_100 in place (preserving ID & consuming 0 new slots!), dedup batch duplicate, and add pg_300!
    const dedupRes = saveProviderPages(ctx.db, owner.workspaceId, 'facebook', [
      { id: '100', handle: '@BrandOne', name: 'Brand One Renamed', access_token: 'pg_tok_100_ROTATED' },
      { id: '100', handle: 'brandone', name: 'Duplicate In Same Batch', access_token: 'ignored_dup' },
      { id: '300', handle: '@BrandThree', name: 'Brand Three Labs', access_token: 'pg_tok_300_SECRET' },
    ], { encryptionKey: ctx.encKey, userId: owner.userId, maxChannels: 3 });

    assert.equal(dedupRes.created_count, 1);
    assert.equal(dedupRes.updated_count, 1);
    assert.equal(dedupRes.deduplicated_count, 1);
    const updated100 = dedupRes.connections.find((c) => c.external_account_id === '100');
    assert.equal(updated100.id, firstId100, 'Reconnect must preserve original connection ID');
    assert.equal(updated100.custom_name, 'Brand One Renamed');
    const rotatedRow = ctx.db.prepare('SELECT access_token_enc FROM social_connections WHERE id = ?').get(firstId100);
    assert.equal(decryptToken(rotatedRow.access_token_enc, ctx.encKey), 'pg_tok_100_ROTATED');

    // Step 4: Exceeding maxChannels must roll back atomically (0 partial rows created!)
    const beforeCount = ctx.db.prepare('SELECT COUNT(*) AS c FROM social_connections WHERE workspace_id = ?').get(owner.workspaceId).c;
    assert.equal(beforeCount, 3);
    assert.throws(
      () => saveProviderPages(ctx.db, owner.workspaceId, 'facebook', [
        { id: 'pg_400', handle: '@BrandFour', access_token: 'tok4' },
        { id: 'pg_500', handle: '@BrandFive', access_token: 'tok5' },
      ], { encryptionKey: ctx.encKey, maxChannels: 4 }),
      (err) => err.code === 'CHANNEL_LIMIT_EXCEEDED' && err.status === 403
    );
    const afterCount = ctx.db.prepare('SELECT COUNT(*) AS c FROM social_connections WHERE workspace_id = ?').get(owner.workspaceId).c;
    assert.equal(afterCount, 3, 'Savepoint rollback must leave channel count unchanged');

    // Step 5: Verify 4-arg saveProviderPages call works for LinkedIn Page & Google Business Profile locations
    const gmbSave = saveProviderPages(ctx.db, owner.workspaceId, 'gbp', [
      { id: 'loc_1', handle: 'Downtown Cafe', name: 'Downtown Cafe' },
      { id: 'loc_2', handle: 'Uptown Cafe', name: 'Uptown Cafe' },
    ]);
    assert.equal(gmbSave.created_count, 2);
    assert.equal(gmbSave.platform, 'Google Business Profile');
    const liSave = saveProviderPages(ctx.db, owner.workspaceId, 'linkedin-page', [
      { id: 'org_99', handle: 'acme-corp', name: 'Acme Corp' },
    ]);
    assert.equal(liSave.created_count, 1);
    assert.equal(liSave.platform, 'LinkedIn Page');
  } finally {
    server.close();
    ctx.cleanup();
  }
});

// ============================================================================
// 5. 1-Hr Client Shareable Connect Links (PZ-039): Passwordless Onboarding & Expiry
// ============================================================================

test('1-Hr Client Shareable Connect Links (PZ-039) allow passwordless client OAuth, enforce single/multi-use & 1h TTL expiry', async () => {
  let clockMs = Date.parse('2026-12-17T12:00:00.000Z');
  const serverEnv = {
    OMNI_OAUTH_INSTAGRAM_CLIENT_ID: 'ig_client_id_1',
    OMNI_OAUTH_INSTAGRAM_SECRET: 'ig_client_secret_1',
  };
  const fetchImpl = async (raw,options) => {
    const u = new URL(raw);
    assert.equal(u.hostname,'graph.facebook.com');
    if (u.pathname.endsWith('/oauth/access_token')) return mockJsonResponse({
      access_token:'client_ig_access_token_99',expires_in:3600,
    });
    if (u.pathname.endsWith('/me/permissions')) return mockJsonResponse({data:[
      {status:'granted',permission:'instagram_basic'},{status:'granted',permission:'pages_show_list'},
    ]});
    if (u.pathname.endsWith('/me/accounts')) return mockJsonResponse({data:[{
      id:'1234',name:'Client Page',access_token:'exact_client_page_token_1',
      tasks:['MESSAGING'],instagram_business_account:{id:'9001',username:'client_boutique'},
    }]});
    assert.equal(options.headers.Authorization,'Bearer exact_client_page_token_1');
    assert.ok(u.pathname.endsWith('/me'));
    return mockJsonResponse({id:'1234',instagram_business_account:{id:'9001',username:'client_boutique'}});
  };

  const ctx = createIsolatedVaultEnv({ fetchImpl, env: serverEnv, now: () => clockMs });
  const { server, base } = await startServer(ctx.app);
  try {
    const agency = ctx.createUserAndWorkspace('agency@studio.test', 'Agency Owner');

    // Reject TTL > 7 days
    const badTtl = await httpJson(base, 'POST', '/api/integrations/connect-link', {
      workspace_id: agency.workspaceId,
      provider: 'instagram',
      ttl_seconds: 7 * 86400 + 1,
    }, agency.authHeader);
    assert.equal(badTtl.status, 400);
    assert.equal(badTtl.json.code, 'INVALID_TTL');

    // Create single-use 1-hr client link with customer_id
    const linkRes = await httpJson(base, 'POST', '/api/integrations/connect-link', {
      workspace_id: agency.workspaceId,
      provider: 'instagram',
      customer_id: 'cust_boutique_01',
      label: 'Boutique IG Onboarding',
      allow_multiple: false,
    }, agency.authHeader);
    assert.equal(linkRes.status, 201, linkRes.text);
    assert.ok(linkRes.json.token.startsWith('omni_cc_'));
    assert.equal(linkRes.json.ttl_seconds, 3600);
    assert.equal(linkRes.json.path, `/integrations/connect/${linkRes.json.token}`);

    // Token must only be stored hashed in DB
    const dbLink = ctx.db.prepare('SELECT token_hash FROM client_connect_tokens WHERE id = ?').get(linkRes.json.id);
    assert.notEqual(dbLink.token_hash, linkRes.json.token);

    // Public (no Authorization header) client inspects link
    const inspect = await httpJson(base, 'GET', `/api/integrations/connect/${encodeURIComponent(linkRes.json.token)}`);
    assert.equal(inspect.status, 200, inspect.text);
    assert.equal(inspect.json.valid, true);
    // The client sees the workspace and the platform, not the owner's client file, label or ids.
    assert.deepEqual(['id', 'workspace_id', 'customer_id', 'label', 'redirect_url'].filter((k) => k in inspect.json), []);
    assert.equal(inspect.json.remaining_uses, 1);
    assert.ok(inspect.json.available_providers.includes('instagram'));
    assert.equal(inspect.text.includes('ig_client_secret_1'), false);

    // Public client redeems & starts OAuth flow without workspace login
    const redeemed = await httpJson(
      base,
      'GET',
      `/api/integrations/connect/${encodeURIComponent(linkRes.json.token)}?start=1`
    );
    assert.equal(redeemed.status, 200, redeemed.text);
    assert.equal(redeemed.json.redeemed, true);
    assert.equal(redeemed.json.link.remaining_uses, 0);
    assert.ok(redeemed.json.oauth.authorization_url.includes('code_challenge_method=S256'));

    // Client finishes OAuth callback -> connection auto-assigned to customer_id
    const cb = await httpJson(
      base,
      'GET',
      `/api/oauth/connect/instagram/callback?code=ig_client_code&state=${encodeURIComponent(redeemed.json.oauth.state)}`
    );
    assert.equal(cb.status, 200, cb.text);
    assert.equal(cb.json.connection.handle, '@client_boutique');
    assert.equal(cb.json.connection.customer_id, 'cust_boutique_01');
    assert.equal(cb.json.connection.extra_settings.meta_page_messaging,false);
    const stored = ctx.db.prepare('SELECT * FROM social_connections WHERE id=?').get(cb.json.connection.id);
    assert.equal(decryptToken(stored.access_token_enc,ctx.encKey),'exact_client_page_token_1');
    assert.equal(stored.refresh_token_enc,null);

    // Second redemption on single-use link fails with 409 LINK_EXHAUSTED
    const secondTry = await httpJson(
      base,
      'GET',
      `/api/integrations/connect/${encodeURIComponent(linkRes.json.token)}?start=1`
    );
    assert.equal(secondTry.status, 409);
    assert.equal(secondTry.json.code, 'LINK_EXHAUSTED');

    // Multi-use link works up to max_uses and expires strictly after 1 hour
    const multiLink = createClientConnectLink(ctx.db, {
      workspaceId: agency.workspaceId,
      createdBy: agency.userId,
      provider: 'instagram',
      allowMultiple: true,
      maxUses: 2,
      now: () => clockMs,
    });
    const use1 = redeemClientConnectLink(ctx.db, multiLink.token, {
      redirectUri: 'https://app.example.com/api/oauth/connect/instagram/callback',
      encryptionKey: ctx.encKey,
      env: serverEnv,
      now: () => clockMs,
    });
    assert.equal(use1.link.remaining_uses, 1);

    // Advance clock 1 hour + 1 second -> link MUST expire (410 LINK_EXPIRED)
    clockMs += 3601 * 1000;
    const expiredInspect = await httpJson(base, 'GET', `/api/integrations/connect/${encodeURIComponent(multiLink.token)}`);
    assert.equal(expiredInspect.status, 410);
    assert.equal(expiredInspect.json.code, 'LINK_EXPIRED');

    // Behind a proxy the client is sent back to the address the owner registered at the platform
    serverEnv.OMNI_OAUTH_REDIRECT_BASE = 'https://api.example.com';
    const proxied = await httpJson(base, 'POST', '/api/integrations/connect-link', {
      workspace_id: agency.workspaceId, provider: 'instagram' }, agency.authHeader);
    const proxiedStart = await httpJson(base, 'POST', `/api/integrations/connect/${encodeURIComponent(proxied.json.token)}/start`, {});
    assert.equal(new URL(proxiedStart.json.oauth.authorization_url).searchParams.get('redirect_uri'),
      'https://api.example.com/api/oauth/connect/instagram/callback');
    delete serverEnv.OMNI_OAUTH_REDIRECT_BASE;

    // Revoking an active link blocks client access with 410 LINK_REVOKED
    const freshLink = await httpJson(base, 'POST', '/api/integrations/connect-link', {
      workspace_id: agency.workspaceId,
      provider: 'instagram',
    }, agency.authHeader);
    assert.equal(freshLink.status, 201);
    const revRes = await httpJson(base, 'DELETE', `/api/integrations/connect-link/${freshLink.json.id}?workspace_id=${agency.workspaceId}`, undefined, agency.authHeader);
    assert.equal(revRes.status, 200);
    const revokedInspect = await httpJson(base, 'GET', `/api/integrations/connect/${encodeURIComponent(freshLink.json.token)}`);
    assert.equal(revokedInspect.status, 410);
    assert.equal(revokedInspect.json.code, 'LINK_REVOKED');
  } finally {
    server.close();
    ctx.cleanup();
  }
});

// ============================================================================
// 6. Incremental Scope Detection & In-Place tiktok -> tiktok-business Migration (PZ-041)
// ============================================================================

test('Incremental scope detection flags missingFeatures and in-place tiktok -> tiktok-business migration preserves ID & posts', async () => {
  const ctx = createIsolatedVaultEnv();
  const { server, base } = await startServer(ctx.app);
  try {
    const owner = ctx.createUserAndWorkspace('migrate@agency.test');
    const outsider = ctx.createUserAndWorkspace('outsider@agency.test');

    // Pure function test for computeMissingScopes
    const pureDiff = computeMissingScopes(
      'instagram_basic instagram_content_publish',
      ['instagram_basic', 'instagram_content_publish', 'instagram_manage_comments', 'instagram_manage_insights']
    );
    assert.equal(pureDiff.reconnectSuggested, true);
    assert.deepEqual(pureDiff.missingScopes, ['instagram_manage_comments', 'instagram_manage_insights']);
    assert.ok(pureDiff.missingFeatures.includes('Comment-to-DM & Auto-Reply Automations'));
    assert.ok(pureDiff.missingFeatures.includes('Instagram Account & Post Analytics'));

    // Seed an existing TikTok Creator connection with partial scopes + 2 historical posts
    const connInfo = ctx.db.prepare(
      `INSERT INTO social_connections (
         workspace_id, connected_by, provider, platform, handle, external_account_id,
         status, access_token_enc, refresh_token_enc, scopes, connected_at
       ) VALUES (?, ?, 'tiktok', 'TikTok', '@creator_brand', 'tt_open_888', 'connected', ?, ?, ?, datetime('now'))`
    ).run(
      owner.workspaceId,
      owner.userId,
      encryptToken('tt_old_access', ctx.encKey),
      encryptToken('tt_old_refresh', ctx.encKey),
      'user.info.basic video.upload'
    );
    const connId = Number(connInfo.lastInsertRowid);

    ctx.db.prepare(
      `INSERT INTO posts (user_id, workspace_id, platform, account, text, status, release_id)
       VALUES (?, ?, 'TikTok', '@creator_brand', 'Historical TikTok video #1', 'posted', 'vid_001'),
              (?, ?, 'TikTok', '@creator_brand', 'Scheduled TikTok video #2', 'ready', NULL)`
    ).run(owner.userId, owner.workspaceId, owner.userId, owner.workspaceId);

    // Scope check flags missing TikTok scopes without altering connected status
    const scopeRes = await httpJson(base, 'GET', `/api/connections/${connId}/scope-check`, undefined, owner.authHeader);
    assert.equal(scopeRes.status, 200, scopeRes.text);
    assert.equal(scopeRes.json.reconnect_suggested, true);
    assert.ok(scopeRes.json.missing_scopes.includes('video.publish'));
    assert.ok(scopeRes.json.missing_scopes.includes('video.list'));
    assert.ok(scopeRes.json.missing_features.includes('TikTok Direct Publishing'));
    assert.equal(scopeRes.json.recommended_migration, 'tiktok-business');
    assert.equal(scopeRes.json.status, 'connected');

    // Cross-tenant outsider is denied (403)
    const outsiderScope = await httpJson(base, 'GET', `/api/connections/${connId}/scope-check`, undefined, outsider.authHeader);
    assert.equal(outsiderScope.status, 403);

    // Incompatible cross-platform migration (tiktok -> youtube) is rejected (400)
    const badMig = await httpJson(base, 'POST', `/api/connections/${connId}/migrate`, {
      target_provider: 'youtube',
    }, owner.authHeader);
    assert.equal(badMig.status, 400);
    assert.equal(badMig.json.code, 'INCOMPATIBLE_PROVIDER_MIGRATION');

    // Valid in-place migration: tiktok -> tiktok-business preserving connection ID & post history!
    const migRes = await httpJson(base, 'POST', `/api/connections/${connId}/migrate`, {
      target_provider: 'tiktok-business',
      scopes: 'user.info.basic video.publish video.list biz.creator.info biz.creator.insights comment.list comment.list.manage',
    }, owner.authHeader);
    assert.equal(migRes.status, 200, migRes.text);
    assert.equal(migRes.json.migrated, true);
    assert.equal(migRes.json.connection_id, connId, 'In-place migration MUST preserve exact connection ID');
    assert.equal(migRes.json.previous_provider, 'tiktok');
    assert.equal(migRes.json.provider, 'tiktok-business');
    assert.equal(migRes.json.platform, 'TikTok');
    assert.equal(migRes.json.preserved_post_count, 2);
    assert.equal(migRes.json.scope_check.up_to_date, true);
    assert.equal(migRes.json.connection.extra_settings.migrated_from, 'tiktok');

    // Confirm only 1 connection row exists with the same ID and both posts remain intact
    const connCount = ctx.db.prepare('SELECT COUNT(*) AS c FROM social_connections WHERE workspace_id = ?').get(owner.workspaceId).c;
    assert.equal(connCount, 1);
    const postCount = ctx.db.prepare(`SELECT COUNT(*) AS c FROM posts WHERE workspace_id = ? AND platform = 'TikTok'`).get(owner.workspaceId).c;
    assert.equal(postCount, 2);

    // Direct helper test (migrateProviderInPlace)
    const backMig = migrateProviderInPlace(ctx.db, owner.workspaceId, connId, 'tiktok', { actorUserId: owner.userId });
    assert.equal(backMig.connection_id, connId);
    assert.equal(backMig.provider, 'tiktok');
  } finally {
    server.close();
    ctx.cleanup();
  }
});

// ============================================================================
// 7. Token Auto-Refresh (AES-256-GCM Re-Encryption & Failure Redaction)
// ============================================================================

test('Token auto-refresh re-encrypts rotated tokens and redacts secrets on expired failure', async () => {
  let failRefresh = false;
  const serverEnv = {
    OMNI_OAUTH_YOUTUBE_CLIENT_ID: 'yt_cid_1',
    OMNI_OAUTH_YOUTUBE_SECRET: 'yt_secret_DO_NOT_LOG_42',
  };
  const fetchImpl = async (_url, init) => {
    const params = new URLSearchParams(String(init.body || ''));
    if (failRefresh) {
      return mockJsonResponse({
        error: 'invalid_grant',
        error_description: `Expired refresh=${params.get('refresh_token')} sec=${params.get('client_secret')}`,
      }, 400);
    }
    return mockJsonResponse({
      access_token: 'yt_new_access_token_V2',
      refresh_token: 'yt_new_refresh_token_V2',
      expires_in: 3600,
    });
  };

  const ctx = createIsolatedVaultEnv({ fetchImpl, env: serverEnv });
  const { server, base } = await startServer(ctx.app);
  try {
    const owner = ctx.createUserAndWorkspace('refresh@agency.test');
    const info = ctx.db.prepare(
      `INSERT INTO social_connections (
         workspace_id, connected_by, provider, platform, handle, status,
         access_token_enc, refresh_token_enc, token_expires_at, scopes
       ) VALUES (?, ?, 'youtube', 'YouTube', '@yt_channel', 'connected', ?, ?, '2025-01-01 00:00:00', 'https://www.googleapis.com/auth/youtube.upload')`
    ).run(
      owner.workspaceId,
      owner.userId,
      encryptToken('yt_old_access_V1', ctx.encKey),
      encryptToken('yt_old_refresh_SECRET_V1', ctx.encKey)
    );
    const connId = Number(info.lastInsertRowid);

    // Successful refresh re-encrypts access & refresh tokens
    const okRes = await httpJson(base, 'POST', `/api/connections/${connId}/refresh`, {}, owner.authHeader);
    assert.equal(okRes.status, 200, okRes.text);
    assert.equal(okRes.json.refreshed, true);
    assert.equal(okRes.text.includes('yt_new_access_token_V2'), false);
    assert.equal(okRes.text.includes('yt_new_refresh_token_V2'), false);

    const refreshedRow = ctx.db.prepare('SELECT access_token_enc, refresh_token_enc FROM social_connections WHERE id = ?').get(connId);
    assert.equal(decryptToken(refreshedRow.access_token_enc, ctx.encKey), 'yt_new_access_token_V2');
    assert.equal(decryptToken(refreshedRow.refresh_token_enc, ctx.encKey), 'yt_new_refresh_token_V2');

    // Expire token and simulate upstream failure -> transitions to reconnect_needed with secrets redacted
    ctx.db.prepare(`UPDATE social_connections SET token_expires_at = '2020-01-01 00:00:00' WHERE id = ?`).run(connId);
    failRefresh = true;
    const failRes = await refreshOAuthConnection(ctx.db, owner.workspaceId, connId, {
      encryptionKey: ctx.encKey,
      fetchImpl,
      env: serverEnv,
    });
    assert.equal(failRes.ok, false);
    assert.equal(failRes.status, 'reconnect_needed');
    assert.equal(failRes.error.includes('yt_new_refresh_token_V2'), false);
    assert.equal(failRes.error.includes('yt_secret_DO_NOT_LOG_42'), false);
    assert.ok(failRes.error.includes('[redacted]'));

    const auditEntry = ctx.db.prepare(
      `SELECT detail FROM audit_log WHERE workspace_id = ? AND action = 'oauth.refresh_failed' ORDER BY id DESC LIMIT 1`
    ).get(owner.workspaceId);
    assert.equal(auditEntry.detail.includes('yt_secret_DO_NOT_LOG_42'), false);
    assert.equal(auditEntry.detail.includes('yt_new_refresh_token_V2'), false);
  } finally {
    server.close();
    ctx.cleanup();
  }
});

// ============================================================================
// 8. Missing-Release Reconciliation (PZ-042) & Cached Native @Mentions (PZ-049)
// ============================================================================

test('Missing-release reconciliation (PZ-042) and TTL-cached @mentions (PZ-049) work end-to-end', async () => {
  let mentionFetchCount = 0;
  const adapters = {
    x: {
      id: 'x',
      name: 'X (Twitter)',
      async searchMentions(_ctx, query) {
        mentionFetchCount += 1;
        return [
          { id: 'x_u_1', handle: `@${query}_official`, display_name: `${query.toUpperCase()} Official` },
          { id: 'x_u_2', handle: `@${query}_hq`, display_name: `${query.toUpperCase()} HQ` },
        ];
      },
    },
  };

  const fetchImpl = async (url) => {
    if (String(url).includes('business-api.tiktok.com')) {
      return mockJsonResponse({
        data: {
          videos: [
            {
              item_id: 'tt_video_991122',
              title: 'Launch Day Reel',
              share_url: 'https://www.tiktok.com/@creator_brand/video/991122',
              create_time: 1765960000,
              thumbnail_url: 'https://cdn.tiktok.example/thumb.jpg',
            },
          ],
        },
      });
    }
    return mockJsonResponse({}, 404);
  };

  const ctx = createIsolatedVaultEnv({ fetchImpl, adapters });
  const { server, base } = await startServer(ctx.app);
  try {
    const owner = ctx.createUserAndWorkspace('reconcile@agency.test');
    const viewer = ctx.addMember(owner.workspaceId, 'viewer@agency.test', 'viewer');

    // Seed TikTok Business connection + posted item with release_id='missing'
    ctx.db.prepare(
      `INSERT INTO social_connections (
         workspace_id, connected_by, provider, platform, handle, status, access_token_enc, scopes
       ) VALUES (?, ?, 'tiktok-business', 'TikTok', '@creator_brand', 'connected', ?, 'video.list')`
    ).run(owner.workspaceId, owner.userId, encryptToken('tt_biz_access_tok', ctx.encKey));

    const postInfo = ctx.db.prepare(
      `INSERT INTO posts (user_id, workspace_id, platform, account, text, status, release_id)
       VALUES (?, ?, 'TikTok', '@creator_brand', 'Launch Day Reel', 'posted', 'missing')`
    ).run(owner.userId, owner.workspaceId);
    const postId = Number(postInfo.lastInsertRowid);

    // 1. GET /api/posts/:id/missing fetches live TikTok candidates
    const missingRes = await httpJson(base, 'GET', `/api/posts/${postId}/missing`, undefined, owner.authHeader);
    assert.equal(missingRes.status, 200, missingRes.text);
    assert.equal(missingRes.json.needs_reconciliation, true);
    assert.equal(missingRes.json.candidates.length, 1);
    assert.equal(missingRes.json.candidates[0].release_id, 'tt_video_991122');

    // Viewer cannot mutate release_id (403)
    const viewerPut = await httpJson(base, 'PUT', `/api/posts/${postId}/release-id`, {
      release_id: 'tt_video_991122',
    }, viewer.authHeader);
    assert.equal(viewerPut.status, 403);

    // Reject binding literal 'missing'
    const badPut = await httpJson(base, 'PUT', `/api/posts/${postId}/release-id`, {
      release_id: 'missing',
    }, owner.authHeader);
    assert.equal(badPut.status, 400);

    // 2. PUT /api/posts/:id/release-id binds external release ID & URL
    const bindRes = await httpJson(base, 'PUT', `/api/posts/${postId}/release-id`, {
      release_id: 'tt_video_991122',
      release_url: 'https://www.tiktok.com/@creator_brand/video/991122',
    }, owner.authHeader);
    assert.equal(bindRes.status, 200, bindRes.text);
    assert.equal(bindRes.json.reconciled, true);
    assert.equal(bindRes.json.previous_release_id, 'missing');
    assert.equal(bindRes.json.release_id, 'tt_video_991122');

    const postAfter = ctx.db.prepare('SELECT release_id, platform_meta FROM posts WHERE id = ?').get(postId);
    assert.equal(postAfter.release_id, 'tt_video_991122');
    assert.equal(JSON.parse(postAfter.platform_meta).release_url, 'https://www.tiktok.com/@creator_brand/video/991122');

    // 3. Cached native @mentions lookup (PZ-049)
    const xConn = ctx.db.prepare(
      `INSERT INTO social_connections (
         workspace_id, connected_by, provider, platform, handle, status, access_token_enc, scopes
       ) VALUES (?, ?, 'x', 'X (Twitter)', '@omni_x', 'connected', ?, 'users.read')`
    ).run(owner.workspaceId, owner.userId, encryptToken('x_access_tok', ctx.encKey));
    const xConnId = Number(xConn.lastInsertRowid);

    const m1 = await httpJson(base, 'GET', `/api/channels/${xConnId}/mentions?q=@Acme`, undefined, viewer.authHeader);
    assert.equal(m1.status, 200, m1.text);
    assert.equal(m1.json.cached, false);
    assert.equal(m1.json.mentions.length, 2);
    assert.equal(mentionFetchCount, 1);

    // Repeat query must hit SQLite mentions_cache without calling upstream adapter again
    const m2 = await httpJson(base, 'GET', `/api/channels/${xConnId}/mentions?q=acme`, undefined, viewer.authHeader);
    assert.equal(m2.status, 200);
    assert.equal(m2.json.cached, true);
    assert.equal(m2.json.mentions.length, 2);
    assert.equal(mentionFetchCount, 1);

    // ?refresh=1 bypasses cache and updates mentions_cache
    const m3 = await httpJson(base, 'GET', `/api/channels/${xConnId}/mentions?q=acme&refresh=1`, undefined, viewer.authHeader);
    assert.equal(m3.status, 200);
    assert.equal(m3.json.cached, false);
    assert.equal(mentionFetchCount, 2);
  } finally {
    server.close();
    ctx.cleanup();
  }
});

test('Instagram via Facebook Login selects an exact authorized Page pair, not the login token', async () => {
  let clock = Date.parse('2026-12-17T12:00:00Z');
  let wrong = false;
  let limited = false;
  let denyBasic = false;
  let changeDuringProvider;
  const userToken = 'fictional-user-token-used-only-for-discovery';
  const candidates = [
    {id:'7001',name:'Alpha Page',access_token:'fictional-page-7001',tasks:['MESSAGING'],
      instagram_business_account:{id:'9001',username:'alpha_professional'}},
    {id:'7002',name:'Beta Page',access_token:'fictional-page-7002',tasks:['MODERATE'],
      instagram_business_account:{id:'9002',username:'beta_professional'}},
    {id:'7003',name:'User-token fallback forbidden',access_token:userToken,tasks:['MESSAGING'],
      instagram_business_account:{id:'9003',username:'unusable'}},
  ];
  const env = {OMNI_OAUTH_INSTAGRAM_CLIENT_ID:'fictional',OMNI_OAUTH_INSTAGRAM_SECRET:'fixture-secret'};
  const providerCalls = [];
  const fetchImpl = async (raw,opts) => {
    const url = new URL(raw);
    const edge = url.pathname.split('/').slice(2).join('/');
    providerCalls.push(edge);
    assert.equal(url.origin,'https://graph.facebook.com');
    assert.equal(opts.redirect,'error');
    if (edge==='oauth/access_token') return mockJsonResponse({access_token:userToken,
      refresh_token:'must-not-be-used',expires_in:3600,scope:'instagram_manage_messages'});
    assert.equal(opts.method,'GET');
    assert.equal(url.searchParams.has('access_token'),false);
    if (edge==='me/permissions') {
      assert.equal(opts.headers.Authorization,'Bearer '+userToken);
      return mockJsonResponse({data:[
        {permission:'instagram_basic',status:denyBasic?'declined':'granted'},
        {permission:'pages_show_list',status:'granted'},
        {permission:'instagram_manage_messages',status:'granted'},
        {permission:'pages_manage_metadata',status:'declined'},
      ]});
    }
    if (edge==='me/accounts') {
      assert.equal(opts.headers.Authorization,'Bearer '+userToken);
      assert.match(url.searchParams.get('fields'), /tasks/);
      return mockJsonResponse({data:candidates});
    }
    assert.equal(edge,'me');
    if (changeDuringProvider) changeDuringProvider();
    if (limited) return mockJsonResponse({error:{code:4}},429);
    const page=candidates.find(p=>opts.headers.Authorization==='Bearer '+p.access_token && p.access_token!==userToken);
    assert.ok(page);
    return mockJsonResponse({id:wrong?'7999':page.id,instagram_business_account:page.instagram_business_account});
  };
  const ctx = createIsolatedVaultEnv({fetchImpl,env,now:()=>clock});
  const {server,base}=await startServer(ctx.app);
  try {
    const manager=ctx.createUserAndWorkspace('ig-manager@example.invalid');
    const outsider=ctx.createUserAndWorkspace('ig-outsider@example.invalid');
    const otherAdmin=ctx.addMember(manager.workspaceId,'ig-other-admin@example.invalid','admin');
    const viewer=ctx.addMember(manager.workspaceId,'ig-viewer@example.invalid','viewer');
    const route='/api/oauth/connect/instagram';
    const start=async (opts={},actor=manager)=>httpJson(base,'POST',route+'/start',
      {workspace_id:manager.workspaceId,return_url:base+'/index.html#connect',...opts},actor.authHeader);
    const callback=state=>httpJson(base,'GET',route+'/callback?code=fictional&state='+encodeURIComponent(state));
    const preview=(selection_token,actor=manager,w=manager.workspaceId)=>httpJson(base,'POST',route+'/pages/preview',
      {workspace_id:w,selection_token},actor.authHeader);
    const save=(selection_token,ids,actor=manager)=>httpJson(base,'POST',route+'/pages',
      {workspace_id:manager.workspaceId,selection_token,selected_ids:ids},actor?.authHeader);
    const rows=()=>ctx.db.prepare("SELECT * FROM social_connections WHERE workspace_id=? AND platform='Instagram'").all(manager.workspaceId);
    const getHandoff=async opts=>{
      const state=await start(opts);
      assert.equal(state.status,200,state.text);
      const cb=await callback(state.json.state);
      assert.equal(cb.status,302,cb.text);
      const target=new URL(cb.headers.get('location'));
      assert.equal(target.origin,base);
      assert.equal(target.search,'');
      assert.equal(cb.headers.get('referrer-policy'),'no-referrer');
      const hash=new URLSearchParams(target.hash.slice(9));
      assert.equal(hash.get('connected'),'instagram');
      return {state,token:hash.get('selection_token')};
    };
    assert.equal((await start({return_url:'https://wrong.example.invalid/index.html#connect'})).status,400);
    assert.equal((await start({},viewer)).status,403);
    const defaultStart=await start();
    assert.doesNotMatch(new URL(defaultStart.json.authorization_url).searchParams.get('scope'),/instagram_manage_messages|pages_manage_metadata|pages_messaging/);
    denyBasic=true;
    assert.equal((await callback(defaultStart.json.state)).json.code,'INSTAGRAM_LINKED_PERMISSIONS_REQUIRED');
    denyBasic=false;
    const {state,token}=await getHandoff({instagram_messenger:true});
    assert.match(new URL(state.json.authorization_url).searchParams.get('scope'),/instagram_manage_messages/);
    assert.match(new URL(state.json.authorization_url).searchParams.get('scope'),/pages_manage_metadata/);
    assert.match(new URL(state.json.authorization_url).searchParams.get('scope'),/pages_messaging/);
    assert.equal(rows().length,0);
    const available=await preview(token);
    assert.equal(available.status,200,available.text);
    assert.deepEqual(available.json.pages.map(p=>[p.external_account_id,p.page_name]),[['9001','Alpha Page'],['9002','Beta Page']]);
    assert.doesNotMatch(available.text,/fictional-page-|fictional-user-token|access_token/);
    assert.equal((await preview(token,otherAdmin)).status,403);
    assert.equal((await preview(token,viewer)).status,403);
    assert.equal((await preview(token,outsider,outsider.workspaceId)).status,403);
    assert.equal((await save(token,['9001'],null)).status,403);
    assert.equal((await save(token,['9003'])).status,400);
    assert.equal((await save(token,['9001','9001'])).status,400);
    const raw=await httpJson(base,'POST',route+'/pages',{workspace_id:manager.workspaceId,pages:candidates},manager.authHeader);
    assert.equal(raw.status,400);
    limited=true;
    assert.equal((await save(token,['9001'])).status,429);
    limited=false;
    wrong=true;
    assert.equal((await save(token,['9001'])).json.code,'INSTAGRAM_LINKED_IDENTITY_MISMATCH');
    assert.equal(rows().length,0);
    wrong=false;
    const saved=await save(token,['9002']);
    assert.equal(saved.status,201,saved.text);
    assert.equal(saved.json.connections[0].external_account_id,'9002');
    assert.doesNotMatch(saved.text,/fictional-page-|fictional-user-token|must-not-be-used/);
    assert.doesNotMatch(rows()[0].scopes,/instagram_manage_messages|pages_manage_metadata/);
    assert.equal(decryptToken(rows()[0].access_token_enc,ctx.encKey),'fictional-page-7002');
    assert.equal(rows()[0].refresh_token_enc,null);
    assert.equal((await save(token,['9001'])).status,409);
    assert.equal(rows().length,1);

    const boot=await getHandoff();
    const savedAlpha=await save(boot.token,['9001']);
    assert.equal(savedAlpha.status,201,savedAlpha.text);
    assert.doesNotMatch(savedAlpha.json.connections[0].scopes,/instagram_manage_messages|pages_manage_metadata/);

    const alphaId=savedAlpha.json.connections[0].id;
    const same=await getHandoff({reconnect_connection_id:alphaId,instagram_messenger:true});
    assert.deepEqual((await preview(same.token)).json.pages.map(p=>p.external_account_id),['9001']);
    assert.equal((await save(same.token,['9002'])).status,400);
    changeDuringProvider=()=>ctx.db.prepare("UPDATE social_connections SET status='disconnected' WHERE id=?").run(alphaId);
    assert.equal((await save(same.token,['9001'])).json.code,'INSTAGRAM_LINKED_CONNECTION_CHANGED');
    changeDuringProvider=null;
    const reauth=await getHandoff({reconnect_connection_id:alphaId,instagram_messenger:true});
    const renewed=await save(reauth.token,['9001']);
    assert.equal(renewed.status,201,renewed.text);
    assert.equal(renewed.json.connections[0].id,alphaId);
    assert.match(renewed.json.connections[0].scopes,/instagram_manage_messages/);
    assert.doesNotMatch(renewed.json.connections[0].scopes,/pages_manage_metadata/);

    ctx.db.prepare("UPDATE social_connections SET provider='instagram-standalone' WHERE id=?").run(alphaId);
    const separate=await getHandoff();
    assert.deepEqual((await preview(separate.token)).json.pages.map(p=>p.external_account_id),['9002']);

    const stale=await getHandoff();
    clock+=16*60*1000;
    assert.equal((await save(stale.token,['9002'])).status,410);
    assert.ok(providerCalls.every(edge=>['oauth/access_token','me/permissions','me/accounts','me'].includes(edge)));
  } finally { server.close();ctx.cleanup(); }
});
