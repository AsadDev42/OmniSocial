'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const xByo = require('../src/channels/adapters/x-byo');
const gbp = require('../src/channels/adapters/gbp');
const tumblr = require('../src/channels/adapters/tumblr');
const farcaster = require('../src/channels/adapters/farcaster');
const dribbble = require('../src/channels/adapters/dribbble');
const twitch = require('../src/channels/adapters/twitch');
const kick = require('../src/channels/adapters/kick');
const whop = require('../src/channels/adapters/whop');
const vk = require('../src/channels/adapters/vk');
const mewe = require('../src/channels/adapters/mewe');
const moltbook = require('../src/channels/adapters/moltbook');

const ALL_ADAPTERS = [
  xByo,
  gbp,
  tumblr,
  farcaster,
  dribbble,
  twitch,
  kick,
  whop,
  vk,
  mewe,
  moltbook,
];

function jsonRes(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function emptyRes(status = 204) {
  return new Response(null, { status });
}

function neverFetch() {
  throw new Error('fetchImpl must NOT be called in this scenario');
}

function makeFakePngBuffer(width, height) {
  // Minimal valid PNG signature + IHDR chunk (24+ bytes)
  const buf = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]).copy(buf, 0);
  buf.writeUInt32BE(13, 8);
  buf.write('IHDR', 12, 'ascii');
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

function makeFakeGifBuffer(width, height) {
  const buf = Buffer.alloc(14);
  buf.write('GIF89a', 0, 'ascii');
  buf.writeUInt16LE(width, 6);
  buf.writeUInt16LE(height, 8);
  return buf;
}

function makeFakeJpegBuffer(width, height) {
  // SOI + SOF0 segment
  const buf = Buffer.alloc(16);
  buf[0] = 0xFF;
  buf[1] = 0xD8;
  buf[2] = 0xFF;
  buf[3] = 0xC0; // SOF0
  buf.writeUInt16BE(11, 4); // length
  buf[6] = 8; // precision
  buf.writeUInt16BE(height, 7);
  buf.writeUInt16BE(width, 9);
  return buf;
}

// ============================================================================
// 0. Uniform ChannelAdapter Contract Verification (All 11 Adapters)
// ============================================================================

test('All 11 niche/creator/X-BYO adapters implement the uniform ChannelAdapter contract', () => {
  assert.equal(ALL_ADAPTERS.length, 11);
  const seenIds = new Set();
  for (const adapter of ALL_ADAPTERS) {
    assert.equal(typeof adapter.id, 'string');
    assert.ok(adapter.id.length > 0);
    assert.ok(!seenIds.has(adapter.id), `Duplicate adapter id: ${adapter.id}`);
    seenIds.add(adapter.id);

    assert.equal(typeof adapter.name, 'string');
    assert.equal(typeof adapter.label, 'string');
    assert.ok(adapter.tier === 2 || adapter.tier === 4, `${adapter.id} tier must be 2 or 4`);
    assert.equal(typeof adapter.authMode, 'string');
    assert.ok(['plain', 'standard', 'markdown', 'html'].includes(adapter.editorMode));
    assert.equal(typeof adapter.maxChars, 'number');
    assert.ok(adapter.maxChars > 0);
    assert.ok(Array.isArray(adapter.requiredScopes));
    assert.ok(adapter.oauthConfig && typeof adapter.oauthConfig === 'object');
    assert.ok(adapter.platformMetaSchema && adapter.platformMetaSchema.type === 'object');
    assert.equal(typeof adapter.validatePost, 'function');
    assert.equal(typeof adapter.publish, 'function');
  }
});

// ============================================================================
// 1. X / Twitter BYO OAuth2 PKCE (PZ-001)
// ============================================================================

test('x-byo: honestly defaults to manual copy-paste without calling fetch when no BYO token is configured', async () => {
  assert.equal(xByo.tier, 4);
  assert.equal(xByo.manualDefault, true);
  assert.equal(xByo.oauthConfig.pkce, true);

  const pub = await xByo.publish({ fetchImpl: neverFetch }, { text: 'Hello X world' });
  assert.equal(pub.ok, false);
  assert.equal(pub.state, 'copy_paste');
  assert.equal(pub.mode, 'manual_or_byo');
  assert.equal(pub.code, 'byo_key_required');
  assert.equal(pub.manualDefault, true);

  const an = await xByo.fetchPostAnalytics({ fetchImpl: neverFetch }, '123456789');
  assert.equal(an.ok, false);
  assert.equal(an.state, 'copy_paste');

  const mentions = await xByo.searchMentions({ fetchImpl: neverFetch }, '@openai');
  assert.equal(mentions.ok, false);
  assert.equal(mentions.state, 'copy_paste');
});

test('x-byo: validates 280c weighted standard, 25,000c Premium/Articles, polls, community URL, and draft-article thread guard', () => {
  // Standard 280c overflow
  const over280 = xByo.validatePost({ text: 'a'.repeat(281) });
  assert.equal(over280.ok, false);
  assert.match(over280.error, /280/);

  // Long URL counts as 23 chars under X weighted rules!
  const withLongUrl = xByo.validatePost({
    text: `${'a'.repeat(250)} https://example.com/${'segment/'.repeat(20)}`,
  });
  assert.equal(withLongUrl.ok, true);

  // Premium 25,000c allowed; 25,001c rejected
  const premiumOk = xByo.validatePost({ text: 'p'.repeat(5000) }, { isPremium: true });
  assert.equal(premiumOk.ok, true);
  const premiumTooLong = xByo.validatePost({ text: 'p'.repeat(25001) }, { isPremium: true });
  assert.equal(premiumTooLong.ok, false);

  // Article requires article_title and blocks threads on draft articles
  const articleNoTitle = xByo.validatePost({ text: '<p>Long form</p>', platform_meta: { post_type: 'article' } });
  assert.equal(articleNoTitle.ok, false);
  const draftArticleWithThread = xByo.validatePost({
    text: '<p>Draft article</p>',
    platform_meta: { post_type: 'article', article_title: 'Deep Dive', article_status: 'draft' },
    thread_items: ['Follow up reply'],
  });
  assert.equal(draftArticleWithThread.ok, false);
  assert.match(draftArticleWithThread.error, /draft articles/i);

  // Poll validation & mutual exclusion with media
  const badPoll = xByo.validatePost({
    text: 'Vote now',
    platform_meta: { poll: { options: ['OnlyOne'], duration_minutes: 60 } },
  });
  assert.equal(badPoll.ok, false);
  const pollWithMedia = xByo.validatePost({
    text: 'Vote now',
    media: 'https://cdn.example.com/img.png',
    platform_meta: { poll: { options: ['Yes', 'No'], duration_minutes: 60 } },
  });
  assert.equal(pollWithMedia.ok, false);

  // Community URL extraction
  const commOk = xByo.validatePost({
    text: 'Hello community',
    platform_meta: {
      community_id: 'https://x.com/i/communities/1493446837214187523',
      reply_settings: 'verified',
    },
  });
  assert.equal(commOk.ok, true);
  assert.equal(commOk.normalized.communityId, '1493446837214187523');
});

