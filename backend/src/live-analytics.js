'use strict';

// Phase 4 Live Analytics Engine:
//   - PZ-106: Account-Level Multi-Platform Analytics (11 Platforms) + Prev-Period Deltas & Splits
//   - PZ-107: Post-Level Analytics (26 Platforms) + Shortlink Click Merge
//   - PZ-108: GitHub Repository Stars & Forks Analytics (SSRF-Safe REST Sync + Velocity Trends)
//
// Core Guarantees:
//   - Honest Metrics Rule: Unknown/unconnected/missing metrics ALWAYS stay `null` (rendered as `—`),
//     NEVER fabricated zeroes! Only genuine 0 readings reported by a connected source remain `0`.
//   - SSRF & Secret Hygiene: All outbound fetches enforce public HTTPS host validation + DNS check +
//     `redirect: 'error'` + 1 MiB response cap, and redact decrypted OAuth tokens / GitHub PATs on error.
//   - Zero external runtime dependencies (Node built-ins + existing crypto-box / direct-publishers).

const crypto = require('node:crypto');
const dns = require('node:dns');
const { encryptToken, decryptToken } = require('./crypto-box');
const {
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('./direct-publishers');

function redactSecrets(text, secrets = []) {
  let out = String(text ?? '');
  const ordered = [...new Set(secrets.filter((s) => typeof s === 'string' && s.length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const secret of ordered) {
    if (out.includes(secret)) {
      out = out.split(secret).join('[redacted]');
    }
  }
  return out;
}

const LIVE_ANALYTICS_MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS analytics_channel_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
  platform TEXT NOT NULL,
  account_handle TEXT NOT NULL DEFAULT '',
  snapshot_date TEXT NOT NULL,
  followers INTEGER,
  impressions INTEGER,
  reach INTEGER,
  engagements INTEGER,
  profile_views INTEGER,
  clicks INTEGER,
  posts_count INTEGER,
  breakdown_json TEXT NOT NULL DEFAULT '{}',
  extra_metrics_json TEXT NOT NULL DEFAULT '{}',
  source TEXT NOT NULL DEFAULT 'live_adapter',
  synced_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (workspace_id, platform, account_handle, snapshot_date)
);
CREATE INDEX IF NOT EXISTS idx_analytics_chan_ws_date
  ON analytics_channel_snapshots(workspace_id, snapshot_date DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_chan_ws_plat
  ON analytics_channel_snapshots(workspace_id, platform, snapshot_date DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_chan_conn
  ON analytics_channel_snapshots(connection_id, snapshot_date DESC);

CREATE TABLE IF NOT EXISTS analytics_post_metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
  platform TEXT NOT NULL,
  external_post_id TEXT NOT NULL DEFAULT '',
  impressions INTEGER,
  reach INTEGER,
  likes INTEGER,
  comments INTEGER,
  shares INTEGER,
  saves INTEGER,
  clicks INTEGER,
  engagement_rate REAL,
  media_metrics_json TEXT NOT NULL DEFAULT '{}',
  source TEXT NOT NULL DEFAULT 'live_adapter',
  synced_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (workspace_id, post_id, platform)
);
CREATE INDEX IF NOT EXISTS idx_analytics_post_ws_post
  ON analytics_post_metrics(workspace_id, post_id);
CREATE INDEX IF NOT EXISTS idx_analytics_post_ws_plat
  ON analytics_post_metrics(workspace_id, platform, synced_at DESC);

CREATE TABLE IF NOT EXISTS github_repos (
  id TEXT PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  owner TEXT NOT NULL,
  repo TEXT NOT NULL,
  full_name TEXT NOT NULL,
  html_url TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  pat_enc TEXT,
  stars_count INTEGER,
  forks_count INTEGER,
  watchers_count INTEGER,
  open_issues_count INTEGER,
  default_branch TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT '',
  last_synced_at TEXT,
  last_error TEXT NOT NULL DEFAULT '',
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (workspace_id, full_name COLLATE NOCASE)
);
CREATE INDEX IF NOT EXISTS idx_github_repos_ws
  ON github_repos(workspace_id, created_at DESC);

CREATE TABLE IF NOT EXISTS github_star_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  repo_id TEXT NOT NULL REFERENCES github_repos(id) ON DELETE CASCADE,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  snapshot_date TEXT NOT NULL,
  stars_count INTEGER NOT NULL,
  forks_count INTEGER NOT NULL,
  watchers_count INTEGER,
  open_issues_count INTEGER,
  stars_delta INTEGER,
  forks_delta INTEGER,
  synced_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (repo_id, snapshot_date)
);
CREATE INDEX IF NOT EXISTS idx_github_snaps_repo_date
  ON github_star_snapshots(repo_id, snapshot_date ASC);
CREATE INDEX IF NOT EXISTS idx_github_snaps_ws_date
  ON github_star_snapshots(workspace_id, snapshot_date DESC);
`;

const ALLOWED_PERIODS = Object.freeze([7, 30, 90]);
const DISPLAY_NULL_CHAR = '—';
const MAX_GITHUB_REPOS_PER_WORKSPACE = 50;
const MAX_UPSTREAM_BYTES = 1024 * 1024; // 1 MiB cap on external API payloads
const DEFAULT_FETCH_TIMEOUT_MS = 10000;
const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F-\u009F]/;

// PZ-106: Exact 11 account-level analytics platforms
const ACCOUNT_PLATFORM_SPECS = Object.freeze({
  instagram: Object.freeze({
    id: 'instagram',
    label: 'Instagram',
    periods: Object.freeze([7, 30]),
    supportsPrevDelta: true,
    apiBase: 'https://graph.facebook.com',
  }),
  instagram_standalone: Object.freeze({
    id: 'instagram_standalone',
    label: 'Instagram Standalone',
    periods: Object.freeze([7, 30]),
    supportsPrevDelta: true,
    apiBase: 'https://graph.instagram.com',
  }),
  facebook: Object.freeze({
    id: 'facebook',
    label: 'Facebook Page',
    periods: Object.freeze([7, 30, 90]),
    supportsPrevDelta: true,
    apiBase: 'https://graph.facebook.com',
  }),
  linkedin: Object.freeze({
    id: 'linkedin',
    label: 'LinkedIn',
    periods: Object.freeze([7, 30, 90]),
    supportsPrevDelta: true,
    apiBase: 'https://api.linkedin.com',
  }),
  linkedin_page: Object.freeze({
    id: 'linkedin_page',
    label: 'LinkedIn Page',
    periods: Object.freeze([7, 30, 90]),
    supportsPrevDelta: true,
    apiBase: 'https://api.linkedin.com',
  }),
  youtube: Object.freeze({
    id: 'youtube',
    label: 'YouTube',
    periods: Object.freeze([7, 30, 90]),
    supportsPrevDelta: true,
    apiBase: 'https://youtubeanalytics.googleapis.com',
  }),
  tiktok: Object.freeze({
    id: 'tiktok',
    label: 'TikTok',
    periods: Object.freeze([7, 30]),
    supportsPrevDelta: true,
    apiBase: 'https://open.tiktokapis.com',
  }),
  tiktok_business: Object.freeze({
    id: 'tiktok_business',
    label: 'TikTok Business',
    periods: Object.freeze([7, 30]),
    supportsPrevDelta: true,
    apiBase: 'https://business-api.tiktok.com',
  }),
  threads: Object.freeze({
    id: 'threads',
    label: 'Threads',
    periods: Object.freeze([7, 30]),
    supportsPrevDelta: true,
    apiBase: 'https://graph.threads.net',
  }),
  pinterest: Object.freeze({
    id: 'pinterest',
    label: 'Pinterest',
    periods: Object.freeze([7, 30, 90]),
    supportsPrevDelta: true,
    apiBase: 'https://api.pinterest.com',
  }),
  gbp: Object.freeze({
    id: 'gbp',
    label: 'Google Business Profile',
    periods: Object.freeze([7, 30, 90]),
    supportsPrevDelta: true,
    apiBase: 'https://businessprofileperformance.googleapis.com',
  }),
});

const ACCOUNT_ANALYTICS_PLATFORMS = Object.freeze(Object.keys(ACCOUNT_PLATFORM_SPECS));

// PZ-107: 26 post-level analytics platforms (11 account platforms + 15 additional social/community/blog networks)
const POST_ANALYTICS_PLATFORMS = Object.freeze([
  ...ACCOUNT_ANALYTICS_PLATFORMS,
  'x',
  'reddit',
  'bluesky',
  'mastodon',
  'lemmy',
  'farcaster',
  'vk',
  'devto',
  'hashnode',
  'listmonk',
  'tumblr',
  'dribbble',
  'telegram',
  'discord',
  'wordpress',
]);

const POST_PLATFORM_SET = new Set(POST_ANALYTICS_PLATFORMS);

const PLATFORM_ALIAS_MAP = Object.freeze({
  instagram: 'instagram',
  instagram_fb: 'instagram',
  'instagram-fb': 'instagram',
  'instagram fb': 'instagram',
  ig: 'instagram',
  insta: 'instagram',
  instagram_standalone: 'instagram_standalone',
  'instagram-standalone': 'instagram_standalone',
  'instagram standalone': 'instagram_standalone',
  facebook: 'facebook',
  facebook_page: 'facebook',
  'facebook-page': 'facebook',
  'facebook page': 'facebook',
  fb: 'facebook',
  fb_page: 'facebook',
  'fb page': 'facebook',
  linkedin: 'linkedin',
  linkedin_profile: 'linkedin',
  'linkedin-profile': 'linkedin',
  'linkedin profile': 'linkedin',
  linkedin_personal: 'linkedin',
  'linkedin-personal': 'linkedin',
  'linkedin personal': 'linkedin',
  li: 'linkedin',
  linkedin_page: 'linkedin_page',
  'linkedin-page': 'linkedin_page',
  'linkedin page': 'linkedin_page',
  li_page: 'linkedin_page',
  youtube: 'youtube',
  yt: 'youtube',
  tiktok: 'tiktok',
  tt: 'tiktok',
  tiktok_business: 'tiktok_business',
  'tiktok-business': 'tiktok_business',
  'tiktok business': 'tiktok_business',
  threads: 'threads',
  pinterest: 'pinterest',
  gbp: 'gbp',
  gmb: 'gbp',
  google_business_profile: 'gbp',
  'google-business-profile': 'gbp',
  'google business profile': 'gbp',
  google_my_business: 'gbp',
  // Additional post-level platforms
  x: 'x',
  twitter: 'x',
  'x (twitter)': 'x',
  'x-byo': 'x',
  x_byo: 'x',
  reddit: 'reddit',
  bluesky: 'bluesky',
  bsky: 'bluesky',
  mastodon: 'mastodon',
  lemmy: 'lemmy',
  farcaster: 'farcaster',
  warpcast: 'farcaster',
  vk: 'vk',
  vkontakte: 'vk',
  devto: 'devto',
  'dev.to': 'devto',
  'dev-to': 'devto',
  dev_to: 'devto',
  hashnode: 'hashnode',
  listmonk: 'listmonk',
  tumblr: 'tumblr',
  dribbble: 'dribbble',
  telegram: 'telegram',
  'telegram channel': 'telegram',
  telegram_channel: 'telegram',
  discord: 'discord',
  wordpress: 'wordpress',
  wp: 'wordpress',
});

const CHANNEL_FLOW_METRICS = Object.freeze([
  'impressions',
  'reach',
  'engagements',
  'profile_views',
  'clicks',
  'posts_count',
]);

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(9).toString('hex')}`;
}

function makeHttpError(status, message, code = null) {
  const err = new Error(message);
  err.status = status;
  if (code) err.code = code;
  return err;
}

function normalizePlatformKey(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  if (Object.hasOwn(PLATFORM_ALIAS_MAP, cleaned)) return PLATFORM_ALIAS_MAP[cleaned];
  const snake = cleaned.replace(/[()]/g, ' ').replace(/[\s.-]+/g, '_').replace(/^_+|_+$/g, '');
  if (Object.hasOwn(PLATFORM_ALIAS_MAP, snake)) return PLATFORM_ALIAS_MAP[snake];
  return snake;
}

function normalizeAccountPlatform(raw) {
  const key = normalizePlatformKey(raw);
  return Object.hasOwn(ACCOUNT_PLATFORM_SPECS, key) ? key : null;
}

function normalizePostPlatform(raw) {
  const key = normalizePlatformKey(raw);
  return POST_PLATFORM_SET.has(key) ? key : null;
}

function parsePeriod(raw, fallback = 30) {
  if (raw === undefined || raw === null || raw === '') return fallback;
  const s = typeof raw === 'number' ? String(raw) : (typeof raw === 'string' ? raw.trim().replace(/d$/i, '') : '');
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return ALLOWED_PERIODS.includes(n) ? n : null;
}

function toIsoDate(input) {
  const dt = input instanceof Date ? input : (input ? new Date(input) : new Date());
  if (Number.isNaN(dt.getTime())) return new Date().toISOString().slice(0, 10);
  return dt.toISOString().slice(0, 10);
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const dt = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === value;
}

function shiftIsoDate(isoDate, deltaDays) {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

function daysBetweenIsoDates(startIso, endIso) {
  const a = Date.parse(`${startIso}T00:00:00Z`);
  const b = Date.parse(`${endIso}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}

function computePeriodRanges(period, now = new Date()) {
  const anchor = toIsoDate(now);
  const currentEnd = anchor;
  const currentStart = shiftIsoDate(anchor, -(period - 1));
  const previousEnd = shiftIsoDate(currentStart, -1);
  const previousStart = shiftIsoDate(previousEnd, -(period - 1));
  return { currentStart, currentEnd, previousStart, previousEnd };
}

// Honest Metrics Rule helpers: preserve genuine 0, NEVER turn missing/null/undefined into 0!
function toNullableInt(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'boolean') return null;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) return null;
    return Math.round(value);
  }
  if (typeof value === 'string') {
    const t = value.trim();
    if (!/^\d+(?:\.\d+)?$/.test(t)) return null;
    const n = Number(t);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
  }
  return null;
}

function toNullableFloat(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'boolean') return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
  }
  if (typeof value === 'string') {
    const t = value.trim();
    if (!/^-?\d+(?:\.\d+)?$/.test(t)) return null;
    const n = Number(t);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
  }
  return null;
}

function formatHonestMetric(value) {
  if (value === null || value === undefined || (typeof value === 'number' && !Number.isFinite(value))) {
    return DISPLAY_NULL_CHAR;
  }
  return value;
}

function safeJsonParse(raw, fallback) {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function computePeriodDelta(current, previous) {
  const cur = (typeof current === 'number' && Number.isFinite(current)) ? current : null;
  const prev = (typeof previous === 'number' && Number.isFinite(previous)) ? previous : null;
  if (cur === null || prev === null) {
    return {
      current: cur,
      previous: prev,
      delta: null,
      deltaPct: null,
      direction: null,
    };
  }
  const delta = Math.round((cur - prev) * 100) / 100;
  let deltaPct = null;
  if (prev > 0) {
    deltaPct = Math.round(((cur - prev) / prev) * 10000) / 100;
  } else if (prev === 0 && cur === 0) {
    deltaPct = 0;
  } else {
    // Growth % from a 0 baseline is mathematically undefined — keep null honestly
    deltaPct = null;
  }
  const direction = delta > 0 ? 'up' : (delta < 0 ? 'down' : 'flat');
  return { current: cur, previous: prev, delta, deltaPct, direction };
}

function computeEngagementRate(engagements, impressions, reach) {
  if (engagements === null || engagements === undefined) return null;
  const denom = (typeof impressions === 'number' && impressions > 0)
    ? impressions
    : ((typeof reach === 'number' && reach > 0) ? reach : null);
  if (!denom) return null;
  return Math.round((engagements / denom) * 10000) / 100;
}

async function readResponseJsonCapped(res, maxBytes = MAX_UPSTREAM_BYTES) {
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
          throw makeHttpError(502, `Upstream response exceeded ${maxBytes} byte cap.`);
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
    }
    const text = Buffer.concat(chunks).toString('utf8');
    try {
      return text ? JSON.parse(text) : {};
    } catch {
      return {};
    }
  }
  if (res && typeof res.text === 'function') {
    const text = await res.text();
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw makeHttpError(502, `Upstream response exceeded ${maxBytes} byte cap.`);
    }
    try {
      return text ? JSON.parse(text) : {};
    } catch {
      return {};
    }
  }
  if (res && typeof res.json === 'function') {
    return res.json().catch(() => ({}));
  }
  return {};
}

async function safeJsonFetch(url, {
  method = 'GET',
  headers = {},
  fetchImpl,
  lookupImpl,
  timeoutMs = DEFAULT_FETCH_TIMEOUT_MS,
  secrets = [],
  allowedOrigin = null,
} = {}) {
  const urlCheck = validatePublicHttpsUrl(url, { label: 'Analytics upstream URL' });
  if (!urlCheck.ok) {
    throw makeHttpError(400, urlCheck.error, 'SSRF_BLOCKED');
  }
  const parsed = new URL(urlCheck.url);
  if (allowedOrigin && parsed.origin !== allowedOrigin) {
    throw makeHttpError(400, `Upstream URL origin "${parsed.origin}" is not allowed.`, 'SSRF_BLOCKED');
  }
  const dnsLookup = lookupImpl || ((host, o) => dns.promises.lookup(host, o));
  const dnsCheck = await verifyPublicDnsHost(urlCheck.url, dnsLookup);
  if (!dnsCheck.ok) {
    throw makeHttpError(400, dnsCheck.error, 'SSRF_BLOCKED');
  }
  const fn = fetchImpl || globalThis.fetch;
  if (typeof fn !== 'function') {
    throw makeHttpError(500, 'Fetch implementation is unavailable.');
  }
  let res;
  try {
    res = await fn(urlCheck.url, {
      method,
      redirect: 'error',
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const safeMsg = redactSecrets(err && err.message ? err.message : 'Upstream network error', secrets);
    throw makeHttpError(502, `Upstream request failed: ${safeMsg}`, 'UPSTREAM_NETWORK_ERROR');
  }
  const status = Number(res && res.status) || 0;
  const data = await readResponseJsonCapped(res);
  return { ok: Boolean(res && res.ok), status, data, headers: res && res.headers };
}

// ---------------------------------------------------------------------------
// PZ-106: Account-Level Analytics Aggregator (11 Platforms)
// ---------------------------------------------------------------------------

function normalizeSnapshotRecord(raw, fallbackDate) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw makeHttpError(400, 'Snapshot record must be an object.');
  }
  const platform = normalizeAccountPlatform(raw.platform);
  if (!platform) {
    throw makeHttpError(
      400,
      `Unsupported account analytics platform "${raw.platform || ''}". Supported: ${ACCOUNT_ANALYTICS_PLATFORMS.join(', ')}.`
    );
  }
  const snapshotDate = raw.snapshot_date || raw.date || fallbackDate;
  if (!isValidIsoDate(snapshotDate)) {
    throw makeHttpError(400, 'snapshot_date must be a valid YYYY-MM-DD date.');
  }
  const handle = typeof raw.account_handle === 'string'
    ? raw.account_handle.trim().slice(0, 120)
    : (typeof raw.account === 'string' ? raw.account.trim().slice(0, 120) : '');
  const connectionId = Number.isInteger(raw.connection_id) && raw.connection_id > 0 ? raw.connection_id : null;
  const breakdownObj = raw.breakdown && typeof raw.breakdown === 'object' && !Array.isArray(raw.breakdown)
    ? raw.breakdown
    : (typeof raw.breakdown_json === 'string' ? safeJsonParse(raw.breakdown_json, {}) : {});
  const extraObj = raw.extra_metrics && typeof raw.extra_metrics === 'object' && !Array.isArray(raw.extra_metrics)
    ? raw.extra_metrics
    : (typeof raw.extra_metrics_json === 'string' ? safeJsonParse(raw.extra_metrics_json, {}) : {});
  const source = typeof raw.source === 'string' && raw.source.trim()
    ? raw.source.trim().slice(0, 32)
    : 'live_adapter';

  return {
    connection_id: connectionId,
    platform,
    account_handle: handle,
    snapshot_date: snapshotDate,
    followers: toNullableInt(raw.followers),
    impressions: toNullableInt(raw.impressions),
    reach: toNullableInt(raw.reach),
    engagements: toNullableInt(raw.engagements ?? raw.engagement),
    profile_views: toNullableInt(raw.profile_views ?? raw.profileViews),
    clicks: toNullableInt(raw.clicks),
    posts_count: toNullableInt(raw.posts_count ?? raw.postsCount),
    breakdown_json: JSON.stringify(breakdownObj),
    extra_metrics_json: JSON.stringify(extraObj),
    source,
  };
}

function upsertChannelSnapshots(db, workspaceId, snapshots, { now = new Date() } = {}) {
  if (!Array.isArray(snapshots)) {
    throw makeHttpError(400, 'snapshots must be an array.');
  }
  const fallbackDate = toIsoDate(now);
  const syncedAt = (now instanceof Date ? now : new Date()).toISOString();
  const stmt = db.prepare(
    `INSERT INTO analytics_channel_snapshots (
       workspace_id, connection_id, platform, account_handle, snapshot_date,
       followers, impressions, reach, engagements, profile_views, clicks, posts_count,
       breakdown_json, extra_metrics_json, source, synced_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(workspace_id, platform, account_handle, snapshot_date) DO UPDATE SET
       connection_id = COALESCE(excluded.connection_id, analytics_channel_snapshots.connection_id),
       followers = COALESCE(excluded.followers, analytics_channel_snapshots.followers),
       impressions = COALESCE(excluded.impressions, analytics_channel_snapshots.impressions),
       reach = COALESCE(excluded.reach, analytics_channel_snapshots.reach),
       engagements = COALESCE(excluded.engagements, analytics_channel_snapshots.engagements),
       profile_views = COALESCE(excluded.profile_views, analytics_channel_snapshots.profile_views),
       clicks = COALESCE(excluded.clicks, analytics_channel_snapshots.clicks),
       posts_count = COALESCE(excluded.posts_count, analytics_channel_snapshots.posts_count),
       breakdown_json = excluded.breakdown_json,
       extra_metrics_json = excluded.extra_metrics_json,
       source = excluded.source,
       synced_at = excluded.synced_at,
       updated_at = excluded.updated_at`
  );

  const saved = [];
  for (const item of snapshots) {
    const rec = normalizeSnapshotRecord(item, fallbackDate);
    stmt.run(
      workspaceId,
      rec.connection_id,
      rec.platform,
      rec.account_handle,
      rec.snapshot_date,
      rec.followers,
      rec.impressions,
      rec.reach,
      rec.engagements,
      rec.profile_views,
      rec.clicks,
      rec.posts_count,
      rec.breakdown_json,
      rec.extra_metrics_json,
      rec.source,
      syncedAt,
      syncedAt
    );
    saved.push({
      ...rec,
      workspace_id: workspaceId,
      synced_at: syncedAt,
    });
  }
  return saved;
}

/* A connection is one account. After its user name changed, a day can have a row under the old and one under the new name:
   the newest one counts, and all days belong to the name of today. */
function oneRowPerAccount(db, workspaceId, rows) {
  const names = new Map(db.prepare('SELECT id, handle FROM social_connections WHERE workspace_id = ?').all(workspaceId).map((c) => [c.id, String(c.handle || '').trim()]));
  const best = new Map();
  for (const row of rows) {
    if (row.connection_id === null || !names.get(row.connection_id)) continue;
    const key = `${row.connection_id}\n${row.platform}\n${row.snapshot_date}`, had = best.get(key);
    if (!had || String(row.synced_at || '') >= String(had.synced_at || '')) best.set(key, row);
  }
  const kept = new Set(best.values());
  return rows.filter((row) => row.connection_id === null || !names.get(row.connection_id) || kept.has(row))
    .map((row) => (kept.has(row) ? { ...row, account_handle: names.get(row.connection_id) } : row));
}

function aggregateWindowMetrics(rows) {
  // Followers is a stock metric: take the latest non-null value per (platform, account_handle) and sum across channels.
  const latestFollowersByChannel = new Map();
  for (const row of rows) {
    if (row.followers !== null && row.followers !== undefined) {
      const key = `${row.platform}\n${String(row.account_handle || '').toLowerCase()}`;
      const prev = latestFollowersByChannel.get(key);
      if (!prev || row.snapshot_date >= prev.date) {
        latestFollowersByChannel.set(key, { date: row.snapshot_date, val: Number(row.followers) });
      }
    }
  }
  const followers = latestFollowersByChannel.size > 0
    ? [...latestFollowersByChannel.values()].reduce((acc, item) => acc + item.val, 0)
    : null;

  const totals = { followers };
  for (const key of CHANNEL_FLOW_METRICS) {
    let sum = 0;
    let count = 0;
    for (const row of rows) {
      if (row[key] !== null && row[key] !== undefined) {
        sum += Number(row[key]);
        count += 1;
      }
    }
    totals[key] = count > 0 ? sum : null;
  }
  totals.engagement_rate = computeEngagementRate(totals.engagements, totals.impressions, totals.reach);
  return totals;
}

function mergeBreakdowns(rows) {
  const dims = new Map(); // dimName -> Map(bucket -> sum)
  for (const row of rows) {
    const parsed = safeJsonParse(row.breakdown_json, {});
    for (const [dimName, bucketMap] of Object.entries(parsed)) {
      if (!bucketMap || typeof bucketMap !== 'object' || Array.isArray(bucketMap)) continue;
      if (!dims.has(dimName)) dims.set(dimName, new Map());
      const target = dims.get(dimName);
      for (const [bucket, val] of Object.entries(bucketMap)) {
        const n = toNullableFloat(val);
        if (n === null || n < 0) continue;
        target.set(bucket, (target.get(bucket) || 0) + n);
      }
    }
  }
  const out = {};
  for (const [dimName, bucketMap] of dims.entries()) {
    const total = [...bucketMap.values()].reduce((a, b) => a + b, 0);
    const items = [...bucketMap.entries()]
      .map(([label, value]) => ({
        label,
        value: Math.round(value * 100) / 100,
        sharePct: total > 0 ? Math.round((value / total) * 10000) / 100 : null,
      }))
      .sort((a, b) => b.value - a.value);
    out[dimName] = {
      total: Math.round(total * 100) / 100,
      displayMode: items.length <= 4 ? 'share_bars' : 'ranked_list',
      items,
    };
  }
  return out;
}

function queryTopPosts(db, workspaceId, {
  platform = null,
  startDate = null,
  endDate = null,
  limit = 10,
} = {}) {
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const where = ['m.workspace_id = ?'];
  const params = [workspaceId];
  if (platform) {
    where.push('m.platform = ?');
    params.push(platform);
  }
  if (startDate && endDate) {
    where.push(
      `((p.date != '' AND p.date BETWEEN ? AND ?) OR (p.date = '' AND substr(m.synced_at, 1, 10) BETWEEN ? AND ?))`
    );
    params.push(startDate, endDate, startDate, endDate);
  }

  // Safely check if short_links table exists (always present on full DB, guarded for partial DBs)
  const hasShortLinks = Boolean(
    db.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'short_links'`).get()
  );

  const sql = hasShortLinks
    ? `SELECT m.*,
              p.text AS post_text, p.date AS post_date, p.time AS post_time,
              p.status AS post_status, p.account AS post_account, p.release_id AS post_release_id,
              sl.link_count AS shortlink_count, sl.sl_clicks AS shortlink_clicks
       FROM analytics_post_metrics m
       JOIN posts p ON p.id = m.post_id
       LEFT JOIN (
         SELECT post_id, COUNT(*) AS link_count, SUM(clicks_count) AS sl_clicks
         FROM short_links
         WHERE workspace_id = ? AND post_id IS NOT NULL AND deleted_at IS NULL
         GROUP BY post_id
       ) sl ON sl.post_id = m.post_id
       WHERE ${where.join(' AND ')}
       ORDER BY (
         COALESCE(m.likes, 0) + COALESCE(m.comments, 0) + COALESCE(m.shares, 0) +
         COALESCE(m.saves, 0) + COALESCE(m.clicks, 0) + COALESCE(sl.sl_clicks, 0)
       ) DESC, COALESCE(m.impressions, 0) DESC, m.id DESC
       LIMIT ?`
    : `SELECT m.*,
              p.text AS post_text, p.date AS post_date, p.time AS post_time,
              p.status AS post_status, p.account AS post_account, p.release_id AS post_release_id,
              0 AS shortlink_count, NULL AS shortlink_clicks
       FROM analytics_post_metrics m
       JOIN posts p ON p.id = m.post_id
       WHERE ${where.join(' AND ')}
       ORDER BY (
         COALESCE(m.likes, 0) + COALESCE(m.comments, 0) + COALESCE(m.shares, 0) +
         COALESCE(m.saves, 0) + COALESCE(m.clicks, 0)
       ) DESC, COALESCE(m.impressions, 0) DESC, m.id DESC
       LIMIT ?`;

  const queryParams = hasShortLinks ? [workspaceId, ...params, safeLimit] : [...params, safeLimit];
  const rows = db.prepare(sql).all(...queryParams);
  return rows.map((row) => {
    const platformClicks = row.clicks === null || row.clicks === undefined ? null : Number(row.clicks);
    const shortlinkClicks = Number(row.shortlink_count || 0) > 0 ? Number(row.shortlink_clicks || 0) : null;
    const mergedClicks = (platformClicks !== null || shortlinkClicks !== null)
      ? (platformClicks || 0) + (shortlinkClicks || 0)
      : null;
    const impressions = row.impressions === null || row.impressions === undefined ? null : Number(row.impressions);
    const reach = row.reach === null || row.reach === undefined ? null : Number(row.reach);
    const likes = row.likes === null || row.likes === undefined ? null : Number(row.likes);
    const comments = row.comments === null || row.comments === undefined ? null : Number(row.comments);
    const shares = row.shares === null || row.shares === undefined ? null : Number(row.shares);
    const saves = row.saves === null || row.saves === undefined ? null : Number(row.saves);
    const interactionParts = [likes, comments, shares, saves, mergedClicks].filter((v) => v !== null);
    const interactions = interactionParts.length > 0 ? interactionParts.reduce((a, b) => a + b, 0) : null;
    const engagementRate = computeEngagementRate(interactions, impressions, reach)
      ?? (row.engagement_rate === null || row.engagement_rate === undefined ? null : Number(row.engagement_rate));

    return {
      post_id: row.post_id,
      platform: row.platform,
      account: row.post_account || '',
      date: row.post_date || '',
      status: row.post_status || '',
      text_preview: String(row.post_text || '').slice(0, 140),
      impressions,
      reach,
      likes,
      comments,
      shares,
      saves,
      clicks: mergedClicks,
      platformClicks,
      shortlinkClicks,
      engagementRate,
      synced_at: row.synced_at || null,
    };
  });
}

function getChannelAnalyticsSummary(db, workspaceId, {
  period = 30,
  platform = null,
  connectionId = null,
  now = new Date(),
  topPostsLimit = 10,
} = {}) {
  const validPeriod = parsePeriod(period, 30);
  if (!validPeriod) {
    throw makeHttpError(400, 'period must be one of: 7, 30, 90.');
  }
  let canonPlatform = null;
  if (platform !== null && platform !== undefined && platform !== '') {
    canonPlatform = normalizeAccountPlatform(String(platform));
    if (!canonPlatform) {
      throw makeHttpError(
        400,
        `Unsupported account analytics platform "${platform}". Supported: ${ACCOUNT_ANALYTICS_PLATFORMS.join(', ')}.`
      );
    }
  }
  let cleanConnId = null;
  if (connectionId !== null && connectionId !== undefined && connectionId !== '') {
    const n = Number(connectionId);
    if (!Number.isInteger(n) || n < 1) {
      throw makeHttpError(400, 'connection_id must be a positive integer.');
    }
    cleanConnId = n;
  }

  const range = computePeriodRanges(validPeriod, now);

  const where = ['workspace_id = ?', 'snapshot_date BETWEEN ? AND ?'];
  const params = [workspaceId, range.previousStart, range.currentEnd];
  if (canonPlatform) {
    where.push('platform = ?');
    params.push(canonPlatform);
  }
  if (cleanConnId) {
    where.push('connection_id = ?');
    params.push(cleanConnId);
  }

  const allRows = oneRowPerAccount(db, workspaceId, db.prepare(
    `SELECT * FROM analytics_channel_snapshots
     WHERE ${where.join(' AND ')}
     ORDER BY snapshot_date ASC, id ASC`
  ).all(...params));

  const currentRows = allRows.filter((r) => r.snapshot_date >= range.currentStart && r.snapshot_date <= range.currentEnd);
  const previousRows = allRows.filter((r) => r.snapshot_date >= range.previousStart && r.snapshot_date <= range.previousEnd);

  const curAgg = aggregateWindowMetrics(currentRows);
  const prevAgg = aggregateWindowMetrics(previousRows);

  const metricKeys = ['followers', 'impressions', 'reach', 'engagements', 'profile_views', 'clicks', 'posts_count', 'engagement_rate'];
  const metrics = {};
  const display = {};
  for (const key of metricKeys) {
    metrics[key] = computePeriodDelta(curAgg[key], prevAgg[key]);
    display[key] = formatHonestMetric(metrics[key].current);
  }

  // Daily series for current window
  const byDate = new Map();
  for (const row of currentRows) {
    if (!byDate.has(row.snapshot_date)) byDate.set(row.snapshot_date, []);
    byDate.get(row.snapshot_date).push(row);
  }
  const series = [...byDate.keys()].sort().map((date) => {
    const dayRows = byDate.get(date);
    const dayAgg = aggregateWindowMetrics(dayRows);
    return {
      date,
      followers: dayAgg.followers,
      impressions: dayAgg.impressions,
      reach: dayAgg.reach,
      engagements: dayAgg.engagements,
      profile_views: dayAgg.profile_views,
      clicks: dayAgg.clicks,
      posts_count: dayAgg.posts_count,
      engagement_rate: dayAgg.engagement_rate,
    };
  });

  // Daily averages & peak day (honest null when no observations exist)
  const average = {};
  for (const key of ['impressions', 'reach', 'engagements', 'clicks']) {
    const vals = series.map((d) => d[key]).filter((v) => v !== null);
    average[key] = vals.length > 0
      ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100
      : null;
  }
  let peakDay = null;
  for (const day of series) {
    const score = day.impressions ?? day.engagements ?? day.reach;
    if (score === null) continue;
    if (!peakDay || score > peakDay.value) {
      peakDay = {
        date: day.date,
        metric: day.impressions !== null ? 'impressions' : (day.engagements !== null ? 'engagements' : 'reach'),
        value: score,
      };
    }
  }

  // Channel splits: combine workspace social_connections with snapshot groups so unconnected/unsynced channels stay honest `null`
  const connRows = db.prepare(
    `SELECT id, platform, handle, status, last_checked_at
     FROM social_connections
     WHERE workspace_id = ?
     ORDER BY id ASC`
  ).all(workspaceId);

  const channelMap = new Map();
  for (const conn of connRows) {
    const normPlat = normalizeAccountPlatform(conn.platform);
    if (!normPlat) continue;
    if (canonPlatform && normPlat !== canonPlatform) continue;
    if (cleanConnId && conn.id !== cleanConnId) continue;
    const handle = String(conn.handle || '').trim();
    const key = `${normPlat}\n${handle.toLowerCase()}`;
    channelMap.set(key, {
      platform: normPlat,
      label: ACCOUNT_PLATFORM_SPECS[normPlat].label,
      connection_id: conn.id,
      account_handle: handle,
      connected: conn.status === 'connected',
      connection_status: conn.status,
      last_synced_at: conn.last_checked_at || null,
      curRows: [],
      prevRows: [],
    });
  }

  const ensureChannelBucket = (row) => {
    const handle = String(row.account_handle || '').trim();
    const key = `${row.platform}\n${handle.toLowerCase()}`;
    if (!channelMap.has(key)) {
      const spec = ACCOUNT_PLATFORM_SPECS[row.platform];
      channelMap.set(key, {
        platform: row.platform,
        label: spec ? spec.label : row.platform,
        connection_id: row.connection_id ?? null,
        account_handle: handle,
        connected: false,
        connection_status: 'unconnected',
        last_synced_at: row.synced_at || null,
        curRows: [],
        prevRows: [],
      });
    }
    const bucket = channelMap.get(key);
    if (!bucket.connection_id && row.connection_id) bucket.connection_id = row.connection_id;
    if (row.synced_at && (!bucket.last_synced_at || row.synced_at > bucket.last_synced_at)) {
      bucket.last_synced_at = row.synced_at;
    }
    return bucket;
  };

  for (const r of currentRows) ensureChannelBucket(r).curRows.push(r);
  for (const r of previousRows) ensureChannelBucket(r).prevRows.push(r);

  const channelSplits = [...channelMap.values()].map((bucket) => {
    const cAgg = aggregateWindowMetrics(bucket.curRows);
    const pAgg = aggregateWindowMetrics(bucket.prevRows);
    const chMetrics = {};
    for (const key of metricKeys) {
      chMetrics[key] = computePeriodDelta(cAgg[key], pAgg[key]);
    }
    const shareOf = (metricKey) => {
      const totalVal = curAgg[metricKey];
      const partVal = cAgg[metricKey];
      if (totalVal === null || totalVal <= 0 || partVal === null) return null;
      return Math.round((partVal / totalVal) * 10000) / 100;
    };
    return {
      platform: bucket.platform,
      label: bucket.label,
      connection_id: bucket.connection_id,
      account_handle: bucket.account_handle,
      connected: bucket.connected,
      connection_status: bucket.connection_status,
      synced: bucket.curRows.length > 0,
      snapshot_count: bucket.curRows.length,
      last_synced_at: bucket.last_synced_at,
      metrics: chMetrics,
      sharePct: {
        followers: shareOf('followers'),
        impressions: shareOf('impressions'),
        engagements: shareOf('engagements'),
      },
      breakdowns: mergeBreakdowns(bucket.curRows),
    };
  });

  const dimensionalBreakdowns = mergeBreakdowns(currentRows);
  const topPosts = queryTopPosts(db, workspaceId, {
    platform: canonPlatform,
    startDate: range.currentStart,
    endDate: range.currentEnd,
    limit: topPostsLimit,
  });

  return {
    ok: true,
    workspace_id: workspaceId,
    period: validPeriod,
    platform: canonPlatform,
    connection_id: cleanConnId,
    range,
    metrics,
    display,
    series,
    average,
    peakDay,
    channelSplits,
    dimensionalBreakdowns,
    topPosts,
    honestEmptyState: currentRows.length === 0,
    displayNullChar: DISPLAY_NULL_CHAR,
    supportedPlatforms: ACCOUNT_ANALYTICS_PLATFORMS,
  };
}

function buildPlatformAccountInsightsRequest(platform, conn, { period, range }) {
  const extId = encodeURIComponent(String(conn.external_account_id || conn.handle || 'me').trim());
  switch (platform) {
    case 'instagram':
      return {
        url: `https://graph.facebook.com/v21.0/${extId}/insights?metric=impressions,reach,profile_views&period=day&since=${range.currentStart}&until=${range.currentEnd}`,
        origin: 'https://graph.facebook.com',
      };
    case 'instagram_standalone':
      return {
        url: `https://graph.instagram.com/v21.0/${extId}/insights?metric=impressions,reach,profile_views&period=day&since=${range.currentStart}&until=${range.currentEnd}`,
        origin: 'https://graph.instagram.com',
      };
    case 'facebook':
      return {
        url: `https://graph.facebook.com/v21.0/${extId}/insights?metric=page_impressions,page_post_engagements,page_fans&period=day&since=${range.currentStart}&until=${range.currentEnd}`,
        origin: 'https://graph.facebook.com',
      };
    case 'threads':
      return {
        url: `https://graph.threads.net/v1.0/${extId}/threads_insights?metric=views,likes,replies,reposts,followers_count&since=${range.currentStart}&until=${range.currentEnd}`,
        origin: 'https://graph.threads.net',
      };
    case 'linkedin':
    case 'linkedin_page':
      return {
        url: `https://api.linkedin.com/rest/organizationalEntityShareStatistics?q=organizationalEntity&organizationalEntity=${extId}`,
        origin: 'https://api.linkedin.com',
      };
    case 'youtube':
      return {
        url: `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${range.currentStart}&endDate=${range.currentEnd}&metrics=views,likes,comments,shares,subscribersGained&dimensions=day`,
        origin: 'https://youtubeanalytics.googleapis.com',
      };
    case 'tiktok':
      return {
        url: `https://open.tiktokapis.com/v2/user/info/?fields=follower_count,likes_count,video_count`,
        origin: 'https://open.tiktokapis.com',
      };
    case 'tiktok_business':
      return {
        url: `https://business-api.tiktok.com/open_api/v1.3/business/get/?business_id=${extId}&start_date=${range.currentStart}&end_date=${range.currentEnd}`,
        origin: 'https://business-api.tiktok.com',
      };
    case 'pinterest':
      return {
        url: `https://api.pinterest.com/v5/user_account/analytics?start_date=${range.currentStart}&end_date=${range.currentEnd}`,
        origin: 'https://api.pinterest.com',
      };
    case 'gbp': {
      const [sy, sm, sd] = range.currentStart.split('-').map(Number);
      const [ey, em, ed] = range.currentEnd.split('-').map(Number);
      return {
        url: `https://businessprofileperformance.googleapis.com/v1/locations/${extId}:fetchMultiDailyMetricsTimeSeries?dailyRange.startDate.year=${sy}&dailyRange.startDate.month=${sm}&dailyRange.startDate.day=${sd}&dailyRange.endDate.year=${ey}&dailyRange.endDate.month=${em}&dailyRange.endDate.day=${ed}`,
        origin: 'https://businessprofileperformance.googleapis.com',
      };
    }
    default:
      return null;
  }
}

function parseBuiltInPlatformAnalyticsResponse(platform, data, fallbackDate) {
  if (!data || typeof data !== 'object') return [];
  // Normalize common provider payload shapes cleanly without ever fabricating 0s
  if (Array.isArray(data.snapshots)) {
    return data.snapshots.map((item) => ({ ...item, platform }));
  }
  if (Array.isArray(data.daily)) {
    return data.daily.map((item) => ({ ...item, platform }));
  }
  // Meta Graph Insights shape: { data: [{ name, values: [{ end_time, value }] }] }
  if (Array.isArray(data.data) && data.data.some((m) => m && typeof m.name === 'string' && Array.isArray(m.values))) {
    const byDate = new Map();
    const fieldMap = {
      impressions: 'impressions',
      page_impressions: 'impressions',
      views: 'impressions',
      reach: 'reach',
      profile_views: 'profile_views',
      page_post_engagements: 'engagements',
      engagements: 'engagements',
      likes: 'engagements',
      replies: 'engagements',
      reposts: 'engagements',
      followers_count: 'followers',
      page_fans: 'followers',
      clicks: 'clicks',
    };
    for (const metric of data.data) {
      const targetField = fieldMap[metric.name];
      if (!targetField || !Array.isArray(metric.values)) continue;
      for (const point of metric.values) {
        const d = typeof point.end_time === 'string' && point.end_time.length >= 10
          ? point.end_time.slice(0, 10)
          : fallbackDate;
        if (!isValidIsoDate(d)) continue;
        if (!byDate.has(d)) byDate.set(d, { platform, snapshot_date: d });
        const val = toNullableInt(point.value);
        if (val !== null) {
          const prev = byDate.get(d)[targetField];
          byDate.get(d)[targetField] = prev !== undefined && prev !== null && targetField === 'engagements'
            ? prev + val
            : val;
        }
      }
    }
    return [...byDate.values()];
  }
  // TikTok User Info shape: { data: { user: { follower_count, likes_count, video_count } } }
  if (data.data && data.data.user && typeof data.data.user === 'object') {
    const u = data.data.user;
    return [{
      platform,
      snapshot_date: fallbackDate,
      followers: toNullableInt(u.follower_count),
      engagements: toNullableInt(u.likes_count),
      posts_count: toNullableInt(u.video_count),
    }];
  }
  // Pinterest v5 shape: { all: { daily_metrics: [{ date, metrics: { IMPRESSION, PIN_CLICK, SAVE, ENGAGEMENT } }] } }
  if (data.all && Array.isArray(data.all.daily_metrics)) {
    return data.all.daily_metrics
      .filter((d) => d && isValidIsoDate(d.date))
      .map((d) => ({
        platform,
        snapshot_date: d.date,
        impressions: toNullableInt(d.metrics && d.metrics.IMPRESSION),
        clicks: toNullableInt(d.metrics && (d.metrics.OUTBOUND_CLICK ?? d.metrics.PIN_CLICK)),
        engagements: toNullableInt(d.metrics && d.metrics.ENGAGEMENT),
      }));
  }
  // YouTube Analytics shape: { columnHeaders: [{name}], rows: [[date, views, likes, ...]] }
  if (Array.isArray(data.columnHeaders) && Array.isArray(data.rows)) {
    const cols = data.columnHeaders.map((c) => c && c.name);
    return data.rows.map((row) => {
      const obj = Object.create(null);
      cols.forEach((name, idx) => { obj[name] = row[idx]; });
      const date = isValidIsoDate(obj.day) ? obj.day : fallbackDate;
      const engParts = [toNullableInt(obj.likes), toNullableInt(obj.comments), toNullableInt(obj.shares)]
        .filter((v) => v !== null);
      return {
        platform,
        snapshot_date: date,
        impressions: toNullableInt(obj.views),
        engagements: engParts.length ? engParts.reduce((a, b) => a + b, 0) : null,
      };
    });
  }
  // LinkedIn Organization Share Statistics shape: { elements: [{ totalShareStatistics: { ... } }] }
  if (Array.isArray(data.elements) && data.elements.length > 0 && data.elements[0] && data.elements[0].totalShareStatistics) {
    return data.elements.map((el) => {
      const st = el.totalShareStatistics || {};
      const date = el.timeRange && Number.isFinite(el.timeRange.end)
        ? toIsoDate(new Date(el.timeRange.end))
        : fallbackDate;
      const engParts = [
        toNullableInt(st.likeCount),
        toNullableInt(st.commentCount),
        toNullableInt(st.shareCount),
      ].filter((v) => v !== null);
      return {
        platform,
        snapshot_date: date,
        impressions: toNullableInt(st.impressionCount),
        reach: toNullableInt(st.uniqueImpressionsCount),
        clicks: toNullableInt(st.clickCount),
        engagements: engParts.length ? engParts.reduce((a, b) => a + b, 0) : null,
      };
    });
  }
  // Google Business Profile Performance shape: { multiDailyMetricTimeSeries: [...] }
  if (Array.isArray(data.multiDailyMetricTimeSeries)) {
    const byDate = new Map();
    for (const group of data.multiDailyMetricTimeSeries) {
      const list = Array.isArray(group && group.dailyMetricTimeSeries) ? group.dailyMetricTimeSeries : [];
      for (const series of list) {
        const metricName = String(series && series.dailyMetric || '');
        const datedValues = series && series.timeSeries && Array.isArray(series.timeSeries.datedValues)
          ? series.timeSeries.datedValues : [];
        for (const pt of datedValues) {
          if (!pt || !pt.date) continue;
          const d = `${String(pt.date.year).padStart(4, '0')}-${String(pt.date.month).padStart(2, '0')}-${String(pt.date.day).padStart(2, '0')}`;
          if (!isValidIsoDate(d)) continue;
          if (!byDate.has(d)) byDate.set(d, { platform, snapshot_date: d });
          const val = toNullableInt(pt.value);
          if (val === null) continue;
          if (metricName.startsWith('BUSINESS_IMPRESSIONS_')) {
            byDate.get(d).impressions = (byDate.get(d).impressions || 0) + val;
          } else if (metricName === 'WEBSITE_CLICKS' || metricName === 'CALL_CLICKS') {
            byDate.get(d).clicks = (byDate.get(d).clicks || 0) + val;
          }
        }
      }
    }
    return [...byDate.values()];
  }
  // Flat single-day object fallback
  const hasAny = ['followers', 'impressions', 'reach', 'engagements', 'profile_views', 'clicks', 'posts_count']
    .some((k) => data[k] !== undefined && data[k] !== null);
  if (hasAny) {
    return [{
      platform,
      snapshot_date: isValidIsoDate(data.snapshot_date || data.date) ? (data.snapshot_date || data.date) : fallbackDate,
      followers: toNullableInt(data.followers),
      impressions: toNullableInt(data.impressions),
      reach: toNullableInt(data.reach),
      engagements: toNullableInt(data.engagements ?? data.engagement),
      profile_views: toNullableInt(data.profile_views),
      clicks: toNullableInt(data.clicks),
      posts_count: toNullableInt(data.posts_count),
      breakdown: data.breakdown,
    }];
  }
  return [];
}

// Two logins of one network can need their own adapter: Instagram's own login and Facebook's login for Instagram.
const PROVIDER_ADAPTERS = new Set(['instagram-standalone', 'tiktok-business']);
const adapterKey = (conn, platform) => (conn && PROVIDER_ADAPTERS.has(conn.provider) ? conn.provider : platform);

/** The numbers inside an adapter's answer, or why there are none. Older adapters answer with the numbers themselves. */
function readAdapterAnswer(answer) {
  if (!answer || typeof answer !== 'object') return { ok: false, code: 'upstream_error', error: 'The platform gave no answer.', metrics: {} };
  if (answer.ok === false) {
    return { ok: false, code: String(answer.code || 'upstream_error'), status: answer.status || null,
      error: String(answer.error || answer.detail || 'The platform refused the request.'), metrics: {} };
  }
  const metrics = answer.metrics && typeof answer.metrics === 'object' ? answer.metrics : answer;
  return { ok: true, metrics, insights: answer.insights || null, series: Array.isArray(answer.series) ? answer.series : [] };
}

const needsNewLogin = (answer) => ['auth_expired', 'auth_error', 'invalid_config', 'byo_key_required'].includes(answer.code)
  || answer.status === 401;

const DAY_METRICS = Object.freeze({
  reach: 'reach', page_total_media_view_unique: 'reach', page_impressions_unique: 'reach',
  views: 'impressions', impressions: 'impressions', page_media_view: 'impressions', page_impressions: 'impressions',
  page_post_engagements: 'engagements', profile_views: 'profile_views', page_views_total: 'profile_views',
});

// A total over several days is never saved as the number of one day. Only the daily values are.
function snapshotsFromAnswer(metrics, series, today) {
  const days = new Map();
  const day = (date) => { if (!days.has(date)) days.set(date, { snapshot_date: date }); return days.get(date); };
  for (const point of series) {
    const field = DAY_METRICS[point && point.metric];
    const value = toNullableInt(point && point.value);
    if (field && value !== null && isValidIsoDate(point.date) && point.date <= today) day(point.date)[field] = value;
  }
  if (toNullableInt(metrics.followers) !== null) day(today).followers = metrics.followers;
  return [...days.values()];
}

async function syncChannelAnalytics(db, workspaceId, connectionId, {
  period = 30,
  adapter = null,
  adapters = null,
  adapterResolver = null,
  encryptionKey = null,
  fetchImpl = null,
  lookupImpl = null,
  now = new Date(),
  verifyActor = () => {},
} = {}) {
  const validPeriod = parsePeriod(period, 30);
  if (!validPeriod) {
    throw makeHttpError(400, 'period must be one of: 7, 30, 90.');
  }
  const cleanId = Number(connectionId);
  if (!Number.isInteger(cleanId) || cleanId < 1) {
    throw makeHttpError(400, 'connection_id must be a positive integer.');
  }

  const conn = db.prepare(
    `SELECT * FROM social_connections WHERE workspace_id = ? AND id = ?`
  ).get(workspaceId, cleanId);
  if (!conn) {
    throw makeHttpError(404, 'Channel connection not found in this workspace.');
  }

  const platform = normalizeAccountPlatform(conn.platform);
  if (!platform) {
    return {
      ok: true,
      synced: false,
      status: 'unsupported_platform',
      connection_id: conn.id,
      platform: conn.platform,
      account_handle: conn.handle || '',
      snapshots_saved: 0,
      snapshots: [],
      boundary_reason: `Platform "${conn.platform}" does not expose live account-level Insights. Supported platforms: ${ACCOUNT_ANALYTICS_PLATFORMS.join(', ')}.`,
    };
  }

  if (conn.status !== 'connected' || conn.disabled) {
    return {
      ok: true,
      synced: false,
      status: conn.disabled ? 'disabled' : 'not_connected',
      connection_id: conn.id,
      platform,
      account_handle: conn.handle || '',
      connection_status: conn.status,
      snapshots_saved: 0,
      snapshots: [],
      boundary_reason: conn.disabled ? "This channel connection is disabled." : `Channel connection is "${conn.status}". Reconnect OAuth to sync live analytics.`,
    };
  }

  if (conn.sync_paused) {
    return {
      ok: true,
      synced: false,
      status: 'sync_off',
      connection_id: conn.id,
      platform,
      account_handle: conn.handle || '',
      snapshots_saved: 0,
      snapshots: [],
      boundary_reason: 'Sync is switched off for this account. Switch it on under Accounts.',
    };
  }

  let accessToken = null;
  if (conn.access_token_enc && encryptionKey) {
    accessToken = decryptToken(conn.access_token_enc, encryptionKey);
  }
  const secrets = accessToken ? [accessToken] : [];

  const key = adapterKey(conn, platform);
  const resolvedAdapter = adapter
    || (typeof adapterResolver === 'function' ? adapterResolver(key) : null)
    || (adapters && adapters[key])
    || null;
  let periodTotals = null;

  const fallbackDate = toIsoDate(now);
  const range = computePeriodRanges(validPeriod, now);
  let rawSnapshots = [];

  if (resolvedAdapter && typeof resolvedAdapter.fetchAccountAnalytics === 'function') {
    try {
      const ctx = {
        workspaceId,
        connectionId: conn.id,
        platform,
        handle: conn.handle || '',
        externalAccountId: conn.external_account_id || '',
        accessToken,
        fetchImpl: fetchImpl || globalThis.fetch,
        lookupImpl,
        now,
      };
      const result = await resolvedAdapter.fetchAccountAnalytics(ctx, validPeriod);
      const answer = readAdapterAnswer(result);
      if (!Array.isArray(result) && !answer.ok) {
        return {
          ok: true,
          synced: false,
          status: needsNewLogin(answer) ? 'reconnect_needed' : 'upstream_error',
          code: answer.code,
          upstream_status: answer.status,
          connection_id: conn.id,
          platform,
          account_handle: conn.handle || '',
          snapshots_saved: 0,
          snapshots: [],
          boundary_reason: redactSecrets(answer.error, secrets),
        };
      }
      if (Array.isArray(result)) {
        rawSnapshots = result;
      } else if (result && Array.isArray(result.snapshots)) {
        rawSnapshots = result.snapshots;
      } else if (result.metrics && typeof result.metrics === 'object') {
        periodTotals = answer.metrics;
        rawSnapshots = snapshotsFromAnswer(answer.metrics, answer.series, fallbackDate);
      } else if (result && Array.isArray(result.series)) {
        rawSnapshots = result.series;
      } else if (result && typeof result === 'object') {
        rawSnapshots = [result];
      }
    } catch (err) {
      const safeMsg = redactSecrets(err && err.message ? err.message : 'Adapter analytics sync failed.', secrets);
      return {
        ok: true,
        synced: false,
        status: 'upstream_error',
        connection_id: conn.id,
        platform,
        account_handle: conn.handle || '',
        snapshots_saved: 0,
        snapshots: [],
        boundary_reason: safeMsg,
      };
    }
  } else {
    if (!accessToken) {
      return {
        ok: true,
        synced: false,
        status: 'credentials_missing',
        connection_id: conn.id,
        platform,
        account_handle: conn.handle || '',
        snapshots_saved: 0,
        snapshots: [],
        boundary_reason: 'No OAuth access token is stored for this channel connection. Connect via OAuth2/BYOK to enable live Insights sync.',
      };
    }
    const reqSpec = buildPlatformAccountInsightsRequest(platform, conn, { period: validPeriod, range });
    if (!reqSpec) {
      return {
        ok: true,
        synced: false,
        status: 'unsupported_platform',
        connection_id: conn.id,
        platform,
        account_handle: conn.handle || '',
        snapshots_saved: 0,
        snapshots: [],
        boundary_reason: `No live Insights endpoint configured for "${platform}".`,
      };
    }
    try {
      const upstream = await safeJsonFetch(reqSpec.url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
          'User-Agent': 'OmniSocial-Analytics/1.0',
        },
        fetchImpl,
        lookupImpl,
        secrets,
        allowedOrigin: reqSpec.origin,
      });
      if (!upstream.ok) {
        return {
          ok: true,
          synced: false,
          status: upstream.status === 401 || upstream.status === 403 ? 'reconnect_needed' : 'upstream_error',
          upstream_status: upstream.status,
          connection_id: conn.id,
          platform,
          account_handle: conn.handle || '',
          snapshots_saved: 0,
          snapshots: [],
          boundary_reason: `Upstream ${platform} Insights API returned HTTP ${upstream.status}.`,
        };
      }
      rawSnapshots = parseBuiltInPlatformAnalyticsResponse(platform, upstream.data, fallbackDate);
    } catch (err) {
      return {
        ok: true,
        synced: false,
        status: 'upstream_error',
        connection_id: conn.id,
        platform,
        account_handle: conn.handle || '',
        snapshots_saved: 0,
        snapshots: [],
        boundary_reason: redactSecrets(err && err.message ? err.message : 'Upstream sync failed.', secrets),
      };
    }
  }

  verifyActor();
  const current = db.prepare('SELECT * FROM social_connections WHERE workspace_id=? AND id=?').get(workspaceId, conn.id);
  const identityFields = ['provider','platform','handle','external_account_id','access_token_enc','token_expires_at','scopes','connected_by','status','disabled','sync_paused','extra_settings'];
  if (!current || identityFields.some(key => current[key] !== conn[key])) {
    throw Object.assign(new Error('This channel changed while syncing. No new metrics were saved.'), { status:409, code:'ANALYTICS_CONNECTION_CHANGED' });
  }
  const enriched = rawSnapshots.map((item) => ({
    ...item,
    platform,
    connection_id: conn.id,
    account_handle: item.account_handle || item.account || conn.handle || '',
    source: item.source || 'live_adapter',
  }));

  const saved = upsertChannelSnapshots(db, workspaceId, enriched, { now });
  const checkedAt = (now instanceof Date ? now : new Date()).toISOString();
  db.prepare(`UPDATE social_connections SET last_checked_at = ? WHERE id = ?`).run(checkedAt, conn.id);

  return {
    ok: true,
    synced: saved.length > 0,
    status: saved.length ? 'synced' : 'no_snapshots',
    connection_id: conn.id,
    platform,
    account_handle: conn.handle || '',
    snapshots_saved: saved.length,
    snapshots: saved,
    ...(periodTotals ? { period: validPeriod, totals: periodTotals } : {}),
  };
}

