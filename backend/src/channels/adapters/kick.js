'use strict';

// OmniSocial Channel Adapter: Kick OAuth2 PKCE (PZ-023)
// Live-stream chat messages (500-char cap via Kick Public API v1 `/public/v1/chat`)
// and sequential text-only follow-up messages (`publishThreadItem`, `postComment`),
// plus `getChannels` tool helper.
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

const KICK_API_BASE = 'https://api.kick.com/public/v1';
const KICK_MAX_CHARS = 500;
const KICK_SEND_TYPES = Object.freeze(['user', 'bot']);

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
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

function parsePositiveInt(val) {
  const n = typeof val === 'number'
    ? val
    : (typeof val === 'string' && /^\d+$/.test(val.trim()) ? Number(val.trim()) : NaN);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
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
  const broadcasterUserId = parsePositiveInt(
    src.broadcasterUserId ?? src.broadcaster_user_id ?? src.accountId ?? src.externalId
    ?? creds.broadcasterUserId ?? creds.broadcaster_user_id ?? creds.accountId
  );
  const channelSlug = [src.slug, src.channelSlug, src.username, creds.slug, creds.username]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  return {
    accessToken,
    refreshToken,
    clientSecret,
    broadcasterUserId,
    channelSlug,
    fetchImpl: typeof src.fetchImpl === 'function' ? src.fetchImpl : globalThis.fetch,
    lookupImpl: typeof src.lookupImpl === 'function' ? src.lookupImpl : null,
    timeoutMs: clampTimeout(src.timeoutMs),
    onBeforeSend: typeof src.onBeforeSend === 'function' ? src.onBeforeSend : null,
    secrets: [accessToken, refreshToken, clientSecret].filter(Boolean),
  };
}

function parseThreadItemsList(raw) {
  if (!raw) return [];
  let list = raw;
  if (typeof raw === 'string') list = parseJsonSafe(raw);
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    if (typeof item === 'string' && VISIBLE_CHAR_RE.test(item)) {
      out.push({ text: item, media: '' });
    } else if (item && typeof item === 'object' && typeof item.text === 'string' && VISIBLE_CHAR_RE.test(item.text)) {
      out.push({
        text: item.text,
        media: typeof item.media === 'string' ? item.media.trim() : '',
      });
    }
  }
  return out;
}

async function kickFetchJson(auth, url, { method = 'GET', body } = {}) {
  const checked = validatePublicHttpsUrl(url, { label: 'Kick API URL', maxLength: 2048 });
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
        || (typeof data?.error === 'string' && data.error)
        || data?.error?.message
        || safeText.slice(0, 240)
        || `HTTP ${res ? res.status : 0}`;
      return {
        ok: false,
        code: classifyHttpStatus(Number(res && res.status) || 0),
        status: Number(res && res.status) || 0,
        detail: `Kick API error (${res ? res.status : 0}): ${redactSecrets(msg, auth.secrets)}`,
      };
    }
    return { ok: true, status: Number(res.status) || 200, data, rawText: safeText };
  } catch (err) {
    if (err && err.code === 'response_too_large') {
      return { ok: false, code: 'invalid_response', detail: 'Kick API response exceeded 1 MiB limit.' };
    }
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMsg = redactSecrets((err && err.message) || 'Network error', auth.secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      detail: timedOut ? `Kick request timed out after ${auth.timeoutMs}ms.` : `Kick request failed: ${safeMsg.slice(0, 240)}`,
    };
  }
}

