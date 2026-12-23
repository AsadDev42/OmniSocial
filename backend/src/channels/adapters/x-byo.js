'use strict';

// OmniSocial Channel Adapter: X (Twitter) BYO OAuth2 PKCE (PZ-001)
// Tier 4 honest boundary:
//   - Defaults to manual copy-paste because X retired its ongoing free tier
//     in favor of pay-per-use API credits ($0.015-$0.200/post).
//   - When a user explicitly supplies their own BYO OAuth2 PKCE token + credits,
//     unlocks full X API v2 publishing: 280c weighted standard / 25,000c Premium
//     & Articles, threads, polls, reply_settings, community_id, media alt text,
//     repost & quote, post/account analytics, and @mentions lookup.
// Zero external npm dependencies; native fetch with injectable fetchImpl,
// SSRF guard, bounded response reads, and strict secret redaction.

const dns = require('node:dns');
const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');
const { parseTweet } = require('../../../vendor/x-text');

const MAX_RESPONSE_BYTES = 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 15000;
const MIN_TIMEOUT_MS = 100;
const MAX_TIMEOUT_MS = 60000;

const X_API_BASE = 'https://api.x.com/2';
const X_STANDARD_MAX_CHARS = 280;
const X_PREMIUM_MAX_CHARS = 25000;
const X_ARTICLE_MAX_CHARS = 25000;
const X_MAX_MEDIA = 4;
const X_MAX_ALT_TEXT_CHARS = 1000;
const X_POLL_MIN_OPTIONS = 2;
const X_POLL_MAX_OPTIONS = 4;
const X_POLL_MAX_OPTION_CHARS = 25;
const X_POLL_MIN_DURATION_MINUTES = 5;
const X_POLL_MAX_DURATION_MINUTES = 10080;

const X_REPLY_SETTINGS = Object.freeze([
  'everyone',
  'following',
  'mentionedUsers',
  'subscribers',
  'verified',
]);
const X_POST_TYPES = Object.freeze(['post', 'article']);
const X_ARTICLE_STATUSES = Object.freeze(['draft', 'published']);

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
const VISIBLE_CHAR_RE = /[^\s\p{M}\u00AD\u180E\u200B-\u200F\u202A-\u202E\u2060\u2066-\u206F\u2800\u3164\uFE0E\uFE0F\uFEFF\uFFA0\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u;

function clampTimeout(ms) {
  if (typeof ms === 'number' && Number.isFinite(ms)) {
    return Math.min(MAX_TIMEOUT_MS, Math.max(MIN_TIMEOUT_MS, Math.trunc(ms)));
  }
  return DEFAULT_TIMEOUT_MS;
}

function redactSecrets(text, secrets = []) {
  let out = String(text ?? '');
  const ordered = [...new Set(secrets.filter((s) => typeof s === 'string' && s.length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const s of ordered) {
    if (out.includes(s)) out = out.split(s).join('[redacted]');
  }
  out = out.replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi, '$1[redacted]');
  return out;
}

function parseJsonSafe(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function readResponseTextCapped(res, maxBytes = MAX_RESPONSE_BYTES) {
  if (res && res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          const err = new Error('Upstream response exceeded 1 MiB limit.');
          err.code = 'response_too_large';
          throw err;
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
    }
    return Buffer.concat(chunks).toString('utf8');
  }
  if (res && typeof res.text === 'function') {
    const text = String(await res.text());
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      const err = new Error('Upstream response exceeded 1 MiB limit.');
      err.code = 'response_too_large';
      throw err;
    }
    return text;
  }
  if (res && typeof res.json === 'function') {
    const text = JSON.stringify(await res.json());
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      const err = new Error('Upstream response exceeded 1 MiB limit.');
      err.code = 'response_too_large';
      throw err;
    }
    return text;
  }
  return '';
}

function classifyHttpStatus(status) {
  if (status === 401 || status === 403) return 'auth_error';
  if (status === 429) return 'rate_limited';
  if (status === 400 || status === 422) return 'validation_error';
  return 'upstream_error';
}

