'use strict';

// OmniSocial Tier-2 Native OAuth2 Adapter: Reddit OAuth API (PZ-012)
// Supports single & multi-subreddit posting, kind self | link | image | video,
// flair_id / is_flair_required enforcement, nsfw / spoiler flags, comments,
// searchSubreddits & getFlairs tools, and Post Analytics (score, comments, upvoteRatio).
// Pure Node (zero external deps, SSRF-safe, secret-redacting).

const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');

const REDDIT_API_BASE = 'https://oauth.reddit.com';
const ALLOWED_API_HOSTS = new Set(['oauth.reddit.com']);
const DEFAULT_USER_AGENT = 'OmniSocial/1.0 (by /u/omnisocial)';

const MAX_CHARS = 40000;
const MAX_TITLE_CHARS = 300;
const MAX_COMMENT_CHARS = 10000;
const MAX_SUBREDDIT_TARGETS = 10;
const MAX_META_BYTES = 16384;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 15000;

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
const SUBREDDIT_NAME_RE = /^[A-Za-z0-9_]{2,21}$/;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm)(?:[?#].*)?$/i;

const ALLOWED_KINDS = Object.freeze(['self', 'link', 'image', 'video']);

const REQUIRED_SCOPES = Object.freeze([
  'identity',
  'submit',
  'read',
  'flair',
  'mysubreddits',
  'history',
]);

const OAUTH_CONFIG = Object.freeze({
  provider: 'reddit',
  authorizeUrl: 'https://www.reddit.com/api/v1/authorize',
  tokenUrl: 'https://www.reddit.com/api/v1/access_token',
  pkce: false,
  multiAdd: false,
  scopeSeparator: ' ',
  tokenAuthMethod: 'basic',
  envClientIdKey: 'OMNI_OAUTH_REDDIT_CLIENT_ID',
  envClientSecretKey: 'OMNI_OAUTH_REDDIT_CLIENT_SECRET',
  scopes: REQUIRED_SCOPES,
  tokenPlacement: 'bearer',
  extraAuthorizeParams: Object.freeze({ duration: 'permanent' }),
});

const SUBREDDIT_TARGET_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: ['subreddit', 'title'],
  properties: {
    subreddit: { type: 'string', maxLength: 64, title: 'Subreddit (without r/)' },
    title: { type: 'string', minLength: 1, maxLength: MAX_TITLE_CHARS, title: 'Post Title' },
    kind: { type: 'string', enum: ALLOWED_KINDS, title: 'Submission Kind' },
    url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Link / Media URL' },
    thumbnail_url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Video Thumbnail URL' },
    flair_id: { type: 'string', maxLength: 64, title: 'Flair ID' },
    flair_text: { type: 'string', maxLength: 64, title: 'Flair Text' },
    is_flair_required: { type: 'boolean', title: 'Subreddit Requires Flair' },
    nsfw: { type: 'boolean', title: 'NSFW' },
    spoiler: { type: 'boolean', title: 'Spoiler' },
    sendreplies: { type: 'boolean', title: 'Send Inbox Replies' },
  },
});

const PLATFORM_META_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  properties: {
    subreddit: { type: 'string', maxLength: 64, title: 'Subreddit (without r/)' },
    title: { type: 'string', maxLength: MAX_TITLE_CHARS, title: 'Post Title' },
    kind: { type: 'string', enum: ALLOWED_KINDS, title: 'Submission Kind (self | link | image | video)' },
    url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Link / Media URL' },
    thumbnail_url: { type: 'string', format: 'uri', maxLength: 2048, title: 'Video Thumbnail URL' },
    flair_id: { type: 'string', maxLength: 64, title: 'Flair ID' },
    flair_text: { type: 'string', maxLength: 64, title: 'Flair Text' },
    is_flair_required: { type: 'boolean', title: 'Subreddit Requires Flair' },
    nsfw: { type: 'boolean', title: 'NSFW' },
    spoiler: { type: 'boolean', title: 'Spoiler' },
    sendreplies: { type: 'boolean', title: 'Send Inbox Replies' },
    subreddits: {
      type: 'array',
      items: SUBREDDIT_TARGET_SCHEMA,
      maxItems: MAX_SUBREDDIT_TARGETS,
      title: 'Multi-Subreddit Targets',
    },
  },
});

