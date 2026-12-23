'use strict';

// OmniSocial Tier-2 Native OAuth2 Adapter: Pinterest API v5 (PZ-011)
// Supports single image, multi-image (up to 5 images), video + mandatory cover image Pins,
// board_id, board_section_id, title (<=100c), description (<=500c), destination link,
// alt_text (<=500c), dominant_color (#RRGGBB), getBoards tool, and Account (7/30/90d) + Pin Analytics.
// Pure Node (zero external deps, SSRF-safe, secret-redacting).

const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');

const PINTEREST_API_BASE = 'https://api.pinterest.com/v5';
const ALLOWED_API_HOSTS = new Set(['api.pinterest.com']);

const MAX_CHARS = 500;
const MAX_TITLE_CHARS = 100;
const MAX_ALT_TEXT_CHARS = 500;
const MAX_IMAGES = 5;
const MAX_META_BYTES = 16384;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 15000;

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm)(?:[?#].*)?$/i;

const REQUIRED_SCOPES = Object.freeze([
  'boards:read',
  'boards:write',
  'pins:read',
  'pins:write',
  'user_accounts:read',
]);

const OAUTH_CONFIG = Object.freeze({
  provider: 'pinterest',
  authorizeUrl: 'https://www.pinterest.com/oauth/',
  tokenUrl: 'https://api.pinterest.com/v5/oauth/token',
  pkce: false,
  multiAdd: false,
  scopeSeparator: ',',
  tokenAuthMethod: 'basic',
  envClientIdKey: 'OMNI_OAUTH_PINTEREST_CLIENT_ID',
  envClientSecretKey: 'OMNI_OAUTH_PINTEREST_CLIENT_SECRET',
  scopes: REQUIRED_SCOPES,
  tokenPlacement: 'bearer',
});

const PLATFORM_META_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: ['board_id'],
  properties: {
    board_id: { type: 'string', minLength: 1, maxLength: 128, title: 'Board ID' },
    board_section_id: { type: 'string', maxLength: 128, title: 'Board Section ID' },
    title: { type: 'string', maxLength: MAX_TITLE_CHARS, title: 'Pin Title' },
    link: { type: 'string', format: 'uri', maxLength: 2048, title: 'Destination Link URL' },
    alt_text: { type: 'string', maxLength: MAX_ALT_TEXT_CHARS, title: 'Pin Alt Text' },
    dominant_color: { type: 'string', pattern: '^#[0-9A-Fa-f]{6}$', maxLength: 7, title: 'Dominant Hex Color (#RRGGBB)' },
  },
});

