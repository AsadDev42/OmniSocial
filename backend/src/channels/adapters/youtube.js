'use strict';

// OmniSocial Tier-2 Native OAuth2 Adapter: YouTube Data API v3 & Analytics v2 (PZ-008)
// Supports Shorts & long-form resumable video uploads, title (1–100c), description (<=5000c),
// exact YouTube 500-char quoted-space tag validation, categoryId, privacyStatus, madeForKids,
// made_with_ai (containsSyntheticMedia), custom thumbnail upload, fetchChannels/getCategories tools,
// and Channel (7/30/90d) + Video Analytics. Pure Node (zero external deps, SSRF-safe, secret-redacting).

const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');

const YT_DATA_BASE = 'https://www.googleapis.com/youtube/v3';
const YT_UPLOAD_BASE = 'https://www.googleapis.com/upload/youtube/v3';
const YT_ANALYTICS_BASE = 'https://youtubeanalytics.googleapis.com/v2';
const ALLOWED_API_HOSTS = new Set(['www.googleapis.com', 'youtubeanalytics.googleapis.com']);

const MAX_DESCRIPTION_CHARS = 5000;
const MAX_TITLE_CHARS = 100;
const MAX_TAGS_QUOTED_CHARS = 500;
const MAX_TAGS_COUNT = 30;
const MAX_META_BYTES = 16384;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 30000;

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const REQUIRED_SCOPES = Object.freeze([
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/yt-analytics.readonly',
]);

const OAUTH_CONFIG = Object.freeze({
  provider: 'youtube',
  authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: 'https://oauth2.googleapis.com/token',
  revokeUrl: 'https://oauth2.googleapis.com/revoke',
  pkce: true,
  multiAdd: true,
  scopeSeparator: ' ',
  envClientIdKey: 'OMNI_OAUTH_GOOGLE_CLIENT_ID',
  envClientSecretKey: 'OMNI_OAUTH_GOOGLE_CLIENT_SECRET',
  scopes: REQUIRED_SCOPES,
  tokenPlacement: 'bearer',
  extraAuthorizeParams: Object.freeze({
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
  }),
});

const PLATFORM_META_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: ['title'],
  properties: {
    title: {
      type: 'string',
      minLength: 1,
      maxLength: MAX_TITLE_CHARS,
      title: 'Video Title',
    },
    privacy: {
      type: 'string',
      enum: ['public', 'unlisted', 'private'],
      title: 'Privacy Status',
    },
    tags: {
      type: 'array',
      items: { type: 'string', maxLength: 100 },
      maxItems: MAX_TAGS_COUNT,
      title: 'Video Tags (YouTube 500-char quoted-space limit)',
    },
    category_id: {
      type: 'string',
      maxLength: 16,
      title: 'YouTube Category ID',
    },
    made_for_kids: {
      type: 'boolean',
      title: 'Made for Kids (COPPA)',
    },
    made_with_ai: {
      type: 'boolean',
      title: 'Altered or Synthetic Content',
    },
    is_short: {
      type: 'boolean',
      title: 'Publish as YouTube Short',
    },
    thumbnail: {
      type: 'string',
      format: 'uri',
      maxLength: 2048,
      title: 'Custom Thumbnail Image URL',
    },
    default_language: {
      type: 'string',
      maxLength: 16,
      title: 'Default Language (BCP-47)',
    },
    publish_at: {
      type: 'string',
      maxLength: 64,
      title: 'Scheduled Publish Time (ISO-8601, requires privacy=private)',
    },
  },
});

const META_ALIASES = Object.freeze({
  privacyStatus: 'privacy',
  privacy_status: 'privacy',
  type: 'privacy',
  categoryId: 'category_id',
  selfDeclaredMadeForKids: 'made_for_kids',
  madeForKids: 'made_for_kids',
  madeWithAi: 'made_with_ai',
  containsSyntheticMedia: 'made_with_ai',
  isShort: 'is_short',
  thumbnail_url: 'thumbnail',
  thumbnailUrl: 'thumbnail',
  defaultLanguage: 'default_language',
  publishAt: 'publish_at',
});

