'use strict';

// OmniSocial Channel Adapter: Whop OAuth2 Forums (PZ-026)
// Supports `getCompanies` & `getExperiences` dynamic forum pickers, Markdown
// forum posts up to 50,000 chars, optional title, HTTPS attachments, and forum
// thread replies (`publishThreadItem`, `postComment`).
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

const WHOP_API_BASE = 'https://api.whop.com/api/v1';
const WHOP_MAX_CHARS = 50000;
const WHOP_MAX_TITLE_CHARS = 256;
const WHOP_MAX_ATTACHMENTS = 10;

const WHOP_ID_RE = /^[A-Za-z0-9_-]{3,128}$/;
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
  const accessToken = [src.accessToken, src.token, creds.accessToken, creds.token]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const refreshToken = [src.refreshToken, creds.refreshToken]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const clientSecret = [src.clientSecret, creds.clientSecret]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const companyId = [src.companyId, src.company, src.company_id, creds.companyId, creds.company]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const experienceId = [src.experienceId, src.experience, src.experience_id, creds.experienceId, creds.experience]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  return {
    accessToken,
    refreshToken,
    clientSecret,
    companyId,
    experienceId,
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

async function whopFetchJson(auth, url, { method = 'GET', body } = {}) {
  const checked = validatePublicHttpsUrl(url, { label: 'Whop API URL', maxLength: 2048 });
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
      const msg = data?.error?.message
        || data?.message
        || (typeof data?.error === 'string' && data.error)
        || safeText.slice(0, 240)
        || `HTTP ${res ? res.status : 0}`;
      return {
        ok: false,
        code: classifyHttpStatus(Number(res && res.status) || 0),
        status: Number(res && res.status) || 0,
        detail: `Whop API error (${res ? res.status : 0}): ${redactSecrets(msg, auth.secrets)}`,
      };
    }
    return { ok: true, status: Number(res.status) || 200, data, rawText: safeText };
  } catch (err) {
    if (err && err.code === 'response_too_large') {
      return { ok: false, code: 'invalid_response', detail: 'Whop API response exceeded 1 MiB limit.' };
    }
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMsg = redactSecrets((err && err.message) || 'Network error', auth.secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      detail: timedOut ? `Whop request timed out after ${auth.timeoutMs}ms.` : `Whop request failed: ${safeMsg.slice(0, 240)}`,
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
    errors.push('Whop forum post content cannot be empty.');
  } else {
    const len = countGraphemes(text);
    if (len > WHOP_MAX_CHARS) {
      errors.push(`Whop forum post exceeds ${WHOP_MAX_CHARS} characters (${len}).`);
    }
  }

  const title = typeof (meta.title ?? post.title) === 'string'
    ? String(meta.title ?? post.title).trim()
    : '';
  if (title && (CONTROL_CHARS_RE.test(title) || countGraphemes(title) > WHOP_MAX_TITLE_CHARS)) {
    errors.push(`platform_meta.title must be <= ${WHOP_MAX_TITLE_CHARS} characters without control characters.`);
  }

  const company = typeof (meta.company ?? meta.company_id) === 'string'
    ? String(meta.company ?? meta.company_id).trim()
    : auth.companyId;
  if (company && !WHOP_ID_RE.test(company)) {
    errors.push('platform_meta.company must be a valid Whop company ID (e.g. biz_...).');
  }

  const experience = typeof (meta.experience ?? meta.experience_id) === 'string'
    ? String(meta.experience ?? meta.experience_id).trim()
    : auth.experienceId;
  if (!experience) {
    errors.push('platform_meta.experience (Whop Forum Experience ID) is required.');
  } else if (!WHOP_ID_RE.test(experience)) {
    errors.push('platform_meta.experience must be a valid Whop experience ID (e.g. exp_...).');
  }

  // Optional HTTPS media attachments
  const rawMedia = [];
  if (Array.isArray(post.mediaUrls)) {
    for (const u of post.mediaUrls) if (typeof u === 'string' && u.trim()) rawMedia.push(u.trim());
  }
  const single = typeof post.mediaUrl === 'string' && post.mediaUrl.trim()
    ? post.mediaUrl.trim()
    : (typeof post.media === 'string' && post.media.trim() ? post.media.trim() : '');
  if (single && !rawMedia.includes(single)) rawMedia.push(single);

  if (rawMedia.length > WHOP_MAX_ATTACHMENTS) {
    errors.push(`Whop supports at most ${WHOP_MAX_ATTACHMENTS} attachments per forum post.`);
  }
  const attachments = [];
  for (const mUrl of rawMedia) {
    const check = validatePublicHttpsUrl(mUrl, { label: 'Whop attachment URL' });
    if (!check.ok) {
      errors.push(check.error);
      break;
    }
    attachments.push({ url: check.url });
  }

  const threadItems = parseThreadItemsList(post.thread_items);
  for (let i = 0; i < threadItems.length; i++) {
    const len = countGraphemes(threadItems[i].text);
    if (len > WHOP_MAX_CHARS) {
      errors.push(`Whop thread reply #${i + 1} exceeds ${WHOP_MAX_CHARS} characters (${len}).`);
    }
    if (threadItems[i].media) {
      const mc = validatePublicHttpsUrl(threadItems[i].media, { label: `Whop reply #${i + 1} media` });
      if (!mc.ok) errors.push(mc.error);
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
      title,
      company,
      experience,
      attachments,
      isPinned: Boolean(meta.is_pinned),
      isMentioned: Boolean(meta.is_mentioned),
      threadItems,
    },
  };
}