const META_ALIASES = Object.freeze({
  board: 'board_id',
  boardId: 'board_id',
  boardSectionId: 'board_section_id',
  altText: 'alt_text',
  dominantColor: 'dominant_color',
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
  if (!s || !/^[A-Za-z0-9._-]{1,128}$/.test(s)) return { ok: false, error: `Invalid ${label}.` };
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

async function safePinterestRequest(ctx, { method = 'GET', path, query = null, body = null } = {}) {
  const secrets = collectSecrets(ctx);
  const fetchImpl = (ctx && typeof ctx.fetchImpl === 'function') ? ctx.fetchImpl : globalThis.fetch;
  if (typeof fetchImpl !== 'function') return { ok: false, code: 'invalid_config', error: 'No fetch implementation available.' };
  const token = resolveAccessToken(ctx);
  if (!token) return { ok: false, code: 'invalid_config', error: 'Pinterest OAuth2 accessToken is required.' };

  const urlObj = new URL(`${PINTEREST_API_BASE}${path.startsWith('/') ? path : `/${path}`}`);
  if (!ALLOWED_API_HOSTS.has(urlObj.hostname.toLowerCase())) {
    return { ok: false, code: 'ssrf_blocked', error: `Blocked Pinterest API host "${urlObj.hostname}".` };
  }
  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') urlObj.searchParams.set(k, String(v));
    }
  }

  const targetUrl = urlObj.toString();
  const urlCheck = validatePublicHttpsUrl(targetUrl, { label: 'Pinterest API URL' });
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
    if (!res.ok) {
      const apiMsg = (data && (data.message || data.error)) || rawText || `HTTP ${status}`;
      const code = status === 401 ? 'auth_expired' : (status === 429 ? 'rate_limited' : 'upstream_error');
      return { ok: false, code, status, error: redactSecrets(`Pinterest API error (${status}): ${apiMsg}`, secrets) };
    }
    return { ok: true, status, data: data || {} };
  } catch (err) {
    const msg = err && err.name === 'AbortError'
      ? 'Pinterest API request timed out.'
      : (err && err.message ? err.message : 'Network error calling Pinterest API.');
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
      errors.push(`Unsupported platform_meta field "${rawKey}" for Pinterest.`);
      continue;
    }

    if (key === 'board_id' || key === 'board_section_id') {
      const s = String(rawVal).trim();
      if (!/^[A-Za-z0-9._-]{1,128}$/.test(s)) errors.push(`platform_meta.${key} must be a valid board identifier.`);
      else meta[key] = s;
    } else if (key === 'title') {
      if (typeof rawVal !== 'string' || CONTROL_CHARS_RE.test(rawVal) || countGraphemes(rawVal.trim()) > MAX_TITLE_CHARS) {
        errors.push(`Pinterest title must be <= ${MAX_TITLE_CHARS} characters.`);
      } else meta.title = rawVal.trim();
    } else if (key === 'link') {
      const checked = validatePublicHttpsUrl(rawVal, { label: 'platform_meta.link' });
      if (!checked.ok) errors.push(checked.error);
      else meta.link = checked.url;
    } else if (key === 'alt_text') {
      if (typeof rawVal !== 'string' || CONTROL_CHARS_RE.test(rawVal) || countGraphemes(rawVal.trim()) > MAX_ALT_TEXT_CHARS) {
        errors.push(`Pinterest alt_text must be <= ${MAX_ALT_TEXT_CHARS} characters.`);
      } else meta.alt_text = rawVal.trim();
    } else if (key === 'dominant_color') {
      const c = String(rawVal).trim();
      if (!HEX_COLOR_RE.test(c)) errors.push('platform_meta.dominant_color must be a 6-digit hex color (#RRGGBB).');
      else meta.dominant_color = c.toUpperCase();
    }
  }

  if (!meta.board_id) {
    errors.push('Pinterest requires platform_meta.board_id.');
  }

  const description = typeof post.text === 'string' ? post.text : '';
  const descChars = countGraphemes(description);
  if (descChars > MAX_CHARS) {
    errors.push(`Pinterest Pin description exceeds ${MAX_CHARS} characters (${descChars}).`);
  }

  const media = normalizeMediaList(post);
  if (media.length === 0) {
    errors.push('Pinterest requires at least 1 image (up to 5) or 1 video + cover image.');
  }
  for (let i = 0; i < media.length; i++) {
    const checked = validatePublicHttpsUrl(media[i].url, { label: `media[${i}].url` });
    if (!checked.ok) errors.push(checked.error);
    else media[i].url = checked.url;
  }

  const videos = media.filter((m) => m.type === 'video');
  const images = media.filter((m) => m.type === 'image');
  if (videos.length > 1) {
    errors.push('Pinterest supports at most 1 video per Pin.');
  } else if (videos.length === 1) {
    if (images.length < 1) {
      errors.push('Pinterest video Pins require a mandatory cover image as the 2nd media item.');
    }
  } else if (images.length > MAX_IMAGES) {
    errors.push(`Pinterest carousel Pins support at most ${MAX_IMAGES} images.`);
  }

  if (errors.length > 0) {
    const code = descChars > MAX_CHARS
      ? 'caption_too_long'
      : (errors.some((e) => e.includes('not an allowed public HTTPS') || e.includes('must use https://')) ? 'ssrf_blocked' : 'invalid_post');
    return { ok: false, code, error: errors[0], errors };
  }

  return {
    ok: true,
    normalized: { description, media, videos, images, meta },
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
      platform: 'pinterest',
      code: check.code,
      detail: redactSecrets(check.error, secrets),
      error: redactSecrets(check.error, secrets),
      errors: check.errors,
    };
  }

  const { description, videos, images, meta } = check.normalized;
  if (ctx && typeof ctx.onBeforeSend === 'function') ctx.onBeforeSend();

  let mediaSource;
  if (videos.length === 1) {
    const regRes = await safePinterestRequest(ctx, {
      method: 'POST',
      path: '/media',
      body: { media_type: 'video' },
    });
    if (!regRes.ok) {
      return { ok: false, state: 'failed', platform: 'pinterest', code: regRes.code, status: regRes.status, detail: regRes.error, error: regRes.error };
    }
    const mediaId = String(regRes.data.media_id || '');
    if (!mediaId) {
      return { ok: false, state: 'failed', platform: 'pinterest', code: 'upstream_error', detail: 'Pinterest media registration did not return media_id.', error: 'Pinterest media registration did not return media_id.' };
    }
    if (regRes.data.upload_url) {
      const upUrlCheck = validatePublicHttpsUrl(regRes.data.upload_url, { label: 'Pinterest video upload_url' });
      if (!upUrlCheck.ok) {
        return { ok: false, state: 'failed', platform: 'pinterest', code: 'ssrf_blocked', detail: upUrlCheck.error, error: upUrlCheck.error };
      }
      const fetchImpl = (ctx && typeof ctx.fetchImpl === 'function') ? ctx.fetchImpl : globalThis.fetch;
      const dlRes = await fetchImpl(videos[0].url, { method: 'GET', redirect: 'error' });
      if (!dlRes.ok) {
        return { ok: false, state: 'failed', platform: 'pinterest', code: 'upstream_error', detail: `Failed to download video media (HTTP ${dlRes.status}).`, error: `Failed to download video media (HTTP ${dlRes.status}).` };
      }
      const vidBuf = typeof dlRes.arrayBuffer === 'function' ? Buffer.from(await dlRes.arrayBuffer()) : Buffer.from(await dlRes.text(), 'utf8');
      const upRes = await fetchImpl(upUrlCheck.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: vidBuf,
        redirect: 'error',
      });
      if (!upRes.ok) {
        return { ok: false, state: 'failed', platform: 'pinterest', code: 'upstream_error', status: upRes.status, detail: redactSecrets(`Pinterest video upload failed (${upRes.status}).`, secrets), error: redactSecrets(`Pinterest video upload failed (${upRes.status}).`, secrets) };
      }
    }
    mediaSource = {
      source_type: 'video_id',
      media_id: mediaId,
      cover_image_url: images[0].url,
    };
  } else if (images.length > 1) {
    mediaSource = {
      source_type: 'multiple_image_urls',
      index: 0,
      items: images.map((img) => ({
        url: img.url,
        ...(meta.title ? { title: meta.title } : {}),
        ...(description ? { description } : {}),
        ...(meta.link ? { link: meta.link } : {}),
      })),
    };
  } else {
    mediaSource = {
      source_type: 'image_url',
      url: images[0].url,
    };
  }

  const pinBody = {
    board_id: meta.board_id,
    ...(meta.board_section_id ? { board_section_id: meta.board_section_id } : {}),
    ...(meta.title ? { title: meta.title } : {}),
    ...(description ? { description } : {}),
    ...(meta.link ? { link: meta.link } : {}),
    ...(meta.alt_text ? { alt_text: meta.alt_text } : {}),
    ...(meta.dominant_color ? { dominant_color: meta.dominant_color } : {}),
    media_source: mediaSource,
  };

  const res = await safePinterestRequest(ctx, {
    method: 'POST',
    path: '/pins',
    body: pinBody,
  });
  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'pinterest', code: res.code, status: res.status, detail: res.error, error: res.error };
  }

  const pinId = String(res.data.id || '');
  const pinUrl = pinId ? `https://www.pinterest.com/pin/${pinId}/` : null;

  return {
    ok: true,
    state: 'published',
    platform: 'pinterest',
    provider: 'oauth2:pinterest',
    provider_post_id: pinId,
    release_id: pinId,
    provider_post_url: pinUrl,
    detail: `Published Pinterest Pin ${pinId} to board ${meta.board_id} | provider_post_url: ${pinUrl}`,
    receipt: {
      pin_id: pinId,
      board_id: meta.board_id,
      media_source_type: mediaSource.source_type,
      dominant_color: meta.dominant_color || null,
    },
  };
}

