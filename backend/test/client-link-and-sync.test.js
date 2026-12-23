'use strict';
// "Invite a client to connect" and the switch "Sync posts and numbers" on the Accounts page.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { startFakeProvider } = require('./fake-oauth-provider');
const { syncChannelAnalytics, syncPostAnalytics } = require('../src/live-analytics');

const FRONT = 'http://localhost:8218';
const HTML = { Accept: 'text/html,application/xhtml+xml', Origin: undefined };
const amy = { id: '101', username: 'amy', name: 'Amy' };
const ben = { id: '202', username: 'ben', name: 'Ben' };
const channels = { channels: [{ id: 'UC2', username: 'two', name: 'Two <b>' }, { id: 'UC3', username: 'three', name: 'Three' }] };

async function setup(t, { env = {} } = {}) {
  const before = process.env.CORS_ORIGINS;
  process.env.CORS_ORIGINS = FRONT;
  const fake = await startFakeProvider();
  const db = openDb(':memory:');
  const clock = { ms: Date.now() };
  const logs = [];
  const real = { log: console.log, error: console.error, warn: console.warn };
  for (const k of Object.keys(real)) console[k] = (...a) => { logs.push(a.map(String).join(' ')); };
  const keyHex = crypto.randomBytes(32).toString('hex');
  const app = createApp(db, { jwtSecret: crypto.randomBytes(32).toString('hex'), encryptionKey: keyHex, env, fetchImpl: fake.fetchImpl, now: () => new Date(clock.ms) });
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
  const call = async (method, path, body, token, headers = {}) => {
    const form = body instanceof URLSearchParams;
    const all = { Origin: FRONT, ...(body && !form ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers };
    for (const k of Object.keys(all)) if (all[k] === undefined) delete all[k];
    const res = await fetch(base + path, { method, redirect: 'manual', headers: all, body: form ? body : body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { json = null; }
    return { status: res.status, text, json, headers: res.headers };
  };
  let n = 0;
  const person = async () => {
    const r = await call('POST', '/api/auth/register', { email: `link${++n}@example.invalid`, password: crypto.randomBytes(12).toString('hex') + 'Aa1', name: 'Owner Person' });
    const ws = (await call('GET', '/api/workspaces', null, r.json.token)).json.workspaces[0].id;
    db.prepare('UPDATE workspaces SET name = ? WHERE id = ?').run('Bright <Studio>', ws);
    return { token: r.json.token, id: r.json.user.id, ws };
  };
  const addApp = (who, provider) => call('POST', '/api/oauth-apps/byok', { workspace_id: who.ws, provider, client_id: 'fake-client', client_secret: 'fake-client-secret-value' }, who.token);
  const invite = async (who, provider, more = {}) => {
    const r = await call('POST', '/api/integrations/connect-link', { workspace_id: who.ws, provider, ttl_seconds: 86400, ...more }, who.token);
    assert.equal(r.status, 201, r.text);
    return { ...r.json, open: new URL(r.json.url).pathname };
  };
  const links = async (who) => (await call('GET', '/api/integrations/connect-link?workspace_id=' + who.ws, null, who.token)).json.links;
  // The client's browser: open the link, press the button, follow the page to the platform.
  const page = (path) => call('GET', path, null, null, HTML);
  const press = async (open, provider) => {
    const r = await call('POST', open + '/start', new URLSearchParams({ provider }), null, { ...HTML, Origin: base });
    const to = /<a class="go"[^>]*href="([^"]+)"/.exec(r.text);
    return { ...r, to: to ? to[1].replaceAll('&amp;', '&') : '' };
  };
  const follow = (address) => { const u = new URL(address); return page(u.pathname + u.search); };
  const rows = (ws) => db.prepare('SELECT * FROM social_connections WHERE workspace_id=? ORDER BY id').all(ws);
  return { fake, db, clock, logs, base, call, person, addApp, invite, links, page, press, follow, rows, keyHex };
}

test('a client opens the link, logs in on the platform and the account lands in the right workspace', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  await c.addApp(me, 'x');
  const link = await c.invite(me, 'x', { label: 'Secret client name', ttl_seconds: 3 * 86400 });
  assert.notEqual(c.db.prepare('SELECT token_hash FROM client_connect_tokens').get().token_hash, link.token);

  // Opening it, even many times by mail and chat previews, uses nothing up.
  for (let i = 0; i < 3; i++) assert.equal((await c.page(link.open)).status, 200);
  const first = await c.page(link.open);
  assert.match(first.text, /Connect your X \(Twitter\) account to Bright &lt;Studio&gt;/);
  assert.match(first.text, /works once, for 3 more days/);
  assert.doesNotMatch(first.text, /Secret client name|Owner Person|example\.invalid|<script/);
  const csp = first.headers.get('content-security-policy');
  assert.match(csp, /default-src 'none'; style-src 'sha256-/);
  assert.match(csp, /form-action 'self'$/);
  assert.equal(first.headers.get('cache-control'), 'no-store');

  const leave = await c.press(link.open, 'x');
  assert.equal(leave.status, 200, leave.text);
  assert.match(leave.to, /^https:\/\/(?:x|twitter)\.com\//);
  assert.match(new URL(leave.to).searchParams.get('redirect_uri'), new RegExp('^' + c.base + '/api/oauth/connect/x/callback$'));
  const done = await c.follow(c.fake.approve(leave.to, amy));
  assert.equal(done.status, 200, done.text);
  assert.match(done.text, /@amy is now connected to Bright &lt;Studio&gt;/);
  assert.deepEqual(c.rows(me.ws).map((r) => [r.platform, r.handle, r.status, r.connected_by]), [['X (Twitter)', '@amy', 'connected', null]]);
  const [mine] = await c.links(me);
  assert.deepEqual([mine.state, mine.connected_as, mine.use_count], ['used', '@amy', 1]);
  assert.ok(!('token_hash' in mine));

  // One use: neither the page nor the button works again.
  const again = await c.page(link.open);
  assert.equal(again.status, 409);
  assert.match(again.text, /already used/);
  assert.equal((await c.press(link.open, 'x')).status, 409);
  assert.equal(c.rows(me.ws).length, 1);
  assert.ok(!c.logs.join('\n').includes(link.token), 'the token was written to the log');
});

test('Cancel, a closed window and a broken login leave the link usable, a finished one does not', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  await c.addApp(me, 'x');
  const link = await c.invite(me, 'x');
  const said = await c.follow(c.fake.refuse((await c.press(link.open, 'x')).to));
  assert.equal(said.status, 400);
  assert.match(said.text, /Access was not approved, so nothing was saved/);
  assert.equal((await c.links(me))[0].state, 'open');

  const closed = await c.press(link.open, 'x');
  assert.equal((await c.page(link.open)).status, 200, 'a started login does not use the link up');
  c.fake.tokenError = 'broken';
  assert.match((await c.follow(c.fake.approve((await c.press(link.open, 'x')).to, amy))).text, /nothing was saved/);
  c.fake.tokenError = null;
  const live = await c.press(link.open, 'x');
  // The login of the closed window was replaced, so two browsers cannot both use one invite.
  assert.match((await c.follow(c.fake.approve(closed.to, ben))).text, /already done/);
  assert.match((await c.follow(c.fake.approve(live.to, amy))).text, /@amy is now connected/);
  assert.deepEqual(c.rows(me.ws).map((r) => r.handle), ['@amy']);
  assert.equal((await c.press(link.open, 'x')).status, 409);
});

test('a cancelled or ended link stops at once, also in the middle of a login', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  const other = await c.person();
  await c.addApp(me, 'x');
  const link = await c.invite(me, 'x');
  const going = await c.press(link.open, 'x');
  assert.equal((await c.call('DELETE', `/api/integrations/connect-link/${link.id}?workspace_id=${other.ws}`, null, other.token)).status, 404);
  assert.equal((await c.call('DELETE', `/api/integrations/connect-link/${link.id}?workspace_id=${me.ws}`, null, me.token)).status, 200);
  assert.match((await c.page(link.open)).text, /cancelled/);
  assert.match((await c.follow(c.fake.approve(going.to, amy))).text, /cancelled/);
  assert.equal(c.rows(me.ws).length, 0);
  assert.equal((await c.links(me))[0].state, 'cancelled');

  const short = await c.invite(me, 'x', { ttl_seconds: 3600 });
  c.clock.ms += 3601 * 1000;
  const late = await c.page(short.open);
  assert.equal(late.status, 410);
  assert.match(late.text, /only work for a short time/);
  assert.equal((await c.links(me))[0].state, 'expired');
  assert.equal((await c.page('/integrations/connect/omni_cc_wrong')).status, 404);
  assert.equal((await c.call('POST', '/api/integrations/connect-link', { workspace_id: me.ws, provider: 'x', ttl_seconds: 7 * 86400 + 1 }, me.token)).status, 400);
});

