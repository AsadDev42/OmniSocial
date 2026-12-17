'use strict';

// Exhaustive Unit Tests for Phase 4 — 11 Major Tier-2 Native OAuth2 Social Channel Adapters
// Covers PZ-002 through PZ-012:
//   1. instagram-fb.js       (PZ-004)
//   2. instagram-standalone.js (PZ-005)
//   3. facebook-page.js      (PZ-006)
//   4. threads.js            (PZ-007)
//   5. linkedin-personal.js  (PZ-002)
//   6. linkedin-page.js      (PZ-003)
//   7. youtube.js            (PZ-008)
//   8. tiktok.js             (PZ-009)
//   9. tiktok-business.js    (PZ-010)
//  10. pinterest.js          (PZ-011)
//  11. reddit.js             (PZ-012)

const test = require('node:test');
const assert = require('node:assert/strict');

const instagramFb = require('../src/channels/adapters/instagram-fb');
const instagramStandalone = require('../src/channels/adapters/instagram-standalone');
const facebookPage = require('../src/channels/adapters/facebook-page');
const threads = require('../src/channels/adapters/threads');
const linkedinPersonal = require('../src/channels/adapters/linkedin-personal');
const linkedinPage = require('../src/channels/adapters/linkedin-page');
const youtube = require('../src/channels/adapters/youtube');
const tiktok = require('../src/channels/adapters/tiktok');
const tiktokBusiness = require('../src/channels/adapters/tiktok-business');
const pinterest = require('../src/channels/adapters/pinterest');
const reddit = require('../src/channels/adapters/reddit');

const ALL_ADAPTERS = [
  { file: 'instagram-fb.js', adapter: instagramFb },
  { file: 'instagram-standalone.js', adapter: instagramStandalone },
  { file: 'facebook-page.js', adapter: facebookPage },
  { file: 'threads.js', adapter: threads },
  { file: 'linkedin-personal.js', adapter: linkedinPersonal },
  { file: 'linkedin-page.js', adapter: linkedinPage },
  { file: 'youtube.js', adapter: youtube },
  { file: 'tiktok.js', adapter: tiktok },
  { file: 'tiktok-business.js', adapter: tiktokBusiness },
  { file: 'pinterest.js', adapter: pinterest },
  { file: 'reddit.js', adapter: reddit },
];

function makeJsonResponse(data, { status = 200, headers = {} } = {}) {
  const lowerHeaders = Object.fromEntries(
    Object.entries({ 'content-type': 'application/json', ...headers }).map(([k, v]) => [k.toLowerCase(), v])
  );
  const bodyStr = typeof data === 'string' ? data : JSON.stringify(data);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get(name) {
        return lowerHeaders[String(name).toLowerCase()] ?? null;
      },
    },
    async text() {
      return bodyStr;
    },
    async json() {
      return typeof data === 'string' ? JSON.parse(data) : data;
    },
    async arrayBuffer() {
      const buf = Buffer.from(bodyStr, 'utf8');
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    },
  };
}

function makeBinaryResponse(bytes, { status = 200, contentType = 'application/octet-stream', headers = {} } = {}) {
  const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  const lowerHeaders = Object.fromEntries(
    Object.entries({ 'content-type': contentType, ...headers }).map(([k, v]) => [k.toLowerCase(), v])
  );
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get(name) {
        return lowerHeaders[String(name).toLowerCase()] ?? null;
      },
    },
    async arrayBuffer() {
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    },
    async text() {
      return buf.toString('utf8');
    },
  };
}

// ============================================================================
// 0. Cross-Adapter Uniform Contract, Security, SSRF & Secret-Redaction Suite
// ============================================================================

test('all 11 adapters export the uniform Tier-2 OAuth2 ChannelAdapter contract', () => {
  assert.equal(ALL_ADAPTERS.length, 11);
  const seenIds = new Set();

  for (const { file, adapter } of ALL_ADAPTERS) {
    assert.equal(typeof adapter.id, 'string', `${file}: id`);
    assert.ok(!seenIds.has(adapter.id), `${file}: duplicate id ${adapter.id}`);
    seenIds.add(adapter.id);

    assert.equal(typeof adapter.name, 'string', `${file}: name`);
    assert.equal(typeof adapter.label, 'string', `${file}: label`);
    assert.equal(adapter.tier, 2, `${file}: tier must be 2`);
    assert.equal(adapter.authMode, 'oauth2', `${file}: authMode must be oauth2`);
    assert.ok(['plain', 'standard', 'markdown', 'html'].includes(adapter.editorMode), `${file}: editorMode`);
    assert.ok(Number.isInteger(adapter.maxChars) && adapter.maxChars > 0, `${file}: maxChars`);
    assert.ok(Array.isArray(adapter.requiredScopes) && adapter.requiredScopes.length > 0, `${file}: requiredScopes`);

    assert.equal(typeof adapter.oauthConfig, 'object', `${file}: oauthConfig`);
    assert.ok(adapter.oauthConfig.authorizeUrl.startsWith('https://'), `${file}: authorizeUrl HTTPS`);
    assert.ok(adapter.oauthConfig.tokenUrl.startsWith('https://'), `${file}: tokenUrl HTTPS`);

    assert.equal(adapter.platformMetaSchema.type, 'object', `${file}: schema type`);
    assert.equal(adapter.platformMetaSchema.additionalProperties, false, `${file}: additionalProperties=false`);
    assert.equal(typeof adapter.platformMetaSchema.properties, 'object', `${file}: schema properties`);

    assert.equal(typeof adapter.validatePost, 'function', `${file}: validatePost`);
    assert.equal(typeof adapter.publish, 'function', `${file}: publish`);
  }
});

test('all 11 adapters reject non-object posts, forbidden prototype keys, oversized meta (>16KB), and SSRF URLs', () => {
  const hugeMeta = JSON.stringify({ title: 'a'.repeat(17000) });

  for (const { file, adapter } of ALL_ADAPTERS) {
    assert.equal(adapter.validatePost(null).ok, false, `${file}: rejects null`);
    assert.equal(adapter.validatePost([]).ok, false, `${file}: rejects array`);

    // Forbidden key check via JSON string so __proto__ is an own property after JSON.parse
    const protoRes = adapter.validatePost({ text: 'hello', platform_meta: '{"__proto__":{"polluted":true}}' });
    assert.equal(protoRes.ok, false, `${file}: blocks __proto__`);
    assert.match(protoRes.error, /forbidden key/i, `${file}: forbidden key msg`);

    const bigRes = adapter.validatePost({ text: 'hello', platform_meta: hugeMeta });
    assert.equal(bigRes.ok, false, `${file}: blocks >16KB meta`);
    assert.match(bigRes.error, /16KB/i, `${file}: 16KB error`);

    // Unknown meta field rejected
    const unknownRes = adapter.validatePost({ text: 'hello', platform_meta: { totally_unknown_field_xyz: 1 } });
    assert.equal(unknownRes.ok, false, `${file}: rejects unknown meta field`);

    // SSRF media URL rejected
    const ssrfRes = adapter.validatePost({
      text: 'hello',
      media: 'http://169.254.169.254/latest/meta-data/iam/security-credentials/',
      platform_meta: adapter.id === 'pinterest'
        ? { board_id: '123' }
        : (adapter.id === 'reddit'
          ? { subreddit: 'javascript', title: 'Test', kind: 'image' }
          : (adapter.id === 'youtube' ? { title: 'Test' } : {})),
    });
    assert.equal(ssrfRes.ok, false, `${file}: blocks cloud metadata SSRF`);
    assert.equal(ssrfRes.code, 'ssrf_blocked', `${file}: ssrf_blocked code`);
  }
});

