'use strict';

// OmniSocial Channel Adapter: VK ID OAuth2 PKCE (PZ-030)
// Supports 2,048-char wall posting (`wall.post`), photo attachments (both
// existing VK `photo<owner>_<id>` IDs and HTTPS image uploads via
// `photos.getWallUploadServer` -> upload -> `photos.saveWallPhoto`), comment
// threads (`wall.createComment` via `publishThreadItem`/`postComment`),
// `getGroups` tool, and wall post analytics (`wall.getById`).
// Passes access_token strictly in Authorization Bearer header (never in URLs),
// handles VK HTTP-200 `{ error: { error_code, error_msg } }` envelopes,
// SSRF-checks every outbound URL (including dynamic VK upload_url!), and
// strictly redacts all secrets.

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

const VK_API_BASE = 'https://api.vk.com/method';
const VK_API_VERSION = '5.199';
const VK_MAX_CHARS = 2048;
const VK_MAX_ATTACHMENTS = 10;

const VK_OWNER_ID_RE = /^-?[1-9]\d{0,18}$/;
const VK_ATTACHMENT_RE = /^(?:photo|video|doc|audio|poll|album)-?\d+_\d+(?:_[A-Za-z0-9]+)?$/;
const VK_FULL_POST_ID_RE = /^(-?[1-9]\d{0,18})_([1-9]\d{0,18})$/;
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
  out = out.replace(/(access_token=)[^&\s"']+/gi, '$1[redacted]');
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

function classifyVkError(code) {
  if (code === 5 || code === 7 || code === 15 || code === 27 || code === 28) return 'auth_error';
  if (code === 6 || code === 9 || code === 29) return 'rate_limited';
  if (code === 100 || code === 214 || code === 220) return 'validation_error';
  return 'upstream_error';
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
  const rawOwner = src.ownerId ?? src.owner_id ?? src.accountId ?? src.externalId
    ?? creds.ownerId ?? creds.owner_id ?? creds.accountId;
  const ownerId = rawOwner !== undefined && rawOwner !== null && String(rawOwner).trim() !== ''
    ? String(rawOwner).trim()
    : '';
  return {
    accessToken,
    refreshToken,
    clientSecret,
    ownerId,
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
      out.push({ text: item });
    } else if (item && typeof item === 'object' && typeof item.text === 'string' && VISIBLE_CHAR_RE.test(item.text)) {
      out.push({ text: item.text });
    }
  }
  return out;
}

async function checkOutboundUrl(auth, url, label) {
  const checked = validatePublicHttpsUrl(url, { label, maxLength: 2048 });
  if (!checked.ok) return { ok: false, code: 'ssrf_blocked', detail: checked.error };
  const effectiveLookup = auth.lookupImpl
    || (auth.fetchImpl === globalThis.fetch ? (host, opts) => dns.promises.lookup(host, opts) : null);
  if (effectiveLookup) {
    const dnsCheck = await verifyPublicDnsHost(checked.url, effectiveLookup);
    if (!dnsCheck.ok) {
      return { ok: false, code: 'ssrf_blocked', detail: `Outbound request blocked by SSRF guard: ${dnsCheck.error}` };
    }
  }
  return { ok: true, url: checked.url };
}

async function vkCallMethod(auth, methodName, params = {}, { isReadOnly = false } = {}) {
  const url = `${VK_API_BASE}/${encodeURIComponent(methodName)}`;
  const urlCheck = await checkOutboundUrl(auth, url, 'VK API URL');
  if (!urlCheck.ok) return urlCheck;

  if (auth.onBeforeSend && !isReadOnly) {
    await auth.onBeforeSend({ url: urlCheck.url, method: 'POST', vkMethod: methodName });
  }

  const form = new URLSearchParams();
  form.set('v', VK_API_VERSION);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      form.set(k, String(v));
    }
  }

  try {
    const res = await auth.fetchImpl(urlCheck.url, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(auth.timeoutMs),
      headers: {
        Authorization: `Bearer ${auth.accessToken}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: form.toString(),
    });
    const rawText = await readResponseTextCapped(res, MAX_RESPONSE_BYTES);
    const safeText = redactSecrets(rawText, auth.secrets);
    const data = parseJsonSafe(rawText);
    if (!res || !res.ok) {
      return {
        ok: false,
        code: classifyHttpStatus(Number(res && res.status) || 0),
        status: Number(res && res.status) || 0,
        detail: `VK HTTP error (${res ? res.status : 0}): ${safeText.slice(0, 240)}`,
      };
    }
    if (data && data.error) {
      const code = Number(data.error.error_code) || 0;
      const msg = redactSecrets(data.error.error_msg || 'Unknown VK API error', auth.secrets);
      return {
        ok: false,
        code: classifyVkError(code),
        vkErrorCode: code,
        detail: `VK API error (${code}): ${msg}`,
      };
    }
    return { ok: true, response: data?.response, raw: data };
  } catch (err) {
    if (err && err.code === 'response_too_large') {
      return { ok: false, code: 'invalid_response', detail: 'VK API response exceeded 1 MiB limit.' };
    }
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMsg = redactSecrets((err && err.message) || 'Network error', auth.secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      detail: timedOut ? `VK request timed out after ${auth.timeoutMs}ms.` : `VK request failed: ${safeMsg.slice(0, 240)}`,
    };
  }
}

async function uploadPhotoToVkWall(auth, photoUrl, ownerId) {
  const srcCheck = await checkOutboundUrl(auth, photoUrl, 'VK photo source URL');
  if (!srcCheck.ok) return srcCheck;

  const isGroup = ownerId && ownerId.startsWith('-');
  const groupId = isGroup ? ownerId.slice(1) : undefined;
  const serverRes = await vkCallMethod(auth, 'photos.getWallUploadServer', groupId ? { group_id: groupId } : {});
  if (!serverRes.ok) return serverRes;

  const uploadUrl = serverRes.response?.upload_url;
  const uploadCheck = await checkOutboundUrl(auth, uploadUrl, 'VK upload_url');
  if (!uploadCheck.ok) return uploadCheck;

  // Download photo bytes from SSRF-checked source URL
  let photoBuf;
  try {
    const dlRes = await auth.fetchImpl(srcCheck.url, {
      method: 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(auth.timeoutMs),
    });
    if (!dlRes || !dlRes.ok) {
      return { ok: false, code: 'media_fetch_error', detail: `Failed to fetch VK photo source (HTTP ${dlRes ? dlRes.status : 0}).` };
    }
    photoBuf = await readResponseBufferCapped(dlRes, MAX_IMAGE_BYTES);
  } catch (err) {
    return { ok: false, code: 'media_fetch_error', detail: `Failed to download VK photo: ${redactSecrets(err?.message || 'network error', auth.secrets)}` };
  }

  // Upload multipart form to VK upload server
  const form = new FormData();
  form.append('photo', new Blob([photoBuf], { type: 'image/jpeg' }), 'photo.jpg');
  let uploaded;
  try {
    const upRes = await auth.fetchImpl(uploadCheck.url, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(auth.timeoutMs),
      body: form,
    });
    const rawUp = await readResponseTextCapped(upRes, MAX_RESPONSE_BYTES);
    uploaded = parseJsonSafe(rawUp);
    if (!upRes || !upRes.ok || !uploaded || !uploaded.photo || uploaded.photo === '[]') {
      return { ok: false, code: 'upstream_error', detail: 'VK photo upload server rejected image.' };
    }
  } catch (err) {
    return { ok: false, code: 'network_error', detail: `VK photo upload failed: ${redactSecrets(err?.message || 'network error', auth.secrets)}` };
  }

  const saveParams = {
    server: uploaded.server,
    photo: uploaded.photo,
    hash: uploaded.hash,
    ...(groupId ? { group_id: groupId } : {}),
  };
  const savedRes = await vkCallMethod(auth, 'photos.saveWallPhoto', saveParams);
  if (!savedRes.ok) return savedRes;

  const saved = Array.isArray(savedRes.response) ? savedRes.response[0] : null;
  if (!saved || saved.owner_id === undefined || saved.id === undefined) {
    return { ok: false, code: 'invalid_response', detail: 'VK photos.saveWallPhoto did not return photo metadata.' };
  }
  return { ok: true, attachment: `photo${saved.owner_id}_${saved.id}` };
}

function validatePost(post) {
  const errors = [];
  if (!post || typeof post !== 'object' || Array.isArray(post)) {
    return { ok: false, errors: ['Post object is required.'], error: 'Post object is required.' };
  }

  const meta = resolvePostMeta(post);
  const text = typeof post.text === 'string' ? post.text : '';
  const hasText = VISIBLE_CHAR_RE.test(text);
  if (hasText && countGraphemes(text) > VK_MAX_CHARS) {
    errors.push(`VK wall post exceeds ${VK_MAX_CHARS} characters (${countGraphemes(text)}).`);
  }

  const rawOwner = meta.owner_id !== undefined ? meta.owner_id : meta.ownerId;
  let ownerId = '';
  if (rawOwner !== undefined && rawOwner !== null && rawOwner !== '') {
    ownerId = String(rawOwner).trim();
    if (!VK_OWNER_ID_RE.test(ownerId)) {
      errors.push('platform_meta.owner_id must be a non-zero integer (negative for community/group wall).');
    }
  }

  const preAttachments = [];
  if (Array.isArray(meta.attachments)) {
    for (const a of meta.attachments) {
      const s = typeof a === 'string' ? a.trim() : '';
      if (!VK_ATTACHMENT_RE.test(s)) {
        errors.push(`Invalid VK attachment ID "${s}" (expected format e.g. photo123_456).`);
        break;
      }
      preAttachments.push(s);
    }
  }

  const photoUrls = [];
  if (Array.isArray(post.mediaUrls)) {
    for (const u of post.mediaUrls) if (typeof u === 'string' && u.trim()) photoUrls.push(u.trim());
  }
  const single = typeof post.mediaUrl === 'string' && post.mediaUrl.trim()
    ? post.mediaUrl.trim()
    : (typeof post.media === 'string' && post.media.trim() ? post.media.trim() : '');
  if (single && !photoUrls.includes(single)) photoUrls.push(single);

  const validatedPhotos = [];
  for (const pUrl of photoUrls) {
    if (VIDEO_EXT_RE.test(pUrl)) {
      errors.push('VK wall adapter photo upload supports images only (use VK video attachment IDs for videos).');
      break;
    }
    const c = validatePublicHttpsUrl(pUrl, { label: 'VK photo URL' });
    if (!c.ok) {
      errors.push(c.error);
      break;
    }
    validatedPhotos.push(c.url);
  }

  let link = '';
  if (meta.link !== undefined && meta.link !== null && meta.link !== '') {
    const lc = validatePublicHttpsUrl(meta.link, { label: 'platform_meta.link' });
    if (!lc.ok) errors.push(lc.error);
    else link = lc.url;
  }

  const totalAttachments = preAttachments.length + validatedPhotos.length + (link ? 1 : 0);
  if (totalAttachments > VK_MAX_ATTACHMENTS) {
    errors.push(`VK supports at most ${VK_MAX_ATTACHMENTS} attachments per wall post.`);
  }
  if (!hasText && totalAttachments === 0) {
    errors.push('VK wall post requires message text or at least one attachment.');
  }

  const threadItems = parseThreadItemsList(post.thread_items);
  for (let i = 0; i < threadItems.length; i++) {
    const len = countGraphemes(threadItems[i].text);
    if (len > VK_MAX_CHARS) {
      errors.push(`VK comment thread item #${i + 1} exceeds ${VK_MAX_CHARS} characters (${len}).`);
    }
  }

  if (errors.length) {
    return { ok: false, errors, error: errors[0] };
  }

  return {
    ok: true,
    errors: [],
    normalized: {
      message: text,
      ownerId,
      fromGroup: meta.from_group !== undefined ? Boolean(meta.from_group) : undefined,
      preAttachments,
      photoUrls: validatedPhotos,
      link,
      closeComments: Boolean(meta.close_comments),
      muteNotifications: Boolean(meta.mute_notifications),
      threadItems,
    },
  };
}

