'use strict';

// OmniSocial Tier-2 Native OAuth2 Adapter: Instagram Standalone (Direct IG Login, PZ-005)
// Connects directly via Instagram Business Login without requiring a linked Facebook Page.
// Supports Feed Photos, Reels, 20-item Carousels, Stories, Trial Reels, Collaborators,
// made_with_ai, Alt Text (<=1000c), Two-Phase Container Poll (checkPostStatus), First Comments,
// and Account / Post Insights Analytics. Pure Node (zero deps, SSRF-safe, secret-redacting).

const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');

const GRAPH_VERSION = 'v21.0';
const GRAPH_BASE = `https://graph.instagram.com/${GRAPH_VERSION}`;
const ALLOWED_API_HOSTS = new Set(['graph.instagram.com']);

const MAX_CHARS = 2200;
const MAX_ALT_TEXT_CHARS = 1000;
const MAX_CAROUSEL_ITEMS = 20;
const MAX_COLLABORATORS = 5;
const MAX_META_BYTES = 16384;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 15000;

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm)(?:[?#].*)?$/i;

const REQUIRED_SCOPES = Object.freeze([
  'instagram_business_basic',
  'instagram_business_content_publish',
  'instagram_business_manage_comments',
  'instagram_business_manage_insights',
]);

const OAUTH_CONFIG = Object.freeze({
  provider: 'instagram-standalone',
  authorizeUrl: 'https://www.instagram.com/oauth/authorize',
  tokenUrl: 'https://api.instagram.com/oauth/access_token',
  longLivedTokenUrl: 'https://graph.instagram.com/access_token',
  refreshUrl: 'https://graph.instagram.com/refresh_access_token',
  pkce: false,
  multiAdd: false,
  scopeSeparator: ',',
  envClientIdKey: 'OMNI_OAUTH_INSTAGRAM_STANDALONE_CLIENT_ID',
  envClientSecretKey: 'OMNI_OAUTH_INSTAGRAM_STANDALONE_CLIENT_SECRET',
  scopes: REQUIRED_SCOPES,
  tokenPlacement: 'bearer',
  extraAuthorizeParams: Object.freeze({ enable_fb_login: '0', force_authentication: '1' }),
});

// Note: Per Postiz PZ-005, paid_partnership & audioSearch are Facebook-Business-only.
const PLATFORM_META_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    post_type: {
      type: 'string',
      enum: ['post', 'reel', 'story', 'carousel'],
      title: 'Placement',
    },
    is_trial_reel: {
      type: 'boolean',
      title: 'Trial Reel',
    },
    graduation_strategy: {
      type: 'string',
      enum: ['MANUAL', 'SS_PERFORMANCE'],
      title: 'Trial Reel Graduation Strategy',
    },
    collaborators: {
      type: 'array',
      items: { type: 'string', maxLength: 30 },
      maxItems: MAX_COLLABORATORS,
      title: 'Collaborators',
    },
    made_with_ai: {
      type: 'boolean',
      title: 'Made with AI',
    },
    alt_text: {
      type: 'string',
      maxLength: MAX_ALT_TEXT_CHARS,
      title: 'Image Alt Text',
    },
    alt_texts: {
      type: 'array',
      items: { type: 'string', maxLength: MAX_ALT_TEXT_CHARS },
      maxItems: MAX_CAROUSEL_ITEMS,
      title: 'Per-Item Carousel Alt Texts',
    },
    share_to_feed: {
      type: 'boolean',
      title: 'Share Reel to Feed',
    },
    cover_url: {
      type: 'string',
      format: 'uri',
      maxLength: 2048,
      title: 'Reel Cover Image URL',
    },
    thumb_offset: {
      type: 'integer',
      minimum: 0,
      title: 'Reel Cover Offset (ms)',
    },
    location: {
      type: 'string',
      maxLength: 160,
      title: 'Location ID',
    },
    first_comment: {
      type: 'string',
      maxLength: MAX_CHARS,
      title: 'First Comment',
    },
  },
});

const META_ALIASES = Object.freeze({
  placement: 'post_type',
  postType: 'post_type',
  isTrialReel: 'is_trial_reel',
  graduationStrategy: 'graduation_strategy',
  madeWithAi: 'made_with_ai',
  altText: 'alt_text',
  altTexts: 'alt_texts',
  shareToFeed: 'share_to_feed',
  coverUrl: 'cover_url',
  thumbOffset: 'thumb_offset',
  location_id: 'location',
  locationId: 'location',
  firstComment: 'first_comment',
});

function collectSecrets(ctx = {}) {
  const raw = [
    ctx.accessToken,
    ctx.refreshToken,
    ctx.clientSecret,
    ctx.appSecret,
    ctx.token,
    ctx.credentials && ctx.credentials.accessToken,
    ctx.credentials && ctx.credentials.refreshToken,
    ctx.credentials && ctx.credentials.clientSecret,
    ctx.config && ctx.config.accessToken,
    ctx.config && ctx.config.refreshToken,
    ctx.config && ctx.config.clientSecret,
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
    ctx.accessToken
    || ctx.token
    || (ctx.credentials && ctx.credentials.accessToken)
    || (ctx.config && ctx.config.accessToken)
    || ''
  ).trim();
}

