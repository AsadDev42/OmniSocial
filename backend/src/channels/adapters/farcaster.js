'use strict';

// OmniSocial Channel Adapter: Farcaster / Warpcast via Neynar $0 Managed Signer (PZ-017)
// Supports 800-char casts, multi-part threads (`publishThreadItem`, `postComment`),
// multi-channel posting (`channels` / `subreddit`), image & link embeds (max 2,
// images only — no video), `searchChannels` & managed signer tools, and cast
// analytics (`fetchPostAnalytics`).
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

const NEYNAR_API_BASE = 'https://api.neynar.com/v2/farcaster';
const FARCASTER_MAX_CHARS = 800;
const FARCASTER_MAX_EMBEDS = 2;
const FARCASTER_MAX_CHANNELS = 5;

const CHANNEL_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
const CAST_HASH_RE = /^0x[0-9a-fA-F]{40}$/;
const VIDEO_EXT_RE = /\.(?:mp4|mov|m4v|webm|avi|mkv)(?:$|[?#])/i;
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
  const apiKey = [src.apiKey, src.neynarApiKey, creds.apiKey, creds.neynarApiKey]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const signerUuid = [src.signerUuid, src.signer_uuid, src.accessToken, creds.signerUuid, creds.signer_uuid, creds.accessToken]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const username = [src.username, src.handle, creds.username, creds.handle]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim().replace(/^@+/, '') || '';
  return {
    apiKey,
    signerUuid,
    username,
    fetchImpl: typeof src.fetchImpl === 'function' ? src.fetchImpl : globalThis.fetch,
    lookupImpl: typeof src.lookupImpl === 'function' ? src.lookupImpl : null,
    timeoutMs: clampTimeout(src.timeoutMs),
    onBeforeSend: typeof src.onBeforeSend === 'function' ? src.onBeforeSend : null,
    secrets: [apiKey, signerUuid].filter(Boolean),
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
      out.push({ text: item, embeds: [] });
    } else if (item && typeof item === 'object' && typeof item.text === 'string' && VISIBLE_CHAR_RE.test(item.text)) {
      const embeds = [];
      if (typeof item.media === 'string' && item.media.trim()) embeds.push(item.media.trim());
      if (Array.isArray(item.embeds)) {
        for (const e of item.embeds) {
          const u = typeof e === 'string' ? e.trim() : (e && typeof e.url === 'string' ? e.url.trim() : '');
          if (u && !embeds.includes(u)) embeds.push(u);
        }
      }
      out.push({ text: item.text, embeds });
    }
  }
  return out;
}

