const { saveRepeatDraft, validRepeatEnd, savedKey } = require("./repeat-drafts");
const postClock = require("../vendor/post-clock");
const { readinessIssue } = require("../vendor/post-media");
const { parseTweet } = require('../vendor/x-text.js');
// OmniSocial REST API (Express)
// Security: headers, CORS allowlist, rate limit, sakht validation (type coercion nahi),
// prepared statements har jagah
const express = require('express');
const crypto = require('crypto');
const {markdownReport} = require('./analytics-markdown');
const {snapshotDigest} = require('./analytics-report');
const {normalizeHandle, normalizeSearchText} = require('./db');
const {MAX_PPTX_ROWS, PPTX_TYPE, powerpointReport} = require('./analytics-powerpoint');
const {MAX_XLSX_ROWS, XLSX_TYPE, excelReport} = require('./analytics-excel');
const { hashPasswordAsync, verifyPasswordAsync, signToken, verifyToken, dummyHash } = require('./auth');
const { startFollowUps, publishingHoldLookup, karachiNowString, karachiToday, getSchedulerState, POST_TIMEZONES, normalizeTimeZone, zonedToday, postDueKarachi, effectiveText, VERIFY_DELIVERY_PREFIX, OPERATOR_RETRY_REQUIRED_PREFIX, OPERATOR_RETRY_AUTHORIZED_PREFIX, OPERATOR_RETRY_REQUIRED_SQL, needsOperatorRetry, operatorRetryAuthorized, needsDeliveryVerification, queueDetailInEnglish, findNextOpenSlot, addDaysToIsoDate, STUCK_QUEUED_MINUTES } = require('./scheduler'); // Cycle 15 (399/409)
const { PLATFORM_NAMES, PLATFORM_LIMITS, CREATION_METHODS, normalizePlatformName, validatePlatformMeta, getAdapter, getAdaptersMap } = require('./channels/registry');
const { createJobStore, VALID_STATES: WORKFLOW_JOB_STATES } = require('./job-store');
const { loadKey } = require('./crypto-box');
const { registrationOpen } = require('./registration');
const { createAgentTrustEngine } = require('./agent-trust');
const { createMcpEngine } = require('./mcp-core');
const { registerOAuthProvider } = require('./oauth-provider');
const { registerPublicApiV1 } = require('./public-api-v1');
const { createRssFeed, listRssFeeds, updateRssFeed, deleteRssFeed, pollFeedById } = require('./rss-poller');
const { createWebhook, listWebhooks, updateWebhook, deleteWebhook, testWebhook, listWebhookDeliveries } = require('./webhooks-dispatcher');
const { createShortLink, listShortLinks, updateShortLink, deleteShortLink, restoreShortLink, getShortLinkStats, recordClickAndResolve } = require('./shortlinks');
const { isReader, createPressGuard, sendGone } = require('./link-clicks');
const { findFeed } = require('./feed-finder');
const { createMediaStorageDriver } = require('./media-storage');
const { createMediaRouter } = require('./media-routes');
const { registerShareSets, closeShareSets } = require('./share-sets');
const { createOAuthChannelsRouter } = require('./channels/oauth-routes');
const { createPlugsAutomationsRouter } = require('./plugs-routes');
const { createLiveAnalyticsRouter } = require('./live-analytics-routes');
const { createLlmRouter } = require('./agents/llm-providers');
const { createSocialOsOrchestrator } = require('./agents/orchestrator');
const { createAiSocialOsRouter } = require('./agents/ai-routes');
const { createEnterpriseRouter } = require('./enterprise-routes');
const { createVoiceRouter } = require('./voice-bridge');
const { registerWhatsAppInbox } = require('./whatsapp-inbox');
const { registerMetaInboxRead } = require('./meta-inbox-read');
const { registerYouTubeComments } = require('./youtube-comments');
const { registerMetaComments } = require('./meta-comments');
const { registerAdAccounts } = require('./ad-accounts-routes');
const { TEAM_VIDEO_CONFLICT, teamVideoShapeIssue, teamVideoAssetExists, withoutTeamVideo } = require('./team-video-draft');
const { registerCarouselReferences, hasCarouselReferences, CONFLICT: CAROUSEL_CONFLICT } = require('./carousel-references');
const { registerConnectTeam, ensureWorkspace, memberRole, audit, secretUrlOk } = require('./connect-team');
const { requestLogger, logUnexpectedRequest } = require('./request-log');
const { registerSupportTickets } = require('./support-tickets');
const { registerSyncRecords, exportSyncRecords, RECORD_SYNC_SCHEMA } = require('./sync-records');
const { REVIEW_REQUIRED, REVIEW_LOCKED, reviewPolicy, validDispatchApproval } = require('./team-review-policy');
const { registerTeamReviewOpinions, supportsOpinion } = require('./team-review-opinions');
const { rollbackIfActive } = require('./sqlite-transactions');
const { receiptMatches } = require('./publish-delivery-receipts');
const { isSuperAdminUser } = require('./admin-ops');
const { cleanCommentDm, stampCommentDm, switchedOffCommentDm, takeOverCommentDm, recordPostRelease, syncPostRule, postRuleChanged } = require('./comment-dm');
const autoPublish = require('./channels/auto-publish');
const { registerAutoPublish } = require('./auto-publish-routes');
const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const PLATFORMS = PLATFORM_NAMES;
const normPlatform = (v) => normalizePlatformName(v);
// Cycle 25 (656): control/bidi-override harf pehchan ulta kar sakte
// hain. Tab/newline caption mein chaltay hain, baqi control nahi.
// ZWNJ/ZWJ (Urdu/emoji) jaan boojh kar mehfooz hain.
const badChars = (s) => /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\u206A-\u206F\uFEFF\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s));
const hasVisible = (s) => /[^\s\p{M}\u00AD\u180E\u200C\u200D\u2800\u3164\uFE0E\uFE0F\uFFA0\u206A-\u206F\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s || '')); // Cycle 30 (753): sirf ZWJ/combining wala text dikhta hi nahi, khali hai
const unknownBody = (body, allowed) => !isPlainObject(body)
  || Object.keys(body).some((k) => !allowed.includes(k)); // Cycle 25 (662)
// Cycle 37 (900): '__proto__' query qs ki keys mein ata hi nahi,
// is liye asal URL ke query naam bhi dekhay jatay hain
const rawQueryKeys = (req) => {
  const url = String((req && (req.originalUrl || req.url)) || '');
  const q = url.indexOf('?');
  if (q < 0) return [];
  return url.slice(q + 1).split('&').filter(Boolean).map((part) => {
    let k = part.split('=')[0];
    try { k = decodeURIComponent(k.replace(/\+/g, ' ')); } catch { /* kharab encoding waisi hi */ }
    return k.split('[')[0];
  });
};
const unknownQuery = (req, allowed) => [...Object.keys(req.query || {}), ...rawQueryKeys(req)]
  .some((k) => !allowed.includes(k)); // Cycle 25 (661)

function eligibleAssignee(db,workspaceId,memberId) {
  if (!workspaceId || !memberId) return null;
  return db.prepare(`SELECT id,user_id FROM workspace_members
    WHERE id=? AND workspace_id=? AND status='active' AND role IN ('owner','admin','editor') AND user_id IS NOT NULL`)
    .get(memberId,workspaceId) || null;
}
const outreachBrandKey = value => String(value || '').trim().replace(/^@+/, '')
  .replace(/\s+/g,' ').normalize('NFC').toLowerCase();
function outreachBlocked(db,userId,brand){
  return !!db.prepare('SELECT 1 FROM outreach_opt_outs WHERE user_id=? AND brand_key=?')
    .get(userId,outreachBrandKey(brand));
}
const PERSONAL_POST_TITLE_SCHEMA = 1;
const PERSONAL_REPEAT_SCHEMA = 1;
const POST_COMMENT_DM_SCHEMA = 1;
const POST_MEDIA_FILES_SCHEMA = 1;
const RESOURCES = {
  posts: {
    table: 'posts',
    fields: {
      platform: ['platform', 40, true], account: ['string', 120], text: ['string', 100000, true], comment: ['string', 5000],
      media: ['url', 500], team_video_asset_id: ['teamVideoAssetId'], date: ['date', 20], time: ['time', 10],
      status: ['enum', ['draft', 'review', 'ready', 'posted']], recycle: ['enumNum', [0, 7, 14, 30]], workspace_id: ['int', 1000000000], assignee_member_id: ['int', 1000000000], sort_order: ['int', 100000000],
      // Cycle 15 (399): qism aur timezone asal field hain, sync in par nahi girta
      post_type: ['enum', ['post', 'reel', 'story', 'carousel', 'video', 'text']],
      youtube_title: ['youtubeTitle'], recycle_until: ['repeatEnd'],
      timezone: ['timezone'],
      history: ['jsonText', 20000], variants: ['jsonText', 200000], // Cycle 17 (453): Facebook wali lambi variant sync par nahi girti
      platform_meta: ['jsonText', 16384],
      creation_method: ['enum', CREATION_METHODS],
      thread_items: ['jsonText', 100000],
      alt_texts: ['jsonText', 20000],
      post_group_id: ['string', 120],
      signature_id: ['string', 64],
      customer_id: ['string', 64],
      release_id: ['string', 120],
      automation_id: ['string', 120],
      repeat_every_days: ['int', 30],
      thread_delay_minutes: ['int', 120],
      comment_dm: ['commentDm'],
      media_files: ['mediaFiles'],
      live_url: ['liveUrl'],
      result_reach: ['int', 1000000000000], result_saves: ['int', 1000000000000],
      result_clicks: ['int', 1000000000000],
    },
  },
  accounts: {
    table: 'accounts',
    fields: { platform: ['platform', 40, true], handle: ['string', 120], note: ['string', 500], connected: ['bool'] },
  },
  outreach: {
    table: 'outreach',
    fields: {
      brand: ['string', 120, true], from_account: ['string', 60], date: ['date', 20],
      status: ['enum', ['sent', 'followup', 'followup2', 'replied', 'closed']],
      status_date: ['date', 20], status_dates: ['statusDates'],
      note: ['string', 1000], website_issue: ['string', 1000], reply: ['string', 1000], next_action: ['string', 500],
    },
  },
  analytics: {
    table: 'stats',
    fields: {
      date: ['date', 20], platform: ['platform', 40], account: ['string', 120],
      followers: ['int', 1000000000000], reach: ['int', 1000000000000],
      engagement: ['int', 1000000000000], posts_count: ['int', 1000000000],
      source: ['enum', ['manual', 'mcp', 'bulkpublish', 'upload-post', 'postfast', 'api']],
    },
  },
  library: {
    table: 'library_items',
    fields: {
      kind: ['enum', ['hashtag', 'prompt', 'template', 'note', 'media']], // Cycle 17 (456)
      name: ['string', 120, true], content: ['string', 5000], sort: ['int', 100000],
    },
  },
  inbox: {
    table: 'inbox_messages',
    fields: {
      platform: ['platform', 40], account: ['string', 120], sender: ['string', 120],
      message: ['string', 5000, true], reply: ['string', 5000],
      message_type: ['enum', ['unknown','dm','comment']], reply_confirmed: ['bool'],
      status: ['enum', ['new', 'read', 'replied', 'closed']], received_at: ['date', 20],
    },
  },
  'bio-links': {
    table: 'bio_links',
    fields: { name: ['string', 120, true], url: ['url', 500, true], sort: ['int', 100000] },
  },
};

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
// Cycle 10 (274/275): limit/offset aur id par Number() wali narmi khatam.
// '1e20' offset SQLite par 500 deta tha, '0x1' id record 1 khol deta tha.
const parsePage = (req, defLimit, maxLimit) => {
  const rawLimit = req.query.limit === undefined ? String(defLimit) : req.query.limit;
  const rawOffset = req.query.offset === undefined ? '0' : req.query.offset;
  // Cycle 40 (968): kinare walay space, +10 aur 10.0 bhi wahi ginati hai
  const pageNum40 = (x) => typeof x === 'string'
    && /^\+?\d+(?:\.0+)?$/.test(x.trim()) ? String(Number(x.trim())) : null;
  if (pageNum40(rawLimit) === null || pageNum40(rawOffset) === null) return null;
  const limit = Number(pageNum40(rawLimit)), offset = Number(pageNum40(rawOffset));
  if (limit < 1 || limit > maxLimit || offset > 1000000000) return null;
  return { limit, offset };
};
// Cycle 22 (580): preview grapheme par kat-ti hai, emoji aadha
// nahi kat-ta (substr/slice UTF-16 par tha)
const sliceGraphemes = (t, n) => { // Cycle 33 (819): lazy katai, lamba grapheme aadha nahi kat-ta
  const s = String(t || '');
  if (n <= 0) return '';
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
  if (!seg) return [...s].slice(0, n).join('');
  let out = '', c = 0;
  for (const part of seg.segment(s)) { if (c++ >= n) break; out += part.segment; }
  return out;
};
const graphemeCount = (t) => { // Cycle 32 (807)
  const s = String(t || '');
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
  return seg ? [...seg.segment(s)].length : [...s].length;
};
const providerFalseLike = (v) => v === false || v === 0 // Cycle 32 (805) + Cycle 33 (816): ok:'failed'/'no'/0 bhi nakami hai
  || (typeof v === 'string'
    && ['false', 'no', '0', 'failed', 'failure', 'error', 'rejected'].includes(v.trim().toLowerCase()));
// Cycle 23 (597): email ki asal haden bhi hain — local hisa 64 aur
// domain ka har tukra 63 characters se bara nahi hota. Sirf kul 254
// dekhne se aisi email ban jati thi jo aagay kahin chalti hi nahi.
const emailShapeOk = (email) => {
  if (typeof email !== 'string' || email.length > 254) return false;
  if (!/^[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(email)) return false;
  const at = email.lastIndexOf('@');
  const labels = email.slice(at + 1).split('.');
  // Cycle 37 (899): aakhri tukra asal TLD ho, number ya aik harf
  // wala domain email nahi hai. Punycode (xn--) chalta hai.
  const tld = labels[labels.length - 1];
  return at <= 64 && labels.every((x) => x.length <= 63)
    && (/^[A-Za-z]{2,63}$/.test(tld) || /^xn--[A-Za-z0-9-]{2,59}$/i.test(tld));
};
const strictId = (v) => {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 1000000000) return v;
  if (typeof v === 'string' && /^\d+$/.test(v)) {
    const n = Number(v);
    if (n >= 1 && n <= 1000000000) return n;
  }
  return null;
};

// Sakht type check: object/number/bool ko string nahi banaya jata, "false" connected nahi,
// khali string int nahi, whitespace-only required field khali mana jata hai.
// Cycle 39 (937): 2026-2-3, 2026/2/3, 3-2-2026, 3 Feb 2026 aur
// Feb 3, 2026 bhi asal tareekh hain, save hamesha YYYY-MM-DD hai
const normDate39 = (value) => {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  if (s === '') return '';
  const months39 = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  let y, mo, d, m;
  if ((m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(s))) {
    y = +m[1]; mo = +m[2]; d = +m[3];
  } else if ((m = /^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})$/.exec(s))) {
    d = +m[1]; mo = +m[2]; y = +m[3];
  } else if ((m = /^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?\s+(\d{4})$/i.exec(s)) // Cycle 40 (960): 3rd Feb 2026
      && months39[m[2].slice(0, 3).toLowerCase()]) {
    d = +m[1]; mo = months39[m[2].slice(0, 3).toLowerCase()]; y = +m[3];
  } else if ((m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/i.exec(s)) // Cycle 40 (960): Feb 3rd, 2026
      && months39[m[1].slice(0, 3).toLowerCase()]) {
    mo = months39[m[1].slice(0, 3).toLowerCase()]; d = +m[2]; y = +m[3];
  } else return null;
  const ds = String(y).padStart(4, '0') + '-' + String(mo).padStart(2, '0')
    + '-' + String(d).padStart(2, '0');
  const dt = new Date(ds + 'T00:00:00Z');
  return !isNaN(dt) && dt.toISOString().slice(0, 10) === ds ? ds : null;
};
// Cycle 39 (938): 9pm, 9.00, 21h00 aur 21:00:00 bhi asal waqt hain
const normTime39 = (value) => {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  if (s === '') return '';
  // Cycle 40 (961): noon/midnight bhi asal waqt hai
  const named40 = { noon: '12:00', '12 noon': '12:00', midday: '12:00',
    midnight: '00:00', '12 midnight': '00:00' }[s.toLowerCase().replace(/\s+/g, ' ')];
  if (named40) return named40;
  const m = /^(\d{1,2})(?:[:.hH]([0-5]\d))?(?::00)?\s*([AaPp])?[Mm]?$/.exec(s);
  if (!m || (m[2] === undefined && !m[3])) return null;
  let h = Number(m[1]);
  if (m[3]) { if (h < 1 || h > 12) return null; h = h % 12 + (/p/i.test(m[3]) ? 12 : 0); }
  else if (h > 23) return null;
  return String(h).padStart(2, '0') + ':' + (m[2] || '00');
};
function cleanValue(rule, value, opts = {}) { // Cycle 31 (780)
  const [type, arg] = rule;
  if (value === undefined || value === null) return null;
  if (type === 'string') {
    if (typeof value !== 'string') return null;
    // Cycle 31 (780): caption/comment/note ke kinare walay spaces
    // asal hain (CSV import waisay hi rakhta hai), baqi field trim.
    // Sirf spaces/invisible wala preserve field khali hai.
    const s = opts.preserve ? (value.trim() === '' ? '' : value) : value.trim();
    if (badChars(s)) return null; // Cycle 25 (656)
    // Cycle 28 (713): aik grapheme mein hazaaron combining harf
    // ghusa kar had paar nahi hoti. Emoji/ZWJ ke liye 16 guna jagah hai.
    if (s.length > arg * 16) return null;
    // Cycle 17 (467): had grapheme par hai, emoji do character nahi gina jata
    const seg = typeof Intl !== 'undefined' && Intl.Segmenter
      ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
    const n = seg ? [...seg.segment(s)].length : [...s].length;
    return n > arg ? null : s;
  }
  if (type === 'platform') return typeof value === 'string' && value.trim() === '' ? '' : normPlatform(value);
  if (type === 'timezone') return normalizeTimeZone(value);
  if (type === 'date') return normDate39(value); // Cycle 39 (937)
  if (type === 'time') return normTime39(value); // Cycle 38 (922) + Cycle 39 (938)
  if (type === 'url') {
    if (typeof value !== 'string') return null;
    let s = value.trim();
    // Cycle 40 (964): markdown/angle/quoted paste se asal link nikalta hai
    const md40 = /^\[[^\]]*\]\(([^\s)]+)\)$/.exec(s)
      || /^<([^\s>]+)>$/.exec(s) || /^["']([^\s"']+)["']$/.exec(s);
    if (md40) s = md40[1];
    if (s === '') return s;
    if (s.length > arg) return null;
    // Cycle 25 (666): newline/backslash wala link parser aik shakl
    // samajhta tha, save doosri hoti thi. Asal href hi save hota hai.
    if (badChars(s) || s.includes('\\')) return null;
    // Cycle 38 (923): www.example.com/x ya example.com/x paste ho
    // to https wala asal link banta hai, khali domain naam nahi
    // Cycle 39 (942): //example.com/x aur example.com:8080/x bhi
    // asal link hain, port wala hissa scheme nahi samjha jata
    // Cycle 39 (943): bio link mein email/phone bhi asal rabta hai,
    // media link mein nahi (opts.bio sirf bio-links par ata hai)
    if (opts.bio) {
      const mail39 = /^mailto:([^\s@]+@[^\s@]+\.[A-Za-z]{2,})$/i.exec(s)
        || /^([^\s@]+@[^\s@]+\.[A-Za-z]{2,})$/.exec(s);
      if (mail39 && emailShapeOk(mail39[1].toLowerCase())) {
        return 'mailto:' + mail39[1].toLowerCase();
      }
      const tel39 = /^tel:(\+?[0-9][0-9\s-]{5,18}[0-9])$/i.exec(s)
        || /^(\+[0-9][0-9\s-]{5,18}[0-9])$/.exec(s);
      if (tel39) return 'tel:' + tel39[1].replace(/[\s-]/g, '');
    }
    const bare = s.startsWith('//') ? 'https:' + s
      : !/^[A-Za-z][A-Za-z0-9+.-]*:(?!\d+(?:[/?#]|$))/.test(s)
      && /^(?:[A-Za-z0-9-]+\.)+(?:[A-Za-z]{2,}|xn--[A-Za-z0-9-]{2,})(?::\d+)?(?:[/?#].*)?$/.test(s)
      ? 'https://' + s : s;
    try { const u = new URL(bare); return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password && u.href.length <= arg ? u.href : null; } // Cycle 12 (333): password wala link save/share/export nahi hota
    catch { return null; }
  }
  if (type === 'enum') {
    if (typeof value !== 'string') return null;
    const raw = value.trim();
    if (arg.includes(raw)) return raw;
    // Cycle 38 (919/920): Draft, Reel, Manual, asia/karachi aur
    // PKT bhi wahi asal value hain, save canonical shakl mein hai
    const tzAliases = { pkt: 'Asia/Karachi', karachi: 'Asia/Karachi',
      dubai: 'Asia/Dubai', london: 'Europe/London', nyc: 'America/New_York',
      'new york': 'America/New_York', 'los angeles': 'America/Los_Angeles',
      la: 'America/Los_Angeles', gmt: 'UTC',
      // Cycle 39 (941): offset aur aam naam bhi asal timezone hain
      'utc+5': 'Asia/Karachi', 'utc+05': 'Asia/Karachi',
      'utc+05:00': 'Asia/Karachi', 'gmt+5': 'Asia/Karachi',
      'pkt (utc+5)': 'Asia/Karachi', 'asia/karachi (pkt)': 'Asia/Karachi',
      'pakistan time': 'Asia/Karachi', 'pakistan': 'Asia/Karachi',
      'utc+4': 'Asia/Dubai', 'utc+04:00': 'Asia/Dubai',
      'dubai time': 'Asia/Dubai', 'utc+0': 'UTC', 'utc+00:00': 'UTC',
      // Cycle 40 (963): Asia Karachi / Karachi, Pakistan bhi wahi hai
      'karachi, pakistan': 'Asia/Karachi', 'dubai, uae': 'Asia/Dubai',
      'london, uk': 'Europe/London', 'new york, usa': 'America/New_York',
      'new york, us': 'America/New_York',
      'los angeles, usa': 'America/Los_Angeles' };
    if (arg.includes('Asia/Karachi')) {
      const key = raw.toLowerCase().replace(/\s*\/\s*/g, '/').replace(/[\s-]+/g, '_');
      const hit = arg.find((x) => x.toLowerCase() === key
          || x.toLowerCase().replace('/', '_') === key) // Cycle 40 (963)
        || tzAliases[raw.toLowerCase().replace(/\s+/g, ' ')];
      return hit && arg.includes(hit) ? hit : null;
    }
    // Cycle 39 (939): follow-up, Bulk Publish, hashtags, short
    // jaisi aam shaklein bhi wahi asal value hain
    const squash39 = (x) => String(x).toLowerCase().replace(/[\s_-]+/g, '');
    const alias39 = { followup: 'followup', followup1: 'followup',
      followup2: 'followup2', secondfollowup: 'followup2',
      bulkpublish: 'bulkpublish', uploadpost: 'upload-post',
      postfast: 'postfast', hashtags: 'hashtag', prompts: 'prompt',
      templates: 'template', notes: 'note', medialinks: 'media',
      short: 'reel', shorts: 'reel', photo: 'post', image: 'post',
      longvideo: 'video', textonly: 'text', inreview: 'review',
      underreview: 'review', scheduled: 'ready', published: 'posted',
      live: 'posted', unpublished: 'draft', unread: 'new',
      done: 'closed', dmsent: 'sent',
      // Cycle 40 (969): ready to post / carousel post / manual entry
      readytopost: 'ready', readytopublish: 'ready',
      awaitingreview: 'review', pendingreview: 'review',
      carouselpost: 'carousel', videopost: 'video', storypost: 'story',
      textpost: 'text', reelvideo: 'reel', manualentry: 'manual',
      enteredmanually: 'manual' };
    const hit = arg.find((x) => squash39(x) === squash39(raw))
      || (alias39[squash39(raw)] && arg.includes(alias39[squash39(raw)])
        ? alias39[squash39(raw)] : null);
    return hit || null;
  }
  if (type === 'enumNum') {
    // Cycle 39 (945): recycle "7", "7 days", "weekly", "none"
    // bhi wahi asal ginati hai, anjaan lafz phir bhi mana hai
    if (typeof value === 'string') {
      const key = value.trim().toLowerCase().replace(/\s+/g, ' ');
      const map39 = { '': null, none: 0, off: 0, never: 0, no: 0,
        weekly: 7, fortnightly: 14, monthly: 30,
        // Cycle 40 (965): every week / 2 weeks / 1 month bhi wahi hai
        'every week': 7, '1 week': 7, 'one week': 7, 'a week': 7,
        'every fortnight': 14, '2 weeks': 14, 'two weeks': 14,
        'every month': 30, '1 month': 30, 'one month': 30, 'a month': 30 };
      const m = /^(0|7|14|30)(?:\s*days?)?$/.exec(key)
        || /^every\s+(7|14|30)\s+days?$/.exec(key);
      const n = m ? Number(m[1]) : map39[key];
      return n !== undefined && n !== null && arg.includes(n) ? n : null;
    }
    return typeof value === 'number' && Number.isInteger(value) && arg.includes(value) ? value : null;
  }
  if (type === 'int') {
    // Cycle 40 (958): tool ki tarah 1,000 aur 12.5k bhi asal number
    // hai. 1.5, -1, NaN aur had se zyada phir bhi mana hai.
    let n = value;
    if (typeof value === 'string') {
      const t = value.trim().replace(/,/g, '').replace(/\s+/g, '');
      const m = /^(\d+(?:\.\d+)?)([kKmMbB])?$/.exec(t);
      if (!m) return null;
      n = Number(m[1]) * (m[2]
        ? { k: 1000, m: 1000000, b: 1000000000 }[m[2].toLowerCase()] : 1);
    }
    if (typeof n !== 'number' || !Number.isInteger(n)) return null;
    return n >= 0 && n <= arg ? n : null;
  }
  if (type === 'statusDates') {
    // Outreach history: {sent:'YYYY-MM-DD', followup:...} object ya JSON string.
    // Sirf maloom status aur asal tareekhein save hoti hain, baqi reject.
    let obj = value;
    if (typeof value === 'string') {
      if (value.trim() === '') return '{}';
      try { obj = JSON.parse(value); } catch { return null; }
    }
    if (!isPlainObject(obj)) return null;
    const allowed = ['sent', 'followup', 'followup2', 'replied', 'closed'];
    const out = {};
    for (const [rawK, v] of Object.entries(obj)) {
      const k = rawK.trim().toLowerCase().replace(/[\s_-]+/g, ''); // Cycle 38 (919) + Cycle 39 (939)
      if (!allowed.includes(k) || Object.hasOwn(out, k)) return null;
      const d = cleanValue(['date', 20], v);
      if (!d) return null;
      out[k] = d;
    }
    return JSON.stringify(out);
  }
  if (type === 'jsonText') {
    // History/variants: JSON array ya object, string ya asal value dono chalain
    let obj = value;
    if (typeof value === 'string') {
      if (value.trim() === '') return opts.emptyDefault || '{}'; // Cycle 33 (821): history:'' khali list hai, variants:'' khali object
      if (value.length > arg) return null;
      try { obj = JSON.parse(value); } catch { return null; }
    }
    if (!obj || typeof obj !== 'object') return null;
    // Cycle 29 (733): hazaaron teh wali JSON par stringify stack
    // gira kar 500 deta tha, ab saaf mana hai.
    let s; try { s = JSON.stringify(obj); } catch { return null; }
    return !s || s.length > arg ? null : s;
  }
  if (type === 'bool') {
    if (typeof value === 'boolean') return value ? 1 : 0;
    if (value === 0 || value === 1) return value;
    // Cycle 40 (959): yes/no/on/off bhi wahi haal hai
    if (typeof value === 'string') {
      const k = value.trim().toLowerCase();
      if (['true', 'yes', 'on', 'connected'].includes(k)) return 1;
      if (['false', 'no', 'off', 'disconnected'].includes(k)) return 0;
    }
    return null;
  }
  return null;
}

function reconcileOutreachUpdate(existing, changes) {
  if (!['date', 'status', 'status_date', 'status_dates'].some(key => Object.hasOwn(changes, key))) return null;
  let saved = {};
  try {
    const parsed = JSON.parse(existing.status_dates || '{}');
    if (isPlainObject(parsed)) saved = parsed;
  } catch { /* use the saved top-level dates for legacy rows without a history */ }
  // Incoming history has already passed field validation. An explicitly
  // supplied history replaces it; an omitted history preserves other events.
  const supplied = JSON.parse(changes.status_dates || '{}');
  const dates = { ...(changes.status_dates === undefined ? saved : supplied) };
  const priorStatus = existing.status || 'sent';
  const status = changes.status || priorStatus;
  const initialDates = [changes.date, supplied.sent, status === 'sent' ? changes.status_date : ''].filter(Boolean);
  const sent = initialDates[0] || existing.date || saved.sent
    || (priorStatus === 'sent' && existing.status_date) || karachiNowString().slice(0, 10);
  if (initialDates.some(date => date !== sent)) return 'Outreach date and status_dates.sent must match';
  if (changes.status_date && supplied[status] && changes.status_date !== supplied[status])
    return 'status_date and the date in status_dates must match';
  const active = status === 'sent' ? sent : changes.status_date || dates[status] || saved[status]
    || (status === priorStatus ? existing.status_date || sent : karachiNowString().slice(0, 10));
  dates.sent = sent;
  dates[status] = active;
  const history = JSON.stringify(dates);
  if (changes.date !== undefined || sent !== existing.date) changes.date = sent;
  if (changes.status_date !== undefined || active !== existing.status_date) changes.status_date = active;
  if (changes.status_dates !== undefined || history !== existing.status_dates) changes.status_dates = history;
  return null;
}

function validateBody(resourceName, resource, body, partial, existing = null, opts = {}) {
  if (!isPlainObject(body)) return { error: 'Send the data as an object' };
  // Cycle 11 (300): typo wala field (workspce_id) chup chaap ignore
  // nahi hota. Sync ke maloom extra nishaan (id/order waghera) chaltay
  // hain, provider ke extra field analytics refresh par bhi chaltay hain.
  if (opts.strictUnknown) {
    const extraOk = new Set(opts.extraOk || []);
    const unknown = Object.keys(body).filter((k) => !Object.hasOwn(resource.fields, k) && !extraOk.has(k)); // Cycle 25 (655): constructor/toString bhi anjaan field hai
    if (unknown.length) return { error: `Unknown field: ${unknown.join(', ')}` };
  }
  const out = {};
  for (const [field, rule] of Object.entries(resource.fields)) {
    const required = rule[2] === true;
    if (body[field] === undefined) {
      if (required && !partial) return { error: `${field} is required` };
      continue;
    }
    if (resourceName === 'posts' && field === 'recycle_until') {
      if (body[field] !== '' && !validRepeatEnd(body[field]))
        return {error:'Use a valid YYYY-MM-DD repeat end date or leave it blank.'};
      out[field] = body[field];
      continue;
    }
    if (resourceName === 'posts' && field === 'team_video_asset_id') {
      const id = body[field];
      if (id !== null && (typeof id !== 'string' || !/^med_[a-f0-9]{18}$/.test(id)))
        return { error: 'Choose a video from this workspace’s Media Studio or detach it.' };
      out[field] = id;
      continue;
    }
    if (resourceName === 'posts' && field === 'comment_dm') {
      const rule = cleanCommentDm(body[field]);
      if (rule.error) return { error: rule.error };
      out[field] = rule.value;
      continue;
    }
    if (resourceName === 'posts' && field === 'media_files') {
      const files = autoPublish.cleanMediaFiles(body[field]);
      if (files.error) return { error: files.error };
      out[field] = files.value;
      continue;
    }
    if (resourceName === 'posts' && field === 'live_url') {
      const link = body[field] ?? '';
      if (link !== '' && (typeof link !== 'string' || link.length > 500 || badChars(link) || !/^https?:\/\/[^\s@]+$/i.test(link) || !URL.canParse(link)))
        return { error: 'The link of the live post must start with https:// and have at most 500 characters.' };
      out[field] = link;
      continue;
    }
    if (resourceName === 'posts' && field === 'youtube_title') {
      const title = body[field];
      if (title === null || title === '') { out[field] = null; continue; }
      if (typeof title !== 'string' || title.length > 200 || !hasVisible(title) || badChars(title)
          || /[\u0000-\u001f<>\p{Cs}]/u.test(title) || [...title].length > 100)
        return { error: 'Use 1–100 visible characters on one line for the YouTube title, without angle brackets or controls.' };
      out[field] = title;
      continue;
    }
    if (resourceName === 'posts' && ['workspace_id','assignee_member_id'].includes(field)
        && (body[field] === null || body[field] === 0)) {
      out[field] = null; continue;
    }
    if (resourceName === 'posts' && field === 'platform_meta' && (body[field] === null || body[field] === '')) {
      out[field] = '{}'; continue;
    }
    if (resourceName === 'posts' && field === 'creation_method' && (body[field] === null || body[field] === '')) {
      out[field] = 'ui'; continue;
    }
    if (resourceName === 'posts' && ['post_group_id', 'signature_id', 'customer_id', 'release_id', 'automation_id'].includes(field)
        && (body[field] === null || body[field] === '')) {
      out[field] = null; continue;
    }
    if (resourceName === 'posts' && field === 'repeat_every_days') {
      const rv = body[field];
      if (rv === null || rv === '' || rv === 0 || rv === '0') {
        out[field] = null; continue;
      }
      const n = typeof rv === 'number' ? rv : (typeof rv === 'string' && /^\d+$/.test(rv.trim()) ? Number(rv.trim()) : NaN);
      if (!Number.isInteger(n) || n < 1 || n > 30) {
        return { error: 'repeat_every_days must be an integer between 1 and 30, or null.' };
      }
      out[field] = n; continue;
    }
    if (resourceName === 'posts' && field === 'thread_delay_minutes') {
      const tv = body[field];
      if (tv === null || tv === '') {
        out[field] = 0; continue;
      }
      const n = typeof tv === 'number' ? tv : (typeof tv === 'string' && /^\d+$/.test(tv.trim()) ? Number(tv.trim()) : NaN);
      if (!Number.isInteger(n) || n < 0 || n > 120) {
        return { error: 'thread_delay_minutes must be an integer between 0 and 120.' };
      }
      out[field] = n; continue;
    }
    if(resourceName==='analytics'&&['reach','engagement','posts_count'].includes(field)&&body[field]===null){
      out[field]=null;continue;
    }
    const PRESERVE31 = { posts: ['text', 'comment'],
      outreach: ['note', 'website_issue', 'reply', 'next_action'],
      inbox: ['message', 'reply'], library: ['content'] }; // Cycle 31 (780)
    const preserve31 = (PRESERVE31[resourceName] || []).includes(field);
    const v = cleanValue(rule, body[field], { preserve: preserve31, bio: resourceName === 'bio-links', emptyDefault: ['history', 'thread_items', 'alt_texts'].includes(field) ? '[]' : '{}' }); // Cycle 33 (821) + Cycle 39 (943)
    // Cycle 31 (780): preserve field mein na-dikhne wala text bhi
    // mana hai, sirf spaces khali bantay hain.
    if (preserve31 && typeof v === 'string' && v.trim() !== '' && !hasVisible(v)) {
      return { error: `Enter visible text in ${field}` };
    }
    if (v === null) return { error: `${field} is not valid` };
    if (required && v === '') return { error: `${field} cannot be empty` };
    if (required && typeof v === 'string' && !hasVisible(v)) return { error: `Enter visible text in ${field}` }; // Cycle 30 (753)
    out[field] = v;
  }
  if (!partial && Object.keys(out).length === 0) return { error: 'Send some data, an empty record cannot be created' };
  // Cycle 40 (957): @@handle aik @ hai, aur maloom platform ke
  // profile link se asal handle nikalta hai, warna milan toot-ta tha
  for (const f of ['account', 'handle', 'from_account', 'brand', 'sender']) {
    if (typeof out[f] !== 'string' || !out[f]) continue;
    const prof40 = /^(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|facebook\.com|fb\.com|linkedin\.com|youtube\.com|tiktok\.com|x\.com|twitter\.com|threads\.net|pinterest\.com|snapchat\.com|telegram\.org|t\.me|discord\.com|tumblr\.com)\/(?:in\/|company\/|channel\/|c\/)?@?([A-Za-z0-9._-]{1,60})\/?(?:[?#].*)?$/i.exec(out[f].trim())
      || /^(?:https?:\/\/)?(?:www\.)?reddit\.com\/(u\/[A-Za-z0-9_-]{1,60})\/?(?:[?#].*)?$/i.exec(out[f].trim())
      || /^(?:https?:\/\/)?(?:www\.)?bsky\.app\/profile\/@?([A-Za-z0-9._-]{1,60})\/?(?:[?#].*)?$/i.exec(out[f].trim());
    if (prof40) out[f] = prof40[1].startsWith('u/') ? prof40[1] : '@' + prof40[1];
    else out[f] = out[f].replace(/^@{2,}(?=\S)/, '@');
  }
  // Reconcile the same event's mirrors before checking the full chronology.
  // Only the existing Outreach REST partial-update path uses this.
  if (resourceName === 'outreach' && partial && existing) {
    const conflict = reconcileOutreachUpdate(existing, out);
    if (conflict) return { error: conflict };
  }
  // Cross-field rules (PUT par existing row se merge karke check)
  const merged = { ...(existing || {}), ...out };
  if (resourceName === 'posts') {
    if (teamVideoShapeIssue(existing, merged))
      return { error: TEAM_VIDEO_CONFLICT, code: 'team_video_draft_only' };
    if (out.recycle_until && !merged.recycle)
      return {error:'Choose a repeat interval before setting its end date.'};
    if (out.recycle === 0 && existing?.recycle_until) out.recycle_until = '';
  }
  if (resourceName === 'posts' && merged.platform === 'WhatsApp Business'
      && ['ready', 'posted'].includes(merged.status)
      && (!existing || merged.status !== existing.status || merged.platform !== existing.platform)) {
    return { error: 'WhatsApp Business uses messages and templates. Use WhatsApp Automation instead of scheduling a feed post.' };
  }
  if (resourceName === 'posts' && merged.status === 'ready') {
    const issue = autoPublish.hasVideoFile(merged.media_files) ? '' : readinessIssue(merged);
    if (issue) return { error: issue };
  }
  if (resourceName === 'posts' && merged.status === 'ready' && !merged.date) {
    return { error: 'A ready post needs a date' };
  }
  if (resourceName === 'posts' && merged.date
      && (merged.status === 'ready' || (merged.status === 'posted' && merged.time))) {
    const issue = postClock.problem(merged.date, merged.time, merged.timezone || 'Asia/Karachi');
    if (issue) return { error: issue };
    if (merged.status === 'ready' && !merged.time && (!partial || out.status === 'ready'))
      out.time = '09:00';
  }
  // Cycle 13 (352): posted ka matlab publish ho chuki hai, mustaqbil
  // ki date wali post posted nahi ho sakti (ready/schedule alag hai)
  if (resourceName === 'posts' && merged.status === 'posted' && merged.date
      && merged.date > zonedToday(merged.timezone)) { // Cycle 15 (399)
    return { error: 'A posted post cannot have a future date, mark it ready or schedule it first' };
  }
  // Cycle 27 (692): aaj ki date par aagay ka waqt bhi mustaqbil hai.
  // Sirf date dekhne se aaj 23:59 wali post subah hi posted ban jati thi.
  if (resourceName === 'posts' && merged.status === 'posted' && merged.date
      && merged.time && postDueKarachi(merged) > karachiNowString()) {
    return { error: 'A posted post cannot have a future time, mark it ready or schedule it first' };
  }
  // Cycle 22 (576): posted baghair date ke reh jati thi (API/MCP/team
  // tool teeno par), phir pull par local date bhi ur jati thi.
  // Date post ke timezone ki aaj hai, jaisay tool mein hai.
  if (resourceName === 'posts' && merged.status === 'posted' && !merged.date) {
    out.date = zonedToday(merged.timezone);
    merged.date = out.date;
  }
  // Cycle 13 (351): outreach ki tareekhein mustaqbil ki hon to
  // follow-up due wala hisaab ulta ho jata tha (din negative atay thay)
  if (resourceName === 'outreach') {
    const today = karachiNowString().slice(0, 10);
    let dates = {};
    try { dates = JSON.parse(merged.status_dates || '{}'); } catch { dates = {}; }
    const all = [merged.date, merged.status_date, ...Object.values(dates || {})].filter(Boolean);
    if (all.some((d) => d > today)) {
      return { error: 'Outreach date cannot be in the future' };
    }
  }
  // Cycle 17 (466): platform baghair record summary mein dikhta hi nahi tha
  if (resourceName === 'analytics' && !merged.platform) {
    return { error: 'An analytics record needs a platform' };
  }
  // Cycle 18 (499): tareekh baghair analytics record latest/growth ka
  // hisaab kharab karta tha. Na bhejo to aaj (Karachi) lagti hai.
  if (resourceName === 'analytics' && !merged.date) {
    out.date = karachiNowString().slice(0, 10);
    merged.date = out.date;
  }
  // Cycle 18 (479): profile link handle/account nahi banta, warna
  // connection se milan kabhi nahi hota aur publish atka rehta hai
  const linkLike = (v) => typeof v === 'string'
    && (/:\/\//.test(v) || /\.(com|net|org|io|social)\//i.test(v)
      || /^@?www\./i.test(v.trim())); // Cycle 36 (887): www. wala domain handle/brand nahi hai
  if (resourceName === 'outreach' && linkLike(merged.from_account)) {
    return { error: 'from_account must be a username only, not the full profile link' };
  } // Cycle 19 (521)
  if (resourceName === 'outreach' && merged.date) {
    let dates = {};
    try { dates = JSON.parse(merged.status_dates || '{}'); } catch { dates = {}; }
    if (dates && dates.sent && dates.sent !== merged.date) {
      return { error: 'Outreach date and status_dates.sent must match' };
    }
  } // Cycle 19 (521)
  // Cycle 25 (667): sirf '@' account/brand nahi hai, milan khali
  // naam se takra jata tha
  const atOnly = (v) => typeof v === 'string' && /^@+$/.test(v.trim());
  if (atOnly(merged.account) || atOnly(merged.handle) || atOnly(merged.sender) // Cycle 27 (706)
      || atOnly(merged.from_account) || atOnly(merged.brand)) {
    return { error: 'Account/brand cannot be only @, enter the real name' };
  }
  // Cycle 26 (672): '?', '#' ya beech wala '/' account/handle
  // nahi hai. Profile link toot-ta tha aur publish guard kabhi
  // milta hi nahi tha. Reddit wala 'u/naam' asal shakl hai.
  // Cycle 37 (901): ; & = % " < > | ` ${} waghera wala handle asal
  // username nahi hai. Space wala page naam (Candy & Co, Asad's
  // Page, 100% Deals) chalta hai, is liye us ki rok halki hai.
  const badHandleShape = (v) => {
    if (typeof v !== 'string' || v.trim() === '') return false;
    const s = v.trim();
    if (/[?#\\:<>{}|`"]/.test(s)) return true;
    if (s.includes('/') && !/^u\/[^/]+$/i.test(s)) return true;
    if ((s.replace(/^@+/, '').match(/@/g) || []).length > 1) return true;
    return !/\s/.test(s) && /[;&=%()\[\]*!~^,]/.test(s);
  };
  if (badHandleShape(merged.account) || badHandleShape(merged.handle)
      || badHandleShape(merged.from_account)) {
    return { error: 'Account must be a username only, a handle containing ?, # or / is not accepted' };
  }
  // Cycle 26 (687): brand/sender naam bhi ho sakta hai (space wala
  // chalta hai), lekin '@' se shuru ho to wo handle hai aur link
  // wali shakl brand/sender nahi banti
  const badNamedHandle = (v) => typeof v === 'string' && v.trim() !== ''
    && (linkLike(v) || (v.trim().startsWith('@') && badHandleShape(v)));
  if (badNamedHandle(merged.brand) || badNamedHandle(merged.sender)) {
    return { error: 'Brand/sender must be a username or name only, not the full profile link' };
  }
  // Cycle 31 (779): '@' ke peeche sirf ZWJ wala account/handle/from/
  // sender/brand/naam dikhta hi nahi. Space wala page naam
  // (Candy Page) asal hai, wo waisay hi chalta hai.
  const invisibleHandle = (v) => typeof v === 'string' && v.trim() !== ''
    && !hasVisible(v.trim().replace(/^@+/, ''));
  if (invisibleHandle(merged.account) || invisibleHandle(merged.handle)
      || invisibleHandle(merged.from_account) || invisibleHandle(merged.sender)
      || invisibleHandle(merged.brand)
      || ((resourceName === 'library' || resourceName === 'bio-links')
        && invisibleHandle(merged.name))) {
    return { error: 'Account/brand/name needs visible text, not only @ or invisible characters' };
  }
  // Cycle 26 (673): follow-up ki tareekh DM se pehle nahi hoti.
  // Ulti tartib par due wala hisaab aur list dono ghalat thay.
  if (resourceName === 'outreach') {
    let dates = {};
    try { dates = JSON.parse(merged.status_dates || '{}'); } catch { dates = {}; }
    const sent = (dates && dates.sent) || merged.date || '';
    const order = ['sent', 'followup', 'followup2'];
    let prev = '';
    for (const k of order) {
      const d = dates && dates[k];
      if (d && prev && d < prev) {
        return { error: 'Outreach dates must be in order: DM first, then follow-up' };
      }
      if (d) prev = d;
    }
    if (sent && dates && ((dates.replied && dates.replied < sent)
        || (dates.closed && dates.closed < sent))) {
      return { error: 'The reply/closed date cannot be before the DM date' };
    }
    // Cycle 27 (707): jawab/band follow-up se pehle bhi nahi hota,
    // aur band jawab se pehle nahi hota. Ulti tartib due hisaab
    // aur list dono ko jhoota kar deti thi.
    const lastFollow = (dates && (dates.followup2 || dates.followup)) || '';
    if (dates && ((dates.replied && lastFollow && dates.replied < lastFollow)
        || (dates.closed && lastFollow && dates.closed < lastFollow)
        || (dates.replied && dates.closed && dates.closed < dates.replied))) {
      return { error: 'Outreach dates must be in order: DM, follow-up, then reply/closed' };
    }
    if (merged.date && merged.status_date && merged.status_date < merged.date) {
      return { error: 'status_date cannot be before the DM date' };
    }
  }
  if ((resourceName === 'posts' && linkLike(merged.account))
      || (resourceName === 'accounts' && linkLike(merged.handle))
      || (resourceName === 'analytics' && linkLike(merged.account))
      || (resourceName === 'inbox' && linkLike(merged.account))) {
    return { error: 'Account must be a username only, not the full profile link' };
  }
  // Cycle 18 (493): media kind ka content asal link ho, warna pull par
  // tool usay drop kar deta tha aur agla push server data ura deta tha
  if (resourceName === 'library' && merged.kind === 'media') {
    const okUrl = typeof merged.content === 'string' && merged.content.length <= 500
      && cleanValue(['url', 500], merged.content);
    if (!okUrl) return { error: 'Media link must be a valid http/https link' };
    // Cycle 36 (886): kinare walay spaces samait link save ho jata
    // tha, asal href shakl hi save hoti hai jaisay baqi URL fields
    out.content = cleanValue(['url', 500], merged.content);
    merged.content = out.content;
  }
  if (resourceName === 'inbox') {
    if (['dm','comment'].includes(merged.message_type)
        && (!merged.platform||!hasVisible(merged.account||'')||!hasVisible(merged.sender||'')))
      return {error:'Choose a receiving account and enter the sender for this DM or comment.'};
    if (merged.reply_confirmed && (!merged.platform||!hasVisible(merged.account||'')
        ||!hasVisible(merged.sender||'')||!hasVisible(merged.reply||'')||!['replied','closed'].includes(merged.status)))
      return {error:'Record a manually sent reply only when the original account, sender and reply are present.'};
  }
  // Cycle 18 (494): mustaqbil ka inbox message sab se naya ban kar
  // asal naye message daba deta tha
  if (resourceName === 'inbox' && merged.received_at
      && merged.received_at > karachiNowString().slice(0, 10)) {
    return { error: 'Inbox date cannot be in the future' };
  }
  // Cycle 18 (495): status_date aur status_dates aik hi baat kahen,
  // warna due hisaab aik tareekh aur list doosri dikhati thi
  if (resourceName === 'outreach' && merged.status_date) {
    let dates = {};
    try { dates = JSON.parse(merged.status_dates || '{}'); } catch { dates = {}; }
    const st = merged.status || 'sent';
    if (dates && dates[st] && dates[st] !== merged.status_date) {
      return { error: 'status_date and the date in status_dates must match' };
    }
  }
  // Cycle 9 (265): mustaqbil ka analytics record latest ban kar chart
  // kharab karta tha (live refresh par ye rok pehle se thi, manual/API par nahi)
  if (resourceName === 'analytics' && merged.date
      && merged.date > karachiNowString().slice(0, 10)) {
    return { error: 'Analytics date cannot be in the future' };
  }
  // Cycle 14 (380): '@Pixel' aur 'pixel' aik hi account hai, alag
  // series nahi banti (milan summary/lookup mein @ ke baghair hai,
  // likha hua naam waisa hi rehta hai).
  // Cycle 14 (381/382/383): ready/posted post platform ki limit se
  // lambi nahi hoti (X par 70,000 character ready ho jati thi), apnay
  // platform ki variant bhi limit mein ho, aur history/variants ki
  // shakal asal ho (history array, variants text wala object).
  if (resourceName === 'posts') {
    if (merged.youtube_title && (merged.workspace_id || merged.platform !== 'YouTube'
        || !['video', 'reel'].includes(merged.post_type)))
      return { error: 'An explicit YouTube title is only available for Personal Long video or Reel / Short posts.' };
    if (body.platform_meta !== undefined || (body.platform !== undefined && merged.platform_meta && merged.platform_meta !== '{}')) {
      const pm = validatePlatformMeta(merged.platform, body.platform_meta !== undefined ? out.platform_meta : merged.platform_meta);
      if (!pm.ok) return { error: pm.error };
      if (body.platform_meta !== undefined) {
        out.platform_meta = pm.json;
        merged.platform_meta = pm.json;
      }
    }
    if (body.thread_items !== undefined) {
      let parsedThreads = null;
      try { parsedThreads = JSON.parse(out.thread_items || '[]'); } catch { parsedThreads = null; }
      if (!Array.isArray(parsedThreads)) return { error: 'thread_items must be a JSON array' };
      if (parsedThreads.length > 25) return { error: 'thread_items allows at most 25 items' };
      for (const item of parsedThreads) {
        if (typeof item === 'string') {
          if (badChars(item) || !hasVisible(item) || [...item].length > 10000) {
            return { error: 'Each thread_items string must be visible text of at most 10,000 characters' };
          }
        } else if (isPlainObject(item)) {
          const allowedKeys = new Set(['text', 'media', 'alt_text', 'delay_minutes']);
          if (Object.keys(item).some((k) => !allowedKeys.has(k))) {
            return { error: 'thread_items objects only support text, media, alt_text, and delay_minutes' };
          }
          if (typeof item.text !== 'string' || badChars(item.text) || !hasVisible(item.text) || [...item.text].length > 10000) {
            return { error: 'Each thread_items object must include visible text (<= 10,000 chars)' };
          }
          if (item.media !== undefined && item.media !== '' && cleanValue(['url', 500], item.media) === null) {
            return { error: 'thread_items.media must be a valid http/https URL' };
          }
          if (item.alt_text !== undefined && (typeof item.alt_text !== 'string' || badChars(item.alt_text) || [...item.alt_text].length > 2000)) {
            return { error: 'thread_items.alt_text must be a string of at most 2,000 characters' };
          }
          if (item.delay_minutes !== undefined && (!Number.isInteger(item.delay_minutes) || item.delay_minutes < 0 || item.delay_minutes > 120)) {
            return { error: 'thread_items.delay_minutes must be an integer between 0 and 120' };
          }
        } else {
          return { error: 'thread_items must contain strings or thread item objects' };
        }
      }
    }
    if (body.alt_texts !== undefined) {
      let parsedAlts = null;
      try { parsedAlts = JSON.parse(out.alt_texts || '[]'); } catch { parsedAlts = null; }
      if (!Array.isArray(parsedAlts) || parsedAlts.length > 25
          || parsedAlts.some((x) => typeof x !== 'string' || badChars(x) || [...x].length > 2000)) {
        return { error: 'alt_texts must be a JSON array of up to 25 strings (<= 2,000 chars each)' };
      }
    }
    const LIMITS = PLATFORM_LIMITS;
    const seg = typeof Intl !== 'undefined' && Intl.Segmenter
      ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
    const count = (t) => seg ? [...seg.segment(String(t || ''))].length : [...String(t || '')].length;
    const captionCount = (platform, text) => platform === 'X (Twitter)' ? parseTweet(String(text || '')).weightedLength : count(text);
    let variants = {};
    try { variants = JSON.parse(merged.variants || '{}'); } catch { variants = null; }
    // Cycle 38 (921): variant ki key ig, google-business ya
    // Instagram jaisi shakl mein bhi asal platform hai. Aik hi
    // platform do shaklon mein aye to chup chaap aik nahi jeet-ti.
    if (variants && typeof variants === 'object' && !Array.isArray(variants)) {
      const normalizedVariants = {};
      let variantDup = false;
      for (const [k, v] of Object.entries(variants)) {
        const canonical = normPlatform(k);
        if (!canonical || Object.hasOwn(normalizedVariants, canonical)) { variantDup = true; break; }
        normalizedVariants[canonical] = v;
      }
      if (variantDup) {
        return { error: 'Variants are not valid: each platform may appear only once, by its real name or short name' };
      }
      variants = normalizedVariants;
      if (body.variants !== undefined) {
        out.variants = JSON.stringify(variants);
        merged.variants = out.variants;
      }
    }
    // Cycle 18 (480): anjaan platform wali variant aur be-had history
    // pull par tool mein kat jati thi, agla push asal data ura deta tha
    if (!variants || typeof variants !== 'object' || Array.isArray(variants)
        || Object.keys(variants).length > PLATFORMS.length
        || Object.entries(variants).some(([k, v]) => !Object.hasOwn(LIMITS, k) || typeof v !== 'string'
          || badChars(v) || v.length > LIMITS[k] * 16 || captionCount(k, v) > LIMITS[k] // Cycle 33 (821): hazaaron nishan aik grapheme ban kar payload nahi phulata
          || (v.trim() !== '' && !hasVisible(v)))) { // Cycle 25 (654/656) + Cycle 30 (753): na-dikhne wali variant limit nahi bachati
      return { error: 'Variants are not valid: each variant must be text within its platform limit' };
    }
    let history = [];
    try { history = JSON.parse(merged.history || '[]'); } catch { history = null; }
    // Cycle 39 (937): history ki tareekh bhi aam shakl se asal banti hai
    if (Array.isArray(history) && body.history !== undefined) {
      history = history.map((h) => (h && typeof h === 'object' && !Array.isArray(h)
        ? { ...h, at: normDate39(h.at) || h.at } : h));
      out.history = JSON.stringify(history);
      merged.history = out.history;
    }
    if (!Array.isArray(history) || history.length > 30
        || history.some((h) => !h || typeof h !== 'object' || Array.isArray(h)
          || Object.keys(h).some((k) => !['at', 'what'].includes(k)
            // "Return to review" stores its own id here, so a post sent back can still be edited
            && !(k === 'revision' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(h.revision)))
          || h.at === undefined || h.what === undefined || !hasVisible(h.what) // Cycle 30 (763): khali history entry nahi
          // Cycle 25 (668): history ki tareekh asal ho, mustaqbil ki na ho
          || (h.at !== undefined && (typeof h.at !== 'string'
            || !/^\d{4}-\d{2}-\d{2}$/.test(h.at)
            || cleanValue(['date', 20], h.at) !== h.at
            || h.at > karachiNowString().slice(0, 10)))
          || (h.what !== undefined && (typeof h.what !== 'string' || badChars(h.what) || h.what.length > 120 * 16 || count(h.what) > 120)))) { // Cycle 33 (821)
      return { error: 'History is not valid: it must be a list of entries with a date and text' };
    }
    if (merged.comment && !hasVisible(merged.comment)) {
      return { error: 'Enter visible text in the first comment' }; // Cycle 30 (753)
    }
    // Cycle 25 (658): pehla comment ready/posted par platform ki
    // had mein ho, jaisay tool mein hai (X par 5,000 nahi jata)
    if (['ready', 'posted'].includes(merged.status) && merged.platform && LIMITS[merged.platform]
        && count(merged.comment || '') > Math.min(5000, LIMITS[merged.platform])) {
      return { error: `Keep the first comment within ${Math.min(5000, LIMITS[merged.platform])} characters, ${merged.platform} would cut it off` };
    }
    if (['ready', 'posted'].includes(merged.status) && merged.platform && LIMITS[merged.platform]) {
      // Cycle 22 (581): LinkedIn Page par Profile wali variant bhi
      // chalti hai, jaisay tool preview/copy mein hai
      const variantText = hasVisible(variants[merged.platform]) ? variants[merged.platform]
        : (merged.platform === 'LinkedIn Page' && hasVisible(variants['LinkedIn Profile']) ? variants['LinkedIn Profile'] : '');
      const effective = (typeof variantText === 'string' && variantText.trim()) ? variantText : (merged.text || ''); // Cycle 19 (501): khali variant asal caption ko limit se nahi bachati
      if (captionCount(merged.platform, effective) > LIMITS[merged.platform]) {
        if (merged.platform === 'Mastodon')
          return { error: `OmniSocial uses ${LIMITS.Mastodon} characters for Mastodon scheduling. Your Mastodon server may differ. Shorten the caption or save a draft and copy the full text.` };
        return { error: `${merged.platform} allows ${LIMITS[merged.platform]} characters, shorten the caption or write a variant` };
      }
    }
  }
  // Cycle 28 (715): number baghair analytics record 0 ban kar
  // latest nahi banta, jaisay refresh par pehle se rok hai.
  if (resourceName === 'analytics' && !partial
      && !['followers', 'reach', 'engagement', 'posts_count']
        .some((k) => out[k] !== undefined && out[k] !== null)) {
    return { error: 'An analytics record needs at least one number' };
  }
  // Cycle 28 (716): outreach/inbox ki khali tareekh tool par aaj
  // ban jati thi, API par khali reh kar due hisaab se bahar thi.
  if (resourceName === 'outreach' && !merged.date) {
    out.date = karachiNowString().slice(0, 10);
    merged.date = out.date;
  }
  if (resourceName === 'outreach') {
    let dates = {};
    try { dates = JSON.parse(merged.status_dates || '{}'); } catch { dates = {}; }
    if (!dates || typeof dates !== 'object' || Array.isArray(dates)) dates = {};
    let changed = false;
    if (!dates.sent && merged.date) { dates.sent = merged.date; changed = true; }
    const st = merged.status || 'sent';
    if (!dates[st]) { dates[st] = merged.status_date || merged.date; changed = true; }
    if (!merged.status_date) { out.status_date = dates[st]; merged.status_date = out.status_date; }
    if (changed) { out.status_dates = JSON.stringify(dates); merged.status_dates = out.status_dates; }
  }
  if (resourceName === 'inbox' && !merged.received_at) {
    out.received_at = karachiNowString().slice(0, 10);
    merged.received_at = out.received_at;
  }
  return { data: out };
}

function parseTrustProxy(raw) {
  if (raw === undefined || raw === null || raw === '' || raw === false || raw === 'false' || raw === '0') return false;
  if (raw === true || raw === 'true') return true;
  // Cycle 12 (342): 'abc' / '-1' / '1.5' Express ko ja kar ajeeb
  // bartao karte thay. Sirf hops ki ginati (0-10) ya asal IP/CIDR
  // list chalti hai, baqi par server saaf wajah ke saath rukta hai.
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= 10) return raw;
  const s = String(raw).trim();
  if (/^\d+$/.test(s) && Number(s) <= 10) return Number(s);
  const net = require('net');
  const parts = s.split(',').map((x) => x.trim()).filter(Boolean);
  const okPart = (part) => {
    const [ip, prefix] = part.split('/');
    const family = net.isIP(ip);
    if (!family) return false;
    if (prefix === undefined) return true;
    return /^\d+$/.test(prefix) && Number(prefix) <= (family === 4 ? 32 : 128);
  };
  if (parts.length && parts.every(okPart)) return s;
  throw new Error('TRUST_PROXY is not valid: use a hop count such as 1, or a list of real IPs/CIDRs');
}

// Review access follows its original destination, never the post's present workspace.
const reviewScopeFor = post => post.workspace_id ? `w:${post.workspace_id}` : `p:${post.user_id}`;
const reviewAccessWhere = `(s.review_scope = 'p:' || CAST(? AS INTEGER) AND s.user_id = ?) OR EXISTS (
  SELECT 1 FROM workspace_members m WHERE s.review_scope = 'w:' || m.workspace_id
    AND m.user_id = ? AND m.status = 'active'
    AND (m.role IN ('owner','admin') OR (m.role = 'editor' AND s.user_id = ?))
)`;
const reviewAccessArgs = id => [id, id, id, id];
const reviewWorkspace = scope => typeof scope === 'string' && scope.startsWith('w:') ? Number(scope.slice(2)) : null;

function createApp(db, options = {}) {
  const secret = options.jwtSecret || process.env.JWT_SECRET;
  if (!secret) throw new Error('Set JWT_SECRET (see .env)');
  const nodeEnv = options.nodeEnv || process.env.NODE_ENV || 'development';
  if (nodeEnv === 'production' && String(secret).length < 32) {
    throw new Error('In production, JWT_SECRET must be at least 32 characters');
  }
  // Cycle 26 (679): 32 dafa wahi harf lamba hai, mazboot nahi
  if (nodeEnv === 'production' && new Set(String(secret)).size < 8) {
    throw new Error('In production, JWT_SECRET must be random, a single repeated character is not a valid secret');
  }
  const replyEnv = options.env || process.env;
  const allowInstagramOwnedComments = options.enableInstagramOwnedComments === true
    || replyEnv.OMNI_META_IG_OWNED_COMMENTS === '1';
  const allowMetaInboxReplies = options.enableMetaInboxReplies === true || replyEnv.OMNI_META_MESSENGER_REPLIES === '1';
  const rawReplyKey = options.metaInboxReplyJournalKey || replyEnv.OMNI_META_REPLY_JOURNAL_KEY;
  if (allowMetaInboxReplies && (typeof rawReplyKey !== 'string' || !rawReplyKey.trim())) {
    throw new Error('OMNI_META_REPLY_JOURNAL_KEY is required for Messenger replies');
  }
  const metaInboxReplyJournalKey = allowMetaInboxReplies ? loadKey(rawReplyKey) : null;
  const app = express();
  app.disable('x-powered-by');
  // Default trust proxy band: X-Forwarded-For spoof se rate limit bypass na ho.
  // Reverse proxy ke peeche ho to TRUST_PROXY=1 (ya hops ki tadaad) set karo.
  app.set('trust proxy', parseTrustProxy(
    options.trustProxy !== undefined ? options.trustProxy : process.env.TRUST_PROXY));

  // Keep request correlation without logging client-controlled route data.
  app.use(requestLogger());

  // Security headers (helmet jaisay, khud likhay)
  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'Cache-Control': 'no-store',
      'Permissions-Policy': 'camera=(), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Cross-Origin-Opener-Policy': 'same-origin',
    });
    next();
  });

  const hosted = options.hosted ?? process.env.OMNI_HOSTED_UI === '1';
  const billing = options.billing || {key:process.env.OMNI_STRIPE_TEST_KEY,origin:process.env.OMNI_PUBLIC_ORIGIN};
  const stripe = hosted && require('./billing-test').configure(billing);
  if (hosted) require('./hosted')(app,Boolean(stripe));

  // CORS: sirf allowlist walay origins (CORS_ORIGINS env, comma separated)
  // Cycle 15 (418): env mein akhir par '/' likh dene se origin kabhi
  // match hi nahi hota tha aur browser chup chaap rok deta tha
  // Cycle 23 (600): env mein path ya baray harf wala host likh dene
  // se origin kabhi match nahi hota tha. Har value asal origin mein
  // badal kar rakhi jati hai; kharab/wildcard value chup chaap nahi
  // chalti, wo list mein ati hi nahi.
  const origins = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000,https://asaddev42.github.io')
    .split(',').map((s) => {
      try {
        const u = new URL(s.trim());
        return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password
          ? u.origin : '';
      } catch { return ''; }
    }).filter(Boolean);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && origins.includes(origin)) {
      res.set({ 'Access-Control-Allow-Origin': origin, Vary: 'Origin' });
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, Idempotency-Key, X-Omni-Agent-Sig, X-Omni-Nonce, X-Omni-Agent-Id, X-Omni-Delegation-Chain, Mcp-Session-Id');
      res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.set('Access-Control-Max-Age', '86400');
    }
    // Cycle 35 (870): ijazat na ho to preflight par jhoota 204
    // nahi jata, browser ko saaf mana milta hai
    if (req.method === 'OPTIONS') {
      if (origin && !origins.includes(origin)) {
        res.set('Vary', 'Origin');
        return res.status(403).json({ error: 'This origin is not in the allowed list' });
      }
      // Cycle 37 (902) + Cycle 38 (933): preflight sirf usi
      // rastay ke asal method aur ijazat walay headers par 204
      // hai. /health par POST ya X-Evil header jhooti haan nahi.
      const wantMethod = String(req.headers['access-control-request-method'] || '').trim().toUpperCase();
      const wantHeaders = String(req.headers['access-control-request-headers'] || '')
        .split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
      const allowedCorsHeaders = [
        'content-type', 'authorization', 'idempotency-key',
        'x-omni-agent-sig', 'x-omni-nonce', 'x-omni-agent-id', 'x-omni-delegation-chain', 'mcp-session-id',
      ];
      if (wantHeaders.some((h) => !allowedCorsHeaders.includes(h))) {
        return res.status(403).json({ error: 'This header is not in the allowed list' });
      }
      const pathOnly = (req.path || '').replace(/\/+$/, '') || '/';
      const routeMethods = [
        [/^\/(?:health|api\/health)$/, ['GET']],
        [/^\/api\/auth\/(?:register|login|verify-email|resend-verify|forgot-password|reset-password|logout|change-password)$/, ['POST']],
        [/^\/api\/auth\/me$/, ['GET', 'DELETE']],
        [/^\/api\/auth\/export$/, ['GET']],
        [/^\/api\/analytics\/(?:summary|export\.(?:csv|md|pptx|xlsx))$/, ['GET']],
        [/^\/api\/analytics\/refresh$/, ['POST']],
        [/^\/api\/analytics\/live\/channels$/, ['GET']],
        [/^\/api\/analytics\/github\/repos$/, ['GET', 'POST']],
        [/^\/api\/analytics\/github\/repos\/[^/]+$/, ['DELETE']],
        [/^\/api\/analytics\/github\/repos\/[^/]+\/sync$/, ['POST']],
        [/^\/api\/analytics\/github\/repos\/[^/]+\/trend$/, ['GET']],
        [/^\/api\/analytics\/live\/channels\/[1-9]\d{0,9}\/sync$/, ['POST']],
        [/^\/api\/analytics\/live\/(?:posts|accounts)\/refresh$/, ['POST']],
        [/^\/api\/analytics\/live\/posts\/results$/, ['GET']],
        [/^\/api\/comments\/youtube$/, ['GET']],
        [/^\/api\/media$/, ['GET', 'POST']],
        [/^\/api\/media\/storage-config$/, ['GET']],
        [/^\/api\/support\/tickets$/, ['GET', 'POST']],
        [/^\/api\/support\/staff\/tickets$/, ['GET']],
        [/^\/api\/support\/(?:staff\/)?tickets\/[0-9a-f-]{36}$/i, ['GET']],
        [/^\/api\/caption-check$/, ['POST']],
        [/^\/api\/public-bio$/, ['GET','PUT','DELETE']],
        [/^\/api\/funnel-sites\/[A-Za-z0-9_-]{1,64}$/, ['GET','PUT','DELETE']],
        [/^\/api\/funnel-sites\/[A-Za-z0-9_-]{1,64}\/leads$/, ['GET']],
        [/^\/api\/support\/tickets\/[0-9a-f-]{36}\/(?:replies|reopen)$/i, ['POST']],
        [/^\/api\/support\/staff\/tickets\/[0-9a-f-]{36}\/(?:replies|close)$/i, ['POST']],
        [/^\/api\/media\/med_[a-f0-9]{18}$/, ['GET', 'PATCH', 'DELETE']],
        [/^\/api\/media\/med_[a-f0-9]{18}\/thumbnail$/, ['POST']],
        [/^\/api\/media\/stock$/, ['GET']],
        [/^\/api\/media\/med_[a-f0-9]{18}\/blob$/, ['GET', 'HEAD']],
        [/^\/api\/(?:posts|accounts|outreach|analytics|library|inbox|bio-links)$/, ['GET', 'POST']],
        [/^\/api\/outreach\/opt-outs$/, ['GET', 'POST']],
        [/^\/api\/posts\/due$/, ['GET']],
        [/^\/api\/posts\/streak$/, ['GET']],
        [/^\/api\/posts\/[^/]+\/reschedule$/, ['PATCH']],
        [/^\/api\/posts\/[^/]+\/share$/, ['POST']],
        [/^\/api\/posts\/[^/]+\/repeat$/, ['POST']],
        [/^\/api\/posts\/[^/]+\/review-decision$/, ['POST']],
        [/^\/api\/posts\/[^/]+\/review-opinion$/, ['GET', 'POST']],
        [/^\/api\/workspaces\/[^/]+\/two-person-approval$/, ['PUT']],
        [/^\/api\/posts\/[^/]+\/carousel-references$/, ['GET', 'PUT']],
        [/^\/api\/posts\/[^/]+\/carousel-references\/[^/]+\/original$/, ['GET']],
        [/^\/api\/(?:posts|accounts|outreach|analytics|library|inbox|bio-links)\/[^/]+$/, ['PUT', 'DELETE']],
        [/^\/api\/queue$/, ['GET']],
        [/^\/api\/auto-publish$/, ['GET']],
        [/^\/api\/auto-publish\/check$/, ['POST']],
        [/^\/api\/queue\/[^/]+\/retry$/, ['POST']],
        [/^\/api\/queue\/[1-9]\d{0,14}\/resolve-hold$/, ['POST']],
        [/^\/api\/sync$/, ['GET', 'POST']],
        [/^\/api\/share\/[^/]+\/comment$/, ['POST']],
        [/^\/api\/share\/[^/]+\/comments$/, ['GET', 'POST']],
        [/^\/api\/share\/[^/]+$/, ['GET', 'DELETE']],
        [/^\/api\/share-links$/, ['GET']],
        [/^\/api\/share-sets$/, ['GET', 'POST']],
        [/^\/api\/share-sets\/[^/]+$/, ['DELETE']],
        [/^\/api\/share-set\/[^/]+\/(?:open|answer)$/, ['POST']],
        [/^\/api\/share-links\/[^/]+\/comments$/, ['GET']],
        [/^\/api\/channels\/catalog$/, ['GET']],
        [/^\/api\/connections$/, ['GET']],
        [/^\/api\/connections\/options$/, ['GET']],
        [/^\/api\/connections\/direct$/, ['GET', 'POST']],
        [/^\/api\/connections\/direct\/capabilities$/, ['GET']],
        [/^\/api\/connections\/direct\/[^/]+$/, ['PATCH', 'DELETE']],
        [/^\/api\/connections\/direct\/[^/]+\/test$/, ['POST']],
        [/^\/api\/customers$/, ['GET', 'POST']],
        [/^\/api\/customers\/[^/]+$/, ['PATCH', 'DELETE']],
        [/^\/api\/channel-sets$/, ['GET', 'POST']],
        [/^\/api\/channel-sets\/[^/]+$/, ['PATCH', 'DELETE']],
        [/^\/api\/signatures$/, ['GET', 'POST']],
        [/^\/api\/signatures\/[^/]+$/, ['PATCH', 'DELETE']],
        [/^\/api\/tags$/, ['GET', 'POST']],
        [/^\/api\/tags\/[^/]+$/, ['PATCH', 'DELETE']],
        [/^\/api\/channel-slots\/[^/]+$/, ['GET', 'PUT']],
        [/^\/api\/slots\/find-next$/, ['POST']],
        [/^\/api\/workflow-jobs$/, ['GET']],
        [/^\/api\/workflow-jobs\/dead-letters$/, ['GET']],
        [/^\/\.well-known\/oauth-(?:authorization-server|protected-resource)$/, ['GET']],
        [/^\/api\/oauth\/register$/, ['POST']],
        [/^\/api\/oauth\/authorize$/, ['GET', 'POST']],
        [/^\/api\/oauth\/(?:token|revoke)$/, ['POST']],
        [/^\/api\/oauth\/apps$/, ['GET']],
        [/^\/api\/oauth\/apps\/[^/]+$/, ['DELETE']],
        [/^\/api\/mcp$/, ['GET', 'POST']],
        [/^\/api\/mcp\/sse$/, ['GET']],
        [/^\/api\/mcp\/relays$/, ['GET', 'POST']],
        [/^\/api\/mcp\/relays\/heartbeat$/, ['POST']],
        [/^\/api\/mcp\/relays\/[^/]+$/, ['DELETE']],
        [/^\/api\/api-keys$/, ['GET', 'POST']],
        [/^\/api\/api-keys\/[^/]+$/, ['DELETE']],
        [/^\/api\/rss-feeds$/, ['GET', 'POST']],
        [/^\/api\/rss-feeds\/check$/, ['POST']],
        [/^\/api\/rss-feeds\/[^/]+$/, ['PATCH', 'DELETE']],
        [/^\/api\/rss-feeds\/[^/]+\/poll$/, ['POST']],
        [/^\/api\/webhooks$/, ['GET', 'POST']],
        [/^\/api\/webhooks\/[^/]+$/, ['PATCH', 'DELETE']],
        [/^\/api\/webhooks\/[^/]+\/test$/, ['POST']],
        [/^\/api\/webhooks\/[^/]+\/deliveries$/, ['GET']],
        [/^\/api\/short-links$/, ['GET', 'POST']],
        [/^\/api\/short-links\/[^/]+$/, ['PATCH', 'DELETE']],
        [/^\/api\/short-links\/[^/]+\/restore$/, ['POST']],
        [/^\/api\/short-links\/[^/]+\/stats$/, ['GET']],
        [/^\/r\/[^/]+$/, ['GET']],
        [/^\/api\/trust\/agents$/, ['GET', 'POST']],
        [/^\/api\/trust\/agents\/[^/]+\/(?:rotate|revoke)$/, ['POST']],
        [/^\/api\/trust\/delegations$/, ['GET', 'POST']],
        [/^\/api\/trust\/delegations\/verify$/, ['POST']],
        [/^\/api\/trust\/evidence(?:\/(?:verify|export))?$/, ['GET']],
        [/^\/api\/trust\/traces$/, ['GET']],
        [/^\/api\/v1\/.*$/, ['GET', 'POST', 'PATCH', 'DELETE']],
        [/^\/api\/connections\/(?:start|complete)$/, ['POST']],
        [/^\/api\/connections\/[^/]+\/(?:refresh|publishing|migrate|sync)$/, ['POST']],
        [/^\/api\/connections\/[^/]+\/scope-check$/, ['GET']],
        [/^\/api\/integrations\/connect-link$/, ['GET', 'POST']],
        [/^\/api\/integrations\/connect-link\/[^/]+$/, ['DELETE']],
        [/^\/api\/automations$/, ['GET', 'POST']],
        [/^\/api\/automations\/opt-outs$/, ['GET', 'POST', 'DELETE']],
        [/^\/api\/automations\/opt-outs\/[^/]+$/, ['DELETE']],
        [/^\/api\/automations\/[^/]+$/, ['GET', 'PATCH', 'DELETE']],
        [/^\/api\/automations\/[^/]+\/runs$/, ['GET']],
        [/^\/api\/plugs$/, ['GET', 'POST']],
        [/^\/api\/plugs\/executions$/, ['GET']],
        [/^\/api\/plugs\/[^/]+$/, ['GET', 'PATCH', 'DELETE']],
        [/^\/api\/notifications$/, ['GET']],
        [/^\/api\/notifications\/prefs$/, ['GET', 'PUT']],
        [/^\/api\/notifications\/(?:read-all|[^/]+\/read)$/, ['POST']],
        [/^\/api\/announcements$/, ['GET', 'POST']],
        [/^\/api\/announcements\/[^/]+$/, ['DELETE']],
        [/^\/api\/copilot\/assistant$/, ['GET']],
        [/^\/api\/copilot\/threads(?:\/[^/]+\/messages)?$/, ['GET', 'POST']],
        [/^\/api\/hitl\/approvals$/, ['GET']],
        [/^\/api\/hitl\/approvals\/[^/]+\/decide$/, ['POST']],
        [/^\/api\/ai\/(?:clip-youtube|extract-url|generate-image|generate-slideshow|generate-video|research-to-post|split-thread)$/, ['POST']],
        [/^\/api\/ai\/(?:connectors|runs(?:\/[^/]+)?)$/, ['GET']],
        [/^\/api\/ai\/connectors\/[^/]+\/invoke$/, ['POST']],
        [/^\/api\/enterprise\/branding$/, ['GET', 'PUT']],
        [/^\/api\/enterprise\/embed\/token$/, ['POST']],
        [/^\/api\/admin\/(?:overview|status|posts\/[^/]+\/debug)$/, ['GET']],
        [/^\/api\/integrations\/connect-link\/[A-Za-z0-9_-]{1,80}\/renew$/, ['POST']],
        [/^\/api\/connections\/[^/]+$/, ['DELETE']],
        [/^\/api\/workspaces$/, ['GET', 'POST']],
        [/^\/api\/workspaces\/[1-9]\d{0,14}\/records$/, ['GET', 'POST']],
        [/^\/api\/workspaces\/[^/]+$/, ['PUT', 'DELETE']],
        [/^\/api\/workspaces\/[^/]+\/(?:leave|invite|accept)$/, ['POST']],
        [/^\/api\/workspaces\/[^/]+\/members$/, ['GET']],
        [/^\/api\/oauth\/connect\/(?:facebook|facebook[-_]page)\/(?:start|pages(?:\/preview)?)$/, ['POST']],
        [/^\/api\/oauth\/connect\/instagram\/(?:start|pages(?:\/preview)?)$/, ['POST']],
        [/^\/api\/oauth\/connect\/(?:instagram-standalone|threads|linkedin|tiktok|tiktok-business|pinterest|reddit|x|dribbble|twitch|kick|whop|vk|mewe)\/start$/, ['POST']],
        [/^\/api\/oauth\/connect\/(?:linkedin-page|youtube|gbp|tumblr)\/(?:start|pages(?:\/preview)?)$/, ['POST']],
        [/^\/api\/oauth-apps\/byok$/, ['GET', 'POST']],
        [/^\/api\/oauth-apps\/byok\/[a-z-]{1,40}$/, ['DELETE']],
        [/^\/api\/workspaces\/[^/]+\/members\/[^/]+$/, ['PUT', 'DELETE']],
        [/^\/api\/workspaces\/[1-9]\d{0,14}\/invitations\/[1-9]\d{0,14}$/, ['DELETE']],
        ...(allowMetaInboxReplies ? [[/^\/api\/workspaces\/[1-9]\d{0,14}\/meta-inbox\/accounts\/[1-9]\d{0,14}\/conversations\/[A-Za-z0-9._-]{1,1400}\/reply$/, ['POST']]] : []),
        ...(allowInstagramOwnedComments ? [[/^\/api\/workspaces\/[1-9]\d{0,14}\/meta-inbox\/accounts\/[1-9]\d{0,14}\/owned-media(?:\/[A-Za-z0-9._-]{1,1400}\/comments)?$/, ['GET']]] : []),
        [/^\/api\/workspaces\/[1-9]\d{0,14}\/post-comments\/accounts(?:\/[1-9]\d{0,14}\/latest)?$/, ['GET']],
        [/^\/api\/workspaces\/[1-9]\d{0,14}\/post-comments\/accounts\/[1-9]\d{0,14}\/actions$/, ['POST']],
        [/^\/api\/workspaces\/[1-9]\d{0,14}\/meta-inbox\/accounts(?:\/[1-9]\d{0,14}\/conversations(?:\/[A-Za-z0-9._-]{1,1400}\/messages)?)?$/, ['GET']],
        [/^\/api\/workspaces\/[1-9]\d{0,14}\/whatsapp\/inbox\/[A-Za-z0-9_-]{1,128}\/(?:assign|takeover|reply)$/, ['POST']],
        [/^\/api\/workspaces\/[^/]+\/audit$/, ['GET']],
        [/^\/api\/workspaces\/[^/]+\/billing$/, ['GET']],
        [/^\/api\/workspaces\/[^/]+\/billing\/(?:checkout|portal)$/, ['POST']],
        [/^\/api\/workspaces\/[1-9]\d{0,14}\/whatsapp\/inbox(?:\/[A-Za-z0-9_-]{1,128})?$/, ['GET']],
        [/^\/api\/workspaces\/[1-9]\d{0,14}\/whatsapp\/rule-drafts$/, ['GET']],
        [/^\/api\/ads\/(?:platforms|accounts)$/, ['GET']],
        [/^\/api\/ads\/mcp$/, ['GET']],
        [/^\/api\/ads\/mcp\/(?:meta|google|tiktok|linkedin|other)$/, ['DELETE']],
        [/^\/api\/ads\/mcp\/(?:meta|google|tiktok|linkedin|other)\/tools$/, ['GET']],
        [/^\/api\/ads\/mcp\/(?:(?:meta|google|tiktok|linkedin|other)\/(?:connect|call)|callback\/(?:meta|google|tiktok|linkedin|other))$/, ['POST']],
        [/^\/api\/ads\/campaigns$/, ['GET', 'POST']],
        [/^\/api\/ads\/campaigns\/[1-9]\d{0,14}$/, ['PATCH']],
        [/^\/api\/ads\/(?:connect|callback)\/(?:meta|google|tiktok|linkedin)$/, ['POST']],
        [/^\/api\/ads\/(?:accounts|logins)\/[1-9]\d{0,14}$/, ['DELETE']],
        [/^\/api\/ads\/accounts\/[1-9]\d{0,14}\/(?:select|sync)$/, ['POST']],
        [/^\/api\/workspaces\/[1-9]\d{0,14}\/whatsapp\/rule-drafts\/(?:welcome|keyword|away|followup)$/, ['PUT']],
        [/^\/api\/workspaces\/[1-9]\d{0,14}\/whatsapp\/inbox\/[A-Za-z0-9_-]{1,128}\/notes$/, ['POST']],
        [/^\/api\/workspaces\/[1-9]\d{0,14}\/whatsapp\/inbox\/[A-Za-z0-9_-]{1,128}\/notes\/[1-9]\d{0,14}$/, ['DELETE']],
        [/^\/api\/mail\/settings$/, ['GET', 'PUT']],
        [/^\/api\/mail\/report\/preview$/, ['GET']],
        [/^\/api\/mail\/(?:test|people|start|report\/send|people\/[1-9]\d{0,14}\/ask)$/, ['POST']],
        [/^\/api\/mail\/people\/[1-9]\d{0,14}$/, ['PUT', 'DELETE']],
      ];
      const route = routeMethods.find(([re]) => re.test(pathOnly));
      if (!route) {
        return res.status(404).json({ error: 'Route not found' });
      }
      if (wantMethod && wantMethod !== 'OPTIONS' && !route[1].includes(wantMethod)) {
        res.set('Allow', [...route[1], 'OPTIONS'].join(', '));
        return res.status(405).json({ error: 'This method is not allowed on this route' });
      }
      return res.sendStatus(204);
    }
    next();
  });

  // Scan fix: JSON ke ilawa kisi aur Content-Type par body aye to
  // saaf 415 milta hai. Pehle body chup chaap khali samjhi jati thi
  // aur jawab "platform is required" jaisa gumrah kun ata tha, asal
  // masla (ghalat Content-Type) pata hi nahi chalta tha. Baghair
  // body wali request (logout waghera) par ye rok nahi hai.
  app.use((req, res, next) => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
    const len = Number(req.headers['content-length'] || 0);
    const hasBody = len > 0 || req.headers['transfer-encoding'] !== undefined;
    if (!hasBody) return next();
    const ct = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (ct === 'application/json' || /^application\/[a-z0-9.+-]+\+json$/.test(ct)) return next();
    if (ct === 'application/x-www-form-urlencoded'
        && (/^\/integrations\/connect(?:\/[A-Za-z0-9_-]{1,120}\/start|-choose)$/.test(req.path) || /^\/api\/oauth\/(?:token|revoke)$/.test(req.path) || /^\/api\/auth\/sso\/[^/]+\/callback$/.test(req.path) || /^\/p\/[^/]+\/form\/[^/]+$/.test(req.path)
          || /^\/mail\/(?:stop|start|confirm)\//.test(req.path))) return next(); // the last ones are the links in an e-mail, pressed in a mail program
    if ((ct === 'multipart/form-data' || ct.startsWith('image/') || ct.startsWith('video/') || ct === 'application/octet-stream')
        && /^\/api\/media(?:\/[^/]+\/thumbnail)?$/.test(req.path)) return next();
    return res.status(415).json({ error: 'Send the data as JSON with Content-Type application/json' });
  });

  app.post(/^\/integrations\/connect(?:\/[^/]+\/start|-choose)$/, express.urlencoded({ extended: false, limit: '16kb' }));
  app.post('/api/oauth/token', express.urlencoded({ extended: false, limit: '64kb' }));
  app.post('/api/oauth/revoke', express.urlencoded({ extended: false, limit: '64kb' }));
  app.post('/api/auth/sso/:provider/callback', express.urlencoded({ extended: false, limit: '256kb' }));

  // Issue 66: had backup import (10 MB) ke barabar; tool sync hisso mein bhejta hai
  app.put('/api/posts/:id/carousel-references', express.json({
    limit: '3mb', inflate: false, type: ['application/json', 'application/*+json'],
  }));
  // Pages with their pictures, up to 10 MB before encoding.
  app.put('/api/funnel-sites/:project', express.json({ limit: '15mb', type: ['application/json', 'application/*+json'] }));
  app.post('/api/media', express.json({
    limit: '16mb',
    type: ['application/json', 'application/*+json'],
    verify: (req, _res, buf) => { req.rawBody = buf; },
  }));
  app.use(express.json({
    limit: '10mb',
    type: ['application/json', 'application/*+json'],
    verify: (req, _res, buf) => { req.rawBody = buf; },
  })); // Scan fix: +json wala Content-Type bhi asal mein parha jata hai + rawBody preserved for Meta/Stripe HMAC verification
  // Cycle 8 (244): JSON null/array body par req.body.x crash (500) nahi,
  // saaf validation error ata hai
  app.use((req, res, next) => {
    if (req.body === null || req.body === undefined) req.body = {};
    next();
  });

  // Rate limit (issue 80): per IP, hisaab database mein hai taake restart
  // ya doosray process par limit na uray. Purani entries saaf hoti rehti hain.
  const sweepRateLimits = (now = Date.now()) => {
    try {
      db.prepare('DELETE FROM rate_limits WHERE ts < ?').run(now - 15 * 60 * 1000);
      // Cycle 14 (397): purani idempotency keys hamesha nahi rehti,
      // warna table phoolta rehta tha aur key dobara chal hi nahi sakti thi
      try { db.prepare("DELETE FROM idempotency_keys WHERE created_at < datetime('now', '-30 days')").run(); } catch { /* purani DB */ }
    } catch { /* closed DB during teardown */ }
  };
  const sweepTimer = setInterval(() => { try { sweepRateLimits(); } catch { /* DB closing */ } }, 60 * 1000);
  sweepTimer.unref();
  app.locals.sweepRateLimits = sweepRateLimits;
  // Purana test/compat: buckets ab database mein hain, ye sirf ginati deta hai
  app.locals.rateLimitCount = () => db.prepare('SELECT COUNT(*) c FROM rate_limits').get().c;

  // 100-user test: sirf IP wali limit office/NAT (aik IP, 100 bande) par
  // 21st bande ko rok deti thi. Ab asal limit account/user par hai aur IP
  // par sirf unchi ceiling hai, taake team bhi chale aur brute-force bhi ruke.
  const rateLimit = (name, max, windowMs, keyFn) => (req, res, next) => {
    const now = Date.now();
    const key = `${name}:${keyFn ? keyFn(req) : req.ip}`;
    db.prepare('DELETE FROM rate_limits WHERE key = ? AND ts < ?').run(key, now - windowMs);
    // Cycle 11 (299): saari rows (api-ip par 6000 tak) har request par
    // nahi ati, sirf ginati aur sab se purana waqt ata hai
    const agg = db.prepare('SELECT COUNT(*) c, MIN(ts) oldest FROM rate_limits WHERE key = ?').get(key);
    if (agg.c >= max) {
      const retryAfter = Math.max(1, Math.ceil((agg.oldest + windowMs - now) / 1000));
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ error: 'Too many requests, try again shortly', retryAfter });
    }
    db.prepare('INSERT INTO rate_limits (key, ts) VALUES (?, ?)').run(key, now);
    next();
  };
  // Login/register sakht; /me ka apna alag bucket (page load par bar bar call hota hai,
  // login wali limit kha kar user ko lock nahi karna chahiye)
  // Cycle 35 (871): object/array email sab aik bucket mein nahi
  // girti, sirf asal text email par alag limit lagti hai
  const normEmail = (req) => (typeof (req.body || {}).email === 'string'
    ? req.body.email.trim().toLowerCase().slice(0, 254) : '');
  const emailKey = (req) => `${req.ip}:${normEmail(req)}`;
  // Global per-account cap independent of req.ip; ends with ':<email>' so account delete clears it.
  const globalAccountKey = (req) => {
    const email = normEmail(req);
    return email ? `acct:${email}` : `ip:${req.ip}`;
  };
  // Unauthenticated token endpoints must never key by arbitrary Authorization headers.
  const authTargetKey = (req) => {
    const body = isPlainObject(req.body) ? req.body : {};
    const target = typeof body.token === 'string' && body.token.trim()
      ? body.token.trim().slice(0, 256)
      : normEmail(req);
    return target
      ? `${req.ip}:${crypto.createHash('sha256').update(target).digest('hex').slice(0, 24)}`
      : `${req.ip}`;
  };
  const globalTokenTargetKey = (req) => {
    const body = isPlainObject(req.body) ? req.body : {};
    const target = typeof body.token === 'string' && body.token.trim()
      ? body.token.trim().slice(0, 256) : '';
    return target
      ? `tok:${crypto.createHash('sha256').update(target).digest('hex').slice(0, 24)}`
      : `ip:${req.ip}`;
  };
  const canonicalAuthHeader = (raw) => {
    const s = String(raw || '').trim();
    const m = /^Bearer\s+([^\s]+)$/i.exec(s);
    return m ? `bearer:${m[1]}` : s;
  };
  const tokenKey = (req) => `${req.ip}:${crypto.createHash('sha256')
    .update(req.headers.authorization ? canonicalAuthHeader(req.headers.authorization) : String(req.ip)).digest('hex').slice(0, 24)}`;
  // Cycle 24 (626): share token rate-limit key mein saaf nahi rehta,
  // sirf us ka hash rehta hai (DB parhny wala link nahi chala sakta)
  const canonicalSharePath = (p) => String(p || '').split('/').map((seg) => {
    try { return decodeURIComponent(seg).trim(); } catch { return seg.trim(); }
  }).join('/');
  const shareKey = (req) => `${req.ip}:${crypto.createHash('sha256')
    .update(canonicalSharePath(req.path)).digest('hex').slice(0, 24)}`;
  app.use('/api/auth/login', rateLimit('auth-login', 20, // Cycle 13 (367): register ki koshish login nahi rokti
     15 * 60 * 1000, emailKey));
  app.use('/api/auth/login', rateLimit('auth-login-account', 30, 15 * 60 * 1000, globalAccountKey));
  app.use('/api/auth/register', rateLimit('auth-register', 20, 15 * 60 * 1000, emailKey));
  app.use('/api/auth/login', rateLimit('auth-ip', 300, 15 * 60 * 1000));
  app.use('/api/auth/register', rateLimit('auth-ip', 300, 15 * 60 * 1000));
  app.use('/api/auth/me', rateLimit('auth-me', 300, 60 * 1000, tokenKey));
  app.use('/api/auth/me', rateLimit('auth-me-ip', 6000, 60 * 1000));
  app.use('/api/workspaces/:id/accept', rateLimit('invite-accept', 20, 15 * 60 * 1000, tokenKey));
  app.use('/api/workspaces/:id/accept', rateLimit('invite-accept-ip', 300, 15 * 60 * 1000));
  app.use('/api/auth/forgot-password', rateLimit('auth-forgot', 10, 15 * 60 * 1000, emailKey));
  app.use('/api/auth/forgot-password', rateLimit('auth-forgot-account', 15, 15 * 60 * 1000, globalAccountKey));
  app.use('/api/auth/forgot-password', rateLimit('auth-reset-ip', 100, 15 * 60 * 1000));
  app.use('/api/auth/reset-password', rateLimit('auth-reset', 10, 15 * 60 * 1000, authTargetKey));
  app.use('/api/auth/reset-password', rateLimit('auth-reset-target', 10, 15 * 60 * 1000, globalTokenTargetKey));
  app.use('/api/auth/reset-password', rateLimit('auth-reset-per-ip', 20, 15 * 60 * 1000));
  app.use('/api/auth/reset-password', rateLimit('auth-reset-ip', 100, 15 * 60 * 1000));
  app.use('/api/auth/verify-email', rateLimit('auth-verify', 20, 15 * 60 * 1000, authTargetKey));
  app.use('/api/auth/verify-email', rateLimit('auth-verify-target', 20, 15 * 60 * 1000, globalTokenTargetKey));
  app.use('/api/auth/verify-email', rateLimit('auth-verify-per-ip', 40, 15 * 60 * 1000));
  app.use('/api/auth/verify-email', rateLimit('auth-verify-ip', 300, 15 * 60 * 1000));
  app.use('/api/auth/resend-verify', rateLimit('auth-resend-verify', 20, 15 * 60 * 1000, tokenKey)); // Cycle 8 (231): webhook spam rok
  app.use('/api/auth/resend-verify', rateLimit('auth-verify-ip', 300, 15 * 60 * 1000));
  // Cycle 11 (318): password badalna/account delete par bhi sakht limit,
  // chori hue token se current password bar bar nahi azmaya jata
  app.use('/api/auth/change-password', rateLimit('auth-sensitive', 10, 15 * 60 * 1000, tokenKey));
  app.use('/api/auth/me', (req, res, next) => (req.method === 'DELETE'
    ? rateLimit('auth-sensitive-delete', 10, 15 * 60 * 1000, tokenKey)(req, res, next) : next()));
  app.use('/api/share', rateLimit('share-public', 60, 15 * 60 * 1000, shareKey));
  app.use('/api/share', rateLimit('share-public-ip', 600, 15 * 60 * 1000));
  // Saving a rule with a post link can ask Meta for ten pages of posts, so it has its own limit.
  app.use('/api/automations', (req, res, next) => (req.method === 'POST' || req.method === 'PATCH'
    ? rateLimit('automations-write', 30, 60 * 1000, tokenKey)(req, res, next) : next()));
  // Client links: a person without a login opens these. Per link and per address; making links is limited per login.
  const clientLimit = (...limit) => {
    const check = rateLimit(...limit);
    return (req, res, next) => {
      const json = res.json;
      res.json = (body) => {
        res.json = json;
        return req.baseUrl.startsWith('/api') ? res.json(body) : require('./channels/client-connect-page').sendProblem(res, res.statusCode, 'TOO_MANY');
      };
      check(req, res, (err) => { res.json = json; next(err); });
    };
  };
  for (const path of ['/integrations/connect', '/api/integrations/connect']) app.use(path, clientLimit('client-link', 40, 15 * 60 * 1000, shareKey));
  for (const path of ['/integrations/connect', '/integrations/connect-choose', '/api/integrations/connect']) app.use(path, clientLimit('client-link-ip', 200, 15 * 60 * 1000));
  app.use('/api/integrations/connect-link', (req, res, next) => (req.method === 'POST'
    ? rateLimit('client-link-make', 30, 15 * 60 * 1000, tokenKey)(req, res, next) : next()));
  app.use('/api', rateLimit('api', 300, 60 * 1000, tokenKey));
  app.use('/api', rateLimit('api-ip', 6000, 60 * 1000));

  const requireAuth = (req, res, next) => {
    const header = req.headers.authorization || '';
    // Cycle 23 (599): sirf asal "Bearer <token>" shakl chalti hai.
    // Khali token ya ajeeb spacing wala header login nahi kholta.
    const bearer = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(header);
    const payload = bearer ? verifyToken(bearer[1], secret) : null;
    if (!payload) return res.status(401).json({ error: 'Login required' });
    // Cycle 6 (199/74): delete hua user ya logout/password-change ke baad
    // purana token nahi chalta, token_version milna lazmi hai
    const u = db.prepare('SELECT token_version FROM users WHERE id = ?').get(payload.sub);
    if (!u || (payload.tv || 0) !== u.token_version) {
      return res.status(401).json({ error: 'Your login has expired, log in again' });
    }
    req.userId = payload.sub;
    req.tokenVersion = payload.tv || 0;
    next();
  };

  const billingLimit = rateLimit('billing', 10, 60 * 1000, (req) => {
    const rawWs = req.params.workspace;
    const numWs = Number(rawWs);
    const wsKey = Number.isSafeInteger(numWs) && numWs > 0 ? String(numWs) : String(rawWs || '');
    return `${req.userId || req.ip}:${wsKey}`;
  });
  if (stripe) require('./billing-test').install(app, db, requireAuth, billing, stripe, billingLimit);

  registerSupportTickets(app, db, { requireAuth, unknownBody, unknownQuery, badChars, hasVisible,
    operatorIds: options.supportOperatorIds ?? replyEnv.OMNI_SUPPORT_OPERATOR_IDS });
  registerSyncRecords(app, db, { requireAuth, strictId, unknownQuery, unknownBody, memberRole, rateLimit, tokenKey, limits: options.syncRecordLimits });

  // /health asal rasta hai; /api/health puranay tool ke liye alias hai (issue 64)
  app.get(['/health', '/api/health'], (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 27 (698)
    try {
      db.prepare('SELECT 1').get();
      // Issue 167: public health mein sirf haal, andar ki ghalti ki tafseel nahi
      const s = getSchedulerState();
      const scheduler = { mode: options.schedulerMode ?? 'not_managed_here', running: s.running, started_at: s.started_at,
        last_run_at: s.last_run_at, last_results: s.last_results, has_error: Boolean(s.last_error) };
      res.json({ ok: true, service: 'omnisocial-backend', db: true, post_title_schema: PERSONAL_POST_TITLE_SCHEMA, post_repeat_schema: PERSONAL_REPEAT_SCHEMA, post_comment_dm_schema: POST_COMMENT_DM_SCHEMA, post_silent_schema: 1, post_media_files_schema: POST_MEDIA_FILES_SCHEMA, record_sync_schema: RECORD_SYNC_SCHEMA, scheduler });
    } catch {
      res.status(503).json({ ok: false, service: 'omnisocial-backend', db: false });
    }
  });

  // ---- Auth ----
  const EMAIL_MAX = 254;
  const PASSWORD_MAX = 128;
  // Cycle 22 (585): password bhi grapheme mein gina jata hai,
  // 4 emoji 8 characters nahi hain
  const pwCount = (s) => {
    if (String(s).length > 2048) return 999; // Cycle 28 (713)
    const seg = typeof Intl !== 'undefined' && Intl.Segmenter
      ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
    return seg ? [...seg.segment(String(s))].length : [...String(s)].length;
  };
  // Cycle 25 (665): naya password sirf spaces ya control harf wala
  // nahi hota. Purana aisa password login par phir bhi chalta hai.
  // Cycle 34 (838): na-dikhne wala (word joiner/ZWJ) password
  // naya nahi banta, dikhne wala text lazmi hai
  const newPwOk = (pw) => typeof pw === 'string' && hasVisible(pw)
    && !badChars(pw) && !/[\u0000-\u001F\u007F-\u009F]/.test(pw);
  const parseCredentials = (body, { withName = false } = {}) => {
    if (!isPlainObject(body)) return { error: 'Data is not valid' };
    if (unknownBody(body, withName ? ['email', 'password', 'name'] : ['email', 'password'])) {
      return { error: 'Unknown field, send only email/password' + (withName ? '/name' : '') }; // Cycle 25 (662)
    }
    if (typeof body.email !== 'string' || typeof body.password !== 'string') {
      return { error: 'Email and password are required' };
    }
    const email = body.email.trim().toLowerCase();
    const password = body.password;
    if (email.length > EMAIL_MAX) return { error: 'Email is too long' };
    if (pwCount(password) > PASSWORD_MAX) return { error: 'Password is too long' };
    let name = '';
    if (withName && body.name !== undefined) {
      // Cycle 23 (598): naam ki had bhi grapheme par hai
      if (typeof body.name !== 'string' || body.name.length > 1920 || pwCount(body.name.trim()) > 120 // Cycle 29 (750)
          || (body.name.trim() !== '' && !hasVisible(body.name)) // Cycle 30 (753)
          || badChars(body.name) || /[\r\n\t]/.test(body.name.trim())) return { error: 'Name is not valid' }; // Cycle 25 (656)
      name = body.name.trim();
    }
    return { email, password, name };
  };

  // Cycle 7 (74): password reset aur email verify. Token database mein
  // sirf hash mein rehta hai, asal token sirf AUTH_WEBHOOK_URL par jata
  // hai (owner apna email service/webhook lagaye). Token API jawab mein
  // kabhi nahi ata. Sach wala usool: webhook laga hi na ho to "bhej
  // diya" wala jhoota jawab nahi jata, saaf kaha jata hai ke email
  // service lagi nahi hai aur owner/CLI wala rasta hai. Ye jawab email
  // ke honay ya na honay par nahi badalta, is liye enumeration bhi
  // nahi hoti. Server chalane walay ke paas reset-password CLI hai.
  const tokenHash = (raw) => crypto.createHash('sha256').update(String(raw)).digest('hex');
  const expiryIso = (mins) => new Date(Date.now() + mins * 60000).toISOString().slice(0, 19).replace('T', ' ');
  const nowIso = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
  const authWebhookUrl = () => {
    const url = options.authWebhookUrl || process.env.AUTH_WEBHOOK_URL;
    return url && secretUrlOk(url) ? url : ''; // Cycle 8 (240)
  };
  // Without the webhook the server's own mail (SMTP_HOST and a sender address) carries the code.
  const authMailer = () => {
    if (typeof options.mailer === 'function') return options.mailer;
    const m = require('./mailer').createMailer(options.env || process.env);
    return m && m.from ? m : null;
  };
  const authEmailConfigured = () => Boolean(authWebhookUrl() || authMailer());
  const authEmailMissing = 'No email service (SMTP_HOST or AUTH_WEBHOOK_URL) is set up on this server, '
    + 'so the token cannot be sent by email. Contact the server owner, who can '
    + 'reset the password on the server with the reset-password CLI.';
  async function sendAuthToken(type, email, token, expiresAt) {
    const url = authWebhookUrl();
    if (!url) {
      const mailer = authMailer();
      if (!mailer) return { configured: false, sent: false };
      const reset = type === 'password_reset';
      try {
        await mailer({ to: email, subject: reset ? 'Your code to reset your OmniSocial password' : 'Your code to verify your email for OmniSocial',
          text: `Your code:\n\n${token}\n\nIt works once, for ${reset ? '1 hour' : '24 hours'}. Did you not ask for it? Then ignore this email.`,
          headers: { 'Auto-Submitted': 'auto-generated' } });
        return { configured: true, sent: true };
      } catch (e) {
        // Neither the code nor the address goes into the log
        if (process.env.OMNI_QUIET_LOG !== '1') console.error(`[auth] ${type} email was not sent (${(e && e.code) || 'error'})`);
        return { configured: true, sent: false };
      }
    }
    try {
      const doFetch = options.fetchImpl || fetch;
      const r = await doFetch(url, {
        method: 'POST', signal: AbortSignal.timeout(10000),
        redirect: 'error', // Cycle 24 (630): secret redirect par doosri jagah nahi jata
        headers: { 'Content-Type': 'application/json',
          ...(process.env.AUTH_WEBHOOK_SECRET
            ? { Authorization: `Bearer ${process.env.AUTH_WEBHOOK_SECRET}` } : {}) },
        body: JSON.stringify({ type, email, token, expires_at: expiresAt }),
      });
      const sent = Boolean(r && r.ok);
      if (!sent && process.env.OMNI_QUIET_LOG !== '1') {
        // Token/email log mein nahi, sirf ye ke bhejna fail hua
        console.error(`[auth] ${type} token was not delivered to the webhook (response: ${r ? r.status : 'none'})`);
      }
      return { configured: true, sent };
    } catch (e) {
      if (process.env.OMNI_QUIET_LOG !== '1') {
        console.error(`[auth] ${type} token was not delivered to the webhook (${e.name || 'error'})`);
      }
      return { configured: true, sent: false };
    }
  }
  async function issueAuthToken(user, kind) {
    const raw = crypto.randomBytes(32).toString('base64url');
    const mins = kind === 'reset' ? 60 : 24 * 60;
    const expiresAt = expiryIso(mins);
    if (kind === 'reset') {
      db.prepare('UPDATE users SET reset_token_hash = ?, reset_expires_at = ? WHERE id = ?')
        .run(tokenHash(raw), expiresAt, user.id);
    } else {
      db.prepare('UPDATE users SET verify_token_hash = ?, verify_expires_at = ? WHERE id = ?')
        .run(tokenHash(raw), expiresAt, user.id);
    }
    const delivery = await sendAuthToken(kind === 'reset' ? 'password_reset' : 'email_verify',
      user.email, raw, expiresAt);
    return { expiresAt, ...delivery };
  }

  app.post('/api/auth/register', asyncRoute(async (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    // Issue 87: live backend par register band karna ho to ALLOW_REGISTRATION=0
    // (ya createApp option registrationOpen:false). Invite se team join phir
    // bhi un bandon ke liye hai jin ka account pehle se hai.
    const closed = () => !(options.registrationOpen !== undefined ? options.registrationOpen : registrationOpen(db)); // Cycle 19 (517)
    const refuse = () => res.status(403).json({ code: 'registration_closed', error: 'Account creation is disabled on this server. Sign in with an existing account or contact the workspace administrator.' });
    if (closed()) return refuse();
    const parsed = parseCredentials(req.body, { withName: true });
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    const { email, password, name } = parsed;
    if (!emailShapeOk(email)) return res.status(400).json({ error: 'Email is not valid' }); // Cycle 20 (545), Cycle 23 (597)
    if (pwCount(password) < 8 || !newPwOk(password)) return res.status(400).json({ error: 'Password must be at least 8 characters and not only spaces' }); // Cycle 25 (665)
    try {
      const passwordHash = await hashPasswordAsync(password);
      if (closed()) return refuse(); // two people at once: only one can be the first
      // Cycle 6 (211): user + personal workspace aik saath, adhoora account nahi
      db.exec('SAVEPOINT register_user');
      let user;
      try {
        const info = db.prepare('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)')
          .run(email, passwordHash, name);
        user = { id: Number(info.lastInsertRowid), email, name };
        ensureWorkspace(db, user.id); // personal workspace + owner role
        db.exec('RELEASE register_user');
      } catch (e2) { db.exec('ROLLBACK TO register_user'); db.exec('RELEASE register_user'); throw e2; }
      // By the server's own mail the code goes out when the person asks for it, not at every sign-up.
      if (authWebhookUrl() || !authMailer()) issueAuthToken(user, 'verify').catch(() => {}); // Cycle 11 (318): webhook jawab ko nahi rokta
      const emailConfigured = Boolean(authWebhookUrl());
      const mailReady = authEmailConfigured();
      res.status(201).json({ user: { ...user, email_verified: false },
        token: signToken({ sub: user.id, tv: 0 }, secret),
        email_service_configured: mailReady,
        email_verify: emailConfigured
          ? { configured: true, status: 'sending',
              message: 'The verify token is being sent by email/webhook. If it does not arrive, the email service may have a problem, contact the owner.' }
          : { configured: false, status: 'not_configured',
              message: authMailer() ? 'Ask for a code to verify the email. The account works without it.'
              : 'No email service is set up, so no verify email is sent. The account works without it.' } });
    } catch (e) {
      // Issue 80: jawab aam rakho, email pehle se hai ya nahi ye pata na chale
      if (String(e.message).includes('UNIQUE')) return res.status(409).json({ error: 'Account could not be created. If you already have an account, log in, otherwise try again shortly.' });
      throw e;
    }
  }));

  app.post('/api/auth/login', asyncRoute(async (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    const parsed = parseCredentials(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    const { email, password } = parsed;
    const user = db.prepare('SELECT id, email, name, password_hash, token_version, email_verified_at FROM users WHERE email = ?').get(email);
    // User ho ya na ho, dummy hash par bhi scrypt chalta hai: jawab ka waqt aur
    // shakal aik jaisi (timing se email enumeration nahi hoti)
    const ok = await verifyPasswordAsync(password, user ? user.password_hash : dummyHash);
    if (!user || !ok) {
      return res.status(401).json({ error: 'Email or password is incorrect' });
    }
    res.json({ user: { id: user.id, email: user.email, name: user.name,
      email_verified: Boolean(user.email_verified_at) },
      token: signToken({ sub: user.id, tv: user.token_version }, secret) });
  }));

  app.get('/api/auth/me', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 27 (698)
    const user = db.prepare('SELECT id, email, name, created_at, email_verified_at FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user: { ...user, email_verified: Boolean(user.email_verified_at) } });
  });

  // Email verify: token webhook se mila tha, yahan confirm hota hai
  app.post('/api/auth/verify-email', (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    if (unknownBody(req.body, ['token'])) return res.status(400).json({ error: 'Unknown field, send only token' }); // Cycle 25 (662)
    // Cycle 15 (419): ghalat type ya be-had lamba token saaf 400 hai
    if (typeof (req.body || {}).token !== 'string' || req.body.token.length > 200) {
      return res.status(400).json({ error: 'Verify token is invalid or has expired, request a new one' });
    }
    const raw = req.body.token.trim(); // Cycle 36 (883): copy-paste ke kinare walay spaces token nahi tor-tay
    if (!raw) return res.status(400).json({ error: 'Verify token is required' });
    const user = db.prepare('SELECT id, verify_expires_at FROM users WHERE verify_token_hash = ?')
      .get(tokenHash(raw));
    if (!user || !user.verify_expires_at || user.verify_expires_at <= nowIso()) {
      return res.status(400).json({ error: 'Verify token is invalid or has expired, request a new one' });
    }
    // Cycle 24 (628): beech mein naya verify token ban gaya ho to
    // purani koshish usay saaf nahi karti, update token par bandha hai
    const updVerify = db.prepare(`UPDATE users SET email_verified_at = datetime('now'),
      verify_token_hash = NULL, verify_expires_at = NULL
      WHERE id = ? AND verify_token_hash = ? AND verify_expires_at > ?`)
      .run(user.id, tokenHash(raw), nowIso());
    if (!updVerify.changes) {
      return res.status(400).json({ error: 'Verify token is invalid or has expired, request a new one' });
    }
    res.json({ ok: true, email_verified: true });
  });
  app.post('/api/auth/resend-verify', requireAuth, asyncRoute(async (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    if (unknownBody(req.body, [])) return res.status(400).json({ error: 'Unknown field' }); // Cycle 25 (662)
    const user = db.prepare('SELECT id, email, email_verified_at FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.email_verified_at) return res.json({ ok: true, email_verified: true });
    if (!authEmailConfigured()) {
      return res.status(503).json({ ok: false, email_verified: false, email_sent: false,
        email_service_configured: false, error: authEmailMissing, message: authEmailMissing });
    }
    const delivery = await issueAuthToken(user, 'verify');
    if (!delivery.sent) {
      const msg = 'The verify token did not reach the email service (the webhook did not respond). '
        + 'Try again shortly, and if it still does not arrive, contact the server owner.';
      return res.status(502).json({ ok: false, email_verified: false, email_sent: false,
        email_service_configured: true, error: msg, message: msg });
    }
    res.json({ ok: true, email_verified: false, email_sent: true,
      email_service_configured: true,
      message: 'Verify token sent by email/webhook' });
  }));

  // Password bhool gaya: jawab hamesha aam hai, email hai ya nahi ye
  // pata nahi chalta. Token 1 ghantay mein expire, aik dafa chalta hai.
  app.post('/api/auth/forgot-password', asyncRoute(async (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    if (unknownBody(req.body, ['email'])) return res.status(400).json({ error: 'Unknown field, send only email' }); // Cycle 25 (662)
    // Email service lagi hi na ho to kisi ke liye bhi token nahi ja
    // sakta. Ye sach sab ko aik jaisa milta hai, account hai ya nahi
    // ye is se pata nahi chalta, aur jhoota "bhej diya" bhi nahi jata.
    if (!authEmailConfigured()) {
      return res.status(503).json({ ok: false, email_sent: false,
        email_service_configured: false, error: authEmailMissing, message: authEmailMissing });
    }
    // Cycle 22 (586): object/be-had lambi email par lookup nahi
    // hota, jawab phir bhi wahi aam wala hai (enumeration nahi)
    const rawEmail = (req.body || {}).email;
    const email = typeof rawEmail === 'string' && rawEmail.length <= 254
      ? rawEmail.trim().toLowerCase() : '';
    const user = email
      ? db.prepare('SELECT id, email FROM users WHERE email = ?').get(email) : null;
    // Cycle 10 (279): webhook ka intezaar jawab ko dheema karke email
    // ke honay ka ishara deta tha. Token pehle save hota hai, bhejna
    // peeche chalta hai, jawab dono sooraton mein aik jaisa waqt leta
    // hai. Bhejna fail ho to server log mein ata hai (sendAuthToken)
    // aur jawab mein pehle se ishara hai ke email na aye to service
    // ka masla ho sakta hai — ye ishara bhi sab ke liye aik jaisa hai.
    if (user) issueAuthToken(user, 'reset').catch(() => {});
    res.json({ ok: true, email_service_configured: true,
      message: 'If an account exists for this email, a reset token has been sent by email/webhook. '
        + 'The token expires in 1 hour. If no email arrives, the email service might '
        + 'not be responding, contact the server owner.' });
  }));
  app.post('/api/auth/reset-password', asyncRoute(async (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    if (unknownBody(req.body, ['token', 'new_password'])) return res.status(400).json({ error: 'Unknown field' }); // Cycle 25 (662)
    if (typeof (req.body || {}).token !== 'string' || req.body.token.length > 200) { // Cycle 15 (419)
      return res.status(400).json({ error: 'Reset token is invalid or has expired, request a new one' });
    }
    const raw = req.body.token.trim(); // Cycle 36 (883)
    const nextPw = (req.body || {}).new_password;
    if (!raw) return res.status(400).json({ error: 'Reset token is required' });
    if (typeof nextPw !== 'string' || pwCount(nextPw) < 8 || pwCount(nextPw) > PASSWORD_MAX || !newPwOk(nextPw)) { // Cycle 25 (665)
      return res.status(400).json({ error: 'New password must be 8 to 128 characters' });
    }
    const user = db.prepare('SELECT id, reset_expires_at FROM users WHERE reset_token_hash = ?')
      .get(tokenHash(raw));
    if (!user || !user.reset_expires_at || user.reset_expires_at <= nowIso()) {
      return res.status(400).json({ error: 'Reset token is invalid or has expired, request a new one' });
    }
    // Cycle 12 (324): do reset aik saath ayen to hash ke intezaar mein
    // dono purana token dekh lete thay aur dono chal jatay thay.
    // Update sirf tab jab token ab bhi wahi ho, doosra saaf rukta hai.
    const hashed = await hashPasswordAsync(nextPw);
    // Cycle 23 (601): password badlay to purana verify token bhi band
    const upd = db.prepare(`UPDATE users SET password_hash = ?, token_version = token_version + 1,
      reset_token_hash = NULL, reset_expires_at = NULL,
      verify_token_hash = NULL, verify_expires_at = NULL
      WHERE id = ? AND reset_token_hash = ? AND reset_expires_at > ?`)
      .run(hashed, user.id, tokenHash(raw), nowIso());
    if (!upd.changes) {
      return res.status(400).json({ error: 'Reset token is invalid or has expired, request a new one' });
    }
    res.json({ ok: true, message: 'Password changed, log in with the new password' });
  }));

  // Issue 74: logout server par bhi token band karta hai (saaray devices),
  // password badalna bhi puranay token band kar deta hai. Password bhool
  // jao to server par reset-password CLI hai (email service lagi nahi).
  app.post('/api/auth/logout', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    if (unknownBody(req.body, [])) return res.status(400).json({ error: 'Unknown field' }); // Cycle 25 (662)
    db.prepare('UPDATE users SET token_version = token_version + 1 WHERE id = ?').run(req.userId);
    res.json({ ok: true });
  });
  app.post('/api/auth/change-password', requireAuth, asyncRoute(async (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    if (unknownBody(req.body, ['current_password', 'new_password'])) return res.status(400).json({ error: 'Unknown field' }); // Cycle 25 (662)
    const user = db.prepare('SELECT password_hash, token_version FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(401).json({ error: 'Your login has expired, log in again' });
    const cur = (req.body || {}).current_password;
    const nextPw = (req.body || {}).new_password;
    if (!(await verifyPasswordAsync(cur, user.password_hash))) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    if (typeof nextPw !== 'string' || pwCount(nextPw) < 8 || pwCount(nextPw) > PASSWORD_MAX || !newPwOk(nextPw)) { // Cycle 25 (665)
      return res.status(400).json({ error: 'New password must be 8 to 128 characters' });
    }
    // Cycle 36 (884): wahi purana password "naya" ban kar saaray
    // session band kar deta tha, badla kuch nahi hota tha
    if (nextPw === cur) {
      return res.status(400).json({ error: 'New password must differ from the old one, the same password cannot be reused' });
    }
    // Cycle 12 (324): beech mein logout/password badal jaye to ye
    // purani koshish naya token bana kar session zinda nahi karti
    const updPw = db.prepare(`UPDATE users SET password_hash = ?, token_version = token_version + 1,
      verify_token_hash = NULL, verify_expires_at = NULL,
      reset_token_hash = NULL, reset_expires_at = NULL
      WHERE id = ? AND token_version = ? AND password_hash = ?`) // Cycle 23 (601) + Cycle 24 (627): reset token bhi band
      .run(await hashPasswordAsync(nextPw), req.userId, user.token_version, user.password_hash);
    if (!updPw.changes) {
      return res.status(401).json({ error: 'Your login has expired, log in again to change the password' });
    }
    const tvRow = db.prepare('SELECT token_version FROM users WHERE id = ?').get(req.userId);
    if (!tvRow) return res.status(401).json({ error: 'Your login has expired, log in again' });
    res.json({ ok: true, token: signToken({ sub: req.userId, tv: tvRow.token_version }, secret) });
  }));

  // Issue 90: apna data export aur account delete (password confirm ke saath)
  app.get('/api/auth/export', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 27 (698)
    const user = db.prepare('SELECT id, email, name, created_at FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const q = (sql) => db.prepare(sql).all(req.userId);
    res.json({ exported_at: new Date().toISOString(), user,
      posts: db.prepare(`SELECT p.* FROM posts p WHERE (p.user_id=? OR p.author_id=?) AND
        ((p.workspace_id IS NULL AND p.user_id=?) OR EXISTS (SELECT 1 FROM workspace_members m
          WHERE m.workspace_id=p.workspace_id AND m.user_id=? AND m.status='active')) ORDER BY p.id`)
        .all(req.userId, req.userId, req.userId, req.userId).map(withoutTeamVideo), // Cycle 18 (478)
      accounts: q('SELECT * FROM accounts WHERE user_id = ? ORDER BY id'),
      outreach: q('SELECT * FROM outreach WHERE user_id = ? ORDER BY id'),
      stats: q('SELECT * FROM stats WHERE user_id = ? ORDER BY id'),
      library: q('SELECT * FROM library_items WHERE user_id = ? ORDER BY id'),
      bio: q('SELECT * FROM bio_links WHERE user_id = ? ORDER BY id'),
      publicBio: q('SELECT page_id, content, clicks FROM public_bio WHERE user_id = ?'),
      funnelSites: q('SELECT project_id, name, slug, online, updated_at FROM funnel_sites WHERE user_id = ?'),
      funnelLeads: q(`SELECT l.id, s.project_id, l.page, l.fields, l.source, l.medium, l.campaign, l.variant, l.created_at
        FROM funnel_leads l JOIN funnel_sites s ON s.id = l.site_id WHERE s.user_id = ? ORDER BY l.id`),
      // Cycle 18 (477): sirf invite hua workspace export mein nahi ata,
      // join kiye baghair us ki maloomat us bande ki nahi hai
      workspaces: q(`SELECT w.id, w.name, w.owner_id, m.role FROM workspaces w
        JOIN workspace_members m ON m.workspace_id = w.id
        WHERE m.user_id = ? AND m.status = 'active' ORDER BY w.id`),
      // Token kabhi export nahi hota, sirf connection ka haal
      inbox: q('SELECT * FROM inbox_messages WHERE user_id = ? ORDER BY id'),
      // Cycle 8 (236): share link/comment bhi export mein, token hash kabhi nahi
      share_links: db.prepare(`SELECT s.id, s.post_id, s.expires_at, s.revoked, s.created_at
        FROM share_links s WHERE s.user_id = ? AND (${reviewAccessWhere}) ORDER BY s.id`)
        .all(req.userId, ...reviewAccessArgs(req.userId)),
      share_comments: db.prepare(`SELECT c.id, c.share_id, c.name, c.body, c.decision, c.created_at
        FROM share_comments c JOIN share_links s ON s.id = c.share_id
        WHERE s.user_id = ? AND (${reviewAccessWhere}) ORDER BY c.id`)
        .all(req.userId, ...reviewAccessArgs(req.userId)),
      share_sets: q(`SELECT s.id, s.name, s.expires_at, s.revoked, s.created_at,
        (SELECT group_concat(x.post_id) FROM share_set_posts x WHERE x.set_id = s.id) AS post_ids FROM share_sets s WHERE s.user_id = ? ORDER BY s.id`),
      share_set_answers: q(`SELECT a.set_id, a.post_id, a.name, a.body, a.decision, a.created_at
        FROM share_set_answers a JOIN share_sets s ON s.id = a.set_id WHERE s.user_id = ? ORDER BY a.id`),
      publish_queue: db.prepare(`SELECT q.* FROM publish_queue q JOIN posts p ON p.id=q.post_id WHERE q.user_id=? AND
        ((p.workspace_id IS NULL AND p.user_id=?) OR EXISTS (SELECT 1 FROM workspace_members m
          WHERE m.workspace_id=p.workspace_id AND m.user_id=? AND m.status='active' AND m.role!='viewer')) ORDER BY q.id`)
        .all(req.userId, req.userId, req.userId),
      mail_addresses: q(`SELECT p.workspace_id, p.email, p.notices, p.reports, p.confirmed_at, p.stopped FROM mail_people p
        JOIN workspaces w ON w.id = p.workspace_id WHERE w.owner_id = ? AND p.removed = 0 ORDER BY p.id`),
      connections: q(`SELECT c.workspace_id, c.provider, c.platform, c.handle, c.status, c.connected_at
        FROM social_connections c JOIN workspace_members m ON m.workspace_id = c.workspace_id
        WHERE m.user_id = ? AND m.status = 'active' ORDER BY c.id`), // Cycle 18 (477)
      outreach_opt_outs: q('SELECT brand_key, brand, created_at FROM outreach_opt_outs WHERE user_id = ? ORDER BY brand_key'),
      post_carousel_references: db.prepare(`SELECT r.post_id, r.manifest_version, r.revision, r.references_json
        FROM post_carousel_references r JOIN posts p ON p.id = r.post_id
        WHERE (p.user_id=? OR p.author_id=?) AND
          ((p.workspace_id IS NULL AND p.user_id=?) OR EXISTS (SELECT 1 FROM workspace_members m
            WHERE m.workspace_id=p.workspace_id AND m.user_id=? AND m.status='active')) ORDER BY r.post_id`)
        .all(req.userId, req.userId, req.userId, req.userId),
      whatsapp_team_notes: db.prepare(`SELECT n.id, n.workspace_id, n.conversation_id, n.text, n.created_at
        FROM whatsapp_team_notes n JOIN workspace_members m ON m.workspace_id = n.workspace_id
        WHERE n.author_id = ? AND n.removed_at IS NULL AND m.user_id = ? AND m.status = 'active'
          AND m.role IN ('owner', 'admin', 'editor') ORDER BY n.id`)
        .all(req.userId, req.userId),
      whatsapp_thread_meta: q(`SELECT t.workspace_id, t.conversation_id, t.assignee, t.assignee_member_id,
        t.human_takeover, t.updated_by, t.updated_at
        FROM whatsapp_thread_meta t JOIN workspace_members m ON m.workspace_id = t.workspace_id
        WHERE m.user_id = ? AND m.status = 'active' AND m.role IN ('owner', 'admin', 'editor')
        ORDER BY t.workspace_id, t.conversation_id`),
      synced_records: exportSyncRecords(db, req.userId),
    });
  });
  app.delete('/api/auth/me', requireAuth, asyncRoute(async (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    if (unknownBody(req.body, ['password'])) return res.status(400).json({ error: 'Unknown field, send only password' }); // Cycle 25 (662)
    const user = db.prepare('SELECT id, email, password_hash, token_version FROM users WHERE id = ?').get(req.userId); // Cycle 24 (637)
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!(await verifyPasswordAsync((req.body || {}).password, user.password_hash))) {
      return res.status(401).json({ error: 'The correct password is required to delete the account' });
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      const freshUser = db.prepare('SELECT id, password_hash, token_version FROM users WHERE id = ?').get(req.userId);
      if (!freshUser || freshUser.token_version !== user.token_version || freshUser.password_hash !== user.password_hash) {
        rollbackIfActive(db);
        return res.status(401).json({ error: 'Your login has expired, log in again' });
      }
      // Cycle 7 (219): owner account delete kare to poori team ka
      // workspace cascade se nahi urta. Baqi active member (sab se
      // uncha role) naya owner banta hai; koi na ho tabhi workspace
      // personal samajh kar saath jata hai.
      const owned = db.prepare('SELECT id FROM workspaces WHERE owner_id = ?').all(req.userId);
      for (const ws of owned) {
        const next = db.prepare(
          `SELECT user_id FROM workspace_members
           WHERE workspace_id = ? AND status = 'active' AND user_id IS NOT NULL AND user_id != ?
           ORDER BY CASE role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1
                    WHEN 'editor' THEN 2 ELSE 3 END, id LIMIT 1`).get(ws.id, req.userId);
        if (next) {
          db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ?').run(next.user_id, ws.id);
          db.prepare(`UPDATE workspace_members SET role = 'owner'
            WHERE workspace_id = ? AND user_id = ?`).run(ws.id, next.user_id);
          // Team posts ka user_id naye owner par, warna cascade se ur jati theen
          db.prepare('UPDATE posts SET user_id = ? WHERE workspace_id = ? AND user_id = ?')
            .run(next.user_id, ws.id, req.userId);
        } else {
          // Sole-member workspace will cascade-delete: clear saved carousel slides
          // first (ON DELETE RESTRICT / SET NULL) and sanitize any posts authored by
          // former teammates so they never turn into live Personal ready posts.
          try {
            db.prepare('DELETE FROM post_carousel_originals WHERE post_id IN (SELECT id FROM posts WHERE workspace_id = ?)').run(ws.id);
            db.prepare('DELETE FROM post_carousel_references WHERE post_id IN (SELECT id FROM posts WHERE workspace_id = ?)').run(ws.id);
          } catch { /* older DB */ }
          db.prepare(`UPDATE share_links SET revoked = 1 WHERE review_scope = ?
            OR (review_scope IS NULL AND post_id IN (SELECT id FROM posts WHERE workspace_id = ?))`)
            .run(`w:${ws.id}`, ws.id);
          closeShareSets(db, ws.id);
          db.prepare(`DELETE FROM publish_queue WHERE post_id IN
            (SELECT id FROM posts WHERE workspace_id = ? AND user_id != ?)`).run(ws.id, req.userId);
          db.prepare(`UPDATE users SET sync_version = sync_version + 1
            WHERE id IN (SELECT DISTINCT user_id FROM posts WHERE workspace_id = ? AND user_id != ?)`).run(ws.id, req.userId);
          db.prepare('UPDATE posts SET team_video_asset_id = NULL WHERE workspace_id = ? AND team_video_asset_id IS NOT NULL')
            .run(ws.id);
          db.prepare(`UPDATE posts SET workspace_id = NULL, approved_by = NULL,
            status = CASE WHEN status = 'ready' THEN 'draft' ELSE status END
            WHERE workspace_id = ? AND user_id != ?`).run(ws.id, req.userId);
          try { db.prepare('DELETE FROM whatsapp_thread_meta WHERE workspace_id = ?').run(ws.id); } catch { /* older DB */ }
        }
      }
      // Doosri team (jis ka owner koi aur hai) mein likhi posts bhi
      // cascade se na urain: user_id workspace owner par le jao
      db.prepare(`UPDATE posts SET user_id = (SELECT owner_id FROM workspaces
          WHERE workspaces.id = posts.workspace_id)
        WHERE user_id = ? AND workspace_id IS NOT NULL
          AND EXISTS (SELECT 1 FROM workspaces WHERE workspaces.id = posts.workspace_id
                      AND workspaces.owner_id != ?)`)
        .run(req.userId, req.userId);
      // Doosron ki team mein likhi posts reh jayen, sirf naam ka link toote
      db.prepare('UPDATE posts SET author_id = NULL WHERE author_id = ?').run(req.userId);
      db.prepare('UPDATE posts SET approved_by = NULL WHERE approved_by = ?').run(req.userId);
      // Cycle 17 (451): janay walay ke connect kiye account team ke paas nahi chaltay
      db.prepare(`UPDATE social_connections SET status = 'disconnected', access_token_enc = NULL,
        refresh_token_enc = NULL, external_account_id = '', state_hash = NULL,
        state_expires_at = NULL, token_expires_at = NULL, scopes = '', connected_at = NULL,
        connected_by = NULL WHERE connected_by = ?`).run(req.userId);
      db.prepare('UPDATE workspace_members SET invited_by = NULL WHERE invited_by = ?').run(req.userId);
      db.prepare('UPDATE audit_log SET actor_user_id = NULL WHERE actor_user_id = ?').run(req.userId);
      // Cycle 12 (335): team post ki publish history aur share link
      // cascade se nahi urtay. Wo workspace owner ke naam ho jatay
      // hain, post team ke paas rehti hai to us ka record bhi rehta hai.
      // Never escalate a non-manager's share link to owner approval authority on transfer.
      db.prepare(`UPDATE publish_queue SET user_id = (SELECT w.owner_id FROM posts p
          JOIN workspaces w ON w.id = p.workspace_id WHERE p.id = publish_queue.post_id)
        WHERE user_id = ? AND post_id IN
          (SELECT id FROM posts WHERE workspace_id IS NOT NULL)`).run(req.userId);
      // Reassigning a deleted user's share link to the workspace owner must never
      // grant approval privileges via a stale link.
      db.prepare(`UPDATE share_links SET user_id = (SELECT w.owner_id FROM posts p
          JOIN workspaces w ON w.id = p.workspace_id WHERE p.id = share_links.post_id),
          feedback_only = 1
        WHERE user_id = ? AND post_id IN
          (SELECT id FROM posts WHERE workspace_id IS NOT NULL)`).run(req.userId);
      // Cycle 24 (637): account delete ke baad email rate-limit,
      // audit ya pending invite mein peeche nahi rehti
      if (user.email) {
        db.prepare('DELETE FROM rate_limits WHERE substr(key, length(key) - length(?)) = ?') // Cycle 33 (831): a@x.com delete karne par aa@x.com ki limit nahi urti
          .run(user.email, ':' + user.email);
        // Cycle 35 (858): a@x.com delete honay par aa@x.com wali
        // audit entry nahi bigarti, sirf poori email badalti hai
        const escRe35 = user.email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const emailRe35 = new RegExp('(?<![A-Za-z0-9!#$%&\'*+\\/=?^_`{|}~.-])'
          + escRe35 + '(?![A-Za-z0-9.-])', 'gi');
        const auditRows35 = db.prepare(
          'SELECT id, target, detail FROM audit_log WHERE instr(lower(target), ?) > 0 OR instr(lower(detail), ?) > 0')
          .all(user.email, user.email);
        for (const r35 of auditRows35) {
          db.prepare('UPDATE audit_log SET target = ?, detail = ? WHERE id = ?')
            .run(String(r35.target || '').replace(emailRe35, '[account delete]'),
              String(r35.detail || '').replace(emailRe35, '[account delete]'), r35.id);
        }
        db.prepare("DELETE FROM workspace_members WHERE email = ? AND status = 'invited'")
          .run(user.email);
      }
      db.prepare('DELETE FROM users WHERE id = ?').run(req.userId);
      db.exec('COMMIT');
    } catch (e) { rollbackIfActive(db); throw e; }
    res.json({ ok: true, deleted: true });
  }));

  // ---- Analytics: har platform ka haal, muqabla, CSV, live-data hook ----
  // Sach: live number tab ayega jab social accounts MCP/BulkPublish se connect
  // hon aur backend .env mein ANALYTICS_API_URL + ANALYTICS_API_KEY ho.
  // Tab tak data manual record aur backend stats se ata hai.
  const analyticsFilter = (req, extraAllowed = []) => {
    const allowedKeys = new Set(['platform', 'days', 'from', 'to', ...extraAllowed]);
    for (const k of [...Object.keys(req.query || {}), ...rawQueryKeys(req)]) { // Cycle 38 (917)
      if (!allowedKeys.has(k)) return { error: `Unknown filter: ${k}` };
    } // Cycle 19 (510): typo wala filter chup chaap poori list nahi deta
    const today = karachiNowString().slice(0, 10);
    const out = { where: ['user_id = ?', "(date = '' OR date <= ? )"],
      params: [req.userId, today], platform: null, days: null, from: null, to: today };
    // Cycle 14 (394): mustaqbil wala purana record latest nahi banta
    if (req.query.platform !== undefined && String(req.query.platform).trim() !== '') { // Cycle 38 (924)
      if (typeof req.query.platform !== 'string') return { error: 'Platform is not valid' };
      const platform = normPlatform(req.query.platform);
      if (!platform) return { error: 'Platform is not valid' };
      out.platform = platform;
      out.where.push('platform = ?'); out.params.push(platform);
    }
    let daysRaw = typeof req.query.days === 'string' ? req.query.days.trim().toLowerCase() : req.query.days; // Cycle 38 (924)
    // Cycle 39 (954): 30d, 30 days, last 30 bhi wahi muddat hai
    if (typeof daysRaw === 'string') {
      const dm39 = /^(?:last\s+)?(7|30|90|365)(?:\s*(?:d|days?))?$/.exec(daysRaw);
      if (dm39) daysRaw = dm39[1];
      // Cycle 40 (967): week/month/quarter/year bhi wahi muddat hai
      const namedDays40 = { week: '7', 'last week': '7', '1 week': '7',
        month: '30', 'last month': '30', '1 month': '30',
        quarter: '90', 'last quarter': '90', year: '365',
        'last year': '365', '1 year': '365' }[daysRaw];
      if (namedDays40) daysRaw = namedDays40;
    }
    if (daysRaw !== undefined && daysRaw !== '' && daysRaw !== 'all') {
      // Cycle 11 (315): days=['7'] ya '07' Number() se chup chaap nahi banta
      if (typeof daysRaw !== 'string' || !/^(7|30|90|365)$/.test(daysRaw)) {
        return { error: 'days must be 7, 30, 90, 365 or all' };
      }
      const days = Number(daysRaw);
      if (![7, 30, 90, 365].includes(days)) return { error: 'days must be 7, 30, 90, 365 or all' };
      out.days = days;
      // Cycle 6 (201): din Karachi ke hisaab se, server UTC ho tab bhi
      const start = new Date(today + 'T00:00:00Z');
      start.setUTCDate(start.getUTCDate() - (days - 1));
      out.from = start.toISOString().slice(0, 10);
      out.where.push('date >= ?');
      out.params.push(out.from);
    }
    for (const [key, op] of [['from', '>='], ['to', '<=']]) {
      if (req.query[key] !== undefined && String(req.query[key]).trim() !== '') { // Cycle 38 (924)
        if (typeof req.query[key] !== 'string') return { error: `${key} must be a real date in YYYY-MM-DD format` };
        const v = normDate39(req.query[key]); // Cycle 39 (937)
        if (!v) {
          return { error: `${key} must be a real date in YYYY-MM-DD format` };
        }
        if (key === 'from' && (!out.from || v > out.from)) out.from = v;
        if (key === 'to' && v < out.to) out.to = v;
        out.where.push(`date ${op} ?`); out.params.push(v);
      }
    }
    if (typeof req.query.from === 'string' && typeof req.query.to === 'string' && normDate39(req.query.from) && normDate39(req.query.to) && normDate39(req.query.from) > normDate39(req.query.to)) { // Cycle 38 (924) + Cycle 39 (937)
      return { error: 'The from date must not be after the to date' };
    }
    return out;
  };

  app.get('/api/analytics/summary', requireAuth, (req, res) => {
    const f = analyticsFilter(req);
    if (f.error) return res.status(400).json({ error: f.error });
    // Cycle 13 (363): saaray record memory mein nahi atay. Har
    // platform+account ke aakhri 365 record hi chart/growth ke liye
    // chahiyein, puranay us se zyada hon to jawab phoolta nahi.
    const rows = db.prepare(
      `SELECT * FROM (
         SELECT *, ROW_NUMBER() OVER (
           PARTITION BY platform, omni_norm(account) ORDER BY date DESC, id DESC) AS rn
         FROM stats WHERE ${f.where.join(' AND ')}
       ) WHERE rn <= 365 ORDER BY platform, date, id`
    ).all(...f.params);
    // Cycle 7 (215): hisaab platform+account par hai. Pehle 4 Instagram
    // accounts aik series mein ghul jatay thay, latest/growth ghalat ata tha.
    const totalByKey = new Map(db.prepare(
      `SELECT platform, account, COUNT(*) c FROM stats WHERE ${f.where.join(' AND ')}
       GROUP BY platform, omni_norm(account)`).all(...f.params)
      .map((r) => [`${r.platform}\n${String(r.account || '').trim().replace(/^@+/, '') /* Cycle 34 (839) */.normalize('NFC').toLowerCase()}`, r.c])); // Cycle 27 (693)
    const byKey = new Map();
    for (const row of rows) {
      const k = `${row.platform}\n${String(row.account || '').trim().replace(/^@+/, '') /* Cycle 34 (839) */.normalize('NFC').toLowerCase()}`; // Cycle 26 (676)
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push(row);
    }
    const keys = [];
    for (const name of PLATFORMS) {
      if (f.platform && name !== f.platform) continue;
      const accounts = [...byKey.keys()]
        .filter((k) => k.startsWith(name + '\n')).map((k) => k.slice(name.length + 1));
      if (!accounts.length) keys.push([name, '']);
      else accounts.sort().forEach((acc) => keys.push([name, acc]));
    }
    const platforms = keys
      .map(([name, account]) => {
        const series = byKey.get(`${name}\n${account}`) || [];
        const latest = series[series.length - 1] || null;
        // Cycle 30 (761): account asal shakl mein (@ aur baray harf
        // samait), normalized key sirf milan ke liye hai
        const displayAccount = latest ? (latest.account || '') : account;
        const previous = series.length > 1 ? series[series.length - 2] : null;
        const growth = latest && previous && latest.followers != null && previous.followers != null
          ? latest.followers - previous.followers : null;
        return {
          platform: name,
          account: displayAccount,
          records: totalByKey.get(`${name}\n${account}`) || series.length,
          latest,
          previous,
          growth,
          growthPercent: growth !== null && previous.followers > 0
            ? Math.round((growth / previous.followers) * 1000) / 10 : null,
          engagementRate: latest && latest.reach > 0 && latest.engagement != null
            ? Math.round((latest.engagement / latest.reach) * 1000) / 10 : null,
          // Cycle 4 (185): series aakhri 365 record tak, jawab phoolta nahi
          series: series.slice(-365).map((r) => ({
            date: r.date, account: r.account || '', followers: r.followers, reach: r.reach,
            engagement: r.engagement, posts_count: r.posts_count, source: r.source,
          })),
        };
      });
    // Cycle 30 (760): platform-kul (khali account) aur usi platform
    // ke named accounts dono hon to kul do dafa nahi gina jata;
    // named accounts asal ginati hain, kul wala card rehta hai.
    // Normalize handles so bare "@" or whitespace never double-counts as named.
    const namedPlatforms = new Set(platforms
      .filter((x) => x.latest && normalizeHandle(x.account)).map((x) => x.platform));
    const withData = platforms.filter((x) => x.latest
      && (normalizeHandle(x.account) || !namedPlatforms.has(x.platform)));
    // Sach: env set honay ka matlab live data aa raha hai, ye nahi.
    // Summary khud bahar se kuch nahi laati, is liye live hamesha
    // false hai; configured sirf ye batata hai ke refresh hook ke
    // liye env laga hai. Asal live tab hai jab POST refresh kamyab ho.
    const analyticsConfigured = Boolean(analyticsSourceFor(req.userId));
    const metricTotal = (metric) => {
      const recorded=withData.filter(x=>x.latest[metric]!=null);
      return recorded.length ? recorded.reduce((n,x)=>n+x.latest[metric],0) : null;
    };
    res.json({
      days: f.days, platform: f.platform,
      live: false,
      configured: analyticsConfigured,
      refresh_scope: analyticsConfigured ? "verified_owner" : null,
      live_note: analyticsConfigured
        ? 'A live source is set in the environment, but this summary shows database records. Run POST /api/analytics/refresh for fresh numbers.'
        : 'Live analytics is not connected, these are manual/database records.',
      totals: {
        // Cycle 31 (784): platforms asal platform ginati hai,
        // accounts alag hai; 4 Instagram account 4 platform nahi.
        platformsWithData: new Set(withData.map((x) => x.platform)).size,
        accountsWithData: withData.length,
        followers: withData.reduce((n, x) => n + (x.latest.followers ?? 0), 0),
        reach: metricTotal('reach'),
        engagement: metricTotal('engagement'),
        posts: metricTotal('posts_count'),
        recordedCounts: Object.fromEntries(['reach','engagement','posts_count'].map(k=>[k,withData.filter(x=>x.latest[k]!=null).length])),
      },
      platforms,
    });
  });

  // All formats use one Personal selection; preserve CSV streaming and defaults.
  let activeBinaryReports = 0;
  const exportAnalytics = (req, res, format, next) => {
    const report = format !== 'csv', powerpoint = format === 'pptx', excel = format === 'xlsx';
    const binary = powerpoint || excel;
    const max = powerpoint ? MAX_PPTX_ROWS : excel ? MAX_XLSX_ROWS : 5000;
    if (binary && req.method !== 'GET') return res.set('Allow','GET').sendStatus(405);
    if (report) {
      const keys = [...new URL(req.originalUrl, 'http://localhost').searchParams.keys()];
      if (new Set(keys).size !== keys.length || keys.some(k => typeof req.query[k] !== 'string'))
        return res.status(400).json({error:'Use a single value per report filter.'});
      if ((binary || req.query.snapshot !== undefined) && !/^[a-f0-9]{64}$/.test(req.query.snapshot))
        return res.status(400).json({error:'Expected a SHA-256 report digest.'});
      if (['from','to'].some(k => req.query[k] !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(req.query[k])) ||
          (req.query.days !== undefined && (req.query.from !== undefined || req.query.to !== undefined)))
        return res.status(400).json({error:'Use YYYY-MM-DD dates or a single reporting period.'});
    }
    const f = analyticsFilter(req, report ? ['account', 'accounts', 'q', 'sort', 'snapshot'] : ['account', 'accounts', 'q', 'sort']);
    if (f.error) return res.status(400).json({ error: f.error });
    const {account,accounts:selection,q,sort}=req.query;
    let accounts;
    if(selection!==undefined){
      const error='Choose 2 to 10 distinct named platform/account pairs, without an account filter.';
      if(account!==undefined||typeof selection!=='string'||selection.length>1800)
        return res.status(400).json({error});
      try{accounts=JSON.parse(selection);}catch{return res.status(400).json({error});}
      if(!Array.isArray(accounts)||accounts.length<2||accounts.length>10)return res.status(400).json({error});
      const seen=new Set(),pairs=[];
      for(const pair of accounts){
        if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||pair[0].length>40
           ||typeof pair[1]!=='string'||pair[1].length>120||badChars(pair[1]))return res.status(400).json({error});
        const platform=normPlatform(pair[0]),account=pair[1].trim(),handle=normalizeHandle(account);
        const key=JSON.stringify([platform,handle]);
        if(!platform||!handle||seen.has(key))return res.status(400).json({error});
        seen.add(key);pairs.push([platform,account]);f.params.push(platform,handle);
      }
      accounts=pairs;
      f.where.push('('+pairs.map(()=>'(platform = ? AND omni_norm(account) = ?)').join(' OR ')+')');
    }
    if(account!==undefined){
      if(typeof account!=='string'||account.length>120)return res.status(400).json({error:'Enter one account of no more than 120 characters.'});
      f.where.push('omni_norm(account) = omni_norm(?)'); f.params.push(account.trim());
    }
    if(q!==undefined){
      if(typeof q!=='string'||q.length>120)return res.status(400).json({error:'Enter one search term of no more than 120 characters.'});
      const search=q.trim();
      if(search&&!search.normalize('NFKD').replace(/[\p{Mn}\p{Me}]/gu,'').trim())f.where.push('1 = 0');
      else if(search){
        const fields=['platform',"CASE WHEN account = '' THEN 'Platform total' ELSE account END",'date','source',
          "CASE source WHEN 'api' THEN 'Provider record' WHEN 'upload-post' THEN 'Upload-Post record' ELSE source || ' record' END"];
        const matches=fields.map(field=>'instr(omni_search('+field+'),omni_search(?)) > 0');
        f.params.push(...fields.map(()=>search));
        const handle=/^@+([^@\s]\S*)$/.exec(normalizeSearchText(search))?.[1];
        if(handle){
          matches.push("instr(ltrim(omni_search(trim(account)), '@'), ?) = 1");
          f.params.push(handle);
        }
        f.where.push('('+matches.join(' OR ')+')');
      }
    }
    const orders={new:'date DESC, id DESC',followers:'followers DESC, date DESC, id DESC',
      reach:'reach DESC NULLS LAST, date DESC, id DESC'};
    if(sort!==undefined&&(typeof sort!=='string'||!Object.hasOwn(orders,sort)))
      return res.status(400).json({error:'Choose new, followers or reach as the export order.'});
    const order=sort===undefined?(report ? orders.new : 'date, platform, id'):orders[sort];
    // Cycle 22 (587): saari rows memory mein nahi atin, aik aik
    // karke CSV banti hai
    const rowIter = db.prepare(
      `SELECT id, date, platform, account, followers, reach, engagement, posts_count, source
       FROM stats WHERE ${f.where.join(' AND ')} ORDER BY ${order}${report ? ' LIMIT '+(max+1) : ''}`
    ).iterate(...f.params);
    if (report) {
      const rows = [...rowIter];
      if (rows.length > max) return res.status(413).json(binary
        ? {code:'report_too_large',error:(excel?'Excel':'PowerPoint')+' supports up to '+max+' observations. Narrow the report filters.'}
        : {error:'Choose a shorter reporting period.'});
      if (!rows.length) return res.status(404).json({code:'report_empty', error:'No matching server records.'});
      if (req.query.snapshot && req.query.snapshot !== snapshotDigest(rows))
        return res.status(409).json({code:'report_changed',error:'The server records differ from the preview.'});
      const scope={platform:f.platform,account,accounts,q:q?.trim(),sort:sort || 'new',from:f.from,to:f.to};
      if (binary) {
        if (activeBinaryReports >= 2) return res.set('Retry-After','2').status(503)
          .json({code:'report_busy',error:'The server is preparing other reports. Try again in a moment.'});
        activeBinaryReports++;
        const render = excel ? excelReport : powerpointReport;
        return render(rows,scope).then(file=>res.set({
          'Content-Type':excel ? XLSX_TYPE : PPTX_TYPE,
          'Content-Disposition':'attachment; filename="omnisocial-analytics.'+format+'"',
        }).send(file)).catch(next).finally(()=>{activeBinaryReports--;});
      }
      const doc = markdownReport(rows, scope);
      return res.set({
        'Content-Type':'text/markdown; charset=utf-8',
        'Content-Disposition':'attachment; filename="omnisocial-analytics.md"',
      }).send(doc);
    }
    const cell = (v) => {
      let s = String(v ?? '');
      // Cycle 6 (200): spreadsheet formula injection rok, = + - @ se shuru
      // honay wali value text ban jati hai, formula nahi chalti
      if (/^'?[\s]*[=+\-@|]/.test(s) || /^'?[\t\r]/.test(s)) s = "'" + s; // Cycle 36 (893): | wala bhi formula nahi banta // Cycle 17 (457) + Cycle 33 (822)
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="omnisocial-analytics.csv"',
    });
    // Cycle 24 (632): CSV line line karke jati hai, saari lines
    // memory mein jama nahi hotin
    res.write('\uFEFF'); // Cycle 35 (867): Excel Urdu sahi parhta hai
    res.write('date,platform,account,followers,reach,engagement,posts,source\n');
    for (const r of rowIter) {
      res.write([r.date, r.platform, r.account || '', r.followers, r.reach,
        r.engagement, r.posts_count, r.source].map(cell).join(',') + '\n');
    }
    res.end();
  };
  app.get('/api/analytics/export.csv', requireAuth, (req,res) => exportAnalytics(req,res,'csv'));
  app.get('/api/analytics/export.md', requireAuth, (req,res) => exportAnalytics(req,res,'md'));

  app.get('/api/analytics/export.pptx', requireAuth, (req,res,next) => exportAnalytics(req,res,'pptx',next));
  app.get('/api/analytics/export.xlsx', requireAuth, (req,res,next) => exportAnalytics(req,res,'xlsx',next));

  // Live data hook: MCP/BulkPublish connect honay ke baad ANALYTICS_API_URL
  // par GET hota hai (Bearer ANALYTICS_API_KEY). Jawab ki shakal:
  // { platforms: [{ platform, date?, followers, reach?, engagement?, posts_count? }] }
  // Key na ho to jhoota number nahi banta, saaf not_connected jawab ata hai.
  function analyticsSourceFor(userId) {
    const owner = String(process.env.ANALYTICS_OWNER_USER_ID || '').trim();
    const url = process.env.ANALYTICS_API_URL;
    const key = process.env.ANALYTICS_API_KEY;
    if (!/^[1-9][0-9]*$/.test(owner) || owner !== String(userId) ||
        !url || !key || !secretUrlOk(url)) return null;
    const verified = db.prepare('SELECT email_verified_at FROM users WHERE id = ?').get(userId);
    return verified?.email_verified_at ? { url, key } : null;
  }

  app.post('/api/analytics/refresh', requireAuth, asyncRoute(async (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    if (unknownBody(req.body, [])) return res.status(400).json({ error: 'Unknown field' }); // Cycle 25 (662)
    const source = analyticsSourceFor(req.userId);
    if (!source) {
      return res.json({
        ok: false, live: false, configured: false, status: 'not_connected',
        message: 'No live analytics source is connected to this verified account. Manual metrics remain available.',
      });
    }
    const { url, key } = source;
    const fetchImpl = options.fetchImpl || fetch;
    let payload;
    try {
      const r = await fetchImpl(url, {
        headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(15000),
        redirect: 'error', // Cycle 24 (630)
      });
      if (!r.ok) {
        if (r.body && typeof r.body.cancel === 'function') await r.body.cancel().catch(() => {});
        return res.status(502).json({ error: `Analytics source response: ${r.status}` });
      }
      // Cycle 11 (302) + Cycle 24 (631): jawab stream mein had tak
      // parha jata hai, poora bara jawab pehle memory mein nahi ata
      if (r.body && typeof r.body.getReader === 'function') {
        const reader = r.body.getReader(); const chunks = []; let total = 0;
        try {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            total += value.byteLength;
            if (total > 1000000) { await reader.cancel().catch(() => {}); return res.status(502).json({ error: 'Analytics source response is too large' }); }
            chunks.push(Buffer.from(value));
          }
        } finally { reader.releaseLock(); }
        payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      } else if (typeof r.text === 'function') {
        const txt = await r.text();
        if (txt.length > 1000000) return res.status(502).json({ error: 'Analytics source response is too large' });
        payload = JSON.parse(txt);
      } else payload = await r.json();
    } catch (e) {
      return res.status(502).json({ error: 'Could not reach the analytics source' });
    }
    const stillAuthorized = analyticsSourceFor(req.userId);
    if (!stillAuthorized || stillAuthorized.url !== url || stillAuthorized.key !== key) {
      return res.json({ ok: false, live: false, configured: false, status: 'not_connected' });
    }
    if (payload && typeof payload === 'object'
        && (providerFalseLike(payload.ok) || providerFalseLike(payload.success))) {
      return res.status(502).json({ error: 'The analytics source reported a failure, no records were saved' }); // Cycle 32 (805)
    }
    const list = Array.isArray(payload && payload.platforms) ? payload.platforms : null;
    if (!list) return res.status(502).json({ error: 'Analytics source data is not in the expected format' });
    const today = karachiNowString().slice(0, 10);
    const saved = [], skipped = [], records = [], seenRefresh = new Set(); // Cycle 16 (444)
    if (list.length > 100) {
      skipped.push({ platform: '', error: `Received more than 100 records, the remaining ${list.length - 100} were not imported` });
    } // Cycle 14 (379): baqi chup chaap ghayab nahi hotay
    // Cycle 36 (891): poora refresh aik transaction hai, beech
    // mein girne par adhoora data save nahi rehta (BEGIN IMMEDIATE respects busy_timeout under WAL).
    db.exec('BEGIN IMMEDIATE');
    try {
    for (const item of list.slice(0, 100)) {
      if (item && typeof item === 'object'
          && (providerFalseLike(item.ok) || providerFalseLike(item.success))) {
        skipped.push({ platform: item.platform, error: 'the source reported a failure for this record' }); continue; // Cycle 32 (805)
      }
      const { data, error } = validateBody('analytics', RESOURCES.analytics,
        { ...(item || {}), date: (item && item.date) || today, source: 'api' }, false);
      if (error || !data.platform) { skipped.push({ platform: item && item.platform, error: error || 'platform is required' }); continue; }
      // Cycle 8 (246): mustaqbil ki tareekh wala record latest ban kar
      // chart kharab karta tha, wo skip hota hai
      if (data.date > today) { skipped.push({ platform: data.platform, error: 'date is in the future' }); continue; }
      const refreshKey = `${data.platform}\n${String(data.account || '').replace(/^@+/, '').normalize('NFC').toLowerCase()}\n${data.date}`; // Cycle 26 (676)
      const existing = db.prepare("SELECT id FROM stats WHERE user_id = ? AND platform = ? AND omni_norm(account) = omni_norm(?) AND date = ?")
        .get(req.userId, data.platform, data.account || '', data.date);
      const hasNumbers = ['followers', 'reach', 'engagement', 'posts_count']
        .some((k) => data[k] != null);
      if (!hasNumbers) { // Cycle 19 (504): number baghair record source 'api' nahi banta
        skipped.push({ platform: data.platform, error: 'no numbers received' }); continue;
      }
      // Cycle 28 (714): khali duplicate pehle aa kar baad walay
      // asal record ko duplicate nahi banata.
      if (seenRefresh.has(refreshKey)) { skipped.push({ platform: data.platform, error: 'the same record appeared twice, the first was kept' }); continue; }
      seenRefresh.add(refreshKey);
      const fields = 'date, platform, account, followers, reach, engagement, posts_count, source';
      const previous = existing ? db.prepare(`SELECT ${fields} FROM stats WHERE id = ? AND user_id = ?`).get(existing.id, req.userId) : null;
      if (previous && previous.source !== 'api') {
        skipped.push({ platform: data.platform, error: 'An existing non-provider record was kept.' });
        continue;
      }
      if (existing) {
        // Cycle 4 (175): source jo field na bheje, purana number waisa rahe, 0 na ho jaye
        const cur = db.prepare('SELECT * FROM stats WHERE id = ?').get(existing.id);
        const pick = (k) => (data[k] !== undefined ? data[k] : cur[k]);
        db.prepare(`UPDATE stats SET followers = ?, reach = ?, engagement = ?, posts_count = ?, source = 'api'
                    WHERE id = ? AND user_id = ?`).run(pick('followers'), pick('reach'), pick('engagement'), pick('posts_count'), existing.id, req.userId);
      } else if (db.prepare('SELECT COUNT(*) AS n FROM stats WHERE user_id = ?').get(req.userId).n >= 5000) {
        skipped.push({ platform: data.platform, error: 'the 5,000 record limit has been reached' }); continue; // Cycle 35 (872)
      } else {
        insertRow(RESOURCES.analytics, req.userId, data);
      }
      const persisted = db.prepare(`SELECT ${fields} FROM stats WHERE user_id = ? AND platform = ? AND omni_norm(account) = omni_norm(?) AND date = ?`)
        .get(req.userId, data.platform, data.account || '', data.date);
      if (persisted) records.push({ previous, row: persisted });
      const savedKey = data.platform + (data.account ? ' — ' + data.account : '');
      if (!saved.includes(savedKey)) saved.push(savedKey); // Cycle 8 (246): duplicate ginati nahi
    }
    if (saved.length) bumpSync(req.userId);
    db.exec('COMMIT');
    } catch (e) {
      rollbackIfActive(db);
      // Async route ka throw Express nahi pakarta, server gir
      // jata tha. Saaf 500 hai aur rollback se kuch save nahi hua.
      return res.status(500).json({ error: 'Live analytics was not saved, no records were saved. Try again' });
    }
    // Yahan live sach hai: source se abhi asal jawab aya aur save hua
    res.json({ ok: saved.length > 0, live: saved.length > 0, configured: true, saved, skipped, records,
      ...(saved.length ? {} : { message: 'No valid record came from the live source, nothing was saved. Check the skipped reasons.' }) }); // Cycle 19 (504)
  }));

  // ---- CRUD resources (posts, accounts, outreach, analytics, library, bio-links) ----
  const bumpSync = (userId) => db.prepare(
    'UPDATE users SET sync_version = sync_version + 1 WHERE id = ?').run(userId);
  const insertRow = (resource, userId, data) => {
    // Cycle 11 (297): har insert par bump nahi (sync mein 5000 update
    // hotay thay). Bump sirf asal personal tabdeeli par, aik dafa.
    const cols = Object.keys(data);
    const info = db.prepare(
      `INSERT INTO ${resource.table} (user_id${cols.length ? ', ' + cols.join(', ') : ''})
       VALUES (?${cols.map(() => ', ?').join('')})`
    ).run(userId, ...cols.map((c) => data[c]));
    return db.prepare(`SELECT * FROM ${resource.table} WHERE id = ?`).get(Number(info.lastInsertRowid));
  };
  const duplicateReply = (res, name) => res.status(409).json({
    error: name === 'accounts' ? 'This account already exists (same platform and handle)' : 'This record already exists',
  });

  const ROLE_RANK_APP = { viewer: 1, editor: 2, admin: 3, owner: 4 };
  const resolveWorkspaceFor = (req, res, minRole = 'viewer', explicitWsId = undefined) => {
    const rawId = explicitWsId !== undefined ? explicitWsId : (req.body?.workspace_id ?? req.query?.workspace_id);
    const idOk = (typeof rawId === 'number' && Number.isInteger(rawId) && rawId >= 1)
      || (typeof rawId === 'string' && /^\d+$/.test(rawId.trim()) && Number(rawId) >= 1);
    if (rawId !== undefined && rawId !== null && rawId !== '' && !idOk) {
      res.status(404).json({ error: 'Workspace not found.' });
      return null;
    }
    const workspaceId = Number(rawId) || null;
    const ws = workspaceId
      ? db.prepare('SELECT * FROM workspaces WHERE id = ?').get(workspaceId)
      : ensureWorkspace(db, req.userId);
    if (!ws) {
      res.status(404).json({ error: 'Workspace not found.' });
      return null;
    }
    const role = memberRole(db, ws.id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP[minRole]) {
      res.status(403).json({ error: 'You do not have permission for this workspace action.' });
      return null;
    }
    return { ws, role };
  };

  const validHexColor = (raw, fallback = '#6938dc') => {
    if (raw === undefined || raw === null || raw === '') return fallback;
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim().toLowerCase();
    return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(trimmed) ? trimmed : null;
  };
  const makeEntityId = (prefix) => `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
  const validEntityIdParam = (raw) => typeof raw === 'string' && /^[A-Za-z0-9_-]{3,64}$/.test(raw.trim()) ? raw.trim() : null;

  const userActiveWorkspaceIds = (userId) => db.prepare(
    `SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active'`
  ).all(userId).map((r) => r.workspace_id);

  const validatePostTagIds = (rawTagIds, userId, targetWorkspaceId) => {
    if (rawTagIds === undefined) return { provided: false, tagIds: null };
    if (rawTagIds === null) return { provided: true, tagIds: [] };
    if (!Array.isArray(rawTagIds)) return { error: 'tag_ids must be an array of tag IDs.' };
    if (rawTagIds.length > 20) return { error: 'A post can have at most 20 tags.' };
    const clean = [];
    const seen = new Set();
    for (const item of rawTagIds) {
      if (typeof item !== 'string' || !item.trim() || item.trim().length > 64 || badChars(item)) {
        return { error: 'Each tag_id must be a valid tag identifier string.' };
      }
      const id = item.trim();
      if (!seen.has(id)) {
        seen.add(id);
        clean.push(id);
      }
    }
    if (!clean.length) return { provided: true, tagIds: [] };
    const allowedWs = targetWorkspaceId ? [targetWorkspaceId] : userActiveWorkspaceIds(userId);
    if (!allowedWs.length) return { error: 'Selected tags do not belong to an accessible workspace.' };
    const found = db.prepare(
      `SELECT id FROM tags WHERE id IN (${clean.map(() => '?').join(',')})
       AND workspace_id IN (${allowedWs.map(() => '?').join(',')})`
    ).all(...clean, ...allowedWs);
    if (found.length !== clean.length) {
      return { error: 'One or more tag_ids were not found in this workspace.' };
    }
    return { provided: true, tagIds: clean };
  };

  const replacePostTags = (postId, tagIds) => {
    db.prepare('DELETE FROM post_tags WHERE post_id = ?').run(postId);
    const ins = db.prepare('INSERT OR IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)');
    for (const tid of tagIds) ins.run(postId, tid);
  };

  const loadPostTagIdsMap = (postIds) => {
    const map = new Map();
    if (!postIds.length) return map;
    for (let i = 0; i < postIds.length; i += 500) {
      const slice = postIds.slice(i, i + 500);
      const rows = db.prepare(
        `SELECT post_id, tag_id FROM post_tags WHERE post_id IN (${slice.map(() => '?').join(',')}) ORDER BY tag_id`
      ).all(...slice);
      for (const r of rows) {
        if (!map.has(r.post_id)) map.set(r.post_id, []);
        map.get(r.post_id).push(r.tag_id);
      }
    }
    return map;
  };

  // One value for what the editor of the app can change in a post. After the dash: its files.
  const postEditVersion = (p) => {
    const short = (value) => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 24);
    let rule = null;
    try { const { by: _by, ...rest } = JSON.parse(p.comment_dm || 'null') || {}; rule = rest; } catch { /* unreadable counts as none */ }
    return short([p.workspace_id, p.platform, p.account, p.text, p.comment, p.media, p.date, p.time, p.status, p.recycle, p.recycle_until || '',
      p.variants, p.post_type, p.timezone, p.platform_meta, p.youtube_title || '', rule]) + '-' + short(p.media_files || '');
  };
  // What this person may do with a team post: 'own' = their own or they manage the team, 'edit' = assigned to them, 'view' = read only.
  const postAccess = (p, role, userId) => ['owner', 'admin'].includes(role) ? 'own' : role !== 'editor' ? 'view'
    : p.author_id === userId || p.user_id === userId ? 'own'
      : ['draft', 'review'].includes(p.status) && eligibleAssignee(db, p.workspace_id, p.assignee_member_id)?.user_id === userId ? 'edit' : 'view';
  const hydratePostRow = (row) => {
    if (!row) return row;
    const tagRows = db.prepare('SELECT tag_id FROM post_tags WHERE post_id = ? ORDER BY tag_id').all(row.id);
    return { ...row, tag_ids: tagRows.map((r) => r.tag_id), ...(row.workspace_id ? { edit_version: postEditVersion(row) } : {}) };
  };

  const validatePostWorkspaceRef = (tableName, refId, userId, targetWorkspaceId, label) => {
    if (!refId) return null;
    const allowedWs = targetWorkspaceId ? [targetWorkspaceId] : userActiveWorkspaceIds(userId);
    if (!allowedWs.length) return `Selected ${label} was not found in an accessible workspace.`;
    const exists = db.prepare(
      `SELECT 1 FROM ${tableName} WHERE id = ? AND workspace_id IN (${allowedWs.map(() => '?').join(',')}) LIMIT 1`
    ).get(refId, ...allowedWs);
    return exists ? null : `Selected ${label} was not found in this workspace.`;
  };

  for (const [name, resource] of Object.entries(RESOURCES)) {
    const base = `/api/${name}`;
    app.get(base, requireAuth, (req, res) => {
      // Issue 73: limit/offset + aam filter/search. Default pehle jaisa
      // (5000 tak) taake purana tool na toote; jawab mein total bhi ata hai.
      const page = parsePage(req, 5000, 5000);
      if (!page) return res.status(400).json({ error: 'limit must be 1-5000 and offset 0 to 1000000000' });
      // Cycle 12 (332): typo wala filter (stats=ready) ya array/object
      // wali value (status[]=ready) chup chaap poori list nahi deti.
      // Sirf maloom filter, sirf text value chalti hai.
      const allowedQuery = new Set(['limit', 'offset', 'q',
        ...(['posts', 'outreach', 'inbox'].includes(name) ? ['status'] : []),
        ...(['posts', 'accounts'].includes(name) ? ['platform'] : []),
        ...(name === 'posts' ? ['customer_id', 'tag_id', 'post_group_id'] : []),
        ...(name === 'analytics' ? ['platform', 'days', 'from', 'to'] : [])]);
      for (const k of rawQueryKeys(req)) { // Cycle 37 (900)
        if (!allowedQuery.has(k)) return res.status(400).json({ error: `Unknown filter: ${k}` });
      }
      for (const [k, v] of Object.entries(req.query)) {
        if (!allowedQuery.has(k)) return res.status(400).json({ error: `Unknown filter: ${k}` });
        if (typeof v !== 'string') return res.status(400).json({ error: `${k} must be text` });
        if (k === 'q' && v.trim().length > 120) { // Cycle 38 (924)
          return res.status(400).json({ error: 'q must be at most 120 characters' });
        }
      }
      const limitRaw = page.limit, offsetRaw = page.offset;
      const where = [], params = [];
      if (name === 'posts') {
        where.push(`((user_id = ? AND workspace_id IS NULL) OR workspace_id IN
          (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active'))`);
        params.push(req.userId, req.userId);
      } else if (name !== 'analytics') {
        where.push('user_id = ?'); params.push(req.userId);
      }
      if (name === 'analytics') {
        const f = analyticsFilter(req, ['limit', 'offset', 'q']);
        if (f.error) return res.status(400).json({ error: f.error });
        where.push(...f.where); params.push(...f.params);
      }
      if (name === 'posts' && req.query.customer_id && req.query.customer_id.trim()) {
        where.push('customer_id = ?'); params.push(req.query.customer_id.trim());
      }
      if (name === 'posts' && req.query.post_group_id && req.query.post_group_id.trim()) {
        where.push('post_group_id = ?'); params.push(req.query.post_group_id.trim());
      }
      if (name === 'posts' && req.query.tag_id && req.query.tag_id.trim()) {
        where.push('EXISTS (SELECT 1 FROM post_tags pt WHERE pt.post_id = posts.id AND pt.tag_id = ?)');
        params.push(req.query.tag_id.trim());
      }
      if (req.query.status && req.query.status.trim() && ['posts', 'outreach', 'inbox'].includes(name)) { // Cycle 38 (924)
        const allowed = name === 'posts' ? ['draft', 'review', 'ready', 'posted']
          : name === 'inbox' ? ['new', 'read', 'replied', 'closed']
          : ['sent', 'followup', 'followup2', 'replied', 'closed'];
        // Cycle 37 (903): status filter bhi platform jaisa naram
        // hai, baray harf/kinare walay space asal status milta hai
        const statusFilter = String(req.query.status).trim().toLowerCase();
        if (!allowed.includes(statusFilter)) {
          return res.status(400).json({ error: 'status is not valid' });
        }
        where.push('status = ?'); params.push(statusFilter);
      }
      if (req.query.platform && req.query.platform.trim() && ['posts', 'accounts'].includes(name)) { // Cycle 38 (924)
        const platform = normPlatform(req.query.platform);
        if (!platform) return res.status(400).json({ error: 'Platform is not valid' });
        where.push('platform = ?'); params.push(platform);
      }
      if (req.query.q && req.query.q.trim() && !req.query.q.trim().normalize('NFKD') /* Cycle 35 (857) */.replace(/[\p{Mn}\p{Me}]/gu, '').trim()) { // Cycle 34 (840)
        where.push('1 = 0'); // Cycle 33 (818): sirf combining nishan wali search saari list nahi deti
      } else if (req.query.q && req.query.q.trim()) { // Cycle 38 (924)
        // Cycle 15 (417): '%' ya '_' likhne par poori list nahi ati,
        // wohi harf dhoonda jata hai jo likha hai
        const q = req.query.q.trim(); // Cycle 26 (678) + Cycle 38 (924): Unicode search, LIKE wala ASCII hisaab nahi
        const cols = { posts: ['text', 'platform', 'account', 'comment', 'media', 'date', 'time', 'status', 'post_type', 'timezone', 'history', 'variants'],
          outreach: ['brand', 'from_account', 'date', 'status', 'status_date', 'note', 'website_issue', 'reply', 'next_action'],
          accounts: ['platform', 'handle', 'note'], library: ['kind', 'name', 'content'],
          'bio-links': ['name', 'url'], analytics: ['platform', 'date', 'account', 'source'],
          inbox: ['sender', 'message', 'reply', 'platform', 'account', 'status', 'received_at'] }[name] || []; // Cycle 19 (505)
        if (cols.length) {
          where.push(`(${cols.map((c) => `instr(omni_search(${c}), omni_search(?)) > 0`).join(' OR ')})`); // Cycle 26 (678)
          cols.forEach(() => params.push(q));
        }
      }
      const order = name === 'analytics' ? 'date DESC, id DESC'
        : name === 'posts' ? 'sort_order, id'
        : ['library', 'bio-links'].includes(name) ? 'sort, id' : 'id DESC'; // Cycle 19 (505): manual tartib API par bhi wahi hai
      const total = db.prepare(`SELECT COUNT(*) c FROM ${resource.table} WHERE ${where.join(' AND ')}`)
        .get(...params).c;
      const rows = db.prepare(
        `SELECT * FROM ${resource.table} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`
      ).all(...params, limitRaw, offsetRaw);
      // Team sharing ka sach jawab mein saaf hai: sirf posts (workspace
      // wali) aur connections team mein share hotay hain. Outreach,
      // analytics, inbox, accounts, library aur bio-links har user ke
      // personal hain, workspace_id in mein hai hi nahi.
      const tagMap = name === 'posts' ? loadPostTagIdsMap(rows.map((r) => r.id)) : null;
      const roles = new Map(), roleIn = (ws) => roles.has(ws) ? roles.get(ws) : roles.set(ws, memberRole(db, ws, req.userId)).get(ws);
      const visibleRows = name === 'posts' ? rows.map((row) => {
        const withTags = { ...row, tag_ids: tagMap.get(row.id) || [],
          ...(row.workspace_id ? { edit_version: postEditVersion(row), viewer_access: postAccess(row, roleIn(row.workspace_id), req.userId) } : {}) };
        return row.workspace_id && row.status === 'review'
          ? { ...withTags, review_decision_version: queueReviewVersion(row),
            ...(supportsOpinion(row) ? {review_input_supported:true, ...(reviewPolicy(db,row.workspace_id) ? {required_approvals:2} : {})} : {}) }
          : row.workspace_id && row.status==='ready' && reviewPolicy(db,row.workspace_id)
            ? {...withTags,required_approvals:2,required_approval_held:!validDispatchApproval(db,row),review_decision_version:queueReviewVersion(row)}
            : withTags;
      }) : rows;
      res.json({ [name]: visibleRows, total, limit: limitRaw, offset: offsetRaw,
        scope: name === 'posts' ? 'personal_and_team' : 'personal',
        ...(name === 'posts' ? { viewer_user_id: req.userId } : { sharing_note:
          'This data is personal to you and is not shared with the team/workspace. Only workspace posts and connections are shared with a team.' }) });
    });
    app.post(base, requireAuth, (req, res) => {
      if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 27 (698)
      const rawBody = req.body || {};
      const hasPostTagIds = name === 'posts' && isPlainObject(rawBody) && Object.hasOwn(rawBody, 'tag_ids');
      const bodyForValidation = hasPostTagIds ? (() => { const copy = { ...rawBody }; delete copy.tag_ids; return copy; })() : rawBody;
      const { data, error, code } = validateBody(name, resource, bodyForValidation, false, null, { strictUnknown: true });
      if (error) return res.status(code === 'team_video_draft_only' ? 409 : 400).json({ error, ...(code ? { code } : {}) });
      const parsedTags = hasPostTagIds ? validatePostTagIds(rawBody.tag_ids, req.userId, data.workspace_id || null) : { provided: false, tagIds: null };
      if (parsedTags.error) return res.status(400).json({ error: parsedTags.error });
      if (name === 'posts' && data.customer_id) {
        const refErr = validatePostWorkspaceRef('customers', data.customer_id, req.userId, data.workspace_id || null, 'customer_id');
        if (refErr) return res.status(400).json({ error: refErr });
      }
      if (name === 'posts' && data.signature_id) {
        const refErr = validatePostWorkspaceRef('signatures', data.signature_id, req.userId, data.workspace_id || null, 'signature_id');
        if (refErr) return res.status(400).json({ error: refErr });
      }
      if (name==='outreach' && !['closed','replied'].includes(data.status)
          && outreachBlocked(db,req.userId,data.brand))
        return res.status(409).json({error:'Do not contact: this brand has opted out.'});
      // Real-world double click / slow internet retry: wahi
      // Idempotency-Key dobara aye to wahi record, duplicate nahi
      const idemKey = String(req.headers['idempotency-key'] || '').trim();
      if (idemKey.length > 128) return res.status(400).json({ error: 'Idempotency-Key is too long' });
      // Cycle 12 (323): wahi key alag body par purana record wapis
      // nahi karti, aur team se hatne ke baad purani key se team post
      // dobara nahi milti. Body ka fingerprint aur access dono
      // dobara check hotay hain.
      // Cycle 16 (428): field order badal jaye to wahi retry alag
      // data nahi mani jati, fingerprint tartib se azad hai
      const canon = (v) => Array.isArray(v) ? v.map(canon)
        : v && typeof v === 'object'
          ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v;
      const fingerprintData = { ...data };
      // Cycle 19 (524): analytics date na bhejo to aaj khud lagti hai,
      // aglay din wahi retry alag data nahi mani jati
      if (name === 'analytics' && (req.body || {}).date === undefined) delete fingerprintData.date;
      // Cycle 24 (636): posted post ki khud lagi date bhi waisi hi hai,
      // aglay din wahi retry 409 nahi deti
      if (name === 'posts' && (req.body || {}).date === undefined
          && fingerprintData.status === 'posted') delete fingerprintData.date;
      // Cycle 31 (781): outreach/inbox ki khud lagi tareekhein bhi
      // waisi hi hain, aglay din wahi retry 409 nahi deti.
      if (name === 'outreach') {
        const b = req.body || {};
        if (b.date === undefined) delete fingerprintData.date;
        if (b.status_date === undefined && b.statusDate === undefined) {
          delete fingerprintData.status_date;
        }
        if (b.status_dates === undefined && b.statusDates === undefined) {
          delete fingerprintData.status_dates;
        } else if (b.date === undefined || (b.status_date === undefined
            && b.statusDate === undefined)) {
          // Kuch tareekhein bheji, kuch khud lagin: khud lagi hui
          // status tareekh fingerprint se nikalti hai.
          try {
            const dates = JSON.parse(fingerprintData.status_dates || '{}');
            const st = fingerprintData.status || 'sent';
            if (b.date === undefined) delete dates.sent;
            if (b.status_date === undefined && b.statusDate === undefined) delete dates[st];
            fingerprintData.status_dates = JSON.stringify(dates);
          } catch { /* asal shakl rehti hai */ }
        }
      }
      if (name === 'inbox' && (req.body || {}).received_at === undefined) {
        delete fingerprintData.received_at;
      }
      const idemFingerprint = crypto.createHash('sha256')
        .update(JSON.stringify(canon(fingerprintData))).digest('hex');
      if (idemKey) {
        const seen = db.prepare(
          'SELECT record_id, fingerprint FROM idempotency_keys WHERE user_id = ? AND resource = ? AND key = ?')
          .get(req.userId, name, idemKey);
        if (seen) {
          if (seen.fingerprint && seen.fingerprint !== idemFingerprint) {
            return res.status(409).json({ error: 'This Idempotency-Key was already used with different data, send a new key' });
          }
          const row = db.prepare(`SELECT * FROM ${resource.table} WHERE id = ?`).get(seen.record_id);
          if (row) {
            if (name === 'posts' && row.workspace_id
                && !memberRole(db, row.workspace_id, req.userId)) {
              return res.status(403).json({ error: 'You do not have permission to view this team post' });
            }
            if (row.user_id !== req.userId && !(name === 'posts' && row.workspace_id)) {
              return res.status(404).json({ error: 'Record not found' });
            }
            return res.status(200).json(name === 'posts' ? hydratePostRow(row) : row);
          }
          db.prepare('DELETE FROM idempotency_keys WHERE user_id = ? AND resource = ? AND key = ?')
            .run(req.userId, name, idemKey);
        }
      }
      const rememberIdem = (recordId) => {
        if (!idemKey) return;
        db.prepare(`INSERT OR IGNORE INTO idempotency_keys (user_id, resource, key, record_id, fingerprint)
          VALUES (?, ?, ?, ?, ?)`).run(req.userId, name, idemKey, recordId, idemFingerprint);
      };
      if (name === 'posts' && data.workspace_id) {
        // Approval flow: editor draft/review banaye, ready sirf admin/owner approve kare
        const role = memberRole(db, data.workspace_id, req.userId);
        if (!role || role === 'viewer') return res.status(403).json({ error: 'You do not have permission to create posts in this team' });
        if (role === 'editor' && ['ready', 'posted'].includes(data.status || 'draft')) {
          return res.status(403).json({ error: 'An editor can send a post to review, an admin or owner marks it ready' });
        }
      }
      if (name === 'posts' && data.team_video_asset_id && !teamVideoAssetExists(db, data.workspace_id, data.team_video_asset_id))
        return res.status(400).json({ code: 'team_video_unavailable', error: 'Choose an available video in this workspace’s Media Studio.' });
      if (name==='posts' && data.assignee_member_id && !eligibleAssignee(db,data.workspace_id,data.assignee_member_id))
        return res.status(400).json({error:'Choose an active editor, admin or owner in this workspace.'});
      // Cycle 14 (377): '@handle' aur 'handle' do account nahi hain
      // Cycle 18 (479): khali handle wala account bhi aik hi banta hai,
      // doosra khali wala duplicate hai
      if (name === 'accounts') {
        const dupAcc = db.prepare(
          "SELECT id FROM accounts WHERE user_id = ? AND platform = ? AND omni_norm(handle) = omni_norm(?)")
          .get(req.userId, data.platform, data.handle || '');
        if (dupAcc) return duplicateReply(res, name);
      }
      // Issue 158: aik hi brand outreach mein dobara add nahi hota (API par bhi)
      if (name === 'outreach') {
        // Cycle 15 (401): '@brand' aur 'brand' aik hi brand hai
        const dup = db.prepare("SELECT id FROM outreach WHERE user_id = ? AND omni_norm(brand) = omni_norm(?)")
          .get(req.userId, data.brand);
        if (dup) return res.status(409).json({ error: 'This brand is already in outreach' });
      }
      // Issue 157: aik platform + aik tareekh = aik hi analytics record,
      // dobara aye to update hota hai, duplicate nahi banta
      if (name === 'analytics' && data.platform && data.date) {
        const existing = db.prepare("SELECT * FROM stats WHERE user_id = ? AND platform = ? AND omni_norm(account) = omni_norm(?) AND date = ?")
          .get(req.userId, data.platform, data.account || '', data.date);
        if (existing) {
          const cols = Object.keys(data);
          db.prepare(`UPDATE stats SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
            .run(...cols.map((c) => data[c]), existing.id);
          bumpSync(req.userId);
          rememberIdem(existing.id);
          return res.json(db.prepare('SELECT * FROM stats WHERE id = ?').get(existing.id));
        }
      }
      // Cycle 19 (516): API wali post bhi line ke akhir mein lagti hai,
      // sort_order 0 par saari posts aik jagah nahi ghultin
      if (name === 'posts' && data.sort_order === undefined) {
        // Cycle 21 (555): team post ki tartib team ki line se hai,
        // bananay walay ki personal posts se nahi
        data.sort_order = Math.min(100000000, data.workspace_id // Cycle 36 (881): had par ruka order sync nahi girata
          ? db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM posts WHERE workspace_id = ?')
            .get(data.workspace_id).n
          : db.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM posts WHERE user_id = ? AND workspace_id IS NULL')
            .get(req.userId).n);
      }
      // Cycle 35 (872): API se 5,001st record ban jata tha, phir
      // tool pull mein kat kar agla sync usay ura deta tha
      const count35 = name === 'posts' && data.workspace_id
        ? db.prepare('SELECT COUNT(*) AS n FROM posts WHERE workspace_id = ?').get(data.workspace_id).n
        : name === 'posts'
          ? db.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND workspace_id IS NULL').get(req.userId).n
          : db.prepare(`SELECT COUNT(*) AS n FROM ${resource.table} WHERE user_id = ?`).get(req.userId).n;
      if (count35 >= 5000) {
        return res.status(409).json({ error: 'The 5,000 record limit has been reached, remove some old records first' });
      }
      if (name === 'posts' && data.comment_dm) data.comment_dm = stampCommentDm(data.comment_dm, null, req.userId);
      try {
        const row = insertRow(resource, req.userId, data);
        if (!(name === 'posts' && data.workspace_id)) bumpSync(req.userId);
        if (name === 'posts') {
          if (data.release_id) recordPostRelease(db, row.id, { platform: row.platform, account: row.account, providerPostId: data.release_id, userId: req.userId });
          db.prepare('UPDATE posts SET author_id = ? WHERE id = ?').run(req.userId, row.id);
          if (parsedTags.provided) replacePostTags(row.id, parsedTags.tagIds);
          if (data.workspace_id && data.status === 'ready') {
            db.prepare('UPDATE posts SET approved_by = ? WHERE id = ?').run(req.userId, row.id);
            audit(db, data.workspace_id, req.userId, 'post.approved', `post ${row.id}`);
          }
          rememberIdem(row.id);
          return res.status(201).json(hydratePostRow(db.prepare('SELECT * FROM posts WHERE id = ?').get(row.id)));
        }
        rememberIdem(row.id);
        res.status(201).json(row);
      } catch (e) {
        if (String(e.message).includes('UNIQUE')) return duplicateReply(res, name);
        throw e;
      }
    });
    app.put(`${base}/:id`, requireAuth, (req, res) => {
      if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 27 (698)
      const recordId = strictId(req.params.id);
      if (!recordId) return res.status(404).json({ error: 'Record not found' });
      const existing = name === 'posts'
        ? db.prepare('SELECT * FROM posts WHERE id = ?').get(recordId)
        : db.prepare(`SELECT * FROM ${resource.table} WHERE id = ? AND user_id = ?`)
            .get(recordId, req.userId);
      if (!existing) return res.status(404).json({ error: 'Record not found' });
      let assignedEditor=false;
      if (name === 'posts') {
        // Cycle 14 (378): ghalat type wala workspace_id saaf 400 hai,
        // role jaanch se pehle hi rukta hai
        if (req.body && req.body.workspace_id !== undefined
            && req.body.workspace_id !== null && req.body.workspace_id !== 0
            && !strictId(req.body.workspace_id)) {
          return res.status(400).json({ error: 'workspace_id is not valid' });
        }
        // Approval bypass rok (issue 68): workspace se nikaalna ya doosray
        // workspace mein le jana sirf maujooda workspace ka admin/owner karay.
        const curRole = existing.workspace_id
          ? memberRole(db, existing.workspace_id, req.userId) : null;
        if (existing.workspace_id && req.body && req.body.workspace_id !== undefined
            && (req.body.workspace_id || null) !== existing.workspace_id
            && !['admin', 'owner'].includes(curRole)) {
          return res.status(403).json({ error: 'Only an admin or owner can remove a record from a workspace or move it to another' });
        }
        const targetWs = req.body && req.body.workspace_id !== undefined ? req.body.workspace_id : existing.workspace_id;
        // Cycle 13 (347): doosray ki personal post apni team mein
        // kheenchna mana hai. Pehle admin/owner sirf workspace_id
        // bhej kar kisi ki bhi personal post apni team mein le
        // jata tha, asal malik ki list se wo ghayab ho jati thi.
        if (!existing.workspace_id && existing.user_id !== req.userId) {
          return res.status(404).json({ error: 'Record not found' });
        }
        if (targetWs) {
          const role = memberRole(db, targetWs, req.userId);
          if (!role || role === 'viewer') return res.status(403).json({ error: 'You do not have permission to change this team post' });
          // Cycle 12 (322): editor apni ready/posted personal post ko
          // sirf workspace_id bhej kar team mein le jata tha, status
          // body mein tha hi nahi is liye approval bypass ho jata tha.
          // Canonicalize raw status before RBAC checks so uppercase/alias
          // spellings ("READY", "scheduled", "published") cannot bypass.
          const rawBodyStatus = (req.body || {}).status;
          const canonBodyStatus = rawBodyStatus !== undefined
            ? cleanValue(resource.fields.status, rawBodyStatus)
            : undefined;
          const effectiveStatus = rawBodyStatus !== undefined
            ? (canonBodyStatus ?? rawBodyStatus) : existing.status;
          const movingIn = !existing.workspace_id
            || Number(targetWs) !== Number(existing.workspace_id);
          if (role === 'editor' && ['ready', 'posted'].includes(effectiveStatus || '')
              && (movingIn || rawBodyStatus !== undefined)) {
            return res.status(403).json({ error: 'An editor cannot approve, an admin or owner marks it ready' });
          }
          if (role === 'editor' && existing.author_id !== req.userId && existing.user_id !== req.userId) {
            assignedEditor=!movingIn&&['draft','review'].includes(existing.status)
              &&eligibleAssignee(db,existing.workspace_id,existing.assignee_member_id)?.user_id===req.userId;
            if(!assignedEditor)return res.status(403).json({ error: 'Editors can edit their own or assigned drafts.' });
          }
          // Cycle 20 (539): posted post ko draft/review karna ya badalna editor
          // ka kaam nahi, publish ho chuki post admin/owner hi wapis laye
          if (role === 'editor' && existing.status === 'posted') {
            return res.status(403).json({ error: 'Posted post wapis lana admin ya owner karega' });
          }
        } else if (existing.user_id !== req.userId
            && !['admin', 'owner'].includes(curRole)) {
          // Personal post sirf apni; workspace se nikaalna admin/owner kar sakta
          // hai chahe post kisi editor ne banayi ho
          return res.status(404).json({ error: 'Record not found' });
        }
      }
      const rawPutBody = req.body || {};
      const hasPutTagIds = name === 'posts' && isPlainObject(rawPutBody) && Object.hasOwn(rawPutBody, 'tag_ids');
      const hasExpectedVideo = name === 'posts' && isPlainObject(rawPutBody)
        && Object.hasOwn(rawPutBody, 'expected_team_video_asset_id');
      // The app says which version it opened, so one person never saves over the work of another without knowing.
      const hasExpectedVersion = name === 'posts' && isPlainObject(rawPutBody) && Object.hasOwn(rawPutBody, 'expected_version');
      if (hasExpectedVersion && existing.workspace_id && rawPutBody.expected_version !== postEditVersion(existing))
        return res.status(409).json({ code: 'post_changed', error: 'Someone else changed this post. Load the new version first.' });
      const putBodyForValidation = hasPutTagIds || hasExpectedVideo || hasExpectedVersion ? (() => {
        const copy = { ...rawPutBody }; delete copy.tag_ids; delete copy.expected_team_video_asset_id; delete copy.expected_version; return copy;
      })() : rawPutBody;
      const { data, error, code } = validateBody(name, resource, putBodyForValidation, true, existing, { strictUnknown: true });
      if (error) return res.status(code === 'team_video_draft_only' ? 409 : 400).json({ error, ...(code ? { code } : {}) });
      if (name === 'posts' && data.comment_dm !== undefined) data.comment_dm = stampCommentDm(data.comment_dm, existing.comment_dm, req.userId);
      else if (name === 'posts' && data.platform !== undefined && data.text !== undefined) { // A full save from the composer, not one field.
        const off = switchedOffCommentDm(existing.comment_dm);
        if (off) data.comment_dm = off;
      }
      const changingVideo = name === 'posts' && Object.hasOwn(data, 'team_video_asset_id');
      const expectedVideo=rawPutBody.expected_team_video_asset_id;
      const videoChanged=()=>res.status(409).json({code:'team_video_changed',
        error:'The Team video changed since you opened this draft. Reopen it from Queue before saving media changes.'});
      if (hasExpectedVideo && !changingVideo)
        return res.status(400).json({error:'A prior Team video reference requires a proposed attachment or detach.'});
      if (changingVideo && (!hasExpectedVideo || (existing.team_video_asset_id ?? null) !== expectedVideo))
        return videoChanged();
      const targetWsForRefs = name === 'posts' ? (data.workspace_id === undefined ? existing.workspace_id : data.workspace_id) : null;
      if (name === 'posts' && data.team_video_asset_id && data.team_video_asset_id !== existing.team_video_asset_id
          && !teamVideoAssetExists(db, targetWsForRefs, data.team_video_asset_id))
        return res.status(400).json({ code: 'team_video_unavailable', error: 'Choose an available video in this workspace’s Media Studio.' });
      if (name === 'posts' && data.team_video_asset_id && data.team_video_asset_id !== existing.team_video_asset_id
          && pendingDelivery(db, existing.id))
        return res.status(409).json({ error: 'Verify the previous delivery before changing this draft’s media.' });
      const parsedPutTags = hasPutTagIds ? validatePostTagIds(rawPutBody.tag_ids, req.userId, targetWsForRefs || null) : { provided: false, tagIds: null };
      if (parsedPutTags.error) return res.status(400).json({ error: parsedPutTags.error });
      if (name === 'posts' && data.customer_id) {
        const refErr = validatePostWorkspaceRef('customers', data.customer_id, req.userId, targetWsForRefs || null, 'customer_id');
        if (refErr) return res.status(400).json({ error: refErr });
      }
      if (name === 'posts' && data.signature_id) {
        const refErr = validatePostWorkspaceRef('signatures', data.signature_id, req.userId, targetWsForRefs || null, 'signature_id');
        if (refErr) return res.status(400).json({ error: refErr });
      }
      if (name === 'posts') {
        const target = data.workspace_id === undefined ? existing.workspace_id : data.workspace_id;
        if (target) {
          const targetRole = memberRole(db, target, req.userId);
          const movingIn = !existing.workspace_id || Number(target) !== Number(existing.workspace_id);
          const normStatus = data.status !== undefined ? data.status : existing.status;
          if (targetRole === 'editor' && ['ready', 'posted'].includes(normStatus || '')
              && (movingIn || data.status !== undefined)) {
            return res.status(403).json({ error: 'An editor cannot approve, an admin or owner marks it ready' });
          }
          if (targetRole === 'editor' && existing.status === 'posted') {
            if (data.status !== undefined && data.status !== 'posted') {
              return res.status(403).json({ error: 'Posted post wapis lana admin ya owner karega' });
            }
            const postedFields = ['platform', 'account', 'text', 'comment', 'media',
              'date', 'time', 'recycle', 'recycle_until', 'variants', 'platform_meta', 'thread_items', 'alt_texts', 'post_type', 'timezone',
              'signature_id', 'customer_id', 'repeat_every_days', 'thread_delay_minutes', 'comment_dm', 'media_files', 'live_url',
              'workspace_id', 'history', 'result_reach', 'result_saves', 'result_clicks'];
            if (postedFields.some((f) => data[f] !== undefined && String(data[f] ?? '') !== String(existing[f] ?? ''))) {
              return res.status(403).json({ error: 'Posted post wapis lana admin ya owner karega' });
            }
          }
        }
      }
      if (name==='outreach' && (data.status!==undefined||data.brand!==undefined)
          && !['closed','replied'].includes(data.status??existing.status)
          && (outreachBlocked(db,req.userId,existing.brand)||outreachBlocked(db,req.userId,data.brand??existing.brand)))
        return res.status(409).json({error:'Do not contact: this brand has opted out.'});
      if (name==='posts') {
        const target=data.workspace_id===undefined?existing.workspace_id:data.workspace_id;
        if (assignedEditor && data.assignee_member_id!==undefined
            && data.assignee_member_id!==existing.assignee_member_id)
          return res.status(403).json({error:'Only the author or a workspace manager can change this assignment.'});
        if (data.assignee_member_id && !eligibleAssignee(db,target,data.assignee_member_id))
          return res.status(400).json({error:'Choose an active editor, admin or owner in this workspace.'});
        if (target!==existing.workspace_id && data.assignee_member_id===undefined) data.assignee_member_id=null;
      }
      if (name === 'posts') {
        const issue = youtubeTitleMutationIssue(existing, data);
        if (issue) return res.status(409).json({ code: 'title_conflict', error: issue });
      }
      if (name === 'posts' && data.status === 'posted' && existing.status !== 'posted'
          && pendingDelivery(db, existing.id)) {
        return res.status(409).json({ error: 'Delivery is unconfirmed. Verify the original attempt before recording publication.' });
      }
      // Cycle 14 (375): ready post ka content approve karne walay ke
      // ilawa koi admin/owner badlay aur status ready hi rahe to
      // purani approval nayi baat par nahi lagti, post review mein
      // wapis jati hai. Status saath ready bheja ho to approval usi
      // banday ki ho jati hai (neeche approved_by lagta hai).
      if (name === 'posts' && existing.workspace_id && data.workspace_id === null && existing.user_id !== req.userId) {
        data.status = 'draft';
        data.assignee_member_id = null;
      }
      if (name === 'posts' && existing.workspace_id && existing.status === 'ready'
          && data.status === undefined
          && ((data.workspace_id !== undefined
              && String(data.workspace_id ?? '') !== String(existing.workspace_id ?? ''))
            || (existing.approved_by && existing.approved_by !== req.userId))) { // Cycle 19 (506): nayi team ki approval alag hai
        const contentFields = ['platform', 'account', 'text', 'comment', 'media',
          'date', 'time', 'recycle', 'recycle_until', 'variants', 'platform_meta', 'thread_items', 'alt_texts', 'post_type', 'timezone',
          'signature_id', 'customer_id', 'repeat_every_days', 'thread_delay_minutes', 'comment_dm', 'media_files', 'live_url',
          'workspace_id', 'history', 'result_reach', 'result_saves', 'result_clicks']; // Cycle 16 (424) + Cycle 19 (506)
        if (contentFields.some((f) => data[f] !== undefined
            && String(data[f] ?? '') !== String(existing[f] ?? ''))) {
          data.status = 'review';
        }
      }
      // Cycle 8 (234): outreach brand badal kar duplicate banana PUT par
      // bhi rukta hai, sirf POST par nahi
      if (name === 'accounts' && (data.handle !== undefined || data.platform !== undefined)) {
        const plat = data.platform !== undefined ? data.platform : existing.platform;
        const handle = data.handle !== undefined ? data.handle : existing.handle;
        if (db.prepare(
          "SELECT id FROM accounts WHERE user_id = ? AND platform = ? AND omni_norm(handle) = omni_norm(?) AND id != ?")
          .get(req.userId, plat, handle || '', existing.id)) return duplicateReply(res, name); // Cycle 18 (479)
      } // Cycle 14 (377)
      // Cycle 17 (452): analytics edit se '@Pixel'/'pixel' duplicate series nahi banti
      if (name === 'analytics' && (data.platform !== undefined || data.account !== undefined || data.date !== undefined)) {
        const plat = data.platform !== undefined ? data.platform : existing.platform;
        const acc = data.account !== undefined ? data.account : existing.account;
        const dt = data.date !== undefined ? data.date : existing.date;
        if (plat && dt && db.prepare(
          "SELECT id FROM stats WHERE user_id = ? AND platform = ? AND omni_norm(account) = omni_norm(?) AND date = ? AND id != ?")
          .get(req.userId, plat, acc || '', dt, existing.id)) return duplicateReply(res, name);
      }
      if (name === 'outreach' && data.brand !== undefined) {
        const dup = db.prepare("SELECT id FROM outreach WHERE user_id = ? AND omni_norm(brand) = omni_norm(?) AND id != ?") // Cycle 15 (401)
          .get(req.userId, data.brand, existing.id);
        if (dup) return res.status(409).json({ error: 'This brand is already in outreach' });
      }
      // Cycle 7 (216): editor ready/posted post ka text badlay to post
      // dobara review mein jati hai, approved_by saaf. Pehle approved
      // post chup chaap badal jati thi aur ready hi rehti thi.
      if (name === 'posts' && existing.workspace_id
          && memberRole(db, existing.workspace_id, req.userId) === 'editor'
          && existing.status === 'ready') {
        const contentFields = ['platform', 'account', 'text', 'comment', 'media',
          'date', 'time', 'recycle', 'recycle_until', 'variants', 'platform_meta', 'thread_items', 'alt_texts', 'post_type', 'timezone',
          'signature_id', 'customer_id', 'repeat_every_days', 'thread_delay_minutes', 'comment_dm', 'media_files', 'live_url',
          'workspace_id', 'history', 'result_reach', 'result_saves', 'result_clicks']; // Cycle 16 (424) + Cycle 19 (506)
        const changed = contentFields.some((f) => data[f] !== undefined
          && String(data[f] ?? '') !== String(existing[f] ?? ''));
        // Cycle 17 (469): editor khud draft/review bheje to wahi rehta hai
        if (changed && data.status === undefined) data.status = 'review';
      }
      // Cycle 36 (880): post doosray workspace/personal mein le
      // janay par bhi 5,000 ki had hai, sirf bananay par nahi thi
      if (name === 'posts' && data.workspace_id !== undefined
          && String(data.workspace_id ?? '') !== String(existing.workspace_id ?? '')) {
        const destCount = data.workspace_id
          ? db.prepare('SELECT COUNT(*) AS n FROM posts WHERE workspace_id = ?').get(data.workspace_id).n
          : db.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = ? AND workspace_id IS NULL')
              .get(existing.user_id).n;
        if (destCount >= 5000) {
          return res.status(409).json({ error: 'The 5,000 record limit has been reached, remove some old records first' });
        }
      }
      if (name === 'posts' && data.comment_dm && !((data.status ?? existing.status) === 'ready' && reviewPolicy(db, existing.workspace_id)))
        data.comment_dm = takeOverCommentDm(db, data.comment_dm, data.workspace_id === undefined ? existing.workspace_id : data.workspace_id, req.userId);
      else if (name === 'posts' && data.status === 'ready' && existing.status !== 'ready' && existing.comment_dm && data.comment_dm === undefined && !reviewPolicy(db, existing.workspace_id)) {
        const taken = takeOverCommentDm(db, existing.comment_dm, data.workspace_id === undefined ? existing.workspace_id : data.workspace_id, req.userId);
        if (taken !== existing.comment_dm) data.comment_dm = taken;
      }
      const cols = Object.keys(data);
      if (!cols.length && !parsedPutTags.provided) return res.status(400).json({ error: 'Nothing to update was sent' });
      try {
        if (name === 'posts') {
          if (cols.length) {
            const compareVideo = changingVideo ? ' AND team_video_asset_id IS ? AND workspace_id IS ?' : '';
            const updated = db.prepare(`UPDATE posts SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?${compareVideo}`)
              .run(...cols.map((c) => data[c]), existing.id, ...(changingVideo ? [expectedVideo, existing.workspace_id] : []));
            if (changingVideo && !updated.changes) return videoChanged();
          }
          if (parsedPutTags.provided) replacePostTags(existing.id, parsedPutTags.tagIds);
          const wsId = data.workspace_id !== undefined ? data.workspace_id : existing.workspace_id;
          const approverRole = wsId ? memberRole(db, wsId, req.userId) : null;
          if (wsId && ['admin', 'owner'].includes(approverRole) && data.status === 'ready' && (existing.status !== 'ready' || !existing.approved_by ||
              cols.some(key => key !== 'status' && ['platform','account','text','comment','media','date','time','timezone','variants','platform_meta','thread_items','alt_texts','post_type','workspace_id','signature_id','customer_id','repeat_every_days','thread_delay_minutes','comment_dm','media_files']
                .includes(key) && String(data[key] ?? '') !== String(existing[key] ?? '')))) { // Cycle 14 (375): changed content may be approved again.
            db.prepare('UPDATE posts SET approved_by = ? WHERE id = ?').run(req.userId, existing.id);
            audit(db, wsId, req.userId, 'post.approved', `post ${existing.id}`);
          }
          // Ready se hatay to purana approved_by nahi rehta (216)
          if (data.status !== undefined && ['draft', 'review'].includes(data.status)
              && existing.approved_by !== null) { // Cycle 19 (507): posted par approve karne wala record rehta hai
            db.prepare('UPDATE posts SET approved_by = NULL WHERE id = ?').run(existing.id);
          }
          if (data.release_id !== undefined && data.release_id !== (existing.release_id || null)) {
            recordPostRelease(db, existing.id, { platform: data.platform ?? existing.platform, account: data.account ?? existing.account,
              providerPostId: data.release_id, userId: req.userId });
          } else if (postRuleChanged(db, existing, data)) {
            syncPostRule(db, existing.id);
          }
        } else {
          db.prepare(
            `UPDATE ${resource.table} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ? AND user_id = ?`
          ).run(...cols.map((c) => data[c]), recordId, req.userId);
        }
      } catch (e) {
        if (String(e.message).includes('UNIQUE')) return duplicateReply(res, name);
        throw e;
      }
      // Team post personal sync ka hisa nahi, owner ka version be-wajah
      // nahi badalta aur doosra device jhoota conflict nahi dekhta
      if (!(name === 'posts' && existing.workspace_id && data.workspace_id !== null
          && (data.workspace_id !== undefined ? data.workspace_id : existing.workspace_id))) {
        bumpSync(existing.user_id);
      }
      const finalRow = db.prepare(`SELECT * FROM ${resource.table} WHERE id = ?`).get(recordId);
      res.json(name === 'posts' ? hydratePostRow(finalRow) : finalRow);
    });
    app.delete(`${base}/:id`, requireAuth, (req, res) => {
      if (unknownQuery(req, []) || unknownBody(req.body, [])) return res.status(400).json({ error: 'Query/body contains an unknown field, use a valid name' }); // Cycle 27 (698)
      const recordId = strictId(req.params.id);
      if (!recordId) return res.status(404).json({ error: 'Record not found' });
      if (name === 'posts') {
        const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(recordId);
        if (!existing) return res.status(404).json({ error: 'Record not found' });
        if (existing.workspace_id) {
          const role = memberRole(db, existing.workspace_id, req.userId);
          const mine = existing.author_id === req.userId || existing.user_id === req.userId;
          if (!role || role === 'viewer' || (role === 'editor' && !mine)) {
            return res.status(403).json({ error: 'You do not have permission to delete this post' });
          }
        } else if (existing.user_id !== req.userId) {
          return res.status(404).json({ error: 'Record not found' });
        }
        const deleted = db.prepare(`DELETE FROM posts WHERE id = ? AND NOT EXISTS (
          SELECT 1 FROM post_carousel_references WHERE post_id = posts.id AND references_json <> '[]')`).run(existing.id);
        if (!deleted.changes) return res.status(409).json({ error: CAROUSEL_CONFLICT });
        if (!existing.workspace_id) bumpSync(existing.user_id);
        return res.json({ ok: true });
      }
      const info = db.prepare(`DELETE FROM ${resource.table} WHERE id = ? AND user_id = ?`)
        .run(recordId, req.userId);
      if (!info.changes) return res.status(404).json({ error: 'Record not found' });
      bumpSync(req.userId);
      res.json({ ok: true });
    });
  }

  // Schedule: ready posts jin ka waqt aa gaya (Asia/Karachi waqt ke hisaab se,
  // server chahe kisi bhi timezone mein ho)
  app.post('/api/posts/:id/repeat', requireAuth, (req,res) => {
    if (unknownQuery(req, []) || unknownBody(req.body, ['action','date','recycle_until'])
        || !['draft','stop'].includes(req.body?.action)
        || (req.body?.recycle_until!==undefined && (req.body.action!=='draft'||!validRepeatEnd(req.body.recycle_until)))
        || (req.body?.action==='draft' && !/^\d{4}-\d{2}-\d{2}$/.test(req.body?.date||'')))
      return res.status(400).json({error:'Choose whether to create a repeat draft or stop future repeats.'});
    const id = strictId(req.params.id);
    const source = id?db.prepare('SELECT * FROM posts WHERE id = ?').get(id):null;
    if (!source) return res.status(404).json({error:'Post not found.'});
    const role = source.workspace_id ? memberRole(db,source.workspace_id,req.userId) : null;
    if (source.workspace_id ? !role : source.user_id !== req.userId)
      return res.status(404).json({error:'Post not found.'});
    if (source.workspace_id && !['owner','admin'].includes(role)
        && !(role==='editor'&&(source.author_id===req.userId||source.user_id===req.userId)))
      return res.status(403).json({error:'Only the author or a workspace manager can change repeats.'});
    if (source.team_video_asset_id && req.body.action === 'draft')
      return res.status(409).json({ code: 'team_video_draft_only', error: TEAM_VIDEO_CONFLICT });
    const today=zonedToday(source.timezone);
    if (req.body.action==='draft') {
      const result = saveRepeatDraft(db,source,{today,days:Number(source.recycle)||14,author:req.userId,expectedDate:req.body.date,expectedCutoff:req.body.recycle_until});
      if (result.reason === 'expired') return res.status(409).json({code:'repeat_ended',
        error:'The next date is after the repeat limit. No draft was created.'});
      if (result.reason === 'team_video') return res.status(409).json({ code: 'team_video_draft_only', error: TEAM_VIDEO_CONFLICT });
      if (result.reason === 'carousel')
        return res.status(409).json({ error: 'Repeat drafts containing hosted carousel references are not supported.' });
      if (result.reason) return res.status(409).json({error:result.reason==='full'?'The queue is full.':result.reason==='changed'?'The repeat date has changed. Refresh before creating the draft.':'Choose a valid repeat date.'});
      return res.status(result.created?201:200).json(result);
    }
    if (db.prepare("SELECT 1 FROM publish_queue WHERE post_id = ? AND state = 'queued'").get(id))
      return res.status(409).json({error:'A publishing attempt is in progress. Check delivery before changing repeats.'});
    if (!source.recycle) return res.json({post:source,changed:false});
    let history=[];
    try{const h=JSON.parse(source.history||'[]');if(Array.isArray(h))history=h;}catch{}
    history=history.slice(-29).concat({at:today,what:'Future repeat drafts stopped'});
    db.prepare(`UPDATE posts SET recycle=0, recycle_until='', history=? WHERE id=?`)
      .run(JSON.stringify(history),id);
    if(!source.workspace_id)bumpSync(req.userId);
    return res.json({post:db.prepare('SELECT * FROM posts WHERE id=?').get(id),changed:true});
  });

  app.put('/api/workspaces/:id/two-person-approval', requireAuth, (req,res) => {
    const id=strictId(req.params.id);
    const body=req.body;
    if (unknownQuery(req,[]) || !body || typeof body.enabled!=='boolean' || Object.keys(body).length!==1)
      return res.status(400).json({error:'Choose whether to require two approvals.'});
    db.exec('BEGIN IMMEDIATE');
    try {
      const role=id && memberRole(db,id,req.userId);
      if(!role || role!=='owner') {
        db.exec('ROLLBACK');
        return res.status(role?403:404).json({error:'Only a workspace owner can change required approvals.'});
      }
      const previous=reviewPolicy(db,id);
      if(previous!==body.enabled && db.prepare("SELECT 1 FROM posts WHERE workspace_id=? AND status='ready' LIMIT 1").get(id)) {
        db.exec('ROLLBACK');
        return res.status(409).json({error:'Resolve Ready posts before changing the workspace approval rule.'});
      }
      if(previous!==body.enabled) {
        db.prepare('UPDATE workspaces SET requires_two_reviewers=? WHERE id=?').run(Number(body.enabled),id);
        // A reopened policy does not revive old explicit approval votes.
        db.prepare('DELETE FROM team_review_opinions WHERE workspace_id=? AND formal=1').run(id);
        audit(db,id,req.userId,'post.approval_policy_changed','workspace '+id,body.enabled?'Two approvals required':'Standard approval');
      }
      db.exec('COMMIT');
      return res.json({workspace_id:id,required_approvals:body.enabled?2:0});
    } catch(e) {rollbackIfActive(db);throw e;}
  });

  app.post('/api/posts/:id/review-decision', requireAuth, (req, res) => {
    const id = strictId(req.params.id);
    const body = req.body;
    if (unknownQuery(req, []) || !body || typeof body !== 'object' || Array.isArray(body)
        || !['approve', 'changes', 'reopen'].includes(body.decision)
        || Object.keys(body).some(key => !['decision', 'note', 'confirm_due', 'review_decision_version'].includes(key))
        || (body.confirm_due !== undefined && typeof body.confirm_due !== 'boolean')
        || (body.review_decision_version !== undefined &&
          (typeof body.review_decision_version !== 'string' || !/^[a-f0-9]{64}$/.test(body.review_decision_version)))) {
      return res.status(400).json({ error: 'Choose Approve or Request changes after reviewing the post in Queue.' });
    }
    db.exec('BEGIN IMMEDIATE');
    let decided;
    const stop = (status, error, code) => {
      db.exec('ROLLBACK');
      return res.status(status).json({ error, ...(code ? { code } : {}) });
    };
    try {
      const row = id && db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
      if (!row?.workspace_id) return stop(404, 'Team post not found.');
      const role = memberRole(db, row.workspace_id, req.userId);
      if (!role) return stop(404, 'Team post not found.');
      if (!['owner', 'admin'].includes(role)) return stop(403, 'Only a workspace owner or admin can decide a review.');
      const reopen=body.decision==='reopen';
      if(reopen && (!reviewPolicy(db,row.workspace_id)||pendingDelivery(db,id)))
        return stop(409,'Check the delivery record before returning this post to Review.');
      const previousStatus=reopen?'ready':'review';
      if (row.status !== previousStatus) return stop(409, 'This post is no longer in review. Refresh Queue.');
      if (!body.review_decision_version || body.review_decision_version !== queueReviewVersion(row))
        return stop(409, 'This decision does not match the current review. Refresh Queue and review the latest post.', 'review_refresh_required');
      const approving = body.decision === 'approve';
      const note = typeof body.note === 'string' ? body.note.trim() : '';
      if (!approving && !reopen && (!hasVisible(note) || note.length > 100 || badChars(note) || /[\r\n]/.test(note)))
        return stop(400, 'Enter a short note of 100 characters or fewer.');
      if (approving) {
        if (hasCarouselReferences(db, id)) return stop(409, CAROUSEL_CONFLICT);
        if (!row.date || !row.time || !hasVisible(row.account))
          return stop(400, 'Choose an account, date and time before approving.');
        const { error } = validateBody('posts', RESOURCES.posts, { status: 'ready' }, true, row, { strictUnknown: true });
        if (error) return stop(400, 'Check the saved post, including its schedule and caption limits, before approving.');
        if (reviewPolicy(db,row.workspace_id)) {
          db.prepare('UPDATE posts SET required_review_version=? WHERE id=?').run(body.review_decision_version,id);
          if(!validDispatchApproval(db,row))
            return stop(409,REVIEW_REQUIRED,'review_quorum_required');
        }
        if (postDueKarachi(row) <= karachiNowString() && body.confirm_due !== true)
          return stop(409, 'The time has passed. Review and confirm that this post is due immediately.');
      }
      let history = [];
      try { const parsed = JSON.parse(row.history || '[]'); if (Array.isArray(parsed)) history = parsed; } catch {}
      history = history.slice(-29).concat({ at: karachiNowString().slice(0, 10),
        what: approving ? 'Approved for publishing' : reopen ? 'Returned to Review' : 'Changes requested: ' + note,
        ...(reopen ? { revision: crypto.randomUUID() } : {}) });
      const next = approving ? 'ready' : reopen ? 'review' : 'draft';
      const changed = db.prepare("UPDATE posts SET status = ?, approved_by = ?, history = ? WHERE id = ? AND workspace_id = ? AND status = ?")
        .run(next, approving ? req.userId : null, JSON.stringify(history), row.id, row.workspace_id,previousStatus);
      if (!changed.changes) return stop(409, 'This post is no longer in review. Refresh Queue.');
      // Who approves the post stands behind its Comment to DM rule. With two approvals the approved version stays as it is.
      if (approving && row.comment_dm && !reviewPolicy(db, row.workspace_id)) {
        const taken = takeOverCommentDm(db, row.comment_dm, row.workspace_id, req.userId);
        if (taken !== row.comment_dm) { db.prepare('UPDATE posts SET comment_dm = ? WHERE id = ?').run(taken, row.id); syncPostRule(db, row.id); }
      }
      audit(db, row.workspace_id, req.userId, approving ? 'post.approved' : reopen ? 'post.review_reopened':'post.changes_requested',
        `post ${row.id}`, approving ? 'Approved from the workspace review queue' : note);
      decided = db.prepare('SELECT * FROM posts WHERE id = ?').get(row.id);
      db.exec('COMMIT');
    } catch (error) {
      rollbackIfActive(db);
      throw error;
    }
    return res.json(decided);
  });

  app.get('/api/posts/due', requireAuth, (req, res) => {
    if (unknownQuery(req, ['limit', 'offset'])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 25 (661)
    // Cycle 5: due list par bhi limit, jawab kabhi be-had bara nahi
    const page = parsePage(req, 500, 5000);
    if (!page) return res.status(400).json({ error: 'limit must be 1-5000 and offset 0 to 1000000000' });
    const limit = page.limit, offset = page.offset;
    // Cycle 7 (220): team workspace ki due posts admin/editor ko bhi
    // dikhti hain, sirf banane walay ko nahi
    // Cycle 14 (395): viewer team ki due/queue tafseel nahi dekhta
    const where = `((user_id = ? AND workspace_id IS NULL) OR workspace_id IN
         (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' AND role != 'viewer'))
       AND status = 'ready' AND date != '' AND date <= ?`;
    // Cycle 15 (399): due waqt post ke timezone se badal kar check hota
    // hai, Dubai/New York wali post Karachi ghari par due nahi hoti
    const nowStr = karachiNowString();
    // Cycle 22 (582): saari due rows memory mein nahi atin, hisso
    // mein parh kar sirf manga hua page aur kul ginati rehti hai
    // Cycle 26 (674): tartib asal due waqt par hai, date/time
    // string par nahi. New York wali kal ki post Karachi aaj
    // subah wali se pehle aa jati thi halanke due baad mein thi.
    // Sirf id aur due waqt jama hota hai, poori rows nahi.
    const maxDueDate = karachiToday(new Date(Date.now() + 86400000));
    const dueMeta = [];
    for (let scan = 0; ; scan += 500) {
      const chunk = db.prepare(
        `SELECT id, date, time, timezone FROM posts WHERE ${where} ORDER BY date, time, id LIMIT 500 OFFSET ?`
      ).all(req.userId, req.userId, maxDueDate, scan);
      if (!chunk.length) break;
      for (const p of chunk) {
        if (postClock.problem(p.date, p.time, p.timezone || "Asia/Karachi")) continue;
        const due = postDueKarachi(p);
        if (due > nowStr) continue;
        dueMeta.push({ id: p.id, due });
      }
      if (chunk.length < 500) break;
    }
    dueMeta.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.id - b.id));
    const pageIds = dueMeta.slice(offset, offset + limit).map((x) => x.id);
    const byId = new Map();
    for (let i = 0; i < pageIds.length; i += 500) {
      const ids = pageIds.slice(i, i + 500);
      db.prepare(`SELECT * FROM posts WHERE id IN (${ids.map(() => '?').join(',')})`)
        .all(...ids).forEach((r) => byId.set(r.id, r));
    }
    const pageRows = pageIds.map((id) => byId.get(id)).filter(Boolean);
    res.json({ posts: pageRows, total: dueMeta.length, limit, offset });
  });

  // Phase 1 (PZ-067): Server-backed posting streak
  app.get('/api/posts/streak', requireAuth, (req, res) => {
    if (unknownQuery(req, ['workspace_id', 'timezone'])) {
      return res.status(400).json({ error: 'Unknown query parameter for posting streak.' });
    }
    const tz = req.query.timezone !== undefined
      ? normalizeTimeZone(String(req.query.timezone))
      : 'Asia/Karachi';
    if (!tz) return res.status(400).json({ error: 'Invalid IANA timezone.' });

    let rows;
    let totalPosted = 0;
    if (req.query.workspace_id !== undefined && String(req.query.workspace_id).trim() !== '') {
      const ctx = resolveWorkspaceFor(req, res, 'viewer', req.query.workspace_id);
      if (!ctx) return;
      totalPosted = db.prepare("SELECT COUNT(*) AS c FROM posts WHERE workspace_id = ? AND status = 'posted'").get(ctx.ws.id).c;
      rows = db.prepare(
        "SELECT DISTINCT date FROM posts WHERE workspace_id = ? AND status = 'posted' AND date != '' ORDER BY date ASC"
      ).all(ctx.ws.id);
    } else {
      const scopeWhere = `((user_id = ? AND workspace_id IS NULL) OR workspace_id IN
        (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active'))`;
      totalPosted = db.prepare(`SELECT COUNT(*) AS c FROM posts WHERE ${scopeWhere} AND status = 'posted'`).get(req.userId, req.userId).c;
      rows = db.prepare(
        `SELECT DISTINCT date FROM posts WHERE ${scopeWhere} AND status = 'posted' AND date != '' ORDER BY date ASC`
      ).all(req.userId, req.userId);
    }

    const validDates = rows
      .map((r) => String(r.date || '').trim())
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
    const dateSet = new Set(validDates);
    const today = zonedToday(tz);
    const yesterday = addDaysToIsoDate(today, -1);
    const postedToday = dateSet.has(today);
    const lastPostedDate = validDates.length ? validDates[validDates.length - 1] : null;

    // Longest streak across all distinct posted dates
    let longestStreak = 0;
    let run = 0;
    let prev = null;
    for (const d of validDates) {
      if (prev && addDaysToIsoDate(prev, 1) === d) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > longestStreak) longestStreak = run;
      prev = d;
    }

    // Current streak anchored at today or yesterday
    let currentStreak = 0;
    let cursor = postedToday ? today : (dateSet.has(yesterday) ? yesterday : null);
    while (cursor && dateSet.has(cursor)) {
      currentStreak += 1;
      cursor = addDaysToIsoDate(cursor, -1);
    }

    res.json({
      ok: true,
      current_streak: currentStreak,
      longest_streak: longestStreak,
      total_posted: totalPosted,
      posted_today: postedToday,
      last_posted_date: lastPostedDate,
      timezone: tz,
    });
  });

  // Phase 1 (PZ-044): Team/Personal Calendar drag-drop reschedule with published-post safeguard
  app.patch('/api/posts/:id/reschedule', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    if (unknownBody(req.body, ['date', 'time', 'timezone'])) {
      return res.status(400).json({ error: 'Only date, time, and timezone are allowed for reschedule.' });
    }
    const postId = strictId(req.params.id);
    const existing = postId ? db.prepare('SELECT * FROM posts WHERE id = ?').get(postId) : null;
    if (!existing) return res.status(404).json({ error: 'Post not found.' });

    let role = null;
    if (existing.workspace_id) {
      role = memberRole(db, existing.workspace_id, req.userId);
      if (!role) return res.status(404).json({ error: 'Post not found.' });
      if (role === 'viewer') return res.status(403).json({ error: 'Viewers cannot reschedule workspace posts.' });
      if (role === 'editor' && existing.author_id !== req.userId && existing.user_id !== req.userId) {
        const assigned = ['draft', 'review'].includes(existing.status)
          && eligibleAssignee(db, existing.workspace_id, existing.assignee_member_id)?.user_id === req.userId;
        if (!assigned) return res.status(403).json({ error: 'Editors can only reschedule their own or assigned drafts.' });
      }
    } else if (existing.user_id !== req.userId) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    // Hard safeguard (PZ-044): published posts cannot be dragged/rescheduled
    if (existing.status === 'posted') {
      return res.status(409).json({
        code: 'POST_ALREADY_PUBLISHED',
        error: 'Published posts cannot be rescheduled. Duplicate or create a new draft instead.',
      });
    }

    const nextDate = cleanValue(['date', 20], req.body.date);
    if (!nextDate) {
      return res.status(400).json({ error: 'A valid target date (YYYY-MM-DD) is required.' });
    }
    let nextTime = existing.time || '09:00';
    if (Object.hasOwn(req.body, 'time')) {
      const cleanedTime = cleanValue(['time', 10], req.body.time);
      if (cleanedTime === null) return res.status(400).json({ error: 'Invalid time (expected HH:MM).' });
      nextTime = cleanedTime || '09:00';
    }
    let nextTz = existing.timezone || 'Asia/Karachi';
    if (Object.hasOwn(req.body, 'timezone')) {
      const cleanedTz = normalizeTimeZone(req.body.timezone);
      if (!cleanedTz) return res.status(400).json({ error: 'Invalid IANA timezone.' });
      nextTz = cleanedTz;
    }

    const clockProblem = postClock.problem(nextDate, nextTime, nextTz);
    if (clockProblem) return res.status(400).json({ error: clockProblem });

    if (db.prepare("SELECT 1 FROM publish_queue WHERE post_id = ? AND state = 'queued'").get(existing.id)) {
      return res.status(409).json({ error: 'This post is currently being published and cannot be rescheduled.' });
    }

    let nextStatus = existing.status;
    let nextApprovedBy = existing.approved_by;
    if (existing.workspace_id && existing.status === 'ready') {
      if (role === 'editor' || (existing.approved_by && existing.approved_by !== req.userId)) {
        nextStatus = 'review';
        nextApprovedBy = null;
      }
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      const fresh = db.prepare('SELECT status FROM posts WHERE id = ?').get(existing.id);
      if (!fresh) {
        rollbackIfActive(db);
        return res.status(404).json({ error: 'Post not found.' });
      }
      if (fresh.status === 'posted') {
        rollbackIfActive(db);
        return res.status(409).json({
          code: 'POST_ALREADY_PUBLISHED',
          error: 'Published posts cannot be rescheduled. Duplicate or create a new draft instead.',
        });
      }
      db.prepare(
        `UPDATE posts SET date = ?, time = ?, timezone = ?, status = ?, approved_by = ? WHERE id = ?`
      ).run(nextDate, nextTime, nextTz, nextStatus, nextApprovedBy, existing.id);
      if (existing.workspace_id) {
        audit(db, existing.workspace_id, req.userId, 'post.rescheduled', `post ${existing.id}`, `${nextDate} ${nextTime} ${nextTz}`);
      } else {
        bumpSync(existing.user_id);
      }
      db.exec('COMMIT');
    } catch (err) {
      rollbackIfActive(db);
      throw err;
    }

    const updated = hydratePostRow(db.prepare('SELECT * FROM posts WHERE id = ?').get(existing.id));
    res.json({ ok: true, post: updated });
  });

  function youtubeTitleMutationIssue(existing, data) {
    if (!Object.hasOwn(data, 'youtube_title') || data.youtube_title === existing.youtube_title) return '';
    if (pendingDelivery(db, existing.id)) return 'Verify the original delivery attempt before changing the title.';
    if (data.youtube_title && db.prepare(
        'SELECT 1 FROM share_links WHERE post_id=? AND review_scope=? AND revoked=0 AND expires_at>? LIMIT 1'
      ).get(existing.id, reviewScopeFor(existing), nowIso())) return 'Revoke the active client review link before adding a manual YouTube title.';
    if (!data.youtube_title && existing.youtube_title && !['draft', 'posted'].includes(data.status ?? existing.status))
      return 'Save as Draft before removing a title from a scheduled or review post.';
    return '';
  }
  function pendingDelivery(db, postId) {
    return db.prepare(`SELECT 1 FROM publish_queue WHERE post_id = ?
      AND state IN ('queued','failed') AND detail LIKE ? LIMIT 1`).get(postId, VERIFY_DELIVERY_PREFIX + '%');
  }
  function retryAttempts(db, post) {
    const queued = db.prepare("SELECT 1 FROM publish_queue WHERE post_id = ? AND state = 'queued' LIMIT 1").get(post.id);
    const latest = db.prepare("SELECT id, state FROM publish_queue WHERE post_id = ? ORDER BY id DESC LIMIT 1").get(post.id);
    const published = db.prepare("SELECT due_at FROM publish_queue WHERE post_id = ? AND state = 'published' ORDER BY id DESC LIMIT 1").get(post.id);
    const alreadyPublished = published && post.date
      && [postDueKarachi(post).slice(0, 16), `${post.date} ${post.time || '09:00'}`]
        .includes(String(published.due_at || '').slice(0, 16));
    return { queued, latest, alreadyPublished };
  }
  function deliveryInProgress(db, postId) {
    return Boolean(db.prepare(
      `SELECT 1 FROM publish_queue WHERE post_id = ? AND state = 'queued'
       AND created_at > datetime('now', '-${STUCK_QUEUED_MINUTES} minutes') LIMIT 1`
    ).get(postId));
  }
  function deliveryReceiptMatches(db, post, holdId) {
    const receipt = db.prepare('SELECT revision_sha256 FROM publish_delivery_receipts WHERE queue_id = ?').get(holdId);
    if (!receipt) return 'missing';
    return post?.status === 'ready' && receiptMatches(receipt.revision_sha256, post) ? 'matched' : 'changed';
  }
  // The rules of the platform's own login differ from those of accounts connected with a key.
  const deliveryIssue = (post) => autoPublish.deliveryIssue(db, post, options.env || process.env, { key: encKey });
  const autoState = () => ({ env: options.env || process.env, key: encKey, mediaStorage: app.locals.mediaStorage, schedulerMode: options.schedulerMode });
  registerAutoPublish(app, db, { requireAuth, state: autoState, normPlatform });
  app.get('/api/queue', requireAuth, (req, res) => {
    if (unknownQuery(req, ['limit', 'offset', 'post_id'])) return res.status(400).json({ error: 'Unknown publishing-status filter.' });
    const postId = req.query.post_id === undefined ? null : strictId(req.query.post_id);
    if (req.query.post_id !== undefined && !postId) return res.status(400).json({ error: 'Choose a valid post.' });
    const page = parsePage(req, 200, 1000);
    if (!page) return res.status(400).json({ error: 'Use a limit of 1–1,000 and a nonnegative offset.' });
    const { limit, offset } = page;
    const baseWhere = `((p.user_id = ? AND p.workspace_id IS NULL) OR p.workspace_id IN
         (SELECT workspace_id FROM workspace_members WHERE user_id = ? AND status = 'active' AND role != 'viewer'))`;
    const where = baseWhere + (postId ? ' AND p.id = ?' : '');
    const args = postId ? [req.userId, req.userId, postId] : [req.userId, req.userId];
    const total = db.prepare(
      `SELECT COUNT(*) c FROM publish_queue q JOIN posts p ON p.id = q.post_id WHERE ${where}`
    ).get(...args).c;
    const activeHolds = db.prepare(`SELECT q.post_id, COUNT(*) AS count FROM publish_queue q JOIN posts p ON p.id=q.post_id
      WHERE ${where} AND q.state IN ('queued','failed') AND q.detail LIKE ? GROUP BY q.post_id`)
      .all(...args, VERIFY_DELIVERY_PREFIX + '%');
    const holdCounts = new Map(activeHolds.map(r=>[r.post_id,r.count]));
    const held = new Set(holdCounts.keys());
    // The platform has these posts and is still working on them. That is not an unclear delivery.
    const working = new Map(db.prepare(`SELECT a.queue_id, a.post_id, a.code, a.reason, a.help FROM auto_publish_runs a JOIN posts p ON p.id = a.post_id
      WHERE ${where} AND a.stage = 'confirming'`).all(...args).map((r) => [r.queue_id, r]));
    const working_posts = new Set([...working.values()].map((r) => r.post_id));
    const delivery_holds = [...holdCounts.keys()].filter((id) => !working_posts.has(id));
    // Include Ready posts even when the worker has never attempted them.
    // Return only authorized records, not provider references or credentials.
    const channelHold = publishingHoldLookup(db);
    const channel_holds = [];
    for (const post of db.prepare(`SELECT p.id, p.platform, p.account, p.workspace_id,
        p.user_id, p.date, p.time, p.timezone FROM posts p
        WHERE ${where} AND p.status='ready' AND EXISTS (
          SELECT 1 FROM channel_publishing WHERE paused=1 OR resume_after IS NOT NULL
          UNION ALL SELECT 1 FROM retired_channel_slots)`).iterate(...args)) {
      const reason = channelHold(post);
      if (!reason) continue;
      held.add(post.id);
      const { user_id, id, ...slot } = post;
      channel_holds.push({ post_id: id, reason, ...slot });
    }
    const readResult = db.prepare('SELECT * FROM publish_results WHERE queue_id = ?');
    // Posts between two tries have no row in the list: a slow video, a limit, or a platform that was down.
    const waiting = db.prepare(`SELECT a.post_id, p.platform, p.account, p.workspace_id, a.stage, a.code, a.reason, a.help, a.tries, a.next_try_at
      FROM auto_publish_runs a JOIN posts p ON p.id = a.post_id WHERE ${where} AND p.status = 'ready' AND a.stage IN ('waiting','retry') ORDER BY a.updated_at DESC LIMIT 200`).all(...args);
    const rows = db.prepare(
      `SELECT q.*, (q.state = 'failed' OR q.created_at <= datetime('now', '-${STUCK_QUEUED_MINUTES} minutes')) AS hold_settled,
         p.platform, p.account, p.workspace_id, p.status AS post_status, p.date, p.time, p.timezone,
         p.post_type, p.media, p.text AS text, p.variants AS variants FROM publish_queue q JOIN posts p ON p.id = q.post_id
       WHERE ${where} ORDER BY q.id DESC LIMIT ? OFFSET ?`
    ).all(...args, limit, offset)
      .map((r) => {
        const busy = r.state === 'queued' && working.get(r.id);
        const verification_required = !busy && ['queued','failed'].includes(r.state) && needsDeliveryVerification(r.detail);
        const canManageQueue = !r.workspace_id || ['owner','admin'].includes(memberRole(db, r.workspace_id, req.userId));
        const can_resolve_hold = verification_required && Boolean(r.hold_settled) && canManageQueue && holdCounts.get(r.post_id)===1;
        // Only the exact review may advertise confirmation. Never expose the archived fingerprint.
        const can_confirm_published = Boolean(postId && can_resolve_hold && r.post_status === 'ready'
          && !deliveryInProgress(db, postId)
          && deliveryReceiptMatches(db, db.prepare('SELECT * FROM posts WHERE id = ?').get(postId), r.id) === 'matched');
        const operator_retry_required = r.state==='failed' && needsOperatorRetry(r.detail);
        let can_retry = false;
        if (r.state === 'failed' && r.post_status === 'ready' && !held.has(r.post_id) && !operatorRetryAuthorized(r.detail)
            && !deliveryIssue({ ...r, id: r.post_id })
            && canManageQueue) {
          const attempt = retryAttempts(db, { ...r, id:r.post_id });
          can_retry = attempt.latest?.id === r.id && !attempt.queued && !attempt.alreadyPublished;
        }
        const eff = effectiveText(r);
        const detail = busy ? busy.reason : queueDetailInEnglish(r.detail), result = readResult.get(r.id);
        const words = busy ? { code: busy.code, reason: busy.reason, help: busy.help } : autoPublish.rowWords({ ...r, held: verification_required }, result, detail);
        const { variants, date, time, timezone, post_type, media, hold_settled, ...rest } = r;
        return { ...rest, detail, ...words, ...autoPublish.publicResult(r, result), verification_required, can_resolve_hold, ...(postId ? { can_confirm_published } : {}), can_retry, operator_retry_required, text: sliceGraphemes(eff, 280), text_length: graphemeCount(eff) };
      });
    res.json({ queue: rows, total, limit, offset, delivery_holds, channel_holds, waiting, hold_resolution_schema:1 });
  });

  // Cycle 4 (179): fail hui post ko dobara line mein lagana. Failed record
  // hat-tay hain, post ready rehti hai, scheduler aglay round mein uthayega.
  app.post('/api/queue/:postId/retry', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    if (unknownBody(req.body, [])) return res.status(400).json({ error: 'Unknown field' }); // Cycle 25 (662)
    const retryId = strictId(req.params.postId);
    const post = retryId ? db.prepare('SELECT * FROM posts WHERE id = ?').get(retryId) : null;
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.workspace_id) {
      const role = memberRole(db, post.workspace_id, req.userId);
      if (!['admin', 'owner'].includes(role)) {
        return res.status(403).json({ error: 'Only an admin or owner can republish' });
      }
    } else if (post.user_id !== req.userId) {
      return res.status(404).json({ error: 'Post not found' });
    }
    if (post.status !== 'ready') return res.status(400).json({ error: 'Only Ready posts can be queued for another publishing attempt.' });
    const mediaIssue = deliveryIssue(post);
    if (mediaIssue) return res.status(400).json({ error: mediaIssue });
    let queued, latest, alreadyPublished, info;
    db.exec('BEGIN IMMEDIATE');
    try {
      const freshPost = db.prepare('SELECT * FROM posts WHERE id = ?').get(post.id);
      if (!freshPost || freshPost.status !== 'ready') {
        rollbackIfActive(db);
        return res.status(400).json({ error: 'Only Ready posts can be queued for another publishing attempt.' });
      }
      if (freshPost.workspace_id ? !['admin','owner'].includes(memberRole(db,freshPost.workspace_id,req.userId)) : freshPost.user_id!==req.userId) {
        rollbackIfActive(db);
        return res.status(freshPost.workspace_id ? 403 : 404).json({error:'You cannot retry this post.'});
      }
      const freshMediaIssue = deliveryIssue(freshPost);
      if (freshMediaIssue) {
        rollbackIfActive(db);
        return res.status(400).json({error:freshMediaIssue});
      }
      if (pendingDelivery(db, post.id)) {
        rollbackIfActive(db);
        return res.status(409).json({ error: 'Delivery is unconfirmed. Check BulkPublish and the social account before creating a new submission.' });
      }
      const hold = publishingHoldLookup(db)(freshPost);
      if (hold) {
        rollbackIfActive(db);
        return res.status(409).json({ code: 'CHANNEL_HOLD', error: hold === 'paused'
          ? 'Publishing is paused for this channel.' : 'Choose a future time for this post in Edit.' });
      }
      ({ queued, latest, alreadyPublished } = retryAttempts(db, freshPost));
      info = { changes: 0 };
      if (!queued && !alreadyPublished && latest?.state === 'failed') {
        const released = db.prepare(`UPDATE publish_queue SET detail = ? || detail WHERE post_id=? AND state='failed'
          AND ${OPERATOR_RETRY_REQUIRED_SQL}`).run(OPERATOR_RETRY_AUTHORIZED_PREFIX, freshPost.id);
        const cleared = db.prepare("DELETE FROM publish_queue WHERE post_id=? AND state='failed' AND COALESCE(detail,'') NOT LIKE ? AND COALESCE(detail,'') NOT LIKE ?")
          .run(freshPost.id, VERIFY_DELIVERY_PREFIX + '%', OPERATOR_RETRY_AUTHORIZED_PREFIX + '%');
        info.changes = Number(released.changes) + Number(cleared.changes);
      }
      db.exec('COMMIT');
    } catch (e) { rollbackIfActive(db); throw e; }
    const cp = latest?.state === 'copy_paste';
    const staleDays = post.date
      ? Math.floor((new Date(karachiNowString().slice(0, 10) + 'T00:00:00Z')
        - new Date(postDueKarachi(post).slice(0, 10) + 'T00:00:00Z')) / 86400000) : 0;
    res.json({ ok: true, cleared: Number(info.changes),
      // Cycle 29 (748): fail entry saaf honay se publish/queued
      // wali asal haalat nahi badalti, note wahi pehle kehta hai.
      note: alreadyPublished ? 'This post was already published. To send it again, edit the post and mark it ready for a new date/time'
        : queued ? 'This post is already in the publish queue, the scheduler is picking it up'
        : cp && staleDays > 7 ? 'This post is long overdue and will not publish on its own. Move the date forward and mark it ready again, then it will go out'
        : Number(info.changes) ? 'The post has been put back in the publish queue'
        : cp ? 'This post is in copy-paste mode. Once the account is connected or the issue is resolved it will enter the publish queue on its own, no edit is needed'
        : 'This post had no failed entry, the scheduler will pick it up when its time comes' });
  });

  // RC-6: Explicit operator resolution for delivery-verification-required holds.
  // Never guesses delivery outcome: operator confirms whether the post went live
  // on the destination platform (confirmed_published) or did not (confirmed_not_published).
  app.post('/api/queue/:postId/resolve-hold', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unsupported query parameter.' });
    if (unknownBody(req.body, ['resolution', 'note', 'provider_post_url', 'expected_hold_id'])) {
      return res.status(400).json({ error: 'Unsupported field in hold resolution request.' });
    }
    const resolution = req.body?.resolution;
    if (resolution !== 'confirmed_published' && resolution !== 'confirmed_not_published') {
      return res.status(400).json({ error: 'Choose confirmed_published or confirmed_not_published.' });
    }
    const expectsHold = Object.hasOwn(req.body || {},'expected_hold_id');
    const expectedHoldId = expectsHold ? strictId(req.body.expected_hold_id) : null;
    if (expectsHold && !expectedHoldId) return res.status(400).json({code:'INVALID_HOLD_ID',error:'Choose a valid delivery attempt.'});
    let note = '';
    if (req.body.note !== undefined) {
      if (typeof req.body.note !== 'string') return res.status(400).json({ error: 'Note must be a string.' });
      note = req.body.note.replace(/\r?\n+/g, ' ').trim();
      if (note && (graphemeCount(note) > 500 || badChars(note))) {
        return res.status(400).json({ error: 'Use a clean note of 500 characters or fewer.' });
      }
    }
    let providerPostUrl = '';
    if (req.body.provider_post_url !== undefined && req.body.provider_post_url !== '') {
      if (resolution !== 'confirmed_published') {
        return res.status(400).json({ error: 'provider_post_url is only valid when resolution is confirmed_published.' });
      }
      if (typeof req.body.provider_post_url !== 'string' || req.body.provider_post_url.length > 1000 || badChars(req.body.provider_post_url)) {
        return res.status(400).json({ error: 'Enter a valid https:// post URL.' });
      }
      const trimmedUrl = req.body.provider_post_url.trim();
      try {
        const parsedUrl = new URL(trimmedUrl);
        if (parsedUrl.protocol !== 'https:' || parsedUrl.username || parsedUrl.password || !parsedUrl.hostname) {
          return res.status(400).json({ error: 'Enter a valid https:// post URL.' });
        }
        providerPostUrl = parsedUrl.toString();
      } catch {
        return res.status(400).json({ error: 'Enter a valid https:// post URL.' });
      }
    }
    const postId = strictId(req.params.postId);
    const post = postId ? db.prepare('SELECT * FROM posts WHERE id = ?').get(postId) : null;
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    if (post.workspace_id) {
      const role = memberRole(db, post.workspace_id, req.userId);
      if (!['admin', 'owner'].includes(role)) {
        return res.status(403).json({ error: 'Only a workspace owner or admin can resolve a delivery verification hold.' });
      }
    } else if (post.user_id !== req.userId) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    let resolvedHolds = 0, confirmed = null;
    let finalPostStatus = post.status;
    let canRetry = false;
    let detail = '';
    db.exec('BEGIN IMMEDIATE');
    try {
      const freshPost = db.prepare('SELECT * FROM posts WHERE id = ?').get(post.id);
      if (!freshPost) {
        rollbackIfActive(db);
        return res.status(404).json({ error: 'Post not found.' });
      }
      if (freshPost.workspace_id) {
        const freshRole = memberRole(db, freshPost.workspace_id, req.userId);
        if (!['admin', 'owner'].includes(freshRole)) {
          rollbackIfActive(db);
          return res.status(403).json({ error: 'Only a workspace owner or admin can resolve a delivery verification hold.' });
        }
      } else if (freshPost.user_id !== req.userId) {
        rollbackIfActive(db);
        return res.status(404).json({ error: 'Post not found.' });
      }
      const holds = db.prepare(
        `SELECT id, state, detail, created_at FROM publish_queue
         WHERE post_id = ? AND state IN ('queued', 'failed') AND detail LIKE ?
         ORDER BY id DESC`
      ).all(freshPost.id, VERIFY_DELIVERY_PREFIX + '%');
      if (expectsHold && (holds.length!==1 || holds[0].id!==expectedHoldId)) {
        rollbackIfActive(db);
        return res.status(409).json({ code:'DELIVERY_HOLD_CHANGED',
          error:'This exact delivery attempt is no longer the only active hold. Refresh Queue before recording a result.' });
      }
      if (!holds.length) {
        rollbackIfActive(db);
        return res.status(409).json({
          code: 'NO_DELIVERY_HOLD',
          error: 'This post does not have an active delivery verification hold.',
        });
      }
      if (deliveryInProgress(db, freshPost.id)) {
        rollbackIfActive(db);
        return res.status(409).json({
          code: 'DELIVERY_IN_PROGRESS',
          error: 'A publishing attempt is still in progress. Wait for it to finish before resolving the hold.',
        });
      }
      resolvedHolds = holds.length;
      if (resolution === 'confirmed_published') {
        if (holds.length !== 1) {
          rollbackIfActive(db);
          return res.status(409).json({ code:'DELIVERY_HOLD_CHANGED',
            error:'More than one attempt needs review. No post status changed. Do not retry while delivery is unconfirmed.' });
        }
        const receiptState = deliveryReceiptMatches(db, freshPost, holds[0].id);
        if (receiptState === 'missing') {
          rollbackIfActive(db);
          return res.status(409).json({ code:'DELIVERY_RECEIPT_UNAVAILABLE',
            error:'This attempt has no saved revision receipt, so this post cannot be marked Posted here. The hold was kept, and no new delivery was requested.' });
        }
        if (receiptState !== 'matched') {
          rollbackIfActive(db);
          return res.status(409).json({ code:'DELIVERY_REVISION_CHANGED',
            error:'This saved post is not the revision handed to the provider. Its status and the hold were kept. No new delivery was requested.' });
        }
        detail = 'Operator confirmed published'
          + (providerPostUrl ? ` (${providerPostUrl})` : '')
          + (note ? ` — ${note}` : '');
        const moved = db.prepare(
          `UPDATE posts SET status = 'posted', updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now')
           WHERE id = ? AND status = 'ready'`
        ).run(freshPost.id);
        db.prepare(
          `UPDATE publish_queue
           SET state = 'published', detail = ?, processed_at = strftime('%Y-%m-%d %H:%M:%f', 'now')
           WHERE id = ?`
        ).run(detail, holds[0].id);
        if (moved.changes) {
          finalPostStatus = 'posted';
          confirmed = { post: freshPost, queueId: holds[0].id };
          if (!freshPost.workspace_id) bumpSync(freshPost.user_id);
        } else {
          finalPostStatus = freshPost.status;
        }
        if (freshPost.workspace_id) {
          audit(db, freshPost.workspace_id, req.userId, 'queue.hold_resolved_published', `post ${freshPost.id}`, sliceGraphemes(detail, 240));
        }
      } else {
        detail = 'Operator confirmed not published' + (note ? ` — ${note}.` : '.')
          + ' The worker will wait for an explicit retry.';
        db.prepare(
          `UPDATE publish_queue
           SET state = 'failed', detail = ?, processed_at = strftime('%Y-%m-%d %H:%M:%f', 'now')
           WHERE post_id = ? AND state IN ('queued', 'failed') AND detail LIKE ?`
        ).run(OPERATOR_RETRY_REQUIRED_PREFIX + ' ' + detail, freshPost.id, VERIFY_DELIVERY_PREFIX + '%');
        finalPostStatus = freshPost.status;
        if (freshPost.workspace_id) {
          audit(db, freshPost.workspace_id, req.userId, 'queue.hold_resolved_not_published', `post ${freshPost.id}`, sliceGraphemes(detail, 240));
        }
        if (finalPostStatus === 'ready' && !deliveryIssue(freshPost) && !publishingHoldLookup(db)(freshPost)) {
          const attempt = retryAttempts(db, freshPost);
          canRetry = !attempt.queued && !attempt.alreadyPublished && attempt.latest?.state === 'failed';
        }
      }
      db.exec('COMMIT');
    } catch (e) { rollbackIfActive(db); throw e; }
    // The same steps as after a delivery that the platform confirmed itself. Each one catches its own errors.
    if (confirmed) startFollowUps(db, confirmed.post, confirmed.queueId, { provider_post_url: providerPostUrl || null });
    return res.json({
      ok: true,
      post_id: post.id,
      resolution,
      resolved_holds: resolvedHolds,
      post_status: finalPostStatus,
      detail,
      can_retry: canRetry,
    });
  });

  app.get('/api/outreach/opt-outs', requireAuth, (req,res)=>{
    if (unknownQuery(req,[])) return res.status(400).json({error:'Unsupported opt-out filter.'});
    const opt_outs=db.prepare('SELECT brand,created_at FROM outreach_opt_outs WHERE user_id=? ORDER BY brand_key')
      .all(req.userId);
    res.json({opt_outs});
  });
  app.post('/api/outreach/opt-outs', requireAuth, (req,res)=>{
    if (unknownQuery(req,[])||unknownBody(req.body,['brand','blocked'])||typeof req.body?.brand!=='string'
        ||typeof req.body?.blocked!=='boolean')
      return res.status(400).json({error:'Enter a brand and choose whether to stop contact.'});
    const brand=req.body.brand.trim().replace(/\s+/g,' '),key=outreachBrandKey(brand);
    if(!key||graphemeCount(brand)>120||badChars(brand)||/[/:]/.test(brand))
      return res.status(400).json({error:'Enter a brand name or handle, not a link.'});
    db.exec('BEGIN IMMEDIATE');
    try {
      if(req.body.blocked){
        const existing=outreachBlocked(db,req.userId,brand);
        if(!existing&&db.prepare('SELECT COUNT(*) n FROM outreach_opt_outs WHERE user_id=?').get(req.userId).n>=5000) {
          rollbackIfActive(db);
          return res.status(409).json({error:'The server do-not-contact list is full.'});
        }
        db.prepare('INSERT OR IGNORE INTO outreach_opt_outs (user_id,brand_key,brand) VALUES (?,?,?)')
          .run(req.userId,key,brand);
        const today=karachiNowString().slice(0,10);
        const tracked=db.prepare("SELECT id,brand,status_dates FROM outreach WHERE user_id=? AND status IN ('sent','followup','followup2')").all(req.userId);
        let closedAny = false;
        for(const row of tracked){
          if(outreachBrandKey(row.brand)!==key)continue;
          let dates={};
          try{const value=JSON.parse(row.status_dates||'{}');if(isPlainObject(value))dates=value;}catch{}
          dates.closed=today;
          db.prepare("UPDATE outreach SET status='closed',status_date=?,status_dates=? WHERE id=?")
            .run(today,JSON.stringify(dates),row.id);
          closedAny = true;
        }
        if (closedAny) bumpSyncVersion(req.userId);
      } else db.prepare('DELETE FROM outreach_opt_outs WHERE user_id=? AND brand_key=?').run(req.userId,key);
      db.exec('COMMIT');
    } catch (err) {
      rollbackIfActive(db);
      throw err;
    }
    res.json({ok:true,brand,blocked:req.body.blocked});
  });

  // ---- Sync: frontend ka poora local data aik saath save/load ----
  const syncVersion = (userId) => {
    const r = db.prepare('SELECT sync_version FROM users WHERE id = ?').get(userId);
    return r ? r.sync_version : 0;
  };
  const bumpSyncVersion = (userId) => {
    db.prepare('UPDATE users SET sync_version = sync_version + 1 WHERE id = ?').run(userId);
    return syncVersion(userId);
  };
  app.get('/api/sync', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 25 (661)
    const parseDates = (row) => {
      try { return { ...row, status_dates: JSON.parse(row.status_dates || '{}') }; }
      catch { return { ...row, status_dates: {} }; }
    };
    // Cycle 26 (686): saari rows pehle memory mein, phir aik bara
    // JSON nahi banta. Jawab hisa hisa karke stream hota hai,
    // shakl bilkul wahi hai jo tool parhta hai.
    // Cycle 9 (250): sync sirf personal hai, team post yahan aye to
    // pull par duplicate ban jati thi (team wali alag se mehfooz hai)
    const parts = [
      ['posts', 'SELECT * FROM posts WHERE user_id = ? AND workspace_id IS NULL ORDER BY sort_order, id', withoutTeamVideo],
      ['accounts', 'SELECT * FROM accounts WHERE user_id = ? ORDER BY id', null],
      ['outreach', 'SELECT * FROM outreach WHERE user_id = ? ORDER BY id', parseDates],
      ['stats', 'SELECT * FROM stats WHERE user_id = ? ORDER BY id', null],
      ['library', 'SELECT * FROM library_items WHERE user_id = ? ORDER BY sort, id', null],
      ['bio', 'SELECT * FROM bio_links WHERE user_id = ? ORDER BY sort, id', null],
      ['inbox', 'SELECT * FROM inbox_messages WHERE user_id = ? ORDER BY id', null],
    ];
    res.set('Content-Type', 'application/json; charset=utf-8');
    db.exec('BEGIN');
    try {
      res.write('{');
      parts.forEach(([name, sql, mapFn], pi) => {
        res.write(`${pi ? ',' : ''}"${name}":[`);
        let first = true;
        for (const row of db.prepare(sql).iterate(req.userId)) {
          res.write((first ? '' : ',') + JSON.stringify(mapFn ? mapFn(row) : row));
          first = false;
        }
        res.write(']');
      });
      const ver = syncVersion(req.userId);
      db.exec('COMMIT');
      res.end(`,"sync_version":${ver},"post_title_schema":${PERSONAL_POST_TITLE_SCHEMA},"post_repeat_schema":${PERSONAL_REPEAT_SCHEMA},"post_comment_dm_schema":${POST_COMMENT_DM_SCHEMA},"post_media_files_schema":${POST_MEDIA_FILES_SCHEMA}}`);
    } catch (e) {
      rollbackIfActive(db);
      throw e;
    }
  });

  const SYNC_KEYS = [
    ['posts', 'posts'], ['accounts', 'accounts'], ['outreach', 'outreach'],
    ['stats', 'analytics'], ['library', 'library'], ['bio', 'bio-links'],
    ['inbox', 'inbox'],
  ];

  app.post('/api/sync', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    const body = req.body;
    if (!isPlainObject(body)) return res.status(400).json({ error: 'Sync data must be an object' });

    // Pehle poori validation, phir delete/insert. Non-array value ya invalid item
    // par kuch bhi wipe/save nahi hota, aur har masla errors mein report hota hai.
    const errors = [];
    const blockedBrands=new Set(Array.isArray(body.outreach)?db.prepare('SELECT brand_key FROM outreach_opt_outs WHERE user_id=?')
      .all(req.userId).map(row=>row.brand_key):[]);
    // Cycle 6 (207): ghalat/anjaan key chup chaap ignore nahi hoti,
    // warna typo par data save hue baghair ok mil jata tha
    const knownKeys = new Set([...SYNC_KEYS.map(([k]) => k), 'base_version', 'post_title_schema', 'post_repeat_schema']);
    const titleAware = body.post_title_schema === PERSONAL_POST_TITLE_SCHEMA;
    const repeatAware = body.post_repeat_schema === PERSONAL_REPEAT_SCHEMA;
    if (body.post_repeat_schema !== undefined && (!repeatAware || !Array.isArray(body.posts)))
      return res.status(400).json({error:'Unsupported Personal repeat schema.'});
    if (Array.isArray(body.posts) && !repeatAware && (
        body.posts.some(row => isPlainObject(row) && row.recycle_until) ||
        db.prepare("SELECT 1 FROM posts WHERE user_id=? AND workspace_id IS NULL AND recycle_until<>'' LIMIT 1").get(req.userId)))
      return res.status(409).json({code:'repeat_schema_required',
        error:'Update the app and download the current Personal posts before replacing records with repeat limits.'});
    if (body.post_title_schema !== undefined && (!titleAware || !Array.isArray(body.posts)))
      return res.status(400).json({ error: 'Unsupported Personal posts schema.' });
    if (Array.isArray(body.posts) && !titleAware && (
        body.posts.some(row => isPlainObject(row) && Object.hasOwn(row, 'youtube_title')) ||
        db.prepare('SELECT 1 FROM posts WHERE user_id=? AND workspace_id IS NULL AND youtube_title IS NOT NULL LIMIT 1').get(req.userId)))
      return res.status(409).json({ code: 'post_title_schema_required',
        error: 'This workspace has separate YouTube titles. Update the app and download the current Personal posts before replacing them.' });
    // 100-user test: doosray device ne beech mein data badal diya ho to
    // puranay base par push chup chaap us ka data nahi urata, 409 ata hai
    // aur frontend pehle pull karne ko kehta hai.
    // Sach fix: server par data pehle se ho to base_version lazmi hai.
    // Baghair base ke push (khali array samait) purana data ura sakta
    // tha, is liye ab 409 ata hai aur kuch save/delete nahi hota.
    // Sirf bilkul khali server (koi record nahi, version 0) par pehli
    // push baghair base chalti hai — frontend pehli dafa yahi bhejta
    // hai, jawab ke sync_version se aglay hisay base ke saath jatay hain.
    if (body.base_version === undefined) {
      const current = syncVersion(req.userId);
      const hasRows = SYNC_KEYS.some(([key, resourceName]) => {
        const table = RESOURCES[resourceName].table;
        const where = resourceName === 'posts'
          ? 'user_id = ? AND workspace_id IS NULL' : 'user_id = ?';
        return db.prepare(`SELECT 1 FROM ${table} WHERE ${where} LIMIT 1`).get(req.userId);
      });
      if (current > 0 || hasRows) {
        return res.status(409).json({
          error: 'The server already has data, so push requires base_version. '
            + 'Pull from the server first to get the current sync_version, then push. '
            + 'Pushing without a base could overwrite data from another device, so nothing was saved.',
          code: 'base_version_required',
          sync_version: current,
        });
      }
    }
    if (body.base_version !== undefined) {
      if (!Number.isInteger(body.base_version) || body.base_version < 0) {
        return res.status(400).json({ error: 'base_version is not a valid number' });
      }
      const current = syncVersion(req.userId);
      if (body.base_version !== current) {
        return res.status(409).json({
          error: 'A newer server copy exists. Back up your local changes before reviewing and replacing them.',
          code: 'sync_conflict',
          sync_version: current,
        });
      }
    }
    for (const k of Object.keys(body)) {
      if (!knownKeys.has(k)) errors.push({ key: k, error: `${k} is not part of sync` });
    }
    const prepared = {}; // key -> validated data rows (sirf jo keys bheji gayin)
    // Cycle 27 (694): sync duplicate/natural milan bhi NFC par hai,
    // Ä ki do shaklain do record nahi banti.
    const syncNorm = (v) => String(v || '').replace(/^@+/, '').normalize('NFC').toLowerCase();
    const syncNameNorm = (v) => String(v || '').normalize('NFC').toLowerCase(); // Cycle 31 (782): library/bio naam mein @ asal harf hai
    for (const [key, resourceName] of SYNC_KEYS) {
      if (body[key] === undefined) continue; // absent key = purana data mehfooz
      if (!Array.isArray(body[key])) {
        errors.push({ key, error: `${key} must be an array, existing data is unchanged` });
        continue;
      }
      if (body[key].length > 5000) {
        errors.push({ key, error: `${key} has more than 5000 items` });
        continue;
      }
      const resource = RESOURCES[resourceName];
      const rows = [];
      const seenAccounts = new Set();
      const seenSyncIds = new Set(); // Cycle 13 (348)
      // Cycle 35 (866): duplicate jaanch har row par poori list
      // dobara nahi ghumti, 5,000 rows par sust ho jata tha
      const seenDup35 = new Set();
      const analyticsSeen35 = new Map();
      const bioNorm35 = (u) => { try { const x = new URL(u);
        return x.protocol + '//' + x.host + x.pathname.replace(/\/$/, '') + x.search + x.hash;
      } catch { return String(u || ''); } };
      body[key].forEach((rawItem, index) => {
        let item = rawItem;
        if (isPlainObject(item)) {
          item = { ...item };
          if (resourceName === 'posts' && item.team_video_asset_id !== undefined) {
            if (item.team_video_asset_id !== null) {
              errors.push({ key, index, error: 'Private Team Studio videos are not on the Personal sync route.' });
              return;
            }
            delete item.team_video_asset_id;
          }
          if (resourceName === 'posts' && item.sort_order === undefined
              && typeof item.order === 'number' && Number.isFinite(item.order)) {
            item.sort_order = Math.min(100000000, Math.max(0, Math.round(item.order))); // Cycle 36 (882): tool wali had yahan bhi hai, poora sync nahi girta
          }
          if (resourceName === 'outreach') {
            if (item.status_date === undefined && item.statusDate !== undefined) item.status_date = item.statusDate;
            if (item.status_dates === undefined && item.statusDates !== undefined) item.status_dates = item.statusDates;
          }
          if ((resourceName === 'bio-links' || resourceName === 'library')
              && item.sort === undefined) item.sort = index;
        }
        const { data, error } = validateBody(resourceName, resource, item, false, null,
          { strictUnknown: true, extraOk: ['id', 'server_id', 'order', 'statusDate', 'statusDates',
            'from', 'user_id', 'author_id', 'approved_by', 'workspace_name', 'created_at', 'updated_at', 'assignee', 'live_link'] });
        if (error) { errors.push({ key, index, error }); return; }
        // Issue 65: server wali id saath aye to wahi record update hoga
        // Cycle 10 (275): id:true ya '0x1' server record 1 par qabza
        // kar leta tha. Sirf asal integer ya digits wala id chalta hai,
        // aur local id sirf tab jab server_id na ho aur id chhota ho.
        const sid = isPlainObject(rawItem)
          ? strictId(rawItem.server_id !== undefined && rawItem.server_id !== null
              ? rawItem.server_id : rawItem.id) : null;
        // Cycle 13 (348): wahi server_id do dafa aye to doosri copy
        // duplicate record ban jati thi. Saaf error, kuch save nahi.
        if (sid && seenSyncIds.has(sid)) {
          errors.push({ key, index, error: 'The same server record appeared twice (duplicate server_id)' });
          return;
        }
        if (sid) { seenSyncIds.add(sid); data._sync_id = sid; }
        if (resourceName === 'accounts') {
          const dupKey = `${data.platform}\n${syncNorm(data.handle)}`; // Cycle 14 (377) + Cycle 27 (694)
          if (seenAccounts.has(dupKey)) {
            errors.push({ key, index, error: 'Duplicate account (same platform and handle)' });
            return;
          }
          seenAccounts.add(dupKey);
        }
        if (resourceName === 'posts') { delete data.workspace_id; delete data.assignee_member_id; } // sync is Personal only
        if (resourceName === 'analytics' && data.platform && data.date) {
          const aKey35 = `${data.platform}\n${syncNorm(data.account)}\n${data.date}`; // Cycle 35 (866)
          const prev35 = analyticsSeen35.get(aKey35);
          if (prev35) rows.splice(rows.indexOf(prev35), 1); // aakhri record jeet-ta hai, duplicate nahi
          analyticsSeen35.set(aKey35, data);
        }
        if (resourceName === 'outreach') {
          if(blockedBrands.has(outreachBrandKey(data.brand)) && !['closed','replied'].includes(data.status)){
            const today=karachiNowString().slice(0,10);
            let dates={};try{const parsed=JSON.parse(data.status_dates||'{}');if(isPlainObject(parsed))dates=parsed;}catch{}
            data.status='closed';data.status_date=today;data.status_dates=JSON.stringify({...dates,closed:today});
          }
          const dupKey35 = 'outreach\n' + syncNorm(data.brand); // Cycle 35 (866)
          if (seenDup35.has(dupKey35)) {
            errors.push({ key, index, error: 'Duplicate brand in outreach' });
            return;
          }
          seenDup35.add(dupKey35);
        }
        // Cycle 22 (584): library ka wahi set aur bio ka wahi link
        // sync mein do dafa aye to pull par tool aik ura deta tha
        // aur agla push server wala bhi ura deta tha
        if (resourceName === 'library') {
          const dupKey35 = 'library\n' + data.kind + '\n' + syncNameNorm(data.name); // Cycle 35 (866)
          if (seenDup35.has(dupKey35)) {
            errors.push({ key, index, error: 'Duplicate library item (same kind and name)' });
            return;
          }
          seenDup35.add(dupKey35);
        }
        // Cycle 27 (695): bio duplicate mein sirf host chhota hota
        // hai, path ke baray/chhotay harf alag link hain (tool jaisa).
        if (resourceName === 'bio-links') {
          const dupKey35 = 'bio\n' + bioNorm35(data.url); // Cycle 35 (866)
          if (seenDup35.has(dupKey35)) {
            errors.push({ key, index, error: 'Duplicate bio link' });
            return;
          }
          seenDup35.add(dupKey35);
        }
        rows.push(data);
      });
      prepared[key] = rows;
    }
    if (errors.length) {
      // Cycle 33 (830): 35,000 ghaltiyon wala jawab nahi jata,
      // pehli 100 aur kul ginati saaf ati hai
      return res.status(400).json({
        error: 'Some sync items are not valid, nothing was saved and existing data is unchanged',
        errors: errors.slice(0, 100),
        errors_total: errors.length,
        ...(errors.length > 100 ? { errors_truncated: true } : {}),
      });
    }

    const counts = {};
    db.exec('BEGIN IMMEDIATE');
    try {
      const lockedVersion = syncVersion(req.userId);
      if (body.base_version !== undefined && body.base_version !== lockedVersion) {
        rollbackIfActive(db);
        return res.status(409).json({
          error: 'A newer server copy exists. Back up your local changes before reviewing and replacing them.',
          code: 'sync_conflict',
          sync_version: lockedVersion,
        });
      }
      if (body.base_version === undefined && lockedVersion > 0) {
        rollbackIfActive(db);
        return res.status(409).json({
          error: 'The server already has data, so push requires base_version.',
          code: 'base_version_required',
          sync_version: lockedVersion,
        });
      }
      for (const [key, resourceName] of SYNC_KEYS) {
        const resource = RESOURCES[resourceName];
        if (prepared[key] === undefined) {
          // Cycle 12 (334): posts ki ginati mein team posts bhi aa
          // jati theen, report personal se zyada dikhati thi
          counts[key] = resourceName === 'posts'
            ? db.prepare('SELECT COUNT(*) c FROM posts WHERE user_id = ? AND workspace_id IS NULL').get(req.userId).c
            : db.prepare(`SELECT COUNT(*) c FROM ${resource.table} WHERE user_id = ?`).get(req.userId).c;
          continue;
        }
        // Issue 65: pehchan wala record update hota hai, delete+dobara nahi
        // banta. Is se post ki id, created_at/author aur publish queue ki
        // history mehfooz rehti hai. Jo record sync mein nahi aya, sirf
        // wahi delete hota hai. Team wali posts sync se nahi urti.
        const personalWhere = resourceName === 'posts'
          ? 'user_id = ? AND workspace_id IS NULL' : 'user_id = ?';
        const existingRows = db.prepare(
          `SELECT * FROM ${resource.table} WHERE ${personalWhere} ORDER BY id`).all(req.userId); // Cycle 22 (583)
        const byId = new Map(existingRows.map((r) => [r.id, r]));
        const claimed = new Set();
        // Cycle 20 (538): '@Pixel'/'pixel' ya naam ke baray chhotay
        // harf se wahi record nayi row nahi banta, id/history bachta hai
        const naturalKey = (d) => resourceName === 'posts' // Cycle 27 (694): NFC milan
          ? [d.platform, syncNorm(d.account), String(d.text || '').normalize('NFC'), d.date || '', d.youtube_title ?? ''].join('\n')
          : resourceName === 'outreach' ? syncNorm(d.brand) // Cycle 15 (401)
          : resourceName === 'accounts' ? `${d.platform}\n${syncNorm(d.handle)}` // Cycle 16 (443)
          : resourceName === 'analytics' ? `${d.platform || ''}\n${syncNorm(d.account)}\n${d.date || ''}`
          : resourceName === 'inbox' ? `${d.platform || ''}\n${syncNorm(d.account)}\n${d.message_type || 'unknown'}\n${syncNorm(String(d.sender || '').trim())}\n${String(d.message || '').normalize('NFC')}` /* Cycle 21 (556) */
          : resourceName === 'bio-links' ? `${syncNameNorm(d.name)}\n${d.url}`
          : resourceName === 'library' ? `${d.kind}\n${syncNameNorm(d.name)}` : null; // Cycle 20 (538) + Cycle 31 (782)
        // Cycle 14 (396): aik jaisi do posts/library items par doosri
        // copy purani doosri row se milti hai, pehli se takra kar
        // nayi nahi banti aur purani delete nahi hoti (id/history bachta hai)
        const byNatural = new Map();
        for (const r of existingRows) {
          const k = naturalKey(r);
          if (k) { if (!byNatural.has(k)) byNatural.set(k, []); byNatural.get(k).push(r); }
        }
        for (const raw of prepared[key]) {
          const { _sync_id, ...data } = raw;
          let match = (_sync_id && byId.get(_sync_id) && !claimed.has(_sync_id))
            ? byId.get(_sync_id) : null;
          if (!match) {
            const k = naturalKey(data);
            const cands = k ? (byNatural.get(k) || []).filter((r) => !claimed.has(r.id)) : [];
            // Cycle 22 (583): aik jaisi natural pehchan wali do rows
            // mein pehle bilkul wahi shakl wali row milti hai, warna
            // comment/note wali tafseel id se id par badal jati thi
            const exact = cands.find((r) => Object.keys(data).every((f) =>
              String(r[f] ?? '') === String(data[f] ?? '')));
            // Cycle 36 (892): bilkul wahi shakl na mile to sab se
            // qareebi row milti hai (time/status/comment jaisi
            // tafseel), pehli row se id/history/share pehchan
            // chup chaap nahi badalti
            let closest = null, closestScore = -1;
            if (!exact) {
              for (const r of cands) {
                const score = Object.keys(data).filter((f) =>
                  String(r[f] ?? '') === String(data[f] ?? '')).length;
                if (score > closestScore) { closestScore = score; closest = r; }
              }
            }
            match = exact || closest || null;
          }
          if (match) {
            if (resourceName === 'posts' && data.status === 'posted' && match.status !== 'posted'
                && pendingDelivery(db, match.id)) {
              throw Object.assign(new Error('Delivery is unconfirmed. Verify the original attempt before recording publication.'), { deliveryConflict: true });
            }
            if (resourceName === 'posts' && match.recycle_until && !Object.hasOwn(data, 'recycle_until'))
              throw Object.assign(new Error('Include the repeat end date, or an explicit blank.'), {repeatConflict:true});
            if (resourceName === 'posts' && (match.youtube_title || data.youtube_title)) {
              const issue = !Object.hasOwn(data, 'youtube_title') ? 'Include the exact title or an explicit null.'
                : youtubeTitleMutationIssue(match, data);
              if (issue) throw Object.assign(new Error(issue), { titleConflict: true });
            }
            if (resourceName === 'posts' && data.status === 'posted' && match.status !== 'posted'
                && pendingDelivery(db, match.id)) {
              throw Object.assign(new Error('Delivery is unconfirmed. Verify the original attempt before recording publication.'),
                { deliveryConflict: true });
            }
            claimed.add(match.id);
            if (resourceName === 'posts') data.comment_dm = data.comment_dm === undefined
              ? switchedOffCommentDm(match.comment_dm) : stampCommentDm(data.comment_dm, match.comment_dm, req.userId);
            // Cycle 19 (508): sync poora record hai. Field na aye to
            // purani value nahi rehti, khali/default lagta hai, warna
            // delete kiya comment/note server par zinda rehta tha.
            // Nullable analytics metrics (reach, engagement, posts_count) stay NULL when unrecorded.
            for (const [field, rule] of Object.entries(resource.fields)) {
              if (data[field] !== undefined) continue;
              if (resourceName === 'posts' && ['workspace_id','assignee_member_id','youtube_title','team_video_asset_id','platform_meta','creation_method','thread_items','alt_texts','post_group_id','comment_dm','media_files','live_url','release_id',
                'signature_id','customer_id','automation_id','repeat_every_days','thread_delay_minutes'].includes(field)) continue; // the browser never sends these five
              data[field] = resourceName === 'analytics' && ['reach', 'engagement', 'posts_count'].includes(field) ? null
                : field === 'history' ? '[]'
                : field === 'variants' || field === 'status_dates' ? '{}'
                : (resourceName === 'analytics' && ['reach', 'engagement', 'posts_count'].includes(field)) ? null
                : rule[0] === 'int' || rule[0] === 'enumNum' || rule[0] === 'bool' ? 0
                : field === 'status' ? (resourceName === 'posts' ? 'draft'
                    : resourceName === 'outreach' ? 'sent' : 'new')
                : field === 'message_type' ? 'unknown'
                : field === 'kind' ? 'hashtag'
                : field === 'source' ? 'manual'
                : field === 'post_type' ? 'post'
                : field === 'timezone' ? 'Asia/Karachi' : '';
            }
            // undefined means "leave as it is". Node 22 and 24 refuse to store it, Node 26 would store NULL over the kept text.
            const cols = Object.keys(data).filter((c) => data[c] !== undefined);
            if (cols.length) {
              db.prepare(`UPDATE ${resource.table} SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
                .run(...cols.map((c) => data[c]), match.id);
            }
            if (resourceName === 'posts') {
              if (data.release_id !== undefined && data.release_id !== (match.release_id || null)) {
                recordPostRelease(db, match.id, { platform: data.platform, account: data.account, providerPostId: data.release_id, userId: req.userId });
              } else if (postRuleChanged(db, match, data)) {
                syncPostRule(db, match.id);
              }
            }
          } else {
            if (data.comment_dm) data.comment_dm = stampCommentDm(data.comment_dm, null, req.userId);
            const added = insertRow(resource, req.userId, data);
            if (resourceName === 'posts' && data.release_id) {
              recordPostRelease(db, added.id, { platform: added.platform, account: added.account, providerPostId: data.release_id, userId: req.userId });
            }
          }
        }
        // Sirf wo puranay record delete hotay hain jo sync mein aye hi nahi
        for (const r of existingRows) {
          if (!claimed.has(r.id)) {
            if (resourceName === 'posts' && pendingDelivery(db, r.id)) {
              throw Object.assign(new Error('Delivery is unconfirmed. Verify the original attempt before removing this post.'), { deliveryConflict: true });
            }
            db.prepare(`DELETE FROM ${resource.table} WHERE id = ?`).run(r.id);
          }
        }
        counts[key] = prepared[key].length;
      }
      // Cycle 19 (508): version bhi usi transaction mein badhta hai,
      // warna commit ke baad girne par doosra device puranay base
      // par naya data ura sakta tha
      counts._sync_version = bumpSyncVersion(req.userId);
      db.exec('COMMIT');
    } catch (e) {
      rollbackIfActive(db);
      if (e.deliveryConflict) return res.status(409).json({ code: 'delivery_conflict', error: e.message });
      if (e.repeatConflict)
        return res.status(409).json({code:'repeat_conflict',error:e.message});
      if (e.titleConflict) return res.status(409).json({ code: 'title_conflict', error: e.message });
      if (String(e.message).includes('UNIQUE')) {
        return res.status(409).json({ error: 'Duplicate record, nothing was saved', errors: [{ error: e.message }] });
      }
      throw e;
    }
    const syncVersionOut = counts._sync_version; delete counts._sync_version;
    res.json({ ok: true, counts, errors: [], sync_version: syncVersionOut });
  });


  // ---- Client share link (142): sirf dekhne wala link, comment/approve ----
  // Token hash mein save hota hai, 14 din mein expire, kabhi bhi band ho
  // sakta hai. Public jawab mein sirf post ki asal cheezain hain, koi
  // token/account/team ki andar wali baat nahi.
  // Cycle 15 (409): client wohi shakl dekhta hai jo publish hogi.
  // Pehle asal caption dikhta tha aur variant chali jati thi.
  const sharePostView = (post) => ({
    platform: post.platform, account: post.account, text: effectiveText(post),
    comment: post.comment, media: post.media, date: post.date,
    time: post.time, status: post.status,
    post_type: post.post_type || 'post', timezone: post.timezone || 'Asia/Karachi',
  });
  // The manifest revision also changes when replacement original bytes have
  // identical names/sizes. Keep the ordered manifest and its revision private.
  const captionBinding = (p) => crypto.createHash('sha256').update(JSON.stringify([
    1, p.workspace_id || null, p.platform, p.account, effectiveText(p), p.comment,
    p.media, p.post_type || 'post', p.date, p.time, p.timezone || 'Asia/Karachi',
    p.review_carousel_revision || 0, p.review_carousel_items || '[]',
  ])).digest('hex');
  // Options, a title or more parts are also published. A post without them keeps the value it always had, so its links stay valid.
  const reviewBinding = (p) => {
    const parts = savedKey(p.thread_items), extra = [savedKey(p.platform_meta), parts, savedKey(p.alt_texts), parts ? p.thread_delay_minutes || 0 : 0];
    return extra.some(Boolean) ? crypto.createHash('sha256').update(captionBinding(p) + JSON.stringify(extra)).digest('hex') : captionBinding(p);
  };
  // Keep the queue version unchanged: updated_at already covers the options. Queue decisions also belong to
  // this saved Team review episode and the exact title it can publish.
  const queueReviewVersion = row => {
    const carousel = row.post_type === 'carousel' ? db.prepare(`
      SELECT revision AS review_carousel_revision, references_json AS review_carousel_items
      FROM post_carousel_references WHERE post_id = ?`).get(row.id) : null;
    return crypto.createHash('sha256').update(JSON.stringify([
      ...(reviewPolicy(db,row.workspace_id)
        ? ['required-approval-v1', Object.entries(row).filter(([key,value])=>key!=='required_review_version'&&!(['comment_dm','media_files','live_url'].includes(key)&&value===null)).sort(([a],[b])=>a.localeCompare(b))]
        : []),
      'team-review-v1', row.id, row.status, row.updated_at, row.history,
      row.youtube_title || '', captionBinding({ ...row, ...carousel }),
    ])).digest('hex');
  };
  const sameReviewScope = row => row.review_scope === reviewScopeFor({
    workspace_id: row.workspace_id, user_id: row.post_user_id
  });
  const reviewVersion = row => !sameReviewScope(row) ? 'changed' : !row.review_binding ? 'legacy'
    : row.review_binding === reviewBinding(row) ? 'current' : 'changed';
  const changedReviewLink = (res) => res.status(409).json({ code: 'review_changed',
    error: 'This post changed. Ask for a new client review link.' });
  const reviewCarousel = 'cr.revision AS review_carousel_revision, cr.references_json AS review_carousel_items';
  // Existing links only inherit a scope if the exact hashed snapshot proves it.
  // Legacy or changed records with no proven scope stay intact, not guessed.
  const unpinned = db.prepare(`SELECT s.id AS link_id, s.review_binding, p.*, ${reviewCarousel}
    FROM share_links s JOIN posts p ON p.id=s.post_id LEFT JOIN post_carousel_references cr ON cr.post_id=p.id
    WHERE s.review_scope IS NULL AND s.review_binding IS NOT NULL`);
  // Links from before the options counted: a post that was not saved since then is still the one the client saw.
  const upgradeReview = db.prepare('UPDATE share_links SET review_binding=? WHERE id=?');
  for (const row of db.prepare(`SELECT s.id AS link_id, s.review_binding, p.*, ${reviewCarousel}
    FROM share_links s JOIN posts p ON p.id=s.post_id LEFT JOIN post_carousel_references cr ON cr.post_id=p.id
    WHERE s.review_binding IS NOT NULL AND s.revoked=0 AND julianday(p.updated_at)<julianday(s.created_at)`).all()) {
    if (row.review_binding === captionBinding(row) && row.review_binding !== reviewBinding(row)) upgradeReview.run(reviewBinding(row), row.link_id);
  }
  const pinReview = db.prepare('UPDATE share_links SET review_scope=? WHERE id=? AND review_scope IS NULL');
  for (const row of unpinned.iterate()) {
    if (row.review_binding === reviewBinding(row)) pinReview.run(reviewScopeFor(row), row.link_id);
  }
  const findShare = (raw) => {
    raw = String(raw || '').trim(); // Cycle 36 (883): copy-paste spaces link nahi tor-tay
    if (!raw || raw.length > 200) return null;
    const row = db.prepare(
      `SELECT s.*, p.platform, p.account, p.text, p.comment, p.media, p.variants,
              p.post_type, p.timezone, p.media_files, p.platform_meta, p.thread_items, p.alt_texts, p.thread_delay_minutes,
              p.date, p.time, p.status, p.workspace_id, p.user_id AS post_user_id, ${reviewCarousel}
       FROM share_links s JOIN posts p ON p.id = s.post_id
       LEFT JOIN post_carousel_references cr ON cr.post_id = p.id
       WHERE s.token_hash = ? AND p.youtube_title IS NULL AND p.team_video_asset_id IS NULL`).get(tokenHash(raw));
    if (!row || !row.review_scope || row.revoked || row.expires_at <= nowIso()) return null;
    return row;
  };
  // What a client may see of the brand on a review link: a name, one colour and two small PNG logos.
  const shareBrand = (v) => {
    const text = (k, max, ok) => v[k] === undefined || v[k] === '' || (typeof v[k] === 'string' && v[k].length <= max && ok.test(v[k]));
    const logo = /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/;
    if (!isPlainObject(v) || unknownBody(v, ['name', 'color', 'light', 'dark']) || !text('name', 80, /^[^\p{Cc}]*$/u)
      || !text('color', 7, /^#[0-9a-f]{6}$/i) || !text('light', 40000, logo) || !text('dark', 40000, logo)) return null;
    return JSON.stringify({ name: v.name || '', color: v.color || '', light: v.light || '', dark: v.dark || '' });
  };
  app.post('/api/posts/:id/share', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    if (unknownBody(req.body, ['days', 'feedback_only', 'brand'])) return res.status(400).json({ error: 'Use days, feedback_only and brand for a review link.' });
    const brand = req.body?.brand === undefined ? null : shareBrand(req.body.brand);
    if (req.body?.brand !== undefined && !brand) return res.status(400).json({ error: 'brand can hold a name, a colour like #1f3a5f, and light and dark logos as small PNG pictures.' });
    if (req.body?.feedback_only !== undefined && typeof req.body.feedback_only !== 'boolean') return res.status(400).json({ error: 'feedback_only must be true or false.' }); // Cycle 25 (662)
    const sharePostId = strictId(req.params.id);
    const post = sharePostId ? db.prepare(`SELECT p.*, ${reviewCarousel}
      FROM posts p LEFT JOIN post_carousel_references cr ON cr.post_id = p.id WHERE p.id = ?`).get(sharePostId) : null;
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.workspace_id) {
      const role = memberRole(db, post.workspace_id, req.userId);
      const mine = post.author_id === req.userId || post.user_id === req.userId;
      if (!role || role === 'viewer' || (role === 'editor' && !mine)) {
        return res.status(403).json({ error: 'You do not have permission to create a share link for this post' });
      }
    } else if (post.user_id !== req.userId) {
      return res.status(404).json({ error: 'Post not found' });
    }
    if (post.team_video_asset_id) return res.status(409).json({ code: 'team_video_draft_only', error: TEAM_VIDEO_CONFLICT });
    if (post.youtube_title) return res.status(409).json({ code: 'title_review_unavailable',
      error: 'Client links cannot review a separate YouTube title yet. Copy the title and caption in Queue for manual publication.' });
    let daysRaw = (req.body || {}).days === undefined ? 14 : (req.body || {}).days;
    // Cycle 39 (944): "7 days", "2 weeks", "weekly" bhi wahi muddat hai
    if (typeof daysRaw === 'string') {
      const dk39 = daysRaw.trim().toLowerCase();
      const dm39 = /^(\d{1,3})(?:\s*(?:d|days?))?$/.exec(dk39);
      const wm39 = /^(\d{1,2})\s*weeks?$/.exec(dk39);
      if (dm39) daysRaw = Number(dm39[1]);
      else if (wm39) daysRaw = Number(wm39[1]) * 7;
      else if (dk39 === 'weekly' || dk39 === 'one week' || dk39 === 'a week') daysRaw = 7;
      else if (dk39 === 'monthly' || dk39 === 'one month') daysRaw = 30;
      // Cycle 40 (966): 1 month, 24 hours, tomorrow bhi wahi muddat hai
      else if (/^(\d{1,2})\s*months?$/.test(dk39)) daysRaw = Number(dk39.match(/^(\d{1,2})/)[1]) * 30;
      else if (/^(24|48|72)\s*hours?$/.test(dk39)) daysRaw = Number(dk39.match(/^(\d+)/)[1]) / 24;
      else if (['a month', 'fortnight', 'a fortnight'].includes(dk39)) daysRaw = dk39.includes('fortnight') ? 14 : 30;
      else if (['tomorrow', 'a day', 'one day', '1 day'].includes(dk39)) daysRaw = 1;
    }
    if (typeof daysRaw !== 'number' || !Number.isInteger(daysRaw) || daysRaw < 1 || daysRaw > 90) {
      return res.status(400).json({ error: 'days must be a whole number from 1 to 90' });
    }
    const days = daysRaw;
    // Cycle 11 (316): aik post par be-had share link nahi bantay
    const activeLinks = db.prepare(
      'SELECT COUNT(*) c FROM share_links WHERE post_id = ? AND review_scope = ? AND revoked = 0 AND expires_at > ?')
      .get(post.id, reviewScopeFor(post), nowIso()).c;
    if (activeLinks >= 20) return res.status(429).json({ error: 'This post already has 20 active share links, close an old one before creating a new one' });
    const raw = crypto.randomBytes(32).toString('base64url');
    const expiresAt = expiryIso(days * 24 * 60);
    const feedbackOnly = req.body?.feedback_only === true;
    const binding = feedbackOnly ? reviewBinding(post) : null;
    const info = db.prepare(
      'INSERT INTO share_links (post_id, user_id, token_hash, expires_at, feedback_only, review_binding, review_scope, brand, shown_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(post.id, req.userId, tokenHash(raw), expiresAt, feedbackOnly ? 1 : 0, binding, reviewScopeFor(post), brand, shareSets.versionOf(post));
    if (post.workspace_id) {
      audit(db, post.workspace_id, req.userId, 'post.shared', `post ${post.id}`);
    }
    res.set('Cache-Control', 'no-store').status(201).json({ id: Number(info.lastInsertRowid), token: raw,
      expires_at: expiresAt, feedback_only: feedbackOnly, review_version: binding ? 'current' : 'legacy',
      note: 'Anyone with the link can review this post until the link expires or is revoked. The link is shown only once.' });
  });
  app.delete('/api/share/:id', requireAuth, (req, res) => {
    if (unknownQuery(req, []) || unknownBody(req.body, [])) return res.status(400).json({ error: 'Query/body contains an unknown field' }); // Cycle 27 (698)
    const shareId = strictId(req.params.id);
    if (!shareId) return res.status(404).json({ error: 'Share link not found' });
    // Cycle 11 (296): link banane wala ya team ka admin/owner band kar
    // sakta hai. Editor chala jaye to us ka link atka nahi rehta.
    const stopped = db.prepare(`UPDATE share_links AS s SET revoked=1
      WHERE s.id=? AND s.revoked=0 AND (${reviewAccessWhere})`).run(shareId, ...reviewAccessArgs(req.userId));
    if (!stopped.changes) return res.status(404).json({ error: 'Share link not found.' });
    res.json({ ok: true, revoked: true });
  });
  const shareMayChangePost = (row) => !row.feedback_only && !reviewPolicy(db,row.workspace_id) && !hasCarouselReferences(db, row.post_id) && (!row.workspace_id ||
    ['admin', 'owner'].includes(memberRole(db, row.workspace_id, row.user_id)));
  app.get('/api/share/:token', (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 27 (698)
    const row = findShare(req.params.token);
    if (!row) return res.status(404).json({ error: 'This link no longer works, request a new link' });
    const version = reviewVersion(row);
    if (version === 'changed') return changedReviewLink(res);
    const comments = db.prepare(
      `SELECT name, body, decision, created_at FROM share_comments
       WHERE share_id = ? ORDER BY id`).all(row.id);
    const shown = shareSets.versionOf(row);
    if (row.shown_version !== shown) db.prepare('UPDATE share_links SET shown_version = ? WHERE id = ?').run(shown, row.id);
    res.json({ post: sharePostView(row), files: shareSets.pictures({ ...row, user_id: row.post_user_id }), version: shown,
      expires_at: row.expires_at, comments, review_version: version,
      ...(row.workspace_id && row.post_type === 'carousel' ? { carousel_slides_private: true } : {}),
      may_change_status: shareMayChangePost(row), ...(row.brand ? { brand: JSON.parse(row.brand) } : {}),
      approval_due_now: Boolean(row.date && postDueKarachi(row) <= karachiNowString()) });
  });
  app.post('/api/share/:token/comment', (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 28 (712)
    if (unknownBody(req.body, ['name', 'body', 'decision', 'version']) || (req.body?.version !== undefined && typeof req.body.version !== 'string')) return res.status(400).json({ error: 'Unknown field' }); // Cycle 25 (662)
    let row = findShare(req.params.token);
    if (!row) return res.status(404).json({ error: 'This link no longer works, request a new link' });
    if (reviewVersion(row) === 'changed') return changedReviewLink(res);
    // Cycle 8 (247): ghalat type/decision chup chaap comment nahi banta
    const rawName = (req.body || {}).name, rawBody = (req.body || {}).body;
    if ((rawName !== undefined && typeof rawName !== 'string')
        || (rawBody !== undefined && typeof rawBody !== 'string')) {
      return res.status(400).json({ error: 'Name and comment must be text' });
    }
    const decisionRaw = (req.body || {}).decision; // Cycle 38 (927)
    const decisionNorm = typeof decisionRaw === 'string'
      ? decisionRaw.trim().toLowerCase() : decisionRaw;
    if (decisionRaw !== undefined
        && !['comment', 'approve', 'changes'].includes(decisionNorm)) {
      return res.status(400).json({ error: 'Decision must be comment, approve or changes' });
    }
    // Cycle 11 (316): lamba naam/comment chup chaap kat-ta nahi, saaf mana hai
    const name = String(rawName || '').trim();
    const body = hasVisible(rawBody) ? String(rawBody) : ''; // Cycle 32 (800): comment asal shakl mein
    // Cycle 18 (481): emoji yahan bhi aik character hai, do nahi
    const seg18 = typeof Intl !== 'undefined' && Intl.Segmenter
      ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
    const gcount = (t) => seg18 ? [...seg18.segment(t)].length : [...t].length;
    if (name.length > 1280 || body.length > 32000 // Cycle 28 (713)
        || gcount(name) > 80 || gcount(body) > 2000 || badChars(name) || badChars(body) || /[\r\n\t]/.test(name)) { // Cycle 25 (656)
      return res.status(400).json({ error: 'Name must be at most 80 and comment at most 2000 characters' });
    }
    const decision = decisionNorm || 'comment'; // Cycle 38 (927)
    if (name && !hasVisible(name)) {
      return res.status(400).json({ error: 'Enter visible text in the name' }); // Cycle 30 (753)
    }
    if (body && !hasVisible(body)) {
      return res.status(400).json({ error: 'Enter visible text in the comment' }); // Cycle 30 (753)
    }
    if (!body && (decision === 'comment' || decision === 'changes')) {
      return res.status(400).json({ error: decision === 'changes' ? 'Describe what should change before submitting.' : 'Enter a comment first.' });
    }
    let postStatus, creatorRole, canApprove, approvedApplied = false, changesApplied = false, fullPost;
    db.exec('BEGIN IMMEDIATE');
    try {
      row = findShare(req.params.token);
      if (!row) { rollbackIfActive(db); return res.status(404).json({ error: 'This link no longer works, request a new link' }); }
      if (reviewVersion(row) === 'changed') { rollbackIfActive(db); return changedReviewLink(res); }
      // Only what the client saw can be approved. A page from before the version existed counts as the last one this link showed.
      if (decision === 'approve' && (req.body.version ?? row.shown_version) !== shareSets.versionOf(row)) {
        rollbackIfActive(db);
        return res.status(409).json({ code: 'post_changed', error: 'This post changed. Open the link again and look at the new version.' });
      }
      const count = db.prepare('SELECT COUNT(*) c FROM share_comments WHERE share_id = ?').get(row.id).c;
      if (count >= 200) { rollbackIfActive(db); return res.status(429).json({ error: 'This link has too many comments' }); }
      db.prepare('INSERT INTO share_comments (share_id, name, body, decision) VALUES (?, ?, ?, ?)')
        .run(row.id, name, body, decision);
      // Cycle 8 (235): approve/changes ka asal asar post par bhi parta hai.
      // Approve: date ho to ready (posted wapis nahi ata). Changes: ready
      // post review mein wapis. Personal post par bhi audit record banta hai.
      creatorRole = row.workspace_id ? memberRole(db, row.workspace_id, row.user_id) : null;
      canApprove = shareMayChangePost(row);
      fullPost = db.prepare('SELECT * FROM posts WHERE id = ?').get(row.post_id);
      const validation = fullPost ? validateBody('posts', RESOURCES.posts, { status: 'ready' }, true, fullPost) : { error: 'Missing post' };
      const approveOk = Boolean(fullPost && !validation.error);
      postStatus = fullPost ? fullPost.status : row.status;
      if (decision === 'approve' && canApprove && approveOk && postStatus === 'ready') {
        approvedApplied = true;
        const upd852 = db.prepare('UPDATE posts SET approved_by = ? WHERE id = ? AND approved_by IS NULL')
          .run(row.workspace_id ? row.user_id : row.post_user_id, row.post_id);
        if (!row.workspace_id && upd852.changes) bumpSync(row.post_user_id);
      }
      if (decision === 'approve' && canApprove && !reviewPolicy(db,row.workspace_id) && approveOk && fullPost.date && ['draft', 'review'].includes(postStatus)) {
        const defaultTime = fullPost.time || validation.data?.time || '09:00';
        const promotion = db.prepare(`UPDATE posts SET status = 'ready', time = COALESCE(NULLIF(time, ''), ?), approved_by = ? WHERE id = ?
          AND status IN ('draft', 'review')
          AND NOT EXISTS (SELECT 1 FROM post_carousel_references WHERE post_id = posts.id AND references_json <> '[]')`)
          .run(defaultTime, row.workspace_id ? row.user_id : row.post_user_id, row.post_id);
        if (promotion.changes) {
          postStatus = 'ready'; approvedApplied = true;
          if (!fullPost.time) fullPost = { ...fullPost, time: defaultTime };
          if (!row.workspace_id) bumpSync(row.post_user_id);
        }
      } else if (decision === 'changes' && canApprove && postStatus === 'ready') {
        const demoted = db.prepare("UPDATE posts SET status = 'review', approved_by = NULL WHERE id = ? AND status = 'ready'").run(row.post_id);
        if (demoted.changes) {
          postStatus = 'review'; changesApplied = true;
          if (!row.workspace_id) bumpSync(row.post_user_id);
        }
      }
      audit(db, row.workspace_id || null, null, 'post.share_' + decision,
        `post ${row.post_id}`, sliceGraphemes((name ? name + ': ' : '') + body, 200));
      db.exec('COMMIT');
    } catch (e) { rollbackIfActive(db); throw e; }
    // Cycle 27 (708): guzra waqt approve honay par post foran due
    // hai, ye baat jawab mein saaf ati hai, chup chaap publish
    // line mein nahi jati.
    const dueImmediately = approvedApplied && postStatus === 'ready' && fullPost
      && fullPost.date && postDueKarachi(fullPost) <= karachiNowString();
    // Cycle 28 (718): faisla record ho jaye lekin status na badlay
    // to wajah bhi saaf ati hai, khamoshi nahi.
    let decisionNote = '';
    if (decision === 'approve' && !approvedApplied) {
      decisionNote = row.feedback_only ? 'Client approval recorded. The post status is unchanged.'
        : hasCarouselReferences(db, row.post_id) ? 'Client approval recorded. The post status is unchanged; hosted carousel slides are not enabled for publishing.'
        : row.status === 'posted' ? 'This post is already posted, approving did not change its status.'
        : !canApprove ? (creatorRole ? 'This link was created by an editor, an admin or owner marks the team post ready. The approval has been recorded.'
          : 'The link creator is no longer an admin/owner of this team, an admin or owner marks the team post ready. The approval has been recorded.') // Cycle 29 (749)
        : !row.date ? 'The post has no date, so it was not marked ready on approval. Set a date first.'
        : 'The post does not yet meet the conditions to be marked ready (check the limit or date), the approval has been recorded.';
    } else if (decision === 'changes' && !changesApplied) {
      decisionNote = row.feedback_only ? 'Change request recorded. The post status is unchanged.' : !canApprove
        ? (creatorRole ? 'This link was created by an editor, an admin or owner changes the status. The change request has been recorded.'
          : 'The link creator is no longer an admin/owner of this team, an admin or owner changes the status. The change request has been recorded.') // Cycle 29 (749)
        : row.status === 'posted' ? 'This post is already posted, so its status was not changed. The change request has been recorded.'
        : 'The post was not ready, so its status was not changed. The change request has been recorded.';
    }
    res.status(201).json({ ok: true, decision, post_status: postStatus, approved_applied: approvedApplied, changes_applied: changesApplied,
      due_immediately: Boolean(dueImmediately),
      ...(dueImmediately ? { note: 'The scheduled time for this post has passed, so it is due immediately once approved.' }
        : decisionNote ? { note: decisionNote } : {}) }); // Cycle 19 (509)
  });

  // Phase 1 (PZ-112): Text-anchored inline client review comments (preserves SHA-256 review_binding untouched)
  app.get('/api/share/:token/comments', (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    const row = findShare(req.params.token);
    if (!row) return res.status(404).json({ error: 'This link no longer works, request a new link' });
    const version = reviewVersion(row);
    if (version === 'changed') return changedReviewLink(res);
    const comments = db.prepare(
      `SELECT id, share_id, post_id, parent_comment_id, anchor_start, anchor_end,
              quote_text, author_name, body, resolved, created_at
       FROM post_inline_comments
       WHERE share_id = ?
       ORDER BY anchor_start ASC, id ASC`
    ).all(row.id).map((c) => ({ ...c, resolved: Boolean(c.resolved) }));
    res.json({
      ok: true,
      share_id: row.id,
      post_id: row.post_id,
      review_version: version,
      comments,
    });
  });

  app.post('/api/share/:token/comments', (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    if (unknownBody(req.body, ['anchor_start', 'anchor_end', 'quote_text', 'parent_comment_id', 'author_name', 'body'])) {
      return res.status(400).json({ error: 'Unsupported inline comment field.' });
    }
    let row = findShare(req.params.token);
    if (!row) return res.status(404).json({ error: 'This link no longer works, request a new link' });
    if (reviewVersion(row) === 'changed') return changedReviewLink(res);

    const anchorStart = req.body.anchor_start;
    const anchorEnd = req.body.anchor_end;
    if (!Number.isInteger(anchorStart) || !Number.isInteger(anchorEnd)
        || anchorStart < 0 || anchorEnd < anchorStart || anchorEnd > 100000) {
      return res.status(400).json({ error: 'anchor_start and anchor_end must be valid non-negative integer offsets (anchor_end >= anchor_start).' });
    }

    const rawQuote = req.body.quote_text === undefined || req.body.quote_text === null ? '' : req.body.quote_text;
    const rawAuthor = req.body.author_name === undefined || req.body.author_name === null ? '' : req.body.author_name;
    const rawBody = req.body.body;
    if (typeof rawQuote !== 'string' || typeof rawAuthor !== 'string' || typeof rawBody !== 'string') {
      return res.status(400).json({ error: 'quote_text, author_name, and body must be strings.' });
    }
    const quoteText = rawQuote.trim();
    const authorName = rawAuthor.trim();
    const commentBody = hasVisible(rawBody) ? rawBody : '';
    if (!commentBody) {
      return res.status(400).json({ error: 'Inline comment body is required.' });
    }
    if (graphemeCount(quoteText) > 500 || badChars(quoteText)
        || graphemeCount(authorName) > 80 || badChars(authorName) || /[\r\n\t]/.test(authorName)
        || graphemeCount(commentBody) > 2000 || badChars(commentBody)) {
      return res.status(400).json({ error: 'Inline comment fields exceed length limits or contain disallowed characters.' });
    }

    let parentId = null;
    if (req.body.parent_comment_id !== undefined && req.body.parent_comment_id !== null) {
      parentId = strictId(req.body.parent_comment_id);
      if (!parentId) return res.status(400).json({ error: 'parent_comment_id must be a positive integer.' });
    }

    let inserted;
    db.exec('BEGIN IMMEDIATE');
    try {
      row = findShare(req.params.token);
      if (!row) {
        rollbackIfActive(db);
        return res.status(404).json({ error: 'This link no longer works, request a new link' });
      }
      if (reviewVersion(row) === 'changed') {
        rollbackIfActive(db);
        return changedReviewLink(res);
      }
      const existingCount = db.prepare('SELECT COUNT(*) AS c FROM post_inline_comments WHERE share_id = ?').get(row.id).c;
      if (existingCount >= 200) {
        rollbackIfActive(db);
        return res.status(429).json({ error: 'Maximum inline comments reached for this review link.' });
      }
      if (parentId !== null) {
        const parentRow = db.prepare('SELECT id FROM post_inline_comments WHERE id = ? AND share_id = ?').get(parentId, row.id);
        if (!parentRow) {
          rollbackIfActive(db);
          return res.status(400).json({ error: 'parent_comment_id was not found on this review link.' });
        }
      }
      const info = db.prepare(
        `INSERT INTO post_inline_comments (
           share_id, post_id, parent_comment_id, anchor_start, anchor_end,
           quote_text, author_name, body, resolved
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`
      ).run(row.id, row.post_id, parentId, anchorStart, anchorEnd, quoteText, authorName, commentBody);
      inserted = db.prepare(
        `SELECT id, share_id, post_id, parent_comment_id, anchor_start, anchor_end,
                quote_text, author_name, body, resolved, created_at
         FROM post_inline_comments WHERE id = ?`
      ).get(Number(info.lastInsertRowid));
      audit(db, row.workspace_id || null, null, 'post.share_inline_comment',
        `post ${row.post_id}`, sliceGraphemes((authorName ? authorName + ': ' : '') + commentBody, 200));
      db.exec('COMMIT');
    } catch (err) {
      rollbackIfActive(db);
      throw err;
    }

    res.status(201).json({
      ok: true,
      comment: { ...inserted, resolved: Boolean(inserted.resolved) },
    });
  });

  // Owner ko khabar: apnay share link aur un par aye comment/faislay.
  // Pehle link bananay ke baad owner ke paas dekhne ka koi rasta hi
  // nahi tha ke client ne kya kaha, sirf public link se pata chalta
  // tha. Access: link bananay wala, ya team post ho to workspace ka
  // admin/owner. Token/hash jawab mein kabhi nahi ata.
  const shareLinkView = (row) => {
    const version = reviewVersion(row);
    const moved = !sameReviewScope(row);
    return {
      id: row.id, post_id: row.post_id, created_by: row.user_id,
      expires_at: row.expires_at, revoked: Boolean(row.revoked),
      active: !row.revoked && row.expires_at > nowIso() && version !== 'changed', review_version: version,
      created_at: row.created_at, feedback_only: Boolean(row.feedback_only),
      post: { platform: moved ? '' : row.platform, account: moved ? '' : row.account,
        text: version === 'changed' ? '' : sliceGraphemes(effectiveText(row), 280),
        status: moved ? '' : row.status, date: moved ? '' : row.date, time: moved ? '' : row.time,
        workspace_id: reviewWorkspace(row.review_scope) },
      comments: row.comment_count, inline_comments: row.inline_comment_count, approvals: row.approvals,
      changes_requested: row.changes_requested,
      last_comment_at: row.last_comment_at,
    };
  };
  const shareLinkSelect = `
    SELECT s.id, s.post_id, s.user_id, s.expires_at, s.revoked, s.created_at, s.feedback_only, s.review_binding, s.review_scope,
           p.user_id AS post_user_id, p.platform, p.account, p.text, p.comment, p.media, p.variants, p.status, p.post_type, p.timezone, p.date, p.time, p.workspace_id,
           p.platform_meta, p.thread_items, p.alt_texts, p.thread_delay_minutes, ${reviewCarousel},
           (SELECT COUNT(*) FROM share_comments c WHERE c.share_id = s.id) AS comment_count,
           (SELECT COUNT(*) FROM post_inline_comments c WHERE c.share_id = s.id AND c.post_id = s.post_id) AS inline_comment_count,
           (SELECT COUNT(*) FROM share_comments c WHERE c.share_id = s.id AND c.decision = 'approve') AS approvals,
           (SELECT COUNT(*) FROM share_comments c WHERE c.share_id = s.id AND c.decision = 'changes') AS changes_requested,
           (SELECT MAX(c.created_at) FROM share_comments c WHERE c.share_id = s.id) AS last_comment_at
    FROM share_links s JOIN posts p ON p.id = s.post_id
    LEFT JOIN post_carousel_references cr ON cr.post_id = p.id`;
  app.get('/api/share-links', requireAuth, (req, res) => {
    if (unknownQuery(req, ['limit', 'offset'])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 25 (661)
    const page = parsePage(req, 200, 1000);
    if (!page) return res.status(400).json({ error: 'limit must be 1-1000 and offset 0 to 1000000000' });
    // Cycle 20 (542): saari rows memory mein nahi atin, page SQL se ata hai
    const whereShare = reviewAccessWhere;
    const params = reviewAccessArgs(req.userId);
    const total = db.prepare(`SELECT COUNT(*) c FROM share_links s
      JOIN posts p ON p.id = s.post_id WHERE ${whereShare}`)
      .get(...params).c;
    const rows = db.prepare(`${shareLinkSelect}
      WHERE ${whereShare}
      ORDER BY s.id DESC LIMIT ? OFFSET ?`)
      .all(...params, page.limit, page.offset);
    res.json({ review_scope_version: 1, share_links: rows.map(shareLinkView),
      total, limit: page.limit, offset: page.offset });
  });
  app.get('/api/share-links/:id/comments', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Query contains an unknown filter, use a valid name' }); // Cycle 27 (698)
    const linkId = strictId(req.params.id);
    const row = linkId ? db.prepare(`${shareLinkSelect} WHERE s.id=? AND (${reviewAccessWhere})`)
      .get(linkId, ...reviewAccessArgs(req.userId)) : null;
    if (!row) return res.status(404).json({ error:'Share link not found.' });
    const comments = db.prepare(
      `SELECT id, name, body, decision, created_at FROM share_comments
       WHERE share_id = ? ORDER BY id`).all(row.id);
    const inlineComments = db.prepare(
      `SELECT id, parent_comment_id, quote_text, author_name, body, created_at
       FROM post_inline_comments WHERE share_id = ? AND post_id = ? ORDER BY id LIMIT 200`).all(row.id, row.post_id);
    res.set('Cache-Control', 'no-store').json({ share_link: shareLinkView(row), comments, inline_comments: inlineComments });
  });

  const shareSets = registerShareSets(app, db, { requireAuth, strictId, unknownBody, unknownQuery, badChars, hasVisible, memberRole, rateLimit, shareKey, tokenKey,
    tokenHash, expiryIso, nowIso, reviewScopeFor, reviewAccessWhere, reviewAccessArgs, reviewBinding, captionBinding, reviewCarousel, sharePostView, shareBrand,
    mayChangePost: shareMayChangePost, readyCheck: (post) => validateBody('posts', RESOURCES.posts, { status: 'ready' }, true, post),
    pendingDelivery: (id) => Boolean(pendingDelivery(db, id)), isDue: (post) => postDueKarachi(post) <= karachiNowString(),
    today: () => karachiNowString().slice(0, 10), bumpSync, audit: (...a) => audit(...a),
    signFile: (row, variant) => { // a picture for the client page: a signed address that ends after an hour
      const store = app.locals.mediaStorage, key = variant === 'thumb' ? row.thumbnail_key : row.object_key;
      try { return store.signUrl(store.driverName === 's3_r2' ? key : row.id, { variant, ttlSeconds: 3600 })?.url || null; } catch { return null; }
    } });
  registerTeamReviewOpinions(app, db, { requireAuth, strictId, unknownQuery, memberRole, reviewVersion: queueReviewVersion });
  registerCarouselReferences(app, db, {
    requireAuth, strictId, unknownQuery, memberRole, reviewVersion: queueReviewVersion,
    mayEdit: (post, role, userId) => ['admin', 'owner'].includes(role) || (role === 'editor' &&
      (post.author_id === userId || post.user_id === userId ||
        eligibleAssignee(db, post.workspace_id, post.assignee_member_id)?.user_id === userId)),
  });
  registerWhatsAppInbox(app, db, { requireAuth, env: options.whatsappInboxEnv, fetchImpl: options.whatsappInboxFetch });

  registerYouTubeComments(app, { requireAuth, env: options.youtubeCommentsEnv, fetchImpl: options.youtubeCommentsFetch,
    limit: rateLimit('youtube-comments-read', 3, 60 * 1000, req => String(req.userId)) });

  // ---- Phase 1 Agency & Composer Endpoints (Customers, Channel Sets, Signatures, Tags, Time Slots, Workflow Diagnostics) ----

  // 1. Customers / Client Groups (PZ-110)
  app.get('/api/customers', requireAuth, (req, res) => {
    if (unknownQuery(req, ['workspace_id'])) return res.status(400).json({ error: 'Unknown query parameter.' });
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const rows = db.prepare(
      `SELECT id, workspace_id, name, color, notes, created_by, created_at, updated_at
       FROM customers WHERE workspace_id = ? ORDER BY name COLLATE NOCASE ASC, id ASC`
    ).all(ctx.ws.id);
    res.json({ ok: true, workspace_id: ctx.ws.id, customers: rows, total: rows.length });
  });

  app.post('/api/customers', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    if (unknownBody(req.body, ['workspace_id', 'name', 'color', 'notes'])) {
      return res.status(400).json({ error: 'Unsupported customer field.' });
    }
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || graphemeCount(name) > 120 || badChars(name) || !hasVisible(name)) {
      return res.status(400).json({ error: 'Customer name must be 1-120 visible characters.' });
    }
    const color = validHexColor(req.body.color, '#6938dc');
    if (!color) return res.status(400).json({ error: 'color must be a valid hex color (#RGB or #RRGGBB).' });
    const notes = req.body.notes === undefined || req.body.notes === null ? '' : req.body.notes;
    if (typeof notes !== 'string' || graphemeCount(notes) > 1000 || badChars(notes)) {
      return res.status(400).json({ error: 'notes must be a string of at most 1,000 characters.' });
    }
    const id = makeEntityId('cust');
    try {
      db.prepare(
        `INSERT INTO customers (id, workspace_id, name, color, notes, created_by)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(id, ctx.ws.id, name, color, notes.trim(), req.userId);
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return res.status(409).json({ error: 'A client group with that name already exists in this workspace.' });
      }
      throw err;
    }
    audit(db, ctx.ws.id, req.userId, 'customer.created', name, id);
    const created = db.prepare('SELECT id, workspace_id, name, color, notes, created_by, created_at, updated_at FROM customers WHERE id = ?').get(id);
    res.status(201).json({ ok: true, customer: created });
  });

  app.patch('/api/customers/:id', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    if (unknownBody(req.body, ['name', 'color', 'notes'])) {
      return res.status(400).json({ error: 'Unsupported customer update field.' });
    }
    const id = validEntityIdParam(req.params.id);
    const existing = id ? db.prepare('SELECT * FROM customers WHERE id = ?').get(id) : null;
    if (!existing) return res.status(404).json({ error: 'Client group not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.admin) {
      return res.status(403).json({ error: 'Admin or owner permission required.' });
    }
    const updates = [];
    const params = [];
    if (Object.hasOwn(req.body, 'name')) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (!name || graphemeCount(name) > 120 || badChars(name) || !hasVisible(name)) {
        return res.status(400).json({ error: 'Customer name must be 1-120 visible characters.' });
      }
      updates.push('name = ?'); params.push(name);
    }
    if (Object.hasOwn(req.body, 'color')) {
      const color = validHexColor(req.body.color, null);
      if (!color) return res.status(400).json({ error: 'color must be a valid hex color (#RGB or #RRGGBB).' });
      updates.push('color = ?'); params.push(color);
    }
    if (Object.hasOwn(req.body, 'notes')) {
      const notes = req.body.notes === null ? '' : req.body.notes;
      if (typeof notes !== 'string' || graphemeCount(notes) > 1000 || badChars(notes)) {
        return res.status(400).json({ error: 'notes must be a string of at most 1,000 characters.' });
      }
      updates.push('notes = ?'); params.push(notes.trim());
    }
    if (!updates.length) return res.status(400).json({ error: 'Provide at least one field to update.' });
    updates.push("updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now')");
    try {
      db.prepare(`UPDATE customers SET ${updates.join(', ')} WHERE id = ?`).run(...params, existing.id);
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return res.status(409).json({ error: 'A client group with that name already exists in this workspace.' });
      }
      throw err;
    }
    const updated = db.prepare('SELECT id, workspace_id, name, color, notes, created_by, created_at, updated_at FROM customers WHERE id = ?').get(existing.id);
    res.json({ ok: true, customer: updated });
  });

  app.delete('/api/customers/:id', requireAuth, (req, res) => {
    if (unknownQuery(req, []) || unknownBody(req.body || {}, [])) {
      return res.status(400).json({ error: 'Unexpected query or body parameters.' });
    }
    const id = validEntityIdParam(req.params.id);
    const existing = id ? db.prepare('SELECT * FROM customers WHERE id = ?').get(id) : null;
    if (!existing) return res.status(404).json({ error: 'Client group not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.admin) {
      return res.status(403).json({ error: 'Admin or owner permission required.' });
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('UPDATE social_connections SET customer_id = NULL WHERE workspace_id = ? AND customer_id = ?').run(existing.workspace_id, existing.id);
      db.prepare('UPDATE posts SET customer_id = NULL WHERE customer_id = ?').run(existing.id);
      db.prepare('DELETE FROM customers WHERE id = ?').run(existing.id);
      audit(db, existing.workspace_id, req.userId, 'customer.deleted', existing.name, existing.id);
      db.exec('COMMIT');
    } catch (err) {
      rollbackIfActive(db);
      throw err;
    }
    res.json({ ok: true, deleted: true });
  });

  // 2. Channel Sets (PZ-060)
  const validateChannelSetEntries = (raw) => {
    if (!Array.isArray(raw) || raw.length === 0 || raw.length > 50) {
      return { ok: false, error: 'channels must be a non-empty array of up to 50 channel entries.' };
    }
    const clean = [];
    for (const item of raw) {
      if (typeof item === 'string') {
        const s = item.trim();
        if (!s || s.length > 160 || badChars(s)) return { ok: false, error: 'Invalid channel string in channel set.' };
        clean.push(s);
      } else if (typeof item === 'number' && Number.isInteger(item) && item > 0) {
        clean.push(item);
      } else if (isPlainObject(item)) {
        const allowed = new Set(['platform', 'account', 'connection_id', 'channel_id']);
        if (Object.keys(item).some((k) => !allowed.has(k))) {
          return { ok: false, error: 'Channel entry object contains unsupported field.' };
        }
        const entry = {};
        if (item.platform !== undefined) {
          const p = normPlatform(String(item.platform));
          if (!p) return { ok: false, error: `Unknown platform "${item.platform}" in channel set.` };
          entry.platform = p;
        }
        if (item.channel_id !== undefined) {
          if (typeof item.channel_id !== 'string' || item.channel_id.length > 64 || badChars(item.channel_id)) {
            return { ok: false, error: 'Invalid channel_id in channel set.' };
          }
          entry.channel_id = item.channel_id.trim();
        }
        if (item.account !== undefined) {
          if (typeof item.account !== 'string' || item.account.length > 120 || badChars(item.account)) {
            return { ok: false, error: 'Invalid account handle in channel set.' };
          }
          entry.account = item.account.trim();
        }
        if (item.connection_id !== undefined) {
          const cid = strictId(item.connection_id);
          if (!cid) return { ok: false, error: 'connection_id must be a positive integer.' };
          entry.connection_id = cid;
        }
        if (!Object.keys(entry).length) return { ok: false, error: 'Channel entry object cannot be empty.' };
        clean.push(entry);
      } else {
        return { ok: false, error: 'Invalid entry in channels array.' };
      }
    }
    return { ok: true, channels: clean, json: JSON.stringify(clean) };
  };

  const formatChannelSet = (row) => {
    let channels = [];
    try { channels = JSON.parse(row.channels_json || '[]'); } catch { channels = []; }
    return {
      id: row.id,
      workspace_id: row.workspace_id,
      name: row.name,
      description: row.description || '',
      channels: Array.isArray(channels) ? channels : [],
      created_by: row.created_by ?? null,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  };

  app.get('/api/channel-sets', requireAuth, (req, res) => {
    if (unknownQuery(req, ['workspace_id'])) return res.status(400).json({ error: 'Unknown query parameter.' });
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const rows = db.prepare(
      'SELECT * FROM channel_sets WHERE workspace_id = ? ORDER BY name COLLATE NOCASE ASC, id ASC'
    ).all(ctx.ws.id).map(formatChannelSet);
    res.json({ ok: true, workspace_id: ctx.ws.id, channel_sets: rows, total: rows.length });
  });

  app.post('/api/channel-sets', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    if (unknownBody(req.body, ['workspace_id', 'name', 'description', 'channels'])) {
      return res.status(400).json({ error: 'Unsupported channel set field.' });
    }
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || graphemeCount(name) > 120 || badChars(name) || !hasVisible(name)) {
      return res.status(400).json({ error: 'Channel set name must be 1-120 visible characters.' });
    }
    const description = req.body.description === undefined || req.body.description === null ? '' : req.body.description;
    if (typeof description !== 'string' || graphemeCount(description) > 500 || badChars(description)) {
      return res.status(400).json({ error: 'description must be a string of at most 500 characters.' });
    }
    const chCheck = validateChannelSetEntries(req.body.channels);
    if (!chCheck.ok) return res.status(400).json({ error: chCheck.error });
    const id = makeEntityId('cset');
    db.prepare(
      `INSERT INTO channel_sets (id, workspace_id, name, description, channels_json, created_by)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, ctx.ws.id, name, description.trim(), chCheck.json, req.userId);
    const created = db.prepare('SELECT * FROM channel_sets WHERE id = ?').get(id);
    res.status(201).json({ ok: true, channel_set: formatChannelSet(created) });
  });

  app.patch('/api/channel-sets/:id', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    if (unknownBody(req.body, ['name', 'description', 'channels'])) {
      return res.status(400).json({ error: 'Unsupported channel set update field.' });
    }
    const id = validEntityIdParam(req.params.id);
    const existing = id ? db.prepare('SELECT * FROM channel_sets WHERE id = ?').get(id) : null;
    if (!existing) return res.status(404).json({ error: 'Channel set not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.editor) {
      return res.status(403).json({ error: 'Editor, admin, or owner permission required.' });
    }
    const updates = [];
    const params = [];
    if (Object.hasOwn(req.body, 'name')) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (!name || graphemeCount(name) > 120 || badChars(name) || !hasVisible(name)) {
        return res.status(400).json({ error: 'Channel set name must be 1-120 visible characters.' });
      }
      updates.push('name = ?'); params.push(name);
    }
    if (Object.hasOwn(req.body, 'description')) {
      const desc = req.body.description === null ? '' : req.body.description;
      if (typeof desc !== 'string' || graphemeCount(desc) > 500 || badChars(desc)) {
        return res.status(400).json({ error: 'description must be a string of at most 500 characters.' });
      }
      updates.push('description = ?'); params.push(desc.trim());
    }
    if (Object.hasOwn(req.body, 'channels')) {
      const chCheck = validateChannelSetEntries(req.body.channels);
      if (!chCheck.ok) return res.status(400).json({ error: chCheck.error });
      updates.push('channels_json = ?'); params.push(chCheck.json);
    }
    if (!updates.length) return res.status(400).json({ error: 'Provide at least one field to update.' });
    updates.push("updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now')");
    db.prepare(`UPDATE channel_sets SET ${updates.join(', ')} WHERE id = ?`).run(...params, existing.id);
    const updated = db.prepare('SELECT * FROM channel_sets WHERE id = ?').get(existing.id);
    res.json({ ok: true, channel_set: formatChannelSet(updated) });
  });

  app.delete('/api/channel-sets/:id', requireAuth, (req, res) => {
    if (unknownQuery(req, []) || unknownBody(req.body || {}, [])) {
      return res.status(400).json({ error: 'Unexpected query or body parameters.' });
    }
    const id = validEntityIdParam(req.params.id);
    const existing = id ? db.prepare('SELECT * FROM channel_sets WHERE id = ?').get(id) : null;
    if (!existing) return res.status(404).json({ error: 'Channel set not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.editor) {
      return res.status(403).json({ error: 'Editor, admin, or owner permission required.' });
    }
    db.prepare('DELETE FROM channel_sets WHERE id = ?').run(existing.id);
    res.json({ ok: true, deleted: true });
  });

  // 3. Signatures (PZ-061)
  const formatSignature = (row) => ({
    id: row.id,
    workspace_id: row.workspace_id,
    name: row.name,
    content: row.content,
    auto_add: Boolean(row.auto_add),
    is_default: Boolean(row.is_default),
    created_by: row.created_by ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  });

  app.get('/api/signatures', requireAuth, (req, res) => {
    if (unknownQuery(req, ['workspace_id'])) return res.status(400).json({ error: 'Unknown query parameter.' });
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const rows = db.prepare(
      'SELECT * FROM signatures WHERE workspace_id = ? ORDER BY is_default DESC, name COLLATE NOCASE ASC, id ASC'
    ).all(ctx.ws.id).map(formatSignature);
    res.json({ ok: true, workspace_id: ctx.ws.id, signatures: rows, total: rows.length });
  });

  app.post('/api/signatures', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    if (unknownBody(req.body, ['workspace_id', 'name', 'content', 'auto_add', 'is_default'])) {
      return res.status(400).json({ error: 'Unsupported signature field.' });
    }
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const content = typeof req.body.content === 'string' ? req.body.content : '';
    if (!name || graphemeCount(name) > 120 || badChars(name) || !hasVisible(name)) {
      return res.status(400).json({ error: 'Signature name must be 1-120 visible characters.' });
    }
    if (!content || graphemeCount(content) > 2000 || badChars(content) || !hasVisible(content)) {
      return res.status(400).json({ error: 'Signature content must be 1-2,000 visible characters.' });
    }
    if (req.body.auto_add !== undefined && typeof req.body.auto_add !== 'boolean') {
      return res.status(400).json({ error: 'auto_add must be a boolean.' });
    }
    if (req.body.is_default !== undefined && typeof req.body.is_default !== 'boolean') {
      return res.status(400).json({ error: 'is_default must be a boolean.' });
    }
    const autoAdd = req.body.auto_add === true ? 1 : 0;
    const isDefault = req.body.is_default === true ? 1 : 0;
    const id = makeEntityId('sig');
    db.exec('BEGIN IMMEDIATE');
    try {
      if (isDefault) {
        db.prepare('UPDATE signatures SET is_default = 0 WHERE workspace_id = ?').run(ctx.ws.id);
      }
      db.prepare(
        `INSERT INTO signatures (id, workspace_id, name, content, auto_add, is_default, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(id, ctx.ws.id, name, content, autoAdd, isDefault, req.userId);
      db.exec('COMMIT');
    } catch (err) {
      rollbackIfActive(db);
      throw err;
    }
    const created = db.prepare('SELECT * FROM signatures WHERE id = ?').get(id);
    res.status(201).json({ ok: true, signature: formatSignature(created) });
  });

  app.patch('/api/signatures/:id', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    if (unknownBody(req.body, ['name', 'content', 'auto_add', 'is_default'])) {
      return res.status(400).json({ error: 'Unsupported signature update field.' });
    }
    const id = validEntityIdParam(req.params.id);
    const existing = id ? db.prepare('SELECT * FROM signatures WHERE id = ?').get(id) : null;
    if (!existing) return res.status(404).json({ error: 'Signature not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.editor) {
      return res.status(403).json({ error: 'Editor, admin, or owner permission required.' });
    }
    const updates = [];
    const params = [];
    let makeDefault = false;
    if (Object.hasOwn(req.body, 'name')) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (!name || graphemeCount(name) > 120 || badChars(name) || !hasVisible(name)) {
        return res.status(400).json({ error: 'Signature name must be 1-120 visible characters.' });
      }
      updates.push('name = ?'); params.push(name);
    }
    if (Object.hasOwn(req.body, 'content')) {
      const content = typeof req.body.content === 'string' ? req.body.content : '';
      if (!content || graphemeCount(content) > 2000 || badChars(content) || !hasVisible(content)) {
        return res.status(400).json({ error: 'Signature content must be 1-2,000 visible characters.' });
      }
      updates.push('content = ?'); params.push(content);
    }
    if (Object.hasOwn(req.body, 'auto_add')) {
      if (typeof req.body.auto_add !== 'boolean') return res.status(400).json({ error: 'auto_add must be a boolean.' });
      updates.push('auto_add = ?'); params.push(req.body.auto_add ? 1 : 0);
    }
    if (Object.hasOwn(req.body, 'is_default')) {
      if (typeof req.body.is_default !== 'boolean') return res.status(400).json({ error: 'is_default must be a boolean.' });
      makeDefault = req.body.is_default === true;
      updates.push('is_default = ?'); params.push(makeDefault ? 1 : 0);
    }
    if (!updates.length) return res.status(400).json({ error: 'Provide at least one field to update.' });
    updates.push("updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now')");
    db.exec('BEGIN IMMEDIATE');
    try {
      if (makeDefault) {
        db.prepare('UPDATE signatures SET is_default = 0 WHERE workspace_id = ? AND id != ?').run(existing.workspace_id, existing.id);
      }
      db.prepare(`UPDATE signatures SET ${updates.join(', ')} WHERE id = ?`).run(...params, existing.id);
      db.exec('COMMIT');
    } catch (err) {
      rollbackIfActive(db);
      throw err;
    }
    const updated = db.prepare('SELECT * FROM signatures WHERE id = ?').get(existing.id);
    res.json({ ok: true, signature: formatSignature(updated) });
  });

  app.delete('/api/signatures/:id', requireAuth, (req, res) => {
    if (unknownQuery(req, []) || unknownBody(req.body || {}, [])) {
      return res.status(400).json({ error: 'Unexpected query or body parameters.' });
    }
    const id = validEntityIdParam(req.params.id);
    const existing = id ? db.prepare('SELECT * FROM signatures WHERE id = ?').get(id) : null;
    if (!existing) return res.status(404).json({ error: 'Signature not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.editor) {
      return res.status(403).json({ error: 'Editor, admin, or owner permission required.' });
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('UPDATE posts SET signature_id = NULL WHERE signature_id = ?').run(existing.id);
      db.prepare('DELETE FROM signatures WHERE id = ?').run(existing.id);
      db.exec('COMMIT');
    } catch (err) {
      rollbackIfActive(db);
      throw err;
    }
    res.json({ ok: true, deleted: true });
  });

  // 4. Color Tags (PZ-062)
  app.get('/api/tags', requireAuth, (req, res) => {
    if (unknownQuery(req, ['workspace_id'])) return res.status(400).json({ error: 'Unknown query parameter.' });
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const rows = db.prepare(
      'SELECT id, workspace_id, name, color, created_by, created_at, updated_at FROM tags WHERE workspace_id = ? ORDER BY name COLLATE NOCASE ASC, id ASC'
    ).all(ctx.ws.id);
    res.json({ ok: true, workspace_id: ctx.ws.id, tags: rows, total: rows.length });
  });

  app.post('/api/tags', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    if (unknownBody(req.body, ['workspace_id', 'name', 'color'])) {
      return res.status(400).json({ error: 'Unsupported tag field.' });
    }
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || graphemeCount(name) > 64 || badChars(name) || !hasVisible(name)) {
      return res.status(400).json({ error: 'Tag name must be 1-64 visible characters.' });
    }
    const color = validHexColor(req.body.color, '#6938dc');
    if (!color) return res.status(400).json({ error: 'color must be a valid hex color (#RGB or #RRGGBB).' });
    const id = makeEntityId('tag');
    try {
      db.prepare(
        `INSERT INTO tags (id, workspace_id, name, color, created_by)
         VALUES (?, ?, ?, ?, ?)`
      ).run(id, ctx.ws.id, name, color, req.userId);
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return res.status(409).json({ error: 'A tag with that name already exists in this workspace.' });
      }
      throw err;
    }
    const created = db.prepare('SELECT id, workspace_id, name, color, created_by, created_at, updated_at FROM tags WHERE id = ?').get(id);
    res.status(201).json({ ok: true, tag: created });
  });

  app.patch('/api/tags/:id', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    if (unknownBody(req.body, ['name', 'color'])) {
      return res.status(400).json({ error: 'Unsupported tag update field.' });
    }
    const id = validEntityIdParam(req.params.id);
    const existing = id ? db.prepare('SELECT * FROM tags WHERE id = ?').get(id) : null;
    if (!existing) return res.status(404).json({ error: 'Tag not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.editor) {
      return res.status(403).json({ error: 'Editor, admin, or owner permission required.' });
    }
    const updates = [];
    const params = [];
    if (Object.hasOwn(req.body, 'name')) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (!name || graphemeCount(name) > 64 || badChars(name) || !hasVisible(name)) {
        return res.status(400).json({ error: 'Tag name must be 1-64 visible characters.' });
      }
      updates.push('name = ?'); params.push(name);
    }
    if (Object.hasOwn(req.body, 'color')) {
      const color = validHexColor(req.body.color, null);
      if (!color) return res.status(400).json({ error: 'color must be a valid hex color (#RGB or #RRGGBB).' });
      updates.push('color = ?'); params.push(color);
    }
    if (!updates.length) return res.status(400).json({ error: 'Provide at least one field to update.' });
    updates.push("updated_at = strftime('%Y-%m-%d %H:%M:%f', 'now')");
    try {
      db.prepare(`UPDATE tags SET ${updates.join(', ')} WHERE id = ?`).run(...params, existing.id);
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        return res.status(409).json({ error: 'A tag with that name already exists in this workspace.' });
      }
      throw err;
    }
    const updated = db.prepare('SELECT id, workspace_id, name, color, created_by, created_at, updated_at FROM tags WHERE id = ?').get(existing.id);
    res.json({ ok: true, tag: updated });
  });

  app.delete('/api/tags/:id', requireAuth, (req, res) => {
    if (unknownQuery(req, []) || unknownBody(req.body || {}, [])) {
      return res.status(400).json({ error: 'Unexpected query or body parameters.' });
    }
    const id = validEntityIdParam(req.params.id);
    const existing = id ? db.prepare('SELECT * FROM tags WHERE id = ?').get(id) : null;
    if (!existing) return res.status(404).json({ error: 'Tag not found.' });
    const role = memberRole(db, existing.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.editor) {
      return res.status(403).json({ error: 'Editor, admin, or owner permission required.' });
    }
    db.prepare('DELETE FROM tags WHERE id = ?').run(existing.id);
    res.json({ ok: true, deleted: true });
  });

  // 5. Channel Time Slots & Next Open Slot Finder (PZ-051)
  const cleanChannelKeyParam = (raw) => {
    if (typeof raw !== 'string') return null;
    const s = raw.trim();
    if (!s || s.length > 160 || badChars(s)) return null;
    return s;
  };

  app.get('/api/channel-slots/:channelKey', requireAuth, (req, res) => {
    if (unknownQuery(req, ['workspace_id'])) return res.status(400).json({ error: 'Unknown query parameter.' });
    const channelKey = cleanChannelKeyParam(req.params.channelKey);
    if (!channelKey) return res.status(400).json({ error: 'Invalid channel_key.' });
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const slots = db.prepare(
      `SELECT id, workspace_id, channel_key, day_of_week, time_hhmm, timezone, enabled
       FROM channel_time_slots
       WHERE workspace_id = ? AND channel_key = ?
       ORDER BY day_of_week ASC, time_hhmm ASC, id ASC`
    ).all(ctx.ws.id, channelKey).map((s) => ({ ...s, enabled: Boolean(s.enabled) }));
    res.json({ ok: true, workspace_id: ctx.ws.id, channel_key: channelKey, slots });
  });

  app.put('/api/channel-slots/:channelKey', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    if (unknownBody(req.body, ['workspace_id', 'slots'])) {
      return res.status(400).json({ error: 'Only workspace_id and slots are allowed.' });
    }
    const channelKey = cleanChannelKeyParam(req.params.channelKey);
    if (!channelKey) return res.status(400).json({ error: 'Invalid channel_key.' });
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    if (!Array.isArray(req.body.slots) || req.body.slots.length > 100) {
      return res.status(400).json({ error: 'slots must be an array of at most 100 time slots.' });
    }
    const cleanSlots = [];
    const seen = new Set();
    for (const raw of req.body.slots) {
      if (!isPlainObject(raw)) return res.status(400).json({ error: 'Each slot must be an object.' });
      if (Object.keys(raw).some((k) => !['day_of_week', 'time_hhmm', 'timezone', 'enabled'].includes(k))) {
        return res.status(400).json({ error: 'Unsupported slot property.' });
      }
      const dow = raw.day_of_week;
      if (!Number.isInteger(dow) || dow < 0 || dow > 6) {
        return res.status(400).json({ error: 'day_of_week must be an integer 0 (Sun) through 6 (Sat).' });
      }
      const timeHhmm = cleanValue(['time', 10], raw.time_hhmm);
      if (!timeHhmm) {
        return res.status(400).json({ error: 'time_hhmm must be a valid HH:MM (00:00-23:59).' });
      }
      const tz = raw.timezone !== undefined && raw.timezone !== null && raw.timezone !== ''
        ? normalizeTimeZone(String(raw.timezone))
        : 'Asia/Karachi';
      if (!tz) return res.status(400).json({ error: 'Invalid IANA timezone on slot.' });
      if (raw.enabled !== undefined && typeof raw.enabled !== 'boolean') {
        return res.status(400).json({ error: 'slot enabled must be a boolean.' });
      }
      const dedupKey = `${dow}|${timeHhmm}`;
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      cleanSlots.push({ day_of_week: dow, time_hhmm: timeHhmm, timezone: tz, enabled: raw.enabled === false ? 0 : 1 });
    }

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('DELETE FROM channel_time_slots WHERE workspace_id = ? AND channel_key = ?')
        .run(ctx.ws.id, channelKey);
      const ins = db.prepare(
        `INSERT INTO channel_time_slots (workspace_id, channel_key, day_of_week, time_hhmm, timezone, enabled)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      for (const s of cleanSlots) {
        ins.run(ctx.ws.id, channelKey, s.day_of_week, s.time_hhmm, s.timezone, s.enabled);
      }
      db.exec('COMMIT');
    } catch (err) {
      rollbackIfActive(db);
      throw err;
    }

    const saved = db.prepare(
      `SELECT id, workspace_id, channel_key, day_of_week, time_hhmm, timezone, enabled
       FROM channel_time_slots WHERE workspace_id = ? AND channel_key = ?
       ORDER BY day_of_week ASC, time_hhmm ASC, id ASC`
    ).all(ctx.ws.id, channelKey).map((s) => ({ ...s, enabled: Boolean(s.enabled) }));
    res.json({ ok: true, workspace_id: ctx.ws.id, channel_key: channelKey, slots: saved });
  });

  app.post('/api/slots/find-next', requireAuth, (req, res) => {
    if (unknownQuery(req, [])) return res.status(400).json({ error: 'Unknown query parameter.' });
    if (unknownBody(req.body || {}, ['workspace_id', 'channel_key', 'platform', 'account', 'timezone', 'from_utc', 'lookahead_days'])) {
      return res.status(400).json({ error: 'Unsupported find-next slot parameter.' });
    }
    const hasExplicitWs = req.body && req.body.workspace_id !== undefined && req.body.workspace_id !== null && req.body.workspace_id !== '';
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;

    const channelKey = req.body.channel_key !== undefined ? cleanChannelKeyParam(String(req.body.channel_key)) : '';
    const platform = req.body.platform !== undefined && req.body.platform !== null && req.body.platform !== ''
      ? normPlatform(String(req.body.platform))
      : '';
    if (req.body.platform !== undefined && req.body.platform !== null && req.body.platform !== '' && !platform) {
      return res.status(400).json({ error: 'Invalid platform.' });
    }
    if (!channelKey && !platform) {
      return res.status(400).json({ error: 'Provide channel_key or platform.' });
    }
    const account = typeof req.body.account === 'string' ? req.body.account.trim() : '';
    if (account.length > 120 || badChars(account)) {
      return res.status(400).json({ error: 'Invalid account handle.' });
    }
    const timezone = req.body.timezone !== undefined && req.body.timezone !== null && req.body.timezone !== ''
      ? normalizeTimeZone(String(req.body.timezone))
      : 'Asia/Karachi';
    if (!timezone) return res.status(400).json({ error: 'Invalid IANA timezone.' });

    let fromUtc = new Date(Date.now() + 60000);
    if (req.body.from_utc !== undefined && req.body.from_utc !== null && req.body.from_utc !== '') {
      const parsed = new Date(String(req.body.from_utc));
      if (!Number.isFinite(parsed.getTime())) {
        return res.status(400).json({ error: 'from_utc must be a valid ISO-8601 timestamp.' });
      }
      fromUtc = parsed;
    }
    let lookaheadDays = 30;
    if (req.body.lookahead_days !== undefined && req.body.lookahead_days !== null) {
      if (!Number.isInteger(req.body.lookahead_days) || req.body.lookahead_days < 1 || req.body.lookahead_days > 90) {
        return res.status(400).json({ error: 'lookahead_days must be an integer between 1 and 90.' });
      }
      lookaheadDays = req.body.lookahead_days;
    }

    const result = findNextOpenSlot(db, {
      workspaceId: hasExplicitWs ? ctx.ws.id : ctx.ws.id,
      userId: hasExplicitWs ? null : req.userId,
      channelKey: channelKey || platform,
      platform,
      account,
      timezone,
      fromUtc,
      lookaheadDays,
    });

    res.json({ ok: true, ...result });
  });

  // 6. Workflow Jobs & Dead-Letter Diagnostics (Admin/Owner read-only)
  const jobStore = createJobStore(db);

  app.get('/api/workflow-jobs', requireAuth, (req, res) => {
    if (unknownQuery(req, ['workspace_id', 'state', 'job_type', 'channel_key', 'limit', 'offset'])) {
      return res.status(400).json({ error: 'Unknown workflow-jobs filter.' });
    }
    const page = parsePage(req, 100, 500);
    if (!page) return res.status(400).json({ error: 'limit must be 1-500 and offset >= 0.' });
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    if (req.query.state !== undefined && req.query.state !== '' && !WORKFLOW_JOB_STATES.has(String(req.query.state))) {
      return res.status(400).json({ error: 'Invalid workflow job state filter.' });
    }
    const data = jobStore.listJobs({
      workspaceId: ctx.ws.id,
      state: req.query.state || undefined,
      jobType: req.query.job_type || undefined,
      channelKey: req.query.channel_key || undefined,
      limit: page.limit,
      offset: page.offset,
    });
    res.json({ ok: true, workspace_id: ctx.ws.id, ...data });
  });

  app.get('/api/workflow-jobs/dead-letters', requireAuth, (req, res) => {
    if (unknownQuery(req, ['workspace_id', 'limit', 'offset'])) {
      return res.status(400).json({ error: 'Unknown dead-letters filter.' });
    }
    const page = parsePage(req, 100, 500);
    if (!page) return res.status(400).json({ error: 'limit must be 1-500 and offset >= 0.' });
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const data = jobStore.listDeadLetters(ctx.ws.id, { limit: page.limit, offset: page.offset });
    res.json({ ok: true, workspace_id: ctx.ws.id, ...data });
  });

  const encKey = loadKey(options.encryptionKey, secret);

  // Social connections + team workspaces (connect-team.js)
  registerConnectTeam(app, db, {
    requireAuth,
    key: encKey,
    fetchImpl: options.fetchImpl,
    lookupImpl: options.lookupImpl,
    wsFactory: options.wsFactory,
    transport: options.transport,
    allowDirectToken: options.allowDirectToken,
    autoState: (row) => autoPublish.accountState(db, row, autoState()),
  });

  // =========================================================================
  // Phase 2: Zero-Trust Identity/Audit, Streamable HTTP MCP, OAuth2 DCR,
  // Public REST API v1, RSS Poller, Outbound Webhooks, & /r/:slug Shortlinks
  // =========================================================================
  let _trustEngine = null;
  const getTrustEngine = () => {
    if (!_trustEngine) {
      _trustEngine = createAgentTrustEngine(db, {
        encryptionKey: encKey,
        jwtSecret: secret,
        now: options.now,
      });
    }
    return _trustEngine;
  };
  const trustEngine = new Proxy({}, {
    get(_target, prop) {
      const engine = getTrustEngine();
      const val = engine[prop];
      return typeof val === 'function' ? val.bind(engine) : val;
    },
  });
  const mcpEngine = createMcpEngine(db, {
    getTrustEngine,
    encryptionKey: encKey,
    jwtSecret: secret,
    fetchImpl: options.fetchImpl,
    lookupImpl: options.lookupImpl,
    now: options.now,
  });
  const baseOriginOf = (req) => `${req.protocol || 'http'}://${(typeof req.get === 'function' && req.get('host')) || '127.0.0.1:3000'}`;

  // 7. Trust & Audit REST Routes (/api/trust/*)
  app.get('/api/trust/agents', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const includeRevoked = String(req.query.include_revoked ?? 'true') !== 'false';
    const agents = trustEngine.listAgentIdentities(ctx.ws.id, { includeRevoked });
    res.json({ ok: true, workspace_id: ctx.ws.id, agents, total: agents.length });
  });

  app.post('/api/trust/agents', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      const issued = trustEngine.issueAgentIdentity({
        workspaceId: ctx.ws.id,
        ownerUserId: req.userId,
        name: b.name,
        agentType: b.agent_type || 'mcp_client',
        scopes: Array.isArray(b.scopes) && b.scopes.length ? b.scopes : ['post.read', 'post.draft', 'post.review'],
        channelConstraints: Array.isArray(b.channel_constraints) ? b.channel_constraints : [],
        ttlDays: b.ttl_days !== undefined ? Number(b.ttl_days) : undefined,
        ttlMinutes: b.ttl_minutes !== undefined ? Number(b.ttl_minutes) : undefined,
        alg: b.alg || 'Ed25519',
        serverManaged: Boolean(b.server_managed),
        autonomousPublishOptIn: Boolean(b.autonomous_publish_opt_in),
      });
      res.status(201).json({
        ok: true,
        agent: issued.agent,
        private_key_pem: issued.privateKeyPem,
        attestation: issued.attestation,
        trust: issued.agent.trust,
        warning: issued.privateKeyPem ? 'Store this private key securely; it is shown only once.' : null,
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/trust/agents/:id/rotate', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      const rotated = trustEngine.rotateAgentIdentity(ctx.ws.id, req.params.id, {
        alg: b.alg,
        ttlDays: b.ttl_days,
        ttlMinutes: b.ttl_minutes,
        graceWindowSeconds: b.grace_window_seconds,
      });
      res.json({
        ok: true,
        agent: rotated.agent,
        private_key_pem: rotated.privateKeyPem,
        retired_key_id: rotated.retiredKeyId,
        retiring_expires_at: rotated.retiringExpiresAt,
        trust: rotated.agent.trust,
        warning: rotated.privateKeyPem ? 'Store this rotated private key securely; it is shown only once.' : null,
      });
    } catch (err) {
      res.status(err.message.includes('not found') ? 404 : 400).json({ error: err.message });
    }
  });

  app.post('/api/trust/agents/:id/revoke', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      const revoked = trustEngine.revokeAgentIdentity(ctx.ws.id, req.params.id, b.reason || 'manual_revocation');
      const agent = trustEngine.getAgentIdentity(ctx.ws.id, req.params.id);
      res.json({
        ok: true,
        agent,
        revoked_delegations: revoked.revokedDelegationsCount,
        revoked_delegation_ids: revoked.revokedDelegationIds,
        trust: agent ? agent.trust : { score: 0, level: 'NONE' },
      });
    } catch (err) {
      res.status(err.message.includes('not found') ? 404 : 400).json({ error: err.message });
    }
  });

  app.get('/api/trust/delegations', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const includeRevoked = String(req.query.include_revoked ?? 'true') !== 'false';
    const delegations = trustEngine.listDelegations(ctx.ws.id, {
      includeRevoked,
      agentId: req.query.agent_id ? String(req.query.agent_id) : null,
    });
    res.json({ ok: true, workspace_id: ctx.ws.id, delegations, total: delegations.length });
  });

  app.post('/api/trust/delegations', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      const delegation = trustEngine.createDelegationLink({
        workspaceId: ctx.ws.id,
        delegatorId: b.delegator_id || `user:${req.userId}`,
        delegateeId: b.delegatee_id,
        rootUserId: req.userId,
        delegatorPrivateKeyPem: b.delegator_private_key_pem || null,
        scopes: Array.isArray(b.scopes) ? b.scopes : [],
        channelConstraints: Array.isArray(b.channel_constraints) ? b.channel_constraints : [],
        parentLinkHash: b.parent_link_hash || null,
        expiresAt: b.expires_at,
        alg: b.alg || null,
      });
      res.status(201).json({ ok: true, delegation });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/trust/delegations/verify', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const chain = Array.isArray(b.chain) && b.chain.length
      ? b.chain
      : (Array.isArray(b.delegation_ids) ? b.delegation_ids : []);
    const verification = trustEngine.verifyDelegationChain(ctx.ws.id, chain);
    res.json({ ok: true, workspace_id: ctx.ws.id, verification, ...verification });
  });

  app.get('/api/trust/evidence', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const chainScope = `ws:${ctx.ws.id}`;
    const data = trustEngine.ledger.listRecords(chainScope, {
      limit: Number(req.query.limit) || 50,
      offset: Number(req.query.offset) || 0,
      agentId: req.query.agent_id ? String(req.query.agent_id) : undefined,
      actionType: req.query.action_type ? String(req.query.action_type) : undefined,
      traceId: req.query.trace_id ? String(req.query.trace_id) : undefined,
    });
    res.json({ ok: true, workspace_id: ctx.ws.id, chain_scope: chainScope, ...data });
  });

  app.get('/api/trust/evidence/verify', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const chainScope = `ws:${ctx.ws.id}`;
    const report = trustEngine.ledger.verifyChain(chainScope);
    res.json({
      ok: true,
      workspace_id: ctx.ws.id,
      chain_scope: chainScope,
      checked: report.checkedCount,
      broken_at: report.failedAtSeq,
      ...report,
    });
  });

  app.get('/api/trust/evidence/export', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const chainScope = `ws:${ctx.ws.id}`;
    const bundle = trustEngine.ledger.exportComplianceBundle(chainScope);
    res.set('Content-Disposition', `attachment; filename="omnisocial-evidence-ws${ctx.ws.id}.json"`);
    res.json(bundle);
  });

  app.get('/api/trust/traces', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const data = trustEngine.listTraceSpans(ctx.ws.id, {
      limit: Number(req.query.limit) || 50,
      offset: Number(req.query.offset) || 0,
      traceId: req.query.trace_id ? String(req.query.trace_id) : null,
      agentId: req.query.agent_id ? String(req.query.agent_id) : null,
    });
    res.json({ ok: true, workspace_id: ctx.ws.id, traces: data.spans, spans: data.spans, total: data.total });
  });

  // 8. RSS Auto-Post Feeds CRUD + Poll Now (/api/rss-feeds)
  app.get('/api/rss-feeds', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const feeds = listRssFeeds(db, ctx.ws.id);
    res.json({ ok: true, workspace_id: ctx.ws.id, feeds, total: feeds.length });
  });

  app.post('/api/rss-feeds', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      const feed = createRssFeed(db, {
        workspaceId: ctx.ws.id,
        userId: req.userId,
        name: b.name,
        url: b.url,
        channelKeys: b.channel_keys,
        mode: b.mode || 'template',
        template: b.template,
        targetStatus: b.target_status || 'draft',
        pollIntervalMinutes: b.poll_interval_minutes !== undefined ? Number(b.poll_interval_minutes) : 60,
        maxItems: b.max_items !== undefined ? b.max_items : 10,
        enabled: b.enabled !== false,
      });
      res.status(201).json({ ok: true, feed });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  // Looks at a website and says which feed it has. Nothing is saved.
  app.post('/api/rss-feeds/check', requireAuth, rateLimit('feed-check', 30, 60000, (req) => `u${req.userId}`), asyncRoute(async (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    try {
      res.json({ ok: true, feed: await findFeed(req.body.url, { fetchImpl: options.fetchImpl, lookupImpl: options.lookupImpl }) });
    } catch (err) {
      if (!err.plain) throw err;
      res.status(400).json({ error: err.message });
    }
  }));

  app.patch('/api/rss-feeds/:id', requireAuth, (req, res) => {
    const row = db.prepare('SELECT id, workspace_id FROM rss_feeds WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'RSS feed not found.' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.editor) {
      return res.status(403).json({ error: 'Editor, admin, or owner permission required.' });
    }
    try {
      const feed = updateRssFeed(db, row.id, req.body || {});
      res.json({ ok: true, feed });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.delete('/api/rss-feeds/:id', requireAuth, (req, res) => {
    const row = db.prepare('SELECT id, workspace_id FROM rss_feeds WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'RSS feed not found.' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.editor) {
      return res.status(403).json({ error: 'Editor, admin, or owner permission required.' });
    }
    deleteRssFeed(db, row.id);
    res.json({ ok: true, deleted: true, id: row.id });
  });

  app.post('/api/rss-feeds/:id/poll', requireAuth, asyncRoute(async (req, res) => {
    const row = db.prepare('SELECT id, workspace_id FROM rss_feeds WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'RSS feed not found.' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.editor) {
      return res.status(403).json({ error: 'Editor, admin, or owner permission required.' });
    }
    const result = await pollFeedById(db, row.id, { fetchImpl: options.fetchImpl, lookupImpl: options.lookupImpl });
    res.json(result);
  }));

  // 9. Outbound Webhooks CRUD + Test + Deliveries (/api/webhooks)
  app.get('/api/webhooks', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const webhooks = listWebhooks(db, ctx.ws.id);
    res.json({ ok: true, workspace_id: ctx.ws.id, webhooks, total: webhooks.length });
  });

  app.post('/api/webhooks', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'admin');
    if (!ctx) return;
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      const created = createWebhook(db, {
        workspaceId: ctx.ws.id,
        name: b.name,
        url: b.url,
        events: b.events,
        enabled: b.enabled !== false,
        encryptionKey: encKey,
      });
      res.status(201).json({
        ok: true,
        webhook: created.webhook,
        signing_secret: created.signing_secret,
        warning: 'Store this signing secret now; it will not be shown again.',
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.patch('/api/webhooks/:id', requireAuth, (req, res) => {
    const row = db.prepare('SELECT id, workspace_id FROM webhooks WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Webhook not found.' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.admin) {
      return res.status(403).json({ error: 'Admin or owner permission required.' });
    }
    try {
      const webhook = updateWebhook(db, row.id, req.body || {});
      res.json({ ok: true, webhook });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.delete('/api/webhooks/:id', requireAuth, (req, res) => {
    const row = db.prepare('SELECT id, workspace_id FROM webhooks WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Webhook not found.' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.admin) {
      return res.status(403).json({ error: 'Admin or owner permission required.' });
    }
    deleteWebhook(db, row.id);
    res.json({ ok: true, deleted: true, id: row.id });
  });

  app.post('/api/webhooks/:id/test', requireAuth, asyncRoute(async (req, res) => {
    const row = db.prepare('SELECT id, workspace_id FROM webhooks WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Webhook not found.' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP.admin) {
      return res.status(403).json({ error: 'Admin or owner permission required.' });
    }
    const delivery = await testWebhook(db, row.id, {
      encryptionKey: encKey,
      fetchImpl: options.fetchImpl,
      lookupImpl: options.lookupImpl,
    });
    res.json({ ok: true, delivery });
  }));

  app.get('/api/webhooks/:id/deliveries', requireAuth, (req, res) => {
    const row = db.prepare('SELECT id, workspace_id FROM webhooks WHERE id = ?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Webhook not found.' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role) return res.status(403).json({ error: 'Workspace membership required.' });
    const data = listWebhookDeliveries(db, row.id, {
      limit: Number(req.query.limit) || 50,
      offset: Number(req.query.offset) || 0,
    });
    res.json({ ok: true, webhook_id: row.id, ...data });
  });
  app.post('/api/caption-check', requireAuth, rateLimit('caption-check', 45, 60000), (req, res) => {
    const {text, platform, include = '', avoid = ''} = req.body || {};
    if (typeof text !== 'string' || !text.trim() || text.length > 20000 ||
        typeof platform !== 'string' || !platform.trim() || platform.length > 64 ||
        [include,avoid].some(value => typeof value !== 'string' || value.length > 250)) {
      return res.status(400).json({error:'Enter a platform and a caption up to 20,000 characters.'});
    }
    const terms = value => value.split(',').map(term => term.trim()).filter(Boolean);
    const {evaluateCandidate} = require('./agents/evaluator');
    const result = evaluateCandidate({text,platform}, {
      brandVoice:{requiredKeywords:terms(include),forbiddenWords:terms(avoid)}
    });
    res.json({ok:true,score:Math.round(result.score*100),tips:result.actionable_feedback});
  });

  require('./public-bio')(app, db, requireAuth, rateLimit('public-bio', 180, 60000));
  require('./funnel-pages')(app, db, requireAuth, rateLimit);
  require('./mail-routes')(app, db, { requireAuth, resolveWorkspaceFor, rateLimit, env: () => options.env || process.env, mailer: options.mailer, now: options.now, origins });

  // 10. Shortlinks CRUD + Stats + Public /r/:slug Redirector (/api/short-links, /r/:slug)
  app.get('/api/short-links', requireAuth, (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const data = listShortLinks(db, ctx.ws.id, {
      baseOrigin: baseOriginOf(req),
      limit: Number(req.query.limit) || 100,
      offset: Number(req.query.offset) || 0,
    });
    res.json({ ok: true, workspace_id: ctx.ws.id, ...data });
  });

  // A link can only be joined to a post the person can see in this workspace.
  const linkPost = (id, wsId, userId) => {
    if (id === null || id === undefined) return null;
    if (Number.isInteger(id) && db.prepare('SELECT 1 FROM posts WHERE id = ? AND (workspace_id = ? OR (workspace_id IS NULL AND user_id = ?))').get(id, wsId, userId)) return id;
    throw Object.assign(new Error('Post not found.'), { status: 404 });
  };
  // Answers with an error itself when the link is not there or the role is too low.
  const linkFor = (req, res, { minRole = 'editor', deleted = false } = {}) => {
    const row = db.prepare(`SELECT id, workspace_id FROM short_links WHERE id = ? AND deleted_at IS ${deleted ? 'NOT ' : ''}NULL`).get(req.params.id);
    const role = row && memberRole(db, row.workspace_id, req.userId);
    if (!row) res.status(404).json({ error: 'Shortlink not found.' });
    else if (!role || ROLE_RANK_APP[role] < ROLE_RANK_APP[minRole]) res.status(403).json({ error: minRole === 'viewer' ? 'Workspace membership required.' : 'Editor, admin, or owner permission required.' });
    else return row;
    return null;
  };

  app.post('/api/short-links', requireAuth, asyncRoute(async (req, res) => {
    const ctx = resolveWorkspaceFor(req, res, 'editor');
    if (!ctx) return;
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    try {
      const shortLink = await createShortLink(db, {
        workspaceId: ctx.ws.id,
        postId: linkPost(b.post_id, ctx.ws.id, req.userId),
        targetUrl: b.target_url,
        slug: b.slug || null,
        name: b.name,
        contactId: b.contact_id,
        provider: b.provider || 'local',
        providerApiKey: b.provider_api_key || null,
        domain: b.domain || null,
        baseOrigin: baseOriginOf(req),
        fetchImpl: options.fetchImpl,
        lookupImpl: options.lookupImpl,
      });
      res.status(201).json({ ok: true, short_link: shortLink });
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  }));

  app.patch('/api/short-links/:id', requireAuth, (req, res) => {
    const row = linkFor(req, res);
    if (!row) return;
    const b = isPlainObject(req.body) ? req.body : {};
    if (Object.keys(b).some((k) => !['name', 'target_url', 'slug', 'post_id', 'contact_id'].includes(k))) {
      return res.status(400).json({ error: 'The request contains an unknown field.' });
    }
    try {
      if (Object.hasOwn(b, 'post_id')) linkPost(b.post_id, row.workspace_id, req.userId);
      res.json({ ok: true, short_link: updateShortLink(db, row.id, b, { baseOrigin: baseOriginOf(req) }) });
    } catch (err) {
      res.status(err.status || 400).json({ error: err.message });
    }
  });

  app.delete('/api/short-links/:id', requireAuth, (req, res) => {
    const row = linkFor(req, res);
    if (!row) return;
    deleteShortLink(db, row.id);
    res.json({ ok: true, deleted: true, id: row.id });
  });

  app.post('/api/short-links/:id/restore', requireAuth, (req, res) => {
    const row = linkFor(req, res, { deleted: true });
    if (!row) return;
    const link = restoreShortLink(db, row.id, { baseOrigin: baseOriginOf(req) });
    if (!link) return res.status(404).json({ error: 'Shortlink not found.' });
    res.json({ ok: true, short_link: link });
  });

  app.get('/api/short-links/:id/stats', requireAuth, (req, res) => {
    const row = linkFor(req, res, { minRole: 'viewer' });
    if (!row) return;
    const stats = getShortLinkStats(db, row.id, { baseOrigin: baseOriginOf(req), days: req.query.days, offsetMinutes: req.query.offset });
    res.json({ ok: true, ...stats });
  });

  // The target comes from the database only, never from the request.
  const isPress = createPressGuard();
  app.get('/r/:slug', (req, res) => {
    const agent = req.headers['user-agent'] || '';
    const resolved = recordClickAndResolve(db, req.params.slug, {
      referrer: req.headers.referer || req.headers.referrer || '',
      userAgent: agent,
      country: req.headers['cf-ipcountry'] || req.headers['x-country-code'] || '',
      count: (link) => !isReader(req.headers, req.method) && isPress({ ip: req.ip, agent, link }),
    });
    if (!resolved) return sendGone(req, res);
    res.set('Cache-Control', 'no-store');
    res.set('Referrer-Policy', 'no-referrer');
    res.set('X-Robots-Tag', 'noindex');
    return res.redirect(302, resolved.target_url);
  });

  // 11. OAuth2 Provider + RFC 7591 DCR + MCP Relays
  registerOAuthProvider(app, db, {
    requireAuth,
    resolveWorkspaceFor,
    encryptionKey: encKey,
    trustEngine,
  });

  // 12. Scoped API Keys + Streamable HTTP MCP (/api/mcp) + 36-Endpoint Public API v1 (/api/v1/*)
  registerPublicApiV1(app, db, {
    requireAuth,
    resolveWorkspaceFor,
    jwtSecret: secret,
    encryptionKey: encKey,
    trustEngine,
    mcpEngine,
    fetchImpl: options.fetchImpl,
    lookupImpl: options.lookupImpl,
  });

  // =========================================================================
  // Phases 3–7 Full Parity Routers:
  //   Phase 3:  Media Storage & Design Studio (/api/media*)
  //   Phase 4A: Tier-2 OAuth2/PKCE Vault, BYOK Apps, multiAdd & Client Links
  //   Phase 4B: Auto-Plugs (@Plug/@PostPlug) & Meta Comment-to-DM Automations
  //   Phase 4C: Live Channel/Post Analytics & GitHub Star Trends
  //   Phase 5:  Multi-Agent Social OS, Copilot, AI Creation Suite & Blocking HITL
  //   Phase 6:  Enterprise SSO, Notifications/Mailer, SuperAdmin Ops, White-Label & Opt-In Billing
  //   Phase 7:  Opt-In Conversational Voice Agents (strictly default-OFF OMNI_VOICE_ENABLED=0)
  // =========================================================================
  const runtimeEnv = () => (options.env || process.env);
  const envSnapshot = runtimeEnv();
  const adaptersMap = options.adapters || getAdaptersMap();
  const mediaSigningSecret = options.mediaSigningSecret || envSnapshot.MEDIA_SIGNING_SECRET || secret;
  const mediaStorage = options.mediaStorage || options.mediaDriver || createMediaStorageDriver({
    ...(options.storageConfig || {}),
    mediaDir: options.mediaDir,
    signingSecret: mediaSigningSecret,
    baseUrl: options.baseUrl,
    fetchImpl: options.fetchImpl,
    now: options.now,
    env: envSnapshot,
  });
  app.locals.mediaStorage = mediaStorage; // the scheduler reads the files of a post from the same place
  const llmRouter = options.llmRouter || createLlmRouter({
    env: envSnapshot,
    fetchImpl: options.fetchImpl,
    lookupImpl: options.lookupImpl,
  });
  const orchestrator = options.orchestrator || createSocialOsOrchestrator({
    db,
    llmRouter,
    costCeilingUsd: options.costCeilingUsd,
    now: options.now,
  });

  // 13. Phase 3: Media Storage, Design Studio & BYOK Stock Proxy (/api/media*)
  app.use(createMediaRouter(db, {
    requireAuth,
    resolveWorkspaceFor,
    driver: mediaStorage,
    signingSecret: mediaSigningSecret,
    jwtSecret: secret,
    mediaDir: options.mediaDir,
    fetchImpl: options.fetchImpl,
    lookupImpl: options.lookupImpl,
    spawnImpl: options.spawnImpl,
    ffmpegPath: options.ffmpegPath,
    ffprobePath: options.ffprobePath,
    env: envSnapshot,
    now: options.now,
  }));

  // 14. Phase 4A: Tier-2 OAuth2/PKCE Vault, BYOK Apps, multiAdd & Client Connect Links
  app.use(createOAuthChannelsRouter(db, {
    requireAuth,
    resolveWorkspaceFor,
    jwtSecret: secret,
    encryptionKey: encKey,
    adapters: adaptersMap,
    fetchImpl: options.fetchImpl,
    env: envSnapshot,
    now: options.now,
  }));

  app.use('/api/workspaces/:workspaceId/meta-inbox/accounts/:connectionId', rateLimit('meta-inbox-read', 45, 60 * 1000, tokenKey));
  registerMetaInboxRead(app, db, {
    requireAuth, resolveWorkspaceFor, encryptionKey: encKey, fetchImpl: options.metaInboxFetch, now: options.now,
    replyKey: metaInboxReplyJournalKey,
    instagramOwnedComments: allowInstagramOwnedComments,
    replyLimit: rateLimit('meta-inbox-reply', 12, 60 * 1000, tokenKey),
  });

  registerMetaComments(app, db, { requireAuth, resolveWorkspaceFor, encryptionKey: encKey, fetchImpl: options.metaCommentsFetch, now: options.now,
    readLimit: rateLimit('post-comments-read', 20, 60 * 1000, tokenKey), actLimit: rateLimit('post-comments-act', 30, 60 * 1000, tokenKey) });

  // Ad accounts of Meta, Google, TikTok and LinkedIn
  registerAdAccounts(app, db, {
    requireAuth, resolveWorkspaceFor, rateLimit, limitKey: tokenKey, encryptionKey: encKey,
    env: envSnapshot, fetchImpl: options.fetchImpl, lookupImpl: options.lookupImpl, now: options.now,
  });

  // 15. Phase 4B: Auto-Plugs, PostPlug & Comment-to-DM Automations
  app.use(createPlugsAutomationsRouter(db, {
    fetchImpl: options.fetchImpl,
    requireAuth,
    resolveWorkspaceFor,
    memberRole,
    ensureWorkspace,
    audit,
    jwtSecret: secret,
    encryptionKey: encKey,
    jobStore,
    adapterExecutor: options.adapterExecutor,
    fetchMetricsImpl: options.fetchMetricsImpl,
    metaAppSecret: options.metaAppSecret,
    metaVerifyToken: options.metaVerifyToken,
    getMetaAppSecret: options.getMetaAppSecret,
    getMetaVerifyToken: options.getMetaVerifyToken,
    nowFn: options.now,
  }));

  // 16. Phase 4C: Live Channel/Post Analytics & GitHub Star Trends
  app.use(createLiveAnalyticsRouter(db, {
    requireAuth,
    resolveWorkspaceFor,
    jwtSecret: secret,
    encryptionKey: encKey,
    adapters: adaptersMap,
    adapterResolver: options.adapterResolver || getAdapter,
    fetchImpl: options.fetchImpl,
    lookupImpl: options.lookupImpl,
    githubToken: options.githubToken,
    now: options.now,
  }));

  // 17. Phase 5: Multi-Agent Social OS, Copilot, AI Studio & Blocking HITL Gates
  app.use(createAiSocialOsRouter(db, {
    requireAuth,
    resolveWorkspaceFor,
    jwtSecret: secret,
    encryptionKey: encKey,
    jobStore,
    mediaStorage,
    llmRouter,
    orchestrator,
    fetchImpl: options.fetchImpl,
    lookupImpl: options.lookupImpl,
    execFileImpl: options.execFileImpl,
    env: envSnapshot,
    now: options.now,
  }));

  // 18. Phase 6: Enterprise SSO, Notifications/Mailer, SuperAdmin Ops, White-Label & Opt-In Billing
  // Strictly defaults to $0 unlimited self-hosted when OMNI_SAAS_BILLING !== '1'
  app.use(createEnterpriseRouter(db, {
    linkOrigins: origins,
    requireAuth,
    resolveWorkspaceFor,
    jwtSecret: secret,
    encryptionKey: encKey,
    mailer: options.mailer,
    fetchImpl: options.fetchImpl,
    lookupImpl: options.lookupImpl,
    env: runtimeEnv,
    now: options.now,
  }));

  // 19. Phase 7: Opt-In Conversational Voice Agents
  // Strictly default-OFF (OMNI_VOICE_ENABLED !== '1' => 403 VOICE_MODULE_DISABLED)
  app.use(createVoiceRouter(db, {
    requireAuth,
    jwtSecret: secret,
    encryptionKey: encKey,
    trustEngine,
    fetchImpl: options.fetchImpl,
    env: envSnapshot,
    isVoiceEnabled: typeof options.isVoiceEnabled === 'function'
      ? options.isVoiceEnabled
      : () => runtimeEnv().OMNI_VOICE_ENABLED === '1',
    elevenLabsApiKey: options.elevenLabsApiKey,
    elevenLabsApiBase: options.elevenLabsApiBase,
    voiceWebhookSecret: options.voiceWebhookSecret,
    agentIds: options.voiceAgentIds,
    now: options.now,
  }));

  // Completion layer wiring (2026-12-19, hardened 2026-12-22):
  // - SQLite-backed completeStore via `db` (never shared unlocked JSON file)
  // - Strict workspace/user tenant scoping (never shared global "default" bucket)
  // - Public fail-closed endpoints (Meta WhatsApp webhook + client share-decide)
  //   bypass requireAuth with rate limiting + HMAC/token verification.
  const completeLayerRouter = require('./complete-routes').completeRouter({
    db,
    mailer: options.mailer,
    fetchFn: options.fetchImpl,
    // Platform tokens in .env work only for the owner of the server, and only with a confirmed address.
    isServerOwner: (user) => isSuperAdminUser(db, user.id, runtimeEnv()).isSuperAdmin
      && Boolean(db.prepare('SELECT email_verified_at v FROM users WHERE id = ?').get(user.id)?.v),
    ...(options.completeDeps || {}),
  });
  const isPublicCompletePath = (req) => (
    (req.path === '/whatsapp/webhook' && (req.method === 'GET' || req.method === 'POST'))
    || (req.method === 'POST' && /^\/approvals\/[^/]+\/share-decide$/.test(req.path))
  );
  const completePublicLimit = rateLimit('complete-public', 60, 60 * 1000);
  app.use('/api/complete', (req, res, next) => {
    if (isPublicCompletePath(req)) return completePublicLimit(req, res, next);
    return requireAuth(req, res, () => {
      try {
        const u = db.prepare('SELECT id, email, name FROM users WHERE id = ?').get(req.userId);
        const memberships = db.prepare(
          "SELECT workspace_id, role FROM workspace_members WHERE user_id = ? AND status = 'active' ORDER BY workspace_id ASC"
        ).all(req.userId);
        const requestedWs = req.headers['x-workspace-id'] ?? req.query.workspace_id ?? (req.body && req.body.workspaceId);
        let active = null;
        if (requestedWs != null && String(requestedWs).trim() !== '') {
          active = memberships.find((m) => String(m.workspace_id) === String(requestedWs)) || null;
          if (!active) {
            return res.status(403).json({ ok: false, code: 'forbidden', message: 'Not an active member of the requested workspace.' });
          }
        } else if (memberships.length) {
          const rank = { owner: 4, admin: 3, editor: 2, viewer: 1 };
          active = memberships.slice().sort((a, b) => (rank[b.role] || 0) - (rank[a.role] || 0) || a.workspace_id - b.workspace_id)[0];
        }
        const workspaceId = active ? String(active.workspace_id) : `user:${req.userId}`;
        const role = active ? active.role : 'owner';
        const teamSize = active
          ? db.prepare("SELECT COUNT(*) c FROM workspace_members WHERE workspace_id = ? AND status = 'active'").get(active.workspace_id).c
          : 0;
        req.user = {
          id: req.userId,
          workspaceId,
          email: u && u.email,
          name: u && u.name,
          role,
          plan: (options.completeDeps && options.completeDeps.plan) || process.env.OMNI_PLAN || 'free',
          teamSize,
        };
      } catch (err) {
        console.error('Team membership could not be read:', err && err.message);
        return res.status(503).json({ ok: false, code: 'unavailable', message: 'The server could not read your team right now. Try again shortly.' });
      }
      return next();
    });
  }, completeLayerRouter);

  // Cycle 36 (885): maloom rasta ghalat method se aye to 404 ki
  // jagah 405 aur Allow header milta hai, client ko sahi rasta pata chalta hai
  app.use((req, res) => {
    const methods = new Set();
    const stack = (app._router && app._router.stack) || [];
    for (const layer of stack) {
      if (!layer.route || !layer.regexp || !layer.regexp.test(req.path)) continue;
      Object.keys(layer.route.methods || {}).forEach((m) => {
        if (layer.route.methods[m]) methods.add(m.toUpperCase());
      });
    }
    if (methods.size && !methods.has(req.method)) {
      if (methods.has('GET')) methods.add('HEAD');
      res.set('Allow', [...methods].sort().join(', '));
      return res.status(405).json({ error: 'This method is not allowed on this route, see the Allow header' });
    }
    return res.status(404).json({ error: 'Route not found' });
  });
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.message === 'omni_team_review_required' || err.message === 'omni_team_review_locked')
      return res.status(409).json({code:'review_quorum_required',error:err.message.endsWith('locked')?REVIEW_LOCKED:REVIEW_REQUIRED});
    if (err.message === 'omni_team_video_conflict' || /CHECK constraint failed: team_video_asset_id/.test(err.message || ''))
      return res.status(409).json({ code: 'team_video_draft_only', error: TEAM_VIDEO_CONFLICT });
    if (err.message === 'omni_carousel_reference_conflict') return res.status(409).json({ error: CAROUSEL_CONFLICT });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Data is too large' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON is not valid' });
    // Cycle 14 (393): kharab URL encoding jaisi client ghalti 500 nahi hai
    if (Number.isInteger(err.status) && err.status >= 400 && err.status < 500) {
      return res.status(err.status).json({ error: 'Request is not valid' });
    }
    logUnexpectedRequest(req);
    res.status(500).json({ error: 'A server error occurred' });
  });

  return app;
}

module.exports = { createApp, RESOURCES, validateBody, parseTrustProxy };