const META_ALIASES = Object.freeze({
  type: 'kind',
  flairId: 'flair_id',
  flairText: 'flair_text',
  isFlairRequired: 'is_flair_required',
  thumbnailUrl: 'thumbnail_url',
  sendReplies: 'sendreplies',
  targets: 'subreddits',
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

function normalizeSubredditName(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^\/?r\//i, '').replace(/\/+$/, '');
}

function normalizeThingId(rawId) {
  const s = String(rawId || '').trim();
  if (!s) return { ok: false, error: 'Reddit post ID is required.' };
  if (/^t[1-6]_[A-Za-z0-9_-]{2,32}$/.test(s)) return { ok: true, fullname: s };
  if (/^[A-Za-z0-9_-]{2,32}$/.test(s)) return { ok: true, fullname: `t3_${s}` };
  return { ok: false, error: 'Invalid Reddit post ID or fullname.' };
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

async function safeRedditRequest(ctx, { method = 'GET', path, query = null, form = null } = {}) {
  const secrets = collectSecrets(ctx);
  const fetchImpl = (ctx && typeof ctx.fetchImpl === 'function') ? ctx.fetchImpl : globalThis.fetch;
  if (typeof fetchImpl !== 'function') return { ok: false, code: 'invalid_config', error: 'No fetch implementation available.' };
  const token = resolveAccessToken(ctx);
  if (!token) return { ok: false, code: 'invalid_config', error: 'Reddit OAuth2 accessToken is required.' };

  const urlObj = new URL(`${REDDIT_API_BASE}${path.startsWith('/') ? path : `/${path}`}`);
  if (!ALLOWED_API_HOSTS.has(urlObj.hostname.toLowerCase())) {
    return { ok: false, code: 'ssrf_blocked', error: `Blocked Reddit API host "${urlObj.hostname}".` };
  }
  if (query && typeof query === 'object') {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') urlObj.searchParams.set(k, String(v));
    }
  }

  const targetUrl = urlObj.toString();
  const urlCheck = validatePublicHttpsUrl(targetUrl, { label: 'Reddit API URL' });
  if (!urlCheck.ok) return { ok: false, code: 'ssrf_blocked', error: redactSecrets(urlCheck.error, secrets) };
  if (ctx && typeof ctx.lookupImpl === 'function') {
    const dnsCheck = await verifyPublicDnsHost(targetUrl, ctx.lookupImpl);
    if (!dnsCheck.ok) return { ok: false, code: 'ssrf_blocked', error: redactSecrets(dnsCheck.error, secrets) };
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    'User-Agent': String((ctx && ctx.userAgent) || DEFAULT_USER_AGENT),
    Accept: 'application/json',
  };
  let payload;
  if (form && method !== 'GET') {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(form)) {
      if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
    }
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    payload = params.toString();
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

    // Reddit often returns HTTP 200 with json.errors = [['BAD_FLAIR', 'message', 'field']]
    const redditErrors = data && data.json && Array.isArray(data.json.errors) ? data.json.errors : [];
    if (!res.ok || redditErrors.length > 0) {
      const firstErr = redditErrors[0]
        ? redditErrors[0].filter(Boolean).join(': ')
        : ((data && (data.message || data.error_description || data.error)) || rawText || `HTTP ${status}`);
      const code = status === 401
        ? 'auth_expired'
        : (status === 429 || (redditErrors[0] && redditErrors[0][0] === 'RATELIMIT') ? 'rate_limited' : 'upstream_error');
      return { ok: false, code, status, error: redactSecrets(`Reddit API error (${status}): ${firstErr}`, secrets) };
    }
    return { ok: true, status, data: data || {} };
  } catch (err) {
    const msg = err && err.name === 'AbortError'
      ? 'Reddit API request timed out.'
      : (err && err.message ? err.message : 'Network error calling Reddit API.');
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
        items.push({ url, type: VIDEO_EXT_RE.test(url) ? 'video' : 'image' });
      } else if (entry && typeof entry === 'object' && typeof entry.url === 'string' && entry.url.trim()) {
        const url = entry.url.trim();
        const rawType = String(entry.type || entry.mediaType || entry.mime || '').toLowerCase();
        items.push({ url, type: rawType.includes('video') || VIDEO_EXT_RE.test(url) ? 'video' : 'image' });
      }
    }
  } else if (typeof post.media === 'string' && post.media.trim()) {
    const url = post.media.trim();
    items.push({ url, type: VIDEO_EXT_RE.test(url) ? 'video' : 'image' });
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

function validateTarget(rawTarget, media, fallbackTitle, idxLabel, errors) {
  if (!rawTarget || typeof rawTarget !== 'object' || Array.isArray(rawTarget)) {
    errors.push(`${idxLabel} must be an object.`);
    return null;
  }
  for (const k of Object.keys(rawTarget)) {
    if (DANGEROUS_KEYS.has(k)) {
      errors.push(`${idxLabel} contains forbidden key "${k}".`);
      return null;
    }
  }

  const sr = normalizeSubredditName(rawTarget.subreddit || rawTarget.sr || '');
  if (!sr || !SUBREDDIT_NAME_RE.test(sr)) {
    errors.push(`${idxLabel}.subreddit must be a valid subreddit name (2–21 letters, numbers, or underscores).`);
  }

  const title = typeof rawTarget.title === 'string' && rawTarget.title.trim()
    ? rawTarget.title.trim()
    : (fallbackTitle || '');
  if (!title || CONTROL_CHARS_RE.test(title)) {
    errors.push(`${idxLabel}.title is required (1–${MAX_TITLE_CHARS} characters).`);
  } else if (countGraphemes(title) > MAX_TITLE_CHARS) {
    errors.push(`${idxLabel}.title exceeds ${MAX_TITLE_CHARS} characters.`);
  }

  let rawKind = rawTarget.kind !== undefined ? rawTarget.kind : rawTarget.type;
  let kind = rawKind ? String(rawKind).trim().toLowerCase() : '';
  if (kind === 'media') {
    kind = media.some((m) => m.type === 'video') ? 'video' : 'image';
  }
  if (!kind) {
    if (rawTarget.url) kind = 'link';
    else if (media.length > 0) kind = media[0].type === 'video' ? 'video' : 'image';
    else kind = 'self';
  }
  if (!ALLOWED_KINDS.includes(kind)) {
    errors.push(`${idxLabel}.kind must be one of: ${ALLOWED_KINDS.join(', ')}.`);
  }

  let url = '';
  const candidateUrl = rawTarget.url || (kind === 'image' || kind === 'video' ? (media[0] && media[0].url) : '');
  if (candidateUrl) {
    const checked = validatePublicHttpsUrl(candidateUrl, { label: `${idxLabel}.url` });
    if (!checked.ok) errors.push(checked.error);
    else url = checked.url;
  }
  if ((kind === 'link' || kind === 'image' || kind === 'video') && !url) {
    errors.push(`${idxLabel} with kind="${kind}" requires a public HTTPS url or media attachment.`);
  }

  let thumbnailUrl = '';
  const candidateThumb = rawTarget.thumbnail_url || rawTarget.thumbnailUrl || (kind === 'video' && media[1] ? media[1].url : '');
  if (candidateThumb) {
    const checked = validatePublicHttpsUrl(candidateThumb, { label: `${idxLabel}.thumbnail_url` });
    if (!checked.ok) errors.push(checked.error);
    else thumbnailUrl = checked.url;
  }

  // Support Postiz flair object { id, name } or flat flair_id / flair_text
  const flairObj = rawTarget.flair && typeof rawTarget.flair === 'object' ? rawTarget.flair : null;
  const flairId = typeof rawTarget.flair_id === 'string'
    ? rawTarget.flair_id.trim()
    : (typeof rawTarget.flairId === 'string' ? rawTarget.flairId.trim() : (flairObj && typeof flairObj.id === 'string' ? flairObj.id.trim() : ''));
  const flairText = typeof rawTarget.flair_text === 'string'
    ? rawTarget.flair_text.trim()
    : (typeof rawTarget.flairText === 'string' ? rawTarget.flairText.trim() : (flairObj && typeof flairObj.name === 'string' ? flairObj.name.trim() : ''));
  const isFlairRequired = Boolean(rawTarget.is_flair_required || rawTarget.isFlairRequired);

  if (isFlairRequired && !flairId) {
    errors.push(`Subreddit r/${sr || 'unknown'} requires a flair_id.`);
  }
  if (flairId && flairId.length > 64) errors.push(`${idxLabel}.flair_id exceeds 64 characters.`);
  if (flairText && flairText.length > 64) errors.push(`${idxLabel}.flair_text exceeds 64 characters.`);

  const nsfw = rawTarget.nsfw === undefined ? false : Boolean(rawTarget.nsfw);
  const spoiler = rawTarget.spoiler === undefined ? false : Boolean(rawTarget.spoiler);
  const sendreplies = rawTarget.sendreplies === undefined && rawTarget.sendReplies === undefined
    ? true
    : Boolean(rawTarget.sendreplies !== undefined ? rawTarget.sendreplies : rawTarget.sendReplies);

  return {
    subreddit: sr,
    title,
    kind,
    url,
    thumbnail_url: thumbnailUrl,
    flair_id: flairId,
    flair_text: flairText,
    is_flair_required: isFlairRequired,
    nsfw,
    spoiler,
    sendreplies,
  };
}

function validatePost(post) {
  if (!post || typeof post !== 'object' || Array.isArray(post)) {
    return { ok: false, code: 'invalid_post', error: 'Post must be an object.', errors: ['Post must be an object.'] };
  }
  const metaRes = parseRawMeta(post);
  if (!metaRes.ok) return { ok: false, code: 'invalid_post', error: metaRes.error, errors: [metaRes.error] };

  const errors = [];
  const allowedProps = PLATFORM_META_SCHEMA.properties;
  const canonicalMeta = {};

  for (const [rawKey, rawVal] of Object.entries(metaRes.obj)) {
    if (rawVal === undefined || rawVal === null || rawVal === '') continue;
    const key = Object.hasOwn(allowedProps, rawKey)
      ? rawKey
      : (Object.hasOwn(META_ALIASES, rawKey) ? META_ALIASES[rawKey] : (rawKey === 'flair' ? 'flair' : null));
    if (!key) {
      errors.push(`Unsupported platform_meta field "${rawKey}" for Reddit.`);
      continue;
    }
    canonicalMeta[key] = rawVal;
  }

  const text = typeof post.text === 'string' ? post.text : '';
  const textChars = countGraphemes(text);
  if (textChars > MAX_CHARS) {
    errors.push(`Reddit post text exceeds ${MAX_CHARS} characters (${textChars}).`);
  }

  const media = normalizeMediaList(post);
  for (let i = 0; i < media.length; i++) {
    const checked = validatePublicHttpsUrl(media[i].url, { label: `media[${i}].url` });
    if (!checked.ok) errors.push(checked.error);
    else media[i].url = checked.url;
  }

  const fallbackTitle = typeof post.title === 'string' ? post.title.trim() : '';
  const targets = [];

  // Support Postiz multi-subreddit array (`subreddits: [...]` or `subreddit: [...]`) OR single subreddit object
  const rawList = Array.isArray(canonicalMeta.subreddits)
    ? canonicalMeta.subreddits
    : (Array.isArray(canonicalMeta.subreddit) ? canonicalMeta.subreddit : null);

  if (rawList) {
    if (rawList.length === 0) {
      errors.push('Reddit multi-subreddit posting requires at least 1 subreddit target.');
    } else if (rawList.length > MAX_SUBREDDIT_TARGETS) {
      errors.push(`Reddit multi-subreddit posting supports at most ${MAX_SUBREDDIT_TARGETS} targets per publish.`);
    } else {
      for (let i = 0; i < rawList.length; i++) {
        const t = validateTarget(rawList[i], media, fallbackTitle, `subreddits[${i}]`, errors);
        if (t) targets.push(t);
      }
    }
  } else {
    const t = validateTarget(canonicalMeta, media, fallbackTitle, 'platform_meta', errors);
    if (t) targets.push(t);
  }

  if (errors.length > 0) {
    const code = textChars > MAX_CHARS
      ? 'caption_too_long'
      : (errors.some((e) => e.includes('not an allowed public HTTPS') || e.includes('must use https://')) ? 'ssrf_blocked' : 'invalid_post');
    return { ok: false, code, error: errors[0], errors };
  }

  return {
    ok: true,
    normalized: { text, media, targets, meta: canonicalMeta },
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
      platform: 'reddit',
      code: check.code,
      detail: redactSecrets(check.error, secrets),
      error: redactSecrets(check.error, secrets),
      errors: check.errors,
    };
  }

  const { text, targets } = check.normalized;
  if (ctx && typeof ctx.onBeforeSend === 'function') ctx.onBeforeSend();

  const submissions = [];
  for (const target of targets) {
    const form = {
      api_type: 'json',
      sr: target.subreddit,
      title: target.title,
      kind: target.kind,
      nsfw: target.nsfw ? 'true' : 'false',
      spoiler: target.spoiler ? 'true' : 'false',
      sendreplies: target.sendreplies ? 'true' : 'false',
      resubmit: 'true',
      ...(target.kind === 'self' ? { text } : { url: target.url }),
      ...(target.kind === 'video' && target.thumbnail_url ? { video_poster_url: target.thumbnail_url } : {}),
      ...(target.flair_id ? { flair_id: target.flair_id } : {}),
      ...(target.flair_text ? { flair_text: target.flair_text } : {}),
    };
    const res = await safeRedditRequest(ctx, { method: 'POST', path: '/api/submit', form });
    if (!res.ok) {
      submissions.push({
        subreddit: target.subreddit,
        ok: false,
        code: res.code,
        status: res.status,
        error: res.error,
      });
    } else {
      const d = (res.data && res.data.json && res.data.json.data) || res.data || {};
      const id = String(d.id || '');
      const fullname = String(d.name || (id ? `t3_${id}` : ''));
      const postUrl = typeof d.url === 'string' && d.url.startsWith('https://')
        ? d.url
        : (id ? `https://www.reddit.com/r/${target.subreddit}/comments/${id}/` : null);
      submissions.push({
        subreddit: target.subreddit,
        ok: true,
        id,
        fullname,
        url: postUrl,
      });
    }
  }

  const succeeded = submissions.filter((s) => s.ok);
  if (succeeded.length === 0) {
    const first = submissions[0];
    return {
      ok: false,
      state: 'failed',
      platform: 'reddit',
      code: (first && first.code) || 'upstream_error',
      status: first && first.status,
      detail: (first && first.error) || 'Reddit submission failed.',
      error: (first && first.error) || 'Reddit submission failed.',
      receipt: { submissions },
    };
  }

  const primary = succeeded[0];
  const primaryId = primary.fullname || primary.id;

  return {
    ok: true,
    state: 'published',
    platform: 'reddit',
    provider: 'oauth2:reddit',
    provider_post_id: primaryId,
    release_id: primaryId,
    provider_post_url: primary.url,
    detail: `Published to ${succeeded.length}/${submissions.length} subreddit(s) (primary: r/${primary.subreddit}) | provider_post_id: ${primaryId}`,
    receipt: {
      primary_subreddit: primary.subreddit,
      submissions,
      succeeded_count: succeeded.length,
      failed_count: submissions.length - succeeded.length,
    },
  };
}

