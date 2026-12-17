'use strict';

// OmniSocial Channel Adapter: Dribbble OAuth2 v2 (PZ-031)
// Shot publishing with STRICT 400x300 or 800x600 pixel dimension enforcement
// (validated both from metadata AND pure-JS PNG/JPEG/GIF/WebP binary headers),
// required title, tags (max 12), optional team, no MP4/video, `getTeams` tool,
// and per-shot analytics (`fetchPostAnalytics`).
// Zero external npm dependencies; native fetch with injectable fetchImpl,
// SSRF guard, bounded response reads, and strict secret redaction.

const dns = require('node:dns');
const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');

const MAX_RESPONSE_BYTES = 1024 * 1024;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 15000;
const MIN_TIMEOUT_MS = 100;
const MAX_TIMEOUT_MS = 60000;

const DRIBBBLE_API_BASE = 'https://api.dribbble.com/v2';
const DRIBBBLE_MAX_CHARS = 40000;
const DRIBBBLE_MAX_TITLE_CHARS = 255;
const DRIBBBLE_MAX_TAGS = 12;
const ALLOWED_DIMENSIONS = Object.freeze([
  Object.freeze({ width: 400, height: 300 }),
  Object.freeze({ width: 800, height: 600 }),
]);

const VIDEO_EXT_RE = /\.(?:mp4|mov|m4v|webm|avi|mkv)(?:$|[?#])/i;
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;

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

async function readResponseBufferCapped(res, maxBytes = MAX_IMAGE_BYTES) {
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
          const err = new Error('Image payload exceeded 10 MiB limit.');
          err.code = 'response_too_large';
          throw err;
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
    }
    return Buffer.concat(chunks);
  }
  if (res && typeof res.arrayBuffer === 'function') {
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > maxBytes) {
      const err = new Error('Image payload exceeded 10 MiB limit.');
      err.code = 'response_too_large';
      throw err;
    }
    return buf;
  }
  return Buffer.alloc(0);
}

// Pure-JS binary image dimension sniffer (PNG, GIF, JPEG, WebP)
function parseImageDimensions(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;

  // PNG: 8-byte signature + IHDR chunk (width at 16..20, height at 20..24)
  if (buf.length >= 24
    && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47
    && buf[4] === 0x0D && buf[5] === 0x0A && buf[6] === 0x1A && buf[7] === 0x0A) {
    return { format: 'image/png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }

  // GIF: GIF87a / GIF89a (width uint16LE at 6, height uint16LE at 8)
  if (buf.length >= 10
    && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38
    && (buf[4] === 0x37 || buf[4] === 0x39) && buf[5] === 0x61) {
    return { format: 'image/gif', width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  }

  // JPEG: SOI (FF D8) then scan markers for SOF0..SOF3 / SOF5..SOF7 / SOF9..SOF11 / SOF13..SOF15
  if (buf[0] === 0xFF && buf[1] === 0xD8) {
    let offset = 2;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xFF) break;
      const marker = buf[offset + 1];
      offset += 2;
      if (marker === 0xD9 || marker === 0xDA) break;
      if (offset + 2 > buf.length) break;
      const segLen = buf.readUInt16BE(offset);
      if (segLen < 2 || offset + segLen > buf.length) break;
      const isSof = (marker >= 0xC0 && marker <= 0xC3)
        || (marker >= 0xC5 && marker <= 0xC7)
        || (marker >= 0xC9 && marker <= 0xCB)
        || (marker >= 0xCD && marker <= 0xCF);
      if (isSof && segLen >= 7) {
        return {
          format: 'image/jpeg',
          height: buf.readUInt16BE(offset + 3),
          width: buf.readUInt16BE(offset + 5),
        };
      }
      offset += segLen;
    }
  }

  // WebP: RIFF....WEBP
  if (buf.length >= 30
    && buf.toString('ascii', 0, 4) === 'RIFF'
    && buf.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X' && buf.length >= 30) {
      const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
      return { format: 'image/webp', width, height };
    }
    if (chunk === 'VP8 ' && buf.length >= 30) {
      const width = buf.readUInt16LE(26) & 0x3FFF;
      const height = buf.readUInt16LE(28) & 0x3FFF;
      return { format: 'image/webp', width, height };
    }
    if (chunk === 'VP8L' && buf.length >= 25) {
      const bits = buf.readUInt32LE(21);
      const width = (bits & 0x3FFF) + 1;
      const height = ((bits >>> 14) & 0x3FFF) + 1;
      return { format: 'image/webp', width, height };
    }
  }

  return null;
}

