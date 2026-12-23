'use strict';

// OmniSocial Tier-2 Native OAuth2 Adapter: TikTok Content Posting API (PZ-009)
// Supports 2,200c caption, Video Direct Post, Video Inbox Upload (DRAFT), Photo Mode (up to 35 photos),
// privacy_level, disable_duet / disable_stitch / disable_comment, auto_add_music, branded content
// toggles, video_made_with_ai (AIGC), two-phase status polling (checkPostStatus),
// fetchMissingReleases (PZ-042), and account/video stats.
// Pure Node (zero external deps, SSRF-safe, secret-redacting).

const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');

const TIKTOK_API_BASE = 'https://open.tiktokapis.com/v2';
const ALLOWED_API_HOSTS = new Set(['open.tiktokapis.com']);

const MAX_CHARS = 2200;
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
  'video.upload',
  'video.list',
]);

const OAUTH_CONFIG = Object.freeze({
  provider: 'tiktok',
  authorizeUrl: 'https://www.tiktok.com/v2/auth/authorize/',
  tokenUrl: 'https://open.tiktokapis.com/v2/oauth/token/',
  revokeUrl: 'https://open.tiktokapis.com/v2/oauth/revoke/',
  pkce: true,
  multiAdd: false,
  scopeSeparator: ',',
  clientIdParam: 'client_key',
  envClientIdKey: 'OMNI_OAUTH_TIKTOK_CLIENT_KEY',
  envClientSecretKey: 'OMNI_OAUTH_TIKTOK_CLIENT_SECRET',
  scopes: REQUIRED_SCOPES,
  tokenPlacement: 'bearer',
});

const PLATFORM_META_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    title: {
      type: 'string',
      maxLength: MAX_TITLE_CHARS,
      title: 'Photo Post Title (<=90 chars)',
    },
    content_posting_method: {
      type: 'string',
      enum: ['DIRECT_POST', 'UPLOAD'],
      title: 'Posting Method (Direct Post vs Creator Inbox Draft)',
    },
    privacy_level: {
      type: 'string',
      enum: PRIVACY_LEVELS,
      title: 'Privacy Level',
    },
    disable_duet: { type: 'boolean', title: 'Disable Duet' },
    disable_stitch: { type: 'boolean', title: 'Disable Stitch' },
    disable_comment: { type: 'boolean', title: 'Disable Comments' },
    auto_add_music: { type: 'boolean', title: 'Auto-Add Music (Photo Mode)' },
    brand_content_toggle: { type: 'boolean', title: 'Paid Partnership / Branded Content' },
    brand_organic_toggle: { type: 'boolean', title: 'Your Brand Disclosure' },
    video_made_with_ai: { type: 'boolean', title: 'AI-Generated Content Disclosure (AIGC)' },
    video_cover_timestamp_ms: { type: 'integer', minimum: 0, title: 'Video Cover Timestamp (ms)' },
    photo_cover_index: { type: 'integer', minimum: 0, title: 'Photo Carousel Cover Index' },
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

