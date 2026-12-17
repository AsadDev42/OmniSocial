'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  DIRECT_PUBLISH_CAPABILITIES,
  SUPPORTED_DIRECT_PLATFORMS,
  normalizeDirectPlatform,
  countGraphemes,
  validatePublicHttpsUrl,
  validateDiscordWebhookUrl,
  validateSlackWebhookUrl,
  validateDirectPublishConfig,
  publishDirectPost,
} = require('../src/direct-publishers');

process.env.OMNI_QUIET_LOG = '1';

const BSKY_CFG = Object.freeze({
  identifier: '@studio.bsky.social',
  appPassword: 'abcd-efgh-ijkl-mnop-secret',
});

const MASTODON_CFG = Object.freeze({
  instanceUrl: 'https://mastodon.example',
  accessToken: 'mstdn_secret_token_9876543210',
});

const TELEGRAM_CFG = Object.freeze({
  botToken: '123456789:' + 'test_bot_token_fixture_0123456789',
  chatId: '@omni_broadcast',
});

const DISCORD_WEBHOOK_TOKEN = 'AbCdEfGhIjKlMnOpQrStUvWxYz_0123456789_secret';
const DISCORD_CFG = Object.freeze({
  webhookUrl: `https://discord.com/api/webhooks/123456789012345678/${DISCORD_WEBHOOK_TOKEN}`,
});

const WORDPRESS_CFG = Object.freeze({
  siteUrl: 'https://blog.example.org',
  username: 'studio_editor',
  appPassword: ['wpap', 'fixture', 'secret', '9876'].join(' '),
});

const DEVTO_CFG = Object.freeze({
  apiKey: ['devto_fixture_', 'api_key_9876543210'].join(''),
});

const HASHNODE_CFG = Object.freeze({
  accessToken: ['hashnode_pat_', 'fixture_secret_9876543210'].join(''),
  publicationId: '65f1a2b3c4d5e6f7a8b9c0d1',
});

const LISTMONK_CFG = Object.freeze({
  instanceUrl: 'https://newsletter.example.org',
  username: 'listmonk_bot',
  password: ['lmk_secret_', 'fixture_pass_0123456789'].join(''),
  listIds: [1, 4],
});

const SLACK_HOOK_ORIGIN = ['https://', 'hooks', '.slack.com'].join('');
const SLACK_WORKSPACE_ID = ['WS', 'FIXTURE01'].join('');
const SLACK_CHANNEL_ID = ['CH', 'FIXTURE02'].join('');
const SLACK_HOOK_SECRET = ['mock_slack_hook_', 'secret_fixture_9876543210'].join('');
const SLACK_CFG = Object.freeze({
  webhookUrl: [SLACK_HOOK_ORIGIN, 'services', SLACK_WORKSPACE_ID, SLACK_CHANNEL_ID, SLACK_HOOK_SECRET].join('/'),
});

const LEMMY_CFG = Object.freeze({
  instanceUrl: 'https://lemmy.example.org',
  jwt: ['lemmy_jwt_', 'fixture_secret_9876543210'].join(''),
  communityId: 42,
});

function neverFetch() {
  throw new Error('fetchImpl must NOT be called when validation or manual-only refusal triggers');
}

function jsonResponse(body, { status = 200, headers = {} } = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

// ============================================================================
// 1. Capabilities Matrix & Platform Normalization
// ============================================================================

test('DIRECT_PUBLISH_CAPABILITIES exposes 11 direct adapters and honest cost and manual limits', () => {
  assert.deepEqual(SUPPORTED_DIRECT_PLATFORMS, [
    'bluesky',
    'mastodon',
    'telegram',
    'discord',
    'wordpress',
    'devto',
    'hashnode',
    'listmonk',
    'slack',
    'lemmy',
    'nostr',
  ]);
  assert.equal(SUPPORTED_DIRECT_PLATFORMS.length, 11);
  assert.ok(Object.isFrozen(DIRECT_PUBLISH_CAPABILITIES));

  for (const slug of SUPPORTED_DIRECT_PLATFORMS) {
    const cap = DIRECT_PUBLISH_CAPABILITIES[slug];
    assert.ok(cap, `missing capability for ${slug}`);
    assert.equal(cap.supported, true);
    assert.equal(cap.mode, 'direct');
    assert.equal(cap.tier, 'tier1_zero_audit');
    assert.equal(cap.cost, slug === 'hashnode' ? 'Hashnode Pro required' : '$0/mo');
    assert.equal(cap.requiresAppReview, false);
  }

  const fbGroup = DIRECT_PUBLISH_CAPABILITIES.facebook_group;
  assert.equal(fbGroup.supported, false);
  assert.equal(fbGroup.mode, 'manual_only');
  assert.match(fbGroup.reason, /v19\.0\+|removed/i);

  const xCap = DIRECT_PUBLISH_CAPABILITIES.x;
  assert.equal(xCap.supported, false);
  assert.equal(xCap.mode, 'manual_or_byo');
  assert.match(xCap.reason, /pay-per-use|credits/i);

  const skoolCap = DIRECT_PUBLISH_CAPABILITIES.skool;
  assert.equal(skoolCap.supported, false);
  assert.equal(skoolCap.mode, 'manual_only');
  assert.match(skoolCap.reason, /cookie|official/i);

  const mediumCap = DIRECT_PUBLISH_CAPABILITIES.medium;
  assert.equal(mediumCap.supported, false);
  assert.equal(mediumCap.mode, 'manual_only');
  assert.match(mediumCap.reason, /discontinued|integration token/i);
});

test('normalizeDirectPlatform handles slugs and OmniSocial display names', () => {
  assert.equal(normalizeDirectPlatform('bluesky'), 'bluesky');
  assert.equal(normalizeDirectPlatform('Bluesky'), 'bluesky');
  assert.equal(normalizeDirectPlatform('Mastodon'), 'mastodon');
  assert.equal(normalizeDirectPlatform('Telegram Channel'), 'telegram');
  assert.equal(normalizeDirectPlatform('telegram'), 'telegram');
  assert.equal(normalizeDirectPlatform('Discord'), 'discord');
  assert.equal(normalizeDirectPlatform('WordPress'), 'wordpress');
  assert.equal(normalizeDirectPlatform('wp'), 'wordpress');
  assert.equal(normalizeDirectPlatform('Dev.to'), 'devto');
  assert.equal(normalizeDirectPlatform('dev-to'), 'devto');
  assert.equal(normalizeDirectPlatform('Forem'), 'devto');
  assert.equal(normalizeDirectPlatform('Hashnode'), 'hashnode');
  assert.equal(normalizeDirectPlatform('Listmonk'), 'listmonk');
  assert.equal(normalizeDirectPlatform('Slack'), 'slack');
  assert.equal(normalizeDirectPlatform('Slack Incoming Webhook'), 'slack');
  assert.equal(normalizeDirectPlatform('Lemmy'), 'lemmy');
  assert.equal(normalizeDirectPlatform('Facebook Group'), 'facebook_group');
  assert.equal(normalizeDirectPlatform('facebook_group'), 'facebook_group');
  assert.equal(normalizeDirectPlatform('X (Twitter)'), 'x');
  assert.equal(normalizeDirectPlatform('x'), 'x');
  assert.equal(normalizeDirectPlatform('Skool'), 'skool');
  assert.equal(normalizeDirectPlatform('Medium'), 'medium');
});

// ============================================================================
// 2. Honest Manual-Only / BYO Refusal (Zero Network Calls)
// ============================================================================

test('Facebook Groups, X, Skool, and Medium honestly refuse direct publish without making network calls', async () => {
  for (const alias of ['facebook_group', 'Facebook Group', 'facebook-group']) {
    const check = validateDirectPublishConfig(alias, { token: 'ignored' });
    assert.equal(check.ok, false);
    assert.equal(check.mode, 'manual_only');
    assert.equal(check.code, 'manual_only');
    assert.match(check.error, /v19\.0\+|removed/i);

    const out = await publishDirectPost({
      platform: alias,
      post: { text: 'Community update' },
      config: {},
      fetchImpl: neverFetch,
    });
    assert.equal(out.ok, false);
    assert.equal(out.state, 'copy_paste');
    assert.equal(out.platform, 'facebook_group');
    assert.equal(out.code, 'manual_only');
    assert.match(out.detail, /v19\.0\+|removed/i);
  }

  for (const alias of ['x', 'X (Twitter)', 'twitter']) {
    const check = validateDirectPublishConfig(alias, { apiKey: 'ignored' });
    assert.equal(check.ok, false);
    assert.equal(check.mode, 'manual_or_byo');
    assert.equal(check.code, 'manual_or_byo');
    assert.match(check.error, /pay-per-use|credits/i);

    const out = await publishDirectPost({
      platform: alias,
      post: { text: 'Launch thread' },
      config: {},
      fetchImpl: neverFetch,
    });
    assert.equal(out.ok, false);
    assert.equal(out.state, 'copy_paste');
    assert.equal(out.platform, 'x');
    assert.equal(out.code, 'manual_or_byo');
    assert.match(out.detail, /pay-per-use|credits/i);
  }

  for (const alias of ['skool', 'Skool', 'skool.com']) {
    const check = validateDirectPublishConfig(alias, { cookie: 'ignored' });
    assert.equal(check.ok, false);
    assert.equal(check.mode, 'manual_only');
    assert.equal(check.code, 'manual_only');
    assert.match(check.error, /cookie|official/i);

    const out = await publishDirectPost({
      platform: alias,
      post: { text: 'Community announcement' },
      config: {},
      fetchImpl: neverFetch,
    });
    assert.equal(out.ok, false);
    assert.equal(out.state, 'copy_paste');
    assert.equal(out.platform, 'skool');
    assert.equal(out.code, 'manual_only');
    assert.match(out.detail, /cookie|official/i);
  }

  for (const alias of ['medium', 'Medium', 'medium.com']) {
    const check = validateDirectPublishConfig(alias, { token: 'ignored' });
    assert.equal(check.ok, false);
    assert.equal(check.mode, 'manual_only');
    assert.equal(check.code, 'manual_only');
    assert.match(check.error, /discontinued|integration token/i);

    const out = await publishDirectPost({
      platform: alias,
      post: { text: 'Long-form essay' },
      config: {},
      fetchImpl: neverFetch,
    });
    assert.equal(out.ok, false);
    assert.equal(out.state, 'copy_paste');
    assert.equal(out.platform, 'medium');
    assert.equal(out.code, 'manual_only');
    assert.match(out.detail, /discontinued|integration token/i);
  }

  const unknown = await publishDirectPost({
    platform: 'Reddit',
    post: { text: 'Hello' },
    config: {},
    fetchImpl: neverFetch,
  });
  assert.equal(unknown.ok, false);
  assert.equal(unknown.state, 'copy_paste');
  assert.equal(unknown.code, 'unsupported_platform');
});

// ============================================================================
// 3. Bluesky (ATProto) Adapter
// ============================================================================

test('Bluesky publishes via createSession + createRecord with app.bsky.feed.post payload', async () => {
  const calls = [];
  const fixedNow = new Date('2026-12-14T18:30:00.000Z');
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts, body: JSON.parse(opts.body) });
    if (url.endsWith('/xrpc/com.atproto.server.createSession')) {
      return jsonResponse({
        did: 'did:plc:z72i7hdynmk6r22z27h6tvur',
        handle: 'studio.bsky.social',
        accessJwt: 'eyJ.mock.bsky.jwt.token',
      });
    }
    if (url.endsWith('/xrpc/com.atproto.repo.createRecord')) {
      return jsonResponse({
        uri: 'at://did:plc:z72i7hdynmk6r22z27h6tvur/app.bsky.feed.post/3lbxyz789',
        cid: 'bafyreih2xmockcid123456',
      });
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const out = await publishDirectPost({
    platform: 'Bluesky',
    post: {
      text: 'Base caption',
      variants: { Bluesky: 'Hello ATProto from OmniSocial!' },
      langs: ['en'],
    },
    config: BSKY_CFG,
    fetchImpl,
    now: fixedNow,
  });

  assert.equal(out.ok, true);
  assert.equal(out.state, 'published');
  assert.equal(out.platform, 'bluesky');
  assert.equal(out.provider, 'direct:bluesky');
  assert.equal(out.provider_post_id, 'at://did:plc:z72i7hdynmk6r22z27h6tvur/app.bsky.feed.post/3lbxyz789');
  assert.equal(out.provider_post_url, 'https://bsky.app/profile/studio.bsky.social/post/3lbxyz789');
  assert.equal(out.receipt.cid, 'bafyreih2xmockcid123456');

  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, 'https://bsky.social/xrpc/com.atproto.server.createSession');
  assert.equal(calls[0].opts.redirect, 'error');
  assert.deepEqual(calls[0].body, {
    identifier: 'studio.bsky.social',
    password: BSKY_CFG.appPassword,
  });

  assert.equal(calls[1].url, 'https://bsky.social/xrpc/com.atproto.repo.createRecord');
  assert.equal(calls[1].opts.redirect, 'error');
  assert.equal(calls[1].opts.headers.Authorization, 'Bearer eyJ.mock.bsky.jwt.token');
  assert.deepEqual(calls[1].body, {
    repo: 'did:plc:z72i7hdynmk6r22z27h6tvur',
    collection: 'app.bsky.feed.post',
    record: {
      $type: 'app.bsky.feed.post',
      text: 'Hello ATProto from OmniSocial!',
      createdAt: '2026-12-14T18:30:00.000Z',
      langs: ['en'],
    },
  });
});

