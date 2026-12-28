'use strict';

// PZ-058: Self-Hosted /r/:slug Shortlinks + Click Analytics (Zero PII) + BYOK Shortener Adapters
// Supports local /r/:slug redirector plus BYOK Dub, Short.io, Kutt, and LinkDrip.

const crypto = require('node:crypto');
const dns = require('node:dns');
const { validatePublicHttpsUrl, verifyPublicDnsHost } = require('./direct-publishers');
const { safeFetch } = require('./pinned-fetch');

const SHORTLINK_PROVIDERS = Object.freeze(['local', 'dub', 'shortio', 'kutt', 'linkdrip']);
const RESERVED_SLUGS = new Set(['api', 'admin', 'health', 'oauth', 'mcp', 'share', 'login', 'register', 'r']);
const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const MAX_LINKS_PER_WORKSPACE = 5000;
const MAX_ROWS_PER_WORKSPACE = 25000; // with the endings of deleted links, which stay reserved
const KEEP_DELETED_DAYS = 30;
const MAX_NAME = 120;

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

function cleanName(raw) {
  if (raw === undefined || raw === null) return '';
  if (typeof raw !== 'string') throw new Error('name must be a string.');
  return [...raw.replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, MAX_NAME).join('');
}

// Only the id the browser gave this contact. A name, a number or an email never comes here.
function cleanContactId(raw) {
  if (raw === undefined || raw === null || raw === '') return '';
  if (typeof raw !== 'string' && typeof raw !== 'number') throw new Error('contact_id must be a contact id.');
  const id = String(raw).trim();
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) throw new Error('contact_id must be a contact id.');
  return id;
}

// A short address that opens another short address of this server could go round in circles.
function checkTarget(targetUrl, baseOrigin) {
  const check = validateTargetUrl(targetUrl);
  if (!check.ok) throw new Error(check.error);
  const u = new URL(check.url);
  if (baseOrigin && /^\/r\//.test(u.pathname) && u.host === new URL(baseOrigin).host) {
    throw new Error('This address is already a short link.');
  }
  return check.url;
}

// Two endings that differ only in capital letters would be mixed up by everyone who types them.
function findSlug(db, slug) {
  return db.prepare('SELECT id, workspace_id, slug, deleted_at FROM short_links WHERE slug = ? COLLATE NOCASE LIMIT 1').get(slug);
}

function hashUserAgent(userAgent, dateStr = new Date().toISOString().slice(0, 10)) {
  const ua = String(userAgent || 'unknown').slice(0, 300);
  // Daily rotating salted hash prevents cross-day fingerprinting & stores zero raw PII/IP
  return crypto.createHmac('sha256', process.env.JWT_SECRET || 'omni-ua').update(`omni-ua:${dateStr}:${ua}`).digest('hex').slice(0, 16);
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
  const fn = safeFetch(fetchImpl || globalThis.fetch);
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
    name: row.name || '',
    contact_id: row.contact_id || '',
    last_clicked_at: row.last_clicked_at || null,
  };
}

// The ending of a deleted link may be used again by the workspace it belonged to, and by nobody else:
// posts and messages that still carry it must not start to open a stranger's page.
function freeOwnSlug(db, slug, workspaceId, ownId = '') {
  const row = findSlug(db, slug);
  if (!row || row.id === ownId) return;
  if (row.deleted_at && row.workspace_id === workspaceId) {
    db.prepare('DELETE FROM short_links WHERE id = ?').run(row.id);
    return;
  }
  const err = new Error(`Shortlink slug "${slug}" is already taken.`);
  err.status = 409;
  throw err;
}