test('x-byo: publishes with media alt text, community_id, reply_settings, and thread replies', async () => {
  const calls = [];
  const token = 'x_byo_secret_token_abc12345';
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method, headers: init.headers, body: init.body ? JSON.parse(init.body) : null });
    if (url.endsWith('/2/media/upload')) return jsonRes({ data: { id: '777001' } });
    if (url.endsWith('/2/media/metadata')) return jsonRes({ data: { ok: true } });
    if (url.endsWith('/2/tweets')) {
      const idx = calls.filter((c) => c.url.endsWith('/2/tweets')).length;
      return jsonRes({ data: { id: `9000${idx}` } });
    }
    return jsonRes({ error: 'unexpected' }, 404);
  };

  const res = await xByo.publish(
    { accessToken: token, fetchImpl },
    {
      text: 'Root tweet',
      media: 'https://cdn.example.com/chart.png',
      platform_meta: {
        alt_text: 'Revenue chart Q4',
        community_id: '1493446837214187523',
        reply_settings: 'following',
      },
      thread_items: ['Thread reply 2'],
    }
  );

  assert.equal(res.ok, true);
  assert.equal(res.provider_post_id, '90001');
  assert.equal(res.receipt.thread_tweet_ids.length, 1);
  assert.equal(res.receipt.thread_tweet_ids[0], '90002');

  const metaCall = calls.find((c) => c.url.endsWith('/2/media/metadata'));
  assert.ok(metaCall);
  assert.deepEqual(metaCall.body, { id: '777001', metadata: { alt_text: { text: 'Revenue chart Q4' } } });

  const rootCall = calls.find((c) => c.url.endsWith('/2/tweets') && !c.body.reply);
  assert.equal(rootCall.body.community_id, '1493446837214187523');
  assert.equal(rootCall.body.reply_settings, 'following');
  assert.deepEqual(rootCall.body.media, { media_ids: ['777001'] });

  const replyCall = calls.find((c) => c.url.endsWith('/2/tweets') && c.body.reply);
  assert.equal(replyCall.body.reply.in_reply_to_tweet_id, '90001');
});

test('x-byo: supports repost, quote tweet, post analytics, account analytics, and @mentions lookup', async () => {
  const fetchImpl = async (url, init) => {
    if (url.includes('/2/users/42/retweets')) return jsonRes({ data: { retweeted: true } });
    if (url.endsWith('/2/tweets')) return jsonRes({ data: { id: '998877' } });
    if (url.includes('/2/tweets/90001')) {
      return jsonRes({
        data: {
          id: '90001',
          public_metrics: { like_count: 50, reply_count: 10, retweet_count: 20, quote_count: 5, bookmark_count: 15 },
          non_public_metrics: { impression_count: 2000, url_link_clicks: 44 },
        },
      });
    }
    if (url.includes('/2/users/by/username/omnisocial')) {
      return jsonRes({
        data: { id: '555', username: 'omnisocial', name: 'OmniSocial', verified: true },
      });
    }
    if (url.includes('/2/users/42?')) {
      return jsonRes({
        data: { id: '42', public_metrics: { followers_count: 1200, following_count: 100, tweet_count: 85, listed_count: 9 } },
      });
    }
    return jsonRes({ detail: `unhandled ${url} ${init.method}` }, 404);
  };

  const ctx = { accessToken: 'tok_x_1234567890', userId: '42', fetchImpl };
  const rt = await xByo.repost(ctx, '90001');
  assert.equal(rt.ok, true);
  assert.equal(rt.action, 'repost');

  const qt = await xByo.repost(ctx, '90001', { quoteText: 'Great breakdown!' });
  assert.equal(qt.ok, true);
  assert.equal(qt.action, 'quote');
  assert.equal(qt.provider_post_id, '998877');

  const pa = await xByo.fetchPostAnalytics(ctx, '90001');
  assert.equal(pa.ok, true);
  assert.equal(pa.metrics.impressions, 2000);
  assert.equal(pa.metrics.likes, 50);
  assert.equal(pa.metrics.clicks, 44);
  assert.equal(pa.metrics.engagementRate, 5); // (50+10+20+5+15)/2000 * 100 = 5%

  const aa = await xByo.fetchAccountAnalytics(ctx, 30);
  assert.equal(aa.ok, true);
  assert.equal(aa.metrics.followers, 1200);
  assert.equal(aa.metrics.impressions, null); // honest null

  const mn = await xByo.triggerTool(ctx, 'searchMentions', { query: '@omnisocial' });
  assert.equal(mn.ok, true);
  assert.equal(mn.mentions[0].handle, '@omnisocial');
});

// ============================================================================
// 2. Google Business Profile (PZ-013)
// ============================================================================

test('gbp: validates STANDARD/EVENT/OFFER DTOs, CTA URLs, 1,500c cap, and rejects videos', () => {
  assert.equal(gbp.validatePost({ text: 'x'.repeat(1501) }).ok, false);
  assert.equal(gbp.validatePost({ text: 'Promo', media: 'https://cdn.example.com/clip.mp4' }).ok, false);

  // EVENT requires title & valid start/end dates
  assert.equal(gbp.validatePost({
    text: 'Grand Opening',
    platform_meta: { topicType: 'EVENT', eventTitle: 'Launch', eventStartDate: '2026-06-10', eventEndDate: '2026-06-09' },
  }).ok, false);

  const eventOk = gbp.validatePost({
    text: 'Grand Opening',
    media: 'https://cdn.example.com/banner.jpg',
    platform_meta: {
      topicType: 'EVENT',
      eventTitle: 'Launch Night',
      eventStartDate: '2026-06-10',
      eventEndDate: '2026-06-11',
      eventStartTime: '18:00',
      eventEndTime: '21:30',
      callToActionType: 'BOOK',
      callToActionUrl: 'https://example.com/rsvp',
    },
  });
  assert.equal(eventOk.ok, true);
  assert.equal(eventOk.normalized.event.schedule.startDate.year, 2026);

  // CTA requiring URL rejects missing or private URL
  assert.equal(gbp.validatePost({
    text: 'Shop now',
    platform_meta: { callToActionType: 'SHOP' },
  }).ok, false);
  assert.equal(gbp.validatePost({
    text: 'Shop now',
    platform_meta: { callToActionType: 'SHOP', callToActionUrl: 'http://127.0.0.1/admin' },
  }).ok, false);
});

