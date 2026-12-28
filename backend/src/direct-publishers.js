'use strict';

// OmniSocial Tier-1 Zero-Audit ($0/mo) Direct Publishing Adapters
// Pure Node built-ins only (zero external npm dependencies; injectable fetchImpl).
// Covers:
//   - Tier 1 Direct ($0, zero app-review wall): Bluesky (ATProto), Mastodon,
//     Telegram Channel (Bot API), Discord (Incoming Webhook), WordPress (REST v2),
//     Dev.to (Forem v1), Hashnode (GraphQL), Listmonk (REST), Slack (Incoming Webhook),
//     Lemmy (API v3).
//   - Honest Tier 4 Boundaries: Facebook Group (Graph API v19+ removed),
//     X / Twitter (free tier retired -> pay-per-use credits),
//     Skool (no official publishing API; cookie-scraping refused),
//     Medium (new self-serve Integration Tokens discontinued).

const crypto = require('node:crypto');
const dns = require('node:dns');
const net = require('node:net');
const {
  NOSTR_MAX_CHARS,
  validateNostrConfig,
  publishNostr,
} = require('./channels/adapters/nostr');

const MAX_RESPONSE_BYTES = 1024 * 1024; // 1 MiB cap on upstream responses
const DEFAULT_TIMEOUT_MS = 15000;
const MIN_TIMEOUT_MS = 100;
const MAX_TIMEOUT_MS = 60000;

const DEFAULT_BLUESKY_SERVICE = 'https://bsky.social';
const BLUESKY_MAX_GRAPHEMES = 300;
const BLUESKY_MAX_UTF8_BYTES = 3000;
const MASTODON_DEFAULT_MAX_CHARS = 500;
const MASTODON_MAX_CONFIG_CHARS = 100000;
const MASTODON_VISIBILITIES = new Set(['public', 'unlisted', 'private', 'direct']);
const TELEGRAM_API_ORIGIN = 'https://api.telegram.org';
const TELEGRAM_MAX_TEXT_CHARS = 4096;
const TELEGRAM_MAX_CAPTION_CHARS = 1024;
const DISCORD_ALLOWED_ORIGINS = new Set(['https://discord.com', 'https://discordapp.com']);
const DISCORD_MAX_CHARS = 2000;
const WORDPRESS_ALLOWED_STATUSES = new Set(['draft', 'publish']);
const WORDPRESS_MAX_TITLE_CHARS = 500;
const WORDPRESS_MAX_CONTENT_CHARS = 500000;
const DEVTO_API_URL = 'https://dev.to/api/articles';
const DEVTO_MAX_TITLE_CHARS = 256;
const DEVTO_MAX_BODY_CHARS = 500000;
const DEVTO_MAX_TAGS = 4;
const HASHNODE_API_URL = 'https://gql.hashnode.com/';
const HASHNODE_MAX_TITLE_CHARS = 500;
const HASHNODE_MAX_CONTENT_CHARS = 500000;
const HASHNODE_MAX_TAGS = 5;
const LISTMONK_TYPES = new Set(['regular', 'optin']);
const LISTMONK_CONTENT_TYPES = new Set(['richtext', 'html', 'markdown', 'plain']);
const LISTMONK_MAX_SUBJECT_CHARS = 256;
const LISTMONK_MAX_BODY_CHARS = 500000;
const SLACK_ALLOWED_ORIGIN = 'https://hooks.slack.com';
const SLACK_MAX_CHARS = 40000;
const SLACK_MAX_MEDIA_TEXT_CHARS = 3000;
const LEMMY_MAX_NAME_CHARS = 200;
const LEMMY_MAX_BODY_CHARS = 50000;

const BLOCKED_HOST_SUFFIXES = [
  '.localhost',
  '.local',
  '.internal',
  '.localdomain',
  '.home.arpa',
  '.lan',
  '.intranet',
  '.corp',
];

const BLOCKED_EXACT_HOSTS = new Set([
  'localhost',
  'localhost.',
  'metadata.google.internal',
  'metadata.goog',
  'metadata',
  'instance-data',
]);

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F-\u009F]/;
const VISIBLE_CHAR_RE = /[^\s\p{M}\u00AD\u180E\u200B-\u200F\u202A-\u202E\u2060\u2066-\u206F\u2800\u3164\uFE0E\uFE0F\uFEFF\uFFA0\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u;

const graphemeSegmenter = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('en', { granularity: 'grapheme' })
  : null;

function countGraphemes(text) {
  const s = String(text ?? '');
  if (!s) return 0;
  if (!graphemeSegmenter) return [...s].length;
  let count = 0;
  for (const _part of graphemeSegmenter.segment(s)) count += 1;
  return count;
}

function sliceGraphemes(text, max) {
  const s = String(text ?? '');
  if (max <= 0 || !s) return '';
  if (!graphemeSegmenter) return [...s].slice(0, max).join('');
  let out = '';
  let count = 0;
  for (const part of graphemeSegmenter.segment(s)) {
    if (count >= max) break;
    out += part.segment;
    count += 1;
  }
  return out;
}

function hasVisibleText(text) {
  return VISIBLE_CHAR_RE.test(String(text ?? ''));
}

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

function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  Object.freeze(obj);
  for (const value of Object.values(obj)) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }
  return obj;
}

const DIRECT_PUBLISH_CAPABILITIES = deepFreeze({
  bluesky: {
    platform: 'bluesky',
    label: 'Bluesky',
    tier: 'tier1_zero_audit',
    mode: 'direct',
    supported: true,
    cost: '$0/mo',
    requiresAppReview: false,
    protocol: 'ATProto (com.atproto.server.createSession + com.atproto.repo.createRecord)',
    maxGraphemes: BLUESKY_MAX_GRAPHEMES,
    maxUtf8Bytes: BLUESKY_MAX_UTF8_BYTES,
    supportsMediaUrl: false,
    requiredConfig: ['identifier', 'appPassword'],
    optionalConfig: ['serviceUrl'],
    reason: 'Official zero-audit ATProto API ($0/mo; 5,000 pts/hr & 35,000 pts/day per DID).',
  },
  mastodon: {
    platform: 'mastodon',
    label: 'Mastodon',
    tier: 'tier1_zero_audit',
    mode: 'direct',
    supported: true,
    cost: '$0/mo',
    requiresAppReview: false,
    protocol: 'Mastodon REST API v1 (POST /api/v1/statuses)',
    defaultMaxChars: MASTODON_DEFAULT_MAX_CHARS,
    supportsMediaUrl: false,
    requiredConfig: ['instanceUrl', 'accessToken'],
    optionalConfig: ['visibility', 'maxChars'],
    reason: 'Official open-federation Mastodon REST API ($0/mo; zero app-review bottleneck).',
  },
  telegram: {
    platform: 'telegram',
    label: 'Telegram Channel',
    tier: 'tier1_zero_audit',
    mode: 'direct',
    supported: true,
    cost: '$0/mo',
    requiresAppReview: false,
    protocol: 'Telegram Bot API (sendMessage / sendPhoto)',
    maxTextChars: TELEGRAM_MAX_TEXT_CHARS,
    maxCaptionChars: TELEGRAM_MAX_CAPTION_CHARS,
    supportsMediaUrl: true,
    requiredConfig: ['botToken', 'chatId'],
    optionalConfig: ['disableWebPagePreview'],
    reason: 'Official Telegram Bot API ($0/mo via BotFather token; bot must be channel admin).',
  },
  discord: {
    platform: 'discord',
    label: 'Discord',
    tier: 'tier1_zero_audit',
    mode: 'direct',
    supported: true,
    cost: '$0/mo',
    requiresAppReview: false,
    protocol: 'Discord Incoming Webhook (POST ?wait=true)',
    maxChars: DISCORD_MAX_CHARS,
    supportsMediaUrl: true,
    requiredConfig: ['webhookUrl'],
    optionalConfig: ['username', 'avatarUrl'],
    reason: 'Official Discord Incoming Webhook API ($0/mo; zero OAuth review required).',
  },
  wordpress: {
    platform: 'wordpress',
    label: 'WordPress',
    tier: 'tier1_zero_audit',
    mode: 'direct',
    supported: true,
    cost: '$0/mo',
    requiresAppReview: false,
    protocol: 'WordPress REST API v2 (POST /wp-json/wp/v2/posts + Application Passwords)',
    defaultStatus: 'draft',
    allowedStatuses: ['draft', 'publish'],
    supportsMediaUrl: false,
    requiredConfig: ['siteUrl', 'username', 'appPassword'],
    optionalConfig: ['status'],
    reason: 'Official WordPress REST API v2 with native Application Passwords ($0/mo; zero app-review wall).',
  },
  devto: {
    platform: 'devto',
    label: 'Dev.to',
    tier: 'tier1_zero_audit',
    mode: 'direct',
    supported: true,
    cost: '$0/mo',
    requiresAppReview: false,
    protocol: 'Forem / Dev.to REST API v1 (POST https://dev.to/api/articles)',
    maxTags: DEVTO_MAX_TAGS,
    supportsMediaUrl: true,
    requiredConfig: ['apiKey'],
    optionalConfig: ['published'],
    reason: 'Official Forem / Dev.to REST API v1 with free user api-key ($0/mo; zero app review).',
  },
  hashnode: {
    platform: 'hashnode',
    label: 'Hashnode',
    tier: 'tier1_zero_audit',
    mode: 'direct',
    supported: true,
    cost: 'Hashnode Pro required',
    requiresAppReview: false,
    protocol: 'Hashnode GraphQL API (POST https://gql.hashnode.com/ publishPost)',
    maxTags: HASHNODE_MAX_TAGS,
    supportsMediaUrl: true,
    requiredConfig: ['accessToken', 'publicationId'],
    optionalConfig: [],
    reason: 'GraphQL API requires Hashnode Pro on the destination publication and a personal access token. Manual publishing remains separate.',
  },
  listmonk: {
    platform: 'listmonk',
    label: 'Listmonk',
    tier: 'tier1_zero_audit',
    mode: 'direct',
    supported: true,
    cost: '$0/mo',
    requiresAppReview: false,
    protocol: 'Listmonk Self-Hosted REST API (POST /api/campaigns; creates campaign draft)',
    defaultContentType: 'markdown',
    supportsMediaUrl: false,
    requiredConfig: ['instanceUrl', 'username', 'password'],
    optionalConfig: ['listIds', 'contentType', 'type', 'fromEmail', 'templateId'],
    reason: 'Open-source self-hosted Listmonk REST API ($0/mo; creates campaign drafts safely without auto-blasting subscribers).',
  },
  slack: {
    platform: 'slack',
    label: 'Slack',
    tier: 'tier1_zero_audit',
    mode: 'direct',
    supported: true,
    cost: '$0/mo',
    requiresAppReview: false,
    protocol: 'Slack Incoming Webhook (POST https://hooks.slack.com/services/...)',
    maxChars: SLACK_MAX_CHARS,
    maxMediaTextChars: SLACK_MAX_MEDIA_TEXT_CHARS,
    supportsMediaUrl: true,
    requiredConfig: ['webhookUrl'],
    optionalConfig: ['unfurlLinks'],
    reason: 'Official Slack Incoming Webhooks are free on all plans ($0/mo; zero OAuth app review).',
  },
  lemmy: {
    platform: 'lemmy',
    label: 'Lemmy',
    tier: 'tier1_zero_audit',
    mode: 'direct',
    supported: true,
    cost: '$0/mo',
    requiresAppReview: false,
    protocol: 'Lemmy Federated API v3 (POST /api/v3/post with Bearer JWT)',
    maxNameChars: LEMMY_MAX_NAME_CHARS,
    maxBodyChars: LEMMY_MAX_BODY_CHARS,
    supportsMediaUrl: true,
    requiredConfig: ['instanceUrl', 'jwt'],
    optionalConfig: ['communityId', 'nsfw', 'languageId'],
    reason: 'Official federated Lemmy API v3 ($0/mo; zero app-review bottleneck).',
  },
  nostr: {
    platform: 'nostr',
    label: 'Nostr',
    tier: 'tier1_zero_audit',
    mode: 'direct',
    supported: true,
    cost: '$0/mo',
    requiresAppReview: false,
    protocol: 'Nostr NIP-01 (BIP-340 Schnorr signed kind-1 notes over wss:// relays)',
    maxChars: NOSTR_MAX_CHARS,
    supportsMediaUrl: true,
    requiredConfig: ['nsec'],
    optionalConfig: ['relays'],
    reason: 'Decentralized open Nostr NIP-01 protocol signed locally with BIP-340 Schnorr ($0/mo; zero app-review wall).',
  },
  facebook_group: {
    platform: 'facebook_group',
    label: 'Facebook Group',
    tier: 'tier4_deprecated',
    mode: 'manual_only',
    supported: false,
    cost: 'N/A (API removed)',
    requiresAppReview: false,
    protocol: 'None (Meta Graph API v19.0+ removed publish_to_groups)',
    requiredConfig: [],
    optionalConfig: [],
    reason: 'Facebook Groups Publishing API (publish_to_groups) was permanently removed in Meta Graph API v19.0+. Publish manually via copy-paste.',
  },
  x: {
    platform: 'x',
    label: 'X (Twitter)',
    tier: 'tier4_cost_gated',
    mode: 'manual_or_byo',
    supported: false,
    cost: 'Pay-per-use credits ($0.015/post; $0.200/post with URL)',
    requiresAppReview: false,
    protocol: 'X API v2 (cost-gated pay-per-use credits; no ongoing $0 tier)',
    requiredConfig: [],
    optionalConfig: [],
    reason: 'X retired its ongoing free publishing tier in favor of pay-per-use API credits ($0.015-$0.200/post). Use manual copy-paste or an explicit user-supplied BYO X key.',
  },
  skool: {
    platform: 'skool',
    label: 'Skool',
    tier: 'tier4_no_official_api',
    mode: 'manual_only',
    supported: false,
    cost: 'N/A (no official API)',
    requiresAppReview: false,
    protocol: 'None (no official public publishing API; session-cookie extraction refused)',
    requiredConfig: [],
    optionalConfig: [],
    reason: 'Skool does not provide an official public publishing API, and OmniSocial refuses browser session-cookie scraping for account safety. Publish manually via copy-paste.',
  },
  medium: {
    platform: 'medium',
    label: 'Medium',
    tier: 'tier4_deprecated',
    mode: 'manual_only',
    supported: false,
    cost: 'N/A (new integration tokens discontinued)',
    requiresAppReview: false,
    protocol: 'Medium API (new self-serve Integration Tokens discontinued)',
    requiredConfig: [],
    optionalConfig: [],
    reason: 'Medium discontinued self-serve Integration Token generation for new accounts. Publish manually via copy-paste or Markdown import.',
  },
});

