'use strict';

// OmniSocial Phase 4 — ADR-002 Unified Tier-2 OAuth2/PKCE Vault
// Capabilities:
//   - Workspace BYOK OAuth apps (AES-256-GCM encrypted at rest via crypto-box.js)
//     with clean fallback priority: Workspace BYOK -> Server Env (OMNI_OAUTH_<PROVIDER>_CLIENT_ID/_SECRET)
//   - OAuth2 + PKCE S256 (RFC 7636) with 15-minute single-use anti-replay state
//   - multiAdd (PZ-038): atomic multi-page/account persistence with safe reconnect deduplication
//   - 1-Hour Client Shareable Connect Links (PZ-039): passwordless agency client OAuth onboarding
//   - Incremental Scope Detection & In-Place Provider Migration (PZ-041): e.g. tiktok -> tiktok-business
//   - Token Auto-Refresh with AES-256-GCM re-encryption & strict secret redaction
//   - Missing-Release Post Reconciliation (PZ-042) & Cached Native @Mentions (PZ-049)

const crypto = require('node:crypto');
const { encryptToken, decryptToken, hashState } = require('../crypto-box');
const { normalizeHandle } = require('../db');
const { memberRole } = require('../connect-team');
const facebookPageAdapter = require('./adapters/facebook-page');
const nativeInstagram = require('./adapters/instagram-standalone');
const linkedInstagram = require('./adapters/instagram-fb');
const { fetchOAuthAccounts, canIdentify } = require('./oauth-identity');
const FACEBOOK_PAGE_ID = /^[1-9][0-9]{0,39}$/;
const MESSENGER_SCOPES = new Set(['pages_messaging', 'pages_manage_metadata']);
const LINKED_IG_INBOX_SCOPES = ['instagram_manage_messages', 'pages_manage_metadata', 'pages_messaging'];

const STATE_TTL_MS = 15 * 60 * 1000;            // 15 minutes
const SELECTION_TTL_MS = 15 * 60 * 1000;        // 15 minutes for multiAdd page picker
const CLIENT_CONNECT_MAX_TTL_SEC = 7 * 86400;   // a client may need some days to answer; one use and cancel limit the risk
const CLIENT_CONNECT_DEFAULT_TTL_SEC = 3600;
const CLIENT_CONNECT_MIN_TTL_SEC = 60;          // 1 minute floor
const DEFAULT_MENTIONS_TTL_SEC = 24 * 3600;     // 24 hours cache
const MAX_RESPONSE_BYTES = 1024 * 1024;         // 1 MiB response cap
const DEFAULT_TIMEOUT_MS = 15000;
const MAX_TOKEN_LENGTH = 8192;
const MAX_PAGES_PER_BATCH = 100;

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\u206A-\u206F\uFEFF\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u;

// ============================================================================
// Additive SQLite Migration DDL (Ready for Integrator to Fold into db.js)
// ============================================================================

const OAUTH_VAULT_MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS workspace_oauth_apps (
  id TEXT PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  client_id TEXT NOT NULL,
  client_secret_enc TEXT NOT NULL,
  redirect_uri TEXT NOT NULL DEFAULT '',
  extra_config_enc TEXT,
  scopes_override TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (workspace_id, provider)
);
CREATE INDEX IF NOT EXISTS idx_workspace_oauth_apps_ws
  ON workspace_oauth_apps(workspace_id, provider);

CREATE TABLE IF NOT EXISTS oauth_pkce_states (
  id TEXT PRIMARY KEY,
  state_hash TEXT NOT NULL UNIQUE,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  provider TEXT NOT NULL,
  code_verifier_enc TEXT NOT NULL,
  code_challenge TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  requested_scopes TEXT NOT NULL DEFAULT '',
  reconnect_connection_id INTEGER REFERENCES social_connections(id) ON DELETE SET NULL,
  client_connect_token_id TEXT,
  meta_json TEXT NOT NULL DEFAULT '{}',
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_oauth_pkce_states_ws
  ON oauth_pkce_states(workspace_id, provider, expires_at);
CREATE INDEX IF NOT EXISTS idx_oauth_pkce_states_exp
  ON oauth_pkce_states(expires_at);

CREATE TABLE IF NOT EXISTS client_connect_tokens (
  id TEXT PRIMARY KEY,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  token_hash TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL DEFAULT '',
  customer_id TEXT,
  label TEXT NOT NULL DEFAULT '',
  redirect_url TEXT NOT NULL DEFAULT '',
  allow_multiple INTEGER NOT NULL DEFAULT 0 CHECK (allow_multiple IN (0, 1)),
  max_uses INTEGER NOT NULL DEFAULT 1 CHECK (max_uses >= 1),
  use_count INTEGER NOT NULL DEFAULT 0 CHECK (use_count >= 0),
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  last_used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_client_connect_tokens_ws
  ON client_connect_tokens(workspace_id, created_at DESC);

CREATE TABLE IF NOT EXISTS mentions_cache (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  connection_id INTEGER NOT NULL REFERENCES social_connections(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  query_norm TEXT NOT NULL,
  mention_id TEXT NOT NULL,
  handle TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  meta_json TEXT NOT NULL DEFAULT '{}',
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (connection_id, mention_id)
);
CREATE INDEX IF NOT EXISTS idx_mentions_cache_lookup
  ON mentions_cache(connection_id, query_norm, expires_at);
CREATE INDEX IF NOT EXISTS idx_mentions_cache_ws
  ON mentions_cache(workspace_id, provider, handle);
`;

// ============================================================================
// Tier-2 OAuth2 Provider Definitions, Scopes & Migration Paths
// ============================================================================

const DEFAULT_SCOPE_FEATURES = Object.freeze({
  // Meta / Instagram / Facebook / Threads
  instagram_basic: 'Instagram Profile Access',
  instagram_content_publish: 'Instagram Publishing',
  instagram_manage_comments: 'Comment-to-DM & Auto-Reply Automations',
  instagram_manage_insights: 'Instagram Account & Post Analytics',
  instagram_manage_messages: 'Instagram Direct Message Replies',
  instagram_business_basic: 'Instagram Standalone Profile Access',
  instagram_business_content_publish: 'Instagram Standalone Publishing',
  instagram_business_manage_comments: 'Instagram Comment Automations',
  instagram_business_manage_insights: 'Instagram Insights & Analytics',
  instagram_business_manage_messages: 'Instagram DM Automations',
  pages_show_list: 'Multi-Page Discovery (multiAdd)',
  pages_read_engagement: 'Facebook Page Analytics & Comments',
  pages_manage_posts: 'Facebook Page Publishing',
  pages_manage_engagement: 'Facebook Comment-to-DM & Engagement',
  pages_messaging: 'Facebook Messenger Replies',
  business_management: 'Meta Business Asset Discovery',
  threads_basic: 'Threads Profile Access',
  threads_content_publish: 'Threads Publishing & Replies',
  threads_manage_insights: 'Threads Analytics',
  threads_manage_replies: 'Threads Auto-Plug Replies',

  // LinkedIn
  openid: 'OpenID Profile Verification',
  profile: 'LinkedIn Member Profile',
  email: 'LinkedIn Member Email',
  w_member_social: 'LinkedIn Personal Publishing & Comments',
  r_organization_social: 'LinkedIn Page Analytics & Mentions',
  w_organization_social: 'LinkedIn Company Page Publishing',
  rw_organization_admin: 'LinkedIn Organization Discovery (multiAdd)',

  // YouTube / Google Business Profile
  'https://www.googleapis.com/auth/youtube.upload': 'YouTube Video & Shorts Upload',
  'https://www.googleapis.com/auth/youtube.readonly': 'YouTube Channel Discovery',
  'https://www.googleapis.com/auth/yt-analytics.readonly': 'YouTube Analytics',
  'https://www.googleapis.com/auth/business.manage': 'Google Business Profile Locations, Posts & Insights',

  // TikTok Creator & Business
  'user.info.basic': 'TikTok Profile Info',
  'user.info.profile': 'TikTok Extended Profile',
  'user.info.stats': 'TikTok Account Analytics',
  'video.upload': 'TikTok Draft Inbox Upload',
  'video.publish': 'TikTok Direct Publishing',
  'video.list': 'TikTok Release Reconciliation & Video Analytics',
  'biz.creator.info': 'TikTok Business Creator Profile & Analytics',
  'biz.creator.insights': 'TikTok Business Post Insights',
  'video.data': 'TikTok Business Video Performance & Reconciliation',
  'comment.list': 'TikTok Business Comment Management',
  'comment.list.manage': 'TikTok Business Comment Replies',
  'business.music': 'TikTok Commercial Music Library',

  // Pinterest / Reddit / X / Tumblr / Niche
  'boards:read': 'Pinterest Board Picker',
  'boards:write': 'Pinterest Board Creation',
  'pins:read': 'Pinterest Pin Analytics',
  'pins:write': 'Pinterest Pin Publishing',
  'user_accounts:read': 'Pinterest Account Analytics',
  identity: 'Reddit Account Identity',
  submit: 'Reddit Post Publishing',
  read: 'Reddit Subreddit & Flair Discovery',
  flair: 'Reddit Flair Assignment',
  mysubreddits: 'Reddit Subscribed Communities',
  'tweet.read': 'X Post Reading & Analytics',
  'tweet.write': 'X Post & Thread Publishing',
  'users.read': 'X Profile & @Mentions Lookup',
  'offline.access': 'Automatic Token Refresh',
  basic: 'Basic Account Profile',
  write: 'Content Publishing',
  'user:write:chat': 'Live Stream Chat Publishing',
  'moderator:manage:announcements': 'Twitch Colored Chat Announcements',
  wall: 'VK Wall Publishing & Analytics',
  photos: 'VK Photo Uploads',
  offline: 'VK Long-Lived Access',
  upload: 'Dribbble Shot Upload',
});

const OAUTH_PROVIDERS = Object.freeze({
  instagram: Object.freeze({
    id: 'instagram',
    label: 'Instagram (Facebook Business)',
    platform: 'Instagram',
    envPrefixes: ['INSTAGRAM', 'INSTAGRAM_FB'],
    authorizeUrl: 'https://www.facebook.com/v21.0/dialog/oauth',
    tokenUrl: 'https://graph.facebook.com/v21.0/oauth/access_token',
    scopeSeparator: ',',
    multiAdd: true,
    tokenAuthMethod: 'body',
    requiredScopes: [
      'instagram_basic',
      'instagram_content_publish',
      'instagram_manage_comments',
      'instagram_manage_insights',
      'pages_show_list',
      'pages_read_engagement',
      'business_management',
    ],
  }),
  'instagram-standalone': Object.freeze({
    id: 'instagram-standalone',
    label: 'Instagram (Standalone Login)',
    platform: 'Instagram',
    envPrefixes: ['INSTAGRAM_STANDALONE'],
    authorizeUrl: 'https://www.instagram.com/oauth/authorize',
    tokenUrl: 'https://api.instagram.com/oauth/access_token',
    scopeSeparator: ',',
    multiAdd: false,
    tokenAuthMethod: 'body',
    requiredScopes: [
      'instagram_business_basic',
      'instagram_business_content_publish',
      'instagram_business_manage_comments',
      'instagram_business_manage_insights',
      'instagram_business_manage_messages',
    ],
  }),
  facebook: Object.freeze({
    id: 'facebook',
    label: 'Facebook Page',
    platform: 'Facebook Page',
    envPrefixes: ['FACEBOOK', 'FACEBOOK_PAGE'],
    authorizeUrl: 'https://www.facebook.com/v21.0/dialog/oauth',
    tokenUrl: 'https://graph.facebook.com/v21.0/oauth/access_token',
    scopeSeparator: ',',
    multiAdd: true,
    tokenAuthMethod: 'body',
    requiredScopes: [
      'pages_show_list',
      'pages_read_engagement',
      'pages_manage_posts',
      'pages_manage_engagement',
      'business_management',
    ],
  }),
  threads: Object.freeze({
    id: 'threads',
    label: 'Threads',
    platform: 'Threads',
    envPrefixes: ['THREADS'],
    authorizeUrl: 'https://threads.net/oauth/authorize',
    tokenUrl: 'https://graph.threads.net/oauth/access_token',
    scopeSeparator: ',',
    multiAdd: false,
    tokenAuthMethod: 'body',
    requiredScopes: [
      'threads_basic',
      'threads_content_publish',
      'threads_manage_insights',
      'threads_manage_replies',
    ],
  }),
  linkedin: Object.freeze({
    id: 'linkedin',
    label: 'LinkedIn Personal Profile',
    platform: 'LinkedIn Profile',
    envPrefixes: ['LINKEDIN', 'LINKEDIN_PERSONAL'],
    authorizeUrl: 'https://www.linkedin.com/oauth/v2/authorization',
    tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
    scopeSeparator: ' ',
    multiAdd: false,
    tokenAuthMethod: 'body',
    requiredScopes: ['openid', 'profile', 'email', 'w_member_social'],
  }),
  'linkedin-page': Object.freeze({
    id: 'linkedin-page',
    label: 'LinkedIn Company Page',
    platform: 'LinkedIn Page',
    envPrefixes: ['LINKEDIN_PAGE', 'LINKEDIN'],
    authorizeUrl: 'https://www.linkedin.com/oauth/v2/authorization',
    tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
    scopeSeparator: ' ',
    multiAdd: true,
    tokenAuthMethod: 'body',
    requiredScopes: [
      'openid',
      'profile',
      'w_organization_social',
      'r_organization_social',
      'rw_organization_admin',
    ],
  }),
  youtube: Object.freeze({
    id: 'youtube',
    label: 'YouTube',
    platform: 'YouTube',
    envPrefixes: ['YOUTUBE', 'GOOGLE'],
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopeSeparator: ' ',
    multiAdd: true,
    tokenAuthMethod: 'body',
    extraAuthParams: { access_type: 'offline', prompt: 'select_account consent' },
    requiredScopes: [
      'https://www.googleapis.com/auth/youtube.upload',
      'https://www.googleapis.com/auth/youtube.readonly',
      'https://www.googleapis.com/auth/yt-analytics.readonly',
    ],
  }),
  tiktok: Object.freeze({
    id: 'tiktok',
    label: 'TikTok (Creator)',
    platform: 'TikTok',
    envPrefixes: ['TIKTOK'],
    authorizeUrl: 'https://www.tiktok.com/v2/auth/authorize/',
    tokenUrl: 'https://open.tiktokapis.com/v2/oauth/token/',
    scopeSeparator: ',',
    multiAdd: false,
    tokenAuthMethod: 'body',
    usesClientKey: true,
    requiredScopes: ['user.info.basic', 'user.info.stats', 'video.upload', 'video.publish', 'video.list'],
  }),
  'tiktok-business': Object.freeze({
    id: 'tiktok-business',
    label: 'TikTok Business',
    platform: 'TikTok',
    envPrefixes: ['TIKTOK_BUSINESS'],
    authorizeUrl: 'https://www.tiktok.com/v2/auth/authorize/',
    tokenUrl: 'https://business-api.tiktok.com/open_api/v1.3/tt_user/oauth2/token/',
    refreshUrl: 'https://business-api.tiktok.com/open_api/v1.3/tt_user/oauth2/refresh_token/',
    scopeSeparator: ',',
    multiAdd: false,
    tokenAuthMethod: 'body',
    usesClientKey: true,
    requiredScopes: [
      'user.info.basic',
      'video.publish',
      'video.list',
      'biz.creator.info',
      'biz.creator.insights',
      'comment.list',
      'comment.list.manage',
    ],
  }),
  pinterest: Object.freeze({
    id: 'pinterest',
    label: 'Pinterest',
    platform: 'Pinterest',
    envPrefixes: ['PINTEREST'],
    authorizeUrl: 'https://www.pinterest.com/oauth/',
    tokenUrl: 'https://api.pinterest.com/v5/oauth/token',
    scopeSeparator: ',',
    multiAdd: false,
    tokenAuthMethod: 'basic',
    requiredScopes: ['boards:read', 'boards:write', 'pins:read', 'pins:write', 'user_accounts:read'],
  }),
  reddit: Object.freeze({
    id: 'reddit',
    label: 'Reddit',
    platform: 'Reddit',
    envPrefixes: ['REDDIT'],
    authorizeUrl: 'https://www.reddit.com/api/v1/authorize',
    tokenUrl: 'https://www.reddit.com/api/v1/access_token',
    scopeSeparator: ' ',
    multiAdd: false,
    tokenAuthMethod: 'basic',
    extraAuthParams: { duration: 'permanent' },
    requiredScopes: ['identity', 'submit', 'read', 'flair', 'mysubreddits'],
  }),
  gbp: Object.freeze({
    id: 'gbp',
    label: 'Google Business Profile',
    platform: 'Google Business Profile',
    envPrefixes: ['GBP', 'GMB', 'GOOGLE_BUSINESS'],
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scopeSeparator: ' ',
    multiAdd: true,
    tokenAuthMethod: 'body',
    extraAuthParams: { access_type: 'offline', prompt: 'select_account consent' },
    requiredScopes: ['https://www.googleapis.com/auth/business.manage'],
  }),
  tumblr: Object.freeze({
    id: 'tumblr',
    label: 'Tumblr',
    platform: 'Tumblr',
    envPrefixes: ['TUMBLR'],
    authorizeUrl: 'https://www.tumblr.com/oauth2/authorize',
    tokenUrl: 'https://api.tumblr.com/v2/oauth2/token',
    scopeSeparator: ' ',
    multiAdd: true,
    tokenAuthMethod: 'body',
    requiredScopes: ['basic', 'write', 'offline_access'],
  }),
  x: Object.freeze({
    id: 'x',
    label: 'X (Twitter BYO OAuth2)',
    platform: 'X (Twitter)',
    envPrefixes: ['X', 'X_BYO', 'TWITTER'],
    authorizeUrl: 'https://twitter.com/i/oauth2/authorize',
    tokenUrl: 'https://api.twitter.com/2/oauth2/token',
    scopeSeparator: ' ',
    multiAdd: false,
    tokenAuthMethod: 'basic',
    requiredScopes: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'],
  }),
  dribbble: Object.freeze({
    id: 'dribbble',
    label: 'Dribbble',
    platform: 'Dribbble',
    envPrefixes: ['DRIBBBLE'],
    authorizeUrl: 'https://dribbble.com/oauth/authorize',
    tokenUrl: 'https://dribbble.com/oauth/token',
    scopeSeparator: ' ',
    multiAdd: false,
    tokenAuthMethod: 'body',
    requiredScopes: ['public', 'upload'],
  }),
  twitch: Object.freeze({
    id: 'twitch',
    label: 'Twitch',
    platform: 'Twitch',
    envPrefixes: ['TWITCH'],
    authorizeUrl: 'https://id.twitch.tv/oauth2/authorize',
    tokenUrl: 'https://id.twitch.tv/oauth2/token',
    scopeSeparator: ' ',
    multiAdd: false,
    tokenAuthMethod: 'body',
    requiredScopes: ['user:write:chat', 'moderator:manage:announcements'],
  }),
  kick: Object.freeze({
    id: 'kick',
    label: 'Kick',
    platform: 'Kick',
    envPrefixes: ['KICK'],
    authorizeUrl: 'https://id.kick.com/oauth/authorize',
    tokenUrl: 'https://id.kick.com/oauth/token',
    scopeSeparator: ' ',
    multiAdd: false,
    tokenAuthMethod: 'body',
    requiredScopes: ['user:read', 'chat:write'],
  }),
  whop: Object.freeze({
    id: 'whop',
    label: 'Whop',
    platform: 'Whop',
    envPrefixes: ['WHOP'],
    authorizeUrl: 'https://whop.com/oauth',
    tokenUrl: 'https://api.whop.com/api/v5/oauth/token',
    scopeSeparator: ' ',
    multiAdd: false,
    tokenAuthMethod: 'body',
    requiredScopes: ['company:basic:read', 'forum:post:write'],
  }),
  vk: Object.freeze({
    id: 'vk',
    label: 'VK',
    platform: 'VK',
    envPrefixes: ['VK'],
    authorizeUrl: 'https://id.vk.com/authorize',
    tokenUrl: 'https://id.vk.com/oauth2/auth',
    scopeSeparator: ' ',
    multiAdd: false,
    tokenAuthMethod: 'body',
    requiredScopes: ['wall', 'photos', 'offline'],
  }),
  mewe: Object.freeze({
    id: 'mewe',
    label: 'MeWe',
    platform: 'MeWe',
    envPrefixes: ['MEWE'],
    authorizeUrl: 'https://mewe.com/oauth/authorize',
    tokenUrl: 'https://api.mewe.com/oauth/token',
    scopeSeparator: ' ',
    multiAdd: false,
    tokenAuthMethod: 'body',
    requiredScopes: ['profile', 'post:write'],
  }),
  farcaster: Object.freeze({
    id: 'farcaster',
    label: 'Farcaster / Warpcast',
    platform: 'Farcaster',
    envPrefixes: ['FARCASTER', 'NEYNAR', 'WRAPCAST'],
    authorizeUrl: 'https://app.neynar.com/login',
    tokenUrl: 'https://api.neynar.com/v2/farcaster/signer',
    scopeSeparator: ' ',
    multiAdd: false,
    tokenAuthMethod: 'body',
    requiredScopes: ['cast:write'],
  }),
  moltbook: Object.freeze({
    id: 'moltbook',
    label: 'Moltbook',
    platform: 'Moltbook',
    envPrefixes: ['MOLTBOOK'],
    authorizeUrl: 'https://www.moltbook.com/oauth/authorize',
    tokenUrl: 'https://www.moltbook.com/api/v1/oauth/token',
    scopeSeparator: ' ',
    multiAdd: false,
    tokenAuthMethod: 'body',
    requiredScopes: ['post:write'],
  }),
});

const PROVIDER_ALIASES = Object.freeze({
  'instagram-fb': 'instagram',
  instagram_fb: 'instagram',
  ig: 'instagram',
  'ig-standalone': 'instagram-standalone',
  instagram_standalone: 'instagram-standalone',
  'facebook-page': 'facebook',
  facebook_page: 'facebook',
  fb: 'facebook',
  'linkedin-personal': 'linkedin',
  linkedin_personal: 'linkedin',
  linkedin_profile: 'linkedin',
  'linkedin-profile': 'linkedin',
  linkedin_page: 'linkedin-page',
  'tiktok-creator': 'tiktok',
  tiktok_business: 'tiktok-business',
  gmb: 'gbp',
  google_business_profile: 'gbp',
  'google-business-profile': 'gbp',
  'x-byo': 'x',
  x_byo: 'x',
  twitter: 'x',
  wrapcast: 'farcaster',
});

// Compatible in-place migration map (PZ-041): source -> allowed target providers
const DEFAULT_PROVIDER_MIGRATIONS = Object.freeze({
  tiktok: ['tiktok-business'],
  'tiktok-business': ['tiktok'],
  instagram: ['instagram-standalone'],
  'instagram-standalone': ['instagram'],
  linkedin: ['linkedin-page'],
  'linkedin-page': ['linkedin'],
});

// The names the connect catalog asks for. The OMNI_OAUTH_ names above still win.
const CATALOG_ENV = Object.freeze({
  instagram: ['META_APP_ID', 'META_APP_SECRET'], facebook: ['META_APP_ID', 'META_APP_SECRET'],
  threads: ['THREADS_APP_ID', 'THREADS_APP_SECRET'],
  linkedin: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'], 'linkedin-page': ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
  youtube: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'], gbp: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
  tiktok: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'], x: ['X_CLIENT_ID', 'X_CLIENT_SECRET'],
  pinterest: ['PINTEREST_APP_ID', 'PINTEREST_APP_SECRET'], reddit: ['REDDIT_CLIENT_ID', 'REDDIT_CLIENT_SECRET'],
  tumblr: ['TUMBLR_CONSUMER_KEY', 'TUMBLR_CONSUMER_SECRET'], twitch: ['TWITCH_CLIENT_ID', 'TWITCH_CLIENT_SECRET'],
});

const LEGACY_AGGREGATOR_PROVIDERS = new Set(['bulkpublish', 'upload-post', 'postfast', 'manual']);

// ============================================================================
// Pure Utility & Security Helpers
// ============================================================================

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(10).toString('hex')}`;
}

function nowDate(now) {
  if (typeof now === 'function') return new Date(now());
  if (now instanceof Date) return new Date(now.getTime());
  if (typeof now === 'number' || typeof now === 'string') return new Date(now);
  return new Date();
}

function toIsoUtc(date) {
  return date.toISOString();
}

function toSqliteUtc(date) {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function makeError(message, { status = 400, code = 'OAUTH_VAULT_ERROR', details } = {}) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  if (details !== undefined) err.details = details;
  return err;
}

function normalizeOAuthProvider(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toLowerCase().replace(/[\s]+/g, '-');
  if (!cleaned) return '';
  if (Object.hasOwn(OAUTH_PROVIDERS, cleaned)) return cleaned;
  if (Object.hasOwn(PROVIDER_ALIASES, cleaned)) return PROVIDER_ALIASES[cleaned];
  const dashed = cleaned.replace(/_/g, '-');
  if (Object.hasOwn(OAUTH_PROVIDERS, dashed)) return dashed;
  if (Object.hasOwn(PROVIDER_ALIASES, dashed)) return PROVIDER_ALIASES[dashed];
  return '';
}

function getProviderSpec(provider, { adapters } = {}) {
  const id = normalizeOAuthProvider(provider);
  const base = id ? OAUTH_PROVIDERS[id] : null;
  const adapter = adapters
    ? (typeof adapters.get === 'function' ? adapters.get(id) : adapters[id] || adapters[provider])
    : null;
  if (!base && !adapter) return null;
  const oauthCfg = (adapter && adapter.oauthConfig) || {};
  return {
    id: id || (adapter && adapter.id) || String(provider),
    label: (base && base.label) || (adapter && (adapter.label || adapter.name)) || id,
    platform: (base && base.platform) || (adapter && (adapter.name || adapter.label)) || id,
    envPrefixes: (base && base.envPrefixes) || [String(id || provider).toUpperCase().replace(/[^A-Z0-9]+/g, '_')],
    authorizeUrl: oauthCfg.authorizeUrl || (base && base.authorizeUrl) || '',
    tokenUrl: oauthCfg.tokenUrl || (base && base.tokenUrl) || '',
    refreshUrl: oauthCfg.refreshUrl || (base && base.refreshUrl) || oauthCfg.tokenUrl || (base && base.tokenUrl) || '',
    scopeSeparator: oauthCfg.scopeSeparator || (base && base.scopeSeparator) || ' ',
    multiAdd: Boolean(oauthCfg.multiAdd ?? (base && base.multiAdd)),
    tokenAuthMethod: oauthCfg.tokenAuthMethod || (base && base.tokenAuthMethod) || 'body',
    usesClientKey: Boolean(oauthCfg.usesClientKey ?? (base && base.usesClientKey)),
    extraAuthParams: { ...((base && base.extraAuthParams) || {}), ...(oauthCfg.extraAuthParams || {}) },
    requiredScopes: Array.isArray(adapter && adapter.requiredScopes) && adapter.requiredScopes.length
      ? [...adapter.requiredScopes]
      : [...((base && base.requiredScopes) || [])],
    scopeFeatures: { ...DEFAULT_SCOPE_FEATURES, ...((adapter && adapter.scopeFeatures) || {}) },
    adapter: adapter || null,
  };
}

function redactSecrets(text, secrets = []) {
  let out = String(text ?? '');
  const list = [...new Set(secrets.filter((s) => typeof s === 'string' && s.length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const secret of list) {
    if (out.includes(secret)) {
      out = out.split(secret).join('[redacted]');
    }
  }
  return out;
}

function isSafeRedirectUri(rawUri) {
  if (typeof rawUri !== 'string' || !rawUri.trim() || rawUri.length > 1024) return false;
  if (CONTROL_CHARS_RE.test(rawUri) || rawUri.includes('\\')) return false;
  let u;
  try {
    u = new URL(rawUri.trim());
  } catch {
    return false;
  }
  if (u.username || u.password || u.hash) return false;
  if (u.protocol === 'https:') {
    const host = u.hostname.toLowerCase();
    if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
      return false;
    }
    return true;
  }
  if (u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname.toLowerCase())) {
    return true;
  }
  return false;
}

function isSafeUpstreamTokenUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim() || rawUrl.length > 1024) return false;
  if (CONTROL_CHARS_RE.test(rawUrl)) return false;
  let u;
  try {
    u = new URL(rawUrl.trim());
  } catch {
    return false;
  }
  if (u.username || u.password) return false;
  if (u.protocol === 'https:') {
    const host = u.hostname.toLowerCase();
    if (!host || host.endsWith('.local') || host.endsWith('.internal')) return false;
    return true;
  }
  if (u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname.toLowerCase())) {
    return true;
  }
  return false;
}

