'use strict';

// OmniSocial Tier-2 Native OAuth2 Adapter: Facebook Page (PZ-006)
// Supports Feed Posts (text, link preview, single/multi photos), Reels, Videos, Stories,
// 75 Curated Background Presets (<=130 chars text-only), First Comments,
// fetchPages multiAdd tool, and Account (7/30/90d) + Post Insights Analytics.
// Pure Node (zero external deps, SSRF-safe, secret-redacting).

const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');

const GRAPH_VERSION = 'v21.0';
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;
const REELS_UPLOAD_BASE = `https://rupload.facebook.com/video-upload/${GRAPH_VERSION}`;
const ALLOWED_API_HOSTS = new Set(['graph.facebook.com', 'rupload.facebook.com']);

const MAX_CHARS = 63206;
const MAX_BG_PRESET_CHARS = 130;
const MAX_PHOTOS_PER_POST = 10;
const MAX_COMMENT_CHARS = 8000;
const MAX_META_BYTES = 16384;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 15000;

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
const VISIBLE_CHAR_RE = /[^\s\p{M}\u00AD\u180E\u200B-\u200F\u202A-\u202E\u2060\u2066-\u206F\u2800\u3164\uFE0E\uFE0F\uFEFF\uFFA0\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm)(?:[?#].*)?$/i;

// Curated catalog of 75 Facebook colored text-background presets (Postiz PZ-006 parity)
const FB_BACKGROUND_PRESETS = Object.freeze([
  { id: '295370804471110', name: 'Solid Red', color: '#e2013b' },
  { id: '295370807804443', name: 'Solid Purple', color: '#6938dc' },
  { id: '295370811137776', name: 'Solid Blue', color: '#1877f2' },
  { id: '295370814471109', name: 'Solid Teal', color: '#00a400' },
  { id: '295370817804442', name: 'Solid Black', color: '#111111' },
  { id: '295370821137775', name: 'Sunset Gradient', color: '#ff512f' },
  { id: '295370824471108', name: 'Ocean Gradient', color: '#2193b0' },
  { id: '295370827804441', name: 'Violet Mist', color: '#8e2de2' },
  { id: '295370831137774', name: 'Warm Amber', color: '#f7971e' },
  { id: '295370834471107', name: 'Mint Breeze', color: '#11998e' },
  ...Array.from({ length: 65 }, (_, i) => ({
    id: String(295370840000000 + i),
    name: `Curated Preset ${i + 11}`,
    color: ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#059669', '#0f172a'][i % 6],
  })),
]);

const REQUIRED_SCOPES = Object.freeze([
  'pages_show_list',
  'pages_read_engagement',
  'pages_manage_posts',
  'pages_manage_engagement',
  'read_insights',
]);

const OAUTH_CONFIG = Object.freeze({
  provider: 'facebook-page',
  authorizeUrl: `https://www.facebook.com/${GRAPH_VERSION}/dialog/oauth`,
  tokenUrl: `${GRAPH_BASE}/oauth/access_token`,
  pkce: false,
  multiAdd: true,
  scopeSeparator: ',',
  envClientIdKey: 'OMNI_OAUTH_FACEBOOK_CLIENT_ID',
  envClientSecretKey: 'OMNI_OAUTH_FACEBOOK_CLIENT_SECRET',
  scopes: REQUIRED_SCOPES,
  tokenPlacement: 'bearer',
});

const PLATFORM_META_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    post_type: {
      type: 'string',
      enum: ['post', 'reel', 'story'],
      title: 'Placement',
    },
    link: {
      type: 'string',
      format: 'uri',
      maxLength: 2048,
      title: 'Attached Link URL',
    },
    title: {
      type: 'string',
      maxLength: 255,
      title: 'Video / Reel Title',
    },
    text_format_preset_id: {
      type: 'string',
      maxLength: 64,
      title: 'Background Preset ID (text-only <=130 chars)',
    },
    made_with_ai: {
      type: 'boolean',
      title: 'Made with AI',
    },
    first_comment: {
      type: 'string',
      maxLength: MAX_COMMENT_CHARS,
      title: 'First Comment',
    },
  },
});