// ---------------------------------------------------------------------------
// PZ-107: Post-Level Analytics (26 Platforms) + Shortlink Click Merge
// ---------------------------------------------------------------------------

function upsertPostMetrics(db, workspaceId, postId, input = {}, { now = new Date() } = {}) {
  const cleanPostId = Number(postId);
  if (!Number.isInteger(cleanPostId) || cleanPostId < 1) {
    throw makeHttpError(400, 'post_id must be a positive integer.');
  }
  const post = db.prepare(`SELECT * FROM posts WHERE id = ?`).get(cleanPostId);
  if (!post || (post.workspace_id !== null && post.workspace_id !== workspaceId)) {
    throw makeHttpError(404, 'Post not found in this workspace.');
  }
  const platform = normalizePostPlatform(input.platform || post.platform);
  if (!platform) {
    throw makeHttpError(
      400,
      `Unsupported post analytics platform "${input.platform || post.platform || ''}".`
    );
  }

  const impressions = toNullableInt(input.impressions ?? input.views);
  const reach = toNullableInt(input.reach);
  const likes = toNullableInt(input.likes);
  const comments = toNullableInt(input.comments);
  const shares = toNullableInt(input.shares ?? input.reposts);
  const saves = toNullableInt(input.saves ?? input.bookmarks);
  const clicks = toNullableInt(input.clicks);
  const explicitRate = toNullableFloat(input.engagementRate ?? input.engagement_rate);

  const interactionParts = [likes, comments, shares, saves, clicks].filter((v) => v !== null);
  const interactions = interactionParts.length > 0 ? interactionParts.reduce((a, b) => a + b, 0) : null;
  const engagementRate = explicitRate !== null
    ? explicitRate
    : computeEngagementRate(interactions, impressions, reach);

  const mediaMetrics = input.mediaMetrics && typeof input.mediaMetrics === 'object' && !Array.isArray(input.mediaMetrics)
    ? input.mediaMetrics
    : (input.media_metrics && typeof input.media_metrics === 'object' && !Array.isArray(input.media_metrics)
      ? input.media_metrics
      : {});
  const externalPostId = typeof (input.external_post_id ?? input.externalPostId ?? post.release_id) === 'string'
    ? String(input.external_post_id ?? input.externalPostId ?? post.release_id).trim().slice(0, 160)
    : '';
  const connectionId = Number.isInteger(input.connection_id) && input.connection_id > 0 ? input.connection_id : null;
  const source = typeof input.source === 'string' && input.source.trim()
    ? input.source.trim().slice(0, 32)
    : 'live_adapter';
  const syncedAt = (now instanceof Date ? now : new Date()).toISOString();

  db.prepare(
    `INSERT INTO analytics_post_metrics (
       workspace_id, post_id, connection_id, platform, external_post_id,
       impressions, reach, likes, comments, shares, saves, clicks, engagement_rate,
       media_metrics_json, source, synced_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(workspace_id, post_id, platform) DO UPDATE SET
       connection_id = COALESCE(excluded.connection_id, analytics_post_metrics.connection_id),
       external_post_id = CASE WHEN excluded.external_post_id != '' THEN excluded.external_post_id ELSE analytics_post_metrics.external_post_id END,
       impressions = COALESCE(excluded.impressions, analytics_post_metrics.impressions),
       reach = COALESCE(excluded.reach, analytics_post_metrics.reach),
       likes = COALESCE(excluded.likes, analytics_post_metrics.likes),
       comments = COALESCE(excluded.comments, analytics_post_metrics.comments),
       shares = COALESCE(excluded.shares, analytics_post_metrics.shares),
       saves = COALESCE(excluded.saves, analytics_post_metrics.saves),
       clicks = COALESCE(excluded.clicks, analytics_post_metrics.clicks),
       engagement_rate = COALESCE(excluded.engagement_rate, analytics_post_metrics.engagement_rate),
       media_metrics_json = CASE WHEN excluded.media_metrics_json != '{}' THEN excluded.media_metrics_json ELSE analytics_post_metrics.media_metrics_json END,
       source = excluded.source,
       synced_at = excluded.synced_at,
       updated_at = excluded.updated_at`
  ).run(
    workspaceId,
    cleanPostId,
    connectionId,
    platform,
    externalPostId,
    impressions,
    reach,
    likes,
    comments,
    shares,
    saves,
    clicks,
    engagementRate,
    JSON.stringify(mediaMetrics),
    source,
    syncedAt,
    syncedAt
  );

  return db.prepare(
    `SELECT * FROM analytics_post_metrics WHERE workspace_id = ? AND post_id = ? AND platform = ?`
  ).get(workspaceId, cleanPostId, platform);
}

