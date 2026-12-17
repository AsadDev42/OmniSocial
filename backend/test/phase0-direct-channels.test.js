'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const { openDb, MIGRATIONS } = require('../src/db');
const { createApp } = require('../src/app');
const { loadKey } = require('../src/crypto-box');
const { runOnce, karachiToday, normalizeTimeZone, postDueKarachi } = require('../src/scheduler');
const { SUPPORTED_DIRECT_PLATFORMS } = require('../src/direct-publishers');
const {
  CHANNEL_REGISTRY,
  PLATFORM_IDS,
  PLATFORM_NAMES,
  DIRECT_TIER1_IDS,
  CREATION_METHODS,
  getChannelSpec,
  getCatalogPayload,
  validatePlatformMeta,
} = require('../src/channels/registry');
const { historicalDb } = require('./historical-db-fixture');

process.env.OMNI_QUIET_LOG = '1';

const DIRECT_FIXTURES = [
  {
    id: 'bluesky',
    platform: 'Bluesky',
    handle: '@studio.bsky.social',
    config: { identifier: 'studio.bsky.social', appPassword: 'bsky-app-secret-value-1111' },
    secrets: ['bsky-app-secret-value-1111'],
    expectProbe: (url, opts) => {
      assert.equal(url, 'https://bsky.social/xrpc/com.atproto.server.createSession');
      assert.equal(opts.method, 'POST');
      return new Response(JSON.stringify({ did: 'did:plc:phase0test', handle: 'studio.bsky.social', accessJwt: 'eyJ.mock.bsky.jwt.secret' }), { status: 200 });
    },
  },
  {
    id: 'mastodon',
    platform: 'Mastodon',
    handle: '@studio@mastodon.example',
    config: { instanceUrl: 'https://mastodon.example', accessToken: 'mstdn_secret_token_phase0_2222', visibility: 'unlisted', maxChars: '500' },
    secrets: ['mstdn_secret_token_phase0_2222'],
    expectProbe: (url, opts) => {
      assert.equal(url, 'https://mastodon.example/api/v1/accounts/verify_credentials');
      assert.equal(opts.headers.Authorization, 'Bearer mstdn_secret_token_phase0_2222');
      return new Response(JSON.stringify({ id: '42', acct: 'studio' }), { status: 200 });
    },
  },
  {
    id: 'telegram',
    platform: 'Telegram Channel',
    handle: '@omni_broadcast',
    config: { botToken: '123456789:tg_secret_bot_token_phase0_3333', chatId: '@omni_broadcast', disableWebPagePreview: 'true' },
    secrets: ['123456789:tg_secret_bot_token_phase0_3333'],
    expectProbe: (url) => {
      assert.equal(url, 'https://api.telegram.org/bot123456789:tg_secret_bot_token_phase0_3333/getMe');
      return new Response(JSON.stringify({ ok: true, result: { id: 123456789, username: 'omni_bot' } }), { status: 200 });
    },
  },
  {
    id: 'discord',
    platform: 'Discord',
    handle: 'announcements',
    config: { webhookUrl: 'https://discord.com/api/webhooks/123456789012345678/discord_secret_webhook_tok_phase0_4444', username: 'OmniBot' },
    secrets: ['discord_secret_webhook_tok_phase0_4444'],
    expectProbe: (url, opts) => {
      assert.equal(url, 'https://discord.com/api/webhooks/123456789012345678/discord_secret_webhook_tok_phase0_4444');
      assert.equal(opts.method, 'GET');
      return new Response(JSON.stringify({ id: '123456789012345678', name: 'Announcements Hook' }), { status: 200 });
    },
  },
  {
    id: 'wordpress',
    platform: 'WordPress',
    handle: 'company-blog',
    config: { siteUrl: 'https://blog.example.org', username: 'wp_editor', appPassword: 'wpap-secret-password-phase0-5555', status: 'draft' },
    secrets: ['wpap-secret-password-phase0-5555', Buffer.from('wp_editor:wpap-secret-password-phase0-5555').toString('base64')],
    expectProbe: (url, opts) => {
      assert.equal(url, 'https://blog.example.org/wp-json/wp/v2/users/me');
      assert.match(opts.headers.Authorization, /^Basic /);
      return new Response(JSON.stringify({ id: 7, name: 'WP Editor' }), { status: 200 });
    },
  },
  {
    id: 'devto',
    platform: 'Dev.to',
    handle: '@devauthor',
    config: { apiKey: 'devto_secret_api_key_phase0_6666', published: 'false' },
    secrets: ['devto_secret_api_key_phase0_6666'],
    expectProbe: (url, opts) => {
      assert.equal(url, 'https://dev.to/api/users/me');
      assert.equal(opts.headers['api-key'], 'devto_secret_api_key_phase0_6666');
      return new Response(JSON.stringify({ id: 101, username: 'devauthor' }), { status: 200 });
    },
  },
  {
    id: 'hashnode',
    platform: 'Hashnode',
    handle: 'eng-blog',
    config: { accessToken: 'hashnode_pat_secret_phase0_7777', publicationId: '65f1a2b3c4d5e6f7a8b9c0d1' },
    secrets: ['hashnode_pat_secret_phase0_7777'],
    expectProbe: (url, opts) => {
      assert.equal(url, 'https://gql.hashnode.com/');
      assert.equal(opts.method, 'POST');
      assert.equal(opts.headers.Authorization, 'hashnode_pat_secret_phase0_7777');
      return new Response(JSON.stringify({ data: { me: { id: 'hn_u1', username: 'engblog' } } }), { status: 200 });
    },
  },
  {
    id: 'listmonk',
    platform: 'Listmonk',
    handle: 'weekly-digest',
    config: { instanceUrl: 'https://newsletter.example.org', username: 'lmk_api', password: 'listmonk_secret_pass_phase0_8888', listIds: '1, 4', contentType: 'markdown' },
    secrets: ['listmonk_secret_pass_phase0_8888', Buffer.from('lmk_api:listmonk_secret_pass_phase0_8888').toString('base64')],
    expectProbe: (url, opts) => {
      assert.equal(url, 'https://newsletter.example.org/api/lists');
      assert.match(opts.headers.Authorization, /^Basic /);
      return new Response(JSON.stringify({ data: { results: [{ id: 1, name: 'Main' }] } }), { status: 200 });
    },
  },
  {
    id: 'slack',
    platform: 'Slack',
    handle: 'release-updates',
    config: {
      webhookUrl: ['https://hooks.slack.com', 'services', 'TPHASE001', 'BPHASE002', 'slack_secret_hook_token_phase0_9999'].join('/'),
      unfurlLinks: 'false',
    },
    secrets: ['slack_secret_hook_token_phase0_9999'],
    expectProbe: (url, opts) => {
      assert.equal(url, ['https://hooks.slack.com', 'services', 'TPHASE001', 'BPHASE002', 'slack_secret_hook_token_phase0_9999'].join('/'));
      assert.equal(opts.method, 'POST');
      assert.equal(opts.body, '{}');
      // Real Slack returns HTTP 400 "no_text" for valid webhooks on empty body without posting any message
      return new Response('no_text', { status: 400 });
    },
  },
  {
    id: 'lemmy',
    platform: 'Lemmy',
    handle: 'selfhosted',
    config: { instanceUrl: 'https://lemmy.example.org', jwt: 'lemmy_jwt_secret_phase0_0000', communityId: '42', nsfw: 'false' },
    secrets: ['lemmy_jwt_secret_phase0_0000'],
    expectProbe: (url, opts) => {
      assert.equal(url, 'https://lemmy.example.org/api/v3/site');
      assert.equal(opts.headers.Authorization, 'Bearer lemmy_jwt_secret_phase0_0000');
      return new Response(JSON.stringify({ site_view: { site: { name: 'Lemmy' } }, my_user: { local_user_view: { person: { name: 'omni' } } } }), { status: 200 });
    },
  },
];