async function triggerTool(ctx, method, params = {}) {
  if (method === 'getBoards') {
    const res = await safePinterestRequest(ctx, {
      method: 'GET',
      path: '/boards',
      query: {
        page_size: Math.max(1, Math.min(250, Number(params.pageSize || params.limit) || 50)),
        ...(params.bookmark ? { bookmark: String(params.bookmark) } : {}),
      },
    });
    if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };
    const items = Array.isArray(res.data.items) ? res.data.items : [];
    return {
      ok: true,
      tool: 'getBoards',
      bookmark: res.data.bookmark || null,
      items: items.map((b) => ({
        id: String(b.id || ''),
        name: String(b.name || ''),
        description: String(b.description || ''),
        privacy: b.privacy || 'PUBLIC',
        pinCount: Number.isFinite(Number(b.pin_count)) ? Number(b.pin_count) : null,
      })).filter((b) => b.id),
    };
  }
  return { ok: false, code: 'unsupported_tool', error: `Unsupported Pinterest tool "${method}".` };
}

async function fetchAccountAnalytics(ctx, days = 30) {
  const clampedDays = Math.max(1, Math.min(90, Number(days) || 30));
  const now = ctx && ctx.now instanceof Date ? ctx.now : new Date();
  const endDate = now.toISOString().slice(0, 10);
  const startDate = new Date(now.getTime() - clampedDays * 86400000).toISOString().slice(0, 10);

  const [anRes, userRes] = await Promise.all([
    safePinterestRequest(ctx, {
      method: 'GET',
      path: '/user_account/analytics',
      query: {
        start_date: startDate,
        end_date: endDate,
        metric_types: 'IMPRESSION,ENGAGEMENT,PIN_CLICK,OUTBOUND_CLICK,SAVE',
      },
    }),
    safePinterestRequest(ctx, { method: 'GET', path: '/user_account' }),
  ]);
  if (!anRes.ok) return { ok: false, code: anRes.code, status: anRes.status, error: anRes.error };

  const allBucket = (anRes.data && anRes.data.all) || anRes.data || {};
  const summary = allBucket.summary_metrics || {};
  const daily = Array.isArray(allBucket.daily_metrics) ? allBucket.daily_metrics : [];
  const series = [];
  for (const d of daily) {
    if (d && d.metrics && typeof d.metrics.IMPRESSION === 'number') {
      series.push({ metric: 'impressions', date: String(d.date || ''), value: d.metrics.IMPRESSION });
    }
  }

  const impressions = Number.isFinite(Number(summary.IMPRESSION)) ? Number(summary.IMPRESSION) : null;
  const saves = Number.isFinite(Number(summary.SAVE)) ? Number(summary.SAVE) : null;
  const pinClicks = Number.isFinite(Number(summary.PIN_CLICK)) ? Number(summary.PIN_CLICK) : null;
  const outClicks = Number.isFinite(Number(summary.OUTBOUND_CLICK)) ? Number(summary.OUTBOUND_CLICK) : null;
  const clicks = pinClicks === null && outClicks === null ? null : (pinClicks || 0) + (outClicks || 0);
  const engagements = Number.isFinite(Number(summary.ENGAGEMENT)) ? Number(summary.ENGAGEMENT) : null;
  const followers = userRes.ok && Number.isFinite(Number(userRes.data.follower_count))
    ? Number(userRes.data.follower_count)
    : null;

  return {
    ok: true,
    platform: 'pinterest',
    days: clampedDays,
    metrics: {
      followers,
      impressions,
      reach: null,
      views: null,
      profileViews: null,
      likes: null,
      comments: null,
      shares: null,
      saves,
      clicks,
      engagements,
      engagementRate: engagements !== null && impressions > 0 ? Number(((engagements / impressions) * 100).toFixed(2)) : null,
    },
    series,
  };
}