test('gbp: fetchLocations multiAdd, OFFER publish, and location + post analytics', async () => {
  let postedBody = null;
  const fetchImpl = async (url, init) => {
    if (url.includes('mybusinessaccountmanagement.googleapis.com/v1/accounts')) {
      return jsonRes({ accounts: [{ name: 'accounts/101', accountName: 'Acme Corp' }] });
    }
    if (url.includes('mybusinessbusinessinformation.googleapis.com/v1/accounts/101/locations')) {
      return jsonRes({
        locations: [
          { name: 'locations/202', title: 'Acme Downtown', storeCode: 'DT1', websiteUri: 'https://acme.example.com' },
          { name: 'locations/203', title: 'Acme Uptown', storeCode: 'UT2' },
        ],
      });
    }
    if (url.includes('/localPosts:reportInsights')) {
      return jsonRes({
        localPostMetrics: [{
          metricValues: [
            { metric: 'LOCAL_POST_VIEWS_SEARCH', totalValue: { value: '400' } },
            { metric: 'LOCAL_POST_ACTIONS_CALL_TO_ACTION', totalValue: { value: '20' } },
          ],
        }],
      });
    }
    if (url.includes('/localPosts')) {
      postedBody = JSON.parse(init.body);
      return jsonRes({
        name: 'accounts/101/locations/202/localPosts/9001',
        searchUrl: 'https://local.google.com/place?id=9001',
      });
    }
    if (url.includes('businessprofileperformance.googleapis.com')) {
      return jsonRes({
        multiDailyMetricTimeSeries: [{
          dailyMetricTimeSeries: [
            {
              dailyMetric: 'BUSINESS_IMPRESSIONS_MOBILE_SEARCH',
              timeSeries: { datedValues: [{ date: { year: 2026, month: 6, day: 1 }, value: '150' }] },
            },
            {
              dailyMetric: 'WEBSITE_CLICKS',
              timeSeries: { datedValues: [{ date: { year: 2026, month: 6, day: 1 }, value: '12' }] },
            },
          ],
        }],
      });
    }
    return jsonRes({ error: { message: 'not found' } }, 404);
  };

  const ctx = { accessToken: 'gbp_secret_tok_98765', locationName: 'accounts/101/locations/202', fetchImpl };
  const locs = await gbp.triggerTool(ctx, 'fetchLocations');
  assert.equal(locs.ok, true);
  assert.equal(locs.multiAdd, true);
  assert.equal(locs.locations.length, 2);
  assert.equal(locs.locations[0].locationName, 'accounts/101/locations/202');

  const pub = await gbp.publish(ctx, {
    text: 'Summer Sale 25% OFF!',
    platform_meta: {
      topicType: 'OFFER',
      offerCouponCode: 'SUMMER25',
      offerRedeemUrl: 'https://acme.example.com/sale',
      offerTerms: 'Valid online only',
      callToActionType: 'GET_OFFER',
      callToActionUrl: 'https://acme.example.com/sale',
    },
  });
  assert.equal(pub.ok, true);
  assert.equal(pub.provider_post_id, 'accounts/101/locations/202/localPosts/9001');
  assert.equal(postedBody.topicType, 'OFFER');
  assert.equal(postedBody.offer.couponCode, 'SUMMER25');

  const acctAn = await gbp.fetchAccountAnalytics(ctx, 7);
  assert.equal(acctAn.ok, true);
  assert.equal(acctAn.metrics.impressions, 150);
  assert.equal(acctAn.metrics.websiteClicks, 12);
  assert.equal(acctAn.metrics.callClicks, null); // honest null!

  const postAn = await gbp.fetchPostAnalytics(ctx, 'accounts/101/locations/202/localPosts/9001');
  assert.equal(postAn.ok, true);
  assert.equal(postAn.metrics.views, 400);
  assert.equal(postAn.metrics.clicks, 20);
  assert.equal(postAn.metrics.engagementRate, 5);
  assert.equal(postAn.metrics.likes, null);
});

// ============================================================================
// 3. Tumblr v2 NPF API (PZ-029)
// ============================================================================

test('tumblr: builds NPF blocks, validates state/tags/media limits, fetchBlogs multiAdd, and post analytics', async () => {
  // Reject mixed video + image
  const mixed = tumblr.validatePost({
    text: 'Mixed media',
    mediaUrls: ['https://cdn.example.com/a.jpg', 'https://cdn.example.com/v.mp4'],
  });
  assert.equal(mixed.ok, false);

  // Reject invalid state
  const badState = tumblr.validatePost({ text: 'Hello', platform_meta: { state: 'scheduled_bad' } });
  assert.equal(badState.ok, false);

  let sentPayload = null;
  const fetchImpl = async (url, init) => {
    if (url.endsWith('/v2/user/info')) {
      return jsonRes({
        response: {
          user: {
            blogs: [
              { uuid: 't:blog1', name: 'myblog', title: 'My Blog', url: 'https://myblog.tumblr.com', primary: true, followers: 320 },
              { uuid: 't:blog2', name: 'sideblog', title: 'Side Blog', url: 'https://sideblog.tumblr.com', primary: false },
            ],
          },
        },
      });
    }
    if (url.includes('/v2/blog/myblog.tumblr.com/posts/777888')) {
      return jsonRes({ response: { note_count: 88, like_count: 60, reblog_count: 25, reply_count: 3 } });
    }
    if (url.includes('/v2/blog/myblog.tumblr.com/posts')) {
      sentPayload = JSON.parse(init.body);
      return jsonRes({ response: { id_string: '777888' } }, 201);
    }
    return jsonRes({ meta: { msg: 'not found' } }, 404);
  };

  const ctx = { accessToken: 'tumblr_secret_tok_999', blogIdentifier: 'myblog.tumblr.com', fetchImpl };
  const blogs = await tumblr.triggerTool(ctx, 'fetchBlogs');
  assert.equal(blogs.ok, true);
  assert.equal(blogs.multiAdd, true);
  assert.equal(blogs.blogs.length, 2);

  const pub = await tumblr.publish(ctx, {
    text: 'First paragraph.\n\nSecond paragraph.',
    mediaUrls: ['https://cdn.example.com/art1.png', 'https://cdn.example.com/art2.jpg'],
    platform_meta: {
      title: 'Art Drop',
      tags: ['art', 'illustration'],
      state: 'queue',
      link: 'https://example.com/gallery',
      sourceUrl: 'https://example.com/origin',
      alt_texts: ['First artwork', 'Second artwork'],
    },
  });
  assert.equal(pub.ok, true);
  assert.equal(pub.provider_post_id, '777888');
  assert.equal(sentPayload.state, 'queue');
  assert.equal(sentPayload.tags, 'art,illustration');
  assert.equal(sentPayload.source_url, 'https://example.com/origin');
  assert.equal(sentPayload.content[0].subtype, 'heading1');
  assert.equal(sentPayload.content[1].type, 'image');
  assert.equal(sentPayload.content[1].alt_text, 'First artwork');
  assert.equal(sentPayload.content[sentPayload.content.length - 1].type, 'link');

  const an = await tumblr.fetchPostAnalytics(ctx, '777888');
  assert.equal(an.ok, true);
  assert.equal(an.metrics.notes, 88);
  assert.equal(an.metrics.likes, 60);
  assert.equal(an.metrics.reposts, 25);
  assert.equal(an.metrics.impressions, null);
});

// ============================================================================
// 4. Farcaster / Warpcast via Neynar $0 Managed Signer (PZ-017)
// ============================================================================

test('farcaster: validates 800c casts, embeds, rejects video, publishes threads, searchChannels, and cast analytics', async () => {
  assert.equal(farcaster.validatePost({ text: 'f'.repeat(801) }).ok, false);
  assert.equal(farcaster.validatePost({ text: 'Cast', media: 'https://cdn.example.com/v.mp4' }).ok, false);
  assert.equal(farcaster.validatePost({
    text: 'Too many embeds',
    platform_meta: { embeds: ['https://a.example.com/1.png', 'https://a.example.com/2.png', 'https://a.example.com/3.png'] },
  }).ok, false);

  const calls = [];
  const rootHash = '0x' + 'a'.repeat(40);
  const replyHash = '0x' + 'b'.repeat(40);
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method, headers: init.headers, body: init.body ? JSON.parse(init.body) : null });
    if (url.includes('/channel/search')) {
      return jsonRes({
        channels: [{ id: 'dev', name: 'Developers', description: 'Builders', follower_count: 15000 }],
      });
    }
    if (url.includes('/cast?identifier=')) {
      return jsonRes({
        cast: {
          hash: rootHash,
          reactions: { likes_count: 34, recasts_count: 7 },
          replies: { count: 4 },
        },
      });
    }
    if (url.endsWith('/cast')) {
      const body = JSON.parse(init.body);
      const h = body.parent ? replyHash : rootHash;
      return jsonRes({ cast: { hash: h, author: { username: 'alice' } } });
    }
    return jsonRes({ message: 'not found' }, 404);
  };

  const ctx = {
    apiKey: 'neynar_secret_key_12345',
    signerUuid: 'signer-uuid-secret-99999',
    fetchImpl,
  };

  const chs = await farcaster.triggerTool(ctx, 'searchChannels', { query: 'dev' });
  assert.equal(chs.ok, true);
  assert.equal(chs.channels[0].id, 'dev');

  const pub = await farcaster.publish(ctx, {
    text: 'Shipping OmniSocial Farcaster support!',
    media: 'https://cdn.example.com/launch.png',
    platform_meta: { channels: ['dev'] },
    thread_items: ['Part 2 of the cast thread'],
  });
  assert.equal(pub.ok, true);
  assert.equal(pub.provider_post_id, rootHash);
  assert.equal(pub.receipt.thread_hashes[0], replyHash);

  const castCalls = calls.filter((c) => c.url.endsWith('/cast'));
  assert.equal(castCalls.length, 2);
  assert.equal(castCalls[0].headers['x-api-key'], 'neynar_secret_key_12345');
  assert.equal(castCalls[0].body.channel_id, 'dev');
  assert.equal(castCalls[1].body.parent, rootHash);

  const an = await farcaster.fetchPostAnalytics(ctx, rootHash);
  assert.equal(an.ok, true);
  assert.equal(an.metrics.likes, 34);
  assert.equal(an.metrics.reposts, 7);
  assert.equal(an.metrics.comments, 4);
  assert.equal(an.metrics.impressions, null);
});

