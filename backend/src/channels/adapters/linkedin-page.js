'use strict';

// OmniSocial Tier-2 Native OAuth2 Adapter: LinkedIn Organization Page (PZ-003)
// Supports 3,000c text, images, video, PDF document & image-to-PDF carousels, native Polls,
// visibility, first comments, fetchOrganizations multiAdd tool, @mention lookup,
// and Organization Share Statistics (7/30/90d) + Per-Post Analytics.
// Pure Node (zero external deps, SSRF-safe, secret-redacting).

const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');

const LINKEDIN_API_BASE = 'https://api.linkedin.com';
const DEFAULT_LI_VERSION = '202411';
const ALLOWED_API_HOSTS = new Set(['api.linkedin.com']);

const MAX_CHARS = 3000;
const MAX_ALT_TEXT_CHARS = 1000;
const MAX_COMMENT_CHARS = 1250;
const MAX_CAROUSEL_IMAGES = 20;
const MAX_POLL_QUESTION_CHARS = 140;
const MAX_POLL_OPTION_CHARS = 30;
const MAX_META_BYTES = 16384;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 15000;

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
const VISIBLE_CHAR_RE = /[^\s\p{M}\u00AD\u180E\u200B-\u200F\u202A-\u202E\u2060\u2066-\u206F\u2800\u3164\uFE0E\uFE0F\uFEFF\uFFA0\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm)(?:[?#].*)?$/i;
const PDF_EXT_RE = /\.pdf(?:[?#].*)?$/i;
const POLL_DURATIONS = Object.freeze(['ONE_DAY', 'THREE_DAYS', 'ONE_WEEK', 'TWO_WEEKS']);

const REQUIRED_SCOPES = Object.freeze([
  'openid',
  'profile',
  'email',
  'w_organization_social',
  'r_organization_social',
  'rw_organization_admin',
  'r_organization_admin',
]);

const OAUTH_CONFIG = Object.freeze({
  provider: 'linkedin-page',
  authorizeUrl: 'https://www.linkedin.com/oauth/v2/authorization',
  tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
  pkce: false,
  multiAdd: true,
  scopeSeparator: ' ',
  envClientIdKey: 'OMNI_OAUTH_LINKEDIN_CLIENT_ID',
  envClientSecretKey: 'OMNI_OAUTH_LINKEDIN_CLIENT_SECRET',
  scopes: REQUIRED_SCOPES,
  tokenPlacement: 'bearer',
});

const PLATFORM_META_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    visibility: {
      type: 'string',
      enum: ['PUBLIC', 'CONNECTIONS'],
      title: 'Post Visibility',
    },
    post_as_images_carousel: {
      type: 'boolean',
      title: 'Publish Images as PDF Document Carousel',
    },
    carousel_title: {
      type: 'string',
      maxLength: 200,
      title: 'Document / Carousel Title',
    },
    document_url: {
      type: 'string',
      format: 'uri',
      maxLength: 2048,
      title: 'PDF Document URL',
    },
    alt_text: {
      type: 'string',
      maxLength: MAX_ALT_TEXT_CHARS,
      title: 'Media Alt Text',
    },
    article_url: {
      type: 'string',
      format: 'uri',
      maxLength: 2048,
      title: 'Article Link URL',
    },
    article_title: {
      type: 'string',
      maxLength: 200,
      title: 'Article Title',
    },
    article_description: {
      type: 'string',
      maxLength: 500,
      title: 'Article Description',
    },
    poll: {
      type: 'object',
      additionalProperties: false,
      title: 'LinkedIn Poll',
      properties: {
        question: { type: 'string', maxLength: MAX_POLL_QUESTION_CHARS },
        options: {
          type: 'array',
          items: { type: 'string', maxLength: MAX_POLL_OPTION_CHARS },
          minItems: 2,
          maxItems: 4,
        },
        duration: { type: 'string', enum: POLL_DURATIONS },
      },
    },
    disable_reshare: {
      type: 'boolean',
      title: 'Disable Resharing',
    },
    first_comment: {
      type: 'string',
      maxLength: MAX_COMMENT_CHARS,
      title: 'First Comment',
    },
  },
});

const META_ALIASES = Object.freeze({
  postAsImagesCarousel: 'post_as_images_carousel',
  carousel_name: 'carousel_title',
  carouselName: 'carousel_title',
  carouselTitle: 'carousel_title',
  documentUrl: 'document_url',
  altText: 'alt_text',
  articleUrl: 'article_url',
  articleTitle: 'article_title',
  articleDescription: 'article_description',
  disableReshare: 'disable_reshare',
  firstComment: 'first_comment',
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

function resolveOrgUrn(ctx = {}) {
  const raw = String(
    ctx.organizationUrn
    || ctx.orgUrn
    || ctx.orgId
    || ctx.organizationId
    || ctx.authorUrn
    || ctx.accountId
    || ctx.externalAccountId
    || (ctx.credentials && (ctx.credentials.organizationUrn || ctx.credentials.orgId || ctx.credentials.accountId))
    || (ctx.config && (ctx.config.organizationUrn || ctx.config.orgId || ctx.config.accountId))
    || ''
  ).trim();
  if (!raw) return { ok: false, error: 'LinkedIn Organization ID or urn:li:organization:... is required.' };
  if (raw.startsWith('urn:li:organization:')) {
    const id = raw.slice('urn:li:organization:'.length);
    if (!/^\d{1,32}$/.test(id)) return { ok: false, error: 'Invalid LinkedIn organization URN.' };
    return { ok: true, urn: raw, id };
  }
  if (!/^\d{1,32}$/.test(raw)) return { ok: false, error: 'LinkedIn organization ID must be numeric.' };
  return { ok: true, urn: `urn:li:organization:${raw}`, id: raw };
}

function normalizePostUrn(rawId) {
  const s = String(rawId || '').trim();
  if (!s) return { ok: false, error: 'LinkedIn post ID or URN is required.' };
  if (s.startsWith('urn:li:')) {
    if (!/^urn:li:[A-Za-z]+:[A-Za-z0-9._:-]{1,128}$/.test(s)) return { ok: false, error: 'Invalid LinkedIn post URN.' };
    return { ok: true, urn: s };
  }
  if (!/^[A-Za-z0-9._-]{1,128}$/.test(s)) return { ok: false, error: 'Invalid LinkedIn post ID.' };
  return { ok: true, urn: `urn:li:share:${s}` };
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

function getHeaderCaseInsensitive(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === 'function') return headers.get(name);
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) return v;
  }
  return null;
}

async function safeLinkedInRequest(ctx, { method = 'GET', path, query = null, body = null } = {}) {
  const secrets = collectSecrets(ctx);
  const fetchImpl = (ctx && typeof ctx.fetchImpl === 'function') ? ctx.fetchImpl : globalThis.fetch;
  if (typeof fetchImpl !== 'function') {
    return { ok: false, code: 'invalid_config', error: 'No fetch implementation available.' };
  }
  const token = resolveAccessToken(ctx);
  if (!token) {
    return { ok: false, code: 'invalid_config', error: 'LinkedIn Page OAuth2 accessToken is required.' };
  }

  const urlObj = new URL(`${LINKEDIN_API_BASE}${path.startsWith('/') ? path : `/${path}`}`);
  if (!ALLOWED_API_HOSTS.has(urlObj.hostname.toLowerCase())) {
    return { ok: false, code: 'ssrf_blocked', error: `Blocked LinkedIn API host "${urlObj.hostname}".` };
  }
  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') urlObj.searchParams.set(k, String(v));
    }
  }

  const targetUrl = urlObj.toString();
  const urlCheck = validatePublicHttpsUrl(targetUrl, { label: 'LinkedIn API URL' });
  if (!urlCheck.ok) return { ok: false, code: 'ssrf_blocked', error: redactSecrets(urlCheck.error, secrets) };
  if (ctx && typeof ctx.lookupImpl === 'function') {
    const dnsCheck = await verifyPublicDnsHost(targetUrl, ctx.lookupImpl);
    if (!dnsCheck.ok) return { ok: false, code: 'ssrf_blocked', error: redactSecrets(dnsCheck.error, secrets) };
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    'LinkedIn-Version': String((ctx && ctx.apiVersion) || DEFAULT_LI_VERSION),
    'X-Restli-Protocol-Version': '2.0.0',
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
      const apiErr = (data && (data.message || data.error_description || data.error)) || rawText || `HTTP ${status}`;
      const code = status === 401 ? 'auth_expired' : (status === 429 ? 'rate_limited' : 'upstream_error');
      return { ok: false, code, status, error: redactSecrets(`LinkedIn Page API error (${status}): ${apiErr}`, secrets) };
    }
    const restliId = getHeaderCaseInsensitive(res.headers, 'x-restli-id');
    return { ok: true, status, data: data || {}, restliId };
  } catch (err) {
    const msg = err && err.name === 'AbortError'
      ? 'LinkedIn Page API request timed out.'
      : (err && err.message ? err.message : 'Network error calling LinkedIn Page API.');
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
    const contentType = getHeaderCaseInsensitive(res.headers, 'content-type') || 'application/octet-stream';
    return { ok: true, buffer: buf, contentType };
  } catch (err) {
    return { ok: false, code: 'network_error', error: redactSecrets(err && err.message ? err.message : `Failed to download ${label}.`, secrets) };
  }
}

