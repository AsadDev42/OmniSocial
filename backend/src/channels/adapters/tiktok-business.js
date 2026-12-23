'use strict';

// OmniSocial Tier-2 Native OAuth2 Adapter: TikTok Business API (PZ-010)
// Supports 2,200c Video / 4,000c Photo captions, up to 35-photo carousels,
// Commercial Music Library attachment + audio/video volume mix (0–100), Location POI tagging,
// two-phase status polling (checkPostStatus), musicSearch & locationSearch tools,
// fetchMissingReleases (PZ-042), and Account (7/30d) + Post Insights Analytics.
// Pure Node (zero external deps, SSRF-safe, secret-redacting).

const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');

const TIKTOK_BIZ_API_BASE = 'https://business-api.tiktok.com/open_api/v1.3';
const ALLOWED_API_HOSTS = new Set(['business-api.tiktok.com']);

const MAX_VIDEO_CHARS = 2200;
const MAX_PHOTO_CHARS = 4000;
const MAX_TITLE_CHARS = 90;
const MAX_PHOTOS = 35;
const MAX_META_BYTES = 16384;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 15000;

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm)(?:[?#].*)?$/i;

const PRIVACY_LEVELS = Object.freeze([
  'PUBLIC_TO_EVERYONE',
  'MUTUAL_FOLLOW_FRIENDS',
  'FOLLOWER_OF_CREATOR',
  'SELF_ONLY',
]);

const REQUIRED_SCOPES = Object.freeze([
  'user.info.basic',
  'user.info.stats',
  'video.publish',
  'video.list',
  'biz.creator.info',
  'biz.creator.insights',
]);

const OAUTH_CONFIG = Object.freeze({
  provider: 'tiktok-business',
  authorizeUrl: 'https://www.tiktok.com/v2/auth/authorize/',
  tokenUrl: `${TIKTOK_BIZ_API_BASE}/tt_user/oauth2/token/`,
  refreshUrl: `${TIKTOK_BIZ_API_BASE}/tt_user/oauth2/refresh_token/`,
  pkce: true,
  multiAdd: false,
  scopeSeparator: ',',
  envClientIdKey: 'OMNI_OAUTH_TIKTOK_BUSINESS_CLIENT_ID',
  envClientSecretKey: 'OMNI_OAUTH_TIKTOK_BUSINESS_CLIENT_SECRET',
  scopes: REQUIRED_SCOPES,
  tokenPlacement: 'custom_header',
  tokenHeaderName: 'Access-Token',
});

const PLATFORM_META_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    title: { type: 'string', maxLength: MAX_TITLE_CHARS, title: 'Photo Carousel Title (<=90 chars)' },
    content_posting_method: { type: 'string', enum: ['DIRECT_POST', 'UPLOAD'], title: 'Posting Method' },
    privacy_level: { type: 'string', enum: PRIVACY_LEVELS, title: 'Privacy Level' },
    disable_duet: { type: 'boolean', title: 'Disable Duet' },
    disable_stitch: { type: 'boolean', title: 'Disable Stitch' },
    disable_comment: { type: 'boolean', title: 'Disable Comments' },
    auto_add_music: { type: 'boolean', title: 'Auto-Add Music (Photo Mode)' },
    brand_content_toggle: { type: 'boolean', title: 'Paid Partnership / Branded Content' },
    brand_organic_toggle: { type: 'boolean', title: 'Your Brand Disclosure' },
    video_made_with_ai: { type: 'boolean', title: 'AI-Generated Content Disclosure' },
    video_cover_timestamp_ms: { type: 'integer', minimum: 0, title: 'Video Cover Offset (ms)' },
    photo_cover_index: { type: 'integer', minimum: 0, title: 'Photo Cover Index' },
    music: {
      type: 'object',
      additionalProperties: false,
      title: 'Commercial Music Track & Volume Mix',
      properties: {
        id: { type: 'string', maxLength: 128 },
        title: { type: 'string', maxLength: 200 },
        artist: { type: 'string', maxLength: 200 },
        image: { type: 'string', format: 'uri', maxLength: 2048 },
        audio_volume: { type: 'integer', minimum: 0, maximum: 100 },
        video_volume: { type: 'integer', minimum: 0, maximum: 100 },
      },
    },
    location: {
      type: 'object',
      additionalProperties: false,
      title: 'Location POI Tag',
      properties: {
        id: { type: 'string', maxLength: 128 },
        name: { type: 'string', maxLength: 200 },
        address: { type: 'string', maxLength: 300 },
      },
    },
  },
});