function parseScopeList(raw) {
  if (!raw) return [];
  const items = Array.isArray(raw)
    ? raw.flatMap((x) => (typeof x === 'string' ? x.split(/[\s,]+/) : []))
    : typeof raw === 'string'
      ? raw.split(/[\s,]+/)
      : [];
  return [...new Set(items.map((s) => s.trim()).filter((s) => s && !CONTROL_CHARS_RE.test(s)))];
}

function parseJsonSafe(raw, fallback = {}) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

async function readJsonCapped(res, maxBytes = MAX_RESPONSE_BYTES) {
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
          throw makeError('Upstream OAuth response exceeded 1 MiB safety cap.', { status: 502, code: 'UPSTREAM_TOO_LARGE' });
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
    }
    const text = Buffer.concat(chunks).toString('utf8');
    if (!text.trim()) return {};
    try { return JSON.parse(text); } catch { return { raw_text: text.slice(0, 500) }; }
  }
  if (res && typeof res.text === 'function') {
    const text = String(await res.text());
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      throw makeError('Upstream OAuth response exceeded 1 MiB safety cap.', { status: 502, code: 'UPSTREAM_TOO_LARGE' });
    }
    if (!text.trim()) return {};
    try { return JSON.parse(text); } catch { return { raw_text: text.slice(0, 500) }; }
  }
  if (res && typeof res.json === 'function') {
    return res.json().catch(() => ({}));
  }
  return {};
}

function writeAudit(db, workspaceId, actorUserId, action, target, detail = '') {
  try {
    db.prepare(
      'INSERT INTO audit_log (workspace_id, actor_user_id, action, target, detail) VALUES (?, ?, ?, ?, ?)'
    ).run(
      workspaceId || null,
      actorUserId || null,
      String(action).slice(0, 120),
      String(target || '').slice(0, 200),
      String(detail || '').slice(0, 500)
    );
  } catch {
    // Non-fatal if caller runs minimal schema without audit_log
  }
}

function sanitizeConnectionRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    provider: row.provider,
    platform: row.platform,
    handle: row.handle,
    external_account_id: row.external_account_id || '',
    custom_name: row.custom_name ?? null,
    disabled: Boolean(row.disabled),
    customer_id: row.customer_id ?? null,
    extra_settings: parseJsonSafe(row.extra_settings, {}),
    status: row.status,
    scopes: row.scopes || '',
    token_expires_at: row.token_expires_at || null,
    has_token: Boolean(row.access_token_enc),
    refresh_supported: Boolean(row.refresh_token_enc),
    connected_at: row.connected_at || null,
    last_checked_at: row.last_checked_at || null,
    last_refreshed_at: row.last_refreshed_at || null,
    updated_at: row.updated_at || null,
  };
}

function sanitizeByokAppRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    provider: row.provider,
    client_id: row.client_id,
    has_secret: Boolean(row.client_secret_enc),
    has_extra_config: Boolean(row.extra_config_enc),
    redirect_uri: row.redirect_uri || '',
    scopes_override: row.scopes_override || '',
    enabled: Boolean(row.enabled),
    created_by: row.created_by ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// ============================================================================
// 1. PKCE S256 Primitives (RFC 7636)
// ============================================================================

function computePkceS256(codeVerifier) {
  return crypto.createHash('sha256').update(String(codeVerifier), 'utf8').digest('base64url');
}

function generatePkcePair() {
  // 32 random bytes -> 43 base64url chars (exact RFC 7636 S256 minimum length with 256 bits entropy)
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = computePkceS256(codeVerifier);
  return {
    codeVerifier,
    codeChallenge,
    codeChallengeMethod: 'S256',
  };
}