async function publishThreadItem(ctx, parentId, item) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, state: 'failed', platform: 'vk', code: 'auth_error', detail: 'VK OAuth2 accessToken is required.' };
  }
  const normItem = typeof item === 'string' ? { text: item } : (item || {});
  const text = typeof normItem.text === 'string' ? normItem.text : '';
  if (!VISIBLE_CHAR_RE.test(text)) {
    return { ok: false, state: 'failed', platform: 'vk', code: 'caption_empty', detail: 'VK comment text cannot be empty.' };
  }
  if (countGraphemes(text) > VK_MAX_CHARS) {
    return { ok: false, state: 'failed', platform: 'vk', code: 'caption_too_long', detail: `VK comment exceeds ${VK_MAX_CHARS} characters.` };
  }

  let ownerId = auth.ownerId;
  let postId = String(parentId || '').trim();
  const fullMatch = VK_FULL_POST_ID_RE.exec(postId);
  if (fullMatch) {
    ownerId = fullMatch[1];
    postId = fullMatch[2];
  }
  if (!/^[1-9]\d{0,18}$/.test(postId)) {
    return { ok: false, state: 'failed', platform: 'vk', code: 'invalid_post', detail: 'Valid VK wall post ID (postId or ownerId_postId) is required.' };
  }
  if (ownerId && !VK_OWNER_ID_RE.test(ownerId)) {
    return { ok: false, state: 'failed', platform: 'vk', code: 'invalid_config', detail: 'Invalid VK ownerId.' };
  }

  const params = {
    post_id: postId,
    message: text,
    ...(ownerId ? { owner_id: ownerId } : {}),
    ...(ownerId && ownerId.startsWith('-') ? { from_group: ownerId.slice(1) } : {}),
    ...(normItem.replyToCommentId ? { reply_to_comment: String(normItem.replyToCommentId) } : {}),
  };

  const res = await vkCallMethod(auth, 'wall.createComment', params);
  if (!res.ok) return { ok: false, state: 'failed', platform: 'vk', code: res.code, detail: res.detail };

  const commentId = res.response?.comment_id !== undefined ? String(res.response.comment_id) : '';
  if (!commentId) {
    return { ok: false, state: 'failed', platform: 'vk', code: 'invalid_response', detail: 'VK wall.createComment did not return comment_id.' };
  }
  const postUrl = ownerId ? `https://vk.com/wall${ownerId}_${postId}?reply=${commentId}` : '';
  return {
    ok: true,
    state: 'published',
    platform: 'vk',
    provider: 'oauth2:vk',
    provider_post_id: commentId,
    provider_post_url: postUrl,
    detail: `Posted VK wall comment | comment_id: ${commentId}`,
    receipt: { comment_id: commentId, owner_id: ownerId || null, post_id: postId },
  };
}

