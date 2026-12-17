'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { openDb } = require('../src/db');
const { ensureWorkspace } = require('../src/connect-team');
const { decryptToken } = require('../src/crypto-box');
const { startOAuthFlow, completeOAuthCallback } = require('../src/channels/oauth-vault');

const t0 = '2026-12-17T15:00:00.000Z';
const APP_ID = '123456789123456';
const PROFESSIONAL_ID = '17841412345678901';
const TOKEN = 'synthetic-instagram-native-token';
const EXTENDED = 'synthetic-instagram-long-lived-token';
const ENV = {
  OMNI_OAUTH_INSTAGRAM_STANDALONE_CLIENT_ID: '987654321123456',
  OMNI_OAUTH_INSTAGRAM_STANDALONE_CLIENT_SECRET: 'synthetic-native-instagram-app-secret',
};
const PROVIDER = 'instagram-standalone';
const adapters = { [PROVIDER]: require('../src/channels/adapters/instagram-standalone') };
const redirectUri = 'https://fixture.example.invalid/api/oauth/connect/instagram-standalone/callback';
const basic = 'instagram_business_basic';
const messages = 'instagram_business_manage_messages';

function fixture(t) {
  const db = openDb(':memory:');
  t.after(() => db.close());
  db.prepare("INSERT INTO users(id,email,password_hash) VALUES(1,'fixture@example.invalid','synthetic-only')").run();
  const workspace = ensureWorkspace(db, 1);
  const encryptionKey = crypto.randomBytes(32);
  const calls = [];
  let tokenPayload = { data: [{ access_token: TOKEN, user_id: APP_ID, permissions: basic }] };
  let profile = { data: [{ id: APP_ID, user_id: PROFESSIONAL_ID, username: 'fixture_ig' }] };
  let onProfile = () => {};
  let onExtend = () => {};
  let extendedPayload = { error: { code: 190, message: 'fixture extension unavailable' } };
  let extendedProfile;
  let expectedExtensionRequest = null;
  const fetchImpl = async (url, init) => {
    const u = new URL(url);
    calls.push([u.hostname, u.pathname, init.method]);
    assert.equal(init.redirect, 'error');
    if (u.hostname === 'api.instagram.com' && u.pathname === '/oauth/access_token') {
      assert.equal(init.method, 'POST');
      assert.ok(new URLSearchParams(init.body).get('code'));
      return new Response(JSON.stringify(tokenPayload));
    }
    assert.equal(u.hostname, 'graph.instagram.com');
    if (u.pathname === '/access_token') {
      expectedExtensionRequest = Object.fromEntries(u.searchParams);
      assert.equal(init.method, 'GET');
      onExtend();
      return new Response(JSON.stringify(extendedPayload), { status: extendedPayload?.error ? 400 : 200 });
    }
    assert.match(u.pathname, /^\/v\d+\.\d+\/me$/);
    assert.equal(u.searchParams.get('fields'), 'id,user_id,username');
    assert.equal(u.searchParams.has('access_token'), false);
    const isExtended = init.headers.Authorization === 'Bearer ' + EXTENDED;
    assert.ok(isExtended || init.headers.Authorization === 'Bearer ' + TOKEN);
    assert.equal(init.method, 'GET');
    onProfile();
    return new Response(JSON.stringify(isExtended && extendedProfile ? extendedProfile : profile));
  };
  const start = (opts = {}) => startOAuthFlow(db, {
    provider: PROVIDER, workspaceId: workspace.id, userId: 1, redirectUri,
    encryptionKey, env: ENV, now: new Date(t0), adapters, ...opts,
  });
  const complete = started => completeOAuthCallback(db, {
    provider: PROVIDER, code: 'synthetic-exchange-code', state: started.state, encryptionKey,
    now: new Date(t0), env: ENV, fetchImpl, adapters,
  });
  return {
    db, encryptionKey, start, complete, calls, workspace,
    tokenPayload: v => { tokenPayload = v; }, profile: v => { profile = v; }, onProfile: f => { onProfile = f; },
    extendedPayload: v => { extendedPayload = v; }, extendedProfile: v => { extendedProfile = v; },
    onExtend: f => { onExtend = f; }, extensionQuery: () => expectedExtensionRequest,
  };
}