function resolveAccountId(ctx = {}) {
  return String(
    ctx.igUserId
    || ctx.accountId
    || ctx.externalAccountId
    || (ctx.credentials && (ctx.credentials.igUserId || ctx.credentials.accountId))
    || (ctx.config && (ctx.config.igUserId || ctx.config.accountId))
    || 'me'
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

async function safeIgRequest(ctx, { method = 'GET', path, query = null, body = null } = {}) {
  const secrets = collectSecrets(ctx);
  const fetchImpl = (ctx && typeof ctx.fetchImpl === 'function') ? ctx.fetchImpl : globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    return { ok: false, code: 'invalid_config', error: 'No fetch implementation available.' };
  }
  const token = resolveAccessToken(ctx);
  if (!token) {
    return { ok: false, code: 'invalid_config', error: 'Instagram Standalone OAuth2 accessToken is required.' };
  }

  const urlObj = new URL(`${GRAPH_BASE}${path.startsWith('/') ? path : `/${path}`}`);
  if (!ALLOWED_API_HOSTS.has(urlObj.hostname.toLowerCase())) {
    return { ok: false, code: 'ssrf_blocked', error: `Blocked API host "${urlObj.hostname}".` };
  }
  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') {
        urlObj.searchParams.set(k, String(v));
      }
    }
  }

  const targetUrl = urlObj.toString();
  const urlCheck = validatePublicHttpsUrl(targetUrl, { label: 'Instagram Standalone Graph URL' });
  if (!urlCheck.ok) {
    return { ok: false, code: 'ssrf_blocked', error: redactSecrets(urlCheck.error, secrets) };
  }
  if (ctx && typeof ctx.lookupImpl === 'function') {
    const dnsCheck = await verifyPublicDnsHost(targetUrl, ctx.lookupImpl);
    if (!dnsCheck.ok) {
      return { ok: false, code: 'ssrf_blocked', error: redactSecrets(dnsCheck.error, secrets) };
    }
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
    if (!res.ok || (data && data.error)) {
      const apiErr = (data && data.error && (data.error.message || data.error.error_user_msg))
        || rawText
        || `HTTP ${status}`;
      const apiCode = data && data.error && data.error.code;
      const code = status === 401 || apiCode === 190
        ? 'auth_expired'
        : (status === 429 || apiCode === 4 || apiCode === 17 || apiCode === 32 ? 'rate_limited' : 'upstream_error');
      return {
        ok: false,
        code,
        status,
        apiCode,
        data,
        error: redactSecrets(`Instagram Standalone API error (${status}): ${apiErr}`, secrets),
      };
    }
    return { ok: true, status, data: data || {} };
  } catch (err) {
    const msg = err && err.name === 'AbortError'
      ? 'Instagram Standalone API request timed out.'
      : (err && err.message ? err.message : 'Network error calling Instagram Standalone API.');
    return { ok: false, code: 'network_error', error: redactSecrets(msg, secrets) };
  } finally {
    clearTimeout(timer);
  }
}

function normalizeMediaList(post) {
  const items = [];
  const rawList = Array.isArray(post.media)
    ? post.media
    : (Array.isArray(post.mediaUrls)
      ? post.mediaUrls
      : (Array.isArray(post.attachments) ? post.attachments : null));

  if (rawList) {
    for (const entry of rawList) {
      if (typeof entry === 'string' && entry.trim()) {
        const url = entry.trim();
        items.push({ url, type: VIDEO_EXT_RE.test(url) ? 'video' : 'image', alt: '' });
      } else if (entry && typeof entry === 'object' && typeof entry.url === 'string' && entry.url.trim()) {
        const url = entry.url.trim();
        const rawType = String(entry.type || entry.mediaType || entry.mime || '').toLowerCase();
        const type = rawType.includes('video') || VIDEO_EXT_RE.test(url) ? 'video' : 'image';
        items.push({
          url,
          type,
          alt: typeof entry.alt === 'string' ? entry.alt.trim() : (typeof entry.alt_text === 'string' ? entry.alt_text.trim() : ''),
        });
      }
    }
  } else if (typeof post.media === 'string' && post.media.trim()) {
    const url = post.media.trim();
    items.push({ url, type: VIDEO_EXT_RE.test(url) ? 'video' : 'image', alt: '' });
  }
  return items;
}