function isAllowedDribbbleDimensions(width, height) {
  return ALLOWED_DIMENSIONS.some((d) => d.width === width && d.height === height);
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
  const accessToken = [src.accessToken, src.token, creds.accessToken, creds.token]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const refreshToken = [src.refreshToken, creds.refreshToken]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const clientSecret = [src.clientSecret, creds.clientSecret]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  return {
    accessToken,
    refreshToken,
    clientSecret,
    fetchImpl: typeof src.fetchImpl === 'function' ? src.fetchImpl : globalThis.fetch,
    lookupImpl: typeof src.lookupImpl === 'function' ? src.lookupImpl : null,
    timeoutMs: clampTimeout(src.timeoutMs),
    onBeforeSend: typeof src.onBeforeSend === 'function' ? src.onBeforeSend : null,
    secrets: [accessToken, refreshToken, clientSecret].filter(Boolean),
  };
}

function extractDeclaredDimensions(post, meta) {
  if (Buffer.isBuffer(post.mediaBuffer) || post.mediaBuffer instanceof Uint8Array) {
    const parsed = parseImageDimensions(Buffer.from(post.mediaBuffer));
    if (parsed) return { width: parsed.width, height: parsed.height, format: parsed.format, source: 'buffer' };
  }
  const cand = post.mediaDimensions || post.mediaMeta || null;
  const w = cand?.width ?? post.mediaWidth ?? post.width ?? meta.image_width ?? meta.width;
  const h = cand?.height ?? post.mediaHeight ?? post.height ?? meta.image_height ?? meta.height;
  if (w !== undefined || h !== undefined) {
    return {
      width: Number(w),
      height: Number(h),
      format: null,
      source: 'metadata',
    };
  }
  return null;
}

async function dribbbleFetch(auth, url, { method = 'GET', body, headers = {}, isFormData = false, rawBinary = false, sendAuth = true } = {}) {
  const checked = validatePublicHttpsUrl(url, { label: 'Dribbble URL', maxLength: 2048 });
  if (!checked.ok) return { ok: false, code: 'ssrf_blocked', detail: checked.error };
  const effectiveLookup = auth.lookupImpl
    || (auth.fetchImpl === globalThis.fetch ? (host, opts) => dns.promises.lookup(host, opts) : null);
  if (effectiveLookup) {
    const dnsCheck = await verifyPublicDnsHost(checked.url, effectiveLookup);
    if (!dnsCheck.ok) {
      return { ok: false, code: 'ssrf_blocked', detail: `Outbound request blocked by SSRF guard: ${dnsCheck.error}` };
    }
  }
  if (auth.onBeforeSend && method !== 'GET') {
    await auth.onBeforeSend({ url: checked.url, method });
  }
  try {
    const reqHeaders = { ...headers };
    if (sendAuth) reqHeaders.Authorization = `Bearer ${auth.accessToken}`;
    if (!rawBinary && !isFormData) reqHeaders.Accept = 'application/json';
    const init = {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(auth.timeoutMs),
      headers: reqHeaders,
    };
    if (body !== undefined) {
      if (isFormData) {
        init.body = body;
      } else {
        init.headers['Content-Type'] = 'application/json';
        init.body = JSON.stringify(body);
      }
    }
    const res = await auth.fetchImpl(checked.url, init);
    if (rawBinary) {
      if (!res || !res.ok) {
        return { ok: false, code: 'media_fetch_error', detail: `Failed to download Dribbble shot image (HTTP ${res ? res.status : 0}).` };
      }
      const buffer = await readResponseBufferCapped(res, MAX_IMAGE_BYTES);
      const contentType = res.headers && typeof res.headers.get === 'function' ? (res.headers.get('content-type') || '') : '';
      return { ok: true, status: Number(res.status) || 200, buffer, contentType };
    }
    const rawText = await readResponseTextCapped(res, MAX_RESPONSE_BYTES);
    const safeText = redactSecrets(rawText, auth.secrets);
    const data = parseJsonSafe(rawText);
    if (!res || !res.ok) {
      const msg = data?.message
        || (Array.isArray(data?.errors) && data.errors.map((e) => e.message || e.attribute).join('; '))
        || safeText.slice(0, 240)
        || `HTTP ${res ? res.status : 0}`;
      return {
        ok: false,
        code: classifyHttpStatus(Number(res && res.status) || 0),
        status: Number(res && res.status) || 0,
        detail: `Dribbble API error (${res ? res.status : 0}): ${redactSecrets(msg, auth.secrets)}`,
      };
    }
    return { ok: true, status: Number(res.status) || 200, data, rawText: safeText };
  } catch (err) {
    if (err && err.code === 'response_too_large') {
      return { ok: false, code: 'invalid_response', detail: 'Dribbble response exceeded size limit.' };
    }
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMsg = redactSecrets((err && err.message) || 'Network error', auth.secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      detail: timedOut ? `Dribbble request timed out after ${auth.timeoutMs}ms.` : `Dribbble request failed: ${safeMsg.slice(0, 240)}`,
    };
  }
}