function resolvePostMeta(post) {
  if (!post || typeof post !== 'object') return {};
  const raw = post.platform_meta !== undefined ? post.platform_meta : post.platformMeta;
  if (!raw) return {};
  if (typeof raw === 'string') {
    const parsed = parseJsonSafe(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  }
  return typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

function resolveAuth(ctx) {
  const src = ctx && typeof ctx === 'object' ? ctx : {};
  const creds = (src.credentials && typeof src.credentials === 'object' ? src.credentials : null)
    || (src.config && typeof src.config === 'object' ? src.config : null)
    || (src.connection && typeof src.connection === 'object' ? src.connection : null)
    || {};
  const accessToken = [src.accessToken, src.token, creds.accessToken, creds.token, creds.oauthAccessToken]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const refreshToken = [src.refreshToken, creds.refreshToken]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const clientSecret = [src.clientSecret, creds.clientSecret]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const userId = [src.userId, src.accountId, src.externalId, creds.userId, creds.accountId, creds.externalId, src.account?.id]
    .find((v) => (typeof v === 'string' && v.trim().length > 0) || typeof v === 'number');
  const isPremium = Boolean(
    src.verified || src.isPremium || src.premium || creds.verified || creds.isPremium || creds.premium
  );
  const secrets = [accessToken, refreshToken, clientSecret].filter(Boolean);
  return {
    accessToken,
    refreshToken,
    clientSecret,
    userId: userId !== undefined && userId !== null ? String(userId).trim() : '',
    isPremium,
    fetchImpl: typeof src.fetchImpl === 'function' ? src.fetchImpl : globalThis.fetch,
    lookupImpl: typeof src.lookupImpl === 'function' ? src.lookupImpl : null,
    timeoutMs: clampTimeout(src.timeoutMs),
    onBeforeSend: typeof src.onBeforeSend === 'function' ? src.onBeforeSend : null,
    secrets,
  };
}

function manualFallbackResult(action = 'publishing') {
  return {
    ok: false,
    state: 'copy_paste',
    platform: 'x',
    mode: 'manual_or_byo',
    code: 'byo_key_required',
    manualDefault: true,
    detail: `X (Twitter) defaults to manual copy-paste because X retired its ongoing free API tier in favor of pay-per-use credits ($0.015-$0.200/post). Connect your own BYO X OAuth2 PKCE credentials to enable ${action}.`,
  };
}

function extractCommunityId(raw) {
  if (raw === undefined || raw === null || raw === '') return { ok: true, id: '' };
  if (typeof raw !== 'string') return { ok: false, error: 'X community_id must be a numeric ID or x.com/i/communities/<id> URL.' };
  const trimmed = raw.trim();
  if (/^\d{5,30}$/.test(trimmed)) return { ok: true, id: trimmed };
  const checked = validatePublicHttpsUrl(trimmed, { label: 'X community URL', maxLength: 512 });
  if (!checked.ok) return { ok: false, error: checked.error };
  let parsed;
  try { parsed = new URL(checked.url); } catch { return { ok: false, error: 'Invalid X community URL.' }; }
  const host = parsed.hostname.toLowerCase();
  if (host !== 'x.com' && host !== 'www.x.com' && host !== 'twitter.com' && host !== 'www.twitter.com') {
    return { ok: false, error: 'X community URL must be on x.com or twitter.com.' };
  }
  const m = /^\/i\/communities\/(\d{5,30})\/?$/.exec(parsed.pathname);
  if (!m) return { ok: false, error: 'X community URL must match https://x.com/i/communities/<numeric_id>.' };
  return { ok: true, id: m[1] };
}

function parseThreadItemsList(raw) {
  if (!raw) return [];
  let list = raw;
  if (typeof raw === 'string') {
    list = parseJsonSafe(raw);
  }
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    if (typeof item === 'string' && VISIBLE_CHAR_RE.test(item)) {
      out.push({ text: item });
    } else if (item && typeof item === 'object' && typeof item.text === 'string' && VISIBLE_CHAR_RE.test(item.text)) {
      out.push({
        text: item.text,
        media: typeof item.media === 'string' ? item.media.trim() : '',
        mediaUrls: Array.isArray(item.mediaUrls) ? item.mediaUrls : [],
        mediaIds: Array.isArray(item.media_ids) ? item.media_ids : (Array.isArray(item.mediaIds) ? item.mediaIds : []),
        altText: typeof item.alt_text === 'string' ? item.alt_text : (typeof item.altText === 'string' ? item.altText : ''),
      });
    }
  }
  return out;
}

function normalizeMediaList(post, meta) {
  const urls = [];
  if (Array.isArray(post.mediaUrls)) {
    for (const u of post.mediaUrls) {
      if (typeof u === 'string' && u.trim()) urls.push(u.trim());
    }
  }
  const single = typeof post.mediaUrl === 'string' && post.mediaUrl.trim()
    ? post.mediaUrl.trim()
    : (typeof post.media === 'string' && post.media.trim() ? post.media.trim() : '');
  if (single && !urls.includes(single)) urls.push(single);

  const rawIds = Array.isArray(meta.media_ids)
    ? meta.media_ids
    : (Array.isArray(post.media_ids) ? post.media_ids : (Array.isArray(post.mediaIds) ? post.mediaIds : []));
  const mediaIds = rawIds.map((id) => String(id || '').trim()).filter(Boolean);

  const altTexts = [];
  if (Array.isArray(meta.alt_texts)) {
    for (const a of meta.alt_texts) altTexts.push(typeof a === 'string' ? a.trim() : '');
  } else if (Array.isArray(post.alt_texts)) {
    for (const a of post.alt_texts) altTexts.push(typeof a === 'string' ? a.trim() : '');
  } else if (typeof meta.alt_text === 'string' && meta.alt_text.trim()) {
    altTexts.push(meta.alt_text.trim());
  } else if (typeof post.alt_text === 'string' && post.alt_text.trim()) {
    altTexts.push(post.alt_text.trim());
  }

  return { urls, mediaIds, altTexts };
}

function countWeightedXChars(text) {
  const parsed = parseTweet(String(text ?? ''));
  return parsed && typeof parsed.weightedLength === 'number'
    ? parsed.weightedLength
    : countGraphemes(text);
}

async function xFetchJson(auth, url, { method = 'GET', body, headers = {} } = {}) {
  const checkedUrl = validatePublicHttpsUrl(url, { label: 'X API URL', maxLength: 2048 });
  if (!checkedUrl.ok) {
    return { ok: false, code: 'ssrf_blocked', detail: checkedUrl.error };
  }
  const effectiveLookup = auth.lookupImpl
    || (auth.fetchImpl === globalThis.fetch ? (host, opts) => dns.promises.lookup(host, opts) : null);
  if (effectiveLookup) {
    const dnsCheck = await verifyPublicDnsHost(checkedUrl.url, effectiveLookup);
    if (!dnsCheck.ok) {
      return { ok: false, code: 'ssrf_blocked', detail: `Outbound request blocked by SSRF guard: ${dnsCheck.error}` };
    }
  }
  if (auth.onBeforeSend && method !== 'GET') {
    await auth.onBeforeSend({ url: checkedUrl.url, method });
  }
  try {
    const init = {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(auth.timeoutMs),
      headers: {
        Authorization: `Bearer ${auth.accessToken}`,
        Accept: 'application/json',
        ...headers,
      },
    };
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    const res = await auth.fetchImpl(checkedUrl.url, init);
    const rawText = await readResponseTextCapped(res, MAX_RESPONSE_BYTES);
    const safeText = redactSecrets(rawText, auth.secrets);
    const data = parseJsonSafe(rawText);
    if (!res || !res.ok) {
      const msg = (data && (data.detail || data.title || data.error_description || (typeof data.error === 'string' && data.error) || data.error?.message || (Array.isArray(data.errors) && data.errors[0]?.message)))
        || safeText.slice(0, 240)
        || `HTTP ${res ? res.status : 0}`;
      return {
        ok: false,
        code: classifyHttpStatus(Number(res && res.status) || 0),
        status: Number(res && res.status) || 0,
        detail: `X API error (${res ? res.status : 0}): ${redactSecrets(msg, auth.secrets)}`,
      };
    }
    return { ok: true, status: Number(res.status) || 200, data, rawText: safeText };
  } catch (err) {
    if (err && err.code === 'response_too_large') {
      return { ok: false, code: 'invalid_response', detail: 'X API response exceeded 1 MiB limit.' };
    }
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMsg = redactSecrets((err && err.message) || 'Network error', auth.secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      detail: timedOut ? `X API request timed out after ${auth.timeoutMs}ms.` : `X API request failed: ${safeMsg.slice(0, 240)}`,
    };
  }
}

function validatePost(post, ctx = {}) {
  const errors = [];
  const warnings = [];
  if (!post || typeof post !== 'object' || Array.isArray(post)) {
    return { ok: false, errors: ['Post object is required.'], error: 'Post object is required.' };
  }

  const meta = resolvePostMeta(post);
  const auth = resolveAuth(ctx);
  const text = typeof post.text === 'string' ? post.text : '';
  const postType = typeof meta.post_type === 'string' && meta.post_type.trim()
    ? meta.post_type.trim().toLowerCase()
    : 'post';
  if (!X_POST_TYPES.includes(postType)) {
    errors.push(`platform_meta.post_type must be one of: ${X_POST_TYPES.join(', ')}.`);
  }

  const isPremium = Boolean(auth.isPremium || meta.is_premium || meta.verified || post.isPremium);
  const effectiveMax = postType === 'article'
    ? X_ARTICLE_MAX_CHARS
    : (isPremium ? X_PREMIUM_MAX_CHARS : X_STANDARD_MAX_CHARS);

  if (!VISIBLE_CHAR_RE.test(text)) {
    errors.push('X post text cannot be empty.');
  } else {
    const lengthUsed = postType === 'article' || isPremium
      ? countGraphemes(text)
      : countWeightedXChars(text);
    if (lengthUsed > effectiveMax) {
      errors.push(`X ${postType === 'article' ? 'article' : 'post'} exceeds ${effectiveMax} characters (${lengthUsed}).`);
    }
  }

  let articleTitle = '';
  let articleStatus = 'published';
  let articleCover = '';
  if (postType === 'article') {
    articleTitle = typeof meta.article_title === 'string' ? meta.article_title.trim() : '';
    if (!articleTitle || CONTROL_CHARS_RE.test(articleTitle)) {
      errors.push('platform_meta.article_title is required when post_type is "article".');
    } else if (countGraphemes(articleTitle) > 200) {
      errors.push('platform_meta.article_title exceeds 200 characters.');
    }
    if (meta.article_status !== undefined && meta.article_status !== '') {
      const st = String(meta.article_status).trim().toLowerCase();
      if (!X_ARTICLE_STATUSES.includes(st)) {
        errors.push(`platform_meta.article_status must be one of: ${X_ARTICLE_STATUSES.join(', ')}.`);
      } else {
        articleStatus = st;
      }
    }
    if (meta.article_cover !== undefined && meta.article_cover !== null && meta.article_cover !== '') {
      const coverUrl = typeof meta.article_cover === 'string' ? meta.article_cover : meta.article_cover.url;
      const cCheck = validatePublicHttpsUrl(coverUrl, { label: 'platform_meta.article_cover' });
      if (!cCheck.ok) errors.push(cCheck.error);
      else articleCover = cCheck.url;
    }
  }

  const rawReplySettings = meta.reply_settings !== undefined ? meta.reply_settings : meta.who_can_reply_post;
  let replySettings = 'everyone';
  if (rawReplySettings !== undefined && rawReplySettings !== null && rawReplySettings !== '') {
    const val = String(rawReplySettings).trim();
    if (!X_REPLY_SETTINGS.includes(val)) {
      errors.push(`platform_meta.reply_settings must be one of: ${X_REPLY_SETTINGS.join(', ')}.`);
    } else {
      replySettings = val;
    }
  }

  const rawCommunity = meta.community_id !== undefined ? meta.community_id : meta.community;
  const communityRes = extractCommunityId(rawCommunity);
  if (!communityRes.ok) errors.push(communityRes.error);

  const quoteTweetId = meta.quote_tweet_id !== undefined && meta.quote_tweet_id !== null && meta.quote_tweet_id !== ''
    ? String(meta.quote_tweet_id).trim()
    : '';
  if (quoteTweetId && !/^\d{1,30}$/.test(quoteTweetId)) {
    errors.push('platform_meta.quote_tweet_id must be a numeric tweet ID.');
  }

  const { urls: mediaUrls, mediaIds, altTexts } = normalizeMediaList(post, meta);
  const totalMedia = mediaUrls.length + mediaIds.length;
  if (totalMedia > X_MAX_MEDIA) {
    errors.push(`X supports at most ${X_MAX_MEDIA} media attachments per post.`);
  }
  const validatedMediaUrls = [];
  for (const mUrl of mediaUrls) {
    const check = validatePublicHttpsUrl(mUrl, { label: 'X media URL' });
    if (!check.ok) errors.push(check.error);
    else validatedMediaUrls.push(check.url);
  }
  for (const id of mediaIds) {
    if (!/^\d{1,30}$/.test(id)) {
      errors.push(`Invalid X media_id "${id}"; expected numeric ID.`);
    }
  }
  for (let i = 0; i < altTexts.length; i++) {
    if (CONTROL_CHARS_RE.test(altTexts[i])) {
      errors.push(`X alt_text[${i}] contains disallowed control characters.`);
    } else if (countGraphemes(altTexts[i]) > X_MAX_ALT_TEXT_CHARS) {
      errors.push(`X alt_text[${i}] exceeds ${X_MAX_ALT_TEXT_CHARS} characters.`);
    }
  }

  let poll = null;
  if (meta.poll !== undefined && meta.poll !== null) {
    if (typeof meta.poll !== 'object' || Array.isArray(meta.poll)) {
      errors.push('platform_meta.poll must be an object with options and duration_minutes.');
    } else {
      const opts = Array.isArray(meta.poll.options)
        ? meta.poll.options.map((o) => (typeof o === 'string' ? o.trim() : '')).filter(Boolean)
        : [];
      if (opts.length < X_POLL_MIN_OPTIONS || opts.length > X_POLL_MAX_OPTIONS) {
        errors.push(`X poll requires between ${X_POLL_MIN_OPTIONS} and ${X_POLL_MAX_OPTIONS} options.`);
      }
      for (const opt of opts) {
        if (CONTROL_CHARS_RE.test(opt)) {
          errors.push('X poll options must not contain control characters.');
          break;
        }
        if (countGraphemes(opt) > X_POLL_MAX_OPTION_CHARS) {
          errors.push(`X poll option "${opt.slice(0, 20)}..." exceeds ${X_POLL_MAX_OPTION_CHARS} characters.`);
        }
      }
      const dur = meta.poll.duration_minutes !== undefined ? Number(meta.poll.duration_minutes) : 1440;
      if (!Number.isInteger(dur) || dur < X_POLL_MIN_DURATION_MINUTES || dur > X_POLL_MAX_DURATION_MINUTES) {
        errors.push(`X poll duration_minutes must be an integer between ${X_POLL_MIN_DURATION_MINUTES} and ${X_POLL_MAX_DURATION_MINUTES}.`);
      }
      if (totalMedia > 0) {
        errors.push('X posts cannot combine a poll with media attachments.');
      }
      poll = { options: opts, duration_minutes: dur };
    }
  }

  const threadItems = parseThreadItemsList(post.thread_items);
  if (postType === 'article' && articleStatus === 'draft' && threadItems.length > 0) {
    errors.push('X draft articles cannot include thread replies.');
  }
  const threadMax = isPremium ? X_PREMIUM_MAX_CHARS : X_STANDARD_MAX_CHARS;
  for (let i = 0; i < threadItems.length; i++) {
    const itemLen = isPremium ? countGraphemes(threadItems[i].text) : countWeightedXChars(threadItems[i].text);
    if (itemLen > threadMax) {
      errors.push(`X thread item #${i + 1} exceeds ${threadMax} characters (${itemLen}).`);
    }
    if (threadItems[i].media) {
      const mCheck = validatePublicHttpsUrl(threadItems[i].media, { label: `X thread item #${i + 1} media` });
      if (!mCheck.ok) errors.push(mCheck.error);
    }
  }

  if (!auth.accessToken) {
    warnings.push('No BYO X OAuth2 token configured — will default honestly to manual copy-paste.');
  }

  if (errors.length) {
    return { ok: false, errors, error: errors[0], warnings };
  }

  return {
    ok: true,
    errors: [],
    warnings,
    normalized: {
      text,
      postType,
      isPremium,
      effectiveMax,
      articleTitle,
      articleStatus,
      articleCover,
      replySettings,
      communityId: communityRes.id,
      quoteTweetId,
      mediaUrls: validatedMediaUrls,
      mediaIds,
      altTexts,
      poll,
      madeWithAi: Boolean(meta.made_with_ai),
      paidPartnership: Boolean(meta.paid_partnership),
      threadItems,
    },
  };
}

async function resolveMediaIdsWithAlt(auth, mediaIds, mediaUrls, altTexts) {
  const finalIds = [...mediaIds];

  for (let i = 0; i < mediaUrls.length; i++) {
    const url = mediaUrls[i];
    const uploadRes = await xFetchJson(auth, `${X_API_BASE}/media/upload`, {
      method: 'POST',
      body: {
        media_url: url,
        media_category: 'tweet_image',
      },
    });
    if (!uploadRes.ok) return uploadRes;
    const uploadedId = uploadRes.data?.data?.id || uploadRes.data?.media_id_string || uploadRes.data?.id;
    if (!uploadedId) {
      return { ok: false, code: 'invalid_response', detail: 'X media upload did not return a media ID.' };
    }
    finalIds.push(String(uploadedId));
  }

  for (let i = 0; i < finalIds.length; i++) {
    const alt = altTexts[i];
    if (alt) {
      const metaRes = await xFetchJson(auth, `${X_API_BASE}/media/metadata`, {
        method: 'POST',
        body: {
          id: finalIds[i],
          metadata: {
            alt_text: { text: alt },
          },
        },
      });
      if (!metaRes.ok) return metaRes;
    }
  }

  return { ok: true, mediaIds: finalIds };
}

async function publishThreadItem(ctx, parentId, item) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) return manualFallbackResult('thread publishing');

  const cleanParent = String(parentId || '').trim();
  if (!/^\d{1,30}$/.test(cleanParent)) {
    return { ok: false, state: 'failed', platform: 'x', code: 'invalid_post', detail: 'Valid numeric parent tweet ID is required for X thread replies.' };
  }
  const normalizedItem = typeof item === 'string' ? { text: item } : (item || {});
  const text = typeof normalizedItem.text === 'string' ? normalizedItem.text : '';
  if (!VISIBLE_CHAR_RE.test(text)) {
    return { ok: false, state: 'failed', platform: 'x', code: 'caption_empty', detail: 'X thread reply text cannot be empty.' };
  }
  const maxLen = auth.isPremium ? X_PREMIUM_MAX_CHARS : X_STANDARD_MAX_CHARS;
  const used = auth.isPremium ? countGraphemes(text) : countWeightedXChars(text);
  if (used > maxLen) {
    return { ok: false, state: 'failed', platform: 'x', code: 'caption_too_long', detail: `X thread reply exceeds ${maxLen} characters (${used}).` };
  }

  const mediaUrls = [];
  if (typeof normalizedItem.media === 'string' && normalizedItem.media.trim()) {
    const c = validatePublicHttpsUrl(normalizedItem.media.trim(), { label: 'X reply media URL' });
    if (!c.ok) return { ok: false, state: 'failed', platform: 'x', code: 'invalid_post', detail: c.error };
    mediaUrls.push(c.url);
  }
  if (Array.isArray(normalizedItem.mediaUrls)) {
    for (const u of normalizedItem.mediaUrls) {
      const c = validatePublicHttpsUrl(u, { label: 'X reply media URL' });
      if (!c.ok) return { ok: false, state: 'failed', platform: 'x', code: 'invalid_post', detail: c.error };
      if (!mediaUrls.includes(c.url)) mediaUrls.push(c.url);
    }
  }
  const mediaIds = Array.isArray(normalizedItem.mediaIds) ? normalizedItem.mediaIds.map(String) : [];
  const altTexts = normalizedItem.altText ? [String(normalizedItem.altText).trim()] : [];

  const mediaRes = await resolveMediaIdsWithAlt(auth, mediaIds, mediaUrls, altTexts);
  if (!mediaRes.ok) {
    return { ok: false, state: 'failed', platform: 'x', code: mediaRes.code, detail: mediaRes.detail };
  }

  const payload = {
    text,
    reply: { in_reply_to_tweet_id: cleanParent },
  };
  if (mediaRes.mediaIds.length > 0) {
    payload.media = { media_ids: mediaRes.mediaIds };
  }

  const res = await xFetchJson(auth, `${X_API_BASE}/tweets`, { method: 'POST', body: payload });
  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'x', code: res.code, detail: res.detail };
  }
  const tweetId = String(res.data?.data?.id || '').trim();
  if (!tweetId) {
    return { ok: false, state: 'failed', platform: 'x', code: 'invalid_response', detail: 'X API did not return a reply tweet ID.' };
  }
  const postUrl = `https://x.com/i/web/status/${tweetId}`;
  return {
    ok: true,
    state: 'published',
    platform: 'x',
    provider: 'byo:x',
    provider_post_id: tweetId,
    provider_post_url: postUrl,
    detail: `Published X thread reply | provider_post_id: ${tweetId} | provider_post_url: ${postUrl}`,
    receipt: { tweet_id: tweetId, in_reply_to: cleanParent, media_ids: mediaRes.mediaIds },
  };
}

