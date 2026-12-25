'use strict';
const { TEAM_VIDEO_CONFLICT } = require('./team-video-draft');

// ADR-004: Unified Shared English-Copy MCP Engine (26 Tools + 4 ui:// MCP Apps Widgets)
// Powers BOTH stdio (backend/mcp-server.js) and Streamable HTTP + SSE (POST/GET /api/mcp).
// Every write tool is Trust-Gated via agent-trust.js, logs SHA-256 evidence_ledger records,
// and emits structured agent_trace_spans observability rows.

const crypto = require('node:crypto');
const { parseTweet } = require('../vendor/x-text.js');
const postClock = require('../vendor/post-clock');
const { hasCarouselReferences, CONFLICT: CAROUSEL_CONFLICT } = require('./carousel-references');
const {
  karachiToday,
  normalizeTimeZone,
  zonedToday,
  postDueKarachi,
  karachiNowString,
  effectiveText,
  findNextOpenSlot,
  addDaysToIsoDate,
  VERIFY_DELIVERY_PREFIX,
} = require('./scheduler');
const {
  PLATFORM_NAMES,
  PLATFORM_LIMITS,
  getChannelSpec,
  getCatalogPayload,
  normalizePlatformName,
  validatePlatformMeta,
} = require('./channels/registry');
const { createJobStore } = require('./job-store');
const { createAgentTrustEngine, scopeCovers } = require('./agent-trust');
const { sha256Hex } = require('./crypto-signer');
const { listWidgetResources, readWidgetResource } = require('./mcp-widgets');
const { listRssFeeds, createRssFeed } = require('./rss-poller');
const { listWebhooks, enqueueWebhookEvent } = require('./webhooks-dispatcher');
const { createShortLink } = require('./shortlinks');
const COMPLETE_TOOLS = require('./complete-mcp-tools').TOOLS.map((t) => ({ ...t, annotations: { readOnlyHint: !/publish|reply|schedule/.test(t.name) } }));
const completeLogic = require('./complete-routes');

const SUPPORTED_PROTOCOLS = Object.freeze(['2024-11-05', '2025-03-26', '2025-06-18']);
const POST_STATUS_GUIDANCE = 'Draft saves work without scheduling. Review is an internal marker; it does not notify reviewers. Ready requires a date and can be picked up by a configured scheduler. Posted only records an already confirmed publication; it does not send a post.';
const POST_STATUSES = Object.freeze(['draft', 'review', 'ready', 'posted']);
const OUTREACH_STATUSES = Object.freeze(['sent', 'followup', 'followup2', 'replied', 'closed']);
const POST_TYPES = Object.freeze(['post', 'reel', 'story', 'carousel', 'video', 'text']);

const TOOLS = Object.freeze([
  // 1-15: Preserved existing tools (100% name + readOnlyHint parity)
  {
    name: 'list_posts',
    annotations: { readOnlyHint: true },
    description: 'List Personal posts and posts from your Team workspaces. Optionally filter by status. Text and variants are previews of up to 2,000 characters; the first comment preview is up to 500. Length fields report the full lengths.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        status: { type: 'string', enum: ['draft', 'review', 'ready', 'posted'] },
        limit: { type: 'integer', minimum: 1, maximum: 200 },
        offset: { type: 'integer', minimum: 0 },
      },
    },
  },
  {
    name: 'create_post',
    annotations: { readOnlyHint: false, destructiveHint: false },
    description: 'Save a post record. By default this creates a Personal draft. Set workspace_id for a Team post; editors can save Draft or Review. Confirm the workspace, account and intended status in your client before saving.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        platform: { type: 'string' },
        text: { type: 'string' },
        comment: { type: 'string' },
        media: { type: 'string' },
        date: { type: 'string' },
        time: { type: 'string' },
        account: { type: 'string' },
        workspace_id: { type: 'integer', minimum: 1 },
        status: { type: 'string', enum: ['draft', 'review', 'ready', 'posted'], description: POST_STATUS_GUIDANCE },
        post_type: { type: 'string', enum: ['post', 'reel', 'story', 'carousel', 'video', 'text'] },
        recycle: { type: 'integer', enum: [0, 7, 14, 30] },
        variants: { type: 'object', additionalProperties: { type: 'string' } },
        platform_meta: { type: 'object', description: 'Optional platform-specific metadata matching get_platform_schema (JSON object <= 16KB).' },
        timezone: { type: 'string', description: 'Valid IANA timezone name (default Asia/Karachi).' },
      },
      required: ['platform', 'text'],
    },
  },
  {
    name: 'update_post_status',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    description: 'Change the status of an existing post without editing its caption or sending it. A status change can also update approval or dates. Confirm the exact record and intended status in your client before changing it.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: { type: 'integer', minimum: 1 },
        status: { type: 'string', enum: ['draft', 'review', 'ready', 'posted'], description: POST_STATUS_GUIDANCE },
      },
      required: ['id', 'status'],
    },
  },
  {
    name: 'delete_post',
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false },
    description: 'Permanently delete a post by ID after checking workspace permissions and carousel references.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: { id: { type: 'integer', minimum: 1 } },
      required: ['id'],
    },
  },
  {
    name: 'list_accounts',
    annotations: { readOnlyHint: true },
    description: 'List connected social accounts and saved handles across your personal and team workspaces.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 200 },
        offset: { type: 'integer', minimum: 0 },
      },
    },
  },
  {
    name: 'list_outreach',
    annotations: { readOnlyHint: true },
    description: 'List brand outreach records. Optional status filter: sent, followup, followup2, replied, closed.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        status: { type: 'string', enum: ['sent', 'followup', 'followup2', 'replied', 'closed'] },
        limit: { type: 'integer', minimum: 1, maximum: 200 },
        offset: { type: 'integer', minimum: 0 },
      },
    },
  },
  {
    name: 'add_outreach',
    annotations: { readOnlyHint: false, destructiveHint: false },
    description: 'Add a brand outreach record while honoring persistent do-not-contact opt-outs.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        brand: { type: 'string' },
        from_account: { type: 'string' },
        date: { type: 'string' },
        status: { type: 'string', enum: ['sent', 'followup', 'followup2', 'replied', 'closed'] },
      },
      required: ['brand'],
    },
  },
  {
    name: 'analytics_summary',
    annotations: { readOnlyHint: true },
    description: 'Return the latest verified analytics snapshot (followers, reach, engagement, posts, source) for each platform+account.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 200 },
        offset: { type: 'integer', minimum: 0 },
      },
    },
  },
  {
    name: 'list_workspaces',
    annotations: { readOnlyHint: true },
    description: 'List your active workspaces and your role in each workspace.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 200 },
        offset: { type: 'integer', minimum: 0 },
      },
    },
  },
  {
    name: 'list_connections',
    annotations: { readOnlyHint: true },
    description: 'List active social connections (platform, handle, status, workspace). Provider tokens are never returned.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        workspace_id: { type: 'integer', minimum: 1 },
        limit: { type: 'integer', minimum: 1, maximum: 200 },
        offset: { type: 'integer', minimum: 0 },
      },
    },
  },
  {
    name: 'list_team_members',
    annotations: { readOnlyHint: true },
    description: 'List active workspace members and their roles for a workspace_id (emails masked for viewer/editor roles).',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        workspace_id: { type: 'integer', minimum: 1 },
        limit: { type: 'integer', minimum: 1, maximum: 200 },
        offset: { type: 'integer', minimum: 0 },
      },
      required: ['workspace_id'],
    },
  },
  {
    name: 'list_inbox',
    annotations: { readOnlyHint: true },
    description: 'List unified inbox comments and DMs logged in OmniSocial. Optional status filter: new, read, replied, closed.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        status: { type: 'string', enum: ['new', 'read', 'replied', 'closed'] },
        limit: { type: 'integer', minimum: 1, maximum: 200 },
        offset: { type: 'integer', minimum: 0 },
      },
    },
  },
  {
    name: 'update_post_result',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    description: 'Record confirmed reach, saves, or clicks on a post after verifying workspace permission.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: { type: 'integer', minimum: 1 },
        reach: { type: 'integer', minimum: 0 },
        saves: { type: 'integer', minimum: 0 },
        clicks: { type: 'integer', minimum: 0 },
      },
      required: ['id'],
    },
  },
  {
    name: 'publish_queue',
    annotations: { readOnlyHint: true },
    description: 'Inspect the publish queue: published attempts, copy-paste handoffs, delivery-verification holds, and failures.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 200 },
        offset: { type: 'integer', minimum: 0 },
      },
    },
  },
  {
    name: 'get_platform_schema',
    annotations: { readOnlyHint: true },
    description: 'Return channel capabilities, character limits, auth tier, direct connection fields, and platform_meta JSON Schema for a specific platform, or the full 27-platform catalog when platform is omitted.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        platform: { type: 'string', description: 'Optional platform ID, canonical name, or alias (e.g., wordpress, devto, bluesky, nostr, Instagram). Omit for full catalog.' },
      },
    },
  },

  // 16-26: 11 New Postiz-Parity & Zero-Trust Agentic Tools
  {
    name: 'get_post',
    annotations: { readOnlyHint: true },
    description: 'Return details, variants, platform_meta, and schedule information for a single post by ID.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: { id: { type: 'integer', minimum: 1 } },
      required: ['id'],
    },
  },
  {
    name: 'update_post',
    annotations: { readOnlyHint: false, destructiveHint: false },
    description: 'Update caption, first comment, media URL, schedule date/time, timezone, account, or platform_meta on an existing post.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: { type: 'integer', minimum: 1 },
        text: { type: 'string' },
        comment: { type: 'string' },
        media: { type: 'string' },
        account: { type: 'string' },
        date: { type: 'string' },
        time: { type: 'string' },
        timezone: { type: 'string' },
        platform_meta: { type: 'object' },
      },
      required: ['id'],
    },
  },
  {
    name: 'reschedule_post',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    description: 'Move a draft, review, or ready post to a new date, time, or IANA timezone. Already posted records cannot be rescheduled.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: { type: 'integer', minimum: 1 },
        date: { type: 'string' },
        time: { type: 'string' },
        timezone: { type: 'string' },
      },
      required: ['id', 'date'],
    },
  },
  {
    name: 'find_next_slot',
    annotations: { readOnlyHint: true },
    description: 'Find the next open publishing slot for a channel or platform respecting configured channel time slots and existing posts.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        workspace_id: { type: 'integer', minimum: 1 },
        channel_key: { type: 'string' },
        platform: { type: 'string' },
        account: { type: 'string' },
        timezone: { type: 'string' },
        lookahead_days: { type: 'integer', minimum: 1, maximum: 90 },
      },
    },
  },
  {
    name: 'list_channel_sets',
    annotations: { readOnlyHint: true },
    description: 'List saved workspace channel sets along with customer groups, signatures, and color tags.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        workspace_id: { type: 'integer', minimum: 1 },
      },
    },
  },
  {
    name: 'list_rss_feeds',
    annotations: { readOnlyHint: true },
    description: 'List configured RSS/Atom auto-post feeds, target channels, poll intervals, and seen item counts.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        workspace_id: { type: 'integer', minimum: 1 },
      },
    },
  },
  {
    name: 'create_rss_feed',
    annotations: { readOnlyHint: false, destructiveHint: false },
    description: 'Create an SSRF-validated RSS/Atom feed that drafts new items into open channel slots (draft or review status only).',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        workspace_id: { type: 'integer', minimum: 1 },
        name: { type: 'string' },
        url: { type: 'string' },
        channel_keys: { type: 'array', items: { type: 'string' } },
        template: { type: 'string' },
        target_status: { type: 'string', enum: ['draft', 'review'] },
        poll_interval_minutes: { type: 'integer', minimum: 15, maximum: 1440 },
      },
      required: ['name', 'url'],
    },
  },
  {
    name: 'list_webhooks',
    annotations: { readOnlyHint: true },
    description: 'List configured outbound HMAC-SHA256 webhooks and delivery statistics (signing secrets are never returned).',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        workspace_id: { type: 'integer', minimum: 1 },
      },
    },
  },
  {
    name: 'create_short_link',
    annotations: { readOnlyHint: false, destructiveHint: false },
    description: 'Create a tracked /r/:slug shortlink (or BYOK Dub/Short.io/Kutt/LinkDrip link) for a workspace.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        workspace_id: { type: 'integer', minimum: 1 },
        target_url: { type: 'string' },
        slug: { type: 'string' },
        post_id: { type: 'integer', minimum: 1 },
        provider: { type: 'string', enum: ['local', 'dub', 'shortio', 'kutt', 'linkdrip'] },
      },
      required: ['target_url'],
    },
  },
  {
    name: 'get_posting_streak',
    annotations: { readOnlyHint: true },
    description: 'Return current and longest confirmed posting streaks plus durable workflow job queue counts.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        workspace_id: { type: 'integer', minimum: 1 },
        timezone: { type: 'string' },
      },
    },
  },
  {
    name: 'get_agent_trust_status',
    annotations: { readOnlyHint: true },
    description: 'Inspect registered Ed25519 agent identities, live penalty trust scores, active delegations, and SHA-256 evidence chain integrity.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        workspace_id: { type: 'integer', minimum: 1 },
        agent_id: { type: 'string' },
        include_bundle: { type: 'boolean' },
      },
    },
  },
  ...COMPLETE_TOOLS,
]);
const WRITE_TOOL_NAMES = new Set(TOOLS.filter((t) => t.annotations.readOnlyHint !== true).map((t) => t.name));