const META_ALIASES = Object.freeze({
  contentPostingMethod: 'content_posting_method',
  privacyLevel: 'privacy_level',
  disableDuet: 'disable_duet',
  disableStitch: 'disable_stitch',
  disableComment: 'disable_comment',
  autoAddMusic: 'auto_add_music',
  brandContentToggle: 'brand_content_toggle',
  brandOrganicToggle: 'brand_organic_toggle',
  videoMadeWithAi: 'video_made_with_ai',
  made_with_ai: 'video_made_with_ai',
  madeWithAi: 'video_made_with_ai',
  videoCoverTimestampMs: 'video_cover_timestamp_ms',
  photoCoverIndex: 'photo_cover_index',
});

function collectSecrets(ctx = {}) {
  const raw = [
    ctx.accessToken,
    ctx.refreshToken,
    ctx.clientSecret,
    ctx.token,
    ctx.credentials && ctx.credentials.accessToken,
    ctx.credentials && ctx.credentials.refreshToken,
    ctx.credentials && ctx.credentials.clientSecret,
    ctx.config && ctx.config.accessToken,
  ].filter((v) => typeof v === 'string' && v.length >= 4);
  const out = [];
  for (const s of raw) {
    out.push(s);
    try {
      const enc = encodeURIComponent(s);
      if (enc && enc !== s) out.push(enc);
    } catch { /* ignore */ }
  }
  return out;
}

function redactSecrets(text, secrets = []) {
  let out = String(text ?? '');
  const ordered = [...new Set(secrets.filter((s) => typeof s === 'string' && s.length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const s of ordered) {
    if (out.includes(s)) out = out.split(s).join('[redacted]');
  }
  out = out.replace(/(Access-Token[:=]\s*)[A-Za-z0-9._~+/=-]{6,}/gi, '$1[redacted]');
  out = out.replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{6,}/gi, '$1[redacted]');
  return out;
}

function resolveAccessToken(ctx = {}) {
  return String(
    ctx.accessToken
    || ctx.token
    || (ctx.credentials && ctx.credentials.accessToken)
    || (ctx.config && ctx.config.accessToken)
    || ''
  ).trim();
}

function resolveBusinessId(ctx = {}) {
  return String(
    ctx.businessId
    || ctx.accountId
    || ctx.externalAccountId
    || (ctx.credentials && (ctx.credentials.businessId || ctx.credentials.accountId))
    || (ctx.config && (ctx.config.businessId || ctx.config.accountId))
    || ''
  ).trim();
}

function sanitizeIdSegment(val, label) {
  const s = String(val || '').trim();
  if (!s || !/^[A-Za-z0-9._:-]{1,160}$/.test(s)) return { ok: false, error: `Invalid ${label}.` };
  return { ok: true, value: s };
}

function clampTimeout(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n)) return DEFAULT_TIMEOUT_MS;
  return Math.max(100, Math.min(60000, Math.floor(n)));
}

async function readResponseTextCapped(res, maxBytes = MAX_RESPONSE_BYTES) {
  if (!res) return '';
  if (typeof res.text === 'function') {
    const txt = await res.text();
    return Buffer.byteLength(txt, 'utf8') > maxBytes ? txt.slice(0, maxBytes) : txt;
  }
  if (typeof res.json === 'function') return JSON.stringify(await res.json());
  return '';
}