function validatePost(post) {
  const errors = [];
  if (!post || typeof post !== 'object' || Array.isArray(post)) {
    return { ok: false, errors: ['Post object is required.'], error: 'Post object is required.' };
  }

  const meta = resolvePostMeta(post);
  const text = typeof post.text === 'string' ? post.text : '';
  if (!VISIBLE_CHAR_RE.test(text)) {
    errors.push('Kick live-stream chat message cannot be empty.');
  } else {
    const len = countGraphemes(text);
    if (len > KICK_MAX_CHARS) {
      errors.push(`Kick chat message exceeds ${KICK_MAX_CHARS} characters (${len}).`);
    }
  }

  const hasMedia = Boolean(
    (typeof post.media === 'string' && post.media.trim())
    || (typeof post.mediaUrl === 'string' && post.mediaUrl.trim())
    || (Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0)
  );
  if (hasMedia) {
    errors.push('Kick chat messages are text-only (media attachments are not supported).');
  }

  const sendType = meta.type !== undefined && meta.type !== null && meta.type !== ''
    ? String(meta.type).trim().toLowerCase()
    : 'user';
  if (!KICK_SEND_TYPES.includes(sendType)) {
    errors.push(`platform_meta.type must be one of: ${KICK_SEND_TYPES.join(', ')}.`);
  }

  let broadcasterOverride = null;
  const rawBid = meta.broadcaster_user_id !== undefined ? meta.broadcaster_user_id : meta.broadcasterUserId;
  if (rawBid !== undefined && rawBid !== null && rawBid !== '') {
    broadcasterOverride = parsePositiveInt(rawBid);
    if (broadcasterOverride === null) {
      errors.push('platform_meta.broadcaster_user_id must be a positive integer.');
    }
  }

  const replyToId = typeof meta.reply_to_message_id === 'string' ? meta.reply_to_message_id.trim() : '';
  if (replyToId && (CONTROL_CHARS_RE.test(replyToId) || replyToId.length > 128)) {
    errors.push('platform_meta.reply_to_message_id is invalid.');
  }

  const threadItems = parseThreadItemsList(post.thread_items);
  for (let i = 0; i < threadItems.length; i++) {
    if (threadItems[i].media) {
      errors.push(`Kick follow-up #${i + 1} must be text-only (no media attachments).`);
    }
    const len = countGraphemes(threadItems[i].text);
    if (len > KICK_MAX_CHARS) {
      errors.push(`Kick follow-up #${i + 1} exceeds ${KICK_MAX_CHARS} characters (${len}).`);
    }
  }

  if (errors.length) {
    return { ok: false, errors, error: errors[0] };
  }

  return {
    ok: true,
    errors: [],
    normalized: {
      text,
      sendType,
      broadcasterUserId: broadcasterOverride,
      replyToId,
      threadItems,
    },
  };
}

async function publishThreadItem(ctx, parentId, item) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, state: 'failed', platform: 'kick', code: 'auth_error', detail: 'Kick OAuth2 accessToken is required.' };
  }
  if (!auth.broadcasterUserId) {
    return { ok: false, state: 'failed', platform: 'kick', code: 'invalid_config', detail: 'Positive integer Kick broadcasterUserId is required.' };
  }

  const normItem = typeof item === 'string' ? { text: item } : (item || {});
  if (normItem.media) {
    return { ok: false, state: 'failed', platform: 'kick', code: 'invalid_post', detail: 'Kick follow-up messages are text-only.' };
  }
  const text = typeof normItem.text === 'string' ? normItem.text : '';
  if (!VISIBLE_CHAR_RE.test(text)) {
    return { ok: false, state: 'failed', platform: 'kick', code: 'caption_empty', detail: 'Kick follow-up text cannot be empty.' };
  }
  if (countGraphemes(text) > KICK_MAX_CHARS) {
    return { ok: false, state: 'failed', platform: 'kick', code: 'caption_too_long', detail: `Kick follow-up exceeds ${KICK_MAX_CHARS} characters.` };
  }

  const cleanParent = typeof parentId === 'string' ? parentId.trim() : '';
  const body = {
    broadcaster_user_id: auth.broadcasterUserId,
    content: text,
    type: 'user',
    ...(cleanParent ? { reply_to_message_id: cleanParent } : {}),
  };

  const res = await kickFetchJson(auth, `${KICK_API_BASE}/chat`, { method: 'POST', body });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'kick', code: res.code, detail: res.detail };

  if (res.data?.data?.is_sent === false) {
    return { ok: false, state: 'failed', platform: 'kick', code: 'upstream_error', detail: 'Kick rejected follow-up chat message (is_sent: false).' };
  }
  const msgId = String(res.data?.data?.message_id || '').trim();
  if (!msgId) {
    return { ok: false, state: 'failed', platform: 'kick', code: 'invalid_response', detail: 'Kick API did not return a follow-up message_id.' };
  }
  const postUrl = auth.channelSlug ? `https://kick.com/${encodeURIComponent(auth.channelSlug)}` : '';
  return {
    ok: true,
    state: 'published',
    platform: 'kick',
    provider: 'oauth2:kick',
    provider_post_id: msgId,
    provider_post_url: postUrl,
    detail: `Sent Kick chat follow-up | provider_post_id: ${msgId}`,
    receipt: { message_id: msgId, broadcaster_user_id: auth.broadcasterUserId, reply_to_message_id: cleanParent || null },
  };
}

async function postComment(ctx, postId, text) {
  return publishThreadItem(ctx, postId, { text });
}