test('all 11 adapters redact OAuth secrets on upstream errors and block private DNS via lookupImpl', async () => {
  const LEAKY_SECRET = 'sk_live_SUPER_SECRET_TOKEN_987654321+abc/def=';
  const ENC_SECRET = encodeURIComponent(LEAKY_SECRET);

  const samplePosts = {
    instagram: { text: 'IG test', media: 'https://cdn.example.com/photo.jpg' },
    'instagram-standalone': { text: 'IG standalone test', media: 'https://cdn.example.com/photo.jpg' },
    facebook_page: { text: 'FB page test' },
    threads: { text: 'Threads test' },
    linkedin_profile: { text: 'LinkedIn personal test' },
    linkedin_page: { text: 'LinkedIn org test' },
    youtube: { text: 'YT desc', videoBuffer: Buffer.from('fake-mp4'), platform_meta: { title: 'My Video' } },
    tiktok: { text: 'TikTok video', media: 'https://cdn.example.com/clip.mp4' },
    'tiktok-business': { text: 'TikTok biz', media: 'https://cdn.example.com/clip.mp4' },
    pinterest: { text: 'Pin desc', media: 'https://cdn.example.com/pin.jpg', platform_meta: { board_id: 'board_42' } },
    reddit: { text: 'Reddit body', platform_meta: { subreddit: 'node', title: 'Test post', kind: 'self' } },
  };

  for (const { file, adapter } of ALL_ADAPTERS) {
    // 1. Upstream echoes back raw + encoded secret + Bearer / Access-Token headers
    const leakyFetch = async () => makeJsonResponse({
      error: {
        code: 190,
        message: `Auth failed for Bearer ${LEAKY_SECRET} and ?access_token=${ENC_SECRET} and Access-Token: ${LEAKY_SECRET}`,
      },
      code: 40105,
      message: `Invalid token ${LEAKY_SECRET} (${ENC_SECRET})`,
    }, { status: 401 });

    const ctx = {
      accessToken: LEAKY_SECRET,
      accountId: '123456789',
      businessId: '987654321',
      fetchImpl: leakyFetch,
    };

    const res = await adapter.publish(ctx, samplePosts[adapter.id]);
    assert.equal(res.ok, false, `${file}: publish fails on 401`);
    assert.ok(!String(res.detail).includes(LEAKY_SECRET), `${file}: detail must NOT leak raw token`);
    assert.ok(!String(res.detail).includes(ENC_SECRET), `${file}: detail must NOT leak encoded token`);
    assert.ok(!String(res.error).includes(LEAKY_SECRET), `${file}: error must NOT leak raw token`);
    assert.match(String(res.detail), /\[redacted\]/, `${file}: includes [redacted] marker`);

    // 2. Private DNS lookup SSRF block
    let fetchCalled = false;
    const dnsCtx = {
      accessToken: LEAKY_SECRET,
      accountId: '123456789',
      businessId: '987654321',
      lookupImpl: async () => [{ address: '10.0.0.42', family: 4 }],
      fetchImpl: async () => {
        fetchCalled = true;
        return makeJsonResponse({});
      },
    };
    const dnsRes = await adapter.publish(dnsCtx, samplePosts[adapter.id]);
    assert.equal(dnsRes.ok, false, `${file}: blocks private DNS resolution`);
    assert.equal(dnsRes.code, 'ssrf_blocked', `${file}: returns ssrf_blocked on private DNS`);
    assert.equal(fetchCalled, false, `${file}: never calls fetch when DNS resolves private`);
  }
});

// ============================================================================
// 1. Instagram via Facebook Business Graph API (PZ-004)
// ============================================================================

test('instagram-fb: validates limits, 20-item carousel, Trial Reels, audio volume, alt text', () => {
  assert.equal(instagramFb.validatePost({ text: 'a'.repeat(2201), media: 'https://cdn.example.com/a.jpg' }).code, 'caption_too_long');
  assert.equal(instagramFb.validatePost({ text: 'ok', media: [] }).ok, false);
  assert.equal(instagramFb.validatePost({ text: 'ok', media: 'https://cdn.example.com/a.jpg', platform_meta: { alt_text: 'x'.repeat(1001) } }).ok, false);
  assert.equal(instagramFb.validatePost({ text: 'ok', media: 'https://cdn.example.com/a.jpg', platform_meta: { collaborators: ['a', 'b', 'c', 'd', 'e', 'f'] } }).ok, false);
  assert.equal(instagramFb.validatePost({ text: 'ok', media: 'https://cdn.example.com/a.jpg', platform_meta: { is_trial_reel: true } }).ok, false);
  assert.equal(instagramFb.validatePost({ text: 'ok', media: 'https://cdn.example.com/a.jpg', platform_meta: { audio: { id: 'aud1', audio_volume: 80 } } }).ok, false);
  assert.equal(instagramFb.validatePost({ text: 'ok', media: 'https://cdn.example.com/clip.mp4', platform_meta: { audio: { id: 'aud1', audio_volume: 105 } } }).ok, false);

  const twenty = Array.from({ length: 20 }, (_, i) => `https://cdn.example.com/img${i}.jpg`);
  assert.equal(instagramFb.validatePost({ text: '20 slides', media: twenty }).ok, true);
  assert.equal(instagramFb.validatePost({ text: '21 slides', media: [...twenty, 'https://cdn.example.com/21.jpg'] }).ok, false);

  const trialOk = instagramFb.validatePost({
    text: 'Trial reel test',
    media: 'https://cdn.example.com/reel.mp4',
    platform_meta: {
      post_type: 'reel',
      is_trial_reel: true,
      graduation_strategy: 'SS_PERFORMANCE',
      collaborators: ['@partner_one'],
      audio: { id: 'aud_99', title: 'Upbeat Synth', audio_volume: 70, video_volume: 30 },
      made_with_ai: true,
      paid_partnership: true,
    },
  });
  assert.equal(trialOk.ok, true);
  assert.deepEqual(trialOk.normalized.meta.collaborators, ['partner_one']);
});

test('instagram-fb: publishes Feed/Carousel/Trial Reel, polls checkPostStatus, runs audioSearch & analytics', async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    const parsedBody = init.body ? JSON.parse(init.body) : null;
    calls.push({ url, method: init.method, headers: init.headers, body: parsedBody });
    if (url.includes('/ig_user_1/media_publish')) {
      return makeJsonResponse({ id: 'ig_media_9001' });
    }
    if (url.includes('/ig_user_1/media')) {
      return makeJsonResponse({ id: `cont_${calls.length}` });
    }
    if (url.includes('/cont_3?fields=status_code')) {
      return makeJsonResponse({ status_code: 'IN_PROGRESS' });
    }
    if (url.includes('/cont_poll?fields=status_code')) {
      return makeJsonResponse({ status_code: 'FINISHED' });
    }
    if (url.includes('/ig_media_9001?fields=permalink')) {
      return makeJsonResponse({ permalink: 'https://www.instagram.com/p/C9XYZ/' });
    }
    if (url.includes('/ig_media_9001/comments')) {
      return makeJsonResponse({ id: 'ig_cmt_1' });
    }
    if (url.includes('/ig_user_1/audio_search')) {
      return makeJsonResponse({ data: [{ id: 'aud_1', title: 'Lo-Fi Chill', artist: 'BeatLab', duration_in_ms: 45000 }] });
    }
    if (url.includes('/me/accounts')) {
      return makeJsonResponse({
        data: [{ id: 'fb_p1', name: 'Acme Page', access_token: 'pg_tok', instagram_business_account: { id: 'ig_user_1', username: 'acme_ig', followers_count: 12000 } }],
      });
    }
    if (url.includes('/ig_user_1/insights')) {
      return makeJsonResponse({
        data: [
          { name: 'reach', total_value: { value: 5000 } },
          { name: 'views', total_value: { value: 8000 } },
          { name: 'likes', total_value: { value: 400 } },
          { name: 'comments', total_value: { value: 50 } },
          { name: 'shares', total_value: { value: 30 } },
          { name: 'saves', total_value: { value: 20 } },
        ],
      });
    }
    if (url.includes('/ig_user_1?fields=followers_count')) {
      return makeJsonResponse({ followers_count: 12500, media_count: 88 });
    }
    if (url.includes('/ig_media_9001/insights')) {
      return makeJsonResponse({
        data: [
          { name: 'reach', values: [{ value: 1000 }] },
          { name: 'views', values: [{ value: 1500 }] },
          { name: 'likes', values: [{ value: 120 }] },
          { name: 'saved', values: [{ value: 30 }] },
        ],
      });
    }
    if (url.includes('/ig_media_9001?fields=id')) {
      return makeJsonResponse({ id: 'ig_media_9001', media_product_type: 'REELS', like_count: 120, comments_count: 10 });
    }
    return makeJsonResponse({});
  };

  const ctx = { accessToken: 'ig_fb_tok_123456', accountId: 'ig_user_1', fetchImpl };

  // 1. Feed photo + first comment
  const feedRes = await instagramFb.publish(ctx, {
    text: 'Launch day!',
    media: 'https://cdn.example.com/hero.jpg',
    platform_meta: { alt_text: 'Product hero shot', made_with_ai: true, paid_partnership: true, first_comment: 'Link in bio!' },
  });
  assert.equal(feedRes.ok, true);
  assert.equal(feedRes.state, 'published');
  assert.equal(feedRes.provider_post_id, 'ig_media_9001');
  assert.equal(feedRes.provider_post_url, 'https://www.instagram.com/p/C9XYZ/');
  assert.equal(feedRes.receipt.first_comment_id, 'ig_cmt_1');
  assert.equal(calls[0].headers.Authorization, 'Bearer ig_fb_tok_123456');
  assert.equal(calls[0].body.alt_text, 'Product hero shot');
  assert.equal(calls[0].body.is_made_with_ai, true);
  assert.equal(calls[0].body.paid_partnership, true);

  // 2. Two-phase Carousel returning pending
  calls.length = 0;
  const carRes = await instagramFb.publish(ctx, {
    text: 'Carousel deck',
    media: ['https://cdn.example.com/1.jpg', 'https://cdn.example.com/2.jpg'],
    platform_meta: { alt_texts: ['Slide one', 'Slide two'] },
  });
  assert.equal(carRes.ok, true);
  assert.equal(carRes.state, 'pending');
  assert.equal(carRes.pending_id, 'cont_3');
  assert.equal(calls[2].body.media_type, 'CAROUSEL');
  assert.equal(calls[2].body.children, 'cont_1,cont_2');

  // 3. checkPostStatus FINISHED -> publishes container
  const pollRes = await instagramFb.checkPostStatus(ctx, 'cont_poll');
  assert.equal(pollRes.ok, true);
  assert.equal(pollRes.state, 'published');
  assert.equal(pollRes.provider_post_id, 'ig_media_9001');

  // 4. Tools: audioSearch & fetchPages
  const audioRes = await instagramFb.triggerTool(ctx, 'audioSearch', { query: 'lofi' });
  assert.equal(audioRes.ok, true);
  assert.equal(audioRes.items[0].id, 'aud_1');
  const pagesRes = await instagramFb.triggerTool(ctx, 'fetchPages');
  assert.equal(pagesRes.ok, true);
  assert.equal(pagesRes.items[0].username, 'acme_ig');
  assert.equal((await instagramFb.triggerTool(ctx, 'nope')).ok, false);

  // 5. Analytics (account + post)
  const acctAn = await instagramFb.fetchAccountAnalytics(ctx, 30);
  assert.equal(acctAn.ok, true);
  assert.equal(acctAn.metrics.followers, 12500);
  assert.equal(acctAn.metrics.reach, 5000);
  assert.equal(acctAn.metrics.engagementRate, 10);
  assert.equal(acctAn.metrics.clicks, null);

  const postAn = await instagramFb.fetchPostAnalytics(ctx, 'ig_media_9001');
  assert.equal(postAn.ok, true);
  assert.equal(postAn.metrics.likes, 120);
  assert.equal(postAn.metrics.saves, 30);
});

