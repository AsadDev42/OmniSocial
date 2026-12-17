'use strict';

// OmniSocial Channel Adapter: Twitch Helix OAuth2 (PZ-024)
// Supports 500-char live chat messages (`POST /helix/chat/messages`),
// colored chat announcements (`primary|blue|green|orange|purple` via
// `POST /helix/chat/announcements`, handling HTTP 204 No Content), and
// text-only follow-up messages (`publishThreadItem`, `postComment`).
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

const TWITCH_HELIX_BASE = 'https://api.twitch.tv/helix';
const TWITCH_MAX_CHARS = 500;
const TWITCH_MESSAGE_TYPES = Object.freeze(['message', 'announcement']);
const TWITCH_ANNOUNCEMENT_COLORS = Object.freeze([
  'primary',
  'blue',
  'green',
  'orange',
  'purple',
]);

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
  if (!res || Number(res.status) === 204) return '';
  if (res.body && typeof res.body.getReader === 'function') {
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
  if (typeof res.text === 'function') {
    const text = String(await res.text());
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      const err = new Error('Upstream response exceeded 1 MiB limit.');
      err.code = 'response_too_large';
      throw err;
    }
    return text;
  }
  if (typeof res.json === 'function') {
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
  const clientId = [src.clientId, src.client_id, creds.clientId, creds.client_id]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const clientSecret = [src.clientSecret, creds.clientSecret]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const broadcasterId = [
    src.broadcasterId,
    src.broadcaster_id,
    src.accountId,
    src.externalId,
    creds.broadcasterId,
    creds.broadcaster_id,
    creds.accountId,
  ].find((v) => (typeof v === 'string' && v.trim().length > 0) || typeof v === 'number');
  const senderId = [src.senderId, src.sender_id, src.userId, creds.senderId, creds.userId, broadcasterId]
    .find((v) => (typeof v === 'string' && v.trim().length > 0) || typeof v === 'number');
  const login = [src.login, src.username, creds.login, creds.username]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  return {
    accessToken,
    refreshToken,
    clientId,
    clientSecret,
    broadcasterId: broadcasterId !== undefined && broadcasterId !== null ? String(broadcasterId).trim() : '',
    senderId: senderId !== undefined && senderId !== null ? String(senderId).trim() : '',
    login,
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

async function twitchFetchJson(auth, url, { method = 'GET', body } = {}) {
  const checked = validatePublicHttpsUrl(url, { label: 'Twitch Helix API URL', maxLength: 2048 });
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
        'Client-Id': auth.clientId,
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
        detail: `Twitch Helix API error (${res ? res.status : 0}): ${redactSecrets(msg, auth.secrets)}`,
      };
    }
    return { ok: true, status: Number(res.status) || 200, data, rawText: safeText };
  } catch (err) {
    if (err && err.code === 'response_too_large') {
      return { ok: false, code: 'invalid_response', detail: 'Twitch Helix response exceeded 1 MiB limit.' };
    }
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMsg = redactSecrets((err && err.message) || 'Network error', auth.secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      detail: timedOut ? `Twitch request timed out after ${auth.timeoutMs}ms.` : `Twitch request failed: ${safeMsg.slice(0, 240)}`,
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
    errors.push('Twitch chat message cannot be empty.');
  } else {
    const len = countGraphemes(text);
    if (len > TWITCH_MAX_CHARS) {
      errors.push(`Twitch chat message exceeds ${TWITCH_MAX_CHARS} characters (${len}).`);
    }
  }

  const hasMedia = Boolean(
    (typeof post.media === 'string' && post.media.trim())
    || (typeof post.mediaUrl === 'string' && post.mediaUrl.trim())
    || (Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0)
  );
  if (hasMedia) {
    errors.push('Twitch chat messages and announcements are text-only (media attachments are not supported).');
  }

  const rawType = meta.messageType !== undefined ? meta.messageType : meta.message_type;
  const messageType = rawType !== undefined && rawType !== null && rawType !== ''
    ? String(rawType).trim().toLowerCase()
    : 'message';
  if (!TWITCH_MESSAGE_TYPES.includes(messageType)) {
    errors.push(`platform_meta.messageType must be one of: ${TWITCH_MESSAGE_TYPES.join(', ')}.`);
  }

  const rawColor = meta.announcementColor !== undefined
    ? meta.announcementColor
    : (meta.announcement_color !== undefined ? meta.announcement_color : meta.color);
  const announcementColor = rawColor !== undefined && rawColor !== null && rawColor !== ''
    ? String(rawColor).trim().toLowerCase()
    : 'primary';
  if (!TWITCH_ANNOUNCEMENT_COLORS.includes(announcementColor)) {
    errors.push(`platform_meta.announcementColor must be one of: ${TWITCH_ANNOUNCEMENT_COLORS.join(', ')}.`);
  }

  const broadcasterOverride = meta.broadcaster_id !== undefined && meta.broadcaster_id !== null && meta.broadcaster_id !== ''
    ? String(meta.broadcaster_id).trim()
    : '';
  if (broadcasterOverride && !/^\d{1,30}$/.test(broadcasterOverride)) {
    errors.push('platform_meta.broadcaster_id must be a numeric Twitch user ID.');
  }

  const replyParentId = typeof meta.reply_parent_message_id === 'string'
    ? meta.reply_parent_message_id.trim()
    : '';
  if (replyParentId && (CONTROL_CHARS_RE.test(replyParentId) || replyParentId.length > 128)) {
    errors.push('platform_meta.reply_parent_message_id is invalid.');
  }

  const threadItems = parseThreadItemsList(post.thread_items);
  for (let i = 0; i < threadItems.length; i++) {
    if (threadItems[i].media) {
      errors.push(`Twitch follow-up #${i + 1} must be text-only (no media attachments).`);
    }
    const len = countGraphemes(threadItems[i].text);
    if (len > TWITCH_MAX_CHARS) {
      errors.push(`Twitch follow-up #${i + 1} exceeds ${TWITCH_MAX_CHARS} characters (${len}).`);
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
      messageType,
      announcementColor,
      broadcasterId: broadcasterOverride,
      replyParentId,
      threadItems,
    },
  };
}