async function postComment(ctx, postId, text) {
  return publishThreadItem(ctx, postId, { text });
}

async function publish(ctx, post) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return manualFallbackResult('BYO X publishing');
  }

  const check = validatePost(post, ctx);
  if (!check.ok) {
    return {
      ok: false,
      state: 'failed',
      platform: 'x',
      code: 'invalid_post',
      detail: check.error,
      errors: check.errors,
    };
  }

  const norm = check.normalized;
  const mediaRes = await resolveMediaIdsWithAlt(auth, norm.mediaIds, norm.mediaUrls, norm.altTexts);
  if (!mediaRes.ok) {
    return { ok: false, state: 'failed', platform: 'x', code: mediaRes.code, detail: mediaRes.detail };
  }

  const payload = { text: norm.text };
  if (norm.replySettings && norm.replySettings !== 'everyone') {
    payload.reply_settings = norm.replySettings;
  }
  if (norm.communityId) {
    payload.community_id = norm.communityId;
  }
  if (norm.quoteTweetId) {
    payload.quote_tweet_id = norm.quoteTweetId;
  }
  if (norm.poll) {
    payload.poll = {
      options: norm.poll.options,
      duration_minutes: norm.poll.duration_minutes,
    };
  }
  if (mediaRes.mediaIds.length > 0) {
    payload.media = { media_ids: mediaRes.mediaIds };
  }
  if (norm.postType === 'article') {
    payload.article = {
      title: norm.articleTitle,
      status: norm.articleStatus,
      ...(norm.articleCover ? { cover_url: norm.articleCover } : {}),
    };
  }

  const res = await xFetchJson(auth, `${X_API_BASE}/tweets`, { method: 'POST', body: payload });
  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'x', code: res.code, detail: res.detail };
  }

  const tweetId = String(res.data?.data?.id || '').trim();
  if (!tweetId) {
    return { ok: false, state: 'failed', platform: 'x', code: 'invalid_response', detail: 'X API did not return a tweet ID.' };
  }

  const delayMins = Number(post.thread_delay_minutes || 0);
  const threadIds = [];
  if (delayMins <= 0 && norm.threadItems.length > 0) {
    let prevId = tweetId;
    for (const item of norm.threadItems) {
      const replyRes = await publishThreadItem(ctx, prevId, item);
      if (replyRes.ok) {
        threadIds.push(replyRes.provider_post_id);
        prevId = replyRes.provider_post_id;
      } else {
        break;
      }
    }
  }

  const postUrl = `https://x.com/i/web/status/${tweetId}`;
  return {
    ok: true,
    state: 'published',
    platform: 'x',
    provider: 'byo:x',
    provider_post_id: tweetId,
    provider_post_url: postUrl,
    detail: `Published via BYO X OAuth2 (${norm.postType})${threadIds.length ? ` + ${threadIds.length} thread reply(ies)` : ''} | provider_post_id: ${tweetId} | provider_post_url: ${postUrl}`,
    receipt: {
      tweet_id: tweetId,
      post_type: norm.postType,
      community_id: norm.communityId || null,
      reply_settings: norm.replySettings,
      media_ids: mediaRes.mediaIds,
      thread_tweet_ids: threadIds,
    },
  };
}

