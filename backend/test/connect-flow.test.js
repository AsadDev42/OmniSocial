'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { decryptToken, loadKey } = require('../src/crypto-box');
const { OAUTH_SETUP } = require('../src/connect-catalog');
const { startFakeProvider } = require('./fake-oauth-provider');

const FRONT = 'http://localhost:8218';
const PAGE = { Accept: 'text/html,application/xhtml+xml' };

async function setup(t, { env = {} } = {}) {
  const before = process.env.CORS_ORIGINS;
  process.env.CORS_ORIGINS = FRONT;
  const fake = await startFakeProvider();
  const db = openDb(':memory:');
  const keyHex = crypto.randomBytes(32).toString('hex');
  const clock = { ms: Date.now() };
  const logs = [];
  const real = { log: console.log, error: console.error, warn: console.warn };
  for (const k of Object.keys(real)) console[k] = (...a) => { logs.push(a.map(String).join(' ')); };
  const app = createApp(db, {
    jwtSecret: crypto.randomBytes(32).toString('hex'), encryptionKey: keyHex, env,
    fetchImpl: fake.fetchImpl, now: () => new Date(clock.ms),
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    Object.assign(console, real);
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
    await fake.close();
    db.close();
    if (before === undefined) delete process.env.CORS_ORIGINS; else process.env.CORS_ORIGINS = before;
  });
  const seen = [];
  const call = async (method, path, body, token, headers = {}) => {
    const res = await fetch(base + path, {
      method, redirect: 'manual',
      headers: { Origin: FRONT, ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { json = null; }
    seen.push(text, res.headers.get('location') || '');
    return { status: res.status, text, json, headers: res.headers };
  };
  let n = 0;
  const person = async () => {
    const r = await call('POST', '/api/auth/register', { email: `flow${++n}@example.invalid`, password: crypto.randomBytes(12).toString('hex') + 'Aa1', name: 'Flow' });
    assert.equal(r.status, 201, r.text);
    const ws = (await call('GET', '/api/workspaces', null, r.json.token)).json.workspaces[0].id;
    return { token: r.json.token, id: r.json.user.id, ws };
  };
  const join = (who, ws, role) => db.prepare("INSERT INTO workspace_members (workspace_id,user_id,email,role,status,accepted_at) VALUES (?,?,?,?,'active',datetime('now'))")
    .run(ws, who.id, `m${who.id}@example.invalid`, role);
  const addApp = (who, provider, ws = who.ws) => call('POST', '/api/oauth-apps/byok', { workspace_id: ws, provider, client_id: 'fake-client', client_secret: 'fake-client-secret-value' }, who.token);
  const start = (who, provider, more = {}) => call('POST', `/api/oauth/connect/${provider}/start`, { workspace_id: who.ws, return_url: FRONT + '/index.html#connect', ...more }, who.token);
  // The person's own browser follows the platform back to the server, then to the app.
  const land = async (address) => {
    const u = new URL(address);
    const r = await call('GET', u.pathname + u.search, null, null, PAGE);
    const to = r.headers.get('location');
    return { ...r, to: to ? new URL(to) : null, said: to ? new URLSearchParams(new URL(to).hash.replace('#connect?', '')) : null };
  };
  const connect = async (who, provider, account, more) => {
    const s = await start(who, provider, more);
    assert.equal(s.status, 200, s.text);
    return land(fake.approve(s.json.authorization_url, account));
  };
  const rows = (ws) => db.prepare('SELECT * FROM social_connections WHERE workspace_id=? ORDER BY id').all(ws);
  return { fake, db, key: loadKey(keyHex), clock, logs, seen, base, call, person, join, addApp, start, land, connect, rows };
}
const amy = { id: '101', username: 'amy', name: 'Amy' };
const ben = { id: '202', username: 'ben', name: 'Ben' };

test('a login on the platform comes back to the same page, saved, encrypted and never shown', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  assert.equal((await c.addApp(me, 'x')).status, 201);
  const back = await c.connect(me, 'x', amy);
  assert.equal(back.status, 302, back.text);
  assert.equal(back.to.origin + back.to.pathname, FRONT + '/index.html');
  assert.equal(back.to.search, '');
  assert.equal(back.said.get('connected'), 'x');
  const [row] = c.rows(me.ws);
  assert.equal(back.said.get('connection'), String(row.id));
  assert.deepEqual([row.platform, row.handle, row.external_account_id, row.status, row.provider], ['X (Twitter)', '@amy', '101', 'connected', 'x']);
  assert.match(decryptToken(row.access_token_enc, c.key), /^fake-access-/);
  assert.match(decryptToken(row.refresh_token_enc, c.key), /^fake-refresh-/);
  const list = await c.call('GET', '/api/connections?workspace_id=' + me.ws, null, me.token);
  assert.equal(list.json.connections[0].handle, '@amy');
  const everything = [...c.seen, ...c.logs].join('\n');
  for (const s of c.fake.issued.filter((v) => !v.startsWith('fake-code'))) assert.ok(!everything.includes(s), 'a token left the server');
  assert.ok(!everything.includes('fake-client-secret-value'));
  assert.ok(!JSON.stringify(row).includes('fake-access-'));
});

test('wrong, expired, used and refused approvals save nothing and return with a reason', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  await c.addApp(me, 'x');
  const wrong = await c.land(`${c.base}/api/oauth/connect/x/callback?code=abc&state=omni_st_made_up`);
  assert.equal(wrong.status, 400);
  assert.equal(wrong.to, null);
  assert.match(wrong.headers.get('content-type'), /text\/html/);
  assert.doesNotMatch(wrong.text, /[{}]|omni_st_|OAuth state/);
  assert.equal((await c.call('GET', '/api/oauth/connect/x/callback?code=abc&state=omni_st_made_up')).json.ok, false);

  const late = await c.start(me, 'x');
  c.clock.ms += 16 * 60 * 1000;
  const expired = await c.land(c.fake.approve(late.json.authorization_url, amy));
  assert.equal(expired.said.get('connect_error'), 'STATE_EXPIRED');
  assert.equal(expired.said.get('provider'), 'x');

  const s = await c.start(me, 'x');
  const refused = await c.land(c.fake.refuse(s.json.authorization_url));
  assert.equal(refused.said.get('connect_error'), 'OAUTH_ACCESS_DENIED');
  const s2 = await c.start(me, 'x');
  assert.equal((await c.land(c.fake.refuse(s2.json.authorization_url, 'invalid_scope'))).said.get('connect_error'), 'OAUTH_PROVIDER_REFUSED');

  const other = await c.start(me, 'x');
  const crossed = c.fake.approve(other.json.authorization_url, amy).replace('/connect/x/', '/connect/youtube/');
  assert.ok((await c.land(crossed)).said.get('connect_error'));

  const twice = await c.start(me, 'x');
  const address = c.fake.approve(twice.json.authorization_url, amy);
  assert.equal((await c.land(address)).said.get('connected'), 'x');
  assert.equal((await c.land(address)).said.get('connect_error'), 'STATE_REPLAYED');

  const bad = await c.start(me, 'x');
  c.fake.tokenError = 'client secret is wrong';
  assert.equal((await c.land(c.fake.approve(bad.json.authorization_url, ben))).said.get('connect_error'), 'TOKEN_EXCHANGE_FAILED');
  assert.equal(c.rows(me.ws).length, 1);
});

test('only the same app may be the place a person returns to', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  await c.addApp(me, 'x');
  for (const url of ['https://other.example.invalid/index.html#connect', FRONT + '/index.html?a=1#connect', FRONT + '/other#connect', 'javascript:alert(1)#connect']) {
    assert.equal((await c.start(me, 'x', { return_url: url })).status, 400, url);
  }
});