async function publishThreadItem(ctx, parentId, item) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken || !auth.clientId) {
    return { ok: false, state: 'failed', platform: 'twitch', code: 'auth_error', detail: 'Twitch requires OAuth2 accessToken and Client-Id.' };
  }
  if (!/^\d{1,30}$/.test(auth.broadcasterId) || !/^\d{1,30}$/.test(auth.senderId)) {
    return { ok: false, state: 'failed', platform: 'twitch', code: 'invalid_config', detail: 'Numeric Twitch broadcasterId is required.' };
  }

  const normItem = typeof item === 'string' ? { text: item } : (item || {});
  if (normItem.media) {
    return { ok: false, state: 'failed', platform: 'twitch', code: 'invalid_post', detail: 'Twitch follow-up messages are text-only.' };
  }
  const text = typeof normItem.text === 'string' ? normItem.text : '';
  if (!VISIBLE_CHAR_RE.test(text)) {
    return { ok: false, state: 'failed', platform: 'twitch', code: 'caption_empty', detail: 'Twitch follow-up text cannot be empty.' };
  }
  if (countGraphemes(text) > TWITCH_MAX_CHARS) {
    return { ok: false, state: 'failed', platform: 'twitch', code: 'caption_too_long', detail: `Twitch follow-up exceeds ${TWITCH_MAX_CHARS} characters.` };
  }

  const cleanParent = typeof parentId === 'string' && parentId.trim() && !parentId.startsWith('announcement:')
    ? parentId.trim()
    : '';
  const body = {
    broadcaster_id: auth.broadcasterId,
    sender_id: auth.senderId,
    message: text,
    ...(cleanParent ? { reply_parent_message_id: cleanParent } : {}),
  };

  const res = await twitchFetchJson(auth, `${TWITCH_HELIX_BASE}/chat/messages`, { method: 'POST', body });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'twitch', code: res.code, detail: res.detail };

  const entry = Array.isArray(res.data?.data) ? res.data.data[0] : null;
  if (entry && entry.is_sent === false) {
    const reason = entry.drop_reason?.message || entry.drop_reason?.code || 'message dropped by Twitch chat';
    return { ok: false, state: 'failed', platform: 'twitch', code: 'upstream_error', detail: `Twitch dropped follow-up message: ${reason}` };
  }
  const msgId = String(entry?.message_id || `twitch-msg-${Date.now()}`);
  const postUrl = auth.login ? `https://www.twitch.tv/${encodeURIComponent(auth.login)}` : '';
  return {
    ok: true,
    state: 'published',
    platform: 'twitch',
    provider: 'oauth2:twitch',
    provider_post_id: msgId,
    provider_post_url: postUrl,
    detail: `Sent Twitch chat follow-up | provider_post_id: ${msgId}`,
    receipt: { message_id: msgId, broadcaster_id: auth.broadcasterId, reply_parent_message_id: cleanParent || null },
  };
}

