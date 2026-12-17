'use strict';

// PZ-058: Self-Hosted /r/:slug Shortlinks + Click Analytics (Zero PII) + BYOK Shortener Adapters
// Supports local /r/:slug redirector plus BYOK Dub, Short.io, Kutt, and LinkDrip.

const crypto = require('node:crypto');
const dns = require('node:dns');
const { validatePublicHttpsUrl, verifyPublicDnsHost } = require('./direct-publishers');

const SHORTLINK_PROVIDERS = Object.freeze(['local', 'dub', 'shortio', 'kutt', 'linkdrip']);
const RESERVED_SLUGS = new Set(['api', 'admin', 'health', 'oauth', 'mcp', 'share', 'login', 'register', 'r']);
const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const MAX_LINKS_PER_WORKSPACE = 5000;

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(9).toString('hex')}`;
}

function generateSlug(length = 7) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += BASE62[bytes[i] % BASE62.length];
  }
  return out;
}

function validateTargetUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: 'target_url is required.' };
  }
  const s = rawUrl.trim();
  if (s.length > 2048 || /[\u0000-\u001F\u007F\\]/.test(s)) {
    return { ok: false, error: 'target_url contains invalid control characters or exceeds 2048 chars.' };
  }
  let u;
  try {
    u = new URL(s);
  } catch {
    return { ok: false, error: 'target_url must be a valid http(s) URL.' };
  }
  if (!['http:', 'https:'].includes(u.protocol)) {
    return { ok: false, error: 'target_url must use http:// or https://.' };
  }
  if (u.username || u.password) {
    return { ok: false, error: 'target_url must not contain embedded credentials.' };
  }
  return { ok: true, url: u.href };
}

function validateSlug(rawSlug) {
  if (rawSlug === undefined || rawSlug === null || rawSlug === '') return { ok: true, slug: null };
  if (typeof rawSlug !== 'string') return { ok: false, error: 'slug must be a string.' };
  const s = rawSlug.trim();
  if (!/^[A-Za-z0-9_-]{3,48}$/.test(s)) {
    return { ok: false, error: 'slug must be 3-48 alphanumeric, hyphen, or underscore characters.' };
  }
  if (RESERVED_SLUGS.has(s.toLowerCase())) {
    return { ok: false, error: `slug "${s}" is reserved.` };
  }
  return { ok: true, slug: s };
}

function hashUserAgent(userAgent, dateStr = new Date().toISOString().slice(0, 10)) {
  const ua = String(userAgent || 'unknown').slice(0, 300);
  // Daily rotating salted hash prevents cross-day fingerprinting & stores zero raw PII/IP
  return crypto.createHash('sha256').update(`omni-ua:${dateStr}:${ua}`).digest('hex').slice(0, 16);
}

function sanitizeReferrer(rawRef) {
  if (typeof rawRef !== 'string' || !rawRef.trim()) return '';
  try {
    const u = new URL(rawRef.trim());
    if (!['http:', 'https:'].includes(u.protocol)) return '';
    return `${u.origin}${u.pathname}`.slice(0, 200);
  } catch {
    return '';
  }
}

function sanitizeCountry(rawCountry) {
  const c = String(rawCountry || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : '';
}

async function createByokExternalShortUrl({ provider, targetUrl, slug, apiKey, domain, fetchImpl, lookupImpl }) {
  const cleanKey = typeof apiKey === 'string' ? apiKey.trim() : '';
  if (!cleanKey) {
    throw new Error(`provider_api_key is required when provider is "${provider}".`);
  }
  const fn = fetchImpl || globalThis.fetch;
  const dnsLookup = lookupImpl || ((host, o) => dns.promises.lookup(host, o));

  let endpoint = '';
  let headers = { 'Content-Type': 'application/json' };
  let body = {};

  if (provider === 'dub') {
    endpoint = 'https://api.dub.co/links';
    headers.Authorization = `Bearer ${cleanKey}`;
    body = { url: targetUrl, ...(slug ? { key: slug } : {}), ...(domain ? { domain } : {}) };
  } else if (provider === 'shortio') {
    endpoint = 'https://api.short.io/links';
    headers.Authorization = cleanKey;
    body = { originalURL: targetUrl, ...(slug ? { path: slug } : {}), ...(domain ? { domain } : {}) };
  } else if (provider === 'kutt') {
    const base = domain ? `https://${String(domain).replace(/^https?:\/\//i, '').replace(/\/+$/, '')}` : 'https://kutt.it';
    const check = validatePublicHttpsUrl(`${base}/api/v2/links`, { label: 'Kutt endpoint' });
    if (!check.ok) throw new Error(check.error);
    endpoint = check.url;
    headers['X-API-KEY'] = cleanKey;
    body = { target: targetUrl, ...(slug ? { customurl: slug } : {}) };
  } else if (provider === 'linkdrip') {
    endpoint = 'https://api.linkdrip.com/v1/links';
    headers.Authorization = `Bearer ${cleanKey}`;
    body = { destination: targetUrl, ...(slug ? { slug } : {}), ...(domain ? { domain } : {}) };
  } else {
    throw new Error(`Unsupported shortlink provider: ${provider}`);
  }

  const dnsCheck = await verifyPublicDnsHost(endpoint, dnsLookup);
  if (!dnsCheck.ok) throw new Error(dnsCheck.error);

  const res = await fn(endpoint, {
    method: 'POST',
    redirect: 'error',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  if (!res || !res.ok) {
    throw new Error(`${provider} shortener returned HTTP ${res ? res.status : 'unknown'}.`);
  }
  const data = await res.json().catch(() => ({}));
  const shortUrl = data.shortLink || data.shortURL || data.link || data.short_url || data.url || '';
  const valid = validateTargetUrl(shortUrl);
  if (!valid.ok) {
    throw new Error(`${provider} shortener did not return a valid short URL.`);
  }
  return valid.url;
}

function hydrateShortLink(row, baseOrigin = '') {
  if (!row) return null;
  const localPath = `/r/${row.slug}`;
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    post_id: row.post_id ?? null,
    slug: row.slug,
    short_url: row.external_short_url || (baseOrigin ? `${baseOrigin.replace(/\/+$/, '')}${localPath}` : localPath),
    local_path: localPath,
    target_url: row.target_url,
    provider: row.provider || 'local',
    external_short_url: row.external_short_url || null,
    clicks_count: Number(row.clicks_count || 0),
    created_at: row.created_at,
  };
}