test('a new link replaces the old one, and only managers make, see or cancel links', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  const mate = await c.person();
  await c.addApp(me, 'x');
  c.db.prepare("INSERT INTO workspace_members (workspace_id,user_id,email,role,status,accepted_at) VALUES (?,?,?,'admin','active',datetime('now'))").run(me.ws, mate.id, 'mate@example.invalid');
  const link = await c.invite(me, 'x');
  const fresh = await c.call('POST', `/api/integrations/connect-link/${link.id}/renew`, { workspace_id: me.ws }, me.token);
  assert.equal(fresh.status, 200, fresh.text);
  assert.equal((await c.page(link.open)).status, 404);
  assert.equal((await c.page(new URL(fresh.json.url).pathname)).status, 200);

  const byMate = await c.invite({ ...mate, ws: me.ws }, 'x');
  c.db.prepare("UPDATE workspace_members SET role='editor' WHERE workspace_id=? AND user_id=?").run(me.ws, mate.id);
  assert.match((await c.page(byMate.open)).text, /cancelled/, 'the link of a person without the right to connect is dead');
  for (const [method, path, body] of [['GET', `/api/integrations/connect-link?workspace_id=${me.ws}`],
    ['POST', '/api/integrations/connect-link', { workspace_id: me.ws, provider: 'x' }],
    ['POST', `/api/integrations/connect-link/${link.id}/renew`, { workspace_id: me.ws }],
    ['DELETE', `/api/integrations/connect-link/${link.id}?workspace_id=${me.ws}`]]) {
    assert.equal((await c.call(method, path, body, mate.token)).status, 403, method + ' ' + path);
    assert.equal((await c.call(method, path, body)).status, 401, method + ' ' + path);
  }
  // The web app may live on another address, so the browser asks first.
  for (const [path, method] of [['/api/integrations/connect-link', 'POST'], [`/api/integrations/connect-link/${link.id}`, 'DELETE'], [`/api/integrations/connect-link/${link.id}/renew`, 'POST'], ['/api/connections/1/sync', 'POST']]) {
    const pre = await c.call('OPTIONS', path, null, null, { 'Access-Control-Request-Method': method, 'Access-Control-Request-Headers': 'authorization,content-type' });
    assert.equal(pre.status, 204, path);
  }
});

