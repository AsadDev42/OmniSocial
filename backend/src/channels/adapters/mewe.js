'use strict';

// OmniSocial Channel Adapter: MeWe OAuth2 (PZ-027)
// Supports `timeline` vs `group` target picker (`getGroups` tool), up to
// 63,206 chars, and text + photo publishing (no video, no threads).
// Zero external npm dependencies; native fetch with injectable fetchImpl,
// SSRF guard, bounded response reads, and strict secret redaction.

const dns = require('node:dns');
const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');

const MAX_RESPONSE_BYTES = 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 15000;
const MIN_TIMEOUT_MS = 100;
const MAX_TIMEOUT_MS = 60000;

const MEWE_API_BASE = 'https://api.mewe.com/v2';
const MEWE_MAX_CHARS = 63206;
const MEWE_MAX_PHOTOS = 1;
const MEWE_POST_TYPES = Object.freeze(['timeline', 'group']);
const MEWE_VISIBILITIES = Object.freeze(['public', 'contacts', 'close_friends']);

const GROUP_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const VIDEO_EXT_RE = /\.(?:mp4|mov|m4v|webm|avi|mkv)(?:$|[?#])/i;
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
  const accessToken = [src.accessToken, src.token, creds.accessToken, creds.token]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const refreshToken = [src.refreshToken, creds.refreshToken]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const clientSecret = [src.clientSecret, creds.clientSecret]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const defaultGroup = [src.groupId, src.group, creds.groupId, creds.group]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  return {
    accessToken,
    refreshToken,
    clientSecret,
    defaultGroup,
    fetchImpl: typeof src.fetchImpl === 'function' ? src.fetchImpl : globalThis.fetch,
    lookupImpl: typeof src.lookupImpl === 'function' ? src.lookupImpl : null,
    timeoutMs: clampTimeout(src.timeoutMs),
    onBeforeSend: typeof src.onBeforeSend === 'function' ? src.onBeforeSend : null,
    secrets: [accessToken, refreshToken, clientSecret].filter(Boolean),
  };
}

async function meweFetchJson(auth, url, { method = 'GET', body } = {}) {
  const checked = validatePublicHttpsUrl(url, { label: 'MeWe API URL', maxLength: 2048 });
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
    const init = {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(auth.timeoutMs),
      headers: {
        Authorization: `Bearer ${auth.accessToken}`,
        Accept: 'application/json',
      },
    };
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    const res = await auth.fetchImpl(checked.url, init);
    const rawText = await readResponseTextCapped(res, MAX_RESPONSE_BYTES);
    const safeText = redactSecrets(rawText, auth.secrets);
    const data = parseJsonSafe(rawText);
    if (!res || !res.ok) {
      const msg = data?.message
        || data?.error_description
        || (typeof data?.error === 'string' && data.error)
        || data?.error?.message
        || safeText.slice(0, 240)
        || `HTTP ${res ? res.status : 0}`;
      return {
        ok: false,
        code: classifyHttpStatus(Number(res && res.status) || 0),
        status: Number(res && res.status) || 0,
        detail: `MeWe API error (${res ? res.status : 0}): ${redactSecrets(msg, auth.secrets)}`,
      };
    }
    return { ok: true, status: Number(res.status) || 200, data, rawText: safeText };
  } catch (err) {
    if (err && err.code === 'response_too_large') {
      return { ok: false, code: 'invalid_response', detail: 'MeWe API response exceeded 1 MiB limit.' };
    }
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMsg = redactSecrets((err && err.message) || 'Network error', auth.secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      detail: timedOut ? `MeWe request timed out after ${auth.timeoutMs}ms.` : `MeWe request failed: ${safeMsg.slice(0, 240)}`,
    };
  }
}