function getPostAnalytics(db, workspaceId, postId, {
  userId = null,
  baseOrigin = '',
} = {}) {
  const cleanPostId = Number(postId);
  if (!Number.isInteger(cleanPostId) || cleanPostId < 1) {
    throw makeHttpError(400, 'post_id must be a positive integer.');
  }
  const post = db.prepare(`SELECT * FROM posts WHERE id = ?`).get(cleanPostId);
  if (!post) {
    throw makeHttpError(404, 'Post not found.');
  }
  // Strict multi-tenant isolation: workspace post must match workspaceId; personal post must match userId
  if (post.workspace_id !== null && post.workspace_id !== workspaceId) {
    throw makeHttpError(404, 'Post not found in this workspace.');
  }
  if (post.workspace_id === null && userId !== null && post.user_id !== userId) {
    throw makeHttpError(404, 'Post not found in this workspace.');
  }

  const canonicalPlatform = normalizePostPlatform(post.platform);
  const metricRow = db.prepare(
    `SELECT * FROM analytics_post_metrics
     WHERE workspace_id = ? AND post_id = ?
     ORDER BY synced_at DESC, id DESC
     LIMIT 1`
  ).get(workspaceId, cleanPostId);

  const hasShortLinks = Boolean(
    db.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'short_links'`).get()
  );
  const shortLinkRows = hasShortLinks
    ? db.prepare(
      `SELECT id, slug, target_url, provider, external_short_url, clicks_count, created_at
       FROM short_links
       WHERE workspace_id = ? AND post_id = ? AND deleted_at IS NULL
       ORDER BY clicks_count DESC, created_at DESC`
    ).all(workspaceId, cleanPostId)
    : [];

  const shortLinks = shortLinkRows.map((sl) => {
    const localPath = `/r/${sl.slug}`;
    return {
      id: sl.id,
      slug: sl.slug,
      short_url: sl.external_short_url || (baseOrigin ? `${baseOrigin.replace(/\/+$/, '')}${localPath}` : localPath),
      local_path: localPath,
      target_url: sl.target_url,
      provider: sl.provider || 'local',
      clicks_count: Number(sl.clicks_count || 0),
      created_at: sl.created_at,
    };
  });

  const impressions = metricRow && metricRow.impressions !== null && metricRow.impressions !== undefined
    ? Number(metricRow.impressions) : null;
  const reach = metricRow && metricRow.reach !== null && metricRow.reach !== undefined
    ? Number(metricRow.reach) : null;
  const likes = metricRow && metricRow.likes !== null && metricRow.likes !== undefined
    ? Number(metricRow.likes) : null;
  const comments = metricRow && metricRow.comments !== null && metricRow.comments !== undefined
    ? Number(metricRow.comments) : null;
  const shares = metricRow && metricRow.shares !== null && metricRow.shares !== undefined
    ? Number(metricRow.shares) : null;
  const saves = metricRow && metricRow.saves !== null && metricRow.saves !== undefined
    ? Number(metricRow.saves) : null;
  const platformClicks = metricRow && metricRow.clicks !== null && metricRow.clicks !== undefined
    ? Number(metricRow.clicks) : null;

  const shortlinkClicks = shortLinks.length > 0
    ? shortLinks.reduce((sum, item) => sum + item.clicks_count, 0)
    : null;

  // Merge native platform clicks + tracked shortlink clicks cleanly without fabricating 0s when neither exists
  const mergedClicks = (platformClicks !== null || shortlinkClicks !== null)
    ? (platformClicks || 0) + (shortlinkClicks || 0)
    : null;

  const interactionParts = [likes, comments, shares, saves, mergedClicks].filter((v) => v !== null);
  const totalInteractions = interactionParts.length > 0
    ? interactionParts.reduce((a, b) => a + b, 0)
    : null;

  const computedRate = computeEngagementRate(totalInteractions, impressions, reach);
  const storedRate = metricRow && metricRow.engagement_rate !== null && metricRow.engagement_rate !== undefined
    ? Number(metricRow.engagement_rate) : null;
  const engagementRate = computedRate !== null ? computedRate : storedRate;

  const metrics = {
    impressions,
    reach,
    likes,
    comments,
    shares,
    saves,
    clicks: mergedClicks,
    platformClicks,
    shortlinkClicks,
    engagementRate,
  };

  const display = {};
  for (const [k, v] of Object.entries(metrics)) {
    display[k] = formatHonestMetric(v);
  }

  return {
    ok: true,
    workspace_id: workspaceId,
    post: {
      id: post.id,
      platform: post.platform,
      canonical_platform: canonicalPlatform,
      account: post.account || '',
      status: post.status,
      date: post.date || '',
      time: post.time || '',
      release_id: post.release_id || null,
      text_preview: String(post.text || '').slice(0, 160),
    },
    platform_supported: Boolean(canonicalPlatform),
    synced: Boolean(metricRow),
    synced_at: metricRow ? metricRow.synced_at : null,
    source: metricRow ? metricRow.source : (shortLinks.length > 0 ? 'shortlinks_only' : null),
    metrics,
    media_metrics: metricRow ? safeJsonParse(metricRow.media_metrics_json, {}) : {},
    short_links: shortLinks,
    display,
    displayNullChar: DISPLAY_NULL_CHAR,
    supportedPostPlatformsCount: POST_ANALYTICS_PLATFORMS.length,
  };
}

/** The connection a post belongs to: the one it was published with, else the same account name, else the only one. */
function findPostConnection(rows, { account = '', connectionId = null, externalAccountId = '' } = {}) {
  const name = (v) => String(v || '').normalize('NFC').trim().toLowerCase().replace(/^@+/, '');
  const used = rows.find((c) => connectionId && c.id === connectionId && c.access_token_enc);
  if (used) return { conn: used, several: false };
  const wanted = name(account);
  const named = rows.filter((c) => (externalAccountId && c.external_account_id === externalAccountId)
    || (wanted && (name(c.handle) === wanted || name(c.custom_name) === wanted)));
  const list = named.length ? named : rows;
  // One account can be connected twice: directly and through a publishing service, which has no token here.
  const able = list.filter((c) => c.access_token_enc);
  const best = able.length ? able : list;
  if (best.length === 1 || (named.length && best.length)) return { conn: best[0], several: false };
  return { conn: null, several: best.length > 1 };
}

/** Asks the platform for one post. Never throws. Error texts come back without the token. */
async function askForPost({
  conn, platform, externalId, workspaceId, postId = null, accessToken, adapter = null, adapters = null,
  adapterResolver = null, fetchImpl = null, lookupImpl = null, now = new Date(),
}) {
  const key = adapterKey(conn, platform);
  const resolved = adapter || (typeof adapterResolver === 'function' ? adapterResolver(key) : null) || (adapters && adapters[key]) || null;
  if (!resolved || typeof resolved.fetchPostAnalytics !== 'function') return { ok: false, code: 'no_adapter', error: '', metrics: {} };
  const secrets = accessToken ? [accessToken] : [];
  try {
    const answer = readAdapterAnswer(await resolved.fetchPostAnalytics({
      workspaceId,
      postId,
      platform,
      connectionId: conn ? conn.id : null,
      externalAccountId: conn ? conn.external_account_id || '' : '',
      // LinkedIn answers only to a version of the last year.
      ...(platform.startsWith('linkedin') ? { apiVersion: '202611' } : {}),
      accessToken,
      fetchImpl: fetchImpl || globalThis.fetch,
      lookupImpl,
      now,
    }, externalId));
    return answer.ok ? answer : { ...answer, error: redactSecrets(answer.error, secrets) };
  } catch (err) {
    return {
      ok: false,
      code: 'upstream_error',
      metrics: {},
      error: redactSecrets(err && err.message ? err.message : 'Post analytics sync failed.', secrets),
    };
  }
}

const POST_NUMBERS = Object.freeze(['impressions', 'views', 'reach', 'likes', 'comments', 'shares', 'reposts', 'saves', 'bookmarks', 'clicks']);
const hasPostNumbers = (metrics) => POST_NUMBERS.some((k) => toNullableInt(metrics[k]) !== null);

async function syncPostAnalytics(db, workspaceId, postId, {
  userId = null,
  adapter = null,
  adapters = null,
  adapterResolver = null,
  encryptionKey = null,
  fetchImpl = null,
  lookupImpl = null,
  now = new Date(),
  baseOrigin = '',
} = {}) {
  const cleanPostId = Number(postId);
  if (!Number.isInteger(cleanPostId) || cleanPostId < 1) {
    throw makeHttpError(400, 'post_id must be a positive integer.');
  }
  const post = db.prepare(`SELECT * FROM posts WHERE id = ?`).get(cleanPostId);
  if (!post || (post.workspace_id !== null && post.workspace_id !== workspaceId)
      || (post.workspace_id === null && userId !== null && post.user_id !== userId)) {
    throw makeHttpError(404, 'Post not found in this workspace.');
  }
  const done = (status, extra = {}) => ({
    ...getPostAnalytics(db, workspaceId, cleanPostId, { userId, baseOrigin }),
    sync_status: status,
    ...extra,
  });
  const platform = normalizePostPlatform(post.platform);
  if (!platform) return done('unsupported_platform');
  const release = db.prepare('SELECT connection_id, external_account_id FROM post_releases WHERE post_id = ?').get(cleanPostId) || {};
  const rows = db.prepare(
    `SELECT * FROM social_connections
     WHERE workspace_id = ? AND status = 'connected' AND disabled = 0
     ORDER BY id ASC`
  ).all(workspaceId).filter((c) => normalizePostPlatform(c.platform) === platform);
  const { conn, several } = findPostConnection(rows, {
    account: post.account, connectionId: release.connection_id, externalAccountId: release.external_account_id,
  });
  const key = adapterKey(conn, platform);
  const resolvedAdapter = adapter
    || (typeof adapterResolver === 'function' ? adapterResolver(key) : null)
    || (adapters && adapters[key])
    || null;
  if (!resolvedAdapter || typeof resolvedAdapter.fetchPostAnalytics !== 'function') return done('no_live_adapter');
  const releaseId = post.release_id || '';
  if (!releaseId) return done('missing_release_id');
  if (several) return done('account_unclear');
  if (conn && conn.sync_paused) {
    return {
      ...getPostAnalytics(db, workspaceId, cleanPostId, { userId, baseOrigin }),
      sync_status: 'sync_off',
    };
  }

  const accessToken = conn && conn.access_token_enc && encryptionKey ? decryptToken(conn.access_token_enc, encryptionKey) : null;
  const answer = await askForPost({
    conn, platform, externalId: releaseId, workspaceId, postId: post.id, accessToken,
    adapter: resolvedAdapter, fetchImpl, lookupImpl, now,
  });
  // The old numbers stay when the platform refused, failed or had nothing to say.
  if (!answer.ok) return done(needsNewLogin(answer) ? 'reconnect_needed' : 'upstream_error', { sync_error: answer.error });
  if (!hasPostNumbers(answer.metrics)) return done('no_numbers');
  upsertPostMetrics(db, workspaceId, cleanPostId, {
    ...answer.metrics,
    platform,
    connection_id: conn ? conn.id : null,
    external_post_id: releaseId,
    source: 'live_adapter',
  }, { now });
  return done('synced');
}

// ---------------------------------------------------------------------------
// PZ-108: GitHub Stars & Forks Analytics (SSRF-Safe REST API + Velocity Trends)
// ---------------------------------------------------------------------------

const GITHUB_OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;
const GITHUB_REPO_RE = /^[A-Za-z0-9._-]{1,100}$/;

function validateGithubOwnerAndRepo(ownerRaw, repoRaw) {
  if (typeof ownerRaw !== 'string' || typeof repoRaw !== 'string') {
    return { ok: false, error: 'Both GitHub owner and repo name are required.' };
  }
  const owner = ownerRaw.trim();
  const repo = repoRaw.trim().replace(/\.git$/i, '');
  if (!owner || !repo) {
    return { ok: false, error: 'Both GitHub owner and repo name are required.' };
  }
  if (CONTROL_CHARS_RE.test(owner) || CONTROL_CHARS_RE.test(repo)) {
    return { ok: false, error: 'GitHub owner/repo contains disallowed control characters.' };
  }
  if (!GITHUB_OWNER_RE.test(owner) || owner.includes('--')) {
    return { ok: false, error: `Invalid GitHub owner "${owner}". Must be 1-39 alphanumeric/hyphen chars without consecutive hyphens.` };
  }
  if (!GITHUB_REPO_RE.test(repo) || repo === '.' || repo === '..' || repo.includes('..')) {
    return { ok: false, error: `Invalid GitHub repository name "${repo}".` };
  }
  return {
    ok: true,
    owner,
    repo,
    full_name: `${owner}/${repo}`,
    html_url: `https://github.com/${owner}/${repo}`,
  };
}