async function safeTikTokBizRequest(ctx, { method = 'GET', path, query = null, body = null } = {}) {
  const secrets = collectSecrets(ctx);
  const fetchImpl = (ctx && typeof ctx.fetchImpl === 'function') ? ctx.fetchImpl : globalThis.fetch;
  if (typeof fetchImpl !== 'function') return { ok: false, code: 'invalid_config', error: 'No fetch implementation available.' };
  const token = resolveAccessToken(ctx);
  if (!token) return { ok: false, code: 'invalid_config', error: 'TikTok Business OAuth2 accessToken is required.' };

  const urlObj = new URL(`${TIKTOK_BIZ_API_BASE}${path.startsWith('/') ? path : `/${path}`}`);
  if (!ALLOWED_API_HOSTS.has(urlObj.hostname.toLowerCase())) {
    return { ok: false, code: 'ssrf_blocked', error: `Blocked TikTok Business API host "${urlObj.hostname}".` };
  }
  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') urlObj.searchParams.set(k, String(v));
    }
  }

  const targetUrl = urlObj.toString();
  const urlCheck = validatePublicHttpsUrl(targetUrl, { label: 'TikTok Business API URL' });
  if (!urlCheck.ok) return { ok: false, code: 'ssrf_blocked', error: redactSecrets(urlCheck.error, secrets) };
  if (ctx && typeof ctx.lookupImpl === 'function') {
    const dnsCheck = await verifyPublicDnsHost(targetUrl, ctx.lookupImpl);
    if (!dnsCheck.ok) return { ok: false, code: 'ssrf_blocked', error: redactSecrets(dnsCheck.error, secrets) };
  }

  const headers = {
    'Access-Token': token,
    Accept: 'application/json',
  };
  let payload;
  if (body !== null && body !== undefined && method !== 'GET') {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), clampTimeout(ctx && ctx.timeoutMs));
  if (typeof timer.unref === 'function') timer.unref();

  try {
    const res = await fetchImpl(targetUrl, {
      method,
      headers,
      body: payload,
      redirect: 'error',
      signal: controller.signal,
    });
    const rawText = await readResponseTextCapped(res);
    let data = null;
    if (rawText) {
      try { data = JSON.parse(rawText); } catch { data = { raw: rawText }; }
    }
    const status = typeof res.status === 'number' ? res.status : (res.ok ? 200 : 500);
    const bizCode = data && typeof data.code === 'number' ? data.code : 0;
    if (!res.ok || bizCode !== 0) {
      const apiMsg = (data && data.message) || rawText || `HTTP ${status}`;
      const code = status === 401 || bizCode === 40105
        ? 'auth_expired'
        : (status === 429 || bizCode === 40100 ? 'rate_limited' : 'upstream_error');
      return { ok: false, code, status, apiCode: bizCode, error: redactSecrets(`TikTok Business API error (${status}/${bizCode}): ${apiMsg}`, secrets) };
    }
    return { ok: true, status, data: (data && data.data) || data || {} };
  } catch (err) {
    const msg = err && err.name === 'AbortError'
      ? 'TikTok Business API request timed out.'
      : (err && err.message ? err.message : 'Network error calling TikTok Business API.');
    return { ok: false, code: 'network_error', error: redactSecrets(msg, secrets) };
  } finally {
    clearTimeout(timer);
  }
}

function normalizeMediaList(post) {
  const items = [];
  const rawList = Array.isArray(post.media)
    ? post.media
    : (Array.isArray(post.mediaUrls) ? post.mediaUrls : (Array.isArray(post.attachments) ? post.attachments : null));

  if (rawList) {
    for (const entry of rawList) {
      if (typeof entry === 'string' && entry.trim()) {
        const url = entry.trim();
        items.push({ url, type: VIDEO_EXT_RE.test(url) ? 'video' : 'image' });
      } else if (entry && typeof entry === 'object' && typeof entry.url === 'string' && entry.url.trim()) {
        const url = entry.url.trim();
        const rawType = String(entry.type || entry.mediaType || entry.mime || '').toLowerCase();
        items.push({ url, type: rawType.includes('video') || VIDEO_EXT_RE.test(url) ? 'video' : 'image' });
      }
    }
  } else if (typeof post.media === 'string' && post.media.trim()) {
    const url = post.media.trim();
    items.push({ url, type: VIDEO_EXT_RE.test(url) ? 'video' : 'image' });
  }
  return items;
}

function parseRawMeta(post) {
  const raw = post.platform_meta !== undefined ? post.platform_meta : post.platformMeta;
  if (raw === undefined || raw === null || raw === '') return { ok: true, obj: {} };
  let obj = raw;
  if (typeof raw === 'string') {
    if (Buffer.byteLength(raw, 'utf8') > MAX_META_BYTES) return { ok: false, error: 'platform_meta exceeds 16KB limit.' };
    try { obj = JSON.parse(raw); } catch { return { ok: false, error: 'platform_meta must be valid JSON.' }; }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, error: 'platform_meta must be a JSON object.' };
  for (const k of Object.keys(obj)) {
    if (DANGEROUS_KEYS.has(k)) return { ok: false, error: `platform_meta contains forbidden key "${k}".` };
  }
  if (Buffer.byteLength(JSON.stringify(obj), 'utf8') > MAX_META_BYTES) return { ok: false, error: 'platform_meta exceeds 16KB limit.' };
  return { ok: true, obj };
}