async function neynarFetchJson(auth, url, { method = 'GET', body } = {}) {
  const checked = validatePublicHttpsUrl(url, { label: 'Neynar API URL', maxLength: 2048 });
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
        'x-api-key': auth.apiKey,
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
        detail: `Farcaster (Neynar) API error (${res ? res.status : 0}): ${redactSecrets(msg, auth.secrets)}`,
      };
    }
    return { ok: true, status: Number(res.status) || 200, data, rawText: safeText };
  } catch (err) {
    if (err && err.code === 'response_too_large') {
      return { ok: false, code: 'invalid_response', detail: 'Farcaster (Neynar) response exceeded 1 MiB limit.' };
    }
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMsg = redactSecrets((err && err.message) || 'Network error', auth.secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      detail: timedOut ? `Farcaster request timed out after ${auth.timeoutMs}ms.` : `Farcaster request failed: ${safeMsg.slice(0, 240)}`,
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
    errors.push('Farcaster cast text cannot be empty.');
  } else {
    const len = countGraphemes(text);
    if (len > FARCASTER_MAX_CHARS) {
      errors.push(`Farcaster cast exceeds ${FARCASTER_MAX_CHARS} characters (${len}).`);
    }
  }

  // Channels (accept Postiz `subreddit[]`, `channels[]`, or `channel_id`)
  const rawChannels = meta.channels !== undefined
    ? meta.channels
    : (meta.subreddit !== undefined ? meta.subreddit : (meta.channel_id ? [meta.channel_id] : []));
  const channelList = typeof rawChannels === 'string'
    ? rawChannels.split(',').map((s) => s.trim()).filter(Boolean)
    : (Array.isArray(rawChannels) ? rawChannels : null);

  const channels = [];
  if (channelList === null) {
    errors.push('platform_meta.channels must be an array of Farcaster channel IDs.');
  } else if (channelList.length > FARCASTER_MAX_CHANNELS) {
    errors.push(`Farcaster supports at most ${FARCASTER_MAX_CHANNELS} target channels per cast batch.`);
  } else {
    for (const ch of channelList) {
      const id = typeof ch === 'string'
        ? ch.trim().replace(/^\/+/, '')
        : (ch && typeof ch === 'object' ? String(ch.id || ch.value || '').trim().replace(/^\/+/, '') : '');
      if (!id || !CHANNEL_ID_RE.test(id)) {
        errors.push(`Invalid Farcaster channel ID "${id}".`);
        break;
      }
      if (!channels.includes(id)) channels.push(id);
    }
  }

  // Embeds & images (max 2, images/links only — reject video files)
  const rawEmbeds = [];
  if (Array.isArray(post.mediaUrls)) {
    for (const u of post.mediaUrls) if (typeof u === 'string' && u.trim()) rawEmbeds.push(u.trim());
  }
  const singleMedia = typeof post.mediaUrl === 'string' && post.mediaUrl.trim()
    ? post.mediaUrl.trim()
    : (typeof post.media === 'string' && post.media.trim() ? post.media.trim() : '');
  if (singleMedia && !rawEmbeds.includes(singleMedia)) rawEmbeds.push(singleMedia);
  if (Array.isArray(meta.embeds)) {
    for (const e of meta.embeds) {
      const u = typeof e === 'string' ? e.trim() : (e && typeof e.url === 'string' ? e.url.trim() : '');
      if (u && !rawEmbeds.includes(u)) rawEmbeds.push(u);
    }
  }
  if (rawEmbeds.length > FARCASTER_MAX_EMBEDS) {
    errors.push(`Farcaster supports at most ${FARCASTER_MAX_EMBEDS} embeds per cast.`);
  }
  const embeds = [];
  for (const u of rawEmbeds) {
    if (VIDEO_EXT_RE.test(u)) {
      errors.push('Farcaster adapter supports image and HTTPS link embeds only (video files are not supported).');
      break;
    }
    const checked = validatePublicHttpsUrl(u, { label: 'Farcaster embed URL' });
    if (!checked.ok) {
      errors.push(checked.error);
      break;
    }
    embeds.push({ url: checked.url });
  }

  let parentHash = '';
  if (meta.parent_hash !== undefined && meta.parent_hash !== null && meta.parent_hash !== '') {
    const ph = String(meta.parent_hash).trim();
    if (!CAST_HASH_RE.test(ph)) {
      errors.push('platform_meta.parent_hash must be a valid 0x-prefixed 40-hex Farcaster cast hash.');
    } else {
      parentHash = ph;
    }
  }

  const threadItems = parseThreadItemsList(post.thread_items);
  for (let i = 0; i < threadItems.length; i++) {
    const tLen = countGraphemes(threadItems[i].text);
    if (tLen > FARCASTER_MAX_CHARS) {
      errors.push(`Farcaster thread item #${i + 1} exceeds ${FARCASTER_MAX_CHARS} characters (${tLen}).`);
    }
    if (threadItems[i].embeds.length > FARCASTER_MAX_EMBEDS) {
      errors.push(`Farcaster thread item #${i + 1} exceeds ${FARCASTER_MAX_EMBEDS} embeds.`);
    }
    for (const eu of threadItems[i].embeds) {
      if (VIDEO_EXT_RE.test(eu)) {
        errors.push(`Farcaster thread item #${i + 1} cannot attach video files.`);
        break;
      }
      const ec = validatePublicHttpsUrl(eu, { label: `Farcaster thread item #${i + 1} embed` });
      if (!ec.ok) {
        errors.push(ec.error);
        break;
      }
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
      channels,
      embeds,
      parentHash,
      idem: typeof meta.idem === 'string' && !CONTROL_CHARS_RE.test(meta.idem) ? meta.idem.trim().slice(0, 64) : '',
      threadItems,
    },
  };
}

