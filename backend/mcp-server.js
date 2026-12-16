#!/usr/bin/env node
const { parseTweet } = require('./vendor/x-text.js');
const postClock = require('./vendor/post-clock');
const { automatedDeliveryIssue } = require('./vendor/post-media');
// OmniSocial MCP server (stdio, JSON-RPC 2.0)
// AI tools ko posts/accounts/outreach ka access deta hai, seedha SQLite se.
// Chalao: node mcp-server.js   (OMNI_USER_ID env se user select hota hai, default 1)
require('./src/load-env').loadEnv(); // Cycle 12 (327): .env ka DATABASE_PATH/OMNI_USER_ID yahan bhi lagta hai
const { openDb } = require('./src/db');
const { hasCarouselReferences, CONFLICT: CAROUSEL_CONFLICT } = require('./src/carousel-references');
const { karachiToday, POST_TIMEZONES, zonedToday, postDueKarachi, karachiNowString, effectiveText, VERIFY_DELIVERY_PREFIX } = require('./src/scheduler'); // Cycle 32 (807) // Cycle 15 (399) + Cycle 27 (692)
const pendingDelivery = (postId) => Boolean(db.prepare(
  `SELECT 1 FROM publish_queue WHERE post_id = ? AND detail LIKE '${VERIFY_DELIVERY_PREFIX}%' AND state IN ('queued', 'failed') LIMIT 1`
).get(postId));

const db = openDb();
// Cycle 11 (297): '1e2'/'0x1' Number() se doosra user nahi khulta
const rawUserId = String(process.env.OMNI_USER_ID || '1').trim();
const USER_ID = /^\d+$/.test(rawUserId) ? Number(rawUserId) : NaN;
if (!Number.isInteger(USER_ID) || USER_ID < 1 || USER_ID > 1000000000) {
  console.error('OmniSocial MCP: OMNI_USER_ID positive integer ho, maslan OMNI_USER_ID=1');
  process.exit(1);
}

// Issue 72: user khud nahi banta. Ghalat OMNI_USER_ID par saaf error.
// Pehli setup ke liye jaan boojh kar OMNI_CREATE_USER=1 lagao, tabhi banta hai.
if (!db.prepare('SELECT id FROM users WHERE id = ?').get(USER_ID)) {
  if (process.env.OMNI_CREATE_USER !== '1') {
    console.error(`OmniSocial MCP: OMNI_USER_ID=${USER_ID} wala user nahi mila. `
      + 'Backend mein pehle register karo aur sahi id do, '
      + 'ya pehli setup ke liye OMNI_CREATE_USER=1 lagao.');
    process.exit(1);
  }
  const crypto = require('crypto');
  const { hashPassword } = require('./src/auth');
  const email = String(process.env.OMNI_USER_EMAIL || 'owner@omnisocial.local').trim().toLowerCase();
  // Cycle 14 (391): ghalat/duplicate email par lamba stack nahi, aur
  // naye user ka personal workspace bhi banta hai (warna team khali thi)
  // Cycle 23 (597): local/domain tukron ki asal had yahan bhi hai
  const emailPartsOk = email.length <= 254
    && /^[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(email)
    && email.lastIndexOf('@') <= 64
    && email.slice(email.lastIndexOf('@') + 1).split('.').every((x) => x.length <= 63)
    && (/^[A-Za-z]{2,63}$/.test(email.split('.').pop())
      || /^xn--[A-Za-z0-9-]{2,59}$/i.test(email.split('.').pop())); // Cycle 38 (932)
  if (!emailPartsOk) { // Cycle 21 (549)
    console.error('OmniSocial MCP: OMNI_USER_EMAIL sahi email ho');
    process.exit(1);
  }
  try {
    // Cycle 21 (549): user aur personal workspace aik saath bantay
    // hain; workspace gir jaye to adhoora user peeche nahi rehta
    db.exec('SAVEPOINT mcp_bootstrap_user');
    try {
      db.prepare('INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)')
        .run(USER_ID, email, hashPassword(crypto.randomBytes(24).toString('hex')), 'Owner');
      require('./src/connect-team').ensureWorkspace(db, USER_ID);
      db.exec('RELEASE mcp_bootstrap_user');
    } catch (e2) {
      db.exec('ROLLBACK TO mcp_bootstrap_user');
      db.exec('RELEASE mcp_bootstrap_user');
      throw e2;
    }
  } catch (e) {
    console.error('OmniSocial MCP: user nahi bana, ye email pehle se hai ya database band hai');
    process.exit(1);
  }
}

// Explain printed statuses where the client chooses one, before any write.
const POST_STATUS_GUIDANCE = 'Draft saves work without scheduling. Review is an internal marker; it does not notify reviewers. Ready requires a date and can be picked up by a configured scheduler. Posted only records an already confirmed publication; it does not send a post.';

const TOOLS = [
  {
    name: 'list_posts',
    annotations: { readOnlyHint: true }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'List Personal posts and posts from your Team workspaces. Optionally filter by status. Text and variants are previews of up to 2,000 characters; the first comment preview is up to 500. Length fields report the full lengths.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { status: { type: 'string', enum: ['draft', 'review', 'ready', 'posted'] }, limit: { type: 'integer', minimum: 1, maximum: 200 }, offset: { type: 'integer', minimum: 0 } } },
  },
  {
    name: 'create_post',
    annotations: { readOnlyHint: false, destructiveHint: false }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'Save a post record. By default this creates a Personal draft. Set workspace_id for a Team post; editors can save Draft or Review. Confirm the workspace, account and intended status in your client before saving.',
    inputSchema: {
      type: 'object', additionalProperties: false,
      properties: {
        platform: { type: 'string' }, text: { type: 'string' }, comment: { type: 'string' },
        media: { type: 'string' }, date: { type: 'string' }, time: { type: 'string' },
        account: { type: 'string' }, workspace_id: { type: 'integer', minimum: 1 },
        status: { type: 'string', enum: ['draft', 'review', 'ready', 'posted'], description: POST_STATUS_GUIDANCE },
        post_type: { type: 'string', enum: ['post', 'reel', 'story', 'carousel', 'video', 'text'] },
        recycle: { type: 'integer', enum: [0, 7, 14, 30] },
        variants: { type: 'object', additionalProperties: { type: 'string' } },
        timezone: { type: 'string', enum: POST_TIMEZONES },
      },
      required: ['platform', 'text'],
    },
  },
  {
    name: 'update_post_status',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'Change the status of an existing post without editing its caption or sending it. A status change can also update approval or dates. Confirm the exact record and intended status in your client before changing it.',
    inputSchema: {
      type: 'object', additionalProperties: false,
      properties: { id: { type: 'integer', minimum: 1 }, status: { type: 'string', enum: ['draft', 'review', 'ready', 'posted'], description: POST_STATUS_GUIDANCE } },
      required: ['id', 'status'],
    },
  },
  {
    name: 'delete_post',
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false }, // Cycle 26 (680) + Cycle 31 (789): doosri dafa delete par Post nahi mili ata hai, idempotent kehna jhoot tha
    description: 'Post delete karo id se.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { id: { type: 'integer', minimum: 1 } }, required: ['id'] },
  },
  {
    name: 'list_accounts',
    annotations: { readOnlyHint: true }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'Social accounts aur un ka connected status list karo.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { limit: { type: 'integer', minimum: 1, maximum: 200 }, offset: { type: 'integer', minimum: 0 } } }, // Cycle 18 (486)
  },
  {
    name: 'list_outreach',
    annotations: { readOnlyHint: true }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'Brand outreach list karo. status filter optional: sent, followup, followup2, replied, closed.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { status: { type: 'string', enum: ['sent', 'followup', 'followup2', 'replied', 'closed'] }, limit: { type: 'integer', minimum: 1, maximum: 200 }, offset: { type: 'integer', minimum: 0 } } }, // Cycle 17 (460)
  },
  {
    name: 'add_outreach',
    annotations: { readOnlyHint: false, destructiveHint: false }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'Naya brand outreach record add karo.',
    inputSchema: {
      type: 'object', additionalProperties: false,
      properties: { brand: { type: 'string' }, from_account: { type: 'string' }, date: { type: 'string' }, status: { type: 'string', enum: ['sent', 'followup', 'followup2', 'replied', 'closed'] } },
      required: ['brand'],
    },
  },
  {
    name: 'analytics_summary',
    annotations: { readOnlyHint: true }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'Har platform+account ka sab se taza record do: followers, reach, engagement, posts, source.', // Cycle 31 (787): 4 Instagram account alag record hain, description sach hai
    inputSchema: { type: 'object', additionalProperties: false, properties: { limit: { type: 'integer', minimum: 1, maximum: 200 }, offset: { type: 'integer', minimum: 0 } } }, // Cycle 19 (515)
  },
  {
    name: 'list_workspaces',
    annotations: { readOnlyHint: true }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'Mere workspaces aur har aik mein mera role list karo.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { limit: { type: 'integer', minimum: 1, maximum: 200 }, offset: { type: 'integer', minimum: 0 } } }, // Cycle 19 (515)
  },
  {
    name: 'list_connections',
    annotations: { readOnlyHint: true }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'Social connections list karo: platform, handle, status, workspace. Token kabhi nahi ata.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { workspace_id: { type: 'integer', minimum: 1 }, limit: { type: 'integer', minimum: 1, maximum: 200 }, offset: { type: 'integer', minimum: 0 } } }, // Cycle 18 (486)
  },
  {
    name: 'list_team_members',
    annotations: { readOnlyHint: true }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'Workspace ke members aur un ke role list karo. workspace_id lazmi hai.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { workspace_id: { type: 'integer', minimum: 1 }, limit: { type: 'integer', minimum: 1, maximum: 200 }, offset: { type: 'integer', minimum: 0 } }, required: ['workspace_id'] }, // Cycle 18 (486)
  },
  {
    name: 'list_inbox',
    annotations: { readOnlyHint: true }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'Unified inbox ke messages list karo: comments/DM jo tool mein likhay gaye. status filter optional: new, read, replied, closed.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { status: { type: 'string', enum: ['new', 'read', 'replied', 'closed'] }, limit: { type: 'integer', minimum: 1, maximum: 200 }, offset: { type: 'integer', minimum: 0 } } }, // Cycle 17 (460)
  },
  {
    name: 'update_post_result',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'Posted post ka result likho: reach, saves, clicks (jo number milein).',
    inputSchema: {
      type: 'object', additionalProperties: false,
      properties: { id: { type: 'integer', minimum: 1 }, reach: { type: 'integer', minimum: 0 },
        saves: { type: 'integer', minimum: 0 }, clicks: { type: 'integer', minimum: 0 } },
      required: ['id'],
    },
  },
  {
    name: 'publish_queue',
    annotations: { readOnlyHint: true }, // Cycle 26 (680): parhna hai ya badalna, client ko saaf pata ho
    description: 'Publish queue ka haal: kya publish hua, kya copy-paste mein gaya, kya fail.',
    inputSchema: { type: 'object', additionalProperties: false, properties: { limit: { type: 'integer', minimum: 1, maximum: 200 }, offset: { type: 'integer', minimum: 0 } } }, // Cycle 17 (460)
  },
];