function validatePost(post) {
  if (!post || typeof post !== 'object' || Array.isArray(post)) {
    return { ok: false, code: 'invalid_post', error: 'Post must be an object.', errors: ['Post must be an object.'] };
  }
  const metaRes = parseRawMeta(post);
  if (!metaRes.ok) return { ok: false, code: 'invalid_post', error: metaRes.error, errors: [metaRes.error] };

  const errors = [];
  const meta = {};
  const allowedProps = PLATFORM_META_SCHEMA.properties;

  for (const [rawKey, rawVal] of Object.entries(metaRes.obj)) {
    if (rawVal === undefined || rawVal === null || rawVal === '') continue;
    if (rawKey === 'duet' || rawKey === 'stitch' || rawKey === 'comment') {
      if (typeof rawVal !== 'boolean') errors.push(`platform_meta.${rawKey} must be a boolean.`);
      else meta[`disable_${rawKey}`] = !rawVal;
      continue;
    }

    const key = Object.hasOwn(allowedProps, rawKey)
      ? rawKey
      : (Object.hasOwn(META_ALIASES, rawKey) ? META_ALIASES[rawKey] : null);
    if (!key) {
      errors.push(`Unsupported platform_meta field "${rawKey}" for TikTok Business.`);
      continue;
    }

    if (key === 'title') {
      if (typeof rawVal !== 'string' || CONTROL_CHARS_RE.test(rawVal) || countGraphemes(rawVal.trim()) > MAX_TITLE_CHARS) {
        errors.push(`TikTok Business photo title must be <= ${MAX_TITLE_CHARS} characters.`);
      } else meta.title = rawVal.trim();
    } else if (key === 'content_posting_method') {
      const v = String(rawVal).trim().toUpperCase();
      if (!allowedProps.content_posting_method.enum.includes(v)) errors.push('platform_meta.content_posting_method must be DIRECT_POST or UPLOAD.');
      else meta.content_posting_method = v;
    } else if (key === 'privacy_level') {
      const v = String(rawVal).trim().toUpperCase();
      if (!PRIVACY_LEVELS.includes(v)) errors.push(`platform_meta.privacy_level must be one of: ${PRIVACY_LEVELS.join(', ')}.`);
      else meta.privacy_level = v;
    } else if (key === 'auto_add_music') {
      if (typeof rawVal === 'boolean') meta.auto_add_music = rawVal;
      else if (rawVal === 'yes' || rawVal === 'no') meta.auto_add_music = rawVal === 'yes';
      else errors.push('platform_meta.auto_add_music must be a boolean.');
    } else if (
      key === 'disable_duet' || key === 'disable_stitch' || key === 'disable_comment'
      || key === 'brand_content_toggle' || key === 'brand_organic_toggle' || key === 'video_made_with_ai'
    ) {
      if (typeof rawVal !== 'boolean') errors.push(`platform_meta.${key} must be a boolean.`);
      else meta[key] = rawVal;
    } else if (key === 'video_cover_timestamp_ms' || key === 'photo_cover_index') {
      const n = Number(rawVal);
      if (!Number.isSafeInteger(n) || n < 0) errors.push(`platform_meta.${key} must be a non-negative integer.`);
      else meta[key] = n;
    } else if (key === 'music') {
      if (!rawVal || typeof rawVal !== 'object' || Array.isArray(rawVal)) {
        errors.push('platform_meta.music must be an object.');
      } else {
        const music = {};
        if (typeof rawVal.id !== 'string' || !rawVal.id.trim()) errors.push('platform_meta.music.id is required.');
        else music.id = rawVal.id.trim();
        if (rawVal.title !== undefined) music.title = String(rawVal.title).trim().slice(0, 200);
        if (rawVal.artist !== undefined) music.artist = String(rawVal.artist).trim().slice(0, 200);
        if (rawVal.image !== undefined && rawVal.image !== '') {
          const imgCheck = validatePublicHttpsUrl(rawVal.image, { label: 'platform_meta.music.image' });
          if (!imgCheck.ok) errors.push(imgCheck.error);
          else music.image = imgCheck.url;
        }
        for (const volKey of ['audio_volume', 'video_volume']) {
          if (rawVal[volKey] !== undefined) {
            const n = Number(rawVal[volKey]);
            if (!Number.isInteger(n) || n < 0 || n > 100) {
              errors.push(`platform_meta.music.${volKey} must be an integer between 0 and 100.`);
            } else music[volKey] = n;
          }
        }
        meta.music = music;
      }
    } else if (key === 'location') {
      if (!rawVal || typeof rawVal !== 'object' || Array.isArray(rawVal)) {
        errors.push('platform_meta.location must be an object.');
      } else if (typeof rawVal.id !== 'string' || !rawVal.id.trim()) {
        errors.push('platform_meta.location.id is required.');
      } else {
        meta.location = {
          id: rawVal.id.trim(),
          name: rawVal.name ? String(rawVal.name).trim().slice(0, 200) : '',
          address: rawVal.address ? String(rawVal.address).trim().slice(0, 300) : '',
        };
      }
    }
  }

  const media = normalizeMediaList(post);
  if (media.length === 0) {
    errors.push('TikTok Business requires either 1 video or 1–35 photos.');
  }
  const videoCount = media.filter((m) => m.type === 'video').length;
  const imageCount = media.filter((m) => m.type === 'image').length;
  if (videoCount > 0 && imageCount > 0) errors.push('TikTok Business cannot mix videos and photos in a single post.');
  if (videoCount > 1) errors.push('TikTok Business accepts at most 1 video per post.');
  if (imageCount > MAX_PHOTOS) errors.push(`TikTok Business supports at most ${MAX_PHOTOS} photos in a carousel.`);

  for (let i = 0; i < media.length; i++) {
    const checked = validatePublicHttpsUrl(media[i].url, { label: `media[${i}].url` });
    if (!checked.ok) errors.push(checked.error);
    else media[i].url = checked.url;
  }

  // TikTok Business character limit is 2,200 for video and 4,000 for photo carousels!
  const mode = imageCount > 0 ? 'photo' : 'video';
  const effectiveMaxChars = mode === 'photo' ? MAX_PHOTO_CHARS : MAX_VIDEO_CHARS;
  const text = typeof post.text === 'string' ? post.text : '';
  const textChars = countGraphemes(text);
  if (textChars > effectiveMaxChars) {
    errors.push(`TikTok Business ${mode} caption exceeds ${effectiveMaxChars} characters (${textChars}).`);
  }

  const privacy = meta.privacy_level || 'PUBLIC_TO_EVERYONE';
  if (meta.brand_content_toggle && privacy === 'SELF_ONLY') {
    errors.push('TikTok Business branded content cannot use privacy_level=SELF_ONLY.');
  }
  if (meta.photo_cover_index !== undefined && mode === 'photo' && meta.photo_cover_index >= imageCount) {
    errors.push(`photo_cover_index (${meta.photo_cover_index}) exceeds photo count (${imageCount}).`);
  }

  if (errors.length > 0) {
    const code = textChars > effectiveMaxChars
      ? 'caption_too_long'
      : (errors.some((e) => e.includes('not an allowed public HTTPS') || e.includes('must use https://')) ? 'ssrf_blocked' : 'invalid_post');
    return { ok: false, code, error: errors[0], errors };
  }

  return {
    ok: true,
    normalized: {
      text,
      media,
      mode,
      effectiveMaxChars,
      meta: {
        content_posting_method: meta.content_posting_method || 'DIRECT_POST',
        privacy_level: privacy,
        disable_duet: false,
        disable_stitch: false,
        disable_comment: false,
        brand_content_toggle: false,
        brand_organic_toggle: false,
        video_made_with_ai: false,
        ...meta,
      },
    },
    warnings: [],
  };
}