const SUPPORTED_DIRECT_PLATFORMS = Object.freeze([
  'bluesky',
  'mastodon',
  'telegram',
  'discord',
  'wordpress',
  'devto',
  'hashnode',
  'listmonk',
  'slack',
  'lemmy',
  'nostr',
]);

const PLATFORM_ALIASES = Object.freeze({
  bluesky: 'bluesky',
  bsky: 'bluesky',
  'bsky.app': 'bluesky',
  atproto: 'bluesky',
  mastodon: 'mastodon',
  fediverse: 'mastodon',
  telegram: 'telegram',
  'telegram channel': 'telegram',
  telegram_channel: 'telegram',
  'telegram-channel': 'telegram',
  't.me': 'telegram',
  discord: 'discord',
  'discord webhook': 'discord',
  discord_webhook: 'discord',
  wordpress: 'wordpress',
  'wordpress.org': 'wordpress',
  'wordpress.com': 'wordpress',
  wp: 'wordpress',
  'wp blog': 'wordpress',
  wp_blog: 'wordpress',
  devto: 'devto',
  'dev.to': 'devto',
  'dev to': 'devto',
  dev_to: 'devto',
  'dev-to': 'devto',
  forem: 'devto',
  hashnode: 'hashnode',
  'hashnode.com': 'hashnode',
  'hashnode blog': 'hashnode',
  hashnode_blog: 'hashnode',
  listmonk: 'listmonk',
  'listmonk newsletter': 'listmonk',
  listmonk_newsletter: 'listmonk',
  slack: 'slack',
  'slack webhook': 'slack',
  slack_webhook: 'slack',
  'slack incoming webhook': 'slack',
  slack_incoming_webhook: 'slack',
  lemmy: 'lemmy',
  'lemmy.ml': 'lemmy',
  'lemmy.world': 'lemmy',
  'lemmy community': 'lemmy',
  lemmy_community: 'lemmy',
  nostr: 'nostr',
  'nostr.com': 'nostr',
  damus: 'nostr',
  primal: 'nostr',
  'facebook group': 'facebook_group',
  facebook_group: 'facebook_group',
  'facebook-group': 'facebook_group',
  'fb group': 'facebook_group',
  fb_group: 'facebook_group',
  'fb-group': 'facebook_group',
  x: 'x',
  twitter: 'x',
  'x (twitter)': 'x',
  'x twitter': 'x',
  'x.com': 'x',
  skool: 'skool',
  'skool.com': 'skool',
  'skool community': 'skool',
  skool_community: 'skool',
  medium: 'medium',
  'medium.com': 'medium',
  'medium blog': 'medium',
  medium_blog: 'medium',
});

function normalizeDirectPlatform(platform) {
  if (typeof platform !== 'string') return '';
  const cleaned = platform.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  if (Object.hasOwn(PLATFORM_ALIASES, cleaned)) return PLATFORM_ALIASES[cleaned];
  const snake = cleaned.replace(/[()]/g, ' ').replace(/[\s-]+/g, '_').replace(/^_+|_+$/g, '');
  if (Object.hasOwn(PLATFORM_ALIASES, snake)) return PLATFORM_ALIASES[snake];
  return snake;
}

function isIpv4Literal(hostname) {
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);
}

function isIpv6Literal(hostname) {
  return hostname.startsWith('[') || hostname.includes(':');
}

function isPrivateOrSpecialIpv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127) return true; // 0.0.0.0/8, 10.0.0.0/8, 127.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (Link-local / Cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // 192.0.0.0/24, 192.0.2.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24
  if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24
  if (a >= 224) return true; // Multicast & reserved (224.0.0.0/4, 240.0.0.0/4)
  return false;
}

function parseIpv6ToHextets(rawIp) {
  const ip = rawIp.toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
  let work = ip;
  const lastColon = work.lastIndexOf(':');
  if (lastColon >= 0 && work.slice(lastColon + 1).includes('.')) {
    const v4 = work.slice(lastColon + 1);
    if (!net.isIPv4(v4)) return null;
    const oct = v4.split('.').map(Number);
    const hi = ((oct[0] << 8) | oct[1]).toString(16);
    const lo = ((oct[2] << 8) | oct[3]).toString(16);
    work = `${work.slice(0, lastColon)}:${hi}:${lo}`;
  }
  const halves = work.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - (left.length + right.length);
  if ((halves.length === 1 && missing !== 0) || missing < 0) return null;
  const full = [...left, ...Array(missing).fill('0'), ...right];
  if (full.length !== 8) return null;
  const nums = full.map((h) => (/^[0-9a-f]{1,4}$/.test(h) ? parseInt(h, 16) : NaN));
  return nums.some((n) => !Number.isInteger(n)) ? null : nums;
}

function isPrivateOrSpecialIp(rawIp) {
  const ip = String(rawIp || '').trim().replace(/^\[|\]$/g, '').split('%')[0];
  const ver = net.isIP(ip);
  if (ver === 4) return isPrivateOrSpecialIpv4(ip);
  if (ver !== 6) return true;
  const h = parseIpv6ToHextets(ip);
  if (!h) return true;
  const isAllZero = h.every((x) => x === 0);
  const isLoopback = h.slice(0, 7).every((x) => x === 0) && h[7] === 1;
  if (isAllZero || isLoopback) return true;
  // IPv4-mapped (::ffff:0:0/96), IPv4-compatible (::/96), NAT64 (64:ff9b::/96)
  const isV4Mapped = h.slice(0, 5).every((x) => x === 0) && h[5] === 0xffff;
  const isV4Compat = h.slice(0, 6).every((x) => x === 0);
  const isNat64 = h[0] === 0x0064 && h[1] === 0xff9b && h.slice(2, 6).every((x) => x === 0);
  if (isV4Mapped || isV4Compat || isNat64) {
    const v4 = `${(h[6] >> 8) & 0xff}.${h[6] & 0xff}.${(h[7] >> 8) & 0xff}.${h[7] & 0xff}`;
    return isPrivateOrSpecialIpv4(v4);
  }
  // Tunnel ranges carry an IPv4 address inside, which can be a private one.
  if (h[0] === 0x2002 || (h[0] === 0x2001 && h[1] === 0) || (h[0] === 0x0064 && h[1] === 0xff9b && h[2] === 1)) return true;
  if ((h[0] & 0xfe00) === 0xfc00) return true; // fc00::/7 Unique local
  if ((h[0] & 0xffc0) === 0xfe80) return true; // fe80::/10 Link-local
  if ((h[0] & 0xffc0) === 0xfec0) return true; // fec0::/10 Deprecated site-local
  if ((h[0] & 0xff00) === 0xff00) return true; // ff00::/8 Multicast
  if (h[0] === 0x2001 && h[1] === 0x0db8) return true; // 2001:db8::/32 Documentation
  return false;
}

async function verifyPublicDnsHost(rawUrl, lookupImpl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, error: 'Target URL is invalid.' };
  }
  const hostname = parsed.hostname;
  if (isBlockedHostname(hostname)) {
    return { ok: false, error: `Blocked non-public host "${hostname}".` };
  }
  if (typeof lookupImpl !== 'function') return { ok: true };
  let records;
  try {
    records = await lookupImpl(hostname, { all: true });
  } catch {
    return { ok: false, error: `Could not resolve public DNS for "${hostname}".` };
  }
  const list = Array.isArray(records) ? records : (records ? [records] : []);
  if (!list.length) {
    return { ok: false, error: `No DNS records resolved for "${hostname}".` };
  }
  for (const entry of list) {
    const addr = typeof entry === 'string' ? entry : entry && entry.address;
    if (!addr || isPrivateOrSpecialIp(addr)) {
      return { ok: false, error: `Target host "${hostname}" resolved to a private or reserved IP address.` };
    }
  }
  return { ok: true };
}

function isBlockedHostname(hostname) {
  const lower = String(hostname || '').toLowerCase();
  if (!lower || lower.endsWith('.')) return true;
  if (BLOCKED_EXACT_HOSTS.has(lower)) return true;
  if (isIpv4Literal(lower) || isIpv6Literal(lower)) return true;
  if (BLOCKED_HOST_SUFFIXES.some((suffix) => lower.endsWith(suffix))) return true;
  // Require a multi-label public DNS hostname with valid labels and TLD.
  const labels = lower.split('.');
  if (labels.length < 2) return true;
  for (const label of labels) {
    if (!label || label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)) {
      return true;
    }
  }
  const tld = labels[labels.length - 1];
  if (!(/^[a-z]{2,63}$/.test(tld) || /^xn--[a-z0-9-]{2,59}$/.test(tld))) {
    return true;
  }
  return false;
}

function validatePublicHttpsUrl(rawUrl, { label = 'URL', requireRootPath = false, maxLength = 2048 } = {}) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: `${label} is required.` };
  }
  const value = rawUrl.trim();
  if (value.length > maxLength) {
    return { ok: false, error: `${label} exceeds ${maxLength} characters.` };
  }
  if (CONTROL_CHARS_RE.test(value) || value.includes('\\') || /\s/.test(value)) {
    return { ok: false, error: `${label} contains disallowed whitespace, backslashes, or control characters.` };
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, error: `${label} is not a valid URL.` };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: `${label} must use https://.` };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: `${label} must not embed credentials.` };
  }
  if (parsed.port) {
    return { ok: false, error: `${label} must use the standard HTTPS port (443).` };
  }
  if (isBlockedHostname(parsed.hostname)) {
    return { ok: false, error: `${label} host "${parsed.hostname}" is not an allowed public HTTPS hostname.` };
  }
  if (requireRootPath) {
    if (parsed.search || parsed.hash) {
      return { ok: false, error: `${label} must not include query parameters or fragments.` };
    }
    if (parsed.pathname !== '/') {
      return { ok: false, error: `${label} must be a root origin URL without a path.` };
    }
    return { ok: true, origin: parsed.origin, url: parsed.origin };
  }
  return { ok: true, origin: parsed.origin, url: parsed.href };
}

function validateDiscordWebhookUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: 'Discord webhookUrl is required.' };
  }
  const value = rawUrl.trim();
  if (value.length > 512) {
    return { ok: false, error: 'Discord webhookUrl is too long.' };
  }
  if (CONTROL_CHARS_RE.test(value) || value.includes('\\') || /\s/.test(value)) {
    return { ok: false, error: 'Discord webhookUrl contains disallowed characters.' };
  }
  if (/(?:\.\.|%2e|%2f|%5c)/i.test(value)) {
    return { ok: false, error: 'Discord webhookUrl must not contain path traversal or encoded slashes.' };
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, error: 'Discord webhookUrl is not a valid URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Discord webhookUrl must use https://.' };
  }
  if (parsed.username || parsed.password || parsed.port || parsed.hash) {
    return { ok: false, error: 'Discord webhookUrl must not include credentials, custom ports, or fragments.' };
  }
  if (!DISCORD_ALLOWED_ORIGINS.has(parsed.origin)) {
    return {
      ok: false,
      error: 'Discord webhookUrl must start with https://discord.com/api/webhooks/ or https://discordapp.com/api/webhooks/.',
    };
  }
  const match = /^\/api\/webhooks\/(\d{5,30})\/([A-Za-z0-9_-]{8,160})$/.exec(parsed.pathname);
  if (!match) {
    return {
      ok: false,
      error: 'Discord webhookUrl must match https://discord.com/api/webhooks/{id}/{token} or https://discordapp.com/api/webhooks/{id}/{token}.',
    };
  }
  const [, webhookId, webhookToken] = match;
  let threadId = '';
  for (const [k, v] of parsed.searchParams.entries()) {
    if (k === 'wait') {
      if (v !== 'true' && v !== 'false') {
        return { ok: false, error: 'Discord webhookUrl wait parameter must be true or false.' };
      }
      continue;
    }
    if (k === 'thread_id') {
      if (!/^\d{5,30}$/.test(v)) {
        return { ok: false, error: 'Discord webhookUrl thread_id must be a numeric snowflake.' };
      }
      threadId = v;
      continue;
    }
    return { ok: false, error: `Discord webhookUrl contains unsupported query parameter "${k}".` };
  }
  const canonical = new URL(`${parsed.origin}/api/webhooks/${webhookId}/${webhookToken}`);
  canonical.searchParams.set('wait', 'true');
  if (threadId) canonical.searchParams.set('thread_id', threadId);
  return {
    ok: true,
    webhookId,
    webhookToken,
    origin: parsed.origin,
    url: canonical.href,
  };
}

function validateSlackWebhookUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: 'Slack webhookUrl is required.' };
  }
  const value = rawUrl.trim();
  if (value.length > 512) {
    return { ok: false, error: 'Slack webhookUrl is too long.' };
  }
  if (CONTROL_CHARS_RE.test(value) || value.includes('\\') || /\s/.test(value)) {
    return { ok: false, error: 'Slack webhookUrl contains disallowed characters.' };
  }
  if (/(?:\.\.|%2e|%2f|%5c)/i.test(value)) {
    return { ok: false, error: 'Slack webhookUrl must not contain path traversal or encoded slashes.' };
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, error: 'Slack webhookUrl is not a valid URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Slack webhookUrl must use https://.' };
  }
  if (parsed.username || parsed.password || parsed.port || parsed.search || parsed.hash) {
    return { ok: false, error: 'Slack webhookUrl must not include credentials, custom ports, query parameters, or fragments.' };
  }
  if (parsed.origin !== SLACK_ALLOWED_ORIGIN) {
    return {
      ok: false,
      error: 'Slack webhookUrl must start with https://hooks.slack.com/services/.',
    };
  }
  const match = /^\/services\/([A-Za-z0-9]{6,24})\/([A-Za-z0-9]{6,24})\/([A-Za-z0-9_-]{16,64})$/.exec(parsed.pathname);
  if (!match) {
    return {
      ok: false,
      error: 'Slack webhookUrl must match https://hooks.slack.com/services/{workspace}/{channel}/{token}.',
    };
  }
  const [, workspaceId, channelId, webhookToken] = match;
  return {
    ok: true,
    workspaceId,
    channelId,
    webhookToken,
    origin: parsed.origin,
    url: `${parsed.origin}/services/${workspaceId}/${channelId}/${webhookToken}`,
  };
}