test('a second account of the same platform is added beside the first, also with the same name', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  await c.addApp(me, 'x');
  await c.addApp(me, 'linkedin');
  await c.connect(me, 'x', amy);
  await c.connect(me, 'x', ben);
  await c.connect(me, 'x', amy);
  await c.connect(me, 'linkedin', { id: 'aaaaaa111111', name: 'Sam Lee' });
  await c.connect(me, 'linkedin', { id: 'bbbbbb222222', name: 'Sam Lee' });
  await c.connect(me, 'linkedin', { id: 'bbbbbb222222', name: 'Sam Lee' });
  assert.deepEqual(c.rows(me.ws).map((r) => [r.platform, r.handle, r.external_account_id]), [
    ['X (Twitter)', '@amy', '101'], ['X (Twitter)', '@ben', '202'],
    ['LinkedIn Profile', 'Sam Lee', 'aaaaaa111111'], ['LinkedIn Profile', 'Sam Lee (222222)', 'bbbbbb222222'],
  ]);
});

test('an approval that names no account is not saved under an invented name', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  await c.addApp(me, 'threads');
  await c.addApp(me, 'youtube');
  c.fake.api = { '/graph.threads.net/v1.0/me': { error: 'down' }, '/youtube/v3/channels': { items: [] } };
  assert.equal((await c.connect(me, 'threads', amy)).said.get('connect_error'), 'ACCOUNT_NOT_IDENTIFIED');
  assert.equal((await c.connect(me, 'youtube', amy)).said.get('connect_error'), 'NO_ACCOUNTS_FOUND');
  assert.equal(c.rows(me.ws).length, 0);
});