async function resolveAuthenticatedUserId(auth) {
  if (auth.userId && /^\d{1,30}$/.test(auth.userId)) {
    return { ok: true, userId: auth.userId };
  }
  const meRes = await xFetchJson(auth, `${X_API_BASE}/users/me`, { method: 'GET' });
  if (!meRes.ok) return meRes;
  const uid = String(meRes.data?.data?.id || '').trim();
  if (!uid) return { ok: false, code: 'invalid_response', detail: 'X /2/users/me did not return a user ID.' };
  return { ok: true, userId: uid };
}

async function repost(ctx, postId, opts = {}) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) return manualFallbackResult('reposting/quoting');

  const cleanPostId = String(postId || '').trim();
  if (!/^\d{1,30}$/.test(cleanPostId)) {
    return { ok: false, state: 'failed', platform: 'x', code: 'invalid_post', detail: 'Valid numeric tweet ID is required to repost or quote.' };
  }

  if (opts && typeof opts.quoteText === 'string' && VISIBLE_CHAR_RE.test(opts.quoteText)) {
    const maxLen = auth.isPremium ? X_PREMIUM_MAX_CHARS : X_STANDARD_MAX_CHARS;
    const used = auth.isPremium ? countGraphemes(opts.quoteText) : countWeightedXChars(opts.quoteText);
    if (used > maxLen) {
      return { ok: false, state: 'failed', platform: 'x', code: 'caption_too_long', detail: `X quote text exceeds ${maxLen} characters (${used}).` };
    }
    const qRes = await xFetchJson(auth, `${X_API_BASE}/tweets`, {
      method: 'POST',
      body: { text: opts.quoteText, quote_tweet_id: cleanPostId },
    });
    if (!qRes.ok) return { ok: false, state: 'failed', platform: 'x', code: qRes.code, detail: qRes.detail };
    const qId = String(qRes.data?.data?.id || '').trim();
    const postUrl = `https://x.com/i/web/status/${qId}`;
    return {
      ok: true,
      state: 'published',
      platform: 'x',
      provider: 'byo:x',
      action: 'quote',
      provider_post_id: qId,
      provider_post_url: postUrl,
      detail: `Quoted X post ${cleanPostId} | provider_post_id: ${qId}`,
    };
  }

  const userRes = await resolveAuthenticatedUserId(auth);
  if (!userRes.ok) return { ok: false, state: 'failed', platform: 'x', code: userRes.code, detail: userRes.detail };

  const rtRes = await xFetchJson(auth, `${X_API_BASE}/users/${encodeURIComponent(userRes.userId)}/retweets`, {
    method: 'POST',
    body: { tweet_id: cleanPostId },
  });
  if (!rtRes.ok) return { ok: false, state: 'failed', platform: 'x', code: rtRes.code, detail: rtRes.detail };
  return {
    ok: true,
    state: 'published',
    platform: 'x',
    provider: 'byo:x',
    action: 'repost',
    retweeted: Boolean(rtRes.data?.data?.retweeted ?? true),
    provider_post_id: cleanPostId,
    provider_post_url: `https://x.com/i/web/status/${cleanPostId}`,
    detail: `Reposted X tweet ${cleanPostId}.`,
  };
}