async function postComment(ctx, postId, text) {
  return publishThreadItem(ctx, postId, { text });
}

async function publish(ctx, post) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken || !auth.clientId) {
    return { ok: false, state: 'failed', platform: 'twitch', code: 'auth_error', detail: 'Twitch requires OAuth2 accessToken and Client-Id.' };
  }

  const check = validatePost(post);
  if (!check.ok) {
    return { ok: false, state: 'failed', platform: 'twitch', code: 'invalid_post', detail: check.error, errors: check.errors };
  }

  const norm = check.normalized;
  const broadcasterId = norm.broadcasterId || auth.broadcasterId;
  const senderId = auth.senderId || broadcasterId;
  if (!/^\d{1,30}$/.test(broadcasterId) || !/^\d{1,30}$/.test(senderId)) {
    return { ok: false, state: 'failed', platform: 'twitch', code: 'invalid_config', detail: 'Numeric Twitch broadcasterId is required.' };
  }

  let primaryId = '';
  if (norm.messageType === 'announcement') {
    const url = `${TWITCH_HELIX_BASE}/chat/announcements?broadcaster_id=${encodeURIComponent(broadcasterId)}&moderator_id=${encodeURIComponent(senderId)}`;
    const res = await twitchFetchJson(auth, url, {
      method: 'POST',
      body: {
        message: norm.text,
        color: norm.announcementColor,
      },
    });
    if (!res.ok) return { ok: false, state: 'failed', platform: 'twitch', code: res.code, detail: res.detail };
    primaryId = `announcement:${broadcasterId}:${Date.now()}`;
  } else {
    const body = {
      broadcaster_id: broadcasterId,
      sender_id: senderId,
      message: norm.text,
      ...(norm.replyParentId ? { reply_parent_message_id: norm.replyParentId } : {}),
    };
    const res = await twitchFetchJson(auth, `${TWITCH_HELIX_BASE}/chat/messages`, { method: 'POST', body });
    if (!res.ok) return { ok: false, state: 'failed', platform: 'twitch', code: res.code, detail: res.detail };
    const entry = Array.isArray(res.data?.data) ? res.data.data[0] : null;
    if (entry && entry.is_sent === false) {
      const reason = entry.drop_reason?.message || entry.drop_reason?.code || 'message dropped by Twitch chat';
      return { ok: false, state: 'failed', platform: 'twitch', code: 'upstream_error', detail: `Twitch dropped chat message: ${reason}` };
    }
    primaryId = String(entry?.message_id || '').trim();
    if (!primaryId) {
      return { ok: false, state: 'failed', platform: 'twitch', code: 'invalid_response', detail: 'Twitch Helix did not return a message_id.' };
    }
  }

  const delayMins = Number(post.thread_delay_minutes || 0);
  const followUpIds = [];
  if (delayMins <= 0 && norm.threadItems.length > 0) {
    const followCtx = { ...ctx, broadcasterId, senderId };
    let prevId = primaryId;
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

  const postUrl = auth.login ? `https://www.twitch.tv/${encodeURIComponent(auth.login)}` : '';
  return {
    ok: true,
    state: 'published',
    platform: 'twitch',
    provider: 'oauth2:twitch',
    provider_post_id: primaryId,
    provider_post_url: postUrl,
    detail: `Published Twitch ${norm.messageType}${norm.messageType === 'announcement' ? ` (${norm.announcementColor})` : ''}${followUpIds.length ? ` + ${followUpIds.length} follow-up(s)` : ''} | provider_post_id: ${primaryId}`,
    receipt: {
      message_id: primaryId,
      message_type: norm.messageType,
      announcement_color: norm.messageType === 'announcement' ? norm.announcementColor : null,
      broadcaster_id: broadcasterId,
      follow_up_ids: followUpIds,
    },
  };
}