test('a client with several channels chooses which ones the workspace may use', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  await c.addApp(me, 'youtube');
  const link = await c.invite(me, 'youtube');
  const chooser = await c.follow(c.fake.approve((await c.press(link.open, 'youtube')).to, channels));
  assert.equal(chooser.status, 200, chooser.text);
  assert.match(chooser.text, /Which accounts may Bright &lt;Studio&gt; use\?/);
  assert.match(chooser.text, /Two &lt;b&gt;/);
  assert.doesNotMatch(chooser.text, /fake-access/);
  const token = /name="selection_token" value="([^"]+)"/.exec(chooser.text)[1];
  const choose = (...ids) => c.call('POST', '/integrations/connect-choose', new URLSearchParams([['selection_token', token], ['provider', 'youtube'], ...ids.map((id) => ['account', id])]), null, { ...HTML, Origin: c.base });
  assert.match((await choose()).text, /Choose at least one account/);
  assert.equal((await choose('UC999')).status, 400);
  assert.equal(c.rows(me.ws).length, 0);
  const done = await choose('UC3');
  assert.match(done.text, /@three is now connected/);
  assert.deepEqual(c.rows(me.ws).map((r) => r.handle), ['@three']);
  assert.equal((await choose('UC2')).status, 409);
  assert.deepEqual((await c.links(me)).map((l) => [l.state, l.connected_as]), [['used', '@three']]);

  // The choice of a person of the team is not open to this page.
  const own = await c.call('POST', '/api/oauth/connect/youtube/start', { workspace_id: me.ws, return_url: FRONT + '/index.html#connect' }, me.token);
  const back = await c.follow(c.fake.approve(own.json.authorization_url, channels));
  const mine = new URLSearchParams(new URL(back.headers.get('location')).hash.replace('#connect?', '')).get('selection_token');
  assert.equal((await c.call('POST', '/integrations/connect-choose', new URLSearchParams({ selection_token: mine, account: 'UC2' }), null, HTML)).status, 400);
});

test('the public pages say what is missing and slow down guessing', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  const link = await c.invite(me, 'x');
  const notReady = await c.page(link.open);
  assert.equal(notReady.status, 503);
  assert.match(notReady.text, /still has to finish the setup/);
  let last = null;
  for (let i = 0; i < 41; i++) last = await c.page(link.open);
  assert.equal(last.status, 429);
  assert.match(last.text, /<h1>Please wait a little/);
  assert.equal((await c.call('POST', '/integrations/connect/x/other', new URLSearchParams({ a: '1' }), null, HTML)).status, 415);
});