function verifyPkceS256(codeVerifier, codeChallenge) {
  if (typeof codeVerifier !== 'string' || typeof codeChallenge !== 'string') return false;
  if (!/^[A-Za-z0-9\-._~]{43,128}$/.test(codeVerifier)) return false;
  if (!/^[A-Za-z0-9_-]{43}$/.test(codeChallenge)) return false;
  const computed = computePkceS256(codeVerifier);
  const a = Buffer.from(computed, 'utf8');
  const b = Buffer.from(codeChallenge, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ============================================================================
// 2. Workspace BYOK OAuth Apps & Priority Credential Resolver
// ============================================================================

function resolveServerEnvCredentials(provider, { env = process.env, adapters } = {}) {
  const spec = getProviderSpec(provider, { adapters });
  if (!spec) return null;
  const prefixes = [...new Set(spec.envPrefixes)];
  for (const prefix of prefixes) {
    const clientId = String(env[`OMNI_OAUTH_${prefix}_CLIENT_ID`] || '').trim();
    const clientSecret = String(
      env[`OMNI_OAUTH_${prefix}_CLIENT_SECRET`]
      || env[`OMNI_OAUTH_${prefix}_SECRET`]
      || ''
    ).trim();
    if (clientId && clientSecret) {
      const redirectUri = String(env[`OMNI_OAUTH_${prefix}_REDIRECT_URI`] || '').trim();
      const scopesOverride = String(env[`OMNI_OAUTH_${prefix}_SCOPES`] || '').trim();
      return {
        source: 'server_env',
        provider: spec.id,
        clientId,
        clientSecret,
        redirectUri,
        scopesOverride,
        extraConfig: {},
        appId: null,
      };
    }
  }
  const [idName, secretName] = CATALOG_ENV[spec.id] || [];
  const clientId = idName ? String(env[idName] || '').trim() : '';
  const clientSecret = secretName ? String(env[secretName] || '').trim() : '';
  return clientId && clientSecret
    ? { source: 'server_env', provider: spec.id, clientId, clientSecret, redirectUri: '', scopesOverride: '', extraConfig: {}, appId: null }
    : null;
}

function resolveOAuthCredentials(db, workspaceId, provider, { encryptionKey, env = process.env, adapters } = {}) {
  const spec = getProviderSpec(provider, { adapters });
  if (!spec) return null;

  // Priority (1): Workspace-level encrypted BYOK OAuth app
  if (db && workspaceId) {
    const row = db.prepare(
      `SELECT * FROM workspace_oauth_apps
       WHERE workspace_id = ? AND provider = ? AND enabled = 1`
    ).get(workspaceId, spec.id);
    if (row) {
      if (!encryptionKey) {
        throw makeError('Encryption key is required to decrypt workspace BYOK OAuth credentials.', {
          status: 500,
          code: 'ENCRYPTION_KEY_REQUIRED',
        });
      }
      const clientSecret = decryptToken(row.client_secret_enc, encryptionKey);
      if (!clientSecret) {
        throw makeError(`Failed to decrypt BYOK OAuth secret for ${spec.id}.`, {
          status: 500,
          code: 'BYOK_SECRET_DECRYPT_FAILED',
        });
      }
      let extraConfig = {};
      if (row.extra_config_enc) {
        const decExtra = decryptToken(row.extra_config_enc, encryptionKey);
        extraConfig = parseJsonSafe(decExtra, {});
      }
      return {
        source: 'workspace_byok',
        provider: spec.id,
        clientId: row.client_id,
        clientSecret,
        redirectUri: row.redirect_uri || '',
        scopesOverride: row.scopes_override || '',
        extraConfig,
        appId: row.id,
      };
    }
  }

  // Priority (2): Server environment variables (OMNI_OAUTH_<PROVIDER>_CLIENT_ID / _SECRET)
  return resolveServerEnvCredentials(spec.id, { env, adapters });
}

function listWorkspaceOAuthApps(db, workspaceId, { env = process.env, adapters } = {}) {
  const rows = db.prepare(
    `SELECT id, workspace_id, provider, client_id, client_secret_enc, redirect_uri,
            extra_config_enc, scopes_override, enabled, created_by, created_at, updated_at
     FROM workspace_oauth_apps
     WHERE workspace_id = ?
     ORDER BY provider ASC`
  ).all(workspaceId);
  const apps = rows.map(sanitizeByokAppRow);
  const envFallbackProviders = Object.keys(OAUTH_PROVIDERS).filter(
    (p) => Boolean(resolveServerEnvCredentials(p, { env, adapters }))
  );
  return { apps, env_fallback_providers: envFallbackProviders };
}

function upsertWorkspaceOAuthApp(db, {
  workspaceId,
  provider,
  clientId,
  clientSecret,
  redirectUri = '',
  scopesOverride = '',
  extraConfig = null,
  enabled = true,
  userId = null,
  encryptionKey,
  now,
} = {}) {
  const normalizedProvider = normalizeOAuthProvider(provider);
  if (!normalizedProvider) {
    throw makeError(`Unsupported OAuth provider: ${String(provider || '')}`, {
      status: 400,
      code: 'UNSUPPORTED_PROVIDER',
    });
  }
  if (!encryptionKey) {
    throw makeError('Encryption key is required to store BYOK OAuth secrets.', {
      status: 500,
      code: 'ENCRYPTION_KEY_REQUIRED',
    });
  }
  const cleanClientId = typeof clientId === 'string' ? clientId.trim() : '';
  if (!cleanClientId || cleanClientId.length > 256 || CONTROL_CHARS_RE.test(cleanClientId)) {
    throw makeError('client_id must be a valid string (1-256 characters).', {
      status: 400,
      code: 'INVALID_CLIENT_ID',
    });
  }
  const cleanRedirect = typeof redirectUri === 'string' ? redirectUri.trim() : '';
  if (cleanRedirect && !isSafeRedirectUri(cleanRedirect)) {
    throw makeError('redirect_uri must be a valid HTTPS or localhost loopback URI without credentials.', {
      status: 400,
      code: 'INVALID_REDIRECT_URI',
    });
  }
  const cleanScopes = parseScopeList(scopesOverride).join(' ');
  if (cleanScopes.length > 1024) {
    throw makeError('scopes_override must not exceed 1024 characters.', {
      status: 400,
      code: 'INVALID_SCOPES',
    });
  }

  const existing = db.prepare(
    'SELECT * FROM workspace_oauth_apps WHERE workspace_id = ? AND provider = ?'
  ).get(workspaceId, normalizedProvider);

  let secretEnc = existing ? existing.client_secret_enc : null;
  if (clientSecret !== undefined && clientSecret !== null && String(clientSecret).trim() !== '') {
    const cleanSecret = String(clientSecret).trim();
    if (cleanSecret.length > 1024 || CONTROL_CHARS_RE.test(cleanSecret)) {
      throw makeError('client_secret must be 1-1024 characters without control characters.', {
        status: 400,
        code: 'INVALID_CLIENT_SECRET',
      });
    }
    secretEnc = encryptToken(cleanSecret, encryptionKey);
  }
  if (!secretEnc) {
    throw makeError('client_secret is required when creating a workspace BYOK OAuth app.', {
      status: 400,
      code: 'CLIENT_SECRET_REQUIRED',
    });
  }

  let extraEnc = existing ? existing.extra_config_enc : null;
  if (extraConfig !== undefined && extraConfig !== null) {
    if (typeof extraConfig !== 'object' || Array.isArray(extraConfig)) {
      throw makeError('extra_config must be a plain JSON object.', {
        status: 400,
        code: 'INVALID_EXTRA_CONFIG',
      });
    }
    const serialized = JSON.stringify(extraConfig);
    if (serialized.length > 8192) {
      throw makeError('extra_config exceeds 8 KiB limit.', { status: 400, code: 'INVALID_EXTRA_CONFIG' });
    }
    extraEnc = encryptToken(serialized, encryptionKey);
  }

  const nowIso = toIsoUtc(nowDate(now));
  const enabledInt = enabled === false ? 0 : 1;

  if (existing) {
    db.prepare(
      `UPDATE workspace_oauth_apps
       SET client_id = ?, client_secret_enc = ?, redirect_uri = ?,
           extra_config_enc = ?, scopes_override = ?, enabled = ?, updated_at = ?
       WHERE id = ? AND workspace_id = ?`
    ).run(cleanClientId, secretEnc, cleanRedirect, extraEnc, cleanScopes, enabledInt, nowIso, existing.id, workspaceId);
    writeAudit(db, workspaceId, userId, 'oauth_app.byok_updated', normalizedProvider, `client_id=${cleanClientId}`);
    const row = db.prepare('SELECT * FROM workspace_oauth_apps WHERE id = ?').get(existing.id);
    return { created: false, app: sanitizeByokAppRow(row) };
  }

  const id = makeId('woa');
  db.prepare(
    `INSERT INTO workspace_oauth_apps (
       id, workspace_id, provider, client_id, client_secret_enc,
       redirect_uri, extra_config_enc, scopes_override, enabled, created_by, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id, workspaceId, normalizedProvider, cleanClientId, secretEnc,
    cleanRedirect, extraEnc, cleanScopes, enabledInt, userId || null, nowIso, nowIso
  );
  writeAudit(db, workspaceId, userId, 'oauth_app.byok_created', normalizedProvider, `client_id=${cleanClientId}`);
  const row = db.prepare('SELECT * FROM workspace_oauth_apps WHERE id = ?').get(id);
  return { created: true, app: sanitizeByokAppRow(row) };
}

function deleteWorkspaceOAuthApp(db, workspaceId, providerOrId, { userId = null } = {}) {
  const raw = String(providerOrId || '').trim();
  if (!raw) return { deleted: false };
  const normalized = normalizeOAuthProvider(raw);
  const row = db.prepare(
    `SELECT id, provider FROM workspace_oauth_apps
     WHERE workspace_id = ? AND (id = ? OR provider = ?)`
  ).get(workspaceId, raw, normalized || raw);
  if (!row) return { deleted: false };
  db.prepare('DELETE FROM workspace_oauth_apps WHERE id = ? AND workspace_id = ?').run(row.id, workspaceId);
  writeAudit(db, workspaceId, userId, 'oauth_app.byok_deleted', row.provider);
  return { deleted: true, id: row.id, provider: row.provider };
}

// ============================================================================
// 3. OAuth2 + PKCE Start, Single-Use Anti-Replay State, Callback & Token Exchange
// ============================================================================

function startOAuthFlow(db, {
  workspaceId,
  userId = null,
  provider,
  redirectUri = '',
  defaultRedirectUri = '',
  scopes = null,
  reconnectConnectionId = null,
  clientConnectTokenId = null,
  targetProvider = null,
  customerId = null,
  returnUrl = '',
  facebookManagerReturn = false,
  appReturn = false,
  facebookMessenger = false,
  instagramMessenger = false,
  instagramComments = false,
  extraParams = {},
  encryptionKey,
  env = process.env,
  now,
  adapters,
} = {}) {
  const spec = getProviderSpec(provider, { adapters });
  if (!spec) {
    throw makeError(`Unsupported OAuth provider: ${String(provider || '')}`, {
      status: 400,
      code: 'UNSUPPORTED_PROVIDER',
    });
  }
  const creds = resolveOAuthCredentials(db, workspaceId, spec.id, { encryptionKey, env, adapters });
  if (!creds) {
    const primaryEnv = spec.envPrefixes[0] || spec.id.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
    throw makeError(
      `${spec.label} is not set up yet. An owner or admin adds the app ID and secret under Connect accounts, or the server sets OMNI_OAUTH_${primaryEnv}_CLIENT_ID and OMNI_OAUTH_${primaryEnv}_CLIENT_SECRET.`,
      { status: 400, code: 'OAUTH_APP_NOT_CONFIGURED' }
    );
  }

  const effectiveRedirect = String(redirectUri || creds.redirectUri || defaultRedirectUri || '').trim();
  if (!effectiveRedirect || !isSafeRedirectUri(effectiveRedirect)) {
    throw makeError('A valid HTTPS or localhost redirect_uri is required to start OAuth.', {
      status: 400,
      code: 'INVALID_REDIRECT_URI',
    });
  }

  if (reconnectConnectionId !== null && reconnectConnectionId !== undefined) {
    const conn = db.prepare(
      'SELECT id, workspace_id FROM social_connections WHERE id = ? AND workspace_id = ?'
    ).get(reconnectConnectionId, workspaceId);
    if (!conn) {
      throw makeError('Target connection to reconnect was not found in this workspace.', {
        status: 404,
        code: 'CONNECTION_NOT_FOUND',
      });
    }
  }

  const effectiveScopes = parseScopeList(
    scopes || creds.scopesOverride || spec.requiredScopes
  );
  if (spec.id === 'facebook' && facebookMessenger === true && userId && !clientConnectTokenId) {
    for (const scope of ['pages_read_engagement', ...MESSENGER_SCOPES]) {
      if (!effectiveScopes.includes(scope)) effectiveScopes.push(scope);
    }
  }

  if (spec.id === 'instagram') {
    const readConversations = instagramMessenger === true && userId && !clientConnectTokenId;
    if (readConversations) {
      for (const scope of ['instagram_basic', 'pages_show_list', ...LINKED_IG_INBOX_SCOPES]) {
        if (!effectiveScopes.includes(scope)) effectiveScopes.push(scope);
      }
    } else {
      const allowed = effectiveScopes.filter(scope => !LINKED_IG_INBOX_SCOPES.includes(scope));
      effectiveScopes.splice(0, effectiveScopes.length, ...allowed);
    }
  }

  if (spec.id === 'instagram-standalone' && userId && !clientConnectTokenId) {
    if (instagramComments === true) {
      for (const scope of ['instagram_business_basic', 'instagram_business_manage_comments']) {
        if (!effectiveScopes.includes(scope)) effectiveScopes.push(scope);
      }
    } else if (!scopes && !creds.scopesOverride) {
      // Preserve explicitly configured and reconnect scopes; do not include
      // the previously implicit comment grant on a new manager default start.
      const commentIndex = effectiveScopes.indexOf('instagram_business_manage_comments');
      if (commentIndex !== -1) effectiveScopes.splice(commentIndex, 1);
    }
  }

  const { codeVerifier, codeChallenge, codeChallengeMethod } = generatePkcePair();
  const state = `omni_st_${crypto.randomBytes(24).toString('base64url')}`;
  const stateHash = hashState(state);
  const stateId = makeId('ost');
  const startDt = nowDate(now);
  const expiresDt = new Date(startDt.getTime() + STATE_TTL_MS);

  const meta = {
    ...(customerId ? { customerId: String(customerId) } : {}),
    ...(returnUrl && isSafeRedirectUri(returnUrl) ? { returnUrl } : {}),
    ...(appReturn && userId && !clientConnectTokenId ? { appReturn: true } : {}),
    ...(spec.id === 'facebook' && userId && facebookManagerReturn ? { facebookManagerReturn: true } : {}),
    ...(spec.id === 'instagram' && userId && facebookManagerReturn ? { instagramManagerReturn: true } : {}),
    ...(spec.id === 'instagram-standalone' && userId && !clientConnectTokenId && facebookManagerReturn ? { nativeInstagramManagerReturn: true } : {}),
    ...(targetProvider ? { targetProvider: normalizeOAuthProvider(targetProvider) || targetProvider } : {}),
  };

  db.prepare(
    `INSERT INTO oauth_pkce_states (
       id, state_hash, workspace_id, user_id, provider,
       code_verifier_enc, code_challenge, redirect_uri, requested_scopes,
       reconnect_connection_id, client_connect_token_id, meta_json,
       expires_at, consumed_at, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`
  ).run(
    stateId,
    stateHash,
    workspaceId,
    userId || null,
    spec.id,
    encryptToken(codeVerifier, encryptionKey),
    codeChallenge,
    effectiveRedirect,
    effectiveScopes.join(' '),
    reconnectConnectionId || null,
    clientConnectTokenId || null,
    JSON.stringify(meta),
    toIsoUtc(expiresDt),
    toIsoUtc(startDt)
  );

  const authUrl = new URL(spec.authorizeUrl);
  authUrl.searchParams.set('response_type', 'code');
  if (spec.usesClientKey) {
    authUrl.searchParams.set('client_key', creds.clientId);
  }
  authUrl.searchParams.set('client_id', creds.clientId);
  authUrl.searchParams.set('redirect_uri', effectiveRedirect);
  if (effectiveScopes.length) {
    authUrl.searchParams.set('scope', effectiveScopes.join(spec.scopeSeparator));
  }
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', codeChallengeMethod);

  for (const [k, v] of Object.entries({ ...spec.extraAuthParams, ...(extraParams || {}) })) {
    if (v !== undefined && v !== null && !['client_secret', 'code_verifier'].includes(k)) {
      authUrl.searchParams.set(k, String(v));
    }
  }

  return {
    ok: true,
    state_id: stateId,
    state,
    provider: spec.id,
    platform: spec.platform,
    credential_source: creds.source,
    authorization_url: authUrl.toString(),
    code_challenge: codeChallenge,
    code_challenge_method: codeChallengeMethod,
    redirect_uri: effectiveRedirect,
    scopes: effectiveScopes,
    expires_at: toIsoUtc(expiresDt),
  };
}

/* Only an address that was checked at the start (same app, signed-in admin) is ever used. */
function stateReturnUrl(row) {
  const meta = parseJsonSafe(row && row.meta_json, {});
  return (meta.appReturn || meta.facebookManagerReturn || meta.instagramManagerReturn || meta.nativeInstagramManagerReturn)
    && isSafeRedirectUri(meta.returnUrl) ? meta.returnUrl : null;
}

function consumeOAuthState(db, rawState, { expectedProvider = '', encryptionKey, now } = {}) {
  const state = typeof rawState === 'string' ? rawState.trim() : '';
  if (!state || state.length > 256 || CONTROL_CHARS_RE.test(state)) {
    return { ok: false, status: 400, code: 'STATE_INVALID', error: 'Missing or malformed OAuth state parameter.' };
  }
  const stateHash = hashState(state);
  const row = db.prepare('SELECT * FROM oauth_pkce_states WHERE state_hash = ?').get(stateHash);
  if (!row) {
    return { ok: false, status: 400, code: 'STATE_INVALID', error: 'Unknown or invalid OAuth state parameter.' };
  }
  const appReturnUrl = stateReturnUrl(row);
  const fromClient = Boolean(row.client_connect_token_id);
  if (row.consumed_at) {
    return { ok: false, status: 409, code: 'STATE_REPLAYED', error: 'OAuth state has already been consumed (replay blocked).', appReturnUrl, fromClient };
  }
  const nowDt = nowDate(now);
  const expMs = Date.parse(row.expires_at);
  if (!Number.isFinite(expMs) || expMs <= nowDt.getTime()) {
    return { ok: false, status: 410, code: 'STATE_EXPIRED', error: 'OAuth state has expired (15-minute TTL). Start connection again.', appReturnUrl, fromClient };
  }
  if (expectedProvider) {
    const normExpected = normalizeOAuthProvider(expectedProvider);
    if (normExpected && row.provider !== normExpected) {
      return {
        ok: false,
        status: 400,
        code: 'STATE_PROVIDER_MISMATCH',
        error: `OAuth state belongs to ${row.provider}, not ${normExpected}.`,
        appReturnUrl,
      };
    }
  }

  const nowIso = toIsoUtc(nowDt);
  const upd = db.prepare(
    'UPDATE oauth_pkce_states SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL'
  ).run(nowIso, row.id);
  if (upd.changes !== 1) {
    return { ok: false, status: 409, code: 'STATE_REPLAYED', error: 'OAuth state has already been consumed (replay blocked).' };
  }

  const codeVerifier = decryptToken(row.code_verifier_enc, encryptionKey);
  if (!codeVerifier || !verifyPkceS256(codeVerifier, row.code_challenge)) {
    return { ok: false, status: 400, code: 'PKCE_VERIFICATION_FAILED', error: 'PKCE S256 verifier integrity check failed.' };
  }

  return {
    ok: true,
    stateRow: { ...row, consumed_at: nowIso, meta: parseJsonSafe(row.meta_json, {}) },
    codeVerifier,
  };
}

function computeTokenExpiresAt(tokenData, nowDt) {
  if (!tokenData || typeof tokenData !== 'object') return null;
  if (tokenData.token_expires_at) {
    const parsed = Date.parse(String(tokenData.token_expires_at));
    if (Number.isFinite(parsed) && parsed > nowDt.getTime() && parsed <= nowDt.getTime() + 10 * 365 * 24 * 3600 * 1000) {
      return toSqliteUtc(new Date(parsed));
    }
  }
  const secs = Number(tokenData.expires_in);
  if (Number.isFinite(secs) && secs > 0 && secs <= 10 * 365 * 24 * 3600) {
    return toSqliteUtc(new Date(nowDt.getTime() + secs * 1000));
  }
  return null;
}

async function exchangeOAuthCode({
  spec,
  creds,
  code,
  redirectUri,
  codeVerifier,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  if (!isSafeUpstreamTokenUrl(spec.tokenUrl)) {
    throw makeError(`Unsafe OAuth token endpoint configured for ${spec.id}.`, {
      status: 500,
      code: 'UNSAFE_TOKEN_URL',
    });
  }
  const form = new URLSearchParams();
  form.set('grant_type', 'authorization_code');
  form.set('code', String(code));
  form.set('redirect_uri', String(redirectUri));
  form.set('code_verifier', String(codeVerifier));

  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    Accept: 'application/json',
  };

  if (spec.tokenAuthMethod === 'basic') {
    const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`, 'utf8').toString('base64');
    headers.Authorization = `Basic ${basic}`;
  } else {
    if (spec.usesClientKey) form.set('client_key', creds.clientId);
    form.set('client_id', creds.clientId);
    form.set('client_secret', creds.clientSecret);
  }

  const secrets = [creds.clientSecret, codeVerifier];
  let res;
  try {
    res = await fetchImpl(spec.tokenUrl, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
      headers,
      body: form.toString(),
    });
  } catch (err) {
    throw makeError(
      `OAuth token exchange failed for ${spec.id}: ${redactSecrets(err && err.message, secrets)}`,
      { status: 502, code: 'TOKEN_EXCHANGE_NETWORK_ERROR' }
    );
  }

  const raw = await readJsonCapped(res);
  if (spec.id === 'instagram-standalone') return normalizeInstagramLoginExchange(res, raw);
  // TikTok Business wraps token payload under `data`
  const payload = raw && typeof raw.data === 'object' && raw.data && raw.data.access_token ? raw.data : raw;
  if (!res.ok || !payload || typeof payload.access_token !== 'string' || !payload.access_token.trim()) {
    const upstreamMsg = payload?.error_description || payload?.error || raw?.message || `HTTP ${res.status}`;
    throw makeError(
      `OAuth token exchange rejected by ${spec.id}: ${redactSecrets(String(upstreamMsg), secrets)}`,
      { status: 502, code: 'TOKEN_EXCHANGE_FAILED' }
    );
  }

  const accessToken = payload.access_token.trim();
  const refreshToken = typeof payload.refresh_token === 'string' && payload.refresh_token.trim()
    ? payload.refresh_token.trim()
    : null;
  if (accessToken.length > MAX_TOKEN_LENGTH || (refreshToken && refreshToken.length > MAX_TOKEN_LENGTH)) {
    throw makeError('Provider returned an oversized OAuth token.', { status: 502, code: 'TOKEN_TOO_LARGE' });
  }

  return {
    accessToken,
    refreshToken,
    expiresIn: payload.expires_in,
    tokenExpiresAt: payload.token_expires_at || null,
    scope: payload.scope || payload.scopes || '',
    account: {
      externalAccountId: String(payload.open_id || payload.account_id || payload.external_account_id || payload.user_id || '').trim(),
      handle: String(payload.handle || payload.username || payload.screen_name || '').trim(),
      customName: String(payload.display_name || payload.name || '').trim(),
    },
    pages: Array.isArray(payload.pages) ? payload.pages : null,
    raw: payload,
  };
}

function instagramNumericId(value) {
  const text = typeof value === 'string' ? value : Number.isSafeInteger(value) ? String(value) : '';
  return /^[1-9][0-9]{0,79}$/.test(text) ? text : '';
}

function normalizeInstagramLoginExchange(res, raw) {
  // Meta documents a one-row data array; valid flat exchanges are kept for older clients.
  const entry = Array.isArray(raw?.data) ? (raw.data.length === 1 ? raw.data[0] : null) : raw;
  const accessToken = typeof entry?.access_token === 'string' ? entry.access_token.trim() : '';
  const appScopedId = instagramNumericId(entry?.user_id);
  if (!res.ok || raw?.error || entry?.error || !appScopedId || !accessToken || accessToken.length > MAX_TOKEN_LENGTH
      || CONTROL_CHARS_RE.test(accessToken) || /\s/.test(accessToken)) {
    throw makeError('Instagram Login did not return one valid account credential. Reconnect using Instagram Login.', {
      status: 502, code: 'IG_LOGIN_RESPONSE_INVALID',
    });
  }
  // An omitted grant means unknown permissions. Do not ever infer the requested set.
  const scope = parseScopeList(entry.permissions ?? entry.scope ?? entry.scopes)
    .filter(item => /^instagram_business_[a-z_]+$/.test(item)).join(' ');
  if (!parseScopeList(scope).includes('instagram_business_basic')) {
    throw makeError('Instagram did not grant basic account access. Reconnect and grant the requested account permission.', {
      status: 409, code: 'IG_LOGIN_GRANT_REQUIRED',
    });
  }
  const seconds = Number(entry.expires_in);
  return {
    accessToken, appScopedId, scope,
    expires_in: Number.isInteger(seconds) && seconds > 0 ? Math.min(3600, seconds) : 3600,
    refreshToken: null, token_expires_at: null, pages: null,
  };
}

async function extendInstagramLoginToken(short, clientSecret, fetchImpl) {
  // Meta mandates a server-only GET with these query fields. Never return
  // upstream errors/URLs or attach a redirect carrying the credential.
  const target = new URL('https://graph.instagram.com/access_token');
  target.searchParams.set('grant_type', 'ig_exchange_token');
  target.searchParams.set('client_secret', clientSecret);
  target.searchParams.set('access_token', short.accessToken);
  try {
    const res = await fetchImpl(target.toString(), {
      method: 'GET', redirect: 'error', headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6500),
    });
    const body = await readJsonCapped(res, 16 * 1024);
    const token = typeof body?.access_token === 'string' ? body.access_token : '';
    const expires = Number(body?.expires_in);
    if (!res.ok || body?.error || body?.token_type?.toLowerCase?.() !== 'bearer'
        || !/^[A-Za-z0-9._~-]{10,2048}$/.test(token) || token === short.accessToken
        || !Number.isSafeInteger(expires) || expires <= 3600 || expires > 60 * 24 * 60 * 60) return null;
    return { accessToken: token, expires_in: expires };
  } catch {
    return null;
  }
}

function assertInstagramLoginManager(db, stateRow) {
  // Public client links use separate bounded grant logic and do not appoint
  // their client as a workspace manager or an inbox-enabled credential owner.
  if (stateRow.user_id === null) return;
  const member = db.prepare("SELECT role FROM workspace_members WHERE workspace_id=? AND user_id=? AND status='active'")
    .get(stateRow.workspace_id, stateRow.user_id);
  if (!['owner', 'admin'].includes(member?.role)) {
    throw makeError('Your workspace access changed. Start Instagram Login from an owner or admin session.', {
      status: 403, code: 'IG_LOGIN_ACCESS_CHANGED',
    });
  }
}

async function normalizeInstagramLoginAccount(db, stateRow, exchanged, fetchImpl) {
  assertInstagramLoginManager(db, stateRow);
  const identity = await nativeInstagram.fetchOAuthIdentity({ accessToken: exchanged.accessToken, fetchImpl });
  assertInstagramLoginManager(db, stateRow);
  const professionalId = instagramNumericId(identity?.user_id);
  const appScopedId = instagramNumericId(identity?.id);
  const handle = String(identity?.username || '');
  if (!professionalId || appScopedId !== exchanged.appScopedId || !/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
    throw makeError('Instagram could not verify the professional account that granted access. Reconnect the correct account.', {
      status: 409, code: 'IG_LOGIN_IDENTITY_MISMATCH',
    });
  }
  // The same account may have an older app-scoped ID in the vault. It is
  // safe to normalize only if that ID matches the provider-verified subject.
  const rows = db.prepare("SELECT * FROM social_connections WHERE workspace_id=? AND platform='Instagram'")
    .all(stateRow.workspace_id);
  const matches = rows.filter(row => [professionalId, appScopedId].includes(row.external_account_id)
    || normalizeHandle(row.handle) === normalizeHandle(handle));
  const existing = stateRow.reconnect_connection_id
    ? rows.find(row => row.id === stateRow.reconnect_connection_id)
    : matches[0];
  const explicitSameAccountMigration = existing?.provider === 'instagram'
    && stateRow.reconnect_connection_id === existing.id
    && stateRow.meta?.targetProvider === 'instagram-standalone'
    && existing.external_account_id === professionalId;
  if ((stateRow.meta?.targetProvider && stateRow.meta.targetProvider !== 'instagram-standalone')
      || matches.length > 1 || (stateRow.reconnect_connection_id && !existing)
      || (existing && !isEmptyRow(existing) && ((existing.provider !== 'instagram-standalone' && !explicitSameAccountMigration)
        || ![professionalId, appScopedId].includes(existing.external_account_id)
        || matches.some(row => row.id !== existing.id)))) {
    throw makeError('This Instagram authorization does not match the connection you selected. Keep the other login mode separate and reconnect the correct account.', {
      status: 409, code: 'IG_LOGIN_CONNECTION_MISMATCH',
    });
  }
  return { existingId: existing?.id || null, account: { externalAccountId: professionalId, handle, customName: null } };
}