// ============================================================================
// 2. Instagram Standalone (Direct IG Login, PZ-005)
// ============================================================================

test('instagram-standalone: enforces Direct IG Login host, rejects FB-only DTO fields, publishes Trial Reel & polls', async () => {
  assert.match(instagramStandalone.oauthConfig.authorizeUrl, /^https:\/\/www\.instagram\.com\//);
  assert.equal(instagramStandalone.validatePost({
    text: 'Test',
    media: 'https://cdn.example.com/a.jpg',
    platform_meta: { paid_partnership: true },
  }).ok, false);

  const seenUrls = [];
  const fetchImpl = async (url, init = {}) => {
    seenUrls.push({ url, body: init.body ? JSON.parse(init.body) : null });
    if (url.includes('/media_publish')) return makeJsonResponse({ id: 'ig_s_777' });
    if (url.includes('/media')) return makeJsonResponse({ id: 'cont_standalone_1' });
    if (url.includes('/cont_standalone_1?fields=status_code')) return makeJsonResponse({ status_code: 'FINISHED' });
    if (url.includes('/ig_s_777?fields=permalink')) return makeJsonResponse({ permalink: 'https://www.instagram.com/reel/R777/' });
    if (url.includes('/ig_s_777/comments')) return makeJsonResponse({ id: 'sc_1' });
    if (url.includes('/insights')) {
      return makeJsonResponse({ data: [{ name: 'reach', total_value: { value: 2000 } }, { name: 'likes', total_value: { value: 100 } }] });
    }
    if (url.includes('followers_count')) return makeJsonResponse({ followers_count: 4200 });
    return makeJsonResponse({ id: 'ig_s_777', media_product_type: 'REELS', like_count: 50, comments_count: 5 });
  };

  const ctx = { accessToken: 'ig_standalone_tok', accountId: 'ig_direct_99', fetchImpl };
  const pubRes = await instagramStandalone.publish(ctx, {
    text: 'Direct login trial reel!',
    media: 'https://cdn.example.com/clip.mp4',
    platform_meta: { post_type: 'reel', is_trial_reel: true, graduation_strategy: 'MANUAL', made_with_ai: true },
  });
  assert.equal(pubRes.ok, true);
  assert.equal(pubRes.state, 'published');
  assert.equal(pubRes.provider_post_id, 'ig_s_777');
  assert.ok(seenUrls.every((c) => c.url.startsWith('https://graph.instagram.com/v21.0/')));
  assert.deepEqual(seenUrls[0].body.trial_params, { graduation_strategy: 'MANUAL' });

  const cmtRes = await instagramStandalone.postComment(ctx, 'ig_s_777', 'First comment!');
  assert.equal(cmtRes.ok, true);

  const pollRes = await instagramStandalone.checkPostStatus(ctx, 'cont_standalone_1');
  assert.equal(pollRes.ok, true);
  assert.equal(pollRes.state, 'published');

  const anRes = await instagramStandalone.fetchAccountAnalytics(ctx, 7);
  assert.equal(anRes.ok, true);
  assert.equal(anRes.metrics.followers, 4200);
  const pAn = await instagramStandalone.fetchPostAnalytics(ctx, 'ig_s_777');
  assert.equal(pAn.ok, true);
  assert.equal(pAn.metrics.reach, 2000);
});

// ============================================================================
// 3. Facebook Page (PZ-006)
// ============================================================================

test('facebook-page: validates 130c background preset cap, publishes Feed/Reel/Multi-Photo, fetchPages & analytics', async () => {
  // Background preset rules
  assert.equal(facebookPage.validatePost({
    text: 'a'.repeat(131),
    platform_meta: { text_format_preset_id: '295370804471110' },
  }).ok, false);
  assert.equal(facebookPage.validatePost({
    text: 'Short note',
    media: 'https://cdn.example.com/pic.jpg',
    platform_meta: { text_format_preset_id: '295370804471110' },
  }).ok, false);
  assert.equal(facebookPage.validatePost({
    text: 'Short bright announcement!',
    platform_meta: { text_format_preset_id: '295370804471110' },
  }).ok, true);

  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, method: init.method, headers: init.headers, body: init.body && init.body.startsWith('{') ? JSON.parse(init.body) : init.body });
    if (url.includes('/video_reels')) {
      const b = JSON.parse(init.body);
      if (b.upload_phase === 'start') return makeJsonResponse({ video_id: 'fb_vid_55' });
      return makeJsonResponse({ success: true, post_id: 'page1_fb_vid_55' });
    }
    if (url.startsWith('https://rupload.facebook.com/')) {
      return makeJsonResponse({ success: true });
    }
    if (url.includes('/page1/photos')) return makeJsonResponse({ id: `ph_${calls.length}` });
    if (url.includes('/page1/feed')) return makeJsonResponse({ id: 'page1_999' });
    if (url.includes('/page1_999/comments')) return makeJsonResponse({ id: 'fb_cmt_1' });
    if (url.includes('/me/accounts')) {
      return makeJsonResponse({ data: [{ id: 'page1', name: 'Brand HQ', category: 'Software', fan_count: 8500, access_token: 'pg_secret' }] });
    }
    if (url.includes('/page1/insights')) {
      return makeJsonResponse({
        data: [
          { name: 'page_impressions', values: [{ value: 1200, end_time: '2026-12-16T08:00:00Z' }, { value: 800, end_time: '2026-12-17T08:00:00Z' }] },
          { name: 'page_post_engagements', values: [{ value: 200 }] },
        ],
      });
    }
    if (url.includes('/page1?fields=fan_count')) return makeJsonResponse({ fan_count: 8500, followers_count: 9100 });
    if (url.includes('/page1_999/insights')) {
      return makeJsonResponse({ data: [{ name: 'post_impressions', values: [{ value: 3000 }] }, { name: 'post_clicks', values: [{ value: 90 }] }] });
    }
    if (url.includes('/page1_999?fields=reactions')) {
      return makeJsonResponse({ reactions: { summary: { total_count: 150 } }, comments: { summary: { total_count: 25 } }, shares: { count: 15 } });
    }
    return makeJsonResponse({});
  };

  const ctx = { pageAccessToken: 'fb_page_tok_xyz', pageId: 'page1', fetchImpl };

  // Feed post with background preset + first comment
  const feedRes = await facebookPage.publish(ctx, {
    text: 'Big news today!',
    platform_meta: { bg_preset: '295370804471110', first_comment: 'Read full story below.' },
  });
  assert.equal(feedRes.ok, true);
  assert.equal(feedRes.provider_post_id, 'page1_999');
  assert.equal(feedRes.receipt.first_comment_id, 'fb_cmt_1');
  assert.equal(calls[0].body.text_format_preset_id, '295370804471110');

  // 3-step Facebook Reel
  calls.length = 0;
  const reelRes = await facebookPage.publish(ctx, {
    text: 'Reel caption',
    media: 'https://cdn.example.com/reel.mp4',
    platform_meta: { post_type: 'reel', title: 'My FB Reel' },
  });
  assert.equal(reelRes.ok, true);
  assert.equal(reelRes.provider_post_id, 'page1_fb_vid_55');
  assert.equal(calls[1].headers.file_url, 'https://cdn.example.com/reel.mp4');
  assert.equal(calls[2].body.video_state, 'PUBLISHED');

  // Tools: fetchPages + 75 background presets
  const pagesRes = await facebookPage.triggerTool(ctx, 'fetchPages');
  assert.equal(pagesRes.ok, true);
  assert.equal(pagesRes.items[0].id, 'page1');
  const presetsRes = await facebookPage.triggerTool(ctx, 'getBackgroundPresets');
  assert.equal(presetsRes.ok, true);
  assert.equal(presetsRes.items.length, 75);

  // Analytics
  const acctAn = await facebookPage.fetchAccountAnalytics(ctx, 30);
  assert.equal(acctAn.ok, true);
  assert.equal(acctAn.metrics.followers, 9100);
  assert.equal(acctAn.metrics.impressions, 2000);
  const postAn = await facebookPage.fetchPostAnalytics(ctx, 'page1_999');
  assert.equal(postAn.ok, true);
  assert.equal(postAn.metrics.likes, 150);
  assert.equal(postAn.metrics.clicks, 90);
});

