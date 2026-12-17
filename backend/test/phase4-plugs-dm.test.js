'use strict';

// Phase 4 Self-Contained Test Suite:
// - Engagement Plugs (@Plug threshold firing + duplicate-plug prevention + verify_hold)
// - Cross-Account @PostPlug staggered scheduling with natural jitter + rate-lock & pause guards
// - Meta IG/FB Webhook GET hub.challenge & timing-safe HMAC-SHA256 valid/invalid rejection
// - Keyword / Exact / Regex / Any-Comment + target_post_id matching + PII/secret redaction
// - Hard 5-second per-channel pacing via JobStore + channel_rate_locks (no bursts!)
// - Persistent STOP / UNSUBSCRIBE / OPT OUT detection blocking all future DMs + cancelling queued DMs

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
const { createJobStore } = require('../src/job-store');
const { VERIFY_DELIVERY_PREFIX } = require('../src/scheduler');
const {
  PLUGS_AUTOMATIONS_MIGRATION_SQL,
  ensurePlugsAutomationsSchema,
  processPlugJobs,
  schedulePostPlugBoosts,
} = require('../src/plugs-engine');
const {
  signMetaWebhookPayload,
  verifyMetaWebhookSignature,
  verifyMetaWebhookChallenge,
  isOptOutMessage,
  isSenderOptedOut,
  recordOptOut,
  processAutomationJobs,
} = require('../src/automations-engine');
const { createPlugsAutomationsRouter } = require('../src/plugs-routes');

function createTempFixture(routerDeps = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-p4-plugs-dm-'));
  const dbPath = path.join(tmpDir, 'phase4.db');
  const db = openDb(dbPath);
  db.exec(PLUGS_AUTOMATIONS_MIGRATION_SQL);

  const jwtSecret = crypto.randomBytes(32).toString('hex');
  const metaAppSecret = 'meta_test_app_secret_9876543210';
  const metaVerifyToken = 'meta_verify_tok_phase4_secret';
  const jobStore = createJobStore(db);

  // Seed owner, viewer, and outsider users + workspaces
  const ownerId = Number(
    db.prepare("INSERT INTO users (email, password_hash, name) VALUES ('owner@p4.test', 'hash', 'Owner')").run().lastInsertRowid
  );
  const viewerId = Number(
    db.prepare("INSERT INTO users (email, password_hash, name) VALUES ('viewer@p4.test', 'hash', 'Viewer')").run().lastInsertRowid
  );
  const outsiderId = Number(
    db.prepare("INSERT INTO users (email, password_hash, name) VALUES ('outsider@p4.test', 'hash', 'Outsider')").run().lastInsertRowid
  );

  const wsId = Number(
    db.prepare("INSERT INTO workspaces (name, owner_id) VALUES ('Phase 4 Agency', ?)").run(ownerId).lastInsertRowid
  );
  db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (?, ?, 'owner@p4.test', 'owner', 'active')").run(wsId, ownerId);
  db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (?, ?, 'viewer@p4.test', 'viewer', 'active')").run(wsId, viewerId);

  const otherWsId = Number(
    db.prepare("INSERT INTO workspaces (name, owner_id) VALUES ('Other Agency', ?)").run(outsiderId).lastInsertRowid
  );
  db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (?, ?, 'outsider@p4.test', 'owner', 'active')").run(otherWsId, outsiderId);

  const ownerToken = signToken({ sub: ownerId, tv: 0 }, jwtSecret);
  const viewerToken = signToken({ sub: viewerId, tv: 0 }, jwtSecret);
  const outsiderToken = signToken({ sub: outsiderId, tv: 0 }, jwtSecret);

  const app = express();
  app.use(createPlugsAutomationsRouter(db, {
    jwtSecret,
    jobStore,
    metaAppSecret,
    metaVerifyToken,
    ...routerDeps,
  }));

  const cleanup = () => {
    try { db.close(); } catch { /* ignore */ }
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
  };

  return {
    tmpDir,
    dbPath,
    db,
    app,
    jobStore,
    jwtSecret,
    metaAppSecret,
    metaVerifyToken,
    ownerId,
    viewerId,
    outsiderId,
    wsId,
    otherWsId,
    ownerToken,
    viewerToken,
    outsiderToken,
    cleanup,
  };
}

function seedConnection(db, { workspaceId, userId, platform, handle, externalId = '', status = 'connected', paused = false }) {
  const id = Number(
    db.prepare(
      `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, external_account_id, status)
       VALUES (?, ?, 'direct', ?, ?, ?, ?)`
    ).run(workspaceId, userId, platform, handle, externalId, status).lastInsertRowid
  );
  if (paused) {
    db.prepare('INSERT INTO channel_publishing (connection_id, paused, revision) VALUES (?, 1, 1)').run(id);
  }
  return id;
}

function seedMetaAutomationConnection(db, options) {
  const id = seedConnection(db, options);
  const isInstagram = options.platform === 'Instagram';
  db.prepare('UPDATE social_connections SET provider = ?, scopes = ?, access_token_enc = ? WHERE id = ?').run(
    isInstagram ? 'instagram' : 'facebook',
    isInstagram ? 'instagram_basic,instagram_manage_comments,pages_read_engagement,pages_messaging,instagram_manage_messages' : 'pages_read_engagement,pages_manage_engagement,pages_messaging',
    require('../src/crypto-box').encryptToken('synthetic-fixture-token', Buffer.alloc(32, 4)),
    id
  );
  return id;
}