// Sakht validation: ghalat type/date/time/status chup chaap default nahi banta, error milta hai
const POST_STATUSES = ['draft', 'review', 'ready', 'posted'];
const OUTREACH_STATUSES = ['sent', 'followup', 'followup2', 'replied', 'closed'];

const PLATFORMS = ["Instagram", "Facebook Page", "Facebook Group", "LinkedIn Profile", "LinkedIn Page", "YouTube", "TikTok", "X (Twitter)", "Threads", "Pinterest", "Snapchat", "WhatsApp Business", "Telegram Channel", "Discord", "Reddit", "Google Business Profile", "Bluesky", "Mastodon", "Tumblr"];
const PLATFORM_ALIASES = { facebook: 'Facebook Page', fb: 'Facebook Page', linkedin: 'LinkedIn Profile', li: 'LinkedIn Profile', 'linkedin profile': 'LinkedIn Profile', 'linkedin page': 'LinkedIn Page', 'facebook page': 'Facebook Page', 'facebook group': 'Facebook Group', instagram: 'Instagram', ig: 'Instagram', insta: 'Instagram', youtube: 'YouTube', yt: 'YouTube', tiktok: 'TikTok', tt: 'TikTok', x: 'X (Twitter)', twitter: 'X (Twitter)', 'x (twitter)': 'X (Twitter)', threads: 'Threads', pinterest: 'Pinterest', snapchat: 'Snapchat', telegram: 'Telegram Channel', 'telegram channel': 'Telegram Channel', whatsapp: 'WhatsApp Business', 'whatsapp business': 'WhatsApp Business', discord: 'Discord', reddit: 'Reddit', googlebusiness: 'Google Business Profile', 'google business': 'Google Business Profile', 'google business profile': 'Google Business Profile', 'x twitter': 'X (Twitter)', 'you tube': 'YouTube', 'tik tok': 'TikTok', 'whats app': 'WhatsApp Business', 'whats app business': 'WhatsApp Business', 'linked in': 'LinkedIn Profile', 'linked in profile': 'LinkedIn Profile', 'linked in page': 'LinkedIn Page', 'face book': 'Facebook Page', 'face book page': 'Facebook Page', 'face book group': 'Facebook Group', 'fb page': 'Facebook Page', 'fb group': 'Facebook Group', 'li profile': 'LinkedIn Profile', 'li page': 'LinkedIn Page', bluesky: 'Bluesky', mastodon: 'Mastodon', tumblr: 'Tumblr' }; // Cycle 21 (551) + Cycle 37 (897)
const normPlatform = (v) => { // Cycle 25 (653): constructor alias nahi hai
  // Cycle 39 (940): @instagram / instagram.com / x.com bhi wahi hai
  const dom39 = { 'instagram.com': 'instagram', 'facebook.com': 'facebook',
    'fb.com': 'fb', 'linkedin.com': 'linkedin', 'youtube.com': 'youtube',
    'youtu.be': 'youtube', 'tiktok.com': 'tiktok', 'x.com': 'x',
    'twitter.com': 'twitter', 'threads.net': 'threads',
    'pinterest.com': 'pinterest', 'snapchat.com': 'snapchat',
    'whatsapp.com': 'whatsapp', 'telegram.org': 'telegram', 't.me': 'telegram',
    'discord.com': 'discord', 'reddit.com': 'reddit', 'bsky.app': 'bluesky',
    'mastodon.social': 'mastodon', 'tumblr.com': 'tumblr' };
  let pre39 = String(v || '').trim().toLowerCase().replace(/^@+/, '').replace(/\.+$/, '');
  pre39 = pre39.replace(/^https?:\/\//, '').replace(/^www\./, ''); // Cycle 40 (962)
  if (Object.hasOwn(dom39, pre39.split('/')[0])) pre39 = pre39.split('/')[0];
  if (Object.hasOwn(dom39, pre39)) pre39 = dom39[pre39];
  const key = pre39.replace(/[()]/g, ' ').replace(/[\s\-_/]+/g, ' ').trim(); // Cycle 37 (898) + Cycle 38 (918)
  return PLATFORMS.find((x) => x.toLowerCase().replace(/[()]/g, ' ').replace(/[\s\-_/]+/g, ' ').trim() === key)
    || (Object.hasOwn(PLATFORM_ALIASES, key) ? PLATFORM_ALIASES[key] : null);
};
const badChars = (s) => /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\u206A-\u206F\uFEFF\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s)); // Cycle 25 (656)
const PLATFORM_LIMITS = { Instagram: 2200, 'Facebook Page': 63206, 'Facebook Group': 63206,
  'LinkedIn Profile': 3000, 'LinkedIn Page': 3000, YouTube: 5000, TikTok: 2200,
  'X (Twitter)': 280, Threads: 500, Pinterest: 500, Snapchat: 250,
  'WhatsApp Business': 4096, 'Telegram Channel': 4096, Discord: 2000,
  Reddit: 40000, 'Google Business Profile': 1500, Bluesky: 300, Mastodon: 500, Tumblr: 4096 };