function parseRawMeta(post) {
  const raw = post.platform_meta !== undefined ? post.platform_meta : post.platformMeta;
  if (raw === undefined || raw === null || raw === '') return { ok: true, obj: {} };
  let obj = raw;
  if (typeof raw === 'string') {
    if (Buffer.byteLength(raw, 'utf8') > MAX_META_BYTES) {
      return { ok: false, error: 'platform_meta exceeds 16KB limit.' };
    }
    try { obj = JSON.parse(raw); } catch { return { ok: false, error: 'platform_meta must be valid JSON.' }; }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { ok: false, error: 'platform_meta must be a JSON object.' };
  }
  for (const k of Object.keys(obj)) {
    if (DANGEROUS_KEYS.has(k)) return { ok: false, error: `platform_meta contains forbidden key "${k}".` };
  }
  if (Buffer.byteLength(JSON.stringify(obj), 'utf8') > MAX_META_BYTES) {
    return { ok: false, error: 'platform_meta exceeds 16KB limit.' };
  }
  return { ok: true, obj };
}

function validatePost(post) {
  if (!post || typeof post !== 'object' || Array.isArray(post)) {
    return { ok: false, code: 'invalid_post', error: 'Post must be an object.', errors: ['Post must be an object.'] };
  }
  const metaRes = parseRawMeta(post);
  if (!metaRes.ok) {
    return { ok: false, code: 'invalid_post', error: metaRes.error, errors: [metaRes.error] };
  }

  const errors = [];
  const meta = {};
  const allowedProps = PLATFORM_META_SCHEMA.properties;

  for (const [rawKey, rawVal] of Object.entries(metaRes.obj)) {
    if (rawVal === undefined || rawVal === null || rawVal === '') continue;
    if (rawKey === 'paid_partnership' || rawKey === 'paidPartnership' || rawKey === 'audio') {
      errors.push(`"${rawKey}" requires Instagram via Facebook Business (not supported on Instagram Standalone Login).`);
      continue;
    }
    const key = Object.hasOwn(allowedProps, rawKey)
      ? rawKey
      : (Object.hasOwn(META_ALIASES, rawKey) ? META_ALIASES[rawKey] : null);
    if (!key) {
      errors.push(`Unsupported platform_meta field "${rawKey}" for Instagram Standalone.`);
      continue;
    }

    if (key === 'post_type') {
      const v = String(rawVal).trim().toLowerCase();
      if (!allowedProps.post_type.enum.includes(v)) {
        errors.push(`platform_meta.post_type must be one of: ${allowedProps.post_type.enum.join(', ')}.`);
      } else meta.post_type = v;
    } else if (key === 'graduation_strategy') {
      const v = String(rawVal).trim().toUpperCase();
      if (!allowedProps.graduation_strategy.enum.includes(v)) {
        errors.push('platform_meta.graduation_strategy must be MANUAL or SS_PERFORMANCE.');
      } else meta.graduation_strategy = v;
    } else if (key === 'is_trial_reel' || key === 'made_with_ai' || key === 'share_to_feed') {
      if (typeof rawVal !== 'boolean') errors.push(`platform_meta.${key} must be a boolean.`);
      else meta[key] = rawVal;
    } else if (key === 'collaborators') {
      if (!Array.isArray(rawVal) || rawVal.length > MAX_COLLABORATORS) {
        errors.push(`Instagram supports at most ${MAX_COLLABORATORS} collaborators.`);
      } else {
        const cleaned = [];
        for (const u of rawVal) {
          const handle = typeof u === 'string' ? u.trim().replace(/^@+/, '') : '';
          if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
            errors.push(`Invalid collaborator username "${handle}".`);
            break;
          }
          cleaned.push(handle);
        }
        if (cleaned.length === rawVal.length) meta.collaborators = cleaned;
      }
    } else if (key === 'alt_text') {
      if (typeof rawVal !== 'string' || CONTROL_CHARS_RE.test(rawVal) || countGraphemes(rawVal.trim()) > MAX_ALT_TEXT_CHARS) {
        errors.push(`Instagram alt_text must be a clean string <= ${MAX_ALT_TEXT_CHARS} characters.`);
      } else meta.alt_text = rawVal.trim();
    } else if (key === 'alt_texts') {
      if (!Array.isArray(rawVal) || rawVal.length > MAX_CAROUSEL_ITEMS) {
        errors.push(`platform_meta.alt_texts allows at most ${MAX_CAROUSEL_ITEMS} items.`);
      } else {
        const list = [];
        for (const t of rawVal) {
          if (typeof t !== 'string' || countGraphemes(t.trim()) > MAX_ALT_TEXT_CHARS) {
            errors.push(`Each alt_text must be <= ${MAX_ALT_TEXT_CHARS} characters.`);
            break;
          }
          list.push(t.trim());
        }
        if (list.length === rawVal.length) meta.alt_texts = list;
      }
    } else if (key === 'cover_url') {
      const checked = validatePublicHttpsUrl(rawVal, { label: 'platform_meta.cover_url' });
      if (!checked.ok) errors.push(checked.error);
      else meta.cover_url = checked.url;
    } else if (key === 'thumb_offset') {
      const n = Number(rawVal);
      if (!Number.isSafeInteger(n) || n < 0) errors.push('platform_meta.thumb_offset must be a non-negative integer.');
      else meta.thumb_offset = n;
    } else if (key === 'location') {
      if (typeof rawVal !== 'string' || CONTROL_CHARS_RE.test(rawVal) || rawVal.trim().length > 160) {
        errors.push('platform_meta.location must be <= 160 characters.');
      } else meta.location = rawVal.trim();
    } else if (key === 'first_comment') {
      if (typeof rawVal !== 'string' || countGraphemes(rawVal.trim()) > MAX_CHARS) {
        errors.push(`platform_meta.first_comment exceeds ${MAX_CHARS} characters.`);
      } else meta.first_comment = rawVal.trim();
    }
  }

  const text = typeof post.text === 'string' ? post.text : '';
  const textChars = countGraphemes(text);
  if (textChars > MAX_CHARS) {
    errors.push(`Instagram caption exceeds ${MAX_CHARS} characters (${textChars}).`);
  }

  const media = normalizeMediaList(post);
  if (media.length === 0) {
    errors.push('Instagram requires at least 1 public HTTPS image or video.');
  }
  if (media.length > MAX_CAROUSEL_ITEMS) {
    errors.push(`Instagram carousels support at most ${MAX_CAROUSEL_ITEMS} items.`);
  }
  for (let i = 0; i < media.length; i++) {
    const checked = validatePublicHttpsUrl(media[i].url, { label: `media[${i}].url` });
    if (!checked.ok) errors.push(checked.error);
    else media[i].url = checked.url;
    if (media[i].alt && countGraphemes(media[i].alt) > MAX_ALT_TEXT_CHARS) {
      errors.push(`media[${i}].alt exceeds ${MAX_ALT_TEXT_CHARS} characters.`);
    }
  }

  let placement = meta.post_type || null;
  if (!placement) {
    if (media.length > 1) placement = 'carousel';
    else if (media.length === 1 && media[0].type === 'video') placement = 'reel';
    else placement = 'post';
  }
  if (placement === 'carousel' && media.length < 2) {
    errors.push('Instagram carousel requires 2 to 20 media items.');
  }
  if (placement === 'story' && media.length > 1) {
    errors.push('Instagram story accepts only 1 media item.');
  }
  if (placement === 'reel' && (media.length !== 1 || media[0].type !== 'video')) {
    errors.push('Instagram reel requires exactly 1 video.');
  }
  if (meta.is_trial_reel && placement !== 'reel') {
    errors.push('Trial Reels require reel placement with 1 video.');
  }

  if (errors.length > 0) {
    const code = textChars > MAX_CHARS
      ? 'caption_too_long'
      : (errors.some((e) => e.includes('not an allowed public HTTPS') || e.includes('must use https://')) ? 'ssrf_blocked' : 'invalid_post');
    return { ok: false, code, error: errors[0], errors };
  }

  return {
    ok: true,
    normalized: { text, media, placement, meta: { ...meta, post_type: placement } },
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
      platform: 'instagram-standalone',
      code: check.code,
      detail: redactSecrets(check.error, secrets),
      error: redactSecrets(check.error, secrets),
      errors: check.errors,
    };
  }

  const acct = sanitizeIdSegment(resolveAccountId(ctx), 'Instagram user ID');
  if (!acct.ok) {
    return { ok: false, state: 'failed', platform: 'instagram-standalone', code: 'invalid_config', detail: acct.error, error: acct.error };
  }
  const igUserId = acct.value;
  const { text, media, placement, meta } = check.normalized;

  if (ctx && typeof ctx.onBeforeSend === 'function') ctx.onBeforeSend();

  let containerId = null;
  const childContainerIds = [];

  if (placement === 'carousel') {
    for (let i = 0; i < media.length; i++) {
      const item = media[i];
      const itemAlt = (meta.alt_texts && meta.alt_texts[i]) || item.alt || (i === 0 ? meta.alt_text : '');
      const childRes = await safeIgRequest(ctx, {
        method: 'POST',
        path: `/${igUserId}/media`,
        body: {
          is_carousel_item: true,
          ...(item.type === 'video' ? { media_type: 'VIDEO', video_url: item.url } : { image_url: item.url }),
          ...(itemAlt ? { alt_text: itemAlt } : {}),
        },
      });
      if (!childRes.ok) {
        return { ok: false, state: 'failed', platform: 'instagram-standalone', code: childRes.code, status: childRes.status, detail: childRes.error, error: childRes.error };
      }
      childContainerIds.push(String(childRes.data.id || ''));
    }

    const parentRes = await safeIgRequest(ctx, {
      method: 'POST',
      path: `/${igUserId}/media`,
      body: {
        media_type: 'CAROUSEL',
        children: childContainerIds.join(','),
        ...(text ? { caption: text } : {}),
        ...(meta.collaborators && meta.collaborators.length ? { collaborators: meta.collaborators } : {}),
        ...(meta.location ? { location_id: meta.location } : {}),
        ...(meta.made_with_ai ? { is_made_with_ai: true } : {}),
      },
    });
    if (!parentRes.ok) {
      return { ok: false, state: 'failed', platform: 'instagram-standalone', code: parentRes.code, status: parentRes.status, detail: parentRes.error, error: parentRes.error };
    }
    containerId = String(parentRes.data.id || '');
  } else if (placement === 'story') {
    const item = media[0];
    const res = await safeIgRequest(ctx, {
      method: 'POST',
      path: `/${igUserId}/media`,
      body: {
        media_type: 'STORIES',
        ...(item.type === 'video' ? { video_url: item.url } : { image_url: item.url }),
        ...(meta.made_with_ai ? { is_made_with_ai: true } : {}),
      },
    });
    if (!res.ok) {
      return { ok: false, state: 'failed', platform: 'instagram-standalone', code: res.code, status: res.status, detail: res.error, error: res.error };
    }
    containerId = String(res.data.id || '');
  } else if (placement === 'reel') {
    const item = media[0];
    const res = await safeIgRequest(ctx, {
      method: 'POST',
      path: `/${igUserId}/media`,
      body: {
        media_type: 'REELS',
        video_url: item.url,
        ...(text ? { caption: text } : {}),
        ...(typeof meta.share_to_feed === 'boolean' ? { share_to_feed: meta.share_to_feed } : {}),
        ...(meta.cover_url ? { cover_url: meta.cover_url } : {}),
        ...(meta.thumb_offset !== undefined ? { thumb_offset: meta.thumb_offset } : {}),
        ...(meta.collaborators && meta.collaborators.length ? { collaborators: meta.collaborators } : {}),
        ...(meta.location ? { location_id: meta.location } : {}),
        ...(meta.is_trial_reel ? { trial_params: { graduation_strategy: meta.graduation_strategy || 'MANUAL' } } : {}),
        ...(meta.made_with_ai ? { is_made_with_ai: true } : {}),
      },
    });
    if (!res.ok) {
      return { ok: false, state: 'failed', platform: 'instagram-standalone', code: res.code, status: res.status, detail: res.error, error: res.error };
    }
    containerId = String(res.data.id || '');
  } else {
    const item = media[0];
    const itemAlt = meta.alt_text || item.alt || '';
    const res = await safeIgRequest(ctx, {
      method: 'POST',
      path: `/${igUserId}/media`,
      body: {
        image_url: item.url,
        ...(text ? { caption: text } : {}),
        ...(itemAlt ? { alt_text: itemAlt } : {}),
        ...(meta.collaborators && meta.collaborators.length ? { collaborators: meta.collaborators } : {}),
        ...(meta.location ? { location_id: meta.location } : {}),
        ...(meta.made_with_ai ? { is_made_with_ai: true } : {}),
      },
    });
    if (!res.ok) {
      return { ok: false, state: 'failed', platform: 'instagram-standalone', code: res.code, status: res.status, detail: res.error, error: res.error };
    }
    containerId = String(res.data.id || '');
  }

  if (!containerId) {
    return { ok: false, state: 'failed', platform: 'instagram-standalone', code: 'upstream_error', detail: 'Instagram Standalone did not return a container ID.', error: 'Instagram Standalone did not return a container ID.' };
  }

  if (ctx && ctx.twoPhase === true) {
    return {
      ok: true,
      state: 'pending',
      platform: 'instagram-standalone',
      provider: 'oauth2:instagram-standalone',
      pending_id: containerId,
      provider_post_id: containerId,
      release_id: containerId,
      provider_post_url: null,
      detail: `Created Instagram Standalone ${placement} container ${containerId}.`,
      receipt: { container_id: containerId, child_container_ids: childContainerIds, placement },
    };
  }

  const needsStatusCheck = placement === 'reel' || placement === 'carousel' || media.some((m) => m.type === 'video');
  if (needsStatusCheck && !(ctx && ctx.publishImmediately === true)) {
    const statusRes = await safeIgRequest(ctx, {
      method: 'GET',
      path: `/${containerId}`,
      query: { fields: 'status_code,status' },
    });
    if (!statusRes.ok) {
      return { ok: false, state: 'failed', platform: 'instagram-standalone', code: statusRes.code, status: statusRes.status, detail: statusRes.error, error: statusRes.error };
    }
    const statusCode = String(statusRes.data.status_code || 'IN_PROGRESS').toUpperCase();
    if (statusCode === 'IN_PROGRESS') {
      return {
        ok: true,
        state: 'pending',
        platform: 'instagram-standalone',
        provider: 'oauth2:instagram-standalone',
        pending_id: containerId,
        provider_post_id: containerId,
        release_id: containerId,
        provider_post_url: null,
        container_status: statusCode,
        detail: `Instagram Standalone container ${containerId} is processing.`,
        receipt: { container_id: containerId, child_container_ids: childContainerIds, placement, status_code: statusCode },
      };
    }
    if (statusCode === 'ERROR' || statusCode === 'EXPIRED') {
      const reason = redactSecrets(statusRes.data.status || statusCode, secrets);
      return { ok: false, state: 'failed', platform: 'instagram-standalone', code: 'upstream_error', detail: `Container failed: ${reason}`, error: `Container failed: ${reason}` };
    }
  }

  const pubRes = await safeIgRequest(ctx, {
    method: 'POST',
    path: `/${igUserId}/media_publish`,
    body: { creation_id: containerId },
  });
  if (!pubRes.ok) {
    if (pubRes.apiCode === 9007) {
      return {
        ok: true,
        state: 'pending',
        platform: 'instagram-standalone',
        provider: 'oauth2:instagram-standalone',
        pending_id: containerId,
        provider_post_id: containerId,
        release_id: containerId,
        provider_post_url: null,
        detail: `Container ${containerId} still processing.`,
      };
    }
    return { ok: false, state: 'failed', platform: 'instagram-standalone', code: pubRes.code, status: pubRes.status, detail: pubRes.error, error: pubRes.error };
  }

  const mediaId = String(pubRes.data.id || containerId);
  let postUrl = `https://www.instagram.com/p/${mediaId}/`;
  const permRes = await safeIgRequest(ctx, {
    method: 'GET',
    path: `/${mediaId}`,
    query: { fields: 'permalink' },
  });
  if (permRes.ok && typeof permRes.data.permalink === 'string' && permRes.data.permalink.startsWith('https://')) {
    postUrl = permRes.data.permalink;
  }

  let firstCommentId = null;
  if (meta.first_comment && placement !== 'story') {
    const cRes = await postComment(ctx, mediaId, meta.first_comment);
    if (cRes.ok) firstCommentId = cRes.provider_post_id;
  }

  return {
    ok: true,
    state: 'published',
    platform: 'instagram-standalone',
    provider: 'oauth2:instagram-standalone',
    provider_post_id: mediaId,
    release_id: mediaId,
    provider_post_url: postUrl,
    detail: `Published Instagram Standalone ${placement} | provider_post_id: ${mediaId} | provider_post_url: ${postUrl}`,
    receipt: {
      media_id: mediaId,
      container_id: containerId,
      child_container_ids: childContainerIds,
      placement,
      is_trial_reel: Boolean(meta.is_trial_reel),
      first_comment_id: firstCommentId,
    },
  };
}