function parsePositiveInt(value) {
  const n = typeof value === 'number'
    ? value
    : (typeof value === 'string' && /^\d+$/.test(value.trim()) ? Number(value.trim()) : NaN);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function parsePositiveIntArray(value, { maxItems = 50 } = {}) {
  if (!Array.isArray(value) || value.length === 0 || value.length > maxItems) return null;
  const out = [];
  const seen = new Set();
  for (const item of value) {
    const n = parsePositiveInt(item);
    if (n === null) return null;
    if (!seen.has(n)) {
      seen.add(n);
      out.push(n);
    }
  }
  return out.length ? out : null;
}

function buildBasicAuth(username, secret) {
  const encoded = Buffer.from(`${username}:${secret}`, 'utf8').toString('base64');
  return {
    header: `Basic ${encoded}`,
    encoded,
  };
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

function firstVisibleString(...candidates) {
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && hasVisibleText(candidate)) {
      return candidate;
    }
  }
  return '';
}

function validateDirectPublishConfig(platform, config) {
  const slug = normalizeDirectPlatform(platform);
  const capability = Object.hasOwn(DIRECT_PUBLISH_CAPABILITIES, slug)
    ? DIRECT_PUBLISH_CAPABILITIES[slug]
    : null;

  if (!capability) {
    const label = typeof platform === 'string' && platform.trim() ? platform.trim() : '(empty)';
    const msg = `Direct zero-audit publishing is not supported for "${label}". Publish manually or via an approved provider.`;
    return {
      ok: false,
      platform: slug,
      mode: 'unsupported',
      code: 'unsupported_platform',
      capability: null,
      error: msg,
      errors: [msg],
    };
  }

  if (!capability.supported) {
    return {
      ok: false,
      platform: slug,
      mode: capability.mode,
      code: capability.mode,
      capability,
      error: capability.reason,
      errors: [capability.reason],
    };
  }

  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    const msg = `Configuration object is required for ${capability.label}.`;
    return {
      ok: false,
      platform: slug,
      mode: 'direct',
      code: 'invalid_config',
      capability,
      error: msg,
      errors: [msg],
    };
  }

  const errors = [];

  if (slug === 'bluesky') {
    const rawIdentifier = typeof config.identifier === 'string' ? config.identifier.trim().replace(/^@+/, '') : '';
    if (!rawIdentifier || rawIdentifier.length > 256 || CONTROL_CHARS_RE.test(rawIdentifier) || /\s/.test(rawIdentifier)) {
      errors.push('Bluesky identifier (handle or DID) is required and must not contain spaces or control characters.');
    }
    const rawPassword = typeof config.appPassword === 'string'
      ? config.appPassword.trim()
      : (typeof config.password === 'string' ? config.password.trim() : '');
    if (!rawPassword || rawPassword.length > 256 || CONTROL_CHARS_RE.test(rawPassword)) {
      errors.push('Bluesky appPassword is required.');
    }
    let serviceOrigin = DEFAULT_BLUESKY_SERVICE;
    if (config.serviceUrl !== undefined && config.serviceUrl !== null && config.serviceUrl !== '') {
      const checked = validatePublicHttpsUrl(config.serviceUrl, {
        label: 'Bluesky serviceUrl',
        requireRootPath: true,
      });
      if (!checked.ok) errors.push(checked.error);
      else serviceOrigin = checked.origin;
    }
    if (errors.length) {
      return { ok: false, platform: slug, mode: 'direct', code: 'invalid_config', capability, error: errors[0], errors };
    }
    return {
      ok: true,
      platform: slug,
      mode: 'direct',
      capability,
      normalized: {
        identifier: rawIdentifier,
        appPassword: rawPassword,
        serviceUrl: serviceOrigin,
      },
      errors: [],
    };
  }

  if (slug === 'mastodon') {
    const checkedUrl = validatePublicHttpsUrl(config.instanceUrl, {
      label: 'Mastodon instanceUrl',
      requireRootPath: true,
    });
    if (!checkedUrl.ok) errors.push(checkedUrl.error);

    const token = typeof config.accessToken === 'string' ? config.accessToken.trim() : '';
    if (!token || token.length > 4096 || CONTROL_CHARS_RE.test(token) || /\s/.test(token)) {
      errors.push('Mastodon accessToken is required and must not contain whitespace or control characters.');
    }

    let visibility = 'public';
    if (config.visibility !== undefined && config.visibility !== null && config.visibility !== '') {
      if (typeof config.visibility !== 'string' || !MASTODON_VISIBILITIES.has(config.visibility.trim().toLowerCase())) {
        errors.push('Mastodon visibility must be one of: public, unlisted, private, direct.');
      } else {
        visibility = config.visibility.trim().toLowerCase();
      }
    }

    let maxChars = MASTODON_DEFAULT_MAX_CHARS;
    if (config.maxChars !== undefined && config.maxChars !== null) {
      if (typeof config.maxChars !== 'number' || !Number.isInteger(config.maxChars) || config.maxChars < 1 || config.maxChars > MASTODON_MAX_CONFIG_CHARS) {
        errors.push(`Mastodon maxChars must be an integer between 1 and ${MASTODON_MAX_CONFIG_CHARS}.`);
      } else {
        maxChars = config.maxChars;
      }
    }

    if (errors.length) {
      return { ok: false, platform: slug, mode: 'direct', code: 'invalid_config', capability, error: errors[0], errors };
    }
    return {
      ok: true,
      platform: slug,
      mode: 'direct',
      capability,
      normalized: {
        instanceUrl: checkedUrl.origin,
        accessToken: token,
        visibility,
        maxChars,
      },
      errors: [],
    };
  }

  if (slug === 'telegram') {
    const token = typeof config.botToken === 'string' ? config.botToken.trim() : '';
    if (!/^\d{5,20}:[A-Za-z0-9_-]{16,128}$/.test(token)) {
      errors.push('Telegram botToken must match the official BotFather format (<bot_id>:<secret>).');
    }

    const rawChat = config.chatId !== undefined ? config.chatId : config.chat_id;
    let chatId = '';
    if (typeof rawChat === 'number') {
      if (Number.isSafeInteger(rawChat) && rawChat !== 0) {
        chatId = String(rawChat);
      }
    } else if (typeof rawChat === 'string') {
      const trimmed = rawChat.trim();
      if (/^@[A-Za-z][A-Za-z0-9_]{3,63}$/.test(trimmed) || /^-?[1-9]\d{0,19}$/.test(trimmed)) {
        chatId = trimmed;
      }
    }
    if (!chatId) {
      errors.push('Telegram chatId must be a valid @channel_username or non-zero numeric channel ID (e.g. -1001234567890).');
    }

    const disableWebPagePreview = Boolean(config.disableWebPagePreview);

    if (errors.length) {
      return { ok: false, platform: slug, mode: 'direct', code: 'invalid_config', capability, error: errors[0], errors };
    }
    return {
      ok: true,
      platform: slug,
      mode: 'direct',
      capability,
      normalized: {
        botToken: token,
        chatId,
        disableWebPagePreview,
      },
      errors: [],
    };
  }

  if (slug === 'discord') {
    const checkedWebhook = validateDiscordWebhookUrl(config.webhookUrl);
    if (!checkedWebhook.ok) errors.push(checkedWebhook.error);

    let username = '';
    if (config.username !== undefined && config.username !== null && config.username !== '') {
      if (typeof config.username !== 'string' || CONTROL_CHARS_RE.test(config.username) || config.username.trim().length > 80) {
        errors.push('Discord username must be a string up to 80 characters without control characters.');
      } else {
        username = config.username.trim();
      }
    }

    let avatarUrl = '';
    if (config.avatarUrl !== undefined && config.avatarUrl !== null && config.avatarUrl !== '') {
      const checkedAvatar = validatePublicHttpsUrl(config.avatarUrl, {
        label: 'Discord avatarUrl',
        requireRootPath: false,
      });
      if (!checkedAvatar.ok) errors.push(checkedAvatar.error);
      else avatarUrl = checkedAvatar.url;
    }

    if (errors.length) {
      return { ok: false, platform: slug, mode: 'direct', code: 'invalid_config', capability, error: errors[0], errors };
    }
    return {
      ok: true,
      platform: slug,
      mode: 'direct',
      capability,
      normalized: {
        webhookUrl: checkedWebhook.url,
        webhookId: checkedWebhook.webhookId,
        webhookToken: checkedWebhook.webhookToken,
        username,
        avatarUrl,
      },
      errors: [],
    };
  }

  if (slug === 'wordpress') {
    const checkedUrl = validatePublicHttpsUrl(config.siteUrl, {
      label: 'WordPress siteUrl',
      requireRootPath: true,
    });
    if (!checkedUrl.ok) errors.push(checkedUrl.error);

    const username = typeof config.username === 'string' ? config.username.trim() : '';
    if (!username || username.length > 256 || CONTROL_CHARS_RE.test(username) || username.includes(':')) {
      errors.push('WordPress username is required and must not contain colons or control characters.');
    }

    const rawPass = typeof config.appPassword === 'string'
      ? config.appPassword.trim()
      : (typeof config.applicationPassword === 'string' ? config.applicationPassword.trim() : '');
    if (!rawPass || rawPass.length > 256 || CONTROL_CHARS_RE.test(rawPass)) {
      errors.push('WordPress appPassword is required.');
    }

    let status = 'draft';
    if (config.status !== undefined && config.status !== null && config.status !== '') {
      if (typeof config.status !== 'string' || !WORDPRESS_ALLOWED_STATUSES.has(config.status.trim().toLowerCase())) {
        errors.push('WordPress status must be "draft" or "publish".');
      } else {
        status = config.status.trim().toLowerCase();
      }
    }

    if (errors.length) {
      return { ok: false, platform: slug, mode: 'direct', code: 'invalid_config', capability, error: errors[0], errors };
    }
    return {
      ok: true,
      platform: slug,
      mode: 'direct',
      capability,
      normalized: {
        siteUrl: checkedUrl.origin,
        username,
        appPassword: rawPass,
        status,
      },
      errors: [],
    };
  }

  if (slug === 'devto') {
    const rawKey = typeof config.apiKey === 'string'
      ? config.apiKey.trim()
      : (typeof config.api_key === 'string' ? config.api_key.trim() : '');
    if (!rawKey || rawKey.length < 6 || rawKey.length > 512 || CONTROL_CHARS_RE.test(rawKey) || /\s/.test(rawKey)) {
      errors.push('Dev.to apiKey is required (6-512 chars) and must not contain whitespace or control characters.');
    }

    let published = false;
    if (config.published !== undefined && config.published !== null) {
      if (typeof config.published !== 'boolean') {
        errors.push('Dev.to published flag must be a boolean.');
      } else {
        published = config.published;
      }
    }

    if (errors.length) {
      return { ok: false, platform: slug, mode: 'direct', code: 'invalid_config', capability, error: errors[0], errors };
    }
    return {
      ok: true,
      platform: slug,
      mode: 'direct',
      capability,
      normalized: {
        apiKey: rawKey,
        published,
      },
      errors: [],
    };
  }

  if (slug === 'hashnode') {
    const rawToken = typeof config.accessToken === 'string'
      ? config.accessToken.trim()
      : (typeof config.personalAccessToken === 'string'
        ? config.personalAccessToken.trim()
        : (typeof config.pat === 'string'
          ? config.pat.trim()
          : (typeof config.token === 'string' ? config.token.trim() : '')));
    if (!rawToken || rawToken.length < 6 || rawToken.length > 4096 || CONTROL_CHARS_RE.test(rawToken) || /\s/.test(rawToken)) {
      errors.push('Hashnode accessToken (Personal Access Token) is required and must not contain whitespace or control characters.');
    }

    const publicationId = typeof config.publicationId === 'string' ? config.publicationId.trim() : '';
    if (!/^[A-Za-z0-9_-]{6,64}$/.test(publicationId)) {
      errors.push('Hashnode publicationId is required and must be a valid alphanumeric ID.');
    }

    if (errors.length) {
      return { ok: false, platform: slug, mode: 'direct', code: 'invalid_config', capability, error: errors[0], errors };
    }
    return {
      ok: true,
      platform: slug,
      mode: 'direct',
      capability,
      normalized: {
        accessToken: rawToken,
        publicationId,
      },
      errors: [],
    };
  }

  if (slug === 'listmonk') {
    const checkedUrl = validatePublicHttpsUrl(config.instanceUrl, {
      label: 'Listmonk instanceUrl',
      requireRootPath: true,
    });
    if (!checkedUrl.ok) errors.push(checkedUrl.error);

    const username = typeof config.username === 'string' ? config.username.trim() : '';
    if (!username || username.length > 256 || CONTROL_CHARS_RE.test(username) || username.includes(':')) {
      errors.push('Listmonk username is required and must not contain colons or control characters.');
    }

    const rawPass = typeof config.password === 'string'
      ? config.password.trim()
      : (typeof config.apiToken === 'string'
        ? config.apiToken.trim()
        : (typeof config.token === 'string' ? config.token.trim() : ''));
    if (!rawPass || rawPass.length > 512 || CONTROL_CHARS_RE.test(rawPass)) {
      errors.push('Listmonk password (or API token) is required.');
    }

    let listIds = null;
    const rawLists = config.listIds !== undefined ? config.listIds : config.lists;
    if (rawLists !== undefined && rawLists !== null) {
      listIds = parsePositiveIntArray(rawLists, { maxItems: 50 });
      if (!listIds) {
        errors.push('Listmonk listIds must be a non-empty array of positive integer list IDs.');
      }
    }

    let type = 'regular';
    if (config.type !== undefined && config.type !== null && config.type !== '') {
      if (typeof config.type !== 'string' || !LISTMONK_TYPES.has(config.type.trim().toLowerCase())) {
        errors.push('Listmonk type must be "regular" or "optin".');
      } else {
        type = config.type.trim().toLowerCase();
      }
    }

    let contentType = 'markdown';
    const rawContentType = config.contentType !== undefined ? config.contentType : config.content_type;
    if (rawContentType !== undefined && rawContentType !== null && rawContentType !== '') {
      if (typeof rawContentType !== 'string' || !LISTMONK_CONTENT_TYPES.has(rawContentType.trim().toLowerCase())) {
        errors.push('Listmonk contentType must be one of: richtext, html, markdown, plain.');
      } else {
        contentType = rawContentType.trim().toLowerCase();
      }
    }

    let fromEmail = '';
    const rawFrom = config.fromEmail !== undefined ? config.fromEmail : config.from_email;
    if (rawFrom !== undefined && rawFrom !== null && rawFrom !== '') {
      if (typeof rawFrom !== 'string' || CONTROL_CHARS_RE.test(rawFrom) || rawFrom.trim().length > 256 || !rawFrom.includes('@')) {
        errors.push('Listmonk fromEmail must be a valid email header string.');
      } else {
        fromEmail = rawFrom.trim();
      }
    }

    let templateId = null;
    const rawTemplateId = config.templateId !== undefined ? config.templateId : config.template_id;
    if (rawTemplateId !== undefined && rawTemplateId !== null && rawTemplateId !== '') {
      templateId = parsePositiveInt(rawTemplateId);
      if (templateId === null) {
        errors.push('Listmonk templateId must be a positive integer.');
      }
    }

    if (errors.length) {
      return { ok: false, platform: slug, mode: 'direct', code: 'invalid_config', capability, error: errors[0], errors };
    }
    return {
      ok: true,
      platform: slug,
      mode: 'direct',
      capability,
      normalized: {
        instanceUrl: checkedUrl.origin,
        username,
        password: rawPass,
        listIds,
        type,
        contentType,
        fromEmail,
        templateId,
      },
      errors: [],
    };
  }

  if (slug === 'slack') {
    const checkedWebhook = validateSlackWebhookUrl(config.webhookUrl);
    if (!checkedWebhook.ok) errors.push(checkedWebhook.error);

    let unfurlLinks;
    const rawUnfurl = config.unfurlLinks !== undefined ? config.unfurlLinks : config.unfurl_links;
    if (rawUnfurl !== undefined && rawUnfurl !== null) {
      if (typeof rawUnfurl !== 'boolean') {
        errors.push('Slack unfurlLinks must be a boolean.');
      } else {
        unfurlLinks = rawUnfurl;
      }
    }

    if (errors.length) {
      return { ok: false, platform: slug, mode: 'direct', code: 'invalid_config', capability, error: errors[0], errors };
    }
    return {
      ok: true,
      platform: slug,
      mode: 'direct',
      capability,
      normalized: {
        webhookUrl: checkedWebhook.url,
        workspaceId: checkedWebhook.workspaceId,
        channelId: checkedWebhook.channelId,
        webhookToken: checkedWebhook.webhookToken,
        unfurlLinks,
      },
      errors: [],
    };
  }

  if (slug === 'lemmy') {
    const checkedUrl = validatePublicHttpsUrl(config.instanceUrl, {
      label: 'Lemmy instanceUrl',
      requireRootPath: true,
    });
    if (!checkedUrl.ok) errors.push(checkedUrl.error);

    const rawJwt = typeof config.jwt === 'string'
      ? config.jwt.trim()
      : (typeof config.accessToken === 'string'
        ? config.accessToken.trim()
        : (typeof config.auth === 'string' ? config.auth.trim() : ''));
    if (!rawJwt || rawJwt.length < 6 || rawJwt.length > 4096 || CONTROL_CHARS_RE.test(rawJwt) || /\s/.test(rawJwt)) {
      errors.push('Lemmy jwt is required and must not contain whitespace or control characters.');
    }

    let communityId = null;
    const rawCommunityId = config.communityId !== undefined ? config.communityId : config.community_id;
    if (rawCommunityId !== undefined && rawCommunityId !== null && rawCommunityId !== '') {
      communityId = parsePositiveInt(rawCommunityId);
      if (communityId === null) {
        errors.push('Lemmy communityId must be a positive integer.');
      }
    }

    let nsfw;
    if (config.nsfw !== undefined && config.nsfw !== null) {
      if (typeof config.nsfw !== 'boolean') {
        errors.push('Lemmy nsfw must be a boolean.');
      } else {
        nsfw = config.nsfw;
      }
    }

    let languageId = null;
    const rawLangId = config.languageId !== undefined ? config.languageId : config.language_id;
    if (rawLangId !== undefined && rawLangId !== null && rawLangId !== '') {
      languageId = parsePositiveInt(rawLangId);
      if (languageId === null) {
        errors.push('Lemmy languageId must be a positive integer.');
      }
    }

    if (errors.length) {
      return { ok: false, platform: slug, mode: 'direct', code: 'invalid_config', capability, error: errors[0], errors };
    }
    return {
      ok: true,
      platform: slug,
      mode: 'direct',
      capability,
      normalized: {
        instanceUrl: checkedUrl.origin,
        jwt: rawJwt,
        communityId,
        nsfw,
        languageId,
      },
      errors: [],
    };
  }

  if (slug === 'nostr') {
    const res = validateNostrConfig(config);
    if (!res.ok) {
      return {
        ok: false,
        platform: slug,
        mode: 'direct',
        code: res.code || 'invalid_config',
        capability,
        error: res.error,
        errors: res.errors || [res.error],
      };
    }
    return {
      ok: true,
      platform: slug,
      mode: 'direct',
      capability,
      normalized: res.normalized,
      errors: [],
    };
  }

  return {
    ok: false,
    platform: slug,
    mode: 'unsupported',
    code: 'unsupported_platform',
    capability: null,
    error: `Unsupported platform "${slug}".`,
    errors: [`Unsupported platform "${slug}".`],
  };
}