function checkPlatformLimit(platform, text, status) {
  // Cycle 14 (381): ready/posted post platform limit se lambi nahi
  if (!['ready', 'posted'].includes(status)) return;
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
  const n = platform === 'X (Twitter)' ? parseTweet(String(text || '')).weightedLength : (seg ? [...seg.segment(String(text || ''))].length : [...String(text || '')].length);
  if (PLATFORM_LIMITS[platform] && n > PLATFORM_LIMITS[platform]) {
    throw new Error(`${platform} ki limit ${PLATFORM_LIMITS[platform]} characters hai, caption chhota karo`);
  }
}
// Cycle 22 (580): preview grapheme par kat-ti hai
const sliceGraphemes = (t, n) => { // Cycle 33 (819): lazy katai
  const s = String(t || '');
  if (n <= 0) return '';
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
  if (!seg) return [...s].slice(0, n).join('');
  let out = '', c = 0;
  for (const part of seg.segment(s)) { if (c++ >= n) break; out += part.segment; }
  return out;
};
const graphemeCount = (s) => { // Cycle 17 (467)
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
  return seg ? [...seg.segment(s)].length : [...s].length;
};
const hasVisible = (s) => /[^\s\p{M}\u00AD\u180E\u200C\u200D\u2800\u3164\uFE0E\uFE0F\uFFA0\u206A-\u206F\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s || '')); // Cycle 30 (753)
function reqString(v, max, label, preserve = false) {
  if (typeof v !== 'string' || !v.trim() || !hasVisible(v) || badChars(v) || v.length > max * 16) throw new Error(`${label} lazmi hai, khali ya ajeeb harf wala nahi ho sakta`); // Cycle 25 (656) + Cycle 28 (713) + Cycle 30 (753)
  const out = preserve ? v : v.trim(); // Cycle 31 (780): caption spaces asal hain
  if (graphemeCount(out) > max) throw new Error(`${label} bohat lamba hai (max ${max})`);
  return out;
}
function optString(v, max, label, preserve = false) {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v !== 'string' || badChars(v) || v.length > max * 16) throw new Error(`${label} text hona chahiye, ajeeb harf nahi`); // Cycle 25 (656) + Cycle 28 (713)
  // Cycle 31 (788): na-dikhne wala comment/account/from yahan bhi
  // rukta hai, '@' ke peeche sirf ZWJ handle nahi hai.
  if (v.trim() && !hasVisible(v.trim().replace(/^@+/, ''))) {
    throw new Error(`${label} mein dikhne wala text likho`);
  }
  const out = preserve ? (hasVisible(v) ? v : '') : v.trim(); // Cycle 31 (780)
  if (graphemeCount(out) > max) throw new Error(`${label} bohat lamba hai (max ${max})`); // Cycle 17 (467)
  return out;
}
function optDate(v, label = 'date') {
  const s = optString(v, 20, label);
  if (!s) return '';
  // Cycle 39 (937): 2026-2-3, 3/2/2026, 3 Feb 2026 bhi asal hai
  const months39 = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  let y, mo, d, m;
  if ((m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(s))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else if ((m = /^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})$/.exec(s))) { d = +m[1]; mo = +m[2]; y = +m[3]; }
  else if ((m = /^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?\s+(\d{4})$/i.exec(s)) // Cycle 40 (960)
      && months39[m[2].slice(0, 3).toLowerCase()]) {
    d = +m[1]; mo = months39[m[2].slice(0, 3).toLowerCase()]; y = +m[3];
  } else if ((m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/i.exec(s)) // Cycle 40 (960)
      && months39[m[1].slice(0, 3).toLowerCase()]) {
    mo = months39[m[1].slice(0, 3).toLowerCase()]; d = +m[2]; y = +m[3];
  } else throw new Error(`${label} YYYY-MM-DD mein do`);
  const ds = String(y).padStart(4, '0') + '-' + String(mo).padStart(2, '0')
    + '-' + String(d).padStart(2, '0');
  const dt = new Date(ds + 'T00:00:00Z');
  if (isNaN(dt) || dt.toISOString().slice(0, 10) !== ds) throw new Error(`${label} asal tareekh nahi hai`);
  return ds;
}
function optTime(v) {
  const s = optString(v, 10, 'time');
  if (!s) return '';
  const namedMap = { noon: '12:00', '12 noon': '12:00', midday: '12:00',
    midnight: '00:00', '12 midnight': '00:00' };
  const namedKey = s.toLowerCase().replace(/\s+/g, ' ');
  if (Object.hasOwn(namedMap, namedKey)) return namedMap[namedKey]; // Cycle 40 (961)
  const m = /^(\d{1,2})(?:[:.hH]([0-5]\d))?(?::00)?\s*([AaPp])?[Mm]?$/.exec(s); // Cycle 38 (922) + Cycle 39 (938): 9pm, 9.00, 21h00
  if (!m || (m[2] === undefined && !m[3])) throw new Error('time HH:MM mein do (00:00 se 23:59)');
  let h = Number(m[1]);
  if (m[3]) { if (h < 1 || h > 12) throw new Error('time HH:MM mein do (00:00 se 23:59)'); h = h % 12 + (/p/i.test(m[3]) ? 12 : 0); }
  else if (h > 23) throw new Error('time HH:MM mein do (00:00 se 23:59)');
  return String(h).padStart(2, '0') + ':' + (m[2] || '00');
}
function optStatus(v, allowed, fallback) {
  if (v === undefined || v === null || v === '') return fallback;
  // Cycle 37 (903): baray harf/space wala asal status bhi chalta hai
  const lower = allowed.every((x) => x === x.toLowerCase());
  let s = typeof v === 'string' ? (lower ? v.trim().toLowerCase() : v.trim()) : '';
  if (allowed.includes('Asia/Karachi') && typeof v === 'string') { // Cycle 38 (920)
    const key = v.trim().toLowerCase().replace(/\s*\/\s*/g, '/').replace(/[\s-]+/g, '_');
    const aliases = { pkt: 'Asia/Karachi', karachi: 'Asia/Karachi', dubai: 'Asia/Dubai',
      london: 'Europe/London', nyc: 'America/New_York', new_york: 'America/New_York',
      los_angeles: 'America/Los_Angeles', la: 'America/Los_Angeles', gmt: 'UTC',
      // Cycle 39 (941): offset wala naam bhi asal timezone hai
      'utc+5': 'Asia/Karachi', 'utc+05:00': 'Asia/Karachi',
      'gmt+5': 'Asia/Karachi', pakistan_time: 'Asia/Karachi',
      'utc+4': 'Asia/Dubai', 'utc+04:00': 'Asia/Dubai', 'utc+0': 'UTC',
      karachi_pakistan: 'Asia/Karachi', dubai_uae: 'Asia/Dubai', // Cycle 40 (963)
      london_uk: 'Europe/London', new_york_usa: 'America/New_York',
      los_angeles_usa: 'America/Los_Angeles' };
    s = allowed.find((x) => x.toLowerCase() === key
      || x.toLowerCase().replace('/', '_') === key) || aliases[key] || s; // Cycle 40 (963)
  }
  // Cycle 39 (939): follow-up, Bulk Publish, short jaisi shaklein
  if (!allowed.includes(s)) {
    const squash39 = (x) => String(x).toLowerCase().replace(/[\s_-]+/g, '');
    const alias39 = { followup: 'followup', followup1: 'followup',
      followup2: 'followup2', bulkpublish: 'bulkpublish',
      uploadpost: 'upload-post', hashtags: 'hashtag', templates: 'template',
      short: 'reel', shorts: 'reel', photo: 'post', image: 'post',
      inreview: 'review', scheduled: 'ready', published: 'posted',
      unread: 'new', done: 'closed',
      readytopost: 'ready', carouselpost: 'carousel', // Cycle 40 (969)
      videopost: 'video', storypost: 'story', textpost: 'text',
      awaitingreview: 'review', manualentry: 'manual' };
    const hit = allowed.find((x) => squash39(x) === squash39(s))
      || (alias39[squash39(s)] && allowed.includes(alias39[squash39(s)])
        ? alias39[squash39(s)] : null);
    if (hit) s = hit;
  }
  if (!allowed.includes(s)) {
    throw new Error(`status sahi nahi hai, in mein se aik do: ${allowed.join(', ')}`);
  }
  return s;
}
// Cycle 40 (957): @@handle aik @ hai, profile link se handle nikalta hai
const normHandle40 = (v) => {
  const s = String(v || '').trim();
  const m = /^(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|facebook\.com|fb\.com|linkedin\.com|youtube\.com|tiktok\.com|x\.com|twitter\.com|threads\.net|pinterest\.com|snapchat\.com|telegram\.org|t\.me|discord\.com|tumblr\.com)\/(?:in\/|company\/|channel\/|c\/)?@?([A-Za-z0-9._-]{1,60})\/?(?:[?#].*)?$/i.exec(s)
    || /^(?:https?:\/\/)?(?:www\.)?reddit\.com\/(u\/[A-Za-z0-9_-]{1,60})\/?(?:[?#].*)?$/i.exec(s)
    || /^(?:https?:\/\/)?(?:www\.)?bsky\.app\/profile\/@?([A-Za-z0-9._-]{1,60})\/?(?:[?#].*)?$/i.exec(s);
  if (m) return m[1].startsWith('u/') ? m[1] : '@' + m[1];
  return s.replace(/^@{2,}(?=\S)/, '@');
};
// Cycle 26 (672): '?', '#' ya beech wala '/' handle nahi hai
const badHandleShape = (v) => { // Cycle 36 (887) + Cycle 37 (901)
  if (typeof v !== 'string' || v.trim() === '') return false;
  const s = v.trim();
  if (/[?#\\:<>{}|`"]/.test(s)) return true;
  if (s.includes('/') && !/^u\/[^/]+$/i.test(s)) return true;
  if ((s.replace(/^@+/, '').match(/@/g) || []).length > 1) return true;
  return !/\s/.test(s) && /[;&=%()\[\]*!~^,]/.test(s);
};
function reqId(v) {
  // Cycle 40 (968): "12" bhi wahi id hai, 0x wala phir bhi mana hai
  if (typeof v === 'string' && /^\+?\d+(?:\.0+)?$/.test(v.trim())) v = Number(v.trim());
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 1000000000) throw new Error('id positive integer hona chahiye'); // Cycle 12 (336)
  return v;
}
const numArg40 = (v) => { // Cycle 40 (958/968): "50", 1,000, 12.5k
  if (typeof v === 'string') {
    const t = v.trim().replace(/,/g, '').replace(/\s+/g, '');
    const m = /^(\d+(?:\.\d+)?)([kKmMbB])?$/.exec(t);
    if (m) return Number(m[1]) * (m[2]
      ? { k: 1000, m: 1000000, b: 1000000000 }[m[2].toLowerCase()] : 1);
  }
  return v;
};
function optOffset(v) { // Cycle 17 (460)
  if (v === undefined || v === null) return 0;
  v = numArg40(v); // Cycle 40 (968)
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 1000000000) {
    throw new Error('offset 0 ya zyada poora number ho');
  }
  return v;
}
function optLimit(v) {
  if (v === undefined || v === null) return 50;
  v = numArg40(v); // Cycle 40 (968)
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 200) {
    throw new Error('limit 1 se 200 ke darmiyan integer hona chahiye');
  }
  return v;
}
function optUrl(v, label = 'media') {
  let s = optString(v, 500, label);
  const md40 = /^\[[^\]]*\]\(([^\s)]+)\)$/.exec(s) // Cycle 40 (964)
    || /^<([^\s>]+)>$/.exec(s) || /^["']([^\s"']+)["']$/.exec(s);
  if (md40) s = md40[1];
  if (!s) return '';
  let u;
  const bare = s.startsWith('//') ? 'https:' + s // Cycle 39 (942)
    : !/^[A-Za-z][A-Za-z0-9+.-]*:(?!\d+(?:[/?#]|$))/.test(s)
    && /^(?:[A-Za-z0-9-]+\.)+(?:[A-Za-z]{2,}|xn--[A-Za-z0-9-]{2,})(?::\d+)?(?:[/?#].*)?$/.test(s)
    ? 'https://' + s : s; // Cycle 38 (923)
  try { u = new URL(bare); } catch { throw new Error(`${label} link sahi nahi hai`); }
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || s.includes('\\') || u.href.length > 500) throw new Error(`${label} link http/https hona chahiye, password wala link nahi, asal shakl 500 ke andar ho`); // Cycle 12 (333) + Cycle 25 (666) + Cycle 29 (734)
  return u.href; // Cycle 25 (666): asal shakl save hoti hai
}

const ROLE_RANK = { viewer: 1, editor: 2, admin: 3, owner: 4 };
function memberRole(workspaceId) {
  if (!workspaceId) return null;
  const row = db.prepare(
    "SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND status = 'active'"
  ).get(workspaceId, USER_ID);
  return row ? row.role : null;
}
// Cycle 19 (514): kharab expiry wala account connected nahi dikhta
const expiryLive = (v) => {
  if (!v) return true;
  const raw = String(v).trim();
  // Cycle 27 (699): 2026-02-30 asal expiry nahi hai, aagay nahi barhti
  const dm = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
  if (!dm) return false;
  const chk = new Date(Date.UTC(2000, +dm[2] - 1, +dm[3])); chk.setUTCFullYear(+dm[1]); // Cycle 29 (732)
  if (chk.getUTCFullYear() !== +dm[1] || chk.getUTCMonth() !== +dm[2] - 1
      || chk.getUTCDate() !== +dm[3]) return false;
  // Cycle 21 (553): sirf tareekh wali expiry bhi asal waqt hai
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw + 'T23:59:59Z' // Cycle 33 (826)
    : raw.replace(' ', 'T') + (/Z$|[+-]\d{2}:?\d{2}$/.test(raw) ? '' : 'Z'));
  return !isNaN(d) && d > new Date();
};
function optWorkspaceId(v) {
  if (v === undefined || v === null) return null;
  return reqId(v);
}

// Cycle 11 (297): MCP ki personal tabdeeli par sync_version badhta hai,
// warna purana device usay chup chaap overwrite kar deta tha
function bumpSync(userId) {
  try { db.prepare('UPDATE users SET sync_version = sync_version + 1 WHERE id = ?').run(userId); } catch { /* purani DB */ }
}
// Cycle 34 (846): create/update ka jawab bhi list jaisa kata hua
// hai, poora 70,000 wala caption jawab mein nahi phoolta
function postOut(r) {
  if (!r) return r;
  let parsedVariants = {};
  try { const v = JSON.parse(r.variants || '{}');
    if (v && typeof v === 'object' && !Array.isArray(v)) parsedVariants = v; } catch { parsedVariants = {}; }
  const variants = {}; const variantLengths = {};
  for (const [k, v] of Object.entries(parsedVariants)) {
    if (typeof v !== 'string') continue;
    variants[k] = sliceGraphemes(v, 2000);
    variantLengths[k] = graphemeCount(v);
  }
  const { history, ...rest } = r;
  return { ...rest, text: sliceGraphemes(r.text, 2000),
    text_length: graphemeCount(r.text), comment: sliceGraphemes(r.comment, 500),
    comment_length: graphemeCount(r.comment || ''),
    variants, variant_lengths: variantLengths };
}
function callTool(name, args = {}) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('arguments object hona chahiye');
  // Cycle 10 (280): typo wala argument chup chaap ignore nahi hota.
  // workspaceId likhne par post personal ban jati thi, pata bhi nahi chalta tha.
  const toolDef = TOOLS.find((t) => t.name === name);
  if (toolDef) {
    const allowed = Object.keys(toolDef.inputSchema.properties || {});
    const unknown = Object.keys(args).filter((k) => !allowed.includes(k));
    if (unknown.length) throw new Error(`Ye argument nahi chalta: ${unknown.map((k) => sliceGraphemes(k, 60)).join(', ')}. Chal sakte hain: ${allowed.join(', ') || 'koi nahi'}`); // Cycle 37 (913): lamba naam poora wapis nahi jata
  }
  switch (name) {
    case 'list_posts': {
      const limit = optLimit(args.limit);
      const status = optStatus(args.status, POST_STATUSES, null);
      const visible = `((user_id = ? AND workspace_id IS NULL) OR workspace_id IN
        (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active'))`;
      // Cycle 14 (390): 200 posts ka poora 70,000 character caption
      // jawab mein nahi ata, pehla hisa aur asal lambai ati hai
      const cols = `id, user_id, platform, account, text,
        comment, media, variants,
        date, time, status, recycle, workspace_id, author_id, approved_by,
        sort_order, result_reach, result_saves, result_clicks, created_at, updated_at,
        post_type, timezone, youtube_title`; // Cycle 15 (399)
      // Cycle 16 (447): offset se agli posts milti hain, pehli 50 par atka nahi rehta
      const offset = optOffset(args.offset);
      // Cycle 17 (474): aik jaisi date/time par id tartib tay karta hai
      // Cycle 28 (721): tartib asal due waqt par hai, date/time
      // string par nahi. New York wali post Karachi wali se
      // pehle nahi ati halanke due baad mein hai.
      const meta = status
        ? db.prepare(`SELECT id, date, time, timezone FROM posts WHERE ${visible} AND status = ?`).all(USER_ID, USER_ID, status)
        : db.prepare(`SELECT id, date, time, timezone FROM posts WHERE ${visible}`).all(USER_ID, USER_ID);
      // Cycle 34 (846): due waqt har muqablay mein dobara nahi gina jata
      meta.forEach((x) => { x._due = x.date ? postDueKarachi(x) : '9999-12-31 23:59'; });
      meta.sort((a, b) => (a._due < b._due ? -1 : a._due > b._due ? 1 : a.id - b.id));
      const pageIds = meta.slice(offset, offset + limit).map((x) => x.id);
      const byId = new Map();
      if (pageIds.length) {
        db.prepare(`SELECT ${cols} FROM posts WHERE id IN (${pageIds.map(() => '?').join(',')})`)
          .all(...pageIds).forEach((r) => byId.set(r.id, r));
      }
      const rows = pageIds.map((id) => byId.get(id)).filter(Boolean);
      return rows.map(postOut); // Cycle 22 (580) + Cycle 34 (846)
    }
    case 'create_post': {
      const platform = normPlatform(reqString(args.platform, 40, 'platform'));
      if (!platform) throw new Error('platform sahi nahi hai');
      const text = reqString(args.text, 70000, 'text', true); // Cycle 31 (780)
      const comment = optString(args.comment, 5000, 'comment', true); // Cycle 31 (780)
      const media = optUrl(args.media);
      const date = optDate(args.date);
      const time = optTime(args.time);
      const status = optStatus(args.status, POST_STATUSES, 'draft');
      if (status === 'ready' && !date) throw new Error('Ready post ke liye date lazmi hai');
      // Cycle 27 (696): limit asal shakl par hai, neeche variants
      // ke baad check hota hai. Lamba caption + chhoti X variant
      // API/tool par chalti thi, MCP par ruk jati thi.
      // Cycle 25 (658): pehla comment bhi platform had mein ho
      if (['ready', 'posted'].includes(status)
          && graphemeCount(comment) > Math.min(5000, PLATFORM_LIMITS[platform])) {
        throw new Error(`Pehla comment ${Math.min(5000, PLATFORM_LIMITS[platform])} characters ke andar rakho`);
      }
      // Cycle 13 (352) + Cycle 15 (399): posted ki date post ke
      // apnay timezone mein mustaqbil ki nahi hoti (neeche check hai)
      let account = normHandle40(optString(args.account, 120, 'account')); // Cycle 40 (957)
      // Cycle 16 (429): profile link handle nahi banta, API/tool jaisi rok
      if (/^@+$/.test(account)) throw new Error('account sirf @ nahi ho sakta'); // Cycle 25 (667)
      if (badHandleShape(account)) throw new Error('account sirf username likho, ?, # ya / wala handle nahi chalta'); // Cycle 26 (672)
      if (/:\/\//.test(account) || /\.(com|net|org|io|social)\//i.test(account)
          || /^@?www\./i.test(account.trim())) { // Cycle 36 (887)
        throw new Error('account sirf username likho, poora profile link nahi');
      }
      // Cycle 26 (681): recycle aur variants MCP par bhi hain,
      // jaisay tool/API mein hain. AI wali post adhoori nahi banti.
      // Cycle 39 (945): recycle "7 days" / "weekly" / "none" bhi hai
      let recycle = args.recycle === undefined || args.recycle === null ? 0 : args.recycle;
      if (typeof recycle === 'string') {
        const key = recycle.trim().toLowerCase().replace(/\s+/g, ' ');
        const m = /^(0|7|14|30)(?:\s*days?)?$/.exec(key)
          || /^every\s+(7|14|30)\s+days?$/.exec(key);
        recycle = m ? Number(m[1])
          : { none: 0, off: 0, never: 0, weekly: 7, fortnightly: 14, monthly: 30,
              'every week': 7, '1 week': 7, '2 weeks': 14, // Cycle 40 (965)
              'every month': 30, '1 month': 30 }[key];
      }
      if (![0, 7, 14, 30].includes(recycle)) throw new Error('recycle 0, 7, 14 ya 30 ho');
      let variants = {};
      if (args.variants !== undefined && args.variants !== null) {
        if (typeof args.variants !== 'object' || Array.isArray(args.variants)) {
          throw new Error('variants platform wise text wala object ho');
        }
        for (const [rawK, v] of Object.entries(args.variants)) {
          const k = normPlatform(rawK); // Cycle 38 (921)
          if (!k || Object.hasOwn(variants, k) || typeof v !== 'string'
              || badChars(v) || v.length > PLATFORM_LIMITS[k] * 16 || (k === 'X (Twitter)' ? parseTweet(v).weightedLength : graphemeCount(v)) > PLATFORM_LIMITS[k]
              || (v.trim() !== '' && !hasVisible(v))) { // Cycle 29 (735) + Cycle 30 (753)
            throw new Error('variants sahi nahi hain: har platform aik hi dafa, shakl us ki limit mein ho');
          }
          variants[k] = v;
        }
      }
      const ownVariant = hasVisible(variants[platform]) ? variants[platform]
        : (platform === 'LinkedIn Page' ? variants['LinkedIn Profile'] : '');
      checkPlatformLimit(platform,
        (typeof ownVariant === 'string' && ownVariant.trim()) ? ownVariant : text, status);
      const postType = optStatus(args.post_type,
        ['post', 'reel', 'story', 'carousel', 'video', 'text'], 'post');
      const timezone = optStatus(args.timezone, POST_TIMEZONES, 'Asia/Karachi');
      if (platform === 'WhatsApp Business' && ['ready', 'posted'].includes(status)) {
        throw new Error('WhatsApp Business uses WhatsApp Inbox, not feed publishing.');
      }
      if (status === 'ready') {
        const clockIssue = postClock.problem(date, time || '09:00', timezone);
        if (clockIssue) throw new Error(clockIssue);
      }
      if (status === 'posted' && date && date > zonedToday(timezone)) {
        throw new Error('Posted post ki date mustaqbil ki nahi ho sakti');
      }
      // Cycle 27 (692): aaj aagay ka waqt bhi mustaqbil hai
      if (status === 'posted' && date && time
          && postDueKarachi({ date, time, timezone }) > karachiNowString()) {
        throw new Error('Posted post ka waqt mustaqbil ka nahi ho sakta');
      }
      // Cycle 22 (576): posted baghair date nahi rehti
      const finalDate = status === 'posted' && !date ? zonedToday(timezone) : date;
      const workspaceId = optWorkspaceId(args.workspace_id);
      let approvedBy = null;
      if (workspaceId) {
        const role = memberRole(workspaceId);
        if (!role || role === 'viewer') throw new Error('Is workspace mein post banane ki ijazat nahi hai');
        if (role === 'editor' && ['ready', 'posted'].includes(status)) {
          throw new Error('Editor post ko review mein bhej sakta hai, ready admin ya owner karega');
        }
        if (status === 'ready') approvedBy = USER_ID;
      }
      // Cycle 15 (408): MCP wali post bhi line ke akhir mein lagti
      // hai, sort_order 0 par saari posts aik jagah nahi ghultin
      // Cycle 35 (872): MCP se bhi 5,000 se zyada nahi banti
      const postCount35 = workspaceId
        ? db.prepare('SELECT COUNT(*) AS n FROM posts WHERE workspace_id = ?').get(workspaceId).n
        : db.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND workspace_id IS NULL').get(USER_ID).n;
      if (postCount35 >= 5000) throw new Error('5,000 posts ki had poori hai, pehle kuch purani hatao');
      const info = db.prepare(
        `INSERT INTO posts (user_id, platform, account, text, comment, media, date, time, status, workspace_id, author_id, approved_by, post_type, timezone, recycle, variants, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                 (SELECT MIN(100000000, COALESCE(MAX(sort_order), -1) + 1) FROM posts -- Cycle 36 (881)
                  WHERE (? IS NOT NULL AND workspace_id = ?)
                     OR (? IS NULL AND user_id = ? AND workspace_id IS NULL)))`
      ).run(USER_ID, platform, account, text, comment, media, finalDate, time, status, workspaceId, USER_ID, approvedBy, postType, timezone, recycle, JSON.stringify(variants),
        workspaceId, workspaceId, workspaceId, USER_ID); // Cycle 21 (555)
      if (!workspaceId) bumpSync(USER_ID);
      return postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(info.lastInsertRowid))); // Cycle 34 (846)
    }
    case 'update_post_status': {
      const id = reqId(args.id);
      const status = optStatus(args.status, POST_STATUSES, null);
      if (!status) throw new Error('status lazmi hai');
      const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
      if (!existing) throw new Error('Post nahi mili');
      if (existing.workspace_id) {
        const role = memberRole(existing.workspace_id);
        if (!role || role === 'viewer') throw new Error('Is team ki post badalne ki ijazat nahi hai');
        if (role === 'editor' && ['ready', 'posted'].includes(status)) {
          throw new Error('Editor approve nahi kar sakta, admin ya owner ready karega');
        }
        if (role === 'editor' && existing.author_id !== USER_ID && existing.user_id !== USER_ID) {
          throw new Error('Editor sirf apni post badal sakta hai');
        }
        // Cycle 20 (539): posted post editor wapis draft nahi karta
        if (role === 'editor' && existing.status === 'posted' && status !== 'posted') {
          throw new Error('Posted post wapis lana admin ya owner karega');
        }
      } else if (existing.user_id !== USER_ID) throw new Error('Post nahi mili');
      if (['ready', 'posted'].includes(status) && hasCarouselReferences(db, id)) throw new Error(CAROUSEL_CONFLICT);
      if (existing.platform === 'WhatsApp Business' && ['ready', 'posted'].includes(status)) {
        throw new Error('WhatsApp Business uses WhatsApp Inbox, not feed publishing.');
      }
      if (status === 'posted' && existing.status !== 'posted' && pendingDelivery(id)) {
        throw new Error('Delivery is unconfirmed. Verify the original attempt before recording publication.');
      }
      if (status === 'ready' && !existing.date) throw new Error('Ready post ke liye pehle date lagao');
      if (status === 'ready') {
        const clockIssue = postClock.problem(existing.date, existing.time || '09:00', existing.timezone || 'Asia/Karachi');
        if (clockIssue) throw new Error(clockIssue);
      }
      let variantText = '';
      try { const vv = JSON.parse(existing.variants || '{}') || {};
        variantText = hasVisible(vv[existing.platform]) ? vv[existing.platform]
          : (existing.platform === 'LinkedIn Page' ? vv['LinkedIn Profile'] : '') || ''; // Cycle 22 (581)
      } catch { variantText = ''; }
      checkPlatformLimit(existing.platform, (variantText && variantText.trim()) ? variantText : existing.text, status); // Cycle 19 (501)
      if (['ready', 'posted'].includes(status) && PLATFORM_LIMITS[existing.platform]
          && graphemeCount(existing.comment || '') > Math.min(5000, PLATFORM_LIMITS[existing.platform])) {
        throw new Error('Pehla comment platform ki had se lamba hai, pehle chhota karo'); // Cycle 25 (658)
      }
      if (status === 'posted' && existing.date && existing.date > zonedToday(existing.timezone)) { // Cycle 15 (399)
        throw new Error('Posted post ki date mustaqbil ki nahi ho sakti');
      }
      if (status === 'posted' && existing.date && existing.time
          && postDueKarachi(existing) > karachiNowString()) { // Cycle 27 (692)
        throw new Error('Posted post ka waqt mustaqbil ka nahi ho sakta');
      }
      // Cycle 22 (576): posted honay par date bhi lagti hai
      const postedDate = status === 'posted' && !existing.date
        ? zonedToday(existing.timezone) : existing.date;
      db.prepare("UPDATE posts SET status = ?, date = ?, approved_by = CASE WHEN ? = 'ready' AND workspace_id IS NOT NULL THEN ? WHEN ? IN ('draft', 'review') THEN NULL ELSE approved_by END, updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?") // Cycle 19 (507)
        .run(status, postedDate, status, USER_ID, status, id);
      if (!existing.workspace_id) bumpSync(existing.user_id);
      return postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(id)); // Cycle 34 (846)
    }
    case 'delete_post': {
      const id = reqId(args.id);
      const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
      if (!existing) throw new Error('Post nahi mili');
      if (existing.workspace_id) {
        const role = memberRole(existing.workspace_id);
        const mine = existing.author_id === USER_ID || existing.user_id === USER_ID;
        if (!role || role === 'viewer' || (role === 'editor' && !mine)) {
          throw new Error('Ye post delete karne ki ijazat nahi hai');
        }
      } else if (existing.user_id !== USER_ID) throw new Error('Post nahi mili');
      const deleted = db.prepare(`DELETE FROM posts WHERE id = ? AND NOT EXISTS (
        SELECT 1 FROM post_carousel_references WHERE post_id = posts.id AND references_json <> '[]')`).run(id);
      if (!deleted.changes) throw new Error(CAROUSEL_CONFLICT);
      if (!existing.workspace_id) bumpSync(existing.user_id);
      return { ok: true };
    }
    case 'list_accounts': {
      // Cycle 23 (610): page SQL se ata hai, saari rows memory mein
      // nahi atin. Tartib wahi hai: asal connections pehle, phir
      // purani accounts jo connections mein nahi hain. Handle milan
      // omni_norm par hai, '@ÄBC' aur 'äbc' aik hi account hai.
      const rows = db.prepare(
        `SELECT * FROM (
           SELECT 0 AS sort_group, c.platform, c.handle, c.id AS sort_id,
                  c.status AS raw_status, c.provider, c.workspace_id,
                  c.connected_at, c.token_expires_at,
                  NULL AS note, NULL AS legacy_connected
           FROM social_connections c
           JOIN workspace_members m ON m.workspace_id = c.workspace_id
           WHERE m.user_id = ? AND m.status = 'active'
           UNION ALL
           SELECT 1, a.platform, a.handle, a.id,
                  '', NULL, NULL, NULL, NULL, a.note, a.connected
           FROM accounts a
           WHERE a.user_id = ? AND NOT EXISTS (
             SELECT 1 FROM social_connections c
             JOIN workspace_members m ON m.workspace_id = c.workspace_id
             WHERE m.user_id = ? AND m.status = 'active'
               AND c.platform = a.platform
               AND omni_norm(c.handle) = omni_norm(a.handle))
         ) ORDER BY sort_group, platform, handle, sort_id LIMIT ? OFFSET ?`)
        .all(USER_ID, USER_ID, USER_ID, optLimit(args.limit), optOffset(args.offset));
      return rows.map((r) => {
        if (r.sort_group === 0) {
          // Cycle 16 (430): guzri expiry wala connected nahi dikhta
          const live = r.raw_status === 'connected' && expiryLive(r.token_expires_at);
          return { platform: r.platform, handle: r.handle,
            // Cycle 20 (532): status aur connected aik hi baat kahen
            status: r.raw_status === 'connected' && !live ? 'reconnect_needed' : r.raw_status,
            provider: r.provider, workspace_id: r.workspace_id,
            connected_at: r.connected_at, token_expires_at: r.token_expires_at,
            source: 'connection', connected: live ? 1 : 0 };
        }
        return { platform: r.platform, handle: r.handle, note: r.note,
          connected: r.legacy_connected,
          status: r.legacy_connected ? 'connected' : 'disconnected', source: 'accounts' };
      });
    }
    case 'list_workspaces':
      return db.prepare(
        `SELECT w.id, w.name, w.owner_id, m.role FROM workspaces w
         JOIN workspace_members m ON m.workspace_id = w.id
         WHERE m.user_id = ? AND m.status = 'active' ORDER BY w.id LIMIT ? OFFSET ?`)
        .all(USER_ID, optLimit(args.limit), optOffset(args.offset)); // Cycle 19 (515)
    case 'list_connections': {
      const wsId = optWorkspaceId(args.workspace_id);
      const rows = db.prepare(
        `SELECT c.id, c.workspace_id, c.provider, c.platform, c.handle, c.status,
                c.token_expires_at, c.connected_at, c.last_checked_at
         FROM social_connections c
         JOIN workspace_members m ON m.workspace_id = c.workspace_id
         WHERE m.user_id = ? AND m.status = 'active' ${wsId ? 'AND c.workspace_id = ?' : ''}
         ORDER BY c.platform, c.handle, c.id LIMIT ? OFFSET ?`).all(...(wsId ? [USER_ID, wsId] : [USER_ID]), optLimit(args.limit), optOffset(args.offset)); // Cycle 18 (486)
      // Cycle 17 (459): guzri expiry wala yahan bhi connected nahi dikhta
      return rows.map((r) => { const live = r.status === 'connected' && expiryLive(r.token_expires_at);
        return { ...r, connected: live ? 1 : 0,
          status: r.status === 'connected' && !live ? 'reconnect_needed' : r.status }; }); // Cycle 20 (532)
    }
    case 'list_team_members': {
      const wsId = reqId(args.workspace_id);
      const myRole = memberRole(wsId);
      if (!myRole) throw new Error('Is workspace ke members dekhne ki ijazat nahi hai');
      const rows = db.prepare(
        `SELECT m.id, m.user_id, m.email, m.role, m.status, m.accepted_at, u.name
         FROM workspace_members m LEFT JOIN users u ON u.id = m.user_id
         WHERE m.workspace_id = ? ORDER BY m.id LIMIT ? OFFSET ?`).all(wsId, optLimit(args.limit), optOffset(args.offset)); // Cycle 18 (486)
      // Cycle 8 (229): API ki tarah MCP par bhi viewer/editor ko sab ki
      // email nahi dikhti, sirf admin/owner aur apni email
      if (!['admin', 'owner'].includes(myRole)) {
        return rows.map((m) => (m.user_id === USER_ID ? m
          : { ...m, email: m.email ? m.email.replace(/^[^@]+/, '•••') : m.email }));
      }
      return rows;
    }
    case 'list_outreach': {
      const status = optStatus(args.status, OUTREACH_STATUSES, null);
      const limit = optLimit(args.limit);
      const offset = optOffset(args.offset); // Cycle 17 (460/474)
      const rows = status
        ? db.prepare('SELECT * FROM outreach WHERE user_id = ? AND status = ? ORDER BY date DESC, id DESC LIMIT ? OFFSET ?').all(USER_ID, status, limit, offset)
        : db.prepare('SELECT * FROM outreach WHERE user_id = ? ORDER BY date DESC, id DESC LIMIT ? OFFSET ?').all(USER_ID, limit, offset);
      return rows.map((r) => {
        try { return { ...r, status_dates: JSON.parse(r.status_dates || '{}') }; }
        catch { return { ...r, status_dates: {} }; }
      });
    }
    case 'add_outreach': {
      const brand = normHandle40(reqString(args.brand, 120, 'brand')); // Cycle 40 (957)
      if (/^@+$/.test(brand)) throw new Error('brand sirf @ nahi ho sakta'); // Cycle 25 (667)
      const fromAccount = normHandle40(optString(args.from_account, 60, 'from_account')); // Cycle 40 (957)
      if (/^@+$/.test(fromAccount)) throw new Error('from_account sirf @ nahi ho sakta'); // Cycle 25 (667)
      if (badHandleShape(fromAccount)
          || (brand.trim().startsWith('@') && badHandleShape(brand))) { // Cycle 26 (672/687)
        throw new Error('brand aur from_account sirf username likho, ?, # ya / wala handle nahi chalta');
      }
      // Cycle 18 (487): profile link brand/from nahi banta, duplicate
      // jaanch aur follow-up hisaab username par hai
      if (/:\/\//.test(brand) || /\.(com|net|org|io|social)\//i.test(brand)
          || /^@?www\./i.test(brand.trim()) || /^@?www\./i.test(fromAccount.trim()) // Cycle 36 (887)
          || /:\/\//.test(fromAccount) || /\.(com|net|org|io|social)\//i.test(fromAccount)) {
        throw new Error('brand aur from_account sirf username likho, poora profile link nahi');
      }
      const date = optDate(args.date);
      const status = optStatus(args.status, OUTREACH_STATUSES, 'sent');
      const key=String(brand).trim().replace(/^@+/, '').replace(/\s+/g,' ').normalize('NFC').toLowerCase();
      if(!['closed','replied'].includes(status)&&db.prepare('SELECT 1 FROM outreach_opt_outs WHERE user_id=? AND brand_key=?').get(USER_ID,key))
        throw new Error('Do not contact: this brand has opted out.');
      if (db.prepare("SELECT id FROM outreach WHERE user_id = ? AND omni_norm(brand) = omni_norm(?)").get(USER_ID, brand)) { // Cycle 15 (401)
        throw new Error('Ye brand outreach mein pehle se hai');
      }
      // Cycle 13 (351): mustaqbil ki outreach tareekh follow-up
      // hisaab ulta kar deti thi
      if (date && date > karachiToday()) throw new Error('Outreach ki tareekh mustaqbil ki nahi ho sakti');
      const statusDate = date || karachiToday(); // Cycle 5: Karachi tareekh, UTC nahi
      if (db.prepare('SELECT COUNT(*) AS n FROM outreach WHERE user_id = ?').get(USER_ID).n >= 5000) {
        throw new Error('5,000 brands ki had poori hai, pehle kuch puranay hatao'); // Cycle 35 (872)
      }
      const info = db.prepare(
        'INSERT INTO outreach (user_id, brand, from_account, date, status, status_date, status_dates) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(USER_ID, brand, fromAccount, statusDate, status, statusDate,
        // Cycle 9 (259): sent ki tareekh bhi likhti hai, warna followup
        // due wala hisaab MCP walay record par andaza lagata tha
        JSON.stringify({ sent: statusDate, [status]: statusDate }));
      bumpSync(USER_ID);
      const addedOut = db.prepare('SELECT * FROM outreach WHERE id = ?').get(Number(info.lastInsertRowid));
      // Cycle 35 (864): add ka jawab bhi list jaisa hai,
      // status_dates string nahi, object ata hai
      try { return { ...addedOut, status_dates: JSON.parse(addedOut.status_dates || '{}') }; }
      catch { return { ...addedOut, status_dates: {} }; }
    }
    case 'analytics_summary':
      // Cycle 7 (215): har platform+account ka sab se taza record
      // Cycle 13 (370): khali/mustaqbil tareekh wala purana record
      // sab se taza ban kar nahi ata
      return db.prepare(
        `SELECT s.* FROM stats s WHERE s.user_id = ? AND s.platform != ''
           AND s.date != '' AND s.date <= ? AND s.id = (
           SELECT id FROM stats WHERE user_id = s.user_id AND platform = s.platform
             AND omni_norm(account) = omni_norm(s.account) AND date != '' AND date <= ?
             ORDER BY date DESC, id DESC LIMIT 1)
         ORDER BY s.platform, omni_norm(s.account), s.id LIMIT ? OFFSET ?`
      ).all(USER_ID, karachiToday(), karachiToday(), optLimit(args.limit), optOffset(args.offset)); // Cycle 19 (515)
    case 'list_inbox': {
      const status = optStatus(args.status, ['new', 'read', 'replied', 'closed'], null);
      const limit = optLimit(args.limit);
      const offset = optOffset(args.offset); // Cycle 17 (460)
      const inboxRows = status
        ? db.prepare('SELECT * FROM inbox_messages WHERE user_id = ? AND status = ? ORDER BY id DESC LIMIT ? OFFSET ?').all(USER_ID, status, limit, offset)
        : db.prepare('SELECT * FROM inbox_messages WHERE user_id = ? ORDER BY id DESC LIMIT ? OFFSET ?').all(USER_ID, limit, offset);
      // Cycle 33 (828): 200 message ka poora 5,000 wala text jawab
      // mein nahi ata, pehla hisa aur asal lambai ati hai
      return inboxRows.map((r) => ({ ...r,
        message: sliceGraphemes(r.message, 500), message_length: graphemeCount(r.message || ''),
        reply: sliceGraphemes(r.reply, 500), reply_length: graphemeCount(r.reply || '') }));
    }
    case 'update_post_result': {
      const id = reqId(args.id);
      const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
      if (!existing) throw new Error('Post nahi mili');
      if (existing.workspace_id) {
        // Cycle 8 (230): viewer sirf dekhta hai, result editor ya upar likhe
        // Cycle 15 (408): editor sirf apni post ka result badalta hai,
        // status wali rok yahan bhi hai, doosray ki post ka number nahi urta
        const role = memberRole(existing.workspace_id);
        if (!role || role === 'viewer') throw new Error('Is team ki post ka result likhne ki ijazat nahi hai');
        if (role === 'editor' && existing.author_id !== USER_ID && existing.user_id !== USER_ID) {
          throw new Error('Editor sirf apni post ka result likh sakta hai');
        }
      } else if (existing.user_id !== USER_ID) throw new Error('Post nahi mili');
      const num = (v, label) => {
        if (v === undefined || v === null) return null;
        v = numArg40(v); // Cycle 40 (958): 1,000 / 12.5k bhi asal number hai
        // Cycle 9 (259): API wali hi had, be-had bara number SQLite par girta tha
        if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 1000000000000) throw new Error(`${label} 0 se 1000000000000 tak poora number ho`);
        return v;
      };
      const reach = num(args.reach, 'reach'), saves = num(args.saves, 'saves'), clicks = num(args.clicks, 'clicks');
      if (reach === null && saves === null && clicks === null) throw new Error('reach, saves ya clicks mein se aik number do');
      // Cycle 22 (578): editor ready team post ka result badlay to
      // post dobara review mein hai, API wala usool MCP par bhi hai
      const resultRole = existing.workspace_id ? memberRole(existing.workspace_id) : null;
      const toReview = existing.workspace_id && resultRole === 'editor'
        && existing.status === 'ready'
        && ((reach !== null && reach !== existing.result_reach)
          || (saves !== null && saves !== existing.result_saves)
          || (clicks !== null && clicks !== existing.result_clicks));
      db.prepare(`UPDATE posts SET
          result_reach = COALESCE(?, result_reach),
          result_saves = COALESCE(?, result_saves),
          result_clicks = COALESCE(?, result_clicks),
          status = CASE WHEN ? THEN 'review' ELSE status END,
          approved_by = CASE WHEN ? THEN NULL ELSE approved_by END,
          updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ?`)
        .run(reach, saves, clicks, toReview ? 1 : 0, toReview ? 1 : 0, id);
      if (!existing.workspace_id) bumpSync(existing.user_id);
      return postOut(db.prepare('SELECT * FROM posts WHERE id = ?').get(id)); // Cycle 34 (846)
    }
    case 'publish_queue': {
      // Cycle 12 (336): poora 70k caption har queue row mein nahi ata
      // Cycle 17 (460): limit/offset hai, purani queue bhi milti hai
      const limit = args.limit === undefined || args.limit === null ? 50 : optLimit(args.limit);
      const offset = optOffset(args.offset);
      return db.prepare(
        `SELECT q.id, q.state, q.detail, q.due_at, q.post_id, q.processed_at, p.platform, p.text AS text, p.variants AS variants, p.youtube_title
         FROM publish_queue q JOIN posts p ON p.id = q.post_id
         WHERE (q.user_id = ? AND p.workspace_id IS NULL) OR p.workspace_id IN
           (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' AND role != 'viewer')
         ORDER BY q.id DESC LIMIT ? OFFSET ?`
      ).all(USER_ID, USER_ID, limit, offset)
        .map((r) => { const eff = effectiveText(r); const { variants, ...rest } = r;
          return { ...rest, text: sliceGraphemes(eff, 280), text_length: graphemeCount(eff) }; }); // Cycle 22 (580) + Cycle 32 (807)
    }
    default:
      throw new Error(`Ye tool nahi hai: ${sliceGraphemes(name, 60)}`); // Cycle 37 (913)
  }
}

const SUPPORTED_PROTOCOLS = ['2024-11-05', '2025-03-26', '2025-06-18'];

function handle(msg) {
  // Cycle 10 (281): batch array ya kharab shakal par saaf invalid
  // request, notification (baghair id) ka jawab kabhi nahi jata.
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Request object hona chahiye' } };
  }
  const { id, method, params } = msg;
  const reply = (result) => ({ jsonrpc: '2.0', id, result });
  const fail = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
  if (id === undefined) return null; // notification hai, jawab nahi
  // Cycle 23 (611): envelope asal JSON-RPC 2.0 shakl mein ho.
  // Kharab id/method/params chup chaap aam jawab nahi ban-tay.
  if (msg.jsonrpc !== '2.0'
      || !(typeof id === 'string' || (typeof id === 'number' && Number.isInteger(id)) || id === null) // Cycle 33 (828): 1.5 wali id JSON-RPC ki asal shakl nahi
      || typeof method !== 'string' || !method) {
    return { jsonrpc: '2.0',
      id: (typeof id === 'string' || (typeof id === 'number' && Number.isInteger(id))) ? id : null, // Cycle 33 (828)
      error: { code: -32600, message: 'Request sahi JSON-RPC 2.0 shakl mein ho' } };
  }
  if (params !== undefined
      && (!params || typeof params !== 'object' || Array.isArray(params))) {
    return fail(-32602, 'Params object honay chahiyein');
  }
  try {
    if (method === 'initialize') {
      // Client ki bheji hui koi bhi version wapas echo nahi hoti: supported ho
      // to wohi, warna hamari sab se nayi supported version
      const requested = params && params.protocolVersion;
      const protocolVersion = SUPPORTED_PROTOCOLS.includes(requested)
        ? requested : SUPPORTED_PROTOCOLS[SUPPORTED_PROTOCOLS.length - 1];
      return reply({
        protocolVersion,
        capabilities: { tools: {} },
        serverInfo: { name: 'omnisocial', version: '1.0.0' },
      });
    }
    if (method === 'ping') return reply({});
    if (method === 'tools/list') return reply({ tools: TOOLS });
    if (method === 'tools/call') {
      if (!params || typeof params.name !== 'string' || !params.name) {
        return fail(-32602, 'tools/call mein tool ka name lazmi hai');
      }
      // Cycle 23 (611): arguments null/list khali object nahi banta
      if (params.arguments !== undefined
          && (!params.arguments || typeof params.arguments !== 'object'
            || Array.isArray(params.arguments))) {
        return fail(-32602, 'Tool arguments object honay chahiyein');
      }
      const result = callTool(params.name, params.arguments || {});
      return reply({ content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] });
    }
    return fail(-32601, `Method nahi hai: ${sliceGraphemes(method, 60)}`); // Cycle 37 (913)
  } catch (e) {
    return reply({ content: [{ type: 'text', text: `Masla: ${e.message}` }], isError: true });
  }
}

