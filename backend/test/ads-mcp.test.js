'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { loadKey } = require('../src/crypto-box');
const { rotateAll } = require('../src/rotate-keys');
const { fakeMcp } = require('./fake-mcp');
const meta = require('../src/meta-mcp-tools');
const tiktok = require('../src/tiktok-mcp-tools');

const FRONT = 'http://localhost:8328', BACK = FRONT + '/index.html#campaigns', DAY = 86400000, OWN = 'https://mcp.company.example/mcp';

async function setup(t, { env = { OMNI_META_MCP_APP_ID: '1234567890' }, wrap = (f) => f } = {}) {
  const before = process.env.CORS_ORIGINS; process.env.CORS_ORIGINS = FRONT;
  const clock = { ms: Date.now() }, fake = fakeMcp({ now: () => clock.ms }), db = openDb(':memory:'), keyHex = crypto.randomBytes(32).toString('hex'), seen = [];
  const server = createApp(db, { jwtSecret: crypto.randomBytes(32).toString('hex'), encryptionKey: keyHex, env, fetchImpl: wrap(fake.fetchImpl), lookupImpl: (...a) => fake.lookupImpl(...a), now: () => new Date(clock.ms) }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    server.closeAllConnections?.(); await new Promise((r) => server.close(r)); db.close();
    if (before === undefined) delete process.env.CORS_ORIGINS; else process.env.CORS_ORIGINS = before;
    assert.doesNotMatch(seen.join('\n'), /-secret-value|(?:meta|tiktok|own)-(?:access|refresh)-/, 'no token and no secret leaves the server');
  });
  const call = async (method, path, body, who) => {
    const res = await fetch(base + path, { method, redirect: 'manual', headers: { Origin: FRONT, ...(body ? { 'Content-Type': 'application/json' } : {}), ...(who ? { Authorization: `Bearer ${who.token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text(); seen.push(text);
    let j = null; try { j = JSON.parse(text); } catch { /* a page */ }
    return { status: res.status, text, json: j, headers: res.headers };
  };
  let n = 0;
  const person = async () => {
    const r = await call('POST', '/api/auth/register', { email: `mcp${++n}@example.invalid`, password: crypto.randomBytes(12).toString('hex') + 'Aa1', name: 'Sana' }), who = { token: r.json.token, id: r.json.user.id };
    return { ...who, ws: (await call('GET', '/api/workspaces', null, who)).json.workspaces[0].id };
  };
  const join = (who, ws, role) => db.prepare("INSERT INTO workspace_members (workspace_id,user_id,email,role,status,accepted_at) VALUES (?,?,?,?,'active',datetime('now'))").run(ws, who.id, `m${who.id}@example.invalid`, role);
  const start = (who, place, more = {}) => call('POST', `/api/ads/mcp/${place}/connect`, { workspace_id: who.ws, return_url: BACK, ...more }, who);
  const land = async (address) => { const u = new URL(address), r = await call('GET', u.pathname + u.search), to = r.headers.get('location'); return { ...r, said: to ? Object.fromEntries(new URLSearchParams(to.split('#campaigns?')[1])) : null }; };
  const finish = (who, said) => call('POST', `/api/ads/mcp/callback/${said.mcp_login}`, { state: said.state, code: said.code }, who);
  const connect = async (who, place, more) => { const s = await start(who, place, more); assert.equal(s.status, 200, s.text); const r = await finish(who, (await land(fake.approve(s.json.url))).said); assert.equal(r.status, 200, r.text); };
  const places = async (who, ws = who.ws) => Object.fromEntries((await call('GET', `/api/ads/mcp?workspace_id=${ws}`, null, who)).json.places.map((p) => [p.id, p]));
  const tools = (who, place, ws = who.ws) => call('GET', `/api/ads/mcp/${place}/tools?workspace_id=${ws}`, null, who);
  const use = (who, place, tool, args = {}, confirm, ws = who.ws) => call('POST', `/api/ads/mcp/${place}/call`, { workspace_id: ws, tool, args, ...(confirm ? { confirm } : {}) }, who);
  const ask = async (method, path, origin = FRONT) => (await fetch(base + path, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': method, 'Access-Control-Request-Headers': 'authorization,content-type' } })).status;
  return { ask, clock, fake, db, keyHex, call, person, join, start, land, finish, connect, places, tools, use };
}

test('every tool the platforms document has a group, a plain name and a care', () => {
  assert.equal(meta.TOOLS.size, 96);
  assert.equal(tiktok.TOOLS.size, 376);
  for (const { GROUPS, TOOLS } of [meta, tiktok]) for (const x of TOOLS.values()) {
    assert.ok(GROUPS.some((g) => g.id === x.group), x.name);
    assert.match(x.care, /^[rwladm]$/, x.name);
    assert.ok(x.label.length > 1 && !/_/.test(x.label), x.name);
    if (x.care === 'r') assert.doesNotMatch(x.name, /_(?:delete|transfer|assign|unbind|activate)$/, x.name);
  }
  assert.equal(tiktok.TOOLS.get('bc_transfer').care, 'm');
  assert.equal(tiktok.TOOLS.get('campaign_create').care, 'l');
});

test('Meta: login with PKCE, tools over several pages, results, disconnect', async (t) => {
  const s = await setup(t), a = await s.person();
  let p = (await s.places(a)).meta;
  assert.deepEqual([p.ready, p.state], [true, 'none']);
  assert.match(p.redirect_uri, /\/api\/ads\/mcp\/callback\/meta$/);
  await s.connect(a, 'meta');
  p = (await s.places(a)).meta;
  assert.deepEqual([p.state, p.by], ['active', 'Sana']);
  const list = (await s.tools(a, 'meta')).json;
  assert.equal(list.tools.length, 9);
  assert.equal(list.tools.find((x) => x.name === 'ads_brand_new_thing').group, 'more');
  assert.ok(list.missing.some((m) => m.label === 'Trend over time'), 'what this login may not use is named');
  const r = await s.use(a, 'meta', 'ads_get_ad_accounts');
  assert.equal(r.json.data.data[0].id, 'act_101');
  const pic = (await s.use(a, 'meta', 'ads_get_ad_preview', { ad_id: '1' })).json;
  assert.match(pic.images[0], /^data:image\/png;base64,/);
  assert.deepEqual(pic.links.map((l) => l.url), ['https://www.facebook.com/ads/preview/1'], 'only https links');
  assert.equal((await s.call('DELETE', `/api/ads/mcp/meta?workspace_id=${a.ws}`, null, a)).status, 200);
  assert.equal((await s.places(a)).meta.state, 'none');
  assert.equal((await s.use(a, 'meta', 'ads_get_ad_accounts')).status, 404);
});

test('Meta says what is missing in the setup', async (t) => {
  const s = await setup(t, { env: {} }), a = await s.person(), r = await s.start(a, 'meta');
  assert.equal(r.status, 503); assert.match(r.json.error, /OMNI_META_MCP_APP_ID/);
  assert.equal((await s.places(a)).tiktok.ready, true, 'TikTok needs no setup');
});

test('with the secret Meta gives a long login', async (t) => {
  const s = await setup(t, { env: { OMNI_META_MCP_APP_ID: '1234567890', OMNI_META_MCP_APP_SECRET: 'meta-secret-value' } }), a = await s.person();
  await s.connect(a, 'meta');
  assert.ok(new Date((await s.places(a)).meta.expires_at) - s.clock.ms > 50 * DAY);
});

test('TikTok: registers by itself, renews its login every day, two questions share one renewal', async (t) => {
  const s = await setup(t), a = await s.person();
  await s.connect(a, 'tiktok');
  assert.equal((await s.use(a, 'tiktok', 'auth_advertiser_get')).json.data.data.list[0].advertiser_id, '7001');
  s.clock.ms += 2 * DAY;
  assert.equal((await s.places(a)).tiktok.state, 'active');
  const both = await Promise.all([s.use(a, 'tiktok', 'auth_advertiser_get'), s.use(a, 'tiktok', 'campaign_get', { advertiser_id: '7001' })]);
  assert.deepEqual(both.map((r) => r.status), [200, 200], both.map((r) => r.text).join());
  assert.equal(s.fake.calls.filter((c) => /grant_type=refresh_token/.test(c.body)).length, 1);
  // The platform ended the access token early: it is renewed once and asked again.
  s.fake.P.tiktok.access.clear();
  assert.equal((await s.use(a, 'tiktok', 'auth_advertiser_get')).status, 200);
  s.fake.P.tiktok.access.clear(); s.fake.P.tiktok.refreshes.clear();
  const over = await s.use(a, 'tiktok', 'auth_advertiser_get');
  assert.equal(over.status, 409); assert.equal(over.json.code, 'expired');
  assert.equal((await s.places(a)).tiktok.state, 'expired');
});

test('a renewal that fails for a moment does not throw the login away', async (t) => {
  let block = false;
  const s = await setup(t, { wrap: (f) => async (u, i) => { if (block && /oauth\/token$/.test(u)) throw new Error('offline'); return f(u, i); } }), a = await s.person();
  await s.connect(a, 'tiktok');
  s.clock.ms += 2 * DAY; block = true;
  assert.equal((await s.use(a, 'tiktok', 'auth_advertiser_get')).status, 502);
  block = false;
  assert.equal((await s.use(a, 'tiktok', 'auth_advertiser_get')).status, 200);
});

test('TikTok is told when the login is removed', async (t) => {
  const s = await setup(t), a = await s.person();
  await s.connect(a, 'tiktok');
  await s.call('DELETE', `/api/ads/mcp/tiktok?workspace_id=${a.ws}`, null, a);
  assert.equal(s.fake.P.tiktok.refreshes.size, 0);
});

test('an own MCP server is found by its address', async (t) => {
  const s = await setup(t), a = await s.person();
  await s.connect(a, 'google', { address: OWN + '/' });
  const p = (await s.places(a)).google;
  assert.deepEqual([p.state, p.server], ['active', OWN]);
  const list = (await s.tools(a, 'google')).json;
  assert.deepEqual(list.tools.map((x) => [x.name, x.care]), [['list_accessible_customers', 'r'], ['mutate_labels', 'l']]);
  assert.equal(list.outside.length, 1, 'paying is only named');
  s.clock.ms += 2 * 3600000;
  assert.equal((await s.use(a, 'google', 'list_accessible_customers')).status, 200, 'renewed with the secret of the client');
});

test('an address that is not public, not https or not MCP is refused', async (t) => {
  const s = await setup(t), a = await s.person();
  for (const address of ['', 'http://mcp.company.example/mcp', 'https://user:pw@mcp.company.example/mcp', 'https://localhost/mcp', 'https://127.0.0.1/mcp', 'https://169.254.169.254/latest', 'https://[::1]/mcp', 'https://nothing.example/mcp']) {
    const r = await s.start(a, 'other', { address });
    assert.ok([400, 502].includes(r.status), `${address} ${r.status}`);
  }
  s.fake.lookupImpl = async () => [{ address: '10.0.0.5', family: 4 }];
  const before = s.fake.calls.length;
  assert.equal((await s.start(a, 'other', { address: OWN })).status, 502);
  assert.equal(s.fake.calls.length, before, 'an inside address is never asked');
});

test('a server that names another one for its login is refused', async (t) => {
  const s = await setup(t), a = await s.person();
  s.fake.mode.wrongResource = 'https://business-api.tiktok.com/open_mcp/tt-ads-mcp-flat';
  assert.equal((await s.start(a, 'other', { address: OWN })).status, 400);
});

test('a login of someone else, a used one, an old one and one of another platform end nowhere', async (t) => {
  const s = await setup(t), a = await s.person(), b = await s.person();
  let said = (await s.land(s.fake.approve((await s.start(a, 'tiktok')).json.url))).said;
  assert.equal((await s.finish(b, said)).status, 400);
  assert.equal((await s.finish(a, { ...said, mcp_login: 'other' })).status, 400);
  assert.equal((await s.finish(a, said)).status, 200);
  assert.equal((await s.finish(a, said)).status, 400);
  const url = (await s.start(a, 'tiktok')).json.url;
  s.clock.ms += 16 * 60000;
  assert.equal((await s.land(s.fake.approve(url))).status, 400);
  assert.equal((await s.start(a, 'tiktok', { return_url: 'https://evil.example/#campaigns' })).status, 400);
  assert.equal((await s.start(a, 'nowhere')).status, 404);
  assert.equal((await s.call('GET', `/api/ads/mcp?workspace_id=${a.ws}`)).status, 401);
});

test('roles: a viewer looks, an editor prepares, only an admin spends or deletes', async (t) => {
  const s = await setup(t), a = await s.person(), v = await s.person(), e = await s.person(), x = await s.person();
  await s.connect(a, 'meta'); s.join(v, a.ws, 'viewer'); s.join(e, a.ws, 'editor');
  const make = { ad_account_id: 'act_101', name: 'New', objective: 'OUTCOME_LEADS' };
  assert.equal((await s.use(v, 'meta', 'ads_get_ad_accounts', {}, false, a.ws)).status, 200);
  assert.equal((await s.use(v, 'meta', 'ads_create_campaign', make, true, a.ws)).status, 403);
  assert.equal((await s.use(e, 'meta', 'ads_create_campaign', make, true, a.ws)).status, 200);
  for (const [tool, args] of [['ads_activate_entity', { entity_id: '1' }], ['ads_delete_custom_audience', { audience_id: '1' }], ['ads_update_entity', { entity_id: '1', daily_budget: 900 }], ['ads_create_campaign', { ...make, status: 'ACTIVE' }], ['ads_brand_new_thing', {}]]) assert.equal((await s.use(e, 'meta', tool, args, true, a.ws)).status, 403, tool);
  assert.equal((await s.start({ ...e, ws: a.ws }, 'tiktok')).status, 403);
  assert.equal((await s.call('DELETE', `/api/ads/mcp/meta?workspace_id=${a.ws}`, null, e)).status, 403);
  assert.ok([403, 404].includes((await s.tools(x, 'meta', a.ws)).status), 'another team sees nothing');
  assert.equal((await s.places(e, a.ws)).meta.redirect_uri, '');
});

test('nothing is changed without a yes, and money never moves', async (t) => {
  const s = await setup(t), a = await s.person();
  await s.connect(a, 'meta'); await s.connect(a, 'tiktok');
  let r = await s.use(a, 'meta', 'ads_activate_entity', { entity_id: '1' });
  assert.deepEqual([r.status, r.json.code, r.json.care], [409, 'confirm', 'l']);
  r = await s.use(a, 'tiktok', 'campaign_create', { advertiser_id: '7001', campaign_name: 'x' });
  assert.equal(r.json.care, 'l', 'TikTok starts a new campaign at once');
  assert.equal((await s.use(a, 'tiktok', 'bc_transfer', { amount: 5 }, true)).status, 400);
  assert.equal(s.fake.done.length, 0);
  assert.equal((await s.tools(a, 'tiktok')).json.tools.some((x) => x.name === 'bc_transfer'), false);
  assert.equal((await s.use(a, 'meta', 'ads_activate_entity', { entity_id: '1' }, true)).status, 200);
  assert.equal(s.db.prepare("SELECT COUNT(*) n FROM audit_log WHERE action = 'ads.mcp'").get().n, 1);
});

test('unhashed people are never sent, answers never hold the token, refusals are told', async (t) => {
  const s = await setup(t), a = await s.person(), make = (name) => ({ ad_account_id: 'act_101', name, objective: 'OUTCOME_LEADS' });
  await s.connect(a, 'meta');
  assert.equal((await s.use(a, 'meta', 'ads_update_custom_audience_users', { audience_id: '1', data: ['ali@example.com'] }, true)).status, 400);
  assert.match((await s.use(a, 'meta', 'ads_create_campaign', make('echo my token'), true)).json.notes[0], /\[hidden\]/);
  const no = (await s.use(a, 'meta', 'ads_create_campaign', make('refuse'), true)).json;
  assert.deepEqual([no.ok, no.notes[0]], [false, 'The objective does not fit.']);
  s.fake.mode.meta = 'lost';
  const lost = await s.use(a, 'meta', 'ads_create_campaign', make('x'), true);
  assert.equal(lost.status, 502); assert.match(lost.json.error, /may still have been done/);
  assert.equal(s.fake.done.filter((d) => d.args.name === 'x').length, 1, 'a change is never sent twice');
  s.fake.mode.meta = ''; s.fake.P.meta.sessions.clear();
  assert.equal((await s.use(a, 'meta', 'ads_get_ad_accounts')).status, 200, 'a forgotten session is opened again');
});

test('the logins move to a new key', async (t) => {
  const s = await setup(t), a = await s.person(), next = crypto.randomBytes(32);
  await s.connect(a, 'meta'); await s.connect(a, 'tiktok');
  assert.deepEqual(rotateAll(s.db, loadKey(s.keyHex), next), { rotated: 2, failed: 0, rolledBack: false });
});

test('a browser at the address of the app may use every MCP address, another site may not', async (t) => {
  const s = await setup(t);
  assert.equal(await s.ask('GET', '/api/ads/mcp'), 204);
  for (const p of Object.keys(require('../src/mcp-places').PLACES)) for (const [m, path] of [['POST', `${p}/connect`], ['POST', `callback/${p}`], ['GET', `${p}/tools?anew=1`], ['POST', `${p}/call`], ['DELETE', p]]) assert.equal(await s.ask(m, `/api/ads/mcp/${path}`), 204, m + path);
  assert.equal(await s.ask('GET', '/api/ads/mcp', 'https://evil.example'), 403);
});
