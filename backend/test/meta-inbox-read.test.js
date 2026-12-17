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
const IG_ACCOUNT = '17841412345678901';
const IG_APP_ID = '12345678888888888';
const IG_TOKEN = 'synthetic-instagram-login-token';
const IG_SCOPES = 'instagram_business_basic instagram_business_manage_messages';
const ORIGIN = 'https://fixture.example.invalid';
process.env.CORS_ORIGINS = ORIGIN;
const ACCOUNTS = '/api/workspaces/1/meta-inbox/accounts';
const THREADS = ACCOUNTS + '/1/conversations';

async function fixture(t, dispatch, options = {}) {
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
  add(13, 1, { provider: 'instagram-standalone', platform: 'Instagram', page: IG_ACCOUNT, token: IG_TOKEN, scopes: IG_SCOPES, expiry: '2030-12-17T15:43:43Z' });
  const app = createApp(db, {
    jwtSecret, encryptionKey: key.toString('hex'), metaInboxReplyJournalKey: crypto.randomBytes(32).toString('hex'), ...options,
    metaInboxFetch: async (url, init) => {
      const parsed = new URL(url);
      assert.equal(parsed.origin, init.headers.Authorization === 'Bearer ' + IG_TOKEN
        ? 'https://graph.instagram.com' : 'https://graph.facebook.com');
      if (!options.enableMetaInboxReplies) assert.equal(init.method, 'GET');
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
  const request = async (url, { user = 1, method = 'GET', headers = {}, body } = {}) => {
    const response = await fetch('http://127.0.0.1:' + server.address().port + url, {
      method, ...(body === undefined ? {} : { body: JSON.stringify(body) }), headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(user ? { Authorization: 'Bearer ' + signToken({ sub: user }, jwtSecret) } : {}), ...headers },
    });
    const text = await response.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* preflight or method not found */ }
    return { status: response.status, headers: response.headers, json, text };
  };
  return { request, db, calls, add };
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
  assert.deepEqual(accounts.json.accounts.filter(a => a.state === 'ready').map(a => a.connection_id), [1, 2, 13]);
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


test('native Instagram inbox keeps exact professional account, never reads older than the recent 20 and never borrows Facebook Graph', async (t) => {
  const conversations = ACCOUNTS + '/13/conversations';
  const latest = new Date('2026-12-17T15:43:43Z');
  const recent = Array.from({ length: 23 }, (_, i) => ({
    id: 'ig_message_' + i, created_time: new Date(latest.getTime() - 1000 * i).toISOString(),
  }));
  let wrongProfessional = false;
  const { request, calls } = await fixture(t, (url) => {
    assert.equal(url.origin, 'https://graph.instagram.com');
    if (url.pathname.endsWith('/me')) {
      return json({ data: [{
        id: IG_APP_ID, user_id: wrongProfessional ? '17841499999999999' : IG_ACCOUNT, username: 'fixture_ig',
      }] });
    }
    if (url.pathname.endsWith('/conversations')) return json({
      data: [{ id: 'ig_thread', updated_time: latest.toISOString() }],
      paging: url.searchParams.has('after') ? {} : { cursors: { after: 'opaque_instagram' }, next: 'https://external.invalid/with?access_token=' + IG_TOKEN },
    });
    if (url.pathname.endsWith('/ig_thread')) return json({
      id: 'ig_thread', messages: { data: [...recent].reverse(), paging: { next: 'https://external.invalid/older' } },
    });
    const id = url.pathname.split('/').at(-1);
    const messageIndex = Number(id.replace('ig_message_', ''));
    assert.ok(messageIndex >= 0 && messageIndex < 20, 'Older Instagram message detail was requested');
    assert.equal(url.searchParams.get('fields'), 'id,created_time,from,to,message');
    return json({
      id, created_time: recent[messageIndex].created_time, message: 'Synthetic item ' + messageIndex,
      from: messageIndex === 0 ? { id: IG_ACCOUNT, username: 'fixture_ig' } : { id: '9933221100', username: 'fixture_sender' },
      attachments: { data: [{ url: 'https://private.invalid/' + IG_TOKEN }] },
    });
  });
  const accounts = await request(ACCOUNTS);
  const native = accounts.json.accounts.find(row => row.connection_id === 13);
  assert.equal(native.mode, 'instagram_login');
  assert.equal(native.history_limit, 20);
  assert.equal(accounts.json.accounts.find(row => row.connection_id === 4).state, 'setup_required');

  wrongProfessional = true;
  const denied = await request(conversations);
  assert.equal(denied.status, 409);
  assert.equal(calls.length, 1, 'Wrong professional identity must not access conversations');
  wrongProfessional = false;

  const list = await request(conversations);
  assert.equal(list.status, 200, list.text);
  assert.equal(list.json.mode, 'instagram_login');
  assert.equal(list.json.history_limit, 20);
  assert.equal(list.json.conversations[0].id, 'ig_thread');
  assert.match(list.json.conversations[0].label, /Instagram conversation/);
  assert.ok(!list.text.includes('external.invalid') && !list.text.includes(IG_TOKEN));
  assert.deepEqual(calls.at(-1).params, { platform: 'instagram', fields: 'id,updated_time', limit: '20' });
  assert.equal((await request(conversations + '?cursor=' + list.json.next_cursor)).status, 200);
  assert.equal(calls.at(-1).params.after, 'opaque_instagram');

  const path = conversations + '/' + list.json.conversations[0].thread_ref + '/messages';
  assert.equal((await request(path.replace('/accounts/13/', '/accounts/1/'))).status, 400);
  assert.equal((await request(path + '?cursor=' + list.json.next_cursor)).status, 400);
  const count = calls.length;
  const thread = await request(path + '?limit=25');
  assert.equal(thread.status, 200, thread.text);
  assert.equal(thread.json.history_limit, 20);
  assert.equal(thread.json.message_limit, 20);
  assert.equal(thread.json.next_cursor, null);
  assert.deepEqual(calls[count + 1].params, { fields: 'messages' });
  assert.equal(calls.slice(count).length, 22); // identity, reference list, 20 vetted message IDs
  assert.deepEqual(thread.json.messages.map(row => row.id), recent.slice(0, 20).map(row => row.id));
  assert.deepEqual(thread.json.messages.slice(0, 2).map(({ direction, sender_label }) => [direction, sender_label]),
    [['outgoing', 'fixture_ig'], ['incoming', 'fixture_sender']]);
  assert.ok(!/private\.invalid|external\.invalid/.test(thread.text) && !thread.text.includes(IG_TOKEN));
});

test('native Instagram message results must match the exact signed thread and selected detail IDs', async (t) => {
  let mode = 'wrong-thread';
  const { request, calls } = await fixture(t, (url, _init, db) => {
    if (url.pathname.endsWith('/me')) return json({ id: IG_APP_ID, user_id: IG_ACCOUNT, username: 'fixture_ig' });
    if (url.pathname.endsWith('/conversations')) return json({ data: [{ id: 'ig_expected_thread' }] });
    if (url.pathname.endsWith('/ig_expected_thread')) {
      return json({ id: mode === 'wrong-thread' ? 'another_thread' : 'ig_expected_thread',
        messages: { data: [{ id: 'ig_expected_msg', created_time: '2026-12-17T15:43:43+0000' }] } });
    }
    if (mode === 'oversized-detail') return json({ id: 'ig_expected_msg', message: 'x'.repeat(40000) });
    if (mode === 'revoked-during-read') db.exec('UPDATE social_connections SET disabled=1 WHERE id=13');
    return json({ id: mode === 'wrong-detail' ? 'another_message' : 'ig_expected_msg', message: 'untrusted private text' });
  });
  const list = await request(ACCOUNTS + '/13/conversations');
  const path = ACCOUNTS + '/13/conversations/' + list.json.conversations[0].thread_ref + '/messages';
  const before = calls.length;
  const wrongThread = await request(path);
  assert.equal(wrongThread.status, 502);
  assert.equal(calls.length, before + 2, 'No message fetch from a different conversation');
  mode = 'wrong-detail';
  const wrongDetail = await request(path);
  assert.equal(wrongDetail.status, 502);
  assert.ok(!wrongDetail.text.includes('untrusted private text'));
  mode = 'oversized-detail';
  assert.equal((await request(path)).json.code, 'META_RESPONSE_TOO_LARGE');
  mode = 'revoked-during-read';
  const stale = await request(path);
  assert.equal(stale.status, 409);
  assert.equal(stale.json.code, 'META_CONNECTION_CHANGED');
  assert.ok(!stale.text.includes('untrusted private text'));
});

const REPLY_AT = '2026-12-17T14:00:00Z';
const RECIPIENT = '4411223300';
const REPLY = { text: 'This is a fictional test.', request_id: 'fictional-editor-request-01' };
const replyPost = (body = REPLY, options = {}) => ({ method: 'POST', body, ...options });

function replyProvider(state) {
  return async (url, init, db) => {
    if (url.pathname.endsWith('/me')) return json({ id: state.pageMismatch ? OTHER_PAGE : PAGE });
    if (url.pathname.endsWith('/conversations')) {
      return json({ data: [{ id: 'conv-reply', participants: { data: [{ id: PAGE }, { id: RECIPIENT }] } }] });
    }
    if (init.method === 'POST') {
      state.sends++;
      assert.equal(url.pathname, '/v21.0/' + PAGE + '/messages');
      assert.equal(init.headers.Authorization, 'Bearer ' + TOKEN);
      assert.deepEqual(JSON.parse(init.body), {
        recipient: { id: RECIPIENT }, messaging_type: 'RESPONSE', message: { text: REPLY.text },
      });
      if (state.beforeReceipt) await state.beforeReceipt(db);
      if (state.timeout) throw new Error('synthetic timeout after handoff');
      return json({ recipient_id: state.badReceipt ? OTHER_PAGE : RECIPIENT, message_id: 'mid.$synthetic-accepted-id' });
    }
    if (url.pathname.endsWith('/conv-reply/messages')) return json({ data: [
      { id: 'm-out', created_time: '2026-12-17T13:59:00Z', from: { id: PAGE } },
      { id: 'm-third', created_time: '2026-12-17T13:59:00Z', from: { id: OTHER_PAGE } },
      { id: 'mid.$m-in', created_time: state.inbound || '2026-12-17T13:00:00Z', from: { id: RECIPIENT } },
    ] });
    if (url.pathname.endsWith('/conv-reply')) return json({
      id: 'conv-reply', ...(state.notOwner ? { is_owner: false } : {}),
      participants: { data: [{ id: PAGE }, { id: state.badRecipient ? PAGE : RECIPIENT }] },
    });
    throw new Error('Unexpected synthetic provider route: ' + url.pathname);
  };
}

async function endpoint(request, user = 1) {
  const result = await request(THREADS, { user });
  assert.equal(result.status, 200);
  return THREADS + '/' + result.json.conversations[0].thread_ref + '/reply';
}

test('Facebook reply is absent by default and validates exact route, workspace, role and content when enabled', async (t) => {
  const off = { sends: 0 };
  const { request } = await fixture(t, replyProvider(off));
  const absent = await request(await endpoint(request), replyPost());
  assert.ok([404, 405].includes(absent.status));
  assert.equal(off.sends, 0);

  const on = { sends: 0 };
  const live = await fixture(t, replyProvider(on), { enableMetaInboxReplies: true, now: () => REPLY_AT });
  const url = await endpoint(live.request);
  assert.equal((await live.request(url, { method: 'OPTIONS', user: 0, headers: { Origin: ORIGIN,
    'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } })).status, 204);
  assert.equal((await live.request(url, replyPost(REPLY, { user: 0 }))).status, 401);
  assert.equal((await live.request(url, replyPost(REPLY, { user: 3 }))).status, 403);
  assert.equal((await live.request(url, replyPost(REPLY, { user: 4 }))).status, 403);
  assert.equal((await live.request(url, replyPost(REPLY, { user: 2 }))).json.code, 'META_REFERENCE_STALE');
  assert.equal((await live.request(url.replace('/accounts/1/', '/accounts/2/'), replyPost())).json.code, 'META_REFERENCE_STALE');
  assert.equal((await live.request(url, replyPost({ ...REPLY, recipient: RECIPIENT }))).status, 400);
  assert.equal((await live.request(url, replyPost({ ...REPLY, text: 'x'.repeat(2001) }))).status, 400);
  assert.equal(on.sends, 0);
  const editorUrl = await endpoint(live.request, 2);
  const accepted = await live.request(editorUrl, replyPost(REPLY, { user: 2 }));
  assert.equal(accepted.status, 200);
  assert.equal(accepted.json.state, 'accepted');
  assert.equal(accepted.json.delivered, null);
  assert.ok(!accepted.text.includes(RECIPIENT) && !accepted.text.includes(TOKEN));
  assert.equal((await live.request(editorUrl, replyPost(REPLY, { user: 2 }))).json.attempt_id, accepted.json.attempt_id);
  assert.equal((await live.request(editorUrl, replyPost({ ...REPLY, text: 'Different' }, { user: 2 }))).json.code, 'META_REPLY_KEY_REUSED');
  assert.equal(on.sends, 1);
});

test('Messenger reply needs exact verified identity and a genuine inbound message inside 24 hours', async (t) => {
  const state = { sends: 0 };
  const { request } = await fixture(t, replyProvider(state), { enableMetaInboxReplies: true, now: () => REPLY_AT });
  const url = await endpoint(request);
  state.pageMismatch = true;
  assert.equal((await request(url, replyPost())).json.code, 'META_SETUP_REQUIRED');
  state.pageMismatch = false;
  state.notOwner = true;
  assert.equal((await request(url, replyPost())).json.code, 'META_REPLY_THREAD');
  state.notOwner = false;
  state.badRecipient = true;
  assert.equal((await request(url, replyPost())).json.code, 'META_REPLY_THREAD');
  state.badRecipient = false;
  for (const inbound of ['2026-12-16T14:00:00Z', '2026-12-16T13:59:59Z', '2026-12-17T14:00:01Z', 'invalid']) {
    state.inbound = inbound;
    assert.equal((await request(url, replyPost())).json.code, 'META_REPLY_WINDOW');
  }
  assert.equal(state.sends, 0);
  state.inbound = '2026-12-16T14:00:00.001Z';
  assert.equal((await request(url, replyPost())).json.state, 'accepted');
  assert.equal(state.sends, 1);
});

for (const failure of ['timeout', 'badReceipt']) {
  test('Messenger reply holds ' + failure + ' across identical requests from two operators', async (t) => {
    const state = { sends: 0, [failure]: true };
    let entered, release;
    const started = new Promise(resolve => { entered = resolve; });
    state.beforeReceipt = () => new Promise(resolve => { release = resolve; entered(); });
    const { request } = await fixture(t, replyProvider(state), { enableMetaInboxReplies: true, now: () => REPLY_AT });
    const url = await endpoint(request);
    const editorUrl = await endpoint(request, 2);
    const pending = request(url, replyPost());
    await started;
    try {
      const second = await request(editorUrl, replyPost({ ...REPLY, request_id: 'second-fixture-request' }, { user: 2 }));
      assert.equal(second.json.code, 'META_REPLY_HELD');
    } finally { release(); }
    const uncertain = await pending;
    assert.equal(uncertain.status, 202);
    assert.equal(uncertain.json.state, 'unconfirmed');
    assert.equal((await request(url, replyPost())).json.attempt_id, uncertain.json.attempt_id);
    assert.equal(state.sends, 1);
  });
}

test('Messenger reply retains the receipt but does not disclose it after membership revocation', async (t) => {
  const state = { sends: 0, beforeReceipt: db => db.prepare("DELETE FROM workspace_members WHERE workspace_id=1 AND user_id=2").run() };
  const { request, db } = await fixture(t, replyProvider(state), { enableMetaInboxReplies: true, now: () => REPLY_AT });
  const url = await endpoint(request, 2);
  const result = await request(url, replyPost(REPLY, { user: 2 }));
  assert.equal(result.status, 403);
  assert.equal(result.json.attempt_id, undefined);
  assert.equal(db.prepare('SELECT state FROM meta_inbox_reply_attempts').get().state, 'accepted');
  assert.equal(state.sends, 1);
});

test('Facebook-linked Instagram checks both identities, four grants and exact participants, never borrows Messenger or sends', async t => {
  const connectedToken = 'synthetic-linked-instagram-page-only';
  const linkedAccount = '178414101010101';
  const linkedPage = '5550002221';
  const listPath = ACCOUNTS + '/4/conversations';
  const contact = '9990023334';
  const stableMeta = JSON.stringify({meta_page_id:linkedPage,meta_page_messaging:true});
  const permission = 'instagram_basic instagram_manage_messages pages_manage_metadata';
  const completeGrants = permission + ' pages_messaging';
  const recent = Array.from({length:23},(_,index)=>({
    id:'mid.$linked_'+index,created_time:new Date(Date.parse('2026-12-17T10:00:00Z')-index*1000).toISOString(),
  }));
  let mode='normal';
  const participants={data:[{id:linkedAccount,username:'linked_professional'},{id:contact,username:'linked_contact'}]};
  const {request,db,calls,add}=await fixture(t,(url,init,database)=>{
    assert.equal(init.method,'GET');
    assert.equal(init.headers.Authorization,'Bearer '+connectedToken);
    assert.match(url.pathname,/^\/v27\.0\//);
    if (url.pathname.endsWith('/me')) {
      assert.equal(url.searchParams.get('fields'),'id,instagram_business_account{id}');
      if (mode==='denied') return json({error:{code:200,message:'Account-only permission details'}},403);
      return json({id:mode==='wrong-page'?OTHER_PAGE:linkedPage,
        instagram_business_account:{id:mode==='wrong-account'?IG_ACCOUNT:linkedAccount}});
    }
    if (url.pathname.endsWith('/conversations')) {
      assert.equal(url.pathname,'/v27.0/'+linkedPage+'/conversations');
      assert.equal(url.searchParams.get('platform'),'INSTAGRAM');
      assert.equal(url.searchParams.get('fields'),'id,updated_time,participants{id,username}');
      return json({data:[{id:'linked_conv',
        participants:mode==='wrong-list'?{data:[{id:PAGE},{id:contact}]}:participants}],paging:{
        next:'https://private.example.invalid/raw-page',cursors:{after:'ig-list-opaque'},
      }});
    }
    if (url.pathname.endsWith('/linked_conv')) {
      assert.equal(url.searchParams.get('fields'),'id,participants{id},messages{id,created_time}');
      return json({id:'linked_conv',participants:mode==='wrong-thread'?{data:[{id:IG_ACCOUNT},{id:contact}]}:participants,
        messages:{ data:[...recent].reverse(),paging:{next:'https://private.example.invalid/raw-history'} }});
    }
    const id=decodeURIComponent(url.pathname.split('/').at(-1));
    const index=recent.findIndex(row=>row.id===id);
    assert.ok(index>=0&&index<20,'Never open old details or unverified IDs');
    const from=index===0?participants.data[0]:participants.data[1];
    if(mode==='binding-mutates') database.prepare("UPDATE social_connections SET extra_settings=? WHERE id=4")
      .run(JSON.stringify({meta_page_id:OTHER_PAGE,meta_page_messaging:true}));
    return json({id,created_time:recent[index].created_time,message:'Linked message '+index,
      from,to:{data:[mode==='wrong-recipient'?{id:PAGE}:index===0?participants.data[1]:participants.data[0]]},
      attachments:{data:[{url:'https://private.example.invalid/media'}]}});
  }, {enableMetaInboxReplies:true,enableInstagramOwnedComments:true});
  db.exec('DELETE FROM social_connections WHERE id=4');
  add(4,1,{provider:'instagram',platform:'Instagram',page:linkedAccount,token:connectedToken,scopes:permission});
  db.prepare('UPDATE social_connections SET extra_settings=? WHERE id=4').run(stableMeta);
  const accounts=await request(ACCOUNTS);
  const linked=accounts.json.accounts.find(row=>row.connection_id===4);
  assert.equal(linked.mode,'instagram_facebook_login');
  assert.equal(linked.state,'setup_required');
  assert.equal((await request(listPath)).json.code,'META_SETUP_REQUIRED');
  assert.equal(calls.length,0);
  db.prepare('UPDATE social_connections SET scopes=? WHERE id=4').run(completeGrants);
  assert.equal((await request(ACCOUNTS)).json.accounts.find(row=>row.connection_id===4).owned_media_comments,undefined);
  assert.equal((await request(ACCOUNTS+'/4/owned-media')).status,409);
  assert.equal((await request(listPath,{user:3})).status,403);
  assert.equal((await request(listPath,{user:4})).status,403);
  assert.equal(calls.length,0);

  for (const wrong of ['wrong-page','wrong-account','denied']) {
    mode=wrong;
    const before=calls.length;
    const rejected=await request(listPath);
    assert.equal(rejected.status,409,rejected.text);
    assert.equal(calls.length,before+1,'No conversation fetch after a wrong Page/IG subject');
    assert.doesNotMatch(rejected.text,/Account-only permission details|synthetic-linked/);
  }
  mode='wrong-list';
  assert.equal((await request(listPath)).json.code,'META_RESPONSE_INVALID');
  mode='normal';
  const list=await request(listPath,{user:2});
  assert.equal(list.status,200,list.text);
  assert.equal(list.json.mode,'instagram_facebook_login');
  assert.equal(list.json.conversations[0].label,'linked_contact');
  assert.doesNotMatch(list.text,/raw-page|private.example.invalid/);
  const ref=list.json.conversations[0].thread_ref;
  const path=listPath+'/'+ref+'/messages';
  assert.equal((await request(path,{user:1})).status,400);
  assert.equal((await request(path.replace('/accounts/4/','/accounts/1/'),{user:2})).status,400);
  assert.equal((await request(path+'?cursor='+list.json.next_cursor,{user:2})).status,400);
  const beforeReply=calls.length;
  assert.equal((await request(path.replace('/messages','/reply'),replyPost(REPLY,{user:2}))).json.code,'META_REPLY_MODE');
  assert.equal(calls.length,beforeReply);

  mode='wrong-thread';
  assert.equal((await request(path,{user:2})).json.code,'META_RESPONSE_INVALID');
  mode='wrong-recipient';
  assert.equal((await request(path,{user:2})).json.code,'META_RESPONSE_INVALID');
  mode='normal';
  const before=calls.length;
  const thread=await request(path+'?limit=25',{user:2});
  assert.equal(thread.status,200,thread.text);
  assert.equal(thread.json.mode,'instagram_facebook_login');
  assert.equal(thread.json.message_limit,20);
  assert.equal(thread.json.next_cursor,null);
  assert.equal(thread.json.reply_available,undefined);
  assert.equal(calls.length,before+22);
  assert.deepEqual(thread.json.messages.map(row=>row.id),recent.slice(0,20).map(row=>row.id));
  assert.deepEqual(thread.json.messages.slice(0,2).map(row=>row.direction),['outgoing','incoming']);
  assert.doesNotMatch(thread.text,/private.example.invalid|synthetic-linked|raw-history/);
  mode='binding-mutates';
  assert.equal((await request(path+'?limit=1',{user:2})).json.code,'META_CONNECTION_CHANGED');
  const changed=calls.length;
  assert.equal((await request(path,{user:2})).json.code,'META_REFERENCE_STALE');
  assert.equal(calls.length,changed);
});

const IG_OWNED = ACCOUNTS + '/13/owned-media';
const IG_COMMENT_SCOPES = 'instagram_business_basic instagram_business_manage_comments';
const IG_MEDIA_A = '17918195224117751';
const IG_MEDIA_B = '17918195224117752';
const IG_MEDIA_OTHER = '17918195224117753';
const IG_COMMENT_A = '17870913679156811';
const IG_COMMENT_B = '17870913679156812';
const IG_TIME = '2026-12-17T13:00:00+0000';
const setCommentsGrant = (db) => db.prepare('UPDATE social_connections SET scopes=? WHERE id=13').run(IG_COMMENT_SCOPES);
const postComments = (ref) => IG_OWNED + '/' + ref + '/comments';

function ownedMediaFixture(state = {}) {
  const row = (id, data = {}) => ({
    id, owner: { id: IG_ACCOUNT }, caption: 'Fixture post', media_type: 'IMAGE', timestamp: IG_TIME, ...data,
  });
  return (url, init, db) => {
    assert.equal(url.origin, 'https://graph.instagram.com');
    assert.equal(init.method, 'GET');
    assert.equal(init.headers.Authorization, 'Bearer ' + IG_TOKEN);
    assert.equal(init.headers.Accept, 'application/json');
    assert.equal(init.redirect, 'error');
    assert.equal(url.searchParams.has('access_token'), false);
    const after = url.searchParams.get('after');
    const path = url.pathname.replace(/^\/v27\.0\//, '');
    if (path === 'me') {
      assert.equal(url.searchParams.get('fields'), 'id,user_id');
      return json(state.identity || { data: [{ id: IG_APP_ID, user_id: IG_ACCOUNT }] });
    }
    if (path === IG_ACCOUNT + '/media') {
      assert.equal(url.searchParams.get('fields'), 'id,owner{id},caption,media_type,timestamp,permalink');
      return json(state.media?.(after, db) || {
        data: after ? [row(IG_MEDIA_A, { caption: 'Repeated on next page' })] : [
          row(IG_MEDIA_A, { caption: 'My <strong>post</strong> ' + IG_TOKEN + '\u0000', permalink: 'https://www.instagram.com/p/FixtureA/' }),
          row(IG_MEDIA_B, { caption: null, media_type: 'VIDEO', permalink: 'https://www.instagram.com/reel/FixtureB/?secret=some-text' }),
          row(IG_MEDIA_OTHER, { owner: { id: IG_APP_ID }, caption: 'Unowned private-by-scope fixture' }),
        ],
        paging: { next: 'https://unused.invalid/path?key=' + IG_TOKEN, cursors: { after: 'fixture-media-next' } },
      });
    }
    if (path === IG_MEDIA_A || path === IG_MEDIA_B) {
      assert.equal(url.searchParams.get('fields'), 'id,owner{id}');
      return json(state.detail?.(path, db) || { id: path, owner: { id: IG_ACCOUNT } });
    }
    if ([IG_MEDIA_A + '/comments', IG_MEDIA_B + '/comments'].includes(path)) {
      assert.equal(url.searchParams.get('fields'), 'id,text,timestamp,from{username}');
      if (state.comments) return state.comments(after, db);
      return json({
        data: after ? [{ id: IG_COMMENT_B, text: 'Second', timestamp: IG_TIME }]
          : [{ id: IG_COMMENT_A, text: 'Hi <b>there</b> ' + IG_TOKEN + '\u202e', timestamp: IG_TIME,
            from: { id: '253373224422', username: 'actual_commenter' }, replies: { data: [{ text: 'not exposed' }] } }],
        paging: { next: 'https://unused.invalid/' + IG_TOKEN, cursors: { after: 'fixture-comments-next' } },
      });
    }
    assert.fail('unexpected synthetic request: ' + path);
  };
}

test('owned post comments remain disabled by default; native grants are separate from DMs', async (t) => {
  const off = await fixture(t, () => assert.fail('Feature-off never requests provider data'), { env: {} });
  setCommentsGrant(off.db);
  const offList = await off.request(ACCOUNTS);
  assert.equal(offList.json.accounts.find(a => a.connection_id === 13).owned_media_comments, undefined);
  assert.ok([404, 405].includes((await off.request(IG_OWNED)).status));
  assert.equal(off.calls.length, 0);

  const on = await fixture(t, () => assert.fail('These requests should not contact the provider'), { enableInstagramOwnedComments: true });
  const preflight = await on.request(IG_OWNED + '/v1.fixture/comments', {
    method: 'OPTIONS', user: 0,
    headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization' },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), ORIGIN);
  const account = async () => (await on.request(ACCOUNTS)).json.accounts.find(a => a.connection_id === 13);
  assert.equal((await account()).state, 'ready');
  assert.match((await account()).owned_media_comments.reason, /Manage Comments/);
  assert.equal((await on.request(IG_OWNED)).status, 409);
  setCommentsGrant(on.db);
  assert.deepEqual((await account()).owned_media_comments, { state: 'available' });
  assert.match((await account()).reason, /Manage Messages/);
  assert.equal((await on.request(ACCOUNTS + '/13/conversations')).status, 409);
  for (const id of [1, 4, 6]) {
    const nativeOnly = await on.request(ACCOUNTS + '/' + id + '/owned-media');
    assert.equal(nativeOnly.status, 409);
    assert.match(nativeOnly.json.error, /native Instagram Login/);
  }
  assert.equal((await on.request(IG_OWNED, { user: 0 })).status, 401);
  assert.equal((await on.request(IG_OWNED, { user: 3 })).status, 403);
  assert.equal((await on.request(IG_OWNED, { user: 4 })).status, 403);
  assert.equal((await on.request(IG_OWNED.replace('/workspaces/1/', '/workspaces/2/'), { user: 4 })).status, 404);
  on.db.exec("UPDATE social_connections SET disabled=1 WHERE id=13");
  assert.equal((await account()).owned_media_comments.state, 'setup_required');
  assert.equal((await on.request(IG_OWNED)).status, 409);
  on.db.exec("UPDATE social_connections SET disabled=0,token_expires_at='2000-01-01T00:00:00Z' WHERE id=13");
  assert.match((await account()).owned_media_comments.reason, /expired/);
  assert.equal((await on.request(IG_OWNED)).status, 409);
  assert.equal(on.calls.length, 0);
});

test('authorized editor reads exact owned posts and comments and uses scoped GET pagination', async (t) => {
  const { request, calls, db } = await fixture(t, ownedMediaFixture(), { enableInstagramOwnedComments: true });
  setCommentsGrant(db);
  const user = 2;
  const media = await request(IG_OWNED + '?limit=3', { user });
  assert.equal(media.status, 200);
  assert.equal(media.headers.get('cache-control'), 'private, no-store');
  assert.equal(media.json.unverified_media, 1);
  const [first, second] = media.json.media;
  assert.equal(first.label, 'My <strong>post</strong> [redacted]');
  assert.equal(first.permalink, 'https://www.instagram.com/p/FixtureA/');
  assert.equal(second.label, 'Video');
  assert.equal(second.permalink, undefined);
  assert.ok(!media.text.includes(IG_TOKEN) && !media.text.includes(IG_MEDIA_OTHER) && !media.text.includes(IG_ACCOUNT) && !media.text.includes('unused.invalid'));
  assert.ok(media.json.next_cursor);
  const page2 = await request(IG_OWNED + '?cursor=' + media.json.next_cursor, { user });
  assert.equal(page2.json.media[0].media_key, first.media_key);
  assert.notEqual(page2.json.media[0].media_ref, first.media_ref);
  assert.equal(page2.json.next_cursor, null);

  const comments = await request(postComments(first.media_ref) + '?limit=3', { user });
  assert.equal(comments.status, 200);
  assert.equal(comments.json.media_ref, first.media_ref);
  assert.equal(comments.json.workspace_id, 1);
  assert.equal(comments.json.connection_id, 13);
  assert.deepEqual(comments.json.comments, [{ id: IG_COMMENT_A, text: 'Hi <b>there</b> [redacted]',
    author_label: 'actual_commenter', created_at: '2026-12-17T13:00:00.000Z' }]);
  assert.ok(!comments.text.includes(IG_TOKEN) && !comments.text.includes('253373224422') && !comments.text.includes('unused.invalid'));
  assert.equal(calls.filter(entry => entry.path.endsWith('/comments')).length, 1, 'No automatic paging');
  const page = await request(postComments(first.media_ref) + '?cursor=' + comments.json.next_cursor, { user });
  assert.equal(page.json.comments[0].author_label, 'Instagram user');
  assert.equal(page.json.next_cursor, null);
  const count = calls.length;
  for (const path of [postComments(IG_MEDIA_A), postComments(first.media_ref) + '?cursor=' + media.json.next_cursor,
    postComments(second.media_ref) + '?cursor=' + comments.json.next_cursor, IG_OWNED + '?limit=26',
    IG_OWNED + '?limit=2&limit=3']) {
    assert.equal((await request(path, { user })).status, 400);
  }
  assert.equal((await request(postComments(first.media_ref), { user: 1 })).status, 400);
  assert.equal(calls.length, count, 'Mismatched references do not fetch from the provider');
  assert.deepEqual(calls.map(entry => entry.path), [
    '/v27.0/me', '/v27.0/' + IG_ACCOUNT + '/media',
    '/v27.0/me', '/v27.0/' + IG_ACCOUNT + '/media',
    '/v27.0/me', '/v27.0/' + IG_MEDIA_A, '/v27.0/' + IG_MEDIA_A + '/comments',
    '/v27.0/me', '/v27.0/' + IG_MEDIA_A, '/v27.0/' + IG_MEDIA_A + '/comments',
  ]);
});

test('native comment reads require professional user identity and media-owner evidence on each page', async (t) => {
  const state = {};
  const { request, calls, db } = await fixture(t, ownedMediaFixture(state), { enableInstagramOwnedComments: true });
  setCommentsGrant(db);
  const first = (await request(IG_OWNED)).json.media[0];
  state.identity = { id: IG_ACCOUNT, user_id: IG_APP_ID };
  assert.equal((await request(postComments(first.media_ref))).json.code, 'META_SETUP_REQUIRED');
  state.identity = null;
  for (const owned of [
    { id: IG_MEDIA_A, username: 'An Instagram profile' },
    { id: IG_MEDIA_A, owner: { id: IG_APP_ID } },
    { id: IG_MEDIA_B, owner: { id: IG_ACCOUNT } },
  ]) {
    state.detail = () => owned;
    assert.equal((await request(postComments(first.media_ref))).json.code, 'META_MEDIA_NOT_OWNED');
  }
  assert.equal(calls.filter(entry => entry.path.endsWith('/comments')).length, 0);
  db.prepare('UPDATE social_connections SET scopes=? WHERE id=13').run(IG_COMMENT_SCOPES + ' instagram_business_manage_messages');
  const count = calls.length;
  assert.equal((await request(postComments(first.media_ref))).json.code, 'META_REFERENCE_STALE');
  assert.equal(calls.length, count);
});

test('native owned comments report withheld media pages and provider failures honestly', async (t) => {
  const state = {};
  const { request, db } = await fixture(t, ownedMediaFixture(state), { enableInstagramOwnedComments: true });
  setCommentsGrant(db);
  const first = (await request(IG_OWNED)).json.media[0];
  state.media = () => ({ data: [{ id: IG_MEDIA_OTHER }],
    paging: { next: 'https://unused.invalid/', cursors: { after: 'ordinary-after' } } });
  const withheld = await request(IG_OWNED);
  assert.equal(withheld.status, 200);
  assert.deepEqual(withheld.json.media, []);
  assert.equal(withheld.json.unverified_media, 1);
  assert.ok(withheld.json.next_cursor, 'Can continue reading additional pages without pretending the current page is empty');
  state.comments = () => json({ error: { code: 190, message: 'Sensitive upstream ' + IG_TOKEN } }, 403);
  const denied = await request(postComments(first.media_ref));
  assert.equal(denied.status, 409);
  assert.match(denied.json.error, /Manage Comments/);
  assert.ok(!denied.text.includes(IG_TOKEN));
  state.comments = () => json({ data: [{ id: IG_COMMENT_A }, {}] });
  assert.equal((await request(postComments(first.media_ref))).json.code, 'META_RESPONSE_INVALID');
  state.comments = () => json({ data: [{ id: IG_COMMENT_A, text: 'x'.repeat(270000) }] });
  assert.equal((await request(postComments(first.media_ref))).json.code, 'META_RESPONSE_TOO_LARGE');
  state.comments = () => json({ data: [] });
  assert.deepEqual((await request(postComments(first.media_ref))).json.comments, []);
});

test('native owned comments drop a late result when the scoped editor loses access', async (t) => {
  const state = {};
  const { request, db } = await fixture(t, ownedMediaFixture(state), { enableInstagramOwnedComments: true });
  setCommentsGrant(db);
  const first = (await request(IG_OWNED, { user: 2 })).json.media[0];
  state.comments = (_, current) => {
    current.prepare("UPDATE workspace_members SET role='viewer' WHERE workspace_id=1 AND user_id=2").run();
    return json({ data: [{ id: IG_COMMENT_A, text: 'Not visible after a normal role change' }] });
  };
  const result = await request(postComments(first.media_ref), { user: 2 });
  assert.equal(result.status, 403);
  assert.equal(result.json.code, 'META_ACCESS_CHANGED');
  assert.ok(!result.text.includes('Not visible') && !result.text.includes(IG_COMMENT_A));
});