let buffer = '';
let discardingOversized = false; // Cycle 32 (806)
process.stdin.setEncoding('utf8');
// Cycle 31 (790): aakhri line ke baad newline na ho aur stdin band
// ho jaye to wo line bhi chalti hai, jawab gum nahi hota.
function handleLine(rawLine) {
    if (rawLine.length > 1024 * 1024) {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Message bohat bara hai' } }) + '\n');
      return;
    }
    const line = rawLine.trim();
    if (!line) return;
    let msg;
    try { msg = JSON.parse(line); } catch {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON sahi nahi hai' } }) + '\n');
      return;
    }
    const out = handle(msg);
    if (out) process.stdout.write(JSON.stringify(out) + '\n');
}
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  // Cycle 32 (806): bari line ka baqi hisa naya message nahi banta,
  // newline tak sab discard hota hai, error sirf aik dafa jata hai.
  if (discardingOversized) {
    const nl = buffer.indexOf('\n');
    if (nl < 0) { buffer = ''; return; }
    buffer = buffer.slice(nl + 1);
    discardingOversized = false;
  }
  // Cycle 10 (281): pehle mukammal lines chalti hain, had har line par
  // hai. Pehle aik bara chunk saari sahi lines bhi ura deta tha.
  let idx;
  while ((idx = buffer.indexOf('\n')) >= 0) {
    const rawLine = buffer.slice(0, idx);
    buffer = buffer.slice(idx + 1);
    handleLine(rawLine);
  }
  if (buffer.length > 1024 * 1024) {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Message bohat bara hai' } }) + '\n');
    buffer = '';
    discardingOversized = true;
  }
});
process.stdin.on('end', () => {
  if (buffer && !discardingOversized) { const rest = buffer; buffer = ''; handleLine(rest); } // Cycle 31 (790) + Cycle 32 (806)
});