function numOrNull(v) {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

async function fetchPostAnalytics(ctx, releaseId) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) return manualFallbackResult('post analytics');

  const cleanId = String(releaseId || '').trim();
  if (!/^\d{1,30}$/.test(cleanId)) {
    return { ok: false, platform: 'x', code: 'invalid_post', detail: 'Valid numeric tweet ID is required for X post analytics.' };
  }

  const url = `${X_API_BASE}/tweets/${encodeURIComponent(cleanId)}?tweet.fields=`;
  let res = await xFetchJson(auth, `${url}public_metrics,non_public_metrics,organic_metrics,created_at`, { method: 'GET' });
  // X gives the private numbers only for the last 30 days and refuses the whole question after that.
  if (res.code !== 'rate_limited' && !(res.ok && res.data?.data?.public_metrics)) {
    const open = await xFetchJson(auth, `${url}public_metrics,created_at`, { method: 'GET' });
    if (open.ok || !res.ok) res = open;
  }
  if (!res.ok) return { ok: false, platform: 'x', code: res.code, detail: res.detail };

  const tweet = res.data?.data || {};
  const pub = tweet.public_metrics || {};
  const nonPub = tweet.non_public_metrics || {};
  const org = tweet.organic_metrics || {};

  const impressions = numOrNull(nonPub.impression_count) ?? numOrNull(org.impression_count) ?? numOrNull(pub.impression_count);
  const likes = numOrNull(pub.like_count) ?? numOrNull(org.like_count);
  const comments = numOrNull(pub.reply_count) ?? numOrNull(org.reply_count);
  const reposts = numOrNull(pub.retweet_count) ?? numOrNull(org.retweet_count);
  const quotes = numOrNull(pub.quote_count);
  const bookmarks = numOrNull(pub.bookmark_count);
  const clicks = numOrNull(nonPub.url_link_clicks) ?? numOrNull(org.url_link_clicks);
  const engagements = [likes, comments, reposts, quotes, bookmarks]
    .filter((n) => n !== null)
    .reduce((acc, n) => acc + n, 0);
  const hasAnyEngagement = [likes, comments, reposts, quotes, bookmarks].some((n) => n !== null);
  const engagementRate = impressions !== null && impressions > 0 && hasAnyEngagement
    ? Number(((engagements / impressions) * 100).toFixed(2))
    : null;

  return {
    ok: true,
    platform: 'x',
    releaseId: cleanId,
    metrics: {
      impressions,
      views: impressions,
      likes,
      comments,
      reposts,
      shares: reposts,
      quotes,
      bookmarks,
      clicks,
      engagementRate,
    },
  };
}