function validatePost(post) {
  const errors = [];
  const warnings = [];
  if (!post || typeof post !== 'object' || Array.isArray(post)) {
    return { ok: false, errors: ['Post object is required.'], error: 'Post object is required.' };
  }

  const meta = resolvePostMeta(post);
  const title = typeof (meta.title ?? post.title) === 'string' ? String(meta.title ?? post.title).trim() : '';
  if (!title || CONTROL_CHARS_RE.test(title)) {
    errors.push('Dribbble shot title is required.');
  } else if (countGraphemes(title) > DRIBBBLE_MAX_TITLE_CHARS) {
    errors.push(`Dribbble shot title exceeds ${DRIBBBLE_MAX_TITLE_CHARS} characters.`);
  }

  const description = typeof post.text === 'string' ? post.text : '';
  if (countGraphemes(description) > DRIBBBLE_MAX_CHARS) {
    errors.push(`Dribbble shot description exceeds ${DRIBBBLE_MAX_CHARS} characters (${countGraphemes(description)}).`);
  }

  // Media: strictly 1 image, no MP4/video
  const mediaUrls = [];
  if (Array.isArray(post.mediaUrls)) {
    for (const u of post.mediaUrls) if (typeof u === 'string' && u.trim()) mediaUrls.push(u.trim());
  }
  const single = typeof post.mediaUrl === 'string' && post.mediaUrl.trim()
    ? post.mediaUrl.trim()
    : (typeof post.media === 'string' && post.media.trim() ? post.media.trim() : '');
  if (single && !mediaUrls.includes(single)) mediaUrls.push(single);

  const hasBuffer = Buffer.isBuffer(post.mediaBuffer) || post.mediaBuffer instanceof Uint8Array;
  if (!hasBuffer && mediaUrls.length === 0) {
    errors.push('Dribbble shot requires exactly 1 image (400×300 or 800×600 px).');
  } else if (mediaUrls.length > 1) {
    errors.push('Dribbble shot accepts exactly 1 image (multiple images are not supported).');
  }

  let imageUrl = '';
  if (mediaUrls.length === 1) {
    const mime = String(post.mediaType || post.mediaMime || '').toLowerCase();
    if (mime.startsWith('video/') || VIDEO_EXT_RE.test(mediaUrls[0])) {
      errors.push('Dribbble shots do not accept MP4/video files; provide a PNG, JPEG, GIF, or WebP image (400×300 or 800×600 px).');
    } else {
      const mCheck = validatePublicHttpsUrl(mediaUrls[0], { label: 'Dribbble image URL' });
      if (!mCheck.ok) errors.push(mCheck.error);
      else imageUrl = mCheck.url;
    }
  }

  // Strict 400x300 or 800x600 dimension check
  const dims = extractDeclaredDimensions(post, meta);
  if (dims) {
    if (!Number.isInteger(dims.width) || !Number.isInteger(dims.height) || !isAllowedDribbbleDimensions(dims.width, dims.height)) {
      errors.push(`Dribbble shots must be strictly 400×300 or 800×600 px (got ${dims.width}×${dims.height}).`);
    }
  } else if (hasBuffer) {
    errors.push('Dribbble image buffer is not a recognized PNG, JPEG, GIF, or WebP image (must be 400×300 or 800×600 px).');
  } else {
    warnings.push('Image dimensions were not supplied in metadata; 400×300 or 800×600 px will be verified strictly from image bytes before upload.');
  }

  // Tags (max 12)
  const tags = [];
  if (meta.tags !== undefined && meta.tags !== null && meta.tags !== '') {
    const rawTags = typeof meta.tags === 'string'
      ? meta.tags.split(',').map((t) => t.trim()).filter(Boolean)
      : (Array.isArray(meta.tags) ? meta.tags : null);
    if (!rawTags) {
      errors.push('platform_meta.tags must be an array of strings.');
    } else if (rawTags.length > DRIBBBLE_MAX_TAGS) {
      errors.push(`Dribbble supports at most ${DRIBBBLE_MAX_TAGS} tags.`);
    } else {
      for (const t of rawTags) {
        if (typeof t !== 'string' || !t.trim() || CONTROL_CHARS_RE.test(t) || countGraphemes(t.trim()) > 32) {
          errors.push('Dribbble tags must be non-empty strings up to 32 characters.');
          break;
        }
        tags.push(t.trim().replace(/^#+/, ''));
      }
    }
  }

  // Optional team ID
  const rawTeam = meta.team_id !== undefined ? meta.team_id : meta.team;
  let teamId = '';
  if (rawTeam !== undefined && rawTeam !== null && rawTeam !== '') {
    const tStr = String(rawTeam).trim();
    if (/^\d{1,20}$/.test(tStr) || /^[A-Za-z0-9_-]{1,64}$/.test(tStr)) {
      teamId = tStr;
    } else {
      const tUrl = validatePublicHttpsUrl(tStr, { label: 'platform_meta.team' });
      if (!tUrl.ok) errors.push('platform_meta.team must be a Dribbble team ID, slug, or https://dribbble.com/<team> URL.');
      else teamId = tUrl.url;
    }
  }

  if (errors.length) {
    return { ok: false, errors, error: errors[0], warnings };
  }

  return {
    ok: true,
    errors: [],
    warnings,
    normalized: {
      title,
      description,
      imageUrl,
      dimensions: dims,
      tags,
      teamId,
      lowProfile: Boolean(meta.low_profile),
      reboundSourceId: meta.rebound_source_id ? String(meta.rebound_source_id).trim() : '',
    },
  };
}

async function publish(ctx, post) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, state: 'failed', platform: 'dribbble', code: 'auth_error', detail: 'Dribbble OAuth2 accessToken is required.' };
  }

  const check = validatePost(post);
  if (!check.ok) {
    return { ok: false, state: 'failed', platform: 'dribbble', code: 'invalid_post', detail: check.error, errors: check.errors };
  }

  const norm = check.normalized;
  let imageBuf = null;
  let imageMime = 'image/png';
  let verifiedDims = norm.dimensions;

  if (Buffer.isBuffer(post.mediaBuffer) || post.mediaBuffer instanceof Uint8Array) {
    imageBuf = Buffer.from(post.mediaBuffer);
    const parsed = parseImageDimensions(imageBuf);
    if (!parsed || !isAllowedDribbbleDimensions(parsed.width, parsed.height)) {
      return {
        ok: false,
        state: 'failed',
        platform: 'dribbble',
        code: 'invalid_media_dimensions',
        detail: `Dribbble shot image must be strictly 400×300 or 800×600 px${parsed ? ` (got ${parsed.width}×${parsed.height})` : ''}.`,
      };
    }
    imageMime = parsed.format;
    verifiedDims = { width: parsed.width, height: parsed.height };
  } else if (norm.imageUrl) {
    const dl = await dribbbleFetch(auth, norm.imageUrl, { method: 'GET', rawBinary: true, sendAuth: false });
    if (!dl.ok) {
      return { ok: false, state: 'failed', platform: 'dribbble', code: dl.code, detail: dl.detail };
    }
    imageBuf = dl.buffer;
    const parsed = parseImageDimensions(imageBuf);
    if (!parsed) {
      return {
        ok: false,
        state: 'failed',
        platform: 'dribbble',
        code: 'invalid_media_dimensions',
        detail: 'Dribbble shot media must be a valid PNG, JPEG, GIF, or WebP image (400×300 or 800×600 px).',
      };
    }
    if (!isAllowedDribbbleDimensions(parsed.width, parsed.height)) {
      return {
        ok: false,
        state: 'failed',
        platform: 'dribbble',
        code: 'invalid_media_dimensions',
        detail: `Dribbble shots must be strictly 400×300 or 800×600 px (got ${parsed.width}×${parsed.height}).`,
      };
    }
    imageMime = parsed.format;
    verifiedDims = { width: parsed.width, height: parsed.height };
  }

  const ext = imageMime === 'image/jpeg' ? 'jpg' : (imageMime === 'image/gif' ? 'gif' : (imageMime === 'image/webp' ? 'webp' : 'png'));
  const form = new FormData();
  form.append('title', norm.title);
  form.append('image', new Blob([imageBuf], { type: imageMime }), `shot.${ext}`);
  if (norm.description) form.append('description', norm.description);
  if (norm.tags.length > 0) {
    for (const tag of norm.tags) form.append('tags[]', tag);
  }
  if (norm.teamId) form.append('team_id', norm.teamId);
  if (norm.lowProfile) form.append('low_profile', 'true');
  if (norm.reboundSourceId) form.append('rebound_source_id', norm.reboundSourceId);

  const res = await dribbbleFetch(auth, `${DRIBBBLE_API_BASE}/shots`, {
    method: 'POST',
    body: form,
    isFormData: true,
  });
  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'dribbble', code: res.code, detail: res.detail };
  }

  const shotId = String(res.data?.id || '').trim();
  if (!shotId) {
    return { ok: false, state: 'failed', platform: 'dribbble', code: 'invalid_response', detail: 'Dribbble API did not return a shot ID.' };
  }
  const postUrl = typeof res.data?.html_url === 'string' && res.data.html_url
    ? res.data.html_url
    : `https://dribbble.com/shots/${encodeURIComponent(shotId)}`;

  return {
    ok: true,
    state: 'published',
    platform: 'dribbble',
    provider: 'oauth2:dribbble',
    provider_post_id: shotId,
    provider_post_url: postUrl,
    detail: `Published Dribbble shot (${verifiedDims.width}×${verifiedDims.height}) | provider_post_id: ${shotId}`,
    receipt: {
      shot_id: shotId,
      title: norm.title,
      dimensions: verifiedDims,
      tags: norm.tags,
      team_id: norm.teamId || null,
    },
  };
}