function resolvePostText(post, slug, label) {
  if (!post || typeof post !== 'object') return '';
  try {
    const variants = typeof post.variants === 'string'
      ? JSON.parse(post.variants || '{}')
      : post.variants;
    if (variants && typeof variants === 'object' && !Array.isArray(variants)) {
      for (const key of [post.platform, label, slug]) {
        if (key && typeof variants[key] === 'string' && hasVisibleText(variants[key])) {
          return variants[key];
        }
      }
    }
  } catch {
    // Fall back to base post.text if variants JSON is malformed.
  }
  return typeof post.text === 'string' ? post.text : '';
}

function resolvePostMediaUrl(post) {
  if (!post || typeof post !== 'object') return '';
  const raw = post.mediaUrl !== undefined && post.mediaUrl !== null && post.mediaUrl !== ''
    ? post.mediaUrl
    : post.media;
  return typeof raw === 'string' ? raw.trim() : '';
}

function clampTimeout(timeoutMs) {
  if (typeof timeoutMs === 'number' && Number.isFinite(timeoutMs)) {
    return Math.min(MAX_TIMEOUT_MS, Math.max(MIN_TIMEOUT_MS, Math.trunc(timeoutMs)));
  }
  return DEFAULT_TIMEOUT_MS;
}

function safeHttpsLink(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim() || rawUrl.length > 500 || CONTROL_CHARS_RE.test(rawUrl) || rawUrl.includes('\\')) {
    return undefined;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return undefined;
    return parsed.href;
  } catch {
    return undefined;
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
          const err = new Error('Provider response exceeded 1 MiB limit.');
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
      const err = new Error('Provider response exceeded 1 MiB limit.');
      err.code = 'response_too_large';
      throw err;
    }
    return text;
  }
  if (res && typeof res.json === 'function') {
    const text = JSON.stringify(await res.json());
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      const err = new Error('Provider response exceeded 1 MiB limit.');
      err.code = 'response_too_large';
      throw err;
    }
    return text;
  }
  return '';
}

function parseJsonSafe(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) return null;
  try {
    return JSON.parse(rawText);
  } catch {
    return null;
  }
}

function classifyHttpStatus(status) {
  if (status === 401 || status === 403) return 'auth_error';
  if (status === 429) return 'rate_limited';
  if (status === 400 || status === 422) return 'validation_error';
  return 'upstream_error';
}

function readHeader(res, name) {
  if (!res || !res.headers) return '';
  if (typeof res.headers.get === 'function') return res.headers.get(name) || '';
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(res.headers)) {
    if (k.toLowerCase() === target) return String(v || '');
  }
  return '';
}

async function postJson(fetchImpl, url, { headers = {}, body, timeoutMs, secrets = [], lookupImpl, onBeforeSend }) {
  const effectiveLookup = typeof lookupImpl === 'function'
    ? lookupImpl
    : (fetchImpl === globalThis.fetch ? (host, opts) => dns.promises.lookup(host, opts) : null);
  if (effectiveLookup) {
    const dnsCheck = await verifyPublicDnsHost(url, effectiveLookup);
    if (!dnsCheck.ok) {
      return {
        ok: false,
        code: 'ssrf_blocked',
        detail: `Outbound request blocked by SSRF guard: ${dnsCheck.error} No post was sent.`,
      };
    }
  }
  if (typeof onBeforeSend === 'function') {
    await onBeforeSend({ url });
  }
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...headers,
      },
      body: JSON.stringify(body),
    });
    const rawText = await readResponseTextCapped(res, MAX_RESPONSE_BYTES);
    const safeText = redactSecrets(rawText, secrets);
    const data = parseJsonSafe(rawText);
    return {
      ok: true,
      httpOk: Boolean(res && res.ok),
      status: Number(res && res.status) || 0,
      retryAfter: readHeader(res, 'retry-after'),
      rawText: safeText,
      data,
    };
  } catch (err) {
    if (err && err.code === 'response_too_large') {
      return {
        ok: false,
        code: 'invalid_response',
        detail: 'Provider response exceeded 1 MiB limit. Publication was not confirmed.',
      };
    }
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMessage = redactSecrets((err && err.message) || 'Network error', secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      detail: timedOut
        ? `Request timed out after ${timeoutMs}ms.`
        : `Network request failed: ${sliceGraphemes(safeMessage, 240)}`,
    };
  }
}

async function publishBluesky({ post, cfg, fetchImpl, timeoutMs, now, lookupImpl, onBeforeSend }) {
  const text = resolvePostText(post, 'bluesky', 'Bluesky');
  const mediaUrl = resolvePostMediaUrl(post);
  if (mediaUrl) {
    return {
      ok: false,
      state: 'failed',
      platform: 'bluesky',
      code: 'invalid_post',
      detail: 'Direct Bluesky adapter currently supports text posts only; binary media blob upload is not enabled. No post was sent.',
    };
  }
  if (!hasVisibleText(text)) {
    return {
      ok: false,
      state: 'failed',
      platform: 'bluesky',
      code: 'invalid_post',
      detail: 'Bluesky post text must not be empty. No post was sent.',
    };
  }
  const graphemes = countGraphemes(text);
  if (graphemes > BLUESKY_MAX_GRAPHEMES) {
    return {
      ok: false,
      state: 'failed',
      platform: 'bluesky',
      code: 'invalid_post',
      detail: `Bluesky post exceeds ${BLUESKY_MAX_GRAPHEMES} graphemes (${graphemes}). Shorten it before publishing.`,
    };
  }
  const utf8Bytes = Buffer.byteLength(text, 'utf8');
  if (utf8Bytes > BLUESKY_MAX_UTF8_BYTES) {
    return {
      ok: false,
      state: 'failed',
      platform: 'bluesky',
      code: 'invalid_post',
      detail: `Bluesky post exceeds ${BLUESKY_MAX_UTF8_BYTES} UTF-8 bytes (${utf8Bytes}). Shorten it before publishing.`,
    };
  }

  const secrets = [cfg.appPassword];
  const sessionUrl = `${cfg.serviceUrl}/xrpc/com.atproto.server.createSession`;
  const sessionRes = await postJson(fetchImpl, sessionUrl, {
    body: { identifier: cfg.identifier, password: cfg.appPassword },
    timeoutMs,
    secrets,
    lookupImpl,
  });
  if (!sessionRes.ok) {
    return { ok: false, state: 'failed', platform: 'bluesky', code: sessionRes.code, detail: `Bluesky session error: ${sessionRes.detail}` };
  }
  if (!sessionRes.httpOk) {
    const apiMsg = (sessionRes.data && (sessionRes.data.message || sessionRes.data.error)) || sessionRes.rawText;
    const detail = `Bluesky createSession failed (HTTP ${sessionRes.status})${apiMsg ? `: ${sliceGraphemes(redactSecrets(apiMsg, secrets), 240)}` : ''}`;
    return {
      ok: false,
      state: 'failed',
      platform: 'bluesky',
      code: classifyHttpStatus(sessionRes.status),
      httpStatus: sessionRes.status,
      detail,
    };
  }

  const session = sessionRes.data;
  const did = session && typeof session.did === 'string' ? session.did.trim() : '';
  const accessJwt = session && typeof session.accessJwt === 'string' ? session.accessJwt.trim() : '';
  const handle = session && typeof session.handle === 'string' ? session.handle.trim() : cfg.identifier;
  if (!did.startsWith('did:') || !accessJwt) {
    return {
      ok: false,
      state: 'failed',
      platform: 'bluesky',
      code: 'invalid_response',
      detail: 'Bluesky createSession did not return a valid DID and accessJwt. No post was sent.',
    };
  }
  secrets.push(accessJwt);

  const createdAt = (now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date()).toISOString();
  const record = {
    $type: 'app.bsky.feed.post',
    text,
    createdAt,
  };
  if (Array.isArray(post.langs) && post.langs.length && post.langs.every((l) => typeof l === 'string' && /^[A-Za-z0-9-]{2,16}$/.test(l))) {
    record.langs = post.langs.slice(0, 3);
  }

  const recordUrl = `${cfg.serviceUrl}/xrpc/com.atproto.repo.createRecord`;
  const recordRes = await postJson(fetchImpl, recordUrl, {
    headers: { Authorization: `Bearer ${accessJwt}` },
    body: {
      repo: did,
      collection: 'app.bsky.feed.post',
      record,
    },
    timeoutMs,
    secrets,
    lookupImpl,
    onBeforeSend,
  });
  if (!recordRes.ok) {
    return { ok: false, state: 'failed', platform: 'bluesky', code: recordRes.code, detail: `Bluesky publish error: ${recordRes.detail}` };
  }
  if (!recordRes.httpOk) {
    const apiMsg = (recordRes.data && (recordRes.data.message || recordRes.data.error)) || recordRes.rawText;
    const detail = `Bluesky createRecord failed (HTTP ${recordRes.status})${apiMsg ? `: ${sliceGraphemes(redactSecrets(apiMsg, secrets), 240)}` : ''}`;
    return {
      ok: false,
      state: 'failed',
      platform: 'bluesky',
      code: classifyHttpStatus(recordRes.status),
      httpStatus: recordRes.status,
      detail,
    };
  }

  const created = recordRes.data;
  const uri = created && typeof created.uri === 'string' ? created.uri.trim() : '';
  const cid = created && typeof created.cid === 'string' ? created.cid.trim() : '';
  if (!uri.startsWith('at://') || !cid) {
    return {
      ok: false,
      state: 'failed',
      platform: 'bluesky',
      code: 'invalid_response',
      detail: 'Bluesky createRecord did not confirm a valid AT URI and CID.',
    };
  }

  const uriMatch = /^at:\/\/([^/]+)\/app\.bsky\.feed\.post\/([A-Za-z0-9._-]+)$/.exec(uri);
  const profileSegment = handle || (uriMatch ? uriMatch[1] : did);
  const postUrl = uriMatch
    ? `https://bsky.app/profile/${encodeURIComponent(profileSegment)}/post/${encodeURIComponent(uriMatch[2])}`
    : undefined;

  return {
    ok: true,
    state: 'published',
    platform: 'bluesky',
    provider: 'direct:bluesky',
    provider_post_id: uri,
    ...(postUrl ? { provider_post_url: postUrl } : {}),
    detail: `Published directly to Bluesky | provider_post_id: ${uri}${postUrl ? ` | provider_post_url: ${postUrl}` : ''}`,
    receipt: {
      uri,
      cid,
      did,
      handle,
      ...(postUrl ? { url: postUrl } : {}),
    },
  };
}