function seedPost(db, { userId, workspaceId, platform, account = '', text = 'Test post', status = 'posted', releaseId = '' }) {
  return Number(
    db.prepare(
      `INSERT INTO posts (user_id, workspace_id, platform, account, text, status, release_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(userId, workspaceId, platform, account, text, status, releaseId).lastInsertRowid
  );
}

async function startServer(app) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  return { server, base };
}

async function httpReq(base, method, reqPath, { body, rawBody, headers = {} } = {}) {
  const hasRaw = rawBody !== undefined;
  const payload = hasRaw ? rawBody : (body !== undefined ? JSON.stringify(body) : undefined);
  const res = await fetch(`${base}${reqPath}`, {
    method,
    headers: {
      ...(payload !== undefined && !headers['Content-Type'] ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: payload,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  return { status: res.status, headers: res.headers, text, json };
}

// ============================================================================
// TEST 1: Migration SQL Idempotency & Schema Integrity
// ============================================================================
test('PLUGS_AUTOMATIONS_MIGRATION_SQL is idempotent and creates all 5 Phase 4 tables', () => {
  const fx = createTempFixture();
  try {
    // Re-running migration must succeed cleanly
    ensurePlugsAutomationsSchema(fx.db);
    const tables = fx.db.prepare(
      `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (
         'plug_rules', 'plug_executions', 'automations', 'automation_runs', 'automation_opt_outs'
       ) ORDER BY name`
    ).all().map((r) => r.name);

    assert.deepEqual(tables, [
      'automation_opt_outs',
      'automation_runs',
      'automations',
      'plug_executions',
      'plug_rules',
    ]);
  } finally {
    fx.cleanup();
  }
});

// ============================================================================
// TEST 2: @Plug (PZ-053) Threshold Firing + Duplicate-Plug Prevention + Verify Hold
// ============================================================================
test('@Plug fires on likes/reposts/delay thresholds, executes via JobStore, and strictly prevents double-plugging', async () => {
  const dispatched = [];
  let forceTimeout = false;
  const adapterExecutor = async (ctx) => {
    if (forceTimeout) {
      const err = new Error('Upstream network timeout');
      err.name = 'AbortError';
      throw err;
    }
    dispatched.push({
      ruleId: ctx.rule.id,
      postId: ctx.post.id,
      actionType: ctx.actionType,
      text: ctx.text,
    });
    return { ok: true, provider_action_id: `act_${dispatched.length}` };
  };

  // Keep the evaluator's default clock in the same fixture day as the
  // explicitly timed timeout job below; otherwise wall time changes pacing.
  const fx = createTempFixture({ adapterExecutor, nowFn: () => new Date('2026-12-17T13:50:00.000Z') });
  const { server, base } = await startServer(fx.app);
  const auth = { Authorization: `Bearer ${fx.ownerToken}` };

  try {
    const connA = seedConnection(fx.db, {
      workspaceId: fx.wsId,
      userId: fx.ownerId,
      platform: 'Bluesky',
      handle: '@founder.bsky.social',
      externalId: 'did:plc:founder',
    });

    const post1 = seedPost(fx.db, {
      userId: fx.ownerId,
      workspaceId: fx.wsId,
      platform: 'Bluesky',
      account: '@founder.bsky.social',
      text: 'Launching OmniSocial Phase 4!',
      releaseId: 'at://did:plc:founder/post/1',
    });
    const post2 = seedPost(fx.db, {
      userId: fx.ownerId,
      workspaceId: fx.wsId,
      platform: 'Bluesky',
      account: '@founder.bsky.social',
      text: 'Second post for repost threshold',
      releaseId: 'at://did:plc:founder/post/2',
    });
    const post3 = seedPost(fx.db, {
      userId: fx.ownerId,
      workspaceId: fx.wsId,
      platform: 'Bluesky',
      account: '@founder.bsky.social',
      text: 'Third post for delay_minutes trigger',
      releaseId: 'at://did:plc:founder/post/3',
    });
    const post4 = seedPost(fx.db, {
      userId: fx.ownerId,
      workspaceId: fx.wsId,
      platform: 'Bluesky',
      account: '@founder.bsky.social',
      text: 'Fourth post for verify_hold test',
      releaseId: 'at://did:plc:founder/post/4',
    });

    // Create @Plug auto-reply CTA rule (likes >= 50 OR reposts >= 15 OR delay_minutes >= 60)
    const createPlug = await httpReq(base, 'POST', '/api/plugs', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'Newsletter CTA Auto-Plug',
        plug_type: 'auto_plug',
        source_connection_id: connA,
        action_type: 'reply',
        trigger_mode: 'threshold_or_delay',
        min_likes: 50,
        min_reposts: 15,
        delay_minutes: 60,
        window_hours: 18,
        reply_text: 'Grab our free checklist at https://example.com/checklist',
      },
    });
    assert.equal(createPlug.status, 201, createPlug.text);
    const plugRuleId = createPlug.json.plug.id;

    // Create @Plug auto-repost rule (likes >= 100)
    const createRepost = await httpReq(base, 'POST', '/api/plugs', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'Viral Auto-Repost',
        plug_type: 'auto_repost',
        source_connection_id: connA,
        action_type: 'repost',
        trigger_mode: 'likes_threshold',
        min_likes: 100,
      },
    });
    assert.equal(createRepost.status, 201, createRepost.text);

    // 1. Below thresholds -> nothing fires
    const below = await httpReq(base, 'POST', '/api/plugs/evaluate', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        post_id: post1,
        source_connection_id: connA,
        metrics: { likes: 12, reposts: 3, elapsed_minutes: 20 },
      },
    });
    assert.equal(below.status, 200, below.text);
    assert.equal(below.json.auto_plug.scheduled_count, 0);
    assert.equal(dispatched.length, 0);

    // 2. Post1 crosses likes >= 50 -> triggers auto_plug (not auto_repost yet since likes < 100)
    const hitLikes = await httpReq(base, 'POST', '/api/plugs/evaluate', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        post_id: post1,
        source_connection_id: connA,
        metrics: { likes: 55, reposts: 4, elapsed_minutes: 25 },
        execute_immediately: true,
      },
    });
    assert.equal(hitLikes.status, 200, hitLikes.text);
    assert.equal(hitLikes.json.auto_plug.scheduled_count, 1);
    assert.equal(hitLikes.json.auto_plug.scheduled[0].trigger_reason, 'likes>=50');
    assert.equal(dispatched.length, 1);
    assert.equal(dispatched[0].actionType, 'reply');
    assert.equal(dispatched[0].text, 'Grab our free checklist at https://example.com/checklist');

    // 3. Re-evaluating Post1 at likes=150 MUST NOT double-plug auto_plug, ONLY trigger auto_repost!
    const reEval = await httpReq(base, 'POST', '/api/plugs/evaluate', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        post_id: post1,
        source_connection_id: connA,
        metrics: { likes: 150, reposts: 30, elapsed_minutes: 90 },
        execute_immediately: true,
      },
    });
    assert.equal(reEval.status, 200, reEval.text);
    assert.equal(reEval.json.auto_plug.scheduled_count, 1, 'Only auto_repost should fire; auto_plug must deduplicate');
    assert.equal(reEval.json.auto_plug.scheduled[0].plug_type, 'auto_repost');
    const dupSkip = reEval.json.auto_plug.skipped.find((s) => s.rule_id === plugRuleId);
    assert.equal(dupSkip.status, 'skipped_duplicate');

    // 4. Third evaluation of Post1 (even by external_post_id only!) -> ZERO new executions!
    const thirdEval = await httpReq(base, 'POST', '/api/plugs/evaluate', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        post: { external_post_id: 'at://did:plc:founder/post/1', platform: 'Bluesky' },
        source_connection_id: connA,
        metrics: { likes: 300, reposts: 80, elapsed_minutes: 120 },
        execute_immediately: true,
      },
    });
    assert.equal(thirdEval.status, 200);
    assert.equal(thirdEval.json.auto_plug.scheduled_count, 0);
    assert.equal(thirdEval.json.auto_plug.skipped.filter((s) => s.status === 'skipped_duplicate').length, 2);

    // 5. Post2 triggers via reposts >= 15
    const hitReposts = await httpReq(base, 'POST', '/api/plugs/evaluate', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        post_id: post2,
        source_connection_id: connA,
        metrics: { likes: 5, reposts: 18, elapsed_minutes: 10 },
      },
    });
    assert.equal(hitReposts.json.auto_plug.scheduled_count, 1);
    assert.equal(hitReposts.json.auto_plug.scheduled[0].trigger_reason, 'reposts>=15');

    // 6. Post3 triggers via delay_minutes >= 60 (and verify expired window > 18h is skipped!)
    const expiredEval = await httpReq(base, 'POST', '/api/plugs/evaluate', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        post_id: post3,
        source_connection_id: connA,
        metrics: { likes: 2, reposts: 0, elapsed_minutes: 19 * 60 },
      },
    });
    assert.equal(expiredEval.json.auto_plug.scheduled_count, 0);
    assert.equal(expiredEval.json.auto_plug.skipped[0].reason, 'window_expired');

    const hitDelay = await httpReq(base, 'POST', '/api/plugs/evaluate', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        post_id: post3,
        source_connection_id: connA,
        metrics: { likes: 2, reposts: 0, elapsed_minutes: 65 },
      },
    });
    assert.equal(hitDelay.json.auto_plug.scheduled_count, 1);
    assert.equal(hitDelay.json.auto_plug.scheduled[0].trigger_reason, 'delay_minutes>=60');

    // 7. Uncertain timeout puts plug execution & JobStore job into verify_hold (never blind retry!)
    forceTimeout = true;
    const timeoutEval = await httpReq(base, 'POST', '/api/plugs/evaluate', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        post_id: post4,
        source_connection_id: connA,
        metrics: { likes: 75, reposts: 0, elapsed_minutes: 15 },
        now_utc: '2026-12-17T14:00:00.000Z',
      },
    });
    assert.equal(timeoutEval.json.auto_plug.scheduled_count, 1);
    const heldJobId = timeoutEval.json.auto_plug.scheduled[0].job_id;
    const workerOut = await processPlugJobs(fx.db, {
      workerId: 'test-w-timeout',
      jobStore: fx.jobStore,
      adapterExecutor,
      now: new Date('2026-12-17T14:01:00.000Z'),
    });
    const heldItem = workerOut.processed.find((p) => p.job_id === heldJobId);
    assert.equal(heldItem.status, 'verify_hold');
    assert.ok(heldItem.error.startsWith(VERIFY_DELIVERY_PREFIX));

    // Confirm executions audit endpoint lists them cleanly
    const execList = await httpReq(base, 'GET', `/api/plugs/executions?workspace_id=${fx.wsId}`, { headers: auth });
    assert.equal(execList.status, 200);
    assert.ok(execList.json.total >= 5);
  } finally {
    server.close();
    fx.cleanup();
  }
});

// ============================================================================
// TEST 3: @PostPlug (PZ-054) Cross-Account Staggered Scheduling + Jitter + Rate Locks
// ============================================================================
test('@PostPlug schedules staggered cross-account boosts for opted-in channels with jitter, pause skip, and rate-lock safety', async () => {
  const fx = createTempFixture({ randomFn: () => 0.5 });
  const { server, base } = await startServer(fx.app);
  const auth = { Authorization: `Bearer ${fx.ownerToken}` };

  try {
    const connA = seedConnection(fx.db, { workspaceId: fx.wsId, userId: fx.ownerId, platform: 'Bluesky', handle: '@brand-main' });
    const connB = seedConnection(fx.db, { workspaceId: fx.wsId, userId: fx.ownerId, platform: 'Bluesky', handle: '@founder-b' });
    const connC = seedConnection(fx.db, { workspaceId: fx.wsId, userId: fx.ownerId, platform: 'Bluesky', handle: '@team-c' });
    const connPaused = seedConnection(fx.db, { workspaceId: fx.wsId, userId: fx.ownerId, platform: 'Bluesky', handle: '@paused-d', paused: true });
    const connDisconnected = seedConnection(fx.db, { workspaceId: fx.wsId, userId: fx.ownerId, platform: 'Bluesky', handle: '@off-e', status: 'disconnected' });

    const postId = seedPost(fx.db, {
      userId: fx.ownerId,
      workspaceId: fx.wsId,
      platform: 'Bluesky',
      account: '@brand-main',
      text: 'Team launch thread!',
      releaseId: 'bsky_post_999',
    });

    // Reject self-boosting (source_connection_id in target_connection_ids)
    const selfBoost = await httpReq(base, 'POST', '/api/plugs', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'Invalid Self Boost',
        plug_type: 'post_plug',
        source_connection_id: connA,
        action_type: 'repost',
        target_connection_ids: [connA, connB],
      },
    });
    assert.equal(selfBoost.status, 400);

    // Create valid @PostPlug cross-account boost rule
    const created = await httpReq(base, 'POST', '/api/plugs', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'Team Cross-Boost',
        plug_type: 'post_plug',
        source_connection_id: connA,
        action_type: 'repost',
        boost_actions: ['like', 'repost', 'comment'],
        delay_minutes: 5,
        reply_variants: ['Huge milestone!', 'Love seeing this ship!'],
        target_connection_ids: [connB, connC, connPaused, connDisconnected],
        stagger_min_seconds: 60,
        stagger_max_seconds: 180,
      },
    });
    assert.equal(created.status, 201, created.text);

    // Pre-lock Channel B until 12:15:00Z to prove rate-lock safety pushes schedule past the lock!
    const baseTimeIso = '2026-12-17T12:00:00.000Z';
    const lockUntilIso = '2026-12-17T12:15:00.000Z';
    fx.jobStore.acquireChannelLock(`Bluesky:conn:${connB}`, lockUntilIso, 'other-worker', baseTimeIso);

    const evalRes = await httpReq(base, 'POST', '/api/plugs/evaluate', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        mode: 'post_plug',
        post_id: postId,
        source_connection_id: connA,
        now_utc: baseTimeIso,
      },
    });
    assert.equal(evalRes.status, 200, evalRes.text);
    const boostOut = evalRes.json.post_plug;

    // 2 eligible channels (B, C) x 3 actions (like, repost, comment) = 6 staggered jobs; paused & disconnected skipped!
    assert.equal(boostOut.scheduled_count, 6);
    assert.equal(boostOut.skipped_count, 2);
    assert.ok(boostOut.skipped.some((s) => s.actor_connection_id === connPaused && s.reason === 'booster_channel_paused'));
    assert.ok(boostOut.skipped.some((s) => s.actor_connection_id === connDisconnected && s.reason === 'booster_channel_not_connected_or_disabled'));

    // Verify Channel B's first job respects the existing channel_rate_locks cutoff (>= 12:15:00Z)
    const runTimes = boostOut.scheduled.map((s) => Date.parse(s.run_at_utc));
    assert.ok(runTimes[0] >= Date.parse(lockUntilIso), 'First Channel B boost must wait until active rate lock expires');

    // Verify strictly staggered monotonic spacing (>= 60s between every scheduled boost action!)
    for (let i = 1; i < runTimes.length; i += 1) {
      const gapMs = runTimes[i] - runTimes[i - 1];
      assert.ok(gapMs >= 60000, `Expected stagger >= 60s between boost ${i - 1} and ${i}, got ${gapMs}ms`);
    }

    // Re-triggering @PostPlug for the exact same post must NOT schedule duplicate boost jobs
    const duplicateRun = schedulePostPlugBoosts(fx.db, {
      workspaceId: fx.wsId,
      post: { id: postId, platform: 'Bluesky', release_id: 'bsky_post_999' },
      sourceConnectionId: connA,
      now: new Date(baseTimeIso),
      jobStore: fx.jobStore,
    });
    assert.equal(duplicateRun.scheduled_count, 0);
    assert.equal(duplicateRun.skipped.filter((s) => s.reason === 'skipped_duplicate').length, 6);

    // Execute all staggered jobs after their scheduled timestamps arrive
    const executedLog = [];
    const lastTimePlusMin = new Date(runTimes[runTimes.length - 1] + 60000);
    // Step through time so rate locks expire naturally between actions on the same channel
    let simMs = runTimes[0];
    while (simMs <= lastTimePlusMin.getTime() + 60000 && executedLog.length < 6) {
      await processPlugJobs(fx.db, {
        workerId: `boost-w-${simMs}`,
        jobStore: fx.jobStore,
        now: new Date(simMs),
        adapterExecutor: async (ctx) => {
          executedLog.push({ connId: ctx.connection.id, action: ctx.actionType, text: ctx.text });
          return { ok: true, provider_action_id: `boost_${executedLog.length}` };
        },
      });
      simMs += 15000;
    }
    assert.equal(executedLog.length, 6);
    assert.equal(executedLog.filter((e) => e.connId === connB).length, 3);
    assert.equal(executedLog.filter((e) => e.connId === connC).length, 3);
  } finally {
    server.close();
    fx.cleanup();
  }
});

// ============================================================================
// TEST 4: Meta Webhook Challenge (GET) & Timing-Safe HMAC-SHA256 Validation (POST)
// ============================================================================
test('Meta webhook GET hub.challenge and POST HMAC-SHA256 reject invalid/missing/tampered signatures', async () => {
  const fx = createTempFixture();
  const { server, base } = await startServer(fx.app);

  try {
    // Unit-level verification checks
    const sampleBody = '{"object":"instagram","entry":[]}';
    const goodSig = signMetaWebhookPayload(sampleBody, fx.metaAppSecret);
    assert.equal(verifyMetaWebhookSignature(sampleBody, goodSig, fx.metaAppSecret).valid, true);
    assert.equal(verifyMetaWebhookSignature(sampleBody + ' ', goodSig, fx.metaAppSecret).valid, false);
    assert.equal(verifyMetaWebhookSignature(sampleBody, 'sha256=' + '0'.repeat(64), fx.metaAppSecret).valid, false);
    assert.equal(verifyMetaWebhookSignature(sampleBody, 'sha1=deadbeef', fx.metaAppSecret).valid, false);
    assert.equal(verifyMetaWebhookChallenge({
      'hub.mode': 'subscribe',
      'hub.verify_token': fx.metaVerifyToken,
      'hub.challenge': 'challenge_12345',
    }, fx.metaVerifyToken).ok, true);

    // HTTP GET challenge handshake: valid
    const okGet = await httpReq(
      base,
      'GET',
      `/api/webhooks/meta/comments?hub.mode=subscribe&hub.verify_token=${encodeURIComponent(fx.metaVerifyToken)}&hub.challenge=meta_ch_98765`
    );
    assert.equal(okGet.status, 200);
    assert.equal(okGet.text, 'meta_ch_98765');

    // HTTP GET challenge handshake: wrong token -> 403
    const badTok = await httpReq(
      base,
      'GET',
      '/api/webhooks/meta/comments?hub.mode=subscribe&hub.verify_token=wrong_token&hub.challenge=meta_ch_98765'
    );
    assert.equal(badTok.status, 403);

    // HTTP GET challenge handshake: wrong mode -> 400
    const badMode = await httpReq(
      base,
      'GET',
      `/api/webhooks/meta/comments?hub.mode=unsubscribe&hub.verify_token=${encodeURIComponent(fx.metaVerifyToken)}&hub.challenge=meta_ch_98765`
    );
    assert.equal(badMode.status, 400);

    // HTTP POST: missing signature -> 401
    const rawPayload = '{  "object": "instagram", "entry": []  }'; // custom whitespace verifies raw-byte HMAC!
    const noSig = await httpReq(base, 'POST', '/api/webhooks/meta/comments', { rawBody: rawPayload });
    assert.equal(noSig.status, 401);

    // HTTP POST: invalid signature -> 401
    const wrongSig = await httpReq(base, 'POST', '/api/webhooks/meta/comments', {
      rawBody: rawPayload,
      headers: { 'X-Hub-Signature-256': signMetaWebhookPayload(rawPayload, 'wrong_secret') },
    });
    assert.equal(wrongSig.status, 401);
    assert.equal(wrongSig.json.reason, 'signature_mismatch');

    // HTTP POST: valid signature over exact raw wire bytes -> 200
    const validPost = await httpReq(base, 'POST', '/api/webhooks/meta/comments', {
      rawBody: rawPayload,
      headers: { 'X-Hub-Signature-256': signMetaWebhookPayload(rawPayload, fx.metaAppSecret) },
    });
    assert.equal(validPost.status, 200, validPost.text);
    assert.equal(validPost.json.ok, true);
  } finally {
    server.close();
    fx.cleanup();
  }
});

// ============================================================================
// TEST 5: Keyword/Exact/Regex/Any-Comment + target_post_id Matching & Redaction
// ============================================================================
test('Meta Comment-to-DM matches keyword_contains, keyword_exact, regex, any_comment, target_post_id & redacts PII/secrets', async () => {
  const fx = createTempFixture();
  const { server, base } = await startServer(fx.app);
  const auth = { Authorization: `Bearer ${fx.ownerToken}` };

  try {
    // Reject ReDoS regex & pacing < 5s on automation creation
    const badPacing = await httpReq(base, 'POST', '/api/automations', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'Too Fast Burst',
        platform: 'Instagram',
        match_type: 'keyword_contains',
        keywords: ['PRICE'],
        dm_templates: ['Here are the rates!'],
        pacing_seconds: 2,
      },
    });
    assert.equal(badPacing.status, 400);

    const badRegex = await httpReq(base, 'POST', '/api/automations', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'Unsafe Regex',
        platform: 'Instagram',
        match_type: 'regex',
        regex_pattern: '(a+)+$',
        dm_templates: ['Nope'],
      },
    });
    assert.equal(badRegex.status, 400);

    const igConn = seedMetaAutomationConnection(fx.db, { workspaceId: fx.wsId, userId: fx.ownerId, platform: 'Instagram', handle: 'ig_acct_100', externalId: 'ig_acct_100' });
    const fbConn = seedMetaAutomationConnection(fx.db, { workspaceId: fx.wsId, userId: fx.ownerId, platform: 'Facebook Page', handle: 'fb_page_200', externalId: 'fb_page_200' });
    // 1. keyword_contains on Instagram
    const aContains = await httpReq(base, 'POST', '/api/automations', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'IG Pricing Contains',
        platform: 'Instagram',
        channel_key: 'Instagram:ig_acct_100',
        enabled: true,
        connection_id: igConn,
        match_type: 'keyword_contains',
        keywords: ['PRICE', 'RATES'],
        public_reply_templates: ['Sent details to your DMs!'],
        dm_templates: ['Hi {{username}}, here is our pricing sheet!'],
      },
    });
    assert.equal(aContains.status, 201, aContains.text);

    // 2. keyword_exact on Instagram
    const aExact = await httpReq(base, 'POST', '/api/automations', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'IG Guide Exact',
        platform: 'Instagram',
        channel_key: 'Instagram:ig_acct_100',
        enabled: true,
        connection_id: igConn,
        match_type: 'keyword_exact',
        keywords: ['GUIDE'],
        send_public_reply: false,
        dm_templates: ['Here is the PDF guide!'],
      },
    });
    assert.equal(aExact.status, 201, aExact.text);

    // 3. regex + target_post_id on Instagram
    const aRegex = await httpReq(base, 'POST', '/api/automations', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'IG Coupon Regex Scoped Post',
        platform: 'Instagram',
        channel_key: 'Instagram:ig_acct_100',
        enabled: true,
        connection_id: igConn,
        target_post_id: 'ig_media_promo_77',
        match_type: 'regex',
        regex_pattern: 'code\\s*#?\\d{3}',
        send_public_reply: false,
        dm_templates: ['Promo code unlocked!'],
      },
    });
    assert.equal(aRegex.status, 201, aRegex.text);

    // 4. any_comment on Facebook Page scoped to fb_post_55
    const aFbAny = await httpReq(base, 'POST', '/api/automations', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'FB Page Any Comment',
        platform: 'Facebook Page',
        channel_key: 'Facebook Page:fb_page_200',
        enabled: true,
        connection_id: fbConn,
        target_post_id: 'fb_post_55',
        match_type: 'any_comment',
        public_reply_templates: ['Thanks for commenting!'],
        dm_templates: ['Check your inbox for the link!'],
      },
    });
    assert.equal(aFbAny.status, 201, aFbAny.text);

    const postSigned = async (payloadObj) => {
      const raw = JSON.stringify(payloadObj);
      return httpReq(base, 'POST', '/api/webhooks/meta/comments', {
        rawBody: raw,
        headers: { 'X-Hub-Signature-256': signMetaWebhookPayload(raw, fx.metaAppSecret) },
      });
    };

    // Trigger IG keyword_contains with sensitive PII/secret inside comment text -> must be redacted in automation_runs!
    const igHit = await postSigned({
      object: 'instagram',
      entry: [{
        id: 'ig_acct_100',
        changes: [
          {
            field: 'comments',
            value: {
              id: 'cmt_1',
              text: 'Send PRICE to alice@company.com or +1 555-867-5309 token EAAGm0PX4ZCpsBA9999999999',
              media: { id: 'ig_media_general' },
              from: { id: 'ig_user_alice', username: 'alice_creator' },
            },
          },
          // Self-comment from account itself -> MUST be ignored (no loop!)
          {
            field: 'comments',
            value: {
              id: 'cmt_self',
              text: 'PRICE',
              media: { id: 'ig_media_general' },
              from: { id: 'ig_acct_100', username: 'own_brand' },
            },
          },
          // Exact keyword: "GUIDE!" matches keyword_exact, whereas "send me the GUIDE please" does NOT!
          {
            field: 'comments',
            value: {
              id: 'cmt_exact_hit',
              text: 'GUIDE!',
              media: { id: 'ig_media_general' },
              from: { id: 'ig_user_bob', username: 'bob_dev' },
            },
          },
          {
            field: 'comments',
            value: {
              id: 'cmt_exact_miss',
              text: 'send me the GUIDE please',
              media: { id: 'ig_media_general' },
              from: { id: 'ig_user_carol', username: 'carol_dev' },
            },
          },
          // Regex + target_post_id: matches ig_media_promo_77, ignored on wrong post!
          {
            field: 'comments',
            value: {
              id: 'cmt_regex_hit',
              text: 'I want code #404 please',
              media: { id: 'ig_media_promo_77' },
              from: { id: 'ig_user_dan', username: 'dan_buyer' },
            },
          },
          {
            field: 'comments',
            value: {
              id: 'cmt_regex_wrong_post',
              text: 'I want code #404 please',
              media: { id: 'ig_media_other_99' },
              from: { id: 'ig_user_dan', username: 'dan_buyer' },
            },
          },
        ],
      }],
    });
    assert.equal(igHit.status, 200, igHit.text);
    assert.equal(igHit.json.queued_count, 3, 'Only cmt_1, cmt_exact_hit, and cmt_regex_hit should queue');

    // Verify PII & secret redaction in automation_runs via REST endpoint
    const runsRes = await httpReq(base, 'GET', `/api/automations/${aContains.json.automation.id}/runs`, { headers: auth });
    assert.equal(runsRes.status, 200, runsRes.text);
    assert.equal(runsRes.json.runs.length, 1);
    const run = runsRes.json.runs[0];
    assert.ok(!run.comment_excerpt_redacted.includes('alice@company.com'), 'Email must be redacted');
    assert.ok(!run.comment_excerpt_redacted.includes('555-867-5309'), 'Phone must be redacted');
    assert.ok(!run.comment_excerpt_redacted.includes('EAAGm0PX4ZCpsBA9999999999'), 'Meta token must be redacted');
    assert.ok(run.comment_excerpt_redacted.includes('[redacted-email]'));
    assert.ok(run.comment_excerpt_redacted.includes('[redacted-meta-token]'));
    assert.notEqual(run.sender_handle_redacted, 'alice_creator');
    assert.ok(run.sender_handle_redacted.includes('***'));

    // Trigger Facebook Page feed comment on target_post_id fb_post_55
    const fbHit = await postSigned({
      object: 'page',
      entry: [{
        id: 'fb_page_200',
        changes: [
          {
            field: 'feed',
            value: {
              item: 'comment',
              verb: 'add',
              comment_id: 'fb_cmt_1',
              post_id: 'fb_post_55',
              message: 'Awesome post!',
              from: { id: 'fb_user_1', name: 'Sam Reader' },
            },
          },
          {
            field: 'feed',
            value: {
              item: 'comment',
              verb: 'add',
              comment_id: 'fb_cmt_wrong_post',
              post_id: 'fb_post_other',
              message: 'Ignored post',
              from: { id: 'fb_user_2', name: 'Other Reader' },
            },
          },
        ],
      }],
    });
    assert.equal(fbHit.status, 200, fbHit.text);
    assert.equal(fbHit.json.queued_count, 1);
    assert.equal(fbHit.json.results[0].automation_id, aFbAny.json.automation.id);
  } finally {
    server.close();
    fx.cleanup();
  }
});

// ============================================================================
// TEST 6: 5-Second Per-Channel Pacing via JobStore + channel_rate_locks
// ============================================================================
test('Comment-to-DM enforces strict >= 5-second per-channel pacing across burst webhooks and worker ticks', async () => {
  const t0 = new Date('2026-12-17T15:00:00.000Z');
  const fx = createTempFixture({ nowFn: () => t0 });
  const { server, base } = await startServer(fx.app);
  const auth = { Authorization: `Bearer ${fx.ownerToken}` };

  try {
    const pacingConn = seedMetaAutomationConnection(fx.db, { workspaceId: fx.wsId, userId: fx.ownerId, platform: 'Instagram', handle: 'ig_pacing_channel', externalId: 'ig_pacing_channel' });
    const autoRes = await httpReq(base, 'POST', '/api/automations', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'Burst Pacing Test',
        platform: 'Instagram',
        channel_key: 'Instagram:ig_pacing_channel',
        enabled: true,
        connection_id: pacingConn,
        match_type: 'keyword_contains',
        keywords: ['LINK'],
        public_reply_templates: ['Sent!'],
        dm_templates: ['Here is your link {{username}}'],
        pacing_seconds: 5,
      },
    });
    assert.equal(autoRes.status, 201, autoRes.text);

    // Send 3 simultaneous comments on the SAME channel at T = 0s
    const burstPayload = JSON.stringify({
      object: 'instagram',
      entry: [{
        id: 'ig_pacing_channel',
        changes: [
          { field: 'comments', value: { id: 'burst_1', text: 'LINK please', media: { id: 'm1' }, from: { id: 'u1', username: 'user_one' } } },
          { field: 'comments', value: { id: 'burst_2', text: 'LINK me', media: { id: 'm1' }, from: { id: 'u2', username: 'user_two' } } },
          { field: 'comments', value: { id: 'burst_3', text: 'LINK!', media: { id: 'm1' }, from: { id: 'u3', username: 'user_three' } } },
        ],
      }],
    });
    const res = await httpReq(base, 'POST', '/api/webhooks/meta/comments', {
      rawBody: burstPayload,
      headers: { 'X-Hub-Signature-256': signMetaWebhookPayload(burstPayload, fx.metaAppSecret) },
    });
    assert.equal(res.status, 200, res.text);
    assert.equal(res.json.queued_count, 3);

    // 1. Scheduled job timestamps MUST be spaced by >= 5,000 ms each!
    const scheduledTimes = res.json.results.map((r) => Date.parse(r.scheduled_for_utc));
    assert.equal(scheduledTimes[0], t0.getTime());
    assert.ok(scheduledTimes[1] - scheduledTimes[0] >= 5000, 'Comment 2 must be paced >= 5s after Comment 1');
    assert.ok(scheduledTimes[2] - scheduledTimes[1] >= 5000, 'Comment 3 must be paced >= 5s after Comment 2');

    // 2. Worker tick at T + 0s executes ONLY comment #1 and holds 5s channel_rate_locks
    const sentLog = [];
    const mockDispatch = async ({ payload, dmText }) => {
      sentLog.push({ commentId: payload.comment_id, dmText, atMs: currentTickMs });
      return { ok: true, provider_reply_id: `rep_${payload.comment_id}`, provider_dm_id: `dm_${payload.comment_id}` };
    };

    let currentTickMs = t0.getTime();
    const tick0 = await processAutomationJobs(fx.db, {
      workerId: 'pacing-worker',
      jobStore: fx.jobStore,
      metaDispatcher: mockDispatch,
      now: new Date(currentTickMs),
    });
    assert.equal(tick0.processed.length, 1);
    assert.equal(sentLog.length, 1);
    assert.equal(sentLog[0].commentId, 'burst_1');

    // Confirm channel_rate_locks row exists with lock_until_utc = T + 5s
    const lockRow = fx.db.prepare('SELECT * FROM channel_rate_locks WHERE channel_key = ?').get('Instagram:ig_pacing_channel');
    assert.ok(lockRow, 'channel_rate_locks entry must exist after sending DM');
    assert.equal(Date.parse(lockRow.lock_until_utc), t0.getTime() + 5000);

    // 3. Even at T + 2s (before 5s lock expires), worker dispatches ZERO DMs
    currentTickMs = t0.getTime() + 2000;
    const tick2 = await processAutomationJobs(fx.db, {
      workerId: 'pacing-worker',
      jobStore: fx.jobStore,
      metaDispatcher: mockDispatch,
      now: new Date(currentTickMs),
    });
    assert.equal(tick2.processed.length, 0);
    assert.equal(sentLog.length, 1);

    // 4. Simulate catch-up wake at T + 30s (BOTH burst_2 and burst_3 are overdue!):
    //    Per-job lock ownership MUST allow ONLY ONE send in this tick and defer burst_3 by 5s!
    currentTickMs = t0.getTime() + 30000;
    const tick30 = await processAutomationJobs(fx.db, {
      workerId: 'pacing-worker',
      jobStore: fx.jobStore,
      metaDispatcher: mockDispatch,
      now: new Date(currentTickMs),
    });
    assert.equal(sentLog.length, 2, 'Catch-up tick must NEVER burst 2 DMs on the same channel simultaneously');
    assert.equal(sentLog[1].commentId, 'burst_2');
    assert.ok(tick30.processed.some((p) => p.status === 'deferred_pacing_lock'));

    // 5. At T + 35s (5s after burst_2), burst_3 dispatches cleanly!
    currentTickMs = t0.getTime() + 35000;
    const tick35 = await processAutomationJobs(fx.db, {
      workerId: 'pacing-worker',
      jobStore: fx.jobStore,
      metaDispatcher: mockDispatch,
      now: new Date(currentTickMs),
    });
    assert.equal(tick35.processed.length, 1);
    assert.equal(sentLog.length, 3);
    assert.equal(sentLog[2].commentId, 'burst_3');

    // Confirm EVERY consecutive dispatch on this channel had >= 5,000 ms real wall-clock gap
    assert.ok(sentLog[1].atMs - sentLog[0].atMs >= 5000);
    assert.ok(sentLog[2].atMs - sentLog[1].atMs >= 5000);
  } finally {
    server.close();
    fx.cleanup();
  }
});

// ============================================================================
// TEST 7: Persistent STOP / UNSUBSCRIBE / OPT OUT Guardrail Blocks ALL Future DMs
// ============================================================================
test('STOP / UNSUBSCRIBE / OPT OUT persists to automation_opt_outs, cancels queued DMs, and blocks all future DMs', async () => {
  const t0 = new Date('2026-12-17T16:00:00.000Z');
  const fx = createTempFixture({ nowFn: () => t0 });
  const { server, base } = await startServer(fx.app);
  const auth = { Authorization: `Bearer ${fx.ownerToken}` };

  try {
    // Unit-level opt-out detection sanity checks (avoid false positives on "nonstop" / "unstoppable")
    assert.equal(isOptOutMessage('STOP'), true);
    assert.equal(isOptOutMessage('Please UNSUBSCRIBE me'), true);
    assert.equal(isOptOutMessage('I want to opt out!'), true);
    assert.equal(isOptOutMessage('opt-out'), true);
    assert.equal(isOptOutMessage('nonstop energy! send PRICE'), false);

    const optoutConn = seedMetaAutomationConnection(fx.db, { workspaceId: fx.wsId, userId: fx.ownerId, platform: 'Instagram', handle: 'ig_optout_acct', externalId: 'ig_optout_acct' });
    const autoRes = await httpReq(base, 'POST', '/api/automations', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'Promo DM Automation',
        platform: 'Instagram',
        channel_key: 'Instagram:ig_optout_acct',
        enabled: true,
        connection_id: optoutConn,
        match_type: 'keyword_contains',
        keywords: ['INFO', 'DEAL'],
        public_reply_templates: ['Sent info!'],
        dm_templates: ['Here is the promo info!'],
      },
    });
    assert.equal(autoRes.status, 201, autoRes.text);
    const autoId = autoRes.json.automation.id;

    const sendMetaWebhook = async (payloadObj) => {
      const raw = JSON.stringify(payloadObj);
      return httpReq(base, 'POST', '/api/webhooks/meta/comments', {
        rawBody: raw,
        headers: { 'X-Hub-Signature-256': signMetaWebhookPayload(raw, fx.metaAppSecret) },
      });
    };

    // 1. User 1 comments "INFO" -> queued for dispatch
    const firstComment = await sendMetaWebhook({
      object: 'instagram',
      entry: [{
        id: 'ig_optout_acct',
        changes: [{
          field: 'comments',
          value: {
            id: 'cmt_before_stop',
            text: 'Send me INFO',
            media: { id: 'm1' },
            from: { id: 'ig_user_stop_1', username: 'user_stop_one' },
          },
        }],
      }],
    });
    assert.equal(firstComment.status, 200);
    assert.equal(firstComment.json.queued_count, 1);

    // 2. User 1 replies "STOP" in DM BEFORE the queued job executes -> must persist opt-out AND cancel queued job!
    const stopDm = await sendMetaWebhook({
      object: 'instagram',
      entry: [{
        id: 'ig_optout_acct',
        messaging: [{
          sender: { id: 'ig_user_stop_1' },
          recipient: { id: 'ig_optout_acct' },
          message: { mid: 'mid_stop_1', text: 'STOP' },
        }],
      }],
    });
    assert.equal(stopDm.status, 200, stopDm.text);
    assert.equal(stopDm.json.opt_out_recorded_count, 1);
    assert.ok(isSenderOptedOut(fx.db, fx.wsId, { platform: 'Instagram', senderId: 'ig_user_stop_1' }));

    // 3. Also test UNSUBSCRIBE and OPT OUT via comment webhooks on User 2 and User 3
    const moreStop = await sendMetaWebhook({
      object: 'instagram',
      entry: [{
        id: 'ig_optout_acct',
        changes: [
          { field: 'comments', value: { id: 'cmt_unsub', text: 'UNSUBSCRIBE', media: { id: 'm1' }, from: { id: 'ig_user_stop_2', username: 'unsub_two' } } },
          { field: 'comments', value: { id: 'cmt_optout', text: 'Please OPT OUT', media: { id: 'm1' }, from: { id: 'ig_user_stop_3', username: 'optout_three' } } },
        ],
      }],
    });
    assert.equal(moreStop.status, 200);
    assert.equal(moreStop.json.opt_out_recorded_count, 2);
    assert.equal(moreStop.json.queued_count, 0);

    // 4. Future matching comment from User 1 ("DEAL") MUST be hard-blocked at ingest!
    const futureComment = await sendMetaWebhook({
      object: 'instagram',
      entry: [{
        id: 'ig_optout_acct',
        changes: [{
          field: 'comments',
          value: {
            id: 'cmt_after_stop',
            text: 'Give me the DEAL',
            media: { id: 'm2' },
            from: { id: 'ig_user_stop_1', username: 'user_stop_one' },
          },
        }],
      }],
    });
    assert.equal(futureComment.status, 200);
    assert.equal(futureComment.json.queued_count, 0);
    assert.equal(futureComment.json.blocked_opt_out_count, 1);

    // 5. TOCTOU Check: User 4 comments "INFO" -> queued; then opted out directly before worker tick -> worker MUST send ZERO DMs!
    const u4Comment = await sendMetaWebhook({
      object: 'instagram',
      entry: [{
        id: 'ig_optout_acct',
        changes: [{
          field: 'comments',
          value: {
            id: 'cmt_u4_toctou',
            text: 'INFO please',
            media: { id: 'm3' },
            from: { id: 'ig_user_toctou', username: 'toctou_user' },
          },
        }],
      }],
    });
    assert.equal(u4Comment.json.queued_count, 1);
    // Insert opt-out directly in table without touching workflow_jobs to specifically test worker pre-dispatch check!
    fx.db.prepare(
      `INSERT INTO automation_opt_outs (id, workspace_id, platform, sender_key, reason)
       VALUES ('opt_direct_toctou', ?, 'all', 'ig_user_toctou', 'toctou_test')`
    ).run(fx.wsId);

    const dmCalls = [];
    await processAutomationJobs(fx.db, {
      workerId: 'optout-worker',
      jobStore: fx.jobStore,
      now: new Date(t0.getTime() + 60000),
      metaDispatcher: async (args) => {
        dmCalls.push(args);
        return { ok: true, provider_dm_id: 'should_never_happen' };
      },
    });
    assert.equal(dmCalls.length, 0, 'ZERO DMs may ever be dispatched to opted-out users!');

    // Verify runs log recorded skipped_opt_out cleanly
    const runs = await httpReq(base, 'GET', `/api/automations/${autoId}/runs`, { headers: auth });
    assert.equal(runs.status, 200);
    assert.ok(runs.json.runs.every((r) => r.status === 'skipped_opt_out' && r.dm_status === 'skipped_opt_out'));

    // 6. Test Opt-Outs REST CRUD: GET, POST, DELETE
    const listRes = await httpReq(base, 'GET', `/api/automations/opt-outs?workspace_id=${fx.wsId}`, { headers: auth });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.json.total, 4);

    const addManual = await httpReq(base, 'POST', '/api/automations/opt-outs', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        platform: 'Instagram',
        sender_id: 'ig_manual_block',
        sender_handle: '@manual_user',
        reason: 'customer_email_request',
      },
    });
    assert.equal(addManual.status, 201, addManual.text);
    const manualOptId = addManual.json.opt_out.id;

    const delRes = await httpReq(base, 'DELETE', `/api/automations/opt-outs?workspace_id=${fx.wsId}&id=${manualOptId}`, {
      headers: auth,
    });
    assert.equal(delRes.status, 200, delRes.text);
    assert.equal(delRes.json.deleted, true);
    assert.equal(isSenderOptedOut(fx.db, fx.wsId, { platform: 'Instagram', senderId: 'ig_manual_block' }), false);

    // Ensure recordOptOut also works programmatically
    const progOpt = recordOptOut(fx.db, {
      workspaceId: fx.wsId,
      platform: 'Facebook Page',
      senderId: 'fb_psid_55',
      reason: 'manual_api',
    });
    assert.ok(progOpt.id.startsWith('opt_'));
  } finally {
    server.close();
    fx.cleanup();
  }
});

// ============================================================================
// TEST 8: Full REST CRUD + Workspace RBAC Isolation
// ============================================================================
test('REST CRUD for /api/plugs and /api/automations enforces auth, viewer read-only, and cross-workspace isolation', async () => {
  const fx = createTempFixture();
  const { server, base } = await startServer(fx.app);
  const ownerAuth = { Authorization: `Bearer ${fx.ownerToken}` };
  const viewerAuth = { Authorization: `Bearer ${fx.viewerToken}` };
  const outsiderAuth = { Authorization: `Bearer ${fx.outsiderToken}` };

  try {
    // Unauthenticated rejected with 401
    assert.equal((await httpReq(base, 'GET', '/api/plugs')).status, 401);
    assert.equal((await httpReq(base, 'GET', '/api/automations')).status, 401);

    // Owner creates plug + automation
    const pCreate = await httpReq(base, 'POST', '/api/plugs', {
      headers: ownerAuth,
      body: {
        workspace_id: fx.wsId,
        name: 'CRUD Plug',
        plug_type: 'auto_plug',
        platform: 'Bluesky',
        min_likes: 20,
        reply_text: 'Check out our docs!',
      },
    });
    assert.equal(pCreate.status, 201);
    const plugId = pCreate.json.plug.id;

    const aCreate = await httpReq(base, 'POST', '/api/automations', {
      headers: ownerAuth,
      body: {
        workspace_id: fx.wsId,
        name: 'CRUD Automation',
        platform: 'Instagram',
        match_type: 'keyword_contains',
        keywords: ['DEMO'],
        dm_templates: ['Demo link!'],
      },
    });
    assert.equal(aCreate.status, 201);
    const autoId = aCreate.json.automation.id;

    // Viewer can READ but CANNOT write/patch/delete
    assert.equal((await httpReq(base, 'GET', `/api/plugs?workspace_id=${fx.wsId}`, { headers: viewerAuth })).status, 200);
    assert.equal((await httpReq(base, 'GET', `/api/automations?workspace_id=${fx.wsId}`, { headers: viewerAuth })).status, 200);
    assert.equal((await httpReq(base, 'PATCH', `/api/plugs/${plugId}`, { headers: viewerAuth, body: { min_likes: 99 } })).status, 403);
    assert.equal((await httpReq(base, 'DELETE', `/api/automations/${autoId}`, { headers: viewerAuth })).status, 403);

    // Outsider cannot read or modify another workspace's rules
    assert.equal((await httpReq(base, 'GET', `/api/plugs?workspace_id=${fx.wsId}`, { headers: outsiderAuth })).status, 403);
    assert.equal((await httpReq(base, 'PATCH', `/api/plugs/${plugId}`, { headers: outsiderAuth, body: { enabled: false } })).status, 403);
    assert.equal((await httpReq(base, 'GET', `/api/automations/${autoId}/runs`, { headers: outsiderAuth })).status, 403);

    // Owner patches and deletes cleanly
    const pPatch = await httpReq(base, 'PATCH', `/api/plugs/${plugId}`, {
      headers: ownerAuth,
      body: { min_likes: 75, enabled: false },
    });
    assert.equal(pPatch.status, 200);
    assert.equal(pPatch.json.plug.min_likes, 75);
    assert.equal(pPatch.json.plug.enabled, false);

    const aPatch = await httpReq(base, 'PATCH', `/api/automations/${autoId}`, {
      headers: ownerAuth,
      body: { pacing_seconds: 10, enabled: false },
    });
    assert.equal(aPatch.status, 200);
    assert.equal(aPatch.json.automation.pacing_seconds, 10);
    assert.equal(aPatch.json.automation.enabled, false);

    assert.equal((await httpReq(base, 'DELETE', `/api/plugs/${plugId}`, { headers: ownerAuth })).status, 200);
    assert.equal((await httpReq(base, 'DELETE', `/api/automations/${autoId}`, { headers: ownerAuth })).status, 200);
    assert.equal((await httpReq(base, 'GET', `/api/plugs/${plugId}`, { headers: ownerAuth })).status, 404);
    assert.equal((await httpReq(base, 'GET', `/api/automations/${autoId}`, { headers: ownerAuth })).status, 404);
  } finally {
    server.close();
    fx.cleanup();
  }
});

// ============================================================================
// TEST 9: Webhook Redelivery Dedup, Default Meta Graph API Dispatcher & express.json({ verify }) Mount
// ============================================================================
test('Meta webhook redelivery deduplicates, defaultMetaDispatcher calls Graph API with token redaction, and express.json verify works', async () => {
  const { encryptToken, loadKey } = require('../src/crypto-box');
  const t0 = new Date('2026-12-17T17:00:00.000Z');
  const fx = createTempFixture({ nowFn: () => t0 });
  const encryptionKey = loadKey(crypto.randomBytes(32).toString('hex'));
  const fakeMetaToken = 'EAAGm0PX4ZCpsBATOPSECRETTOKEN99999';

  // Mount a second Express app WITH upstream express.json({ verify }) to verify app.js integration pattern
  const integratedApp = express();
  integratedApp.use(express.json({
    verify: (req, _res, buf) => { req.rawBody = buf; },
  }));
  integratedApp.use(createPlugsAutomationsRouter(fx.db, {
    jwtSecret: fx.jwtSecret,
    jobStore: fx.jobStore,
    metaAppSecret: fx.metaAppSecret,
    metaVerifyToken: fx.metaVerifyToken,
    encryptionKey,
    nowFn: () => t0,
  }));

  const { server, base } = await startServer(integratedApp);
  const auth = { Authorization: `Bearer ${fx.ownerToken}` };

  try {
    const connId = seedMetaAutomationConnection(fx.db, {
      workspaceId: fx.wsId,
      userId: fx.ownerId,
      platform: 'Instagram',
      handle: '@brand_ig',
      externalId: 'ig_graph_999',
    });
    const encTok = encryptToken(JSON.stringify({ accessToken: fakeMetaToken }), encryptionKey);
    fx.db.prepare('UPDATE social_connections SET access_token_enc = ? WHERE id = ?').run(encTok, connId);

    const aCreate = await httpReq(base, 'POST', '/api/automations', {
      headers: auth,
      body: {
        workspace_id: fx.wsId,
        name: 'Graph API Live Dispatch',
        platform: 'Instagram',
        connection_id: connId,
        enabled: true,
        match_type: 'keyword_contains',
        keywords: ['PDF'],
        public_reply_templates: ['Sent PDF to {{username}}!'],
        dm_templates: ['Hi {{username}}, here is your {{keyword}}!'],
      },
    });
    assert.equal(aCreate.status, 201, aCreate.text);
    const autoId = aCreate.json.automation.id;

    // 1. Send signed webhook via express.json({ verify }) mounted app
    const rawWebhook = JSON.stringify({
      object: 'instagram',
      entry: [{
        id: 'ig_graph_999',
        changes: [{
          field: 'comments',
          value: {
            id: 'cmt_graph_1',
            text: 'Send me the PDF!',
            media: { id: 'ig_m_1' },
            from: { id: 'ig_u_graph_1', username: 'maya_ops' },
          },
        }],
      }],
    });
    const sig = signMetaWebhookPayload(rawWebhook, fx.metaAppSecret);

    const first = await httpReq(base, 'POST', '/api/webhooks/meta/comments', {
      rawBody: rawWebhook,
      headers: { 'X-Hub-Signature-256': sig },
    });
    assert.equal(first.status, 200, first.text);
    assert.equal(first.json.queued_count, 1);

    // 2. Meta retries exact same webhook -> must deduplicate cleanly (0 new jobs!)
    const retry = await httpReq(base, 'POST', '/api/webhooks/meta/comments', {
      rawBody: rawWebhook,
      headers: { 'X-Hub-Signature-256': sig },
    });
    assert.equal(retry.status, 200, retry.text);
    assert.equal(retry.json.queued_count, 0);
    assert.equal(retry.json.results[0].status, 'skipped_duplicate');

    // 3. Execute via defaultMetaDispatcher using mocked fetchImpl -> verifies exact Graph API URLs & payload
    const graphCalls = [];
    const mockFetch = async (url, init) => {
      graphCalls.push({ url, method: init.method, auth: init.headers.Authorization, body: JSON.parse(init.body) });
      if (url.endsWith('/replies')) {
        return { ok: true, status: 200, json: async () => ({ id: 'ig_reply_501' }) };
      }
      return { ok: true, status: 200, json: async () => ({ message_id: 'ig_dm_701' }) };
    };

    const runOut = await processAutomationJobs(fx.db, {
      workerId: 'graph-worker',
      jobStore: fx.jobStore,
      encryptionKey,
      fetchImpl: mockFetch,
      now: t0,
    });
    assert.equal(runOut.processed.length, 1);
    assert.equal(runOut.processed[0].status, 'sent');
    assert.equal(runOut.processed[0].provider_reply_id, 'ig_reply_501');
    assert.equal(runOut.processed[0].provider_dm_id, 'ig_dm_701');
    assert.equal(graphCalls.length, 2);
    assert.equal(graphCalls[0].url, 'https://graph.facebook.com/v21.0/cmt_graph_1/replies');
    assert.deepEqual(graphCalls[0].body, { message: 'Sent PDF to @maya_ops!' });
    assert.equal(graphCalls[1].url, 'https://graph.facebook.com/v21.0/ig_graph_999/messages');
    assert.deepEqual(graphCalls[1].body, {
      recipient: { comment_id: 'cmt_graph_1' },
      message: { text: 'Hi @maya_ops, here is your PDF!' },
    });

    // 4. Verify secret redaction when Meta Graph API returns an error echoing the token!
    const errWebhook = JSON.stringify({
      object: 'instagram',
      entry: [{
        id: 'ig_graph_999',
        changes: [{
          field: 'comments',
          value: {
            id: 'cmt_graph_err',
            text: 'PDF please',
            media: { id: 'ig_m_1' },
            from: { id: 'ig_u_graph_2', username: 'zara_ops' },
          },
        }],
      }],
    });
    const errRes = await httpReq(base, 'POST', '/api/webhooks/meta/comments', {
      rawBody: errWebhook,
      headers: { 'X-Hub-Signature-256': signMetaWebhookPayload(errWebhook, fx.metaAppSecret) },
    });
    assert.equal(errRes.status, 200);
    assert.equal(errRes.json.queued_count, 1);

    await processAutomationJobs(fx.db, {
      workerId: 'graph-worker-err',
      jobStore: fx.jobStore,
      encryptionKey,
      fetchImpl: async () => ({
        ok: false,
        status: 400,
        json: async () => ({ error: { message: `Invalid OAuth token ${fakeMetaToken}` } }),
      }),
      now: new Date(t0.getTime() + 10000),
    });

    const runs = await httpReq(base, 'GET', `/api/automations/${autoId}/runs`, { headers: auth });
    const failedRun = runs.json.runs.find((r) => r.external_comment_id === 'cmt_graph_err');
    assert.equal(failedRun.status, 'failed');
    assert.ok(!failedRun.error_redacted.includes(fakeMetaToken), 'Access token must NEVER leak into automation_runs');
    assert.ok(failedRun.error_redacted.includes('[redacted'));
  } finally {
    server.close();
    fx.cleanup();
  }
});


test('Comment-to-DM drafts are safe and outbound actions stay bound to one eligible workspace account', async () => {
  const t0 = new Date('2026-12-17T15:00:00.000Z');
  const fx = createTempFixture({ nowFn: () => t0 });
  const { server, base } = await startServer(fx.app);
  const auth = { Authorization: 'Bearer ' + fx.ownerToken };
  const insertConn = (account, workspaceId = fx.wsId, userId = fx.ownerId) =>
    seedMetaAutomationConnection(fx.db, { workspaceId, userId, platform: 'Instagram', handle: account, externalId: account });
  try {
    const primary = insertConn('ig_bound_account');
    const second = insertConn('ig_other_account');
    const outsider = insertConn('ig_outside_account', fx.otherWsId, fx.outsiderId);
    const facebook = seedMetaAutomationConnection(fx.db, {
      workspaceId: fx.wsId, userId: fx.ownerId, platform: 'Facebook Page', handle: 'fb_bound_page', externalId: 'fb_bound_page',
    });
    const seed = { workspace_id: fx.wsId, name: 'Bound rule', platform: 'Instagram', match_type: 'any_comment', dm_templates: ['Fixture only'] };
    const post = (extra = {}) => httpReq(base, 'POST', '/api/automations', { headers: auth, body: { ...seed, ...extra } });
    assert.equal((await post({ enabled: true })).status, 400);
    const draft = await post();
    assert.equal(draft.status, 201, draft.text);
    assert.equal(draft.json.automation.enabled, false);
    const id = draft.json.automation.id;
    const route = '/api/automations/' + id;
    const patch = (body) => httpReq(base, 'PATCH', route, { headers: auth, body });

    const writeEvent = async (account, commentId) => {
      const rawBody = JSON.stringify({ object: 'instagram', entry: [{
        id: account, changes: [{ field: 'comments', value: {
          id: commentId, text: 'Please show me', media: { id: 'fixture_media' },
          from: { id: 'fixture_commenter', username: 'fixture' },
        } }],
      }] });
      return httpReq(base, 'POST', '/api/webhooks/meta/comments', {
        rawBody, headers: { 'X-Hub-Signature-256': signMetaWebhookPayload(rawBody, fx.metaAppSecret) },
      });
    };

    assert.equal((await writeEvent('ig_bound_account', 'draft_comment')).json.queued_count, 0);
    assert.equal((await patch({ enabled: true })).status, 400);
    assert.equal((await patch({ enabled: true, connection_id: outsider })).status, 400);
    assert.equal((await patch({ enabled: true, connection_id: facebook })).status, 400);
    fx.db.prepare("UPDATE social_connections SET scopes = 'instagram_basic,instagram_manage_comments,pages_read_engagement' WHERE id = ?").run(second);
    assert.equal((await patch({ enabled: true, connection_id: second })).status, 400);
    const good = await patch({ enabled: true, connection_id: primary });
    assert.equal(good.status, 200, good.text);
    assert.equal(good.json.automation.channel_key, 'Instagram:ig_bound_account');
    assert.equal((await patch({ connection_id: second })).status, 400);
    assert.equal((await writeEvent('ig_other_account', 'other_comment')).json.queued_count, 0);
    const queued = await writeEvent('ig_bound_account', 'bound_comment');
    assert.equal(queued.json.queued_count, 1, queued.text);

    fx.db.prepare('UPDATE social_connections SET disabled = 1 WHERE id = ?').run(primary);
    const list = await httpReq(base, 'GET', '/api/automations?workspace_id=' + fx.wsId, { headers: auth });
    assert.equal(list.json.automations[0].connection_ready, false);
    assert.ok(!list.json.connections.some(c => c.id === primary || c.id === outsider));
    let network = 0;
    const worked = await processAutomationJobs(fx.db, {
      now: new Date(t0.getTime() + 60000), fetchImpl: async () => { network++; throw new Error('Never fetch here'); },
      encryptionKey: Buffer.alloc(32, 4),
    });
    assert.equal(worked.processed[0]?.status, 'skipped');
    assert.equal(network, 0);
    assert.equal((await patch({ enabled: false })).json.automation.enabled, false);
  } finally {
    server.close();
    fx.cleanup();
  }
});


test('Facebook Page public comment replies use the comments edge while private replies use the Page messages edge', async () => {
  const { encryptToken } = require('../src/crypto-box');
  const t0 = new Date('2026-12-17T15:00:00.000Z');
  const encryptionKey = crypto.randomBytes(32);
  const fixtureToken = 'synthetic-provider-token';
  const fx = createTempFixture({ nowFn: () => t0 });
  const { server, base } = await startServer(fx.app);
  const auth = { Authorization: 'Bearer ' + fx.ownerToken };
  try {
    const pageId = '123456789';
    const commentId = '123456789_998765432';
    const connection = seedMetaAutomationConnection(fx.db, {
      workspaceId: fx.wsId, userId: fx.ownerId, platform: 'Facebook Page', handle: 'Fixture Page', externalId: pageId,
    });
    fx.db.prepare('UPDATE social_connections SET access_token_enc = ? WHERE id = ?')
      .run(encryptToken(fixtureToken, encryptionKey), connection);
    const created = await httpReq(base, 'POST', '/api/automations', { headers: auth, body: {
      workspace_id: fx.wsId, name: 'Fixture page reply', platform: 'Facebook Page', connection_id: connection,
      enabled: true, match_type: 'keyword_contains', keywords: ['INFO'],
      public_reply_templates: ['Thanks for asking'], dm_templates: ['Here is the information'],
    } });
    assert.equal(created.status, 201, created.text);

    const rawBody = JSON.stringify({ object: 'page', entry: [{ id: pageId, changes: [{ field: 'feed', value: {
      item: 'comment', verb: 'add', comment_id: commentId, post_id: '123456789_887654321',
      message: 'INFO', from: { id: '987654321', name: 'Fixture Commenter' },
    } }] }] });
    const event = await httpReq(base, 'POST', '/api/webhooks/meta/comments', {
      rawBody, headers: { 'X-Hub-Signature-256': signMetaWebhookPayload(rawBody, fx.metaAppSecret) },
    });
    assert.equal(event.status, 200, event.text);
    assert.equal(event.json.queued_count, 1);

    const calls = [];
    const result = await processAutomationJobs(fx.db, { now: t0, encryptionKey, fetchImpl: async (url, init) => {
      calls.push([new URL(url).pathname, init.method, init.headers.Authorization, JSON.parse(init.body)]);
      const receipt = url.endsWith('/messages') ? { message_id: 'fixture-private' } : { id: 'fixture-public' };
      return { ok: true, status: 200, json: async () => receipt };
    } });
    assert.deepEqual(calls, [
      ['/v21.0/' + commentId + '/comments', 'POST', 'Bearer ' + fixtureToken, { message: 'Thanks for asking' }],
      ['/v21.0/' + pageId + '/messages', 'POST', 'Bearer ' + fixtureToken,
        { recipient: { comment_id: commentId }, message: { text: 'Here is the information' } }],
    ]);
    assert.equal(result.processed[0]?.status, 'sent');
    assert.equal(result.processed[0]?.provider_reply_id, 'fixture-public');
    assert.equal(result.processed[0]?.provider_dm_id, 'fixture-private');
  } finally {
    server.close();
    fx.cleanup();
  }
});
