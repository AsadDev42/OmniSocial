'use strict';

// OmniSocial Channel Adapter: Tumblr v2 NPF API (PZ-029)
// OAuth2 + multiAdd blog picker (`fetchBlogs`), Neue Post Format (NPF) blocks,
// up to 30 images OR 1 video, title, link block, source_url, tags, post state
// (`published|queue|draft`), and per-post note/like/reblog analytics.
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

const TUMBLR_API_BASE = 'https://api.tumblr.com/v2';
const TUMBLR_MAX_CHARS = 32768;
const TUMBLR_MAX_IMAGES = 30;
const TUMBLR_MAX_VIDEOS = 1;
const TUMBLR_MAX_TAGS = 30;
const TUMBLR_STATES = Object.freeze(['published', 'queue', 'draft']);

const VIDEO_EXT_RE = /\.(?:mp4|mov|m4v|webm|avi|mkv)(?:$|[?#])/i;
const BLOG_ID_RE = /^[A-Za-z0-9][A-Za-z0-9.-]{0,127}$/;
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
  const blogIdentifier = [
    src.blogIdentifier,
    src.blogName,
    src.blog,
    src.accountId,
    src.externalId,
    creds.blogIdentifier,
    creds.blogName,
    creds.blog,
    creds.accountId,
  ].find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  return {
    accessToken,
    refreshToken,
    clientSecret,
    blogIdentifier,
    fetchImpl: typeof src.fetchImpl === 'function' ? src.fetchImpl : globalThis.fetch,
    lookupImpl: typeof src.lookupImpl === 'function' ? src.lookupImpl : null,
    timeoutMs: clampTimeout(src.timeoutMs),
    onBeforeSend: typeof src.onBeforeSend === 'function' ? src.onBeforeSend : null,
    secrets: [accessToken, refreshToken, clientSecret].filter(Boolean),
  };
}

function guessImageMime(url) {
  const lower = String(url || '').toLowerCase();
  if (/\.png(?:$|[?#])/.test(lower)) return 'image/png';
  if (/\.gif(?:$|[?#])/.test(lower)) return 'image/gif';
  if (/\.webp(?:$|[?#])/.test(lower)) return 'image/webp';
  return 'image/jpeg';
}

function buildNpfContent({ title, text, images, video, link, altTexts = [] }) {
  const blocks = [];
  if (title) {
    blocks.push({ type: 'text', subtype: 'heading1', text: title });
  }
  if (video) {
    blocks.push({ type: 'video', url: video });
  } else {
    for (let i = 0; i < images.length; i++) {
      const block = {
        type: 'image',
        media: [{ url: images[i], type: guessImageMime(images[i]) }],
      };
      if (altTexts[i]) block.alt_text = altTexts[i];
      blocks.push(block);
    }
  }
  if (text && VISIBLE_CHAR_RE.test(text)) {
    const paragraphs = text.split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter((p) => VISIBLE_CHAR_RE.test(p));
    if (paragraphs.length > 0) {
      for (const para of paragraphs) {
        blocks.push({ type: 'text', text: para });
      }
    } else {
      blocks.push({ type: 'text', text: text.trim() });
    }
  }
  if (link) {
    blocks.push({ type: 'link', url: link });
  }
  return blocks;
}

async function tumblrFetchJson(auth, url, { method = 'GET', body } = {}) {
  const checked = validatePublicHttpsUrl(url, { label: 'Tumblr API URL', maxLength: 2048 });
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
      const errDetail = (Array.isArray(data?.errors) && data.errors[0]?.detail)
        || data?.meta?.msg
        || safeText.slice(0, 240)
        || `HTTP ${res ? res.status : 0}`;
      return {
        ok: false,
        code: classifyHttpStatus(Number(res && res.status) || 0),
        status: Number(res && res.status) || 0,
        detail: `Tumblr API error (${res ? res.status : 0}): ${redactSecrets(errDetail, auth.secrets)}`,
      };
    }
    return { ok: true, status: Number(res.status) || 200, data, rawText: safeText };
  } catch (err) {
    if (err && err.code === 'response_too_large') {
      return { ok: false, code: 'invalid_response', detail: 'Tumblr API response exceeded 1 MiB limit.' };
    }
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMsg = redactSecrets((err && err.message) || 'Network error', auth.secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      detail: timedOut ? `Tumblr API request timed out after ${auth.timeoutMs}ms.` : `Tumblr API request failed: ${safeMsg.slice(0, 240)}`,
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
  const title = typeof meta.title === 'string' ? meta.title.trim() : '';
  if (title && (CONTROL_CHARS_RE.test(title) || countGraphemes(title) > 256)) {
    errors.push('platform_meta.title must be <= 256 characters without control characters.');
  }

  const state = meta.state !== undefined && meta.state !== null && meta.state !== ''
    ? String(meta.state).trim().toLowerCase()
    : 'published';
  if (!TUMBLR_STATES.includes(state)) {
    errors.push(`platform_meta.state must be one of: ${TUMBLR_STATES.join(', ')}.`);
  }

  let link = '';
  if (meta.link !== undefined && meta.link !== null && meta.link !== '') {
    const lCheck = validatePublicHttpsUrl(meta.link, { label: 'platform_meta.link' });
    if (!lCheck.ok) errors.push(lCheck.error);
    else link = lCheck.url;
  }

  const rawSource = meta.sourceUrl !== undefined ? meta.sourceUrl : meta.source_url;
  let sourceUrl = '';
  if (rawSource !== undefined && rawSource !== null && rawSource !== '') {
    const sCheck = validatePublicHttpsUrl(rawSource, { label: 'platform_meta.sourceUrl' });
    if (!sCheck.ok) errors.push(sCheck.error);
    else sourceUrl = sCheck.url;
  }

  // Media: up to 30 images OR 1 video
  const rawMedia = [];
  if (Array.isArray(post.mediaUrls)) {
    for (const u of post.mediaUrls) {
      if (typeof u === 'string' && u.trim()) rawMedia.push(u.trim());
    }
  }
  const single = typeof post.mediaUrl === 'string' && post.mediaUrl.trim()
    ? post.mediaUrl.trim()
    : (typeof post.media === 'string' && post.media.trim() ? post.media.trim() : '');
  if (single && !rawMedia.includes(single)) rawMedia.push(single);

  const images = [];
  const videos = [];
  for (const mUrl of rawMedia) {
    const mCheck = validatePublicHttpsUrl(mUrl, { label: 'Tumblr media URL' });
    if (!mCheck.ok) {
      errors.push(mCheck.error);
      continue;
    }
    if (VIDEO_EXT_RE.test(mCheck.url)) videos.push(mCheck.url);
    else images.push(mCheck.url);
  }
  if (videos.length > TUMBLR_MAX_VIDEOS) {
    errors.push(`Tumblr supports at most ${TUMBLR_MAX_VIDEOS} video per NPF post.`);
  }
  if (videos.length > 0 && images.length > 0) {
    errors.push('Tumblr NPF post must contain either up to 30 images OR 1 video, not both.');
  }
  if (images.length > TUMBLR_MAX_IMAGES) {
    errors.push(`Tumblr supports at most ${TUMBLR_MAX_IMAGES} images per post.`);
  }

  if (!VISIBLE_CHAR_RE.test(text) && !title && images.length === 0 && videos.length === 0 && !link) {
    errors.push('Tumblr post must contain text, title, link, or media.');
  }
  if (text && countGraphemes(text) > TUMBLR_MAX_CHARS) {
    errors.push(`Tumblr post exceeds ${TUMBLR_MAX_CHARS} characters (${countGraphemes(text)}).`);
  }

  const tags = [];
  const rawTags = meta.tags;
  if (rawTags !== undefined && rawTags !== null && rawTags !== '') {
    const tagList = typeof rawTags === 'string'
      ? rawTags.split(',').map((t) => t.trim()).filter(Boolean)
      : (Array.isArray(rawTags) ? rawTags : null);
    if (!tagList) {
      errors.push('platform_meta.tags must be an array of strings or comma-separated string.');
    } else if (tagList.length > TUMBLR_MAX_TAGS) {
      errors.push(`Tumblr supports at most ${TUMBLR_MAX_TAGS} tags.`);
    } else {
      for (const t of tagList) {
        if (typeof t !== 'string' || !t.trim() || CONTROL_CHARS_RE.test(t) || t.includes(',')) {
          errors.push('Tumblr tags must be non-empty strings without commas or control characters.');
          break;
        }
        const cleaned = t.trim().replace(/^#+/, '');
        if (countGraphemes(cleaned) > 140) {
          errors.push(`Tumblr tag "${cleaned.slice(0, 20)}..." exceeds 140 characters.`);
          break;
        }
        tags.push(cleaned);
      }
    }
  }

  const altTexts = Array.isArray(meta.alt_texts)
    ? meta.alt_texts.map((a) => (typeof a === 'string' ? a.trim() : ''))
    : (Array.isArray(post.alt_texts) ? post.alt_texts.map((a) => (typeof a === 'string' ? a.trim() : '')) : []);

  const blogOverride = typeof (meta.blog ?? meta.blog_identifier) === 'string'
    ? String(meta.blog ?? meta.blog_identifier).trim()
    : '';
  if (blogOverride && !BLOG_ID_RE.test(blogOverride)) {
    errors.push('platform_meta.blog must be a valid Tumblr blog hostname or identifier.');
  }

  if (errors.length) {
    return { ok: false, errors, error: errors[0] };
  }

  const content = buildNpfContent({
    title,
    text,
    images,
    video: videos[0] || '',
    link,
    altTexts,
  });

  return {
    ok: true,
    errors: [],
    normalized: {
      title,
      text,
      state,
      tags,
      link,
      sourceUrl,
      images,
      video: videos[0] || '',
      blogIdentifier: blogOverride,
      content,
    },
  };
}

async function publish(ctx, post) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, state: 'failed', platform: 'tumblr', code: 'auth_error', detail: 'Tumblr OAuth2 accessToken is required.' };
  }

  const check = validatePost(post);
  if (!check.ok) {
    return { ok: false, state: 'failed', platform: 'tumblr', code: 'invalid_post', detail: check.error, errors: check.errors };
  }

  const norm = check.normalized;
  const blogIdentifier = norm.blogIdentifier || auth.blogIdentifier;
  if (!blogIdentifier || !BLOG_ID_RE.test(blogIdentifier)) {
    return { ok: false, state: 'failed', platform: 'tumblr', code: 'invalid_config', detail: 'Valid Tumblr blogIdentifier is required.' };
  }

  const payload = {
    content: norm.content,
    state: norm.state,
  };
  if (norm.tags.length > 0) payload.tags = norm.tags.join(',');
  if (norm.sourceUrl) payload.source_url = norm.sourceUrl;

  const url = `${TUMBLR_API_BASE}/blog/${encodeURIComponent(blogIdentifier)}/posts`;
  const res = await tumblrFetchJson(auth, url, { method: 'POST', body: payload });
  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'tumblr', code: res.code, detail: res.detail };
  }

  const postId = String(res.data?.response?.id_string || res.data?.response?.id || '').trim();
  if (!postId) {
    return { ok: false, state: 'failed', platform: 'tumblr', code: 'invalid_response', detail: 'Tumblr API did not return a post ID.' };
  }

  const blogSlug = blogIdentifier.replace(/\.tumblr\.com$/i, '');
  const postUrl = `https://www.tumblr.com/${encodeURIComponent(blogSlug)}/${encodeURIComponent(postId)}`;
  return {
    ok: true,
    state: 'published',
    platform: 'tumblr',
    provider: 'oauth2:tumblr',
    provider_post_id: postId,
    provider_post_url: postUrl,
    detail: `Published Tumblr NPF post (${norm.state}) to ${blogIdentifier} | provider_post_id: ${postId}`,
    receipt: {
      post_id: postId,
      blog: blogIdentifier,
      state: norm.state,
      blocks_count: norm.content.length,
      tags: norm.tags,
    },
  };
}

async function fetchBlogs(ctx) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'tumblr', code: 'auth_error', detail: 'Tumblr OAuth2 accessToken is required.' };
  }
  const res = await tumblrFetchJson(auth, `${TUMBLR_API_BASE}/user/info`, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'tumblr', code: res.code, detail: res.detail };

  const rawBlogs = Array.isArray(res.data?.response?.user?.blogs) ? res.data.response.user.blogs : [];
  const blogs = rawBlogs.map((b) => ({
    id: String(b.uuid || b.name || ''),
    name: String(b.name || ''),
    title: String(b.title || b.name || ''),
    url: typeof b.url === 'string' ? b.url : null,
    primary: Boolean(b.primary),
    followers: typeof b.followers === 'number' ? b.followers : null,
    avatar: Array.isArray(b.avatar) && b.avatar[0]?.url ? b.avatar[0].url : null,
  }));

  return { ok: true, platform: 'tumblr', multiAdd: true, blogs };
}

function numOrNull(v) {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

async function fetchPostAnalytics(ctx, releaseId) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'tumblr', code: 'auth_error', detail: 'Tumblr OAuth2 accessToken is required.' };
  }
  const blogIdentifier = auth.blogIdentifier;
  if (!blogIdentifier || !BLOG_ID_RE.test(blogIdentifier)) {
    return { ok: false, platform: 'tumblr', code: 'invalid_config', detail: 'Valid Tumblr blogIdentifier is required for post analytics.' };
  }
  const cleanId = String(releaseId || '').trim();
  if (!/^\d{1,30}$/.test(cleanId)) {
    return { ok: false, platform: 'tumblr', code: 'invalid_post', detail: 'Valid numeric Tumblr post ID is required.' };
  }

  const url = `${TUMBLR_API_BASE}/blog/${encodeURIComponent(blogIdentifier)}/posts/${encodeURIComponent(cleanId)}?npf=true`;
  const res = await tumblrFetchJson(auth, url, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'tumblr', code: res.code, detail: res.detail };

  const postObj = res.data?.response || {};
  const notes = numOrNull(postObj.note_count);
  const likes = numOrNull(postObj.like_count);
  const reblogs = numOrNull(postObj.reblog_count);
  const replies = numOrNull(postObj.reply_count);

  return {
    ok: true,
    platform: 'tumblr',
    releaseId: cleanId,
    metrics: {
      impressions: null,
      views: null,
      notes,
      likes,
      reposts: reblogs,
      shares: reblogs,
      comments: replies,
      clicks: null,
      engagementRate: null,
    },
  };
}

async function triggerTool(ctx, method) {
  switch (method) {
    case 'fetchBlogs':
    case 'getBlogs':
      return fetchBlogs(ctx);
    default:
      return { ok: false, platform: 'tumblr', code: 'unsupported_tool', detail: `Unsupported Tumblr tool "${method}".` };
  }
}

const tumblrAdapter = Object.freeze({
  id: 'tumblr',
  name: 'Tumblr',
  label: 'Tumblr',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'standard',
  maxChars: TUMBLR_MAX_CHARS,
  limits: Object.freeze({
    maxChars: TUMBLR_MAX_CHARS,
    maxImages: TUMBLR_MAX_IMAGES,
    maxVideos: TUMBLR_MAX_VIDEOS,
    maxTags: TUMBLR_MAX_TAGS,
  }),
  requiredScopes: Object.freeze(['basic', 'write', 'offline_access']),
  oauthConfig: Object.freeze({
    authorizeUrl: 'https://www.tumblr.com/oauth2/authorize',
    tokenUrl: 'https://api.tumblr.com/v2/oauth2/token',
    pkce: false,
    multiAdd: true,
  }),
  platformMetaSchema: Object.freeze({
    type: 'object',
    additionalProperties: false,
    properties: {
      blog: { type: 'string', maxLength: 128, title: 'Target Blog Identifier' },
      title: { type: 'string', maxLength: 256, title: 'Post Title (NPF Heading)' },
      tags: { type: 'array', items: { type: 'string', maxLength: 140 }, maxItems: TUMBLR_MAX_TAGS, title: 'Tags (max 30)' },
      state: { type: 'string', enum: [...TUMBLR_STATES], title: 'Post State' },
      link: { type: 'string', format: 'uri', maxLength: 2048, title: 'Attached Link URL (NPF Link Block)' },
      sourceUrl: { type: 'string', format: 'uri', maxLength: 2048, title: 'Source Attribution URL' },
      alt_texts: { type: 'array', items: { type: 'string', maxLength: 1000 }, maxItems: TUMBLR_MAX_IMAGES, title: 'Image Alt Texts' },
    },
  }),
  buildNpfContent,
  validatePost,
  publish,
  fetchBlogs,
  triggerTool,
  fetchPostAnalytics,
});

module.exports = tumblrAdapter;