test('an expired login is renewed, or asks to connect again, and only takes the same account', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  await c.addApp(me, 'x');
  await c.connect(me, 'x', amy);
  const id = c.rows(me.ws)[0].id;
  const expire = () => c.db.prepare("UPDATE social_connections SET token_expires_at='2020-01-01 00:00:00' WHERE id=?").run(id);
  expire();
  const first = c.rows(me.ws)[0].access_token_enc;
  const renewed = await c.call('POST', `/api/connections/${id}/refresh`, null, me.token);
  assert.equal(renewed.json.status, 'connected', renewed.text);
  assert.notEqual(c.rows(me.ws)[0].access_token_enc, first);

  expire();
  c.fake.tokenError = 'revoked';
  const failed = await c.call('POST', `/api/connections/${id}/refresh`, null, me.token);
  assert.equal(failed.json.status, 'reconnect_needed');
  assert.doesNotMatch(failed.text, /fake-|revoked/);
  c.fake.tokenError = null;

  const wrong = await c.connect(me, 'x', ben, { reconnect_connection_id: id });
  assert.equal(wrong.said.get('connect_error'), 'ACCOUNT_MISMATCH');
  assert.equal(c.rows(me.ws)[0].status, 'reconnect_needed');
  assert.equal(c.rows(me.ws)[0].handle, '@amy');
  assert.equal((await c.connect(me, 'x', amy, { reconnect_connection_id: id })).said.get('connection'), String(id));
  assert.deepEqual(c.rows(me.ws).map((r) => [r.id, r.status]), [[id, 'connected']]);

  await c.call('DELETE', '/api/oauth-apps/byok/x', null, me.token);
  expire();
  const noApp = await c.call('POST', `/api/connections/${id}/refresh`, null, me.token);
  assert.equal(noApp.json.status, 'reconnect_needed');
});

test('removing deletes the tokens, and connecting again uses the same line', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  await c.addApp(me, 'x');
  await c.connect(me, 'x', amy);
  const id = c.rows(me.ws)[0].id;
  assert.equal((await c.call('DELETE', '/api/connections/' + id, null, me.token)).status, 200);
  const gone = c.rows(me.ws)[0];
  assert.deepEqual([gone.status, gone.access_token_enc, gone.refresh_token_enc], ['disconnected', null, null]);
  await c.connect(me, 'x', amy);
  assert.deepEqual(c.rows(me.ws).map((r) => [r.id, r.status, r.external_account_id]), [[id, 'connected', '101']]);
});

test('a Facebook Page and its Instagram account can be removed and connected again', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  await c.addApp(me, 'facebook');
  await c.addApp(me, 'instagram');
  const granted = ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts', 'pages_manage_engagement', 'read_insights', 'instagram_basic', 'instagram_content_publish', 'instagram_manage_comments', 'instagram_manage_insights', 'business_management'];
  const page = { id: '7001', name: 'Amy Bakery', access_token: 'fake-page-token-7001', tasks: ['CREATE_CONTENT', 'MANAGE', 'ANALYZE', 'MODERATE'], instagram_business_account: { id: '9001', username: 'amybakery', name: 'Amy Bakery' } };
  c.fake.api = { '/me/permissions': { data: granted.map((permission) => ({ permission, status: 'granted' })) }, '/me/accounts': { data: [page] }, '/v21.0/me': page };
  for (const [provider, platform, id] of [['facebook', 'Facebook Page', '7001'], ['instagram', 'Instagram', '9001']]) {
    const once = async () => {
      const back = await c.connect(me, provider, amy);
      const token = back.said?.get('selection_token');
      assert.ok(token, back.text + back.to);
      const saved = await c.call('POST', `/api/oauth/connect/${provider}/pages`, { workspace_id: me.ws, selection_token: token, selected_ids: [id] }, me.token);
      assert.equal(saved.status, 201, saved.text);
      return c.rows(me.ws).filter((r) => r.platform === platform);
    };
    const [first] = await once();
    await c.call('DELETE', '/api/connections/' + first.id, null, me.token);
    const again = await once();
    assert.deepEqual(again.map((r) => [r.id, r.status, r.external_account_id]), [[first.id, 'connected', id]]);
  }
  assert.ok(!c.seen.join('').includes('fake-page-token'));
});