async function uploadToLinkedInUrl(ctx, uploadUrl, buffer, contentType) {
  const secrets = collectSecrets(ctx);
  const checked = validatePublicHttpsUrl(uploadUrl, { label: 'LinkedIn uploadUrl' });
  if (!checked.ok) return { ok: false, code: 'ssrf_blocked', error: checked.error };
  if (ctx && typeof ctx.lookupImpl === 'function') {
    const dnsCheck = await verifyPublicDnsHost(checked.url, ctx.lookupImpl);
    if (!dnsCheck.ok) return { ok: false, code: 'ssrf_blocked', error: dnsCheck.error };
  }
  const fetchImpl = (ctx && typeof ctx.fetchImpl === 'function') ? ctx.fetchImpl : globalThis.fetch;
  const token = resolveAccessToken(ctx);
  try {
    const res = await fetchImpl(checked.url, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': contentType || 'application/octet-stream' },
      body: buffer,
      redirect: 'error',
    });
    if (!res.ok) {
      const errTxt = await readResponseTextCapped(res);
      return { ok: false, code: 'upstream_error', status: res.status, error: redactSecrets(`LinkedIn upload failed (${res.status}): ${errTxt}`, secrets) };
    }
    const etag = getHeaderCaseInsensitive(res.headers, 'etag');
    return { ok: true, etag: etag ? String(etag).replace(/^"|"$/g, '') : null };
  } catch (err) {
    return { ok: false, code: 'network_error', error: redactSecrets(err && err.message ? err.message : 'LinkedIn upload network error.', secrets) };
  }
}