test('Bluesky enforces UTF-8 grapheme (300) and byte (3000) limits accurately before network calls', async () => {
  // 299 ASCII + 1 ZWJ family emoji = 300 graphemes (even though UTF-16 .length is 310)
  const exact300WithZwj = 'a'.repeat(299) + '👨‍👩‍👧‍👦';
  assert.equal(countGraphemes(exact300WithZwj), 300);
  assert.ok(exact300WithZwj.length > 300);

  let createCalls = 0;
  const okFetch = async (url) => {
    createCalls += 1;
    if (url.endsWith('createSession')) {
      return jsonResponse({ did: 'did:plc:abc123', handle: 'a.bsky.social', accessJwt: 'jwt_token_12345' });
    }
    return jsonResponse({ uri: 'at://did:plc:abc123/app.bsky.feed.post/3k1', cid: 'bafy1' });
  };
  const okOut = await publishDirectPost({
    platform: 'bluesky',
    post: { text: exact300WithZwj },
    config: BSKY_CFG,
    fetchImpl: okFetch,
  });
  assert.equal(okOut.ok, true);
  assert.equal(createCalls, 2);

  // 300 regional flags = 300 graphemes, 2,400 UTF-8 bytes -> PASS
  const flags300 = '🇵🇰'.repeat(300);
  assert.equal(countGraphemes(flags300), 300);
  const okFlags = await publishDirectPost({
    platform: 'bluesky',
    post: { text: flags300 },
    config: BSKY_CFG,
    fetchImpl: okFetch,
  });
  assert.equal(okFlags.ok, true);

  // 301 graphemes -> FAIL with zero network calls
  const tooManyGraphemes = await publishDirectPost({
    platform: 'bluesky',
    post: { text: '🇵🇰'.repeat(301) },
    config: BSKY_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(tooManyGraphemes.ok, false);
  assert.equal(tooManyGraphemes.state, 'failed');
  assert.equal(tooManyGraphemes.code, 'invalid_post');
  assert.match(tooManyGraphemes.detail, /300 graphemes/);

  // 150 ZWJ family emojis = 150 graphemes, 3,750 UTF-8 bytes (> 3000 byte lexicon cap) -> FAIL
  const tooManyBytes = await publishDirectPost({
    platform: 'bluesky',
    post: { text: '👨‍👩‍👧‍👦'.repeat(150) },
    config: BSKY_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(tooManyBytes.ok, false);
  assert.equal(tooManyBytes.code, 'invalid_post');
  assert.match(tooManyBytes.detail, /3000 UTF-8 bytes/);

  // Empty text and unsupported media fail honestly without fetch
  const emptyOut = await publishDirectPost({
    platform: 'bluesky',
    post: { text: '   \u200B  ' },
    config: BSKY_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(emptyOut.ok, false);
  assert.equal(emptyOut.code, 'invalid_post');

  const mediaOut = await publishDirectPost({
    platform: 'bluesky',
    post: { text: 'With photo', media: 'https://cdn.example.com/pic.jpg' },
    config: BSKY_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(mediaOut.ok, false);
  assert.equal(mediaOut.code, 'invalid_post');
});

test('Bluesky validates custom PDS serviceUrl against SSRF and propagates HTTP errors with redaction', async () => {
  for (const badUrl of [
    'http://bsky.social',
    'https://localhost',
    'https://127.0.0.1',
    'https://169.254.169.254',
    'https://[::1]',
    'https://pds.internal',
    'https://bsky.social/xrpc',
    'https://user:pass@bsky.social',
  ]) {
    const res = validateDirectPublishConfig('bluesky', { ...BSKY_CFG, serviceUrl: badUrl });
    assert.equal(res.ok, false, `expected ${badUrl} to be rejected`);
  }

  // 401 on createSession halts before createRecord and redacts appPassword
  let calls = 0;
  const authFail = await publishDirectPost({
    platform: 'bluesky',
    post: { text: 'Testing auth failure' },
    config: BSKY_CFG,
    fetchImpl: async () => {
      calls += 1;
      return jsonResponse(
        { error: 'AuthenticationRequired', message: `Invalid password ${BSKY_CFG.appPassword}` },
        { status: 401 }
      );
    },
  });
  assert.equal(calls, 1);
  assert.equal(authFail.ok, false);
  assert.equal(authFail.state, 'failed');
  assert.equal(authFail.code, 'auth_error');
  assert.equal(authFail.httpStatus, 401);
  assert.ok(!authFail.detail.includes(BSKY_CFG.appPassword), 'appPassword must be redacted');

  // 500 on createRecord redacts accessJwt
  const jwt = 'eyJ.super.secret.accessJwt.value';
  const recordFail = await publishDirectPost({
    platform: 'bluesky',
    post: { text: 'Testing record failure' },
    config: { ...BSKY_CFG, serviceUrl: 'https://pds.example.org/' },
    fetchImpl: async (url) => {
      if (url.endsWith('createSession')) {
        assert.equal(url, 'https://pds.example.org/xrpc/com.atproto.server.createSession');
        return jsonResponse({ did: 'did:plc:abc', handle: 'studio.example.org', accessJwt: jwt });
      }
      return jsonResponse({ error: 'UpstreamError', message: `Bearer ${jwt} rejected` }, { status: 500 });
    },
  });
  assert.equal(recordFail.ok, false);
  assert.equal(recordFail.code, 'upstream_error');
  assert.equal(recordFail.httpStatus, 500);
  assert.ok(!recordFail.detail.includes(jwt), 'accessJwt must be redacted');
});

// ============================================================================
// 4. Mastodon REST API v1 Adapter
// ============================================================================

test('Mastodon publishes to /api/v1/statuses with Bearer token and deterministic Idempotency-Key', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts, body: JSON.parse(opts.body) });
    return jsonResponse({
      id: '113654321098765432',
      url: 'https://mastodon.example/@studio/113654321098765432',
      visibility: 'unlisted',
    });
  };

  const post = {
    id: 42,
    updated_at: '2026-12-14 18:00:00',
    text: 'Federated launch post from OmniSocial',
    spoilerText: 'Release notes',
    language: 'en',
  };

  const first = await publishDirectPost({
    platform: 'mastodon',
    post,
    config: { ...MASTODON_CFG, visibility: 'unlisted' },
    fetchImpl,
  });
  const second = await publishDirectPost({
    platform: 'mastodon',
    post,
    config: { ...MASTODON_CFG, visibility: 'unlisted' },
    fetchImpl,
  });
  const edited = await publishDirectPost({
    platform: 'mastodon',
    post: { ...post, updated_at: '2026-12-14 18:05:00' },
    config: { ...MASTODON_CFG, visibility: 'unlisted' },
    fetchImpl,
  });

  assert.equal(first.ok, true);
  assert.equal(first.state, 'published');
  assert.equal(first.provider, 'direct:mastodon');
  assert.equal(first.provider_post_id, '113654321098765432');
  assert.equal(first.provider_post_url, 'https://mastodon.example/@studio/113654321098765432');

  assert.equal(calls[0].url, 'https://mastodon.example/api/v1/statuses');
  assert.equal(calls[0].opts.redirect, 'error');
  assert.equal(calls[0].opts.headers.Authorization, `Bearer ${MASTODON_CFG.accessToken}`);
  assert.ok(calls[0].opts.headers['Idempotency-Key'].startsWith('omni-mstdn-'));
  assert.deepEqual(calls[0].body, {
    status: 'Federated launch post from OmniSocial',
    visibility: 'unlisted',
    spoiler_text: 'Release notes',
    language: 'en',
  });

  // Deterministic across retries of same unedited post; distinct after edit
  assert.equal(calls[0].opts.headers['Idempotency-Key'], calls[1].opts.headers['Idempotency-Key']);
  assert.notEqual(calls[0].opts.headers['Idempotency-Key'], calls[2].opts.headers['Idempotency-Key']);
});

test('Mastodon blocks SSRF/invalid origins, invalid tokens, and over-limit statuses with zero fetch calls', async () => {
  const ssrfUrls = [
    'http://mastodon.social',
    'ftp://mastodon.social',
    'https://localhost',
    'https://api.localhost',
    'https://127.0.0.1',
    'https://10.0.0.1',
    'https://172.16.5.4',
    'https://192.168.1.1',
    'https://169.254.169.254',
    'https://0x7f000001',
    'https://2130706433',
    'https://[::1]',
    'https://[::ffff:127.0.0.1]',
    'https://metadata.google.internal',
    'https://redis.internal',
    'https://printer.local',
    'https://intranet',
    'https://mastodon.social:8443',
    'https://user:pass@mastodon.social',
    'https://mastodon.social/api/v1/statuses',
    'https://mastodon.social/?foo=bar',
    'https://mastodon.social.',
  ];

  for (const instanceUrl of ssrfUrls) {
    const out = await publishDirectPost({
      platform: 'mastodon',
      post: { text: 'Test SSRF' },
      config: { instanceUrl, accessToken: MASTODON_CFG.accessToken },
      fetchImpl: neverFetch,
    });
    assert.equal(out.ok, false, `SSRF URL must fail: ${instanceUrl}`);
    assert.equal(out.state, 'failed');
    assert.equal(out.code, 'invalid_config');
  }

  // Bad token / visibility / maxChars
  assert.equal(validateDirectPublishConfig('mastodon', { instanceUrl: 'https://mastodon.example', accessToken: 'bad token' }).ok, false);
  assert.equal(validateDirectPublishConfig('mastodon', { ...MASTODON_CFG, visibility: 'secret' }).ok, false);
  assert.equal(validateDirectPublishConfig('mastodon', { ...MASTODON_CFG, maxChars: 0 }).ok, false);

  // Over default 500-char limit
  const overLimit = await publishDirectPost({
    platform: 'mastodon',
    post: { text: 'x'.repeat(501) },
    config: MASTODON_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(overLimit.ok, false);
  assert.equal(overLimit.code, 'invalid_post');
  assert.match(overLimit.detail, /500 characters/);
});

test('Mastodon maps HTTP 401/422/429/503 cleanly and redacts accessToken', async () => {
  const cases = [
    [401, { error: 'The access token is invalid' }, {}, 'auth_error'],
    [422, { error: 'Validation failed: Text is too long' }, {}, 'validation_error'],
    [429, { error: 'Too many requests' }, { 'Retry-After': '45' }, 'rate_limited'],
    [503, { error: `Upstream down for ${MASTODON_CFG.accessToken}` }, {}, 'upstream_error'],
  ];

  for (const [status, payload, headers, expectedCode] of cases) {
    const out = await publishDirectPost({
      platform: 'mastodon',
      post: { text: 'Status text' },
      config: MASTODON_CFG,
      fetchImpl: async () => jsonResponse(payload, { status, headers }),
    });
    assert.equal(out.ok, false);
    assert.equal(out.state, 'failed');
    assert.equal(out.code, expectedCode);
    assert.equal(out.httpStatus, status);
    assert.ok(!out.detail.includes(MASTODON_CFG.accessToken), 'accessToken must never leak');
    if (status === 429) assert.match(out.detail, /retry after 45s/i);
  }
});

// ============================================================================
// 5. Telegram Channel (Bot API) Adapter
// ============================================================================

test('Telegram publishes text via sendMessage and HTTPS photo via sendPhoto', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts, body: JSON.parse(opts.body) });
    return jsonResponse({
      ok: true,
      result: {
        message_id: 808,
        chat: { id: -1001999888777, username: 'omni_broadcast', type: 'channel' },
      },
    });
  };

  // Text-only -> sendMessage
  const textOut = await publishDirectPost({
    platform: 'Telegram Channel',
    post: { text: 'New tutorial is live!', disableWebPagePreview: true },
    config: TELEGRAM_CFG,
    fetchImpl,
  });
  assert.equal(textOut.ok, true);
  assert.equal(textOut.state, 'published');
  assert.equal(textOut.provider, 'direct:telegram');
  assert.equal(textOut.provider_post_id, '808');
  assert.equal(textOut.provider_post_url, 'https://t.me/omni_broadcast/808');
  assert.equal(textOut.receipt.method, 'sendMessage');
  assert.equal(calls[0].url, `https://api.telegram.org/bot${TELEGRAM_CFG.botToken}/sendMessage`);
  assert.equal(calls[0].opts.redirect, 'error');
  assert.deepEqual(calls[0].body, {
    chat_id: '@omni_broadcast',
    text: 'New tutorial is live!',
    disable_web_page_preview: true,
  });

  // HTTPS media URL -> sendPhoto with numeric chat_id
  const photoOut = await publishDirectPost({
    platform: 'telegram',
    post: {
      text: 'Slide 1 preview',
      media: 'https://cdn.example.com/media/banner.jpg?v=2',
    },
    config: { botToken: TELEGRAM_CFG.botToken, chat_id: -1001999888777 },
    fetchImpl: async (url, opts) => {
      calls.push({ url, opts, body: JSON.parse(opts.body) });
      return jsonResponse({
        ok: true,
        result: { message_id: 809, chat: { id: -1001999888777, type: 'channel' } },
      });
    },
  });
  assert.equal(photoOut.ok, true);
  assert.equal(photoOut.provider_post_id, '809');
  assert.equal(photoOut.provider_post_url, undefined); // private numeric channel has no public t.me slug
  assert.equal(photoOut.receipt.method, 'sendPhoto');
  assert.equal(calls[1].url, `https://api.telegram.org/bot${TELEGRAM_CFG.botToken}/sendPhoto`);
  assert.deepEqual(calls[1].body, {
    chat_id: '-1001999888777',
    photo: 'https://cdn.example.com/media/banner.jpg?v=2',
    caption: 'Slide 1 preview',
  });
});

test('Telegram validates botToken, chatId, media URL SSRF, limits, and redacts botToken on errors', async () => {
  // Invalid bot tokens
  for (const badToken of ['', 'no-colon', '123:short', '123456:../../etc/passwd', '123456:bad token spaces']) {
    assert.equal(validateDirectPublishConfig('telegram', { botToken: badToken, chatId: '@valid_chan' }).ok, false, badToken);
  }
  // Invalid chat IDs
  for (const badChat of ['', '0', 0, '@', '@a', '@123bad', '@bad space', 'channel_without_at', '-100abc', null]) {
    assert.equal(validateDirectPublishConfig('telegram', { botToken: TELEGRAM_CFG.botToken, chatId: badChat }).ok, false, String(badChat));
  }

  // Non-HTTPS or SSRF media URL rejected before fetch
  for (const badMedia of [
    'http://cdn.example.com/a.jpg',
    'data:image/png;base64,AAAA',
    'https://127.0.0.1/secret.jpg',
    'https://169.254.169.254/latest/meta-data',
    'https://localhost/a.jpg',
  ]) {
    const out = await publishDirectPost({
      platform: 'telegram',
      post: { text: 'Photo', media: badMedia },
      config: TELEGRAM_CFG,
      fetchImpl: neverFetch,
    });
    assert.equal(out.ok, false, badMedia);
    assert.equal(out.code, 'invalid_post');
  }

  // Over caption limit (1024) on sendPhoto and over text limit (4096) on sendMessage
  const longCaption = await publishDirectPost({
    platform: 'telegram',
    post: { text: 'c'.repeat(1025), media: 'https://cdn.example.com/a.jpg' },
    config: TELEGRAM_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(longCaption.ok, false);
  assert.match(longCaption.detail, /1024 characters/);

  const longMsg = await publishDirectPost({
    platform: 'telegram',
    post: { text: 'm'.repeat(4097) },
    config: TELEGRAM_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(longMsg.ok, false);
  assert.match(longMsg.detail, /4096 characters/);

  // Telegram API error body (even if HTTP 200) -> failed
  const apiErr = await publishDirectPost({
    platform: 'telegram',
    post: { text: 'Hello' },
    config: TELEGRAM_CFG,
    fetchImpl: async () => jsonResponse({ ok: false, error_code: 403, description: 'Forbidden: bot is not a member of the channel chat' }, { status: 403 }),
  });
  assert.equal(apiErr.ok, false);
  assert.equal(apiErr.code, 'auth_error');
  assert.equal(apiErr.httpStatus, 403);
  assert.match(apiErr.detail, /bot is not a member/);

  // Network exception containing full Telegram bot URL MUST redact botToken
  const netErr = await publishDirectPost({
    platform: 'telegram',
    post: { text: 'Hello' },
    config: TELEGRAM_CFG,
    fetchImpl: async (url) => {
      throw new Error(`connect ECONNREFUSED ${url}`);
    },
  });
  assert.equal(netErr.ok, false);
  assert.equal(netErr.code, 'network_error');
  assert.ok(!netErr.detail.includes(TELEGRAM_CFG.botToken), 'Telegram botToken MUST be redacted from network errors');
  assert.match(netErr.detail, /\[redacted\]/);
});

// ============================================================================
// 6. Discord Webhook Adapter
// ============================================================================

test('Discord publishes to discord.com and discordapp.com webhooks with ?wait=true', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts, body: JSON.parse(opts.body) });
    return jsonResponse({ id: '1317000000000000001', channel_id: '1316000000000000009' });
  };

  // Primary discord.com host + optional media embed + username
  const out1 = await publishDirectPost({
    platform: 'Discord',
    post: {
      text: 'OmniSocial webhook broadcast',
      media: 'https://cdn.example.com/release.png',
    },
    config: {
      ...DISCORD_CFG,
      username: 'OmniSocial Bot',
      avatarUrl: 'https://cdn.example.com/avatar.png',
    },
    fetchImpl,
  });
  assert.equal(out1.ok, true);
  assert.equal(out1.state, 'published');
  assert.equal(out1.provider, 'direct:discord');
  assert.equal(out1.provider_post_id, '1317000000000000001');
  assert.equal(out1.receipt.channel_id, '1316000000000000009');
  assert.equal(calls[0].url, `${DISCORD_CFG.webhookUrl}?wait=true`);
  assert.equal(calls[0].opts.redirect, 'error');
  assert.deepEqual(calls[0].body, {
    content: 'OmniSocial webhook broadcast',
    embeds: [{ image: { url: 'https://cdn.example.com/release.png' } }],
    username: 'OmniSocial Bot',
    avatar_url: 'https://cdn.example.com/avatar.png',
  });

  // Legacy discordapp.com host + existing thread_id + existing wait=true (no duplicate ?wait=true)
  const out2 = await publishDirectPost({
    platform: 'discord',
    post: { text: 'Thread announcement' },
    config: {
      webhookUrl: `https://discordapp.com/api/webhooks/123456789012345678/${DISCORD_WEBHOOK_TOKEN}?wait=true&thread_id=987654321098765432`,
    },
    fetchImpl,
  });
  assert.equal(out2.ok, true);
  const sentUrl = new URL(calls[1].url);
  assert.equal(sentUrl.origin, 'https://discordapp.com');
  assert.equal(sentUrl.searchParams.get('wait'), 'true');
  assert.equal(sentUrl.searchParams.get('thread_id'), '987654321098765432');
});

test('Discord enforces strict webhook URL allowlist, 2000-char limit, and token redaction', async () => {
  const disallowedUrls = [
    'http://discord.com/api/webhooks/123456789/valid_token_12345',
    'https://discord.com.evil.com/api/webhooks/123456789/valid_token_12345',
    'https://evil.example/https://discord.com/api/webhooks/123456789/valid_token_12345',
    'https://ptb.evil.com/api/webhooks/123456789/valid_token_12345',
    'https://discord.com:8443/api/webhooks/123456789/valid_token_12345',
    'https://user:pass@discord.com/api/webhooks/123456789/valid_token_12345',
    'https://discord.com/api/v10/users/@me',
    'https://discord.com/api/webhooks/123456789/valid_token_12345/../../users/@me',
    'https://discord.com/api/webhooks/123456789/valid_token_12345%2fextra',
    'https://discord.com/api/webhooks/notdigits/valid_token_12345',
    'https://discord.com/api/webhooks/123456789/short',
    'https://discord.com/api/webhooks/123456789/valid_token_12345?evil=1',
    'https://discord.com/api/webhooks/123456789/valid_token_12345#frag',
    'https://127.0.0.1/api/webhooks/123456789/valid_token_12345',
  ];

  for (const webhookUrl of disallowedUrls) {
    assert.equal(validateDiscordWebhookUrl(webhookUrl).ok, false, `must reject ${webhookUrl}`);
    const out = await publishDirectPost({
      platform: 'discord',
      post: { text: 'Blocked' },
      config: { webhookUrl },
      fetchImpl: neverFetch,
    });
    assert.equal(out.ok, false);
    assert.equal(out.code, 'invalid_config');
  }

  // 2,000-char boundary
  const exact2000 = await publishDirectPost({
    platform: 'discord',
    post: { text: 'd'.repeat(2000) },
    config: DISCORD_CFG,
    fetchImpl: async () => jsonResponse({ id: '1317000000000000002' }),
  });
  assert.equal(exact2000.ok, true);

  const over2000 = await publishDirectPost({
    platform: 'discord',
    post: { text: 'd'.repeat(2001) },
    config: DISCORD_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(over2000.ok, false);
  assert.equal(over2000.code, 'invalid_post');
  assert.match(over2000.detail, /2000 characters/);

  // 204 No Content without message ID must not be falsely confirmed as published
  const noId = await publishDirectPost({
    platform: 'discord',
    post: { text: 'Wait check' },
    config: DISCORD_CFG,
    fetchImpl: async () => new Response(null, { status: 204 }),
  });
  assert.equal(noId.ok, false);
  assert.equal(noId.code, 'invalid_response');

  // HTTP 404/429 error redacts webhook token
  const errOut = await publishDirectPost({
    platform: 'discord',
    post: { text: 'Failure test' },
    config: DISCORD_CFG,
    fetchImpl: async () => jsonResponse({ message: `Unknown Webhook ${DISCORD_WEBHOOK_TOKEN}`, code: 10015 }, { status: 404 }),
  });
  assert.equal(errOut.ok, false);
  assert.equal(errOut.httpStatus, 404);
  assert.ok(!errOut.detail.includes(DISCORD_WEBHOOK_TOKEN), 'Discord webhook token must be redacted');
});

// ============================================================================
// 7. Cross-Cutting Transport Hardening (Size Cap, Timeout, Platform Fallback)
// ============================================================================

test('Transport enforces 1 MiB response cap, timeout mapping, and post.platform fallback', async () => {
  // Oversized streaming response (> 1 MiB)
  const hugeStream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(600 * 1024));
      controller.enqueue(new Uint8Array(600 * 1024));
      controller.close();
    },
  });
  const bigOut = await publishDirectPost({
    post: { platform: 'Mastodon', text: 'Size limit check' },
    config: MASTODON_CFG,
    fetchImpl: async () => new Response(hugeStream, { status: 200 }),
  });
  assert.equal(bigOut.ok, false);
  assert.equal(bigOut.state, 'failed');
  assert.equal(bigOut.code, 'invalid_response');
  assert.match(bigOut.detail, /1 MiB/);

  // Timeout error mapping
  const timeoutOut = await publishDirectPost({
    platform: 'mastodon',
    post: { text: 'Timeout check' },
    config: MASTODON_CFG,
    timeoutMs: 250,
    fetchImpl: async () => {
      const err = new Error('The operation was aborted due to timeout');
      err.name = 'TimeoutError';
      throw err;
    },
  });
  assert.equal(timeoutOut.ok, false);
  assert.equal(timeoutOut.state, 'failed');
  assert.equal(timeoutOut.code, 'timeout');
  assert.match(timeoutOut.detail, /timed out/i);

  // Public HTTPS URL helper rejects non-https and private/IP hosts directly
  assert.equal(validatePublicHttpsUrl('https://cdn.example.com/img.png').ok, true);
  assert.equal(validatePublicHttpsUrl('http://cdn.example.com/img.png').ok, false);
  assert.equal(validatePublicHttpsUrl('https://10.20.30.40/img.png').ok, false);
});