async function checkPostStatus(ctx, pendingId) {
  const secrets = collectSecrets(ctx);
  const idCheck = sanitizeIdSegment(pendingId, 'Instagram container pendingId');
  if (!idCheck.ok) {
    return { ok: false, state: 'failed', platform: 'instagram-standalone', code: 'invalid_post', detail: idCheck.error, error: idCheck.error };
  }

  const statusRes = await safeIgRequest(ctx, {
    method: 'GET',
    path: `/${idCheck.value}`,
    query: { fields: 'status_code,status' },
  });
  if (!statusRes.ok) {
    return { ok: false, state: 'failed', platform: 'instagram-standalone', code: statusRes.code, status: statusRes.status, detail: statusRes.error, error: statusRes.error };
  }

  const statusCode = String(statusRes.data.status_code || 'IN_PROGRESS').toUpperCase();
  if (statusCode === 'IN_PROGRESS') {
    return {
      ok: true,
      state: 'pending',
      platform: 'instagram-standalone',
      pending_id: idCheck.value,
      status_code: statusCode,
      detail: `Instagram Standalone container ${idCheck.value} is still processing.`,
    };
  }
  if (statusCode === 'ERROR' || statusCode === 'EXPIRED') {
    const reason = redactSecrets(statusRes.data.status || statusCode, secrets);
    return { ok: false, state: 'failed', platform: 'instagram-standalone', code: 'upstream_error', status_code: statusCode, detail: `Container failed: ${reason}`, error: `Container failed: ${reason}` };
  }
  if (statusCode === 'PUBLISHED') {
    return {
      ok: true,
      state: 'published',
      platform: 'instagram-standalone',
      provider: 'oauth2:instagram-standalone',
      provider_post_id: idCheck.value,
      release_id: idCheck.value,
      status_code: statusCode,
      detail: `Container ${idCheck.value} already published.`,
    };
  }
  if (ctx && ctx.finalize === false) {
    return { ok: true, state: 'ready', platform: 'instagram-standalone', pending_id: idCheck.value, status_code: statusCode };
  }

  const acct = sanitizeIdSegment(resolveAccountId(ctx), 'Instagram user ID');
  if (!acct.ok) return { ok: false, state: 'failed', platform: 'instagram-standalone', code: 'invalid_config', detail: acct.error, error: acct.error };

  const pubRes = await safeIgRequest(ctx, {
    method: 'POST',
    path: `/${acct.value}/media_publish`,
    body: { creation_id: idCheck.value },
  });
  if (!pubRes.ok) {
    return { ok: false, state: 'failed', platform: 'instagram-standalone', code: pubRes.code, status: pubRes.status, detail: pubRes.error, error: pubRes.error };
  }
  const mediaId = String(pubRes.data.id || idCheck.value);
  let postUrl = `https://www.instagram.com/p/${mediaId}/`;
  const permRes = await safeIgRequest(ctx, { method: 'GET', path: `/${mediaId}`, query: { fields: 'permalink' } });
  if (permRes.ok && typeof permRes.data.permalink === 'string' && permRes.data.permalink.startsWith('https://')) {
    postUrl = permRes.data.permalink;
  }

  return {
    ok: true,
    state: 'published',
    platform: 'instagram-standalone',
    provider: 'oauth2:instagram-standalone',
    provider_post_id: mediaId,
    release_id: mediaId,
    provider_post_url: postUrl,
    status_code: 'PUBLISHED',
    detail: `Published Instagram Standalone container ${idCheck.value} -> ${mediaId}`,
    receipt: { media_id: mediaId, container_id: idCheck.value },
  };
}