async function publish(ctx, post) {
  const secrets = collectSecrets(ctx);
  const check = validatePost(post);
  if (!check.ok) {
    return {
      ok: false,
      state: 'failed',
      platform: 'tiktok-business',
      code: check.code,
      detail: redactSecrets(check.error, secrets),
      error: redactSecrets(check.error, secrets),
      errors: check.errors,
    };
  }

  const bizCheck = sanitizeIdSegment(resolveBusinessId(ctx), 'TikTok business_id');
  if (!bizCheck.ok) {
    return { ok: false, state: 'failed', platform: 'tiktok-business', code: 'invalid_config', detail: bizCheck.error, error: bizCheck.error };
  }
  const businessId = bizCheck.value;
  const { text, media, mode, meta } = check.normalized;

  if (ctx && typeof ctx.onBeforeSend === 'function') ctx.onBeforeSend();

  const isInbox = meta.content_posting_method === 'UPLOAD';
  const postInfo = {
    caption: text,
    privacy_level: meta.privacy_level,
    disable_comment: Boolean(meta.disable_comment),
    is_brand_organic: Boolean(meta.brand_organic_toggle),
    is_branded_content: Boolean(meta.brand_content_toggle),
    is_ai_generated: Boolean(meta.video_made_with_ai),
    ...(meta.location ? { poi_id: meta.location.id } : {}),
    ...(meta.music ? {
      music_id: meta.music.id,
      ...(meta.music.audio_volume !== undefined ? { audio_volume: meta.music.audio_volume } : {}),
      ...(meta.music.video_volume !== undefined ? { video_volume: meta.music.video_volume } : {}),
    } : {}),
  };

  let res;
  if (mode === 'photo') {
    res = await safeTikTokBizRequest(ctx, {
      method: 'POST',
      path: '/business/photo/publish/',
      body: {
        business_id: businessId,
        is_draft: isInbox,
        photo_images: media.map((m) => m.url),
        photo_cover_index: meta.photo_cover_index || 0,
        post_info: {
          ...postInfo,
          title: meta.title || text.slice(0, MAX_TITLE_CHARS),
          auto_add_music: Boolean(meta.auto_add_music),
        },
      },
    });
  } else {
    res = await safeTikTokBizRequest(ctx, {
      method: 'POST',
      path: '/business/video/publish/',
      body: {
        business_id: businessId,
        is_draft: isInbox,
        video_url: media[0].url,
        post_info: {
          ...postInfo,
          disable_duet: Boolean(meta.disable_duet),
          disable_stitch: Boolean(meta.disable_stitch),
          ...(meta.video_cover_timestamp_ms !== undefined ? { thumbnail_offset: meta.video_cover_timestamp_ms } : {}),
        },
      },
    });
  }

  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'tiktok-business', code: res.code, status: res.status, detail: res.error, error: res.error };
  }

  const shareId = String(res.data.share_id || res.data.publish_id || '');
  if (!shareId) {
    return { ok: false, state: 'failed', platform: 'tiktok-business', code: 'upstream_error', detail: 'TikTok Business did not return a share_id.', error: 'TikTok Business did not return a share_id.' };
  }

  return {
    ok: true,
    state: 'pending',
    platform: 'tiktok-business',
    provider: 'oauth2:tiktok-business',
    pending_id: shareId,
    provider_post_id: isInbox ? 'missing' : shareId,
    release_id: isInbox ? 'missing' : shareId,
    provider_post_url: null,
    needs_reconciliation: isInbox,
    detail: `Initiated TikTok Business ${mode} publish (share_id: ${shareId}); poll checkPostStatus.`,
    receipt: {
      share_id: shareId,
      business_id: businessId,
      mode,
      photo_count: mode === 'photo' ? media.length : 0,
      has_music: Boolean(meta.music),
      has_location: Boolean(meta.location),
    },
  };
}