function buildMastodonIdempotencyKey(post, instanceUrl, text) {
  if (post && typeof post.idempotencyKey === 'string') {
    const custom = post.idempotencyKey.trim();
    if (custom.length >= 4 && custom.length <= 128 && !CONTROL_CHARS_RE.test(custom)) {
      return custom;
    }
  }
  if (post && post.id !== undefined && post.id !== null && String(post.id).trim() !== '') {
    const digest = crypto
      .createHash('sha256')
      .update(`omni:mastodon:${instanceUrl}:${post.id}:${post.updated_at || ''}:${text}`)
      .digest('hex')
      .slice(0, 32);
    return `omni-mstdn-${digest}`;
  }
  return `omni-mstdn-${crypto.randomUUID()}`;
}

async function publishMastodon({ post, cfg, fetchImpl, timeoutMs, lookupImpl, onBeforeSend }) {
  const text = resolvePostText(post, 'mastodon', 'Mastodon');
  const mediaUrl = resolvePostMediaUrl(post);
  if (mediaUrl) {
    return {
      ok: false,
      state: 'failed',
      platform: 'mastodon',
      code: 'invalid_post',
      detail: 'Direct Mastodon adapter currently supports text statuses only; media attachment upload is not enabled. No post was sent.',
    };
  }
  if (!hasVisibleText(text)) {
    return {
      ok: false,
      state: 'failed',
      platform: 'mastodon',
      code: 'invalid_post',
      detail: 'Mastodon status text must not be empty. No post was sent.',
    };
  }
  const charCount = [...text].length;
  if (charCount > cfg.maxChars) {
    return {
      ok: false,
      state: 'failed',
      platform: 'mastodon',
      code: 'invalid_post',
      detail: `Mastodon status exceeds ${cfg.maxChars} characters (${charCount}). Shorten it before publishing.`,
    };
  }

  const secrets = [cfg.accessToken];
  const idempotencyKey = buildMastodonIdempotencyKey(post, cfg.instanceUrl, text);
  const body = {
    status: text,
    visibility: cfg.visibility,
  };
  if (typeof post.spoilerText === 'string' && post.spoilerText.trim()) {
    body.spoiler_text = post.spoilerText.trim();
  }
  if (typeof post.language === 'string' && /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{2,8})?$/.test(post.language.trim())) {
    body.language = post.language.trim();
  }

  const endpoint = `${cfg.instanceUrl}/api/v1/statuses`;
  const res = await postJson(fetchImpl, endpoint, {
    headers: {
      Authorization: `Bearer ${cfg.accessToken}`,
      'Idempotency-Key': idempotencyKey,
    },
    body,
    timeoutMs,
    secrets,
    lookupImpl,
    onBeforeSend,
  });

  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'mastodon', code: res.code, detail: `Mastodon publish error: ${res.detail}` };
  }
  if (!res.httpOk) {
    const apiMsg = (res.data && (res.data.error_description || res.data.error)) || res.rawText;
    const retryNote = res.status === 429 && res.retryAfter ? ` (retry after ${res.retryAfter}s)` : '';
    const detail = `Mastodon status failed (HTTP ${res.status})${retryNote}${apiMsg ? `: ${sliceGraphemes(redactSecrets(apiMsg, secrets), 240)}` : ''}`;
    return {
      ok: false,
      state: 'failed',
      platform: 'mastodon',
      code: classifyHttpStatus(res.status),
      httpStatus: res.status,
      detail,
    };
  }

  const statusObj = res.data;
  const rawId = statusObj && (typeof statusObj.id === 'string' || typeof statusObj.id === 'number')
    ? String(statusObj.id).trim()
    : '';
  if (!rawId || CONTROL_CHARS_RE.test(rawId)) {
    return {
      ok: false,
      state: 'failed',
      platform: 'mastodon',
      code: 'invalid_response',
      detail: 'Mastodon did not confirm a valid status ID.',
    };
  }

  const postUrl = safeHttpsLink(statusObj.url || statusObj.uri);
  return {
    ok: true,
    state: 'published',
    platform: 'mastodon',
    provider: 'direct:mastodon',
    provider_post_id: rawId,
    ...(postUrl ? { provider_post_url: postUrl } : {}),
    detail: `Published directly to Mastodon | provider_post_id: ${rawId}${postUrl ? ` | provider_post_url: ${postUrl}` : ''}`,
    receipt: {
      id: rawId,
      visibility: typeof statusObj.visibility === 'string' ? statusObj.visibility : cfg.visibility,
      idempotencyKey,
      ...(postUrl ? { url: postUrl } : {}),
    },
  };
}

async function publishTelegram({ post, cfg, fetchImpl, timeoutMs, lookupImpl, onBeforeSend }) {
  const text = resolvePostText(post, 'telegram', 'Telegram Channel');
  const mediaUrl = resolvePostMediaUrl(post);
  const secrets = [cfg.botToken];

  let method = 'sendMessage';
  let body;

  if (mediaUrl) {
    const checkedMedia = validatePublicHttpsUrl(mediaUrl, {
      label: 'Telegram media URL',
      requireRootPath: false,
    });
    if (!checkedMedia.ok) {
      return {
        ok: false,
        state: 'failed',
        platform: 'telegram',
        code: 'invalid_post',
        detail: `${checkedMedia.error} No post was sent.`,
      };
    }
    const captionLen = [...text].length;
    if (text && captionLen > TELEGRAM_MAX_CAPTION_CHARS) {
      return {
        ok: false,
        state: 'failed',
        platform: 'telegram',
        code: 'invalid_post',
        detail: `Telegram photo caption exceeds ${TELEGRAM_MAX_CAPTION_CHARS} characters (${captionLen}). Shorten it before publishing.`,
      };
    }
    const isVideoMedia = post.post_type === 'reel' || post.post_type === 'video'
      || /\.(?:mp4|mov|m4v|webm)(?:$|[?#])/i.test(checkedMedia.url);
    method = isVideoMedia ? 'sendVideo' : 'sendPhoto';
    body = {
      chat_id: cfg.chatId,
      ...(isVideoMedia ? { video: checkedMedia.url } : { photo: checkedMedia.url }),
      ...(hasVisibleText(text) ? { caption: text } : {}),
      ...(resolvePostMeta(post).disable_notification === true ? { disable_notification: true } : {}),
    };
  } else {
    if (!hasVisibleText(text)) {
      return {
        ok: false,
        state: 'failed',
        platform: 'telegram',
        code: 'invalid_post',
        detail: 'Telegram message text must not be empty. No post was sent.',
      };
    }
    const textLen = [...text].length;
    if (textLen > TELEGRAM_MAX_TEXT_CHARS) {
      return {
        ok: false,
        state: 'failed',
        platform: 'telegram',
        code: 'invalid_post',
        detail: `Telegram message exceeds ${TELEGRAM_MAX_TEXT_CHARS} characters (${textLen}). Shorten it before publishing.`,
      };
    }
    body = {
      chat_id: cfg.chatId,
      text,
      ...((post.disableWebPagePreview || cfg.disableWebPagePreview) ? { disable_web_page_preview: true } : {}),
      ...(resolvePostMeta(post).disable_notification === true ? { disable_notification: true } : {}),
    };
  }

  const endpoint = `${TELEGRAM_API_ORIGIN}/bot${cfg.botToken}/${method}`;
  const res = await postJson(fetchImpl, endpoint, {
    body,
    timeoutMs,
    secrets,
    lookupImpl,
    onBeforeSend,
  });

  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'telegram', code: res.code, detail: `Telegram publish error: ${res.detail}` };
  }

  const payload = res.data;
  if (!res.httpOk || !payload || payload.ok !== true) {
    if (res.httpOk && !payload) {
      return {
        ok: false,
        state: 'failed',
        platform: 'telegram',
        code: 'invalid_response',
        httpStatus: res.status,
        detail: `Telegram ${method} returned a non-JSON response. Publication was not confirmed.`,
      };
    }
    const errCode = (payload && Number.isInteger(payload.error_code) ? payload.error_code : res.status) || 502;
    const desc = (payload && typeof payload.description === 'string' && payload.description) || res.rawText;
    const detail = `Telegram ${method} failed (HTTP ${errCode})${desc ? `: ${sliceGraphemes(redactSecrets(desc, secrets), 240)}` : ''}`;
    return {
      ok: false,
      state: 'failed',
      platform: 'telegram',
      code: classifyHttpStatus(errCode),
      httpStatus: errCode,
      detail,
    };
  }

  const result = payload.result;
  const messageId = result && Number.isSafeInteger(result.message_id) && result.message_id > 0
    ? String(result.message_id)
    : '';
  if (!messageId) {
    return {
      ok: false,
      state: 'failed',
      platform: 'telegram',
      code: 'invalid_response',
      detail: 'Telegram Bot API did not confirm a valid message_id.',
    };
  }

  const chatUsername = (result.chat && typeof result.chat.username === 'string' && result.chat.username.trim())
    || (cfg.chatId.startsWith('@') ? cfg.chatId.slice(1) : '');
  const postUrl = chatUsername && /^[A-Za-z][A-Za-z0-9_]{3,63}$/.test(chatUsername)
    ? `https://t.me/${chatUsername}/${messageId}`
    : undefined;

  return {
    ok: true,
    state: 'published',
    platform: 'telegram',
    provider: 'direct:telegram',
    provider_post_id: messageId,
    ...(postUrl ? { provider_post_url: postUrl } : {}),
    detail: `Published directly to Telegram (${method}) | provider_post_id: ${messageId}${postUrl ? ` | provider_post_url: ${postUrl}` : ''}`,
    receipt: {
      method,
      message_id: Number(messageId),
      chat_id: result.chat && result.chat.id !== undefined ? result.chat.id : cfg.chatId,
      ...(postUrl ? { url: postUrl } : {}),
    },
  };
}

async function publishDiscord({ post, cfg, fetchImpl, timeoutMs, lookupImpl, onBeforeSend }) {
  const text = resolvePostText(post, 'discord', 'Discord');
  const mediaUrl = resolvePostMediaUrl(post);
  const secrets = [cfg.webhookToken, cfg.webhookUrl];

  let embeds;
  if (mediaUrl) {
    const checkedMedia = validatePublicHttpsUrl(mediaUrl, {
      label: 'Discord media URL',
      requireRootPath: false,
    });
    if (!checkedMedia.ok) {
      return {
        ok: false,
        state: 'failed',
        platform: 'discord',
        code: 'invalid_post',
        detail: `${checkedMedia.error} No post was sent.`,
      };
    }
    embeds = [{ image: { url: checkedMedia.url } }];
  }

  if (!hasVisibleText(text) && !embeds) {
    return {
      ok: false,
      state: 'failed',
      platform: 'discord',
      code: 'invalid_post',
      detail: 'Discord webhook message content must not be empty. No post was sent.',
    };
  }
  const discordLen = [...text].length;
  if (discordLen > DISCORD_MAX_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'discord',
      code: 'invalid_post',
      detail: `Discord message exceeds ${DISCORD_MAX_CHARS} characters (${discordLen}). Shorten it before publishing.`,
    };
  }

  const body = {
    ...(hasVisibleText(text) ? { content: text } : {}),
    ...(embeds ? { embeds } : {}),
    ...(cfg.username ? { username: cfg.username } : {}),
    ...(cfg.avatarUrl ? { avatar_url: cfg.avatarUrl } : {}),
    // 1 << 12 is Discord's SUPPRESS_NOTIFICATIONS message flag.
    ...(resolvePostMeta(post).suppress_notifications === true ? { flags: 4096 } : {}),
  };

  const res = await postJson(fetchImpl, cfg.webhookUrl, {
    body,
    timeoutMs,
    secrets,
    lookupImpl,
    onBeforeSend,
  });

  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'discord', code: res.code, detail: `Discord webhook error: ${res.detail}` };
  }
  if (!res.httpOk) {
    const apiMsg = (res.data && (res.data.message || (typeof res.data.code === 'number' ? `code ${res.data.code}` : ''))) || res.rawText;
    const retryNote = res.status === 429 && res.retryAfter ? ` (retry after ${res.retryAfter}s)` : '';
    const detail = `Discord webhook failed (HTTP ${res.status})${retryNote}${apiMsg ? `: ${sliceGraphemes(redactSecrets(apiMsg, secrets), 240)}` : ''}`;
    return {
      ok: false,
      state: 'failed',
      platform: 'discord',
      code: classifyHttpStatus(res.status),
      httpStatus: res.status,
      detail,
    };
  }

  const msg = res.data;
  const msgId = msg && typeof msg.id === 'string' && /^\d{5,30}$/.test(msg.id.trim())
    ? msg.id.trim()
    : '';
  if (!msgId) {
    return {
      ok: false,
      state: 'failed',
      platform: 'discord',
      code: 'invalid_response',
      detail: 'Discord webhook did not return a confirmed message ID (ensure ?wait=true).',
    };
  }

  const channelId = msg.channel_id && /^\d{5,30}$/.test(String(msg.channel_id))
    ? String(msg.channel_id)
    : undefined;

  return {
    ok: true,
    state: 'published',
    platform: 'discord',
    provider: 'direct:discord',
    provider_post_id: msgId,
    detail: `Published directly to Discord webhook | provider_post_id: ${msgId}`,
    receipt: {
      id: msgId,
      ...(channelId ? { channel_id: channelId } : {}),
      webhook_id: cfg.webhookId,
    },
  };
}