// ============================================================================
// 5. Dribbble OAuth2 (PZ-031)
// ============================================================================

test('dribbble: enforces strict 400x300 or 800x600 dimensions on metadata and binary headers, rejects MP4', () => {
  // Binary parsers
  assert.deepEqual(dribbble.parseImageDimensions(makeFakePngBuffer(800, 600)), { format: 'image/png', width: 800, height: 600 });
  assert.deepEqual(dribbble.parseImageDimensions(makeFakeGifBuffer(400, 300)), { format: 'image/gif', width: 400, height: 300 });
  assert.deepEqual(dribbble.parseImageDimensions(makeFakeJpegBuffer(800, 600)), { format: 'image/jpeg', width: 800, height: 600 });

  // Missing title
  assert.equal(dribbble.validatePost({ mediaBuffer: makeFakePngBuffer(800, 600) }).ok, false);
  // Wrong dimensions (1200x900)
  const wrongMeta = dribbble.validatePost({
    media: 'https://cdn.example.com/shot.png',
    platform_meta: { title: 'Dashboard UI', image_width: 1200, image_height: 900 },
  });
  assert.equal(wrongMeta.ok, false);
  assert.match(wrongMeta.error, /400×300 or 800×600/);

  const wrongBuf = dribbble.validatePost({
    mediaBuffer: makeFakePngBuffer(640, 480),
    platform_meta: { title: 'Dashboard UI' },
  });
  assert.equal(wrongBuf.ok, false);

  // Reject MP4
  assert.equal(dribbble.validatePost({
    media: 'https://cdn.example.com/motion.mp4',
    platform_meta: { title: 'Motion', image_width: 800, image_height: 600 },
  }).ok, false);

  // Valid 400x300 and 800x600 pass
  assert.equal(dribbble.validatePost({
    mediaBuffer: makeFakePngBuffer(400, 300),
    platform_meta: { title: 'Compact Card', tags: ['ui', 'minimal'] },
  }).ok, true);
  assert.equal(dribbble.validatePost({
    mediaBuffer: makeFakePngBuffer(800, 600),
    platform_meta: { title: 'Full Shot', tags: ['saas', 'design'] },
  }).ok, true);
});

test('dribbble: publishes shot with strict remote binary verification, getTeams tool, and shot analytics', async () => {
  const png800 = makeFakePngBuffer(800, 600);
  const pngBad = makeFakePngBuffer(1024, 768);
  let shotFormReceived = null;

  const fetchImpl = async (url, init) => {
    if (url === 'https://cdn.example.com/bad-size.png') {
      return new Response(pngBad, { status: 200, headers: { 'Content-Type': 'image/png' } });
    }
    if (url === 'https://cdn.example.com/good-shot.png') {
      return new Response(png800, { status: 200, headers: { 'Content-Type': 'image/png' } });
    }
    if (url.endsWith('/v2/shots') && init.method === 'POST') {
      shotFormReceived = init.body;
      return jsonRes({ id: 246810, html_url: 'https://dribbble.com/shots/246810' }, 201);
    }
    if (url.endsWith('/v2/user')) {
      return jsonRes({
        id: 1,
        teams: [{ id: 99, name: 'Studio Alpha', login: 'studio-alpha', html_url: 'https://dribbble.com/studio-alpha' }],
      });
    }
    if (url.endsWith('/v2/shots/246810')) {
      return jsonRes({ id: 246810, views_count: 1000, likes_count: 120, comments_count: 15, buckets_count: 15, rebounds_count: 0 });
    }
    return jsonRes({ message: 'not found' }, 404);
  };

  const ctx = { accessToken: 'dribbble_secret_tok_abc', fetchImpl };

  // Rejects bad remote PNG binary before calling Dribbble API!
  const rejected = await dribbble.publish(ctx, {
    media: 'https://cdn.example.com/bad-size.png',
    platform_meta: { title: 'Wrong Size Shot' },
  });
  assert.equal(rejected.ok, false);
  assert.equal(rejected.code, 'invalid_media_dimensions');

  // Publishes valid 800x600 remote PNG
  const pub = await dribbble.publish(ctx, {
    text: 'Clean SaaS calendar dashboard',
    media: 'https://cdn.example.com/good-shot.png',
    platform_meta: { title: 'Calendar UI', tags: ['saas', 'ui'], team: '99' },
  });
  assert.equal(pub.ok, true);
  assert.equal(pub.provider_post_id, '246810');
  assert.ok(shotFormReceived instanceof FormData);
  assert.equal(shotFormReceived.get('title'), 'Calendar UI');
  assert.equal(shotFormReceived.get('team_id'), '99');

  const teams = await dribbble.triggerTool(ctx, 'getTeams');
  assert.equal(teams.ok, true);
  assert.equal(teams.teams[0].id, '99');

  const an = await dribbble.fetchPostAnalytics(ctx, '246810');
  assert.equal(an.ok, true);
  assert.equal(an.metrics.views, 1000);
  assert.equal(an.metrics.likes, 120);
  assert.equal(an.metrics.engagementRate, 15);
});

// ============================================================================
// 6. Twitch Helix OAuth2 (PZ-024)
// ============================================================================

test('twitch: validates 500c cap, colors, text-only rule; sends colored announcements (204) + follow-ups', async () => {
  assert.equal(twitch.validatePost({ text: 't'.repeat(501) }).ok, false);
  assert.equal(twitch.validatePost({ text: 'Hi', media: 'https://cdn.example.com/a.png' }).ok, false);
  assert.equal(twitch.validatePost({
    text: 'Alert',
    platform_meta: { messageType: 'announcement', announcementColor: 'neon_pink' },
  }).ok, false);

  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, headers: init.headers, body: init.body ? JSON.parse(init.body) : null });
    if (url.includes('/helix/chat/announcements')) {
      return emptyRes(204);
    }
    if (url.includes('/helix/chat/messages')) {
      return jsonRes({ data: [{ message_id: 'tw-msg-55', is_sent: true }] });
    }
    if (url.includes('/helix/users')) {
      return jsonRes({ data: [{ id: '12345', login: 'omnilive', display_name: 'OmniLive' }] });
    }
    return jsonRes({ message: 'not found' }, 404);
  };

  const ctx = {
    accessToken: 'twitch_secret_tok_999',
    clientId: 'tw_client_id_abc',
    broadcasterId: '12345',
    login: 'omnilive',
    fetchImpl,
  };

  const ann = await twitch.publish(ctx, {
    text: 'Stream starting in 5 minutes!',
    platform_meta: { messageType: 'announcement', announcementColor: 'purple' },
    thread_items: ['Drop your questions in chat!'],
  });
  assert.equal(ann.ok, true);
  assert.equal(ann.receipt.message_type, 'announcement');
  assert.equal(ann.receipt.announcement_color, 'purple');
  assert.equal(ann.receipt.follow_up_ids[0], 'tw-msg-55');
  assert.equal(calls[0].headers['Client-Id'], 'tw_client_id_abc');
  assert.equal(calls[0].body.color, 'purple');

  const br = await twitch.triggerTool(ctx, 'getBroadcaster');
  assert.equal(br.ok, true);
  assert.equal(br.broadcaster.login, 'omnilive');
});

