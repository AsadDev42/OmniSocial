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
const { signToken } = require('../src/auth');
const { encryptToken } = require('../src/crypto-box');
const { LIVE_ANALYTICS_MIGRATION_SQL } = require('../src/live-analytics');
const { createLiveAnalyticsRouter } = require('../src/live-analytics-routes');
const { getAdapter } = require('../src/channels/registry');
const { idFromLink, parseLink } = require('../src/post-results');

const TOKEN = 'test-token-that-must-never-come-back';
const PUBLIC_LOOKUP = async () => [{ address: '140.82.121.6', family: 4 }];

// A small OmniSocial server with a fake platform behind it. No real platform is called.
async function world(deps = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-post-results-'));
  const db = openDb(path.join(dir, 'test.db'));
  db.exec(LIVE_ANALYTICS_MIGRATION_SQL);
  const jwtSecret = crypto.randomBytes(32).toString('hex');
  const encryptionKey = crypto.randomBytes(32);
  let now = new Date('2026-12-23T10:00:00.000Z');
  const app = express();
  app.use(createLiveAnalyticsRouter(db, {
    jwtSecret, encryptionKey, lookupImpl: PUBLIC_LOOKUP, now: () => now, resultLimits: { pauseMs: 0 },
    fetchImpl: async () => { throw new Error('No platform may be called in this test.'); },
    ...deps,
  }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;

  let n = 0;
  const person = (role = 'owner', workspaceId = null) => {
    n += 1;
    const id = Number(db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)').run(`p${n}@example.test`, 'x', `P${n}`).lastInsertRowid);
    const ws = workspaceId || Number(db.prepare('INSERT INTO workspaces (name, owner_id) VALUES (?, ?)').run(`W${n}`, id).lastInsertRowid);
    db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (?, ?, ?, ?, 'active')").run(ws, id, `p${n}@example.test`, role);
    return { id, ws, headers: { Authorization: `Bearer ${signToken({ sub: id, tv: 0 }, jwtSecret)}` } };
  };
  const connect = (who, platform, provider, handle, externalId = '', extra = {}) => Number(db.prepare(
    `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, external_account_id, status, access_token_enc, scopes, connected_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '2026-12-01 00:00:00')`
  ).run(who.ws, who.id, provider, platform, handle, externalId, extra.status || 'connected', extra.token === null ? null : encryptToken(TOKEN, encryptionKey)).lastInsertRowid);
  const post = (who, platform, { team = true, account = '', status = 'posted', release = null, reach = 0, saves = 0, clicks = 0, date = '2026-12-20' } = {}) => Number(db.prepare(
    `INSERT INTO posts (user_id, workspace_id, platform, account, text, date, status, release_id, result_reach, result_saves, result_clicks)
     VALUES (?, ?, ?, ?, 'Hello', ?, ?, ?, ?, ?, ?)`
  ).run(who.id, team ? who.ws : null, platform, account, date, status, release, reach, saves, clicks).lastInsertRowid);
  const call = async (method, url, who, body) => {
    const res = await fetch(base + url, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...who.headers }, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    assert.ok(!text.includes(TOKEN), 'the login token never leaves the server');
    return { status: res.status, json: JSON.parse(text) };
  };
  return {
    db, person, connect, post, call,
    refresh: (who, posts, ws = who.ws) => call('POST', '/api/analytics/live/posts/refresh', who, { workspace_id: ws, posts }),
    row: (id) => db.prepare('SELECT * FROM posts WHERE id = ?').get(id),
    pass: (minutes) => { now = new Date(now.getTime() + minutes * 60000); },
    close: () => { server.close(); try { db.close(); } catch { /* closed */ } fs.rmSync(dir, { recursive: true, force: true }); },
  };
}

const json = (data, status = 200) => ({
  ok: status >= 200 && status < 300, status, headers: new Headers({ 'content-type': 'application/json' }),
  text: async () => JSON.stringify(data), json: async () => data,
});
// An adapter that answers from a list and counts how often it was asked.
function fakeAdapter(answers) {
  const calls = [];
  return { calls, resolver: () => ({
    fetchPostAnalytics: async (ctx, id) => { calls.push({ id, account: ctx.externalAccountId, token: ctx.accessToken }); const a = answers[id]; return typeof a === 'function' ? a() : a; },
  }) };
}

test('numbers arrive in the post, the source is remembered, and an hour must pass before the next read', async () => {
  const answers = { '17900000000000001': { ok: true, metrics: { reach: 1240, saves: 31, views: 2000, likes: 80, clicks: null } } };
  const fake = fakeAdapter(answers);
  const w = await world({ adapterResolver: fake.resolver });
  try {
    const owner = w.person();
    w.connect(owner, 'Instagram', 'instagram', '@shop', '17841400000000001');
    const id = w.post(owner, 'Instagram', { account: '@shop', release: '17900000000000001', reach: 5, clicks: 7 });

    const first = await w.refresh(owner, [{ ref: 'a', id }]);
    assert.equal(first.status, 200);
    const got = first.json.posts[0];
    assert.equal(got.status, 'read');
    assert.equal(got.from, 'Instagram');
    assert.equal(got.read_at, '2026-12-23T10:00:00.000Z');
    assert.deepEqual(got.numbers, { reach: 1240, saves: 31, views: 2000, likes: 80 });
    assert.equal(got.note, 'Instagram does not give clicks for a post.');
    assert.deepEqual([w.row(id).result_reach, w.row(id).result_saves, w.row(id).result_clicks], [1240, 31, 7], 'typed clicks stay, Instagram does not give them');
    assert.equal(w.db.prepare('SELECT reach FROM analytics_post_metrics WHERE post_id = ?').get(id).reach, 1240);
    assert.deepEqual(fake.calls, [{ id: '17900000000000001', account: '17841400000000001', token: TOKEN }]);

    w.pass(59);
    assert.equal((await w.refresh(owner, [{ ref: 'a', id }])).json.posts[0].numbers.reach, 1240);
    assert.equal(fake.calls.length, 1, 'not asked twice in an hour');

    // Refused, failed and empty answers leave the numbers as they were
    const cases = [
      [{ ok: false, code: 'auth_expired', status: 401, error: `Bad ${TOKEN}` }, 'reconnect', 'connect'],
      [{ ok: false, code: 'upstream_error', status: 403, error: '(#10) permission missing' }, 'permission', 'connect'],
      [{ ok: false, code: 'rate_limited', status: 429 }, 'try_later', ''],
      [() => { throw new Error(`socket ${TOKEN}`); }, 'try_later', ''],
      [{ ok: true, metrics: { reach: null, saves: null, clicks: null } }, 'no_numbers', ''],
      [null, 'try_later', ''],
    ];
    for (const [answer, status, step] of cases) {
      w.pass(61);
      answers['17900000000000001'] = answer;
      const out = (await w.refresh(owner, [{ ref: 'a', id }])).json.posts[0];
      assert.equal(out.status, status);
      assert.equal(out.step, step);
      assert.ok(out.reason.length > 10);
      assert.equal(out.numbers.reach, 1240);
      assert.equal(out.read_at, '2026-12-23T10:00:00.000Z', 'the time of the last real read stays');
      assert.equal(w.row(id).result_reach, 1240);
      assert.equal(w.db.prepare('SELECT reach FROM analytics_post_metrics WHERE post_id = ?').get(id).reach, 1240);
    }
    assert.equal(fake.calls.length, 1 + cases.length);

    // A real 0 is a number
    w.pass(61);
    answers['17900000000000001'] = { ok: true, metrics: { reach: 1300, saves: 0 } };
    await w.refresh(owner, [{ ref: 'a', id }]);
    assert.deepEqual([w.row(id).result_reach, w.row(id).result_saves], [1300, 0]);
  } finally { w.close(); }
});

test('the older single read also unwraps the numbers and keeps them when the platform refuses', async () => {
  let answer = { ok: true, metrics: { reach: 900, saves: 12, impressions: 1500 } };
  const w = await world({ adapterResolver: () => ({ fetchPostAnalytics: async () => answer }) });
  try {
    const owner = w.person();
    w.connect(owner, 'Instagram', 'instagram', '@shop', '17841400000000001');
    const id = w.post(owner, 'Instagram', { account: '@shop', release: '17900000000000001' });
    const read = () => w.call('GET', `/api/analytics/live/posts/${id}?sync=1&workspace_id=${owner.ws}`, owner);
    let out = (await read()).json;
    assert.equal(out.sync_status, 'synced');
    assert.equal(out.metrics.reach, 900);
    assert.equal(out.metrics.saves, 12);
    answer = { ok: false, code: 'upstream_error', status: 500, error: 'down' };
    out = (await read()).json;
    assert.equal(out.sync_status, 'upstream_error');
    assert.equal(out.metrics.reach, 900);
    answer = { ok: true, metrics: { reach: null } };
    out = (await read()).json;
    assert.equal(out.sync_status, 'no_numbers');
    assert.equal(out.metrics.reach, 900);
  } finally { w.close(); }
});

test('each post that cannot be read says why, and nothing is asked for it', async () => {
  const fake = fakeAdapter({});
  const w = await world({ adapterResolver: fake.resolver });
  try {
    const owner = w.person();
    w.connect(owner, 'Instagram', 'instagram', '@one', '17841400000000001');
    w.connect(owner, 'Instagram', 'instagram', '@two', '17841400000000002');
    w.connect(owner, 'YouTube', 'youtube', '@films', 'UC1');
    w.connect(owner, 'Threads', 'bulkpublish', '@films', '', { token: null });
    w.connect(owner, 'TikTok', 'tiktok', '@films', 't1', { status: 'reconnect_needed' });
    const other = w.person();
    const foreign = w.post(other, 'YouTube');
    const draft = w.post(owner, 'YouTube', { status: 'ready' });
    const posts = [
      ['choose_account', 'account', { platform: 'Instagram', account: '@three', live_url: 'https://www.instagram.com/p/ABCDEF/' }],
      ['link_missing', 'link', { platform: 'Instagram', account: '@one' }],
      ['link_wrong', 'link', { platform: 'YouTube', live_url: 'https://example.com/watch?v=dQw4w9WgXcQ' }],
      ['link_unclear', 'link', { platform: 'YouTube', live_url: 'https://www.youtube.com/@films' }],
      ['not_connected', 'connect', { platform: 'Pinterest', live_url: 'https://www.pinterest.com/pin/123456789012/' }],
      ['not_connected', 'connect', { platform: 'Threads', live_url: 'https://www.threads.net/@films/post/ABCDEF' }],
      ['reconnect', 'connect', { platform: 'TikTok', live_url: 'https://www.tiktok.com/@films/video/7300000000000000001' }],
      ['not_supported', '', { platform: 'Google Business Profile' }],
      ['not_supported', '', { platform: 'Reddit' }],
      ['not_supported', '', { platform: 'Mastodon' }],
      ['not_supported', '', { platform: 'Skool' }],
      ['not_found', '', { id: foreign }],
      ['link_missing', 'link', { id: foreign, platform: 'YouTube' }],
      ['not_posted', '', { id: draft, platform: 'YouTube' }],
    ];
    const out = await w.refresh(owner, posts.map(([, , p], i) => ({ ref: `r${i}`, ...p })));
    assert.equal(out.status, 200);
    out.json.posts.forEach((p, i) => {
      assert.equal(p.ref, `r${i}`);
      assert.equal(p.status, posts[i][0], `${posts[i][2].platform || 'no platform'}: ${p.reason}`);
      assert.equal(p.step, posts[i][1]);
      assert.ok(/^[A-Z].*\.$/.test(p.reason), p.reason);
      assert.deepEqual(p.numbers, {});
    });
    assert.equal(fake.calls.length, 0);
  } finally { w.close(); }
});

test('roles and workspaces: only editors refresh, viewers see what was read, others see nothing', async () => {
  const fake = fakeAdapter({ dQw4w9WgXcQ: { ok: true, metrics: { views: 50 } } });
  const w = await world({ adapterResolver: fake.resolver });
  try {
    const owner = w.person();
    const viewer = w.person('viewer', owner.ws);
    const editor = w.person('editor', owner.ws);
    const stranger = w.person();
    w.connect(owner, 'YouTube', 'youtube', '@films', 'UC1');
    const id = w.post(owner, 'YouTube', { release: 'dQw4w9WgXcQ', reach: 77 });
    const own = w.post(owner, 'YouTube', { team: false });
    const ask = [{ ref: 'a', id }];
    assert.equal((await w.refresh(viewer, ask)).status, 403);
    assert.equal((await w.refresh(stranger, ask, owner.ws)).status, 403);
    assert.equal((await w.refresh(stranger, ask)).json.posts[0].status, 'not_found', 'a post of another workspace');
    assert.equal(fake.calls.length, 0);

    const out = (await w.refresh(editor, ask)).json.posts[0];
    assert.equal(out.status, 'read');
    assert.deepEqual(out.numbers, { views: 50 });
    assert.equal(out.note, 'YouTube does not give reach, saves or clicks for a post, but it gives views.');
    assert.equal(w.row(id).result_reach, 77, 'views are never written as reach');

    // A personal post: its numbers come back to the person, the server copy waits for the person's own sync
    const mine = (await w.refresh(owner, [{ ref: 'b', id: own, platform: 'YouTube', live_url: 'https://youtu.be/dQw4w9WgXcQ' }])).json.posts[0];
    assert.equal(mine.status, 'read');
    assert.equal(w.db.prepare('SELECT COUNT(*) c FROM analytics_post_metrics WHERE post_id = ?').get(own).c, 0);
    const guess = (await w.refresh(editor, [{ ref: 'b', id: own, platform: 'YouTube' }])).json.posts[0];
    assert.deepEqual([guess.id, guess.status, guess.numbers], [null, 'link_missing', {}]);

    const seen = await w.call('GET', `/api/analytics/live/posts/results?workspace_id=${owner.ws}`, viewer);
    assert.deepEqual(seen.json.posts.map((p) => p.id), [id], 'a viewer does not see the personal post of somebody else');
    assert.equal((await w.call('GET', `/api/analytics/live/posts/results?workspace_id=${owner.ws}`, stranger)).status, 403);

    for (const bad of [[], 'x', [{ ref: 'a' }], [{ id, platform: 'YouTube' }], [{ ref: 'a', id: 'x', platform: 'YouTube' }], Array.from({ length: 26 }, (_, i) => ({ ref: `${i}`, platform: 'X' }))]) {
      assert.equal((await w.refresh(owner, bad)).status, 400);
    }
  } finally { w.close(); }
});

test('limits: a refused login stops the other posts of the account, and a workspace has an hourly limit', async () => {
  const fake = fakeAdapter({ dQw4w9WgXc1: { ok: false, code: 'auth_expired', status: 401 }, dQw4w9WgXc2: { ok: true, metrics: { views: 5 } }, dQw4w9WgXc3: { ok: true, metrics: { views: 6 } } });
  const w = await world({ adapterResolver: fake.resolver, resultLimits: { pauseMs: 0, hourly: 2 } });
  try {
    const owner = w.person();
    w.connect(owner, 'YouTube', 'youtube', '@films', 'UC1');
    const item = (k) => ({ ref: k, platform: 'YouTube', live_url: `https://www.youtube.com/shorts/dQw4w9WgXc${k}` });
    let out = (await w.refresh(owner, [item('1'), item('2')])).json.posts;
    assert.deepEqual(out.map((p) => p.status), ['reconnect', 'reconnect']);
    assert.equal(fake.calls.length, 1);
    out = (await w.refresh(owner, [item('2'), item('3')])).json.posts;
    assert.deepEqual(out.map((p) => p.status), ['read', 'limit']);
    w.pass(61);
    assert.equal((await w.refresh(owner, [item('3')])).json.posts[0].status, 'read');
  } finally { w.close(); }
});

test('a link is taken apart or compared with the account\'s own posts, only the platform\'s own address is called', async () => {
  const id = (platform, link) => idFromLink(platform, parseLink(link));
  assert.equal(id('youtube', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3'), 'dQw4w9WgXcQ');
  assert.equal(id('youtube', 'https://youtu.be/dQw4w9WgXcQ?si=1'), 'dQw4w9WgXcQ');
  assert.equal(id('tiktok', 'https://www.tiktok.com/@shop/video/7300000000000000001?x=1'), '7300000000000000001');
  assert.equal(id('tiktok', 'https://vm.tiktok.com/ZM8abc/'), '');
  assert.equal(id('x', 'https://x.com/shop/status/1800000000000000001/photo/1'), '1800000000000000001');
  assert.equal(id('pinterest', 'https://www.pinterest.com/pin/blue-shoes--123456789012/'), '123456789012');
  assert.equal(id('vk', 'https://vk.com/wall-123_456'), '-123_456');
  assert.equal(id('linkedin', 'https://www.linkedin.com/feed/update/urn:li:share:7100000000000000001/'), 'urn:li:share:7100000000000000001');
  assert.equal(id('linkedin', 'https://www.linkedin.com/posts/ann_hello-ugcPost-7100000000000000001-abcd'), 'urn:li:ugcPost:7100000000000000001');
  assert.equal(id('linkedin', 'https://www.linkedin.com/posts/ann_hello-activity-7100000000000000001-abcd'), '');
  assert.equal(parseLink('javascript:alert(1)'), null);
  assert.equal(parseLink('https://user:pw@youtube.com/watch?v=dQw4w9WgXcQ'), null);

  const urls = [];
  const fetchImpl = async (url, init) => {
    const u = new URL(url);
    urls.push(u);
    assert.equal(init.headers.Authorization, `Bearer ${TOKEN}`);
    assert.ok(!u.href.includes(TOKEN));
    if (u.pathname.endsWith('/media')) {
      const second = u.searchParams.get('after') === 'c2';
      return json(second
        ? { data: [{ id: '17900000000000009', permalink: 'https://www.instagram.com/reel/NINE99/' }] }
        : { data: [{ id: '17900000000000001', permalink: 'https://www.instagram.com/p/ONE111/' }],
            paging: { next: 'https://evil.example/next', cursors: { after: 'c2' } } });
    }
    if (u.pathname.endsWith('/insights')) return json({ data: [{ name: 'reach', values: [{ value: 640 }] }, { name: 'saved', values: [{ value: 8 }] }] });
    return json({ id: 'x', media_product_type: 'REELS', like_count: 3 });
  };
  const w = await world({ adapterResolver: getAdapter, fetchImpl });
  try {
    const owner = w.person();
    w.connect(owner, 'Instagram', 'instagram-standalone', '@shop', '17841400000000001');
    const send = [
      { ref: 'nine', platform: 'Instagram', account: 'Shop', live_url: 'https://www.instagram.com/shop/reel/NINE99/?igsh=1' },
      { ref: 'one', platform: 'Instagram', account: '@shop', live_url: 'https://instagram.com/p/ONE111' },
      { ref: 'none', platform: 'Instagram', account: '@shop', live_url: 'https://instagram.com/p/OTHERS' },
    ];
    const out = (await w.refresh(owner, send)).json.posts;
    assert.deepEqual(out.map((p) => p.status), ['read', 'read', 'not_found']);
    assert.deepEqual(out[0].numbers, { reach: 640, saves: 8, likes: 3 });
    assert.deepEqual([...new Set(urls.map((u) => u.hostname))], ['graph.instagram.com'], 'Instagram\'s own login uses Instagram\'s own API address');
    assert.equal(urls.filter((u) => u.pathname.endsWith('/media')).length, 2, 'the list of the account is read once for all posts');
    urls.length = 0;
    w.pass(61);
    assert.equal((await w.refresh(owner, send.slice(0, 1))).json.posts[0].status, 'read');
    assert.equal(urls.filter((u) => u.pathname.endsWith('/media')).length, 0, 'the found ID is remembered');
  } finally { w.close(); }
});

test('a post published from OmniSocial needs no pasted link', async () => {
  const fake = fakeAdapter({ '1800000000000000001': { ok: true, metrics: { views: 300, bookmarks: 4, clicks: 9 } } });
  const w = await world({ adapterResolver: fake.resolver });
  try {
    const owner = w.person();
    w.connect(owner, 'X (Twitter)', 'x', '@shop', '55');
    const id = w.post(owner, 'X (Twitter)', { account: '@shop' });
    w.db.prepare("INSERT INTO publish_queue (user_id, post_id, due_at, state, detail) VALUES (?, ?, '2026-12-20T10:00:00Z', 'published', ?)")
      .run(owner.id, id, 'Published through BulkPublish | provider_post_id: 77 | provider_post_url: https://x.com/shop/status/1800000000000000001');
    const out = (await w.refresh(owner, [{ ref: 'a', id }])).json.posts[0];
    assert.equal(out.status, 'read');
    assert.equal(out.live_url, 'https://x.com/shop/status/1800000000000000001');
    assert.deepEqual([w.row(id).result_reach, w.row(id).result_saves, w.row(id).result_clicks], [0, 4, 9]);
  } finally { w.close(); }
});

test('the adapters ask the questions the platforms still answer', async () => {
  const urls = [];
  const fetchImpl = async (url) => {
    const u = new URL(url); urls.push(url);
    if (u.hostname === 'api.linkedin.com') {
      if (u.pathname.endsWith('/memberCreatorPostAnalytics')) {
        const type = u.searchParams.get('queryType');
        const n = { IMPRESSION: 900, MEMBERS_REACHED: 700, POST_SAVE: 6, LINK_CLICKS: 11 }[type];
        return n === undefined ? json({ message: 'unknown' }, 400) : json({ elements: [{ count: n, metricType: { 'com.linkedin.MetricTypeV1': type } }] });
      }
      return json({ elements: [] });
    }
    if (u.hostname === 'graph.facebook.com') {
      return u.pathname.endsWith('/insights') ? json({ data: [{ name: 'post_total_media_view_unique', values: [{ value: 410 }] }, { name: 'post_clicks', values: [{ value: 12 }] }] }) : json({});
    }
    if (u.hostname === 'open.tiktokapis.com') return json({ data: { videos: [{ id: '1', view_count: null, like_count: 4 }] }, error: { code: 'ok' } });
    if (u.search.includes('non_public_metrics')) return json({ errors: [{ title: 'Field Authorization Error' }] });
    return json({ data: { public_metrics: { impression_count: 20, bookmark_count: 1 } } });
  };
  const ctx = { accessToken: TOKEN, externalAccountId: '1234567', fetchImpl };
  const li = await getAdapter('linkedin').fetchPostAnalytics(ctx, 'urn:li:ugcPost:7100000000000000001');
  assert.deepEqual([li.metrics.reach, li.metrics.saves, li.metrics.clicks, li.metrics.likes], [700, 6, 11, null]);
  assert.ok(urls[0].includes('entity=(ugc:urn%3Ali%3AugcPost%3A7100000000000000001)'), urls[0]);
  urls.length = 0;
  await getAdapter('linkedin_page').fetchPostAnalytics(ctx, 'urn:li:share:7100000000000000001');
  assert.ok(urls[0].includes('&shares=List(urn%3Ali%3Ashare%3A7100000000000000001)'), urls[0]);
  urls.length = 0;
  const fb = await getAdapter('facebook').fetchPostAnalytics(ctx, '1234567_7654321');
  assert.deepEqual([fb.metrics.reach, fb.metrics.clicks], [410, 12]);
  assert.ok(!urls.join(' ').includes('post_impressions'), 'Meta refuses the old names');
  const tt = await getAdapter('tiktok').fetchPostAnalytics(ctx, '7300000000000000001');
  assert.deepEqual([tt.metrics.views, tt.metrics.likes], [null, 4], 'a missing number is not 0');
  const x = await getAdapter('x').fetchPostAnalytics(ctx, '1800000000000000001');
  assert.deepEqual([x.metrics.views, x.metrics.bookmarks], [20, 1]);
});

test('accounts: followers and weekly reach come back as one record, once an hour', async () => {
  let asked = 0;
  let answer = { ok: true, days: 7, metrics: { followers: 1500, reach: 4200, likes: 90, comments: 10, shares: null, saves: 5 },
    series: [{ metric: 'reach', date: '2026-12-22', value: 600 }, { metric: 'likes', date: '2026-12-22', value: 9 }] };
  const w = await world({ adapterResolver: () => ({ fetchAccountAnalytics: async (ctx, days) => { asked += 1; assert.equal(days, 7); return answer; } }) });
  try {
    const owner = w.person();
    const viewer = w.person('viewer', owner.ws);
    w.connect(owner, 'Instagram', 'instagram', '@shop', '17841400000000001');
    w.connect(owner, 'Pinterest', 'bulkpublish', '@shop', '', { token: null });
    const go = (who = owner) => w.call('POST', '/api/analytics/live/accounts/refresh', who, { workspace_id: owner.ws, date: '2026-12-23' });
    assert.equal((await go(viewer)).status, 403);
    const first = (await go()).json.accounts;
    assert.equal(first.length, 1);
    assert.deepEqual(first[0].record, { platform: 'Instagram', account: '@shop', date: '2026-12-23', followers: 1500, reach: 4200, engagement: 105 });
    const days = w.db.prepare('SELECT snapshot_date, reach, followers FROM analytics_channel_snapshots ORDER BY snapshot_date').all().map((r) => ({ ...r }));
    assert.deepEqual(days, [{ snapshot_date: '2026-12-22', reach: 600, followers: null }, { snapshot_date: '2026-12-23', reach: null, followers: 1500 }], 'a week is never saved as one day');
    assert.equal((await go()).json.accounts[0].record.followers, 1500);
    assert.equal(asked, 1);
    w.pass(61);
    answer = { ok: false, code: 'auth_expired', status: 401, error: 'ended' };
    const later = (await go()).json.accounts[0];
    assert.equal(later.status, 'reconnect');
    assert.equal(later.record, null);
    assert.equal(w.db.prepare("SELECT followers FROM analytics_channel_snapshots WHERE snapshot_date = '2026-12-23'").get().followers, 1500);
  } finally { w.close(); }
});

test('the app may call the new addresses from its own site', async () => {
  const { createApp } = require('../src/app');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-post-results-'));
  const db = openDb(path.join(dir, 'app.db'));
  const before = process.env.CORS_ORIGINS;
  process.env.CORS_ORIGINS = 'http://localhost:3000';
  const server = createApp(db, { jwtSecret: crypto.randomBytes(32).toString('hex'), encryptionKey: crypto.randomBytes(32).toString('hex') }).listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    for (const [method, url] of [['POST', 'posts/refresh'], ['GET', 'posts/results'], ['POST', 'accounts/refresh']]) {
      const ask = (origin) => fetch(`http://127.0.0.1:${server.address().port}/api/analytics/live/${url}`, {
        method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': method, 'Access-Control-Request-Headers': 'content-type,authorization' },
      });
      assert.equal((await ask('http://localhost:3000')).status, 204, url);
      assert.equal((await ask('http://other.example')).status, 403, url);
    }
  } finally {
    if (before === undefined) delete process.env.CORS_ORIGINS; else process.env.CORS_ORIGINS = before;
    server.closeAllConnections(); server.close(); db.close(); fs.rmSync(dir, { recursive: true, force: true });
  }
});