test('workspaces do not see or use each other\'s apps and accounts, and roles are respected', async (t) => {
  const c = await setup(t);
  const [one, two, editor, admin] = [await c.person(), await c.person(), await c.person(), await c.person()];
  c.join(editor, one.ws, 'editor');
  c.join(admin, one.ws, 'admin');
  await c.addApp(one, 'x');
  assert.equal((await c.start(two, 'x')).json.code, 'OAUTH_APP_NOT_CONFIGURED');
  assert.ok([403, 404].includes((await c.start({ ...two, ws: one.ws }, 'x')).status));
  await c.connect(one, 'x', amy);
  await c.addApp(two, 'x');
  await c.connect(two, 'x', amy);
  assert.equal(c.rows(one.ws).length, 1);
  assert.equal(c.rows(two.ws).length, 1);
  const id = c.rows(one.ws)[0].id;
  assert.ok([403, 404].includes((await c.call('DELETE', '/api/connections/' + id, null, two.token)).status));
  assert.equal(c.rows(one.ws)[0].status, 'connected');

  const asEditor = { ...editor, ws: one.ws };
  assert.equal((await c.start(asEditor, 'x')).status, 403);
  assert.equal((await c.addApp(asEditor, 'youtube')).status, 403);
  assert.equal((await c.call('DELETE', '/api/connections/' + id, null, editor.token)).status, 403);
  const view = await c.call('GET', '/api/connections/options?workspace_id=' + one.ws, null, editor.token);
  assert.equal(view.json.can_connect, false);
  assert.equal(view.json.platforms['X (Twitter)'].configured, true);

  const asAdmin = { ...admin, ws: one.ws };
  const s = await c.start(asAdmin, 'x');
  c.db.prepare("UPDATE workspace_members SET role='viewer' WHERE workspace_id=? AND user_id=?").run(one.ws, admin.id);
  assert.equal((await c.land(c.fake.approve(s.json.authorization_url, ben))).said.get('connect_error'), 'CONNECTION_FORBIDDEN');
  assert.equal(c.rows(one.ws).length, 1);
});

test('one channel is saved at once, several are chosen by the person who started', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  const mate = await c.person();
  c.join(mate, me.ws, 'admin');
  await c.addApp(me, 'youtube');
  assert.equal((await c.connect(me, 'youtube', { id: 'UC1', username: 'solo', name: 'Solo' })).said.get('connected'), 'youtube');
  assert.deepEqual(c.rows(me.ws).map((r) => [r.platform, r.handle]), [['YouTube', '@solo']]);
  const many = { channels: [{ id: 'UC2', username: 'two', name: 'Two' }, { id: 'UC3', username: 'three', name: 'Three' }] };
  const back = await c.connect(me, 'youtube', many);
  const selection = back.said.get('selection_token');
  assert.ok(selection);
  assert.equal(c.rows(me.ws).length, 1);
  const body = { workspace_id: me.ws, selection_token: selection };
  const list = await c.call('POST', '/api/oauth/connect/youtube/pages/preview', body, me.token);
  assert.deepEqual(list.json.pages.map((p) => p.handle), ['@two', '@three']);
  assert.doesNotMatch(list.text, /fake-access|token"/);
  assert.equal((await c.call('POST', '/api/oauth/connect/youtube/pages/preview', body, mate.token)).status, 403);
  const saved = await c.call('POST', '/api/oauth/connect/youtube/pages', { ...body, selected_ids: ['UC3'] }, me.token);
  assert.equal(saved.status, 201, saved.text);
  assert.deepEqual(c.rows(me.ws).map((r) => r.handle), ['@solo', '@three']);
  assert.match(decryptToken(c.rows(me.ws)[1].access_token_enc, c.key), /^fake-access-/);
  assert.notEqual((await c.call('POST', '/api/oauth/connect/youtube/pages', { ...body, selected_ids: ['UC2'] }, me.token)).status, 201);
});