function storePendingPageSelection(db, {
  workspaceId,
  userId,
  provider,
  tokenData,
  pages,
  customerId,
  clientConnectTokenId,
  reconnectConnectionId,
  encryptionKey,
  now,
}) {
  const selToken = `omni_sel_${crypto.randomBytes(24).toString('base64url')}`;
  const selId = makeId('osel');
  const nowDt = nowDate(now);
  const expDt = new Date(nowDt.getTime() + SELECTION_TTL_MS);

  // Store sensitive token payload encrypted in code_verifier_enc column of oauth_pkce_states
  // so raw access_token / refresh_token NEVER leave the server during multiAdd selection!
  const encryptedSession = encryptToken(JSON.stringify({
    accessToken: tokenData.accessToken,
    refreshToken: tokenData.refreshToken,
    tokenExpiresAt: ['facebook', 'instagram'].includes(provider) ? tokenData.tokenExpiresAt : computeTokenExpiresAt(tokenData, nowDt),
    scopes: tokenData.grantedScopesStr || '',
    pages: pages || [],
  }), encryptionKey);

  db.prepare(
    `INSERT INTO oauth_pkce_states (
       id, state_hash, workspace_id, user_id, provider,
       code_verifier_enc, code_challenge, redirect_uri, requested_scopes,
       reconnect_connection_id, client_connect_token_id, meta_json,
       expires_at, consumed_at, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?, NULL, ?)`
  ).run(
    selId,
    hashState(selToken),
    workspaceId,
    userId || null,
    provider,
    encryptedSession,
    'page_selection',
    'internal://multi-add',
    tokenData.grantedScopesStr || '',
    JSON.stringify({ kind: 'page_selection', customerId: customerId || null,
      ...(clientConnectTokenId ? { clientLinkId: clientConnectTokenId } : {}),
      ...(provider === 'facebook' && clientConnectTokenId ? { facebookClientSelection: true } : {}),
      ...(provider === 'instagram' ? { linkedInstagramClientId: clientConnectTokenId || null,
        linkedInstagramReconnectId: reconnectConnectionId || null } : {}) }),
    toIsoUtc(expDt),
    toIsoUtc(nowDt)
  );

  return { selectionToken: selToken, expiresAt: toIsoUtc(expDt) };
}

function readPendingPageSelection(db, rawSelectionToken, {
  expectedWorkspaceId = null, expectedProvider = '', facebookActorId = null, encryptionKey, now,
  preview = false,
} = {}) {
  const token = typeof rawSelectionToken === 'string' ? rawSelectionToken.trim() : '';
  if (!token) return null;
  const row = db.prepare('SELECT * FROM oauth_pkce_states WHERE state_hash = ?').get(hashState(token));
  if (!row || row.code_challenge !== 'page_selection') {
    throw makeError('Invalid or unknown page selection token.', { status: 400, code: 'SELECTION_TOKEN_INVALID' });
  }
  if (row.consumed_at) {
    throw makeError('Page selection token has already been used.', { status: 409, code: 'SELECTION_TOKEN_REPLAYED' });
  }
  const nowDt = nowDate(now);
  if (Date.parse(row.expires_at) <= nowDt.getTime()) {
    throw makeError('Page selection session expired. Please reconnect.', { status: 410, code: 'SELECTION_TOKEN_EXPIRED' });
  }
  if (expectedWorkspaceId !== null && row.workspace_id !== expectedWorkspaceId) {
    throw makeError('Page selection token does not belong to this workspace.', { status: 403, code: 'WORKSPACE_MISMATCH' });
  }
  if (expectedProvider) {
    const norm = normalizeOAuthProvider(expectedProvider);
    if (norm && row.provider !== norm) {
      throw makeError('Page selection token provider mismatch.', { status: 400, code: 'PROVIDER_MISMATCH' });
    }
  }
  assertClientLinkOpen(db, parseJsonSafe(row.meta_json, {}).clientLinkId, row.workspace_id);
  if (row.provider === 'facebook') {
    if (!/^omni_sel_[A-Za-z0-9_-]{32}$/.test(token)) {
      throw makeError('Invalid page selection token.', { status: 400, code: 'SELECTION_TOKEN_INVALID' });
    }
    const role = facebookActorId ? memberRole(db, row.workspace_id, facebookActorId) : null;
    if (row.user_id ? row.user_id !== facebookActorId || !['owner', 'admin'].includes(role) :
      preview || !parseJsonSafe(row.meta_json, {}).facebookClientSelection) {
      throw makeError('Complete Facebook Page selection with the same authorized workspace administrator.', {
        status: 403, code: 'FACEBOOK_SELECTION_ACTOR_MISMATCH',
      });
    }
  }
  if (row.provider === 'instagram') {
    const clientId = parseJsonSafe(row.meta_json, {}).linkedInstagramClientId;
    if (!/^omni_sel_[A-Za-z0-9_-]{32}$/.test(token) ||
        (row.user_id ? row.user_id !== facebookActorId || !['owner','admin'].includes(memberRole(db,row.workspace_id,facebookActorId)) :
          facebookActorId || !validLinkedInstagramClient(db,row.workspace_id,clientId,nowDt))) {
      throw makeError('Use the same authorized workspace manager or the original client selection.', {
        status: 403, code: 'INSTAGRAM_SELECTION_ACTOR_MISMATCH',
      });
    }
  }
  if (!preview) {
    const upd = db.prepare('UPDATE oauth_pkce_states SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL')
      .run(toIsoUtc(nowDt), row.id);
    if (upd.changes !== 1) {
      throw makeError('Page selection token has already been used.', { status: 409, code: 'SELECTION_TOKEN_REPLAYED' });
    }
  }
  const plain = decryptToken(row.code_verifier_enc, encryptionKey);
  if (!plain) {
    throw makeError('Unable to decrypt page selection session.', { status: 500, code: 'SELECTION_DECRYPT_FAILED' });
  }
  return {
    workspaceId: row.workspace_id,
    userId: row.user_id,
    provider: row.provider,
    expiresAt: row.expires_at,
    meta: parseJsonSafe(row.meta_json, {}),
    session: parseJsonSafe(plain, {}),
  };
}

function consumePendingPageSelection(db, rawSelectionToken, options) {
  return readPendingPageSelection(db, rawSelectionToken, { ...options, preview: false });
}

function previewFacebookPageSelection(db, rawSelectionToken, options) {
  if (typeof rawSelectionToken !== 'string' || !/^omni_sel_[A-Za-z0-9_-]{32}$/.test(rawSelectionToken.trim())) {
    throw makeError('Invalid page selection token.', { status: 400, code: 'SELECTION_TOKEN_INVALID' });
  }
  const pending = readPendingPageSelection(db, rawSelectionToken, {
    ...options, expectedProvider: 'facebook', preview: true,
  });
  return {
    ok: true, provider: 'facebook', selection_expires_at: pending.expiresAt,
    pages: (Array.isArray(pending.session.pages) ? pending.session.pages : []).map(p => ({
      external_account_id: p.external_account_id, handle: p.handle, name: p.name, platform: 'Facebook Page',
    })),
  };
}

/* The same chooser for channels, blogs, Pages and places. Tokens stay on the server. */
function previewAccountSelection(db, rawToken, { actorId, provider, ...options }) {
  const pending = readPendingPageSelection(db, rawToken, { ...options, expectedProvider: provider, preview: true });
  if (!pending || pending.userId !== actorId) {
    throw makeError('Finish choosing accounts with the same login that started it.', { status: 403, code: 'SELECTION_ACTOR_MISMATCH' });
  }
  const spec = getProviderSpec(pending.provider);
  return {
    ok: true, provider: pending.provider, selection_expires_at: pending.expiresAt,
    pages: (Array.isArray(pending.session.pages) ? pending.session.pages : []).map((p) => ({
      external_account_id: String(p.external_account_id || p.id || ''), handle: String(p.handle || p.name || ''),
      name: String(p.name || p.handle || ''), platform: spec.platform,
    })),
  };
}

// Facebook Login returns a user token. Only /me/accounts supplies Page tokens.
async function discoverExactFacebookPages(db, spec, stateRow, exchanged, fetchImpl) {
  const adapter = typeof spec.adapter?.fetchPages === 'function' ? spec.adapter : facebookPageAdapter;
  const ctx = { accessToken: exchanged.accessToken, fetchImpl };
  const requested = parseScopeList(stateRow.requested_scopes);
  const reported = parseScopeList(exchanged.scope);
  const granted = reported.length ? reported :
    typeof adapter.fetchGrantedScopes === 'function' ? await adapter.fetchGrantedScopes(ctx) : null;
  const grantSet = new Set(Array.isArray(granted) ? granted : []);
  const approved = requested.filter(scope => grantSet.has(scope));
  const result = await adapter.fetchPages(ctx);
  if (!result?.ok || !Array.isArray(result.items)) {
    throw makeError('Could not load Facebook Pages. Check the app permissions and reconnect.', {
      status: 502, code: 'FACEBOOK_PAGE_DISCOVERY_FAILED',
    });
  }
  const rows = db.prepare(`SELECT provider, handle, external_account_id FROM social_connections
    WHERE workspace_id = ? AND platform = 'Facebook Page'`).all(stateRow.workspace_id);
  const byId = new Map();
  for (const page of result.items.slice(0, 100)) {
    const id = typeof page?.id === 'string' ? page.id : '';
    const token = typeof page?.pageAccessToken === 'string' ? page.pageAccessToken.trim() : '';
    if (!FACEBOOK_PAGE_ID.test(id) || !token || token.length > MAX_TOKEN_LENGTH ||
        CONTROL_CHARS_RE.test(token) || token === exchanged.accessToken) continue;
    if (byId.has(id)) {
      if (byId.get(id)?.access_token !== token) byId.set(id, null);
      continue;
    }
    const existing = rows.find(row => normalizeOAuthProvider(row.provider) === 'facebook' && row.external_account_id === id);
    const name = typeof page.name === 'string' && !CONTROL_CHARS_RE.test(page.name) ? page.name.trim().slice(0, 120) : '';
    const tasks = new Set(Array.isArray(page.tasks) ? page.tasks : []);
    const canMessage = !stateRow.client_connect_token_id && (tasks.has('MESSAGING') || tasks.has('MODERATE'));
    byId.set(id, {
      external_account_id: id,
      handle: existing?.handle || `facebook_${id}`,
      name: name || `Facebook Page ${id}`,
      platform: 'Facebook Page',
      access_token: token,
      scopes: approved.filter(scope => canMessage || !MESSENGER_SCOPES.has(scope)).join(' '),
    });
  }
  const pages = [...byId.values()].filter(Boolean);
  if (!pages.length) {
    throw makeError('Meta did not return a selectable Page with a Page token. Allow access to a Facebook Page and reconnect.', {
      status: 409, code: 'FACEBOOK_PAGE_ACCESS_REQUIRED',
    });
  }
  return { pages, approved };
}

function validLinkedInstagramClient(db, workspaceId, clientId, now) {
  if (!clientId) return false;
  const link = db.prepare('SELECT provider, revoked_at, expires_at FROM client_connect_tokens WHERE id=? AND workspace_id=?')
    .get(clientId, workspaceId);
  return Boolean(link && !link.revoked_at && (!link.provider || link.provider === 'instagram')
    && Date.parse(link.expires_at) > now.getTime());
}

function assertLinkedInstagramActor(db, stateRow, now) {
  const valid = stateRow.client_connect_token_id
    ? validLinkedInstagramClient(db,stateRow.workspace_id,stateRow.client_connect_token_id,now)
    : stateRow.user_id && ['owner','admin'].includes(memberRole(db,stateRow.workspace_id,stateRow.user_id));
  if (!valid) throw makeError('You can no longer connect Instagram for this workspace.', {
    status: 403, code: 'INSTAGRAM_CONNECTION_FORBIDDEN',
  });
}

/* What Disconnect leaves behind: a name without a token or an identity. The next approval may use it again. */
const isEmptyRow = (row) => !row.access_token_enc && !row.external_account_id && ['disconnected', 'pending'].includes(row.status);

function linkedInstagramConnection(db, workspaceId, professionalId, handle) {
  const rows = db.prepare("SELECT * FROM social_connections WHERE workspace_id=? AND platform='Instagram'")
    .all(workspaceId);
  const matching = rows.filter(row => row.external_account_id === professionalId
    || normalizeHandle(row.handle) === normalizeHandle(handle));
  const existing = matching[0] || null;
  if (matching.length === 1 && isEmptyRow(existing)) return existing;
  if (matching.length > 1 || (existing && (normalizeOAuthProvider(existing.provider) !== 'instagram'
    || existing.external_account_id !== professionalId))) {
    throw makeError('This account already has a different connection method or identity. Use its existing connection.', {
      status: 409, code: 'INSTAGRAM_CONNECTION_MODE_MISMATCH',
    });
  }
  return existing;
}

function linkedInstagramRevision(row) {
  return row ? hashState(JSON.stringify([row.id,row.provider,row.external_account_id,row.handle,row.status,row.disabled,
    row.access_token_enc,row.scopes,row.extra_settings,row.updated_at])) : null;
}

async function discoverLinkedInstagramPages(db, stateRow, exchanged, fetchImpl, now) {
  const ctx = { accessToken: exchanged.accessToken, fetchImpl, timeoutMs: 10000 };
  const reported = await facebookPageAdapter.fetchGrantedScopes(ctx);
  const grantSet = new Set(Array.isArray(reported) ? reported : []);
  const approved = parseScopeList(stateRow.requested_scopes).filter(scope => grantSet.has(scope));
  if (!['instagram_basic','pages_show_list'].every(scope => approved.includes(scope))) {
    throw makeError('Meta did not confirm access to list Pages and read the linked Instagram profile. Review permissions and reconnect.', {
      status: 409, code: 'INSTAGRAM_LINKED_PERMISSIONS_REQUIRED',
    });
  }
  const result = await linkedInstagram.triggerTool(ctx,'fetchPages',{limit:100});
  if (!result?.ok || !Array.isArray(result.items)) {
    const limited = result?.code === 'rate_limited';
    throw makeError(limited ? 'Meta limited account discovery. Wait and retry authorization.' :
      'Could not load linked Instagram accounts from Meta. Check access and reconnect.', {
      status: limited ? 429 : 502, code: limited ? 'INSTAGRAM_LINKED_RATE_LIMIT' : 'INSTAGRAM_LINKED_DISCOVERY_FAILED',
    });
  }
  assertLinkedInstagramActor(db, stateRow, now);
  const byId = new Map();
  for (const page of result.items.slice(0,100)) {
    const id = instagramNumericId(page.id);
    const pageId = instagramNumericId(page.pageId);
    const token = typeof page.pageAccessToken === 'string' ? page.pageAccessToken.trim() : '';
    const username = page.username;
    if (!id || !FACEBOOK_PAGE_ID.test(pageId) || !token || token === exchanged.accessToken ||
      token.length > MAX_TOKEN_LENGTH || CONTROL_CHARS_RE.test(token) || !/^[A-Za-z0-9._]{1,30}$/.test(username)) continue;
    if (byId.has(id)) {
      const prior = byId.get(id);
      if (!prior || prior.extra_settings.meta_page_id !== pageId || prior.access_token !== token) byId.set(id,null);
      continue;
    }
    const handle = '@'+username;
    let existing;
    try { existing = linkedInstagramConnection(db,stateRow.workspace_id,id,handle); }
    catch (err) { if (err.code !== 'INSTAGRAM_CONNECTION_MODE_MISMATCH') throw err; continue; }
    if (stateRow.reconnect_connection_id && existing?.id !== stateRow.reconnect_connection_id) continue;
    if (stateRow.client_connect_token_id && existing) continue;
    const previousPage = parseJsonSafe(existing?.extra_settings,{}).meta_page_id;
    if (previousPage && String(previousPage) !== pageId) continue;
    const hasTask = page.tasks.includes('MESSAGING') && !stateRow.client_connect_token_id;
    byId.set(id,{
      external_account_id:id, handle, platform:'Instagram', name:page.name.trim().slice(0,120) || handle,
      page_name:page.pageName.trim().slice(0,120) || 'Facebook Page '+pageId,
      access_token:token, previous_revision:linkedInstagramRevision(existing),
      scopes:approved.filter(scope=>hasTask || !LINKED_IG_INBOX_SCOPES.includes(scope)).join(' '),
      extra_settings:{meta_page_id:pageId,meta_page_messaging:Boolean(hasTask)},
    });
  }
  const pages = [...byId.values()].filter(Boolean);
  if (!pages.length) {
    throw makeError('Meta did not return an eligible linked Instagram professional account. Check the linked Facebook Page and the exact account you selected.', {
      status: 409, code: 'INSTAGRAM_LINKED_ACCOUNT_REQUIRED',
    });
  }
  return {pages,approved};
}

function previewLinkedInstagramSelection(db, rawToken, opts) {
  const pending = readPendingPageSelection(db,rawToken,{...opts,expectedProvider:'instagram',preview:true});
  return {
    ok:true, provider:'instagram', selection_expires_at:pending.expiresAt,
    pages:pending.session.pages.map(({external_account_id,handle,name,page_name,platform}) =>
      ({external_account_id,handle,name,page_name,platform})),
  };
}

async function saveLinkedInstagramSelection(db, rawToken, selected, opts) {
  const options = {...opts,expectedProvider:'instagram'};
  const pending = readPendingPageSelection(db,rawToken,{...options,preview:true});
  const ids = new Set(selected);
  const pages = pending.session.pages.filter(p=>ids.has(p.external_account_id));
  if (pages.length !== ids.size || (pending.meta.linkedInstagramReconnectId && pages.length !== 1)) {
    throw makeError('Choose only the Instagram accounts returned for this authorization.', {
      status: 400, code:'INSTAGRAM_LINKED_SELECTION_INVALID',
    });
  }
  for (const page of pages) {
    const verified = await linkedInstagram.verifyLinkedAccount({
      accessToken:page.access_token, fetchImpl:opts.fetchImpl, timeoutMs:10000,
    });
    if (verified.code === 'rate_limited') throw makeError('Meta limited account verification. Wait and try again.', {
      status:429,code:'INSTAGRAM_LINKED_RATE_LIMIT',
    });
    if (!verified.ok || instagramNumericId(verified.professionalId) !== page.external_account_id ||
        instagramNumericId(verified.pageId) !== page.extra_settings.meta_page_id ||
        normalizeHandle(verified.username || '') !== normalizeHandle(page.handle)) {
      throw makeError('Meta did not verify the same linked Page and Instagram account. No account was saved. Restart authorization.', {
        status:409,code:'INSTAGRAM_LINKED_IDENTITY_MISMATCH',
      });
    }
  }
  // Re-read after provider calls. No persistence if selection, membership, or existing connection changed.
  readPendingPageSelection(db,rawToken,{...options,preview:true});
  for (const page of pages) {
    const current = linkedInstagramConnection(db,pending.workspaceId,page.external_account_id,page.handle);
    if (page.previous_revision !== linkedInstagramRevision(current)
        || (pending.meta.linkedInstagramReconnectId && pending.meta.linkedInstagramReconnectId !== current?.id)) {
      throw makeError('The Instagram connection changed during authorization. Restart from Connections.', {
        status:409,code:'INSTAGRAM_LINKED_CONNECTION_CHANGED',
      });
    }
  }
  const sp = 'confirm_linked_instagram';
  db.exec('SAVEPOINT '+sp);
  try {
    readPendingPageSelection(db,rawToken,options);
    const stored = saveProviderPages(db,pending.workspaceId,'instagram',pages,{
      ...opts, exactLinkedInstagram:true, userId:pending.userId, customerId:pending.meta.customerId || null,
      tokenExpiresAt:pending.session.tokenExpiresAt || null,
    });
    finishClientConnectLink(db, pending.meta.clientLinkId, stored.connections);
    db.exec('RELEASE '+sp);
    return stored;
  } catch (err) {
    db.exec('ROLLBACK TO '+sp); db.exec('RELEASE '+sp); throw err;
  }
}