async function getBroadcaster(ctx) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken || !auth.clientId) {
    return { ok: false, platform: 'twitch', code: 'auth_error', detail: 'Twitch requires OAuth2 accessToken and Client-Id.' };
  }
  const res = await twitchFetchJson(auth, `${TWITCH_HELIX_BASE}/users`, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'twitch', code: res.code, detail: res.detail };
  const user = Array.isArray(res.data?.data) ? res.data.data[0] : null;
  return {
    ok: true,
    platform: 'twitch',
    broadcaster: user ? {
      id: String(user.id || ''),
      login: String(user.login || ''),
      displayName: String(user.display_name || user.login || ''),
      avatarUrl: typeof user.profile_image_url === 'string' ? user.profile_image_url : null,
    } : null,
  };
}

async function triggerTool(ctx, method) {
  switch (method) {
    case 'getBroadcaster':
    case 'getUser':
      return getBroadcaster(ctx);
    default:
      return { ok: false, platform: 'twitch', code: 'unsupported_tool', detail: `Unsupported Twitch tool "${method}".` };
  }
}

const twitchAdapter = Object.freeze({
  id: 'twitch',
  name: 'Twitch',
  label: 'Twitch',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'plain',
  maxChars: TWITCH_MAX_CHARS,
  limits: Object.freeze({
    maxChars: TWITCH_MAX_CHARS,
    supportsMedia: false,
    supportsThreads: true,
  }),
  requiredScopes: Object.freeze([
    'user:write:chat',
    'moderator:manage:announcements',
    'user:read:email',
  ]),
  oauthConfig: Object.freeze({
    authorizeUrl: 'https://id.twitch.tv/oauth2/authorize',
    tokenUrl: 'https://id.twitch.tv/oauth2/token',
    revokeUrl: 'https://id.twitch.tv/oauth2/revoke',
    pkce: false,
    requiresClientIdHeader: true,
  }),
  platformMetaSchema: Object.freeze({
    type: 'object',
    additionalProperties: false,
    properties: {
      messageType: { type: 'string', enum: [...TWITCH_MESSAGE_TYPES], title: 'Chat Message Type' },
      announcementColor: { type: 'string', enum: [...TWITCH_ANNOUNCEMENT_COLORS], title: 'Announcement Color' },
      broadcaster_id: { type: 'string', maxLength: 30, title: 'Broadcaster User ID' },
      reply_parent_message_id: { type: 'string', maxLength: 128, title: 'Reply Parent Message ID' },
    },
  }),
  validatePost,
  publish,
  publishThreadItem,
  postComment,
  getBroadcaster,
  triggerTool,
});

module.exports = twitchAdapter;