test('the app can say what each platform needs before anyone presses a button', async (t) => {
  const c = await setup(t, { env: { THREADS_APP_ID: 'from-server', THREADS_APP_SECRET: 'server-side-secret', OMNI_OAUTH_REDIRECT_BASE: 'https://social.example.invalid/' } });
  const me = await c.person();
  await c.call('POST', '/api/oauth-apps/byok', { workspace_id: me.ws, provider: 'x', client_id: 'a', client_secret: 'fake-client-secret-value', redirect_uri: 'https://own.example.invalid/api/oauth/connect/x/callback' }, me.token);
  const r = await c.call('GET', '/api/connections/options?workspace_id=' + me.ws, null, me.token);
  assert.equal(r.status, 200, r.text);
  const p = r.json.platforms;
  assert.doesNotMatch(r.text, /server-side-secret|from-server|fake-client/);
  assert.deepEqual([p.Threads.configured, p.Threads.source], [true, 'server']);
  assert.deepEqual([p['X (Twitter)'].source, p['X (Twitter)'].redirect_uri], ['workspace', 'https://own.example.invalid/api/oauth/connect/x/callback']);
  assert.equal(new URL((await c.start(me, 'x')).json.authorization_url).searchParams.get('redirect_uri'), 'https://own.example.invalid/api/oauth/connect/x/callback');
  assert.deepEqual([p.YouTube.configured, p.YouTube.redirect_uri, p.YouTube.needs_public_https], [false, 'https://social.example.invalid/api/oauth/connect/youtube/callback', false]);
  assert.equal(p.Bluesky.kind, 'direct');
  assert.equal(p['WhatsApp Business'].kind, 'whatsapp');
  assert.equal(p.Medium.kind, 'manual');
  for (const [name, v] of Object.entries(p)) {
    if (v.kind !== 'oauth') continue;
    assert.ok(v.setup.steps.length >= 3 && v.setup.review && /^https:\/\//.test(v.setup.consoleUrl), name);
    assert.ok(new URL(v.redirect_uri).pathname.endsWith(`/${v.provider}/callback`), name);
    const pre = await fetch(`${c.base}/api/oauth/connect/${v.provider}/start`, { method: 'OPTIONS', headers: { Origin: FRONT, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
    assert.equal(pre.status, 204, name);
  }
  assert.equal(Object.values(p).filter((v) => v.kind === 'oauth').length, Object.keys(OAUTH_SETUP).length);
});

test('a key is checked with the platform before the account counts as connected', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  const send = (platform, handle, config) => c.call('POST', '/api/connections/direct', { workspace_id: me.ws, platform, handle, config, check: true }, me.token);
  c.fake.api = { 'createSession': () => ({ error: 'no' }) };
  const no = await send('Bluesky', '@amy.bsky.social', { identifier: 'amy.bsky.social', appPassword: 'aaaa-bbbb-cccc-dddd' });
  assert.equal(no.status, 422, no.text);
  assert.doesNotMatch(no.text, /aaaa-bbbb/);
  assert.equal(c.rows(me.ws).length, 0);
  c.fake.api = { 'createSession': { did: 'did:plc:amy', handle: 'amy.bsky.social', accessJwt: 'fake-session-jwt' } };
  const yes = await send('Bluesky', '@amy.bsky.social', { identifier: 'amy.bsky.social', appPassword: 'aaaa-bbbb-cccc-dddd' });
  assert.equal(yes.status, 201, yes.text);
  assert.equal(yes.json.checked, true);
  assert.doesNotMatch(yes.text, /aaaa-bbbb|fake-session-jwt/);

  const bot = { botToken: '123456789:AAHfake_fake_fake_fake_fake_fake_fak', chatId: '@amynews' };
  c.fake.api = { getMe: { ok: true, result: { id: 123456789, username: 'amybot' } }, getChatMember: { ok: false, description: 'Bad Request: chat not found' } };
  const lost = await send('Telegram Channel', '@amynews', bot);
  assert.equal(lost.json.code, 'channel_not_ready', lost.text);
  c.fake.api.getChatMember = { ok: true, result: { status: 'administrator' } };
  assert.equal((await send('Telegram Channel', '@amynews', bot)).status, 201);
  assert.equal(c.rows(me.ws).length, 2);
});