test('the address of the invite and of the return is the public one the owner set', async (t) => {
  const c = await setup(t, { env: { OMNI_OAUTH_REDIRECT_BASE: 'https://api.example.test/' } });
  const me = await c.person();
  await c.addApp(me, 'x');
  const link = await c.invite(me, 'x');
  assert.match(link.url, /^https:\/\/api\.example\.test\/integrations\/connect\/omni_cc_/);
  const started = await c.call('POST', `/api/integrations/connect/${link.token}/start`, { provider: 'x', redirect_uri: 'https://evil.example/' });
  assert.equal(new URL(started.json.oauth.authorization_url).searchParams.get('redirect_uri'), 'https://api.example.test/api/oauth/connect/x/callback');
  assert.ok(!('customer_id' in started.json.link) && !('workspace_id' in started.json.link));
});

test('the sync switch really stops and starts the reading, and only for that account', async (t) => {
  const c = await setup(t);
  const me = await c.person();
  const other = await c.person();
  const { encryptToken, loadKey } = require('../src/crypto-box');
  const key = loadKey(c.keyHex);
  const add = (platform, provider, handle, token) => Number(c.db.prepare(`INSERT INTO social_connections (workspace_id, provider, platform, handle, external_account_id, access_token_enc, status, connected_by, connected_at)
    VALUES (?,?,?,?,?,?,'connected',?,datetime('now'))`).run(me.ws, provider, platform, handle, handle.slice(1), token ? encryptToken(token, key) : null, me.id).lastInsertRowid);
  const yt = add('YouTube', 'youtube', '@one', 'token-one');
  const tt = add('TikTok', 'tiktok', '@two', 'token-two');
  const viaService = add('Instagram', 'bulkpublish', '@three', '');
  const list = async () => Object.fromEntries((await c.call('GET', '/api/connections?workspace_id=' + me.ws, null, me.token)).json.connections.map((x) => [x.id, x.sync]));
  assert.deepEqual((await list())[yt], { supported: true, on: true, last_at: null, problem: '' });
  assert.equal((await list())[viaService].supported, false);

  let asked = 0;
  const adapter = { id: 'youtube', fetchAccountAnalytics: async () => { asked += 1; return { ok: true, totals: { followers: 12 }, daily: [] }; }, fetchPostAnalytics: async () => { asked += 1; return { ok: true, metrics: { views: 3 } }; } };
  const read = (id) => syncChannelAnalytics(c.db, me.ws, id, { period: 7, adapter, encryptionKey: key, fetchImpl: c.fake.fetchImpl, now: new Date(c.clock.ms) });
  await read(yt);
  assert.equal(asked, 1);

  const flip = (id, on, who = me, more = {}) => c.call('POST', `/api/connections/${id}/sync`, { workspace_id: who.ws, on, ...more }, who.token);
  const off = await flip(yt, false);
  assert.equal(off.status, 200, off.text);
  assert.equal(off.json.connection.sync.on, false);
  assert.ok(!/token-one|access_token_enc/.test(off.text));
  assert.equal((await read(yt)).status, 'sync_off');
  const post = Number(c.db.prepare("INSERT INTO posts (user_id, workspace_id, platform, text, status, release_id) VALUES (?,?,'YouTube','Hello','posted','dQw4w9WgXcQ')").run(me.id, me.ws).lastInsertRowid);
  const one = await syncPostAnalytics(c.db, me.ws, post, { adapter, encryptionKey: key, fetchImpl: c.fake.fetchImpl, userId: me.id });
  assert.equal(one.sync_status, 'sync_off');
  assert.equal(asked, 1, 'nothing was read from the platform while the switch was off');
  assert.deepEqual([(await list())[yt].on, (await list())[tt].on], [false, true]);
  assert.equal(c.db.prepare('SELECT status, disabled FROM social_connections WHERE id=?').get(yt).status, 'connected');

  assert.equal((await flip(yt, true)).json.connection.sync.on, true);
  await read(yt);
  assert.equal(asked, 2);
  assert.deepEqual(c.db.prepare("SELECT action FROM audit_log WHERE action LIKE 'connection.sync%' ORDER BY id").all().map((r) => r.action), ['connection.sync_off', 'connection.sync_on']);

  assert.equal((await flip(yt, 'no')).status, 400);
  assert.equal((await flip(yt, true, me, { extra: 1 })).status, 400);
  assert.equal((await flip(viaService, false)).status, 409);
  assert.ok([403, 404].includes((await flip(yt, false, other)).status));
  c.db.prepare("INSERT INTO workspace_members (workspace_id,user_id,email,role,status,accepted_at) VALUES (?,?,?,'editor','active',datetime('now'))").run(me.ws, other.id, 'other@example.invalid');
  assert.equal((await c.call('POST', `/api/connections/${yt}/sync`, { workspace_id: me.ws, on: false }, other.token)).status, 403);
});
