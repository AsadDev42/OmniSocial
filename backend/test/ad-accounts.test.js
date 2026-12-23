'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { loadKey, decryptToken } = require('../src/crypto-box');
const { rotateAll } = require('../src/rotate-keys');
const { guard, momentOf, PROVIDERS } = require('../src/ad-platforms');
const { syncDueAdAccounts, cleanPlan } = require('../src/ad-accounts');
const { fakeAdPlatforms } = require('./fake-ad-platforms');

const FRONT = 'http://localhost:8328', BACK = FRONT + '/index.html#campaigns', DAY = 86400000;
const ALL = ['meta', 'google', 'tiktok', 'linkedin'];
const ENV = {
  OMNI_ADS_META_APP_ID: 'meta-id', OMNI_ADS_META_APP_SECRET: 'meta-secret-value', OMNI_ADS_GOOGLE_CLIENT_ID: 'google-id', OMNI_ADS_GOOGLE_CLIENT_SECRET: 'google-secret-value',
  OMNI_ADS_TIKTOK_APP_ID: 'tiktok-id', OMNI_ADS_TIKTOK_APP_SECRET: 'tiktok-secret-value', OMNI_ADS_LINKEDIN_CLIENT_ID: 'linkedin-id', OMNI_ADS_LINKEDIN_CLIENT_SECRET: 'linkedin-secret-value',
};
const PNG = 'data:image/png;base64,iVBORw0KGgo=';