async function getTeams(ctx) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'dribbble', code: 'auth_error', detail: 'Dribbble OAuth2 accessToken is required.' };
  }
  const res = await dribbbleFetch(auth, `${DRIBBBLE_API_BASE}/user`, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'dribbble', code: res.code, detail: res.detail };

  const rawTeams = Array.isArray(res.data?.teams) ? res.data.teams : [];
  const teams = rawTeams.map((t) => ({
    id: String(t.id || ''),
    name: String(t.name || t.login || ''),
    login: String(t.login || ''),
    url: typeof t.html_url === 'string' ? t.html_url : null,
    avatarUrl: typeof t.avatar_url === 'string' ? t.avatar_url : null,
  }));
  return { ok: true, platform: 'dribbble', teams };
}

function numOrNull(v) {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

async function fetchPostAnalytics(ctx, releaseId) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'dribbble', code: 'auth_error', detail: 'Dribbble OAuth2 accessToken is required.' };
  }
  const cleanId = String(releaseId || '').trim();
  if (!/^\d{1,20}$/.test(cleanId)) {
    return { ok: false, platform: 'dribbble', code: 'invalid_post', detail: 'Valid numeric Dribbble shot ID is required.' };
  }
  const res = await dribbbleFetch(auth, `${DRIBBBLE_API_BASE}/shots/${encodeURIComponent(cleanId)}`, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'dribbble', code: res.code, detail: res.detail };

  const shot = res.data || {};
  const views = numOrNull(shot.views_count);
  const likes = numOrNull(shot.likes_count);
  const comments = numOrNull(shot.comments_count);
  const buckets = numOrNull(shot.buckets_count);
  const rebounds = numOrNull(shot.rebounds_count);
  const engagements = [likes, comments, buckets, rebounds].filter((n) => n !== null).reduce((a, b) => a + b, 0);
  const hasEng = [likes, comments, buckets, rebounds].some((n) => n !== null);
  const engagementRate = views !== null && views > 0 && hasEng
    ? Number(((engagements / views) * 100).toFixed(2))
    : null;

  return {
    ok: true,
    platform: 'dribbble',
    releaseId: cleanId,
    metrics: {
      impressions: views,
      views,
      likes,
      comments,
      bookmarks: buckets,
      shares: rebounds,
      clicks: null,
      engagementRate,
    },
  };
}