function validateGithubRepoInput(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Provide owner & repo, full_name ("owner/repo"), or a https://github.com/owner/repo URL.' };
  }
  if (input.url !== undefined && input.url !== null && input.url !== '') {
    if (typeof input.url !== 'string') {
      return { ok: false, error: 'GitHub repo url must be a string.' };
    }
    const rawUrl = input.url.trim();
    if (CONTROL_CHARS_RE.test(rawUrl) || rawUrl.includes('\\') || /\s/.test(rawUrl)) {
      return { ok: false, error: 'GitHub repo url contains disallowed characters.' };
    }
    const publicCheck = validatePublicHttpsUrl(rawUrl, { label: 'GitHub repository URL', maxLength: 512 });
    if (!publicCheck.ok) {
      return { ok: false, error: publicCheck.error };
    }
    const parsed = new URL(publicCheck.url);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'github.com' && host !== 'www.github.com') {
      return { ok: false, error: `Only https://github.com/<owner>/<repo> URLs are permitted (got "${host}").` };
    }
    if (parsed.search || parsed.hash) {
      return { ok: false, error: 'GitHub repository URL must not contain query parameters or fragments.' };
    }
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length !== 2) {
      return { ok: false, error: 'GitHub repository URL must have the exact form https://github.com/<owner>/<repo>.' };
    }
    return validateGithubOwnerAndRepo(segments[0], segments[1]);
  }

  if (input.full_name !== undefined && input.full_name !== null && input.full_name !== '') {
    if (typeof input.full_name !== 'string') {
      return { ok: false, error: 'full_name must be a "owner/repo" string.' };
    }
    const clean = input.full_name.trim();
    if (clean.includes('://') || clean.includes('..') || clean.includes('?') || clean.includes('#')) {
      return { ok: false, error: 'full_name must be in exact "owner/repo" format without URL schemes or traversal.' };
    }
    const parts = clean.split('/');
    if (parts.length !== 2) {
      return { ok: false, error: 'full_name must be in exact "owner/repo" format.' };
    }
    return validateGithubOwnerAndRepo(parts[0], parts[1]);
  }

  return validateGithubOwnerAndRepo(input.owner, input.repo);
}