async function publishThreadItem(ctx, parentId, item) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, state: 'failed', platform: 'whop', code: 'auth_error', detail: 'Whop OAuth2 accessToken is required.' };
  }
  const normItem = typeof item === 'string' ? { text: item } : (item || {});
  const experienceId = String(normItem.experienceId || normItem.experience_id || auth.experienceId || '').trim();
  if (!WHOP_ID_RE.test(experienceId)) {
    return { ok: false, state: 'failed', platform: 'whop', code: 'invalid_config', detail: 'Valid Whop experienceId is required for thread replies.' };
  }
  const cleanParent = String(parentId || '').trim();
  if (!WHOP_ID_RE.test(cleanParent)) {
    return { ok: false, state: 'failed', platform: 'whop', code: 'invalid_post', detail: 'Valid parent Whop forum post ID is required.' };
  }
  const text = typeof normItem.text === 'string' ? normItem.text : '';
  if (!VISIBLE_CHAR_RE.test(text)) {
    return { ok: false, state: 'failed', platform: 'whop', code: 'caption_empty', detail: 'Whop reply text cannot be empty.' };
  }
  if (countGraphemes(text) > WHOP_MAX_CHARS) {
    return { ok: false, state: 'failed', platform: 'whop', code: 'caption_too_long', detail: `Whop reply exceeds ${WHOP_MAX_CHARS} characters.` };
  }

  const attachments = [];
  if (typeof normItem.media === 'string' && normItem.media.trim()) {
    const mc = validatePublicHttpsUrl(normItem.media.trim(), { label: 'Whop reply attachment URL' });
    if (!mc.ok) return { ok: false, state: 'failed', platform: 'whop', code: 'invalid_post', detail: mc.error };
    attachments.push({ url: mc.url });
  }

  const body = {
    experience_id: experienceId,
    parent_id: cleanParent,
    content: text,
    ...(attachments.length ? { attachments } : {}),
  };

  const res = await whopFetchJson(auth, `${WHOP_API_BASE}/forum_posts`, { method: 'POST', body });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'whop', code: res.code, detail: res.detail };

  const replyId = String(res.data?.id || res.data?.data?.id || '').trim();
  if (!replyId) {
    return { ok: false, state: 'failed', platform: 'whop', code: 'invalid_response', detail: 'Whop API did not return a reply post ID.' };
  }
  const postUrl = `https://whop.com/joined/${encodeURIComponent(experienceId)}/posts/${encodeURIComponent(replyId)}`;
  return {
    ok: true,
    state: 'published',
    platform: 'whop',
    provider: 'oauth2:whop',
    provider_post_id: replyId,
    provider_post_url: postUrl,
    detail: `Published Whop forum reply | provider_post_id: ${replyId}`,
    receipt: { post_id: replyId, parent_id: cleanParent, experience_id: experienceId },
  };
}

async function postComment(ctx, postId, text) {
  return publishThreadItem(ctx, postId, { text });
}

async function publish(ctx, post) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, state: 'failed', platform: 'whop', code: 'auth_error', detail: 'Whop OAuth2 accessToken is required.' };
  }

  const check = validatePost(post, ctx);
  if (!check.ok) {
    return { ok: false, state: 'failed', platform: 'whop', code: 'invalid_post', detail: check.error, errors: check.errors };
  }

  const norm = check.normalized;
  const body = {
    experience_id: norm.experience,
    content: norm.content,
    ...(norm.title ? { title: norm.title } : {}),
    ...(norm.attachments.length ? { attachments: norm.attachments } : {}),
    ...(norm.isPinned ? { is_pinned: true } : {}),
    ...(norm.isMentioned ? { is_mentioned: true } : {}),
  };

  const res = await whopFetchJson(auth, `${WHOP_API_BASE}/forum_posts`, { method: 'POST', body });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'whop', code: res.code, detail: res.detail };

  const postId = String(res.data?.id || res.data?.data?.id || '').trim();
  if (!postId) {
    return { ok: false, state: 'failed', platform: 'whop', code: 'invalid_response', detail: 'Whop API did not return a forum post ID.' };
  }

  const delayMins = Number(post.thread_delay_minutes || 0);
  const threadIds = [];
  if (delayMins <= 0 && norm.threadItems.length > 0) {
    const replyCtx = { ...ctx, experienceId: norm.experience };
    for (const item of norm.threadItems) {
      const r = await publishThreadItem(replyCtx, postId, item);
      if (r.ok) threadIds.push(r.provider_post_id);
      else break;
    }
  }

  const postUrl = typeof res.data?.url === 'string' && res.data.url
    ? res.data.url
    : `https://whop.com/joined/${encodeURIComponent(norm.experience)}/posts/${encodeURIComponent(postId)}`;

  return {
    ok: true,
    state: 'published',
    platform: 'whop',
    provider: 'oauth2:whop',
    provider_post_id: postId,
    provider_post_url: postUrl,
    detail: `Published Whop forum post${threadIds.length ? ` + ${threadIds.length} reply(ies)` : ''} | provider_post_id: ${postId}`,
    receipt: {
      post_id: postId,
      company_id: norm.company || null,
      experience_id: norm.experience,
      title: norm.title || null,
      thread_post_ids: threadIds,
    },
  };
}