function collectSecrets(ctx = {}) {
  const raw = [
    ctx.accessToken,
    ctx.refreshToken,
    ctx.clientSecret,
    ctx.apiKey,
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
  out = out.replace(/([?&](?:access_token|key)=)[^&\s"'<>]+/gi, '$1[redacted]');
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
  if (!s || !/^[A-Za-z0-9_-]{3,64}$/.test(s)) return { ok: false, error: `Invalid ${label}.` };
  return { ok: true, value: s };
}

function clampTimeout(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n)) return DEFAULT_TIMEOUT_MS;
  return Math.max(100, Math.min(60000, Math.floor(n)));
}

function getHeaderCaseInsensitive(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === 'function') return headers.get(name);
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) return v;
  }
  return null;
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

// Exact YouTube quoted-space tag length calculator (Postiz PZ-008 parity):
// Tags containing spaces are counted wrapped in quotes ("tag name"), separated by commas.
function computeYouTubeTagsLength(tags) {
  if (!Array.isArray(tags) || tags.length === 0) return 0;
  const formatted = tags.map((t) => (/\s/.test(t) ? `"${t}"` : t));
  return formatted.join(',').length;
}

async function safeGoogleRequest(ctx, { method = 'GET', url, query = null, headers = {}, body = undefined } = {}) {
  const secrets = collectSecrets(ctx);
  const fetchImpl = (ctx && typeof ctx.fetchImpl === 'function') ? ctx.fetchImpl : globalThis.fetch;
  if (typeof fetchImpl !== 'function') return { ok: false, code: 'invalid_config', error: 'No fetch implementation available.' };
  const token = resolveAccessToken(ctx);
  if (!token) return { ok: false, code: 'invalid_config', error: 'YouTube OAuth2 accessToken is required.' };

  let urlObj;
  try { urlObj = new URL(url); } catch { return { ok: false, code: 'ssrf_blocked', error: 'Invalid YouTube API URL.' }; }
  const host = urlObj.hostname.toLowerCase();
  if (!ALLOWED_API_HOSTS.has(host) && !host.endsWith('.googleapis.com')) {
    return { ok: false, code: 'ssrf_blocked', error: `Blocked non-Google API host "${host}".` };
  }
  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') urlObj.searchParams.set(k, String(v));
    }
  }

  const targetUrl = urlObj.toString();
  const urlCheck = validatePublicHttpsUrl(targetUrl, { label: 'YouTube API URL' });
  if (!urlCheck.ok) return { ok: false, code: 'ssrf_blocked', error: redactSecrets(urlCheck.error, secrets) };
  if (ctx && typeof ctx.lookupImpl === 'function') {
    const dnsCheck = await verifyPublicDnsHost(targetUrl, ctx.lookupImpl);
    if (!dnsCheck.ok) return { ok: false, code: 'ssrf_blocked', error: redactSecrets(dnsCheck.error, secrets) };
  }

  const reqHeaders = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
    ...headers,
  };
  let payload = body;
  if (payload !== undefined && payload !== null && !Buffer.isBuffer(payload) && !(payload instanceof Uint8Array) && typeof payload !== 'string') {
    reqHeaders['Content-Type'] = reqHeaders['Content-Type'] || 'application/json';
    payload = JSON.stringify(payload);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), clampTimeout(ctx && ctx.timeoutMs));
  if (typeof timer.unref === 'function') timer.unref();

  try {
    const res = await fetchImpl(targetUrl, {
      method,
      headers: reqHeaders,
      body: method === 'GET' ? undefined : payload,
      redirect: 'error',
      signal: controller.signal,
    });
    const rawText = await readResponseTextCapped(res);
    let data = null;
    if (rawText) {
      try { data = JSON.parse(rawText); } catch { data = { raw: rawText }; }
    }
    const status = typeof res.status === 'number' ? res.status : (res.ok ? 200 : 500);
    if (!res.ok) {
      const apiErr = (data && data.error && (data.error.message || JSON.stringify(data.error))) || rawText || `HTTP ${status}`;
      const code = status === 401 ? 'auth_expired' : (status === 429 || status === 403 && /quota/i.test(apiErr) ? 'rate_limited' : 'upstream_error');
      return { ok: false, code, status, error: redactSecrets(`YouTube API error (${status}): ${apiErr}`, secrets) };
    }
    return { ok: true, status, data: data || {}, headers: res.headers };
  } catch (err) {
    const msg = err && err.name === 'AbortError'
      ? 'YouTube API request timed out.'
      : (err && err.message ? err.message : 'Network error calling YouTube API.');
    return { ok: false, code: 'network_error', error: redactSecrets(msg, secrets) };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchExternalBytes(ctx, url, label) {
  const secrets = collectSecrets(ctx);
  const checked = validatePublicHttpsUrl(url, { label });
  if (!checked.ok) return { ok: false, code: 'ssrf_blocked', error: checked.error };
  if (ctx && typeof ctx.lookupImpl === 'function') {
    const dnsCheck = await verifyPublicDnsHost(checked.url, ctx.lookupImpl);
    if (!dnsCheck.ok) return { ok: false, code: 'ssrf_blocked', error: dnsCheck.error };
  }
  const fetchImpl = (ctx && typeof ctx.fetchImpl === 'function') ? ctx.fetchImpl : globalThis.fetch;
  try {
    const res = await fetchImpl(checked.url, { method: 'GET', redirect: 'error' });
    if (!res.ok) return { ok: false, code: 'upstream_error', error: redactSecrets(`Failed to download ${label} (HTTP ${res.status}).`, secrets) };
    let buf;
    if (typeof res.arrayBuffer === 'function') buf = Buffer.from(await res.arrayBuffer());
    else if (typeof res.text === 'function') buf = Buffer.from(await res.text(), 'utf8');
    else buf = Buffer.alloc(0);
    const contentType = getHeaderCaseInsensitive(res.headers, 'content-type') || 'video/mp4';
    return { ok: true, buffer: buf, contentType };
  } catch (err) {
    return { ok: false, code: 'network_error', error: redactSecrets(err && err.message ? err.message : `Failed to download ${label}.`, secrets) };
  }
}

function resolvePrimaryVideoUrl(post) {
  if (typeof post.media === 'string' && post.media.trim()) return post.media.trim();
  const list = Array.isArray(post.media) ? post.media : (Array.isArray(post.mediaUrls) ? post.mediaUrls : []);
  if (list.length === 0) return '';
  const first = list[0];
  if (typeof first === 'string') return first.trim();
  if (first && typeof first === 'object' && typeof first.url === 'string') return first.url.trim();
  return '';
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
      errors.push(`Unsupported platform_meta field "${rawKey}" for YouTube.`);
      continue;
    }

    if (key === 'title') {
      const t = typeof rawVal === 'string' ? rawVal.trim() : '';
      if (!t || CONTROL_CHARS_RE.test(t)) errors.push('YouTube video title is required and cannot contain control characters.');
      else if (/[<>]/.test(t)) errors.push('YouTube video title cannot contain "<" or ">" characters.');
      else if (countGraphemes(t) > MAX_TITLE_CHARS) errors.push(`YouTube title exceeds ${MAX_TITLE_CHARS} characters.`);
      else meta.title = t;
    } else if (key === 'privacy') {
      const v = String(rawVal).trim().toLowerCase();
      if (!allowedProps.privacy.enum.includes(v)) errors.push('platform_meta.privacy must be public, unlisted, or private.');
      else meta.privacy = v;
    } else if (key === 'category_id') {
      const c = String(rawVal).trim();
      if (!/^\d{1,16}$/.test(c)) errors.push('platform_meta.category_id must be a numeric YouTube category ID.');
      else meta.category_id = c;
    } else if (key === 'made_for_kids') {
      if (typeof rawVal === 'boolean') meta.made_for_kids = rawVal;
      else if (rawVal === 'yes' || rawVal === 'no') meta.made_for_kids = rawVal === 'yes';
      else errors.push('platform_meta.made_for_kids must be a boolean (or yes/no).');
    } else if (key === 'made_with_ai' || key === 'is_short') {
      if (typeof rawVal !== 'boolean') errors.push(`platform_meta.${key} must be a boolean.`);
      else meta[key] = rawVal;
    } else if (key === 'thumbnail') {
      const rawUrl = typeof rawVal === 'object' && rawVal.url ? rawVal.url : rawVal;
      const checked = validatePublicHttpsUrl(rawUrl, { label: 'platform_meta.thumbnail' });
      if (!checked.ok) errors.push(checked.error);
      else meta.thumbnail = checked.url;
    } else if (key === 'default_language') {
      const lang = String(rawVal).trim();
      if (!/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(lang)) errors.push('platform_meta.default_language must be a valid BCP-47 language code.');
      else meta.default_language = lang;
    } else if (key === 'publish_at') {
      const ts = Date.parse(String(rawVal));
      if (!Number.isFinite(ts)) errors.push('platform_meta.publish_at must be a valid ISO-8601 timestamp.');
      else meta.publish_at = new Date(ts).toISOString();
    } else if (key === 'tags') {
      const arr = Array.isArray(rawVal)
        ? rawVal
        : (typeof rawVal === 'string' ? rawVal.split(',').map((s) => s.trim()).filter(Boolean) : null);
      if (!arr) {
        errors.push('platform_meta.tags must be an array of strings.');
      } else if (arr.length > MAX_TAGS_COUNT) {
        errors.push(`YouTube allows at most ${MAX_TAGS_COUNT} tags.`);
      } else {
        const cleaned = [];
        let bad = false;
        for (const item of arr) {
          const s = typeof item === 'string' ? item.trim() : (item && typeof item.label === 'string' ? item.label.trim() : '');
          if (!s || CONTROL_CHARS_RE.test(s) || /[<>]/.test(s)) {
            errors.push('YouTube tags must be clean non-empty strings without "<" or ">".');
            bad = true;
            break;
          }
          cleaned.push(s);
        }
        if (!bad) {
          const quotedLen = computeYouTubeTagsLength(cleaned);
          if (quotedLen > MAX_TAGS_QUOTED_CHARS) {
            errors.push(`YouTube tags exceed ${MAX_TAGS_QUOTED_CHARS}-character quoted-space limit (${quotedLen} chars).`);
          } else {
            meta.tags = cleaned;
          }
        }
      }
    }
  }

  // Fallback title from post.title if omitted in platform_meta
  if (!meta.title && typeof post.title === 'string' && post.title.trim()) {
    const fallbackTitle = post.title.trim();
    if (/[<>]/.test(fallbackTitle)) errors.push('YouTube video title cannot contain "<" or ">" characters.');
    else if (countGraphemes(fallbackTitle) > MAX_TITLE_CHARS) errors.push(`YouTube title exceeds ${MAX_TITLE_CHARS} characters.`);
    else meta.title = fallbackTitle;
  }
  if (!meta.title) {
    errors.push('YouTube requires a video title (1–100 characters).');
  }

  const description = typeof post.text === 'string' ? post.text : '';
  const descChars = countGraphemes(description);
  if (descChars > MAX_DESCRIPTION_CHARS) {
    errors.push(`YouTube description exceeds ${MAX_DESCRIPTION_CHARS} characters (${descChars}).`);
  }

  const videoUrl = resolvePrimaryVideoUrl(post);
  const hasBuffer = Buffer.isBuffer(post.videoBuffer) || post.videoBuffer instanceof Uint8Array;
  if (!videoUrl && !hasBuffer) {
    errors.push('YouTube requires 1 video attachment (public HTTPS URL or videoBuffer).');
  }
  let normalizedVideoUrl = '';
  if (videoUrl) {
    const checked = validatePublicHttpsUrl(videoUrl, { label: 'YouTube video media URL' });
    if (!checked.ok) errors.push(checked.error);
    else normalizedVideoUrl = checked.url;
  }

  if (meta.publish_at && meta.privacy && meta.privacy !== 'private') {
    errors.push('YouTube publish_at scheduled publishing requires privacy="private".');
  }

  if (errors.length > 0) {
    const code = descChars > MAX_DESCRIPTION_CHARS
      ? 'caption_too_long'
      : (errors.some((e) => e.includes('not an allowed public HTTPS') || e.includes('must use https://')) ? 'ssrf_blocked' : 'invalid_post');
    return { ok: false, code, error: errors[0], errors };
  }

  return {
    ok: true,
    normalized: {
      description,
      videoUrl: normalizedVideoUrl,
      hasBuffer,
      meta: {
        privacy: 'private',
        category_id: '22',
        made_for_kids: false,
        made_with_ai: false,
        is_short: false,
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
      platform: 'youtube',
      code: check.code,
      detail: redactSecrets(check.error, secrets),
      error: redactSecrets(check.error, secrets),
      errors: check.errors,
    };
  }

  if (!resolveAccessToken(ctx)) {
    return { ok: false, state: 'failed', platform: 'youtube', code: 'invalid_config', detail: 'YouTube OAuth2 accessToken is required.', error: 'YouTube OAuth2 accessToken is required.' };
  }
  const { description, videoUrl, hasBuffer, meta } = check.normalized;

  let videoBytes;
  let videoContentType = 'video/mp4';
  if (hasBuffer) {
    videoBytes = Buffer.from(post.videoBuffer);
  } else {
    const dl = await fetchExternalBytes(ctx, videoUrl, 'YouTube video');
    if (!dl.ok) return { ok: false, state: 'failed', platform: 'youtube', code: dl.code, detail: dl.error, error: dl.error };
    videoBytes = dl.buffer;
    if (dl.contentType && dl.contentType.startsWith('video/')) videoContentType = dl.contentType;
  }

  if (ctx && typeof ctx.onBeforeSend === 'function') ctx.onBeforeSend();

  const finalDescription = meta.is_short && !/#shorts\b/i.test(description) && !/#shorts\b/i.test(meta.title)
    ? `${description ? `${description}\n\n` : ''}#Shorts`.slice(0, MAX_DESCRIPTION_CHARS)
    : description;

  const metadataPayload = {
    snippet: {
      title: meta.title,
      description: finalDescription,
      categoryId: meta.category_id,
      ...(Array.isArray(meta.tags) && meta.tags.length ? { tags: meta.tags } : {}),
      ...(meta.default_language ? { defaultLanguage: meta.default_language } : {}),
    },
    status: {
      privacyStatus: meta.privacy,
      selfDeclaredMadeForKids: Boolean(meta.made_for_kids),
      ...(meta.made_with_ai ? { containsSyntheticMedia: true } : {}),
      ...(meta.publish_at ? { publishAt: meta.publish_at } : {}),
    },
  };

  // Phase 1: Initiate resumable upload session
  const initRes = await safeGoogleRequest(ctx, {
    method: 'POST',
    url: `${YT_UPLOAD_BASE}/videos`,
    query: { uploadType: 'resumable', part: 'snippet,status' },
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Length': String(videoBytes.length),
      'X-Upload-Content-Type': videoContentType,
    },
    body: metadataPayload,
  });
  if (!initRes.ok) {
    return { ok: false, state: 'failed', platform: 'youtube', code: initRes.code, status: initRes.status, detail: initRes.error, error: initRes.error };
  }

  const uploadLocation = getHeaderCaseInsensitive(initRes.headers, 'location');
  if (!uploadLocation) {
    return { ok: false, state: 'failed', platform: 'youtube', code: 'upstream_error', detail: 'YouTube resumable upload did not return a Location header.', error: 'YouTube resumable upload did not return a Location header.' };
  }

  // Phase 2: Upload video bytes to SSRF-validated Google resumable upload URL
  const uploadRes = await safeGoogleRequest(ctx, {
    method: 'PUT',
    url: uploadLocation,
    headers: {
      'Content-Type': videoContentType,
      'Content-Length': String(videoBytes.length),
    },
    body: videoBytes,
  });
  if (!uploadRes.ok) {
    return { ok: false, state: 'failed', platform: 'youtube', code: uploadRes.code, status: uploadRes.status, detail: uploadRes.error, error: uploadRes.error };
  }

  const videoId = String((uploadRes.data && uploadRes.data.id) || '');
  if (!videoId) {
    return { ok: false, state: 'failed', platform: 'youtube', code: 'upstream_error', detail: 'YouTube upload completed without returning a video ID.', error: 'YouTube upload completed without returning a video ID.' };
  }

  // Phase 3: Optional custom thumbnail upload
  let thumbnailUploaded = false;
  if (meta.thumbnail) {
    const thumbDl = await fetchExternalBytes(ctx, meta.thumbnail, 'YouTube thumbnail');
    if (thumbDl.ok) {
      const thumbType = thumbDl.contentType && thumbDl.contentType.startsWith('image/') ? thumbDl.contentType : 'image/jpeg';
      const thumbRes = await safeGoogleRequest(ctx, {
        method: 'POST',
        url: `${YT_UPLOAD_BASE}/thumbnails/set`,
        query: { videoId, uploadType: 'media' },
        headers: { 'Content-Type': thumbType },
        body: thumbDl.buffer,
      });
      if (thumbRes.ok) thumbnailUploaded = true;
    }
  }

  const postUrl = meta.is_short
    ? `https://www.youtube.com/shorts/${videoId}`
    : `https://www.youtube.com/watch?v=${videoId}`;

  return {
    ok: true,
    state: 'published',
    platform: 'youtube',
    provider: 'oauth2:youtube',
    provider_post_id: videoId,
    release_id: videoId,
    provider_post_url: postUrl,
    detail: `Uploaded YouTube ${meta.is_short ? 'Short' : 'video'} | provider_post_id: ${videoId} | provider_post_url: ${postUrl}`,
    receipt: {
      video_id: videoId,
      title: meta.title,
      privacy: meta.privacy,
      is_short: Boolean(meta.is_short),
      made_for_kids: Boolean(meta.made_for_kids),
      made_with_ai: Boolean(meta.made_with_ai),
      thumbnail_uploaded: thumbnailUploaded,
    },
  };
}