function buildCastUrl(hash, username) {
  if (username) {
    return `https://warpcast.com/${encodeURIComponent(username)}/${encodeURIComponent(hash.slice(0, 10))}`;
  }
  return `https://warpcast.com/~/conversations/${encodeURIComponent(hash)}`;
}

async function publishThreadItem(ctx, parentHash, item) {
  const auth = resolveAuth(ctx);
  if (!auth.apiKey || !auth.signerUuid) {
    return { ok: false, state: 'failed', platform: 'farcaster', code: 'auth_error', detail: 'Farcaster requires Neynar apiKey and managed signerUuid.' };
  }
  const cleanParent = String(parentHash || '').trim();
  if (!CAST_HASH_RE.test(cleanParent)) {
    return { ok: false, state: 'failed', platform: 'farcaster', code: 'invalid_post', detail: 'Valid 0x-prefixed Farcaster parent cast hash is required.' };
  }
  const normItem = typeof item === 'string' ? { text: item, embeds: [] } : (item || {});
  const text = typeof normItem.text === 'string' ? normItem.text : '';
  if (!VISIBLE_CHAR_RE.test(text)) {
    return { ok: false, state: 'failed', platform: 'farcaster', code: 'caption_empty', detail: 'Farcaster reply cast text cannot be empty.' };
  }
  if (countGraphemes(text) > FARCASTER_MAX_CHARS) {
    return { ok: false, state: 'failed', platform: 'farcaster', code: 'caption_too_long', detail: `Farcaster reply exceeds ${FARCASTER_MAX_CHARS} characters.` };
  }

  const embeds = [];
  const rawEmbeds = Array.isArray(normItem.embeds) ? normItem.embeds : (normItem.media ? [normItem.media] : []);
  if (rawEmbeds.length > FARCASTER_MAX_EMBEDS) {
    return { ok: false, state: 'failed', platform: 'farcaster', code: 'invalid_post', detail: `Farcaster supports at most ${FARCASTER_MAX_EMBEDS} embeds per cast.` };
  }
  for (const e of rawEmbeds) {
    const urlStr = typeof e === 'string' ? e : e?.url;
    if (VIDEO_EXT_RE.test(String(urlStr || ''))) {
      return { ok: false, state: 'failed', platform: 'farcaster', code: 'invalid_post', detail: 'Farcaster embeds support images/links only.' };
    }
    const c = validatePublicHttpsUrl(urlStr, { label: 'Farcaster reply embed URL' });
    if (!c.ok) return { ok: false, state: 'failed', platform: 'farcaster', code: 'invalid_post', detail: c.error };
    embeds.push({ url: c.url });
  }

  const body = {
    signer_uuid: auth.signerUuid,
    text,
    parent: cleanParent,
    ...(embeds.length ? { embeds } : {}),
  };
  const res = await neynarFetchJson(auth, `${NEYNAR_API_BASE}/cast`, { method: 'POST', body });
  if (!res.ok) return { ok: false, state: 'failed', platform: 'farcaster', code: res.code, detail: res.detail };

  const hash = String(res.data?.cast?.hash || '').trim();
  if (!hash) {
    return { ok: false, state: 'failed', platform: 'farcaster', code: 'invalid_response', detail: 'Neynar did not return a cast hash.' };
  }
  const authorHandle = res.data?.cast?.author?.username || auth.username;
  const postUrl = buildCastUrl(hash, authorHandle);
  return {
    ok: true,
    state: 'published',
    platform: 'farcaster',
    provider: 'neynar:farcaster',
    provider_post_id: hash,
    provider_post_url: postUrl,
    detail: `Published Farcaster thread reply | provider_post_id: ${hash}`,
    receipt: { hash, parent_hash: cleanParent },
  };
}

async function postComment(ctx, postId, text) {
  return publishThreadItem(ctx, postId, { text });
}