/* The choice of a client who has several Pages, channels or places. Only for a login that came through a client link. */
function readClientSelection(db, rawToken, { encryptionKey, now } = {}) {
  const token = typeof rawToken === 'string' && /^omni_sel_[A-Za-z0-9_-]{32}$/.test(rawToken) ? rawToken : '';
  const row = token && db.prepare("SELECT * FROM oauth_pkce_states WHERE state_hash = ? AND code_challenge = 'page_selection'").get(hashState(token));
  const linkId = row && !row.user_id ? parseJsonSafe(row.meta_json, {}).clientLinkId : null;
  if (!linkId) throw makeError('Invalid or unknown page selection token.', { status: 400, code: 'SELECTION_TOKEN_INVALID' });
  if (row.consumed_at) throw makeError('Page selection token has already been used.', { status: 409, code: 'SELECTION_TOKEN_REPLAYED' });
  if (Date.parse(row.expires_at) <= nowDate(now).getTime()) {
    throw makeError('Page selection session expired. Please reconnect.', { status: 410, code: 'SELECTION_TOKEN_EXPIRED' });
  }
  assertClientLinkOpen(db, linkId, row.workspace_id);
  const session = parseJsonSafe(decryptToken(row.code_verifier_enc, encryptionKey) || '', {});
  return {
    provider: row.provider, label: getProviderSpec(row.provider).platform, workspaceName: workspaceNameOfLink(db, linkId),
    pages: (Array.isArray(session.pages) ? session.pages : []).map((p) => ({
      id: String(p.external_account_id || p.externalAccountId || p.id || ''),
      name: String(p.name || p.custom_name || p.handle || ''), handle: String(p.handle || p.username || ''),
    })).filter((p) => p.id),
  };
}

async function saveClientSelection(db, token, selectedIds, { encryptionKey, fetchImpl, now, adapters } = {}) {
  const { provider, pages } = readClientSelection(db, token, { encryptionKey, now });
  const ids = [...new Set((Array.isArray(selectedIds) ? selectedIds : [selectedIds]).map(String))];
  if (!ids.length || ids.some((id) => !pages.some((p) => p.id === id))) {
    throw makeError('Choose at least one account from the list.', { status: 400, code: 'EMPTY_PAGES' });
  }
  if (provider === 'instagram') return saveLinkedInstagramSelection(db, token, ids, { encryptionKey, fetchImpl, now, adapters });
  const { workspaceId, session, meta } = consumePendingPageSelection(db, token, { expectedProvider: provider, encryptionKey, now });
  const facebook = provider === 'facebook';
  try {
    const chosen = session.pages.filter((p) => ids.includes(String(p.external_account_id || p.externalAccountId || p.id || '')));
    const saved = saveProviderPages(db, workspaceId, provider, chosen, {
      ...(facebook ? { exactFacebookPages: true } : { scopes: session.scopes, defaultAccessToken: session.accessToken, defaultRefreshToken: session.refreshToken }),
      encryptionKey, userId: null, customerId: meta.customerId || null, tokenExpiresAt: session.tokenExpiresAt || null, now, adapters,
    });
    finishClientConnectLink(db, meta.clientLinkId, saved.connections);
    return saved;
  } catch (err) {
    releaseClientConnectLink(db, meta.clientLinkId);
    throw err;
  }
}

async function completeOAuthCallback(db, options = {}) {
  const back = { url: null, clientLinkId: null, fromClient: false };
  try {
    const result = await runOAuthCallback(db, options, back);
    if (back.clientLinkId && result.connection) finishClientConnectLink(db, back.clientLinkId, [result.connection]);
    if (back.fromClient) result.client_workspace_name = workspaceNameOfLink(db, back.clientLinkId);
    return back.url ? { ...result, app_return_url: back.url } : result;
  } catch (err) {
    if (back.clientLinkId) releaseClientConnectLink(db, back.clientLinkId);
    if (err && typeof err === 'object') {
      if (back.url) err.appReturnUrl = back.url;
      if (back.fromClient) err.fromClient = true;
    }
    throw err;
  }
}

const workspaceNameOfLink = (db, linkId) => (db.prepare(`SELECT w.name FROM client_connect_tokens t
  JOIN workspaces w ON w.id = t.workspace_id WHERE t.id = ?`).get(linkId) || {}).name || '';

/* Cancelling a client link also stops a login that is already on its way. */
function assertClientLinkOpen(db, linkId, workspaceId) {
  if (!linkId) return;
  const link = db.prepare('SELECT revoked_at FROM client_connect_tokens WHERE id = ? AND workspace_id = ?').get(linkId, workspaceId);
  if (!link || link.revoked_at) {
    throw makeError('This client connect link has been revoked.', { status: 410, code: 'LINK_REVOKED' });
  }
}

/* The client said no, or the platform refused: nothing was saved, so the same link may be tried again. */
function releaseClientConnectLink(db, linkId) {
  db.prepare('UPDATE client_connect_tokens SET use_count = MAX(0, use_count - 1) WHERE id = ?').run(linkId);
}

/* Which account came in through the link, for the person who sent it. */
function finishClientConnectLink(db, linkId, connections) {
  const names = connections.map((c) => String((c && c.handle) || '')).filter(Boolean).join(', ').slice(0, 300);
  if (linkId && names) db.prepare('UPDATE client_connect_tokens SET connected_as = ? WHERE id = ?').run(names, linkId);
}

/* A login that was started but never finished holds a use only until somebody starts again. */
const OPEN_LINK_STARTS = `FROM oauth_pkce_states WHERE consumed_at IS NULL AND (client_connect_token_id = ?
  OR (code_challenge = 'page_selection' AND json_extract(meta_json, '$.clientLinkId') = ?))`;
const openLinkStarts = (db, linkId) => db.prepare(`SELECT COUNT(*) AS c ${OPEN_LINK_STARTS}`).get(linkId, linkId).c;
function dropOldestLinkStart(db, linkId, nowIso) {
  const row = db.prepare(`SELECT id ${OPEN_LINK_STARTS} ORDER BY created_at, rowid LIMIT 1`).get(linkId, linkId);
  if (!row || db.prepare('UPDATE oauth_pkce_states SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL').run(nowIso, row.id).changes !== 1) return;
  releaseClientConnectLink(db, linkId);
}

/* Words the platforms use when the person pressed Cancel. Anything else is a problem with the app's setup. */
const DENIED_RE = /denied|cancel|declin|reject/i;

function assertStillManager(db, stateRow) {
  if (!stateRow.user_id || stateRow.client_connect_token_id) return;
  if (!['owner', 'admin'].includes(memberRole(db, stateRow.workspace_id, stateRow.user_id))) {
    throw makeError('You no longer have permission to connect accounts in this workspace.', {
      status: 403, code: 'CONNECTION_FORBIDDEN',
    });
  }
}

async function runOAuthCallback(db, {
  provider,
  code,
  state,
  error,
  errorDescription,
  encryptionKey,
  fetchImpl = globalThis.fetch,
  env = process.env,
  now,
  adapters,
} = {}, back = {}) {
  const nowDt = nowDate(now);
  const spec = getProviderSpec(provider, { adapters });
  if (!spec) {
    throw makeError(`Unsupported OAuth provider: ${String(provider || '')}`, {
      status: 400,
      code: 'UNSUPPORTED_PROVIDER',
    });
  }

  const consumed = consumeOAuthState(db, state, { expectedProvider: spec.id, encryptionKey, now: nowDt });
  if (!consumed.ok) {
    back.url = consumed.appReturnUrl || null;
    back.fromClient = consumed.fromClient === true;
    throw makeError(consumed.error, { status: consumed.status, code: consumed.code });
  }
  const { stateRow, codeVerifier } = consumed;
  back.url = stateReturnUrl(stateRow);
  back.clientLinkId = stateRow.client_connect_token_id || null;
  back.fromClient = Boolean(back.clientLinkId);
  assertClientLinkOpen(db, back.clientLinkId, stateRow.workspace_id);

  if (error) {
    const safeErr = String(errorDescription || error).slice(0, 200);
    writeAudit(db, stateRow.workspace_id, stateRow.user_id, 'oauth.callback_denied', spec.id, safeErr);
    throw makeError(`OAuth authorization denied by ${spec.label}: ${safeErr}`, {
      status: 400,
      code: DENIED_RE.test(String(error)) ? 'OAUTH_ACCESS_DENIED' : 'OAUTH_PROVIDER_REFUSED',
    });
  }

  const cleanCode = typeof code === 'string' ? code.trim() : '';
  if (!cleanCode) {
    throw makeError('Authorization code is required.', { status: 400, code: 'MISSING_AUTH_CODE' });
  }

  const creds = resolveOAuthCredentials(db, stateRow.workspace_id, spec.id, { encryptionKey, env, adapters });
  if (!creds) {
    throw makeError(`The app ID and secret for ${spec.label} were removed. Add them again and connect once more.`, {
      status: 400,
      code: 'OAUTH_APP_NOT_CONFIGURED',
    });
  }

  if (spec.id === 'instagram') {
    assertLinkedInstagramActor(db,stateRow,nowDt);
    if (stateRow.meta?.targetProvider && stateRow.meta.targetProvider !== 'instagram') {
      throw makeError('Start with the selected Instagram connection method.', {status:409,code:'INSTAGRAM_CONNECTION_MODE_MISMATCH'});
    }
  } else if (spec.id === 'instagram-standalone') {
    assertInstagramLoginManager(db, stateRow);
  } else if (stateRow.meta?.targetProvider === 'instagram-standalone') {
    throw makeError('Start with native Instagram Login to obtain credentials for this connection mode.', {
      status: 409, code: 'IG_LOGIN_CONNECTION_MISMATCH',
    });
  }
  const exchanged = await exchangeOAuthCode({
    spec,
    creds,
    code: cleanCode,
    redirectUri: stateRow.redirect_uri,
    codeVerifier,
    fetchImpl,
  });
  assertClientLinkOpen(db, back.clientLinkId, stateRow.workspace_id);

  let accounts = [];
  if (!['facebook', 'instagram', 'instagram-standalone'].includes(spec.id)) {
    assertStillManager(db, stateRow);
    if (!exchanged.pages && canIdentify(spec.id)
        && (spec.multiAdd || stateRow.reconnect_connection_id || !exchanged.account.handle || !exchanged.account.externalAccountId)) {
      accounts = await fetchOAuthAccounts(spec.id, {
        accessToken: exchanged.accessToken, clientId: creds.clientId,
        accountId: exchanged.account.externalAccountId, adapter: spec.adapter, fetchImpl,
      });
      assertStillManager(db, stateRow);
      if (!spec.multiAdd && accounts[0]) {
        exchanged.account = {
          externalAccountId: accounts[0].id,
          handle: exchanged.account.handle || accounts[0].handle,
          customName: exchanged.account.customName || accounts[0].name || '',
        };
      }
      // An approval nobody can name must not be saved under an invented name: the next one would replace it.
      if (!accounts.length && !exchanged.account.handle && !exchanged.account.externalAccountId) {
        throw makeError(`${spec.label} did not say which account was approved, so nothing was saved.`, {
          status: 502, code: spec.multiAdd ? 'NO_ACCOUNTS_FOUND' : 'ACCOUNT_NOT_IDENTIFIED',
        });
      }
    }
  }

  let facebook = null;
  if (spec.id === 'facebook') {
    facebook = await discoverExactFacebookPages(db, spec, stateRow, exchanged, fetchImpl);
    if (!stateRow.client_connect_token_id &&
        !['owner', 'admin'].includes(memberRole(db, stateRow.workspace_id, stateRow.user_id))) {
      throw makeError('You no longer have permission to connect this Facebook Page.', {
        status: 403, code: 'FACEBOOK_CONNECTION_FORBIDDEN',
      });
    }
  }
  if (spec.id === 'instagram') {
    const linked = await discoverLinkedInstagramPages(db,stateRow,exchanged,fetchImpl,nowDate(now));
    const {selectionToken,expiresAt} = storePendingPageSelection(db,{
      workspaceId:stateRow.workspace_id, userId:stateRow.user_id, provider:spec.id,
      tokenData:{tokenExpiresAt:computeTokenExpiresAt({expires_in:exchanged.expiresIn,
        token_expires_at:exchanged.tokenExpiresAt},nowDt),grantedScopesStr:linked.approved.join(' ')},
      pages:linked.pages, customerId:stateRow.meta?.customerId, clientConnectTokenId:stateRow.client_connect_token_id,
      reconnectConnectionId:stateRow.reconnect_connection_id,encryptionKey,now:nowDt,
    });
    if (stateRow.client_connect_token_id && linked.pages.length === 1) {
      let selected;
      try {
        selected = await saveLinkedInstagramSelection(db,selectionToken,[linked.pages[0].external_account_id],
          {encryptionKey,fetchImpl,now,adapters});
      } catch (err) {
        // Nobody was given this choice, so it must not stay open.
        db.prepare('UPDATE oauth_pkce_states SET consumed_at = ? WHERE state_hash = ? AND consumed_at IS NULL')
          .run(toIsoUtc(nowDt), hashState(selectionToken));
        throw err;
      }
      return {ok:true,provider:spec.id,platform:spec.platform,requires_page_selection:false,
        connection:selected.connections[0],return_url:stateRow.meta?.returnUrl || null};
    }
    const pages = linked.pages.map(({external_account_id,handle,name,page_name,platform}) =>
      ({external_account_id,handle,name,page_name,platform}));
    return {ok:true,provider:spec.id,platform:spec.platform,requires_page_selection:true,
      selection_token:selectionToken,selection_expires_at:expiresAt,pages,
      ...(stateRow.meta?.instagramManagerReturn && stateRow.meta?.returnUrl
        ? {facebook_manager_return_url:stateRow.meta.returnUrl} : {})};
  }
  let reconnectConnectionId = stateRow.reconnect_connection_id;
  if (spec.id === 'instagram-standalone') {
    const normalized = await normalizeInstagramLoginAccount(db, stateRow, exchanged, fetchImpl);
    reconnectConnectionId = normalized.existingId;
    exchanged.account = normalized.account;
    // A client's login needs the long access too: the short one from Instagram ends after an hour.
    if (((Number.isSafeInteger(stateRow.user_id) && stateRow.user_id > 0) || back.clientLinkId) && creds.clientSecret) {
      const current = () => reconnectConnectionId ? db.prepare(
        'SELECT * FROM social_connections WHERE id=? AND workspace_id=?'
      ).get(reconnectConnectionId, stateRow.workspace_id) : null;
      const initialRevision = linkedInstagramRevision(current());
      const extended = await extendInstagramLoginToken(exchanged, creds.clientSecret, fetchImpl);
      assertInstagramLoginManager(db, stateRow);
      if (extended) {
        const identity = await nativeInstagram.fetchOAuthIdentity({ accessToken: extended.accessToken, fetchImpl });
        if (instagramNumericId(identity?.user_id) !== normalized.account.externalAccountId
            || instagramNumericId(identity?.id) !== exchanged.appScopedId) {
          throw makeError('Instagram returned a different account while extending access. The connection was not replaced.', {
            status: 409, code: 'IG_LOGIN_EXTENSION_IDENTITY_MISMATCH',
          });
        }
        Object.assign(exchanged, extended);
      }
      assertInstagramLoginManager(db, stateRow);
      const matching = db.prepare("SELECT * FROM social_connections WHERE workspace_id=? AND platform='Instagram'").all(stateRow.workspace_id)
        .filter(row => [normalized.account.externalAccountId, exchanged.appScopedId].includes(row.external_account_id)
          || normalizeHandle(row.handle) === normalizeHandle(normalized.account.handle));
      if (linkedInstagramRevision(current()) !== initialRevision || matching.some(row => row.id !== reconnectConnectionId)) {
        throw makeError('This Instagram connection changed before authorization could finish. Check Connections and try again.', {
          status: 409, code: 'IG_LOGIN_CONNECTION_CHANGED',
        });
      }
    }
  }
  const grantedScopes = facebook ? facebook.approved : parseScopeList(spec.id === 'instagram-standalone'
    ? exchanged.scope : exchanged.scope || stateRow.requested_scopes);
  const grantedScopesStr = grantedScopes.join(' ');
  const scopeReport = computeMissingScopes(grantedScopes, spec.requiredScopes, spec.scopeFeatures);
  const tokenExpiresAt = computeTokenExpiresAt(facebook
    ? { expires_in: exchanged.expiresIn, token_expires_at: exchanged.tokenExpiresAt }
    : exchanged, nowDt);
  const customerId = stateRow.meta?.customerId || null;
  const facebookManagerReturnUrl = facebook && stateRow.meta?.facebookManagerReturn === true ? stateRow.meta.returnUrl : null;
  const nativeReturn = spec.id === 'instagram-standalone' && stateRow.meta?.nativeInstagramManagerReturn === true ? stateRow.meta.returnUrl : null;

  // Case A: Reconnect or in-place migration of an existing connection (preserves connection ID & post history)
  if (reconnectConnectionId) {
    const targetProv = stateRow.meta?.targetProvider || spec.id;
    const targetSpec = getProviderSpec(targetProv, { adapters }) || spec;
    const existing = db.prepare(
      'SELECT * FROM social_connections WHERE id = ? AND workspace_id = ?'
    ).get(reconnectConnectionId, stateRow.workspace_id);
    if (!existing) {
      throw makeError('Connection targeted for reconnect no longer exists.', {
        status: 404,
        code: 'CONNECTION_NOT_FOUND',
      });
    }
    if (facebook) {
      const page = facebook.pages.find(p => p.external_account_id === existing.external_account_id);
      if (!page || existing.platform !== 'Facebook Page' || normalizeOAuthProvider(existing.provider) !== 'facebook' ||
          targetSpec.id !== 'facebook') {
        throw makeError('Authorize the same Facebook Page to reconnect it. The existing connection was not changed.', {
          status: 409, code: 'FACEBOOK_PAGE_RECONNECT_MISMATCH',
        });
      }
      const nowSql = toSqliteUtc(nowDt);
      db.prepare(`UPDATE social_connections
        SET status='connected', access_token_enc=?, refresh_token_enc=NULL, token_expires_at=?, scopes=?,
            connected_at=?, last_checked_at=?, last_refreshed_at=?, updated_at=?
        WHERE id=? AND workspace_id=?`)
        .run(encryptToken(page.access_token, encryptionKey), tokenExpiresAt, page.scopes,
          nowSql, nowSql, nowSql, nowSql, existing.id, stateRow.workspace_id);
      writeAudit(db, stateRow.workspace_id, stateRow.user_id, 'oauth.reconnected', `facebook ${existing.handle}`);
      return {
        ok: true, provider: 'facebook', platform: spec.platform, reconnected: true, migrated: false,
        connection: sanitizeConnectionRow(db.prepare('SELECT * FROM social_connections WHERE id = ?').get(existing.id)),
        scope_check: computeMissingScopes(page.scopes, spec.requiredScopes, spec.scopeFeatures),
        return_url: stateRow.meta?.returnUrl || null,
        facebook_manager_return_url: facebookManagerReturnUrl,
      };
    }
    if (accounts.length && existing.external_account_id && existing.provider === spec.id && targetSpec.id === spec.id) {
      const same = accounts.find((a) => a.id === existing.external_account_id
        || normalizeHandle(a.handle) === normalizeHandle(existing.handle));
      if (!same) {
        throw makeError('A different account was approved. The existing connection was not changed.', {
          status: 409, code: 'ACCOUNT_MISMATCH',
        });
      }
      exchanged.account.externalAccountId = same.id;
    }
    const migration = existing.provider !== targetSpec.id
      ? migrateProviderInPlace(db, stateRow.workspace_id, existing.id, targetSpec.id, {
        accessToken: exchanged.accessToken,
        refreshToken: exchanged.refreshToken,
        tokenExpiresAt,
        scopes: grantedScopesStr,
        externalAccountId: exchanged.account.externalAccountId || existing.external_account_id,
        encryptionKey,
        actorUserId: stateRow.user_id,
        now: nowDt,
        adapters,
      })
      : null;

    if (migration) {
      return {
        ok: true,
        provider: targetSpec.id,
        platform: targetSpec.platform,
        reconnected: true,
        migrated: true,
        previous_provider: existing.provider,
        connection: migration.connection,
        scope_check: computeMissingScopes(grantedScopes, targetSpec.requiredScopes, targetSpec.scopeFeatures),
        ...(nativeReturn ? { native_instagram_manager_return_url: nativeReturn } : {}),
        return_url: stateRow.meta?.returnUrl || null,
      };
    }

    const nowSql = toSqliteUtc(nowDt);
    db.prepare(
      `UPDATE social_connections
       SET status = 'connected',
           access_token_enc = ?,
           refresh_token_enc = COALESCE(?, refresh_token_enc),
           token_expires_at = ?,
           scopes = ?,
           external_account_id = CASE WHEN ? != '' THEN ? ELSE external_account_id END,
           connected_at = ?,
           last_checked_at = ?,
           last_refreshed_at = ?,
           updated_at = ?
       WHERE id = ? AND workspace_id = ?`
    ).run(
      encryptToken(exchanged.accessToken, encryptionKey),
      exchanged.refreshToken ? encryptToken(exchanged.refreshToken, encryptionKey) : null,
      tokenExpiresAt,
      grantedScopesStr,
      exchanged.account.externalAccountId,
      exchanged.account.externalAccountId,
      nowSql,
      nowSql,
      nowSql,
      nowSql,
      existing.id,
      stateRow.workspace_id
    );
    if (spec.id === 'instagram-standalone') {
      db.prepare('UPDATE social_connections SET connected_by=COALESCE(?,connected_by), refresh_token_enc=NULL WHERE id=? AND workspace_id=?')
        .run(stateRow.user_id, existing.id, stateRow.workspace_id);
    }
    writeAudit(db, stateRow.workspace_id, stateRow.user_id, 'oauth.reconnected', `${spec.id} ${existing.handle}`);
    const updated = db.prepare('SELECT * FROM social_connections WHERE id = ?').get(existing.id);
    return {
      ok: true,
      provider: spec.id,
      platform: spec.platform,
      reconnected: true,
      migrated: false,
      connection: sanitizeConnectionRow(updated),
      scope_check: scopeReport,
      ...(nativeReturn ? { native_instagram_manager_return_url: nativeReturn } : {}),
      return_url: stateRow.meta?.returnUrl || null,
    };
  }

  // Case B: multiAdd provider returning candidate pages/accounts/locations for batch selection
  let candidatePages = facebook ? facebook.pages : exchanged.pages;
  if (!candidatePages && spec.multiAdd && spec.adapter) {
    const discoverFn = spec.adapter.fetchPages
      || spec.adapter.fetchOrganizations
      || spec.adapter.fetchLocations
      || spec.adapter.fetchBlogs;
    if (typeof discoverFn === 'function') {
      const discovered = await discoverFn({ accessToken: exchanged.accessToken, fetchImpl });
      if (Array.isArray(discovered) && discovered.length > 0) {
        candidatePages = discovered;
      }
    }
  }

  if (!candidatePages?.length && spec.multiAdd && accounts.length > 1) {
    candidatePages = accounts.map((a) => ({ external_account_id: a.id, handle: a.handle, name: a.name || a.handle }));
  }
  // One channel, blog or place: there is nothing to choose, so save it straight away.
  if (!candidatePages?.length && accounts.length === 1) {
    exchanged.account = { externalAccountId: accounts[0].id, handle: accounts[0].handle, customName: accounts[0].name || '' };
  }

  if (spec.multiAdd && Array.isArray(candidatePages) && candidatePages.length > 0) {
    const { selectionToken, expiresAt } = storePendingPageSelection(db, {
      workspaceId: stateRow.workspace_id,
      userId: stateRow.user_id,
      provider: spec.id,
      tokenData: facebook ? { tokenExpiresAt, grantedScopesStr } : { ...exchanged, grantedScopesStr },
      pages: candidatePages,
      customerId,
      clientConnectTokenId: stateRow.client_connect_token_id,
      encryptionKey,
      now: nowDt,
    });
    const publicPages = candidatePages.map((p) => ({
      external_account_id: String(p.external_account_id || p.externalAccountId || p.id || ''),
      handle: String(p.handle || p.username || p.name || ''),
      name: String(p.name || p.custom_name || p.handle || ''),
      avatar_url: p.avatar_url || p.picture || null,
      platform: p.platform || spec.platform,
    }));
    return {
      ok: true,
      provider: spec.id,
      platform: spec.platform,
      requires_page_selection: true,
      selection_token: selectionToken,
      selection_expires_at: expiresAt,
      pages: publicPages,
      scope_check: scopeReport,
      return_url: stateRow.meta?.returnUrl || null,
      ...(facebookManagerReturnUrl ? { facebook_manager_return_url: facebookManagerReturnUrl } : {}),
    };
  }

  // Case C: Single account direct upsert
  const handle = exchanged.account.handle
    || (exchanged.account.externalAccountId ? `@${spec.id}_${exchanged.account.externalAccountId}` : `@${spec.id}_account`);
  const saved = saveProviderPages(db, stateRow.workspace_id, spec.id, [{
    external_account_id: exchanged.account.externalAccountId,
    handle,
    custom_name: exchanged.account.customName || null,
    access_token: exchanged.accessToken,
    refresh_token: exchanged.refreshToken,
    token_expires_at: tokenExpiresAt,
    scopes: grantedScopesStr,
    customer_id: customerId,
  }], {
    encryptionKey,
    userId: stateRow.user_id,
    now: nowDt,
    adapters,
  });

  return {
    ok: true,
    provider: spec.id,
    platform: spec.platform,
    requires_page_selection: false,
    connection: saved.connections[0],
    scope_check: scopeReport,
    ...(nativeReturn ? { native_instagram_manager_return_url: nativeReturn } : {}),
    return_url: stateRow.meta?.returnUrl || null,
  };
}