// ============================================================================
// 4. Threads Graph API (PZ-007)
// ============================================================================

test('threads: enforces 500c limit, publishes multi-part thread + quote post + carousel, polls & fetches analytics', async () => {
  assert.equal(threads.validatePost({ text: 'a'.repeat(501) }).code, 'caption_too_long');
  assert.equal(threads.validatePost({ text: 'hi', platform_meta: { topic_tag: 'bad.tag' } }).ok, false);

  const calls = [];
  let seq = 0;
  const fetchImpl = async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url, method: init.method, body });
    if (url.includes('/threads_insights')) {
      return makeJsonResponse({
        data: [
          { name: 'views', total_value: { value: 4000 } },
          { name: 'likes', total_value: { value: 200 } },
          { name: 'replies', total_value: { value: 40 } },
          { name: 'reposts', total_value: { value: 20 } },
          { name: 'followers_count', total_value: { value: 3300 } },
        ],
      });
    }
    if (url.includes('/threads_publish')) {
      seq += 1;
      return makeJsonResponse({ id: `th_pub_${seq}` });
    }
    if (url.includes('/th_user_1/threads')) {
      seq += 1;
      return makeJsonResponse({ id: `th_cont_${seq}` });
    }
    if (url.includes('/th_poll_1?fields=status')) return makeJsonResponse({ status: 'FINISHED' });
    if (url.includes('/th_pub_2?fields=permalink')) return makeJsonResponse({ permalink: 'https://www.threads.net/@acme/post/ABC' });
    if (url.includes('/profile_lookup')) return makeJsonResponse({ id: 'u_55', username: 'openai', name: 'OpenAI' });
    if (url.includes('/th_pub_2/insights')) {
      return makeJsonResponse({ data: [{ name: 'views', values: [{ value: 1000 }] }, { name: 'likes', values: [{ value: 80 }] }] });
    }
    return makeJsonResponse({});
  };

  const ctx = { accessToken: 'threads_tok_abc', accountId: 'th_user_1', fetchImpl };

  // Root post with quote_post_id, reply_control, made_with_ai + 1 thread reply
  const res = await threads.publish(ctx, {
    text: '1/ Introducing our new release.',
    platform_meta: { quote_post_id: 'q_123', reply_control: 'accounts_you_follow', topic_tag: 'LaunchDay', made_with_ai: true },
    thread_items: [{ text: '2/ Here are the full benchmarks.' }],
  });
  assert.equal(res.ok, true);
  assert.equal(res.state, 'published');
  assert.equal(calls[0].body.quote_post_id, 'q_123');
  assert.equal(calls[0].body.reply_control, 'accounts_you_follow');
  assert.equal(calls[0].body.is_ai_generated, true);
  assert.equal(res.receipt.thread_reply_ids.length, 1);
  // Reply container should carry reply_to_id pointing to published root post
  const replyCreateCall = calls.find((c) => c.body && c.body.reply_to_id);
  assert.equal(replyCreateCall.body.reply_to_id, res.provider_post_id);

  // Two-phase checkPostStatus
  const pollRes = await threads.checkPostStatus(ctx, 'th_poll_1');
  assert.equal(pollRes.ok, true);
  assert.equal(pollRes.state, 'published');

  // Mentions + Analytics
  const mentionRes = await threads.searchMentions(ctx, '@openai');
  assert.equal(mentionRes.ok, true);
  assert.equal(mentionRes.items[0].username, 'openai');

  const acctAn = await threads.fetchAccountAnalytics(ctx, 30);
  assert.equal(acctAn.ok, true);
  assert.equal(acctAn.metrics.views, 4000);
  assert.equal(acctAn.metrics.followers, 3300);

  const postAn = await threads.fetchPostAnalytics(ctx, 'th_pub_2');
  assert.equal(postAn.ok, true);
  assert.equal(postAn.metrics.likes, 80);
});

// ============================================================================
// 5. LinkedIn Personal Profile (PZ-002)
// ============================================================================

test('linkedin-personal: validates 3000c, PDF carousel, Polls, uploads PDF carousel & enforces LinkedIn-Version header', async () => {
  assert.equal(linkedinPersonal.validatePost({ text: 'x'.repeat(3001) }).code, 'caption_too_long');
  assert.equal(linkedinPersonal.validatePost({
    text: 'Bad carousel',
    media: ['https://cdn.example.com/1.jpg'],
    platform_meta: { post_as_images_carousel: true },
  }).ok, false);
  assert.equal(linkedinPersonal.validatePost({
    text: 'Bad poll',
    platform_meta: { poll: { question: 'Pick one', options: ['Only one'] } },
  }).ok, false);
  assert.equal(linkedinPersonal.validatePost({
    text: 'Poll + media disallowed',
    media: 'https://cdn.example.com/1.jpg',
    platform_meta: { poll: { question: 'Pick one', options: ['A', 'B'] } },
  }).ok, false);

  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, method: init.method, headers: init.headers, body: init.body });
    if (url.includes('/rest/documents?action=initializeUpload')) {
      return makeJsonResponse({
        value: {
          uploadUrl: 'https://api.linkedin.com/dmsUpload/doc_1',
          document: 'urn:li:document:doc_1',
        },
      });
    }
    if (url === 'https://api.linkedin.com/dmsUpload/doc_1') {
      return makeJsonResponse({}, { status: 201 });
    }
    if (url.includes('/rest/posts')) {
      return makeJsonResponse({}, { status: 201, headers: { 'x-restli-id': 'urn:li:share:777888' } });
    }
    if (url.includes('/rest/socialActions/') && url.endsWith('/comments')) {
      return makeJsonResponse({ id: 'cmt_li_1' }, { status: 201 });
    }
    if (url.includes('/rest/organizations?q=vanityName')) {
      return makeJsonResponse({ elements: [{ id: 1001, vanityName: 'omnisocial', localizedName: 'OmniSocial' }] });
    }
    if (url.includes('/rest/memberCreatorPostAnalytics')) {
      return makeJsonResponse({ elements: [{ metricType: 'IMPRESSION', count: 1800 }, { metricType: 'REACTION', count: 90 }] });
    }
    return makeJsonResponse({});
  };

  const ctx = { accessToken: 'li_personal_tok', accountId: 'abcPerson123', fetchImpl };

  // Image-to-PDF carousel + first comment
  const res = await linkedinPersonal.publish(ctx, {
    text: 'Swipe through our Q4 playbook!',
    media: ['https://cdn.example.com/s1.png', 'https://cdn.example.com/s2.png'],
    platform_meta: {
      visibility: 'PUBLIC',
      post_as_images_carousel: true,
      carousel_title: 'Q4 Growth Playbook',
      first_comment: 'Download PDF link in comments.',
    },
  });
  assert.equal(res.ok, true);
  assert.equal(res.provider_post_id, 'urn:li:share:777888');
  assert.equal(res.receipt.media_kind, 'document');
  assert.equal(res.receipt.first_comment_id, 'cmt_li_1');
  assert.equal(calls[0].headers['LinkedIn-Version'], '202411');
  assert.equal(calls[0].headers['X-Restli-Protocol-Version'], '2.0.0');
  // Verify generated PDF starts with %PDF-1.4
  assert.ok(Buffer.isBuffer(calls[1].body) && calls[1].body.toString('utf8').startsWith('%PDF-1.4'));
  const postPayload = JSON.parse(calls[2].body);
  assert.equal(postPayload.author, 'urn:li:person:abcPerson123');
  assert.equal(postPayload.content.media.id, 'urn:li:document:doc_1');
  assert.equal(postPayload.content.media.title, 'Q4 Growth Playbook');

  // Native Poll
  calls.length = 0;
  const pollRes = await linkedinPersonal.publish(ctx, {
    text: 'Which feature next?',
    platform_meta: {
      visibility: 'CONNECTIONS',
      poll: { question: 'Top priority?', options: ['Analytics', 'Webhooks', 'CLI'], duration: 'THREE_DAYS' },
    },
  });
  assert.equal(pollRes.ok, true);
  assert.equal(pollRes.receipt.media_kind, 'poll');
  const pollBody = JSON.parse(calls[0].body);
  assert.equal(pollBody.visibility, 'CONNECTIONS');
  assert.equal(pollBody.content.poll.settings.duration, 'THREE_DAYS');

  // SSRF protection against malicious uploadUrl returned by upstream
  const evilFetch = async () => makeJsonResponse({
    value: { uploadUrl: 'http://169.254.169.254/latest/meta-data/', document: 'urn:li:document:evil' },
  });
  const evilRes = await linkedinPersonal.publish(
    { accessToken: 'li_tok', accountId: 'abcPerson123', fetchImpl: evilFetch },
    { text: 'Test', media: ['https://cdn.example.com/1.png', 'https://cdn.example.com/2.png'], platform_meta: { post_as_images_carousel: true } }
  );
  assert.equal(evilRes.ok, false);
  assert.equal(evilRes.code, 'ssrf_blocked');

  // Mentions + Analytics
  const mentions = await linkedinPersonal.searchMentions(ctx, 'omnisocial');
  assert.equal(mentions.ok, true);
  assert.equal(mentions.items[0].urn, 'urn:li:organization:1001');

  const an = await linkedinPersonal.fetchPostAnalytics(ctx, 'urn:li:share:777888');
  assert.equal(an.ok, true);
  assert.equal(an.metrics.impressions, 1800);
  assert.equal(an.metrics.likes, 90);
});