test('Edge cases: custom Mastodon maxChars/idempotencyKey, photo-only Telegram, invalid upstream payloads', async () => {
  // Custom Mastodon maxChars (1000) and custom idempotencyKey
  let sentHeaders;
  const longMstdn = await publishDirectPost({
    platform: 'mastodon',
    post: { text: 'm'.repeat(700), idempotencyKey: 'custom-idem-key-1234' },
    config: { ...MASTODON_CFG, maxChars: 1000 },
    fetchImpl: async (_url, opts) => {
      sentHeaders = opts.headers;
      return jsonResponse({ id: '999001', url: 'https://mastodon.example/@u/999001' });
    },
  });
  assert.equal(longMstdn.ok, true);
  assert.equal(sentHeaders['Idempotency-Key'], 'custom-idem-key-1234');

  // Photo-only Telegram post omits empty caption cleanly
  let tgBody;
  const photoOnly = await publishDirectPost({
    platform: 'telegram',
    post: { text: '', mediaUrl: 'https://cdn.example.com/only-photo.png' },
    config: TELEGRAM_CFG,
    fetchImpl: async (_url, opts) => {
      tgBody = JSON.parse(opts.body);
      return jsonResponse({ ok: true, result: { message_id: 901, chat: { id: -1001, username: 'omni_broadcast' } } });
    },
  });
  assert.equal(photoOnly.ok, true);
  assert.deepEqual(tgBody, { chat_id: '@omni_broadcast', photo: 'https://cdn.example.com/only-photo.png' });

  // Invalid upstream JSON/missing IDs never falsely confirm publication
  const badBskySession = await publishDirectPost({
    platform: 'bluesky',
    post: { text: 'Valid' },
    config: BSKY_CFG,
    fetchImpl: async () => jsonResponse({ did: 'not-a-did' }),
  });
  assert.equal(badBskySession.ok, false);
  assert.equal(badBskySession.code, 'invalid_response');

  const badMstdn = await publishDirectPost({
    platform: 'mastodon',
    post: { text: 'Valid' },
    config: MASTODON_CFG,
    fetchImpl: async () => jsonResponse({}),
  });
  assert.equal(badMstdn.ok, false);
  assert.equal(badMstdn.code, 'invalid_response');

  const badPostObj = await publishDirectPost({
    platform: 'discord',
    post: null,
    config: DISCORD_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(badPostObj.ok, false);
  assert.equal(badPostObj.code, 'invalid_post');
});

// ============================================================================
// 8. WordPress REST API v2 Adapter
// ============================================================================

test('WordPress publishes draft and live posts via Basic auth to /wp-json/wp/v2/posts', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push({ url, opts, body });
    return jsonResponse({
      id: 707,
      slug: 'omnisocial-launch',
      status: body.status,
      link: 'https://blog.example.org/omnisocial-launch/',
    }, { status: 201 });
  };

  // Defaults to draft status for safety
  const draftOut = await publishDirectPost({
    platform: 'WordPress',
    post: {
      title: 'OmniSocial Launch Notes',
      text: '<p>Published via WordPress REST API v2.</p>',
      excerpt: 'Short summary',
      categories: [3, 9],
      tags: [12],
    },
    config: WORDPRESS_CFG,
    fetchImpl,
  });
  assert.equal(draftOut.ok, true);
  assert.equal(draftOut.state, 'published');
  assert.equal(draftOut.platform, 'wordpress');
  assert.equal(draftOut.provider, 'direct:wordpress');
  assert.equal(draftOut.provider_post_id, '707');
  assert.equal(draftOut.provider_post_url, 'https://blog.example.org/omnisocial-launch/');
  assert.equal(draftOut.receipt.status, 'draft');
  assert.equal(draftOut.receipt.slug, 'omnisocial-launch');

  const expectedBasic = `Basic ${Buffer.from(`${WORDPRESS_CFG.username}:${WORDPRESS_CFG.appPassword}`).toString('base64')}`;
  assert.equal(calls[0].url, 'https://blog.example.org/wp-json/wp/v2/posts');
  assert.equal(calls[0].opts.redirect, 'error');
  assert.equal(calls[0].opts.headers.Authorization, expectedBasic);
  assert.deepEqual(calls[0].body, {
    title: 'OmniSocial Launch Notes',
    content: '<p>Published via WordPress REST API v2.</p>',
    status: 'draft',
    excerpt: 'Short summary',
    categories: [3, 9],
    tags: [12],
  });

  // Explicit publish override + platform_meta support
  const liveOut = await publishDirectPost({
    platform: 'wordpress',
    post: {
      platform_meta: JSON.stringify({ title: 'Live Release', status: 'publish' }),
      content: '<p>Live post body</p>',
      tags: [],
    },
    config: { ...WORDPRESS_CFG, siteUrl: 'https://blog.example.org/' },
    fetchImpl,
  });
  assert.equal(liveOut.ok, true);
  assert.equal(liveOut.receipt.status, 'publish');
  assert.deepEqual(calls[1].body, {
    title: 'Live Release',
    content: '<p>Live post body</p>',
    status: 'publish',
  });
});