async function postComment(ctx, postId, text) {
  const idCheck = sanitizeIdSegment(postId, 'Instagram media postId');
  if (!idCheck.ok) return { ok: false, state: 'failed', platform: 'instagram-standalone', code: 'invalid_post', detail: idCheck.error, error: idCheck.error };
  const msg = typeof text === 'string' ? text.trim() : '';
  if (!msg) return { ok: false, state: 'failed', platform: 'instagram-standalone', code: 'caption_empty', detail: 'Comment text is required.', error: 'Comment text is required.' };
  if (countGraphemes(msg) > MAX_CHARS) return { ok: false, state: 'failed', platform: 'instagram-standalone', code: 'caption_too_long', detail: `Comment exceeds ${MAX_CHARS} characters.`, error: `Comment exceeds ${MAX_CHARS} characters.` };

  const res = await safeIgRequest(ctx, { method: 'POST', path: `/${idCheck.value}/comments`, body: { message: msg } });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'instagram-standalone', code: res.code, status: res.status, detail: res.error, error: res.error };
  const commentId = String(res.data.id || '');
  return {
    ok: true,
    state: 'published',
    platform: 'instagram-standalone',
    provider: 'oauth2:instagram-standalone',
    provider_post_id: commentId,
    detail: `Posted Instagram Standalone comment ${commentId}.`,
    receipt: { comment_id: commentId, parent_post_id: idCheck.value },
  };
}