// Shared strict validation helpers (preserving all Cycle 10-40 invariants in plain English)
const badChars = (s) => /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\u206A-\u206F\uFEFF\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s));
const hasVisible = (s) => /[^\s\p{M}\u00AD\u180E\u200C\u200D\u2800\u3164\uFE0E\uFE0F\uFFA0\u206A-\u206F\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s || ''));

const sliceGraphemes = (t, n) => {
  const s = String(t || '');
  if (n <= 0) return '';
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
  if (!seg) return [...s].slice(0, n).join('');
  let out = '';
  let c = 0;
  for (const part of seg.segment(s)) { if (c++ >= n) break; out += part.segment; }
  return out;
};

const graphemeCount = (s) => {
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
  return seg ? [...seg.segment(String(s || ''))].length : [...String(s || '')].length;
};

function checkPlatformLimit(platform, text, status) {
  if (!['ready', 'posted'].includes(status)) return;
  const n = platform === 'X (Twitter)'
    ? parseTweet(String(text || '')).weightedLength
    : graphemeCount(String(text || ''));
  if (PLATFORM_LIMITS[platform] && n > PLATFORM_LIMITS[platform]) {
    throw new Error(`${platform} limit is ${PLATFORM_LIMITS[platform]} characters; shorten the caption first.`);
  }
}

function reqString(v, max, label, preserve = false) {
  if (typeof v !== 'string' || !v.trim() || !hasVisible(v) || badChars(v) || v.length > max * 16) {
    throw new Error(`${label} is required and must contain visible text without disallowed control characters.`);
  }
  const out = preserve ? v : v.trim();
  if (graphemeCount(out) > max) throw new Error(`${label} exceeds the maximum length of ${max} characters.`);
  return out;
}

function optString(v, max, label, preserve = false) {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v !== 'string' || badChars(v) || v.length > max * 16) {
    throw new Error(`${label} must be a valid string without disallowed control characters.`);
  }
  if (v.trim() && !hasVisible(v.trim().replace(/^@+/, ''))) {
    throw new Error(`${label} must contain visible characters.`);
  }
  const out = preserve ? (hasVisible(v) ? v : '') : v.trim();
  if (graphemeCount(out) > max) throw new Error(`${label} exceeds the maximum length of ${max} characters.`);
  return out;
}

function optDate(v, label = 'date') {
  const s = optString(v, 20, label);
  if (!s) return '';
  const months = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  let y; let mo; let d; let m;
  if ((m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(s))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else if ((m = /^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})$/.exec(s))) { d = +m[1]; mo = +m[2]; y = +m[3]; }
  else if ((m = /^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?\s+(\d{4})$/i.exec(s)) && months[m[2].slice(0, 3).toLowerCase()]) {
    d = +m[1]; mo = months[m[2].slice(0, 3).toLowerCase()]; y = +m[3];
  } else if ((m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/i.exec(s)) && months[m[1].slice(0, 3).toLowerCase()]) {
    mo = months[m[1].slice(0, 3).toLowerCase()]; d = +m[2]; y = +m[3];
  } else throw new Error(`${label} must use YYYY-MM-DD format.`);
  const ds = `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const dt = new Date(`${ds}T00:00:00Z`);
  if (Number.isNaN(dt.getTime()) || dt.toISOString().slice(0, 10) !== ds) {
    throw new Error(`${label} is not a valid calendar date.`);
  }
  return ds;
}

function optTime(v) {
  const s = optString(v, 10, 'time');
  if (!s) return '';
  const namedMap = { noon: '12:00', '12 noon': '12:00', midday: '12:00', midnight: '00:00', '12 midnight': '00:00' };
  const namedKey = s.toLowerCase().replace(/\s+/g, ' ');
  if (Object.hasOwn(namedMap, namedKey)) return namedMap[namedKey];
  const m = /^(\d{1,2})(?:[:.hH]([0-5]\d))?(?::00)?\s*([AaPp])?[Mm]?$/.exec(s);
  if (!m || (m[2] === undefined && !m[3])) throw new Error('time must be in HH:MM format (00:00 to 23:59).');
  let h = Number(m[1]);
  if (m[3]) {
    if (h < 1 || h > 12) throw new Error('time must be in HH:MM format (00:00 to 23:59).');
    h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0);
  } else if (h > 23) {
    throw new Error('time must be in HH:MM format (00:00 to 23:59).');
  }
  return `${String(h).padStart(2, '0')}:${m[2] || '00'}`;
}

function optStatus(v, allowed, fallback) {
  if (v === undefined || v === null || v === '') return fallback;
  const lower = allowed.every((x) => x === x.toLowerCase());
  let s = typeof v === 'string' ? (lower ? v.trim().toLowerCase() : v.trim()) : '';
  if (!allowed.includes(s)) {
    const squash = (x) => String(x).toLowerCase().replace(/[\s_-]+/g, '');
    const alias = {
      followup: 'followup', followup1: 'followup', followup2: 'followup2',
      bulkpublish: 'bulkpublish', uploadpost: 'upload-post', hashtags: 'hashtag', templates: 'template',
      short: 'reel', shorts: 'reel', photo: 'post', image: 'post',
      inreview: 'review', scheduled: 'ready', published: 'posted',
      unread: 'new', done: 'closed', readytopost: 'ready', carouselpost: 'carousel',
      videopost: 'video', storypost: 'story', textpost: 'text',
      awaitingreview: 'review', manualentry: 'manual',
    };
    const hit = allowed.find((x) => squash(x) === squash(s))
      || (alias[squash(s)] && allowed.includes(alias[squash(s)]) ? alias[squash(s)] : null);
    if (hit) s = hit;
  }
  if (!allowed.includes(s)) {
    throw new Error(`Invalid status. Allowed values: ${allowed.join(', ')}.`);
  }
  return s;
}

const normHandle = (v) => {
  const s = String(v || '').trim();
  const m = /^(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|facebook\.com|fb\.com|linkedin\.com|youtube\.com|tiktok\.com|x\.com|twitter\.com|threads\.net|pinterest\.com|snapchat\.com|telegram\.org|t\.me|discord\.com|tumblr\.com)\/(?:in\/|company\/|channel\/|c\/)?@?([A-Za-z0-9._-]{1,60})\/?(?:[?#].*)?$/i.exec(s)
    || /^(?:https?:\/\/)?(?:www\.)?reddit\.com\/(u\/[A-Za-z0-9_-]{1,60})\/?(?:[?#].*)?$/i.exec(s)
    || /^(?:https?:\/\/)?(?:www\.)?bsky\.app\/profile\/@?([A-Za-z0-9._-]{1,60})\/?(?:[?#].*)?$/i.exec(s);
  if (m) return m[1].startsWith('u/') ? m[1] : `@${m[1]}`;
  return s.replace(/^@{2,}(?=\S)/, '@');
};

const badHandleShape = (v) => {
  if (typeof v !== 'string' || v.trim() === '') return false;
  const s = v.trim();
  if (/[?#\\:<>{}|`"]/.test(s)) return true;
  if (s.includes('/') && !/^u\/[^/]+$/i.test(s)) return true;
  if ((s.replace(/^@+/, '').match(/@/g) || []).length > 1) return true;
  return !/\s/.test(s) && /[;&=%()\[\]*!~^,]/.test(s);
};

function reqId(v) {
  if (typeof v === 'string' && /^\+?\d+(?:\.0+)?$/.test(v.trim())) v = Number(v.trim());
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 1000000000) {
    throw new Error('id must be a positive integer (1 to 1000000000).');
  }
  return v;
}

const numArg = (v) => {
  if (typeof v === 'string') {
    const t = v.trim().replace(/,/g, '').replace(/\s+/g, '');
    const m = /^(\d+(?:\.\d+)?)([kKmMbB])?$/.exec(t);
    if (m) {
      return Number(m[1]) * (m[2] ? { k: 1000, m: 1000000, b: 1000000000 }[m[2].toLowerCase()] : 1);
    }
  }
  return v;
};

function optOffset(v) {
  if (v === undefined || v === null) return 0;
  v = numArg(v);
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 1000000000) {
    throw new Error('offset must be an integer >= 0.');
  }
  return v;
}

