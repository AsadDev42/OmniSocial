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
const { createShortLink, recordClickAndResolve } = require('../src/shortlinks');
const {
  LIVE_ANALYTICS_MIGRATION_SQL,
  ACCOUNT_ANALYTICS_PLATFORMS,
  POST_ANALYTICS_PLATFORMS,
  DISPLAY_NULL_CHAR,
  normalizeAccountPlatform,
  normalizePostPlatform,
  computePeriodDelta,
  upsertChannelSnapshots,
  upsertPostMetrics,
  validateGithubRepoInput,
  syncGithubRepo,
} = require('../src/live-analytics');
const { createLiveAnalyticsRouter } = require('../src/live-analytics-routes');

const PUBLIC_DNS_LOOKUP = async () => [{ address: '140.82.121.6', family: 4 }];
const PRIVATE_DNS_LOOKUP = async () => [{ address: '169.254.169.254', family: 4 }];

function createTempEnv(routerDeps = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-p4-analytics-'));
  const dbPath = path.join(tmpDir, 'live-analytics.db');
  const db = openDb(dbPath);
  db.exec(LIVE_ANALYTICS_MIGRATION_SQL);

  const jwtSecret = crypto.randomBytes(32).toString('hex');
  const encryptionKey = crypto.randomBytes(32);

  let currentNow = new Date('2026-12-17T12:00:00.000Z');
  const app = express();
  app.use(createLiveAnalyticsRouter(db, {
    jwtSecret,
    encryptionKey,
    lookupImpl: PUBLIC_DNS_LOOKUP,
    now: () => currentNow,
    ...routerDeps,
  }));

  const createUserWithWorkspace = (email, role = 'owner', existingWsId = null) => {
    const uRes = db.prepare(
      `INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)`
    ).run(email, 'scrypt$test$hash', email.split('@')[0]);
    const userId = Number(uRes.lastInsertRowid);
    let workspaceId = existingWsId;
    if (!workspaceId) {
      const wRes = db.prepare(
        `INSERT INTO workspaces (name, owner_id) VALUES (?, ?)`
      ).run(`${email} Workspace`, userId);
      workspaceId = Number(wRes.lastInsertRowid);
    }
    db.prepare(
      `INSERT INTO workspace_members (workspace_id, user_id, email, role, status)
       VALUES (?, ?, ?, ?, 'active')`
    ).run(workspaceId, userId, email, role);
    const token = signToken({ sub: userId, tv: 0 }, jwtSecret);
    return { userId, workspaceId, token, auth: { Authorization: `Bearer ${token}` } };
  };

  const cleanup = () => {
    try { db.close(); } catch { /* ignore */ }
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
  };

  return {
    db,
    app,
    tmpDir,
    dbPath,
    jwtSecret,
    encryptionKey,
    createUserWithWorkspace,
    setNow: (isoOrDate) => { currentNow = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate); },
    getNow: () => currentNow,
    cleanup,
  };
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

function makeMockJsonResponse(status, data) {
  const bodyText = JSON.stringify(data);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    text: async () => bodyText,
    json: async () => data,
  };
}