// After 30 days nothing is left of a deleted link but its ending.
function tidyDeleted(db, workspaceId, now = new Date()) {
  const old = new Date(now.getTime() - KEEP_DELETED_DAYS * 86400000).toISOString();
  const rows = db.prepare("SELECT id FROM short_links WHERE workspace_id = ? AND deleted_at < ? AND target_url != ''").all(workspaceId, old);
  for (const { id } of rows) {
    db.prepare('DELETE FROM short_link_clicks WHERE short_link_id = ?').run(id);
    db.prepare("UPDATE short_links SET target_url = '', name = '', contact_id = '', post_id = NULL, external_short_url = NULL, clicks_count = 0 WHERE id = ?").run(id);
  }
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
  name = '',
  contactId = '',
  fetchImpl,
  lookupImpl,
}) {
  const urlCheck = { url: checkTarget(targetUrl, baseOrigin) };
  const linkName = cleanName(name);
  const linkContact = cleanContactId(contactId);
  const cleanProvider = typeof provider === 'string' ? provider.trim().toLowerCase() : 'local';
  if (!SHORTLINK_PROVIDERS.includes(cleanProvider)) {
    throw new Error(`provider must be one of: ${SHORTLINK_PROVIDERS.join(', ')}`);
  }
  const slugCheck = validateSlug(slug);
  if (!slugCheck.ok) throw new Error(slugCheck.error);

  tidyDeleted(db, workspaceId);
  const count = db.prepare('SELECT COUNT(*) AS n, COUNT(deleted_at) AS gone FROM short_links WHERE workspace_id = ?').get(workspaceId);
  if (count.n - count.gone >= MAX_LINKS_PER_WORKSPACE || count.n >= MAX_ROWS_PER_WORKSPACE) {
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
  } else {
    freeOwnSlug(db, finalSlug, workspaceId);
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
       external_short_url, clicks_count, created_at, name, contact_id
     ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
  ).run(id, workspaceId, cleanPostId, finalSlug, urlCheck.url, cleanProvider, externalShortUrl, nowIso, linkName, linkContact);

  const row = db.prepare('SELECT * FROM short_links WHERE id = ?').get(id);
  return hydrateShortLink(row, baseOrigin);
}

function listShortLinks(db, workspaceId, { baseOrigin = '', limit = 100, offset = 0 } = {}) {
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 100));
  const safeOffset = Math.max(0, Number(offset) || 0);
  const total = db.prepare('SELECT COUNT(*) AS n FROM short_links WHERE workspace_id = ? AND deleted_at IS NULL').get(workspaceId).n;
  const rows = db.prepare(
    `SELECT * FROM short_links WHERE workspace_id = ? AND deleted_at IS NULL ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`
  ).all(workspaceId, safeLimit, safeOffset);
  return {
    short_links: rows.map((r) => hydrateShortLink(r, baseOrigin)),
    total,
  };
}