// A number the platform left out stays empty. Number(null) would make it 0.
const givenNumber = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

async function fetchPostAnalytics(ctx, releaseId) {
  const idCheck = sanitizeIdSegment(releaseId, 'Pinterest pin ID');
  if (!idCheck.ok) return { ok: false, code: 'invalid_post', error: idCheck.error };

  const now = ctx && ctx.now instanceof Date ? ctx.now : new Date();
  const endDate = now.toISOString().slice(0, 10);
  // Pinterest looks back 90 days at most.
  const startDate = new Date(now.getTime() - 89 * 86400000).toISOString().slice(0, 10);

  const res = await safePinterestRequest(ctx, {
    method: 'GET',
    path: `/pins/${idCheck.value}/analytics`,
    query: {
      start_date: startDate,
      end_date: endDate,
      metric_types: 'IMPRESSION,SAVE,PIN_CLICK,OUTBOUND_CLICK',
    },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };

  const allBucket = (res.data && res.data.all) || res.data || {};
  const s = allBucket.summary_metrics || allBucket.lifetime_metrics || {};
  const impressions = givenNumber(s.IMPRESSION);
  const saves = givenNumber(s.SAVE);
  const pinClicks = givenNumber(s.PIN_CLICK);
  const outClicks = givenNumber(s.OUTBOUND_CLICK);
  const clicks = pinClicks === null && outClicks === null ? null : (pinClicks || 0) + (outClicks || 0);
  const totalEng = saves === null && clicks === null ? null : (saves || 0) + (clicks || 0);

  return {
    ok: true,
    platform: 'pinterest',
    releaseId: idCheck.value,
    metrics: {
      impressions,
      reach: null,
      views: null,
      likes: null,
      comments: null,
      shares: null,
      saves,
      clicks,
      engagementRate: totalEng !== null && impressions > 0 ? Number(((totalEng / impressions) * 100).toFixed(2)) : null,
    },
  };
}

const adapter = Object.freeze({
  id: 'pinterest',
  postizId: 'pinterest',
  name: 'Pinterest',
  label: 'Pinterest',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'plain',
  maxChars: MAX_CHARS,
  multiAdd: false,
  aliases: Object.freeze(['pinterest', 'pinterest.com']),
  limits: Object.freeze({
    maxChars: MAX_CHARS,
    maxTitleChars: MAX_TITLE_CHARS,
    maxAltTextChars: MAX_ALT_TEXT_CHARS,
    maxImages: MAX_IMAGES,
  }),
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