// ============================================================================
// 6. LinkedIn Organization Page (PZ-003)
// ============================================================================

test('linkedin-page: enforces org URN, fetchOrganizations multiAdd, publishes post & org analytics', async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, method: init.method, body: init.body });
    if (url.includes('/rest/organizationAcls')) {
      return makeJsonResponse({
        elements: [
          { organization: 'urn:li:organization:5501', role: 'ADMINISTRATOR', 'organization~': { id: 5501, localizedName: 'Acme Corp', vanityName: 'acme-corp' } },
          { organization: 'urn:li:organization:5502', role: 'ADMINISTRATOR', 'organization~': { id: 5502, localizedName: 'Acme Labs', vanityName: 'acme-labs' } },
        ],
      });
    }
    if (url.includes('/rest/posts')) {
      return makeJsonResponse({}, { status: 201, headers: { 'x-restli-id': 'urn:li:share:9911' } });
    }
    if (url.includes('/rest/organizationalEntityShareStatistics')) {
      return makeJsonResponse({
        elements: [{
          timeRange: { start: Date.UTC(2026, 11, 16) },
          totalShareStatistics: {
            impressionCount: 10000,
            uniqueImpressionsCount: 7500,
            likeCount: 300,
            commentCount: 40,
            shareCount: 60,
            clickCount: 200,
            engagement: 0.06,
          },
        }],
      });
    }
    if (url.includes('/rest/networkSizes/')) {
      return makeJsonResponse({ firstDegreeSize: 15400 });
    }
    return makeJsonResponse({});
  };

  const ctx = { accessToken: 'li_org_tok', orgId: '5501', fetchImpl };

  // fetchOrganizations multiAdd tool
  const orgsRes = await linkedinPage.triggerTool(ctx, 'fetchOrganizations');
  assert.equal(orgsRes.ok, true);
  assert.equal(orgsRes.items.length, 2);
  assert.equal(orgsRes.items[0].urn, 'urn:li:organization:5501');

  // Publish as org
  const pubRes = await linkedinPage.publish(ctx, { text: 'Company milestone!' });
  assert.equal(pubRes.ok, true);
  assert.equal(pubRes.provider_post_id, 'urn:li:share:9911');
  const sentBody = JSON.parse(calls.find((c) => c.url.includes('/rest/posts')).body);
  assert.equal(sentBody.author, 'urn:li:organization:5501');

  // Reject non-numeric orgId
  const badOrg = await linkedinPage.publish({ accessToken: 'tok', orgId: 'not-numeric', fetchImpl }, { text: 'Hi' });
  assert.equal(badOrg.ok, false);
  assert.equal(badOrg.code, 'invalid_config');

  // Org account & post analytics
  const acctAn = await linkedinPage.fetchAccountAnalytics(ctx, 30);
  assert.equal(acctAn.ok, true);
  assert.equal(acctAn.metrics.followers, 15400);
  assert.equal(acctAn.metrics.impressions, 10000);
  assert.equal(acctAn.metrics.clicks, 200);

  const postAn = await linkedinPage.fetchPostAnalytics(ctx, 'urn:li:share:9911');
  assert.equal(postAn.ok, true);
  assert.equal(postAn.metrics.engagementRate, 6);
});

// ============================================================================
// 7. YouTube Data API v3 & Analytics v2 (PZ-008)
// ============================================================================