async function publish(ctx, post) {
  const auth = resolveAuth(ctx);
  if (!auth.apiKey || !auth.signerUuid) {
    return { ok: false, state: 'failed', platform: 'farcaster', code: 'auth_error', detail: 'Farcaster requires Neynar apiKey and managed signerUuid.' };
  }

  const check = validatePost(post);
  if (!check.ok) {
    return { ok: false, state: 'failed', platform: 'farcaster', code: 'invalid_post', detail: check.error, errors: check.errors };
  }

  const norm = check.normalized;
  const targetChannels = norm.channels.length > 0 ? norm.channels : [null];
  const castHashes = [];
  let primaryHash = '';
  let primaryAuthor = auth.username;

  for (const channelId of targetChannels) {
    const body = {
      signer_uuid: auth.signerUuid,
      text: norm.text,
      ...(norm.embeds.length ? { embeds: norm.embeds } : {}),
      ...(channelId ? { channel_id: channelId } : {}),
      ...(norm.parentHash ? { parent: norm.parentHash } : {}),
      ...(norm.idem ? { idem: channelId ? `${norm.idem}:${channelId}` : norm.idem } : {}),
    };
    const res = await neynarFetchJson(auth, `${NEYNAR_API_BASE}/cast`, { method: 'POST', body });
    if (!res.ok) {
      return { ok: false, state: 'failed', platform: 'farcaster', code: res.code, detail: res.detail };
    }
    const hash = String(res.data?.cast?.hash || '').trim();
    if (!hash) {
      return { ok: false, state: 'failed', platform: 'farcaster', code: 'invalid_response', detail: 'Neynar did not return a cast hash.' };
    }
    if (!primaryHash) {
      primaryHash = hash;
      primaryAuthor = res.data?.cast?.author?.username || auth.username;
    }
    castHashes.push({ channel_id: channelId, hash });
  }

  const delayMins = Number(post.thread_delay_minutes || 0);
  const threadHashes = [];
  if (delayMins <= 0 && norm.threadItems.length > 0) {
    let prevHash = primaryHash;
    for (const item of norm.threadItems) {
      const r = await publishThreadItem(ctx, prevHash, item);
      if (r.ok) {
        threadHashes.push(r.provider_post_id);
        prevHash = r.provider_post_id;
      } else {
        break;
      }
    }
  }

  const postUrl = buildCastUrl(primaryHash, primaryAuthor);
  return {
    ok: true,
    state: 'published',
    platform: 'farcaster',
    provider: 'neynar:farcaster',
    provider_post_id: primaryHash,
    provider_post_url: postUrl,
    detail: `Published Farcaster cast${norm.channels.length ? ` to ${norm.channels.length} channel(s)` : ''}${threadHashes.length ? ` + ${threadHashes.length} thread cast(s)` : ''} | provider_post_id: ${primaryHash}`,
    receipt: {
      hash: primaryHash,
      casts: castHashes,
      thread_hashes: threadHashes,
      embeds_count: norm.embeds.length,
    },
  };
}

async function searchChannels(ctx, query = '') {
  const auth = resolveAuth(ctx);
  if (!auth.apiKey) {
    return { ok: false, platform: 'farcaster', code: 'auth_error', detail: 'Neynar apiKey is required to search Farcaster channels.' };
  }
  const q = String(query || '').trim();
  if (!q || CONTROL_CHARS_RE.test(q) || q.length > 100) {
    return { ok: false, platform: 'farcaster', code: 'validation_error', detail: 'Channel search query must be 1-100 characters.' };
  }
  const url = `${NEYNAR_API_BASE}/channel/search?q=${encodeURIComponent(q)}&limit=20`;
  const res = await neynarFetchJson(auth, url, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'farcaster', code: res.code, detail: res.detail };

  const raw = Array.isArray(res.data?.channels) ? res.data.channels : [];
  const channels = raw.map((ch) => ({
    id: String(ch.id || ''),
    name: String(ch.name || ch.id || ''),
    description: typeof ch.description === 'string' ? ch.description : '',
    imageUrl: typeof ch.image_url === 'string' ? ch.image_url : null,
    followerCount: typeof ch.follower_count === 'number' ? ch.follower_count : null,
    url: typeof ch.url === 'string' ? ch.url : null,
  }));
  return { ok: true, platform: 'farcaster', channels };
}

async function getSignerStatus(ctx) {
  const auth = resolveAuth(ctx);
  if (!auth.apiKey || !auth.signerUuid) {
    return { ok: false, platform: 'farcaster', code: 'auth_error', detail: 'Neynar apiKey and signerUuid are required.' };
  }
  const url = `${NEYNAR_API_BASE}/signer?signer_uuid=${encodeURIComponent(auth.signerUuid)}`;
  const res = await neynarFetchJson(auth, url, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'farcaster', code: res.code, detail: res.detail };
  return {
    ok: true,
    platform: 'farcaster',
    status: String(res.data?.status || 'unknown'),
    approved: res.data?.status === 'approved',
    fid: typeof res.data?.fid === 'number' ? res.data.fid : null,
    approvalUrl: typeof res.data?.signer_approval_url === 'string' ? res.data.signer_approval_url : null,
  };
}