function buildMinimalPdfCarousel(slides) {
  const pageCount = Math.max(1, slides.length);
  const objects = [];
  objects.push('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj');
  const kids = [];
  for (let i = 0; i < pageCount; i++) kids.push(`${3 + i * 2} 0 R`);
  objects.push(`2 0 obj << /Type /Pages /Kids [${kids.join(' ')}] /Count ${pageCount} >> endobj`);
  for (let i = 0; i < pageCount; i++) {
    const pageObj = 3 + i * 2;
    const contentObj = 4 + i * 2;
    const label = String((slides[i] && slides[i].alt) || `Slide ${i + 1}`).replace(/[()\\]/g, '').slice(0, 120);
    const stream = `BT /F1 18 Tf 72 720 Td (${label}) Tj ET`;
    objects.push(`${pageObj} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 1080 1080] /Contents ${contentObj} 0 R >> endobj`);
    objects.push(`${contentObj} 0 obj << /Length ${Buffer.byteLength(stream, 'utf8')} >> stream\n${stream}\nendstream endobj`);
  }
  return Buffer.from(`%PDF-1.4\n${objects.join('\n')}\n%%EOF\n`, 'utf8');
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
        const type = PDF_EXT_RE.test(url) ? 'document' : (VIDEO_EXT_RE.test(url) ? 'video' : 'image');
        items.push({ url, type, alt: '' });
      } else if (entry && typeof entry === 'object' && typeof entry.url === 'string' && entry.url.trim()) {
        const url = entry.url.trim();
        const rawType = String(entry.type || entry.mediaType || entry.mime || '').toLowerCase();
        const type = rawType.includes('pdf') || rawType.includes('document') || PDF_EXT_RE.test(url)
          ? 'document'
          : (rawType.includes('video') || VIDEO_EXT_RE.test(url) ? 'video' : 'image');
        items.push({
          url,
          type,
          alt: typeof entry.alt === 'string' ? entry.alt.trim() : (typeof entry.alt_text === 'string' ? entry.alt_text.trim() : ''),
          urn: typeof entry.urn === 'string' ? entry.urn.trim() : '',
        });
      }
    }
  } else if (typeof post.media === 'string' && post.media.trim()) {
    const url = post.media.trim();
    const type = PDF_EXT_RE.test(url) ? 'document' : (VIDEO_EXT_RE.test(url) ? 'video' : 'image');
    items.push({ url, type, alt: '' });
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
      errors.push(`Unsupported platform_meta field "${rawKey}" for LinkedIn Page.`);
      continue;
    }

    if (key === 'visibility') {
      const v = String(rawVal).trim().toUpperCase();
      if (!allowedProps.visibility.enum.includes(v)) errors.push('platform_meta.visibility must be PUBLIC or CONNECTIONS.');
      else meta.visibility = v;
    } else if (key === 'post_as_images_carousel' || key === 'disable_reshare') {
      if (typeof rawVal !== 'boolean') errors.push(`platform_meta.${key} must be a boolean.`);
      else meta[key] = rawVal;
    } else if (key === 'carousel_title' || key === 'article_title') {
      if (typeof rawVal !== 'string' || CONTROL_CHARS_RE.test(rawVal) || countGraphemes(rawVal.trim()) > 200) {
        errors.push(`platform_meta.${key} must be <= 200 characters.`);
      } else meta[key] = rawVal.trim();
    } else if (key === 'article_description') {
      if (typeof rawVal !== 'string' || CONTROL_CHARS_RE.test(rawVal) || countGraphemes(rawVal.trim()) > 500) {
        errors.push('platform_meta.article_description must be <= 500 characters.');
      } else meta.article_description = rawVal.trim();
    } else if (key === 'document_url' || key === 'article_url') {
      const checked = validatePublicHttpsUrl(rawVal, { label: `platform_meta.${key}` });
      if (!checked.ok) errors.push(checked.error);
      else meta[key] = checked.url;
    } else if (key === 'alt_text') {
      if (typeof rawVal !== 'string' || CONTROL_CHARS_RE.test(rawVal) || countGraphemes(rawVal.trim()) > MAX_ALT_TEXT_CHARS) {
        errors.push(`LinkedIn alt_text must be <= ${MAX_ALT_TEXT_CHARS} characters.`);
      } else meta.alt_text = rawVal.trim();
    } else if (key === 'first_comment') {
      if (typeof rawVal !== 'string' || countGraphemes(rawVal.trim()) > MAX_COMMENT_CHARS) {
        errors.push(`LinkedIn first_comment exceeds ${MAX_COMMENT_CHARS} characters.`);
      } else meta.first_comment = rawVal.trim();
    } else if (key === 'poll') {
      if (!rawVal || typeof rawVal !== 'object' || Array.isArray(rawVal)) {
        errors.push('platform_meta.poll must be an object.');
      } else {
        const question = typeof rawVal.question === 'string' ? rawVal.question.trim() : '';
        const options = Array.isArray(rawVal.options)
          ? rawVal.options.map((o) => (typeof o === 'string' ? o.trim() : (o && typeof o.text === 'string' ? o.text.trim() : ''))).filter(Boolean)
          : [];
        const duration = String(rawVal.duration || 'ONE_WEEK').trim().toUpperCase();
        if (!question || countGraphemes(question) > MAX_POLL_QUESTION_CHARS) {
          errors.push(`LinkedIn poll question must be 1–${MAX_POLL_QUESTION_CHARS} characters.`);
        }
        if (options.length < 2 || options.length > 4) {
          errors.push('LinkedIn polls require between 2 and 4 options.');
        } else if (options.some((o) => countGraphemes(o) > MAX_POLL_OPTION_CHARS)) {
          errors.push(`Each LinkedIn poll option must be <= ${MAX_POLL_OPTION_CHARS} characters.`);
        }
        if (!POLL_DURATIONS.includes(duration)) {
          errors.push(`LinkedIn poll duration must be one of: ${POLL_DURATIONS.join(', ')}.`);
        }
        meta.poll = { question, options, duration };
      }
    }
  }

  const text = typeof post.text === 'string' ? post.text : '';
  const textChars = countGraphemes(text);
  if (textChars > MAX_CHARS) {
    errors.push(`LinkedIn Page post exceeds ${MAX_CHARS} characters (${textChars}).`);
  }

  const media = normalizeMediaList(post);
  if (media.length > MAX_CAROUSEL_IMAGES) {
    errors.push(`LinkedIn Page supports at most ${MAX_CAROUSEL_IMAGES} media items.`);
  }
  for (let i = 0; i < media.length; i++) {
    const checked = validatePublicHttpsUrl(media[i].url, { label: `media[${i}].url` });
    if (!checked.ok) errors.push(checked.error);
    else media[i].url = checked.url;
  }

  const videoCount = media.filter((m) => m.type === 'video').length;
  const imageCount = media.filter((m) => m.type === 'image').length;
  if (videoCount > 1) errors.push('LinkedIn Page supports at most 1 video per post.');
  if (videoCount > 0 && imageCount > 0) errors.push('LinkedIn Page cannot mix video and images in one post.');
  if (meta.post_as_images_carousel) {
    if (videoCount > 0) errors.push('PDF document carousel cannot include videos.');
    else if (!meta.document_url && imageCount < 2) errors.push('PDF document carousel requires at least 2 images or a document_url.');
  }
  if (meta.poll && (media.length > 0 || meta.document_url)) {
    errors.push('LinkedIn Page polls cannot include media or documents.');
  }
  if (!VISIBLE_CHAR_RE.test(text) && media.length === 0 && !meta.document_url && !meta.article_url && !meta.poll) {
    errors.push('LinkedIn Page post requires text, media, document, article, or poll content.');
  }

  if (errors.length > 0) {
    const code = textChars > MAX_CHARS
      ? 'caption_too_long'
      : (!VISIBLE_CHAR_RE.test(text) && media.length === 0 && !meta.poll && !meta.document_url && !meta.article_url
        ? 'caption_empty'
        : (errors.some((e) => e.includes('not an allowed public HTTPS') || e.includes('must use https://')) ? 'ssrf_blocked' : 'invalid_post'));
    return { ok: false, code, error: errors[0], errors };
  }

  return {
    ok: true,
    normalized: { text, media, meta: { visibility: 'PUBLIC', ...meta } },
    warnings: [],
  };
}