async function getCompanies(ctx) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'whop', code: 'auth_error', detail: 'Whop OAuth2 accessToken is required.' };
  }
  const res = await whopFetchJson(auth, `${WHOP_API_BASE}/companies`, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'whop', code: res.code, detail: res.detail };

  const raw = Array.isArray(res.data?.data) ? res.data.data : (Array.isArray(res.data) ? res.data : []);
  const companies = raw.map((c) => ({
    id: String(c.id || ''),
    title: String(c.title || c.name || c.id || ''),
    route: typeof c.route === 'string' ? c.route : null,
    logoUrl: typeof c.logo?.url === 'string' ? c.logo.url : (typeof c.logo_url === 'string' ? c.logo_url : null),
  }));
  return { ok: true, platform: 'whop', companies };
}

async function getExperiences(ctx, params = {}) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'whop', code: 'auth_error', detail: 'Whop OAuth2 accessToken is required.' };
  }
  const companyId = String(params.company || params.company_id || params.companyId || auth.companyId || '').trim();
  if (!companyId || !WHOP_ID_RE.test(companyId)) {
    return { ok: false, platform: 'whop', code: 'validation_error', detail: 'Valid Whop company ID is required to list forum experiences.' };
  }
  const url = `${WHOP_API_BASE}/experiences?company_id=${encodeURIComponent(companyId)}&app_type=forums`;
  const res = await whopFetchJson(auth, url, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'whop', code: res.code, detail: res.detail };

  const raw = Array.isArray(res.data?.data) ? res.data.data : (Array.isArray(res.data) ? res.data : []);
  const experiences = raw.map((e) => ({
    id: String(e.id || ''),
    name: String(e.name || e.title || e.id || ''),
    companyId: String(e.company?.id || e.company_id || companyId),
    appId: typeof e.app?.id === 'string' ? e.app.id : (typeof e.app_id === 'string' ? e.app_id : null),
    description: typeof e.description === 'string' ? e.description : '',
  }));
  return { ok: true, platform: 'whop', companyId, experiences };
}

async function triggerTool(ctx, method, params = {}) {
  switch (method) {
    case 'getCompanies':
    case 'fetchCompanies':
      return getCompanies(ctx);
    case 'getExperiences':
    case 'fetchExperiences':
      return getExperiences(ctx, params);
    default:
      return { ok: false, platform: 'whop', code: 'unsupported_tool', detail: `Unsupported Whop tool "${method}".` };
  }
}

const whopAdapter = Object.freeze({
  id: 'whop',
  name: 'Whop',
  label: 'Whop',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'markdown',
  maxChars: WHOP_MAX_CHARS,
  limits: Object.freeze({
    maxChars: WHOP_MAX_CHARS,
    maxTitleChars: WHOP_MAX_TITLE_CHARS,
    maxAttachments: WHOP_MAX_ATTACHMENTS,
    supportsThreads: true,
  }),
  requiredScopes: Object.freeze([
    'company:basic:read',
    'forum:read',
    'forum:post:create',
  ]),
  oauthConfig: Object.freeze({
    authorizeUrl: 'https://whop.com/oauth',
    tokenUrl: 'https://api.whop.com/api/v5/oauth/token',
    pkce: false,
  }),
  platformMetaSchema: Object.freeze({
    type: 'object',
    additionalProperties: false,
    required: ['experience'],
    properties: {
      company: { type: 'string', maxLength: 128, title: 'Whop Company ID' },
      experience: { type: 'string', minLength: 3, maxLength: 128, title: 'Forum Experience ID' },
      title: { type: 'string', maxLength: WHOP_MAX_TITLE_CHARS, title: 'Optional Post Title' },
      is_pinned: { type: 'boolean', title: 'Pin Forum Post' },
      is_mentioned: { type: 'boolean', title: 'Notify Members' },
    },
  }),
  validatePost,
  publish,
  publishThreadItem,
  postComment,
  getCompanies,
  getExperiences,
  triggerTool,
});

module.exports = whopAdapter;