async function safeTikTokRequest(ctx, { method = 'POST', path, query = null, body = null } = {}) {
  const secrets = collectSecrets(ctx);
  const fetchImpl = (ctx && typeof ctx.fetchImpl === 'function') ? ctx.fetchImpl : globalThis.fetch;
  if (typeof fetchImpl !== 'function') return { ok: false, code: 'invalid_config', error: 'No fetch implementation available.' };
  const token = resolveAccessToken(ctx);
  if (!token) return { ok: false, code: 'invalid_config', error: 'TikTok OAuth2 accessToken is required.' };

  const urlObj = new URL(`${TIKTOK_API_BASE}${path.startsWith('/') ? path : `/${path}`}`);
  if (!ALLOWED_API_HOSTS.has(urlObj.hostname.toLowerCase())) {
    return { ok: false, code: 'ssrf_blocked', error: `Blocked TikTok API host "${urlObj.hostname}".` };
  }
  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') urlObj.searchParams.set(k, String(v));
    }
  }

  const targetUrl = urlObj.toString();
  const urlCheck = validatePublicHttpsUrl(targetUrl, { label: 'TikTok API URL' });
  if (!urlCheck.ok) return { ok: false, code: 'ssrf_blocked', error: redactSecrets(urlCheck.error, secrets) };
  if (ctx && typeof ctx.lookupImpl === 'function') {
    const dnsCheck = await verifyPublicDnsHost(targetUrl, ctx.lookupImpl);
    if (!dnsCheck.ok) return { ok: false, code: 'ssrf_blocked', error: redactSecrets(dnsCheck.error, secrets) };
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
  };
  let payload;
  if (body !== null && body !== undefined && method !== 'GET') {
    headers['Content-Type'] = 'application/json; charset=UTF-8';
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
    const errObj = data && data.error;
    const hasApiErr = errObj && errObj.code && errObj.code !== 'ok';
    if (!res.ok || hasApiErr) {
      const apiMsg = (errObj && (errObj.message || errObj.code)) || rawText || `HTTP ${status}`;
      const apiCode = errObj && errObj.code;
      const code = status === 401 || apiCode === 'access_token_invalid'
        ? 'auth_expired'
        : (status === 429 || apiCode === 'rate_limit_exceeded' ? 'rate_limited' : 'upstream_error');
      return { ok: false, code, status, apiCode, error: redactSecrets(`TikTok API error (${status}): ${apiMsg}`, secrets) };
    }
    return { ok: true, status, data: (data && data.data) || data || {} };
  } catch (err) {
    const msg = err && err.name === 'AbortError'
      ? 'TikTok API request timed out.'
      : (err && err.message ? err.message : 'Network error calling TikTok API.');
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
    // Support Postiz positive-polarity aliases (duet/stitch/comment -> disable_*)
    if (rawKey === 'duet' || rawKey === 'stitch' || rawKey === 'comment') {
      if (typeof rawVal !== 'boolean') {
        errors.push(`platform_meta.${rawKey} must be a boolean.`);
      } else {
        meta[`disable_${rawKey}`] = !rawVal;
      }
      continue;
    }

    const key = Object.hasOwn(allowedProps, rawKey)
      ? rawKey
      : (Object.hasOwn(META_ALIASES, rawKey) ? META_ALIASES[rawKey] : null);
    if (!key) {
      errors.push(`Unsupported platform_meta field "${rawKey}" for TikTok.`);
      continue;
    }

    if (key === 'title') {
      if (typeof rawVal !== 'string' || CONTROL_CHARS_RE.test(rawVal) || countGraphemes(rawVal.trim()) > MAX_TITLE_CHARS) {
        errors.push(`TikTok photo title must be <= ${MAX_TITLE_CHARS} characters.`);
      } else meta.title = rawVal.trim();
    } else if (key === 'content_posting_method') {
      const v = String(rawVal).trim().toUpperCase();
      if (!allowedProps.content_posting_method.enum.includes(v)) {
        errors.push('platform_meta.content_posting_method must be DIRECT_POST or UPLOAD.');
      } else meta.content_posting_method = v;
    } else if (key === 'privacy_level') {
      const v = String(rawVal).trim().toUpperCase();
      if (!PRIVACY_LEVELS.includes(v)) {
        errors.push(`platform_meta.privacy_level must be one of: ${PRIVACY_LEVELS.join(', ')}.`);
      } else meta.privacy_level = v;
    } else if (key === 'auto_add_music') {
      if (typeof rawVal === 'boolean') meta.auto_add_music = rawVal;
      else if (rawVal === 'yes' || rawVal === 'no') meta.auto_add_music = rawVal === 'yes';
      else errors.push('platform_meta.auto_add_music must be a boolean (or yes/no).');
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
    }
  }

  const text = typeof post.text === 'string' ? post.text : '';
  const textChars = countGraphemes(text);
  if (textChars > MAX_CHARS) {
    errors.push(`TikTok caption exceeds ${MAX_CHARS} characters (${textChars}).`);
  }

  const media = normalizeMediaList(post);
  if (media.length === 0) {
    errors.push('TikTok requires either 1 video or 1–35 photos.');
  }
  const videoCount = media.filter((m) => m.type === 'video').length;
  const imageCount = media.filter((m) => m.type === 'image').length;
  if (videoCount > 0 && imageCount > 0) {
    errors.push('TikTok does not allow mixing videos and photos in a single post.');
  }
  if (videoCount > 1) {
    errors.push('TikTok video posts accept exactly 1 video.');
  }
  if (imageCount > MAX_PHOTOS) {
    errors.push(`TikTok photo mode supports at most ${MAX_PHOTOS} photos.`);
  }
  for (let i = 0; i < media.length; i++) {
    const checked = validatePublicHttpsUrl(media[i].url, { label: `media[${i}].url` });
    if (!checked.ok) errors.push(checked.error);
    else media[i].url = checked.url;
  }

  const mode = imageCount > 0 ? 'photo' : 'video';
  const method = meta.content_posting_method || 'DIRECT_POST';
  const privacy = meta.privacy_level || 'SELF_ONLY';

  if (meta.brand_content_toggle && privacy === 'SELF_ONLY') {
    errors.push('TikTok branded content (brand_content_toggle) cannot be published with privacy_level=SELF_ONLY.');
  }
  if (meta.photo_cover_index !== undefined && mode === 'photo' && meta.photo_cover_index >= imageCount) {
    errors.push(`photo_cover_index (${meta.photo_cover_index}) is out of range for ${imageCount} photo(s).`);
  }

  if (errors.length > 0) {
    const code = textChars > MAX_CHARS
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
      meta: {
        content_posting_method: method,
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
      platform: 'tiktok',
      code: check.code,
      detail: redactSecrets(check.error, secrets),
      error: redactSecrets(check.error, secrets),
      errors: check.errors,
    };
  }

  const { text, media, mode, meta } = check.normalized;
  if (ctx && typeof ctx.onBeforeSend === 'function') ctx.onBeforeSend();

  const isInboxUpload = meta.content_posting_method === 'UPLOAD';
  let res;

  if (mode === 'photo') {
    res = await safeTikTokRequest(ctx, {
      method: 'POST',
      path: '/post/publish/content/init/',
      body: {
        media_type: 'PHOTO',
        post_mode: isInboxUpload ? 'MEDIA_UPLOAD' : 'DIRECT_POST',
        post_info: {
          title: meta.title || text.slice(0, MAX_TITLE_CHARS),
          description: text,
          privacy_level: meta.privacy_level,
          disable_comment: Boolean(meta.disable_comment),
          auto_add_music: Boolean(meta.auto_add_music),
          brand_content_toggle: Boolean(meta.brand_content_toggle),
          brand_organic_toggle: Boolean(meta.brand_organic_toggle),
        },
        source_info: {
          source: 'PULL_FROM_URL',
          photo_cover_index: meta.photo_cover_index || 0,
          photo_images: media.map((m) => m.url),
        },
      },
    });
  } else if (isInboxUpload) {
    res = await safeTikTokRequest(ctx, {
      method: 'POST',
      path: '/post/publish/inbox/video/init/',
      body: {
        source_info: {
          source: 'PULL_FROM_URL',
          video_url: media[0].url,
        },
      },
    });
  } else {
    res = await safeTikTokRequest(ctx, {
      method: 'POST',
      path: '/post/publish/video/init/',
      body: {
        post_info: {
          title: text,
          privacy_level: meta.privacy_level,
          disable_duet: Boolean(meta.disable_duet),
          disable_stitch: Boolean(meta.disable_stitch),
          disable_comment: Boolean(meta.disable_comment),
          brand_content_toggle: Boolean(meta.brand_content_toggle),
          brand_organic_toggle: Boolean(meta.brand_organic_toggle),
          is_aigc: Boolean(meta.video_made_with_ai),
          ...(meta.video_cover_timestamp_ms !== undefined ? { video_cover_timestamp_ms: meta.video_cover_timestamp_ms } : {}),
        },
        source_info: {
          source: 'PULL_FROM_URL',
          video_url: media[0].url,
        },
      },
    });
  }

  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'tiktok', code: res.code, status: res.status, detail: res.error, error: res.error };
  }

  const publishId = String(res.data.publish_id || '');
  if (!publishId) {
    return { ok: false, state: 'failed', platform: 'tiktok', code: 'upstream_error', detail: 'TikTok did not return a publish_id.', error: 'TikTok did not return a publish_id.' };
  }

  return {
    ok: true,
    state: 'pending',
    platform: 'tiktok',
    provider: 'oauth2:tiktok',
    pending_id: publishId,
    provider_post_id: isInboxUpload ? 'missing' : publishId,
    release_id: isInboxUpload ? 'missing' : publishId,
    provider_post_url: null,
    needs_reconciliation: isInboxUpload,
    detail: `Initiated TikTok ${mode} ${isInboxUpload ? 'inbox upload' : 'direct post'} (publish_id: ${publishId}); poll checkPostStatus.`,
    receipt: {
      publish_id: publishId,
      mode,
      content_posting_method: meta.content_posting_method,
      privacy_level: meta.privacy_level,
    },
  };
}