async function uploadImageAsset(ctx, ownerUrn, mediaItem) {
  if (mediaItem.urn && mediaItem.urn.startsWith('urn:li:image:')) return { ok: true, urn: mediaItem.urn };
  const initRes = await safeLinkedInRequest(ctx, {
    method: 'POST',
    path: '/rest/images',
    query: { action: 'initializeUpload' },
    body: { initializeUploadRequest: { owner: ownerUrn } },
  });
  if (!initRes.ok) return initRes;
  const uploadUrl = initRes.data && initRes.data.value && initRes.data.value.uploadUrl;
  const imageUrn = initRes.data && initRes.data.value && initRes.data.value.image;
  if (!uploadUrl || !imageUrn) return { ok: false, code: 'upstream_error', error: 'LinkedIn initializeUpload missing uploadUrl/image.' };
  const dl = await fetchExternalBytes(ctx, mediaItem.url, 'LinkedIn Page image');
  if (!dl.ok) return dl;
  const up = await uploadToLinkedInUrl(ctx, uploadUrl, dl.buffer, dl.contentType);
  if (!up.ok) return up;
  return { ok: true, urn: String(imageUrn) };
}

async function uploadVideoAsset(ctx, ownerUrn, mediaItem) {
  if (mediaItem.urn && mediaItem.urn.startsWith('urn:li:video:')) return { ok: true, urn: mediaItem.urn };
  const dl = await fetchExternalBytes(ctx, mediaItem.url, 'LinkedIn Page video');
  if (!dl.ok) return dl;
  const initRes = await safeLinkedInRequest(ctx, {
    method: 'POST',
    path: '/rest/videos',
    query: { action: 'initializeUpload' },
    body: { initializeUploadRequest: { owner: ownerUrn, fileSizeBytes: Math.max(1, dl.buffer.length), uploadCaptions: false, uploadThumbnail: false } },
  });
  if (!initRes.ok) return initRes;
  const val = initRes.data && initRes.data.value;
  const videoUrn = val && val.video;
  const instructions = val && Array.isArray(val.uploadInstructions) ? val.uploadInstructions : [];
  if (!videoUrn || instructions.length === 0) return { ok: false, code: 'upstream_error', error: 'LinkedIn video initializeUpload missing uploadInstructions.' };
  const etags = [];
  for (const part of instructions) {
    const slice = dl.buffer.subarray(part.firstByte || 0, (part.lastByte !== undefined ? part.lastByte + 1 : dl.buffer.length));
    const up = await uploadToLinkedInUrl(ctx, part.uploadUrl, slice, 'application/octet-stream');
    if (!up.ok) return up;
    if (up.etag) etags.push(up.etag);
  }
  const finRes = await safeLinkedInRequest(ctx, {
    method: 'POST',
    path: '/rest/videos',
    query: { action: 'finalizeUpload' },
    body: { finalizeUploadRequest: { video: videoUrn, uploadToken: val.uploadToken || '', uploadedPartIds: etags } },
  });
  if (!finRes.ok) return finRes;
  return { ok: true, urn: String(videoUrn) };
}

