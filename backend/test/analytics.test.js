const { bindAnalyticsFixture } = require('./analytics-fixture');
// Analytics tests: har platform summary, filter, CSV, live hook (not connected + mock source)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

let server, base, token, db, feedCalls=0;
const today = new Date().toISOString().slice(0, 10);
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, {
    jwtSecret: 'test-secret',
    fetchImpl: async () => (feedCalls++, {
      ok: true,
      json: async () => ({
        platforms: [
          { platform: 'Instagram', date: today, followers: 6500, reach: 9000, engagement: 450, posts_count: 4 },
          { platform: 'Ghalat Platform', followers: 10 },
        ],
      }),
    }),
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const reg = await fetch(base + '/api/auth/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'analytics@test.pk', password: 'password123' }),
  });
  token = (await reg.json()).token;
});
after(() => { server.close(); delete process.env.ANALYTICS_API_URL; delete process.env.ANALYTICS_API_KEY; });

const call = async (method, path, body, actor=token) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${actor}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = {};
  try { json = JSON.parse(text); } catch { /* CSV */ }
  return { status: res.status, json, text, type: res.headers.get('content-type') || '' };
};

test('analytics record engagement/posts/source ke saath save hota hai', async () => {
  assert.strictEqual((await call('POST', '/api/analytics',
    { date: daysAgo(10), platform: 'Instagram', followers: 5900, reach: 8000, engagement: 320, posts_count: 3 })).status, 201);
  assert.strictEqual((await call('POST', '/api/analytics',
    { date: today, platform: 'Instagram', followers: 6200, reach: 9500, engagement: 475, posts_count: 5 })).status, 201);
  assert.strictEqual((await call('POST', '/api/analytics',
    { date: today, platform: 'TikTok', followers: 1200, reach: 20000, engagement: 2000, posts_count: 7 })).status, 201);
  assert.strictEqual((await call('POST', '/api/analytics',
    { date: today, platform: 'Instagram', followers: 1, source: 'jhooti' })).status, 400);
});

test('summary: saaray 27 platforms, growth, totals, engagement rate', async () => {
  const r = await call('GET', '/api/analytics/summary');
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.json.platforms.length, 27);
  const ig = r.json.platforms.find((x) => x.platform === 'Instagram');
  assert.strictEqual(ig.latest.followers, 6200);
  assert.strictEqual(ig.growth, 300);
  assert.strictEqual(ig.engagementRate, 5);
  assert.strictEqual(ig.series.length, 2);
  const empty = r.json.platforms.find((x) => x.platform === 'Reddit');
  assert.strictEqual(empty.latest, null);
  assert.strictEqual(r.json.totals.followers, 7400);
  assert.strictEqual(r.json.totals.platformsWithData, 2);
  assert.strictEqual(r.json.live, false);
});

test('summary platform aur days filter', async () => {
  const one = await call('GET', '/api/analytics/summary?platform=TikTok');
  assert.strictEqual(one.json.platforms.length, 1);
  assert.strictEqual(one.json.platforms[0].platform, 'TikTok');
  const week = await call('GET', '/api/analytics/summary?days=7');
  const ig = week.json.platforms.find((x) => x.platform === 'Instagram');
  assert.strictEqual(ig.series.length, 1); // 10 din purana record range se bahar
  assert.strictEqual(ig.growth, null);
  assert.strictEqual((await call('GET', '/api/analytics/summary?platform=Nope')).status, 400);
  assert.strictEqual((await call('GET', '/api/analytics/summary?days=3')).status, 400);
});

test('GET /api/analytics platform filter', async () => {
  const r = await call('GET', '/api/analytics?platform=Instagram');
  assert.strictEqual(r.json.analytics.length, 2);
  assert.ok(r.json.analytics.every((x) => x.platform === 'Instagram'));
  assert.strictEqual((await call('GET', '/api/analytics?platform=Nope')).status, 400);
});

test('CSV export', async () => {
  const r = await call('GET', '/api/analytics/export.csv?platform=Instagram');
  assert.strictEqual(r.status, 200);
  assert.match(r.type, /text\/csv/);
  const lines = r.text.trim().split('\n');
  assert.strictEqual(lines[0], 'date,platform,account,followers,reach,engagement,posts,source');
  assert.strictEqual(lines.length, 3);
  assert.match(lines[2], /Instagram,,6200,9500,475,5,manual/);
});

test('live refresh: connect na ho to sach wala jawab, jhoota number nahi', async () => {
  delete process.env.ANALYTICS_API_URL; delete process.env.ANALYTICS_API_KEY;
  const r = await call('POST', '/api/analytics/refresh', {});
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.json.ok, false);
  assert.strictEqual(r.json.status, 'not_connected');
});