function validatePost(post, ctx = {}) {
  const errors = [];
  if (!post || typeof post !== 'object' || Array.isArray(post)) {
    return { ok: false, errors: ['Post object is required.'], error: 'Post object is required.' };
  }

  const meta = resolvePostMeta(post);
  const auth = resolveAuth(ctx);

  const text = typeof post.text === 'string' ? post.text : '';
  const hasText = VISIBLE_CHAR_RE.test(text);
  if (hasText && countGraphemes(text) > MEWE_MAX_CHARS) {
    errors.push(`MeWe post exceeds ${MEWE_MAX_CHARS} characters (${countGraphemes(text)}).`);
  }

  const rawPostType = meta.postType !== undefined ? meta.postType : meta.post_type;
  const postType = rawPostType !== undefined && rawPostType !== null && rawPostType !== ''
    ? String(rawPostType).trim().toLowerCase()
    : 'timeline';
  if (!MEWE_POST_TYPES.includes(postType)) {
    errors.push(`platform_meta.postType must be one of: ${MEWE_POST_TYPES.join(', ')}.`);
  }

  const groupId = typeof (meta.group ?? meta.group_id) === 'string'
    ? String(meta.group ?? meta.group_id).trim()
    : auth.defaultGroup;
  if (postType === 'group') {
    if (!groupId) {
      errors.push('platform_meta.group is required when postType is "group".');
    } else if (!GROUP_ID_RE.test(groupId)) {
      errors.push('platform_meta.group must be a valid MeWe group ID.');
    }
  }

  let visibility = '';
  if (meta.visibility !== undefined && meta.visibility !== null && meta.visibility !== '') {
    const v = String(meta.visibility).trim().toLowerCase();
    if (!MEWE_VISIBILITIES.includes(v)) {
      errors.push(`platform_meta.visibility must be one of: ${MEWE_VISIBILITIES.join(', ')}.`);
    } else {
      visibility = v;
    }
  }

  const mediaUrls = [];
  if (Array.isArray(post.mediaUrls)) {
    for (const u of post.mediaUrls) if (typeof u === 'string' && u.trim()) mediaUrls.push(u.trim());
  }
  const single = typeof post.mediaUrl === 'string' && post.mediaUrl.trim()
    ? post.mediaUrl.trim()
    : (typeof post.media === 'string' && post.media.trim() ? post.media.trim() : '');
  if (single && !mediaUrls.includes(single)) mediaUrls.push(single);

  if (mediaUrls.length > MEWE_MAX_PHOTOS) {
    errors.push(`MeWe supports at most ${MEWE_MAX_PHOTOS} photo per post.`);
  }
  let photoUrl = '';
  if (mediaUrls.length === 1) {
    const mime = String(post.mediaType || post.mediaMime || '').toLowerCase();
    if (mime.startsWith('video/') || VIDEO_EXT_RE.test(mediaUrls[0])) {
      errors.push('MeWe adapter supports text and photo posts only (video attachments are not supported).');
    } else {
      const check = validatePublicHttpsUrl(mediaUrls[0], { label: 'MeWe photo URL' });
      if (!check.ok) errors.push(check.error);
      else photoUrl = check.url;
    }
  }

  if (!hasText && !photoUrl) {
    errors.push('MeWe post requires text or a photo attachment.');
  }

  if (errors.length) {
    return { ok: false, errors, error: errors[0] };
  }

  return {
    ok: true,
    errors: [],
    normalized: {
      text,
      postType,
      groupId: postType === 'group' ? groupId : '',
      photoUrl,
      visibility,
    },
  };
}