async function publishWordPress({ post, cfg, fetchImpl, timeoutMs, lookupImpl, onBeforeSend }) {
  const mediaUrl = resolvePostMediaUrl(post);
  if (mediaUrl) {
    return {
      ok: false,
      state: 'failed',
      platform: 'wordpress',
      code: 'invalid_post',
      detail: 'Direct WordPress adapter does not upload binary featured media from raw URLs; embed public HTTPS media in content or upload media separately. No post was sent.',
    };
  }

  const meta = resolvePostMeta(post);
  const title = firstVisibleString(post.title, meta.title).trim();
  if (!title) {
    return {
      ok: false,
      state: 'failed',
      platform: 'wordpress',
      code: 'invalid_post',
      detail: 'WordPress post title is required. No post was sent.',
    };
  }
  const titleLen = [...title].length;
  if (titleLen > WORDPRESS_MAX_TITLE_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'wordpress',
      code: 'invalid_post',
      detail: `WordPress title exceeds ${WORDPRESS_MAX_TITLE_CHARS} characters (${titleLen}). Shorten it before publishing.`,
    };
  }

  const content = firstVisibleString(resolvePostText(post, 'wordpress', 'WordPress'), post.content, meta.content);
  if (!content) {
    return {
      ok: false,
      state: 'failed',
      platform: 'wordpress',
      code: 'invalid_post',
      detail: 'WordPress post content must not be empty. No post was sent.',
    };
  }
  const contentLen = [...content].length;
  if (contentLen > WORDPRESS_MAX_CONTENT_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'wordpress',
      code: 'invalid_post',
      detail: `WordPress content exceeds ${WORDPRESS_MAX_CONTENT_CHARS} characters (${contentLen}).`,
    };
  }

  let status = cfg.status;
  // Ignore OmniSocial planner queue states ('ready', 'review', 'posted') on post.status
  // when resolving WordPress publish status; prefer explicit meta.status or config.status.
  const omniQueueStatuses = new Set(['ready', 'review', 'posted']);
  const postStatusNorm = typeof post.status === 'string' ? post.status.trim().toLowerCase() : '';
  const rawStatus = meta.status !== undefined && meta.status !== null && meta.status !== ''
    ? meta.status
    : (post.status !== undefined && post.status !== null && post.status !== '' && !omniQueueStatuses.has(postStatusNorm)
      ? post.status
      : undefined);
  if (rawStatus !== undefined && rawStatus !== null && rawStatus !== '') {
    if (typeof rawStatus !== 'string' || !WORDPRESS_ALLOWED_STATUSES.has(rawStatus.trim().toLowerCase())) {
      return {
        ok: false,
        state: 'failed',
        platform: 'wordpress',
        code: 'invalid_post',
        detail: 'WordPress post status must be "draft" or "publish". No post was sent.',
      };
    }
    status = rawStatus.trim().toLowerCase();
  }

  const body = { title, content, status };

  const rawExcerpt = post.excerpt !== undefined ? post.excerpt : meta.excerpt;
  if (rawExcerpt !== undefined && rawExcerpt !== null && rawExcerpt !== '') {
    if (typeof rawExcerpt !== 'string' || rawExcerpt.trim().length > 2000) {
      return {
        ok: false,
        state: 'failed',
        platform: 'wordpress',
        code: 'invalid_post',
        detail: 'WordPress excerpt must be a string up to 2000 characters. No post was sent.',
      };
    }
    body.excerpt = rawExcerpt.trim();
  }

  const rawCategories = post.categories !== undefined ? post.categories : meta.categories;
  if (rawCategories !== undefined && rawCategories !== null && !(Array.isArray(rawCategories) && rawCategories.length === 0)) {
    const parsedCats = parsePositiveIntArray(rawCategories, { maxItems: 50 });
    if (!parsedCats) {
      return {
        ok: false,
        state: 'failed',
        platform: 'wordpress',
        code: 'invalid_post',
        detail: 'WordPress categories must be an array of positive integer IDs. No post was sent.',
      };
    }
    body.categories = parsedCats;
  }

  const rawTags = post.tags !== undefined ? post.tags : meta.tags;
  if (rawTags !== undefined && rawTags !== null && !(Array.isArray(rawTags) && rawTags.length === 0)) {
    const parsedTags = parsePositiveIntArray(rawTags, { maxItems: 50 });
    if (!parsedTags) {
      return {
        ok: false,
        state: 'failed',
        platform: 'wordpress',
        code: 'invalid_post',
        detail: 'WordPress tags must be an array of positive integer tag IDs. No post was sent.',
      };
    }
    body.tags = parsedTags;
  }

  const auth = buildBasicAuth(cfg.username, cfg.appPassword);
  const secrets = [cfg.appPassword, auth.encoded];
  const endpoint = `${cfg.siteUrl}/wp-json/wp/v2/posts`;
  const res = await postJson(fetchImpl, endpoint, {
    headers: { Authorization: auth.header },
    body,
    timeoutMs,
    secrets,
    lookupImpl,
    onBeforeSend,
  });

  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'wordpress', code: res.code, detail: `WordPress publish error: ${res.detail}` };
  }
  if (!res.httpOk) {
    const apiMsg = (res.data && (res.data.message || res.data.code)) || res.rawText;
    const retryNote = res.status === 429 && res.retryAfter ? ` (retry after ${res.retryAfter}s)` : '';
    const detail = `WordPress post failed (HTTP ${res.status})${retryNote}${apiMsg ? `: ${sliceGraphemes(redactSecrets(apiMsg, secrets), 240)}` : ''}`;
    return {
      ok: false,
      state: 'failed',
      platform: 'wordpress',
      code: classifyHttpStatus(res.status),
      httpStatus: res.status,
      detail,
    };
  }

  const created = res.data;
  const postId = parsePositiveInt(created && created.id);
  if (postId === null) {
    return {
      ok: false,
      state: 'failed',
      platform: 'wordpress',
      code: 'invalid_response',
      detail: 'WordPress REST API did not confirm a valid post ID.',
    };
  }

  const postUrl = safeHttpsLink(created.link);
  const returnedStatus = typeof created.status === 'string' && WORDPRESS_ALLOWED_STATUSES.has(created.status)
    ? created.status
    : status;
  const slugVal = typeof created.slug === 'string' && created.slug.trim() && !CONTROL_CHARS_RE.test(created.slug)
    ? created.slug.trim()
    : undefined;

  return {
    ok: true,
    state: 'published',
    platform: 'wordpress',
    provider: 'direct:wordpress',
    provider_post_id: String(postId),
    ...(postUrl ? { provider_post_url: postUrl } : {}),
    detail: `Published directly to WordPress (${returnedStatus}) | provider_post_id: ${postId}${postUrl ? ` | provider_post_url: ${postUrl}` : ''}`,
    receipt: {
      id: postId,
      status: returnedStatus,
      ...(slugVal ? { slug: slugVal } : {}),
      ...(postUrl ? { url: postUrl } : {}),
    },
  };
}

function parseDevtoTags(rawTags) {
  let list;
  if (Array.isArray(rawTags)) {
    list = rawTags;
  } else if (typeof rawTags === 'string') {
    list = rawTags.split(',').map((s) => s.trim()).filter(Boolean);
  } else {
    return { ok: false, error: 'Dev.to tags must be an array of strings or comma-separated list.' };
  }
  const out = [];
  const seen = new Set();
  for (const item of list) {
    if (typeof item !== 'string') {
      return { ok: false, error: 'Dev.to tags must be alphanumeric strings.' };
    }
    const clean = item.trim().replace(/^#+/, '').toLowerCase();
    if (!/^[a-z0-9]{1,30}$/.test(clean)) {
      return { ok: false, error: `Dev.to tag "${sliceGraphemes(item, 32)}" must contain only lowercase letters and numbers (1-30 chars).` };
    }
    if (!seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  if (out.length > DEVTO_MAX_TAGS) {
    return { ok: false, error: `Dev.to allows at most ${DEVTO_MAX_TAGS} tags (${out.length} provided).` };
  }
  return { ok: true, tags: out };
}

async function publishDevto({ post, cfg, fetchImpl, timeoutMs, lookupImpl, onBeforeSend }) {
  const meta = resolvePostMeta(post);
  const title = firstVisibleString(post.title, meta.title).trim();
  if (!title) {
    return {
      ok: false,
      state: 'failed',
      platform: 'devto',
      code: 'invalid_post',
      detail: 'Dev.to article title is required. No article was sent.',
    };
  }
  const titleLen = [...title].length;
  if (titleLen > DEVTO_MAX_TITLE_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'devto',
      code: 'invalid_post',
      detail: `Dev.to title exceeds ${DEVTO_MAX_TITLE_CHARS} characters (${titleLen}). Shorten it before publishing.`,
    };
  }

  const bodyMarkdown = firstVisibleString(
    post.body_markdown,
    post.bodyMarkdown,
    resolvePostText(post, 'devto', 'Dev.to'),
    meta.body_markdown,
    meta.bodyMarkdown
  );
  if (!bodyMarkdown) {
    return {
      ok: false,
      state: 'failed',
      platform: 'devto',
      code: 'invalid_post',
      detail: 'Dev.to article body_markdown must not be empty. No article was sent.',
    };
  }
  const bodyLen = [...bodyMarkdown].length;
  if (bodyLen > DEVTO_MAX_BODY_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'devto',
      code: 'invalid_post',
      detail: `Dev.to body_markdown exceeds ${DEVTO_MAX_BODY_CHARS} characters (${bodyLen}).`,
    };
  }

  const rawPublished = post.published !== undefined ? post.published : (meta.published !== undefined ? meta.published : cfg.published);
  if (typeof rawPublished !== 'boolean') {
    return {
      ok: false,
      state: 'failed',
      platform: 'devto',
      code: 'invalid_post',
      detail: 'Dev.to published flag must be a boolean. No article was sent.',
    };
  }

  const article = {
    title,
    body_markdown: bodyMarkdown,
    published: rawPublished,
  };

  const rawTags = post.tags !== undefined ? post.tags : meta.tags;
  if (rawTags !== undefined && rawTags !== null && rawTags !== '') {
    const parsedTags = parseDevtoTags(rawTags);
    if (!parsedTags.ok) {
      return {
        ok: false,
        state: 'failed',
        platform: 'devto',
        code: 'invalid_post',
        detail: `${parsedTags.error} No article was sent.`,
      };
    }
    if (parsedTags.tags.length) article.tags = parsedTags.tags;
  }

  const rawCanonical = firstVisibleString(post.canonical_url, post.canonicalUrl, meta.canonical_url, meta.canonicalUrl);
  if (rawCanonical) {
    const checkedCanonical = validatePublicHttpsUrl(rawCanonical, {
      label: 'Dev.to canonical_url',
      requireRootPath: false,
    });
    if (!checkedCanonical.ok) {
      return {
        ok: false,
        state: 'failed',
        platform: 'devto',
        code: 'invalid_post',
        detail: `${checkedCanonical.error} No article was sent.`,
      };
    }
    article.canonical_url = checkedCanonical.url;
  }

  const rawCover = firstVisibleString(post.main_image, post.mainImage, post.coverImage, meta.main_image, meta.mainImage, meta.coverImage, resolvePostMediaUrl(post));
  if (rawCover) {
    const checkedCover = validatePublicHttpsUrl(rawCover, {
      label: 'Dev.to main_image URL',
      requireRootPath: false,
    });
    if (!checkedCover.ok) {
      return {
        ok: false,
        state: 'failed',
        platform: 'devto',
        code: 'invalid_post',
        detail: `${checkedCover.error} No article was sent.`,
      };
    }
    article.main_image = checkedCover.url;
  }

  const rawSeries = post.series !== undefined ? post.series : meta.series;
  if (typeof rawSeries === 'string' && rawSeries.trim()) {
    if (CONTROL_CHARS_RE.test(rawSeries) || rawSeries.trim().length > 128) {
      return {
        ok: false,
        state: 'failed',
        platform: 'devto',
        code: 'invalid_post',
        detail: 'Dev.to series must be a clean string up to 128 characters. No article was sent.',
      };
    }
    article.series = rawSeries.trim();
  }

  const rawDesc = post.description !== undefined ? post.description : meta.description;
  if (typeof rawDesc === 'string' && rawDesc.trim()) {
    if (CONTROL_CHARS_RE.test(rawDesc) || rawDesc.trim().length > 500) {
      return {
        ok: false,
        state: 'failed',
        platform: 'devto',
        code: 'invalid_post',
        detail: 'Dev.to description must be a clean string up to 500 characters. No article was sent.',
      };
    }
    article.description = rawDesc.trim();
  }

  const secrets = [cfg.apiKey];
  const res = await postJson(fetchImpl, DEVTO_API_URL, {
    headers: {
      'api-key': cfg.apiKey,
      Accept: 'application/vnd.forem.api-v1+json',
    },
    body: { article },
    timeoutMs,
    secrets,
    lookupImpl,
    onBeforeSend,
  });

  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'devto', code: res.code, detail: `Dev.to publish error: ${res.detail}` };
  }
  if (!res.httpOk) {
    const apiMsg = (res.data && (res.data.error || res.data.message)) || res.rawText;
    const retryNote = res.status === 429 && res.retryAfter ? ` (retry after ${res.retryAfter}s)` : '';
    const detail = `Dev.to article failed (HTTP ${res.status})${retryNote}${apiMsg ? `: ${sliceGraphemes(redactSecrets(apiMsg, secrets), 240)}` : ''}`;
    return {
      ok: false,
      state: 'failed',
      platform: 'devto',
      code: classifyHttpStatus(res.status),
      httpStatus: res.status,
      detail,
    };
  }

  const created = res.data;
  const articleId = parsePositiveInt(created && created.id);
  if (articleId === null) {
    return {
      ok: false,
      state: 'failed',
      platform: 'devto',
      code: 'invalid_response',
      detail: 'Dev.to API did not confirm a valid article ID.',
    };
  }

  const postUrl = safeHttpsLink(created.url);
  const isPublished = typeof created.published === 'boolean' ? created.published : rawPublished;
  const slugVal = typeof created.slug === 'string' && created.slug.trim() && !CONTROL_CHARS_RE.test(created.slug)
    ? created.slug.trim()
    : undefined;

  return {
    ok: true,
    state: 'published',
    platform: 'devto',
    provider: 'direct:devto',
    provider_post_id: String(articleId),
    ...(postUrl ? { provider_post_url: postUrl } : {}),
    detail: `Published directly to Dev.to (${isPublished ? 'published' : 'draft'}) | provider_post_id: ${articleId}${postUrl ? ` | provider_post_url: ${postUrl}` : ''}`,
    receipt: {
      id: articleId,
      published: isPublished,
      ...(slugVal ? { slug: slugVal } : {}),
      ...(postUrl ? { url: postUrl } : {}),
    },
  };
}

const HASHNODE_PUBLISH_MUTATION = 'mutation PublishPost($input: PublishPostInput!) { publishPost(input: $input) { post { id title slug url } } }';