test('live refresh: source connect ho to record save, ghalat platform skip', async () => {
  process.env.ANALYTICS_API_URL = 'https://analytics.example.test/feed';
  process.env.ANALYTICS_API_KEY = 'test-key';
  bindAnalyticsFixture(db, token);
  db.prepare("UPDATE stats SET source = 'api' WHERE user_id = ? AND platform = 'Instagram' AND date = ?").run(Number(process.env.ANALYTICS_OWNER_USER_ID), today);
  const r = await call('POST', '/api/analytics/refresh', {});
  assert.strictEqual(r.json.ok, true);
  assert.deepStrictEqual(r.json.saved, ['Instagram']);
  assert.equal(r.json.records[0].row.followers, 6500);
  assert.strictEqual(r.json.skipped.length, 1);
  const s = await call('GET', '/api/analytics/summary?platform=Instagram');
  assert.strictEqual(s.json.platforms[0].latest.followers, 6500);
  assert.strictEqual(s.json.platforms[0].latest.source, 'api');
  // Sach fix: summary env honay par live nahi kehti, configured kehti hai
  assert.strictEqual(s.json.live, false);
  assert.strictEqual(s.json.configured, true);
});

test('CSV can filter exact account, search term and ordering without broadening scope', async () => {
  for (const row of [
    {date:daysAgo(1),platform:'Instagram',account:'@qa-Équipe',followers:12,reach:null,engagement:null,posts_count:0},
    {date:today,platform:'Instagram',account:'@qa-Équipe',followers:13,reach:0,engagement:null,posts_count:null},
    {date:today,platform:'Instagram',account:'@qa-other',followers:99,reach:43},
    {date:today,platform:'TikTok',account:'@qa-Équipe',followers:97,reach:55},
  ]) assert.equal((await call('POST','/api/analytics',row)).status,201);
  const filter=new URLSearchParams({platform:'Instagram',days:'7',account:'QA-Équipe',q:'equipe',sort:'reach'});
  const csv=await call('GET','/api/analytics/export.csv?'+filter);
  assert.equal(csv.status,200);
  const rows=csv.text.trim().split('\n').slice(1);
  assert.equal(rows.length,2);
  assert.match(rows[0],/Instagram,'@qa-Équipe,13,0,,,manual$/);
  assert.match(rows[1],/Instagram,'@qa-Équipe,12,,,0,manual$/);
  assert.equal((await call('GET','/api/analytics/export.csv?account=nomatch')).text.trim().split('\n').length,1);
  assert.equal((await call('GET','/api/analytics/export.csv?sort=invalid')).status,400);
  assert.equal((await call('GET','/api/analytics/export.csv?account=a&account=b')).status,400);
});

test('global provider must never reach distinct unbound users or overwrite manual metrics', async () => {
  const second = await call('POST', '/api/auth/register', { email:'second-analytics@example.test', password:'password123' });
  assert.equal(second.status, 201);
  const third = await call('POST', '/api/auth/register', { email:'third-analytics@example.test', password:'password123' });
  assert.equal(third.status, 201);
  delete process.env.ANALYTICS_OWNER_USER_ID;
  const calls = feedCalls;
  const rowCount = db.prepare('SELECT count(*) AS n FROM stats');
  const before = rowCount.get().n;
  for (const actor of [second.json.token, third.json.token]) {
    const refresh = await call('POST', '/api/analytics/refresh', {}, actor);
    assert.equal(refresh.json.status, 'not_connected');
    assert.equal(refresh.json.records, undefined);
    assert.equal((await call('GET', '/api/analytics/summary', undefined, actor)).json.configured, false);
  }
  assert.equal(feedCalls, calls);
  assert.equal(rowCount.get().n, before);
  process.env.ANALYTICS_OWNER_USER_ID=String(second.json.user.id);
  assert.equal((await call('POST', '/api/analytics/refresh', {}, second.json.token)).json.status, 'not_connected', 'bound but unverified remains blocked');
  bindAnalyticsFixture(db, second.json.token);
  const manual = await call('POST','/api/analytics',{date:today,platform:'Instagram',followers:14},second.json.token);
  assert.equal(manual.status,201);
  const refresh = await call('POST','/api/analytics/refresh',{},second.json.token);
  assert.equal(refresh.json.ok,false,'manual metric must be preserved');
  assert.deepEqual(refresh.json.records,[]);
  assert.equal(feedCalls,calls+1);
  assert.equal((await call('GET','/api/analytics?platform=Instagram',undefined,second.json.token)).json.analytics[0].followers,14);
  assert.equal((await call('POST','/api/analytics/refresh',{},third.json.token)).json.status,'not_connected');
  assert.equal(feedCalls,calls+1);
});