function buildGithubApiUrl(owner, repo) {
  const valid = validateGithubOwnerAndRepo(owner, repo);
  if (!valid.ok) {
    throw makeHttpError(400, valid.error, 'INVALID_GITHUB_REPO');
  }
  const url = `https://api.github.com/repos/${encodeURIComponent(valid.owner)}/${encodeURIComponent(valid.repo)}`;
  const parsed = new URL(url);
  if (parsed.origin !== 'https://api.github.com') {
    throw makeHttpError(400, 'Constructed GitHub API URL failed origin verification.', 'SSRF_BLOCKED');
  }
  return url;
}

function hydrateGithubRepo(row) {
  if (!row) return null;
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    owner: row.owner,
    repo: row.repo,
    full_name: row.full_name,
    html_url: row.html_url,
    description: row.description || '',
    has_pat: Boolean(row.pat_enc),
    stars_count: row.stars_count === null || row.stars_count === undefined ? null : Number(row.stars_count),
    forks_count: row.forks_count === null || row.forks_count === undefined ? null : Number(row.forks_count),
    watchers_count: row.watchers_count === null || row.watchers_count === undefined ? null : Number(row.watchers_count),
    open_issues_count: row.open_issues_count === null || row.open_issues_count === undefined ? null : Number(row.open_issues_count),
    default_branch: row.default_branch || '',
    language: row.language || '',
    last_synced_at: row.last_synced_at || null,
    last_error: row.last_error || '',
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function addGithubRepo(db, workspaceId, input = {}, {
  userId = null,
  encryptionKey = null,
  now = new Date(),
} = {}) {
  const valid = validateGithubRepoInput(input);
  if (!valid.ok) {
    throw makeHttpError(400, valid.error, 'INVALID_GITHUB_REPO');
  }
  const count = db.prepare(`SELECT COUNT(*) AS n FROM github_repos WHERE workspace_id = ?`).get(workspaceId).n;
  if (count >= MAX_GITHUB_REPOS_PER_WORKSPACE) {
    throw makeHttpError(400, `Maximum of ${MAX_GITHUB_REPOS_PER_WORKSPACE} tracked GitHub repositories per workspace.`);
  }
  const existing = db.prepare(
    `SELECT id FROM github_repos WHERE workspace_id = ? AND full_name = ? COLLATE NOCASE`
  ).get(workspaceId, valid.full_name);
  if (existing) {
    throw makeHttpError(409, `GitHub repository "${valid.full_name}" is already tracked in this workspace.`);
  }

  let patEnc = null;
  const rawPat = input.pat ?? input.access_token ?? null;
  if (rawPat !== null && rawPat !== undefined && rawPat !== '') {
    if (typeof rawPat !== 'string' || !rawPat.trim() || rawPat.trim().length > 512 || CONTROL_CHARS_RE.test(rawPat)) {
      throw makeHttpError(400, 'GitHub personal access token must be a valid non-empty string (<= 512 chars).');
    }
    if (!encryptionKey) {
      throw makeHttpError(500, 'Encryption key is required to store a workspace GitHub PAT safely.');
    }
    patEnc = encryptToken(rawPat.trim(), encryptionKey);
  }

  const id = makeId('ghr');
  const nowIso = (now instanceof Date ? now : new Date()).toISOString();
  db.prepare(
    `INSERT INTO github_repos (
       id, workspace_id, owner, repo, full_name, html_url, pat_enc,
       stars_count, forks_count, watchers_count, open_issues_count,
       created_by, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, NULL, ?, ?, ?)`
  ).run(id, workspaceId, valid.owner, valid.repo, valid.full_name, valid.html_url, patEnc, userId, nowIso, nowIso);

  const row = db.prepare(`SELECT * FROM github_repos WHERE id = ?`).get(id);
  return hydrateGithubRepo(row);
}

function listGithubRepos(db, workspaceId) {
  const rows = db.prepare(
    `SELECT * FROM github_repos WHERE workspace_id = ? ORDER BY created_at DESC, id DESC`
  ).all(workspaceId);
  return rows.map(hydrateGithubRepo);
}

function deleteGithubRepo(db, workspaceId, repoId) {
  if (typeof repoId !== 'string' || !/^[A-Za-z0-9_-]{4,64}$/.test(repoId.trim())) {
    throw makeHttpError(400, 'Invalid GitHub repo id.');
  }
  const res = db.prepare(
    `DELETE FROM github_repos WHERE workspace_id = ? AND id = ?`
  ).run(workspaceId, repoId.trim());
  return res.changes > 0;
}

async function syncGithubRepo(db, workspaceId, repoId, {
  encryptionKey = null,
  githubToken = null,
  fetchImpl = null,
  lookupImpl = null,
  now = new Date(),
} = {}) {
  if (typeof repoId !== 'string' || !/^[A-Za-z0-9_-]{4,64}$/.test(repoId.trim())) {
    throw makeHttpError(400, 'Invalid GitHub repo id.');
  }
  const row = db.prepare(
    `SELECT * FROM github_repos WHERE workspace_id = ? AND id = ?`
  ).get(workspaceId, repoId.trim());
  if (!row) {
    throw makeHttpError(404, 'Tracked GitHub repository not found in this workspace.');
  }

  const apiUrl = buildGithubApiUrl(row.owner, row.repo);
  let pat = null;
  if (row.pat_enc && encryptionKey) {
    pat = decryptToken(row.pat_enc, encryptionKey);
  }
  if (!pat && typeof githubToken === 'string' && githubToken.trim()) {
    pat = githubToken.trim();
  }
  const secrets = pat ? [pat] : [];
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'OmniSocial-Analytics/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(pat ? { Authorization: `Bearer ${pat}` } : {}),
  };

  let upstream;
  try {
    upstream = await safeJsonFetch(apiUrl, {
      method: 'GET',
      headers,
      fetchImpl,
      lookupImpl,
      secrets,
      allowedOrigin: 'https://api.github.com',
    });
  } catch (err) {
    const safeMsg = redactSecrets(err && err.message ? err.message : 'GitHub sync failed.', secrets);
    db.prepare(`UPDATE github_repos SET last_error = ?, updated_at = ? WHERE id = ?`)
      .run(safeMsg.slice(0, 500), (now instanceof Date ? now : new Date()).toISOString(), row.id);
    throw err;
  }

  if (!upstream.ok) {
    const detail = redactSecrets(
      (upstream.data && typeof upstream.data.message === 'string' && upstream.data.message)
      || `GitHub API returned HTTP ${upstream.status}.`,
      secrets
    );
    db.prepare(`UPDATE github_repos SET last_error = ?, updated_at = ? WHERE id = ?`)
      .run(detail.slice(0, 500), (now instanceof Date ? now : new Date()).toISOString(), row.id);
    const mappedStatus = upstream.status === 404 ? 404 : (upstream.status === 429 ? 429 : 502);
    throw makeHttpError(mappedStatus, `GitHub sync failed (${upstream.status}): ${detail}`, 'GITHUB_API_ERROR');
  }

  const payload = upstream.data || {};
  const stars = toNullableInt(payload.stargazers_count);
  const forks = toNullableInt(payload.forks_count);
  if (stars === null || forks === null) {
    const msg = 'GitHub API response did not include valid stargazers_count and forks_count.';
    db.prepare(`UPDATE github_repos SET last_error = ?, updated_at = ? WHERE id = ?`)
      .run(msg, (now instanceof Date ? now : new Date()).toISOString(), row.id);
    throw makeHttpError(502, msg, 'GITHUB_INVALID_PAYLOAD');
  }
  const watchers = toNullableInt(payload.subscribers_count ?? payload.watchers_count);
  const openIssues = toNullableInt(payload.open_issues_count);
  const description = typeof payload.description === 'string' ? payload.description.slice(0, 500) : (row.description || '');
  const defaultBranch = typeof payload.default_branch === 'string' ? payload.default_branch.slice(0, 120) : (row.default_branch || '');
  const language = typeof payload.language === 'string' ? payload.language.slice(0, 80) : (row.language || '');

  const snapshotDate = toIsoDate(now);
  const syncedAt = (now instanceof Date ? now : new Date()).toISOString();

  // Compute daily delta relative to the most recent snapshot strictly prior to snapshotDate
  const prior = db.prepare(
    `SELECT stars_count, forks_count
     FROM github_star_snapshots
     WHERE repo_id = ? AND snapshot_date < ?
     ORDER BY snapshot_date DESC
     LIMIT 1`
  ).get(row.id, snapshotDate);

  const starsDelta = prior ? stars - Number(prior.stars_count) : null;
  const forksDelta = prior ? forks - Number(prior.forks_count) : null;

  db.prepare(
    `INSERT INTO github_star_snapshots (
       repo_id, workspace_id, snapshot_date, stars_count, forks_count,
       watchers_count, open_issues_count, stars_delta, forks_delta, synced_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(repo_id, snapshot_date) DO UPDATE SET
       stars_count = excluded.stars_count,
       forks_count = excluded.forks_count,
       watchers_count = excluded.watchers_count,
       open_issues_count = excluded.open_issues_count,
       stars_delta = excluded.stars_delta,
       forks_delta = excluded.forks_delta,
       synced_at = excluded.synced_at`
  ).run(row.id, workspaceId, snapshotDate, stars, forks, watchers, openIssues, starsDelta, forksDelta, syncedAt);

  db.prepare(
    `UPDATE github_repos
     SET description = ?, stars_count = ?, forks_count = ?, watchers_count = ?,
         open_issues_count = ?, default_branch = ?, language = ?,
         last_synced_at = ?, last_error = '', updated_at = ?
     WHERE id = ?`
  ).run(description, stars, forks, watchers, openIssues, defaultBranch, language, syncedAt, syncedAt, row.id);

  const updatedRepo = hydrateGithubRepo(db.prepare(`SELECT * FROM github_repos WHERE id = ?`).get(row.id));
  const snapshotRow = db.prepare(
    `SELECT * FROM github_star_snapshots WHERE repo_id = ? AND snapshot_date = ?`
  ).get(row.id, snapshotDate);

  return {
    ok: true,
    repo: updatedRepo,
    snapshot: {
      repo_id: snapshotRow.repo_id,
      date: snapshotRow.snapshot_date,
      stars: Number(snapshotRow.stars_count),
      forks: Number(snapshotRow.forks_count),
      watchers: snapshotRow.watchers_count === null ? null : Number(snapshotRow.watchers_count),
      open_issues: snapshotRow.open_issues_count === null ? null : Number(snapshotRow.open_issues_count),
      stars_delta: snapshotRow.stars_delta === null ? null : Number(snapshotRow.stars_delta),
      forks_delta: snapshotRow.forks_delta === null ? null : Number(snapshotRow.forks_delta),
      synced_at: snapshotRow.synced_at,
    },
  };
}