// ============================================================================
// 7. Kick OAuth2 (PZ-023)
// ============================================================================

test('kick: validates 500c text-only chat, publishes chat + follow-ups, and getChannels tool', async () => {
  assert.equal(kick.validatePost({ text: 'k'.repeat(501) }).ok, false);
  assert.equal(kick.validatePost({ text: 'Hi', media: 'https://cdn.example.com/pic.png' }).ok, false);

  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, body: init.body ? JSON.parse(init.body) : null });
    if (url.endsWith('/public/v1/chat')) {
      const idx = calls.length;
      return jsonRes({ data: { is_sent: true, message_id: `kick-msg-${idx}` } });
    }
    if (url.endsWith('/public/v1/channels')) {
      return jsonRes({ data: [{ broadcaster_user_id: 888, slug: 'creator-live', stream_title: 'Coding Live' }] });
    }
    return jsonRes({ message: 'not found' }, 404);
  };

  const ctx = { accessToken: 'kick_secret_tok_xyz', broadcasterUserId: 888, slug: 'creator-live', fetchImpl };
  const pub = await kick.publish(ctx, {
    text: 'Going live now on Kick!',
    thread_items: ['Follow-up link in bio!'],
  });
  assert.equal(pub.ok, true);
  assert.equal(pub.provider_post_id, 'kick-msg-1');
  assert.equal(pub.receipt.follow_up_ids[0], 'kick-msg-2');
  assert.equal(calls[1].body.reply_to_message_id, 'kick-msg-1');

  const chs = await kick.triggerTool(ctx, 'getChannels');
  assert.equal(chs.ok, true);
  assert.equal(chs.channels[0].broadcasterUserId, 888);
});

// ============================================================================
// 8. Whop OAuth2 Forums (PZ-026)
// ============================================================================

test('whop: getCompanies & getExperiences pickers, 50,000c Markdown forum publish + threads', async () => {
  assert.equal(whop.editorMode, 'markdown');
  assert.equal(whop.maxChars, 50000);
  assert.equal(whop.validatePost({ text: 'w'.repeat(50001), platform_meta: { experience: 'exp_123' } }).ok, false);
  assert.equal(whop.validatePost({ text: 'Missing exp' }).ok, false);

  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
    if (url.endsWith('/api/v1/companies')) {
      return jsonRes({ data: [{ id: 'biz_001', title: 'Founders Club', route: 'founders' }] });
    }
    if (url.includes('/api/v1/experiences?company_id=biz_001')) {
      return jsonRes({ data: [{ id: 'exp_forum_1', name: 'Announcements', company_id: 'biz_001' }] });
    }
    if (url.endsWith('/api/v1/forum_posts')) {
      const body = JSON.parse(init.body);
      return jsonRes({ id: body.parent_id ? 'fp_reply_1' : 'fp_root_1' }, 201);
    }
    return jsonRes({ message: 'not found' }, 404);
  };

  const ctx = { accessToken: 'whop_secret_tok_abc', fetchImpl };
  const comps = await whop.triggerTool(ctx, 'getCompanies');
  assert.equal(comps.ok, true);
  assert.equal(comps.companies[0].id, 'biz_001');

  const exps = await whop.triggerTool(ctx, 'getExperiences', { company: 'biz_001' });
  assert.equal(exps.ok, true);
  assert.equal(exps.experiences[0].id, 'exp_forum_1');

  const pub = await whop.publish(ctx, {
    text: '# Weekly Update\n\nShipped **v4** to all members.',
    platform_meta: { company: 'biz_001', experience: 'exp_forum_1', title: 'Weekly Update #12' },
    thread_items: ['Reply with your feedback below!'],
  });
  assert.equal(pub.ok, true);
  assert.equal(pub.provider_post_id, 'fp_root_1');
  assert.equal(pub.receipt.thread_post_ids[0], 'fp_reply_1');
});

// ============================================================================
// 9. VK ID OAuth2 (PZ-030)
// ============================================================================

test('vk: 2,048c wall post with photo upload pipeline, comment threads, wall analytics, and VK error envelope', async () => {
  assert.equal(vk.validatePost({ text: 'v'.repeat(2049) }).ok, false);

  const token = 'vk_secret_token_987654321';
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method, headers: init.headers, body: init.body });
    // Ensure token is NEVER passed in query string
    assert.ok(!url.includes(token), 'VK access token must NEVER appear in URL');

    if (url.endsWith('/method/photos.getWallUploadServer')) {
      return jsonRes({ response: { upload_url: 'https://pu.vk.com/c1234/upload.php' } });
    }
    if (url === 'https://cdn.example.com/vk-photo.jpg') {
      return new Response(makeFakeJpegBuffer(800, 600), { status: 200 });
    }
    if (url === 'https://pu.vk.com/c1234/upload.php') {
      return jsonRes({ server: 1234, photo: 'encoded_photo_data', hash: 'abcdef' });
    }
    if (url.endsWith('/method/photos.saveWallPhoto')) {
      return jsonRes({ response: [{ owner_id: -555, id: 98765 }] });
    }
    if (url.endsWith('/method/wall.post')) {
      return jsonRes({ response: { post_id: 42 } });
    }
    if (url.endsWith('/method/wall.createComment')) {
      return jsonRes({ response: { comment_id: 301 } });
    }
    if (url.endsWith('/method/wall.getById')) {
      return jsonRes({
        response: {
          items: [{ views: { count: 500 }, likes: { count: 40 }, comments: { count: 5 }, reposts: { count: 5 } }],
        },
      });
    }
    if (url.endsWith('/method/groups.get')) {
      return jsonRes({ response: { items: [{ id: 555, name: 'Dev Community', screen_name: 'devcomm' }] } });
    }
    return jsonRes({ error: { error_code: 100, error_msg: 'unhandled' } });
  };

  const ctx = { accessToken: token, ownerId: '-555', fetchImpl };
  const pub = await vk.publish(ctx, {
    text: 'Hello VK community!',
    media: 'https://cdn.example.com/vk-photo.jpg',
    thread_items: ['First comment on the wall post'],
  });
  assert.equal(pub.ok, true);
  assert.equal(pub.provider_post_id, '-555_42');
  assert.deepEqual(pub.receipt.attachments, ['photo-555_98765']);
  assert.deepEqual(pub.receipt.comment_ids, ['301']);

  const an = await vk.fetchPostAnalytics(ctx, '-555_42');
  assert.equal(an.ok, true);
  assert.equal(an.metrics.views, 500);
  assert.equal(an.metrics.likes, 40);
  assert.equal(an.metrics.engagementRate, 10);

  const grps = await vk.triggerTool(ctx, 'getGroups');
  assert.equal(grps.ok, true);
  assert.equal(grps.groups[0].ownerId, '-555');

  // VK HTTP-200 error envelope with leaked secret gets classified & redacted
  const errRes = await vk.publish({
    accessToken: token,
    ownerId: '-555',
    fetchImpl: async () => jsonRes({ error: { error_code: 5, error_msg: `User authorization failed: ${token}` } }, 200),
  }, { text: 'Test error' });
  assert.equal(errRes.ok, false);
  assert.equal(errRes.code, 'auth_error');
  assert.ok(!errRes.detail.includes(token));
  assert.match(errRes.detail, /\[redacted\]/);

  // SSRF check on malicious VK upload_url pointing to private metadata IP!
  const ssrfRes = await vk.publish({
    accessToken: token,
    ownerId: '-555',
    fetchImpl: async (url) => {
      if (url.endsWith('/method/photos.getWallUploadServer')) {
        return jsonRes({ response: { upload_url: 'http://169.254.169.254/latest/meta-data/' } });
      }
      throw new Error('Should never fetch SSRF upload_url');
    },
  }, { text: 'Photo test', media: 'https://cdn.example.com/vk-photo.jpg' });
  assert.equal(ssrfRes.ok, false);
  assert.equal(ssrfRes.code, 'ssrf_blocked');
});