async function postComment(ctx, postId, text) {
  return publishThreadItem(ctx, postId, { text });
}

async function publish(ctx, post) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, state: 'failed', platform: 'vk', code: 'auth_error', detail: 'VK OAuth2 accessToken is required.' };
  }

  const check = validatePost(post);
  if (!check.ok) {
    return { ok: false, state: 'failed', platform: 'vk', code: 'invalid_post', detail: check.error, errors: check.errors };
  }

  const norm = check.normalized;
  const ownerId = norm.ownerId || auth.ownerId;
  if (ownerId && !VK_OWNER_ID_RE.test(ownerId)) {
    return { ok: false, state: 'failed', platform: 'vk', code: 'invalid_config', detail: 'Invalid VK ownerId.' };
  }

  const allAttachments = [...norm.preAttachments];
  for (const photoUrl of norm.photoUrls) {
    const up = await uploadPhotoToVkWall(auth, photoUrl, ownerId);
    if (!up.ok) return { ok: false, state: 'failed', platform: 'vk', code: up.code, detail: up.detail };
    allAttachments.push(up.attachment);
  }
  if (norm.link) allAttachments.push(norm.link);

  const isGroup = Boolean(ownerId && ownerId.startsWith('-'));
  const params = {
    ...(ownerId ? { owner_id: ownerId } : {}),
    ...(isGroup ? { from_group: norm.fromGroup === false ? 0 : 1 } : {}),
    ...(norm.message ? { message: norm.message } : {}),
    ...(allAttachments.length ? { attachments: allAttachments.join(',') } : {}),
    ...(norm.closeComments ? { close_comments: 1 } : {}),
    ...(norm.muteNotifications ? { mute_notifications: 1 } : {}),
  };

  const res = await vkCallMethod(auth, 'wall.post', params);
  if (!res.ok) return { ok: false, state: 'failed', platform: 'vk', code: res.code, detail: res.detail };

  const postNumId = res.response?.post_id !== undefined ? String(res.response.post_id) : '';
  if (!postNumId) {
    return { ok: false, state: 'failed', platform: 'vk', code: 'invalid_response', detail: 'VK wall.post did not return post_id.' };
  }
  const compositeId = ownerId ? `${ownerId}_${postNumId}` : postNumId;
  const postUrl = ownerId ? `https://vk.com/wall${compositeId}` : '';

  const delayMins = Number(post.thread_delay_minutes || 0);
  const commentIds = [];
  if (delayMins <= 0 && norm.threadItems.length > 0) {
    const commentCtx = { ...ctx, ownerId };
    for (const item of norm.threadItems) {
      const cRes = await publishThreadItem(commentCtx, compositeId, item);
      if (cRes.ok) commentIds.push(cRes.provider_post_id);
      else break;
    }
  }

  return {
    ok: true,
    state: 'published',
    platform: 'vk',
    provider: 'oauth2:vk',
    provider_post_id: compositeId,
    provider_post_url: postUrl,
    detail: `Published VK wall post${commentIds.length ? ` + ${commentIds.length} comment(s)` : ''} | provider_post_id: ${compositeId}`,
    receipt: {
      post_id: postNumId,
      composite_id: compositeId,
      owner_id: ownerId || null,
      attachments: allAttachments,
      comment_ids: commentIds,
    },
  };
}