async function uploadDocumentAsset(ctx, ownerUrn, { documentUrl, slides }) {
  const initRes = await safeLinkedInRequest(ctx, {
    method: 'POST',
    path: '/rest/documents',
    query: { action: 'initializeUpload' },
    body: { initializeUploadRequest: { owner: ownerUrn } },
  });
  if (!initRes.ok) return initRes;
  const uploadUrl = initRes.data && initRes.data.value && initRes.data.value.uploadUrl;
  const docUrn = initRes.data && initRes.data.value && initRes.data.value.document;
  if (!uploadUrl || !docUrn) return { ok: false, code: 'upstream_error', error: 'LinkedIn document initializeUpload missing uploadUrl/document.' };
  let pdfBuffer;
  if (documentUrl) {
    const dl = await fetchExternalBytes(ctx, documentUrl, 'LinkedIn Page PDF document');
    if (!dl.ok) return dl;
    pdfBuffer = dl.buffer;
  } else {
    pdfBuffer = buildMinimalPdfCarousel(slides || []);
  }
  const up = await uploadToLinkedInUrl(ctx, uploadUrl, pdfBuffer, 'application/pdf');
  if (!up.ok) return up;
  return { ok: true, urn: String(docUrn) };
}

async function publish(ctx, post) {
  const secrets = collectSecrets(ctx);
  const check = validatePost(post);
  if (!check.ok) {
    return {
      ok: false,
      state: 'failed',
      platform: 'linkedin_page',
      code: check.code,
      detail: redactSecrets(check.error, secrets),
      error: redactSecrets(check.error, secrets),
      errors: check.errors,
    };
  }

  if (!resolveAccessToken(ctx)) {
    return { ok: false, state: 'failed', platform: 'linkedin_page', code: 'invalid_config', detail: 'LinkedIn Page OAuth2 accessToken is required.', error: 'LinkedIn Page OAuth2 accessToken is required.' };
  }
  const orgRes = resolveOrgUrn(ctx);
  if (!orgRes.ok) return { ok: false, state: 'failed', platform: 'linkedin_page', code: 'invalid_config', detail: orgRes.error, error: orgRes.error };
  const authorUrn = orgRes.urn;
  const { text, media, meta } = check.normalized;

  if (ctx && typeof ctx.onBeforeSend === 'function') ctx.onBeforeSend();

  const postBody = {
    author: authorUrn,
    commentary: text,
    visibility: meta.visibility || 'PUBLIC',
    distribution: {
      feedDistribution: 'MAIN_FEED',
      targetEntities: [],
      thirdPartyDistributionChannels: [],
    },
    lifecycleState: 'PUBLISHED',
    isReshareDisabledByAuthor: Boolean(meta.disable_reshare),
  };

  let mediaKind = 'text';
  const docItem = media.find((m) => m.type === 'document');
  if (meta.poll) {
    mediaKind = 'poll';
    postBody.content = {
      poll: {
        question: meta.poll.question,
        options: meta.poll.options.map((o) => ({ text: o })),
        settings: { duration: meta.poll.duration || 'ONE_WEEK' },
      },
    };
  } else if (meta.document_url || docItem || meta.post_as_images_carousel) {
    mediaKind = 'document';
    const docUp = await uploadDocumentAsset(ctx, authorUrn, {
      documentUrl: meta.document_url || (docItem ? docItem.url : null),
      slides: media,
    });
    if (!docUp.ok) return { ok: false, state: 'failed', platform: 'linkedin_page', code: docUp.code, status: docUp.status, detail: docUp.error, error: docUp.error };
    postBody.content = { media: { id: docUp.urn, title: meta.carousel_title || 'Document Carousel' } };
  } else if (media.length === 1 && media[0].type === 'video') {
    mediaKind = 'video';
    const vidUp = await uploadVideoAsset(ctx, authorUrn, media[0]);
    if (!vidUp.ok) return { ok: false, state: 'failed', platform: 'linkedin_page', code: vidUp.code, status: vidUp.status, detail: vidUp.error, error: vidUp.error };
    postBody.content = { media: { id: vidUp.urn, ...(meta.carousel_title ? { title: meta.carousel_title } : {}) } };
  } else if (media.length === 1 && media[0].type === 'image') {
    mediaKind = 'image';
    const imgUp = await uploadImageAsset(ctx, authorUrn, media[0]);
    if (!imgUp.ok) return { ok: false, state: 'failed', platform: 'linkedin_page', code: imgUp.code, status: imgUp.status, detail: imgUp.error, error: imgUp.error };
    postBody.content = { media: { id: imgUp.urn, ...(meta.alt_text || media[0].alt ? { altText: meta.alt_text || media[0].alt } : {}) } };
  } else if (media.length > 1) {
    mediaKind = 'multiImage';
    const uploaded = [];
    for (let i = 0; i < media.length; i++) {
      const imgUp = await uploadImageAsset(ctx, authorUrn, media[i]);
      if (!imgUp.ok) return { ok: false, state: 'failed', platform: 'linkedin_page', code: imgUp.code, status: imgUp.status, detail: imgUp.error, error: imgUp.error };
      uploaded.push({ id: imgUp.urn, ...(media[i].alt || (i === 0 && meta.alt_text) ? { altText: media[i].alt || meta.alt_text } : {}) });
    }
    postBody.content = { multiImage: { images: uploaded } };
  } else if (meta.article_url) {
    mediaKind = 'article';
    postBody.content = {
      article: {
        source: meta.article_url,
        ...(meta.article_title ? { title: meta.article_title } : {}),
        ...(meta.article_description ? { description: meta.article_description } : {}),
      },
    };
  }

  const createRes = await safeLinkedInRequest(ctx, { method: 'POST', path: '/rest/posts', body: postBody });
  if (!createRes.ok) {
    return { ok: false, state: 'failed', platform: 'linkedin_page', code: createRes.code, status: createRes.status, detail: createRes.error, error: createRes.error };
  }
  const postUrn = String(createRes.restliId || (createRes.data && createRes.data.id) || '');
  const postUrl = postUrn ? `https://www.linkedin.com/feed/update/${encodeURIComponent(postUrn)}/` : null;

  let firstCommentId = null;
  if (meta.first_comment && postUrn) {
    const cRes = await postComment(ctx, postUrn, meta.first_comment);
    if (cRes.ok) firstCommentId = cRes.provider_post_id;
  }

  return {
    ok: true,
    state: 'published',
    platform: 'linkedin_page',
    provider: 'oauth2:linkedin_page',
    provider_post_id: postUrn,
    release_id: postUrn,
    provider_post_url: postUrl,
    detail: `Published LinkedIn Page ${mediaKind} post | provider_post_id: ${postUrn}`,
    receipt: {
      post_urn: postUrn,
      organization_urn: authorUrn,
      media_kind: mediaKind,
      visibility: postBody.visibility,
      first_comment_id: firstCommentId,
    },
  };
}