async function checkPostStatus(ctx, pendingId) {
  const secrets = collectSecrets(ctx);
  const bizCheck = sanitizeIdSegment(resolveBusinessId(ctx), 'TikTok business_id');
  if (!bizCheck.ok) return { ok: false, state: 'failed', platform: 'tiktok-business', code: 'invalid_config', detail: bizCheck.error, error: bizCheck.error };
  const idCheck = sanitizeIdSegment(pendingId, 'TikTok share_id');
  if (!idCheck.ok) return { ok: false, state: 'failed', platform: 'tiktok-business', code: 'invalid_post', detail: idCheck.error, error: idCheck.error };

  const res = await safeTikTokBizRequest(ctx, {
    method: 'GET',
    path: '/business/publish/status/',
    query: { business_id: bizCheck.value, publish_id: idCheck.value },
  });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'tiktok-business', code: res.code, status: res.status, detail: res.error, error: res.error };

  const status = String(res.data.status || 'PROCESSING').toUpperCase();
  if (status === 'PROCESSING' || status === 'PROCESSING_UPLOAD' || status === 'PROCESSING_DOWNLOAD' || status === 'SENDING_TO_USER_INBOX') {
    return {
      ok: true,
      state: 'pending',
      platform: 'tiktok-business',
      pending_id: idCheck.value,
      status_code: status,
      detail: `TikTok Business publish ${idCheck.value} is still processing (${status}).`,
    };
  }
  if (status === 'FAILED') {
    const reason = redactSecrets(res.data.reason || res.data.fail_reason || 'Publish failed.', secrets);
    return { ok: false, state: 'failed', platform: 'tiktok-business', code: 'upstream_error', status_code: status, detail: `TikTok Business publish failed: ${reason}`, error: `TikTok Business publish failed: ${reason}` };
  }

  const postIds = Array.isArray(res.data.post_ids)
    ? res.data.post_ids
    : (Array.isArray(res.data.publicaly_available_post_id) ? res.data.publicaly_available_post_id : []);
  const postId = postIds[0] ? String(postIds[0]) : 'missing';
  const isMissing = postId === 'missing' || status === 'SEND_TO_USER_INBOX';

  return {
    ok: true,
    state: 'published',
    platform: 'tiktok-business',
    provider: 'oauth2:tiktok-business',
    provider_post_id: isMissing ? 'missing' : postId,
    release_id: isMissing ? 'missing' : postId,
    provider_post_url: isMissing ? null : `https://www.tiktok.com/@me/video/${postId}`,
    needs_reconciliation: isMissing,
    status_code: status,
    detail: isMissing
      ? `TikTok Business publish ${idCheck.value} requires release reconciliation via fetchMissingReleases.`
      : `TikTok Business publish ${idCheck.value} completed -> ${postId}.`,
    receipt: { share_id: idCheck.value, status, post_ids: postIds },
  };
}