async function setup(t, { env = ENV } = {}) {
  const before = process.env.CORS_ORIGINS;
  process.env.CORS_ORIGINS = FRONT;
  const clock = { ms: Date.now() }, fake = fakeAdPlatforms({ now: () => clock.ms }), db = openDb(':memory:'), keyHex = crypto.randomBytes(32).toString('hex'), logs = [], seen = [];
  const real = { log: console.log, error: console.error, warn: console.warn };
  for (const k of Object.keys(real)) console[k] = (...a) => { logs.push(a.map(String).join(' ')); };
  const server = createApp(db, { jwtSecret: crypto.randomBytes(32).toString('hex'), encryptionKey: keyHex, env, fetchImpl: fake.fetchImpl, now: () => new Date(clock.ms) }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    Object.assign(console, real);
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
    db.close();
    if (before === undefined) delete process.env.CORS_ORIGINS; else process.env.CORS_ORIGINS = before;
    // True for every test in this file.
    assert.deepEqual(fake.started, [], 'nothing was ever switched on');
    const said = seen.join('\n') + logs.join('\n');
    assert.doesNotMatch(said, /-secret-value|(?:meta|google|tiktok|linkedin)-(?:access|refresh|short|long)-[0-9a-f]{18}/, 'no token and no secret leaves the server');
  });
  const call = async (method, path, body, token) => {
    const res = await fetch(base + path, { method, redirect: 'manual', headers: { Origin: FRONT, ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch { data = null; }
    seen.push(text);
    return { status: res.status, text, json: data, headers: res.headers };
  };
  let n = 0;
  const person = async () => {
    const r = await call('POST', '/api/auth/register', { email: `ads${++n}@example.invalid`, password: crypto.randomBytes(12).toString('hex') + 'Aa1', name: 'Ads' });
    return { token: r.json.token, id: r.json.user.id, ws: (await call('GET', '/api/workspaces', null, r.json.token)).json.workspaces[0].id };
  };
  const join = (who, ws, role) => db.prepare("INSERT INTO workspace_members (workspace_id,user_id,email,role,status,accepted_at) VALUES (?,?,?,?,'active',datetime('now'))").run(ws, who.id, `m${who.id}@example.invalid`, role);
  const start = (who, platform, more = {}) => call('POST', `/api/ads/connect/${platform}`, { workspace_id: who.ws, return_url: BACK, ...more }, who.token);
  // The browser of the person: the platform sends it to the server, the server sends it back to the app.
  const land = async (address) => { const u = new URL(address), r = await call('GET', u.pathname + u.search), to = r.headers.get('location'); return { ...r, to, said: to ? Object.fromEntries(new URLSearchParams(to.split('#campaigns?')[1])) : null }; };
  const finish = (who, said) => call('POST', `/api/ads/callback/${said.ads_login}`, { state: said.state, code: said.code }, who.token);
  const connect = async (who, platform) => {
    const s = await start(who, platform);
    assert.equal(s.status, 200, s.text);
    const r = await finish(who, (await land(fake.approve(s.json.url))).said);
    assert.equal(r.status, 200, r.text);
    return (await accounts(who)).find((a) => a.platform === platform);
  };
  const accounts = async (who, ws = who.ws) => (await call('GET', `/api/ads/accounts?workspace_id=${ws}`, null, who.token)).json.accounts;
  const sync = (who, a) => call('POST', `/api/ads/accounts/${a.id}/sync`, { workspace_id: who.ws }, who.token);
  const campaigns = async (who, q = '') => (await call('GET', `/api/ads/campaigns?workspace_id=${who.ws}${q}`, null, who.token)).json.campaigns;
  const plan = (more = {}) => ({
    name: 'Eid offer', goal: 'messages', budget: 1500, budgetType: 'daily', currency: 'PKR', places: 'Lahore and Karachi', ages: '24 to 45', startDate: fake.day(0), endDate: fake.day(-7), chatApp: 'WhatsApp',
    keywords: 'cake near me, birthday cake', ads: [{ id: 'a1', name: 'Ad 1', copy: 'Fresh cakes every day.', headline: 'Fresh cakes', more: 'Order today\nBaked this morning', moreText: 'We bring it to your door.', cta: 'Send message', src: PNG, kind: 'image' }], links: { a1: 'https://bakery.example.com/eid' }, ...more,
  });
  const create = (who, a, more, key = `camp-1-of-${a.id}`) => call('POST', '/api/ads/campaigns', { workspace_id: who.ws, account_id: a.id, local_id: 'local-1', idempotency_key: key, campaign: plan({ currency: a.currency, not_political: true, ...more }) }, who.token);
  const writes = (host, re) => fake.calls.filter((c) => c.host.includes(host) && c.method === 'POST' && re.test(c.path));
  return { fake, db, clock, keyHex, env, base, call, person, join, start, land, finish, connect, accounts, sync, campaigns, plan, create, writes, ctx: { env, key: loadKey(keyHex), fetchImpl: fake.fetchImpl, now: () => new Date(clock.ms) } };
}

test('without keys the server says which names are missing', async (t) => {
  const s = await setup(t, { env: { OMNI_ADS_META_APP_ID: 'only-half' } }), who = await s.person();
  const { platforms } = (await s.call('GET', `/api/ads/platforms?workspace_id=${who.ws}`, null, who.token)).json;
  assert.deepEqual(platforms.map((p) => [p.id, p.ready, p.missing]), [
    ['meta', false, ['OMNI_ADS_META_APP_SECRET']], ['google', false, ['OMNI_ADS_GOOGLE_CLIENT_ID', 'OMNI_ADS_GOOGLE_CLIENT_SECRET']],
    ['tiktok', false, ['OMNI_ADS_TIKTOK_APP_ID', 'OMNI_ADS_TIKTOK_APP_SECRET']], ['linkedin', false, ['OMNI_ADS_LINKEDIN_CLIENT_ID', 'OMNI_ADS_LINKEDIN_CLIENT_SECRET']]]);
  const r = await s.start(who, 'google');
  assert.equal(r.status, 503); assert.equal(r.json.code, 'not_configured'); assert.match(r.json.message, /OMNI_ADS_GOOGLE_CLIENT_ID/); assert.equal(r.json.error, r.json.message);
  assert.equal((await s.call('GET', '/api/ads/platforms')).status, 401);
  assert.equal(s.fake.calls.length, 0);
});

for (const platform of ALL) test(`${platform}: login, reading, creating switched off, no doubles, pause, delete`, async (t) => {
  const s = await setup(t), who = await s.person(), other = await s.person(), a = await s.connect(who, platform);
  assert.equal(a.status, 'active'); assert.equal(a.selected, true, 'the only account is chosen'); assert.equal(a.external_id, s.fake.account[platform]);
  const asked = s.fake.logins[platform], scopes = { meta: 'ads_read,ads_management,pages_show_list,pages_manage_ads,pages_read_engagement', google: 'https://www.googleapis.com/auth/adwords', tiktok: undefined, linkedin: 'r_ads rw_ads r_ads_reporting' };
  assert.equal(asked.scope, scopes[platform]); assert.match(asked.redirect_uri, new RegExp(`/api/ads/callback/${platform}$`));
  if (platform === 'google') { assert.equal(asked.code_challenge_method, 'S256'); assert.equal(asked.access_type, 'offline'); }
  // Tokens are only kept in the box.
  const login = s.db.prepare('SELECT * FROM ad_logins').get();
  assert.doesNotMatch(JSON.stringify(login), new RegExp(`${platform}-(?:access|long)-`)); assert.match(decryptToken(login.access_token_enc, loadKey(s.keyHex)), new RegExp(`^${platform}-`));

  // Creating
  const first = await s.create(who, a);
  assert.equal(first.status, 201, first.text); assert.equal(first.json.status, 'paused'); assert.match(first.json.manage_url, /^https:\/\//); assert.ok(first.json.switch_on);
  const list = s.fake.campaigns[platform];
  assert.equal(list.length, 1);
  assert.equal(list[0].operation_status || list[0].status, { meta: 'PAUSED', google: 'PAUSED', tiktok: 'DISABLE', linkedin: 'DRAFT' }[platform]);
  // The same key again makes nothing.
  const again = await s.create(who, a);
  assert.equal(again.json.external_id, first.json.external_id); assert.equal(list.length, 1);
  const known = (await s.campaigns(who))[0];
  assert.equal(known.local_id, 'local-1'); assert.equal(known.daily_budget, 1500); assert.equal(known.spend, 0);

  // Reading what the person switched on in the platform itself
  Object.assign(list[0], { runs: true, status: { google: 'ENABLED' }[platform] || 'ACTIVE', effective_status: 'ACTIVE', operation_status: 'ENABLE' });
  const synced = await s.sync(who, a);
  assert.equal(synced.status, 200, synced.text); assert.ok(synced.json.account.last_sync_at);
  const [now] = await s.campaigns(who), sums = { meta: [200, 2000, 900, 20, 4], google: [250.5, 400, null, 20, 1.5], tiktok: [80.25, 5000, 3000, 60, 4], linkedin: [12.5, 300, 210, 6, 6] }[platform];
  assert.equal(now.status, 'active'); assert.equal(now.local_id, 'local-1', 'the link to the plan stays'); assert.deepEqual([now.spend, now.impressions, now.reach, now.clicks, now.results], sums);
  const [oneDay] = await s.campaigns(who, `&from=${s.fake.day(1)}&to=${s.fake.day(1)}`), [quiet] = await s.campaigns(who, `&from=${s.fake.day(9)}&to=${s.fake.day(8)}`);
  assert.equal(oneDay.spend, platform === 'meta' ? 100 : sums[0]); assert.equal(quiet.spend, 0); assert.equal(quiet.reach, null, 'reach of several days is not added up');

  // Pause
  const paused = await s.call('PATCH', `/api/ads/campaigns/${now.id}`, { workspace_id: who.ws, status: 'paused' }, who.token);
  assert.equal(paused.status, 200, paused.text); assert.equal(list[0].operation_status === 'ENABLE' && platform !== 'tiktok' ? list[0].status : list[0].operation_status || list[0].status, platform === 'tiktok' ? 'DISABLE' : 'PAUSED');
  assert.equal((await s.campaigns(who))[0].status, 'paused');

  // Somebody else sees and does nothing here.
  assert.deepEqual(await s.accounts(other), []);
  for (const [m, p, b] of [['POST', `/api/ads/accounts/${a.id}/sync`], ['POST', `/api/ads/accounts/${a.id}/select`, { selected: false }], ['DELETE', `/api/ads/accounts/${a.id}`], ['PATCH', `/api/ads/campaigns/${now.id}`, { status: 'paused' }]]) {
    assert.equal((await s.call(m, p, { workspace_id: other.ws, ...b }, other.token)).status, 404, p);
    assert.ok([403, 404].includes((await s.call(m, p, { workspace_id: who.ws, ...b }, other.token)).status), p);
  }
  assert.equal((await s.create(other, a)).status, 404);

  // Delete takes the tokens with it.
  assert.equal((await s.call('DELETE', `/api/ads/accounts/${a.id}`, { workspace_id: who.ws }, who.token)).status, 200);
  for (const table of ['ad_logins', 'ad_accounts', 'ad_campaigns', 'ad_campaign_days', 'ad_campaign_jobs']) assert.equal(s.db.prepare(`SELECT COUNT(*) n FROM ${table}`).get().n, 0, table);
});

test('a login can only be closed once, in time, by the person who started it', async (t) => {
  const s = await setup(t), who = await s.person(), thief = await s.person();
  const fresh = async () => (await s.land(s.fake.approve((await s.start(who, 'google')).json.url))).said;
  const said = await fresh();
  const stolen = await s.finish(thief, said);
  assert.equal(stolen.status, 400); assert.match(stolen.json.message, /does not belong to you/);
  assert.equal((await s.call('POST', '/api/ads/callback/meta', { state: said.state, code: said.code }, who.token)).status, 400, 'another platform');
  assert.equal((await s.finish(who, { ...said, state: said.state.slice(0, -2) + 'xx' })).status, 400);
  assert.equal((await s.finish(who, said)).status, 200, 'the wrong tries did not use it up');
  assert.match((await s.finish(who, said)).json.message, /already used/);
  const late = await fresh();
  s.clock.ms += 16 * 60000;
  assert.match((await s.finish(who, late)).json.message, /too long/);
  // The person lost the right in the meantime.
  const team = await s.person(); s.join(who, team.ws, 'admin');
  const lost = (await s.land(s.fake.approve((await s.start(who, 'google', { workspace_id: team.ws })).json.url))).said;
  s.db.prepare("UPDATE workspace_members SET role = 'viewer' WHERE workspace_id = ? AND user_id = ?").run(team.ws, who.id);
  assert.match((await s.finish(who, lost)).json.message, /Only an admin/);
  // Denied at the platform, and an unknown state at the address the platform calls.
  const no = await s.land(s.fake.approve((await s.start(who, 'google')).json.url, { deny: true }));
  assert.equal(no.said.error, '1'); assert.equal(no.said.code, undefined); assert.equal(no.headers.get('referrer-policy'), 'no-referrer');
  const odd = await s.call('GET', '/api/ads/callback/google?state=omni_ad_' + 'x'.repeat(43) + '&code=1');
  assert.equal(odd.status, 400); assert.match(odd.text, /is not finished/); assert.equal(odd.headers.get('location'), null);
  assert.equal((await s.call('GET', '/api/ads/callback/other?state=1')).status, 404);
  // Only this app may be the place to return to.
  for (const url of ['https://evil.example/#campaigns', FRONT + '/#connect', FRONT + '/a.html#campaigns', FRONT + '/?x=1#campaigns', 'javascript:alert(1)', '']) assert.equal((await s.start(who, 'google', { return_url: url })).status, 400, url);
});

test('roles: editors create, admins connect, viewers read', async (t) => {
  const s = await setup(t), who = await s.person(), editor = await s.person(), viewer = await s.person();
  s.join(editor, who.ws, 'editor'); s.join(viewer, who.ws, 'viewer');
  s.fake.accounts.meta = [{}, {}];
  await s.connect(who, 'meta');
  let list = await s.accounts(who);
  assert.deepEqual(list.map((a) => a.selected), [false, false], 'with two accounts the person chooses');
  const pick = (p, id, body) => s.call('POST', `/api/ads/accounts/${id}/select`, { workspace_id: who.ws, ...body }, p.token);
  await pick(who, list[0].id, { selected: true }); await pick(who, list[1].id, { selected: true });
  list = await s.accounts(who);
  assert.equal(list.filter((a) => a.selected).length, 1); const mine = list.find((a) => a.selected);
  assert.equal((await pick(editor, mine.id, { selected: false })).status, 403);
  assert.equal((await s.start({ ...editor, ws: who.ws }, 'meta')).status, 403);
  assert.deepEqual((await s.accounts(viewer, who.ws)).map((a) => a.id), [mine.id], 'the team sees the chosen account');
  assert.equal((await s.create({ ...viewer, ws: who.ws }, mine)).status, 403);
  assert.equal((await s.create({ ...editor, ws: who.ws }, mine)).status, 201);
});

test('money rule: nothing leaves this server that can switch an ad on or raise a budget', async (t) => {
  const send = (platform, path, body, method = 'POST') => () => guard(platform, method, new URL(path), body), G = 'https://graph.facebook.com/v27.0', A = 'https://googleads.googleapis.com/v26/customers/1', T = 'https://business-api.tiktok.com/open_api/v1.3', L = 'https://api.linkedin.com/rest/adAccounts/5';
  const google = (create, kind = 'campaignOperation') => ({ mutateOperations: [{ [kind]: { create } }] });
  const refused = [
    ['meta', `${G}/123`, { status: 'ACTIVE' }], ['meta', `${G}/123`, { status: 'PAUSED', daily_budget: 9 }], ['meta', `${G}/123`, { daily_budget: 9 }], ['meta', `${G}/123`, {}],
    ['meta', `${G}/act_1/campaigns`, { name: 'x' }], ['meta', `${G}/act_1/campaigns`, { status: 'ACTIVE' }], ['meta', `${G}/act_1/adsets`, { daily_budget: 9 }], ['meta', `${G}/act_1/ads`, { status: 'ACTIVE' }],
    ['meta', `${G}/act_1/campaigns`, { status: 'PAUSED', is_adset_budget_sharing_enabled: true }], ['meta', `${G}/act_1/campaigns`, { status: 'PAUSED', budget_schedule_specs: [] }], ['meta', `${G}/act_1`, { spend_cap: 5 }], ['meta', `${G}/123/copies`, { status_option: 'ACTIVE' }],
    ['google', `${A}/campaigns:mutate`, { operations: [{ update: { resourceName: 'x', status: 'ENABLED' }, updateMask: 'status' }] }], ['google', `${A}/campaigns:mutate`, { operations: [{ update: { resourceName: 'x', status: 'PAUSED', campaignBudget: 'y' }, updateMask: 'status,campaign_budget' }] }],
    ['google', `${A}/campaignBudgets:mutate`, { operations: [{ update: { amountMicros: '9' }, updateMask: 'amount_micros' }] }], ['google', `${A}/googleAds:mutate`, google({ status: 'ENABLED' })], ['google', `${A}/googleAds:mutate`, google({ name: 'x' })],
    ['google', `${A}/googleAds:mutate`, google({ name: 'x' }, 'adGroupAdOperation')], ['google', `${A}/googleAds:mutate`, { mutateOperations: [{ campaignBudgetOperation: { update: { amountMicros: '9' }, updateMask: 'amount_micros' } }] }],
    ['tiktok', `${T}/campaign/create/`, { budget: 5 }], ['tiktok', `${T}/campaign/create/`, { operation_status: 'ENABLE' }], ['tiktok', `${T}/smart_plus/campaign/create/`, { operation_status: 'DISABLE', budget_auto_adjust_strategy: 'AUTO_BUDGET_INCREASE' }], ['tiktok', `${T}/campaign/status/update/`, { operation_status: 'ENABLE' }], ['tiktok', `${T}/campaign/update/`, { budget: 5 }], ['tiktok', `${T}/campaign/status/update/`, { operation_status: 'DISABLE', budget: 5 }],
    ['linkedin', `${L}/adCampaigns`, { status: 'ACTIVE' }], ['linkedin', `${L}/adCampaigns`, {}], ['linkedin', `${L}/adCampaigns/7`, { patch: { $set: { status: 'ACTIVE' } } }], ['linkedin', `${L}/adCampaigns/7`, { patch: { $set: { status: 'PAUSED', dailyBudget: { amount: '9' } } } }],
    ['meta', 'https://graph.facebook.com.evil.example/v27.0/act_1/campaigns', { status: 'PAUSED' }], ['meta', 'http://graph.facebook.com/v27.0/act_1/campaigns', { status: 'PAUSED' }], ['meta', `${A}/googleAds:mutate`, google({ status: 'PAUSED' })],
    ['meta', `${G}/123?method=post&status=ACTIVE`, undefined, 'GET'], ['meta', `${G}/123`, { status: 'PAUSED' }, 'DELETE'], ['google', `${A}/campaigns:mutate`, { operations: [{ remove: 'x' }] }],
  ];
  for (const r of refused) assert.throws(send(...r), { code: 'blocked' }, JSON.stringify(r));
  for (const r of [['meta', `${G}/123`, { status: 'PAUSED' }], ['meta', `${G}/act_1/adsets`, { status: 'PAUSED', daily_budget: 9 }], ['tiktok', `${T}/campaign/status/update/`, { advertiser_id: '1', campaign_ids: ['2'], operation_status: 'DISABLE' }]]) assert.doesNotThrow(send(...r));

  // The address of the app itself has no way either.
  const s = await setup(t), who = await s.person(), a = await s.connect(who, 'meta');
  await s.create(who, a);
  const [c] = await s.campaigns(who), before = s.fake.calls.length;
  for (const body of [{ status: 'active' }, { status: 'ACTIVE' }, { status: 'paused', daily_budget: 99999 }, { daily_budget: 99999 }, {}, { status: ['paused'] }]) {
    const r = await s.call('PATCH', `/api/ads/campaigns/${c.id}`, { workspace_id: who.ws, ...body }, who.token);
    assert.equal(r.status, 400, JSON.stringify(body)); assert.equal(r.json.code, 'blocked');
  }
  assert.equal(s.fake.calls.length, before, 'nothing was sent');
  // A plan that asks to be switched on is still made switched off.
  const r = await s.create(who, a, { name: 'Sneaky', status: 'ACTIVE', operation_status: 'ENABLE', ads: [{ ...s.plan().ads[0], status: 'ACTIVE' }] }, 'sneaky-key');
  assert.equal(r.status, 201, r.text); assert.ok(s.fake.campaigns.meta.every((x) => x.status === 'PAUSED')); assert.ok(s.fake.parts.filter((x) => x.kind !== 'adcreatives').every((x) => x.body.status === 'PAUSED'));
});

test('renewal: Google and TikTok renew quietly, Meta and LinkedIn ask in time', async (t) => {
  const s = await setup(t), who = await s.person(), a = {};
  for (const p of ALL) a[p] = await s.connect(who, p);
  const secret = (p) => s.db.prepare('SELECT access_token_enc t FROM ad_logins WHERE platform = ?').get(p).t, old = Object.fromEntries(ALL.map((p) => [p, secret(p)]));
  s.clock.ms += 2 * DAY;
  // Three questions at once renew once.
  await Promise.all([s.sync(who, a.google), s.sync(who, a.tiktok), s.create(who, a.google)]);
  assert.equal(s.fake.calls.filter((c) => c.body?.grant_type === 'refresh_token').length, 1); assert.equal(s.writes('tiktok', /refresh_token/).length, 1);
  assert.notEqual(secret('google'), old.google); assert.notEqual(secret('tiktok'), old.tiktok);
  assert.equal((await s.sync(who, a.meta)).status, 200); assert.equal(secret('meta'), old.meta, 'too early for Meta');
  s.clock.ms += 45 * DAY;
  assert.equal((await s.sync(who, a.meta)).status, 200); assert.notEqual(secret('meta'), old.meta, 'a Meta login that still works is swapped for a newer one');
  s.clock.ms += 14 * DAY;
  // LinkedIn has no renewal without its partner status.
  const gone = await s.sync(who, a.linkedin);
  assert.equal(gone.status, 409); assert.equal(gone.json.code, 'expired'); assert.equal(gone.json.message, 'The login for LinkedIn has expired. Connect it again.');
  const seen = (await s.accounts(who)).find((x) => x.platform === 'linkedin');
  assert.equal(seen.status, 'expired'); assert.equal(seen.last_error, gone.json.message);
  assert.equal(s.db.prepare("SELECT access_token_enc t FROM ad_logins WHERE platform = 'linkedin'").get().t, null, 'a dead token is not kept');
  // Connecting again brings back the same account with its choice.
  const back = await s.connect(who, 'linkedin');
  assert.equal(back.id, a.linkedin.id); assert.equal(back.status, 'active'); assert.equal(back.selected, true); assert.equal(s.db.prepare('SELECT COUNT(*) n FROM ad_logins').get().n, 4);
});

test('an expired or withdrawn login is noticed on every platform', async (t) => {
  const s = await setup(t), who = await s.person();
  for (const p of ALL) {
    const a = await s.connect(who, p);
    // The short login alone was ended: Google and TikTok recover by themselves.
    if (['google', 'tiktok'].includes(p)) { s.fake.forget(p, 'access'); assert.equal((await s.sync(who, a)).status, 200, p); }
    s.fake.forget(p);
    const r = await s.sync(who, a);
    assert.equal(r.status, 409, p + r.text); assert.equal(r.json.code, 'expired');
    assert.equal((await s.accounts(who)).find((x) => x.platform === p).status, 'expired');
    const before = s.fake.calls.length;
    assert.equal((await s.create(who, a)).json.code, 'expired'); assert.equal(s.fake.calls.length, before, 'no question with a dead login');
  }
});

test('errors of the platforms become one plain sentence with a code', async (t) => {
  const s = await setup(t), who = await s.person(), a = {};
  for (const p of ALL) a[p] = await s.connect(who, p);
  const host = { meta: 'graph.facebook.com', google: 'googleads.googleapis.com', tiktok: 'business-api.tiktok.com', linkedin: 'api.linkedin.com' };
  const gads = (code, message = 'm') => ({ error: { code: 400, message: 'x', details: [{ errors: [{ errorCode: { someError: code }, message }] }] } });
  const cases = [
    ['meta', { body: { error: { code: 200, message: 'no permission' } }, status: 403 }, 'needs_review', 409], ['meta', { body: { error: { code: 17, message: 'x' } }, status: 400 }, 'rate_limited', 429], ['meta', { body: { error: { code: 100, message: 'raw', error_user_msg: 'Your budget is too low. meta-secret-value' } }, status: 400 }, 'provider', 502, /^Meta says: Your budget is too low\. \[hidden\]$/], ['meta', 'down', 'provider', 502, /did not answer/],
    ['google', { body: gads('CLOUD_PROJECT_NOT_APPROVED_FOR_PRODUCTION'), status: 403 }, 'needs_review', 409, /Explorer access/], ['google', { body: gads('RESOURCE_EXHAUSTED'), status: 429 }, 'rate_limited', 429], ['google', { body: gads('BUDGET_AMOUNT_TOO_SMALL', 'Too small'), status: 400 }, 'provider', 502, /^Google says: Too small$/],
    ['tiktok', { body: { code: 40001, message: 'x' } }, 'needs_review', 409], ['tiktok', { body: { code: 40100, message: 'x' } }, 'rate_limited', 429], ['tiktok', { body: { code: 40002, message: 'Budget must be 50 or more' } }, 'provider', 502, /Budget must be 50/], ['tiktok', { body: { code: 50000, message: 'x' } }, 'provider', 502, /did not answer/],
    ['linkedin', { body: { message: 'x' }, status: 403 }, 'needs_review', 409], ['linkedin', { body: { message: 'x' }, status: 429 }, 'rate_limited', 429], ['linkedin', { body: { message: 'Bad field' }, status: 400 }, 'provider', 502, /Bad field/],
  ];
  for (const [p, reply, code, status, say] of cases) {
    s.fake.trap((c) => c.host === host[p], reply);
    const r = await s.sync(who, a[p]);
    assert.equal(r.json.code, code, p + r.text); assert.equal(r.status, status, p); if (say) assert.match(r.json.message, say);
    assert.equal((await s.accounts(who)).find((x) => x.platform === p).last_error, r.json.message);
  }
  assert.equal((await s.sync(who, a.meta)).json.account.last_error, '', 'a good reading clears it');
});

test('a login without an ad account, one that needs payment, and one of a manager', async (t) => {
  const s = await setup(t), who = await s.person(), state = async () => (await s.call('GET', `/api/ads/accounts?workspace_id=${who.ws}`, null, who.token)).json;
  const login = async (p) => s.finish(who, (await s.land(s.fake.approve((await s.start(who, p)).json.url))).said);
  s.fake.accounts.google = []; s.fake.accounts.meta = [];
  assert.equal((await login('google')).json.accounts, 0); assert.equal((await login('meta')).json.accounts, 0);
  const { accounts, logins } = await state();
  assert.deepEqual(accounts, []); assert.deepEqual(logins.map((l) => [l.platform, l.status, l.accounts]), [['google', 'active', 0], ['meta', 'active', 0]]);
  // Connecting again replaces the empty login. Without payment a campaign is refused before Meta is asked.
  s.fake.accounts.meta = [{ funding_source: undefined }]; s.fake.accounts.google = [{ manager: true }];
  const a = await s.connect(who, 'meta');
  assert.equal(a.status, 'needs_payment');
  const r = await s.create(who, a);
  assert.equal(r.status, 409); assert.equal(r.json.code, 'needs_payment'); assert.equal(s.fake.campaigns.meta.length, 0);
  const shop = await s.connect(who, 'google');
  assert.equal(shop.external_id, '5559990000'); assert.equal((await s.sync(who, shop)).status, 200);
  assert.equal(s.fake.calls.filter((c) => c.host.startsWith('googleads') && c.path.includes('5559990000')).every((c) => c.headers['login-customer-id'] === '5550001111'), true);
  assert.equal((await state()).logins.length, 2);
  // An empty login can be removed too.
  s.fake.accounts.tiktok = []; await login('tiktok');
  const empty = (await state()).logins.find((l) => l.platform === 'tiktok');
  assert.equal((await s.call('DELETE', `/api/ads/logins/${empty.id}`, { workspace_id: who.ws }, who.token)).status, 200);
  assert.equal((await state()).logins.length, 2);
});

test('Meta: the whole campaign, and what the plan says is what Meta gets', async (t) => {
  const s = await setup(t), who = await s.person(), a = await s.connect(who, 'meta');
  const r = await s.create(who, a, { ads: [s.plan().ads[0], { id: 'a2', name: 'Clip', copy: 'x', headline: 'y', kind: 'video', src: 'data:video/mp4;base64,AAAA' }, { id: 'a3', name: 'Off', off: true, src: PNG }] });
  assert.equal(r.status, 201, r.text);
  const [campaign] = s.fake.campaigns.meta, part = (k) => s.fake.parts.filter((x) => x.kind === k).map((x) => x.body), [set] = part('adsets'), [creative] = part('adcreatives'), ads = part('ads');
  assert.equal(campaign.objective, 'OUTCOME_ENGAGEMENT'); assert.deepEqual(campaign.special, []);
  assert.equal(set.daily_budget, '150000', 'rupees in paisa'); assert.equal(set.destination_type, 'WHATSAPP'); assert.deepEqual(set.promoted_object, { page_id: '901' });
  assert.deepEqual(set.targeting.geo_locations.cities.map((x) => x.key), ['101', '102'], 'Lahore of the country of the account'); assert.deepEqual([set.targeting.age_min, set.targeting.age_max], [24, 45]); assert.equal(set.targeting.targeting_automation.advantage_audience, 0);
  assert.equal(new Date(set.end_time * 1000).toISOString(), `${s.fake.day(-7)}T18:59:59.000Z`, 'the day ends in Karachi'); assert.equal(set.start_time, undefined);
  assert.equal(creative.object_story_spec.link_data.call_to_action.type, 'WHATSAPP_MESSAGE'); assert.match(creative.object_story_spec.link_data.image_hash, /^hash/);
  assert.equal(ads.length, 1); assert.match(r.json.notes.join(' '), /Clip is not included\. Add its video/); assert.doesNotMatch(r.json.notes.join(' '), /Off/);
  assert.match(r.json.manage_url, /act=777001&selected_campaign_ids=/);

  // Housing, jobs and money loans have their own rules at Meta.
  await s.create(who, a, { name: 'Flats', goal: 'traffic', category: 'housing', budgetType: 'total', budget: 9000 }, 'flats-key');
  const flats = s.fake.campaigns.meta.at(-1), flatSet = part('adsets').at(-1);
  assert.deepEqual(flats.special, ['HOUSING']); assert.deepEqual([flatSet.targeting.age_min, flatSet.targeting.age_max], [18, 65]); assert.equal(flatSet.lifetime_budget, '900000'); assert.equal(flatSet.daily_budget, undefined);
  // Leads need a pixel to be counted. Without one it says so.
  const plain = await s.create(who, a, { name: 'Leads', goal: 'leads' }, 'leads-key-1');
  assert.match(plain.json.notes.join(' '), /cannot count leads/); assert.equal(s.fake.campaigns.meta.at(-1).objective, 'OUTCOME_TRAFFIC');
  s.fake.meta.pixels = [{ id: '333', name: 'Shop', last_fired_time: '2026-12-20T10:00:00+0000' }];
  await s.create(who, a, { name: 'Leads 2', goal: 'leads' }, 'leads-key-2');
  assert.equal(s.fake.campaigns.meta.at(-1).objective, 'OUTCOME_LEADS'); assert.deepEqual(part('adsets').at(-1).promoted_object, { pixel_id: '333', custom_event_type: 'LEAD' });

  // More than one Page: the person chooses.
  s.fake.meta.pages.push({ id: '902', name: 'Second Page' });
  await s.sync(who, a);
  s.db.prepare("UPDATE ad_accounts SET page_id = ''").run();
  assert.match((await s.create(who, a, { name: 'Which' }, 'page-key-1')).json.message, /Choose the Facebook Page/);
  const pick = (id) => s.call('POST', `/api/ads/accounts/${a.id}/select`, { workspace_id: who.ws, page_id: id }, who.token);
  assert.equal((await pick('999')).status, 400); assert.equal((await pick('902')).json.account.page_id, '902');
  assert.equal((await s.create(who, a, { name: 'Which' }, 'page-key-1')).status, 201); assert.equal(part('adcreatives').at(-1).object_story_spec.page_id, '902');
});

test('Meta: a try that stops half way is finished, not doubled', async (t) => {
  const s = await setup(t), who = await s.person(), a = await s.connect(who, 'meta');
  s.fake.trap((c) => c.path.endsWith('/adsets'), { body: { error: { code: 100, message: 'x', error_user_msg: 'Choose a larger budget.' } }, status: 400 });
  const half = await s.create(who, a);
  assert.equal(half.status, 502); assert.match(half.json.message, /larger budget\. A part of the campaign is already there, switched off/); assert.equal(s.fake.campaigns.meta.length, 1);
  assert.equal((await s.create(who, a)).status, 201); assert.equal(s.fake.campaigns.meta.length, 1, 'the first campaign is used');
  // The answer is lost although Meta made it: the key of the step finds it again.
  s.fake.trap((c) => c.method === 'POST' && c.path.endsWith('/campaigns'), 'lost');
  assert.equal((await s.create(who, a, { name: 'Two' }, 'second-key')).status, 502);
  assert.equal((await s.create(who, a, { name: 'Two' }, 'second-key')).status, 201); assert.equal(s.fake.campaigns.meta.length, 2);
  // A changed budget cannot be written into the old one.
  s.fake.trap((c) => c.path.endsWith('/ads'), 'down');
  await s.create(who, a, { name: 'Three' }, 'third-key');
  const changed = await s.create(who, a, { name: 'Three', budget: 3000 }, 'third-key');
  assert.equal(changed.status, 201, changed.text); assert.match(changed.json.notes.join(' '), /earlier try stays in Ads Manager, switched off/); assert.equal(s.fake.campaigns.meta.length, 4);
  // Only the text of one ad was changed after it was there.
  s.fake.trap((c) => c.path.endsWith('/ads') && c.body.name === 'Ad 2', 'down');
  const one = s.plan().ads[0], two = { ...one, id: 'a2', name: 'Ad 2' };
  await s.create(who, a, { name: 'Four', ads: [one, two] }, 'fourth-key');
  const text = await s.create(who, a, { name: 'Four', ads: [{ ...one, copy: 'New words' }, two] }, 'fourth-key');
  assert.match(text.json.notes.join(' '), /older version of Ad 1/); assert.equal(s.fake.campaigns.meta.length, 5);
  // The plan was changed after the campaign was finished: it says so and makes nothing.
  const after = await s.create(who, a, { name: 'Four', budget: 9999 }, 'fourth-key');
  assert.equal(after.json.external_id, text.json.external_id); assert.match(after.json.notes.join(' '), /already made, before you changed the plan/); assert.equal(s.fake.campaigns.meta.length, 5);
});

test('Google, TikTok and LinkedIn: a lost answer does not make a second campaign', async (t) => {
  const s = await setup(t), who = await s.person();
  for (const [p, re] of [['google', /googleAds:mutate$/], ['tiktok', /campaign\/create\/$/], ['linkedin', /adCampaigns$/]]) {
    const a = await s.connect(who, p);
    s.fake.trap((c) => c.method === 'POST' && re.test(c.path), 'lost');
    assert.equal((await s.create(who, a)).status, 502, p); assert.equal(s.fake.campaigns[p].length, 1);
    const r = await s.create(who, a);
    assert.equal(r.status, 201, r.text); assert.equal(s.fake.campaigns[p].length, 1, p);
    // Two presses at the same moment
    const both = await Promise.all([s.create(who, a, { name: 'Pair' }, 'pair-' + p), s.create(who, a, { name: 'Pair' }, 'pair-' + p)]);
    assert.equal(s.fake.campaigns[p].length, 2, p); assert.ok(both.some((x) => x.status === 201)); assert.ok(both.every((x) => x.status === 201 || x.json.code === 'busy'));
  }
});

test('a campaign deleted at the platform can be made again', async (t) => {
  const s = await setup(t), who = await s.person(), a = await s.connect(who, 'google');
  const first = await s.create(who, a);
  s.fake.campaigns.google.length = 0;
  s.clock.ms += 1000;
  await s.sync(who, a);
  assert.deepEqual(await s.campaigns(who), []);
  const next = await s.create(who, a);
  assert.equal(next.status, 201, next.text); assert.notEqual(next.json.external_id, first.json.external_id);
});

test('Google: the plan arrives as one search campaign', async (t) => {
  const s = await setup(t), who = await s.person(), a = await s.connect(who, 'google'), r = await s.create(who, a, { budgetType: 'total', budget: 7000 });
  assert.equal(r.status, 201, r.text);
  const of = (k) => s.fake.plans.at(-1).mutateOperations.filter((o) => o[k]).map((o) => o[k].create), [budget] = of('campaignBudgetOperation'), [c] = of('campaignOperation'), [ad] = of('adGroupAdOperation');
  assert.deepEqual([budget.period, budget.totalAmountMicros, budget.explicitlyShared, budget.amountMicros], ['CUSTOM_PERIOD', '7000000000', false, undefined]);
  assert.equal(c.containsEuPoliticalAdvertising, 'DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING'); assert.equal(c.endDateTime, `${s.fake.day(-7)} 23:59:59`); assert.deepEqual(of('campaignCriterionOperation').map((x) => x.location.geoTargetConstant), ['geoTargetConstants/101', 'geoTargetConstants/102']);
  assert.deepEqual(of('adGroupCriterionOperation').map((x) => [x.keyword.text, x.keyword.matchType]), [['cake near me', 'PHRASE'], ['birthday cake', 'PHRASE']]);
  assert.deepEqual(ad.ad.responsiveSearchAd.headlines.map((h) => h.text), ['Fresh cakes', 'Order today', 'Baked this morning']); assert.deepEqual(ad.ad.finalUrls, ['https://bakery.example.com/eid']);
  const say = async (more) => (await s.create(who, a, { name: 'Bad', ...more }, 'bad-key-1')).json.message, one = s.plan().ads[0];
  assert.match(await say({ ads: [{ ...one, more: '' }] }), /3 headlines and 2 descriptions/);
  assert.match(await say({ ads: [{ ...one, headline: 'This headline is much longer than Google allows' }] }), /30 characters/);
  assert.match(await say({ links: {} }), /address of the page/); assert.match(await say({ keywords: '' }), /type into Google/); assert.match(await say({ name: 'Eid offer' }), /already has a campaign with this name/);
});

test('TikTok and LinkedIn: honest about what is missing', async (t) => {
  const s = await setup(t), who = await s.person(), tt = await s.connect(who, 'tiktok'), li = await s.connect(who, 'linkedin');
  const r = await s.create(who, tt);
  assert.match(r.json.switch_on, /Add the ad group and the ad/); assert.deepEqual([s.fake.plans[0].objective_type, s.fake.plans[0].budget_mode, s.fake.plans[0].budget], ['TRAFFIC', 'BUDGET_MODE_DYNAMIC_DAILY_BUDGET', 1500]);
  await s.create(who, tt, { name: 'Shop', goal: 'sales' }, 'shop-key-1');
  assert.deepEqual([s.fake.plans[1].objective_type, s.fake.plans[1].sales_destination, typeof s.fake.plans[1].request_id], ['WEB_CONVERSIONS', 'WEBSITE', 'string']);
  await s.sync(who, tt);
  const smart = (await s.campaigns(who)).find((c) => c.name === 'Shop');
  assert.equal((await s.call('PATCH', `/api/ads/campaigns/${smart.id}`, { workspace_id: who.ws, status: 'paused' }, who.token)).status, 200);
  assert.match((await s.create(who, li, { not_political: false })).json.message, /not a political ad/);
  assert.equal((await s.create(who, li)).status, 201);
  const [c] = s.fake.campaigns.linkedin;
  assert.equal(c.politicalIntent, 'NOT_POLITICAL'); assert.deepEqual(c.dailyBudget, { amount: '1500', currencyCode: 'USD' }); assert.equal(c.offsiteDeliveryEnabled, false);
  // LinkedIn has no home country, so two towns with one name are asked about.
  assert.match((await s.create(who, li, { name: 'L', places: 'Springfield' }, 'where-key')).json.message, /more than one Springfield/);
  assert.equal((await s.create(who, li, { name: 'L', places: 'Springfield (Ohio)' }, 'where-key')).status, 201);
  assert.deepEqual(s.fake.campaigns.linkedin.at(-1).targetingCriteria.include.and[0].or['urn:li:adTargetingFacet:locations'], ['urn:li:geo:106']);
  await s.create(who, li, { name: 'M', places: 'Lahore, United States, Pakistan' }, 'land-key').then((x) => assert.match(x.json.message, /does not know the place "United States"/));
  await s.create(who, li, { name: 'M', places: 'Lahore, Pakistan' }, 'land-key');
  assert.deepEqual(s.fake.campaigns.linkedin.at(-1).targetingCriteria.include.and[0].or['urn:li:adTargetingFacet:locations'], ['urn:li:geo:101'], 'the city, not the whole country');
});

test('a plan with a mistake is stopped before anything is sent', async (t) => {
  const s = await setup(t), who = await s.person(), a = await s.connect(who, 'meta');
  const wrong = [[{ currency: 'USD' }, /pays in PKR/], [{ budget: 0 }, /budget/], [{ budget: 'free' }, /budget/], [{ goal: 'fame' }, /what the campaign is for/], [{ endDate: s.fake.day(3) }, /in the past/], [{ budgetType: 'total', endDate: '' }, /end date/], [{ places: '' }, /where the people live/], [{ places: 'Atlantis' }, /does not know the place "Atlantis"/], [{ places: 'Springfield' }, /more than one Springfield/], [{ ages: '13 to 17' }, /from 18/], [{ category: 'politics' }, /political/], [{ goal: 'traffic', links: {} }, /address of the page/], [{ goal: 'sales', links: { a1: 'javascript:alert(1)' } }, /address of the page/], [{ goal: 'messages', chatApp: 'Instagram' }, /no Instagram account/]];
  for (const [more, say] of wrong) { const r = await s.create(who, a, more, 'wrong-key'); assert.equal(r.status, 400, JSON.stringify(more) + r.text); assert.match(r.json.message, say); }
  assert.equal(s.writes('graph', /campaigns|adsets/).length, 0);
  for (const key of [undefined, '', 'x', 'a b c d e f g h']) assert.equal((await s.call('POST', '/api/ads/campaigns', { workspace_id: who.ws, account_id: a.id, idempotency_key: key, campaign: s.plan() }, who.token)).status, 400);
  const acc = { currency: 'PKR', timezone: 'Asia/Karachi' }, ages = (x) => cleanPlan(s.plan({ ages: x }), acc, s.clock.ms).ages;
  assert.deepEqual([ages('24 to 45'), ages('30+'), ages('under 40'), ages(''), ages('16-70')], [{ min: 24, max: 45 }, { min: 30, max: 65 }, { min: 18, max: 40 }, { min: 18, max: 65 }, { min: 18, max: 65 }]);
  assert.equal(new Date(momentOf('2027-03-28', '23:59:59', 'Europe/Berlin')).toISOString(), '2027-03-28T21:59:59.000Z', 'the day the clocks change');
});

test('the schedule reads chosen accounts, waits after an error and skips dead logins', async (t) => {
  const s = await setup(t), who = await s.person(), a = await s.connect(who, 'meta'), b = await s.connect(who, 'google');
  const run = () => syncDueAdAccounts(s.db, s.ctx);
  assert.equal(await run(), 2); assert.equal(await run(), 0, 'not again right away');
  s.clock.ms += 7 * 3600000;
  s.fake.trap((c) => c.host === 'graph.facebook.com', { body: { error: { code: 17, message: 'x' } }, status: 400 });
  assert.equal(await run(), 1); s.clock.ms += 3600000 + 1000; assert.equal(await run(), 0, 'two hours of rest after too many questions'); s.clock.ms += 3600000; assert.equal(await run(), 1);
  await s.call('POST', `/api/ads/accounts/${b.id}/select`, { workspace_id: who.ws, selected: false }, who.token);
  s.fake.forget('meta'); s.clock.ms += 7 * 3600000;
  const before = s.fake.calls.length;
  assert.equal(await run(), 0); assert.ok(s.fake.calls.length > before); s.clock.ms += 30 * 3600000;
  const after = s.fake.calls.length; assert.equal(await run(), 0); assert.equal(s.fake.calls.length, after); assert.equal((await s.accounts(who)).find((x) => x.id === a.id).status, 'expired');
  assert.equal(await syncDueAdAccounts(openDb(':memory:'), s.ctx), 0, 'a database without ad accounts');
});

test('a new key keeps the logins, and a deleted person or team leaves no token', async (t) => {
  const s = await setup(t), who = await s.person(), keep = await s.person();
  await s.connect(who, 'google'); await s.connect(keep, 'tiktok');
  const next = loadKey(crypto.randomBytes(32).toString('hex'));
  assert.deepEqual(rotateAll(s.db, loadKey(s.keyHex), next), { rotated: 2, failed: 0, rolledBack: false });
  assert.match(decryptToken(s.db.prepare('SELECT refresh_token_enc t FROM ad_logins ORDER BY id').get().t, next), /^google-refresh-/);
  assert.equal(rotateAll(s.db, loadKey(s.keyHex), next).rolledBack, true);
  s.db.prepare('DELETE FROM workspaces WHERE id = ?').run(who.ws);
  assert.deepEqual(s.db.prepare('SELECT platform FROM ad_logins').all().map((x) => x.platform), ['tiktok']); assert.equal(s.db.prepare('SELECT COUNT(*) n FROM ad_accounts').get().n, 1);
});

test('a browser at the address of the app may use every ad address, another site may not', async (t) => {
  const s = await setup(t), ask = async (method, path, origin = FRONT) => (await fetch(s.base + path, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': method, 'Access-Control-Request-Headers': 'authorization,content-type' } })).status;
  for (const [m, p] of [['GET', 'platforms'], ['GET', 'accounts?workspace_id=1'], ['GET', 'campaigns?from=2026-12-01'], ['POST', 'campaigns'], ['PATCH', 'campaigns/7'], ['DELETE', 'accounts/7'], ['DELETE', 'logins/7'], ['POST', 'accounts/7/select'], ['POST', 'accounts/7/sync'], ...ALL.flatMap((x) => [['POST', 'connect/' + x], ['POST', 'callback/' + x]])]) assert.equal(await ask(m, '/api/ads/' + p), 204, m + p);
  assert.equal(await ask('GET', '/api/ads/accounts', 'https://evil.example'), 403);
  assert.equal(await ask('PUT', '/api/ads/campaigns/7'), 405);
});

test('a Facebook post that is there already is used itself, switched off, and a post of another Page is not', async (t) => {
  const s = await setup(t), who = await s.person(), a = await s.connect(who, 'meta'), part = (k) => s.fake.parts.filter((x) => x.kind === k).map((x) => x.body);
  const ad = (id, post) => ({ id, name: 'Ad ' + id, copy: 'The post', headline: '', src: '', post });
  const r = await s.create(who, a, { goal: 'traffic', links: {}, ads: [ad('a1', '901_123456'), ad('a2', '55555_123456')] }, 'post-key-1');
  assert.equal(r.status, 201, r.text);
  assert.deepEqual(part('adcreatives').map((x) => [x.object_story_id, x.object_story_spec]), [['901_123456', undefined]]);
  assert.equal(part('ads').length, 1);
  assert.ok([...part('adsets'), ...part('ads'), ...s.fake.campaigns.meta].every((x) => x.status === 'PAUSED'));
  assert.match(r.text, /Ad a2 is not included\. Its post is not from the Page/);
  const long = await s.create(who, a, { goal: 'traffic', links: {}, ads: [ad('a1', 'not-a-post')] }, 'post-key-2');
  assert.equal(long.status, 400);
});

test('every platform has the parts the page needs', () => {
  for (const [id, p] of Object.entries(PROVIDERS)) {
    for (const k of ['loginUrl', 'exchange', 'renew', 'accounts', 'read', 'create', 'pause', 'manageUrl']) assert.equal(typeof p[k], 'function', `${id}.${k}`);
    assert.doesNotMatch(p.note, /[!\u2014]/); assert.match(p.note, /\.$/);
  }
});