test('native Instagram Login uses the one-row exchange, verifies the professional ID, and stores actual grants only', async (t) => {
  const f = fixture(t);
  const defaultStart = f.start();
  const comments = 'instagram_business_manage_comments';
  assert.equal(new URL(defaultStart.authorization_url).searchParams.get('scope').includes(messages), false);
  assert.equal(new URL(defaultStart.authorization_url).searchParams.get('scope').includes(comments), false);
  const requested = new URL(f.start({ instagramComments: true }).authorization_url).searchParams.get('scope');
  assert.ok(requested.includes(comments) && !requested.includes(messages));
  const started = f.start({ scopes: [basic, messages] });
  const result = await f.complete(started);
  const row = f.db.prepare('SELECT * FROM social_connections WHERE id=?').get(result.connection.id);
  assert.equal(row.provider, PROVIDER);
  assert.equal(row.handle, 'fixture_ig');
  assert.equal(row.external_account_id, PROFESSIONAL_ID);
  assert.equal(row.scopes, basic, 'Requested but ungranted messaging must not be saved');
  assert.equal(row.token_expires_at, '2026-12-17 16:00:00');
  assert.equal(decryptToken(row.access_token_enc, f.encryptionKey), TOKEN);
  assert.ok(!JSON.stringify(result).includes(TOKEN));
  assert.deepEqual(f.calls.map(call => [call[0], call[2]]), [['api.instagram.com', 'POST'], ['graph.instagram.com', 'GET'], ['graph.instagram.com', 'GET']]);
});

test('native Instagram Login rejects ambiguous exchange, absent grant, and wrong verified subject', async (t) => {
  const f = fixture(t);
  const entry = { access_token: TOKEN, user_id: APP_ID, permissions: [basic, messages] };
  f.tokenPayload({ data: [entry, entry] });
  await assert.rejects(f.complete(f.start()), { code: 'IG_LOGIN_RESPONSE_INVALID' });
  f.tokenPayload({ data: [{ access_token: TOKEN, user_id: APP_ID }] });
  await assert.rejects(f.complete(f.start({ scopes: [basic, messages] })), { code: 'IG_LOGIN_GRANT_REQUIRED' });
  f.tokenPayload({ data: [entry] });
  f.profile({ id: '1234567890', user_id: PROFESSIONAL_ID, username: 'fixture_ig' });
  await assert.rejects(f.complete(f.start()), { code: 'IG_LOGIN_IDENTITY_MISMATCH' });
  assert.equal(f.db.prepare('SELECT count(*) AS n FROM social_connections').get().n, 0);
  assert.equal(f.calls.filter(c => c[0] === 'graph.instagram.com').length, 1);
});

test('native Instagram Login reconnect cannot switch destination and losing the manager role prevents commit', async (t) => {
  const f = fixture(t);
  const { connection } = await f.complete(f.start());
  f.profile({ id: APP_ID, user_id: '17841400000000000', username: 'another_account' });
  await assert.rejects(f.complete(f.start({ reconnectConnectionId: connection.id })), { code: 'IG_LOGIN_CONNECTION_MISMATCH' });
  const existing = f.db.prepare('SELECT * FROM social_connections WHERE id=?').get(connection.id);
  assert.equal(existing.external_account_id, PROFESSIONAL_ID);

  f.db.prepare("UPDATE social_connections SET provider='instagram' WHERE id=?").run(connection.id);
  f.profile({ id: APP_ID, user_id: PROFESSIONAL_ID, username: 'fixture_ig' });
  await assert.rejects(f.complete(f.start()), { code: 'IG_LOGIN_CONNECTION_MISMATCH' });
  assert.equal(f.db.prepare('SELECT provider FROM social_connections WHERE id=?').get(connection.id).provider, 'instagram');

  f.db.prepare("UPDATE social_connections SET provider=? WHERE id=?").run(PROVIDER, connection.id);
  f.onProfile(() => f.db.prepare("UPDATE workspace_members SET role='viewer' WHERE user_id=1").run());
  await assert.rejects(f.complete(f.start({ reconnectConnectionId: connection.id })), { code: 'IG_LOGIN_ACCESS_CHANGED' });
  assert.equal(f.db.prepare('SELECT access_token_enc FROM social_connections WHERE id=?').get(connection.id).access_token_enc, existing.access_token_enc);
});