// ============================================================================
// 10. MeWe OAuth2 (PZ-027)
// ============================================================================

test('mewe: validates 63,206c cap, timeline vs group picker, text + photo (no video), and getGroups', async () => {
  assert.equal(mewe.validatePost({ text: 'm'.repeat(63207) }).ok, false);
  assert.equal(mewe.validatePost({ text: 'Missing group', platform_meta: { postType: 'group' } }).ok, false);
  assert.equal(mewe.validatePost({ text: 'Video bad', media: 'https://cdn.example.com/v.mp4' }).ok, false);

  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, body: init.body ? JSON.parse(init.body) : null });
    if (url.endsWith('/v2/users/me/groups')) {
      return jsonRes({ groups: [{ id: 'grp_42', name: 'Indie Makers', memberCount: 420 }] });
    }
    if (url.endsWith('/v2/users/me/posts')) {
      return jsonRes({ id: 'mw_tl_1' }, 201);
    }
    if (url.endsWith('/v2/groups/grp_42/posts')) {
      return jsonRes({ id: 'mw_grp_1' }, 201);
    }
    return jsonRes({ message: 'not found' }, 404);
  };

  const ctx = { accessToken: 'mewe_secret_tok_555', fetchImpl };
  const grps = await mewe.triggerTool(ctx, 'getGroups');
  assert.equal(grps.ok, true);
  assert.equal(grps.groups[0].id, 'grp_42');

  const tl = await mewe.publish(ctx, {
    text: 'Timeline photo update',
    media: 'https://cdn.example.com/photo.jpg',
    platform_meta: { postType: 'timeline', visibility: 'public' },
  });
  assert.equal(tl.ok, true);
  assert.equal(tl.provider_post_id, 'mw_tl_1');

  const grpPost = await mewe.publish(ctx, {
    text: 'Group update!',
    platform_meta: { postType: 'group', group: 'grp_42' },
  });
  assert.equal(grpPost.ok, true);
  assert.equal(grpPost.provider_post_id, 'mw_grp_1');
  assert.ok(calls.some((c) => c.url.endsWith('/v2/groups/grp_42/posts')));
});

// ============================================================================
// 11. Moltbook Agent Claim & Publishing (PZ-028)
// ============================================================================

test('moltbook: agent registration/claim flow, submolt target, 300c limit + comment threads', async () => {
  assert.equal(moltbook.validatePost({ text: 'm'.repeat(301) }).ok, false);
  const stripPrefix = moltbook.validatePost({ text: 'Hi Moltbook', platform_meta: { submolt: 'm/ai-builders' } });
  assert.equal(stripPrefix.ok, true);
  assert.equal(stripPrefix.normalized.submolt, 'ai-builders');

  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
    if (url.endsWith('/api/v1/agents/register')) {
      return jsonRes({
        agent: {
          id: 'ag_1',
          name: 'OmniBot',
          api_key: 'molt_live_key_secret_999',
          claim_url: 'https://www.moltbook.com/claim/verify-xyz',
          verification_code: 'reef-A1B2',
        },
      }, 201);
    }
    if (url.endsWith('/api/v1/agents/status')) {
      return jsonRes({ status: 'claimed', claimed: true, agent: { name: 'OmniBot' } });
    }
    if (url.endsWith('/api/v1/submolts')) {
      return jsonRes({ submolts: [{ name: 'ai-builders', display_name: 'AI Builders', subscriber_count: 900 }] });
    }
    if (url.endsWith('/api/v1/posts')) {
      return jsonRes({ post: { id: 'mb_post_10' } }, 201);
    }
    if (url.endsWith('/api/v1/posts/mb_post_10/comments')) {
      const idx = calls.filter((c) => c.url.includes('/comments')).length;
      return jsonRes({ comment: { id: `mb_cmt_${idx}` } }, 201);
    }
    return jsonRes({ error: 'not found' }, 404);
  };

  const reg = await moltbook.triggerTool({ fetchImpl }, 'registerAgent', {
    name: 'OmniBot',
    description: 'Social publishing helper',
  });
  assert.equal(reg.ok, true);
  assert.equal(reg.status, 'pending_claim');
  assert.equal(reg.verificationCode, 'reef-A1B2');

  const ctx = { apiKey: reg.apiKey, fetchImpl };
  const st = await moltbook.triggerTool(ctx, 'checkClaimStatus');
  assert.equal(st.ok, true);
  assert.equal(st.claimed, true);

  const subs = await moltbook.triggerTool(ctx, 'getSubmolts');
  assert.equal(subs.ok, true);
  assert.equal(subs.submolts[0].name, 'ai-builders');

  const pub = await moltbook.publish(ctx, {
    text: 'Hello fellow agents!',
    platform_meta: { submolt: 'm/ai-builders', title: 'Intro' },
    thread_items: ['Thread reply #1', 'Thread reply #2'],
  });
  assert.equal(pub.ok, true);
  assert.equal(pub.provider_post_id, 'mb_post_10');
  assert.deepEqual(pub.receipt.thread_comment_ids, ['mb_cmt_1', 'mb_cmt_2']);
});

test('x-byo: publishes articles and polls with exact payloads and supports postComment + verifyUser tool', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
    if (url.endsWith('/2/tweets')) return jsonRes({ data: { id: `800${calls.length}` } });
    if (url.includes('/2/users/me')) return jsonRes({ data: { id: '42', username: 'builder', verified: true } });
    return jsonRes({ detail: 'not found' }, 404);
  };
  const ctx = { accessToken: 'x_tok_123456', isPremium: true, fetchImpl };

  const art = await xByo.publish(ctx, {
    text: '<p>' + 'A'.repeat(1200) + '</p>',
    platform_meta: {
      post_type: 'article',
      article_title: 'Long Form Launch Guide',
      article_status: 'published',
      article_cover: 'https://cdn.example.com/cover.png',
    },
  });
  assert.equal(art.ok, true);
  assert.equal(calls[0].body.article.title, 'Long Form Launch Guide');
  assert.equal(calls[0].body.article.status, 'published');

  const pollRes = await xByo.publish(ctx, {
    text: 'Which feature next?',
    platform_meta: { poll: { options: ['MCP', 'Webhooks', 'Analytics'], duration_minutes: 1440 } },
  });
  assert.equal(pollRes.ok, true);
  assert.deepEqual(calls[1].body.poll, { options: ['MCP', 'Webhooks', 'Analytics'], duration_minutes: 1440 });

  const cmt = await xByo.postComment(ctx, '8002', 'Vote closes tomorrow!');
  assert.equal(cmt.ok, true);
  assert.equal(calls[2].body.reply.in_reply_to_tweet_id, '8002');

  const verify = await xByo.triggerTool(ctx, 'verifyUser');
  assert.equal(verify.ok, true);
  assert.equal(verify.user.username, 'builder');

  const badTool = await xByo.triggerTool(ctx, 'nonexistentTool');
  assert.equal(badTool.ok, false);
  assert.equal(badTool.code, 'unsupported_tool');
});