async function checkPostStatus(ctx, pendingId) {
  const secrets = collectSecrets(ctx);
  const idCheck = sanitizeIdSegment(pendingId, 'TikTok publish_id');
  if (!idCheck.ok) return { ok: false, state: 'failed', platform: 'tiktok', code: 'invalid_post', detail: idCheck.error, error: idCheck.error };

  const res = await safeTikTokRequest(ctx, {
    method: 'POST',
    path: '/post/publish/status/fetch/',
    body: { publish_id: idCheck.value },
  });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'tiktok', code: res.code, status: res.status, detail: res.error, error: res.error };

  const status = String(res.data.status || 'PROCESSING_UPLOAD').toUpperCase();
  if (status === 'PROCESSING_UPLOAD' || status === 'PROCESSING_DOWNLOAD' || status === 'SENDING_TO_USER_INBOX') {
    return {
      ok: true,
      state: 'pending',
      platform: 'tiktok',
      pending_id: idCheck.value,
      status_code: status,
      detail: `TikTok publish ${idCheck.value} is still in progress (${status}).`,
    };
  }
  if (status === 'FAILED') {
    const reason = redactSecrets(res.data.fail_reason || 'TikTok publishing failed.', secrets);
    return {
      ok: false,
      state: 'failed',
      platform: 'tiktok',
      code: 'upstream_error',
      status_code: status,
      detail: `TikTok publish failed: ${reason}`,
      error: `TikTok publish failed: ${reason}`,
    };
  }

  // TikTok API returns publicaly_available_post_id (sic) or publicly_available_post_id
  const publicIds = Array.isArray(res.data.publicaly_available_post_id)
    ? res.data.publicaly_available_post_id
    : (Array.isArray(res.data.publicly_available_post_id) ? res.data.publicly_available_post_id : []);
  const postId = publicIds[0] ? String(publicIds[0]) : 'missing';
  const isMissing = postId === 'missing' || status === 'SEND_TO_USER_INBOX';

  return {
    ok: true,
    state: 'published',
    platform: 'tiktok',
    provider: 'oauth2:tiktok',
    provider_post_id: isMissing ? 'missing' : postId,
    release_id: isMissing ? 'missing' : postId,
    provider_post_url: isMissing ? null : `https://www.tiktok.com/@me/video/${postId}`,
    needs_reconciliation: isMissing,
    status_code: status,
    detail: isMissing
      ? `TikTok upload ${idCheck.value} delivered to creator inbox (${status}); reconcile via fetchMissingReleases.`
      : `TikTok publish ${idCheck.value} completed -> ${postId}.`,
    receipt: { publish_id: idCheck.value, status, public_post_ids: publicIds },
  };
}