function numOrNull(v) {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

async function fetchPostAnalytics(ctx, releaseId) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'vk', code: 'auth_error', detail: 'VK OAuth2 accessToken is required.' };
  }
  const raw = String(releaseId || '').trim();
  const fullId = VK_FULL_POST_ID_RE.test(raw)
    ? raw
    : (auth.ownerId && /^\d+$/.test(raw) ? `${auth.ownerId}_${raw}` : '');
  if (!VK_FULL_POST_ID_RE.test(fullId)) {
    return { ok: false, platform: 'vk', code: 'invalid_post', detail: 'VK post analytics requires "<owner_id>_<post_id>" (e.g. -12345_67).' };
  }

  const res = await vkCallMethod(auth, 'wall.getById', { posts: fullId }, { isReadOnly: true });
  if (!res.ok) return { ok: false, platform: 'vk', code: res.code, detail: res.detail };

  const items = Array.isArray(res.response?.items)
    ? res.response.items
    : (Array.isArray(res.response) ? res.response : []);
  const item = items[0] || {};
  const views = numOrNull(item.views?.count);
  const likes = numOrNull(item.likes?.count);
  const comments = numOrNull(item.comments?.count);
  const reposts = numOrNull(item.reposts?.count);
  const engagements = [likes, comments, reposts].filter((n) => n !== null).reduce((a, b) => a + b, 0);
  const hasEng = [likes, comments, reposts].some((n) => n !== null);
  const engagementRate = views !== null && views > 0 && hasEng
    ? Number(((engagements / views) * 100).toFixed(2))
    : null;

  return {
    ok: true,
    platform: 'vk',
    releaseId: fullId,
    metrics: {
      impressions: views,
      views,
      likes,
      comments,
      reposts,
      shares: reposts,
      clicks: null,
      engagementRate,
    },
  };
}