function parseHashnodeTags(rawTags) {
  if (!Array.isArray(rawTags)) {
    return { ok: false, error: 'Hashnode tags must be an array of tag slugs or { slug, name } objects.' };
  }
  if (rawTags.length > HASHNODE_MAX_TAGS) {
    return { ok: false, error: `Hashnode allows at most ${HASHNODE_MAX_TAGS} tags (${rawTags.length} provided).` };
  }
  const out = [];
  const seen = new Set();
  for (const item of rawTags) {
    let slug = '';
    let name = '';
    if (typeof item === 'string') {
      slug = item.trim().replace(/^#+/, '').toLowerCase();
      name = slug;
    } else if (item && typeof item === 'object' && !Array.isArray(item)) {
      slug = typeof item.slug === 'string' ? item.slug.trim().replace(/^#+/, '').toLowerCase() : '';
      name = typeof item.name === 'string' && item.name.trim() ? item.name.trim() : slug;
    }
    if (!/^[a-z0-9-]{1,40}$/.test(slug) || !name || name.length > 64 || CONTROL_CHARS_RE.test(name)) {
      return { ok: false, error: 'Each Hashnode tag must have a valid lowercase slug (letters, numbers, hyphens).' };
    }
    if (!seen.has(slug)) {
      seen.add(slug);
      out.push({ slug, name });
    }
  }
  return { ok: true, tags: out };
}

function classifyHashnodeGraphqlError(firstError, httpStatus) {
  const code = firstError && firstError.extensions && typeof firstError.extensions.code === 'string'
    ? firstError.extensions.code.toUpperCase()
    : '';
  if (code === 'UNAUTHENTICATED' || code === 'FORBIDDEN') return 'auth_error';
  if (code === 'BAD_USER_INPUT') return 'validation_error';
  if (code === 'TOO_MANY_REQUESTS') return 'rate_limited';
  if (httpStatus && httpStatus !== 200) return classifyHttpStatus(httpStatus);
  return 'upstream_error';
}

async function publishHashnode({ post, cfg, fetchImpl, timeoutMs, lookupImpl, onBeforeSend }) {
  const meta = resolvePostMeta(post);
  const title = firstVisibleString(post.title, meta.title).trim();
  if (!title) {
    return {
      ok: false,
      state: 'failed',
      platform: 'hashnode',
      code: 'invalid_post',
      detail: 'Hashnode post title is required. No post was sent.',
    };
  }
  const titleLen = [...title].length;
  if (titleLen > HASHNODE_MAX_TITLE_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'hashnode',
      code: 'invalid_post',
      detail: `Hashnode title exceeds ${HASHNODE_MAX_TITLE_CHARS} characters (${titleLen}). Shorten it before publishing.`,
    };
  }

  const contentMarkdown = firstVisibleString(
    post.contentMarkdown,
    post.content_markdown,
    resolvePostText(post, 'hashnode', 'Hashnode'),
    meta.contentMarkdown,
    meta.content_markdown
  );
  if (!contentMarkdown) {
    return {
      ok: false,
      state: 'failed',
      platform: 'hashnode',
      code: 'invalid_post',
      detail: 'Hashnode contentMarkdown must not be empty. No post was sent.',
    };
  }
  const contentLen = [...contentMarkdown].length;
  if (contentLen > HASHNODE_MAX_CONTENT_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'hashnode',
      code: 'invalid_post',
      detail: `Hashnode contentMarkdown exceeds ${HASHNODE_MAX_CONTENT_CHARS} characters (${contentLen}).`,
    };
  }

  const input = {
    publicationId: cfg.publicationId,
    title,
    contentMarkdown,
  };

  const rawSubtitle = post.subtitle !== undefined ? post.subtitle : meta.subtitle;
  if (rawSubtitle !== undefined && rawSubtitle !== null && rawSubtitle !== '') {
    if (typeof rawSubtitle !== 'string' || CONTROL_CHARS_RE.test(rawSubtitle) || rawSubtitle.trim().length > 500) {
      return {
        ok: false,
        state: 'failed',
        platform: 'hashnode',
        code: 'invalid_post',
        detail: 'Hashnode subtitle must be a clean string up to 500 characters. No post was sent.',
      };
    }
    input.subtitle = rawSubtitle.trim();
  }

  const rawTags = post.tags !== undefined ? post.tags : meta.tags;
  if (rawTags !== undefined && rawTags !== null) {
    const parsedTags = parseHashnodeTags(rawTags);
    if (!parsedTags.ok) {
      return {
        ok: false,
        state: 'failed',
        platform: 'hashnode',
        code: 'invalid_post',
        detail: `${parsedTags.error} No post was sent.`,
      };
    }
    if (parsedTags.tags.length) input.tags = parsedTags.tags;
  }

  const rawCanonical = firstVisibleString(
    post.originalArticleURL,
    post.canonicalUrl,
    post.canonical_url,
    meta.originalArticleURL,
    meta.canonicalUrl
  );
  if (rawCanonical) {
    const checkedCanonical = validatePublicHttpsUrl(rawCanonical, {
      label: 'Hashnode originalArticleURL',
      requireRootPath: false,
    });
    if (!checkedCanonical.ok) {
      return {
        ok: false,
        state: 'failed',
        platform: 'hashnode',
        code: 'invalid_post',
        detail: `${checkedCanonical.error} No post was sent.`,
      };
    }
    input.originalArticleURL = checkedCanonical.url;
  }

  const rawCover = firstVisibleString(post.coverImageUrl, post.coverImageURL, meta.coverImageUrl, meta.coverImageURL, resolvePostMediaUrl(post));
  if (rawCover) {
    const checkedCover = validatePublicHttpsUrl(rawCover, {
      label: 'Hashnode coverImageURL',
      requireRootPath: false,
    });
    if (!checkedCover.ok) {
      return {
        ok: false,
        state: 'failed',
        platform: 'hashnode',
        code: 'invalid_post',
        detail: `${checkedCover.error} No post was sent.`,
      };
    }
    input.coverImageOptions = { coverImageURL: checkedCover.url };
  }

  const secrets = [cfg.accessToken];
  const res = await postJson(fetchImpl, HASHNODE_API_URL, {
    headers: { Authorization: cfg.accessToken },
    body: {
      query: HASHNODE_PUBLISH_MUTATION,
      variables: { input },
    },
    timeoutMs,
    secrets,
    lookupImpl,
    onBeforeSend,
  });

  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'hashnode', code: res.code, detail: `Hashnode publish error: ${res.detail}` };
  }

  const gqlErrors = res.data && Array.isArray(res.data.errors) ? res.data.errors : [];
  if (!res.httpOk || gqlErrors.length > 0) {
    const firstErr = gqlErrors[0] || null;
    const apiMsg = (firstErr && firstErr.message) || (res.data && res.data.message) || res.rawText;
    const retryNote = res.status === 429 && res.retryAfter ? ` (retry after ${res.retryAfter}s)` : '';
    const detail = `Hashnode publishPost failed (HTTP ${res.status})${retryNote}${apiMsg ? `: ${sliceGraphemes(redactSecrets(apiMsg, secrets), 240)}` : ''}`;
    return {
      ok: false,
      state: 'failed',
      platform: 'hashnode',
      code: gqlErrors.length ? classifyHashnodeGraphqlError(firstErr, res.status) : classifyHttpStatus(res.status),
      httpStatus: res.status,
      detail,
    };
  }

  const created = res.data && res.data.data && res.data.data.publishPost && res.data.data.publishPost.post;
  const postId = created && typeof created.id === 'string' ? created.id.trim() : '';
  if (!postId || CONTROL_CHARS_RE.test(postId)) {
    return {
      ok: false,
      state: 'failed',
      platform: 'hashnode',
      code: 'invalid_response',
      detail: 'Hashnode GraphQL API did not confirm a valid published post ID.',
    };
  }

  const postUrl = safeHttpsLink(created.url);
  const slugVal = typeof created.slug === 'string' && created.slug.trim() && !CONTROL_CHARS_RE.test(created.slug)
    ? created.slug.trim()
    : undefined;

  return {
    ok: true,
    state: 'published',
    platform: 'hashnode',
    provider: 'direct:hashnode',
    provider_post_id: postId,
    ...(postUrl ? { provider_post_url: postUrl } : {}),
    detail: `Published directly to Hashnode | provider_post_id: ${postId}${postUrl ? ` | provider_post_url: ${postUrl}` : ''}`,
    receipt: {
      id: postId,
      publicationId: cfg.publicationId,
      ...(slugVal ? { slug: slugVal } : {}),
      ...(postUrl ? { url: postUrl } : {}),
    },
  };
}

async function publishListmonk({ post, cfg, fetchImpl, timeoutMs, lookupImpl, onBeforeSend }) {
  const mediaUrl = resolvePostMediaUrl(post);
  if (mediaUrl) {
    return {
      ok: false,
      state: 'failed',
      platform: 'listmonk',
      code: 'invalid_post',
      detail: 'Direct Listmonk adapter does not attach raw mediaUrl separately; embed public HTTPS image links inside the campaign body. No campaign was created.',
    };
  }

  const meta = resolvePostMeta(post);
  const subject = firstVisibleString(post.subject, post.title, meta.subject, meta.title).trim();
  if (!subject) {
    return {
      ok: false,
      state: 'failed',
      platform: 'listmonk',
      code: 'invalid_post',
      detail: 'Listmonk campaign subject (or title) is required. No campaign was created.',
    };
  }
  const subjectLen = [...subject].length;
  if (subjectLen > LISTMONK_MAX_SUBJECT_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'listmonk',
      code: 'invalid_post',
      detail: `Listmonk subject exceeds ${LISTMONK_MAX_SUBJECT_CHARS} characters (${subjectLen}).`,
    };
  }

  const name = firstVisibleString(post.name, post.campaignName, meta.name, subject).trim();
  if ([...name].length > LISTMONK_MAX_SUBJECT_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'listmonk',
      code: 'invalid_post',
      detail: `Listmonk campaign name exceeds ${LISTMONK_MAX_SUBJECT_CHARS} characters.`,
    };
  }

  const bodyText = firstVisibleString(post.body, resolvePostText(post, 'listmonk', 'Listmonk'), meta.body);
  if (!bodyText) {
    return {
      ok: false,
      state: 'failed',
      platform: 'listmonk',
      code: 'invalid_post',
      detail: 'Listmonk campaign body must not be empty. No campaign was created.',
    };
  }
  if ([...bodyText].length > LISTMONK_MAX_BODY_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'listmonk',
      code: 'invalid_post',
      detail: `Listmonk campaign body exceeds ${LISTMONK_MAX_BODY_CHARS} characters.`,
    };
  }

  const rawLists = post.lists !== undefined
    ? post.lists
    : (post.listIds !== undefined
      ? post.listIds
      : (meta.lists !== undefined
        ? meta.lists
        : (meta.listIds !== undefined ? meta.listIds : cfg.listIds)));
  const lists = parsePositiveIntArray(rawLists, { maxItems: 50 });
  if (!lists) {
    return {
      ok: false,
      state: 'failed',
      platform: 'listmonk',
      code: 'invalid_post',
      detail: 'Listmonk campaign requires at least one positive integer list ID in lists/listIds. No campaign was created.',
    };
  }

  const rawType = post.type !== undefined ? post.type : (meta.type !== undefined ? meta.type : cfg.type);
  const type = typeof rawType === 'string' ? rawType.trim().toLowerCase() : '';
  if (!LISTMONK_TYPES.has(type)) {
    return {
      ok: false,
      state: 'failed',
      platform: 'listmonk',
      code: 'invalid_post',
      detail: 'Listmonk campaign type must be "regular" or "optin". No campaign was created.',
    };
  }

  const rawContentType = post.content_type !== undefined
    ? post.content_type
    : (post.contentType !== undefined
      ? post.contentType
      : (meta.content_type !== undefined
        ? meta.content_type
        : (meta.contentType !== undefined ? meta.contentType : cfg.contentType)));
  const contentType = typeof rawContentType === 'string' ? rawContentType.trim().toLowerCase() : '';
  if (!LISTMONK_CONTENT_TYPES.has(contentType)) {
    return {
      ok: false,
      state: 'failed',
      platform: 'listmonk',
      code: 'invalid_post',
      detail: 'Listmonk content_type must be one of: richtext, html, markdown, plain. No campaign was created.',
    };
  }

  const payload = {
    name,
    subject,
    lists,
    type,
    content_type: contentType,
    body: bodyText,
  };

  const fromEmail = firstVisibleString(post.from_email, post.fromEmail, meta.from_email, meta.fromEmail, cfg.fromEmail).trim();
  if (fromEmail) {
    if (CONTROL_CHARS_RE.test(fromEmail) || fromEmail.length > 256 || !fromEmail.includes('@')) {
      return {
        ok: false,
        state: 'failed',
        platform: 'listmonk',
        code: 'invalid_post',
        detail: 'Listmonk from_email must be a valid email header string. No campaign was created.',
      };
    }
    payload.from_email = fromEmail;
  }

  const rawTemplateId = post.template_id !== undefined
    ? post.template_id
    : (post.templateId !== undefined
      ? post.templateId
      : (meta.template_id !== undefined ? meta.template_id : (meta.templateId !== undefined ? meta.templateId : cfg.templateId)));
  if (rawTemplateId !== undefined && rawTemplateId !== null && rawTemplateId !== '') {
    const templateId = parsePositiveInt(rawTemplateId);
    if (templateId === null) {
      return {
        ok: false,
        state: 'failed',
        platform: 'listmonk',
        code: 'invalid_post',
        detail: 'Listmonk template_id must be a positive integer. No campaign was created.',
      };
    }
    payload.template_id = templateId;
  }

  const rawTags = post.tags !== undefined ? post.tags : meta.tags;
  if (rawTags !== undefined && rawTags !== null) {
    if (!Array.isArray(rawTags) || rawTags.length > 20 || !rawTags.every((t) => typeof t === 'string' && t.trim() && t.trim().length <= 64 && !CONTROL_CHARS_RE.test(t))) {
      return {
        ok: false,
        state: 'failed',
        platform: 'listmonk',
        code: 'invalid_post',
        detail: 'Listmonk tags must be an array of up to 20 short strings. No campaign was created.',
      };
    }
    if (rawTags.length) payload.tags = rawTags.map((t) => t.trim());
  }

  const auth = buildBasicAuth(cfg.username, cfg.password);
  const secrets = [cfg.password, auth.encoded];
  const endpoint = `${cfg.instanceUrl}/api/campaigns`;
  const res = await postJson(fetchImpl, endpoint, {
    headers: { Authorization: auth.header },
    body: payload,
    timeoutMs,
    secrets,
    lookupImpl,
    onBeforeSend,
  });

  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'listmonk', code: res.code, detail: `Listmonk publish error: ${res.detail}` };
  }
  if (!res.httpOk) {
    const apiMsg = (res.data && (res.data.message || res.data.error)) || res.rawText;
    const retryNote = res.status === 429 && res.retryAfter ? ` (retry after ${res.retryAfter}s)` : '';
    const detail = `Listmonk campaign failed (HTTP ${res.status})${retryNote}${apiMsg ? `: ${sliceGraphemes(redactSecrets(apiMsg, secrets), 240)}` : ''}`;
    return {
      ok: false,
      state: 'failed',
      platform: 'listmonk',
      code: classifyHttpStatus(res.status),
      httpStatus: res.status,
      detail,
    };
  }

  const campaign = res.data && res.data.data && typeof res.data.data === 'object' ? res.data.data : res.data;
  const campaignId = parsePositiveInt(campaign && campaign.id);
  if (campaignId === null) {
    return {
      ok: false,
      state: 'failed',
      platform: 'listmonk',
      code: 'invalid_response',
      detail: 'Listmonk REST API did not confirm a valid campaign ID.',
    };
  }

  const campaignStatus = typeof campaign.status === 'string' && campaign.status.trim() && !CONTROL_CHARS_RE.test(campaign.status)
    ? campaign.status.trim()
    : 'draft';
  const uuid = typeof campaign.uuid === 'string' && campaign.uuid.trim() && !CONTROL_CHARS_RE.test(campaign.uuid)
    ? campaign.uuid.trim()
    : undefined;
  const campaignUrl = `${cfg.instanceUrl}/campaigns/${campaignId}`;

  return {
    ok: true,
    state: 'published',
    platform: 'listmonk',
    provider: 'direct:listmonk',
    provider_post_id: String(campaignId),
    provider_post_url: campaignUrl,
    detail: `Created Listmonk campaign (${campaignStatus}) | provider_post_id: ${campaignId} | provider_post_url: ${campaignUrl}`,
    receipt: {
      id: campaignId,
      ...(uuid ? { uuid } : {}),
      status: campaignStatus,
      lists,
      content_type: contentType,
      url: campaignUrl,
    },
  };
}