function optLimit(v) {
  if (v === undefined || v === null) return 50;
  v = numArg(v);
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 200) {
    throw new Error('limit must be an integer between 1 and 200.');
  }
  return v;
}

function optUrl(v, label = 'media') {
  let s = optString(v, 500, label);
  const md = /^\[[^\]]*\]\(([^\s)]+)\)$/.exec(s)
    || /^<([^\s>]+)>$/.exec(s) || /^["']([^\s"']+)["']$/.exec(s);
  if (md) s = md[1];
  if (!s) return '';
  let u;
  const bare = s.startsWith('//')
    ? `https:${s}`
    : (!/^[A-Za-z][A-Za-z0-9+.-]*:(?!\d+(?:[/?#]|$))/.test(s)
      && /^(?:[A-Za-z0-9-]+\.)+(?:[A-Za-z]{2,}|xn--[A-Za-z0-9-]{2,})(?::\d+)?(?:[/?#].*)?$/.test(s)
      ? `https://${s}` : s);
  try { u = new URL(bare); } catch { throw new Error(`${label} must be a valid URL.`); }
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || s.includes('\\') || u.href.length > 500) {
    throw new Error(`${label} must be a public http/https URL (max 500 chars) without credentials.`);
  }
  return u.href;
}

const expiryLive = (v) => {
  if (!v) return true;
  const raw = String(v).trim();
  const dm = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (!dm) return false;
  const chk = new Date(Date.UTC(2000, +dm[2] - 1, +dm[3]));
  chk.setUTCFullYear(+dm[1]);
  if (chk.getUTCFullYear() !== +dm[1] || chk.getUTCMonth() !== +dm[2] - 1 || chk.getUTCDate() !== +dm[3]) return false;
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? `${raw}T23:59:59Z`
    : `${raw.replace(' ', 'T')}${/Z$|[+-]\d{2}:?\d{2}$/.test(raw) ? '' : 'Z'}`);
  return !Number.isNaN(d.getTime()) && d > new Date();
};

function postOut(r) {
  if (!r) return r;
  let parsedVariants = {};
  try {
    const v = JSON.parse(r.variants || '{}');
    if (v && typeof v === 'object' && !Array.isArray(v)) parsedVariants = v;
  } catch { parsedVariants = {}; }
  const variants = {};
  const variantLengths = {};
  for (const [k, v] of Object.entries(parsedVariants)) {
    if (typeof v !== 'string') continue;
    variants[k] = sliceGraphemes(v, 2000);
    variantLengths[k] = graphemeCount(v);
  }
  const { history, team_video_asset_id: _privateVideo, ...rest } = r;
  let parsedMeta = {};
  try {
    const pm = typeof r.platform_meta === 'string' ? JSON.parse(r.platform_meta || '{}') : r.platform_meta;
    if (pm && typeof pm === 'object' && !Array.isArray(pm)) parsedMeta = pm;
  } catch { parsedMeta = {}; }
  return {
    ...rest,
    text: sliceGraphemes(r.text, 2000),
    text_length: graphemeCount(r.text),
    comment: sliceGraphemes(r.comment, 500),
    comment_length: graphemeCount(r.comment || ''),
    variants,
    variant_lengths: variantLengths,
    platform_meta: parsedMeta,
    creation_method: r.creation_method || 'ui',
  };
}

function defaultScopesForRole(role) {
  if (role === 'owner' || role === 'admin') {
    return ['*'];
  }
  if (role === 'editor') {
    return [
      'post.read', 'post.draft', 'post.review', 'post.write', 'post.delete',
      'channel.read', 'analytics.read', 'queue.read',
      'rss.read', 'rss.write', 'webhook.read', 'shortlink.read', 'shortlink.write',
      'slot.read', 'trust.read', 'mcp.read', 'mcp.write',
    ];
  }
  return ['post.read', 'channel.read', 'analytics.read', 'queue.read', 'rss.read', 'webhook.read', 'shortlink.read', 'slot.read', 'trust.read', 'mcp.read'];
}

// What a key needs to read with a tool. Writes name their own right where they happen.
const READ_SCOPES = Object.freeze({
  list_posts: 'post.read', get_post: 'post.read', publish_queue: 'post.read',
  list_accounts: 'channel.read', list_connections: 'channel.read', list_channel_sets: 'channel.read',
  list_workspaces: 'mcp.read', list_team_members: 'mcp.read', list_outreach: 'mcp.read', list_inbox: 'mcp.read',
  analytics_summary: 'analytics.read', get_posting_streak: 'analytics.read', find_next_slot: 'slot.read',
  list_rss_feeds: 'rss.read', list_webhooks: 'webhook.read', get_agent_trust_status: 'trust.read',
});

function createMcpEngine(db, options = {}) {
  let _trustEngine = options.trustEngine || null;
  const getTrustEngine = () => {
    if (!_trustEngine) {
      if (typeof options.getTrustEngine === 'function') {
        _trustEngine = options.getTrustEngine();
      } else {
        _trustEngine = createAgentTrustEngine(db, {
          encryptionKey: options.encryptionKey,
          jwtSecret: options.jwtSecret,
          now: options.now,
        });
      }
    }
    return _trustEngine;
  };
  const getLedger = () => getTrustEngine().ledger;
  const fetchImpl = options.fetchImpl;
  const lookupImpl = options.lookupImpl;

  const pendingDelivery = (postId) => Boolean(db.prepare(
    `SELECT 1 FROM publish_queue WHERE post_id = ? AND detail LIKE '${VERIFY_DELIVERY_PREFIX}%' AND state IN ('queued', 'failed') LIMIT 1`
  ).get(postId));

  function liveRole(userId, workspaceId) {
    if (!workspaceId) return null;
    const row = db.prepare(
      "SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND status = 'active'"
    ).get(workspaceId, userId);
    return row ? row.role : null;
  }

  function workspaceForUser(userId, explicitWsId = null, memberRole = liveRole) {
    if (explicitWsId) {
      const role = memberRole(userId, explicitWsId);
      if (!role) throw new Error('Not a member of the requested workspace.');
      return explicitWsId;
    }
    const row = db.prepare(
      "SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' ORDER BY workspace_id ASC LIMIT 1"
    ).get(userId);
    return row ? row.workspace_id : null;
  }

  function bumpSync(userId) {
    try { db.prepare('UPDATE users SET sync_version = sync_version + 1 WHERE id = ?').run(userId); } catch { /* legacy */ }
  }

  function ensureLocalMcpAgent(workspaceId, userId) {
    if (!workspaceId) return null;
    const role = liveRole(userId, workspaceId);
    if (!role) return null;
    const name = `stdio-mcp-user-${userId}`;
    const existing = db.prepare(
      `SELECT id FROM agent_identities
       WHERE workspace_id = ? AND owner_user_id = ? AND agent_type = 'mcp_client'
         AND name = ? AND revoked_at IS NULL
       ORDER BY created_at DESC LIMIT 1`
    ).get(workspaceId, userId, name);
    if (existing) return existing.id;
    const issued = getTrustEngine().issueAgentIdentity({
      workspaceId,
      ownerUserId: userId,
      name,
      agentType: 'mcp_client',
      scopes: defaultScopesForRole(role),
      channelConstraints: ['*'],
      ttlDays: 90,
      serverManaged: true,
      autonomousPublishOptIn: role === 'owner' || role === 'admin',
    });
    return issued.agent.id;
  }

  function gateWriteAction({
    ctx,
    workspaceId,
    actionType,
    requiredScope,
    channelKey = null,
    intent = {},
    traceId,
  }) {
    const trustEngine = getTrustEngine();
    const ledger = trustEngine.ledger;
    if (ctx.tokenScopes && !scopeCovers(ctx.tokenScopes, requiredScope)) {
      throw new Error(`Trust Gate denied (scope_insufficient): requires "${requiredScope}".`);
    }
    // Only bind a workspace when the target record belongs to a workspace OR the caller is workspace-scoped (API key / OAuth).
    // Personal posts (workspaceId === null without ctx.agentId) stay on personal:${userId} so an editor role in another team workspace never blocks personal records.
    const wsId = workspaceId || (ctx.agentId ? (ctx.workspaceId || workspaceForUser(ctx.userId, null)) : null);

    // If an explicit agentId is bound (API key, OAuth2 token, HTTP signed client), ALWAYS enforce full Trust Gate!
    if (ctx.agentId) {
      if (!wsId) {
        throw new Error('Trust Gate denied action: missing workspace context for agent.');
      }
      const proof = ctx.identityProof || {
        mode: 'server_bridge',
        allowElevatedBridge: Boolean(ctx.allowElevatedBridge),
        nonce: crypto.randomBytes(12).toString('hex'),
      };
      const gate = trustEngine.verifyAndGateAction({
        workspaceId: wsId,
        agentId: ctx.agentId,
        actionType,
        requiredScope,
        channelKey,
        intent,
        identityProof: proof,
        delegationChain: ctx.delegationChain || null,
        traceId,
        autonomousOptIn: ctx.autonomousOptIn,
      });
      if (!gate.authorized) {
        if (wsId && ['scope_escalation', 'agent_revoked', 'revoked_delegation', 'trust_below_threshold'].includes(gate.reason)) {
          enqueueWebhookEvent(db, {
            workspaceId: wsId,
            eventType: 'agent.trust_alert',
            payload: { agent_id: ctx.agentId, action_type: actionType, reason: gate.reason, trace_id: traceId },
          });
        }
        const err = new Error(`Trust Gate denied ${actionType}: ${gate.reason || 'unauthorized'}`);
        err.trustDenied = true;
        err.gate = gate;
        throw err;
      }
      return { wsId, agentId: ctx.agentId, gate };
    }

    // Stdio or session MCP call with an active workspace: provision & gate through workspace mcp_client identity
    if (wsId) {
      const localAgentId = ensureLocalMcpAgent(wsId, ctx.userId);
      if (localAgentId) {
        const gate = trustEngine.verifyAndGateAction({
          workspaceId: wsId,
          agentId: localAgentId,
          actionType,
          requiredScope,
          channelKey,
          intent,
          identityProof: {
            mode: 'server_bridge',
            allowElevatedBridge: true,
            nonce: crypto.randomBytes(12).toString('hex'),
          },
          traceId,
        });
        if (!gate.authorized) {
          const err = new Error(`Trust Gate denied ${actionType}: ${gate.reason || 'unauthorized'}`);
          err.trustDenied = true;
          err.gate = gate;
          throw err;
        }
        return { wsId, agentId: localAgentId, gate };
      }
    }

    // Minimal personal-only DB fixture with no workspace rows yet: still commit SHA-256 evidence_ledger intent!
    const personalScope = `personal:${ctx.userId}`;
    const intentRecord = ledger.appendRecord({
      chainScope: personalScope,
      traceId,
      agentId: `mcp:user:${ctx.userId}`,
      actionType: `${actionType}.intent`,
      intent: { action_type: actionType, required_scope: requiredScope, channel_key: channelKey, payload: intent },
      authorizationProofHash: sha256Hex(`${personalScope}:${actionType}:${traceId}`),
      decision: 'ALLOW',
      outcome: null,
    });
    return { wsId: null, agentId: `mcp:user:${ctx.userId}`, gate: { evidenceRecord: intentRecord, traceId } };
  }

  function commitWriteOutcome(gateCtx, actionType, outcome, achieved = true) {
    if (!gateCtx) return;
    const traceId = gateCtx.gate && gateCtx.gate.traceId;
    const intentHash = gateCtx.gate && gateCtx.gate.evidenceRecord && gateCtx.gate.evidenceRecord.record_hash;
    try {
      const trustEngine = getTrustEngine();
      const ledger = trustEngine.ledger;
      if (gateCtx.wsId && gateCtx.agentId && !gateCtx.agentId.startsWith('mcp:user:')) {
        trustEngine.recordActionOutcome({
          workspaceId: gateCtx.wsId,
          agentId: gateCtx.agentId,
          actionType,
          intentRecordHash: intentHash,
          outcome,
          achieved,
          traceId,
        });
      } else {
        ledger.appendRecord({
          chainScope: gateCtx.wsId ? `ws:${gateCtx.wsId}` : `personal:${gateCtx.userId || 0}`,
          traceId: traceId || `trc_${crypto.randomBytes(8).toString('hex')}`,
          agentId: gateCtx.agentId || 'mcp',
          actionType: `${actionType}.outcome`,
          intent: { intent_record_hash: intentHash || null },
          authorizationProofHash: intentHash || sha256Hex(String(traceId || actionType)),
          decision: achieved ? 'SUCCEEDED' : 'FAILED',
          outcome,
        });
      }
    } catch { /* non-fatal post-commit outcome */ }
  }

  async function callTool(name, args = {}, ctx = {}) {
    const userId = Number(ctx.userId);
    if (!Number.isInteger(userId) || userId < 1) {
      throw new Error('Authenticated userId is required.');
    }
    if (!args || typeof args !== 'object' || Array.isArray(args)) {
      throw new Error('Tool arguments must be a JSON object.');
    }

    const toolDef = TOOLS.find((t) => t.name === name);
    if (!toolDef) {
      throw new Error(`Unknown MCP tool: ${sliceGraphemes(name, 60)}`);
    }
    const allowed = Object.keys(toolDef.inputSchema.properties || {});
    const unknown = Object.keys(args).filter((k) => !allowed.includes(k));
    if (unknown.length) {
      throw new Error(`Unsupported argument(s): ${unknown.map((k) => sliceGraphemes(k, 60)).join(', ')}. Allowed: ${allowed.join(', ') || 'none'}`);
    }

    // A key or an app login belongs to one workspace and has its own list of rights.
    if (ctx.tokenScopes && READ_SCOPES[name] && !scopeCovers(ctx.tokenScopes, READ_SCOPES[name])) {
      throw new Error(`Access denied (scope_insufficient): requires "${READ_SCOPES[name]}".`);
    }
    const onlyWs = ctx.tokenScopes && ctx.workspaceId ? Number(ctx.workspaceId) : null;
    const memberRole = (uid, ws) => (onlyWs && Number(ws) !== onlyWs ? null : liveRole(uid, ws));
    // An approval counts for what was approved. After a change by an editor the post goes back to review.
    const backToReviewAfterEditor = (post) => {
      if (post.status === 'ready' && post.workspace_id && memberRole(userId, post.workspace_id) === 'editor') {
        db.prepare("UPDATE posts SET status = 'review', approved_by = NULL WHERE id = ? AND status = 'ready'").run(post.id);
      }
    };
    const defaultWorkspaceIdForUser = (uid, ws = null) => workspaceForUser(uid, ws || onlyWs, memberRole);

    const startedMs = Date.now();
    const startedAt = new Date(startedMs).toISOString();
    const traceId = ctx.traceId || `trc_${crypto.randomBytes(8).toString('hex')}`;
    const inputHash = sha256Hex(JSON.stringify({ name, args }));
    const resolvedWsForSpan = ctx.workspaceId || defaultWorkspaceIdForUser(userId, null);

    let result;
    let spanStatus = 'ok';
    let spanErrors = [];
    let gateCtx = null;
    let gatedActionType = `mcp.${name}`;

    try {
      switch (name) {
        case 'list_posts': {
          const limit = optLimit(args.limit);
          const status = optStatus(args.status, POST_STATUSES, null);
          const offset = optOffset(args.offset);
          const visible = `((user_id = ? AND workspace_id IS NULL) OR workspace_id IN
            (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' AND workspace_id = COALESCE(?, workspace_id)))`;
          const cols = `id, user_id, platform, account, text, comment, media, variants, platform_meta,
            creation_method, date, time, status, recycle, workspace_id, author_id, approved_by,
            sort_order, result_reach, result_saves, result_clicks, created_at, updated_at,
            post_type, timezone, youtube_title`;
          const meta = status
            ? db.prepare(`SELECT id, date, time, timezone FROM posts WHERE ${visible} AND status = ?`).all(userId, userId, onlyWs, status)
            : db.prepare(`SELECT id, date, time, timezone FROM posts WHERE ${visible}`).all(userId, userId, onlyWs);
          meta.forEach((x) => { x._due = x.date ? postDueKarachi(x) : '9999-12-31 23:59'; });
          meta.sort((a, b) => (a._due < b._due ? -1 : a._due > b._due ? 1 : a.id - b.id));
          const pageIds = meta.slice(offset, offset + limit).map((x) => x.id);
          const byId = new Map();
          if (pageIds.length) {
            db.prepare(`SELECT ${cols} FROM posts WHERE id IN (${pageIds.map(() => '?').join(',')})`)
              .all(...pageIds).forEach((r) => byId.set(r.id, r));
          }
          result = pageIds.map((id) => byId.get(id)).filter(Boolean).map(postOut);
          break;
        }

        case 'get_post': {
          const id = reqId(args.id);
          const row = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
          if (!row) throw new Error('Post not found.');
          if (row.workspace_id) {
            if (!memberRole(userId, row.workspace_id)) throw new Error('Not authorized to view this workspace post.');
          } else if (row.user_id !== userId) {
            throw new Error('Post not found.');
          }
          result = postOut(row);
          break;
        }

        case 'create_post': {
          const platform = normalizePlatformName(reqString(args.platform, 40, 'platform'));
          if (!platform) throw new Error('Invalid platform name.');
          const text = reqString(args.text, 70000, 'text', true);
          const comment = optString(args.comment, 5000, 'comment', true);
          const media = optUrl(args.media);
          const date = optDate(args.date);
          const time = optTime(args.time);
          const status = optStatus(args.status, POST_STATUSES, 'draft');
          if (status === 'ready' && !date) throw new Error('A date is required when status is ready.');
          if (['ready', 'posted'].includes(status) && graphemeCount(comment) > Math.min(5000, PLATFORM_LIMITS[platform])) {
            throw new Error(`First comment must be at most ${Math.min(5000, PLATFORM_LIMITS[platform])} characters for ${platform}.`);
          }
          const account = normHandle(optString(args.account, 120, 'account'));
          if (/^@+$/.test(account)) throw new Error('account cannot consist only of @.');
          if (badHandleShape(account)) throw new Error('account must be a plain username/handle without ?, # or /.');
          if (/:\/\//.test(account) || /\.(com|net|org|io|social)\//i.test(account) || /^@?www\./i.test(account.trim())) {
            throw new Error('account must be a username handle, not a full profile URL.');
          }
          let recycle = args.recycle === undefined || args.recycle === null ? 0 : args.recycle;
          if (typeof recycle === 'string') {
            const key = recycle.trim().toLowerCase().replace(/\s+/g, ' ');
            const m = /^(0|7|14|30)(?:\s*days?)?$/.exec(key) || /^every\s+(7|14|30)\s+days?$/.exec(key);
            recycle = m ? Number(m[1]) : {
              none: 0, off: 0, never: 0, weekly: 7, fortnightly: 14, monthly: 30,
              'every week': 7, '1 week': 7, '2 weeks': 14, 'every month': 30, '1 month': 30,
            }[key];
          }
          if (![0, 7, 14, 30].includes(recycle)) throw new Error('recycle must be 0, 7, 14, or 30.');

          const variants = {};
          if (args.variants !== undefined && args.variants !== null) {
            if (typeof args.variants !== 'object' || Array.isArray(args.variants)) {
              throw new Error('variants must be an object mapping platform names to strings.');
            }
            for (const [rawK, v] of Object.entries(args.variants)) {
              const k = normalizePlatformName(rawK);
              if (!k || Object.hasOwn(variants, k) || typeof v !== 'string'
                  || badChars(v) || v.length > PLATFORM_LIMITS[k] * 16
                  || (k === 'X (Twitter)' ? parseTweet(v).weightedLength : graphemeCount(v)) > PLATFORM_LIMITS[k]
                  || (v.trim() !== '' && !hasVisible(v))) {
                throw new Error('Invalid variants: each platform may appear once and must fit within its character limit.');
              }
              variants[k] = v;
            }
          }
          const ownVariant = hasVisible(variants[platform])
            ? variants[platform]
            : (platform === 'LinkedIn Page' ? variants['LinkedIn Profile'] : '');
          checkPlatformLimit(platform, (typeof ownVariant === 'string' && ownVariant.trim()) ? ownVariant : text, status);

          const postType = optStatus(args.post_type, POST_TYPES, 'post');
          const timezone = (args.timezone === undefined || args.timezone === null || args.timezone === '')
            ? 'Asia/Karachi'
            : normalizeTimeZone(args.timezone);
          if (!timezone) throw new Error('timezone must be a valid IANA timezone name (e.g., Asia/Karachi or UTC).');
          const metaValidation = validatePlatformMeta(platform, args.platform_meta);
          if (!metaValidation.ok) throw new Error(metaValidation.error);
          if (platform === 'WhatsApp Business' && ['ready', 'posted'].includes(status)) {
            throw new Error('WhatsApp Business uses WhatsApp Inbox, not feed publishing.');
          }
          if (status === 'ready') {
            const clockIssue = postClock.problem(date, time || '09:00', timezone);
            if (clockIssue) throw new Error(clockIssue);
          }
          if (status === 'posted' && date && date > zonedToday(timezone)) {
            throw new Error('A posted record cannot have a future date.');
          }
          if (status === 'posted' && date && time && postDueKarachi({ date, time, timezone }) > karachiNowString()) {
            throw new Error('A posted record cannot have a future time.');
          }
          const finalDate = status === 'posted' && !date ? zonedToday(timezone) : date;
          const workspaceId = args.workspace_id !== undefined && args.workspace_id !== null ? reqId(args.workspace_id) : null;
          let approvedBy = null;
          if (workspaceId) {
            const role = memberRole(userId, workspaceId);
            if (!role || role === 'viewer') throw new Error('Not authorized to create posts in this workspace.');
            if (role === 'editor' && ['ready', 'posted'].includes(status)) {
              throw new Error('Editors can save draft or review posts; an admin or owner must mark them ready.');
            }
            if (status === 'ready') approvedBy = userId;
          }
          const postCount = workspaceId
            ? db.prepare('SELECT COUNT(*) AS n FROM posts WHERE workspace_id = ?').get(workspaceId).n
            : db.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND workspace_id IS NULL').get(userId).n;
          if (postCount >= 5000) throw new Error('Maximum limit of 5,000 posts reached.');

          const reqScope = status === 'posted' ? 'post.publish' : status === 'ready' ? 'post.ready' : status === 'review' ? 'post.review' : 'post.draft';
          const channelKey = account ? `${platform}:${account}` : platform;
          gatedActionType = 'post.create';
          gateCtx = gateWriteAction({
            ctx,
            workspaceId,
            actionType: gatedActionType,
            requiredScope: reqScope,
            channelKey,
            intent: { platform, account, status, date: finalDate, time, timezone, text_length: graphemeCount(text) },
            traceId,
          });
          gateCtx.userId = userId;

          const info = db.prepare(
            `INSERT INTO posts (user_id, platform, account, text, comment, media, date, time, status, workspace_id, author_id, approved_by, post_type, timezone, recycle, variants, platform_meta, creation_method, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'mcp',
               (SELECT MIN(100000000, COALESCE(MAX(sort_order), -1) + 1) FROM posts
                WHERE (? IS NOT NULL AND workspace_id = ?)
                   OR (? IS NULL AND user_id = ? AND workspace_id IS NULL)))`
          ).run(
            userId, platform, account, text, comment, media, finalDate, time, status,
            workspaceId, userId, approvedBy, postType, timezone, recycle,
            JSON.stringify(variants), metaValidation.json,
            workspaceId, workspaceId, workspaceId, userId
          );
          if (!workspaceId) bumpSync(userId);
          const created = postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(info.lastInsertRowid)));
          commitWriteOutcome(gateCtx, gatedActionType, { post_id: created.id, status: created.status }, true);
          if (workspaceId && status === 'review') {
            enqueueWebhookEvent(db, {
              workspaceId,
              eventType: 'post.review_requested',
              idempotencySuffix: `post:${created.id}:review`,
              payload: { post_id: created.id, platform, account, status },
            });
          }
          result = created;
          break;
        }

        case 'update_post': {
          const id = reqId(args.id);
          const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
          if (!existing) throw new Error('Post not found.');
          if (existing.workspace_id) {
            const role = memberRole(userId, existing.workspace_id);
            if (!role || role === 'viewer') throw new Error('Not authorized to edit posts in this workspace.');
            if (role === 'editor' && existing.author_id !== userId && existing.user_id !== userId) {
              throw new Error('Editors can only edit their own posts.');
            }
            if (role === 'editor' && existing.status === 'posted') throw new Error('Only an admin or owner can change a posted record.');
          } else if (existing.user_id !== userId) {
            throw new Error('Post not found.');
          }
          const nextText = args.text !== undefined ? reqString(args.text, 70000, 'text', true) : existing.text;
          const nextComment = args.comment !== undefined ? optString(args.comment, 5000, 'comment', true) : existing.comment;
          const nextMedia = args.media !== undefined ? optUrl(args.media) : existing.media;
          if (existing.team_video_asset_id && nextMedia) throw new Error(TEAM_VIDEO_CONFLICT);
          const nextAccount = args.account !== undefined ? normHandle(optString(args.account, 120, 'account')) : existing.account;
          if (/^@+$/.test(nextAccount) || badHandleShape(nextAccount)) {
            throw new Error('account must be a valid username handle.');
          }
          const nextDate = args.date !== undefined ? optDate(args.date) : existing.date;
          const nextTime = args.time !== undefined ? optTime(args.time) : existing.time;
          const nextTz = args.timezone !== undefined
            ? (normalizeTimeZone(args.timezone) || (() => { throw new Error('Invalid IANA timezone.'); })())
            : (existing.timezone || 'Asia/Karachi');
          let nextMetaJson = existing.platform_meta || '{}';
          if (args.platform_meta !== undefined) {
            const mv = validatePlatformMeta(existing.platform, args.platform_meta);
            if (!mv.ok) throw new Error(mv.error);
            nextMetaJson = mv.json;
          }
          checkPlatformLimit(existing.platform, nextText, existing.status);

          gatedActionType = 'post.update';
          gateCtx = gateWriteAction({
            ctx,
            workspaceId: existing.workspace_id,
            actionType: gatedActionType,
            requiredScope: existing.status === 'ready' ? 'post.ready' : 'post.draft',
            channelKey: nextAccount ? `${existing.platform}:${nextAccount}` : existing.platform,
            intent: { post_id: id, date: nextDate, time: nextTime, timezone: nextTz },
            traceId,
          });
          gateCtx.userId = userId;

          db.prepare(
            `UPDATE posts
             SET text = ?, comment = ?, media = ?, account = ?, date = ?, time = ?,
                 timezone = ?, platform_meta = ?, updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now')
             WHERE id = ?`
          ).run(nextText, nextComment, nextMedia, nextAccount, nextDate, nextTime, nextTz, nextMetaJson, id);
          backToReviewAfterEditor(existing);
          if (!existing.workspace_id) bumpSync(existing.user_id);
          const updated = postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(id));
          commitWriteOutcome(gateCtx, gatedActionType, { post_id: id }, true);
          result = updated;
          break;
        }

        case 'reschedule_post': {
          const id = reqId(args.id);
          const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
          if (!existing) throw new Error('Post not found.');
          if (existing.status === 'posted') {
            throw new Error('Cannot reschedule a post that is already marked posted.');
          }
          if (existing.workspace_id) {
            const role = memberRole(userId, existing.workspace_id);
            if (!role || role === 'viewer') throw new Error('Not authorized to reschedule posts in this workspace.');
            if (role === 'editor' && existing.author_id !== userId && existing.user_id !== userId) {
              throw new Error('Editors can only reschedule their own posts.');
            }
          } else if (existing.user_id !== userId) {
            throw new Error('Post not found.');
          }
          const nextDate = optDate(args.date);
          if (!nextDate) throw new Error('date is required in YYYY-MM-DD format.');
          const nextTime = args.time !== undefined ? optTime(args.time) : (existing.time || '09:00');
          const nextTz = args.timezone !== undefined
            ? (normalizeTimeZone(args.timezone) || (() => { throw new Error('Invalid IANA timezone.'); })())
            : (existing.timezone || 'Asia/Karachi');
          if (existing.status === 'ready') {
            const clockIssue = postClock.problem(nextDate, nextTime || '09:00', nextTz);
            if (clockIssue) throw new Error(clockIssue);
          }

          gatedActionType = 'post.reschedule';
          gateCtx = gateWriteAction({
            ctx,
            workspaceId: existing.workspace_id,
            actionType: gatedActionType,
            requiredScope: existing.status === 'ready' ? 'post.ready' : 'post.draft',
            channelKey: existing.account ? `${existing.platform}:${existing.account}` : existing.platform,
            intent: { post_id: id, date: nextDate, time: nextTime, timezone: nextTz },
            traceId,
          });
          gateCtx.userId = userId;

          db.prepare(
            `UPDATE posts SET date = ?, time = ?, timezone = ?, updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?`
          ).run(nextDate, nextTime, nextTz, id);
          backToReviewAfterEditor(existing);
          if (!existing.workspace_id) bumpSync(existing.user_id);
          const rescheduled = postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(id));
          commitWriteOutcome(gateCtx, gatedActionType, { post_id: id, date: nextDate, time: nextTime, timezone: nextTz }, true);
          result = rescheduled;
          break;
        }

        case 'update_post_status': {
          const id = reqId(args.id);
          const status = optStatus(args.status, POST_STATUSES, null);
          if (!status) throw new Error('status is required.');
          const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
          if (!existing) throw new Error('Post not found.');
          if (existing.workspace_id) {
            const role = memberRole(userId, existing.workspace_id);
            if (!role || role === 'viewer') throw new Error('Not authorized to modify posts in this workspace.');
            if (role === 'editor' && ['ready', 'posted'].includes(status)) {
              throw new Error('Editors cannot approve posts; an admin or owner must set ready or posted.');
            }
            if (role === 'editor' && existing.author_id !== userId && existing.user_id !== userId) {
              throw new Error('Editors can only modify their own posts.');
            }
            if (role === 'editor' && existing.status === 'posted' && status !== 'posted') {
              throw new Error('Only an admin or owner can revert a posted record.');
            }
          } else if (existing.user_id !== userId) {
            throw new Error('Post not found.');
          }
          if (existing.team_video_asset_id && status !== 'draft') throw new Error(TEAM_VIDEO_CONFLICT);
          if (['ready', 'posted'].includes(status) && hasCarouselReferences(db, id)) throw new Error(CAROUSEL_CONFLICT);
          if (existing.platform === 'WhatsApp Business' && ['ready', 'posted'].includes(status)) {
            throw new Error('WhatsApp Business uses WhatsApp Inbox, not feed publishing.');
          }
          if (status === 'posted' && existing.status !== 'posted' && pendingDelivery(id)) {
            throw new Error('Delivery is unconfirmed. Verify the original attempt before recording publication.');
          }
          if (status === 'ready' && !existing.date) throw new Error('Set a schedule date before marking a post ready.');
          if (status === 'ready') {
            const clockIssue = postClock.problem(existing.date, existing.time || '09:00', existing.timezone || 'Asia/Karachi');
            if (clockIssue) throw new Error(clockIssue);
          }
          let variantText = '';
          try {
            const vv = JSON.parse(existing.variants || '{}') || {};
            variantText = hasVisible(vv[existing.platform]) ? vv[existing.platform]
              : (existing.platform === 'LinkedIn Page' ? vv['LinkedIn Profile'] : '') || '';
          } catch { variantText = ''; }
          checkPlatformLimit(existing.platform, (variantText && variantText.trim()) ? variantText : existing.text, status);
          if (['ready', 'posted'].includes(status) && PLATFORM_LIMITS[existing.platform]
              && graphemeCount(existing.comment || '') > Math.min(5000, PLATFORM_LIMITS[existing.platform])) {
            throw new Error('First comment exceeds the platform character limit.');
          }
          if (status === 'posted' && existing.date && existing.date > zonedToday(existing.timezone)) {
            throw new Error('A posted record cannot have a future date.');
          }
          if (status === 'posted' && existing.date && existing.time && postDueKarachi(existing) > karachiNowString()) {
            throw new Error('A posted record cannot have a future time.');
          }

          const reqScope = status === 'posted' ? 'post.publish' : status === 'ready' ? 'post.ready' : status === 'review' ? 'post.review' : 'post.draft';
          gatedActionType = 'post.update_status';
          gateCtx = gateWriteAction({
            ctx,
            workspaceId: existing.workspace_id,
            actionType: gatedActionType,
            requiredScope: reqScope,
            channelKey: existing.account ? `${existing.platform}:${existing.account}` : existing.platform,
            intent: { post_id: id, from_status: existing.status, to_status: status },
            traceId,
          });
          gateCtx.userId = userId;

          const postedDate = status === 'posted' && !existing.date ? zonedToday(existing.timezone) : existing.date;
          db.prepare(
            `UPDATE posts SET status = ?, date = ?,
               approved_by = CASE WHEN ? = 'ready' AND workspace_id IS NOT NULL THEN ? WHEN ? IN ('draft', 'review') THEN NULL ELSE approved_by END,
               updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?`
          ).run(status, postedDate, status, userId, status, id);
          if (!existing.workspace_id) bumpSync(existing.user_id);
          const updated = postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(id));
          commitWriteOutcome(gateCtx, gatedActionType, { post_id: id, status }, true);
          if (existing.workspace_id && status === 'review') {
            enqueueWebhookEvent(db, {
              workspaceId: existing.workspace_id,
              eventType: 'post.review_requested',
              payload: { post_id: id, platform: existing.platform, status },
            });
          } else if (existing.workspace_id && status === 'ready' && existing.status === 'review') {
            enqueueWebhookEvent(db, {
              workspaceId: existing.workspace_id,
              eventType: 'post.approved',
              payload: { post_id: id, platform: existing.platform, approved_by: userId },
            });
          }
          result = updated;
          break;
        }

        case 'delete_post': {
          const id = reqId(args.id);
          const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
          if (!existing) throw new Error('Post not found.');
          if (existing.workspace_id) {
            const role = memberRole(userId, existing.workspace_id);
            const mine = existing.author_id === userId || existing.user_id === userId;
            if (!role || role === 'viewer' || (role === 'editor' && !mine)) {
              throw new Error('Not authorized to delete this post.');
            }
          } else if (existing.user_id !== userId) {
            throw new Error('Post not found.');
          }
          gatedActionType = 'post.delete';
          gateCtx = gateWriteAction({
            ctx,
            workspaceId: existing.workspace_id,
            actionType: gatedActionType,
            requiredScope: 'post.delete',
            channelKey: existing.account ? `${existing.platform}:${existing.account}` : existing.platform,
            intent: { post_id: id, platform: existing.platform },
            traceId,
          });
          gateCtx.userId = userId;

          const deleted = db.prepare(
            `DELETE FROM posts WHERE id = ? AND NOT EXISTS (
               SELECT 1 FROM post_carousel_references WHERE post_id = posts.id AND references_json <> '[]')`
          ).run(id);
          if (!deleted.changes) throw new Error(CAROUSEL_CONFLICT);
          if (!existing.workspace_id) bumpSync(existing.user_id);
          commitWriteOutcome(gateCtx, gatedActionType, { post_id: id, deleted: true }, true);
          result = { ok: true };
          break;
        }

        case 'list_accounts': {
          const rows = db.prepare(
            `SELECT * FROM (
               SELECT 0 AS sort_group, c.platform, c.handle, c.id AS sort_id,
                      c.status AS raw_status, c.provider, c.workspace_id,
                      c.connected_at, c.token_expires_at,
                      NULL AS note, NULL AS legacy_connected
               FROM social_connections c
               JOIN workspace_members m ON m.workspace_id = c.workspace_id
               WHERE m.user_id = ? AND m.status = 'active' AND m.workspace_id = COALESCE(?, m.workspace_id)
               UNION ALL
               SELECT 1, a.platform, a.handle, a.id,
                      '', NULL, NULL, NULL, NULL, a.note, a.connected
               FROM accounts a
               WHERE a.user_id = ? AND NOT EXISTS (
                 SELECT 1 FROM social_connections c
                 JOIN workspace_members m ON m.workspace_id = c.workspace_id
                 WHERE m.user_id = ? AND m.status = 'active' AND m.workspace_id = COALESCE(?, m.workspace_id)
                   AND c.platform = a.platform
                   AND omni_norm(c.handle) = omni_norm(a.handle))
             ) ORDER BY sort_group, platform, handle, sort_id LIMIT ? OFFSET ?`
          ).all(userId, onlyWs, userId, userId, onlyWs, optLimit(args.limit), optOffset(args.offset));
          result = rows.map((r) => {
            if (r.sort_group === 0) {
              const live = r.raw_status === 'connected' && expiryLive(r.token_expires_at);
              return {
                platform: r.platform,
                handle: r.handle,
                status: r.raw_status === 'connected' && !live ? 'reconnect_needed' : r.raw_status,
                provider: r.provider,
                workspace_id: r.workspace_id,
                connected_at: r.connected_at,
                token_expires_at: r.token_expires_at,
                source: 'connection',
                connected: live ? 1 : 0,
              };
            }
            return {
              platform: r.platform,
              handle: r.handle,
              note: r.note,
              connected: r.legacy_connected,
              status: r.legacy_connected ? 'connected' : 'disconnected',
              source: 'accounts',
            };
          });
          break;
        }

        case 'list_workspaces': {
          result = db.prepare(
            `SELECT w.id, w.name, w.owner_id, m.role FROM workspaces w
             JOIN workspace_members m ON m.workspace_id = w.id
             WHERE m.user_id = ? AND m.status = 'active' AND w.id = COALESCE(?, w.id) ORDER BY w.id LIMIT ? OFFSET ?`
          ).all(userId, onlyWs, optLimit(args.limit), optOffset(args.offset));
          break;
        }

        case 'list_connections': {
          const wsId = args.workspace_id !== undefined && args.workspace_id !== null ? reqId(args.workspace_id) : null;
          const rows = db.prepare(
            `SELECT c.id, c.workspace_id, c.provider, c.platform, c.handle, c.status,
                    c.token_expires_at, c.connected_at, c.last_checked_at
             FROM social_connections c
             JOIN workspace_members m ON m.workspace_id = c.workspace_id
             WHERE m.user_id = ? AND m.status = 'active' AND c.workspace_id = COALESCE(?, c.workspace_id) ${wsId ? 'AND c.workspace_id = ?' : ''}
             ORDER BY c.platform, c.handle, c.id LIMIT ? OFFSET ?`
          ).all(...(wsId ? [userId, onlyWs, wsId] : [userId, onlyWs]), optLimit(args.limit), optOffset(args.offset));
          result = rows.map((r) => {
            const live = r.status === 'connected' && expiryLive(r.token_expires_at);
            return {
              ...r,
              connected: live ? 1 : 0,
              status: r.status === 'connected' && !live ? 'reconnect_needed' : r.status,
            };
          });
          break;
        }

        case 'list_team_members': {
          const wsId = reqId(args.workspace_id);
          const myRole = memberRole(userId, wsId);
          if (!myRole) throw new Error('Not authorized to view members of this workspace.');
          const rows = db.prepare(
            `SELECT m.id, m.user_id, m.email, m.role, m.status, m.accepted_at, u.name
             FROM workspace_members m LEFT JOIN users u ON u.id = m.user_id
             WHERE m.workspace_id = ? ORDER BY m.id LIMIT ? OFFSET ?`
          ).all(wsId, optLimit(args.limit), optOffset(args.offset));
          result = !['admin', 'owner'].includes(myRole)
            ? rows.map((m) => (m.user_id === userId ? m : { ...m, email: m.email ? m.email.replace(/^[^@]+/, '•••') : m.email }))
            : rows;
          break;
        }

        case 'list_outreach': {
          const status = optStatus(args.status, OUTREACH_STATUSES, null);
          const limit = optLimit(args.limit);
          const offset = optOffset(args.offset);
          const rows = status
            ? db.prepare('SELECT * FROM outreach WHERE user_id = ? AND status = ? ORDER BY date DESC, id DESC LIMIT ? OFFSET ?').all(userId, status, limit, offset)
            : db.prepare('SELECT * FROM outreach WHERE user_id = ? ORDER BY date DESC, id DESC LIMIT ? OFFSET ?').all(userId, limit, offset);
          result = rows.map((r) => {
            try { return { ...r, status_dates: JSON.parse(r.status_dates || '{}') }; }
            catch { return { ...r, status_dates: {} }; }
          });
          break;
        }

        case 'add_outreach': {
          const brand = normHandle(reqString(args.brand, 120, 'brand'));
          if (/^@+$/.test(brand)) throw new Error('brand cannot consist only of @.');
          const fromAccount = normHandle(optString(args.from_account, 60, 'from_account'));
          if (/^@+$/.test(fromAccount)) throw new Error('from_account cannot consist only of @.');
          if (badHandleShape(fromAccount) || (brand.trim().startsWith('@') && badHandleShape(brand))) {
            throw new Error('brand and from_account must be plain usernames without ?, # or /.');
          }
          if (/:\/\//.test(brand) || /\.(com|net|org|io|social)\//i.test(brand)
              || /^@?www\./i.test(brand.trim()) || /^@?www\./i.test(fromAccount.trim())
              || /:\/\//.test(fromAccount) || /\.(com|net|org|io|social)\//i.test(fromAccount)) {
            throw new Error('brand and from_account must be usernames, not profile URLs.');
          }
          const date = optDate(args.date);
          const status = optStatus(args.status, OUTREACH_STATUSES, 'sent');
          const key = String(brand).trim().replace(/^@+/, '').replace(/\s+/g, ' ').normalize('NFC').toLowerCase();
          if (!['closed', 'replied'].includes(status)
              && db.prepare('SELECT 1 FROM outreach_opt_outs WHERE user_id = ? AND brand_key = ?').get(userId, key)) {
            throw new Error('Do not contact: this brand has opted out.');
          }
          if (db.prepare('SELECT id FROM outreach WHERE user_id = ? AND omni_norm(brand) = omni_norm(?)').get(userId, brand)) {
            throw new Error('This brand already exists in outreach.');
          }
          if (date && date > karachiToday()) throw new Error('Outreach date cannot be in the future.');
          const statusDate = date || karachiToday();
          if (db.prepare('SELECT COUNT(*) AS n FROM outreach WHERE user_id = ?').get(userId).n >= 5000) {
            throw new Error('Maximum limit of 5,000 outreach records reached.');
          }

          gatedActionType = 'outreach.add';
          gateCtx = gateWriteAction({
            ctx,
            workspaceId: null,
            actionType: gatedActionType,
            requiredScope: 'outreach.write',
            intent: { brand, from_account: fromAccount, status, date: statusDate },
            traceId,
          });
          gateCtx.userId = userId;

          const info = db.prepare(
            'INSERT INTO outreach (user_id, brand, from_account, date, status, status_date, status_dates) VALUES (?, ?, ?, ?, ?, ?, ?)'
          ).run(userId, brand, fromAccount, statusDate, status, statusDate, JSON.stringify({ sent: statusDate, [status]: statusDate }));
          bumpSync(userId);
          const addedOut = db.prepare('SELECT * FROM outreach WHERE id = ?').get(Number(info.lastInsertRowid));
          commitWriteOutcome(gateCtx, gatedActionType, { outreach_id: addedOut.id, brand }, true);
          try { result = { ...addedOut, status_dates: JSON.parse(addedOut.status_dates || '{}') }; }
          catch { result = { ...addedOut, status_dates: {} }; }
          break;
        }

        case 'analytics_summary': {
          result = db.prepare(
            `SELECT s.* FROM stats s WHERE s.user_id = ? AND s.platform != ''
               AND s.date != '' AND s.date <= ? AND s.id = (
                 SELECT id FROM stats WHERE user_id = s.user_id AND platform = s.platform
                   AND omni_norm(account) = omni_norm(s.account) AND date != '' AND date <= ?
                 ORDER BY date DESC, id DESC LIMIT 1)
             ORDER BY s.platform, omni_norm(s.account), s.id LIMIT ? OFFSET ?`
          ).all(userId, karachiToday(), karachiToday(), optLimit(args.limit), optOffset(args.offset));
          break;
        }

        case 'list_inbox': {
          const status = optStatus(args.status, ['new', 'read', 'replied', 'closed'], null);
          const limit = optLimit(args.limit);
          const offset = optOffset(args.offset);
          const inboxRows = status
            ? db.prepare('SELECT * FROM inbox_messages WHERE user_id = ? AND status = ? ORDER BY id DESC LIMIT ? OFFSET ?').all(userId, status, limit, offset)
            : db.prepare('SELECT * FROM inbox_messages WHERE user_id = ? ORDER BY id DESC LIMIT ? OFFSET ?').all(userId, limit, offset);
          result = inboxRows.map((r) => ({
            ...r,
            message: sliceGraphemes(r.message, 500),
            message_length: graphemeCount(r.message || ''),
            reply: sliceGraphemes(r.reply, 500),
            reply_length: graphemeCount(r.reply || ''),
          }));
          break;
        }

        case 'update_post_result': {
          const id = reqId(args.id);
          const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
          if (!existing) throw new Error('Post not found.');
          if (existing.workspace_id) {
            const role = memberRole(userId, existing.workspace_id);
            if (!role || role === 'viewer') {
              throw new Error('Not authorized to update post results in this workspace.');
            }
            if (role === 'editor' && existing.author_id !== userId && existing.user_id !== userId) {
              throw new Error('Editors can only record results on their own posts.');
            }
          } else if (existing.user_id !== userId) {
            throw new Error('Post not found.');
          }
          const num = (v, label) => {
            if (v === undefined || v === null) return null;
            v = numArg(v);
            if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 1000000000000) {
              throw new Error(`${label} must be an integer between 0 and 1000000000000.`);
            }
            return v;
          };
          const reach = num(args.reach, 'reach');
          const saves = num(args.saves, 'saves');
          const clicks = num(args.clicks, 'clicks');
          if (reach === null && saves === null && clicks === null) {
            throw new Error('Provide at least one metric: reach, saves, or clicks.');
          }

          gatedActionType = 'post.update_result';
          gateCtx = gateWriteAction({
            ctx,
            workspaceId: existing.workspace_id,
            actionType: gatedActionType,
            requiredScope: 'post.draft',
            channelKey: existing.account ? `${existing.platform}:${existing.account}` : existing.platform,
            intent: { post_id: id, reach, saves, clicks },
            traceId,
          });
          gateCtx.userId = userId;

          const resultRole = existing.workspace_id ? memberRole(userId, existing.workspace_id) : null;
          const toReview = existing.workspace_id && resultRole === 'editor'
            && existing.status === 'ready'
            && ((reach !== null && reach !== existing.result_reach)
              || (saves !== null && saves !== existing.result_saves)
              || (clicks !== null && clicks !== existing.result_clicks));
          db.prepare(
            `UPDATE posts SET
               result_reach = COALESCE(?, result_reach),
               result_saves = COALESCE(?, result_saves),
               result_clicks = COALESCE(?, result_clicks),
               status = CASE WHEN ? THEN 'review' ELSE status END,
               approved_by = CASE WHEN ? THEN NULL ELSE approved_by END,
               updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?`
          ).run(reach, saves, clicks, toReview ? 1 : 0, toReview ? 1 : 0, id);
          if (!existing.workspace_id) bumpSync(existing.user_id);
          const updated = postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(id));
          commitWriteOutcome(gateCtx, gatedActionType, { post_id: id, reach, saves, clicks }, true);
          result = updated;
          break;
        }

        case 'publish_queue': {
          const limit = args.limit === undefined || args.limit === null ? 50 : optLimit(args.limit);
          const offset = optOffset(args.offset);
          result = db.prepare(
            `SELECT q.id, q.state, q.detail, q.due_at, q.post_id, q.processed_at, p.platform, p.text AS text, p.variants AS variants, p.youtube_title
             FROM publish_queue q JOIN posts p ON p.id = q.post_id
             WHERE (q.user_id = ? AND p.workspace_id IS NULL) OR p.workspace_id IN
               (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' AND role != 'viewer' AND workspace_id = COALESCE(?, workspace_id))
             ORDER BY q.id DESC LIMIT ? OFFSET ?`
          ).all(userId, userId, onlyWs, limit, offset).map((r) => {
            const eff = effectiveText(r);
            const { variants, ...rest } = r;
            return { ...rest, text: sliceGraphemes(eff, 280), text_length: graphemeCount(eff) };
          });
          break;
        }

        case 'get_platform_schema': {
          if (args.platform !== undefined && args.platform !== null && args.platform !== '') {
            if (typeof args.platform !== 'string') throw new Error('platform must be a string.');
            const spec = getChannelSpec(args.platform);
            if (!spec) throw new Error(`Unknown platform: ${sliceGraphemes(args.platform, 60)}`);
            result = { ok: true, version: 1, platform: spec };
          } else {
            result = { ok: true, version: 1, platforms: getCatalogPayload() };
          }
          break;
        }

        case 'find_next_slot': {
          const wsId = defaultWorkspaceIdForUser(userId, args.workspace_id ? reqId(args.workspace_id) : null);
          const platform = args.platform ? normalizePlatformName(String(args.platform)) : '';
          if (args.platform && !platform) throw new Error('Invalid platform name.');
          const channelKey = typeof args.channel_key === 'string' ? args.channel_key.trim() : '';
          if (!channelKey && !platform) throw new Error('Provide channel_key or platform.');
          const timezone = args.timezone ? normalizeTimeZone(String(args.timezone)) : 'Asia/Karachi';
          if (!timezone) throw new Error('Invalid IANA timezone.');
          const lookaheadDays = args.lookahead_days !== undefined ? Math.min(90, Math.max(1, Number(args.lookahead_days) || 30)) : 30;
          result = {
            ok: true,
            ...findNextOpenSlot(db, {
              workspaceId: wsId,
              userId: wsId ? null : userId,
              channelKey: channelKey || platform,
              platform,
              account: typeof args.account === 'string' ? args.account.trim() : '',
              timezone,
              fromUtc: new Date(Date.now() + 60000),
              lookaheadDays,
            }),
          };
          break;
        }

        case 'list_channel_sets': {
          const wsId = defaultWorkspaceIdForUser(userId, args.workspace_id ? reqId(args.workspace_id) : null);
          if (!wsId) {
            result = { ok: true, workspace_id: null, channel_sets: [], customers: [], signatures: [], tags: [] };
            break;
          }
          const channelSets = db.prepare('SELECT id, workspace_id, name, description, channels_json FROM channel_sets WHERE workspace_id = ? ORDER BY id DESC')
            .all(wsId).map((r) => ({ id: r.id, workspace_id: r.workspace_id, name: r.name, description: r.description, channels: JSON.parse(r.channels_json || '[]') }));
          const customers = db.prepare('SELECT id, workspace_id, name, color, notes FROM customers WHERE workspace_id = ? ORDER BY name ASC').all(wsId);
          const signatures = db.prepare('SELECT id, workspace_id, name, content, auto_add, is_default FROM signatures WHERE workspace_id = ? ORDER BY id DESC')
            .all(wsId).map((s) => ({ ...s, auto_add: Boolean(s.auto_add), is_default: Boolean(s.is_default) }));
          const tags = db.prepare('SELECT id, workspace_id, name, color FROM tags WHERE workspace_id = ? ORDER BY name ASC').all(wsId);
          result = { ok: true, workspace_id: wsId, channel_sets: channelSets, customers, signatures, tags };
          break;
        }

        case 'list_rss_feeds': {
          const wsId = defaultWorkspaceIdForUser(userId, args.workspace_id ? reqId(args.workspace_id) : null);
          result = { ok: true, workspace_id: wsId, feeds: wsId ? listRssFeeds(db, wsId) : [] };
          break;
        }

        case 'create_rss_feed': {
          const wsId = defaultWorkspaceIdForUser(userId, args.workspace_id ? reqId(args.workspace_id) : null);
          if (!wsId) throw new Error('An active workspace is required to create an RSS feed.');
          const role = memberRole(userId, wsId);
          if (!role || role === 'viewer') throw new Error('Editor, admin, or owner role required to create RSS feeds.');

          gatedActionType = 'rss.create_feed';
          gateCtx = gateWriteAction({
            ctx,
            workspaceId: wsId,
            actionType: gatedActionType,
            requiredScope: 'rss.write',
            intent: { name: args.name, url: args.url, target_status: args.target_status || 'draft' },
            traceId,
          });
          gateCtx.userId = userId;

          const feed = createRssFeed(db, {
            workspaceId: wsId,
            userId,
            name: args.name,
            url: args.url,
            channelKeys: args.channel_keys,
            template: args.template,
            targetStatus: args.target_status || 'draft',
            pollIntervalMinutes: args.poll_interval_minutes || 60,
          });
          commitWriteOutcome(gateCtx, gatedActionType, { feed_id: feed.id }, true);
          result = { ok: true, feed };
          break;
        }

        case 'list_webhooks': {
          const wsId = defaultWorkspaceIdForUser(userId, args.workspace_id ? reqId(args.workspace_id) : null);
          result = { ok: true, workspace_id: wsId, webhooks: wsId ? listWebhooks(db, wsId) : [] };
          break;
        }

        case 'create_short_link': {
          const wsId = defaultWorkspaceIdForUser(userId, args.workspace_id ? reqId(args.workspace_id) : null);
          if (!wsId) throw new Error('An active workspace is required to create a shortlink.');
          const role = memberRole(userId, wsId);
          if (!role || role === 'viewer') throw new Error('Editor, admin, or owner role required to create shortlinks.');

          gatedActionType = 'shortlink.create';
          gateCtx = gateWriteAction({
            ctx,
            workspaceId: wsId,
            actionType: gatedActionType,
            requiredScope: 'shortlink.write',
            intent: { target_url: args.target_url, slug: args.slug || null, provider: args.provider || 'local' },
            traceId,
          });
          gateCtx.userId = userId;

          const shortLink = await createShortLink(db, {
            workspaceId: wsId,
            postId: args.post_id ? reqId(args.post_id) : null,
            targetUrl: args.target_url,
            slug: args.slug || null,
            provider: args.provider || 'local',
            baseOrigin: ctx.baseOrigin || '',
            fetchImpl,
            lookupImpl,
          });
          commitWriteOutcome(gateCtx, gatedActionType, { short_link_id: shortLink.id, slug: shortLink.slug }, true);
          result = { ok: true, short_link: shortLink };
          break;
        }

        case 'get_posting_streak': {
          const wsId = defaultWorkspaceIdForUser(userId, args.workspace_id ? reqId(args.workspace_id) : null);
          const tz = args.timezone ? (normalizeTimeZone(String(args.timezone)) || 'Asia/Karachi') : 'Asia/Karachi';
          const today = zonedToday(tz);
          const rows = wsId
            ? db.prepare("SELECT DISTINCT date FROM posts WHERE workspace_id = ? AND status = 'posted' AND date != '' ORDER BY date DESC").all(wsId)
            : db.prepare("SELECT DISTINCT date FROM posts WHERE user_id = ? AND workspace_id IS NULL AND status = 'posted' AND date != '' ORDER BY date DESC").all(userId);
          const dates = rows.map((r) => r.date).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
          const dateSet = new Set(dates);
          const postedToday = dateSet.has(today);
          let currentStreak = 0;
          let cursor = postedToday ? today : addDaysToIsoDate(today, -1);
          while (cursor && dateSet.has(cursor)) {
            currentStreak += 1;
            cursor = addDaysToIsoDate(cursor, -1);
          }
          let longestStreak = 0;
          const asc = [...dateSet].sort();
          let run = 0;
          for (let i = 0; i < asc.length; i++) {
            if (i === 0 || asc[i] === addDaysToIsoDate(asc[i - 1], 1)) run += 1;
            else run = 1;
            if (run > longestStreak) longestStreak = run;
          }
          let workflowJobsSummary = { total: 0, pending: 0, dead_letter: 0 };
          try {
            const store = createJobStore(db);
            const all = store.listJobs({ workspaceId: wsId || undefined, limit: 100 });
            workflowJobsSummary = {
              total: all.total,
              pending: all.jobs.filter((j) => j.state === 'pending').length,
              dead_letter: all.jobs.filter((j) => j.state === 'dead_letter').length,
            };
          } catch { /* ignore */ }
          result = {
            ok: true,
            workspace_id: wsId,
            timezone: tz,
            current_streak: currentStreak,
            longest_streak: longestStreak,
            total_posted_days: dates.length,
            posted_today: postedToday,
            last_posted_date: dates[0] || null,
            workflow_jobs: workflowJobsSummary,
          };
          break;
        }

        case 'get_agent_trust_status': {
          const trustEngine = getTrustEngine();
          const ledger = trustEngine.ledger;
          const wsId = defaultWorkspaceIdForUser(userId, args.workspace_id ? reqId(args.workspace_id) : null);
          const chainScope = wsId ? `ws:${wsId}` : `personal:${userId}`;
          const chain = ledger.verifyChain(chainScope);
          const agents = wsId ? trustEngine.listAgentIdentities(wsId) : [];
          const filteredAgents = args.agent_id ? agents.filter((a) => a.id === args.agent_id) : agents;
          const delegations = wsId ? trustEngine.listDelegations(wsId, { includeRevoked: false }) : [];
          result = {
            ok: true,
            workspace_id: wsId,
            chain_scope: chainScope,
            evidence_chain: chain,
            agents: filteredAgents,
            active_delegations_count: delegations.length,
            ...(args.include_bundle ? { compliance_bundle: ledger.exportComplianceBundle(chainScope) } : {}),
          };
          break;
        }
        case 'omnisocial_ai': result = await completeLogic.ownAi(args.task, args); break;
        case 'omnisocial_team_roles': result = { ok: true, ...completeLogic.roleMatrix() }; break;
        case 'omnisocial_whatsapp_plan': result = { ok: true, plan: completeLogic.WHATSAPP_PLAN }; break;
        case 'omnisocial_listening_score': result = { ok: true, mentions: (args.mentions || []).map((x) => ({ ...x, ...completeLogic.scoreMention(x.text) })) }; break;
        case 'omnisocial_competitor_analysis': result = { ok: true, ...completeLogic.competitorLayout(args.competitors || [], []) }; break;
        case 'omnisocial_publish_now':
        case 'omnisocial_dm_reply':
        case 'omnisocial_inbox_all':
        case 'omnisocial_live_analytics':
        case 'omnisocial_schedule_report':
          result = { ok: false, code: 'not_connected', message: 'Provider/account not connected yet — use /api/complete with connected deps at deploy. No fake success.' }; break;


        default:
          throw new Error(`Unknown MCP tool: ${sliceGraphemes(name, 60)}`);
      }
    } catch (err) {
      spanStatus = 'error';
      spanErrors = [String((err && err.message) || err).slice(0, 300)];
      if (gateCtx && !err.trustDenied) {
        commitWriteOutcome(gateCtx, gatedActionType, { error: spanErrors[0] }, false);
      }
      if (err.message==='omni_team_review_required'||err.message==='omni_team_review_locked') {
        const { REVIEW_REQUIRED,REVIEW_LOCKED }=require('./team-review-policy');
        throw new Error(err.message.endsWith('locked')?REVIEW_LOCKED:REVIEW_REQUIRED);
      }
      throw err;
    } finally {
      try {
        getTrustEngine().recordTraceSpan({
          traceId,
          workspaceId: resolvedWsForSpan,
          agentId: ctx.agentId || (gateCtx && gateCtx.agentId) || `mcp:user:${userId}`,
          step: `mcp.tools.call:${name}`,
          model: 'deterministic',
          latencyMs: Date.now() - startedMs,
          inputHash,
          toolsCalled: [name],
          errors: spanErrors,
          status: spanStatus,
          startedAt,
          completedAt: new Date().toISOString(),
        });
      } catch { /* non-fatal span log */ }
    }

    return result;
  }

  async function handleJsonRpc(msg, ctx = {}) {
    if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
      return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Request must be a JSON-RPC 2.0 object.' } };
    }
    const { id, method, params } = msg;
    const reply = (res) => ({ jsonrpc: '2.0', id, result: res });
    const fail = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
    if (id === undefined) return null; // notification
    if (msg.jsonrpc !== '2.0'
        || !(typeof id === 'string' || (typeof id === 'number' && Number.isInteger(id)) || id === null)
        || typeof method !== 'string' || !method) {
      return {
        jsonrpc: '2.0',
        id: (typeof id === 'string' || (typeof id === 'number' && Number.isInteger(id))) ? id : null,
        error: { code: -32600, message: 'Invalid JSON-RPC 2.0 envelope.' },
      };
    }
    if (params !== undefined && (!params || typeof params !== 'object' || Array.isArray(params))) {
      return fail(-32602, 'params must be a JSON object.');
    }

    try {
      if (method === 'initialize') {
        const requested = params && params.protocolVersion;
        const protocolVersion = SUPPORTED_PROTOCOLS.includes(requested)
          ? requested
          : SUPPORTED_PROTOCOLS[SUPPORTED_PROTOCOLS.length - 1];
        return reply({
          protocolVersion,
          capabilities: { tools: {}, resources: {} },
          serverInfo: { name: 'omnisocial', version: '2.0.0' },
        });
      }
      if (method === 'ping') return reply({});
      if (method === 'tools/list') return reply({ tools: TOOLS });
      if (method === 'resources/list') return reply({ resources: listWidgetResources() });
      if (method === 'resources/read') {
        if (!params || typeof params.uri !== 'string' || !params.uri.trim()) {
          return fail(-32602, 'resources/read requires a string uri.');
        }
        const need = { 'ui://omni/analytics': 'analytics.read', 'ui://omni/trust-ledger': 'trust.read' }[params.uri] || 'post.read';
        if (ctx.tokenScopes && !scopeCovers(ctx.tokenScopes, need)) return fail(-32602, `Insufficient scope: requires "${need}".`);
        const widgetRes = readWidgetResource(params.uri, {
          onlyWs: ctx.tokenScopes && ctx.workspaceId ? Number(ctx.workspaceId) : null,
          db,
          userId: ctx.userId,
          workspaceId: ctx.workspaceId || null,
          catalog: getCatalogPayload(),
          trustEngine: getTrustEngine(),
          ledger: getLedger(),
        });
        return reply(widgetRes);
      }
      if (method === 'tools/call') {
        if (!params || typeof params.name !== 'string' || !params.name) {
          return fail(-32602, 'tools/call requires a tool name.');
        }
        if (params.arguments !== undefined
            && (!params.arguments || typeof params.arguments !== 'object' || Array.isArray(params.arguments))) {
          return fail(-32602, 'Tool arguments must be a JSON object.');
        }
        const out = await callTool(params.name, params.arguments || {}, ctx);
        return reply({ content: [{ type: 'text', text: JSON.stringify(out, null, 2) }] });
      }
      return fail(-32601, `Unknown method: ${sliceGraphemes(method, 60)}`);
    } catch (e) {
      return reply({ content: [{ type: 'text', text: `Error: ${e.message}` }], isError: true });
    }
  }

  return Object.freeze({
    TOOLS,
    WRITE_TOOL_NAMES,
    SUPPORTED_PROTOCOLS,
    getTrustEngine,
    getLedger,
    callTool,
    handleJsonRpc,
    listWidgetResources,
    readWidgetResource,
  });
}

module.exports = {
  TOOLS,
  WRITE_TOOL_NAMES,
  SUPPORTED_PROTOCOLS,
  POST_STATUS_GUIDANCE,
  PLATFORMS: PLATFORM_NAMES,
  createMcpEngine,
  checkPlatformLimit,
  sliceGraphemes,
  graphemeCount,
  postOut,
};