async function triggerTool(ctx, method, params = {}) {
  if (method === 'fetchChannels') {
    const res = await safeGoogleRequest(ctx, {
      method: 'GET',
      url: `${YT_DATA_BASE}/channels`,
      query: { part: 'snippet,statistics', mine: 'true' },
    });
    if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };
    const items = Array.isArray(res.data.items) ? res.data.items : [];
    return {
      ok: true,
      tool: 'fetchChannels',
      items: items.map((ch) => ({
        id: String(ch.id || ''),
        name: String((ch.snippet && ch.snippet.title) || ''),
        customUrl: (ch.snippet && ch.snippet.customUrl) || null,
        picture: (ch.snippet && ch.snippet.thumbnails && ch.snippet.thumbnails.default && ch.snippet.thumbnails.default.url) || null,
        subscribers: ch.statistics && ch.statistics.subscriberCount !== undefined ? Number(ch.statistics.subscriberCount) : null,
      })),
    };
  }
  if (method === 'getCategories') {
    const regionCode = typeof params.regionCode === 'string' && /^[A-Z]{2}$/i.test(params.regionCode)
      ? params.regionCode.toUpperCase()
      : 'US';
    const res = await safeGoogleRequest(ctx, {
      method: 'GET',
      url: `${YT_DATA_BASE}/videoCategories`,
      query: { part: 'snippet', regionCode },
    });
    if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };
    const items = Array.isArray(res.data.items) ? res.data.items : [];
    return {
      ok: true,
      tool: 'getCategories',
      items: items
        .filter((c) => !c.snippet || c.snippet.assignable !== false)
        .map((c) => ({ id: String(c.id || ''), title: String((c.snippet && c.snippet.title) || '') })),
    };
  }
  return { ok: false, code: 'unsupported_tool', error: `Unsupported YouTube tool "${method}".` };
}