async function postComment(ctx, postId, text) {
  const thing = normalizeThingId(postId);
  if (!thing.ok) return { ok: false, state: 'failed', platform: 'reddit', code: 'invalid_post', detail: thing.error, error: thing.error };
  const body = typeof text === 'string' ? text.trim() : '';
  if (!body) return { ok: false, state: 'failed', platform: 'reddit', code: 'caption_empty', detail: 'Reddit comment text is required.', error: 'Reddit comment text is required.' };
  if (countGraphemes(body) > MAX_COMMENT_CHARS) {
    return { ok: false, state: 'failed', platform: 'reddit', code: 'caption_too_long', detail: `Reddit comment exceeds ${MAX_COMMENT_CHARS} characters.`, error: `Reddit comment exceeds ${MAX_COMMENT_CHARS} characters.` };
  }

  const res = await safeRedditRequest(ctx, {
    method: 'POST',
    path: '/api/comment',
    form: { api_type: 'json', thing_id: thing.fullname, text: body },
  });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'reddit', code: res.code, status: res.status, detail: res.error, error: res.error };

  const things = res.data && res.data.json && res.data.json.data && Array.isArray(res.data.json.data.things)
    ? res.data.json.data.things
    : [];
  const commentData = (things[0] && things[0].data) || {};
  const commentId = String(commentData.name || commentData.id || '');

  return {
    ok: true,
    state: 'published',
    platform: 'reddit',
    provider: 'oauth2:reddit',
    provider_post_id: commentId,
    detail: `Posted Reddit comment ${commentId} on ${thing.fullname}.`,
    receipt: { comment_id: commentId, parent_fullname: thing.fullname },
  };
}