function getGithubRepoTrend(db, workspaceId, repoId, {
  period = 30,
  now = new Date(),
} = {}) {
  const validPeriod = parsePeriod(period, 30);
  if (!validPeriod) {
    throw makeHttpError(400, 'period must be one of: 7, 30, 90.');
  }
  if (typeof repoId !== 'string' || !/^[A-Za-z0-9_-]{4,64}$/.test(repoId.trim())) {
    throw makeHttpError(400, 'Invalid GitHub repo id.');
  }
  const row = db.prepare(
    `SELECT * FROM github_repos WHERE workspace_id = ? AND id = ?`
  ).get(workspaceId, repoId.trim());
  if (!row) {
    throw makeHttpError(404, 'Tracked GitHub repository not found in this workspace.');
  }

  const range = computePeriodRanges(validPeriod, now);
  const snaps = db.prepare(
    `SELECT * FROM github_star_snapshots
     WHERE repo_id = ? AND snapshot_date <= ?
     ORDER BY snapshot_date ASC`
  ).all(row.id, range.currentEnd);

  const currentSnaps = snaps.filter((s) => s.snapshot_date >= range.currentStart && s.snapshot_date <= range.currentEnd);
  const prevSnaps = snaps.filter((s) => s.snapshot_date >= range.previousStart && s.snapshot_date <= range.previousEnd);

  // Baseline before current window (last snapshot strictly before currentStart)
  const beforeCurrent = snaps.filter((s) => s.snapshot_date < range.currentStart);
  const currentBaseline = beforeCurrent.length ? beforeCurrent[beforeCurrent.length - 1] : (currentSnaps[0] || null);
  const currentLatest = currentSnaps.length ? currentSnaps[currentSnaps.length - 1] : null;

  // Baseline before previous window (last snapshot strictly before previousStart)
  const beforePrev = snaps.filter((s) => s.snapshot_date < range.previousStart);
  const prevBaseline = beforePrev.length ? beforePrev[beforePrev.length - 1] : (prevSnaps[0] || null);
  const prevLatest = prevSnaps.length ? prevSnaps[prevSnaps.length - 1] : null;

  const computeGainAndVelocity = (baseline, latest) => {
    if (!baseline || !latest || baseline.snapshot_date === latest.snapshot_date) {
      return { starsGain: null, forksGain: null, elapsedDays: null, starsPerDay: null, forksPerDay: null };
    }
    const elapsedDays = daysBetweenIsoDates(baseline.snapshot_date, latest.snapshot_date);
    if (elapsedDays <= 0) {
      return { starsGain: null, forksGain: null, elapsedDays: null, starsPerDay: null, forksPerDay: null };
    }
    const starsGain = Number(latest.stars_count) - Number(baseline.stars_count);
    const forksGain = Number(latest.forks_count) - Number(baseline.forks_count);
    return {
      starsGain,
      forksGain,
      elapsedDays,
      starsPerDay: Math.round((starsGain / elapsedDays) * 100) / 100,
      forksPerDay: Math.round((forksGain / elapsedDays) * 100) / 100,
    };
  };

  const curVel = computeGainAndVelocity(currentBaseline, currentLatest);
  const prevVel = computeGainAndVelocity(prevBaseline, prevLatest);

  // Build daily series with recomputed day-over-day deltas from sorted snapshots so seeded & synced rows are always consistent
  const series = currentSnaps.map((snap, idx) => {
    const prevSnap = idx > 0 ? currentSnaps[idx - 1] : (beforeCurrent.length ? beforeCurrent[beforeCurrent.length - 1] : null);
    const computedStarDelta = prevSnap
      ? Number(snap.stars_count) - Number(prevSnap.stars_count)
      : (snap.stars_delta === null ? null : Number(snap.stars_delta));
    const computedForkDelta = prevSnap
      ? Number(snap.forks_count) - Number(prevSnap.forks_count)
      : (snap.forks_delta === null ? null : Number(snap.forks_delta));
    return {
      date: snap.snapshot_date,
      stars: Number(snap.stars_count),
      forks: Number(snap.forks_count),
      watchers: snap.watchers_count === null ? null : Number(snap.watchers_count),
      open_issues: snap.open_issues_count === null ? null : Number(snap.open_issues_count),
      stars_delta: computedStarDelta,
      forks_delta: computedForkDelta,
    };
  });

  let peakStarDay = null;
  for (const pt of series) {
    if (pt.stars_delta === null || pt.stars_delta <= 0) continue;
    if (!peakStarDay || pt.stars_delta > peakStarDay.stars_delta) {
      peakStarDay = { date: pt.date, stars_delta: pt.stars_delta };
    }
  }

  let trendDirection = null;
  if (curVel.starsPerDay !== null) {
    if (curVel.starsPerDay < 0) trendDirection = 'declining';
    else if (curVel.starsPerDay === 0) trendDirection = 'steady';
    else if (prevVel.starsPerDay !== null && curVel.starsPerDay > prevVel.starsPerDay) trendDirection = 'accelerating';
    else trendDirection = 'growing';
  }

  const repo = hydrateGithubRepo(row);
  return {
    ok: true,
    workspace_id: workspaceId,
    repo,
    period: validPeriod,
    range,
    summary: {
      latestStars: currentLatest ? Number(currentLatest.stars_count) : repo.stars_count,
      latestForks: currentLatest ? Number(currentLatest.forks_count) : repo.forks_count,
      latestWatchers: currentLatest && currentLatest.watchers_count !== null
        ? Number(currentLatest.watchers_count) : repo.watchers_count,
      latestOpenIssues: currentLatest && currentLatest.open_issues_count !== null
        ? Number(currentLatest.open_issues_count) : repo.open_issues_count,
      periodStarsGain: curVel.starsGain,
      periodForksGain: curVel.forksGain,
      elapsedDays: curVel.elapsedDays,
      starsPerDay: curVel.starsPerDay,
      forksPerDay: curVel.forksPerDay,
      starsGainDelta: computePeriodDelta(curVel.starsGain, prevVel.starsGain),
      forksGainDelta: computePeriodDelta(curVel.forksGain, prevVel.forksGain),
      starsTotalDelta: computePeriodDelta(
        currentLatest ? Number(currentLatest.stars_count) : null,
        prevLatest ? Number(prevLatest.stars_count) : null
      ),
      forksTotalDelta: computePeriodDelta(
        currentLatest ? Number(currentLatest.forks_count) : null,
        prevLatest ? Number(prevLatest.forks_count) : null
      ),
      peakStarDay,
      trendDirection,
      snapshotCount: series.length,
    },
    series,
    displayNullChar: DISPLAY_NULL_CHAR,
  };
}

module.exports = {
  LIVE_ANALYTICS_MIGRATION_SQL,
  ALLOWED_PERIODS,
  DISPLAY_NULL_CHAR,
  ACCOUNT_ANALYTICS_PLATFORMS,
  ACCOUNT_PLATFORM_SPECS,
  POST_ANALYTICS_PLATFORMS,
  normalizeAccountPlatform,
  normalizePostPlatform,
  parsePeriod,
  toNullableInt,
  toNullableFloat,
  formatHonestMetric,
  computePeriodRanges,
  computePeriodDelta,
  computeEngagementRate,
  upsertChannelSnapshots,
  getChannelAnalyticsSummary,
  syncChannelAnalytics,
  upsertPostMetrics,
  getPostAnalytics,
  syncPostAnalytics,
  askForPost,
  findPostConnection,
  hasPostNumbers,
  needsNewLogin,
  validateGithubOwnerAndRepo,
  validateGithubRepoInput,
  buildGithubApiUrl,
  addGithubRepo,
  listGithubRepos,
  deleteGithubRepo,
  syncGithubRepo,
  getGithubRepoTrend,
};