test('native Instagram Login keeps a returned messaging grant and normalizes a verified legacy app-scoped row without duplication', async (t) => {
  const f = fixture(t);
  f.db.prepare("INSERT INTO social_connections(id,workspace_id,connected_by,provider,platform,handle,external_account_id,status) VALUES(1,?,1,?,'Instagram','legacy_ig',?,'reconnect_needed')")
    .run(f.workspace.id, PROVIDER, APP_ID);
  f.tokenPayload({ data: [{ access_token: TOKEN, user_id: APP_ID, permissions: [basic, messages], expires_in: 600 }] });
  f.profile({ id: APP_ID, user_id: PROFESSIONAL_ID, username: 'fixture_ig' });
  const out = await f.complete(f.start({ scopes: [basic, messages] }));
  assert.equal(out.connection.id, 1);
  assert.equal(out.connection.external_account_id, PROFESSIONAL_ID);
  assert.equal(out.connection.scopes, basic + ' ' + messages);
  assert.equal(out.connection.token_expires_at, '2026-12-17 15:10:00');
  assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM social_connections').get().n, 1);
});

test('native Instagram extends the verified manager token server-side using the exact Meta endpoint and genuine expiry', async (t) => {
  const f = fixture(t);
  f.extendedPayload({ access_token: EXTENDED, token_type: 'bearer', expires_in: 5183944 });
  const result = await f.complete(f.start());
  const row = f.db.prepare('SELECT * FROM social_connections WHERE id=?').get(result.connection.id);
  assert.deepEqual(f.extensionQuery(), { grant_type:'ig_exchange_token',
    client_secret: ENV.OMNI_OAUTH_INSTAGRAM_STANDALONE_CLIENT_SECRET, access_token: TOKEN });
  assert.equal(row.token_expires_at, '2027-02-15 14:59:04');
  assert.equal(row.scopes, basic);
  assert.equal(row.refresh_token_enc, null);
  assert.equal(decryptToken(row.access_token_enc, f.encryptionKey), EXTENDED);
  assert.equal(f.calls.filter(row=>row[1].endsWith('/me')).length, 2);
  for (const secret of [TOKEN, EXTENDED, ENV.OMNI_OAUTH_INSTAGRAM_STANDALONE_CLIENT_SECRET]) {
    assert.ok(!JSON.stringify(result).includes(secret) && !row.access_token_enc.includes(secret));
  }
});

test('native Instagram never commits an extended credential from another account or after an exact reconnect changes', async (t) => {
  const f = fixture(t);
  const { connection } = await f.complete(f.start());
  const dbRow = () => f.db.prepare('SELECT * FROM social_connections WHERE id=?').get(connection.id);
  const original = dbRow();
  f.extendedPayload({ access_token: EXTENDED, token_type: 'bearer', expires_in: 5183944 });
  f.extendedProfile({ id: APP_ID, user_id: '1111111', username: 'the_other_user' });
  await assert.rejects(f.complete(f.start({ reconnectConnectionId: connection.id })), {
    code: 'IG_LOGIN_EXTENSION_IDENTITY_MISMATCH',
  });
  assert.equal(dbRow().access_token_enc, original.access_token_enc);

  f.extendedProfile({ id: APP_ID, user_id: PROFESSIONAL_ID, username: 'fixture_ig' });
  f.onExtend(() => f.db.prepare("UPDATE social_connections SET status='reconnect_needed' WHERE id=?").run(connection.id));
  await assert.rejects(f.complete(f.start({ reconnectConnectionId: connection.id })), { code: 'IG_LOGIN_CONNECTION_CHANGED' });
  assert.equal(dbRow().status, 'reconnect_needed');
  assert.equal(dbRow().access_token_enc, original.access_token_enc);
});

test('native Instagram never persists a credential after manager authority is revoked during extension', async (t) => {
  const f = fixture(t);
  f.extendedPayload({ access_token: EXTENDED, token_type: 'bearer', expires_in: 5183944 });
  f.onExtend(() => f.db.prepare("UPDATE workspace_members SET role='viewer' WHERE user_id=1").run());
  await assert.rejects(f.complete(f.start()), { code: 'IG_LOGIN_ACCESS_CHANGED' });
  assert.equal(f.db.prepare('SELECT count(*) as n FROM social_connections').get().n, 0);
});