async function triggerTool(ctx, method, params = {}) {
  if (method === 'searchSubreddits' || method === 'getSubreddits') {
    const queryStr = typeof params.query === 'string' ? params.query.trim() : '';
    if (!queryStr) return { ok: false, code: 'invalid_post', error: 'searchSubreddits requires a non-empty query.' };
    const res = await safeRedditRequest(ctx, {
      method: 'GET',
      path: '/subreddits/search.json',
      query: {
        q: queryStr,
        limit: Math.max(1, Math.min(50, Number(params.limit) || 20)),
        include_over_18: params.includeOver18 ? 'on' : 'off',
      },
    });
    if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };
    const children = (res.data && res.data.data && Array.isArray(res.data.data.children)) ? res.data.data.children : [];
    return {
      ok: true,
      tool: method,
      items: children.map((c) => {
        const d = (c && c.data) || {};
        return {
          name: String(d.display_name || ''),
          prefixedName: String(d.display_name_prefixed || (d.display_name ? `r/${d.display_name}` : '')),
          title: String(d.title || ''),
          subscribers: Number.isFinite(Number(d.subscribers)) ? Number(d.subscribers) : null,
          over18: Boolean(d.over18),
          submissionType: d.submission_type || 'any',
          allowImages: d.allow_images !== false,
          allowVideos: d.allow_videos !== false,
          isFlairRequired: Boolean(d.link_flair_enabled && d.is_flair_required),
        };
      }).filter((s) => s.name),
    };
  }

  if (method === 'getFlairs') {
    const sr = normalizeSubredditName(params.subreddit || params.sr || '');
    if (!sr || !SUBREDDIT_NAME_RE.test(sr)) {
      return { ok: false, code: 'invalid_post', error: 'getFlairs requires a valid subreddit name.' };
    }
    const res = await safeRedditRequest(ctx, {
      method: 'GET',
      path: `/r/${sr}/api/link_flair_v2.json`,
    });
    if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };
    const list = Array.isArray(res.data) ? res.data : (Array.isArray(res.data.flairs) ? res.data.flairs : []);
    return {
      ok: true,
      tool: 'getFlairs',
      subreddit: sr,
      items: list.map((f) => ({
        id: String(f.id || ''),
        text: String(f.text || ''),
        backgroundColor: f.background_color || null,
        textColor: f.text_color || null,
        modOnly: Boolean(f.mod_only),
      })).filter((f) => f.id),
    };
  }

  return { ok: false, code: 'unsupported_tool', error: `Unsupported Reddit tool "${method}".` };
}

