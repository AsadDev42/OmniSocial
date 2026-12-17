'use strict';

// OmniSocial Tier-2 Native OAuth2 Adapter: Threads Graph API (PZ-007)
// Supports 500c text, single image/video, 20-item media carousels, multi-part threads,
// quote posts, reply control, topic tags, made_with_ai, alt text (<=1000c),
// two-phase container polling (checkPostStatus), mention lookup, and account/post analytics.
// Pure Node (zero external deps, SSRF-safe, secret-redacting).

const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');

const THREADS_API_BASE = 'https://graph.threads.net/v1.0';
const ALLOWED_API_HOSTS = new Set(['graph.threads.net']);

const MAX_CHARS = 500;
const MAX_ALT_TEXT_CHARS = 1000;
const MAX_CAROUSEL_ITEMS = 20;
const MAX_TOPIC_TAG_CHARS = 50;
const MAX_META_BYTES = 16384;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 15000;

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
const VISIBLE_CHAR_RE = /[^\s\p{M}\u00AD\u180E\u200B-\u200F\u202A-\u202E\u2060\u2066-\u206F\u2800\u3164\uFE0E\uFE0F\uFEFF\uFFA0\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm)(?:[?#].*)?$/i;

const REQUIRED_SCOPES = Object.freeze([
  'threads_basic',
  'threads_content_publish',
  'threads_manage_replies',
  'threads_manage_insights',
  'threads_read_replies',
]);

const OAUTH_CONFIG = Object.freeze({
  provider: 'threads',
  authorizeUrl: 'https://threads.net/oauth/authorize',
  tokenUrl: 'https://graph.threads.net/oauth/access_token',
  refreshUrl: 'https://graph.threads.net/refresh_access_token',
  pkce: false,
  multiAdd: false,
  scopeSeparator: ',',
  envClientIdKey: 'OMNI_OAUTH_THREADS_CLIENT_ID',
  envClientSecretKey: 'OMNI_OAUTH_THREADS_CLIENT_SECRET',
  scopes: REQUIRED_SCOPES,
  tokenPlacement: 'bearer',
});

const PLATFORM_META_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    reply_control: {
      type: 'string',
      enum: ['everyone', 'accounts_you_follow', 'mentioned_only'],
      title: 'Who Can Reply',
    },
    quote_post_id: {
      type: 'string',
      maxLength: 64,
      title: 'Quote Post ID',
    },
    topic_tag: {
      type: 'string',
      maxLength: MAX_TOPIC_TAG_CHARS,
      title: 'Topic Tag',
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
      title: 'Carousel Alt Texts',
    },
    made_with_ai: {
      type: 'boolean',
      title: 'AI Info Label (Made with AI)',
    },
    link_attachment: {
      type: 'string',
      format: 'uri',
      maxLength: 2048,
      title: 'Link Attachment URL',
    },
  },
});

