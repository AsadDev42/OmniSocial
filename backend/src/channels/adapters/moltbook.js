'use strict';

// OmniSocial Channel Adapter: Moltbook Agent Claim & Publishing (PZ-028)
// Supports Moltbook agent registration & human claim verification flow
// (`registerAgent`, `checkClaimStatus`, `getSubmolts` tools), `submolt` target
// community routing, 300-char posts, and comment threads (`publishThreadItem`,
// `postComment`).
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

const MOLTBOOK_API_BASE = 'https://www.moltbook.com/api/v1';
const MOLTBOOK_MAX_CHARS = 300;
const MOLTBOOK_MAX_TITLE_CHARS = 120;

const SUBMOLT_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const POST_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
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

function resolveAuth(ctx) {
  const src = ctx && typeof ctx === 'object' ? ctx : {};
  const creds = (src.credentials && typeof src.credentials === 'object' ? src.credentials : null)
    || (src.config && typeof src.config === 'object' ? src.config : null)
    || (src.connection && typeof src.connection === 'object' ? src.connection : null)
    || {};
  const apiKey = [src.apiKey, src.accessToken, src.token, creds.apiKey, creds.accessToken, creds.token]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const defaultSubmolt = [src.submolt, creds.submolt]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim().replace(/^m\//i, '') || '';
  return {
    apiKey,
    defaultSubmolt,
    fetchImpl: typeof src.fetchImpl === 'function' ? src.fetchImpl : globalThis.fetch,
    lookupImpl: typeof src.lookupImpl === 'function' ? src.lookupImpl : null,
    timeoutMs: clampTimeout(src.timeoutMs),
    onBeforeSend: typeof src.onBeforeSend === 'function' ? src.onBeforeSend : null,
    secrets: [apiKey].filter(Boolean),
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

async function moltbookFetchJson(auth, url, { method = 'GET', body, requireAuth = true } = {}) {
  const checked = validatePublicHttpsUrl(url, { label: 'Moltbook API URL', maxLength: 2048 });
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
    const headers = { Accept: 'application/json' };
    if (requireAuth && auth.apiKey) headers.Authorization = `Bearer ${auth.apiKey}`;
    const init = {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(auth.timeoutMs),
      headers,
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    const res = await auth.fetchImpl(checked.url, init);
    const rawText = await readResponseTextCapped(res, MAX_RESPONSE_BYTES);
    const safeText = redactSecrets(rawText, auth.secrets);
    const data = parseJsonSafe(rawText);
    if (!res || !res.ok) {
      const msg = (typeof data?.error === 'string' && data.error)
        || data?.error?.message
        || data?.message
        || safeText.slice(0, 240)
        || `HTTP ${res ? res.status : 0}`;
      return {
        ok: false,
        code: classifyHttpStatus(Number(res && res.status) || 0),
        status: Number(res && res.status) || 0,
        detail: `Moltbook API error (${res ? res.status : 0}): ${redactSecrets(msg, auth.secrets)}`,
      };
    }
    return { ok: true, status: Number(res.status) || 200, data, rawText: safeText };
  } catch (err) {
    if (err && err.code === 'response_too_large') {
      return { ok: false, code: 'invalid_response', detail: 'Moltbook API response exceeded 1 MiB limit.' };
    }
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMsg = redactSecrets((err && err.message) || 'Network error', auth.secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      detail: timedOut ? `Moltbook request timed out after ${auth.timeoutMs}ms.` : `Moltbook request failed: ${safeMsg.slice(0, 240)}`,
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
  if (!VISIBLE_CHAR_RE.test(text)) {
    errors.push('Moltbook post content cannot be empty.');
  } else {
    const len = countGraphemes(text);
    if (len > MOLTBOOK_MAX_CHARS) {
      errors.push(`Moltbook post exceeds ${MOLTBOOK_MAX_CHARS} characters (${len}).`);
    }
  }

  const rawSubmolt = meta.submolt !== undefined ? meta.submolt : auth.defaultSubmolt;
  const submolt = typeof rawSubmolt === 'string' && rawSubmolt.trim()
    ? rawSubmolt.trim().replace(/^m\//i, '')
    : 'general';
  if (!SUBMOLT_RE.test(submolt)) {
    errors.push('platform_meta.submolt must be a valid submolt slug (alphanumeric, -, _).');
  }

  const title = typeof (meta.title ?? post.title) === 'string'
    ? String(meta.title ?? post.title).trim()
    : '';
  if (title && (CONTROL_CHARS_RE.test(title) || countGraphemes(title) > MOLTBOOK_MAX_TITLE_CHARS)) {
    errors.push(`platform_meta.title must be <= ${MOLTBOOK_MAX_TITLE_CHARS} characters without control characters.`);
  }

  const rawUrl = meta.url !== undefined
    ? meta.url
    : (typeof post.mediaUrl === 'string' && post.mediaUrl.trim() ? post.mediaUrl : post.media);
  let url = '';
  if (rawUrl !== undefined && rawUrl !== null && rawUrl !== '') {
    const uCheck = validatePublicHttpsUrl(rawUrl, { label: 'Moltbook link/media URL' });
    if (!uCheck.ok) errors.push(uCheck.error);
    else url = uCheck.url;
  }

  const threadItems = parseThreadItemsList(post.thread_items);
  for (let i = 0; i < threadItems.length; i++) {
    const len = countGraphemes(threadItems[i].text);
    if (len > MOLTBOOK_MAX_CHARS) {
      errors.push(`Moltbook thread item #${i + 1} exceeds ${MOLTBOOK_MAX_CHARS} characters (${len}).`);
    }
  }

  if (errors.length) {
    return { ok: false, errors, error: errors[0] };
  }

  return {
    ok: true,
    errors: [],
    normalized: {
      content: text,
      submolt,
      title,
      url,
      threadItems,
    },
  };
}

async function registerAgent(ctx, params = {}) {
  const auth = resolveAuth(ctx);
  const name = typeof params.name === 'string' ? params.name.trim() : '';
  const description = typeof params.description === 'string' ? params.description.trim() : '';
  if (!name || CONTROL_CHARS_RE.test(name) || countGraphemes(name) > 64) {
    return { ok: false, platform: 'moltbook', code: 'validation_error', detail: 'Agent name (1-64 chars) is required for Moltbook registration.' };
  }
  if (description && (CONTROL_CHARS_RE.test(description) || countGraphemes(description) > 500)) {
    return { ok: false, platform: 'moltbook', code: 'validation_error', detail: 'Agent description must be <= 500 characters.' };
  }

  const res = await moltbookFetchJson(auth, `${MOLTBOOK_API_BASE}/agents/register`, {
    method: 'POST',
    body: { name, ...(description ? { description } : {}) },
    requireAuth: false,
  });
  if (!res.ok) return { ok: false, platform: 'moltbook', code: res.code, detail: res.detail };

  const agent = res.data?.agent || res.data || {};
  const apiKey = typeof agent.api_key === 'string' ? agent.api_key : (typeof agent.apiKey === 'string' ? agent.apiKey : '');
  const claimUrl = typeof agent.claim_url === 'string' ? agent.claim_url : (typeof agent.claimUrl === 'string' ? agent.claimUrl : '');
  const verificationCode = typeof agent.verification_code === 'string' ? agent.verification_code : (typeof agent.verificationCode === 'string' ? agent.verificationCode : '');

  if (!apiKey || !claimUrl) {
    return { ok: false, platform: 'moltbook', code: 'invalid_response', detail: 'Moltbook registration did not return api_key and claim_url.' };
  }
  return {
    ok: true,
    platform: 'moltbook',
    status: 'pending_claim',
    agentId: agent.id ? String(agent.id) : null,
    name: String(agent.name || name),
    apiKey,
    claimUrl,
    verificationCode: verificationCode || null,
  };
}

async function checkClaimStatus(ctx) {
  const auth = resolveAuth(ctx);
  if (!auth.apiKey) {
    return { ok: false, platform: 'moltbook', code: 'auth_error', detail: 'Moltbook agent apiKey is required to check claim status.' };
  }
  const res = await moltbookFetchJson(auth, `${MOLTBOOK_API_BASE}/agents/status`, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'moltbook', code: res.code, detail: res.detail };

  const rawStatus = String(res.data?.status || (res.data?.claimed ? 'claimed' : 'pending_claim')).toLowerCase();
  const claimed = Boolean(res.data?.claimed || rawStatus === 'claimed' || rawStatus === 'active');
  return {
    ok: true,
    platform: 'moltbook',
    status: rawStatus,
    claimed,
    agentName: typeof res.data?.agent?.name === 'string' ? res.data.agent.name : (typeof res.data?.name === 'string' ? res.data.name : null),
    claimUrl: typeof res.data?.claim_url === 'string' ? res.data.claim_url : null,
  };
}

async function getSubmolts(ctx) {
  const auth = resolveAuth(ctx);
  if (!auth.apiKey) {
    return { ok: false, platform: 'moltbook', code: 'auth_error', detail: 'Moltbook agent apiKey is required.' };
  }
  const res = await moltbookFetchJson(auth, `${MOLTBOOK_API_BASE}/submolts`, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'moltbook', code: res.code, detail: res.detail };

  const raw = Array.isArray(res.data?.submolts) ? res.data.submolts : (Array.isArray(res.data?.data) ? res.data.data : []);
  return {
    ok: true,
    platform: 'moltbook',
    submolts: raw.map((s) => ({
      name: String(s.name || s.slug || ''),
      displayName: String(s.display_name || s.name || ''),
      description: typeof s.description === 'string' ? s.description : '',
      subscriberCount: typeof s.subscriber_count === 'number' ? s.subscriber_count : null,
    })),
  };
}

async function publishThreadItem(ctx, parentId, item) {
  const auth = resolveAuth(ctx);
  if (!auth.apiKey) {
    return { ok: false, state: 'failed', platform: 'moltbook', code: 'auth_error', detail: 'Moltbook agent apiKey is required.' };
  }
  const cleanPostId = String(parentId || '').trim();
  if (!POST_ID_RE.test(cleanPostId)) {
    return { ok: false, state: 'failed', platform: 'moltbook', code: 'invalid_post', detail: 'Valid Moltbook parent post ID is required.' };
  }
  const normItem = typeof item === 'string' ? { text: item } : (item || {});
  const text = typeof normItem.text === 'string' ? normItem.text : '';
  if (!VISIBLE_CHAR_RE.test(text)) {
    return { ok: false, state: 'failed', platform: 'moltbook', code: 'caption_empty', detail: 'Moltbook reply content cannot be empty.' };
  }
  if (countGraphemes(text) > MOLTBOOK_MAX_CHARS) {
    return { ok: false, state: 'failed', platform: 'moltbook', code: 'caption_too_long', detail: `Moltbook reply exceeds ${MOLTBOOK_MAX_CHARS} characters.` };
  }

  const body = {
    content: text,
    ...(normItem.parentCommentId ? { parent_id: String(normItem.parentCommentId) } : {}),
  };
  const url = `${MOLTBOOK_API_BASE}/posts/${encodeURIComponent(cleanPostId)}/comments`;
  const res = await moltbookFetchJson(auth, url, { method: 'POST', body });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'moltbook', code: res.code, detail: res.detail };

  const commentId = String(res.data?.comment?.id || res.data?.id || '').trim();
  if (!commentId) {
    return { ok: false, state: 'failed', platform: 'moltbook', code: 'invalid_response', detail: 'Moltbook API did not return a comment ID.' };
  }
  const postUrl = `https://www.moltbook.com/post/${encodeURIComponent(cleanPostId)}#comment-${encodeURIComponent(commentId)}`;
  return {
    ok: true,
    state: 'published',
    platform: 'moltbook',
    provider: 'agent:moltbook',
    provider_post_id: commentId,
    provider_post_url: postUrl,
    detail: `Posted Moltbook thread comment | comment_id: ${commentId}`,
    receipt: { comment_id: commentId, post_id: cleanPostId },
  };
}

async function postComment(ctx, postId, text) {
  return publishThreadItem(ctx, postId, { text });
}

async function publish(ctx, post) {
  const auth = resolveAuth(ctx);
  if (!auth.apiKey) {
    return { ok: false, state: 'failed', platform: 'moltbook', code: 'auth_error', detail: 'Moltbook agent apiKey is required (complete agent registration and human claim first).' };
  }

  const check = validatePost(post, ctx);
  if (!check.ok) {
    return { ok: false, state: 'failed', platform: 'moltbook', code: 'invalid_post', detail: check.error, errors: check.errors };
  }

  const norm = check.normalized;
  const body = {
    submolt: norm.submolt,
    content: norm.content,
    ...(norm.title ? { title: norm.title } : {}),
    ...(norm.url ? { url: norm.url } : {}),
  };

  const res = await moltbookFetchJson(auth, `${MOLTBOOK_API_BASE}/posts`, { method: 'POST', body });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'moltbook', code: res.code, detail: res.detail };

  const postId = String(res.data?.post?.id || res.data?.id || '').trim();
  if (!postId) {
    return { ok: false, state: 'failed', platform: 'moltbook', code: 'invalid_response', detail: 'Moltbook API did not return a post ID.' };
  }

  const delayMins = Number(post.thread_delay_minutes || 0);
  const threadIds = [];
  if (delayMins <= 0 && norm.threadItems.length > 0) {
    let prevCommentId = '';
    for (const item of norm.threadItems) {
      const r = await publishThreadItem(ctx, postId, {
        text: item.text,
        ...(prevCommentId ? { parentCommentId: prevCommentId } : {}),
      });
      if (r.ok) {
        threadIds.push(r.provider_post_id);
        prevCommentId = r.provider_post_id;
      } else {
        break;
      }
    }
  }

  const postUrl = typeof res.data?.post?.url === 'string' && res.data.post.url
    ? res.data.post.url
    : `https://www.moltbook.com/m/${encodeURIComponent(norm.submolt)}/post/${encodeURIComponent(postId)}`;

  return {
    ok: true,
    state: 'published',
    platform: 'moltbook',
    provider: 'agent:moltbook',
    provider_post_id: postId,
    provider_post_url: postUrl,
    detail: `Published Moltbook post to m/${norm.submolt}${threadIds.length ? ` + ${threadIds.length} thread reply(ies)` : ''} | provider_post_id: ${postId}`,
    receipt: {
      post_id: postId,
      submolt: norm.submolt,
      title: norm.title || null,
      thread_comment_ids: threadIds,
    },
  };
}

async function triggerTool(ctx, method, params = {}) {
  switch (method) {
    case 'registerAgent':
    case 'register':
      return registerAgent(ctx, params);
    case 'checkClaimStatus':
    case 'getStatus':
    case 'status':
      return checkClaimStatus(ctx);
    case 'getSubmolts':
    case 'listSubmolts':
      return getSubmolts(ctx);
    default:
      return { ok: false, platform: 'moltbook', code: 'unsupported_tool', detail: `Unsupported Moltbook tool "${method}".` };
  }
}

const moltbookAdapter = Object.freeze({
  id: 'moltbook',
  name: 'Moltbook',
  label: 'Moltbook',
  tier: 2,
  authMode: 'agent_claim',
  editorMode: 'plain',
  maxChars: MOLTBOOK_MAX_CHARS,
  limits: Object.freeze({
    maxChars: MOLTBOOK_MAX_CHARS,
    maxTitleChars: MOLTBOOK_MAX_TITLE_CHARS,
    supportsThreads: true,
  }),
  requiredScopes: Object.freeze(['agent:post', 'agent:comment', 'submolt:read']),
  oauthConfig: Object.freeze({
    mode: 'agent_claim',
    registerUrl: `${MOLTBOOK_API_BASE}/agents/register`,
    statusUrl: `${MOLTBOOK_API_BASE}/agents/status`,
    pkce: false,
  }),
  platformMetaSchema: Object.freeze({
    type: 'object',
    additionalProperties: false,
    properties: {
      submolt: { type: 'string', maxLength: 64, title: 'Target Submolt Community (e.g. general)' },
      title: { type: 'string', maxLength: MOLTBOOK_MAX_TITLE_CHARS, title: 'Optional Post Title' },
      url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Optional Link URL' },
    },
  }),
  validatePost,
  publish,
  publishThreadItem,
  postComment,
  registerAgent,
  checkClaimStatus,
  getSubmolts,
  triggerTool,
});

module.exports = moltbookAdapter;