async function fetchAccountAnalytics(ctx, days = 30) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) return manualFallbackResult('account analytics');

  const periodDays = Number.isInteger(days) && days > 0 ? days : 30;
  const userPath = auth.userId && /^\d{1,30}$/.test(auth.userId)
    ? `${X_API_BASE}/users/${encodeURIComponent(auth.userId)}`
    : `${X_API_BASE}/users/me`;
  const res = await xFetchJson(auth, `${userPath}?user.fields=public_metrics,verified`, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'x', code: res.code, detail: res.detail };

  const m = res.data?.data?.public_metrics || {};
  return {
    ok: true,
    platform: 'x',
    periodDays,
    metrics: {
      followers: numOrNull(m.followers_count),
      following: numOrNull(m.following_count),
      posts: numOrNull(m.tweet_count),
      listed: numOrNull(m.listed_count),
      impressions: null,
      clicks: null,
      engagements: null,
    },
    series: [],
  };
}

async function searchMentions(ctx, query) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) return manualFallbackResult('@mentions lookup');

  const cleaned = String(query || '').trim().replace(/^@+/, '');
  if (!cleaned || !/^[A-Za-z0-9_]{1,15}$/.test(cleaned)) {
    return { ok: false, platform: 'x', code: 'validation_error', detail: 'X handle query must be 1-15 alphanumeric or underscore characters.' };
  }

  const url = `${X_API_BASE}/users/by/username/${encodeURIComponent(cleaned)}?user.fields=name,username,profile_image_url,verified`;
  const res = await xFetchJson(auth, url, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'x', code: res.code, detail: res.detail };

  const u = res.data?.data;
  if (!u || !u.id) {
    return { ok: true, platform: 'x', mentions: [] };
  }
  return {
    ok: true,
    platform: 'x',
    mentions: [
      {
        id: String(u.id),
        username: String(u.username || cleaned),
        handle: `@${String(u.username || cleaned)}`,
        name: String(u.name || u.username || cleaned),
        avatar: typeof u.profile_image_url === 'string' ? u.profile_image_url : null,
        verified: Boolean(u.verified),
      },
    ],
  };
}