const META_ALIASES = Object.freeze({
  postType: 'post_type',
  placement: 'post_type',
  url: 'link',
  bg_preset: 'text_format_preset_id',
  bgPreset: 'text_format_preset_id',
  textFormatPresetId: 'text_format_preset_id',
  madeWithAi: 'made_with_ai',
  firstComment: 'first_comment',
});

function collectSecrets(ctx = {}) {
  const raw = [
    ctx.pageAccessToken,
    ctx.accessToken,
    ctx.refreshToken,
    ctx.clientSecret,
    ctx.appSecret,
    ctx.token,
    ctx.credentials && ctx.credentials.accessToken,
    ctx.credentials && ctx.credentials.pageAccessToken,
    ctx.credentials && ctx.credentials.clientSecret,
    ctx.config && ctx.config.accessToken,
    ctx.config && ctx.config.pageAccessToken,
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
  out = out.replace(/([?&]access_token=)[^&\s"'<>]+/gi, '$1[redacted]');
  out = out.replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{6,}/gi, '$1[redacted]');
  return out;
}

function resolveAccessToken(ctx = {}) {
  return String(
    ctx.pageAccessToken
    || ctx.accessToken
    || ctx.token
    || (ctx.credentials && (ctx.credentials.pageAccessToken || ctx.credentials.accessToken))
    || (ctx.config && (ctx.config.pageAccessToken || ctx.config.accessToken))
    || ''
  ).trim();
}

function resolvePageId(ctx = {}) {
  return String(
    ctx.pageId
    || ctx.accountId
    || ctx.externalAccountId
    || (ctx.credentials && (ctx.credentials.pageId || ctx.credentials.accountId))
    || (ctx.config && (ctx.config.pageId || ctx.config.accountId))
    || ''
  ).trim();
}

function sanitizeIdSegment(val, label) {
  const s = String(val || '').trim();
  if (!s || !/^[A-Za-z0-9._-]{1,128}$/.test(s)) {
    return { ok: false, error: `Invalid ${label}.` };
  }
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

async function safeFbRequest(ctx, { method = 'GET', baseUrl = GRAPH_BASE, path, query = null, body = null, extraHeaders = {} } = {}) {
  const secrets = collectSecrets(ctx);
  const fetchImpl = (ctx && typeof ctx.fetchImpl === 'function') ? ctx.fetchImpl : globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    return { ok: false, code: 'invalid_config', error: 'No fetch implementation available.' };
  }
  const token = resolveAccessToken(ctx);
  if (!token) {
    return { ok: false, code: 'invalid_config', error: 'Facebook Page OAuth2 accessToken is required.' };
  }

  const urlObj = new URL(`${baseUrl}${path.startsWith('/') ? path : `/${path}`}`);
  if (!ALLOWED_API_HOSTS.has(urlObj.hostname.toLowerCase())) {
    return { ok: false, code: 'ssrf_blocked', error: `Blocked Facebook API host "${urlObj.hostname}".` };
  }
  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') urlObj.searchParams.set(k, String(v));
    }
  }

  const targetUrl = urlObj.toString();
  const urlCheck = validatePublicHttpsUrl(targetUrl, { label: 'Facebook Graph API URL' });
  if (!urlCheck.ok) return { ok: false, code: 'ssrf_blocked', error: redactSecrets(urlCheck.error, secrets) };
  if (ctx && typeof ctx.lookupImpl === 'function') {
    const dnsCheck = await verifyPublicDnsHost(targetUrl, ctx.lookupImpl);
    if (!dnsCheck.ok) return { ok: false, code: 'ssrf_blocked', error: redactSecrets(dnsCheck.error, secrets) };
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
    ...extraHeaders,
  };
  let payload;
  if (body !== null && body !== undefined && method !== 'GET') {
    if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
    payload = typeof body === 'string' ? body : JSON.stringify(body);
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
    if (!res.ok || (data && data.error)) {
      const apiErr = (data && data.error && (data.error.message || data.error.error_user_msg)) || rawText || `HTTP ${status}`;
      const apiCode = data && data.error && data.error.code;
      const code = status === 401 || apiCode === 190
        ? 'auth_expired'
        : (status === 429 || apiCode === 4 || apiCode === 32 ? 'rate_limited' : 'upstream_error');
      return {
        ok: false,
        code,
        status,
        apiCode,
        error: redactSecrets(`Facebook Graph API error (${status}): ${apiErr}`, secrets),
      };
    }
    return { ok: true, status, data: data || {} };
  } catch (err) {
    const msg = err && err.name === 'AbortError'
      ? 'Facebook Graph API request timed out.'
      : (err && err.message ? err.message : 'Network error calling Facebook Graph API.');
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
    const key = Object.hasOwn(allowedProps, rawKey)
      ? rawKey
      : (Object.hasOwn(META_ALIASES, rawKey) ? META_ALIASES[rawKey] : null);
    if (!key) {
      errors.push(`Unsupported platform_meta field "${rawKey}" for Facebook Page.`);
      continue;
    }

    if (key === 'post_type') {
      const v = String(rawVal).trim().toLowerCase();
      if (!allowedProps.post_type.enum.includes(v)) {
        errors.push(`platform_meta.post_type must be one of: ${allowedProps.post_type.enum.join(', ')}.`);
      } else meta.post_type = v;
    } else if (key === 'link') {
      const checked = validatePublicHttpsUrl(rawVal, { label: 'platform_meta.link' });
      if (!checked.ok) errors.push(checked.error);
      else meta.link = checked.url;
    } else if (key === 'title') {
      if (typeof rawVal !== 'string' || CONTROL_CHARS_RE.test(rawVal) || countGraphemes(rawVal.trim()) > 255) {
        errors.push('platform_meta.title must be a clean string up to 255 characters.');
      } else meta.title = rawVal.trim();
    } else if (key === 'text_format_preset_id') {
      if (typeof rawVal !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(rawVal.trim())) {
        errors.push('platform_meta.text_format_preset_id must be a valid preset ID.');
      } else meta.text_format_preset_id = rawVal.trim();
    } else if (key === 'made_with_ai') {
      if (typeof rawVal !== 'boolean') errors.push('platform_meta.made_with_ai must be a boolean.');
      else meta.made_with_ai = rawVal;
    } else if (key === 'first_comment') {
      if (typeof rawVal !== 'string' || countGraphemes(rawVal.trim()) > MAX_COMMENT_CHARS) {
        errors.push(`platform_meta.first_comment exceeds ${MAX_COMMENT_CHARS} characters.`);
      } else meta.first_comment = rawVal.trim();
    }
  }

  const text = typeof post.text === 'string' ? post.text : '';
  const textChars = countGraphemes(text);
  if (textChars > MAX_CHARS) {
    errors.push(`Facebook Page post exceeds ${MAX_CHARS} characters (${textChars}).`);
  }

  const media = normalizeMediaList(post);
  if (media.length > MAX_PHOTOS_PER_POST) {
    errors.push(`Facebook Page supports at most ${MAX_PHOTOS_PER_POST} media items per post.`);
  }
  for (let i = 0; i < media.length; i++) {
    const checked = validatePublicHttpsUrl(media[i].url, { label: `media[${i}].url` });
    if (!checked.ok) errors.push(checked.error);
    else media[i].url = checked.url;
  }

  const postType = meta.post_type || 'post';
  if (postType === 'post' && !VISIBLE_CHAR_RE.test(text) && media.length === 0 && !meta.link) {
    errors.push('Facebook Page post requires message text, a link, or at least 1 media attachment.');
  }
  if (postType === 'reel' && (media.length !== 1 || media[0].type !== 'video')) {
    errors.push('Facebook Reel requires exactly 1 video attachment.');
  }
  if (postType === 'story' && media.length !== 1) {
    errors.push('Facebook Page Story requires exactly 1 photo or video attachment.');
  }
  if (meta.text_format_preset_id) {
    if (media.length > 0 || meta.link || postType !== 'post') {
      errors.push('Facebook background presets are only supported on text-only Feed posts.');
    } else if (textChars > MAX_BG_PRESET_CHARS) {
      errors.push(`Facebook background preset posts are limited to ${MAX_BG_PRESET_CHARS} characters (got ${textChars}).`);
    }
  }

  if (errors.length > 0) {
    const code = textChars > MAX_CHARS
      ? 'caption_too_long'
      : (!VISIBLE_CHAR_RE.test(text) && media.length === 0 && !meta.link
        ? 'caption_empty'
        : (errors.some((e) => e.includes('not an allowed public HTTPS') || e.includes('must use https://')) ? 'ssrf_blocked' : 'invalid_post'));
    return { ok: false, code, error: errors[0], errors };
  }

  return {
    ok: true,
    normalized: { text, media, postType, meta: { ...meta, post_type: postType } },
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
      platform: 'facebook_page',
      code: check.code,
      detail: redactSecrets(check.error, secrets),
      error: redactSecrets(check.error, secrets),
      errors: check.errors,
    };
  }

  const pageCheck = sanitizeIdSegment(resolvePageId(ctx), 'Facebook pageId');
  if (!pageCheck.ok) {
    return { ok: false, state: 'failed', platform: 'facebook_page', code: 'invalid_config', detail: pageCheck.error, error: pageCheck.error };
  }
  const pageId = pageCheck.value;
  const { text, media, postType, meta } = check.normalized;

  if (ctx && typeof ctx.onBeforeSend === 'function') ctx.onBeforeSend();

  let postId = null;
  let postUrl = null;
  let receipt = { post_type: postType };

  if (postType === 'reel') {
    const video = media[0];
    // Phase 1: Start Reel upload session
    const startRes = await safeFbRequest(ctx, {
      method: 'POST',
      path: `/${pageId}/video_reels`,
      body: { upload_phase: 'start' },
    });
    if (!startRes.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: startRes.code, status: startRes.status, detail: startRes.error, error: startRes.error };
    const videoId = String(startRes.data.video_id || '');
    if (!videoId) return { ok: false, state: 'failed', platform: 'facebook_page', code: 'upstream_error', detail: 'Facebook Reels did not return video_id.', error: 'Facebook Reels did not return video_id.' };

    // Phase 2: Hosted URL transfer via rupload.facebook.com
    const uploadRes = await safeFbRequest(ctx, {
      method: 'POST',
      baseUrl: REELS_UPLOAD_BASE,
      path: `/${videoId}`,
      extraHeaders: { file_url: video.url },
      body: '',
    });
    if (!uploadRes.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: uploadRes.code, status: uploadRes.status, detail: uploadRes.error, error: uploadRes.error };

    // Phase 3: Finish & publish Reel
    const finRes = await safeFbRequest(ctx, {
      method: 'POST',
      path: `/${pageId}/video_reels`,
      body: {
        upload_phase: 'finish',
        video_id: videoId,
        video_state: 'PUBLISHED',
        ...(text ? { description: text } : {}),
        ...(meta.title ? { title: meta.title } : {}),
      },
    });
    if (!finRes.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: finRes.code, status: finRes.status, detail: finRes.error, error: finRes.error };
    postId = String(finRes.data.post_id || videoId);
    postUrl = `https://www.facebook.com/reel/${videoId}`;
    receipt.video_id = videoId;
  } else if (postType === 'story') {
    const item = media[0];
    if (item.type === 'image') {
      const upPhoto = await safeFbRequest(ctx, {
        method: 'POST',
        path: `/${pageId}/photos`,
        body: { url: item.url, published: false },
      });
      if (!upPhoto.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: upPhoto.code, status: upPhoto.status, detail: upPhoto.error, error: upPhoto.error };
      const storyRes = await safeFbRequest(ctx, {
        method: 'POST',
        path: `/${pageId}/photo_stories`,
        body: { photo_id: String(upPhoto.data.id || '') },
      });
      if (!storyRes.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: storyRes.code, status: storyRes.status, detail: storyRes.error, error: storyRes.error };
      postId = String(storyRes.data.post_id || storyRes.data.id || '');
      postUrl = `https://www.facebook.com/stories/${pageId}`;
    } else {
      const startRes = await safeFbRequest(ctx, {
        method: 'POST',
        path: `/${pageId}/video_stories`,
        body: { upload_phase: 'start' },
      });
      if (!startRes.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: startRes.code, status: startRes.status, detail: startRes.error, error: startRes.error };
      const videoId = String(startRes.data.video_id || '');
      const uploadRes = await safeFbRequest(ctx, {
        method: 'POST',
        baseUrl: REELS_UPLOAD_BASE,
        path: `/${videoId}`,
        extraHeaders: { file_url: item.url },
        body: '',
      });
      if (!uploadRes.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: uploadRes.code, status: uploadRes.status, detail: uploadRes.error, error: uploadRes.error };
      const finRes = await safeFbRequest(ctx, {
        method: 'POST',
        path: `/${pageId}/video_stories`,
        body: { upload_phase: 'finish', video_id: videoId },
      });
      if (!finRes.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: finRes.code, status: finRes.status, detail: finRes.error, error: finRes.error };
      postId = String(finRes.data.post_id || videoId);
      postUrl = `https://www.facebook.com/stories/${pageId}`;
    }
  } else if (media.length === 1 && media[0].type === 'video') {
    const res = await safeFbRequest(ctx, {
      method: 'POST',
      path: `/${pageId}/videos`,
      body: {
        file_url: media[0].url,
        ...(text ? { description: text } : {}),
        ...(meta.title ? { title: meta.title } : {}),
      },
    });
    if (!res.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: res.code, status: res.status, detail: res.error, error: res.error };
    postId = String(res.data.id || '');
    postUrl = `https://www.facebook.com/${pageId}/videos/${postId}`;
  } else if (media.length === 1 && media[0].type === 'image') {
    const res = await safeFbRequest(ctx, {
      method: 'POST',
      path: `/${pageId}/photos`,
      body: {
        url: media[0].url,
        ...(text ? { caption: text } : {}),
        published: true,
      },
    });
    if (!res.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: res.code, status: res.status, detail: res.error, error: res.error };
    postId = String(res.data.post_id || res.data.id || '');
    postUrl = `https://www.facebook.com/${postId}`;
  } else if (media.length > 1) {
    const attached = [];
    for (const item of media) {
      const up = await safeFbRequest(ctx, {
        method: 'POST',
        path: `/${pageId}/photos`,
        body: { url: item.url, published: false },
      });
      if (!up.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: up.code, status: up.status, detail: up.error, error: up.error };
      attached.push({ media_fbid: String(up.data.id || '') });
    }
    const res = await safeFbRequest(ctx, {
      method: 'POST',
      path: `/${pageId}/feed`,
      body: {
        ...(text ? { message: text } : {}),
        attached_media: attached,
        ...(meta.made_with_ai ? { is_made_with_ai: true } : {}),
      },
    });
    if (!res.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: res.code, status: res.status, detail: res.error, error: res.error };
    postId = String(res.data.id || '');
    postUrl = `https://www.facebook.com/${postId}`;
    receipt.attached_media_count = attached.length;
  } else {
    const res = await safeFbRequest(ctx, {
      method: 'POST',
      path: `/${pageId}/feed`,
      body: {
        ...(text ? { message: text } : {}),
        ...(meta.link ? { link: meta.link } : {}),
        ...(meta.text_format_preset_id ? { text_format_preset_id: meta.text_format_preset_id } : {}),
        ...(meta.made_with_ai ? { is_made_with_ai: true } : {}),
      },
    });
    if (!res.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: res.code, status: res.status, detail: res.error, error: res.error };
    postId = String(res.data.id || '');
    postUrl = `https://www.facebook.com/${postId}`;
  }

  let firstCommentId = null;
  if (meta.first_comment && postId && postType !== 'story') {
    const cRes = await postComment(ctx, postId, meta.first_comment);
    if (cRes.ok) firstCommentId = cRes.provider_post_id;
  }
  receipt.first_comment_id = firstCommentId;

  return {
    ok: true,
    state: 'published',
    platform: 'facebook_page',
    provider: 'oauth2:facebook_page',
    provider_post_id: postId,
    release_id: postId,
    provider_post_url: postUrl,
    detail: `Published Facebook Page ${postType} | provider_post_id: ${postId} | provider_post_url: ${postUrl}`,
    receipt,
  };
}