async function fetchAccountAnalytics(ctx, days = 30) {
  const clampedDays = Math.max(1, Math.min(90, Number(days) || 30));
  const now = ctx && ctx.now instanceof Date ? ctx.now : new Date();
  const endDate = now.toISOString().slice(0, 10);
  const startDate = new Date(now.getTime() - clampedDays * 86400000).toISOString().slice(0, 10);

  const [reportRes, chanRes] = await Promise.all([
    safeGoogleRequest(ctx, {
      method: 'GET',
      url: `${YT_ANALYTICS_BASE}/reports`,
      query: {
        ids: 'channel==MINE',
        startDate,
        endDate,
        metrics: 'views,estimatedMinutesWatched,likes,comments,shares,subscribersGained',
        dimensions: 'day',
        sort: 'day',
      },
    }),
    safeGoogleRequest(ctx, {
      method: 'GET',
      url: `${YT_DATA_BASE}/channels`,
      query: { part: 'statistics', mine: 'true' },
    }),
  ]);
  if (!reportRes.ok) return { ok: false, code: reportRes.code, status: reportRes.status, error: reportRes.error };

  const headers = Array.isArray(reportRes.data.columnHeaders) ? reportRes.data.columnHeaders.map((h) => h.name) : [];
  const rows = Array.isArray(reportRes.data.rows) ? reportRes.data.rows : [];
  const colIdx = (name) => headers.indexOf(name);

  let views = null;
  let watchTimeMinutes = null;
  let likes = null;
  let comments = null;
  let shares = null;
  const series = [];

  for (const row of rows) {
    const d = colIdx('day') >= 0 ? row[colIdx('day')] : null;
    const v = colIdx('views') >= 0 && typeof row[colIdx('views')] === 'number' ? row[colIdx('views')] : null;
    const w = colIdx('estimatedMinutesWatched') >= 0 && typeof row[colIdx('estimatedMinutesWatched')] === 'number' ? row[colIdx('estimatedMinutesWatched')] : null;
    const l = colIdx('likes') >= 0 && typeof row[colIdx('likes')] === 'number' ? row[colIdx('likes')] : null;
    const c = colIdx('comments') >= 0 && typeof row[colIdx('comments')] === 'number' ? row[colIdx('comments')] : null;
    const s = colIdx('shares') >= 0 && typeof row[colIdx('shares')] === 'number' ? row[colIdx('shares')] : null;
    if (v !== null) {
      views = (views || 0) + v;
      if (d) series.push({ metric: 'views', date: String(d), value: v });
    }
    if (w !== null) watchTimeMinutes = (watchTimeMinutes || 0) + w;
    if (l !== null) likes = (likes || 0) + l;
    if (c !== null) comments = (comments || 0) + c;
    if (s !== null) shares = (shares || 0) + s;
  }

  const chStats = chanRes.ok && Array.isArray(chanRes.data.items) && chanRes.data.items[0] && chanRes.data.items[0].statistics;
  const followers = chStats && chStats.subscriberCount !== undefined ? Number(chStats.subscriberCount) : null;
  const totalEng = [likes, comments, shares].every((v) => v === null)
    ? null
    : (likes || 0) + (comments || 0) + (shares || 0);

  return {
    ok: true,
    platform: 'youtube',
    days: clampedDays,
    metrics: {
      followers,
      impressions: null,
      reach: null,
      views,
      watchTimeMinutes,
      profileViews: null,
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

async function fetchPostAnalytics(ctx, releaseId) {
  const idCheck = sanitizeIdSegment(releaseId, 'YouTube video ID');
  if (!idCheck.ok) return { ok: false, code: 'invalid_post', error: idCheck.error };

  const res = await safeGoogleRequest(ctx, {
    method: 'GET',
    url: `${YT_DATA_BASE}/videos`,
    query: { part: 'statistics', id: idCheck.value },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };

  const item = Array.isArray(res.data.items) && res.data.items[0] ? res.data.items[0] : null;
  const s = (item && item.statistics) || {};
  const views = s.viewCount !== undefined ? Number(s.viewCount) : null;
  const likes = s.likeCount !== undefined ? Number(s.likeCount) : null;
  const comments = s.commentCount !== undefined ? Number(s.commentCount) : null;
  const totalEng = [likes, comments].every((v) => v === null) ? null : (likes || 0) + (comments || 0);

  return {
    ok: true,
    platform: 'youtube',
    releaseId: idCheck.value,
    metrics: {
      impressions: null,
      reach: null,
      views,
      likes,
      comments,
      shares: null,
      saves: null,
      clicks: null,
      engagementRate: totalEng !== null && views > 0 ? Number(((totalEng / views) * 100).toFixed(2)) : null,
    },
  };
}

const adapter = Object.freeze({
  id: 'youtube',
  postizId: 'youtube',
  name: 'YouTube',
  label: 'YouTube',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'standard',
  maxChars: MAX_DESCRIPTION_CHARS,
  multiAdd: true,
  aliases: Object.freeze(['youtube', 'yt', 'youtube.com', 'youtu.be']),
  limits: Object.freeze({
    maxChars: MAX_DESCRIPTION_CHARS,
    maxTitleChars: MAX_TITLE_CHARS,
    maxTagsQuotedChars: MAX_TAGS_QUOTED_CHARS,
    maxTagsCount: MAX_TAGS_COUNT,
  }),
  computeYouTubeTagsLength,
  requiredScopes: REQUIRED_SCOPES,
  oauthConfig: OAUTH_CONFIG,
  platformMetaSchema: PLATFORM_META_SCHEMA,
  validatePost,
  publish,
  triggerTool,
  fetchAccountAnalytics,
  fetchPostAnalytics,
});

module.exports = adapter;