async function createShortLink(db, {
  workspaceId,
  postId = null,
  targetUrl,
  slug = null,
  provider = 'local',
  providerApiKey = null,
  domain = null,
  baseOrigin = '',
  fetchImpl,
  lookupImpl,
}) {
  const urlCheck = validateTargetUrl(targetUrl);
  if (!urlCheck.ok) throw new Error(urlCheck.error);
  const cleanProvider = typeof provider === 'string' ? provider.trim().toLowerCase() : 'local';
  if (!SHORTLINK_PROVIDERS.includes(cleanProvider)) {
    throw new Error(`provider must be one of: ${SHORTLINK_PROVIDERS.join(', ')}`);
  }
  const slugCheck = validateSlug(slug);
  if (!slugCheck.ok) throw new Error(slugCheck.error);

  const count = db.prepare('SELECT COUNT(*) AS n FROM short_links WHERE workspace_id = ?').get(workspaceId).n;
  if (count >= MAX_LINKS_PER_WORKSPACE) {
    throw new Error(`Maximum of ${MAX_LINKS_PER_WORKSPACE} short links reached for this workspace.`);
  }

  let finalSlug = slugCheck.slug;
  if (!finalSlug) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const cand = generateSlug(7);
      if (!db.prepare('SELECT 1 FROM short_links WHERE slug = ?').get(cand)) {
        finalSlug = cand;
        break;
      }
    }
    if (!finalSlug) finalSlug = generateSlug(10);
  } else if (db.prepare('SELECT 1 FROM short_links WHERE slug = ?').get(finalSlug)) {
    const err = new Error(`Shortlink slug "${finalSlug}" is already taken.`);
    err.status = 409;
    throw err;
  }

  let externalShortUrl = null;
  if (cleanProvider !== 'local') {
    externalShortUrl = await createByokExternalShortUrl({
      provider: cleanProvider,
      targetUrl: urlCheck.url,
      slug: slugCheck.slug,
      apiKey: providerApiKey,
      domain,
      fetchImpl,
      lookupImpl,
    });
  }

  const id = makeId('sl');
  const nowIso = new Date().toISOString();
  const cleanPostId = Number.isInteger(postId) && postId > 0 ? postId : null;

  db.prepare(
    `INSERT INTO short_links (
       id, workspace_id, post_id, slug, target_url, provider,
       external_short_url, clicks_count, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`
  ).run(id, workspaceId, cleanPostId, finalSlug, urlCheck.url, cleanProvider, externalShortUrl, nowIso);

  const row = db.prepare('SELECT * FROM short_links WHERE id = ?').get(id);
  return hydrateShortLink(row, baseOrigin);
}