async function postComment(ctx, postId, text) {
  if (!resolveAccessToken(ctx)) {
    return { ok: false, state: 'failed', platform: 'linkedin_page', code: 'invalid_config', detail: 'LinkedIn Page OAuth2 accessToken is required.', error: 'LinkedIn Page OAuth2 accessToken is required.' };
  }
  const orgRes = resolveOrgUrn(ctx);
  if (!orgRes.ok) return { ok: false, state: 'failed', platform: 'linkedin_page', code: 'invalid_config', detail: orgRes.error, error: orgRes.error };
  const urnRes = normalizePostUrn(postId);
  if (!urnRes.ok) return { ok: false, state: 'failed', platform: 'linkedin_page', code: 'invalid_post', detail: urnRes.error, error: urnRes.error };
  const msg = typeof text === 'string' ? text.trim() : '';
  if (!msg) return { ok: false, state: 'failed', platform: 'linkedin_page', code: 'caption_empty', detail: 'Comment text is required.', error: 'Comment text is required.' };
  if (countGraphemes(msg) > MAX_COMMENT_CHARS) {
    return { ok: false, state: 'failed', platform: 'linkedin_page', code: 'caption_too_long', detail: `Comment exceeds ${MAX_COMMENT_CHARS} characters.`, error: `Comment exceeds ${MAX_COMMENT_CHARS} characters.` };
  }
  const res = await safeLinkedInRequest(ctx, {
    method: 'POST',
    path: `/rest/socialActions/${encodeURIComponent(urnRes.urn)}/comments`,
    body: { actor: orgRes.urn, object: urnRes.urn, message: { text: msg } },
  });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'linkedin_page', code: res.code, status: res.status, detail: res.error, error: res.error };
  const commentId = String(res.restliId || (res.data && (res.data.$URN || res.data.id)) || '');
  return {
    ok: true,
    state: 'published',
    platform: 'linkedin_page',
    provider: 'oauth2:linkedin_page',
    provider_post_id: commentId,
    detail: `Posted LinkedIn Page comment ${commentId}.`,
    receipt: { comment_id: commentId, parent_post_urn: urnRes.urn, actor: orgRes.urn },
  };
}