async function publish(ctx, post) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, state: 'failed', platform: 'mewe', code: 'auth_error', detail: 'MeWe OAuth2 accessToken is required.' };
  }

  const check = validatePost(post, ctx);
  if (!check.ok) {
    return { ok: false, state: 'failed', platform: 'mewe', code: 'invalid_post', detail: check.error, errors: check.errors };
  }

  const norm = check.normalized;
  const endpoint = norm.postType === 'group'
    ? `${MEWE_API_BASE}/groups/${encodeURIComponent(norm.groupId)}/posts`
    : `${MEWE_API_BASE}/users/me/posts`;

  const body = {
    ...(norm.text ? { text: norm.text } : {}),
    ...(norm.photoUrl ? { media: [{ type: 'photo', url: norm.photoUrl }] } : {}),
    ...(norm.visibility ? { visibility: norm.visibility } : {}),
  };

  const res = await meweFetchJson(auth, endpoint, { method: 'POST', body });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'mewe', code: res.code, detail: res.detail };

  const postId = String(res.data?.id || res.data?.post?.id || '').trim();
  if (!postId) {
    return { ok: false, state: 'failed', platform: 'mewe', code: 'invalid_response', detail: 'MeWe API did not return a post ID.' };
  }

  const postUrl = typeof res.data?.url === 'string' && res.data.url
    ? res.data.url
    : (norm.postType === 'group'
      ? `https://mewe.com/group/${encodeURIComponent(norm.groupId)}/post/${encodeURIComponent(postId)}`
      : `https://mewe.com/post/${encodeURIComponent(postId)}`);

  return {
    ok: true,
    state: 'published',
    platform: 'mewe',
    provider: 'oauth2:mewe',
    provider_post_id: postId,
    provider_post_url: postUrl,
    detail: `Published MeWe ${norm.postType} post | provider_post_id: ${postId}`,
    receipt: {
      post_id: postId,
      post_type: norm.postType,
      group_id: norm.groupId || null,
      has_photo: Boolean(norm.photoUrl),
    },
  };
}

async function getGroups(ctx) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'mewe', code: 'auth_error', detail: 'MeWe OAuth2 accessToken is required.' };
  }
  const res = await meweFetchJson(auth, `${MEWE_API_BASE}/users/me/groups`, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'mewe', code: res.code, detail: res.detail };

  const raw = Array.isArray(res.data?.groups)
    ? res.data.groups
    : (Array.isArray(res.data?.data) ? res.data.data : []);
  const groups = raw.map((g) => ({
    id: String(g.id || ''),
    name: String(g.name || g.title || g.id || ''),
    description: typeof g.description === 'string' ? g.description : '',
    memberCount: typeof g.memberCount === 'number' ? g.memberCount : (typeof g.members_count === 'number' ? g.members_count : null),
    avatarUrl: typeof g.avatarUrl === 'string' ? g.avatarUrl : (typeof g.avatar === 'string' ? g.avatar : null),
  }));
  return { ok: true, platform: 'mewe', groups };
}

async function triggerTool(ctx, method) {
  switch (method) {
    case 'getGroups':
    case 'fetchGroups':
      return getGroups(ctx);
    default:
      return { ok: false, platform: 'mewe', code: 'unsupported_tool', detail: `Unsupported MeWe tool "${method}".` };
  }
}

const meweAdapter = Object.freeze({
  id: 'mewe',
  name: 'MeWe',
  label: 'MeWe',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'plain',
  maxChars: MEWE_MAX_CHARS,
  limits: Object.freeze({
    maxChars: MEWE_MAX_CHARS,
    maxPhotos: MEWE_MAX_PHOTOS,
    supportsVideo: false,
    supportsThreads: false,
  }),
  requiredScopes: Object.freeze(['posts:write', 'groups:read', 'profile:read']),
  oauthConfig: Object.freeze({
    authorizeUrl: 'https://mewe.com/oauth/authorize',
    tokenUrl: 'https://api.mewe.com/v2/oauth/token',
    pkce: false,
  }),
  platformMetaSchema: Object.freeze({
    type: 'object',
    additionalProperties: false,
    properties: {
      postType: { type: 'string', enum: [...MEWE_POST_TYPES], title: 'Destination (timeline or group)' },
      group: { type: 'string', maxLength: 128, title: 'MeWe Group ID (required for group posts)' },
      visibility: { type: 'string', enum: [...MEWE_VISIBILITIES], title: 'Post Visibility' },
    },
  }),
  validatePost,
  publish,
  getGroups,
  triggerTool,
});

module.exports = meweAdapter;
