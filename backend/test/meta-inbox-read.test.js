'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createApp } = require('../src/app');
const { openDb } = require('../src/db');
const { signToken } = require('../src/auth');
const { encryptToken } = require('../src/crypto-box');

const PAGE = '1111111111';
const OTHER_PAGE = '2222222222';
const SCOPES = 'pages_manage_metadata pages_read_engagement pages_messaging';
const TOKEN = 'synthetic-primary-page-token';
const OTHER_TOKEN = 'synthetic-other-page-token';
const ORIGIN = 'https://fixture.example.invalid';
process.env.CORS_ORIGINS = ORIGIN;
const ACCOUNTS = '/api/workspaces/1/meta-inbox/accounts';
const THREADS = ACCOUNTS + '/1/conversations';

async function fixture(t, dispatch) {
  const db = openDb(':memory:');
  const key = crypto.randomBytes(32);
  const jwtSecret = crypto.randomBytes(32).toString('hex');
  const calls = [];
  for (const id of [1, 2, 3, 4]) {
    db.prepare('INSERT INTO users(id,email,password_hash) VALUES(?,?,?)').run(id, 'fixture' + id + '@example.invalid', 'synthetic');
  }
  db.exec("INSERT INTO workspaces(id,name,owner_id) VALUES(1,'First',1),(2,'Second',4)");
  db.exec("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES (1,1,'fixture1@example.invalid','owner','active'),(1,2,'fixture2@example.invalid','editor','active'),(1,3,'fixture3@example.invalid','viewer','active'),(2,4,'fixture4@example.invalid','owner','active')");
  function add(id, ws, { provider = 'facebook', platform = 'Facebook Page', page = PAGE, token = TOKEN, scopes = SCOPES,
    status = 'connected', disabled = 0, expiry = null, owner = ws === 1 ? 1 : 4 } = {}) {
    db.prepare('INSERT INTO social_connections(id,workspace_id,connected_by,provider,platform,handle,external_account_id,access_token_enc,scopes,status,disabled,token_expires_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(id, ws, owner, provider, platform, 'Fixture connection ' + id, page, encryptToken(token, key), scopes, status, disabled, expiry);
  }
  add(1, 1);
  add(2, 1, { page: OTHER_PAGE, token: OTHER_TOKEN });
  add(3, 2);
  add(4, 1, { provider: 'instagram', platform: 'Instagram' });
  add(5, 1, { provider: 'instagram-standalone', platform: 'Instagram' });
  add(6, 1, { provider: 'bulkpublish' });
  add(7, 1, { scopes: 'pages_read_engagement' });
  add(8, 1, { disabled: 1 });
  add(9, 1, { expiry: '2000-01-01T00:00:00Z' });
  add(10, 1, { status: 'pending' });
  add(11, 1, { owner: 3 });
  add(12, 1, { token: null });
  const app = createApp(db, {
    jwtSecret, encryptionKey: key.toString('hex'),
    metaInboxFetch: async (url, init) => {
      const parsed = new URL(url);
      assert.equal(parsed.origin, 'https://graph.facebook.com');
      assert.equal(init.method, 'GET');
      assert.equal(init.redirect, 'error');
      assert.ok(!parsed.searchParams.has('access_token'));
      calls.push({ path: parsed.pathname, params: Object.fromEntries(parsed.searchParams), auth: init.headers.Authorization });
      return dispatch(parsed, init, db);
    },
  });
  const server = await new Promise(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  t.after(async () => { await new Promise(resolve => server.close(resolve)); db.close(); });
  const request = async (url, { user = 1, method = 'GET', headers = {} } = {}) => {
    const response = await fetch('http://127.0.0.1:' + server.address().port + url, {
      method, headers: { ...(user ? { Authorization: 'Bearer ' + signToken({ sub: user }, jwtSecret) } : {}), ...headers },
    });
    const text = await response.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* preflight or method not found */ }
    return { status: response.status, headers: response.headers, json, text };
  };
  return { request, db, calls };
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('Meta inbox reports the exact eligible and unsupported workspace accounts without fetching', async (t) => {
  const { request, calls } = await fixture(t, () => { throw new Error('No provider call allowed'); });
  const preflight = await request(THREADS + '/v1.fixture/messages', {
    method: 'OPTIONS', user: 0, headers: {
      Origin: ORIGIN, 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization',
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal((await request(ACCOUNTS, { user: 0 })).status, 401);
  assert.equal((await request(ACCOUNTS, { user: 3 })).status, 403);
  assert.equal((await request(ACCOUNTS, { user: 4 })).status, 403);
  assert.equal((await request(ACCOUNTS + '?connection_id=1')).status, 400);
  const accounts = await request(ACCOUNTS, { user: 2 });
  assert.equal(accounts.status, 200);
  assert.match(accounts.headers.get('cache-control'), /private, no-store/);
  assert.equal(accounts.json.workspace_id, 1);
  assert.deepEqual(accounts.json.accounts.filter(a => a.state === 'ready').map(a => a.connection_id), [1, 2]);
  assert.equal(accounts.json.accounts.some(a => a.connection_id === 3), false);
  assert.match(accounts.json.accounts.find(a => a.connection_id === 5).reason, /Instagram Login/);
  assert.match(accounts.json.accounts.find(a => a.connection_id === 6).reason, /Publishing-only/);
  assert.match(accounts.json.accounts.find(a => a.connection_id === 7).reason, /permissions/);
  assert.match(accounts.json.accounts.find(a => a.connection_id === 9).reason, /expired/);
  assert.ok(!accounts.text.includes(TOKEN) && !accounts.text.includes(PAGE));
  for (const id of [4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const notReady = await request(ACCOUNTS + '/' + id + '/conversations');
    assert.equal(notReady.status, 409);
    assert.equal(notReady.json.code, 'META_SETUP_REQUIRED');
  }
  assert.equal((await request(ACCOUNTS + '/3/conversations')).status, 404);
  assert.equal((await request(THREADS, { method: 'POST' })).status, 405);
  assert.deepEqual(calls, []);
});

test('Messenger inbox verifies Page identity and reads bounded pages and thread data from fixed endpoints', async (t) => {
  const { request, calls } = await fixture(t, (url) => {
    if (url.pathname.endsWith('/me')) return json({ id: PAGE, name: 'Omit this field' });
    if (url.pathname.endsWith('/conversations')) {
      const id = url.searchParams.get('after') ? 'conv_older' : 'conv_current';
      return json({
        data: [{ id, updated_time: '2026-12-17T15:43:43+0000', participants: { data: [
          { id: PAGE, name: 'Own Page' }, { id: '4411223300', name: 'Synthetic Reader', email: 'private@example.invalid' },
        ] } }],
        paging: url.searchParams.get('after') ? {} : { next: 'https://attacker.invalid/path?access_token=' + TOKEN, cursors: { after: 'opaque_conversations_cursor' } },
      });
    }
    if (url.pathname.endsWith('/messages')) {
      const data = url.searchParams.has('after') ? [{ id: 'm_older', message: 'Older text' }] : [
        { id: 'm_in', message: 'New message', created_time: '2026-12-17T15:43:43+0000',
          from: { id: '4411223300', name: 'Synthetic Reader', email: 'private@example.invalid' },
          attachments: { data: [{ url: 'https://private.invalid/media' }] } },
        { id: 'm_out', message: 'Synthetic response ' + TOKEN, from: { id: PAGE, name: 'Own Page' } },
      ];
      return json({
        data, paging: url.searchParams.has('after') ? {} : {
          next: 'https://attacker.invalid/messages', cursors: { after: 'opaque_messages_cursor' },
        },
      });
    }
    throw new Error('Unexpected path');
  });
  const first = await request(THREADS + '?limit=2');
  assert.equal(first.status, 200, first.text);
  assert.deepEqual(calls, [
    { path: '/v21.0/me', params: { fields: 'id' }, auth: 'Bearer ' + TOKEN },
    { path: '/v21.0/' + PAGE + '/conversations', params: { platform: 'MESSENGER', fields: 'id,updated_time,participants{id,name}', limit: '2' }, auth: 'Bearer ' + TOKEN },
  ]);
  const [firstThread] = first.json.conversations;
  assert.equal(firstThread.id, 'conv_current');
  assert.equal(firstThread.label, 'Synthetic Reader');
  assert.equal(firstThread.updated_at, '2026-12-17T15:43:43.000Z');
  assert.ok(firstThread.thread_ref && first.json.next_cursor);
  assert.ok(!/private@example|opaque_conversations|access_token|attacker\.invalid/.test(first.text));
  const more = await request(THREADS + '?cursor=' + encodeURIComponent(first.json.next_cursor));
  assert.equal(more.json.conversations[0].id, 'conv_older');
  assert.equal(more.json.next_cursor, null);
  assert.equal(calls.at(-1).params.after, 'opaque_conversations_cursor');
  const threadPath = THREADS + '/' + encodeURIComponent(firstThread.thread_ref) + '/messages';
  const thread = await request(threadPath + '?limit=2');
  assert.equal(thread.status, 200, thread.text);
  assert.equal(thread.json.conversation_id, 'conv_current');
  assert.deepEqual(calls.at(-1), {
    path: '/v21.0/conv_current/messages', params: { fields: 'id,message,created_time,from{id,name}', limit: '2' }, auth: 'Bearer ' + TOKEN,
  });
  assert.deepEqual(thread.json.messages.map(m => [m.id, m.direction, m.text]), [
    ['m_in', 'incoming', 'New message'], ['m_out', 'outgoing', 'Synthetic response [redacted]'],
  ]);
  assert.ok(thread.json.next_cursor && !/private\.invalid|private@example|opaque_messages|page-token/.test(thread.text));
  const older = await request(threadPath + '?cursor=' + encodeURIComponent(thread.json.next_cursor));
  assert.equal(older.json.messages[0].id, 'm_older');
  assert.equal(older.json.next_cursor, null);
  const beforeInvalid = calls.length;
  assert.equal((await request(THREADS + '/conv_current/messages')).status, 400);
  assert.equal((await request(threadPath, { user: 2 })).status, 400);
  assert.equal((await request(threadPath.replace('/accounts/1/', '/accounts/2/'))).status, 400);
  assert.equal((await request(THREADS + '?cursor=' + encodeURIComponent(thread.json.next_cursor))).status, 400);
  assert.equal((await request(THREADS + '/' + more.json.conversations[0].thread_ref + '/messages?cursor=' + thread.json.next_cursor)).status, 400);
  assert.equal((await request(THREADS + '?limit=26')).status, 400);
  assert.equal((await request(THREADS + '?limit=1&limit=2')).status, 400);
  assert.equal(calls.length, beforeInvalid, 'Untrusted references must not fetch');
});

test('Meta inbox drops wrong Page identity, stale grants, revoked editors and provider errors without leaking data', async (t) => {
  let resultType = 'user-token';
  const { request, calls, db } = await fixture(t, (url, _init, fixtureDb) => {
    if (url.pathname.endsWith('/me')) {
      if (resultType === 'wrong-scope') return json({ error: { code: 190, message: TOKEN } }, 401);
      if (resultType === 'user-token') return json({ id: '123456789999' });
      if (resultType === 'disable-on-identity') fixtureDb.exec('UPDATE social_connections SET disabled=1 WHERE id=1');
      return json({ id: PAGE });
    }
    if (resultType === 'revoke-on-conversation') fixtureDb.exec("DELETE FROM workspace_members WHERE workspace_id=1 AND user_id=2");
    if (resultType === 'session-ended') fixtureDb.exec("UPDATE users SET token_version=token_version+1 WHERE id=1");
    if (resultType === 'oversized') return json({ data: [{ id: 'conv_current', junk: 'x'.repeat(300000) }] });
    return json({ data: [{ id: 'conv_current', participants: { data: [{ id: '1234567', name: 'Private fixture' }] } }] });
  });
  assert.equal((await request(THREADS)).status, 409);
  assert.equal(calls.length, 1, 'No private endpoint after a wrong Page verification');
  resultType = 'wrong-scope';
  const missing = await request(THREADS);
  assert.equal(missing.status, 409);
  assert.equal(missing.json.code, 'META_SETUP_REQUIRED');
  assert.ok(!missing.text.includes(TOKEN));
  resultType = 'disable-on-identity';
  const disabled = await request(THREADS);
  assert.equal(disabled.status, 409);
  assert.equal(disabled.json.code, 'META_CONNECTION_CHANGED');
  assert.equal(calls.length, 3, 'No private endpoint after a disabled connection');
  db.exec('UPDATE social_connections SET disabled=0 WHERE id=1');
  resultType = 'oversized';
  assert.equal((await request(THREADS)).json.code, 'META_RESPONSE_TOO_LARGE');
  resultType = 'revoke-on-conversation';
  const revoked = await request(THREADS, { user: 2 });
  assert.equal(revoked.status, 403);
  assert.equal(revoked.json.code, 'META_ACCESS_CHANGED');
  assert.ok(!revoked.text.includes('Private fixture'));
  assert.equal((await request(THREADS, { user: 2 })).status, 403);
  resultType = 'session-ended';
  const ended = await request(THREADS);
  assert.equal(ended.status, 403);
  assert.equal(ended.json.code, 'META_ACCESS_CHANGED');
  assert.ok(!ended.text.includes('Private fixture'));
});