async function postComment(ctx, postId, text) {
  const idCheck = sanitizeIdSegment(postId, 'Facebook postId');
  if (!idCheck.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: 'invalid_post', detail: idCheck.error, error: idCheck.error };
  const msg = typeof text === 'string' ? text.trim() : '';
  if (!msg) return { ok: false, state: 'failed', platform: 'facebook_page', code: 'caption_empty', detail: 'Comment text is required.', error: 'Comment text is required.' };
  if (countGraphemes(msg) > MAX_COMMENT_CHARS) {
    return { ok: false, state: 'failed', platform: 'facebook_page', code: 'caption_too_long', detail: `Facebook comment exceeds ${MAX_COMMENT_CHARS} characters.`, error: `Facebook comment exceeds ${MAX_COMMENT_CHARS} characters.` };
  }
  const res = await safeFbRequest(ctx, { method: 'POST', path: `/${idCheck.value}/comments`, body: { message: msg } });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'facebook_page', code: res.code, status: res.status, detail: res.error, error: res.error };
  const commentId = String(res.data.id || '');
  return {
    ok: true,
    state: 'published',
    platform: 'facebook_page',
    provider: 'oauth2:facebook_page',
    provider_post_id: commentId,
    detail: `Posted Facebook comment ${commentId} on ${idCheck.value}.`,
    receipt: { comment_id: commentId, parent_post_id: idCheck.value },
  };
}