// ============================================================================
// 4. multiAdd (PZ-038): Atomic Multi-Page Save + Safe Reconnect Deduplication
// ============================================================================

function cleanPageHandle(rawHandle, fallbackId, providerId) {
  const s = typeof rawHandle === 'string' ? rawHandle.trim() : '';
  const val = s || (fallbackId ? `${providerId}_${fallbackId}` : '');
  if (!val || val.length > 120 || CONTROL_CHARS_RE.test(val)) return '';
  return val;
}

function saveProviderPages(db, workspaceId, provider, pages, opts = {}) {
  const spec = getProviderSpec(provider, { adapters: opts.adapters });
  if (!spec) {
    throw makeError(`Unsupported OAuth provider: ${String(provider || '')}`, {
      status: 400,
      code: 'UNSUPPORTED_PROVIDER',
    });
  }
  if (!Array.isArray(pages) || pages.length === 0) {
    throw makeError('pages must be a non-empty array of pages/accounts to connect.', {
      status: 400,
      code: 'EMPTY_PAGES',
    });
  }
  if (pages.length > MAX_PAGES_PER_BATCH) {
    throw makeError(`Cannot connect more than ${MAX_PAGES_PER_BATCH} pages in one batch.`, {
      status: 400,
      code: 'TOO_MANY_PAGES',
    });
  }

  const encryptionKey = opts.encryptionKey || null;
  const exactFacebookPages = spec.id === 'facebook' && opts.exactFacebookPages === true;
  const exactLinkedInstagram = spec.id === 'instagram' && opts.exactLinkedInstagram === true;
  const exactProvider = exactFacebookPages || exactLinkedInstagram;
  const userId = opts.userId ?? null;
  const defaultCustomerId = opts.customerId ?? null;
  const defaultScopes = parseScopeList(opts.scopes || '').join(' ');
  const defaultExpiresAt = opts.tokenExpiresAt || null;
  const defaultAccessToken = opts.defaultAccessToken || null;
  const defaultRefreshToken = opts.defaultRefreshToken || null;
  const maxChannels = Number.isInteger(opts.maxChannels) && opts.maxChannels > 0 ? opts.maxChannels : null;
  const nowDt = nowDate(opts.now);
  const nowSql = toSqliteUtc(nowDt);

  // Deduplicate incoming batch items by (platform, external_account_id) or (platform, normalized handle)
  const deduped = [];
  const seenKeys = new Set();
  let batchDuplicates = 0;

  for (const raw of pages) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw makeError('Each page item must be an object.', { status: 400, code: 'INVALID_PAGE_ITEM' });
    }
    const platform = typeof raw.platform === 'string' && raw.platform.trim() ? raw.platform.trim() : spec.platform;
    const extId = String(raw.external_account_id ?? raw.externalAccountId ?? raw.id ?? '').trim();
    if (extId.length > 200 || CONTROL_CHARS_RE.test(extId)) {
      throw makeError('Invalid external_account_id in page payload.', { status: 400, code: 'INVALID_EXTERNAL_ID' });
    }
    const handle = cleanPageHandle(raw.handle ?? raw.username ?? raw.name, extId, spec.id);
    if (!handle) {
      throw makeError('Each page must include a valid handle or name (1-120 chars).', {
        status: 400,
        code: 'INVALID_PAGE_HANDLE',
      });
    }
    const handleNorm = normalizeHandle(handle);
    const extKey = extId ? `ext:${platform}:${extId}` : '';
    const hKey = `hdl:${platform}:${handleNorm}`;
    if ((extKey && seenKeys.has(extKey)) || seenKeys.has(hKey)) {
      batchDuplicates += 1;
      continue;
    }
    if (extKey) seenKeys.add(extKey);
    seenKeys.add(hKey);

    deduped.push({
      platform,
      extId,
      handle,
      handleNorm,
      customName: typeof (raw.custom_name ?? raw.customName ?? raw.name) === 'string'
        ? String(raw.custom_name ?? raw.customName ?? raw.name).trim().slice(0, 120) || null
        : null,
      accessToken: (raw.access_token ?? raw.accessToken ?? defaultAccessToken) || null,
      refreshToken: (raw.refresh_token ?? raw.refreshToken ?? defaultRefreshToken) || null,
      tokenExpiresAt: (raw.token_expires_at ?? raw.tokenExpiresAt ?? defaultExpiresAt) || null,
      scopes: parseScopeList(raw.scopes ?? raw.scope ?? defaultScopes).join(' '),
      customerId: (raw.customer_id ?? raw.customerId ?? defaultCustomerId) || null,
      extraSettings: raw.extra_settings ?? raw.extraSettings ?? null,
    });
  }

  let createdCount = 0;
  let updatedCount = 0;
  const savedIds = [];

  const spName = `multi_add_${crypto.randomBytes(4).toString('hex')}`;
  db.exec(`SAVEPOINT ${spName}`);
  try {
    // Load existing workspace connections for safe reconnect deduplication & slot counting
    const existingRows = db.prepare(
      'SELECT * FROM social_connections WHERE workspace_id = ?'
    ).all(workspaceId);
    const activeCount = existingRows.filter((r) => !r.disabled && r.status !== 'disconnected').length;

    const findExisting = (item) => existingRows.find((r) => {
      if (r.platform !== item.platform) return false;
      const sameName = normalizeHandle(r.handle) === item.handleNorm;
      if (sameName && isEmptyRow(r)) return true;
      if (exactProvider) return normalizeOAuthProvider(r.provider) === spec.id && r.external_account_id === item.extId;
      if (item.extId && r.external_account_id) return r.external_account_id === item.extId;
      return sameName;
    });
    // Two people can have the same name on LinkedIn. Keep both rows instead of replacing the first one.
    for (const item of deduped) {
      if (findExisting(item) || !existingRows.some((r) => r.platform === item.platform && normalizeHandle(r.handle) === item.handleNorm)) continue;
      item.handle = `${item.handle.slice(0, 108)} (${item.extId.slice(-6)})`;
      item.handleNorm = normalizeHandle(item.handle);
    }

    // Check plan channel limit strictly against NEW net slots (re-selecting existing pages consumes 0 slots!)
    if (maxChannels !== null) {
      let netNew = 0;
      for (const item of deduped) {
        const match = findExisting(item);
        if (!match || match.disabled || match.status === 'disconnected') netNew += 1;
      }
      if (activeCount + netNew > maxChannels) {
        throw makeError(
          `Connecting ${netNew} new channel(s) would exceed the workspace limit of ${maxChannels} active channels.`,
          { status: 403, code: 'CHANNEL_LIMIT_EXCEEDED', details: { activeCount, requestedNew: netNew, maxChannels } }
        );
      }
    }

    for (const item of deduped) {
      if ((item.accessToken || item.refreshToken) && !encryptionKey) {
        throw makeError('Encryption key is required to persist OAuth tokens.', {
          status: 500,
          code: 'ENCRYPTION_KEY_REQUIRED',
        });
      }
      const accessEnc = item.accessToken ? encryptToken(String(item.accessToken), encryptionKey) : null;
      const refreshEnc = item.refreshToken ? encryptToken(String(item.refreshToken), encryptionKey) : null;
      const existing = findExisting(item);

      if (existing) {
        const mergedExtra = {
          ...parseJsonSafe(existing.extra_settings, {}),
          ...(item.extraSettings && typeof item.extraSettings === 'object' && !Array.isArray(item.extraSettings)
            ? item.extraSettings : {}),
        };
        db.prepare(
          `UPDATE social_connections
           SET provider = ?,
               handle = ?,
               external_account_id = CASE WHEN ? != '' THEN ? ELSE external_account_id END,
               custom_name = COALESCE(?, custom_name),
               customer_id = COALESCE(?, customer_id),
               extra_settings = ?,
               status = 'connected',
               disabled = 0,
               access_token_enc = COALESCE(?, access_token_enc),
               refresh_token_enc = CASE WHEN ${exactProvider ? 1 : 0} THEN NULL ELSE COALESCE(?, refresh_token_enc) END,
               token_expires_at = CASE WHEN ${exactProvider ? 1 : 0} THEN ? ELSE COALESCE(?, token_expires_at) END,
               scopes = CASE WHEN ${exactProvider ? 1 : 0} OR ? != '' THEN ? ELSE scopes END,
               connected_by = COALESCE(?, connected_by),
               connected_at = ?,
               last_checked_at = ?,
               updated_at = ?
           WHERE id = ? AND workspace_id = ?`
        ).run(
          spec.id,
          item.handle,
          item.extId,
          item.extId,
          item.customName,
          item.customerId,
          JSON.stringify(mergedExtra),
          accessEnc,
          refreshEnc,
          item.tokenExpiresAt,
          item.tokenExpiresAt,
          item.scopes,
          item.scopes,
          userId,
          nowSql,
          nowSql,
          nowSql,
          existing.id,
          workspaceId
        );
        updatedCount += 1;
        savedIds.push(existing.id);
        existing.status = 'connected';
        existing.disabled = 0;
        existing.provider = spec.id;
        existing.handle = item.handle;
        if (item.extId) existing.external_account_id = item.extId;
      } else {
        const extraJson = JSON.stringify(
          item.extraSettings && typeof item.extraSettings === 'object' && !Array.isArray(item.extraSettings)
            ? item.extraSettings : {}
        );
        const info = db.prepare(
          `INSERT INTO social_connections (
             workspace_id, connected_by, provider, platform, handle,
             external_account_id, custom_name, disabled, customer_id, extra_settings,
             status, access_token_enc, refresh_token_enc, token_expires_at, scopes,
             connected_at, last_checked_at, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'connected', ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          workspaceId,
          userId,
          spec.id,
          item.platform,
          item.handle,
          item.extId,
          item.customName,
          item.customerId,
          extraJson,
          accessEnc,
          refreshEnc,
          item.tokenExpiresAt,
          item.scopes,
          nowSql,
          nowSql,
          nowSql,
          nowSql
        );
        const newId = Number(info.lastInsertRowid);
        createdCount += 1;
        savedIds.push(newId);
        existingRows.push({
          id: newId,
          workspace_id: workspaceId,
          provider: spec.id,
          platform: item.platform,
          handle: item.handle,
          external_account_id: item.extId,
          status: 'connected',
          disabled: 0,
        });
      }
    }

    writeAudit(
      db,
      workspaceId,
      userId,
      'oauth.multi_add',
      spec.id,
      `created=${createdCount} updated=${updatedCount} deduped=${batchDuplicates}`
    );
    db.exec(`RELEASE SAVEPOINT ${spName}`);
  } catch (err) {
    try { db.exec(`ROLLBACK TO SAVEPOINT ${spName}`); } catch { /* ignore */ }
    try { db.exec(`RELEASE SAVEPOINT ${spName}`); } catch { /* ignore */ }
    throw err;
  }

  const placeholders = savedIds.map(() => '?').join(',');
  const rowsById = new Map(
    db.prepare(`SELECT * FROM social_connections WHERE id IN (${placeholders})`)
      .all(...savedIds)
      .map((r) => [r.id, sanitizeConnectionRow(r)])
  );
  const connections = savedIds.map((id) => rowsById.get(id)).filter(Boolean);

  return {
    ok: true,
    provider: spec.id,
    platform: spec.platform,
    total: connections.length,
    created_count: createdCount,
    updated_count: updatedCount,
    deduplicated_count: batchDuplicates,
    connections,
  };
}

// ============================================================================
// 5. 1-Hr Client Shareable Connect Links (PZ-039)
// ============================================================================

function createClientConnectLink(db, {
  workspaceId,
  createdBy = null,
  provider = '',
  customerId = null,
  label = '',
  redirectUrl = '',
  allowMultiple = false,
  maxUses = null,
  ttlSeconds = CLIENT_CONNECT_DEFAULT_TTL_SEC,
  baseOrigin = '',
  now,
} = {}) {
  let normalizedProvider = '';
  if (provider !== undefined && provider !== null && String(provider).trim() !== '') {
    normalizedProvider = normalizeOAuthProvider(String(provider));
    if (!normalizedProvider) {
      throw makeError(`Unsupported provider for client connect link: ${String(provider)}`, {
        status: 400,
        code: 'UNSUPPORTED_PROVIDER',
      });
    }
  }

  const ttlNum = Number(ttlSeconds);
  if (!Number.isFinite(ttlNum) || ttlNum < CLIENT_CONNECT_MIN_TTL_SEC || ttlNum > CLIENT_CONNECT_MAX_TTL_SEC) {
    throw makeError(
      `Client connect link TTL must be between ${CLIENT_CONNECT_MIN_TTL_SEC} and ${CLIENT_CONNECT_MAX_TTL_SEC} seconds (max 7 days).`,
      { status: 400, code: 'INVALID_TTL' }
    );
  }

  const cleanRedirect = typeof redirectUrl === 'string' ? redirectUrl.trim() : '';
  if (cleanRedirect && !isSafeRedirectUri(cleanRedirect)) {
    throw makeError('redirect_url must be a valid HTTPS or localhost loopback URI.', {
      status: 400,
      code: 'INVALID_REDIRECT_URI',
    });
  }

  const cleanLabel = typeof label === 'string' ? label.trim().slice(0, 120) : '';
  if (CONTROL_CHARS_RE.test(cleanLabel)) {
    throw makeError('label contains invalid control characters.', { status: 400, code: 'INVALID_LABEL' });
  }

  const multi = Boolean(allowMultiple);
  let resolvedMaxUses = 1;
  if (multi) {
    const requested = maxUses !== null && maxUses !== undefined ? Number(maxUses) : 25;
    if (!Number.isInteger(requested) || requested < 1 || requested > 100) {
      throw makeError('max_uses must be an integer between 1 and 100 when allow_multiple is true.', {
        status: 400,
        code: 'INVALID_MAX_USES',
      });
    }
    resolvedMaxUses = requested;
  }

  const id = makeId('ccl');
  const rawToken = `omni_cc_${crypto.randomBytes(24).toString('base64url')}`;
  const tokenHash = hashState(rawToken);
  const nowDt = nowDate(now);
  const expiresDt = new Date(nowDt.getTime() + ttlNum * 1000);
  const nowIso = toIsoUtc(nowDt);
  const expIso = toIsoUtc(expiresDt);

  db.prepare(
    `INSERT INTO client_connect_tokens (
       id, workspace_id, created_by, token_hash, provider, customer_id,
       label, redirect_url, allow_multiple, max_uses, use_count,
       expires_at, revoked_at, last_used_at, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, NULL, NULL, ?)`
  ).run(
    id,
    workspaceId,
    createdBy || null,
    tokenHash,
    normalizedProvider,
    customerId ? String(customerId).slice(0, 64) : null,
    cleanLabel,
    cleanRedirect,
    multi ? 1 : 0,
    resolvedMaxUses,
    expIso,
    nowIso
  );

  writeAudit(db, workspaceId, createdBy, 'client_connect_link.created', normalizedProvider || 'any', `ttl=${ttlNum}s multi=${multi}`);

  const connectPath = `/integrations/connect/${rawToken}`;
  const url = baseOrigin ? `${String(baseOrigin).replace(/\/+$/, '')}${connectPath}` : connectPath;

  return {
    ok: true,
    id,
    token: rawToken,
    path: connectPath,
    url,
    workspace_id: workspaceId,
    provider: normalizedProvider || null,
    customer_id: customerId ? String(customerId).slice(0, 64) : null,
    label: cleanLabel,
    redirect_url: cleanRedirect || null,
    allow_multiple: multi,
    max_uses: resolvedMaxUses,
    use_count: 0,
    ttl_seconds: ttlNum,
    expires_at: expIso,
    created_at: nowIso,
  };
}

function inspectClientConnectLink(db, rawToken, { now, env = process.env, encryptionKey = null, adapters } = {}) {
  const token = typeof rawToken === 'string' ? rawToken.trim() : '';
  if (!token || token.length > 256 || CONTROL_CHARS_RE.test(token)) {
    return { ok: false, status: 404, code: 'LINK_NOT_FOUND', error: 'Client connect link not found.' };
  }
  const row = db.prepare(
    `SELECT t.*, w.name AS workspace_name
     FROM client_connect_tokens t
     JOIN workspaces w ON w.id = t.workspace_id
     WHERE t.token_hash = ?`
  ).get(hashState(token));
  if (!row) {
    return { ok: false, status: 404, code: 'LINK_NOT_FOUND', error: 'Client connect link not found.' };
  }
  if (row.revoked_at) {
    return { ok: false, status: 410, code: 'LINK_REVOKED', error: 'This client connect link has been revoked.' };
  }
  const nowDt = nowDate(now);
  const expMs = Date.parse(row.expires_at);
  if (!Number.isFinite(expMs) || expMs <= nowDt.getTime()) {
    return { ok: false, status: 410, code: 'LINK_EXPIRED', error: 'This client connect link has expired.' };
  }
  // A person who lost the right to connect accounts cannot leave a working link behind.
  if (row.created_by && !['owner', 'admin'].includes(memberRole(db, row.workspace_id, row.created_by))) {
    return { ok: false, status: 410, code: 'LINK_REVOKED', error: 'This client connect link has been revoked.' };
  }
  const finished = Math.max(0, row.use_count - openLinkStarts(db, row.id));
  if (finished >= row.max_uses) {
    return { ok: false, status: 409, code: 'LINK_EXHAUSTED', error: 'This client connect link has already been used.' };
  }

  // Show which providers are ready for this workspace without ever exposing secrets
  const byokProviders = new Set(
    db.prepare('SELECT provider FROM workspace_oauth_apps WHERE workspace_id = ? AND enabled = 1')
      .all(row.workspace_id)
      .map((r) => r.provider)
  );
  const availableProviders = Object.keys(OAUTH_PROVIDERS).filter((p) => {
    if (row.provider && row.provider !== p) return false;
    return byokProviders.has(p) || Boolean(resolveServerEnvCredentials(p, { env, adapters }));
  });

  return {
    ok: true,
    valid: true,
    id: row.id,
    workspace_id: row.workspace_id,
    workspace_name: row.workspace_name,
    provider: row.provider || null,
    customer_id: row.customer_id || null,
    label: row.label || '',
    redirect_url: row.redirect_url || null,
    allow_multiple: Boolean(row.allow_multiple),
    max_uses: row.max_uses,
    use_count: finished,
    remaining_uses: Math.max(0, row.max_uses - finished),
    expires_at: row.expires_at,
    available_providers: availableProviders,
  };
}

function redeemClientConnectLink(db, rawToken, {
  provider = '',
  redirectUri = '',
  defaultRedirectUri = '',
  startOAuth = true,
  encryptionKey,
  env = process.env,
  now,
  adapters,
} = {}) {
  const nowDt = nowDate(now);
  const inspected = inspectClientConnectLink(db, rawToken, { now: nowDt, env, adapters });
  if (!inspected.ok) {
    throw makeError(inspected.error, { status: inspected.status, code: inspected.code });
  }

  let resolvedProvider = inspected.provider || '';
  if (provider && String(provider).trim()) {
    const requested = normalizeOAuthProvider(String(provider));
    if (!requested) {
      throw makeError(`Unsupported provider: ${String(provider)}`, { status: 400, code: 'UNSUPPORTED_PROVIDER' });
    }
    if (resolvedProvider && resolvedProvider !== requested) {
      throw makeError(`This connect link is restricted to ${resolvedProvider}, not ${requested}.`, {
        status: 400,
        code: 'PROVIDER_RESTRICTED',
      });
    }
    resolvedProvider = requested;
  }

  if (startOAuth && !resolvedProvider) {
    throw makeError('A provider must be selected to start the OAuth flow from this client connect link.', {
      status: 400,
      code: 'PROVIDER_REQUIRED',
    });
  }

  const nowIso = toIsoUtc(nowDt);
  // Starting again (after "back", or a closed window) replaces the login that was never finished.
  if (db.prepare('SELECT 1 FROM client_connect_tokens WHERE id = ? AND use_count >= max_uses').get(inspected.id)) {
    dropOldestLinkStart(db, inspected.id, nowIso);
  }
  const upd = db.prepare(
    `UPDATE client_connect_tokens
     SET use_count = use_count + 1, last_used_at = ?
     WHERE id = ? AND revoked_at IS NULL AND use_count < max_uses`
  ).run(nowIso, inspected.id);
  if (upd.changes !== 1) {
    throw makeError('This client connect link has already been used or revoked.', {
      status: 409,
      code: 'LINK_EXHAUSTED',
    });
  }

  let oauth = null;
  if (startOAuth) {
    try {
      oauth = startOAuthFlow(db, {
        workspaceId: inspected.workspace_id,
        userId: null, // Client authorizes without workspace login!
        provider: resolvedProvider,
        redirectUri: redirectUri || (defaultRedirectUri ? '' : inspected.redirect_url) || '',
        defaultRedirectUri,
        clientConnectTokenId: inspected.id,
        customerId: inspected.customer_id,
        returnUrl: inspected.redirect_url || '',
        encryptionKey,
        env,
        now: nowDt,
        adapters,
      });
    } catch (err) {
      // Roll back use_count if OAuth start failed before redirect (e.g. invalid redirect_uri or missing config)
      db.prepare('UPDATE client_connect_tokens SET use_count = MAX(0, use_count - 1) WHERE id = ?').run(inspected.id);
      throw err;
    }
  }

  writeAudit(
    db,
    inspected.workspace_id,
    null,
    'client_connect_link.redeemed',
    resolvedProvider || 'any',
    `link_id=${inspected.id}`
  );

  const left = Math.max(0, inspected.max_uses - db.prepare('SELECT use_count FROM client_connect_tokens WHERE id = ?').get(inspected.id).use_count);
  return {
    ok: true,
    redeemed: true,
    link: {
      id: inspected.id,
      workspace_id: inspected.workspace_id,
      workspace_name: inspected.workspace_name,
      provider: resolvedProvider || null,
      customer_id: inspected.customer_id,
      label: inspected.label,
      allow_multiple: inspected.allow_multiple,
      use_count: inspected.max_uses - left,
      max_uses: inspected.max_uses,
      remaining_uses: left,
      expires_at: inspected.expires_at,
    },
    ...(oauth ? { oauth } : {}),
  };
}

/* Only the hash of a token is kept, so an old link cannot be read again. This gives the same invite a new
   token and a new start of its time; the link that was sent before stops working. */
function renewClientConnectLink(db, workspaceId, linkId, { userId = null, baseOrigin = '', now } = {}) {
  const row = db.prepare('SELECT * FROM client_connect_tokens WHERE id = ? AND workspace_id = ?').get(String(linkId || ''), workspaceId);
  if (!row) throw makeError('Client connect link not found.', { status: 404, code: 'LINK_NOT_FOUND' });
  if (row.revoked_at) throw makeError('This client connect link has been revoked.', { status: 410, code: 'LINK_REVOKED' });
  if (row.use_count - openLinkStarts(db, row.id) >= row.max_uses) {
    throw makeError('This client connect link has already been used.', { status: 409, code: 'LINK_EXHAUSTED' });
  }
  const nowDt = nowDate(now);
  const ttl = Date.parse(row.expires_at) - Date.parse(row.created_at);
  const ttlMs = Number.isFinite(ttl) && ttl >= CLIENT_CONNECT_MIN_TTL_SEC * 1000 && ttl <= CLIENT_CONNECT_MAX_TTL_SEC * 1000
    ? ttl : CLIENT_CONNECT_MAX_TTL_SEC * 1000;
  const token = `omni_cc_${crypto.randomBytes(24).toString('base64url')}`;
  const expiresAt = toIsoUtc(new Date(nowDt.getTime() + ttlMs));
  db.prepare('UPDATE client_connect_tokens SET token_hash = ?, created_by = ?, created_at = ?, expires_at = ? WHERE id = ?')
    .run(hashState(token), userId || row.created_by, toIsoUtc(nowDt), expiresAt, row.id);
  writeAudit(db, workspaceId, userId, 'client_connect_link.renewed', row.provider || 'any', `link_id=${row.id}`);
  const path = `/integrations/connect/${token}`;
  return { ok: true, id: row.id, token, path, url: baseOrigin ? `${String(baseOrigin).replace(/\/+$/, '')}${path}` : path, expires_at: expiresAt };
}

/* The owner's list. "open" links still work; the rest say why they do not. The token itself is never part of it. */
function listClientConnectLinks(db, workspaceId, { now } = {}) {
  const nowMs = nowDate(now).getTime();
  return db.prepare(`SELECT id, workspace_id, created_by, provider, customer_id, label, redirect_url, allow_multiple,
      max_uses, use_count, expires_at, revoked_at, last_used_at, created_at, connected_as
    FROM client_connect_tokens WHERE workspace_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 50`).all(workspaceId).map((r) => {
    const waiting = openLinkStarts(db, r.id);
    const finished = Math.max(0, r.use_count - waiting);
    const orphan = r.created_by && !['owner', 'admin'].includes(memberRole(db, workspaceId, r.created_by));
    return {
      ...r, provider: r.provider || null, redirect_url: r.redirect_url || null, allow_multiple: Boolean(r.allow_multiple),
      use_count: finished,
      state: finished >= r.max_uses ? 'used' : r.revoked_at || orphan ? 'cancelled'
        : !(Date.parse(r.expires_at) > nowMs) ? 'expired' : 'open',
    };
  });
}

function revokeClientConnectLink(db, workspaceId, linkId, { userId = null, now } = {}) {
  const row = db.prepare(
    'SELECT id, provider FROM client_connect_tokens WHERE id = ? AND workspace_id = ?'
  ).get(String(linkId || ''), workspaceId);
  if (!row) return { revoked: false };
  const nowIso = toIsoUtc(nowDate(now));
  db.prepare('UPDATE client_connect_tokens SET revoked_at = COALESCE(revoked_at, ?) WHERE id = ?').run(nowIso, row.id);
  writeAudit(db, workspaceId, userId, 'client_connect_link.revoked', row.provider || 'any', `link_id=${row.id}`);
  return { revoked: true, id: row.id, revoked_at: nowIso };
}

// ============================================================================
// 6. Incremental Scope Detection & In-Place Provider Migration (PZ-041)
// ============================================================================

function computeMissingScopes(grantedScopes, requiredScopes, featureMap = {}) {
  const granted = parseScopeList(grantedScopes);
  const required = parseScopeList(requiredScopes);
  const grantedSet = new Set(granted);
  const mergedFeatures = { ...DEFAULT_SCOPE_FEATURES, ...(featureMap || {}) };

  const missingScopes = required.filter((s) => !grantedSet.has(s));
  const missingFeatures = [...new Set(
    missingScopes.map((s) => mergedFeatures[s] || `Permission: ${s}`)
  )];
  const reconnectSuggested = missingScopes.length > 0;

  return {
    grantedScopes: granted,
    requiredScopes: required,
    missingScopes,
    missingFeatures,
    reconnectSuggested,
    upToDate: !reconnectSuggested,
  };
}

function parseMigrationEnvMap(env = process.env) {
  const raw = String(env.MIGRATE_PROVIDERS || '').trim();
  const out = {};
  if (!raw) return out;
  for (const pair of raw.split(',')) {
    const [srcRaw, dstRaw] = pair.split(':').map((s) => (s || '').trim());
    const src = normalizeOAuthProvider(srcRaw);
    const dst = normalizeOAuthProvider(dstRaw);
    if (src && dst && src !== dst) {
      if (!out[src]) out[src] = [];
      if (!out[src].includes(dst)) out[src].push(dst);
    }
  }
  return out;
}

function checkConnectionScopes(db, workspaceId, connectionId, { env = process.env, adapters } = {}) {
  const row = db.prepare(
    'SELECT * FROM social_connections WHERE id = ? AND workspace_id = ?'
  ).get(connectionId, workspaceId);
  if (!row) {
    throw makeError('Connection not found in this workspace.', { status: 404, code: 'CONNECTION_NOT_FOUND' });
  }
  const spec = getProviderSpec(row.provider, { adapters });
  const requiredScopes = spec ? spec.requiredScopes : [];
  const scopeFeatures = spec ? spec.scopeFeatures : DEFAULT_SCOPE_FEATURES;
  const diff = computeMissingScopes(row.scopes, requiredScopes, scopeFeatures);

  const envMigrations = parseMigrationEnvMap(env);
  const defaultTargets = (spec && DEFAULT_PROVIDER_MIGRATIONS[spec.id]) || [];
  const envTargets = (spec && envMigrations[spec.id]) || [];
  const migrationTargets = [...new Set([...envTargets, ...defaultTargets])];

  return {
    ok: true,
    connection_id: row.id,
    workspace_id: row.workspace_id,
    provider: row.provider,
    platform: row.platform,
    handle: row.handle,
    status: row.status,
    granted_scopes: diff.grantedScopes,
    required_scopes: diff.requiredScopes,
    missing_scopes: diff.missingScopes,
    missing_features: diff.missingFeatures,
    reconnect_suggested: diff.reconnectSuggested,
    up_to_date: diff.upToDate,
    migration_targets: migrationTargets,
    recommended_migration: envTargets[0] || (row.provider === 'tiktok' ? 'tiktok-business' : null),
  };
}

function isMigrationCompatible(sourceRow, targetSpec, env = process.env) {
  const sourceNorm = normalizeOAuthProvider(sourceRow.provider);
  if (sourceNorm === targetSpec.id) return true;

  // Same canonical platform (e.g. TikTok: bulkpublish/tiktok -> tiktok-business; Instagram: instagram <-> instagram-standalone)
  if (sourceRow.platform === targetSpec.platform) {
    if (LEGACY_AGGREGATOR_PROVIDERS.has(sourceRow.provider)) return true;
    const allowedDefault = DEFAULT_PROVIDER_MIGRATIONS[sourceNorm] || [];
    if (allowedDefault.includes(targetSpec.id)) return true;
  }

  // Explicit env MIGRATE_PROVIDERS override (only within same platform family or known LinkedIn profile<->page)
  const envMap = parseMigrationEnvMap(env);
  if (sourceNorm && Array.isArray(envMap[sourceNorm]) && envMap[sourceNorm].includes(targetSpec.id)) {
    return true;
  }

  const allowedDefault = DEFAULT_PROVIDER_MIGRATIONS[sourceNorm] || [];
  return allowedDefault.includes(targetSpec.id);
}

function migrateProviderInPlace(db, workspaceId, connectionId, targetProvider, opts = {}) {
  const targetSpec = getProviderSpec(targetProvider, { adapters: opts.adapters });
  if (!targetSpec) {
    throw makeError(`Unsupported target provider: ${String(targetProvider || '')}`, {
      status: 400,
      code: 'UNSUPPORTED_PROVIDER',
    });
  }

  const existing = db.prepare(
    'SELECT * FROM social_connections WHERE id = ? AND workspace_id = ?'
  ).get(connectionId, workspaceId);
  if (!existing) {
    throw makeError('Connection not found in this workspace.', { status: 404, code: 'CONNECTION_NOT_FOUND' });
  }

  if (!isMigrationCompatible(existing, targetSpec, opts.env || process.env)) {
    throw makeError(
      `Cannot migrate connection #${existing.id} in place from '${existing.provider}' (${existing.platform}) to '${targetSpec.id}' (${targetSpec.platform}).`,
      { status: 400, code: 'INCOMPATIBLE_PROVIDER_MIGRATION' }
    );
  }

  const nowDt = nowDate(opts.now);
  const nowIso = toIsoUtc(nowDt);
  const nowSql = toSqliteUtc(nowDt);
  const encryptionKey = opts.encryptionKey || null;

  if ((opts.accessToken || opts.refreshToken) && !encryptionKey) {
    throw makeError('Encryption key is required when supplying tokens during migration.', {
      status: 500,
      code: 'ENCRYPTION_KEY_REQUIRED',
    });
  }

  const nextScopes = opts.scopes !== undefined ? parseScopeList(opts.scopes).join(' ') : (existing.scopes || '');
  const scopeDiff = computeMissingScopes(nextScopes, targetSpec.requiredScopes, targetSpec.scopeFeatures);

  const prevExtra = parseJsonSafe(existing.extra_settings, {});
  const history = Array.isArray(prevExtra.migration_history) ? prevExtra.migration_history : [];
  const nextExtra = {
    ...prevExtra,
    migrated_from: existing.provider,
    migrated_at: nowIso,
    migration_history: [
      ...history.slice(-19),
      { from: existing.provider, to: targetSpec.id, at: nowIso },
    ],
  };

  const nextAccessEnc = opts.accessToken ? encryptToken(String(opts.accessToken), encryptionKey) : existing.access_token_enc;
  const nextRefreshEnc = opts.refreshToken ? encryptToken(String(opts.refreshToken), encryptionKey) : existing.refresh_token_enc;
  const nextExpiresAt = opts.tokenExpiresAt !== undefined ? opts.tokenExpiresAt : existing.token_expires_at;
  const nextExternalId = opts.externalAccountId !== undefined && opts.externalAccountId !== ''
    ? String(opts.externalAccountId).trim()
    : existing.external_account_id;
  const nextStatus = opts.accessToken
    ? 'connected'
    : (opts.markReconnectIfScopesMissing && scopeDiff.reconnectSuggested ? 'reconnect_needed' : existing.status);

  const spName = `migrate_conn_${crypto.randomBytes(4).toString('hex')}`;
  db.exec(`SAVEPOINT ${spName}`);
  try {
    // Preserve connection.id and platform so all post history & channel_publishing rows stay linked!
    db.prepare(
      `UPDATE social_connections
       SET provider = ?,
           external_account_id = ?,
           access_token_enc = ?,
           refresh_token_enc = ?,
           token_expires_at = ?,
           scopes = ?,
           status = ?,
           extra_settings = ?,
           updated_at = ?
       WHERE id = ? AND workspace_id = ?`
    ).run(
      targetSpec.id,
      nextExternalId,
      nextAccessEnc,
      nextRefreshEnc,
      nextExpiresAt,
      nextScopes,
      nextStatus,
      JSON.stringify(nextExtra),
      nowSql,
      existing.id,
      workspaceId
    );
    writeAudit(
      db,
      workspaceId,
      opts.actorUserId ?? existing.connected_by ?? null,
      'connection.migrated',
      `${existing.platform} ${existing.handle}`,
      `${existing.provider} -> ${targetSpec.id}`
    );
    db.exec(`RELEASE SAVEPOINT ${spName}`);
  } catch (err) {
    try { db.exec(`ROLLBACK TO SAVEPOINT ${spName}`); } catch { /* ignore */ }
    try { db.exec(`RELEASE SAVEPOINT ${spName}`); } catch { /* ignore */ }
    throw err;
  }

  const updated = db.prepare('SELECT * FROM social_connections WHERE id = ?').get(existing.id);
  const preservedPosts = db.prepare(
    `SELECT COUNT(*) AS c FROM posts
     WHERE (workspace_id = ? OR (workspace_id IS NULL AND user_id = COALESCE(?, user_id)))
       AND platform = ?
       AND (account = '' OR omni_norm(account) = omni_norm(?))`
  ).get(workspaceId, existing.connected_by, existing.platform, existing.handle)?.c ?? 0;

  return {
    ok: true,
    migrated: true,
    connection_id: updated.id,
    previous_provider: existing.provider,
    provider: updated.provider,
    platform: updated.platform,
    handle: updated.handle,
    preserved_post_count: Number(preservedPosts),
    scope_check: {
      granted_scopes: scopeDiff.grantedScopes,
      required_scopes: scopeDiff.requiredScopes,
      missing_scopes: scopeDiff.missingScopes,
      missing_features: scopeDiff.missingFeatures,
      reconnect_suggested: scopeDiff.reconnectSuggested,
      up_to_date: scopeDiff.upToDate,
    },
    connection: sanitizeConnectionRow(updated),
  };
}

// ============================================================================
// 7. Token Auto-Refresh Helper (AES-256-GCM Re-Encryption & Secret Redaction)
// ============================================================================

async function refreshOAuthConnection(db, workspaceId, connectionId, {
  encryptionKey,
  fetchImpl = globalThis.fetch,
  env = process.env,
  actorUserId = null,
  now,
  adapters,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const nowDt = nowDate(now);
  const nowSql = toSqliteUtc(nowDt);
  const row = db.prepare(
    'SELECT * FROM social_connections WHERE id = ? AND workspace_id = ?'
  ).get(connectionId, workspaceId);
  if (!row) {
    throw makeError('Connection not found in this workspace.', { status: 404, code: 'CONNECTION_NOT_FOUND' });
  }
  const spec = getProviderSpec(row.provider, { adapters });
  if (!spec || !spec.refreshUrl) {
    throw makeError(`OAuth token refresh is not supported for provider '${row.provider}'.`, {
      status: 400,
      code: 'REFRESH_UNSUPPORTED',
    });
  }
  const refreshToken = decryptToken(row.refresh_token_enc, encryptionKey);
  if (!refreshToken) {
    return {
      ok: false,
      refreshed: false,
      status: row.status,
      code: 'NO_REFRESH_TOKEN',
      error: 'No encrypted refresh token is stored for this connection; reconnect is required.',
    };
  }
  const creds = resolveOAuthCredentials(db, row.workspace_id, spec.id, { encryptionKey, env, adapters });
  if (!creds) {
    return {
      ok: false,
      refreshed: false,
      status: row.status,
      code: 'OAUTH_APP_NOT_CONFIGURED',
      error: `OAuth credentials for ${spec.id} are not configured.`,
    };
  }
  if (!isSafeUpstreamTokenUrl(spec.refreshUrl)) {
    throw makeError(`Unsafe refresh URL configured for ${spec.id}.`, { status: 500, code: 'UNSAFE_TOKEN_URL' });
  }

  const form = new URLSearchParams();
  form.set('grant_type', 'refresh_token');
  form.set('refresh_token', refreshToken);

  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    Accept: 'application/json',
  };
  if (spec.tokenAuthMethod === 'basic') {
    headers.Authorization = `Basic ${Buffer.from(`${creds.clientId}:${creds.clientSecret}`, 'utf8').toString('base64')}`;
  } else {
    if (spec.usesClientKey) form.set('client_key', creds.clientId);
    form.set('client_id', creds.clientId);
    form.set('client_secret', creds.clientSecret);
  }

  const secrets = [creds.clientSecret, refreshToken];
  try {
    const res = await fetchImpl(spec.refreshUrl, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
      headers,
      body: form.toString(),
    });
    const raw = await readJsonCapped(res);
    const payload = raw && typeof raw.data === 'object' && raw.data && raw.data.access_token ? raw.data : raw;
    if (!res.ok || !payload || typeof payload.access_token !== 'string' || !payload.access_token.trim()) {
      const msg = payload?.error_description || payload?.error || raw?.message || `HTTP ${res.status}`;
      throw new Error(redactSecrets(String(msg), secrets));
    }

    const nextAccess = payload.access_token.trim();
    const nextRefresh = typeof payload.refresh_token === 'string' && payload.refresh_token.trim()
      ? payload.refresh_token.trim()
      : null;
    secrets.push(nextAccess);
    if (nextRefresh) secrets.push(nextRefresh);

    if (nextAccess.length > MAX_TOKEN_LENGTH || (nextRefresh && nextRefresh.length > MAX_TOKEN_LENGTH)) {
      throw new Error('Provider returned an oversized refreshed token.');
    }

    const nextExpiresAt = computeTokenExpiresAt(payload, nowDt) || row.token_expires_at;
    const nextScopes = payload.scope || payload.scopes
      ? parseScopeList(payload.scope || payload.scopes).join(' ')
      : row.scopes;

    // Optimistic concurrency guard: never resurrect a connection that was disconnected mid-refresh
    const upd = db.prepare(
      `UPDATE social_connections
       SET access_token_enc = ?,
           refresh_token_enc = COALESCE(?, refresh_token_enc),
           token_expires_at = ?,
           scopes = ?,
           status = 'connected',
           last_refreshed_at = ?,
           last_checked_at = ?,
           updated_at = ?
       WHERE id = ? AND workspace_id = ? AND status = ?
         AND access_token_enc IS ? AND refresh_token_enc IS ?`
    ).run(
      encryptToken(nextAccess, encryptionKey),
      nextRefresh ? encryptToken(nextRefresh, encryptionKey) : null,
      nextExpiresAt,
      nextScopes,
      nowSql,
      nowSql,
      nowSql,
      row.id,
      row.workspace_id,
      row.status,
      row.access_token_enc,
      row.refresh_token_enc
    );

    if (!upd.changes) {
      return {
        ok: false,
        refreshed: false,
        code: 'CONCURRENT_STATE_CHANGE',
        error: 'Connection changed while refreshing; refreshed token discarded.',
      };
    }

    writeAudit(db, row.workspace_id, actorUserId ?? row.connected_by, 'oauth.token_refreshed', `${spec.id} ${row.handle}`);
    const updated = db.prepare('SELECT * FROM social_connections WHERE id = ?').get(row.id);
    return {
      ok: true,
      refreshed: true,
      status: 'connected',
      credential_source: creds.source,
      connection: sanitizeConnectionRow(updated),
    };
  } catch (err) {
    const safeErr = redactSecrets(err && err.message ? err.message : 'Refresh failed', secrets);
    const expMs = row.token_expires_at ? Date.parse(String(row.token_expires_at).replace(' ', 'T') + (String(row.token_expires_at).endsWith('Z') ? '' : 'Z')) : NaN;
    const expired = Number.isFinite(expMs) && expMs <= nowDt.getTime();
    const nextStatus = expired ? 'reconnect_needed' : row.status;
    db.prepare(
      `UPDATE social_connections
       SET status = ?, last_checked_at = ?, updated_at = ?
       WHERE id = ? AND workspace_id = ? AND status = ?`
    ).run(nextStatus, nowSql, nowSql, row.id, row.workspace_id, row.status);
    writeAudit(db, row.workspace_id, actorUserId ?? row.connected_by, 'oauth.refresh_failed', `${spec.id} ${row.handle}`, safeErr);
    return {
      ok: false,
      refreshed: false,
      status: nextStatus,
      code: 'REFRESH_FAILED',
      error: safeErr,
    };
  }
}