test('youtube: enforces title/description/500c quoted-space tag rules, resumable Shorts upload + custom thumbnail & analytics', async () => {
  // Missing title or forbidden chars
  assert.equal(youtube.validatePost({ text: 'desc', media: 'https://cdn.example.com/v.mp4' }).ok, false);
  assert.equal(youtube.validatePost({ text: 'desc', media: 'https://cdn.example.com/v.mp4', platform_meta: { title: 'Bad <script>' } }).ok, false);
  assert.equal(youtube.validatePost({ text: 'x'.repeat(5001), media: 'https://cdn.example.com/v.mp4', platform_meta: { title: 'Ok' } }).code, 'caption_too_long');

  // Exact YouTube 500-char quoted-space tag check:
  // 25 tags of "word word word1234" (18 chars -> quoted 20 chars + comma = 21*25 - 1 = 524 > 500!)
  const heavyTags = Array.from({ length: 25 }, (_, i) => `multi word tag${String(i).padStart(4, '0')}`);
  assert.ok(youtube.computeYouTubeTagsLength(heavyTags) > 500);
  assert.equal(youtube.validatePost({
    text: 'desc',
    media: 'https://cdn.example.com/v.mp4',
    platform_meta: { title: 'Valid title', tags: heavyTags },
  }).ok, false);

  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, method: init.method, headers: init.headers, body: init.body });
    if (url === 'https://cdn.example.com/short.mp4') {
      return makeBinaryResponse(Buffer.from('FAKE_MP4_DATA'), { contentType: 'video/mp4' });
    }
    if (url === 'https://cdn.example.com/thumb.jpg') {
      return makeBinaryResponse(Buffer.from('FAKE_JPG_DATA'), { contentType: 'image/jpeg' });
    }
    if (url.includes('/upload/youtube/v3/videos?uploadType=resumable')) {
      return makeJsonResponse({}, {
        status: 200,
        headers: { location: 'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=sess_42' },
      });
    }
    if (url.includes('upload_id=sess_42')) {
      return makeJsonResponse({ id: 'dQw4w9WgXcQ' });
    }
    if (url.includes('/upload/youtube/v3/thumbnails/set')) {
      return makeJsonResponse({ items: [{ default: { url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/default.jpg' } }] });
    }
    if (url.includes('youtubeanalytics.googleapis.com/v2/reports')) {
      return makeJsonResponse({
        columnHeaders: [{ name: 'day' }, { name: 'views' }, { name: 'estimatedMinutesWatched' }, { name: 'likes' }, { name: 'comments' }, { name: 'shares' }],
        rows: [
          ['2026-12-16', 1200, 450, 90, 12, 8],
          ['2026-12-17', 1800, 650, 110, 18, 12],
        ],
      });
    }
    if (url.includes('/youtube/v3/channels')) {
      return makeJsonResponse({
        items: [{ id: 'UC_123', snippet: { title: 'Omni Channel', customUrl: '@omni' }, statistics: { subscriberCount: '24500' } }],
      });
    }
    if (url.includes('/youtube/v3/videos?part=statistics')) {
      return makeJsonResponse({ items: [{ id: 'dQw4w9WgXcQ', statistics: { viewCount: '50000', likeCount: '2500', commentCount: '300' } }] });
    }
    return makeJsonResponse({});
  };

  const ctx = { accessToken: 'yt_oauth_tok', fetchImpl };
  const pubRes = await youtube.publish(ctx, {
    text: 'Quick 30s demo!',
    media: 'https://cdn.example.com/short.mp4',
    platform_meta: {
      title: '30s Product Demo',
      privacyStatus: 'public',
      tags: ['demo', 'product launch'],
      categoryId: '28',
      selfDeclaredMadeForKids: 'no',
      made_with_ai: true,
      is_short: true,
      thumbnail: 'https://cdn.example.com/thumb.jpg',
    },
  });
  assert.equal(pubRes.ok, true);
  assert.equal(pubRes.provider_post_id, 'dQw4w9WgXcQ');
  assert.equal(pubRes.provider_post_url, 'https://www.youtube.com/shorts/dQw4w9WgXcQ');
  assert.equal(pubRes.receipt.thumbnail_uploaded, true);
  const initMeta = JSON.parse(calls.find((c) => c.url.includes('uploadType=resumable')).body);
  assert.equal(initMeta.snippet.categoryId, '28');
  assert.match(initMeta.snippet.description, /#Shorts/);
  assert.equal(initMeta.status.privacyStatus, 'public');
  assert.equal(initMeta.status.selfDeclaredMadeForKids, false);
  assert.equal(initMeta.status.containsSyntheticMedia, true);

  // SSRF check: blocks non-Google resumable upload Location header
  const evilRes = await youtube.publish({
    accessToken: 'yt_oauth_tok',
    fetchImpl: async () => makeJsonResponse({}, { status: 200, headers: { location: 'https://evil.example.com/steal-token' } }),
  }, { text: 'ok', videoBuffer: Buffer.from('mp4'), platform_meta: { title: 'Test' } });
  assert.equal(evilRes.ok, false);
  assert.equal(evilRes.code, 'ssrf_blocked');

  // Tools + Analytics
  const chRes = await youtube.triggerTool(ctx, 'fetchChannels');
  assert.equal(chRes.ok, true);
  assert.equal(chRes.items[0].subscribers, 24500);

  const acctAn = await youtube.fetchAccountAnalytics(ctx, 30);
  assert.equal(acctAn.ok, true);
  assert.equal(acctAn.metrics.views, 3000);
  assert.equal(acctAn.metrics.watchTimeMinutes, 1100);
  assert.equal(acctAn.metrics.followers, 24500);

  const vidAn = await youtube.fetchPostAnalytics(ctx, 'dQw4w9WgXcQ');
  assert.equal(vidAn.ok, true);
  assert.equal(vidAn.metrics.views, 50000);
  assert.equal(vidAn.metrics.likes, 2500);
});

// ============================================================================
// 8. TikTok Content Posting API (PZ-009)
// ============================================================================

test('tiktok: validates 2200c + branded/privacy rules, publishes Direct/Inbox/Photo, polls status & fetchMissingReleases', async () => {
  assert.equal(tiktok.validatePost({ text: 'a'.repeat(2201), media: 'https://cdn.example.com/v.mp4' }).code, 'caption_too_long');
  assert.equal(tiktok.validatePost({
    text: 'Paid promo',
    media: 'https://cdn.example.com/v.mp4',
    platform_meta: { brand_content_toggle: true, privacy_level: 'SELF_ONLY' },
  }).ok, false);
  // Inverted Postiz aliases (duet: false -> disable_duet: true)
  const vOk = tiktok.validatePost({
    text: 'Hi TikTok',
    media: 'https://cdn.example.com/v.mp4',
    platform_meta: { privacy_level: 'PUBLIC_TO_EVERYONE', duet: false, stitch: false, comment: true },
  });
  assert.equal(vOk.ok, true);
  assert.equal(vOk.normalized.meta.disable_duet, true);
  assert.equal(vOk.normalized.meta.disable_stitch, true);
  assert.equal(vOk.normalized.meta.disable_comment, false);

  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, body: init.body ? JSON.parse(init.body) : null });
    if (url.includes('/post/publish/video/init/')) return makeJsonResponse({ data: { publish_id: 'tt_pub_1' }, error: { code: 'ok' } });
    if (url.includes('/post/publish/inbox/video/init/')) return makeJsonResponse({ data: { publish_id: 'tt_inbox_2' }, error: { code: 'ok' } });
    if (url.includes('/post/publish/content/init/')) return makeJsonResponse({ data: { publish_id: 'tt_photo_3' }, error: { code: 'ok' } });
    if (url.includes('/post/publish/status/fetch/')) {
      const b = JSON.parse(init.body);
      if (b.publish_id === 'tt_pub_1') {
        return makeJsonResponse({ data: { status: 'PUBLISH_COMPLETE', publicaly_available_post_id: ['7444111222'] }, error: { code: 'ok' } });
      }
      return makeJsonResponse({ data: { status: 'PROCESSING_UPLOAD' }, error: { code: 'ok' } });
    }
    if (url.includes('/video/list/')) {
      return makeJsonResponse({
        data: { videos: [{ id: '7444999888', title: 'Inbox Uploaded Clip', share_url: 'https://www.tiktok.com/@u/video/7444999888', create_time: 1734400000 }] },
        error: { code: 'ok' },
      });
    }
    if (url.includes('/user/info/')) {
      return makeJsonResponse({ data: { user: { follower_count: 18900, likes_count: 140000 } }, error: { code: 'ok' } });
    }
    if (url.includes('/video/query/')) {
      return makeJsonResponse({ data: { videos: [{ id: '7444111222', view_count: 25000, like_count: 1500, comment_count: 80, share_count: 120 }] }, error: { code: 'ok' } });
    }
    return makeJsonResponse({ data: {}, error: { code: 'ok' } });
  };

  const ctx = { accessToken: 'tt_creator_tok', fetchImpl };

  // Direct video post -> pending
  const directRes = await tiktok.publish(ctx, {
    text: 'Check this out!',
    media: 'https://cdn.example.com/v.mp4',
    platform_meta: { privacy_level: 'PUBLIC_TO_EVERYONE', disable_duet: true, video_made_with_ai: true },
  });
  assert.equal(directRes.ok, true);
  assert.equal(directRes.state, 'pending');
  assert.equal(directRes.pending_id, 'tt_pub_1');
  assert.equal(calls[0].body.post_info.is_aigc, true);

  // Inbox draft upload -> release_id: 'missing'
  const inboxRes = await tiktok.publish(ctx, {
    text: 'Draft clip',
    media: 'https://cdn.example.com/v.mp4',
    platform_meta: { content_posting_method: 'UPLOAD' },
  });
  assert.equal(inboxRes.ok, true);
  assert.equal(inboxRes.release_id, 'missing');
  assert.equal(inboxRes.needs_reconciliation, true);

  // Photo mode
  const photoRes = await tiktok.publish(ctx, {
    text: 'Photo dump',
    media: ['https://cdn.example.com/p1.jpg', 'https://cdn.example.com/p2.jpg'],
    platform_meta: { title: 'Weekend Vibes', privacy_level: 'PUBLIC_TO_EVERYONE', auto_add_music: 'yes' },
  });
  assert.equal(photoRes.ok, true);
  assert.equal(photoRes.pending_id, 'tt_photo_3');

  // checkPostStatus -> PUBLISH_COMPLETE & PROCESSING_UPLOAD
  const donePoll = await tiktok.checkPostStatus(ctx, 'tt_pub_1');
  assert.equal(donePoll.ok, true);
  assert.equal(donePoll.state, 'published');
  assert.equal(donePoll.provider_post_id, '7444111222');

  const waitPoll = await tiktok.checkPostStatus(ctx, 'tt_inbox_2');
  assert.equal(waitPoll.ok, true);
  assert.equal(waitPoll.state, 'pending');

  // fetchMissingReleases + analytics
  const missing = await tiktok.fetchMissingReleases(ctx, {});
  assert.equal(missing.ok, true);
  assert.equal(missing.items[0].id, '7444999888');

  const acctAn = await tiktok.fetchAccountAnalytics(ctx, 30);
  assert.equal(acctAn.ok, true);
  assert.equal(acctAn.metrics.followers, 18900);

  const postAn = await tiktok.fetchPostAnalytics(ctx, '7444111222');
  assert.equal(postAn.ok, true);
  assert.equal(postAn.metrics.views, 25000);
  assert.equal(postAn.metrics.likes, 1500);
});

// ============================================================================
// 9. TikTok Business API (PZ-010)
// ============================================================================