const META_ALIASES = Object.freeze({
  replyControl: 'reply_control',
  quotePostId: 'quote_post_id',
  topicTag: 'topic_tag',
  altText: 'alt_text',
  altTexts: 'alt_texts',
  madeWithAi: 'made_with_ai',
  linkAttachment: 'link_attachment',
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
    ctx.threadsUserId
    || ctx.accountId
    || ctx.externalAccountId
    || (ctx.credentials && (ctx.credentials.threadsUserId || ctx.credentials.accountId))
    || (ctx.config && (ctx.config.threadsUserId || ctx.config.accountId))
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

async function safeThreadsRequest(ctx, { method = 'GET', path, query = null, body = null } = {}) {
  const secrets = collectSecrets(ctx);
  const fetchImpl = (ctx && typeof ctx.fetchImpl === 'function') ? ctx.fetchImpl : globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    return { ok: false, code: 'invalid_config', error: 'No fetch implementation available.' };
  }
  const token = resolveAccessToken(ctx);
  if (!token) {
    return { ok: false, code: 'invalid_config', error: 'Threads OAuth2 accessToken is required.' };
  }

  const urlObj = new URL(`${THREADS_API_BASE}${path.startsWith('/') ? path : `/${path}`}`);
  if (!ALLOWED_API_HOSTS.has(urlObj.hostname.toLowerCase())) {
    return { ok: false, code: 'ssrf_blocked', error: `Blocked Threads API host "${urlObj.hostname}".` };
  }
  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') urlObj.searchParams.set(k, String(v));
    }
  }

  const targetUrl = urlObj.toString();
  const urlCheck = validatePublicHttpsUrl(targetUrl, { label: 'Threads Graph API URL' });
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
    if (!res.ok || (data && data.error)) {
      const apiErr = (data && data.error && (data.error.message || data.error.error_user_msg)) || rawText || `HTTP ${status}`;
      const apiCode = data && data.error && data.error.code;
      const code = status === 401 || apiCode === 190
        ? 'auth_expired'
        : (status === 429 || apiCode === 4 || apiCode === 32 ? 'rate_limited' : 'upstream_error');
      return { ok: false, code, status, apiCode, error: redactSecrets(`Threads Graph API error (${status}): ${apiErr}`, secrets) };
    }
    return { ok: true, status, data: data || {} };
  } catch (err) {
    const msg = err && err.name === 'AbortError'
      ? 'Threads Graph API request timed out.'
      : (err && err.message ? err.message : 'Network error calling Threads Graph API.');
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
        items.push({ url, type: VIDEO_EXT_RE.test(url) ? 'video' : 'image', alt: '' });
      } else if (entry && typeof entry === 'object' && typeof entry.url === 'string' && entry.url.trim()) {
        const url = entry.url.trim();
        const rawType = String(entry.type || entry.mediaType || entry.mime || '').toLowerCase();
        items.push({
          url,
          type: rawType.includes('video') || VIDEO_EXT_RE.test(url) ? 'video' : 'image',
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

function parseThreadItems(raw) {
  if (!raw) return [];
  let list = raw;
  if (typeof raw === 'string') {
    try { list = JSON.parse(raw); } catch { return []; }
  }
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    if (typeof item === 'string' && VISIBLE_CHAR_RE.test(item)) {
      out.push({ text: item, media: [] });
    } else if (item && typeof item === 'object') {
      const text = typeof item.text === 'string' ? item.text : '';
      const media = normalizeMediaList(item);
      if (VISIBLE_CHAR_RE.test(text) || media.length > 0) out.push({ text, media });
    }
  }
  return out;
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
      errors.push(`Unsupported platform_meta field "${rawKey}" for Threads.`);
      continue;
    }

    if (key === 'reply_control') {
      const v = String(rawVal).trim().toLowerCase();
      if (!allowedProps.reply_control.enum.includes(v)) {
        errors.push(`platform_meta.reply_control must be one of: ${allowedProps.reply_control.enum.join(', ')}.`);
      } else meta.reply_control = v;
    } else if (key === 'quote_post_id') {
      if (typeof rawVal !== 'string' || !/^[A-Za-z0-9._-]{1,64}$/.test(rawVal.trim())) {
        errors.push('platform_meta.quote_post_id must be a valid Threads media ID.');
      } else meta.quote_post_id = rawVal.trim();
    } else if (key === 'topic_tag') {
      const tag = typeof rawVal === 'string' ? rawVal.trim() : '';
      if (!tag || CONTROL_CHARS_RE.test(tag) || /[.&]/.test(tag) || countGraphemes(tag) > MAX_TOPIC_TAG_CHARS) {
        errors.push(`platform_meta.topic_tag must be <= ${MAX_TOPIC_TAG_CHARS} chars without "." or "&".`);
      } else meta.topic_tag = tag;
    } else if (key === 'alt_text') {
      if (typeof rawVal !== 'string' || CONTROL_CHARS_RE.test(rawVal) || countGraphemes(rawVal.trim()) > MAX_ALT_TEXT_CHARS) {
        errors.push(`Threads alt_text must be <= ${MAX_ALT_TEXT_CHARS} characters.`);
      } else meta.alt_text = rawVal.trim();
    } else if (key === 'alt_texts') {
      if (!Array.isArray(rawVal) || rawVal.length > MAX_CAROUSEL_ITEMS) {
        errors.push(`Threads alt_texts allows at most ${MAX_CAROUSEL_ITEMS} items.`);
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
    } else if (key === 'made_with_ai') {
      if (typeof rawVal !== 'boolean') errors.push('platform_meta.made_with_ai must be a boolean.');
      else meta.made_with_ai = rawVal;
    } else if (key === 'link_attachment') {
      const checked = validatePublicHttpsUrl(rawVal, { label: 'platform_meta.link_attachment' });
      if (!checked.ok) errors.push(checked.error);
      else meta.link_attachment = checked.url;
    }
  }

  const text = typeof post.text === 'string' ? post.text : '';
  const textChars = countGraphemes(text);
  if (textChars > MAX_CHARS) {
    errors.push(`Threads post exceeds ${MAX_CHARS} characters (${textChars}).`);
  }

  const media = normalizeMediaList(post);
  if (media.length > MAX_CAROUSEL_ITEMS) {
    errors.push(`Threads carousels support at most ${MAX_CAROUSEL_ITEMS} items.`);
  }
  for (let i = 0; i < media.length; i++) {
    const checked = validatePublicHttpsUrl(media[i].url, { label: `media[${i}].url` });
    if (!checked.ok) errors.push(checked.error);
    else media[i].url = checked.url;
  }

  if (!VISIBLE_CHAR_RE.test(text) && media.length === 0) {
    errors.push('Threads post requires text or at least 1 media item.');
  }

  const threadItems = parseThreadItems(post.thread_items);
  for (let i = 0; i < threadItems.length; i++) {
    if (countGraphemes(threadItems[i].text) > MAX_CHARS) {
      errors.push(`Threads reply #${i + 1} exceeds ${MAX_CHARS} characters.`);
    }
    for (let j = 0; j < threadItems[i].media.length; j++) {
      const checked = validatePublicHttpsUrl(threadItems[i].media[j].url, { label: `thread_items[${i}].media[${j}].url` });
      if (!checked.ok) errors.push(checked.error);
      else threadItems[i].media[j].url = checked.url;
    }
  }

  if (errors.length > 0) {
    const code = textChars > MAX_CHARS
      ? 'caption_too_long'
      : (!VISIBLE_CHAR_RE.test(text) && media.length === 0
        ? 'caption_empty'
        : (errors.some((e) => e.includes('not an allowed public HTTPS') || e.includes('must use https://')) ? 'ssrf_blocked' : 'invalid_post'));
    return { ok: false, code, error: errors[0], errors };
  }

  return {
    ok: true,
    normalized: { text, media, meta, threadItems },
    warnings: [],
  };
}

async function createThreadsContainer(ctx, userId, { text, media = [], meta = {}, replyToId = null }) {
  const childIds = [];
  let payload;

  if (media.length >= 2) {
    for (let i = 0; i < media.length; i++) {
      const item = media[i];
      const alt = (meta.alt_texts && meta.alt_texts[i]) || item.alt || '';
      const cRes = await safeThreadsRequest(ctx, {
        method: 'POST',
        path: `/${userId}/threads`,
        body: {
          media_type: item.type === 'video' ? 'VIDEO' : 'IMAGE',
          ...(item.type === 'video' ? { video_url: item.url } : { image_url: item.url }),
          is_carousel_item: true,
          ...(alt ? { alt_text: alt } : {}),
        },
      });
      if (!cRes.ok) return cRes;
      childIds.push(String(cRes.data.id || ''));
    }
    payload = {
      media_type: 'CAROUSEL',
      children: childIds.join(','),
      ...(text ? { text } : {}),
    };
  } else if (media.length === 1) {
    const item = media[0];
    const alt = meta.alt_text || item.alt || '';
    payload = {
      media_type: item.type === 'video' ? 'VIDEO' : 'IMAGE',
      ...(item.type === 'video' ? { video_url: item.url } : { image_url: item.url }),
      ...(text ? { text } : {}),
      ...(alt ? { alt_text: alt } : {}),
    };
  } else {
    payload = {
      media_type: 'TEXT',
      text,
      ...(meta.link_attachment ? { link_attachment: meta.link_attachment } : {}),
    };
  }

  if (meta.reply_control) payload.reply_control = meta.reply_control;
  if (meta.quote_post_id) payload.quote_post_id = meta.quote_post_id;
  if (meta.topic_tag) payload.topic_tag = meta.topic_tag;
  if (meta.made_with_ai) payload.is_ai_generated = true;
  if (replyToId) payload.reply_to_id = replyToId;

  const createRes = await safeThreadsRequest(ctx, {
    method: 'POST',
    path: `/${userId}/threads`,
    body: payload,
  });
  if (!createRes.ok) return createRes;
  return { ok: true, containerId: String(createRes.data.id || ''), childIds, mediaType: payload.media_type };
}

async function publish(ctx, post) {
  const secrets = collectSecrets(ctx);
  const check = validatePost(post);
  if (!check.ok) {
    return {
      ok: false,
      state: 'failed',
      platform: 'threads',
      code: check.code,
      detail: redactSecrets(check.error, secrets),
      error: redactSecrets(check.error, secrets),
      errors: check.errors,
    };
  }

  const acct = sanitizeIdSegment(resolveAccountId(ctx), 'Threads user ID');
  if (!acct.ok) return { ok: false, state: 'failed', platform: 'threads', code: 'invalid_config', detail: acct.error, error: acct.error };
  const userId = acct.value;
  const { text, media, meta, threadItems } = check.normalized;

  if (ctx && typeof ctx.onBeforeSend === 'function') ctx.onBeforeSend();

  const created = await createThreadsContainer(ctx, userId, { text, media, meta });
  if (!created.ok) {
    return { ok: false, state: 'failed', platform: 'threads', code: created.code, status: created.status, detail: created.error, error: created.error };
  }
  const containerId = created.containerId;
  if (!containerId) {
    return { ok: false, state: 'failed', platform: 'threads', code: 'upstream_error', detail: 'Threads did not return a container creation ID.', error: 'Threads did not return a container creation ID.' };
  }

  if (ctx && ctx.twoPhase === true) {
    return {
      ok: true,
      state: 'pending',
      platform: 'threads',
      provider: 'oauth2:threads',
      pending_id: containerId,
      provider_post_id: containerId,
      release_id: containerId,
      provider_post_url: null,
      detail: `Created Threads ${created.mediaType} container ${containerId}.`,
      receipt: { container_id: containerId, child_ids: created.childIds, media_type: created.mediaType },
    };
  }

  const needsStatusCheck = created.mediaType === 'VIDEO' || created.mediaType === 'CAROUSEL';
  if (needsStatusCheck && !(ctx && ctx.publishImmediately === true)) {
    const stRes = await safeThreadsRequest(ctx, { method: 'GET', path: `/${containerId}`, query: { fields: 'status,error_message' } });
    if (!stRes.ok) {
      return { ok: false, state: 'failed', platform: 'threads', code: stRes.code, status: stRes.status, detail: stRes.error, error: stRes.error };
    }
    const st = String(stRes.data.status || 'IN_PROGRESS').toUpperCase();
    if (st === 'IN_PROGRESS') {
      return {
        ok: true,
        state: 'pending',
        platform: 'threads',
        provider: 'oauth2:threads',
        pending_id: containerId,
        provider_post_id: containerId,
        release_id: containerId,
        provider_post_url: null,
        status_code: st,
        detail: `Threads container ${containerId} is still processing.`,
      };
    }
    if (st === 'ERROR' || st === 'EXPIRED') {
      const reason = redactSecrets(stRes.data.error_message || st, secrets);
      return { ok: false, state: 'failed', platform: 'threads', code: 'upstream_error', detail: `Threads container failed: ${reason}`, error: `Threads container failed: ${reason}` };
    }
  }

  const pubRes = await safeThreadsRequest(ctx, {
    method: 'POST',
    path: `/${userId}/threads_publish`,
    body: { creation_id: containerId },
  });
  if (!pubRes.ok) {
    return { ok: false, state: 'failed', platform: 'threads', code: pubRes.code, status: pubRes.status, detail: pubRes.error, error: pubRes.error };
  }

  const publishedId = String(pubRes.data.id || containerId);
  let postUrl = `https://www.threads.net/t/${publishedId}`;
  const permRes = await safeThreadsRequest(ctx, { method: 'GET', path: `/${publishedId}`, query: { fields: 'permalink' } });
  if (permRes.ok && typeof permRes.data.permalink === 'string' && permRes.data.permalink.startsWith('https://')) {
    postUrl = permRes.data.permalink;
  }

  // Immediate multi-part thread publishing when delay is 0
  const delayMins = Number(post.thread_delay_minutes || 0);
  const replyIds = [];
  if (delayMins <= 0 && threadItems.length > 0) {
    let prevId = publishedId;
    for (const item of threadItems) {
      const r = await publishThreadItem(ctx, prevId, item);
      if (r.ok && r.provider_post_id) {
        replyIds.push(r.provider_post_id);
        prevId = r.provider_post_id;
      }
    }
  }

  return {
    ok: true,
    state: 'published',
    platform: 'threads',
    provider: 'oauth2:threads',
    provider_post_id: publishedId,
    release_id: publishedId,
    provider_post_url: postUrl,
    detail: `Published Threads post${replyIds.length ? ` + ${replyIds.length} thread reply(ies)` : ''} | provider_post_id: ${publishedId} | provider_post_url: ${postUrl}`,
    receipt: {
      container_id: containerId,
      media_type: created.mediaType,
      child_ids: created.childIds,
      thread_reply_ids: replyIds,
    },
  };
}

async function checkPostStatus(ctx, pendingId) {
  const secrets = collectSecrets(ctx);
  const idCheck = sanitizeIdSegment(pendingId, 'Threads container pendingId');
  if (!idCheck.ok) return { ok: false, state: 'failed', platform: 'threads', code: 'invalid_post', detail: idCheck.error, error: idCheck.error };

  const stRes = await safeThreadsRequest(ctx, { method: 'GET', path: `/${idCheck.value}`, query: { fields: 'status,error_message' } });
  if (!stRes.ok) return { ok: false, state: 'failed', platform: 'threads', code: stRes.code, status: stRes.status, detail: stRes.error, error: stRes.error };

  const st = String(stRes.data.status || 'IN_PROGRESS').toUpperCase();
  if (st === 'IN_PROGRESS') {
    return { ok: true, state: 'pending', platform: 'threads', pending_id: idCheck.value, status_code: st, detail: `Threads container ${idCheck.value} is still processing.` };
  }
  if (st === 'ERROR' || st === 'EXPIRED') {
    const reason = redactSecrets(stRes.data.error_message || st, secrets);
    return { ok: false, state: 'failed', platform: 'threads', code: 'upstream_error', status_code: st, detail: `Threads container failed: ${reason}`, error: `Threads container failed: ${reason}` };
  }
  if (st === 'PUBLISHED') {
    return { ok: true, state: 'published', platform: 'threads', provider: 'oauth2:threads', provider_post_id: idCheck.value, release_id: idCheck.value, status_code: st };
  }
  if (ctx && ctx.finalize === false) {
    return { ok: true, state: 'ready', platform: 'threads', pending_id: idCheck.value, status_code: st };
  }

  const acct = sanitizeIdSegment(resolveAccountId(ctx), 'Threads user ID');
  if (!acct.ok) return { ok: false, state: 'failed', platform: 'threads', code: 'invalid_config', detail: acct.error, error: acct.error };

  const pubRes = await safeThreadsRequest(ctx, {
    method: 'POST',
    path: `/${acct.value}/threads_publish`,
    body: { creation_id: idCheck.value },
  });
  if (!pubRes.ok) return { ok: false, state: 'failed', platform: 'threads', code: pubRes.code, status: pubRes.status, detail: pubRes.error, error: pubRes.error };

  const publishedId = String(pubRes.data.id || idCheck.value);
  return {
    ok: true,
    state: 'published',
    platform: 'threads',
    provider: 'oauth2:threads',
    provider_post_id: publishedId,
    release_id: publishedId,
    provider_post_url: `https://www.threads.net/t/${publishedId}`,
    status_code: 'PUBLISHED',
    detail: `Published Threads container ${idCheck.value} -> ${publishedId}.`,
  };
}

async function publishThreadItem(ctx, parentId, item) {
  const parentCheck = sanitizeIdSegment(parentId, 'Threads parentId');
  if (!parentCheck.ok) return { ok: false, state: 'failed', platform: 'threads', code: 'invalid_post', detail: parentCheck.error, error: parentCheck.error };
  const acct = sanitizeIdSegment(resolveAccountId(ctx), 'Threads user ID');
  if (!acct.ok) return { ok: false, state: 'failed', platform: 'threads', code: 'invalid_config', detail: acct.error, error: acct.error };

  const obj = typeof item === 'string' ? { text: item } : (item || {});
  const text = typeof obj.text === 'string' ? obj.text : '';
  const media = normalizeMediaList(obj);
  if (!VISIBLE_CHAR_RE.test(text) && media.length === 0) {
    return { ok: false, state: 'failed', platform: 'threads', code: 'caption_empty', detail: 'Threads reply text or media is required.', error: 'Threads reply text or media is required.' };
  }
  if (countGraphemes(text) > MAX_CHARS) {
    return { ok: false, state: 'failed', platform: 'threads', code: 'caption_too_long', detail: `Threads reply exceeds ${MAX_CHARS} characters.`, error: `Threads reply exceeds ${MAX_CHARS} characters.` };
  }
  for (let i = 0; i < media.length; i++) {
    const checked = validatePublicHttpsUrl(media[i].url, { label: `reply.media[${i}].url` });
    if (!checked.ok) return { ok: false, state: 'failed', platform: 'threads', code: 'ssrf_blocked', detail: checked.error, error: checked.error };
    media[i].url = checked.url;
  }

  const created = await createThreadsContainer(ctx, acct.value, { text, media, meta: {}, replyToId: parentCheck.value });
  if (!created.ok) return { ok: false, state: 'failed', platform: 'threads', code: created.code, status: created.status, detail: created.error, error: created.error };

  const pubRes = await safeThreadsRequest(ctx, {
    method: 'POST',
    path: `/${acct.value}/threads_publish`,
    body: { creation_id: created.containerId },
  });
  if (!pubRes.ok) return { ok: false, state: 'failed', platform: 'threads', code: pubRes.code, status: pubRes.status, detail: pubRes.error, error: pubRes.error };

  const replyId = String(pubRes.data.id || created.containerId);
  return {
    ok: true,
    state: 'published',
    platform: 'threads',
    provider: 'oauth2:threads',
    provider_post_id: replyId,
    release_id: replyId,
    provider_post_url: `https://www.threads.net/t/${replyId}`,
    detail: `Published Threads reply ${replyId} to ${parentCheck.value}.`,
    receipt: { reply_id: replyId, parent_id: parentCheck.value, container_id: created.containerId },
  };
}

async function postComment(ctx, postId, text) {
  return publishThreadItem(ctx, postId, { text });
}

async function searchMentions(ctx, query) {
  const handle = String(query || '').trim().replace(/^@+/, '');
  if (!handle || !/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
    return { ok: false, code: 'invalid_post', error: 'A valid Threads username query is required.' };
  }
  const res = await safeThreadsRequest(ctx, {
    method: 'GET',
    path: '/profile_lookup',
    query: { username: handle },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };
  const d = res.data;
  const items = d && (d.username || d.id)
    ? [{ id: String(d.id || d.username), username: String(d.username || handle), name: String(d.name || d.username || handle), avatarUrl: d.profile_picture_url || null }]
    : [];
  return { ok: true, platform: 'threads', items };
}

function sumInsight(entry) {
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
  const acct = sanitizeIdSegment(resolveAccountId(ctx), 'Threads user ID');
  if (!acct.ok) return { ok: false, code: 'invalid_config', error: acct.error };
  const clampedDays = Math.max(1, Math.min(30, Number(days) || 30));
  const now = ctx && ctx.now instanceof Date ? ctx.now : new Date();
  const until = Math.floor(now.getTime() / 1000);
  const since = until - clampedDays * 86400;

  const res = await safeThreadsRequest(ctx, {
    method: 'GET',
    path: `/${acct.value}/threads_insights`,
    query: { metric: 'views,likes,replies,reposts,quotes,followers_count', since, until },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };

  const byName = new Map();
  const series = [];
  for (const row of (Array.isArray(res.data.data) ? res.data.data : [])) {
    byName.set(row.name, sumInsight(row));
    if (Array.isArray(row.values)) {
      for (const pt of row.values) {
        if (typeof pt.value === 'number') {
          series.push({ metric: row.name, date: typeof pt.end_time === 'string' ? pt.end_time.slice(0, 10) : null, value: pt.value });
        }
      }
    }
  }

  const views = byName.has('views') ? byName.get('views') : null;
  const likes = byName.has('likes') ? byName.get('likes') : null;
  const comments = byName.has('replies') ? byName.get('replies') : null;
  const reposts = byName.has('reposts') ? byName.get('reposts') : null;
  const quotes = byName.has('quotes') ? byName.get('quotes') : null;
  const shares = reposts === null && quotes === null ? null : (reposts || 0) + (quotes || 0);
  const followers = byName.has('followers_count') ? byName.get('followers_count') : null;
  const totalEng = [likes, comments, shares].every((v) => v === null)
    ? null
    : (likes || 0) + (comments || 0) + (shares || 0);

  return {
    ok: true,
    platform: 'threads',
    days: clampedDays,
    metrics: {
      followers,
      impressions: views,
      reach: null,
      views,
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
  const idCheck = sanitizeIdSegment(releaseId, 'Threads post releaseId');
  if (!idCheck.ok) return { ok: false, code: 'invalid_post', error: idCheck.error };

  const res = await safeThreadsRequest(ctx, {
    method: 'GET',
    path: `/${idCheck.value}/insights`,
    query: { metric: 'views,likes,replies,reposts,quotes,shares' },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };

  const byName = new Map();
  for (const row of (Array.isArray(res.data.data) ? res.data.data : [])) {
    byName.set(row.name, sumInsight(row));
  }
  const views = byName.has('views') ? byName.get('views') : null;
  const likes = byName.has('likes') ? byName.get('likes') : null;
  const comments = byName.has('replies') ? byName.get('replies') : null;
  const reposts = byName.get('reposts') ?? null;
  const quotes = byName.get('quotes') ?? null;
  const rawShares = byName.get('shares') ?? null;
  const shares = [reposts, quotes, rawShares].every((v) => v === null)
    ? null
    : (reposts || 0) + (quotes || 0) + (rawShares || 0);
  const totalEng = [likes, comments, shares].every((v) => v === null)
    ? null
    : (likes || 0) + (comments || 0) + (shares || 0);

  return {
    ok: true,
    platform: 'threads',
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
  id: 'threads',
  postizId: 'threads',
  name: 'Threads',
  label: 'Threads',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'plain',
  maxChars: MAX_CHARS,
  multiAdd: false,
  aliases: Object.freeze(['threads', 'threads.net']),
  limits: Object.freeze({
    maxChars: MAX_CHARS,
    maxAltTextChars: MAX_ALT_TEXT_CHARS,
    maxCarouselItems: MAX_CAROUSEL_ITEMS,
    maxTopicTagChars: MAX_TOPIC_TAG_CHARS,
  }),
  requiredScopes: REQUIRED_SCOPES,
  oauthConfig: OAUTH_CONFIG,
  platformMetaSchema: PLATFORM_META_SCHEMA,
  validatePost,
  publish,
  checkPostStatus,
  publishThreadItem,
  postComment,
  searchMentions,
  fetchAccountAnalytics,
  fetchPostAnalytics,
});

module.exports = adapter;