function updateShortLink(db, id, patch = {}, { baseOrigin = '' } = {}) {
  const row = db.prepare('SELECT * FROM short_links WHERE id = ? AND deleted_at IS NULL').get(id);
  if (!row) return null;
  const set = {};
  if (Object.hasOwn(patch, 'name')) set.name = cleanName(patch.name);
  if (Object.hasOwn(patch, 'contact_id')) set.contact_id = cleanContactId(patch.contact_id);
  if (Object.hasOwn(patch, 'post_id')) set.post_id = Number.isInteger(patch.post_id) && patch.post_id > 0 ? patch.post_id : null;
  if (Object.hasOwn(patch, 'target_url')) {
    if (row.provider !== 'local') throw new Error('The target of this link is kept by the other service. Change it there.');
    set.target_url = checkTarget(patch.target_url, baseOrigin);
  }
  if (Object.hasOwn(patch, 'slug') && patch.slug !== row.slug) {
    const check = validateSlug(patch.slug);
    if (!check.ok || !check.slug) throw new Error(check.error || 'slug must be 3-48 alphanumeric, hyphen, or underscore characters.');
    if (row.provider !== 'local') throw new Error('The ending of this link is kept by the other service. Change it there.');
    freeOwnSlug(db, check.slug, row.workspace_id, row.id);
    set.slug = check.slug;
  }
  const keys = Object.keys(set);
  if (!keys.length) throw new Error('Provide at least one field to update.');
  db.prepare(`UPDATE short_links SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).run(...keys.map((k) => set[k]), row.id);
  return hydrateShortLink(db.prepare('SELECT * FROM short_links WHERE id = ?').get(row.id), baseOrigin);
}

function deleteShortLink(db, id, now = new Date()) {
  return db.prepare('UPDATE short_links SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL').run(now.toISOString(), id).changes > 0;
}

function restoreShortLink(db, id, { baseOrigin = '' } = {}) {
  const row = db.prepare("SELECT * FROM short_links WHERE id = ? AND deleted_at IS NOT NULL AND target_url != ''").get(id);
  if (!row) return null;
  db.prepare('UPDATE short_links SET deleted_at = NULL WHERE id = ?').run(id);
  return hydrateShortLink(row, baseOrigin);
}

function getShortLinkStats(db, id, { baseOrigin = '', limit = 50, days = 0, offsetMinutes = 0 } = {}) {
  const row = db.prepare('SELECT * FROM short_links WHERE id = ? AND deleted_at IS NULL').get(id);
  if (!row) return null;
  const recentClicks = db.prepare(
    `SELECT referrer, user_agent_hash, country, clicked_at
     FROM short_link_clicks WHERE short_link_id = ?
     ORDER BY id DESC LIMIT ?`
  ).all(row.id, Math.min(200, Math.max(1, Number(limit) || 50)));
  const out = {
    short_link: hydrateShortLink(row, baseOrigin),
    clicks_count: Number(row.clicks_count || 0),
    recent_clicks: recentClicks,
  };
  const span = Math.min(366, Math.max(0, Math.floor(Number(days) || 0)));
  if (span) {
    // Days are days of the person who looks, not of the server.
    const shift = Math.min(840, Math.max(-840, Math.round(Number(offsetMinutes) || 0)));
    out.days = db.prepare(
      `SELECT date(clicked_at, ?) AS day, COUNT(*) AS clicks FROM short_link_clicks
       WHERE short_link_id = ? AND date(clicked_at, ?) > date('now', ?, ?) GROUP BY day ORDER BY day`
    ).all(`${shift} minutes`, row.id, `${shift} minutes`, `${shift} minutes`, `-${span} days`);
    const from = new Map();
    db.prepare("SELECT referrer, COUNT(*) AS n FROM short_link_clicks WHERE short_link_id = ? AND referrer != '' GROUP BY referrer").all(row.id)
      .forEach((r) => { const host = new URL(r.referrer).hostname.replace(/^www\./, ''); from.set(host, (from.get(host) || 0) + r.n); });
    out.sources = [...from].map(([site, clicks]) => ({ site, clicks })).sort((a, b) => b.clicks - a.clicks).slice(0, 5);
  }
  return out;
}

function recordClickAndResolve(db, slug, { referrer = '', userAgent = '', country = '', now = new Date(), count = true } = {}) {
  const cleanSlug = typeof slug === 'string' ? slug.trim() : '';
  if (!cleanSlug || !/^[A-Za-z0-9_-]{3,48}$/.test(cleanSlug)) return null;
  const row = db.prepare('SELECT * FROM short_links WHERE slug = ? AND deleted_at IS NULL').get(cleanSlug);
  if (!row) return null;
  const targetCheck = validateTargetUrl(row.target_url);
  if (!targetCheck.ok) return null;

  const counted = typeof count === 'function' ? count(row.id) : count;
  if (counted) {
    const clickedAt = (now instanceof Date ? now : new Date()).toISOString();
    db.prepare(
      `INSERT INTO short_link_clicks (short_link_id, referrer, user_agent_hash, country, clicked_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(row.id, sanitizeReferrer(referrer), hashUserAgent(userAgent, clickedAt.slice(0, 10)), sanitizeCountry(country), clickedAt);
    db.prepare('UPDATE short_links SET clicks_count = clicks_count + 1, last_clicked_at = ? WHERE id = ?').run(clickedAt, row.id);
  }

  return {
    id: row.id,
    slug: row.slug,
    target_url: targetCheck.url,
    clicks_count: Number(row.clicks_count || 0) + (counted ? 1 : 0),
  };
}

module.exports = {
  SHORTLINK_PROVIDERS,
  validateTargetUrl,
  validateSlug,
  hashUserAgent,
  createShortLink,
  listShortLinks,
  updateShortLink,
  deleteShortLink,
  restoreShortLink,
  getShortLinkStats,
  recordClickAndResolve,
};