async function triggerTool(ctx, method, params = {}) {
  const bizCheck = sanitizeIdSegment(resolveBusinessId(ctx), 'TikTok business_id');
  if (!bizCheck.ok) return { ok: false, code: 'invalid_config', error: bizCheck.error };

  if (method === 'musicSearch') {
    const queryStr = typeof params.query === 'string' ? params.query.trim() : '';
    const res = await safeTikTokBizRequest(ctx, {
      method: 'GET',
      path: '/business/music/search/',
      query: {
        business_id: bizCheck.value,
        ...(queryStr ? { keyword: queryStr } : { trending: 'true' }),
        page: Math.max(1, Number(params.page) || 1),
        page_size: Math.max(1, Math.min(50, Number(params.limit) || 20)),
      },
    });
    if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };
    const list = Array.isArray(res.data.list) ? res.data.list : (Array.isArray(res.data.musics) ? res.data.musics : []);
    return {
      ok: true,
      tool: 'musicSearch',
      items: list.map((m) => ({
        id: String(m.music_id || m.id || ''),
        title: String(m.title || m.name || ''),
        artist: String(m.author || m.artist || ''),
        image: typeof (m.cover_url || m.image) === 'string' ? (m.cover_url || m.image) : null,
        duration: Number.isFinite(Number(m.duration)) ? Number(m.duration) : null,
      })).filter((m) => m.id),
    };
  }

  if (method === 'locationSearch') {
    const queryStr = typeof params.query === 'string' ? params.query.trim() : '';
    if (!queryStr) return { ok: false, code: 'invalid_post', error: 'locationSearch requires a non-empty query.' };
    const res = await safeTikTokBizRequest(ctx, {
      method: 'GET',
      path: '/business/location/search/',
      query: {
        business_id: bizCheck.value,
        keyword: queryStr,
        ...(params.latitude !== undefined ? { latitude: params.latitude } : {}),
        ...(params.longitude !== undefined ? { longitude: params.longitude } : {}),
      },
    });
    if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };
    const list = Array.isArray(res.data.list) ? res.data.list : (Array.isArray(res.data.locations) ? res.data.locations : []);
    return {
      ok: true,
      tool: 'locationSearch',
      items: list.map((loc) => ({
        id: String(loc.poi_id || loc.id || ''),
        name: String(loc.name || loc.poi_name || ''),
        address: String(loc.address || loc.formatted_address || ''),
      })).filter((loc) => loc.id),
    };
  }

  return { ok: false, code: 'unsupported_tool', error: `Unsupported TikTok Business tool "${method}".` };
}