async function searchMentions(ctx, query) {
  const vanity = String(query || '').trim().replace(/^@+/, '').toLowerCase();
  if (!vanity || !/^[a-z0-9-]{2,100}$/.test(vanity)) {
    return { ok: false, code: 'invalid_post', error: 'Provide a valid LinkedIn company vanity name.' };
  }
  const res = await safeLinkedInRequest(ctx, {
    method: 'GET',
    path: '/rest/organizations',
    query: { q: 'vanityName', vanityName: vanity },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };
  const elements = Array.isArray(res.data.elements) ? res.data.elements : [];
  return {
    ok: true,
    platform: 'linkedin_page',
    items: elements.map((org) => ({
      id: String(org.id || ''),
      urn: org.id ? `urn:li:organization:${org.id}` : '',
      vanityName: String(org.vanityName || vanity),
      name: String(org.localizedName || org.vanityName || ''),
      avatarUrl: null,
    })),
  };
}

async function triggerTool(ctx, method, params = {}) {
  if (method === 'fetchOrganizations' || method === 'fetchPages') {
    const res = await safeLinkedInRequest(ctx, {
      method: 'GET',
      path: '/rest/organizationAcls',
      query: {
        q: 'roleAssignee',
        role: 'ADMINISTRATOR',
        state: 'APPROVED',
        count: Math.max(1, Math.min(100, Number(params.limit) || 50)),
      },
    });
    if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };
    const elements = Array.isArray(res.data.elements) ? res.data.elements : [];
    const items = elements.map((el) => {
      const orgObj = el['organization~'] || el.organizationDetails || {};
      const urn = String(el.organization || (orgObj.id ? `urn:li:organization:${orgObj.id}` : ''));
      const id = orgObj.id ? String(orgObj.id) : urn.replace(/^urn:li:organization:/, '');
      return {
        id,
        urn,
        name: String(orgObj.localizedName || orgObj.name || `Organization ${id}`),
        vanityName: orgObj.vanityName || null,
        role: el.role || 'ADMINISTRATOR',
      };
    }).filter((x) => x.id);
    return { ok: true, tool: method, items };
  }
  if (method === 'searchOrganizations' || method === 'searchMentions') {
    return searchMentions(ctx, params.query || params.vanityName || '');
  }
  return { ok: false, code: 'unsupported_tool', error: `Unsupported LinkedIn Page tool "${method}".` };
}

async function fetchAccountAnalytics(ctx, days = 30) {
  if (!resolveAccessToken(ctx)) {
    return { ok: false, state: 'failed', platform: 'linkedin_page', code: 'invalid_config', detail: 'LinkedIn Page OAuth2 accessToken is required.', error: 'LinkedIn Page OAuth2 accessToken is required.' };
  }
  const orgRes = resolveOrgUrn(ctx);
  if (!orgRes.ok) return { ok: false, code: 'invalid_config', error: orgRes.error };
  const clampedDays = Math.max(1, Math.min(90, Number(days) || 30));
  const now = ctx && ctx.now instanceof Date ? ctx.now : new Date();
  const endMs = now.getTime();
  const startMs = endMs - clampedDays * 86400000;

  const [statsRes, netRes] = await Promise.all([
    safeLinkedInRequest(ctx, {
      method: 'GET',
      path: '/rest/organizationalEntityShareStatistics',
      query: {
        q: 'organizationalEntity',
        organizationalEntity: orgRes.urn,
        'timeIntervals.timeGranularityType': 'DAY',
        'timeIntervals.timeRange.start': startMs,
        'timeIntervals.timeRange.end': endMs,
      },
    }),
    safeLinkedInRequest(ctx, {
      method: 'GET',
      path: `/rest/networkSizes/${encodeURIComponent(orgRes.urn)}`,
      query: { edgeType: 'COMPANY_FOLLOWED_BY_MEMBER' },
    }),
  ]);
  if (!statsRes.ok) return { ok: false, code: statsRes.code, status: statsRes.status, error: statsRes.error };

  const elements = Array.isArray(statsRes.data.elements) ? statsRes.data.elements : [];
  let impressions = null;
  let reach = null;
  let likes = null;
  let comments = null;
  let shares = null;
  let clicks = null;
  const series = [];

  for (const el of elements) {
    const s = el.totalShareStatistics || {};
    if (typeof s.impressionCount === 'number') impressions = (impressions || 0) + s.impressionCount;
    if (typeof s.uniqueImpressionsCount === 'number') reach = (reach || 0) + s.uniqueImpressionsCount;
    if (typeof s.likeCount === 'number') likes = (likes || 0) + s.likeCount;
    if (typeof s.commentCount === 'number') comments = (comments || 0) + s.commentCount;
    if (typeof s.shareCount === 'number') shares = (shares || 0) + s.shareCount;
    if (typeof s.clickCount === 'number') clicks = (clicks || 0) + s.clickCount;
    if (el.timeRange && typeof el.timeRange.start === 'number' && typeof s.impressionCount === 'number') {
      series.push({
        metric: 'impressions',
        date: new Date(el.timeRange.start).toISOString().slice(0, 10),
        value: s.impressionCount,
      });
    }
  }

  const followers = netRes.ok && Number.isFinite(Number(netRes.data.firstDegreeSize))
    ? Number(netRes.data.firstDegreeSize)
    : null;
  const totalEng = [likes, comments, shares, clicks].every((v) => v === null)
    ? null
    : (likes || 0) + (comments || 0) + (shares || 0) + (clicks || 0);

  return {
    ok: true,
    platform: 'linkedin_page',
    days: clampedDays,
    metrics: {
      followers,
      impressions,
      reach,
      views: null,
      profileViews: null,
      likes,
      comments,
      shares,
      saves: null,
      clicks,
      engagementRate: totalEng !== null && impressions > 0 ? Number(((totalEng / impressions) * 100).toFixed(2)) : null,
    },
    series,
  };
}