// ============================================================================
// 8. Missing-Release Post Reconciliation (PZ-042)
// ============================================================================

async function fetchMissingReleasesForPost(db, {
  workspaceId,
  userId,
  postId,
  encryptionKey,
  fetchImpl = globalThis.fetch,
  adapters,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
  if (!post) {
    throw makeError('Post not found.', { status: 404, code: 'POST_NOT_FOUND' });
  }
  const ownsWorkspacePost = post.workspace_id !== null && post.workspace_id === workspaceId;
  const ownsPersonalPost = post.workspace_id === null && post.user_id === userId;
  if (!ownsWorkspacePost && !ownsPersonalPost) {
    throw makeError('You do not have access to this post.', { status: 403, code: 'FORBIDDEN' });
  }

  const currentReleaseId = post.release_id || null;
  const needsReconciliation = !currentReleaseId || currentReleaseId === 'missing';

  // Find best matching connection for this post's platform + account
  const conn = db.prepare(
    `SELECT * FROM social_connections
     WHERE workspace_id = ? AND platform = ? AND status = 'connected'
       AND (? = '' OR omni_norm(handle) = omni_norm(?))
     ORDER BY CASE WHEN omni_norm(handle) = omni_norm(?) THEN 0 ELSE 1 END, id ASC
     LIMIT 1`
  ).get(workspaceId, post.platform, post.account || '', post.account || '', post.account || '');

  if (!conn) {
    return {
      ok: true,
      post_id: post.id,
      platform: post.platform,
      account: post.account || '',
      current_release_id: currentReleaseId,
      needs_reconciliation: needsReconciliation,
      connection_id: null,
      provider: null,
      candidates: [],
      note: 'No connected channel found for this post platform/account.',
    };
  }

  const spec = getProviderSpec(conn.provider, { adapters });
  const accessToken = conn.access_token_enc && encryptionKey
    ? decryptToken(conn.access_token_enc, encryptionKey)
    : null;
  const secrets = accessToken ? [accessToken] : [];

  let candidates = [];
  if (spec && spec.adapter && typeof spec.adapter.fetchMissingReleases === 'function') {
    try {
      const list = await spec.adapter.fetchMissingReleases(
        { accessToken, connection: sanitizeConnectionRow(conn), fetchImpl },
        post
      );
      candidates = Array.isArray(list) ? list : [];
    } catch (err) {
      throw makeError(
        `Failed to fetch missing releases from ${spec.id}: ${redactSecrets(err && err.message, secrets)}`,
        { status: 502, code: 'MISSING_RELEASES_FETCH_FAILED' }
      );
    }
  } else if (spec && (spec.id === 'tiktok' || spec.id === 'tiktok-business') && accessToken) {
    // Built-in TikTok / TikTok Business video/list fallback for PZ-042
    const url = spec.id === 'tiktok-business'
      ? 'https://business-api.tiktok.com/open_api/v1.3/business/video/list/?fields=item_id,title,share_url,create_time,thumbnail_url'
      : 'https://open.tiktokapis.com/v2/video/list/?fields=id,title,share_url,create_time,cover_image_url';
    try {
      const res = await fetchImpl(url, {
        method: spec.id === 'tiktok-business' ? 'GET' : 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        ...(spec.id === 'tiktok-business' ? {} : { body: JSON.stringify({ max_count: 20 }) }),
      });
      const data = await readJsonCapped(res);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const rawVideos = data?.data?.videos || data?.videos || [];
      candidates = rawVideos.map((v) => ({
        release_id: String(v.item_id || v.id || ''),
        title: String(v.title || v.video_description || '').slice(0, 200),
        url: v.share_url || null,
        thumbnail_url: v.thumbnail_url || v.cover_image_url || null,
        published_at: v.create_time ? new Date(Number(v.create_time) * 1000).toISOString() : null,
      })).filter((c) => c.release_id);
    } catch (err) {
      throw makeError(
        `Failed to fetch TikTok videos for reconciliation: ${redactSecrets(err && err.message, secrets)}`,
        { status: 502, code: 'MISSING_RELEASES_FETCH_FAILED' }
      );
    }
  }

  return {
    ok: true,
    post_id: post.id,
    platform: post.platform,
    account: post.account || '',
    current_release_id: currentReleaseId,
    needs_reconciliation: needsReconciliation,
    connection_id: conn.id,
    provider: conn.provider,
    candidates,
  };
}

function reconcilePostReleaseId(db, {
  workspaceId,
  userId,
  postId,
  releaseId,
  releaseUrl = null,
  now,
} = {}) {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
  if (!post) {
    throw makeError('Post not found.', { status: 404, code: 'POST_NOT_FOUND' });
  }
  const ownsWorkspacePost = post.workspace_id !== null && post.workspace_id === workspaceId;
  const ownsPersonalPost = post.workspace_id === null && post.user_id === userId;
  if (!ownsWorkspacePost && !ownsPersonalPost) {
    throw makeError('You do not have permission to update this post.', { status: 403, code: 'FORBIDDEN' });
  }

  const cleanReleaseId = typeof releaseId === 'string' ? releaseId.trim() : '';
  if (!cleanReleaseId || cleanReleaseId.length > 120 || cleanReleaseId.toLowerCase() === 'missing' || CONTROL_CHARS_RE.test(cleanReleaseId)) {
    throw makeError('release_id must be a non-empty external post ID (1-120 chars, cannot be "missing").', {
      status: 400,
      code: 'INVALID_RELEASE_ID',
    });
  }

  let cleanUrl = null;
  if (releaseUrl !== undefined && releaseUrl !== null && String(releaseUrl).trim() !== '') {
    const uStr = String(releaseUrl).trim();
    if (!isSafeRedirectUri(uStr)) {
      throw makeError('release_url must be a valid HTTPS URL.', { status: 400, code: 'INVALID_RELEASE_URL' });
    }
    cleanUrl = uStr;
  }

  const prevMeta = parseJsonSafe(post.platform_meta, {});
  const nextMeta = cleanUrl
    ? { ...prevMeta, release_url: cleanUrl, reconciled_at: toIsoUtc(nowDate(now)) }
    : { ...prevMeta, reconciled_at: toIsoUtc(nowDate(now)) };

  db.prepare(
    `UPDATE posts
     SET release_id = ?, platform_meta = ?, updated_at = ?
     WHERE id = ?`
  ).run(cleanReleaseId, JSON.stringify(nextMeta), toSqliteUtc(nowDate(now)), post.id);

  writeAudit(
    db,
    post.workspace_id || workspaceId || null,
    userId || null,
    'post.release_reconciled',
    `post:${post.id}`,
    `release_id=${cleanReleaseId}`
  );
  require('../comment-dm').recordPostRelease(db, post.id, {
    platform: post.platform, account: post.account, providerPostId: cleanReleaseId, userId, now: nowDate(now),
  });

  const updated = db.prepare('SELECT id, platform, account, status, release_id, platform_meta, updated_at FROM posts WHERE id = ?').get(post.id);
  return {
    ok: true,
    reconciled: true,
    post_id: updated.id,
    previous_release_id: post.release_id || null,
    release_id: updated.release_id,
    release_url: cleanUrl,
    status: updated.status,
    updated_at: updated.updated_at,
  };
}

// ============================================================================
// 9. Cached Native @Mentions Lookup (PZ-049)
// ============================================================================

async function searchChannelMentions(db, {
  workspaceId,
  connectionId,
  query,
  forceRefresh = false,
  cacheTtlSeconds = DEFAULT_MENTIONS_TTL_SEC,
  encryptionKey,
  fetchImpl = globalThis.fetch,
  adapters,
  now,
} = {}) {
  const conn = db.prepare(
    'SELECT * FROM social_connections WHERE id = ? AND workspace_id = ?'
  ).get(connectionId, workspaceId);
  if (!conn) {
    throw makeError('Channel connection not found in this workspace.', { status: 404, code: 'CONNECTION_NOT_FOUND' });
  }

  const rawQuery = typeof query === 'string' ? query.trim() : '';
  const queryNorm = rawQuery.replace(/^@+/, '').normalize('NFC').toLowerCase();
  if (!queryNorm || queryNorm.length > 80 || CONTROL_CHARS_RE.test(queryNorm)) {
    throw makeError('query must be 1-80 valid characters.', { status: 400, code: 'INVALID_QUERY' });
  }

  const nowDt = nowDate(now);
  const nowIso = toIsoUtc(nowDt);

  if (!forceRefresh) {
    const cachedRows = db.prepare(
      `SELECT mention_id, handle, display_name, avatar_url, meta_json, expires_at
       FROM mentions_cache
       WHERE connection_id = ? AND workspace_id = ? AND query_norm = ? AND expires_at > ?
       ORDER BY handle ASC LIMIT 25`
    ).all(conn.id, workspaceId, queryNorm, nowIso);
    if (cachedRows.length > 0) {
      return {
        ok: true,
        cached: true,
        connection_id: conn.id,
        provider: conn.provider,
        query: rawQuery,
        mentions: cachedRows.map((r) => ({
          id: r.mention_id,
          handle: r.handle,
          display_name: r.display_name,
          avatar_url: r.avatar_url || null,
          meta: parseJsonSafe(r.meta_json, {}),
        })),
      };
    }
  }

  const spec = getProviderSpec(conn.provider, { adapters });
  const accessToken = conn.access_token_enc && encryptionKey
    ? decryptToken(conn.access_token_enc, encryptionKey)
    : null;
  const secrets = accessToken ? [accessToken] : [];

  if (!spec || !spec.adapter || typeof spec.adapter.searchMentions !== 'function') {
    return {
      ok: true,
      cached: false,
      supported: false,
      connection_id: conn.id,
      provider: conn.provider,
      query: rawQuery,
      mentions: [],
      note: `Live @mentions lookup is not enabled for ${conn.provider}.`,
    };
  }

  let fetched;
  try {
    fetched = await spec.adapter.searchMentions(
      { accessToken, connection: sanitizeConnectionRow(conn), fetchImpl },
      queryNorm
    );
  } catch (err) {
    throw makeError(
      `Failed to fetch @mentions from ${conn.provider}: ${redactSecrets(err && err.message, secrets)}`,
      { status: 502, code: 'MENTIONS_FETCH_FAILED' }
    );
  }

  const items = Array.isArray(fetched) ? fetched : [];
  const expIso = toIsoUtc(new Date(nowDt.getTime() + Math.max(60, Number(cacheTtlSeconds) || DEFAULT_MENTIONS_TTL_SEC) * 1000));
  const normalizedMentions = [];

  const upsertStmt = db.prepare(
    `INSERT INTO mentions_cache (
       workspace_id, connection_id, provider, query_norm,
       mention_id, handle, display_name, avatar_url, meta_json,
       expires_at, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(connection_id, mention_id) DO UPDATE SET
       query_norm = excluded.query_norm,
       handle = excluded.handle,
       display_name = excluded.display_name,
       avatar_url = excluded.avatar_url,
       meta_json = excluded.meta_json,
       expires_at = excluded.expires_at,
       updated_at = excluded.updated_at`
  );

  for (const item of items.slice(0, 25)) {
    const mentionId = String(item.id || item.mention_id || item.handle || '').trim();
    const handle = String(item.handle || item.username || mentionId).trim();
    if (!mentionId || !handle || CONTROL_CHARS_RE.test(mentionId) || CONTROL_CHARS_RE.test(handle)) continue;
    const displayName = String(item.display_name || item.name || handle).trim().slice(0, 120);
    const avatarUrl = typeof item.avatar_url === 'string' && item.avatar_url.startsWith('https://') ? item.avatar_url.slice(0, 512) : '';
    const meta = item.meta && typeof item.meta === 'object' ? item.meta : {};

    upsertStmt.run(
      workspaceId,
      conn.id,
      conn.provider,
      queryNorm,
      mentionId.slice(0, 128),
      handle.slice(0, 120),
      displayName,
      avatarUrl,
      JSON.stringify(meta),
      expIso,
      nowIso,
      nowIso
    );
    normalizedMentions.push({
      id: mentionId.slice(0, 128),
      handle: handle.slice(0, 120),
      display_name: displayName,
      avatar_url: avatarUrl || null,
      meta,
    });
  }

  return {
    ok: true,
    cached: false,
    supported: true,
    connection_id: conn.id,
    provider: conn.provider,
    query: rawQuery,
    mentions: normalizedMentions,
  };
}

module.exports = {
  OAUTH_VAULT_MIGRATION_SQL,
  OAUTH_PROVIDERS,
  PROVIDER_ALIASES,
  DEFAULT_SCOPE_FEATURES,
  DEFAULT_PROVIDER_MIGRATIONS,
  STATE_TTL_MS,
  CLIENT_CONNECT_MAX_TTL_SEC,
  normalizeOAuthProvider,
  getProviderSpec,
  redactSecrets,
  isSafeRedirectUri,
  parseScopeList,
  computePkceS256,
  generatePkcePair,
  verifyPkceS256,
  resolveServerEnvCredentials,
  resolveOAuthCredentials,
  listWorkspaceOAuthApps,
  upsertWorkspaceOAuthApp,
  deleteWorkspaceOAuthApp,
  startOAuthFlow,
  consumeOAuthState,
  completeOAuthCallback,
  consumePendingPageSelection,
  previewFacebookPageSelection,
  previewLinkedInstagramSelection,
  previewAccountSelection,
  saveLinkedInstagramSelection,
  saveProviderPages,
  createClientConnectLink,
  inspectClientConnectLink,
  redeemClientConnectLink,
  revokeClientConnectLink,
  renewClientConnectLink,
  listClientConnectLinks,
  readClientSelection,
  saveClientSelection,
  finishClientConnectLink,
  releaseClientConnectLink,
  openLinkStarts,
  computeMissingScopes,
  checkConnectionScopes,
  migrateProviderInPlace,
  refreshOAuthConnection,
  fetchMissingReleasesForPost,
  reconcilePostReleaseId,
  searchChannelMentions,
  sanitizeConnectionRow,
  sanitizeByokAppRow,
};