function sumInsightValues(entry) {
  if (!entry || typeof entry !== 'object') return null;
  if (entry.total_value && typeof entry.total_value.value === 'number') return entry.total_value.value;
  if (Array.isArray(entry.values) && entry.values.length > 0) {
    let total = 0;
    let found = false;
    for (const v of entry.values) {
      if (typeof v.value === 'number' && Number.isFinite(v.value)) {
        total += v.value;
        found = true;
      }
    }
    return found ? total : null;
  }
  return null;
}

async function fetchAccountAnalytics(ctx, days = 30) {
  const acct = sanitizeIdSegment(resolveAccountId(ctx), 'Instagram user ID');
  if (!acct.ok) return { ok: false, code: 'invalid_config', error: acct.error };
  const clampedDays = Math.max(1, Math.min(30, Number(days) || 30));
  const now = ctx && ctx.now instanceof Date ? ctx.now : new Date();
  const until = Math.floor(now.getTime() / 1000);
  const since = until - clampedDays * 86400;

  const [insRes, profRes] = await Promise.all([
    safeIgRequest(ctx, {
      method: 'GET',
      path: `/${acct.value}/insights`,
      query: { metric: 'reach,views,profile_views,likes,comments,shares,saves', period: 'day', metric_type: 'total_value', since, until },
    }),
    safeIgRequest(ctx, {
      method: 'GET',
      path: `/${acct.value}`,
      query: { fields: 'followers_count,media_count' },
    }),
  ]);
  if (!insRes.ok) return { ok: false, code: insRes.code, status: insRes.status, error: insRes.error };

  const byName = new Map();
  const series = [];
  for (const row of (Array.isArray(insRes.data.data) ? insRes.data.data : [])) {
    byName.set(row.name, sumInsightValues(row));
    if (Array.isArray(row.values)) {
      for (const pt of row.values) {
        if (typeof pt.value === 'number') {
          series.push({ metric: row.name, date: typeof pt.end_time === 'string' ? pt.end_time.slice(0, 10) : null, value: pt.value });
        }
      }
    }
  }

  const followers = profRes.ok && Number.isFinite(Number(profRes.data.followers_count)) ? Number(profRes.data.followers_count) : null;
  const reach = byName.has('reach') ? byName.get('reach') : null;
  const views = byName.has('views') ? byName.get('views') : null;
  const likes = byName.has('likes') ? byName.get('likes') : null;
  const comments = byName.has('comments') ? byName.get('comments') : null;
  const shares = byName.has('shares') ? byName.get('shares') : null;
  const saves = byName.has('saves') ? byName.get('saves') : null;
  const profileViews = byName.has('profile_views') ? byName.get('profile_views') : null;
  const interactions = [likes, comments, shares, saves].every((v) => v === null)
    ? null
    : (likes || 0) + (comments || 0) + (shares || 0) + (saves || 0);
  const denom = reach || views;

  return {
    ok: true,
    platform: 'instagram-standalone',
    days: clampedDays,
    metrics: {
      followers,
      impressions: views,
      reach,
      views,
      profileViews,
      likes,
      comments,
      shares,
      saves,
      clicks: null,
      engagementRate: interactions !== null && denom > 0 ? Number(((interactions / denom) * 100).toFixed(2)) : null,
    },
    series,
  };
}