async function fetchPostAnalytics(ctx, releaseId) {
  const thing = normalizeThingId(releaseId);
  if (!thing.ok) return { ok: false, code: 'invalid_post', error: thing.error };

  const res = await safeRedditRequest(ctx, {
    method: 'GET',
    path: '/api/info.json',
    query: { id: thing.fullname },
  });
  if (!res.ok) return { ok: false, code: res.code, status: res.status, error: res.error };

  const child = res.data && res.data.data && Array.isArray(res.data.data.children) && res.data.data.children[0]
    ? res.data.data.children[0].data
    : null;
  if (!child) {
    return { ok: false, code: 'upstream_error', error: `Reddit post "${thing.fullname}" was not found.` };
  }

  const score = Number.isFinite(Number(child.score)) ? Number(child.score) : null;
  const likes = Number.isFinite(Number(child.ups)) ? Number(child.ups) : score;
  const comments = Number.isFinite(Number(child.num_comments)) ? Number(child.num_comments) : null;
  const upvoteRatio = Number.isFinite(Number(child.upvote_ratio)) ? Number(child.upvote_ratio) : null;
  const shares = Number.isFinite(Number(child.num_crossposts)) ? Number(child.num_crossposts) : null;
  const views = typeof child.view_count === 'number' && Number.isFinite(child.view_count) ? child.view_count : null;

  return {
    ok: true,
    platform: 'reddit',
    releaseId: thing.fullname,
    metrics: {
      impressions: null,
      reach: null,
      views,
      likes,
      comments,
      shares,
      saves: null,
      clicks: null,
      score,
      upvoteRatio,
      engagementRate: null,
    },
  };
}

const adapter = Object.freeze({
  id: 'reddit',
  postizId: 'reddit',
  name: 'Reddit',
  label: 'Reddit',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'markdown',
  maxChars: MAX_CHARS,
  multiAdd: false,
  aliases: Object.freeze(['reddit', 'reddit.com']),
  limits: Object.freeze({
    maxChars: MAX_CHARS,
    maxTitleChars: MAX_TITLE_CHARS,
    maxCommentChars: MAX_COMMENT_CHARS,
    maxSubredditTargets: MAX_SUBREDDIT_TARGETS,
  }),
  requiredScopes: REQUIRED_SCOPES,
  oauthConfig: OAUTH_CONFIG,
  platformMetaSchema: PLATFORM_META_SCHEMA,
  validatePost,
  publish,
  postComment,
  triggerTool,
  fetchPostAnalytics,
});

module.exports = adapter;