test('gbp: publishes STANDARD photo post and EVENT post with schedule + CALL CTA without URL', async () => {
  const bodies = [];
  const fetchImpl = async (_url, init) => {
    bodies.push(JSON.parse(init.body));
    return jsonRes({ name: `accounts/101/locations/202/localPosts/p${bodies.length}` });
  };
  const ctx = { accessToken: 'gbp_tok_abc123', locationName: 'accounts/101/locations/202', fetchImpl };

  const std = await gbp.publish(ctx, {
    text: 'Fresh seasonal menu out today!',
    media: 'https://cdn.example.com/menu.jpg',
    platform_meta: { topicType: 'STANDARD', callToActionType: 'CALL' },
  });
  assert.equal(std.ok, true);
  assert.equal(bodies[0].callToAction.actionType, 'CALL');
  assert.equal(bodies[0].media[0].mediaFormat, 'PHOTO');

  const ev = await gbp.publish(ctx, {
    text: 'Join our live workshop!',
    platform_meta: {
      topicType: 'EVENT',
      eventTitle: 'Design Workshop',
      eventStartDate: '2026-07-01',
      eventEndDate: '2026-07-01',
      eventStartTime: '14:00',
      eventEndTime: '16:00',
    },
  });
  assert.equal(ev.ok, true);
  assert.equal(bodies[1].event.title, 'Design Workshop');
  assert.deepEqual(bodies[1].event.schedule.startTime, { hours: 14, minutes: 0, seconds: 0 });
});

test('tumblr: supports single video NPF block, draft state, and enforces 32,768c & 30-image limits', async () => {
  assert.equal(tumblr.validatePost({ text: 't'.repeat(32769) }).ok, false);
  assert.equal(tumblr.validatePost({
    text: 'Too many photos',
    mediaUrls: Array.from({ length: 31 }, (_, i) => `https://cdn.example.com/${i}.jpg`),
  }).ok, false);

  let body = null;
  const pub = await tumblr.publish(
    {
      accessToken: 't_tok_123456',
      blogIdentifier: 'demo.tumblr.com',
      fetchImpl: async (_url, init) => {
        body = JSON.parse(init.body);
        return jsonRes({ response: { id_string: '9911' } }, 201);
      },
    },
    {
      text: 'Teaser video',
      media: 'https://cdn.example.com/teaser.mp4',
      platform_meta: { state: 'draft' },
    }
  );
  assert.equal(pub.ok, true);
  assert.equal(body.state, 'draft');
  assert.equal(body.content[0].type, 'video');
});

test('farcaster: supports multi-channel subreddit alias, getSignerStatus tool, and postComment', async () => {
  const bodies = [];
  const h1 = '0x' + '1'.repeat(40);
  const h2 = '0x' + '2'.repeat(40);
  const h3 = '0x' + '3'.repeat(40);
  const fetchImpl = async (url, init) => {
    if (url.includes('/signer?signer_uuid=')) {
      return jsonRes({ status: 'approved', fid: 4242 });
    }
    bodies.push(JSON.parse(init.body));
    const hashes = [h1, h2, h3];
    return jsonRes({ cast: { hash: hashes[bodies.length - 1], author: { username: 'bob' } } });
  };
  const ctx = { apiKey: 'ney_123456', signerUuid: 'sig_123456', fetchImpl };

  const status = await farcaster.triggerTool(ctx, 'getSignerStatus');
  assert.equal(status.ok, true);
  assert.equal(status.approved, true);
  assert.equal(status.fid, 4242);

  const pub = await farcaster.publish(ctx, {
    text: 'Cross-channel cast',
    platform_meta: { subreddit: ['dev', 'founders'] },
  });
  assert.equal(pub.ok, true);
  assert.equal(pub.receipt.casts.length, 2);
  assert.equal(bodies[0].channel_id, 'dev');
  assert.equal(bodies[1].channel_id, 'founders');

  const cmt = await farcaster.postComment(ctx, h1, 'Replying directly');
  assert.equal(cmt.ok, true);
  assert.equal(bodies[2].parent, h1);
});

test('dribbble: validates 400x300 mediaBuffer upload and rejects >12 tags or >1 image', async () => {
  assert.equal(dribbble.validatePost({
    mediaBuffer: makeFakePngBuffer(400, 300),
    platform_meta: { title: 'Too many tags', tags: Array.from({ length: 13 }, (_, i) => `tag${i}`) },
  }).ok, false);
  assert.equal(dribbble.validatePost({
    mediaUrls: ['https://cdn.example.com/1.png', 'https://cdn.example.com/2.png'],
    platform_meta: { title: 'Two images', image_width: 400, image_height: 300 },
  }).ok, false);

  const pub = await dribbble.publish(
    {
      accessToken: 'drb_tok_12345',
      fetchImpl: async () => jsonRes({ id: 55511, html_url: 'https://dribbble.com/shots/55511' }, 201),
    },
    {
      mediaBuffer: makeFakePngBuffer(400, 300),
      platform_meta: { title: '400x300 Thumbnail', tags: ['icon'] },
    }
  );
  assert.equal(pub.ok, true);
  assert.deepEqual(pub.receipt.dimensions, { width: 400, height: 300 });
});

test('twitch & kick: handle dropped messages (is_sent: false) and all 5 Twitch announcement colors', async () => {
  for (const color of ['primary', 'blue', 'green', 'orange', 'purple']) {
    assert.equal(twitch.validatePost({
      text: `Color ${color}`,
      platform_meta: { messageType: 'announcement', announcementColor: color },
    }).ok, true);
  }

  const droppedTw = await twitch.publish(
    {
      accessToken: 'tw_tok_1234',
      clientId: 'tw_cid',
      broadcasterId: '123',
      fetchImpl: async () => jsonRes({ data: [{ is_sent: false, drop_reason: { code: 'msg_duplicate', message: 'Duplicate message' } }] }),
    },
    { text: 'Hello chat!' }
  );
  assert.equal(droppedTw.ok, false);
  assert.match(droppedTw.detail, /Duplicate message/);

  const droppedKick = await kick.publish(
    {
      accessToken: 'kk_tok_1234',
      broadcasterUserId: 99,
      fetchImpl: async () => jsonRes({ data: { is_sent: false } }),
    },
    { text: 'Hello Kick!', platform_meta: { type: 'bot' } }
  );
  assert.equal(droppedKick.ok, false);
});