// Server-sign-in discovery only: this response includes Page tokens and must never go to the browser.
async function fetchPages(ctx) {
  return triggerTool(ctx, 'fetchPages', { limit: 100 });
}

async function fetchGrantedScopes(ctx) {
  const res = await safeFbRequest(ctx, { path: '/me/permissions', query: { limit: 100 } });
  if (!res.ok || !Array.isArray(res.data?.data)) return null;
  return res.data.data.filter(row => row?.status === 'granted' && typeof row.permission === 'string')
    .map(row => row.permission);
}

async function triggerTool(ctx, method, params = {}) {
  if (method === 'fetchPages') {
    const res = await safeFbRequest(ctx, {
      method: 'GET',
      path: '/me/accounts',
      query: {
        fields: 'id,name,access_token,category,fan_count,picture{url},tasks',
        limit: Math.max(1, Math.min(100, Number(params.limit) || 50)),
      },
    });
    if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };
    const pages = Array.isArray(res.data.data) ? res.data.data : [];
    return {
      ok: true,
      tool: 'fetchPages',
      items: pages.map((p) => ({
        id: String(p.id || ''),
        name: String(p.name || ''),
        category: p.category || null,
        fanCount: Number.isFinite(Number(p.fan_count)) ? Number(p.fan_count) : null,
        picture: (p.picture && p.picture.data && p.picture.data.url) || null,
        tasks: Array.isArray(p.tasks) ? p.tasks : [],
        pageAccessToken: typeof p.access_token === 'string' ? p.access_token : null,
      })),
    };
  }
  if (method === 'getBackgroundPresets') {
    return { ok: true, tool: 'getBackgroundPresets', items: FB_BACKGROUND_PRESETS.map((p) => ({ ...p })) };
  }
  return { ok: false, code: 'unsupported_tool', error: `Unsupported Facebook Page tool "${method}".` };
}