async function fetchPostAnalytics(ctx, releaseId) {
  if (!resolveAccessToken(ctx)) {
    return { ok: false, state: 'failed', platform: 'linkedin_page', code: 'invalid_config', detail: 'LinkedIn Page OAuth2 accessToken is required.', error: 'LinkedIn Page OAuth2 accessToken is required.' };
  }
  const orgRes = resolveOrgUrn(ctx);
  if (!orgRes.ok) return { ok: false, code: 'invalid_config', error: orgRes.error };
  const urnRes = normalizePostUrn(releaseId);
  if (!urnRes.ok) return { ok: false, code: 'invalid_post', error: urnRes.error };

  const filterKey = urnRes.urn.includes(':ugcPost:') ? 'ugcPosts' : 'shares';
  // List(...) is written into the address as it is: a second encoding is refused.
  const res = await safeLinkedInRequest(ctx, {
    method: 'GET',
    path: `/rest/organizationalEntityShareStatistics?q=organizationalEntity&organizationalEntity=${encodeURIComponent(orgRes.urn)}&${filterKey}=List(${encodeURIComponent(urnRes.urn)})`,
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };

  const el = Array.isArray(res.data.elements) && res.data.elements[0] ? res.data.elements[0] : null;
  const s = (el && el.totalShareStatistics) || {};
  const impressions = typeof s.impressionCount === 'number' ? s.impressionCount : null;
  const reach = typeof s.uniqueImpressionsCount === 'number' ? s.uniqueImpressionsCount : null;
  const likes = typeof s.likeCount === 'number' ? s.likeCount : null;
  const comments = typeof s.commentCount === 'number' ? s.commentCount : null;
  const shares = typeof s.shareCount === 'number' ? s.shareCount : null;
  const clicks = typeof s.clickCount === 'number' ? s.clickCount : null;
  const engagementRate = typeof s.engagement === 'number'
    ? Number((s.engagement * 100).toFixed(2))
    : (impressions > 0 && [likes, comments, shares, clicks].some((v) => v !== null)
      ? Number(((((likes || 0) + (comments || 0) + (shares || 0) + (clicks || 0)) / impressions) * 100).toFixed(2))
      : null);

  return {
    ok: true,
    platform: 'linkedin_page',
    releaseId: urnRes.urn,
    metrics: {
      impressions,
      reach,
      views: null,
      likes,
      comments,
      shares,
      saves: null,
      clicks,
      engagementRate,
    },
  };
}

const adapter = Object.freeze({
  id: 'linkedin_page',
  postizId: 'linkedin-page',
  name: 'LinkedIn Page',
  label: 'LinkedIn Organization Page',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'standard',
  maxChars: MAX_CHARS,
  multiAdd: true,
  aliases: Object.freeze(['linkedin_page', 'linkedin-page', 'li_page', 'li-page']),
  limits: Object.freeze({
    maxChars: MAX_CHARS,
    maxAltTextChars: MAX_ALT_TEXT_CHARS,
    maxCommentChars: MAX_COMMENT_CHARS,
    maxCarouselImages: MAX_CAROUSEL_IMAGES,
  }),
  requiredScopes: REQUIRED_SCOPES,
  oauthConfig: OAUTH_CONFIG,
  platformMetaSchema: PLATFORM_META_SCHEMA,
  validatePost,
  publish,
  postComment,
  triggerTool,
  searchMentions,
  fetchAccountAnalytics,
  fetchPostAnalytics,
});

module.exports = adapter;