async function publish(ctx, post) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, state: 'failed', platform: 'kick', code: 'auth_error', detail: 'Kick OAuth2 accessToken is required.' };
  }

  const check = validatePost(post);
  if (!check.ok) {
    return { ok: false, state: 'failed', platform: 'kick', code: 'invalid_post', detail: check.error, errors: check.errors };
  }

  const norm = check.normalized;
  const broadcasterUserId = norm.broadcasterUserId || auth.broadcasterUserId;
  if (!broadcasterUserId) {
    return { ok: false, state: 'failed', platform: 'kick', code: 'invalid_config', detail: 'Positive integer Kick broadcasterUserId is required.' };
  }

  const body = {
    broadcaster_user_id: broadcasterUserId,
    content: norm.text,
    type: norm.sendType,
    ...(norm.replyToId ? { reply_to_message_id: norm.replyToId } : {}),
  };

  const res = await kickFetchJson(auth, `${KICK_API_BASE}/chat`, { method: 'POST', body });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'kick', code: res.code, detail: res.detail };

  if (res.data?.data?.is_sent === false) {
    return { ok: false, state: 'failed', platform: 'kick', code: 'upstream_error', detail: 'Kick chat rejected the message (is_sent: false).' };
  }
  const msgId = String(res.data?.data?.message_id || '').trim();
  if (!msgId) {
    return { ok: false, state: 'failed', platform: 'kick', code: 'invalid_response', detail: 'Kick API did not return a message_id.' };
  }

  const delayMins = Number(post.thread_delay_minutes || 0);
  const followUpIds = [];
  if (delayMins <= 0 && norm.threadItems.length > 0) {
    const followCtx = { ...ctx, broadcasterUserId };
    let prevId = msgId;
    for (const item of norm.threadItems) {
      const r = await publishThreadItem(followCtx, prevId, item);
      if (r.ok) {
        followUpIds.push(r.provider_post_id);
        prevId = r.provider_post_id;
      } else {
        break;
      }
    }
  }

  const postUrl = auth.channelSlug ? `https://kick.com/${encodeURIComponent(auth.channelSlug)}` : '';
  return {
    ok: true,
    state: 'published',
    platform: 'kick',
    provider: 'oauth2:kick',
    provider_post_id: msgId,
    provider_post_url: postUrl,
    detail: `Sent Kick chat message${followUpIds.length ? ` + ${followUpIds.length} follow-up(s)` : ''} | provider_post_id: ${msgId}`,
    receipt: {
      message_id: msgId,
      broadcaster_user_id: broadcasterUserId,
      type: norm.sendType,
      follow_up_ids: followUpIds,
    },
  };
}

async function getChannels(ctx) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'kick', code: 'auth_error', detail: 'Kick OAuth2 accessToken is required.' };
  }
  const res = await kickFetchJson(auth, `${KICK_API_BASE}/channels`, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'kick', code: res.code, detail: res.detail };
  const list = Array.isArray(res.data?.data) ? res.data.data : [];
  return {
    ok: true,
    platform: 'kick',
    channels: list.map((c) => ({
      broadcasterUserId: Number(c.broadcaster_user_id) || null,
      slug: String(c.slug || ''),
      streamTitle: typeof c.stream_title === 'string' ? c.stream_title : '',
      url: c.slug ? `https://kick.com/${encodeURIComponent(c.slug)}` : null,
    })),
  };
}

async function triggerTool(ctx, method) {
  switch (method) {
    case 'getChannels':
    case 'getChannel':
      return getChannels(ctx);
    default:
      return { ok: false, platform: 'kick', code: 'unsupported_tool', detail: `Unsupported Kick tool "${method}".` };
  }
}

const kickAdapter = Object.freeze({
  id: 'kick',
  name: 'Kick',
  label: 'Kick',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'plain',
  maxChars: KICK_MAX_CHARS,
  limits: Object.freeze({
    maxChars: KICK_MAX_CHARS,
    supportsMedia: false,
    supportsThreads: true,
  }),
  requiredScopes: Object.freeze(['chat:write', 'user:read', 'channel:read']),
  oauthConfig: Object.freeze({
    authorizeUrl: 'https://id.kick.com/oauth/authorize',
    tokenUrl: 'https://id.kick.com/oauth/token',
    revokeUrl: 'https://id.kick.com/oauth/revoke',
    pkce: true,
    codeChallengeMethod: 'S256',
  }),
  platformMetaSchema: Object.freeze({
    type: 'object',
    additionalProperties: false,
    properties: {
      broadcaster_user_id: { type: 'integer', minimum: 1, title: 'Broadcaster User ID' },
      type: { type: 'string', enum: [...KICK_SEND_TYPES], title: 'Sender Type (user or bot)' },
      reply_to_message_id: { type: 'string', maxLength: 128, title: 'Reply-To Message ID' },
    },
  }),
  validatePost,
  publish,
  publishThreadItem,
  postComment,
  getChannels,
  triggerTool,
});

module.exports = kickAdapter;