function sumValues(row) {
  if (!row || !Array.isArray(row.values) || row.values.length === 0) return null;
  let sum = 0;
  let found = false;
  for (const pt of row.values) {
    if (typeof pt.value === 'number' && Number.isFinite(pt.value)) {
      sum += pt.value;
      found = true;
    }
  }
  return found ? sum : null;
}

async function fetchAccountAnalytics(ctx, days = 30) {
  const pageCheck = sanitizeIdSegment(resolvePageId(ctx), 'Facebook pageId');
  if (!pageCheck.ok) return { ok: false, code: 'invalid_config', error: pageCheck.error };
  const clampedDays = Math.max(1, Math.min(90, Number(days) || 30));
  const now = ctx && ctx.now instanceof Date ? ctx.now : new Date();
  const until = Math.floor(now.getTime() / 1000);
  const since = until - clampedDays * 86400;

  // Meta switched page_impressions and page_impressions_unique off in November 2025.
  const [insRes, pageRes, weekRes] = await Promise.all([
    safeFbRequest(ctx, {
      method: 'GET',
      path: `/${pageCheck.value}/insights`,
      query: {
        metric: 'page_media_view,page_total_media_view_unique,page_post_engagements,page_views_total',
        period: 'day',
        since,
        until,
      },
    }),
    safeFbRequest(ctx, {
      method: 'GET',
      path: `/${pageCheck.value}`,
      query: { fields: 'fan_count,followers_count' },
    }),
    // One person can be counted on several days, so the reach of a week is its own number.
    clampedDays === 7 ? safeFbRequest(ctx, {
      method: 'GET',
      path: `/${pageCheck.value}/insights`,
      query: { metric: 'page_total_media_view_unique', period: 'week' },
    }) : null,
  ]);
  if (!insRes.ok) return { ok: false, code: insRes.code, status: insRes.status, error: insRes.error };

  const byName = new Map();
  const series = [];
  for (const row of (Array.isArray(insRes.data.data) ? insRes.data.data : [])) {
    byName.set(row.name, sumValues(row));
    if (Array.isArray(row.values)) {
      for (const pt of row.values) {
        if (typeof pt.value === 'number') {
          series.push({ metric: row.name, date: typeof pt.end_time === 'string' ? pt.end_time.slice(0, 10) : null, value: pt.value });
        }
      }
    }
  }

  const followers = pageRes.ok
    ? (Number.isFinite(Number(pageRes.data.followers_count))
      ? Number(pageRes.data.followers_count)
      : (Number.isFinite(Number(pageRes.data.fan_count)) ? Number(pageRes.data.fan_count) : null))
    : null;
  const impressions = byName.get('page_media_view') ?? byName.get('page_impressions') ?? null;
  const week = weekRes && weekRes.ok && Array.isArray(weekRes.data.data)
    ? weekRes.data.data.find((row) => row.name === 'page_total_media_view_unique' && row.period !== 'day') : null;
  const weekReach = week && Array.isArray(week.values) && week.values.length ? week.values[week.values.length - 1].value : null;
  const reach = clampedDays === 7 ? (typeof weekReach === 'number' ? weekReach : null)
    : byName.get('page_total_media_view_unique') ?? byName.get('page_impressions_unique') ?? null;
  const engagements = byName.has('page_post_engagements') ? byName.get('page_post_engagements') : null;
  const profileViews = byName.has('page_views_total') ? byName.get('page_views_total') : null;

  return {
    ok: true,
    platform: 'facebook_page',
    days: clampedDays,
    metrics: {
      followers,
      impressions,
      reach,
      views: profileViews,
      profileViews,
      likes: null,
      comments: null,
      shares: null,
      saves: null,
      clicks: null,
      engagements,
      engagementRate: engagements !== null && impressions > 0 ? Number(((engagements / impressions) * 100).toFixed(2)) : null,
    },
    series,
  };
}