test('WordPress enforces SSRF guard, input validation, and Basic auth/password redaction', async () => {
  for (const badSite of [
    'http://blog.example.org',
    'https://localhost',
    'https://127.0.0.1',
    'https://169.254.169.254',
    'https://[::1]',
    'https://wp.internal',
    'https://blog.example.org:8443',
    'https://user:pass@blog.example.org',
    'https://blog.example.org/wp-json/wp/v2/posts',
  ]) {
    const out = await publishDirectPost({
      platform: 'wordpress',
      post: { title: 'Test', text: 'Body' },
      config: { ...WORDPRESS_CFG, siteUrl: badSite },
      fetchImpl: neverFetch,
    });
    assert.equal(out.ok, false, `must reject ${badSite}`);
    assert.equal(out.code, 'invalid_config');
  }

  // Colon in Basic auth username rejected
  assert.equal(validateDirectPublishConfig('wordpress', { ...WORDPRESS_CFG, username: 'bad:user' }).ok, false);
  assert.equal(validateDirectPublishConfig('wordpress', { ...WORDPRESS_CFG, status: 'private' }).ok, false);

  // Missing title, missing content, unsupported mediaUrl -> zero fetch calls
  const noTitle = await publishDirectPost({
    platform: 'wordpress',
    post: { text: 'No title here' },
    config: WORDPRESS_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(noTitle.ok, false);
  assert.equal(noTitle.code, 'invalid_post');

  const withMedia = await publishDirectPost({
    platform: 'wordpress',
    post: { title: 'Has media', text: 'Body', mediaUrl: 'https://cdn.example.com/a.jpg' },
    config: WORDPRESS_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(withMedia.ok, false);
  assert.equal(withMedia.code, 'invalid_post');

  // HTTP 401 redacts both raw appPassword and base64 Basic token
  const encodedBasic = Buffer.from(`${WORDPRESS_CFG.username}:${WORDPRESS_CFG.appPassword}`).toString('base64');
  const authFail = await publishDirectPost({
    platform: 'wordpress',
    post: { title: 'Auth check', text: 'Body' },
    config: WORDPRESS_CFG,
    fetchImpl: async () => jsonResponse(
      { code: 'rest_cannot_create', message: `Denied for ${WORDPRESS_CFG.appPassword} / ${encodedBasic}` },
      { status: 401 }
    ),
  });
  assert.equal(authFail.ok, false);
  assert.equal(authFail.code, 'auth_error');
  assert.equal(authFail.httpStatus, 401);
  assert.ok(!authFail.detail.includes(WORDPRESS_CFG.appPassword), 'WordPress appPassword must be redacted');
  assert.ok(!authFail.detail.includes(encodedBasic), 'WordPress base64 Basic token must be redacted');

  // Missing numeric ID -> invalid_response
  const badResp = await publishDirectPost({
    platform: 'wordpress',
    post: { title: 'Bad resp', text: 'Body' },
    config: WORDPRESS_CFG,
    fetchImpl: async () => jsonResponse({ link: 'https://blog.example.org/x' }),
  });
  assert.equal(badResp.ok, false);
  assert.equal(badResp.code, 'invalid_response');
});

// ============================================================================
// 9. Dev.to (Forem API v1) Adapter
// ============================================================================

test('Dev.to publishes markdown articles with api-key header, tags, and published flag', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push({ url, opts, body });
    return jsonResponse({
      id: 246810,
      slug: 'zero-cost-social-ops-1a2b',
      url: 'https://dev.to/studio/zero-cost-social-ops-1a2b',
      published: body.article.published,
    }, { status: 201 });
  };

  const out = await publishDirectPost({
    platform: 'Dev.to',
    post: {
      title: 'Zero-Cost Social Ops',
      body_markdown: '# Hello Forem\n\nShipped without paid middlemen.',
      tags: ['#JavaScript', 'NodeJS', 'opensource', 'webdev'],
      published: true,
      canonical_url: 'https://blog.example.org/zero-cost-social-ops',
      main_image: 'https://cdn.example.org/cover.png',
      series: 'OmniSocial Devlog',
      description: 'Building a $0 publishing stack',
    },
    config: DEVTO_CFG,
    fetchImpl,
  });

  assert.equal(out.ok, true);
  assert.equal(out.state, 'published');
  assert.equal(out.platform, 'devto');
  assert.equal(out.provider, 'direct:devto');
  assert.equal(out.provider_post_id, '246810');
  assert.equal(out.provider_post_url, 'https://dev.to/studio/zero-cost-social-ops-1a2b');
  assert.equal(out.receipt.published, true);

  assert.equal(calls[0].url, 'https://dev.to/api/articles');
  assert.equal(calls[0].opts.redirect, 'error');
  assert.equal(calls[0].opts.headers['api-key'], DEVTO_CFG.apiKey);
  assert.equal(calls[0].opts.headers.Accept, 'application/vnd.forem.api-v1+json');
  assert.deepEqual(calls[0].body, {
    article: {
      title: 'Zero-Cost Social Ops',
      body_markdown: '# Hello Forem\n\nShipped without paid middlemen.',
      published: true,
      tags: ['javascript', 'nodejs', 'opensource', 'webdev'],
      canonical_url: 'https://blog.example.org/zero-cost-social-ops',
      main_image: 'https://cdn.example.org/cover.png',
      series: 'OmniSocial Devlog',
      description: 'Building a $0 publishing stack',
    },
  });

  // Defaults to draft (published: false) + comma-separated tags + post.text fallback
  const draftOut = await publishDirectPost({
    platform: 'devto',
    post: { title: 'Draft Note', text: 'Draft body', tags: 'javascript, devops' },
    config: DEVTO_CFG,
    fetchImpl,
  });
  assert.equal(draftOut.ok, true);
  assert.equal(calls[1].body.article.published, false);
  assert.deepEqual(calls[1].body.article.tags, ['javascript', 'devops']);
});

test('Dev.to validates tags/URLs/config before fetch and redacts api-key on errors', async () => {
  assert.equal(validateDirectPublishConfig('devto', { apiKey: 'short' }).ok, false);
  assert.equal(validateDirectPublishConfig('devto', { apiKey: 'bad key space' }).ok, false);
  assert.equal(validateDirectPublishConfig('devto', { ...DEVTO_CFG, published: 'yes' }).ok, false);

  // >4 tags or non-alphanumeric tag rejected before fetch
  const tooManyTags = await publishDirectPost({
    platform: 'devto',
    post: { title: 'T', text: 'Body', tags: ['a', 'b', 'c', 'd', 'e'] },
    config: DEVTO_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(tooManyTags.ok, false);
  assert.equal(tooManyTags.code, 'invalid_post');

  const badTag = await publishDirectPost({
    platform: 'devto',
    post: { title: 'T', text: 'Body', tags: ['bad-hyphen'] },
    config: DEVTO_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(badTag.ok, false);
  assert.equal(badTag.code, 'invalid_post');

  // SSRF canonical_url or main_image rejected before fetch
  const ssrfCover = await publishDirectPost({
    platform: 'devto',
    post: { title: 'T', text: 'Body', main_image: 'https://169.254.169.254/latest' },
    config: DEVTO_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(ssrfCover.ok, false);
  assert.equal(ssrfCover.code, 'invalid_post');

  // HTTP 401 and 429 redaction + invalid response without numeric ID
  const authErr = await publishDirectPost({
    platform: 'devto',
    post: { title: 'T', text: 'Body' },
    config: DEVTO_CFG,
    fetchImpl: async () => jsonResponse({ error: `Unauthorized key ${DEVTO_CFG.apiKey}`, status: 401 }, { status: 401 }),
  });
  assert.equal(authErr.ok, false);
  assert.equal(authErr.code, 'auth_error');
  assert.equal(authErr.httpStatus, 401);
  assert.ok(!authErr.detail.includes(DEVTO_CFG.apiKey), 'Dev.to apiKey must be redacted');

  const rateErr = await publishDirectPost({
    platform: 'devto',
    post: { title: 'T', text: 'Body' },
    config: DEVTO_CFG,
    fetchImpl: async () => jsonResponse({ error: 'Rate limit exceeded' }, { status: 429, headers: { 'Retry-After': '30' } }),
  });
  assert.equal(rateErr.ok, false);
  assert.equal(rateErr.code, 'rate_limited');
  assert.match(rateErr.detail, /retry after 30s/i);

  const badResp = await publishDirectPost({
    platform: 'devto',
    post: { title: 'T', text: 'Body' },
    config: DEVTO_CFG,
    fetchImpl: async () => jsonResponse({ url: 'https://dev.to/x' }),
  });
  assert.equal(badResp.ok, false);
  assert.equal(badResp.code, 'invalid_response');
});

// ============================================================================
// 10. Hashnode GraphQL Adapter
// ============================================================================

test('Hashnode publishes via GraphQL publishPost mutation with direct PAT Authorization header', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push({ url, opts, body });
    return jsonResponse({
      data: {
        publishPost: {
          post: {
            id: '675e9a1b2c3d4e5f6a7b8c9d',
            title: body.variables.input.title,
            slug: 'omnisocial-hashnode-post',
            url: 'https://engineering.example.org/omnisocial-hashnode-post',
          },
        },
      },
    });
  };

  const out = await publishDirectPost({
    platform: 'Hashnode',
    post: {
      title: 'Shipping GraphQL Adapters',
      contentMarkdown: '## Overview\n\nPure Node fetch.',
      subtitle: 'Zero npm dependencies',
      tags: ['javascript', { slug: 'open-source', name: 'Open Source' }],
      canonicalUrl: 'https://blog.example.org/graphql-adapters',
      coverImageUrl: 'https://cdn.example.org/hashnode-cover.png',
    },
    config: HASHNODE_CFG,
    fetchImpl,
  });

  assert.equal(out.ok, true);
  assert.equal(out.state, 'published');
  assert.equal(out.platform, 'hashnode');
  assert.equal(out.provider, 'direct:hashnode');
  assert.equal(out.provider_post_id, '675e9a1b2c3d4e5f6a7b8c9d');
  assert.equal(out.provider_post_url, 'https://engineering.example.org/omnisocial-hashnode-post');
  assert.equal(out.receipt.publicationId, HASHNODE_CFG.publicationId);

  assert.equal(calls[0].url, 'https://gql.hashnode.com/');
  assert.equal(calls[0].opts.redirect, 'error');
  assert.equal(calls[0].opts.headers.Authorization, HASHNODE_CFG.accessToken);
  assert.match(calls[0].body.query, /mutation PublishPost/);
  assert.deepEqual(calls[0].body.variables, {
    input: {
      publicationId: HASHNODE_CFG.publicationId,
      title: 'Shipping GraphQL Adapters',
      contentMarkdown: '## Overview\n\nPure Node fetch.',
      subtitle: 'Zero npm dependencies',
      tags: [
        { slug: 'javascript', name: 'javascript' },
        { slug: 'open-source', name: 'Open Source' },
      ],
      originalArticleURL: 'https://blog.example.org/graphql-adapters',
      coverImageOptions: { coverImageURL: 'https://cdn.example.org/hashnode-cover.png' },
    },
  });
});

test('Hashnode handles GraphQL HTTP 200 errors, input validation, and PAT redaction', async () => {
  assert.equal(validateDirectPublishConfig('hashnode', { accessToken: 'bad token', publicationId: 'abc12345' }).ok, false);
  assert.equal(validateDirectPublishConfig('hashnode', { accessToken: HASHNODE_CFG.accessToken, publicationId: 'bad id!' }).ok, false);

  // SSRF cover image blocked before fetch
  const badCover = await publishDirectPost({
    platform: 'hashnode',
    post: { title: 'Title', text: 'Body', coverImageUrl: 'http://127.0.0.1/img.png' },
    config: HASHNODE_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(badCover.ok, false);
  assert.equal(badCover.code, 'invalid_post');

  // GraphQL errors on HTTP 200 (UNAUTHENTICATED -> auth_error, PAT redacted)
  const gqlAuth = await publishDirectPost({
    platform: 'hashnode',
    post: { title: 'Title', text: 'Body' },
    config: HASHNODE_CFG,
    fetchImpl: async () => jsonResponse({
      data: { publishPost: null },
      errors: [{
        message: `Token ${HASHNODE_CFG.accessToken} is not authorized`,
        extensions: { code: 'UNAUTHENTICATED' },
      }],
    }, { status: 200 }),
  });
  assert.equal(gqlAuth.ok, false);
  assert.equal(gqlAuth.state, 'failed');
  assert.equal(gqlAuth.code, 'auth_error');
  assert.ok(!gqlAuth.detail.includes(HASHNODE_CFG.accessToken), 'Hashnode PAT must be redacted');

  // GraphQL BAD_USER_INPUT -> validation_error
  const gqlBad = await publishDirectPost({
    platform: 'hashnode',
    post: { title: 'Title', text: 'Body' },
    config: HASHNODE_CFG,
    fetchImpl: async () => jsonResponse({
      errors: [{ message: 'Invalid publicationId', extensions: { code: 'BAD_USER_INPUT' } }],
    }, { status: 200 }),
  });
  assert.equal(gqlBad.ok, false);
  assert.equal(gqlBad.code, 'validation_error');

  // Missing post ID -> invalid_response
  const gqlEmpty = await publishDirectPost({
    platform: 'hashnode',
    post: { title: 'Title', text: 'Body' },
    config: HASHNODE_CFG,
    fetchImpl: async () => jsonResponse({ data: { publishPost: { post: null } } }),
  });
  assert.equal(gqlEmpty.ok, false);
  assert.equal(gqlEmpty.code, 'invalid_response');
});

// ============================================================================
// 11. Listmonk Self-Hosted Newsletter REST Adapter
// ============================================================================

test('Listmonk creates draft campaigns via Basic auth to /api/campaigns', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push({ url, opts, body });
    return jsonResponse({
      data: {
        id: 88,
        uuid: '57702beb-6fae-4355-a324-c2fd5b59a549',
        status: 'draft',
        name: body.name,
        subject: body.subject,
      },
    });
  };

  const out = await publishDirectPost({
    platform: 'Listmonk',
    post: {
      name: 'December Release Dispatch',
      subject: 'OmniSocial December Update',
      text: '# What shipped\n\nTen zero-audit direct channels.',
      tags: ['newsletter', 'release'],
      fromEmail: 'Studio <hello@example.org>',
      templateId: 2,
    },
    config: LISTMONK_CFG,
    fetchImpl,
  });

  assert.equal(out.ok, true);
  assert.equal(out.state, 'published');
  assert.equal(out.platform, 'listmonk');
  assert.equal(out.provider, 'direct:listmonk');
  assert.equal(out.provider_post_id, '88');
  assert.equal(out.provider_post_url, 'https://newsletter.example.org/campaigns/88');
  assert.equal(out.receipt.status, 'draft');
  assert.deepEqual(out.receipt.lists, [1, 4]);

  const expectedBasic = `Basic ${Buffer.from(`${LISTMONK_CFG.username}:${LISTMONK_CFG.password}`).toString('base64')}`;
  assert.equal(calls[0].url, 'https://newsletter.example.org/api/campaigns');
  assert.equal(calls[0].opts.redirect, 'error');
  assert.equal(calls[0].opts.headers.Authorization, expectedBasic);
  assert.deepEqual(calls[0].body, {
    name: 'December Release Dispatch',
    subject: 'OmniSocial December Update',
    lists: [1, 4],
    type: 'regular',
    content_type: 'markdown',
    body: '# What shipped\n\nTen zero-audit direct channels.',
    from_email: 'Studio <hello@example.org>',
    template_id: 2,
    tags: ['newsletter', 'release'],
  });

  // Per-post lists override works when config omits listIds
  const perPostOut = await publishDirectPost({
    platform: 'listmonk',
    post: {
      title: 'Weekly Digest',
      body: '<p>HTML digest</p>',
      lists: [7],
      content_type: 'html',
    },
    config: {
      instanceUrl: LISTMONK_CFG.instanceUrl,
      username: LISTMONK_CFG.username,
      password: LISTMONK_CFG.password,
    },
    fetchImpl,
  });
  assert.equal(perPostOut.ok, true);
  assert.deepEqual(calls[1].body.lists, [7]);
  assert.equal(calls[1].body.name, 'Weekly Digest');
  assert.equal(calls[1].body.content_type, 'html');
});

test('Listmonk enforces SSRF guard, list/content validation, and Basic auth redaction', async () => {
  for (const badUrl of [
    'http://newsletter.example.org',
    'https://localhost',
    'https://127.0.0.1',
    'https://10.0.0.5',
    'https://169.254.169.254',
    'https://[::1]',
    'https://listmonk.internal',
    'https://newsletter.example.org:9000',
    'https://newsletter.example.org/api/campaigns',
  ]) {
    const out = await publishDirectPost({
      platform: 'listmonk',
      post: { subject: 'Test', text: 'Body' },
      config: { ...LISTMONK_CFG, instanceUrl: badUrl },
      fetchImpl: neverFetch,
    });
    assert.equal(out.ok, false, `must reject ${badUrl}`);
    assert.equal(out.code, 'invalid_config');
  }

  // Missing list IDs and unsupported mediaUrl -> invalid_post, zero fetch calls
  const noLists = await publishDirectPost({
    platform: 'listmonk',
    post: { subject: 'No Lists', text: 'Body' },
    config: { instanceUrl: LISTMONK_CFG.instanceUrl, username: LISTMONK_CFG.username, password: LISTMONK_CFG.password },
    fetchImpl: neverFetch,
  });
  assert.equal(noLists.ok, false);
  assert.equal(noLists.code, 'invalid_post');

  const withMedia = await publishDirectPost({
    platform: 'listmonk',
    post: { subject: 'With Media', text: 'Body', mediaUrl: 'https://cdn.example.org/banner.png' },
    config: LISTMONK_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(withMedia.ok, false);
  assert.equal(withMedia.code, 'invalid_post');

  // HTTP 401 redacts both raw password and Basic base64 token
  const encodedBasic = Buffer.from(`${LISTMONK_CFG.username}:${LISTMONK_CFG.password}`).toString('base64');
  const authErr = await publishDirectPost({
    platform: 'listmonk',
    post: { subject: 'Auth check', text: 'Body' },
    config: LISTMONK_CFG,
    fetchImpl: async () => jsonResponse(
      { message: `Invalid credentials ${LISTMONK_CFG.password} (${encodedBasic})` },
      { status: 401 }
    ),
  });
  assert.equal(authErr.ok, false);
  assert.equal(authErr.code, 'auth_error');
  assert.ok(!authErr.detail.includes(LISTMONK_CFG.password), 'Listmonk password must be redacted');
  assert.ok(!authErr.detail.includes(encodedBasic), 'Listmonk base64 Basic token must be redacted');

  const badResp = await publishDirectPost({
    platform: 'listmonk',
    post: { subject: 'Empty resp', text: 'Body' },
    config: LISTMONK_CFG,
    fetchImpl: async () => jsonResponse({ data: {} }),
  });
  assert.equal(badResp.ok, false);
  assert.equal(badResp.code, 'invalid_response');
});

// ============================================================================
// 12. Slack Incoming Webhook Adapter
// ============================================================================

test('Slack publishes text and image blocks to hooks.slack.com/services/ webhook and verifies "ok" ack', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url, opts, body: JSON.parse(opts.body) });
    return new Response('ok', { status: 200, headers: { 'Content-Type': 'text/plain' } });
  };

  // Text-only webhook
  const out1 = await publishDirectPost({
    platform: 'Slack',
    post: { text: 'Deployment completed cleanly.' },
    config: { ...SLACK_CFG, unfurlLinks: false },
    fetchImpl,
  });
  assert.equal(out1.ok, true);
  assert.equal(out1.state, 'published');
  assert.equal(out1.platform, 'slack');
  assert.equal(out1.provider, 'direct:slack');
  assert.equal(out1.receipt.acknowledged, true);
  assert.equal(out1.receipt.response, 'ok');
  assert.equal(out1.receipt.workspace_id, SLACK_WORKSPACE_ID);
  assert.equal(out1.receipt.channel_id, SLACK_CHANNEL_ID);
  assert.ok(!JSON.stringify(out1).includes(SLACK_HOOK_SECRET), 'Slack webhook token must never appear in receipt');
  assert.equal(calls[0].url, SLACK_CFG.webhookUrl);
  assert.equal(calls[0].opts.redirect, 'error');
  assert.deepEqual(calls[0].body, {
    text: 'Deployment completed cleanly.',
    unfurl_links: false,
  });

  // With public HTTPS media attachment -> section + image block
  const out2 = await publishDirectPost({
    platform: 'slack',
    post: {
      text: 'New release graphic',
      mediaUrl: 'https://cdn.example.org/release-card.png',
      altText: 'Release graphic',
    },
    config: SLACK_CFG,
    fetchImpl,
  });
  assert.equal(out2.ok, true);
  assert.deepEqual(calls[1].body, {
    text: 'New release graphic',
    blocks: [
      { type: 'section', text: { type: 'mrkdwn', text: 'New release graphic' } },
      { type: 'image', image_url: 'https://cdn.example.org/release-card.png', alt_text: 'Release graphic' },
    ],
  });
});

test('Slack enforces strict hooks.slack.com/services/ allowlist, ack verification, and secret redaction', async () => {
  // Dynamically built live-shape workspace/bot/token segments pass allowlist
  const liveShapeUrl = [
    SLACK_HOOK_ORIGIN,
    'services',
    'T' + '99887766',
    'B' + '55443322',
    'mockSecretTokenFixture1234',
  ].join('/');
  assert.equal(validateSlackWebhookUrl(liveShapeUrl).ok, true);

  const disallowedUrls = [
    [SLACK_HOOK_ORIGIN.replace('https://', 'http://'), 'services', SLACK_WORKSPACE_ID, SLACK_CHANNEL_ID, SLACK_HOOK_SECRET].join('/'),
    ['https://hooks.slack.com.evil.example', 'services', SLACK_WORKSPACE_ID, SLACK_CHANNEL_ID, SLACK_HOOK_SECRET].join('/'),
    ['https://evil.hooks.slack.com', 'services', SLACK_WORKSPACE_ID, SLACK_CHANNEL_ID, SLACK_HOOK_SECRET].join('/'),
    [`${SLACK_HOOK_ORIGIN}:8443`, 'services', SLACK_WORKSPACE_ID, SLACK_CHANNEL_ID, SLACK_HOOK_SECRET].join('/'),
    [`https://user:pass@hooks.slack.com`, 'services', SLACK_WORKSPACE_ID, SLACK_CHANNEL_ID, SLACK_HOOK_SECRET].join('/'),
    [`${SLACK_HOOK_ORIGIN}/api/chat.postMessage`],
    [`${SLACK_CFG.webhookUrl}?extra=1`],
    [`${SLACK_CFG.webhookUrl}#frag`],
    [`${SLACK_CFG.webhookUrl}/../../api/auth.test`],
    [`${SLACK_CFG.webhookUrl}%2fextra`],
    [SLACK_HOOK_ORIGIN, 'services', SLACK_WORKSPACE_ID, SLACK_CHANNEL_ID, 'short'].join('/'),
    ['https://127.0.0.1', 'services', SLACK_WORKSPACE_ID, SLACK_CHANNEL_ID, SLACK_HOOK_SECRET].join('/'),
  ].flat();

  for (const webhookUrl of disallowedUrls) {
    assert.equal(validateSlackWebhookUrl(webhookUrl).ok, false, `must reject ${webhookUrl}`);
    const out = await publishDirectPost({
      platform: 'slack',
      post: { text: 'Blocked' },
      config: { webhookUrl },
      fetchImpl: neverFetch,
    });
    assert.equal(out.ok, false);
    assert.equal(out.code, 'invalid_config');
  }

  // SSRF mediaUrl and length limits rejected before fetch
  const badMedia = await publishDirectPost({
    platform: 'slack',
    post: { text: 'Bad image', mediaUrl: 'https://127.0.0.1/internal.png' },
    config: SLACK_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(badMedia.ok, false);
  assert.equal(badMedia.code, 'invalid_post');

  const overMediaLimit = await publishDirectPost({
    platform: 'slack',
    post: { text: 's'.repeat(3001), mediaUrl: 'https://cdn.example.org/pic.png' },
    config: SLACK_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(overMediaLimit.ok, false);
  assert.equal(overMediaLimit.code, 'invalid_post');

  const overTextLimit = await publishDirectPost({
    platform: 'slack',
    post: { text: 's'.repeat(40001) },
    config: SLACK_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(overTextLimit.ok, false);
  assert.equal(overTextLimit.code, 'invalid_post');

  // HTTP 429 rate-limit with Retry-After
  const rateOut = await publishDirectPost({
    platform: 'slack',
    post: { text: 'Rate check' },
    config: SLACK_CFG,
    fetchImpl: async () => new Response('rate_limited', { status: 429, headers: { 'Retry-After': '15' } }),
  });
  assert.equal(rateOut.ok, false);
  assert.equal(rateOut.code, 'rate_limited');
  assert.match(rateOut.detail, /retry after 15s/i);

  // Non-"ok" HTTP 200 body must not falsely confirm publication
  const badAck = await publishDirectPost({
    platform: 'slack',
    post: { text: 'Ack check' },
    config: SLACK_CFG,
    fetchImpl: async () => new Response('<html>unexpected</html>', { status: 200 }),
  });
  assert.equal(badAck.ok, false);
  assert.equal(badAck.code, 'invalid_response');

  // Network error containing full webhook URL MUST redact both URL and token
  const netErr = await publishDirectPost({
    platform: 'slack',
    post: { text: 'Network failure test' },
    config: SLACK_CFG,
    fetchImpl: async (url) => {
      throw new Error(`connect ECONNREFUSED ${url} (${SLACK_HOOK_SECRET})`);
    },
  });
  assert.equal(netErr.ok, false);
  assert.equal(netErr.code, 'network_error');
  assert.ok(!netErr.detail.includes(SLACK_CFG.webhookUrl), 'Slack webhookUrl must be redacted');
  assert.ok(!netErr.detail.includes(SLACK_HOOK_SECRET), 'Slack webhook token must be redacted');
  assert.match(netErr.detail, /\[redacted\]/);
});

// ============================================================================
// 13. Lemmy Federated API v3 Adapter
// ============================================================================

test('Lemmy publishes community posts via Bearer JWT to /api/v3/post', async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    const body = JSON.parse(opts.body);
    calls.push({ url, opts, body });
    return jsonResponse({
      post_view: {
        post: {
          id: 5512,
          name: body.name,
          community_id: body.community_id,
          ap_id: 'https://lemmy.example.org/post/5512',
        },
      },
    }, { status: 201 });
  };

  const out = await publishDirectPost({
    platform: 'Lemmy',
    post: {
      name: 'OmniSocial Open Publishing Stack',
      body: 'Zero paid middlemen for federated communities.',
      url: 'https://omnisocial.example.org/docs',
      nsfw: false,
      language_id: 37,
    },
    config: LEMMY_CFG,
    fetchImpl,
  });

  assert.equal(out.ok, true);
  assert.equal(out.state, 'published');
  assert.equal(out.platform, 'lemmy');
  assert.equal(out.provider, 'direct:lemmy');
  assert.equal(out.provider_post_id, '5512');
  assert.equal(out.provider_post_url, 'https://lemmy.example.org/post/5512');
  assert.equal(out.receipt.community_id, 42);

  assert.equal(calls[0].url, 'https://lemmy.example.org/api/v3/post');
  assert.equal(calls[0].opts.redirect, 'error');
  assert.equal(calls[0].opts.headers.Authorization, `Bearer ${LEMMY_CFG.jwt}`);
  assert.deepEqual(calls[0].body, {
    community_id: 42,
    name: 'OmniSocial Open Publishing Stack',
    body: 'Zero paid middlemen for federated communities.',
    url: 'https://omnisocial.example.org/docs',
    nsfw: false,
    language_id: 37,
  });

  // Link-only post with per-post community_id when config omits communityId
  const linkOut = await publishDirectPost({
    platform: 'lemmy',
    post: {
      community_id: 99,
      title: 'Federated Link Post',
      url: 'https://example.org/announcement',
    },
    config: { instanceUrl: LEMMY_CFG.instanceUrl, jwt: LEMMY_CFG.jwt },
    fetchImpl,
  });
  assert.equal(linkOut.ok, true);
  assert.deepEqual(calls[1].body, {
    community_id: 99,
    name: 'Federated Link Post',
    url: 'https://example.org/announcement',
  });
});

test('Lemmy enforces SSRF guards, input validation, auth mapping, and JWT redaction', async () => {
  for (const badInstance of [
    'http://lemmy.example.org',
    'https://localhost',
    'https://127.0.0.1',
    'https://169.254.169.254',
    'https://[::1]',
    'https://lemmy.local',
    'https://lemmy.example.org:8536',
    'https://lemmy.example.org/api/v3/post',
  ]) {
    const out = await publishDirectPost({
      platform: 'lemmy',
      post: { name: 'Title', body: 'Body' },
      config: { ...LEMMY_CFG, instanceUrl: badInstance },
      fetchImpl: neverFetch,
    });
    assert.equal(out.ok, false, `must reject ${badInstance}`);
    assert.equal(out.code, 'invalid_config');
  }

  // Missing community_id, overly long title (>200), SSRF post url -> zero fetch calls
  const noCommunity = await publishDirectPost({
    platform: 'lemmy',
    post: { name: 'Title', body: 'Body' },
    config: { instanceUrl: LEMMY_CFG.instanceUrl, jwt: LEMMY_CFG.jwt },
    fetchImpl: neverFetch,
  });
  assert.equal(noCommunity.ok, false);
  assert.equal(noCommunity.code, 'invalid_post');

  const longTitle = await publishDirectPost({
    platform: 'lemmy',
    post: { name: 'x'.repeat(201), body: 'Body' },
    config: LEMMY_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(longTitle.ok, false);
  assert.equal(longTitle.code, 'invalid_post');

  const ssrfPostUrl = await publishDirectPost({
    platform: 'lemmy',
    post: { name: 'Link', url: 'https://10.0.0.1/secret' },
    config: LEMMY_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(ssrfPostUrl.ok, false);
  assert.equal(ssrfPostUrl.code, 'invalid_post');

  const emptyBodyAndUrl = await publishDirectPost({
    platform: 'lemmy',
    post: { name: 'Title only', body: '   ' },
    config: LEMMY_CFG,
    fetchImpl: neverFetch,
  });
  assert.equal(emptyBodyAndUrl.ok, false);
  assert.equal(emptyBodyAndUrl.code, 'invalid_post');

  // Lemmy HTTP 400 not_logged_in -> auth_error and JWT redacted
  const authErr = await publishDirectPost({
    platform: 'lemmy',
    post: { name: 'Title', body: 'Body' },
    config: LEMMY_CFG,
    fetchImpl: async () => jsonResponse(
      { error: 'not_logged_in', message: `Expired token ${LEMMY_CFG.jwt}` },
      { status: 400 }
    ),
  });
  assert.equal(authErr.ok, false);
  assert.equal(authErr.code, 'auth_error');
  assert.ok(!authErr.detail.includes(LEMMY_CFG.jwt), 'Lemmy JWT must be redacted');

  // Network error containing JWT MUST redact JWT
  const netErr = await publishDirectPost({
    platform: 'lemmy',
    post: { name: 'Title', body: 'Body' },
    config: LEMMY_CFG,
    fetchImpl: async () => {
      throw new Error(`socket hang up Bearer ${LEMMY_CFG.jwt}`);
    },
  });
  assert.equal(netErr.ok, false);
  assert.equal(netErr.code, 'network_error');
  assert.ok(!netErr.detail.includes(LEMMY_CFG.jwt), 'Lemmy JWT must be redacted from network errors');

  // Missing post_view.post.id -> invalid_response
  const badResp = await publishDirectPost({
    platform: 'lemmy',
    post: { name: 'Title', body: 'Body' },
    config: LEMMY_CFG,
    fetchImpl: async () => jsonResponse({ post_view: {} }),
  });
  assert.equal(badResp.ok, false);
  assert.equal(badResp.code, 'invalid_response');
});

test('New adapters inherit 1 MiB response cap and timeout hardening', async () => {
  const hugePayload = 'x'.repeat(1024 * 1024 + 32);
  const bigWp = await publishDirectPost({
    platform: 'wordpress',
    post: { title: 'Cap check', text: 'Body' },
    config: WORDPRESS_CFG,
    fetchImpl: async () => new Response(hugePayload, { status: 200 }),
  });
  assert.equal(bigWp.ok, false);
  assert.equal(bigWp.code, 'invalid_response');
  assert.match(bigWp.detail, /1 MiB/);

  const timeoutHashnode = await publishDirectPost({
    platform: 'hashnode',
    post: { title: 'Timeout check', text: 'Body' },
    config: HASHNODE_CFG,
    timeoutMs: 200,
    fetchImpl: async () => {
      const err = new Error('Timeout');
      err.name = 'TimeoutError';
      throw err;
    },
  });
  assert.equal(timeoutHashnode.ok, false);
  assert.equal(timeoutHashnode.code, 'timeout');
});