async function triggerTool(ctx, method, params = {}) {
  switch (method) {
    case 'searchMentions':
      return searchMentions(ctx, params.query || params.username || params.q || '');
    case 'verifyUser': {
      const auth = resolveAuth(ctx);
      if (!auth.accessToken) return manualFallbackResult('account verification');
      const res = await xFetchJson(auth, `${X_API_BASE}/users/me?user.fields=username,name,verified,public_metrics`, { method: 'GET' });
      if (!res.ok) return { ok: false, platform: 'x', code: res.code, detail: res.detail };
      return { ok: true, platform: 'x', user: res.data?.data || null };
    }
    default:
      return { ok: false, platform: 'x', code: 'unsupported_tool', detail: `Unsupported X tool "${method}".` };
  }
}

const xByoAdapter = Object.freeze({
  id: 'x',
  adapterId: 'x-byo',
  name: 'X (Twitter)',
  label: 'X (Twitter)',
  tier: 4,
  authMode: 'manual_or_byo_oauth2',
  manualDefault: true,
  byoRequired: true,
  cost: 'Manual copy-paste default ($0) or BYO X OAuth2 PKCE pay-per-use credits ($0.015-$0.200/post)',
  editorMode: 'html',
  maxChars: X_STANDARD_MAX_CHARS,
  limits: Object.freeze({
    maxChars: X_STANDARD_MAX_CHARS,
    maxCharsPremium: X_PREMIUM_MAX_CHARS,
    maxCharsArticle: X_ARTICLE_MAX_CHARS,
    maxMedia: X_MAX_MEDIA,
    maxAltTextChars: X_MAX_ALT_TEXT_CHARS,
    minPollOptions: X_POLL_MIN_OPTIONS,
    maxPollOptions: X_POLL_MAX_OPTIONS,
    maxPollOptionChars: X_POLL_MAX_OPTION_CHARS,
    minPollDurationMinutes: X_POLL_MIN_DURATION_MINUTES,
    maxPollDurationMinutes: X_POLL_MAX_DURATION_MINUTES,
  }),
  requiredScopes: Object.freeze([
    'tweet.read',
    'tweet.write',
    'users.read',
    'offline.access',
    'media.write',
  ]),
  oauthConfig: Object.freeze({
    authorizeUrl: 'https://x.com/i/oauth2/authorize',
    tokenUrl: 'https://api.x.com/2/oauth2/token',
    revokeUrl: 'https://api.x.com/2/oauth2/revoke',
    pkce: true,
    codeChallengeMethod: 'S256',
    byoOnly: true,
    manualDefault: true,
  }),
  platformMetaSchema: Object.freeze({
    type: 'object',
    additionalProperties: false,
    properties: {
      post_type: { type: 'string', enum: [...X_POST_TYPES], title: 'Post Type (post or article)' },
      article_title: { type: 'string', maxLength: 200, title: 'Article Title' },
      article_status: { type: 'string', enum: [...X_ARTICLE_STATUSES], title: 'Article Status' },
      article_cover: { type: 'string', format: 'uri', maxLength: 2048, title: 'Article Cover Image URL' },
      reply_settings: { type: 'string', enum: [...X_REPLY_SETTINGS], title: 'Who Can Reply' },
      community_id: { type: 'string', maxLength: 128, title: 'X Community ID or URL' },
      quote_tweet_id: { type: 'string', maxLength: 30, title: 'Quote Tweet ID' },
      alt_text: { type: 'string', maxLength: X_MAX_ALT_TEXT_CHARS, title: 'Image Alt Text' },
      alt_texts: { type: 'array', items: { type: 'string', maxLength: X_MAX_ALT_TEXT_CHARS }, maxItems: X_MAX_MEDIA, title: 'Per-Image Alt Texts' },
      media_ids: { type: 'array', items: { type: 'string', maxLength: 30 }, maxItems: X_MAX_MEDIA, title: 'Pre-uploaded Media IDs' },
      poll: {
        type: 'object',
        properties: {
          options: { type: 'array', items: { type: 'string', maxLength: X_POLL_MAX_OPTION_CHARS }, minItems: X_POLL_MIN_OPTIONS, maxItems: X_POLL_MAX_OPTIONS },
          duration_minutes: { type: 'integer', minimum: X_POLL_MIN_DURATION_MINUTES, maximum: X_POLL_MAX_DURATION_MINUTES },
        },
        title: 'Poll',
      },
      made_with_ai: { type: 'boolean', title: 'Made with AI' },
      paid_partnership: { type: 'boolean', title: 'Paid Partnership' },
      is_premium: { type: 'boolean', title: 'X Premium / Verified (25,000 char limit)' },
    },
  }),
  countWeightedXChars,
  validatePost,
  publish,
  publishThreadItem,
  postComment,
  repost,
  triggerTool,
  fetchAccountAnalytics,
  fetchPostAnalytics,
  searchMentions,
});

module.exports = xByoAdapter;
