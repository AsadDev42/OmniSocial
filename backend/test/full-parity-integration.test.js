'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const { openDb, MIGRATIONS } = require('../src/db');
const { createApp } = require('../src/app');
const { runOnce } = require('../src/scheduler');
const {
  CHANNEL_LIST,
  PLATFORM_NAMES,
  getAdapter,
  getAdaptersMap,
  validatePlatformMeta,
} = require('../src/channels/registry');
const { signMetaWebhookPayload } = require('../src/automations-engine');
const { createHitlApprovalRecord } = require('../src/agents/orchestrator');

// Minimal valid 1x1 PNG binary buffer (passes magic-byte & PNG IHDR dimension checks)
const TINY_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

const NEW_10_CHANNELS = [
  { id: 'instagram-standalone', name: 'Instagram Standalone', maxChars: 2200 },
  { id: 'tiktok-business', name: 'TikTok Business', maxChars: 2200 },
  { id: 'farcaster', name: 'Farcaster', maxChars: 800 },
  { id: 'dribbble', name: 'Dribbble', maxChars: 40000 },
  { id: 'twitch', name: 'Twitch', maxChars: 500 },
  { id: 'kick', name: 'Kick', maxChars: 500 },
  { id: 'whop', name: 'Whop', maxChars: 50000 },
  { id: 'vk', name: 'VK', maxChars: 2048 },
  { id: 'mewe', name: 'MeWe', maxChars: 63206 },
  { id: 'moltbook', name: 'Moltbook', maxChars: 300 },
];

function buildHistoricalV33Db(filePath) {
  const db = new DatabaseSync(filePath);
  db.function('omni_norm', { deterministic: true }, (v) => String(v ?? '').trim().replace(/^@+/, '').normalize('NFC').toLowerCase());
  db.function('omni_search', { deterministic: true }, (v) => String(v ?? '').normalize('NFKC').toLowerCase());
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  for (let i = 0; i < 33; i++) {
    db.exec('BEGIN');
    db.exec(MIGRATIONS[i]);
    db.exec(`PRAGMA user_version = ${i + 1}`);
    db.exec('COMMIT');
  }
  return db;
}

async function bootFullParityServer(t, opts = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-full-parity-'));
  const mediaDir = path.join(tmpDir, 'media');
  const db = opts.db || openDb(':memory:');
  const jwtSecret = 'full-parity-integration-secret-key-32-chars-min';
  const encryptionKey = crypto.randomBytes(32).toString('hex');

  const app = createApp(db, {
    jwtSecret,
    encryptionKey,
    registrationOpen: true,
    mediaDir,
    env: opts.env || { NODE_ENV: 'test' },
    metaAppSecret: opts.metaAppSecret || 'meta_test_webhook_secret_123',
    metaVerifyToken: opts.metaVerifyToken || 'meta_verify_token_123',
    fetchImpl: opts.fetchImpl || (async () => new Response(JSON.stringify({ ok: true }), { status: 200 })),
    lookupImpl: opts.lookupImpl || (async () => [{ address: '93.184.216.34', family: 4 }]),
    whatsappInboxEnv: {},
    ...opts.appOpts,
  });

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));

  t.after(async () => {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    if (!opts.db) {
      try { db.close(); } catch { /* ignore */ }
    }
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
  });

  const base = `http://127.0.0.1:${server.address().port}`;
  const req = async (method, urlPath, body, token, extraHeaders = {}) => {
    const headers = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...extraHeaders,
    };
    let payload;
    if (Buffer.isBuffer(body)) {
      payload = body;
    } else if (typeof body === 'string') {
      if (!headers['Content-Type'] && !headers['content-type']) {
        headers['Content-Type'] = 'application/json';
      }
      payload = body;
    } else if (body !== undefined) {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      payload = JSON.stringify(body);
    }

    const res = await fetch(base + urlPath, {
      method,
      redirect: 'manual',
      headers,
      ...(payload !== undefined ? { body: payload } : {}),
    });
    const buf = Buffer.from(await res.arrayBuffer());
    const text = buf.toString('utf8');
    let json = null;
    try { json = JSON.parse(text); } catch { /* non-json */ }
    return { status: res.status, headers: res.headers, text, json, buffer: buf };
  };

  const register = async (email, name = 'Founder') => {
    const r = await req('POST', '/api/auth/register', {
      email,
      name,
      password: 'StrongPassword123!',
    });
    assert.equal(r.status, 201, `register failed: ${r.text}`);
    return r.json;
  };

  return { db, base, req, register, encryptionKey, mediaDir };
}