function numOrNull(v) {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

async function fetchPostAnalytics(ctx, releaseId) {
  const auth = resolveAuth(ctx);
  if (!auth.apiKey) {
    return { ok: false, platform: 'farcaster', code: 'auth_error', detail: 'Neynar apiKey is required for cast analytics.' };
  }
  const cleanHash = String(releaseId || '').trim();
  if (!CAST_HASH_RE.test(cleanHash)) {
    return { ok: false, platform: 'farcaster', code: 'invalid_post', detail: 'Valid 0x-prefixed Farcaster cast hash is required.' };
  }
  const url = `${NEYNAR_API_BASE}/cast?identifier=${encodeURIComponent(cleanHash)}&type=hash`;
  const res = await neynarFetchJson(auth, url, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'farcaster', code: res.code, detail: res.detail };

  const cast = res.data?.cast || {};
  const likes = numOrNull(cast.reactions?.likes_count);
  const recasts = numOrNull(cast.reactions?.recasts_count);
  const replies = numOrNull(cast.replies?.count);

  return {
    ok: true,
    platform: 'farcaster',
    releaseId: cleanHash,
    metrics: {
      impressions: null,
      views: null,
      likes,
      reposts: recasts,
      shares: recasts,
      comments: replies,
      clicks: null,
      engagementRate: null,
    },
  };
}

async function triggerTool(ctx, method, params = {}) {
  switch (method) {
    case 'searchChannels':
      return searchChannels(ctx, params.query || params.q || '');
    case 'getSignerStatus':
      return getSignerStatus(ctx);
    default:
      return { ok: false, platform: 'farcaster', code: 'unsupported_tool', detail: `Unsupported Farcaster tool "${method}".` };
  }
}

const farcasterAdapter = Object.freeze({
  id: 'farcaster',
  aliases: Object.freeze(['farcaster', 'warpcast', 'wrapcast']),
  name: 'Farcaster',
  label: 'Farcaster (Warpcast)',
  tier: 2,
  authMode: 'web3_signer',
  editorMode: 'plain',
  maxChars: FARCASTER_MAX_CHARS,
  limits: Object.freeze({
    maxChars: FARCASTER_MAX_CHARS,
    maxEmbeds: FARCASTER_MAX_EMBEDS,
    maxChannels: FARCASTER_MAX_CHANNELS,
    supportsVideo: false,
  }),
  requiredScopes: Object.freeze(['signer:write', 'cast:write', 'channel:read']),
  oauthConfig: Object.freeze({
    mode: 'neynar_managed_signer',
    signerCreateUrl: `${NEYNAR_API_BASE}/signer`,
    signerStatusUrl: `${NEYNAR_API_BASE}/signer`,
    sponsorSignersSupported: true,
    pkce: false,
    cost: '$0/mo (Neynar free managed signer)',
  }),
  platformMetaSchema: Object.freeze({
    type: 'object',
    additionalProperties: false,
    properties: {
      channels: { type: 'array', items: { type: 'string', maxLength: 64 }, maxItems: FARCASTER_MAX_CHANNELS, title: 'Farcaster Channel IDs' },
      channel_id: { type: 'string', maxLength: 64, title: 'Single Farcaster Channel ID' },
      embeds: { type: 'array', items: { type: 'string', format: 'uri', maxLength: 2048 }, maxItems: FARCASTER_MAX_EMBEDS, title: 'Image or Link Embeds (max 2)' },
      parent_hash: { type: 'string', maxLength: 42, title: 'Reply-To Cast Hash (0x...)' },
      idem: { type: 'string', maxLength: 64, title: 'Idempotency Key' },
    },
  }),
  validatePost,
  publish,
  publishThreadItem,
  postComment,
  searchChannels,
  getSignerStatus,
  triggerTool,
  fetchPostAnalytics,
});

module.exports = farcasterAdapter;