async function fetchPostAnalytics(ctx, releaseId) {
  const idCheck = sanitizeIdSegment(releaseId, 'Instagram media releaseId');
  if (!idCheck.ok) return { ok: false, code: 'invalid_post', error: idCheck.error };

  const metaRes = await safeIgRequest(ctx, {
    method: 'GET',
    path: `/${idCheck.value}`,
    query: { fields: 'id,media_type,media_product_type,like_count,comments_count,permalink' },
  });
  if (!metaRes.ok) return { ok: false, code: metaRes.code, status: metaRes.status, error: metaRes.error };

  const productType = String(metaRes.data.media_product_type || metaRes.data.media_type || 'FEED').toUpperCase();
  const metricList = productType === 'STORY' ? 'reach,views,replies,shares' : 'reach,views,likes,comments,shares,saved';
  const insRes = await safeIgRequest(ctx, {
    method: 'GET',
    path: `/${idCheck.value}/insights`,
    query: { metric: metricList },
  });
  if (!insRes.ok) return { ok: false, code: insRes.code, status: insRes.status, error: insRes.error };

  const byName = new Map();
  for (const row of (Array.isArray(insRes.data.data) ? insRes.data.data : [])) {
    byName.set(row.name, sumInsightValues(row));
  }

  const likes = byName.get('likes') ?? (Number.isFinite(Number(metaRes.data.like_count)) ? Number(metaRes.data.like_count) : null);
  const comments = byName.get('comments') ?? byName.get('replies') ?? (Number.isFinite(Number(metaRes.data.comments_count)) ? Number(metaRes.data.comments_count) : null);
  const shares = byName.has('shares') ? byName.get('shares') : null;
  const saves = byName.has('saved') ? byName.get('saved') : null;
  const reach = byName.has('reach') ? byName.get('reach') : null;
  const views = byName.has('views') ? byName.get('views') : null;
  const totalInt = [likes, comments, shares, saves].every((v) => v === null)
    ? null
    : (likes || 0) + (comments || 0) + (shares || 0) + (saves || 0);
  const denom = reach || views;

  return {
    ok: true,
    platform: 'instagram-standalone',
    releaseId: idCheck.value,
    mediaProductType: productType,
    metrics: {
      impressions: views,
      reach,
      views,
      likes,
      comments,
      shares,
      saves,
      clicks: null,
      engagementRate: totalInt !== null && denom > 0 ? Number(((totalInt / denom) * 100).toFixed(2)) : null,
    },
  };
}