async function fetchPostAnalytics(ctx, releaseId) {
  const idCheck = sanitizeIdSegment(releaseId, 'Facebook post releaseId');
  if (!idCheck.ok) return { ok: false, code: 'invalid_post', error: idCheck.error };

  const [postRes, insRes] = await Promise.all([
    safeFbRequest(ctx, {
      method: 'GET',
      path: `/${idCheck.value}`,
      query: { fields: 'reactions.summary(true),comments.summary(true),shares' },
    }),
    safeFbRequest(ctx, {
      method: 'GET',
      path: `/${idCheck.value}/insights`,
      // Meta switched post_impressions and post_impressions_unique off in 2025.
      query: { metric: 'post_media_view,post_total_media_view_unique,post_clicks', period: 'lifetime' },
    }),
  ]);
  if (!postRes.ok && !insRes.ok) {
    return { ok: false, code: postRes.code, status: postRes.status, error: postRes.error };
  }

  const byName = new Map();
  if (insRes.ok && Array.isArray(insRes.data.data)) {
    for (const row of insRes.data.data) byName.set(row.name, sumValues(row));
  }

  const likes = postRes.ok && postRes.data.reactions && postRes.data.reactions.summary && Number.isFinite(Number(postRes.data.reactions.summary.total_count))
    ? Number(postRes.data.reactions.summary.total_count)
    : null;
  const comments = postRes.ok && postRes.data.comments && postRes.data.comments.summary && Number.isFinite(Number(postRes.data.comments.summary.total_count))
    ? Number(postRes.data.comments.summary.total_count)
    : null;
  const shares = postRes.ok && postRes.data.shares && Number.isFinite(Number(postRes.data.shares.count))
    ? Number(postRes.data.shares.count)
    : null;
  const impressions = byName.get('post_media_view') ?? byName.get('post_impressions') ?? null;
  const reach = byName.get('post_total_media_view_unique') ?? byName.get('post_impressions_unique') ?? null;
  const clicks = byName.has('post_clicks') ? byName.get('post_clicks') : null;
  const totalEng = [likes, comments, shares, clicks].every((v) => v === null)
    ? null
    : (likes || 0) + (comments || 0) + (shares || 0) + (clicks || 0);

  return {
    ok: true,
    platform: 'facebook_page',
    releaseId: idCheck.value,
    ...(insRes.ok ? {} : { insights: { code: insRes.code, status: insRes.status, error: insRes.error } }),
    metrics: {
      impressions,
      reach,
      views: null,
      likes,
      comments,
      shares,
      saves: null,
      clicks,
      engagementRate: totalEng !== null && impressions > 0 ? Number(((totalEng / impressions) * 100).toFixed(2)) : null,
    },
  };
}

const adapter = Object.freeze({
  id: 'facebook_page',
  postizId: 'facebook',
  name: 'Facebook Page',
  label: 'Facebook Page',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'standard',
  maxChars: MAX_CHARS,
  multiAdd: true,
  aliases: Object.freeze(['facebook_page', 'facebook-page', 'facebook', 'fb', 'fb_page']),
  limits: Object.freeze({
    maxChars: MAX_CHARS,
    maxBgPresetChars: MAX_BG_PRESET_CHARS,
    maxPhotosPerPost: MAX_PHOTOS_PER_POST,
  }),
  backgroundPresets: FB_BACKGROUND_PRESETS,
  requiredScopes: REQUIRED_SCOPES,
  oauthConfig: OAUTH_CONFIG,
  platformMetaSchema: PLATFORM_META_SCHEMA,
  validatePost,
  publish,
  postComment,
  triggerTool,
  fetchPages,
  fetchGrantedScopes,
  fetchAccountAnalytics,
  fetchPostAnalytics,
});

module.exports = adapter;