test('1. Migration idempotency & 11 account platforms + 26 post platforms coverage', () => {
  const env = createTempEnv();
  try {
    // Re-running migration SQL must be cleanly idempotent
    env.db.exec(LIVE_ANALYTICS_MIGRATION_SQL);
    const tables = env.db.prepare(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (
         'analytics_channel_snapshots', 'analytics_post_metrics', 'github_repos', 'github_star_snapshots'
       )`
    ).all().map((r) => r.name).sort();
    assert.deepEqual(tables, [
      'analytics_channel_snapshots',
      'analytics_post_metrics',
      'github_repos',
      'github_star_snapshots',
    ]);

    // Exact 11 account analytics platforms required by PZ-106
    assert.deepEqual([...ACCOUNT_ANALYTICS_PLATFORMS], [
      'instagram',
      'instagram_standalone',
      'facebook',
      'linkedin',
      'linkedin_page',
      'youtube',
      'tiktok',
      'tiktok_business',
      'threads',
      'pinterest',
      'gbp',
    ]);
    assert.equal(ACCOUNT_ANALYTICS_PLATFORMS.length, 11);

    // 20+ post analytics platforms required by PZ-107 (26 supported)
    assert.ok(POST_ANALYTICS_PLATFORMS.length >= 20, `Expected >=20 post platforms, got ${POST_ANALYTICS_PLATFORMS.length}`);
    assert.equal(POST_ANALYTICS_PLATFORMS.length, 26);

    // Alias normalization checks
    assert.equal(normalizeAccountPlatform('Instagram Standalone'), 'instagram_standalone');
    assert.equal(normalizeAccountPlatform('Facebook Page'), 'facebook');
    assert.equal(normalizeAccountPlatform('LinkedIn Profile'), 'linkedin');
    assert.equal(normalizeAccountPlatform('LinkedIn Page'), 'linkedin_page');
    assert.equal(normalizeAccountPlatform('TikTok Business'), 'tiktok_business');
    assert.equal(normalizeAccountPlatform('Google Business Profile'), 'gbp');
    assert.equal(normalizeAccountPlatform('skool'), null);
    assert.equal(normalizePostPlatform('X (Twitter)'), 'x');
    assert.equal(normalizePostPlatform('Dev.to'), 'devto');
    assert.equal(normalizePostPlatform('Bluesky'), 'bluesky');
    assert.equal(normalizePostPlatform('Farcaster'), 'farcaster');
  } finally {
    env.cleanup();
  }
});

test('2. Previous-period delta math, channel splits, dimensional breakdowns & top posts (PZ-106)', async () => {
  // Unit verify computePeriodDelta edge cases first
  assert.deepEqual(computePeriodDelta(125, 100), {
    current: 125, previous: 100, delta: 25, deltaPct: 25, direction: 'up',
  });
  assert.deepEqual(computePeriodDelta(150, 200), {
    current: 150, previous: 200, delta: -50, deltaPct: -25, direction: 'down',
  });
  assert.deepEqual(computePeriodDelta(400, 300), {
    current: 400, previous: 300, delta: 100, deltaPct: 33.33, direction: 'up',
  });
  // Zero baseline with positive current -> deltaPct MUST be null (never Infinity or fake 100%)
  assert.deepEqual(computePeriodDelta(50, 0), {
    current: 50, previous: 0, delta: 50, deltaPct: null, direction: 'up',
  });
  assert.deepEqual(computePeriodDelta(0, 0), {
    current: 0, previous: 0, delta: 0, deltaPct: 0, direction: 'flat',
  });
  // Unknown/null period -> honest null
  assert.deepEqual(computePeriodDelta(null, 100), {
    current: null, previous: 100, delta: null, deltaPct: null, direction: null,
  });
  assert.deepEqual(computePeriodDelta(100, null), {
    current: 100, previous: null, delta: null, deltaPct: null, direction: null,
  });

  const env = createTempEnv();
  const { server, base } = await startServer(env.app);
  try {
    const owner = env.createUserWithWorkspace('delta@example.test', 'owner');

    // Insert 2 connected channels (Instagram + YouTube)
    const igConnId = Number(env.db.prepare(
      `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status)
       VALUES (?, ?, 'oauth2', 'Instagram', '@omni_brand', 'connected')`
    ).run(owner.workspaceId, owner.userId).lastInsertRowid);
    const ytConnId = Number(env.db.prepare(
      `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status)
       VALUES (?, ?, 'oauth2', 'YouTube', '@omni_yt', 'connected')`
    ).run(owner.workspaceId, owner.userId).lastInsertRowid);

    // Anchor date is 2026-12-17 -> 7d current = 2026-12-11..2026-12-17, previous = 2026-12-04..2026-12-10
    upsertChannelSnapshots(env.db, owner.workspaceId, [
      // Previous 7d window (Instagram: 1000 followers -> 1100 followers; 800 impr; 80 eng)
      {
        connection_id: igConnId, platform: 'instagram', account_handle: '@omni_brand',
        snapshot_date: '2026-12-05', followers: 1000, impressions: 300, reach: 240, engagements: 30, clicks: 10,
      },
      {
        connection_id: igConnId, platform: 'instagram', account_handle: '@omni_brand',
        snapshot_date: '2026-12-10', followers: 1100, impressions: 500, reach: 400, engagements: 50, clicks: 15,
      },
      // Previous 7d window (YouTube: 900 followers; 1200 impr; 120 eng)
      {
        connection_id: ytConnId, platform: 'youtube', account_handle: '@omni_yt',
        snapshot_date: '2026-12-09', followers: 900, impressions: 1200, reach: 1000, engagements: 120, clicks: 25,
      },
      // Current 7d window (Instagram: 1200 -> 1300 followers; 1000 impr; 150 eng)
      {
        connection_id: igConnId, platform: 'instagram', account_handle: '@omni_brand',
        snapshot_date: '2026-12-12', followers: 1200, impressions: 400, reach: 320, engagements: 60, clicks: 20,
        breakdown: { content_type: { reel: 300, carousel: 100 } },
      },
      {
        connection_id: igConnId, platform: 'instagram', account_handle: '@omni_brand',
        snapshot_date: '2026-12-17', followers: 1300, impressions: 600, reach: 480, engagements: 90, clicks: 30,
        breakdown: { content_type: { reel: 450, carousel: 150 } },
      },
      // Current 7d window (YouTube: 1200 followers; 2000 impr; 150 eng)
      {
        connection_id: ytConnId, platform: 'youtube', account_handle: '@omni_yt',
        snapshot_date: '2026-12-16', followers: 1200, impressions: 2000, reach: 1600, engagements: 150, clicks: 50,
        breakdown: { content_type: { shorts: 1500, long_form: 500 } },
      },
    ], { now: env.getNow() });

    // Seed 2 posts + metrics + shortlink for topPosts ranking
    const post1Id = Number(env.db.prepare(
      `INSERT INTO posts (user_id, workspace_id, platform, account, text, date, status)
       VALUES (?, ?, 'Instagram', '@omni_brand', 'Launch Reel #1', '2026-12-15', 'posted')`
    ).run(owner.userId, owner.workspaceId).lastInsertRowid);
    const post2Id = Number(env.db.prepare(
      `INSERT INTO posts (user_id, workspace_id, platform, account, text, date, status)
       VALUES (?, ?, 'YouTube', '@omni_yt', 'Deep Dive Video #2', '2026-12-16', 'posted')`
    ).run(owner.userId, owner.workspaceId).lastInsertRowid);

    upsertPostMetrics(env.db, owner.workspaceId, post1Id, {
      platform: 'instagram', impressions: 900, likes: 80, comments: 10, shares: 10, clicks: 5,
    }, { now: env.getNow() });
    upsertPostMetrics(env.db, owner.workspaceId, post2Id, {
      platform: 'youtube', impressions: 1800, likes: 150, comments: 20, shares: 30, clicks: 10,
    }, { now: env.getNow() });

    // Attach shortlink with 40 clicks to post2
    const sl = await createShortLink(env.db, {
      workspaceId: owner.workspaceId,
      postId: post2Id,
      targetUrl: 'https://omnisocial.example/launch',
      slug: 'ytlaunch',
    });
    env.db.prepare('UPDATE short_links SET clicks_count = 40 WHERE id = ?').run(sl.id);

    const res = await httpJson(base, 'GET', '/api/analytics/live/channels?period=7', undefined, owner.auth);
    assert.equal(res.status, 200, res.text);
    const body = res.json;
    assert.equal(body.ok, true);
    assert.equal(body.period, 7);
    assert.deepEqual(body.range, {
      currentStart: '2026-12-11',
      currentEnd: '2026-12-17',
      previousStart: '2026-12-04',
      previousEnd: '2026-12-10',
    });

    // Followers: stock metric -> latest per channel summed:
    // Previous: IG 1100 + YT 900 = 2000; Current: IG 1300 + YT 1200 = 2500 -> +500 (+25%)
    assert.deepEqual(body.metrics.followers, {
      current: 2500, previous: 2000, delta: 500, deltaPct: 25, direction: 'up',
    });
    // Impressions: flow sum -> Prev: 300+500+1200 = 2000; Cur: 400+600+2000 = 3000 -> +1000 (+50%)
    assert.deepEqual(body.metrics.impressions, {
      current: 3000, previous: 2000, delta: 1000, deltaPct: 50, direction: 'up',
    });
    // Engagements: flow sum -> Prev: 30+50+120 = 200; Cur: 60+90+150 = 300 -> +100 (+50%)
    assert.deepEqual(body.metrics.engagements, {
      current: 300, previous: 200, delta: 100, deltaPct: 50, direction: 'up',
    });
    // Clicks: Prev: 10+15+25 = 50; Cur: 20+30+50 = 100 -> +50 (+100%)
    assert.deepEqual(body.metrics.clicks, {
      current: 100, previous: 50, delta: 50, deltaPct: 100, direction: 'up',
    });
    // Unrecorded metric (profile_views) stays honest null -> '—'
    assert.equal(body.metrics.profile_views.current, null);
    assert.equal(body.metrics.profile_views.previous, null);
    assert.equal(body.display.profile_views, DISPLAY_NULL_CHAR);

    // Channel splits & sharePct
    assert.equal(body.channelSplits.length, 2);
    const ytSplit = body.channelSplits.find((c) => c.platform === 'youtube');
    const igSplit = body.channelSplits.find((c) => c.platform === 'instagram');
    assert.ok(ytSplit && igSplit);
    assert.equal(ytSplit.sharePct.impressions, 66.67);
    assert.equal(igSplit.sharePct.impressions, 33.33);
    assert.equal(igSplit.metrics.followers.deltaPct, 18.18); // 1100 -> 1300

    // Peak day is 2026-12-16 (2000 impressions)
    assert.deepEqual(body.peakDay, { date: '2026-12-16', metric: 'impressions', value: 2000 });
    // Dimensional breakdown
    assert.equal(body.dimensionalBreakdowns.content_type.displayMode, 'share_bars');
    assert.equal(body.dimensionalBreakdowns.content_type.total, 3000);

    // Top posts ordered by total engagement + merged shortlink clicks
    assert.equal(body.topPosts.length, 2);
    assert.equal(body.topPosts[0].post_id, post2Id);
    assert.equal(body.topPosts[0].platformClicks, 10);
    assert.equal(body.topPosts[0].shortlinkClicks, 40);
    assert.equal(body.topPosts[0].clicks, 50);

    // Invalid period / platform rejected with 400
    const badPeriod = await httpJson(base, 'GET', '/api/analytics/live/channels?period=15', undefined, owner.auth);
    assert.equal(badPeriod.status, 400);
    const badPlat = await httpJson(base, 'GET', '/api/analytics/live/channels?platform=skool', undefined, owner.auth);
    assert.equal(badPlat.status, 400);
  } finally {
    server.close();
    env.cleanup();
  }
});

test('3. Honest Metrics Rule: unknown/unconnected metrics return null (—), never fake zeroes', async () => {
  const env = createTempEnv();
  const { server, base } = await startServer(env.app);
  try {
    const owner = env.createUserWithWorkspace('honest@example.test', 'owner');

    // Add a connected channel with ZERO snapshots synced yet
    env.db.prepare(
      `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status)
       VALUES (?, ?, 'oauth2', 'Threads', '@honest_threads', 'connected')`
    ).run(owner.workspaceId, owner.userId);

    const emptyRes = await httpJson(base, 'GET', '/api/analytics/live/channels?period=30', undefined, owner.auth);
    assert.equal(emptyRes.status, 200, emptyRes.text);
    assert.equal(emptyRes.json.honestEmptyState, true);
    assert.equal(emptyRes.json.displayNullChar, '—');
    for (const key of ['followers', 'impressions', 'reach', 'engagements', 'profile_views', 'clicks', 'posts_count', 'engagement_rate']) {
      assert.equal(emptyRes.json.metrics[key].current, null, `Expected ${key}.current to be null, not 0`);
      assert.equal(emptyRes.json.metrics[key].previous, null);
      assert.equal(emptyRes.json.metrics[key].deltaPct, null);
      assert.equal(emptyRes.json.display[key], '—');
    }
    assert.equal(emptyRes.json.peakDay, null);
    assert.equal(emptyRes.json.channelSplits.length, 1);
    assert.equal(emptyRes.json.channelSplits[0].synced, false);
    assert.equal(emptyRes.json.channelSplits[0].metrics.followers.current, null);

    // Now store a partial snapshot where impressions is 0 (genuinely reported 0!) while reach/followers are null (not reported)
    upsertChannelSnapshots(env.db, owner.workspaceId, [{
      platform: 'threads',
      account_handle: '@honest_threads',
      snapshot_date: '2026-12-17',
      impressions: 0,
      reach: null,
      followers: undefined,
      engagements: null,
    }], { now: env.getNow() });

    const partialRes = await httpJson(base, 'GET', '/api/analytics/live/channels?period=30', undefined, owner.auth);
    assert.equal(partialRes.status, 200);
    assert.equal(partialRes.json.metrics.impressions.current, 0, 'Genuine reported 0 must stay 0');
    assert.equal(partialRes.json.display.impressions, 0);
    assert.equal(partialRes.json.metrics.reach.current, null, 'Missing reach must stay null');
    assert.equal(partialRes.json.display.reach, '—');
    assert.equal(partialRes.json.metrics.followers.current, null, 'Missing followers must stay null');
    assert.equal(partialRes.json.display.followers, '—');

    // Unsynced post with legacy SQLite default result_reach=0 / result_clicks=0 must STILL return honest null!
    const postId = Number(env.db.prepare(
      `INSERT INTO posts (user_id, workspace_id, platform, account, text, date, status)
       VALUES (?, ?, 'Instagram', '@honest_ig', 'Freshly posted', '2026-12-17', 'posted')`
    ).run(owner.userId, owner.workspaceId).lastInsertRowid);

    const postRes = await httpJson(base, 'GET', `/api/analytics/live/posts/${postId}`, undefined, owner.auth);
    assert.equal(postRes.status, 200, postRes.text);
    assert.equal(postRes.json.synced, false);
    assert.equal(postRes.json.metrics.impressions, null);
    assert.equal(postRes.json.metrics.likes, null);
    assert.equal(postRes.json.metrics.clicks, null);
    assert.equal(postRes.json.metrics.engagementRate, null);
    assert.equal(postRes.json.display.impressions, '—');
    assert.equal(postRes.json.display.clicks, '—');
  } finally {
    server.close();
    env.cleanup();
  }
});

test('4. Live channel sync: adapter sync, built-in Meta Insights fetch, honest boundaries & secret redaction', async () => {
  const secretToken = 'IGQV_SUPER_SECRET_OAUTH_TOKEN_999';
  const fetchLog = [];
  let failWithSecret = false;

  const mockFetch = async (url, init) => {
    fetchLog.push({ url, auth: init && init.headers && init.headers.Authorization });
    if (failWithSecret) {
      throw new Error(`Network boom with bearer ${secretToken} leaked in upstream stack`);
    }
    if (url.startsWith('https://graph.facebook.com/v21.0/')) {
      return makeMockJsonResponse(200, {
        data: [
          {
            name: 'page_impressions',
            values: [
              { end_time: '2026-12-16T08:00:00+0000', value: 1400 },
              { end_time: '2026-12-17T08:00:00+0000', value: 1850 },
            ],
          },
          {
            name: 'page_fans',
            values: [
              { end_time: '2026-12-17T08:00:00+0000', value: 4200 },
            ],
          },
        ],
      });
    }
    return makeMockJsonResponse(404, { error: 'Not found' });
  };

  const adapters = {
    linkedin_page: {
      async fetchAccountAnalytics(ctx, days) {
        assert.equal(days, 30);
        return [
          { snapshot_date: '2026-12-17', followers: 8100, impressions: 5400, engagements: 320, clicks: 190 },
        ];
      },
    },
  };

  const env = createTempEnv({ fetchImpl: mockFetch, adapters });
  const { server, base } = await startServer(env.app);
  try {
    const owner = env.createUserWithWorkspace('sync@example.test', 'owner');
    const encTok = encryptToken(secretToken, env.encryptionKey);

    const fbConnId = Number(env.db.prepare(
      `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, external_account_id, status, access_token_enc)
       VALUES (?, ?, 'oauth2', 'Facebook Page', 'OmniPage', '1000999888', 'connected', ?)`
    ).run(owner.workspaceId, owner.userId, encTok).lastInsertRowid);

    const liConnId = Number(env.db.prepare(
      `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, external_account_id, status, access_token_enc)
       VALUES (?, ?, 'oauth2', 'LinkedIn Page', 'OmniOrg', 'urn:li:org:123', 'connected', ?)`
    ).run(owner.workspaceId, owner.userId, encTok).lastInsertRowid);

    const unsupportedConnId = Number(env.db.prepare(
      `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status)
       VALUES (?, ?, 'direct', 'Discord', '#announcements', 'connected')`
    ).run(owner.workspaceId, owner.userId).lastInsertRowid);

    const disconnectedConnId = Number(env.db.prepare(
      `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status)
       VALUES (?, ?, 'oauth2', 'Pinterest', '@omnipins', 'reconnect_needed')`
    ).run(owner.workspaceId, owner.userId).lastInsertRowid);

    const noCredConnId = Number(env.db.prepare(
      `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status)
       VALUES (?, ?, 'oauth2', 'YouTube', '@nocreds', 'connected')`
    ).run(owner.workspaceId, owner.userId).lastInsertRowid);

    // 1. Built-in Meta Graph Insights fetch
    const fbSync = await httpJson(base, 'POST', `/api/analytics/live/channels/${fbConnId}/sync`, { period: 7 }, owner.auth);
    assert.equal(fbSync.status, 200, fbSync.text);
    assert.equal(fbSync.json.synced, true);
    assert.equal(fbSync.json.status, 'synced');
    assert.equal(fbSync.json.snapshots_saved, 2);
    assert.equal(fetchLog.length, 1);
    assert.equal(fetchLog[0].auth, `Bearer ${secretToken}`);
    // Verify reach (not returned by Meta payload) stayed honest null!
    assert.equal(fbSync.json.snapshots[0].reach, null);
    assert.equal(fbSync.json.snapshots[1].followers, 4200);

    // 2. Adapter-backed sync (LinkedIn Page)
    const liSync = await httpJson(base, 'POST', `/api/analytics/live/channels/${liConnId}/sync`, { period: 30 }, owner.auth);
    assert.equal(liSync.status, 200, liSync.text);
    assert.equal(liSync.json.synced, true);
    assert.equal(liSync.json.snapshots_saved, 1);
    assert.equal(liSync.json.snapshots[0].followers, 8100);

    // 3. Honest boundary statuses
    const unsupRes = await httpJson(base, 'POST', `/api/analytics/live/channels/${unsupportedConnId}/sync`, {}, owner.auth);
    assert.equal(unsupRes.status, 200);
    assert.equal(unsupRes.json.synced, false);
    assert.equal(unsupRes.json.status, 'unsupported_platform');

    const discRes = await httpJson(base, 'POST', `/api/analytics/live/channels/${disconnectedConnId}/sync`, {}, owner.auth);
    assert.equal(discRes.status, 200);
    assert.equal(discRes.json.synced, false);
    assert.equal(discRes.json.status, 'not_connected');

    const noCredRes = await httpJson(base, 'POST', `/api/analytics/live/channels/${noCredConnId}/sync`, {}, owner.auth);
    assert.equal(noCredRes.status, 200);
    assert.equal(noCredRes.json.synced, false);
    assert.equal(noCredRes.json.status, 'credentials_missing');

    // 4. Upstream error MUST redact OAuth token
    failWithSecret = true;
    const errRes = await httpJson(base, 'POST', `/api/analytics/live/channels/${fbConnId}/sync`, {}, owner.auth);
    assert.equal(errRes.status, 200);
    assert.equal(errRes.json.synced, false);
    assert.equal(errRes.json.status, 'upstream_error');
    assert.ok(!errRes.text.includes(secretToken), 'OAuth token MUST be redacted from error responses');
    assert.ok(errRes.json.boundary_reason.includes('[redacted]'));
  } finally {
    server.close();
    env.cleanup();
  }
});

test('5. Post-level analytics (20+ platforms) + shortlink click merge & live adapter sync (PZ-107)', async () => {
  const adapters = {
    bluesky: {
      async fetchPostAnalytics(_ctx, releaseId) {
        assert.equal(releaseId, 'at://did:plc:abc/app.bsky.feed.post/123');
        return {
          impressions: 2000,
          likes: 120,
          comments: 18,
          shares: 22,
          clicks: 10,
        };
      },
    },
  };

  const env = createTempEnv({ adapters });
  const { server, base } = await startServer(env.app);
  try {
    const owner = env.createUserWithWorkspace('posts@example.test', 'owner');

    // Post 1: Instagram Reel with native clicks + local & external shortlinks + Reel media_metrics
    const igPostId = Number(env.db.prepare(
      `INSERT INTO posts (user_id, workspace_id, platform, account, text, date, status, release_id)
       VALUES (?, ?, 'Instagram', '@reel_creator', 'Ship fast with OmniSocial', '2026-12-16', 'posted', 'ig_media_77')`
    ).run(owner.userId, owner.workspaceId).lastInsertRowid);

    upsertPostMetrics(env.db, owner.workspaceId, igPostId, {
      platform: 'instagram',
      impressions: 1000,
      reach: 820,
      likes: 40,
      comments: 10,
      shares: 5,
      saves: 5,
      clicks: 15,
      mediaMetrics: { avg_watch_seconds: 14.2, minutes_watched: 210, skip_rate: 18.5 },
    }, { now: env.getNow() });

    // Local shortlink with 3 recorded clicks via recordClickAndResolve + provider shortlink with 22 clicks = 25 total
    const localSl = await createShortLink(env.db, {
      workspaceId: owner.workspaceId,
      postId: igPostId,
      targetUrl: 'https://omnisocial.example/docs',
      slug: 'igreel1',
    });
    recordClickAndResolve(env.db, localSl.slug, { referrer: 'https://instagram.com', userAgent: 'UA-1', country: 'US' });
    recordClickAndResolve(env.db, localSl.slug, { referrer: 'https://instagram.com', userAgent: 'UA-2', country: 'PK' });
    recordClickAndResolve(env.db, localSl.slug, { referrer: 'https://instagram.com', userAgent: 'UA-3', country: 'GB' });

    env.db.prepare(
      `INSERT INTO short_links (id, workspace_id, post_id, slug, target_url, provider, external_short_url, clicks_count)
       VALUES ('sl_dub_01', ?, ?, 'dub001', 'https://omnisocial.example/pricing', 'dub', 'https://dub.sh/omni', 22)`
    ).run(owner.workspaceId, igPostId);

    const res1 = await httpJson(base, 'GET', `/api/analytics/live/posts/${igPostId}`, undefined, owner.auth);
    assert.equal(res1.status, 200, res1.text);
    const p1 = res1.json;
    assert.equal(p1.platform_supported, true);
    assert.equal(p1.synced, true);
    assert.equal(p1.metrics.impressions, 1000);
    assert.equal(p1.metrics.platformClicks, 15);
    assert.equal(p1.metrics.shortlinkClicks, 25);
    assert.equal(p1.metrics.clicks, 40, 'Merged clicks must equal native (15) + shortlinks (25)');
    // Interactions = 40 likes + 10 comments + 5 shares + 5 saves + 40 clicks = 100 / 1000 impressions = 10%
    assert.equal(p1.metrics.engagementRate, 10);
    assert.equal(p1.media_metrics.avg_watch_seconds, 14.2);
    assert.equal(p1.media_metrics.skip_rate, 18.5);
    assert.equal(p1.short_links.length, 2);

    // Post 2: Dev.to post with NO live platform metrics yet, ONLY a tracked shortlink (12 clicks)
    const devtoPostId = Number(env.db.prepare(
      `INSERT INTO posts (user_id, workspace_id, platform, account, text, date, status)
       VALUES (?, ?, 'Dev.to', '@dev_writer', 'Building local-first analytics', '2026-12-17', 'posted')`
    ).run(owner.userId, owner.workspaceId).lastInsertRowid);
    const devSl = await createShortLink(env.db, {
      workspaceId: owner.workspaceId,
      postId: devtoPostId,
      targetUrl: 'https://omnisocial.example/blog',
      slug: 'devblog1',
    });
    env.db.prepare('UPDATE short_links SET clicks_count = 12 WHERE id = ?').run(devSl.id);

    const res2 = await httpJson(base, 'GET', `/api/analytics/live/posts/${devtoPostId}`, undefined, owner.auth);
    assert.equal(res2.status, 200, res2.text);
    assert.equal(res2.json.platform_supported, true);
    assert.equal(res2.json.synced, false);
    assert.equal(res2.json.source, 'shortlinks_only');
    assert.equal(res2.json.metrics.impressions, null);
    assert.equal(res2.json.metrics.likes, null);
    assert.equal(res2.json.metrics.platformClicks, null);
    assert.equal(res2.json.metrics.shortlinkClicks, 12);
    assert.equal(res2.json.metrics.clicks, 12);
    assert.equal(res2.json.metrics.engagementRate, null);
    assert.equal(res2.json.display.impressions, '—');

    // Post 3: Bluesky post triggered with ?sync=1 using live post adapter + merged shortlink clicks
    const bskyPostId = Number(env.db.prepare(
      `INSERT INTO posts (user_id, workspace_id, platform, account, text, date, status, release_id)
       VALUES (?, ?, 'Bluesky', 'omni.bsky.social', 'Hello ATProto', '2026-12-17', 'posted', 'at://did:plc:abc/app.bsky.feed.post/123')`
    ).run(owner.userId, owner.workspaceId).lastInsertRowid);
    const bskySl = await createShortLink(env.db, {
      workspaceId: owner.workspaceId,
      postId: bskyPostId,
      targetUrl: 'https://omnisocial.example/bsky',
      slug: 'bskylnk',
    });
    env.db.prepare('UPDATE short_links SET clicks_count = 30 WHERE id = ?').run(bskySl.id);

    const res3 = await httpJson(base, 'GET', `/api/analytics/live/posts/${bskyPostId}?sync=1`, undefined, owner.auth);
    assert.equal(res3.status, 200, res3.text);
    assert.equal(res3.json.sync_status, 'synced');
    assert.equal(res3.json.metrics.impressions, 2000);
    assert.equal(res3.json.metrics.platformClicks, 10);
    assert.equal(res3.json.metrics.shortlinkClicks, 30);
    assert.equal(res3.json.metrics.clicks, 40);
    // (120 + 18 + 22 + 40) / 2000 = 200 / 2000 = 10%
    assert.equal(res3.json.metrics.engagementRate, 10);
  } finally {
    server.close();
    env.cleanup();
  }
});

test('6. GitHub Stars & Forks CRUD, PAT encryption/redaction, sync & velocity trend math (PZ-108)', async () => {
  const secretPat = 'ghp_LiveAnalyticsWorkspacePat987654321';
  const requests = [];
  let starSequence = [
    { stars: 100, forks: 10, watchers: 12, issues: 4 }, // 2026-12-04 (prev window start)
    { stars: 114, forks: 12, watchers: 14, issues: 5 }, // 2026-12-10 (prev window end: +14 stars / 6d = 2.33/d)
    { stars: 124, forks: 14, watchers: 15, issues: 5 }, // 2026-12-12 (+10 stars)
    { stars: 150, forks: 18, watchers: 18, issues: 6 }, // 2026-12-15 (+26 stars -> peak day!)
    { stars: 170, forks: 22, watchers: 20, issues: 7 }, // 2026-12-17 (+20 stars; total cur gain from 114 = +56 / 7d = 8/d!)
  ];
  let seqIdx = 0;
  let forcePatError = false;

  const mockFetch = async (url, init) => {
    requests.push({ url, headers: init && init.headers });
    if (forcePatError) {
      throw new Error(`GitHub proxy failed using token ${secretPat}`);
    }
    assert.equal(url, 'https://api.github.com/repos/omnisocial/omni-core');
    const cur = starSequence[Math.min(seqIdx++, starSequence.length - 1)];
    return makeMockJsonResponse(200, {
      full_name: 'omnisocial/omni-core',
      html_url: 'https://github.com/omnisocial/omni-core',
      description: 'Local-first open social OS',
      stargazers_count: cur.stars,
      forks_count: cur.forks,
      subscribers_count: cur.watchers,
      open_issues_count: cur.issues,
      default_branch: 'main',
      language: 'JavaScript',
    });
  };

  const env = createTempEnv({ fetchImpl: mockFetch });
  const { server, base } = await startServer(env.app);
  try {
    const owner = env.createUserWithWorkspace('gh@example.test', 'owner');

    // Add repo with workspace PAT (encrypted at rest, never returned)
    const addRes = await httpJson(base, 'POST', '/api/analytics/github/repos', {
      owner: 'omnisocial',
      repo: 'omni-core',
      pat: secretPat,
    }, owner.auth);
    assert.equal(addRes.status, 201, addRes.text);
    assert.equal(addRes.json.repo.full_name, 'omnisocial/omni-core');
    assert.equal(addRes.json.repo.has_pat, true);
    assert.equal(addRes.json.repo.stars_count, null, 'Unsynced repo stars_count must be honest null');
    assert.equal(addRes.json.repo.forks_count, null, 'Unsynced repo forks_count must be honest null');
    assert.ok(!addRes.text.includes(secretPat), 'PAT must never appear in POST response');

    const repoId = addRes.json.repo.id;

    // Duplicate repo (case-insensitive) -> 409
    const dupRes = await httpJson(base, 'POST', '/api/analytics/github/repos', {
      full_name: 'OmniSocial/Omni-Core',
    }, owner.auth);
    assert.equal(dupRes.status, 409);

    // List repos -> PAT still hidden
    const listRes = await httpJson(base, 'GET', '/api/analytics/github/repos', undefined, owner.auth);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.json.total, 1);
    assert.equal(listRes.json.repos[0].has_pat, true);
    assert.ok(!listRes.text.includes(secretPat));

    // Sync across 5 dates spanning previous & current 7-day windows
    const syncDates = [
      '2026-12-04T12:00:00Z',
      '2026-12-10T12:00:00Z',
      '2026-12-12T12:00:00Z',
      '2026-12-15T12:00:00Z',
      '2026-12-17T12:00:00Z',
    ];
    for (let i = 0; i < syncDates.length; i++) {
      env.setNow(syncDates[i]);
      const sRes = await httpJson(base, 'POST', `/api/analytics/github/repos/${repoId}/sync`, {}, owner.auth);
      assert.equal(sRes.status, 200, sRes.text);
      if (i === 0) {
        assert.equal(sRes.json.snapshot.stars_delta, null, 'First-ever snapshot delta must be honest null');
        assert.equal(sRes.json.snapshot.forks_delta, null);
      } else {
        assert.ok(sRes.json.snapshot.stars_delta > 0);
      }
    }
    assert.equal(requests.length, 5);
    assert.equal(requests[0].headers.Authorization, `Bearer ${secretPat}`);

    // Trend query for 7d window (2026-12-11..2026-12-17)
    const trendRes = await httpJson(base, 'GET', `/api/analytics/github/repos/${repoId}/trend?period=7`, undefined, owner.auth);
    assert.equal(trendRes.status, 200, trendRes.text);
    const { summary, series } = trendRes.json;
    assert.equal(series.length, 3);
    assert.equal(summary.latestStars, 170);
    assert.equal(summary.latestForks, 22);
    // Current window baseline is 2026-12-10 (114 stars, 12 forks) -> 2026-12-17 (170 stars, 22 forks) over 7 days
    assert.equal(summary.periodStarsGain, 56);
    assert.equal(summary.periodForksGain, 10);
    assert.equal(summary.elapsedDays, 7);
    assert.equal(summary.starsPerDay, 8);
    assert.equal(summary.forksPerDay, 1.43);
    // Prev window gain: 114 - 100 = 14 -> Cur gain 56 vs Prev gain 14 = +300%
    assert.deepEqual(summary.starsGainDelta, {
      current: 56, previous: 14, delta: 42, deltaPct: 300, direction: 'up',
    });
    assert.deepEqual(summary.peakStarDay, { date: '2026-12-15', stars_delta: 26 });
    assert.equal(summary.trendDirection, 'accelerating');

    // Error redaction check on sync failure
    forcePatError = true;
    const errSync = await httpJson(base, 'POST', `/api/analytics/github/repos/${repoId}/sync`, {}, owner.auth);
    assert.equal(errSync.status, 502);
    assert.ok(!errSync.text.includes(secretPat), 'PAT must be redacted from error responses');
    const storedRow = env.db.prepare('SELECT last_error FROM github_repos WHERE id = ?').get(repoId);
    assert.ok(!storedRow.last_error.includes(secretPat), 'PAT must be redacted from stored last_error');
    assert.ok(storedRow.last_error.includes('[redacted]'));

    // Delete repo -> cascades snapshots
    const delRes = await httpJson(base, 'DELETE', `/api/analytics/github/repos/${repoId}`, undefined, owner.auth);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.json.deleted, true);
    const remainingSnaps = env.db.prepare('SELECT COUNT(*) AS n FROM github_star_snapshots WHERE repo_id = ?').get(repoId).n;
    assert.equal(remainingSnaps, 0);
  } finally {
    server.close();
    env.cleanup();
  }
});

test('7. GitHub SSRF protection, DNS rebinding block & strict owner/repo validation (PZ-108)', async () => {
  // Pure validation unit tests for malicious inputs
  const badInputs = [
    { url: 'http://169.254.169.254/latest/meta-data' },
    { url: 'https://169.254.169.254/octocat/hello-world' },
    { url: 'https://127.0.0.1/octocat/hello-world' },
    { url: 'https://localhost/octocat/hello-world' },
    { url: 'https://evil.internal/octocat/hello-world' },
    { url: 'https://evil.example.com/octocat/hello-world' },
    { url: 'https://user:pass@github.com/octocat/hello-world' },
    { url: 'https://github.com/octocat/hello-world?token=123' },
    { url: 'https://github.com/octocat/hello-world/issues' },
    { owner: '../admin', repo: 'secrets' },
    { owner: 'bad--owner', repo: 'valid' },
    { owner: '-leading', repo: 'valid' },
    { owner: 'octocat', repo: '..' },
    { owner: 'octocat', repo: 'a..b' },
    { owner: 'octocat', repo: 'repo?foo=bar' },
    { owner: 'octocat', repo: 'repo#frag' },
    { full_name: 'https://evil.com/a/b' },
    { full_name: 'onlyonepart' },
  ];
  for (const input of badInputs) {
    const res = validateGithubRepoInput(input);
    assert.equal(res.ok, false, `Expected validation failure for ${JSON.stringify(input)}`);
  }

  // Valid GitHub URL parses cleanly (stripping optional .git suffix)
  const goodUrl = validateGithubRepoInput({ url: 'https://github.com/facebook/react.git' });
  assert.equal(goodUrl.ok, true);
  assert.equal(goodUrl.owner, 'facebook');
  assert.equal(goodUrl.repo, 'react');

  // DNS rebinding / private IP resolution MUST block outbound fetch BEFORE fetchImpl is called!
  let fetchCalled = false;
  const env = createTempEnv({
    lookupImpl: PRIVATE_DNS_LOOKUP,
    fetchImpl: async () => {
      fetchCalled = true;
      return makeMockJsonResponse(200, { stargazers_count: 1, forks_count: 1 });
    },
  });
  const { server, base } = await startServer(env.app);
  try {
    const owner = env.createUserWithWorkspace('ssrf@example.test', 'owner');

    // HTTP POST with SSRF URL returns 400
    const badPost = await httpJson(base, 'POST', '/api/analytics/github/repos', {
      url: 'https://169.254.169.254/octocat/repo',
    }, owner.auth);
    assert.equal(badPost.status, 400);

    // Add valid repo, then attempt sync when DNS resolves to 169.254.169.254 -> SSRF_BLOCKED
    const addRes = await httpJson(base, 'POST', '/api/analytics/github/repos', {
      owner: 'octocat',
      repo: 'hello-world',
    }, owner.auth);
    assert.equal(addRes.status, 201);

    const syncRes = await httpJson(base, 'POST', `/api/analytics/github/repos/${addRes.json.repo.id}/sync`, {}, owner.auth);
    assert.equal(syncRes.status, 400, syncRes.text);
    assert.equal(syncRes.json.code, 'SSRF_BLOCKED');
    assert.equal(fetchCalled, false, 'fetchImpl MUST NOT be called when DNS resolves to private/metadata IP');

    // Direct call check as well
    await assert.rejects(
      () => syncGithubRepo(env.db, owner.workspaceId, addRes.json.repo.id, {
        lookupImpl: PRIVATE_DNS_LOOKUP,
        fetchImpl: async () => { fetchCalled = true; return makeMockJsonResponse(200, {}); },
      }),
      (err) => err.code === 'SSRF_BLOCKED' && err.status === 400
    );
    assert.equal(fetchCalled, false);
  } finally {
    server.close();
    env.cleanup();
  }
});

test('8. Auth, RBAC viewer/editor enforcement & multi-tenant workspace isolation', async () => {
  const env = createTempEnv();
  const { server, base } = await startServer(env.app);
  try {
    const ownerA = env.createUserWithWorkspace('ownera@example.test', 'owner');
    const viewerA = env.createUserWithWorkspace('viewera@example.test', 'viewer', ownerA.workspaceId);
    const ownerB = env.createUserWithWorkspace('ownerb@example.test', 'owner');

    // Unauthenticated -> 401
    const unauth = await httpJson(base, 'GET', '/api/analytics/live/channels');
    assert.equal(unauth.status, 401);

    // Seed workspace A resources
    const connA = Number(env.db.prepare(
      `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status)
       VALUES (?, ?, 'oauth2', 'Instagram', '@ws_a', 'connected')`
    ).run(ownerA.workspaceId, ownerA.userId).lastInsertRowid);
    const postA = Number(env.db.prepare(
      `INSERT INTO posts (user_id, workspace_id, platform, account, text, date, status)
       VALUES (?, ?, 'Instagram', '@ws_a', 'Tenant A private post', '2026-12-17', 'posted')`
    ).run(ownerA.userId, ownerA.workspaceId).lastInsertRowid);
    const repoARes = await httpJson(base, 'POST', '/api/analytics/github/repos', {
      owner: 'tenant-a', repo: 'private-stats',
    }, ownerA.auth);
    assert.equal(repoARes.status, 201);
    const repoAId = repoARes.json.repo.id;

    // Viewer can read all GET analytics routes
    assert.equal((await httpJson(base, 'GET', '/api/analytics/live/channels', undefined, viewerA.auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', `/api/analytics/live/posts/${postA}`, undefined, viewerA.auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/analytics/github/repos', undefined, viewerA.auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', `/api/analytics/github/repos/${repoAId}/trend`, undefined, viewerA.auth)).status, 200);

    // Viewer gets 403 on write/sync/delete routes
    assert.equal((await httpJson(base, 'POST', `/api/analytics/live/channels/${connA}/sync`, {}, viewerA.auth)).status, 403);
    assert.equal((await httpJson(base, 'GET', `/api/analytics/live/posts/${postA}?sync=1`, undefined, viewerA.auth)).status, 403);
    assert.equal((await httpJson(base, 'POST', '/api/analytics/github/repos', { owner: 'x', repo: 'y' }, viewerA.auth)).status, 403);
    assert.equal((await httpJson(base, 'POST', `/api/analytics/github/repos/${repoAId}/sync`, {}, viewerA.auth)).status, 403);
    assert.equal((await httpJson(base, 'DELETE', `/api/analytics/github/repos/${repoAId}`, undefined, viewerA.auth)).status, 403);

    // Cross-tenant isolation: Workspace B owner cannot read/sync/delete Workspace A's data
    assert.equal((await httpJson(base, 'GET', `/api/analytics/live/channels?workspace_id=${ownerA.workspaceId}`, undefined, ownerB.auth)).status, 403);
    assert.equal((await httpJson(base, 'POST', `/api/analytics/live/channels/${connA}/sync`, {}, ownerB.auth)).status, 404);
    assert.equal((await httpJson(base, 'GET', `/api/analytics/live/posts/${postA}`, undefined, ownerB.auth)).status, 404);
    assert.equal((await httpJson(base, 'GET', `/api/analytics/github/repos/${repoAId}/trend`, undefined, ownerB.auth)).status, 404);
    assert.equal((await httpJson(base, 'DELETE', `/api/analytics/github/repos/${repoAId}`, undefined, ownerB.auth)).status, 404);
  } finally {
    server.close();
    env.cleanup();
  }
});

test('9. Multi-platform built-in parsers (LinkedIn, YouTube, Pinterest, TikTok, Threads, GBP), 90d period, 26 post platforms & GitHub auto_sync', async () => {
  const mockFetch = async (url) => {
    if (url.startsWith('https://api.linkedin.com/rest/')) {
      return makeMockJsonResponse(200, {
        elements: [{
          totalShareStatistics: {
            impressionCount: 3200,
            uniqueImpressionsCount: 2400,
            clickCount: 145,
            likeCount: 90,
            commentCount: 15,
            shareCount: 20,
          },
        }],
      });
    }
    if (url.startsWith('https://youtubeanalytics.googleapis.com/v2/reports')) {
      return makeMockJsonResponse(200, {
        columnHeaders: [{ name: 'day' }, { name: 'views' }, { name: 'likes' }, { name: 'comments' }, { name: 'shares' }],
        rows: [['2026-12-17', 5000, 210, 30, 40]],
      });
    }
    if (url.startsWith('https://api.pinterest.com/v5/user_account/analytics')) {
      return makeMockJsonResponse(200, {
        all: {
          daily_metrics: [{
            date: '2026-12-17',
            metrics: { IMPRESSION: 1800, OUTBOUND_CLICK: 64, ENGAGEMENT: 112 },
          }],
        },
      });
    }
    if (url.startsWith('https://open.tiktokapis.com/v2/user/info/')) {
      return makeMockJsonResponse(200, {
        data: { user: { follower_count: 12500, likes_count: 980, video_count: 42 } },
      });
    }
    if (url.startsWith('https://graph.threads.net/v1.0/')) {
      return makeMockJsonResponse(200, {
        data: [
          { name: 'views', values: [{ end_time: '2026-12-17T00:00:00Z', value: 900 }] },
          { name: 'likes', values: [{ end_time: '2026-12-17T00:00:00Z', value: 45 }] },
          { name: 'replies', values: [{ end_time: '2026-12-17T00:00:00Z', value: 12 }] },
          { name: 'reposts', values: [{ end_time: '2026-12-17T00:00:00Z', value: 8 }] },
        ],
      });
    }
    if (url.startsWith('https://businessprofileperformance.googleapis.com/v1/')) {
      return makeMockJsonResponse(200, {
        multiDailyMetricTimeSeries: [{
          dailyMetricTimeSeries: [
            {
              dailyMetric: 'BUSINESS_IMPRESSIONS_DESKTOP_MAPS',
              timeSeries: { datedValues: [{ date: { year: 2026, month: 12, day: 17 }, value: '420' }] },
            },
            {
              dailyMetric: 'WEBSITE_CLICKS',
              timeSeries: { datedValues: [{ date: { year: 2026, month: 12, day: 17 }, value: '33' }] },
            },
          ],
        }],
      });
    }
    if (url === 'https://api.github.com/repos/facebook/react') {
      return makeMockJsonResponse(200, {
        stargazers_count: 230000,
        forks_count: 47000,
        subscribers_count: 6600,
        open_issues_count: 900,
        description: 'The library for web and native user interfaces.',
        default_branch: 'main',
        language: 'JavaScript',
      });
    }
    return makeMockJsonResponse(404, { message: 'Not Found' });
  };

  const env = createTempEnv({ fetchImpl: mockFetch });
  const { server, base } = await startServer(env.app);
  try {
    const owner = env.createUserWithWorkspace('multi@example.test', 'owner');
    const tokEnc = encryptToken('oauth_tok_multitest_12345', env.encryptionKey);

    const platformsToSync = [
      ['LinkedIn Page', '@omni_li', 'urn:li:org:99'],
      ['YouTube', '@omni_yt', 'UC999'],
      ['Pinterest', '@omni_pin', 'pin_99'],
      ['TikTok', '@omni_tt', 'tt_99'],
      ['Threads', '@omni_th', 'th_99'],
      ['Google Business Profile', 'Omni HQ', 'loc_99'],
    ];

    for (const [plat, handle, extId] of platformsToSync) {
      const connId = Number(env.db.prepare(
        `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, external_account_id, status, access_token_enc)
         VALUES (?, ?, 'oauth2', ?, ?, ?, 'connected', ?)`
      ).run(owner.workspaceId, owner.userId, plat, handle, extId, tokEnc).lastInsertRowid);

      const sRes = await httpJson(base, 'POST', `/api/analytics/live/channels/${connId}/sync`, { period: 90 }, owner.auth);
      assert.equal(sRes.status, 200, `${plat} sync failed: ${sRes.text}`);
      assert.equal(sRes.json.synced, true, `${plat} should be synced`);
      assert.equal(sRes.json.snapshots_saved, 1);
    }

    // Verify aggregated 90d summary combines all 6 synced channels cleanly
    const sum90 = await httpJson(base, 'GET', '/api/analytics/live/channels?period=90d', undefined, owner.auth);
    assert.equal(sum90.status, 200, sum90.text);
    assert.equal(sum90.json.period, 90);
    assert.equal(sum90.json.channelSplits.length, 6);
    // Impressions: LI 3200 + YT 5000 + Pin 1800 + Threads 900 + GBP 420 = 11320 (TikTok reported null impressions)
    assert.equal(sum90.json.metrics.impressions.current, 11320);
    // Followers: TikTok 12500 (others reported null followers -> NOT 0!)
    assert.equal(sum90.json.metrics.followers.current, 12500);
    // Engagements: LI (90+15+20=125) + YT (210+30+40=280) + Pin 112 + TikTok 980 + Threads (45+12+8=65) = 1562
    assert.equal(sum90.json.metrics.engagements.current, 1562);
    // Clicks: LI 145 + Pin 64 + GBP 33 = 242
    assert.equal(sum90.json.metrics.clicks.current, 242);

    // Verify all 26 post platforms resolve as supported and store/read honest metrics
    for (const plat of POST_ANALYTICS_PLATFORMS) {
      const pid = Number(env.db.prepare(
        `INSERT INTO posts (user_id, workspace_id, platform, account, text, date, status)
         VALUES (?, ?, ?, '@acct', ?, '2026-12-17', 'posted')`
      ).run(owner.userId, owner.workspaceId, plat, `Post on ${plat}`).lastInsertRowid);
      upsertPostMetrics(env.db, owner.workspaceId, pid, { platform: plat, impressions: 100, likes: 5 }, { now: env.getNow() });
      const pRes = await httpJson(base, 'GET', `/api/analytics/live/posts/${pid}`, undefined, owner.auth);
      assert.equal(pRes.status, 200);
      assert.equal(pRes.json.platform_supported, true, `Expected ${plat} to be supported`);
      assert.equal(pRes.json.metrics.impressions, 100);
      assert.equal(pRes.json.metrics.likes, 5);
      assert.equal(pRes.json.metrics.shares, null);
    }

    // Verify GitHub URL add + auto_sync: true
    const ghRes = await httpJson(base, 'POST', '/api/analytics/github/repos', {
      url: 'https://github.com/facebook/react',
      auto_sync: true,
    }, owner.auth);
    assert.equal(ghRes.status, 201, ghRes.text);
    assert.equal(ghRes.json.repo.full_name, 'facebook/react');
    assert.equal(ghRes.json.repo.stars_count, 230000);
    assert.equal(ghRes.json.repo.forks_count, 47000);
    assert.equal(ghRes.json.sync.ok, true);
  } finally {
    server.close();
    env.cleanup();
  }
});