async function getGroups(ctx) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'vk', code: 'auth_error', detail: 'VK OAuth2 accessToken is required.' };
  }
  const res = await vkCallMethod(auth, 'groups.get', { extended: 1, filter: 'admin,editor' }, { isReadOnly: true });
  if (!res.ok) return { ok: false, platform: 'vk', code: res.code, detail: res.detail };
  const items = Array.isArray(res.response?.items) ? res.response.items : [];
  return {
    ok: true,
    platform: 'vk',
    groups: items.map((g) => ({
      id: String(g.id || ''),
      ownerId: g.id ? `-${g.id}` : '',
      name: String(g.name || ''),
      screenName: String(g.screen_name || ''),
      avatarUrl: typeof g.photo_200 === 'string' ? g.photo_200 : null,
    })),
  };
}

async function triggerTool(ctx, method) {
  switch (method) {
    case 'getGroups':
    case 'fetchGroups':
      return getGroups(ctx);
    default:
      return { ok: false, platform: 'vk', code: 'unsupported_tool', detail: `Unsupported VK tool "${method}".` };
  }
}

const vkAdapter = Object.freeze({
  id: 'vk',
  name: 'VK',
  label: 'VK',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'plain',
  maxChars: VK_MAX_CHARS,
  limits: Object.freeze({
    maxChars: VK_MAX_CHARS,
    maxAttachments: VK_MAX_ATTACHMENTS,
    supportsThreads: true,
  }),
  requiredScopes: Object.freeze([
    'vkid.personal_info',
    'wall',
    'photos',
    'groups',
    'offline',
  ]),
  oauthConfig: Object.freeze({
    authorizeUrl: 'https://id.vk.com/authorize',
    tokenUrl: 'https://id.vk.com/oauth2/auth',
    pkce: true,
    codeChallengeMethod: 'S256',
  }),
  platformMetaSchema: Object.freeze({
    type: 'object',
    additionalProperties: false,
    properties: {
      owner_id: { type: 'string', maxLength: 24, title: 'Target Wall Owner ID (negative for group)' },
      from_group: { type: 'boolean', title: 'Publish as Community' },
      attachments: { type: 'array', items: { type: 'string', maxLength: 64 }, maxItems: VK_MAX_ATTACHMENTS, title: 'VK Attachment IDs (e.g. photo123_456)' },
      link: { type: 'string', format: 'uri', maxLength: 2048, title: 'Attached Link URL' },
      close_comments: { type: 'boolean', title: 'Disable Comments' },
      mute_notifications: { type: 'boolean', title: 'Mute Notifications' },
    },
  }),
  validatePost,
  publish,
  publishThreadItem,
  postComment,
  getGroups,
  triggerTool,
  fetchPostAnalytics,
});

module.exports = vkAdapter;