async function triggerTool(ctx, method) {
  switch (method) {
    case 'getTeams':
    case 'fetchTeams':
      return getTeams(ctx);
    default:
      return { ok: false, platform: 'dribbble', code: 'unsupported_tool', detail: `Unsupported Dribbble tool "${method}".` };
  }
}

const dribbbleAdapter = Object.freeze({
  id: 'dribbble',
  name: 'Dribbble',
  label: 'Dribbble',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'standard',
  maxChars: DRIBBBLE_MAX_CHARS,
  limits: Object.freeze({
    maxChars: DRIBBBLE_MAX_CHARS,
    maxTitleChars: DRIBBBLE_MAX_TITLE_CHARS,
    maxTags: DRIBBBLE_MAX_TAGS,
    requiredMediaCount: 1,
    allowedDimensions: ALLOWED_DIMENSIONS,
    supportsVideo: false,
  }),
  requiredScopes: Object.freeze(['public', 'upload']),
  oauthConfig: Object.freeze({
    authorizeUrl: 'https://dribbble.com/oauth/authorize',
    tokenUrl: 'https://dribbble.com/oauth/token',
    pkce: false,
  }),
  platformMetaSchema: Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: ['title'],
    properties: {
      title: { type: 'string', minLength: 1, maxLength: DRIBBBLE_MAX_TITLE_CHARS, title: 'Shot Title (required)' },
      tags: { type: 'array', items: { type: 'string', maxLength: 32 }, maxItems: DRIBBBLE_MAX_TAGS, title: 'Tags (max 12)' },
      team: { type: 'string', maxLength: 256, title: 'Dribbble Team ID or URL' },
      low_profile: { type: 'boolean', title: 'Low Profile Shot' },
      rebound_source_id: { type: 'string', maxLength: 20, title: 'Rebound Source Shot ID' },
      image_width: { type: 'integer', enum: [400, 800], title: 'Image Width (400 or 800 px)' },
      image_height: { type: 'integer', enum: [300, 600], title: 'Image Height (300 or 600 px)' },
    },
  }),
  parseImageDimensions,
  isAllowedDribbbleDimensions,
  validatePost,
  publish,
  getTeams,
  triggerTool,
  fetchPostAnalytics,
});

module.exports = dribbbleAdapter;