function listShortLinks(db, workspaceId, { baseOrigin = '', limit = 100, offset = 0 } = {}) {
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 100));
  const safeOffset = Math.max(0, Number(offset) || 0);
  const total = db.prepare('SELECT COUNT(*) AS n FROM short_links WHERE workspace_id = ?').get(workspaceId).n;
  const rows = db.prepare(
    `SELECT * FROM short_links WHERE workspace_id = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`
  ).all(workspaceId, safeLimit, safeOffset);
  return {
    short_links: rows.map((r) => hydrateShortLink(r, baseOrigin)),
    total,
  };
}

function deleteShortLink(db, id) {
  const res = db.prepare('DELETE FROM short_links WHERE id = ?').run(id);
  return res.changes > 0;
}

function getShortLinkStats(db, id, { baseOrigin = '', limit = 50 } = {}) {
  const row = db.prepare('SELECT * FROM short_links WHERE id = ?').get(id);
  if (!row) return null;
  const recentClicks = db.prepare(
    `SELECT referrer, user_agent_hash, country, clicked_at
     FROM short_link_clicks WHERE short_link_id = ?
     ORDER BY id DESC LIMIT ?`
  ).all(row.id, Math.min(200, Math.max(1, Number(limit) || 50)));
  return {
    short_link: hydrateShortLink(row, baseOrigin),
    clicks_count: Number(row.clicks_count || 0),
    recent_clicks: recentClicks,
  };
}

function recordClickAndResolve(db, slug, { referrer = '', userAgent = '', country = '', now = new Date() } = {}) {
  const cleanSlug = typeof slug === 'string' ? slug.trim() : '';
  if (!cleanSlug || !/^[A-Za-z0-9_-]{3,48}$/.test(cleanSlug)) return null;
  const row = db.prepare('SELECT * FROM short_links WHERE slug = ?').get(cleanSlug);
  if (!row) return null;
  const targetCheck = validateTargetUrl(row.target_url);
  if (!targetCheck.ok) return null;

  const nowDate = now instanceof Date ? now : new Date();
  const clickedAt = nowDate.toISOString();
  const uaHash = hashUserAgent(userAgent, clickedAt.slice(0, 10));
  const cleanRef = sanitizeReferrer(referrer);
  const cleanCountry = sanitizeCountry(country);

  db.prepare(
    `INSERT INTO short_link_clicks (short_link_id, referrer, user_agent_hash, country, clicked_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(row.id, cleanRef, uaHash, cleanCountry, clickedAt);
  db.prepare('UPDATE short_links SET clicks_count = clicks_count + 1 WHERE id = ?').run(row.id);

  return {
    id: row.id,
    slug: row.slug,
    target_url: targetCheck.url,
    clicks_count: Number(row.clicks_count || 0) + 1,
  };
}

module.exports = {
  SHORTLINK_PROVIDERS,
  validateTargetUrl,
  validateSlug,
  hashUserAgent,
  createShortLink,
  listShortLinks,
  deleteShortLink,
  getShortLinkStats,
  recordClickAndResolve,
};