test('tiktok-business: enforces 2200 video vs 4000 photo caps, 35-photo carousel, musicSearch, locationSearch & analytics', async () => {
  // 3,000-char caption fails on video (2200c) but passes on photo (4000c)!
  const cap3000 = 'a'.repeat(3000);
  assert.equal(tiktokBusiness.validatePost({ text: cap3000, media: 'https://cdn.example.com/v.mp4' }).code, 'caption_too_long');
  assert.equal(tiktokBusiness.validatePost({ text: cap3000, media: 'https://cdn.example.com/p.jpg' }).ok, true);
  assert.equal(tiktokBusiness.validatePost({ text: 'a'.repeat(4001), media: 'https://cdn.example.com/p.jpg' }).code, 'caption_too_long');

  // 35-photo carousel passes; 36 fails
  const photos35 = Array.from({ length: 35 }, (_, i) => `https://cdn.example.com/s${i}.jpg`);
  assert.equal(tiktokBusiness.validatePost({ text: '35 slides!', media: photos35 }).ok, true);
  assert.equal(tiktokBusiness.validatePost({ text: '36 slides!', media: [...photos35, 'https://cdn.example.com/36.jpg'] }).ok, false);

  // Music volume mix validation
  assert.equal(tiktokBusiness.validatePost({
    text: 'Bad volume',
    media: 'https://cdn.example.com/v.mp4',
    platform_meta: { music: { id: 'm1', audio_volume: 120 } },
  }).ok, false);

  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, headers: init.headers, body: init.body ? JSON.parse(init.body) : null });
    if (url.includes('/business/photo/publish/')) return makeJsonResponse({ code: 0, data: { share_id: 'biz_share_1' } });
    if (url.includes('/business/publish/status/')) return makeJsonResponse({ code: 0, data: { status: 'PUBLISH_COMPLETE', post_ids: ['7999000111'] } });
    if (url.includes('/business/music/search/')) return makeJsonResponse({ code: 0, data: { list: [{ music_id: 'mus_88', title: 'Commercial Pop', author: 'Studio X', duration: 30 }] } });
    if (url.includes('/business/location/search/')) return makeJsonResponse({ code: 0, data: { list: [{ poi_id: 'poi_42', name: 'Times Square', address: 'New York, NY' }] } });
    if (url.includes('/business/video/list/')) {
      return makeJsonResponse({
        code: 0,
        data: { videos: [{ item_id: '7999000111', caption: 'Live biz video', video_views: 42000, reach: 35000, likes: 3100, comments: 200, shares: 400 }] },
      });
    }
    if (url.includes('/business/get/')) {
      return makeJsonResponse({
        code: 0,
        data: { followers_count: 55000, metrics: [{ date: '2026-12-17', video_views: 15000, profile_views: 900, likes: 1200, comments: 100, shares: 200 }] },
      });
    }
    return makeJsonResponse({ code: 0, data: {} });
  };

  const ctx = { accessToken: 'tt_biz_tok_secret', businessId: 'biz_acct_7', fetchImpl };
  const pubRes = await tiktokBusiness.publish(ctx, {
    text: 'Lookbook carousel!',
    media: photos35,
    platform_meta: {
      title: 'Spring Drop',
      music: { id: 'mus_88', title: 'Commercial Pop', audio_volume: 85, video_volume: 15 },
      location: { id: 'poi_42', name: 'Times Square' },
    },
  });
  assert.equal(pubRes.ok, true);
  assert.equal(pubRes.state, 'pending');
  assert.equal(pubRes.pending_id, 'biz_share_1');
  assert.equal(calls[0].headers['Access-Token'], 'tt_biz_tok_secret');
  assert.equal(calls[0].body.photo_images.length, 35);
  assert.equal(calls[0].body.post_info.music_id, 'mus_88');
  assert.equal(calls[0].body.post_info.audio_volume, 85);
  assert.equal(calls[0].body.post_info.poi_id, 'poi_42');

  const poll = await tiktokBusiness.checkPostStatus(ctx, 'biz_share_1');
  assert.equal(poll.ok, true);
  assert.equal(poll.state, 'published');
  assert.equal(poll.provider_post_id, '7999000111');

  const mus = await tiktokBusiness.triggerTool(ctx, 'musicSearch', { query: 'pop' });
  assert.equal(mus.ok, true);
  assert.equal(mus.items[0].id, 'mus_88');

  const loc = await tiktokBusiness.triggerTool(ctx, 'locationSearch', { query: 'Times Square' });
  assert.equal(loc.ok, true);
  assert.equal(loc.items[0].id, 'poi_42');

  const miss = await tiktokBusiness.fetchMissingReleases(ctx, {});
  assert.equal(miss.ok, true);
  assert.equal(miss.items[0].id, '7999000111');

  const acctAn = await tiktokBusiness.fetchAccountAnalytics(ctx, 30);
  assert.equal(acctAn.ok, true);
  assert.equal(acctAn.metrics.followers, 55000);
  assert.equal(acctAn.metrics.views, 15000);

  const postAn = await tiktokBusiness.fetchPostAnalytics(ctx, '7999000111');
  assert.equal(postAn.ok, true);
  assert.equal(postAn.metrics.reach, 35000);
});

// ============================================================================
// 10. Pinterest API v5 (PZ-011)
// ============================================================================

test('pinterest: validates board_id/dominant_color/video+cover, publishes Pin, getBoards & analytics', async () => {
  assert.equal(pinterest.validatePost({ text: 'No board', media: 'https://cdn.example.com/p.jpg' }).ok, false);
  assert.equal(pinterest.validatePost({ text: 'x'.repeat(501), media: 'https://cdn.example.com/p.jpg', platform_meta: { board_id: 'b1' } }).code, 'caption_too_long');
  assert.equal(pinterest.validatePost({ text: 'Bad hex', media: 'https://cdn.example.com/p.jpg', platform_meta: { board_id: 'b1', dominant_color: 'red' } }).ok, false);
  // Video Pin requires mandatory cover image as 2nd media
  assert.equal(pinterest.validatePost({ text: 'Video only', media: 'https://cdn.example.com/v.mp4', platform_meta: { board_id: 'b1' } }).ok, false);
  assert.equal(pinterest.validatePost({ text: 'Video + cover', media: ['https://cdn.example.com/v.mp4', 'https://cdn.example.com/cover.jpg'], platform_meta: { board_id: 'b1' } }).ok, true);

  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
    if (url.endsWith('/v5/pins')) return makeJsonResponse({ id: 'pin_88123' }, { status: 201 });
    if (url.includes('/v5/boards')) {
      return makeJsonResponse({ items: [{ id: 'b1', name: 'Design Inspiration', privacy: 'PUBLIC', pin_count: 42 }], bookmark: 'next_bm' });
    }
    if (url.includes('/v5/user_account/analytics')) {
      return makeJsonResponse({
        all: {
          summary_metrics: { IMPRESSION: 9000, ENGAGEMENT: 450, SAVE: 180, PIN_CLICK: 200, OUTBOUND_CLICK: 70 },
          daily_metrics: [{ date: '2026-12-17', metrics: { IMPRESSION: 9000 } }],
        },
      });
    }
    if (url.endsWith('/v5/user_account')) return makeJsonResponse({ follower_count: 3400 });
    if (url.includes('/v5/pins/pin_88123/analytics')) {
      return makeJsonResponse({ all: { summary_metrics: { IMPRESSION: 1200, SAVE: 60, PIN_CLICK: 30, OUTBOUND_CLICK: 15 } } });
    }
    return makeJsonResponse({});
  };

  const ctx = { accessToken: 'pin_v5_tok', fetchImpl };
  const pubRes = await pinterest.publish(ctx, {
    text: 'Minimal desk setup ideas',
    media: 'https://cdn.example.com/desk.jpg',
    platform_meta: {
      board_id: 'b1',
      title: 'Minimal Desk Setup',
      link: 'https://example.com/desk-guide',
      alt_text: 'Clean white desk with monitor and plant',
      dominant_color: '#6938dc',
    },
  });
  assert.equal(pubRes.ok, true);
  assert.equal(pubRes.provider_post_id, 'pin_88123');
  assert.equal(pubRes.provider_post_url, 'https://www.pinterest.com/pin/pin_88123/');
  assert.equal(calls[0].body.dominant_color, '#6938DC');
  assert.equal(calls[0].body.media_source.source_type, 'image_url');

  const boardsRes = await pinterest.triggerTool(ctx, 'getBoards');
  assert.equal(boardsRes.ok, true);
  assert.equal(boardsRes.items[0].id, 'b1');
  assert.equal(boardsRes.bookmark, 'next_bm');

  const acctAn = await pinterest.fetchAccountAnalytics(ctx, 30);
  assert.equal(acctAn.ok, true);
  assert.equal(acctAn.metrics.followers, 3400);
  assert.equal(acctAn.metrics.saves, 180);
  assert.equal(acctAn.metrics.clicks, 270);

  const pinAn = await pinterest.fetchPostAnalytics(ctx, 'pin_88123');
  assert.equal(pinAn.ok, true);
  assert.equal(pinAn.metrics.impressions, 1200);
  assert.equal(pinAn.metrics.saves, 60);
});

// ============================================================================
// 11. Reddit OAuth API (PZ-012)
// ============================================================================