async function fetchOAuthIdentity({ accessToken, fetchImpl } = {}) {
  // Use the existing fixed native Instagram host and Bearer-only transport.
  const result = await safeIgRequest({ accessToken, fetchImpl }, {
    method: 'GET', path: '/me', query: { fields: 'id,user_id,username' },
  });
  if (!result.ok) return null;
  const raw = result.data;
  if (Array.isArray(raw?.data)) return raw.data.length === 1 ? raw.data[0] : null;
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
}

const adapter = Object.freeze({
  id: 'instagram-standalone',
  postizId: 'instagram-standalone',
  name: 'Instagram (Standalone)',
  label: 'Instagram (Direct Login)',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'standard',
  maxChars: MAX_CHARS,
  multiAdd: false,
  aliases: Object.freeze(['instagram-standalone', 'instagram_standalone', 'ig-standalone']),
  limits: Object.freeze({
    maxChars: MAX_CHARS,
    maxAltTextChars: MAX_ALT_TEXT_CHARS,
    maxCarouselItems: MAX_CAROUSEL_ITEMS,
    maxCollaborators: MAX_COLLABORATORS,
  }),
  requiredScopes: REQUIRED_SCOPES,
  oauthConfig: OAUTH_CONFIG,
  platformMetaSchema: PLATFORM_META_SCHEMA,
  fetchOAuthIdentity,
  validatePost,
  publish,
  checkPostStatus,
  postComment,
  fetchAccountAnalytics,
  fetchPostAnalytics,
});

module.exports = adapter;