async function fetchMissingReleases(ctx, _post) {
  const res = await safeTikTokRequest(ctx, {
    method: 'POST',
    path: '/video/list/',
    query: { fields: 'id,title,video_description,share_url,cover_image_url,create_time,duration' },
    body: { max_count: 20 },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };

  const videos = Array.isArray(res.data.videos) ? res.data.videos : [];
  return {
    ok: true,
    platform: 'tiktok',
    items: videos.map((v) => ({
      id: String(v.id || ''),
      title: String(v.title || v.video_description || ''),
      description: String(v.video_description || ''),
      shareUrl: typeof v.share_url === 'string' ? v.share_url : null,
      coverImageUrl: typeof v.cover_image_url === 'string' ? v.cover_image_url : null,
      createTime: Number.isFinite(Number(v.create_time)) ? Number(v.create_time) : null,
      duration: Number.isFinite(Number(v.duration)) ? Number(v.duration) : null,
    })).filter((v) => v.id),
  };
}

async function fetchAccountAnalytics(ctx, days = 30) {
  const clampedDays = Math.max(1, Math.min(30, Number(days) || 30));
  const res = await safeTikTokRequest(ctx, {
    method: 'GET',
    path: '/user/info/',
    query: { fields: 'open_id,display_name,follower_count,following_count,likes_count,video_count' },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };

  const u = (res.data && res.data.user) || res.data || {};
  const followers = Number.isFinite(Number(u.follower_count)) ? Number(u.follower_count) : null;
  const likes = Number.isFinite(Number(u.likes_count)) ? Number(u.likes_count) : null;

  return {
    ok: true,
    platform: 'tiktok',
    days: clampedDays,
    metrics: {
      followers,
      impressions: null,
      reach: null,
      views: null,
      profileViews: null,
      likes,
      comments: null,
      shares: null,
      saves: null,
      clicks: null,
      engagementRate: null,
    },
    series: [],
  };
}

// A number the platform left out stays empty. Number(null) would make it 0.
const givenNumber = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

async function fetchPostAnalytics(ctx, releaseId) {
  const idCheck = sanitizeIdSegment(releaseId, 'TikTok video releaseId');
  if (!idCheck.ok) return { ok: false, code: 'invalid_post', error: idCheck.error };

  const res = await safeTikTokRequest(ctx, {
    method: 'POST',
    path: '/video/query/',
    query: { fields: 'id,like_count,comment_count,share_count,view_count' },
    body: { filters: { video_ids: [idCheck.value] } },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };

  const v = Array.isArray(res.data.videos) && res.data.videos[0] ? res.data.videos[0] : {};
  const views = givenNumber(v.view_count);
  const likes = givenNumber(v.like_count);
  const comments = givenNumber(v.comment_count);
  const shares = givenNumber(v.share_count);
  const totalEng = [likes, comments, shares].every((x) => x === null)
    ? null
    : (likes || 0) + (comments || 0) + (shares || 0);

  return {
    ok: true,
    platform: 'tiktok',
    releaseId: idCheck.value,
    metrics: {
      impressions: views,
      reach: null,
      views,
      likes,
      comments,
      shares,
      saves: null,
      clicks: null,
      engagementRate: totalEng !== null && views > 0 ? Number(((totalEng / views) * 100).toFixed(2)) : null,
    },
  };
}

const adapter = Object.freeze({
  id: 'tiktok',
  postizId: 'tiktok',
  name: 'TikTok',
  label: 'TikTok (Content Posting API)',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'plain',
  maxChars: MAX_CHARS,
  multiAdd: false,
  aliases: Object.freeze(['tiktok', 'tt', 'tiktok.com']),
  limits: Object.freeze({
    maxChars: MAX_CHARS,
    maxTitleChars: MAX_TITLE_CHARS,
    maxPhotos: MAX_PHOTOS,
  }),
  requiredScopes: REQUIRED_SCOPES,
  oauthConfig: OAUTH_CONFIG,
  platformMetaSchema: PLATFORM_META_SCHEMA,
  validatePost,
  publish,
  checkPostStatus,
  fetchMissingReleases,
  fetchAccountAnalytics,
  fetchPostAnalytics,
});

module.exports = adapter;