test('Migrations #34–48 upgrade v33 to v48 and preserve all 97 persistent SQLite tables', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-v34-mig-'));
  try {
    const dbFile = path.join(dir, 'v33.sqlite');
    const old = buildHistoricalV33Db(dbFile);
    assert.equal(old.prepare('PRAGMA user_version').get().user_version, 33);
    old.prepare("INSERT INTO users (email, password_hash, name) VALUES ('v33@example.invalid', 'hash', 'V33')").run();
    old.prepare("INSERT INTO posts (user_id, platform, text, status) VALUES (1, 'Instagram', 'Keep me across v34', 'draft')").run();
    old.prepare("INSERT INTO publish_queue (user_id,post_id,due_at,state,detail) VALUES(1,1,'2026-12-18 09:00','failed','delivery-verification-required: legacy hold')").run();
    old.close();

    const upgraded = openDb(dbFile);
    try {
      assert.equal(MIGRATIONS.length, 48);
      assert.equal(upgraded.prepare('PRAGMA user_version').get().user_version, 48);
      assert.ok(upgraded.prepare('PRAGMA table_info(posts)').all().some(column => column.name === 'team_video_asset_id'));

      const tables = upgraded
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
        .all()
        .map((r) => r.name);
      assert.equal(tables.length, 97, `Expected 97 tables in v48, got ${tables.length}`);

      const tableSet = new Set(tables);
      for (const expectedTable of [
        'whatsapp_rule_drafts',
        'meta_inbox_reply_attempts',
        'publish_delivery_receipts',
        'support_tickets',
        'support_ticket_events',
        'team_review_opinions',
        'media_assets',
        'workspace_oauth_apps',
        'oauth_pkce_states',
        'client_connect_tokens',
        'share_sets',
        'share_set_posts',
        'share_set_answers',
        'mentions_cache',
        'plug_rules',
        'plug_executions',
        'automations',
        'automation_runs',
        'automation_opt_outs',
        'analytics_channel_snapshots',
        'analytics_post_metrics',
        'github_repos',
        'github_star_snapshots',
        'agent_trace_spans',
        'agent_pipeline_runs',
        'agent_artifacts',
        'copilot_threads',
        'copilot_messages',
        'hitl_approvals',
        'ai_connector_keys',
        'notifications',
        'user_notification_prefs',
        'system_announcements',
        'tenant_branding',
        'oidc_states',
        'stripe_webhook_events',
        'workspace_subscriptions',
        'voice_sessions',
        'voice_hitl_proposals',
        'public_bio',
        'post_releases',
        'funnel_sites',
        'funnel_files',
        'funnel_visits',
        'funnel_leads',
      ]) {
        assert.ok(tableSet.has(expectedTable), `Missing v34 table: ${expectedTable}`);
      }

      const preserved = upgraded.prepare('SELECT text FROM posts WHERE id = 1').get();
      assert.equal(preserved.text, 'Keep me across v34');
      assert.equal(upgraded.prepare('SELECT detail FROM publish_queue WHERE post_id=1').get().detail,
        'delivery-verification-required: legacy hold');
      assert.equal(upgraded.prepare('SELECT COUNT(*) AS n FROM publish_delivery_receipts').get().n, 0);
    } finally {
      upgraded.close();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('37-channel unified registry & getAdapter() wire all 22 Phase-4 adapters, Nostr, and 10 Tier-1 direct adapters', () => {
  assert.equal(CHANNEL_LIST.length, 37);
  assert.equal(PLATFORM_NAMES.length, 37);

  for (const ch of NEW_10_CHANNELS) {
    assert.ok(PLATFORM_NAMES.includes(ch.name), `PLATFORM_NAMES missing ${ch.name}`);
    const adapter = getAdapter(ch.id);
    assert.ok(adapter, `getAdapter(${ch.id}) returned null`);
    assert.equal(typeof adapter.publish, 'function', `adapter ${ch.id} missing publish()`);
  }

  // Verify all 22 Phase-4 adapters + Nostr + 10 Tier-1 direct publishers = 33 executable adapters
  let loadedCount = 0;
  for (const ch of CHANNEL_LIST) {
    if (getAdapter(ch.id)) loadedCount++;
  }
  assert.equal(loadedCount, 33);

  const map = getAdaptersMap();
  assert.equal(typeof map.get, 'function');
  assert.equal(map.get('facebook').id, 'facebook_page');
  assert.equal(map.get('linkedin').id, 'linkedin_profile');
  assert.equal(map.get('instagram_standalone').id, 'instagram-standalone');
  assert.equal(map.get('tiktok_business').id, 'tiktok-business');
  assert.equal(map.get('nostr').id, 'nostr');
  assert.equal(map.get('bluesky').id, 'bluesky');

  // Verify nested object validation for TikTok Business platform_meta
  const metaOk = validatePlatformMeta('TikTok Business', {
    privacy_level: 'PUBLIC_TO_EVERYONE',
    music: { id: 'trk_1', title: 'Track', audio_volume: 75, video_volume: 50 },
    location: { id: 'poi_1', name: 'Karachi' },
  });
  assert.equal(metaOk.ok, true, metaOk.error);
});

test('Full-parity live createApp(): all 7 Phase 3-7 router families operate together on a real v34 SQLite database', async (t) => {
  const { db, req, register } = await bootFullParityServer(t);
  const user = await register('founder@fullparity.invalid', 'Parity Founder');
  const token = user.token;

  // Ensure default workspace exists
  const wsList = await req('GET', '/api/workspaces', undefined, token);
  assert.equal(wsList.status, 200);
  const wsId = wsList.json.workspaces[0].id;

  // 1. 37-channel catalog + creating posts for newly added Postiz channels
  const catalog = await req('GET', '/api/channels/catalog');
  assert.equal(catalog.status, 200);
  assert.equal(catalog.json.ok, true);
  assert.equal(catalog.json.platforms.length, 37);
  for (const ch of NEW_10_CHANNELS) {
    const found = catalog.json.platforms.find((p) => p.id === ch.id);
    assert.ok(found, `Catalog missing ${ch.id}`);
    assert.equal(found.name, ch.name);
    assert.equal(found.maxChars, ch.maxChars);
  }

  for (const ch of NEW_10_CHANNELS) {
    const created = await req('POST', '/api/posts', {
      workspace_id: wsId,
      platform: ch.name,
      text: `Full-parity draft for ${ch.name}`,
      status: 'draft',
    }, token);
    assert.equal(created.status, 201, `POST /api/posts failed for ${ch.name}: ${created.text}`);
    assert.equal(created.json.platform, ch.name);
  }

  // 2. Phase 3: Media Storage & Design Studio (/api/media*)
  const storageCfg = await req('GET', `/api/media/storage-config?workspace_id=${wsId}`, undefined, token);
  assert.equal(storageCfg.status, 200, storageCfg.text);
  assert.equal(storageCfg.json.ok, true);
  assert.equal(storageCfg.json.driver, 'local_disk');

  // Upload valid PNG via raw binary image/png (verifies Content-Type gate allows binary media)
  const uploaded = await req('POST', `/api/media?workspace_id=${wsId}&filename=pixel.png`, TINY_PNG_BUFFER, token, {
    'Content-Type': 'image/png',
    'X-Media-Alt-Text': '1x1 test pixel',
  });
  assert.equal(uploaded.status, 201, uploaded.text);
  assert.equal(uploaded.json.ok, true);
  assert.equal(uploaded.json.item.mime_type, 'image/png');
  assert.ok(uploaded.json.item.url);

  // Fetch blob via 15m HMAC signed URL (no auth header needed)
  const blobRes = await req('GET', uploaded.json.item.url);
  assert.equal(blobRes.status, 200);
  assert.ok(blobRes.buffer.length > 0);

  // Reject spoofed HTML disguised as PNG
  const spoofed = await req('POST', `/api/media?workspace_id=${wsId}&filename=evil.png`, {
    workspace_id: wsId,
    filename: 'evil.png',
    mime_type: 'image/png',
    content_base64: Buffer.from('<script>alert(1)</script>').toString('base64'),
  }, token);
  assert.ok([400, 415].includes(spoofed.status), `Expected 400/415 for spoofed PNG, got ${spoofed.status}`);

  // 3. Phase 4A: Tier-2 OAuth2/PKCE Vault, BYOK Apps & 1-Hr Client Connect Links
  const byokList = await req('GET', `/api/oauth-apps/byok?workspace_id=${wsId}`, undefined, token);
  assert.equal(byokList.status, 200, byokList.text);
  assert.equal(byokList.json.ok, true);

  const byokSave = await req('POST', '/api/oauth-apps/byok', {
    workspace_id: wsId,
    provider: 'tiktok-business',
    client_id: 'tt_biz_client_123',
    client_secret: 'super_secret_tt_biz_value_999',
  }, token);
  assert.ok([200, 201].includes(byokSave.status), byokSave.text);
  assert.ok(!byokSave.text.includes('super_secret_tt_biz_value_999'), 'BYOK response must never leak client_secret');

  const clientLink = await req('POST', '/api/integrations/connect-link', {
    workspace_id: wsId,
    provider: 'instagram-standalone',
    label: 'Client Onboarding',
    ttl_seconds: 1800,
  }, token);
  assert.equal(clientLink.status, 201, clientLink.text);
  assert.equal(clientLink.json.ok, true);

  // 4. Phase 4B: Auto-Plugs & Meta Comment-to-DM + rawBody HMAC verification
  const plugsGet = await req('GET', `/api/plugs?workspace_id=${wsId}`, undefined, token);
  assert.equal(plugsGet.status, 200, plugsGet.text);
  assert.equal(plugsGet.json.ok, true);

  const autosGet = await req('GET', `/api/automations?workspace_id=${wsId}`, undefined, token);
  assert.equal(autosGet.status, 200, autosGet.text);
  assert.equal(autosGet.json.ok, true);

  const metaPayloadStr = JSON.stringify({ object: 'instagram', entry: [] });
  const badMeta = await req('POST', '/api/webhooks/meta/comments', metaPayloadStr, null, {
    'Content-Type': 'application/json',
    'X-Hub-Signature-256': 'sha256=' + '0'.repeat(64),
  });
  assert.ok([401, 403].includes(badMeta.status), `Bad Meta HMAC must be rejected, got ${badMeta.status}: ${badMeta.text}`);

  const validSig = signMetaWebhookPayload(metaPayloadStr, 'meta_test_webhook_secret_123');
  const goodMeta = await req('POST', '/api/webhooks/meta/comments', metaPayloadStr, null, {
    'Content-Type': 'application/json',
    'X-Hub-Signature-256': validSig,
  });
  assert.equal(goodMeta.status, 200, `Valid Meta HMAC via req.rawBody must succeed: ${goodMeta.text}`);
  assert.equal(goodMeta.json.ok, true);

  // 5. Phase 4C: Live Analytics (Honest Metrics) & GitHub Stars
  const liveChannels = await req('GET', `/api/analytics/live/channels?workspace_id=${wsId}&period=30`, undefined, token);
  assert.equal(liveChannels.status, 200, liveChannels.text);
  assert.equal(liveChannels.json.ok, true);

  const ghRepos = await req('GET', `/api/analytics/github/repos?workspace_id=${wsId}`, undefined, token);
  assert.equal(ghRepos.status, 200, ghRepos.text);
  assert.equal(ghRepos.json.ok, true);

  // 6. Phase 5: Multi-Agent Social OS Copilot, Thread Splitter & Blocking HITL Approvals
  const threadsGet = await req('GET', `/api/copilot/threads?workspace_id=${wsId}`, undefined, token);
  assert.equal(threadsGet.status, 200, threadsGet.text);
  assert.equal(threadsGet.json.ok, true);

  const splitRes = await req('POST', '/api/ai/split-thread', {
    workspace_id: wsId,
    platform: 'X (Twitter)',
    text: 'OmniSocial v34 ships 37 channels, local media storage, multi-agent Social OS with adversarial prompt injection sanitization, blocking HITL approval cards, live analytics with honest blank nulls, and strict zero-CDN CSP.',
  }, token);
  assert.equal(splitRes.status, 200, splitRes.text);
  assert.equal(splitRes.json.ok, true);

  const hitlGet = await req('GET', `/api/hitl/approvals?workspace_id=${wsId}`, undefined, token);
  assert.equal(hitlGet.status, 200, hitlGet.text);
  assert.equal(hitlGet.json.ok, true);

  // Verify scheduler tick expires timed-out pending HITL approvals (default_reject)
  const pastTime = new Date(Date.now() - 48 * 3600 * 1000).getTime();
  const expiredRec = createHitlApprovalRecord(db, {
    traceId: 'trc_sched_expire_1',
    workspaceId: wsId,
    gateType: 'blocking_approval',
    actionType: 'post.publish',
    triggerReason: 'Low confidence test',
    decisionSummary: 'Hold post until human review',
    recommendedAction: 'Review and edit before publishing',
    confidence: 0.45,
    slaHours: 1,
    now: () => pastTime,
  });
  assert.equal(expiredRec.status, 'pending');
  await runOnce(db, {}, new Date(), { pollRss: false });
  const afterTick = db.prepare('SELECT status FROM hitl_approvals WHERE id = ?').get(expiredRec.id);
  assert.equal(afterTick.status, 'expired_rejected');

  // 7. Phase 6: Notifications, Branding & Billing ($0 unlimited default when OMNI_SAAS_BILLING !== '1')
  const notifRes = await req('GET', '/api/notifications', undefined, token);
  assert.equal(notifRes.status, 200, notifRes.text);
  assert.equal(notifRes.json.ok, true);

  const brandRes = await req('GET', `/api/enterprise/branding?workspace_id=${wsId}`, undefined, token);
  assert.equal(brandRes.status, 200, brandRes.text);
  assert.equal(brandRes.json.ok, true);
  assert.equal(brandRes.json.branding.frozen_brand_assets_untouched, true);

  const billingRes = await req('GET', `/api/billing/entitlements?workspace_id=${wsId}`, undefined, token);
  assert.equal(billingRes.status, 200, billingRes.text);
  assert.equal(billingRes.json.ok, true);
  assert.equal(billingRes.json.plan, 'self_hosted_unlimited');
  assert.equal(billingRes.json.unlimited, true);
  assert.equal(billingRes.json.priceMonthlyUsd, 0);
  assert.equal(billingRes.json.saasBillingEnabled, false);

  // 8. Phase 7: Opt-In Voice Agents — strictly default-OFF (OMNI_VOICE_ENABLED=0)
  const voiceStatus = await req('GET', '/api/voice/status');
  assert.equal(voiceStatus.status, 200, voiceStatus.text);
  assert.equal(voiceStatus.json.ok, true);
  assert.equal(voiceStatus.json.enabled, false);
  assert.equal(voiceStatus.json.constitution_hold, true);

  const voiceSessionBlocked = await req('POST', '/api/voice/session', {
    workspace_id: wsId,
    agent_role: 'ops_copilot',
  }, token);
  assert.equal(voiceSessionBlocked.status, 403, voiceSessionBlocked.text);
  assert.equal(voiceSessionBlocked.json.ok, false);
  assert.equal(voiceSessionBlocked.json.code, 'VOICE_MODULE_DISABLED');

  const voiceLocalBlocked = await req('POST', '/api/voice/local-turn', {
    workspace_id: wsId,
    transcript: 'What is due today?',
  }, token);
  assert.equal(voiceLocalBlocked.status, 403, voiceLocalBlocked.text);
  assert.equal(voiceLocalBlocked.json.code, 'VOICE_MODULE_DISABLED');
});

test('Phase 7 Voice Router works at $0 local-turn when explicitly opted in via OMNI_VOICE_ENABLED=1', async (t) => {
  const { req, register } = await bootFullParityServer(t, {
    env: { NODE_ENV: 'test', OMNI_VOICE_ENABLED: '1' },
  });
  const user = await register('voice-optin@fullparity.invalid', 'Voice OptIn');
  const wsId = (await req('GET', '/api/workspaces', undefined, user.token)).json.workspaces[0].id;

  const status = await req('GET', '/api/voice/status');
  assert.equal(status.status, 200);
  assert.equal(status.json.enabled, true);

  const turn = await req('POST', '/api/voice/local-turn', {
    workspace_id: wsId,
    transcript: 'What is due today?',
  }, user.token);
  assert.equal(turn.status, 200, turn.text);
  assert.equal(turn.json.ok, true);
  assert.equal(turn.json.cost_usd, 0);
  assert.equal(turn.json.requires_hitl, true);
});