async function bootServer(t, db, opts = {}) {
  const encryptionKey = opts.encryptionKey || crypto.randomBytes(32).toString('hex');
  const app = createApp(db, {
    jwtSecret: 'phase0-test-jwt-secret-key-at-least-32-chars',
    encryptionKey,
    ...opts,
  });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const req = async (method, relPath, body, token, extraHeaders = {}) => {
    const res = await fetch(base + relPath, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const text = await res.text();
    let json = {};
    try { json = JSON.parse(text); } catch { /* non-json */ }
    return { status: res.status, json, text, headers: res.headers };
  };
  return { base, req, encryptionKey };
}

test('Phase 0 Registry: 37 channels, 11 Tier-1 direct adapters, schemas, and validatePlatformMeta', () => {
  assert.equal(PLATFORM_IDS.length, 37);
  assert.equal(PLATFORM_NAMES.length, 37);
  assert.equal(Object.keys(CHANNEL_REGISTRY).length, 37);
  assert.deepEqual([...DIRECT_TIER1_IDS], [...SUPPORTED_DIRECT_PLATFORMS]);
  assert.equal(DIRECT_TIER1_IDS.length, 11);

  const catalog = getCatalogPayload();
  assert.equal(catalog.length, 37);
  assert.equal(catalog.filter((c) => c.directSupported).length, 11);
  assert.equal(catalog.filter((c) => c.tier === 1).length, 11);

  for (const ch of catalog) {
    assert.ok(ch.id && typeof ch.id === 'string');
    assert.ok(ch.label && typeof ch.label === 'string');
    assert.ok([1, 2, 3, 4].includes(ch.tier), `${ch.id} valid tier`);
    assert.ok(['direct', 'oauth2', 'web3_signer', 'agent_claim', 'aggregator', 'manual'].includes(ch.authMode), `${ch.id} valid authMode`);
    assert.ok(['plain', 'standard', 'markdown', 'html'].includes(ch.editorMode), `${ch.id} valid editorMode`);
    assert.ok(Number.isInteger(ch.maxChars) && ch.maxChars > 0, `${ch.id} positive maxChars`);
    assert.equal(typeof ch.directSupported, 'boolean');
    assert.ok(Array.isArray(ch.directFields));
    assert.equal(ch.platformMetaSchema.type, 'object');
    if (ch.directSupported) {
      assert.equal(ch.tier, 1);
      assert.equal(ch.authMode, 'direct');
      assert.ok(ch.directFields.length >= 1, `${ch.id} has directFields`);
      assert.ok(ch.directFields.some((f) => f.secret === true), `${ch.id} marks secret fields`);
    }
  }

  // Exact lookup by ID, display name, domain, and alias; prototype-safe rejection
  assert.equal(getChannelSpec('wordpress').name, 'WordPress');
  assert.equal(getChannelSpec('dev.to').id, 'devto');
  assert.equal(getChannelSpec('Telegram Channel').id, 'telegram');
  assert.equal(getChannelSpec('medium').tier, 4);
  assert.equal(getChannelSpec('medium').directSupported, false);
  assert.equal(getChannelSpec('__proto__'), null);
  assert.equal(getChannelSpec('constructor'), null);

  // validatePlatformMeta accepts valid schemas & aliases, rejects unknown/oversized/SSRF
  const wpOk = validatePlatformMeta('WordPress', { title: 'Launch Post', status: 'publish', categories: [1, 2] });
  assert.equal(wpOk.ok, true);
  assert.deepEqual(wpOk.normalized, { title: 'Launch Post', status: 'publish', categories: [1, 2] });

  const lmkAlias = validatePlatformMeta('listmonk', { title: 'Newsletter #1', listIds: '1, 4' });
  assert.equal(lmkAlias.ok, true);
  assert.deepEqual(lmkAlias.normalized, { subject: 'Newsletter #1', list_ids: [1, 4] });

  const badUnknown = validatePlatformMeta('wordpress', { bogus_field: 'nope' });
  assert.equal(badUnknown.ok, false);

  const badSsrf = validatePlatformMeta('devto', { title: 'Test', canonical_url: 'http://127.0.0.1/secret' });
  assert.equal(badSsrf.ok, false);

  const badSize = validatePlatformMeta('wordpress', { title: 'a'.repeat(17000) });
  assert.equal(badSize.ok, false);

  const badArr = validatePlatformMeta('wordpress', ['not-an-object']);
  assert.equal(badArr.ok, false);
});

test('Phase 0 Migration: additive columns upgrade cleanly from v30 and guard pre-existing columns', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-p0-mig-'));
  try {
    const file = path.join(dir, 'v30.sqlite');
    const old = historicalDb(file, 30);
    old.prepare("INSERT INTO users (email, password_hash, name) VALUES ('mig@example.invalid', 'hash', 'Mig')").run();
    old.prepare("INSERT INTO posts (user_id, platform, text, status) VALUES (1, 'Instagram', 'Pre-migration post', 'draft')").run();
    // Simulate a partially pre-altered DB to verify column-existence guard
    old.exec("ALTER TABLE posts ADD COLUMN platform_meta TEXT NOT NULL DEFAULT '{}'");
    old.close();

    const upgraded = openDb(file);
    assert.equal(upgraded.prepare('PRAGMA user_version').get().user_version, MIGRATIONS.length);
    const cols = new Set(upgraded.prepare('PRAGMA table_info(posts)').all().map((c) => c.name));
    for (const col of ['platform_meta', 'creation_method', 'thread_items', 'alt_texts', 'post_group_id']) {
      assert.ok(cols.has(col), `posts should have column ${col}`);
    }
    const row = upgraded.prepare('SELECT text, platform_meta, creation_method, thread_items, alt_texts, post_group_id FROM posts WHERE id = 1').get();
    assert.deepEqual({ ...row }, {
      text: 'Pre-migration post',
      platform_meta: '{}',
      creation_method: 'ui',
      thread_items: '[]',
      alt_texts: '[]',
      post_group_id: null,
    });
    upgraded.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Phase 0 Catalog & Direct Connections: connect, list, test, redact, SSRF guard, RBAC, and disconnect all 10 Tier-1 adapters', async (t) => {
  const db = openDb(':memory:');
  t.after(() => db.close());

  let activeProbeHandler = () => {
    throw new Error('Unexpected fetch call');
  };
  let activeLookupImpl;

  const { req } = await bootServer(t, db, {
    fetchImpl: (url, opts) => activeProbeHandler(url, opts),
    lookupImpl: (...args) => (activeLookupImpl ? activeLookupImpl(...args) : Promise.resolve([{ address: '93.184.216.34', family: 4 }])),
  });

  // 1. Public GET /api/channels/catalog (no auth required) + CORS preflight
  const cat = await req('GET', '/api/channels/catalog');
  assert.equal(cat.status, 200);
  assert.equal(cat.json.ok, true);
  assert.equal(cat.json.version, 1);
  assert.equal(cat.json.platforms.length, 37);
  assert.equal(cat.json.platforms.filter((p) => p.directSupported).length, 11);
  assert.equal((await req('GET', '/api/channels/catalog?bogus=1')).status, 400);

  const origin = 'http://localhost:3000';
  for (const [p, m] of [
    ['/api/channels/catalog', 'GET'],
    ['/api/connections/direct', 'GET'],
    ['/api/connections/direct', 'POST'],
    ['/api/connections/direct/1', 'DELETE'],
    ['/api/connections/direct/1/test', 'POST'],
  ]) {
    const pre = await req('OPTIONS', p, undefined, null, {
      Origin: origin,
      'Access-Control-Request-Method': m,
      'Access-Control-Request-Headers': 'content-type, authorization',
    });
    assert.equal(pre.status, 204, `OPTIONS ${m} ${p} should pass`);
  }
  assert.equal((await req('OPTIONS', '/api/channels/catalog', undefined, null, {
    Origin: origin,
    'Access-Control-Request-Method': 'POST',
  })).status, 405);

  // Register owner + editor + viewer in workspace 1
  const owner = (await req('POST', '/api/auth/register', { email: 'p0-owner@example.invalid', password: 'StrongPassword123!', name: 'Owner' })).json;
  const editor = (await req('POST', '/api/auth/register', { email: 'p0-editor@example.invalid', password: 'StrongPassword123!', name: 'Editor' })).json;
  const viewer = (await req('POST', '/api/auth/register', { email: 'p0-viewer@example.invalid', password: 'StrongPassword123!', name: 'Viewer' })).json;
  const wsId = (await req('GET', '/api/workspaces', undefined, owner.token)).json.workspaces[0].id;
  for (const [u, role] of [[editor, 'editor'], [viewer, 'viewer']]) {
    const inv = await req('POST', `/api/workspaces/${wsId}/invite`, { email: u.user.email, role }, owner.token);
    await req('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, u.token);
  }

  // 2. Reject SSRF URLs & Tier-4 manual platforms with zero fetch calls
  const ssrfCases = [
    { platform: 'wordpress', handle: 'ssrf-wp', config: { siteUrl: 'http://127.0.0.1', username: 'u', appPassword: 'secret-value-1234' } },
    { platform: 'mastodon', handle: 'ssrf-ms', config: { instanceUrl: 'https://169.254.169.254', accessToken: 'secret-value-1234' } },
    { platform: 'listmonk', handle: 'ssrf-lm', config: { instanceUrl: 'https://localhost', username: 'u', password: 'secret-value-1234' } },
    { platform: 'lemmy', handle: 'ssrf-le', config: { instanceUrl: 'https://lemmy.internal', jwt: 'secret-value-1234' } },
    { platform: 'discord', handle: 'ssrf-dc', config: { webhookUrl: 'https://evil.example/api/webhooks/123456/secret_token_value' } },
    { platform: 'slack', handle: 'ssrf-sl', config: { webhookUrl: 'https://hooks.slack.com.evil.example/services/T123456/B123456/secret_token_value_1234' } },
  ];
  for (const sc of ssrfCases) {
    const r = await req('POST', '/api/connections/direct', { workspace_id: wsId, ...sc }, owner.token);
    assert.equal(r.status, 400, `SSRF case ${sc.platform} must return 400`);
  }
  for (const manualPlat of ['medium', 'facebook_group', 'x']) {
    const r = await req('POST', '/api/connections/direct', { workspace_id: wsId, platform: manualPlat, handle: 'manual-test', config: { token: 'ignored' } }, owner.token);
    assert.equal(r.status, 400, `Tier-4 ${manualPlat} must be refused`);
  }

  // 3. Connect, verify encrypted storage, list, test, check redaction, and disconnect all 10 Tier-1 adapters
  const createdIds = [];
  for (const fx of DIRECT_FIXTURES) {
    const created = await req('POST', '/api/connections/direct', {
      workspace_id: wsId,
      platform: fx.id,
      handle: fx.handle,
      config: fx.config,
    }, owner.token);
    assert.equal(created.status, 201, `${fx.id} connect failed: ${created.text}`);
    assert.equal(created.json.ok, true);
    assert.equal(created.json.connection.platform, fx.platform);
    assert.equal(created.json.connection.channel_id, fx.id);
    assert.equal(created.json.connection.has_token, true);
    for (const s of fx.secrets) {
      assert.ok(!created.text.includes(s), `${fx.id} create response must NOT contain secret`);
    }
    const dbRow = db.prepare('SELECT access_token_enc FROM social_connections WHERE id = ?').get(created.json.connection.id);
    for (const s of fx.secrets) {
      assert.ok(!String(dbRow.access_token_enc).includes(s), `${fx.id} DB ciphertext must NOT contain raw secret`);
    }
    createdIds.push({ id: created.json.connection.id, fx });
  }

  // List all 10 via GET /api/connections/direct (owner + viewer allowed; zero raw secrets)
  for (const tok of [owner.token, viewer.token]) {
    const listed = await req('GET', `/api/connections/direct?workspace_id=${wsId}`, undefined, tok);
    assert.equal(listed.status, 200);
    assert.equal(listed.json.ok, true);
    assert.equal(listed.json.connections.length, 10);
    assert.equal(listed.json.total, 10);
    for (const fx of DIRECT_FIXTURES) {
      for (const s of fx.secrets) {
        assert.ok(!listed.text.includes(s), `GET /api/connections/direct must never leak ${fx.id} secret`);
      }
    }
  }

  // RBAC: editor & viewer cannot test or disconnect
  for (const denied of [editor.token, viewer.token]) {
    assert.equal((await req('POST', `/api/connections/direct/${createdIds[0].id}/test`, {}, denied)).status, 403);
    assert.equal((await req('DELETE', `/api/connections/direct/${createdIds[0].id}`, undefined, denied)).status, 403);
  }

  // Test all 10 adapters with mocked upstream probes
  for (const { id, fx } of createdIds) {
    activeProbeHandler = fx.expectProbe;
    const tested = await req('POST', `/api/connections/direct/${id}/test`, {}, owner.token);
    assert.equal(tested.status, 200, `${fx.id} test failed: ${tested.text}`);
    assert.equal(tested.json.ok, true);
    assert.equal(tested.json.tested, true);
    assert.ok(tested.json.connection.last_checked_at);
    for (const s of fx.secrets) {
      assert.ok(!tested.text.includes(s), `${fx.id} test success must never leak secret`);
    }
  }

  // Test secret redaction on upstream 401 & network errors
  for (const { id, fx } of createdIds) {
    const leaked = fx.secrets[0];
    activeProbeHandler = () => new Response(JSON.stringify({ error: `Unauthorized token ${leaked}` }), { status: 401 });
    const fail401 = await req('POST', `/api/connections/direct/${id}/test`, {}, owner.token);
    assert.equal(fail401.status, 502);
    assert.equal(fail401.json.ok, false);
    assert.ok(!fail401.text.includes(leaked), `${fx.id} 401 response must redact secret`);
    assert.match(fail401.text, /\[redacted\]/);

    activeProbeHandler = () => { throw new Error(`ECONNREFUSED ${leaked}`); };
    const failNet = await req('POST', `/api/connections/direct/${id}/test`, {}, owner.token);
    assert.equal(failNet.status, 502);
    assert.ok(!failNet.text.includes(leaked), `${fx.id} network error must redact secret`);
  }

  // Test DNS-rebinding SSRF block on POST /api/connections/direct/:id/test (zero fetch calls!)
  let fetchCalledOnSsrf = false;
  activeProbeHandler = () => { fetchCalledOnSsrf = true; return new Response('{}', { status: 200 }); };
  activeLookupImpl = async () => [{ address: '169.254.169.254', family: 4 }];
  const ssrfTest = await req('POST', `/api/connections/direct/${createdIds[4].id}/test`, {}, owner.token);
  assert.equal(ssrfTest.status, 400);
  assert.equal(ssrfTest.json.code, 'ssrf_blocked');
  assert.equal(fetchCalledOnSsrf, false, 'SSRF DNS block must abort before fetch');
  activeLookupImpl = undefined;

  // Disconnect all 10 via DELETE /api/connections/direct/:id
  for (const { id, fx } of createdIds) {
    const del = await req('DELETE', `/api/connections/direct/${id}`, undefined, owner.token);
    assert.equal(del.status, 200, `${fx.id} delete failed: ${del.text}`);
    assert.equal(del.json.ok, true);
    assert.equal(del.json.disconnected, true);
    assert.equal(del.json.connection.status, 'disconnected');
    assert.equal(del.json.connection.has_token, false);
    const wiped = db.prepare('SELECT access_token_enc, status FROM social_connections WHERE id = ?').get(id);
    assert.equal(wiped.access_token_enc, null);
    assert.equal(wiped.status, 'disconnected');
  }

  const afterDel = await req('GET', `/api/connections/direct?workspace_id=${wsId}`, undefined, owner.token);
  assert.equal(afterDel.status, 200);
  assert.equal(afterDel.json.connections.length, 0);
});

test('Phase 0 Posts CRUD, platform_meta, creation_method, IANA timezones, sync compat, and direct scheduler bridge', async (t) => {
  const db = openDb(':memory:');
  t.after(() => db.close());
  const { req, encryptionKey } = await bootServer(t, db);
  const reg = (await req('POST', '/api/auth/register', { email: 'p0-posts@example.invalid', password: 'StrongPassword123!' })).json;
  const token = reg.token;

  // 1. All 7 new platforms accepted in POST /api/posts with platform_meta & creation_method
  const newCases = [
    { platform: 'wordpress', expected: 'WordPress', meta: { title: 'WP Title', status: 'draft', categories: [3] }, method: 'api' },
    { platform: 'dev.to', expected: 'Dev.to', meta: { title: 'Dev Article', tags: ['node', 'js'], published: false, canonical_url: 'https://example.org/post' }, method: 'cli' },
    { platform: 'Hashnode', expected: 'Hashnode', meta: { title: 'Hashnode Post', subtitle: 'Sub', tags: ['webdev'] }, method: 'rss' },
    { platform: 'Listmonk', expected: 'Listmonk', meta: { subject: 'Issue 1', list_ids: [1, 2], content_type: 'markdown' }, method: 'automation' },
    { platform: 'Slack', expected: 'Slack', meta: { unfurl_links: false }, method: 'copilot' },
    { platform: 'Lemmy', expected: 'Lemmy', meta: { title: 'Lemmy Topic', community_id: 42, nsfw: false }, method: 'import' },
    { platform: 'Medium', expected: 'Medium', meta: { title: 'Medium Essay', tags: ['engineering'], publish_status: 'draft' }, method: 'ui' },
  ];

  let wpPostId;
  for (const c of newCases) {
    const r = await req('POST', '/api/posts', {
      platform: c.platform,
      text: `Content for ${c.expected}`,
      platform_meta: c.meta,
      creation_method: c.method,
      timezone: 'Asia/Tokyo',
      thread_items: ['Part 1', 'Part 2'],
      alt_texts: ['Hero graphic'],
      post_group_id: 'grp_phase0_1',
    }, token);
    assert.equal(r.status, 201, `${c.platform} create failed: ${r.text}`);
    assert.equal(r.json.platform, c.expected);
    assert.equal(r.json.creation_method, c.method);
    assert.equal(r.json.timezone, 'Asia/Tokyo');
    assert.deepEqual(JSON.parse(r.json.platform_meta), c.meta);
    assert.deepEqual(JSON.parse(r.json.thread_items), ['Part 1', 'Part 2']);
    assert.deepEqual(JSON.parse(r.json.alt_texts), ['Hero graphic']);
    assert.equal(r.json.post_group_id, 'grp_phase0_1');
    if (c.expected === 'WordPress') wpPostId = r.json.id;
  }

  // Default creation_method is 'ui' when omitted (100% backward compatible)
  const legacyPost = await req('POST', '/api/posts', { platform: 'Instagram', text: 'Classic payload' }, token);
  assert.equal(legacyPost.status, 201);
  assert.equal(legacyPost.json.creation_method, 'ui');
  assert.equal(legacyPost.json.platform_meta, '{}');

  // Reject invalid creation_method, invalid platform_meta (>16KB, unknown key, SSRF), and invalid timezone
  assert.equal((await req('POST', '/api/posts', { platform: 'WordPress', text: 'Hi', creation_method: 'magic_bot' }, token)).status, 400);
  assert.equal((await req('POST', '/api/posts', { platform: 'WordPress', text: 'Hi', platform_meta: { badKey: 1 } }, token)).status, 400);
  assert.equal((await req('POST', '/api/posts', { platform: 'WordPress', text: 'Hi', platform_meta: { title: 'x'.repeat(17000) } }, token)).status, 400);
  assert.equal((await req('POST', '/api/posts', { platform: 'Dev.to', text: 'Hi', platform_meta: { canonical_url: 'https://127.0.0.1/x' } }, token)).status, 400);
  assert.equal((await req('POST', '/api/posts', { platform: 'Instagram', text: 'Hi', timezone: 'Mars/Olympus' }, token)).status, 400);

  // Full IANA timezone normalization & scheduling math
  assert.equal(normalizeTimeZone('Asia/Tokyo'), 'Asia/Tokyo');
  assert.equal(normalizeTimeZone('Pacific/Auckland'), 'Pacific/Auckland');
  assert.equal(normalizeTimeZone('Mars/Olympus'), null);
  assert.equal(postDueKarachi({ date: '2026-12-12', time: '09:00', timezone: 'Asia/Tokyo' }), '2026-12-12 05:00');

  // PUT update preserves/updates platform_meta & validates against platform
  const updated = await req('PUT', `/api/posts/${wpPostId}`, {
    platform_meta: { title: 'Updated WP Title', status: 'publish' },
  }, token);
  assert.equal(updated.status, 200);
  assert.deepEqual(JSON.parse(updated.json.platform_meta), { title: 'Updated WP Title', status: 'publish' });

  // End-to-end direct scheduler bridge: Listmonk post using snake_case platform_meta.list_ids publishes cleanly!
  const lmkConn = await req('POST', '/api/connections/direct', {
    platform: 'listmonk',
    handle: '@digest',
    config: { instanceUrl: 'https://newsletter.example.org', username: 'bot', password: 'lmk_secret_password_999' },
  }, token);
  assert.equal(lmkConn.status, 201);
  const duePost = await req('POST', '/api/posts', {
    platform: 'Listmonk',
    account: '@digest',
    text: '# Weekly Update\nHello subscribers!',
    platform_meta: { subject: 'Weekly Update', list_ids: [7, 9], content_type: 'markdown' },
    date: karachiToday(new Date()),
    time: '00:01',
    timezone: 'Asia/Karachi',
    status: 'ready',
  }, token);
  assert.equal(duePost.status, 201, duePost.text);

  let sentBody = null;
  const runRes = await runOnce(db, {}, new Date(), {
    tokenKey: loadKey(encryptionKey, 'phase0-test-jwt-secret-key-at-least-32-chars'),
    fetchImpl: async (_url, opts) => {
      sentBody = JSON.parse(opts.body);
      return new Response(JSON.stringify({ data: { id: 88, status: 'draft', uuid: 'uuid-88' } }), { status: 200 });
    },
  });
  const outcome = runRes.find((r) => r.postId === duePost.json.id);
  assert.equal(outcome?.state, 'published', JSON.stringify(runRes));
  assert.deepEqual(sentBody.lists, [7, 9]);
  assert.equal(sentBody.subject, 'Weekly Update');
});

test('Phase 0 MCP Server: get_platform_schema, 26 platforms, platform_meta, and creation_method=mcp', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-p0-mcp-'));
  try {
    const dbFile = path.join(dir, 'mcp.sqlite');
    const rpc = (lines) => {
      const proc = spawnSync(process.execPath, [path.join(__dirname, '..', 'mcp-server.js')], {
        input: lines.map((l) => JSON.stringify(l)).join('\n') + '\n',
        encoding: 'utf8',
        env: {
          PATH: process.env.PATH,
          DATABASE_PATH: dbFile,
          OMNI_USER_ID: '1',
          OMNI_CREATE_USER: '1',
          OMNI_USER_EMAIL: 'mcp-phase0@example.invalid',
        },
      });
      assert.equal(proc.status, 0, proc.stderr);
      return proc.stdout.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
    };

    const replies = rpc([
      { jsonrpc: '2.0', id: 1, method: 'tools/list' },
      { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'get_platform_schema', arguments: {} } },
      { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_platform_schema', arguments: { platform: 'dev.to' } } },
      { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_platform_schema', arguments: { platform: 'nonexistent_net' } } },
      {
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: {
          name: 'create_post',
          arguments: {
            platform: 'WordPress',
            text: '<p>Hello from MCP</p>',
            timezone: 'Asia/Tokyo',
            platform_meta: { title: 'MCP WordPress Post', status: 'draft', categories: [5] },
          },
        },
      },
      { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'create_post', arguments: { platform: 'Medium', text: 'Essay draft', platform_meta: { title: 'Honest Boundary' } } } },
      { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'list_posts', arguments: {} } },
    ]);

    const tools = replies[0].result.tools;
    const schemaTool = tools.find((t) => t.name === 'get_platform_schema');
    assert.ok(schemaTool, 'tools/list must expose get_platform_schema');
    assert.equal(schemaTool.annotations.readOnlyHint, true);

    const fullCatalog = JSON.parse(replies[1].result.content[0].text);
    assert.equal(fullCatalog.ok, true);
    assert.equal(fullCatalog.platforms.length, 37);

    const devtoSpec = JSON.parse(replies[2].result.content[0].text);
    assert.equal(devtoSpec.ok, true);
    assert.equal(devtoSpec.platform.id, 'devto');
    assert.equal(devtoSpec.platform.directSupported, true);
    assert.ok(devtoSpec.platform.platformMetaSchema.properties.canonical_url);

    assert.equal(replies[3].result.isError, true);

    assert.equal(replies[4].result.isError, undefined, replies[4].result.content[0].text);
    const createdWp = JSON.parse(replies[4].result.content[0].text);
    assert.equal(createdWp.platform, 'WordPress');
    assert.equal(createdWp.creation_method, 'mcp');
    assert.equal(createdWp.timezone, 'Asia/Tokyo');
    assert.deepEqual(createdWp.platform_meta, { title: 'MCP WordPress Post', status: 'draft', categories: [5] });

    assert.equal(replies[5].result.isError, undefined, replies[5].result.content[0].text);
    const createdMedium = JSON.parse(replies[5].result.content[0].text);
    assert.equal(createdMedium.platform, 'Medium');
    assert.equal(createdMedium.creation_method, 'mcp');

    const listed = JSON.parse(replies[6].result.content[0].text);
    assert.equal(listed.length, 2);
    assert.ok(listed.every((p) => p.creation_method === 'mcp'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