async function publishSlack({ post, cfg, fetchImpl, timeoutMs, lookupImpl, onBeforeSend }) {
  const text = resolvePostText(post, 'slack', 'Slack');
  const mediaUrl = resolvePostMediaUrl(post);
  const secrets = [
    cfg.webhookUrl,
    `${cfg.workspaceId}/${cfg.channelId}/${cfg.webhookToken}`,
    cfg.webhookToken,
  ];

  if (!hasVisibleText(text)) {
    return {
      ok: false,
      state: 'failed',
      platform: 'slack',
      code: 'invalid_post',
      detail: 'Slack message text must not be empty. No message was sent.',
    };
  }

  const textLen = [...text].length;
  let body;

  if (mediaUrl) {
    const checkedMedia = validatePublicHttpsUrl(mediaUrl, {
      label: 'Slack media URL',
      requireRootPath: false,
    });
    if (!checkedMedia.ok) {
      return {
        ok: false,
        state: 'failed',
        platform: 'slack',
        code: 'invalid_post',
        detail: `${checkedMedia.error} No message was sent.`,
      };
    }
    if (textLen > SLACK_MAX_MEDIA_TEXT_CHARS) {
      return {
        ok: false,
        state: 'failed',
        platform: 'slack',
        code: 'invalid_post',
        detail: `Slack message with media exceeds ${SLACK_MAX_MEDIA_TEXT_CHARS} characters (${textLen}). Shorten it before publishing.`,
      };
    }
    const altText = typeof post.altText === 'string' && hasVisibleText(post.altText) && !CONTROL_CHARS_RE.test(post.altText)
      ? sliceGraphemes(post.altText.trim(), 2000)
      : 'Attachment';
    body = {
      text,
      blocks: [
        { type: 'section', text: { type: 'mrkdwn', text } },
        { type: 'image', image_url: checkedMedia.url, alt_text: altText },
      ],
    };
  } else {
    if (textLen > SLACK_MAX_CHARS) {
      return {
        ok: false,
        state: 'failed',
        platform: 'slack',
        code: 'invalid_post',
        detail: `Slack message exceeds ${SLACK_MAX_CHARS} characters (${textLen}). Shorten it before publishing.`,
      };
    }
    body = { text };
  }

  if (cfg.unfurlLinks !== undefined) {
    body.unfurl_links = cfg.unfurlLinks;
  }

  const res = await postJson(fetchImpl, cfg.webhookUrl, {
    headers: { Accept: 'application/json, text/plain' },
    body,
    timeoutMs,
    secrets,
    lookupImpl,
    onBeforeSend,
  });

  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'slack', code: res.code, detail: `Slack webhook error: ${res.detail}` };
  }
  if (!res.httpOk) {
    const apiMsg = (res.data && (res.data.error || res.data.message)) || res.rawText;
    const retryNote = res.status === 429 && res.retryAfter ? ` (retry after ${res.retryAfter}s)` : '';
    const detail = `Slack webhook failed (HTTP ${res.status})${retryNote}${apiMsg ? `: ${sliceGraphemes(redactSecrets(apiMsg, secrets), 240)}` : ''}`;
    return {
      ok: false,
      state: 'failed',
      platform: 'slack',
      code: classifyHttpStatus(res.status),
      httpStatus: res.status,
      detail,
    };
  }

  const ackOk = res.rawText.trim() === 'ok' || (res.data && res.data.ok === true);
  if (!ackOk) {
    return {
      ok: false,
      state: 'failed',
      platform: 'slack',
      code: 'invalid_response',
      detail: 'Slack webhook did not return an "ok" acknowledgement.',
    };
  }

  return {
    ok: true,
    state: 'published',
    platform: 'slack',
    provider: 'direct:slack',
    detail: 'Published directly to Slack webhook (acknowledged: ok)',
    receipt: {
      acknowledged: true,
      response: 'ok',
      workspace_id: cfg.workspaceId,
      channel_id: cfg.channelId,
    },
  };
}

async function publishLemmy({ post, cfg, fetchImpl, timeoutMs, lookupImpl, onBeforeSend }) {
  const meta = resolvePostMeta(post);
  const rawCommunityId = post.community_id !== undefined
    ? post.community_id
    : (post.communityId !== undefined
      ? post.communityId
      : (meta.community_id !== undefined
        ? meta.community_id
        : (meta.communityId !== undefined ? meta.communityId : cfg.communityId)));
  const communityId = parsePositiveInt(rawCommunityId);
  if (communityId === null) {
    return {
      ok: false,
      state: 'failed',
      platform: 'lemmy',
      code: 'invalid_post',
      detail: 'Lemmy post requires a positive integer community_id. No post was sent.',
    };
  }

  const name = firstVisibleString(post.name, post.title, meta.name, meta.title).trim();
  if (!name) {
    return {
      ok: false,
      state: 'failed',
      platform: 'lemmy',
      code: 'invalid_post',
      detail: 'Lemmy post name (title) is required. No post was sent.',
    };
  }
  const nameLen = [...name].length;
  if (nameLen > LEMMY_MAX_NAME_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'lemmy',
      code: 'invalid_post',
      detail: `Lemmy post name exceeds ${LEMMY_MAX_NAME_CHARS} characters (${nameLen}). Shorten it before publishing.`,
    };
  }

  const bodyText = firstVisibleString(post.body, resolvePostText(post, 'lemmy', 'Lemmy'), meta.body);
  const rawUrl = firstVisibleString(post.url, meta.url, resolvePostMediaUrl(post));
  let checkedUrl = '';
  if (rawUrl) {
    const validatedUrl = validatePublicHttpsUrl(rawUrl, {
      label: 'Lemmy post URL',
      requireRootPath: false,
    });
    if (!validatedUrl.ok) {
      return {
        ok: false,
        state: 'failed',
        platform: 'lemmy',
        code: 'invalid_post',
        detail: `${validatedUrl.error} No post was sent.`,
      };
    }
    checkedUrl = validatedUrl.url;
  }

  if (!bodyText && !checkedUrl) {
    return {
      ok: false,
      state: 'failed',
      platform: 'lemmy',
      code: 'invalid_post',
      detail: 'Lemmy post requires a non-empty body or valid public HTTPS url. No post was sent.',
    };
  }
  const bodyLen = [...bodyText].length;
  if (bodyLen > LEMMY_MAX_BODY_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'lemmy',
      code: 'invalid_post',
      detail: `Lemmy post body exceeds ${LEMMY_MAX_BODY_CHARS} characters (${bodyLen}).`,
    };
  }

  const payload = {
    community_id: communityId,
    name,
    ...(bodyText ? { body: bodyText } : {}),
    ...(checkedUrl ? { url: checkedUrl } : {}),
  };

  const rawNsfw = post.nsfw !== undefined ? post.nsfw : (meta.nsfw !== undefined ? meta.nsfw : cfg.nsfw);
  if (rawNsfw !== undefined) {
    if (typeof rawNsfw !== 'boolean') {
      return {
        ok: false,
        state: 'failed',
        platform: 'lemmy',
        code: 'invalid_post',
        detail: 'Lemmy nsfw flag must be a boolean. No post was sent.',
      };
    }
    payload.nsfw = rawNsfw;
  }

  const rawLangId = post.language_id !== undefined
    ? post.language_id
    : (post.languageId !== undefined
      ? post.languageId
      : (meta.language_id !== undefined ? meta.language_id : (meta.languageId !== undefined ? meta.languageId : cfg.languageId)));
  if (rawLangId !== undefined && rawLangId !== null && rawLangId !== '') {
    const langId = parsePositiveInt(rawLangId);
    if (langId === null) {
      return {
        ok: false,
        state: 'failed',
        platform: 'lemmy',
        code: 'invalid_post',
        detail: 'Lemmy language_id must be a positive integer. No post was sent.',
      };
    }
    payload.language_id = langId;
  }

  const secrets = [cfg.jwt];
  const endpoint = `${cfg.instanceUrl}/api/v3/post`;
  const res = await postJson(fetchImpl, endpoint, {
    headers: { Authorization: `Bearer ${cfg.jwt}` },
    body: payload,
    timeoutMs,
    secrets,
    lookupImpl,
    onBeforeSend,
  });

  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'lemmy', code: res.code, detail: `Lemmy publish error: ${res.detail}` };
  }
  if (!res.httpOk) {
    const errKey = res.data && typeof res.data.error === 'string' ? res.data.error : '';
    const apiMsg = (res.data && (res.data.message || res.data.error)) || res.rawText;
    const retryNote = res.status === 429 && res.retryAfter ? ` (retry after ${res.retryAfter}s)` : '';
    const detail = `Lemmy post failed (HTTP ${res.status})${retryNote}${apiMsg ? `: ${sliceGraphemes(redactSecrets(apiMsg, secrets), 240)}` : ''}`;
    const isAuthErr = /not_logged_in|incorrect_login|jwt/i.test(errKey);
    return {
      ok: false,
      state: 'failed',
      platform: 'lemmy',
      code: isAuthErr ? 'auth_error' : classifyHttpStatus(res.status),
      httpStatus: res.status,
      detail,
    };
  }

  const postView = res.data && res.data.post_view && typeof res.data.post_view === 'object' ? res.data.post_view : null;
  const createdPost = postView && postView.post && typeof postView.post === 'object' ? postView.post : null;
  const postId = parsePositiveInt(createdPost && createdPost.id);
  if (postId === null) {
    return {
      ok: false,
      state: 'failed',
      platform: 'lemmy',
      code: 'invalid_response',
      detail: 'Lemmy API v3 did not confirm a valid post_view.post.id.',
    };
  }

  const apId = safeHttpsLink(createdPost.ap_id);
  const postUrl = apId || `${cfg.instanceUrl}/post/${postId}`;

  return {
    ok: true,
    state: 'published',
    platform: 'lemmy',
    provider: 'direct:lemmy',
    provider_post_id: String(postId),
    provider_post_url: postUrl,
    detail: `Published directly to Lemmy | provider_post_id: ${postId} | provider_post_url: ${postUrl}`,
    receipt: {
      id: postId,
      community_id: parsePositiveInt(createdPost.community_id) || communityId,
      ...(apId ? { ap_id: apId } : {}),
      url: postUrl,
    },
  };
}

async function publishDirectPost({
  platform,
  post,
  config,
  fetchImpl = globalThis.fetch,
  lookupImpl,
  wsFactory,
  transport,
  onBeforeSend,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  now = new Date(),
} = {}) {
  const targetPlatform = platform !== undefined && platform !== null && platform !== ''
    ? platform
    : (post && post.platform);
  const validation = validateDirectPublishConfig(targetPlatform, config);

  if (!validation.ok) {
    if (validation.mode === 'manual_only' || validation.mode === 'manual_or_byo' || validation.mode === 'unsupported') {
      return {
        ok: false,
        state: 'copy_paste',
        platform: validation.platform,
        mode: validation.mode,
        code: validation.code,
        detail: validation.error,
      };
    }
    return {
      ok: false,
      state: 'failed',
      platform: validation.platform,
      code: validation.code,
      detail: validation.error,
      errors: validation.errors,
    };
  }

  if (!post || typeof post !== 'object' || Array.isArray(post)) {
    return {
      ok: false,
      state: 'failed',
      platform: validation.platform,
      code: 'invalid_post',
      detail: 'Post object is required. No post was sent.',
    };
  }

  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      state: 'failed',
      platform: validation.platform,
      code: 'invalid_config',
      detail: 'A valid fetch implementation is required.',
    };
  }

  const clampedTimeout = clampTimeout(timeoutMs);
  const ctx = {
    post,
    cfg: validation.normalized,
    fetchImpl,
    lookupImpl,
    onBeforeSend,
    timeoutMs: clampedTimeout,
    now,
  };

  switch (validation.platform) {
    case 'bluesky':
      return publishBluesky(ctx);
    case 'mastodon':
      return publishMastodon(ctx);
    case 'telegram':
      return publishTelegram(ctx);
    case 'discord':
      return publishDiscord(ctx);
    case 'wordpress':
      return publishWordPress(ctx);
    case 'devto':
      return publishDevto(ctx);
    case 'hashnode':
      return publishHashnode(ctx);
    case 'listmonk':
      return publishListmonk(ctx);
    case 'slack':
      return publishSlack(ctx);
    case 'lemmy':
      return publishLemmy(ctx);
    case 'nostr':
      return publishNostr({
        post,
        cfg: validation.normalized,
        lookupImpl,
        wsFactory,
        transport,
        onBeforeSend,
        timeoutMs: clampedTimeout,
        now,
      });
    default:
      return {
        ok: false,
        state: 'copy_paste',
        platform: validation.platform,
        mode: 'unsupported',
        code: 'unsupported_platform',
        detail: `Direct zero-audit publishing is not supported for "${validation.platform}".`,
      };
  }
}

module.exports = {
  DIRECT_PUBLISH_CAPABILITIES,
  SUPPORTED_DIRECT_PLATFORMS,
  normalizeDirectPlatform,
  countGraphemes,
  validatePublicHttpsUrl,
  validateDiscordWebhookUrl,
  validateSlackWebhookUrl,
  validateDirectPublishConfig,
  isPrivateOrSpecialIp,
  verifyPublicDnsHost,
  publishDirectPost,
};