async function fetchMissingReleases(ctx, _post) {
  const bizCheck = sanitizeIdSegment(resolveBusinessId(ctx), 'TikTok business_id');
  if (!bizCheck.ok) return { ok: false, code: 'invalid_config', error: bizCheck.error };

  const res = await safeTikTokBizRequest(ctx, {
    method: 'GET',
    path: '/business/video/list/',
    query: {
      business_id: bizCheck.value,
      fields: JSON.stringify(['item_id', 'caption', 'share_url', 'thumbnail_url', 'create_time']),
      max_count: 20,
    },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };
  const videos = Array.isArray(res.data.videos) ? res.data.videos : [];
  return {
    ok: true,
    platform: 'tiktok-business',
    items: videos.map((v) => ({
      id: String(v.item_id || v.id || ''),
      title: String(v.caption || v.title || ''),
      description: String(v.caption || ''),
      shareUrl: typeof v.share_url === 'string' ? v.share_url : null,
      coverImageUrl: typeof v.thumbnail_url === 'string' ? v.thumbnail_url : null,
      createTime: Number.isFinite(Number(v.create_time)) ? Number(v.create_time) : null,
    })).filter((v) => v.id),
  };
}

async function fetchAccountAnalytics(ctx, days = 30) {
  const bizCheck = sanitizeIdSegment(resolveBusinessId(ctx), 'TikTok business_id');
  if (!bizCheck.ok) return { ok: false, code: 'invalid_config', error: bizCheck.error };
  const clampedDays = Math.max(1, Math.min(60, Number(days) || 30));
  const now = ctx && ctx.now instanceof Date ? ctx.now : new Date();
  const endDate = now.toISOString().slice(0, 10);
  const startDate = new Date(now.getTime() - clampedDays * 86400000).toISOString().slice(0, 10);

  const res = await safeTikTokBizRequest(ctx, {
    method: 'GET',
    path: '/business/get/',
    query: {
      business_id: bizCheck.value,
      start_date: startDate,
      end_date: endDate,
      fields: JSON.stringify(['followers_count', 'profile_views', 'video_views', 'likes', 'comments', 'shares']),
    },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };

  const rows = Array.isArray(res.data.metrics) ? res.data.metrics : [];
  let views = null;
  let profileViews = null;
  let likes = null;
  let comments = null;
  let shares = null;
  const series = [];

  for (const r of rows) {
    if (typeof r.video_views === 'number') {
      views = (views || 0) + r.video_views;
      if (r.date) series.push({ metric: 'views', date: String(r.date), value: r.video_views });
    }
    if (typeof r.profile_views === 'number') profileViews = (profileViews || 0) + r.profile_views;
    if (typeof r.likes === 'number') likes = (likes || 0) + r.likes;
    if (typeof r.comments === 'number') comments = (comments || 0) + r.comments;
    if (typeof r.shares === 'number') shares = (shares || 0) + r.shares;
  }

  const followers = Number.isFinite(Number(res.data.followers_count)) ? Number(res.data.followers_count) : null;
  const totalEng = [likes, comments, shares].every((x) => x === null)
    ? null
    : (likes || 0) + (comments || 0) + (shares || 0);

  return {
    ok: true,
    platform: 'tiktok-business',
    days: clampedDays,
    metrics: {
      followers,
      impressions: views,
      reach: null,
      views,
      profileViews,
      likes,
      comments,
      shares,
      saves: null,
      clicks: null,
      engagementRate: totalEng !== null && views > 0 ? Number(((totalEng / views) * 100).toFixed(2)) : null,
    },
    series,
  };
}

// A number the platform left out stays empty. Number(null) would make it 0.
const givenNumber = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

async function fetchPostAnalytics(ctx, releaseId) {
  const bizCheck = sanitizeIdSegment(resolveBusinessId(ctx), 'TikTok business_id');
  if (!bizCheck.ok) return { ok: false, code: 'invalid_config', error: bizCheck.error };
  const idCheck = sanitizeIdSegment(releaseId, 'TikTok item_id');
  if (!idCheck.ok) return { ok: false, code: 'invalid_post', error: idCheck.error };

  const res = await safeTikTokBizRequest(ctx, {
    method: 'GET',
    path: '/business/video/list/',
    query: {
      business_id: bizCheck.value,
      fields: JSON.stringify(['item_id', 'video_views', 'reach', 'likes', 'comments', 'shares']),
      filters: JSON.stringify({ video_ids: [idCheck.value] }),
    },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };

  const v = Array.isArray(res.data.videos) && res.data.videos[0] ? res.data.videos[0] : {};
  const views = givenNumber(v.video_views);
  const reach = givenNumber(v.reach);
  const likes = givenNumber(v.likes);
  const comments = givenNumber(v.comments);
  const shares = givenNumber(v.shares);
  const totalEng = [likes, comments, shares].every((x) => x === null)
    ? null
    : (likes || 0) + (comments || 0) + (shares || 0);
  const denom = reach || views;

  return {
    ok: true,
    platform: 'tiktok-business',
    releaseId: idCheck.value,
    metrics: {
      impressions: views,
      reach,
      views,
      likes,
      comments,
      shares,
      saves: null,
      clicks: null,
      engagementRate: totalEng !== null && denom > 0 ? Number(((totalEng / denom) * 100).toFixed(2)) : null,
    },
  };
}

const adapter = Object.freeze({
  id: 'tiktok-business',
  postizId: 'tiktok-business',
  name: 'TikTok Business',
  label: 'TikTok Business',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'plain',
  maxChars: MAX_VIDEO_CHARS,
  multiAdd: false,
  aliases: Object.freeze(['tiktok-business', 'tiktok_business', 'tt-business']),
  limits: Object.freeze({
    maxChars: MAX_VIDEO_CHARS,
    maxVideoChars: MAX_VIDEO_CHARS,
    maxPhotoChars: MAX_PHOTO_CHARS,
    maxTitleChars: MAX_TITLE_CHARS,
    maxPhotos: MAX_PHOTOS,
  }),
  requiredScopes: REQUIRED_SCOPES,
  oauthConfig: OAUTH_CONFIG,
  platformMetaSchema: PLATFORM_META_SCHEMA,
  validatePost,
  publish,
  checkPostStatus,
  triggerTool,
  fetchMissingReleases,
  fetchAccountAnalytics,
  fetchPostAnalytics,
});

module.exports = adapter;