test('reddit: validates flair_id/multi-subreddit/kinds, publishes multi-subreddit + comments, searchSubreddits/getFlairs & analytics', async () => {
  // Flair required enforcement
  assert.equal(reddit.validatePost({
    text: 'Hello',
    platform_meta: { subreddit: 'r/javascript', title: 'New Release', kind: 'self', is_flair_required: true },
  }).ok, false);
  // Path traversal subreddit rejected
  assert.equal(reddit.validatePost({
    text: 'Hello',
    platform_meta: { subreddit: '../admin', title: 'Bad', kind: 'self' },
  }).ok, false);
  // Link kind requires URL
  assert.equal(reddit.validatePost({
    text: '',
    platform_meta: { subreddit: 'webdev', title: 'Cool site', kind: 'link' },
  }).ok, false);

  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, method: init.method, headers: init.headers, body: init.body });
    if (url.includes('/api/submit')) {
      const form = new URLSearchParams(init.body);
      const sr = form.get('sr');
      if (sr === 'strictsub') {
        // Reddit HTTP 200 with json.errors!
        return makeJsonResponse({ json: { errors: [['BAD_FLAIR', 'Your post must contain post flair.', 'flair']] } }, { status: 200 });
      }
      return makeJsonResponse({
        json: {
          errors: [],
          data: { id: `abc_${sr}`, name: `t3_abc_${sr}`, url: `https://www.reddit.com/r/${sr}/comments/abc_${sr}/` },
        },
      });
    }
    if (url.includes('/api/comment')) {
      return makeJsonResponse({ json: { errors: [], data: { things: [{ data: { name: 't1_cmt99' } }] } } });
    }
    if (url.includes('/subreddits/search.json')) {
      return makeJsonResponse({
        data: {
          children: [{ data: { display_name: 'javascript', title: 'JavaScript', subscribers: 2400000, over18: false, link_flair_enabled: true, is_flair_required: true } }],
        },
      });
    }
    if (url.includes('/r/javascript/api/link_flair_v2.json')) {
      return makeJsonResponse([{ id: 'fl_showoff', text: 'Showoff Saturday', background_color: '#6938dc', text_color: 'light', mod_only: false }]);
    }
    if (url.includes('/api/info.json')) {
      return makeJsonResponse({
        data: { children: [{ data: { score: 420, ups: 450, num_comments: 65, upvote_ratio: 0.94, num_crossposts: 4 } }] },
      });
    }
    return makeJsonResponse({});
  };

  const ctx = { accessToken: 'reddit_oauth_tok', fetchImpl };

  // Multi-subreddit publish (2 succeed, 1 fails via HTTP-200 json.errors)
  const pubRes = await reddit.publish(ctx, {
    text: 'Built a pure-Node scheduler!',
    platform_meta: {
      subreddits: [
        { subreddit: 'r/javascript', title: 'Showoff: Pure-Node Scheduler', kind: 'self', flair_id: 'fl_showoff', nsfw: false, spoiler: true },
        { subreddit: 'node', title: 'Link to Repo', kind: 'link', url: 'https://github.com/example/repo' },
        { subreddit: 'strictsub', title: 'Missing flair', kind: 'self' },
      ],
    },
  });
  assert.equal(pubRes.ok, true);
  assert.equal(pubRes.provider_post_id, 't3_abc_javascript');
  assert.equal(pubRes.receipt.succeeded_count, 2);
  assert.equal(pubRes.receipt.failed_count, 1);
  assert.match(calls[0].headers['User-Agent'], /OmniSocial/);
  const firstForm = new URLSearchParams(calls[0].body);
  assert.equal(firstForm.get('flair_id'), 'fl_showoff');
  assert.equal(firstForm.get('spoiler'), 'true');
  assert.equal(firstForm.get('nsfw'), 'false');

  // Comment
  const cmt = await reddit.postComment(ctx, 'abc_javascript', 'Source code & benchmarks inside!');
  assert.equal(cmt.ok, true);
  assert.equal(cmt.provider_post_id, 't1_cmt99');

  // Tools: searchSubreddits + getFlairs (+ path traversal rejection)
  const subs = await reddit.triggerTool(ctx, 'searchSubreddits', { query: 'javascript' });
  assert.equal(subs.ok, true);
  assert.equal(subs.items[0].name, 'javascript');
  assert.equal(subs.items[0].isFlairRequired, true);

  const flairs = await reddit.triggerTool(ctx, 'getFlairs', { subreddit: '/r/javascript' });
  assert.equal(flairs.ok, true);
  assert.equal(flairs.items[0].id, 'fl_showoff');

  const badFlair = await reddit.triggerTool(ctx, 'getFlairs', { subreddit: '../../etc/passwd' });
  assert.equal(badFlair.ok, false);

  // Post analytics (honest nulls for unsupported impressions/reach)
  const an = await reddit.fetchPostAnalytics(ctx, 'abc_javascript');
  assert.equal(an.ok, true);
  assert.equal(an.metrics.score, 420);
  assert.equal(an.metrics.comments, 65);
  assert.equal(an.metrics.upvoteRatio, 0.94);
  assert.equal(an.metrics.impressions, null);
  assert.equal(an.metrics.reach, null);
});

// ============================================================================
// 12. Additional Edge Cases: Missing Token, Video/Story/Carousel Modes & onBeforeSend
// ============================================================================

test('all 11 adapters return invalid_config when accessToken is missing and fire onBeforeSend before publishing', async () => {
  const validPosts = {
    instagram: { text: 'Story', media: 'https://cdn.example.com/s.jpg', platform_meta: { post_type: 'story' } },
    'instagram-standalone': { text: 'Story', media: 'https://cdn.example.com/s.jpg', platform_meta: { post_type: 'story' } },
    facebook_page: { text: 'Multi photo', media: ['https://cdn.example.com/1.jpg', 'https://cdn.example.com/2.jpg'] },
    threads: { text: 'Carousel', media: ['https://cdn.example.com/1.jpg', 'https://cdn.example.com/2.jpg'] },
    linkedin_profile: { text: 'Article', platform_meta: { article_url: 'https://example.com/post', article_title: 'Guide' } },
    linkedin_page: { text: 'Video post', media: 'https://cdn.example.com/demo.mp4' },
    youtube: { text: 'Long form', videoBuffer: Buffer.from('mp4'), platform_meta: { title: 'Deep Dive' } },
    tiktok: { text: 'Clip', media: 'https://cdn.example.com/clip.mp4' },
    'tiktok-business': { text: 'Clip', media: 'https://cdn.example.com/clip.mp4' },
    pinterest: { text: 'Video pin', media: ['https://cdn.example.com/v.mp4', 'https://cdn.example.com/cover.jpg'], platform_meta: { board_id: 'b_99' } },
    reddit: { text: 'Image post', media: 'https://cdn.example.com/img.png', platform_meta: { subreddit: 'pics', title: 'Sunset', kind: 'image' } },
  };

  for (const { file, adapter } of ALL_ADAPTERS) {
    // Missing token -> invalid_config without calling fetch
    let called = false;
    const noTokRes = await adapter.publish(
      { accountId: '123456', businessId: '123456', fetchImpl: async () => { called = true; return makeJsonResponse({}); } },
      validPosts[adapter.id]
    );
    assert.equal(noTokRes.ok, false, `${file}: fails without accessToken`);
    assert.equal(noTokRes.code, 'invalid_config', `${file}: returns invalid_config without token`);
    assert.equal(called, false, `${file}: never calls fetch when accessToken is missing`);

    // onBeforeSend hook fires before outbound mutation
    let beforeSendCount = 0;
    const okFetch = async (url, init = {}) => {
      if (url.startsWith('https://cdn.example.com/')) return makeBinaryResponse(Buffer.from('BYTES'), { contentType: 'video/mp4' });
      if (url.includes('/rest/videos?action=initializeUpload')) {
        return makeJsonResponse({ value: { video: 'urn:li:video:v1', uploadToken: 'ut1', uploadInstructions: [{ uploadUrl: 'https://api.linkedin.com/up/1', firstByte: 0, lastByte: 4 }] } });
      }
      if (url.includes('/rest/videos?action=finalizeUpload')) return makeJsonResponse({});
      if (url.includes('api.linkedin.com/up/')) return makeJsonResponse({}, { status: 200, headers: { etag: '"e1"' } });
      if (url.includes('/rest/posts')) return makeJsonResponse({}, { status: 201, headers: { 'x-restli-id': 'urn:li:share:1' } });
      if (url.includes('uploadType=resumable')) return makeJsonResponse({}, { status: 200, headers: { location: 'https://www.googleapis.com/upload/youtube/v3/videos?upload_id=u1' } });
      if (url.includes('upload_id=u1')) return makeJsonResponse({ id: 'yt_long_1' });
      if (url.includes('/v5/media')) return makeJsonResponse({ media_id: 'pm_1', upload_url: 'https://upload.pinterest.com/v5/up' });
      if (url.includes('upload.pinterest.com')) return makeJsonResponse({}, { status: 204 });
      if (url.includes('/v5/pins')) return makeJsonResponse({ id: 'pin_v1' }, { status: 201 });
      if (url.includes('/api/submit')) return makeJsonResponse({ json: { errors: [], data: { id: 'r1', name: 't3_r1', url: 'https://www.reddit.com/r/pics/comments/r1/' } } });
      if (url.includes('open.tiktokapis.com')) return makeJsonResponse({ data: { publish_id: 'tt_1' }, error: { code: 'ok' } });
      if (url.includes('business-api.tiktok.com')) return makeJsonResponse({ code: 0, data: { share_id: 'ttb_1' } });
      if (url.includes('?fields=status')) return makeJsonResponse({ status: 'FINISHED', status_code: 'FINISHED' });
      return makeJsonResponse({ id: 'id_1' });
    };

    const res = await adapter.publish({
      accessToken: 'valid_tok_1234',
      accountId: '123456',
      businessId: '123456',
      fetchImpl: okFetch,
      onBeforeSend: () => { beforeSendCount += 1; },
    }, validPosts[adapter.id]);
    assert.equal(res.ok, true, `${file}: edge-case publish succeeded (${res.detail || res.error})`);
    assert.equal(beforeSendCount, 1, `${file}: onBeforeSend invoked once`);
  }
});