test('whop, vk, mewe, moltbook: additional edge cases (SSRF media, pre-existing VK attachments, pending claim)', async () => {
  // Whop blocks private attachment URL
  assert.equal(whop.validatePost({
    text: 'Check this out',
    media: 'https://127.0.0.1/secret.png',
    platform_meta: { experience: 'exp_123' },
  }).ok, false);

  // VK publishes pre-existing photo attachment + link without calling photo upload
  const vkCalls = [];
  const vkPub = await vk.publish(
    {
      accessToken: 'vk_tok_12345',
      ownerId: '-999',
      fetchImpl: async (url) => {
        vkCalls.push(url);
        return jsonRes({ response: { post_id: 77 } });
      },
    },
    {
      text: 'Existing photo + link',
      platform_meta: { attachments: ['photo-999_111'], link: 'https://example.com/post' },
    }
  );
  assert.equal(vkPub.ok, true);
  assert.equal(vkCalls.length, 1);
  assert.deepEqual(vkPub.receipt.attachments, ['photo-999_111', 'https://example.com/post']);

  // MeWe photo-only post passes; SSRF photo rejected
  assert.equal(mewe.validatePost({ text: '', media: 'https://cdn.example.com/snap.png' }).ok, true);
  assert.equal(mewe.validatePost({ text: 'Hi', media: 'http://169.254.169.254/latest' }).ok, false);

  // Moltbook pending_claim status + default submolt 'general'
  const mbPending = await moltbook.checkClaimStatus({
    apiKey: 'mb_key_12345',
    fetchImpl: async () => jsonRes({ status: 'pending_claim', claimed: false, claim_url: 'https://www.moltbook.com/claim/abc' }),
  });
  assert.equal(mbPending.ok, true);
  assert.equal(mbPending.claimed, false);
  assert.equal(moltbook.validatePost({ text: 'Default submolt' }).normalized.submolt, 'general');
});

// ============================================================================
// 12. Cross-Cutting Security: Secret Redaction & DNS Rebinding SSRF Guard
// ============================================================================

test('All 11 adapters redact secrets on upstream error responses', async () => {
  const secretToken = 'SUPER_SECRET_CREDENTIAL_99887766';
  const secondarySecret = 'SECONDARY_REFRESH_OR_SIGNER_55443322';
  const echoErrorFetch = async () => jsonRes(
    {
      message: `Upstream failure echoing ${secretToken} and ${secondarySecret}`,
      detail: `Bearer ${secretToken} / ${secondarySecret}`,
      error: { error_code: 5, error_msg: `Failed with ${secretToken} and ${secondarySecret}`, message: `Failed with ${secretToken} and ${secondarySecret}` },
    },
    500
  );

  const cases = [
    { adapter: xByo, hasSecondary: true, run: () => xByo.publish({ accessToken: secretToken, refreshToken: secondarySecret, fetchImpl: echoErrorFetch }, { text: 'Test' }) },
    { adapter: gbp, hasSecondary: true, run: () => gbp.publish({ accessToken: secretToken, refreshToken: secondarySecret, locationName: 'accounts/1/locations/2', fetchImpl: echoErrorFetch }, { text: 'Test' }) },
    { adapter: tumblr, hasSecondary: true, run: () => tumblr.publish({ accessToken: secretToken, refreshToken: secondarySecret, blogIdentifier: 'blog.tumblr.com', fetchImpl: echoErrorFetch }, { text: 'Test' }) },
    { adapter: farcaster, hasSecondary: true, run: () => farcaster.publish({ apiKey: secretToken, signerUuid: secondarySecret, fetchImpl: echoErrorFetch }, { text: 'Test' }) },
    { adapter: dribbble, hasSecondary: true, run: () => dribbble.publish({ accessToken: secretToken, refreshToken: secondarySecret, fetchImpl: echoErrorFetch }, { mediaBuffer: makeFakePngBuffer(800, 600), platform_meta: { title: 'Test' } }) },
    { adapter: twitch, hasSecondary: true, run: () => twitch.publish({ accessToken: secretToken, refreshToken: secondarySecret, clientId: 'cid1', broadcasterId: '123', fetchImpl: echoErrorFetch }, { text: 'Test' }) },
    { adapter: kick, hasSecondary: true, run: () => kick.publish({ accessToken: secretToken, refreshToken: secondarySecret, broadcasterUserId: 123, fetchImpl: echoErrorFetch }, { text: 'Test' }) },
    { adapter: whop, hasSecondary: true, run: () => whop.publish({ accessToken: secretToken, refreshToken: secondarySecret, fetchImpl: echoErrorFetch }, { text: 'Test', platform_meta: { experience: 'exp_123' } }) },
    { adapter: vk, hasSecondary: true, run: () => vk.publish({ accessToken: secretToken, refreshToken: secondarySecret, ownerId: '-10', fetchImpl: echoErrorFetch }, { text: 'Test' }) },
    { adapter: mewe, hasSecondary: true, run: () => mewe.publish({ accessToken: secretToken, refreshToken: secondarySecret, fetchImpl: echoErrorFetch }, { text: 'Test' }) },
    { adapter: moltbook, hasSecondary: false, run: () => moltbook.publish({ apiKey: secretToken, fetchImpl: echoErrorFetch }, { text: 'Test' }) },
  ];

  for (const c of cases) {
    const res = await c.run();
    assert.equal(res.ok, false, `Adapter ${c.adapter.id} should fail on 500`);
    assert.ok(!res.detail.includes(secretToken), `Adapter ${c.adapter.id} leaked primary secret in detail: ${res.detail}`);
    if (c.hasSecondary) {
      assert.ok(!res.detail.includes(secondarySecret), `Adapter ${c.adapter.id} leaked secondary secret in detail: ${res.detail}`);
    }
    assert.match(res.detail, /\[redacted\]/, `Adapter ${c.adapter.id} should replace secret with [redacted]`);
  }
});

test('All 11 adapters block DNS rebinding to private/metadata IPs (169.254.169.254) without calling fetchImpl', async () => {
  const privateLookup = async () => [{ address: '169.254.169.254', family: 4 }];
  const base = { fetchImpl: neverFetch, lookupImpl: privateLookup };

  const cases = [
    () => xByo.publish({ ...base, accessToken: 'tok_123456' }, { text: 'Test' }),
    () => gbp.publish({ ...base, accessToken: 'tok_123456', locationName: 'accounts/1/locations/2' }, { text: 'Test' }),
    () => tumblr.publish({ ...base, accessToken: 'tok_123456', blogIdentifier: 'blog.tumblr.com' }, { text: 'Test' }),
    () => farcaster.publish({ ...base, apiKey: 'key_123456', signerUuid: 'sig_123456' }, { text: 'Test' }),
    () => dribbble.publish({ ...base, accessToken: 'tok_123456' }, { mediaBuffer: makeFakePngBuffer(800, 600), platform_meta: { title: 'Test' } }),
    () => twitch.publish({ ...base, accessToken: 'tok_123456', clientId: 'cid1', broadcasterId: '123' }, { text: 'Test' }),
    () => kick.publish({ ...base, accessToken: 'tok_123456', broadcasterUserId: 123 }, { text: 'Test' }),
    () => whop.publish({ ...base, accessToken: 'tok_123456' }, { text: 'Test', platform_meta: { experience: 'exp_123' } }),
    () => vk.publish({ ...base, accessToken: 'tok_123456', ownerId: '-10' }, { text: 'Test' }),
    () => mewe.publish({ ...base, accessToken: 'tok_123456' }, { text: 'Test' }),
    () => moltbook.publish({ ...base, apiKey: 'key_123456' }, { text: 'Test' }),
  ];

  for (let i = 0; i < cases.length; i++) {
    const res = await cases[i]();
    assert.equal(res.ok, false, `Adapter ${ALL_ADAPTERS[i].id} should block private IP DNS`);
    assert.equal(res.code, 'ssrf_blocked', `Adapter ${ALL_ADAPTERS[i].id} should return ssrf_blocked`);
  }
});
