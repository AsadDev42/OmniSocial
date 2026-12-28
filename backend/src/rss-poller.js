'use strict';

// PZ-056: Pure-Node Zero-Dep XXE-Hardened RSS 2.0 & Atom 1.0 Auto-Post Poller
// SSRF-safe fetcher + rss_seen_items deduplication + template rendering + next-slot draft/review creation.

const crypto = require('node:crypto');
const dns = require('node:dns');
const { validatePublicHttpsUrl, verifyPublicDnsHost } = require('./direct-publishers');
const { safeFetch } = require('./pinned-fetch');
const { normalizePlatformName, getChannelSpec } = require('./channels/registry');
const { findNextOpenSlot } = require('./scheduler');
const { enqueueWebhookEvent } = require('./webhooks-dispatcher');

const MAX_XML_BYTES = 2 * 1024 * 1024; // 2 MiB max feed size
const DEFAULT_TIMEOUT_MS = 15000;
const MAX_ITEMS_PER_POLL = 10;
const MAX_FEEDS_PER_WORKSPACE = 50;
const ALLOWED_MODES = Object.freeze(['template', 'ai_rewrite']);
const ALLOWED_TARGET_STATUSES = Object.freeze(['draft', 'review']);
const SAME_MARK = 'omni:='; // the second mark of an article: its title and address
const DEFAULT_TEMPLATE = '{{title}}\n\n{{summary}}\n\n{{link}}';

function makeId(prefix) {
  return `${prefix}_${crypto.randomBytes(9).toString('hex')}`;
}

function decodeXmlEntities(str) {
  if (typeof str !== 'string' || !str) return '';
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) && cp >= 0x20 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) && cp >= 0x20 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripHtmlTags(raw) {
  const decoded = decodeXmlEntities(String(raw || ''));
  return decoded
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTagContent(block, tagNames) {
  for (const name of tagNames) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
    const match = re.exec(block);
    if (match && match[1] !== undefined) {
      return match[1].trim();
    }
  }
  return '';
}

function extractAttr(tagHtml, attrName) {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = re.exec(tagHtml);
  return m ? decodeXmlEntities(m[1] ?? m[2] ?? '').trim() : '';
}

function safeHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  try {
    const u = new URL(raw.trim());
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return '';
    return u.href.slice(0, 500);
  } catch {
    return '';
  }
}

function parseFeedXml(xmlText) {
  if (typeof xmlText !== 'string' || !xmlText.trim()) {
    throw new Error('Feed response is empty.');
  }
  if (Buffer.byteLength(xmlText, 'utf8') > MAX_XML_BYTES) {
    throw new Error('Feed XML exceeds 2 MiB safety cap.');
  }
  // XXE Hardening: reject DTD / ENTITY declarations outright
  if (/<!\s*(DOCTYPE|ENTITY)\b/i.test(xmlText)) {
    throw new Error('Feed XML rejected: DOCTYPE and ENTITY declarations are disallowed.');
  }

  const isAtom = /<feed\b[^>]*>/i.test(xmlText) && !/<rss\b/i.test(xmlText);
  const items = [];

  if (isAtom) {
    const feedTitle = stripHtmlTags(extractTagContent(xmlText.split(/<entry\b/i)[0] || '', ['title']));
    const entryRe = /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi;
    let m;
    while ((m = entryRe.exec(xmlText)) !== null && items.length < 100) {
      const block = m[1];
      const title = stripHtmlTags(extractTagContent(block, ['title'])).slice(0, 300);
      const summaryRaw = extractTagContent(block, ['summary', 'content']);
      const summary = stripHtmlTags(summaryRaw).slice(0, 1200);
      let link = '';
      const linkMatches = [...block.matchAll(/<link\b([^>]*)\/?>/gi)];
      const altLink = linkMatches.find((lm) => /rel\s*=\s*["']alternate["']/i.test(lm[1])) || linkMatches[0];
      if (altLink) link = safeHttpUrl(extractAttr(altLink[1], 'href'));
      const rawId = stripHtmlTags(extractTagContent(block, ['id']));
      const pubDate = stripHtmlTags(extractTagContent(block, ['published', 'updated']));
      const guid = rawId || link || crypto.createHash('sha256').update(`${title}|${pubDate}`).digest('hex');
      if (!title && !summary) continue;
      items.push({
        guid: guid.slice(0, 500),
        title,
        summary,
        link,
        image: '',
        pubDate,
      });
    }
    return { format: 'atom', title: feedTitle, items };
  }

  // RSS 2.0
  const channelHeader = xmlText.split(/<item\b/i)[0] || '';
  const feedTitle = stripHtmlTags(extractTagContent(channelHeader, ['title']));
  const itemRe = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = itemRe.exec(xmlText)) !== null && items.length < 100) {
    const block = m[1];
    const title = stripHtmlTags(extractTagContent(block, ['title'])).slice(0, 300);
    const descRaw = extractTagContent(block, ['description', 'content:encoded']);
    const summary = stripHtmlTags(descRaw).slice(0, 1200);
    const link = safeHttpUrl(stripHtmlTags(extractTagContent(block, ['link'])));
    const rawGuid = stripHtmlTags(extractTagContent(block, ['guid']));
    const pubDate = stripHtmlTags(extractTagContent(block, ['pubDate', 'dc:date']));
    let image = '';
    const encMatch = /<(?:enclosure|media:content)\b([^>]*)\/?>/i.exec(block);
    if (encMatch) {
      const candidate = extractAttr(encMatch[1], 'url');
      const typeAttr = extractAttr(encMatch[1], 'type');
      if (!typeAttr || typeAttr.toLowerCase().startsWith('image/')) {
        image = safeHttpUrl(candidate);
      }
    }
    const guid = rawGuid || link || crypto.createHash('sha256').update(`${title}|${pubDate}`).digest('hex');
    if (!title && !summary) continue;
    items.push({
      guid: guid.slice(0, 500),
      title,
      summary,
      link,
      image,
      pubDate,
    });
  }
  return { format: 'rss', title: feedTitle, items };
}

function renderRssTemplate(template, item, feedName = '') {
  const tpl = typeof template === 'string' && template.trim() ? template : DEFAULT_TEMPLATE;
  return tpl
    .replace(/\{\{\s*title\s*\}\}/gi, item.title || '')
    .replace(/\{\{\s*summary\s*\}\}/gi, item.summary || '')
    .replace(/\{\{\s*description\s*\}\}/gi, item.summary || '')
    .replace(/\{\{\s*link\s*\}\}/gi, item.link || '')
    .replace(/\{\{\s*date\s*\}\}/gi, item.pubDate || '')
    .replace(/\{\{\s*feed_name\s*\}\}/gi, feedName || '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function normalizeChannelKeys(rawKeys) {
  if (rawKeys === undefined || rawKeys === null) return ['Bluesky'];
  if (!Array.isArray(rawKeys) || rawKeys.length === 0 || rawKeys.length > 20) return null;
  const clean = [];
  for (const k of rawKeys) {
    if (typeof k !== 'string' || !k.trim() || k.trim().length > 160) return null;
    const trimmed = k.trim();
    const colon = trimmed.indexOf(':');
    const rawPlat = colon > 0 ? trimmed.slice(0, colon) : trimmed;
    const account = colon > 0 ? trimmed.slice(colon + 1).trim() : '';
    const plat = normalizePlatformName(rawPlat);
    if (!plat || plat === 'WhatsApp Business') return null;
    const canonical = account ? `${plat}:${account}` : plat;
    if (!clean.includes(canonical)) clean.push(canonical);
  }
  return clean.length ? clean : null;
}

function validateRssUrl(rawUrl) {
  return validatePublicHttpsUrl(rawUrl, { label: 'RSS feed URL', maxLength: 1024 });
}

function hydrateFeed(row, db = null) {
  if (!row) return null;
  let channelKeys = [];
  try {
    const parsed = JSON.parse(row.channel_keys_json || '[]');
    if (Array.isArray(parsed)) channelKeys = parsed;
  } catch { channelKeys = []; }
  const out = {
    id: row.id,
    workspace_id: row.workspace_id,
    user_id: row.user_id,
    name: row.name,
    url: row.url,
    channel_keys: channelKeys,
    mode: row.mode || 'template',
    template: row.template || DEFAULT_TEMPLATE,
    target_status: row.target_status || 'draft',
    poll_interval_minutes: Number(row.poll_interval_minutes || 60),
    enabled: Boolean(row.enabled),
    max_items: Number(row.max_items || MAX_ITEMS_PER_POLL),
    last_polled_at: row.last_polled_at || null,
    last_error: row.last_error || '',
    created_at: row.created_at,
  };
  if (db) {
    try {
      out.seen_count = db.prepare('SELECT COUNT(*) AS n FROM rss_seen_items WHERE feed_id = ? AND substr(item_guid, 1, 6) != ?').get(row.id, SAME_MARK).n;
    } catch { out.seen_count = 0; }
  }
  return out;
}

function checkMaxItems(n) {
  if (!Number.isInteger(n) || n < 1 || n > MAX_ITEMS_PER_POLL) {
    throw new Error(`max_items must be an integer between 1 and ${MAX_ITEMS_PER_POLL}.`);
  }
  return n;
}

function createRssFeed(db, {
  workspaceId,
  userId,
  name,
  url,
  channelKeys,
  mode = 'template',
  template = DEFAULT_TEMPLATE,
  targetStatus = 'draft',
  pollIntervalMinutes = 60,
  maxItems = MAX_ITEMS_PER_POLL,
  enabled = true,
}) {
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (!cleanName || cleanName.length > 120) {
    throw new Error('RSS feed name must be 1-120 characters.');
  }
  const urlCheck = validateRssUrl(url);
  if (!urlCheck.ok) throw new Error(urlCheck.error);
  const cleanChannels = normalizeChannelKeys(channelKeys);
  if (!cleanChannels) {
    throw new Error('channel_keys must be 1-20 valid platform names or platform:account keys.');
  }
  if (!ALLOWED_MODES.includes(mode)) {
    throw new Error(`mode must be one of: ${ALLOWED_MODES.join(', ')}`);
  }
  if (!ALLOWED_TARGET_STATUSES.includes(targetStatus)) {
    throw new Error('target_status must be draft or review (auto-publish is disabled for HITL safety).');
  }
  const cleanTpl = typeof template === 'string' && template.trim() ? template.slice(0, 2000) : DEFAULT_TEMPLATE;
  const interval = Number.isInteger(pollIntervalMinutes) && pollIntervalMinutes >= 15 && pollIntervalMinutes <= 1440
    ? pollIntervalMinutes
    : 60;
  const perCheck = checkMaxItems(maxItems);
  const count = db.prepare('SELECT COUNT(*) AS n FROM rss_feeds WHERE workspace_id = ?').get(workspaceId).n;
  if (count >= MAX_FEEDS_PER_WORKSPACE) {
    throw new Error(`Maximum of ${MAX_FEEDS_PER_WORKSPACE} RSS feeds reached for this workspace.`);
  }
  const id = makeId('rss');
  const nowIso = new Date().toISOString();
  db.prepare(
    `INSERT INTO rss_feeds (
       id, workspace_id, user_id, name, url, channel_keys_json, mode, template,
       target_status, poll_interval_minutes, enabled, last_polled_at, last_error, created_at, max_items
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, '', ?, ?)`
  ).run(
    id, workspaceId, userId, cleanName, urlCheck.url, JSON.stringify(cleanChannels),
    mode, cleanTpl, targetStatus, interval, enabled ? 1 : 0, nowIso, perCheck
  );
  return hydrateFeed(db.prepare('SELECT * FROM rss_feeds WHERE id = ?').get(id), db);
}

function listRssFeeds(db, workspaceId) {
  const rows = db.prepare(
    `SELECT * FROM rss_feeds WHERE workspace_id = ? ORDER BY created_at DESC, id DESC`
  ).all(workspaceId);
  return rows.map((r) => hydrateFeed(r, db));
}

function updateRssFeed(db, id, patch = {}) {
  const existing = db.prepare('SELECT * FROM rss_feeds WHERE id = ?').get(id);
  if (!existing) return null;
  const updates = [];
  const params = [];

  if (Object.hasOwn(patch, 'name')) {
    const cleanName = typeof patch.name === 'string' ? patch.name.trim() : '';
    if (!cleanName || cleanName.length > 120) throw new Error('RSS feed name must be 1-120 characters.');
    updates.push('name = ?');
    params.push(cleanName);
  }
  if (Object.hasOwn(patch, 'url')) {
    const urlCheck = validateRssUrl(patch.url);
    if (!urlCheck.ok) throw new Error(urlCheck.error);
    updates.push('url = ?');
    params.push(urlCheck.url);
    // Another feed starts like a new one: its newest articles, not its whole past.
    if (urlCheck.url !== existing.url) updates.push("last_polled_at = NULL, last_error = ''");
  }
  if (Object.hasOwn(patch, 'channel_keys')) {
    const cleanChannels = normalizeChannelKeys(patch.channel_keys);
    if (!cleanChannels) throw new Error('channel_keys must be 1-20 valid platform names or platform:account keys.');
    updates.push('channel_keys_json = ?');
    params.push(JSON.stringify(cleanChannels));
  }
  if (Object.hasOwn(patch, 'mode')) {
    if (!ALLOWED_MODES.includes(patch.mode)) throw new Error(`mode must be one of: ${ALLOWED_MODES.join(', ')}`);
    updates.push('mode = ?');
    params.push(patch.mode);
  }
  if (Object.hasOwn(patch, 'template')) {
    if (typeof patch.template !== 'string' || !patch.template.trim() || patch.template.length > 2000) {
      throw new Error('template must be 1-2000 characters.');
    }
    updates.push('template = ?');
    params.push(patch.template);
  }
  if (Object.hasOwn(patch, 'target_status')) {
    if (!ALLOWED_TARGET_STATUSES.includes(patch.target_status)) {
      throw new Error('target_status must be draft or review.');
    }
    updates.push('target_status = ?');
    params.push(patch.target_status);
  }
  if (Object.hasOwn(patch, 'poll_interval_minutes')) {
    if (!Number.isInteger(patch.poll_interval_minutes) || patch.poll_interval_minutes < 15 || patch.poll_interval_minutes > 1440) {
      throw new Error('poll_interval_minutes must be an integer between 15 and 1440.');
    }
    updates.push('poll_interval_minutes = ?');
    params.push(patch.poll_interval_minutes);
  }
  if (Object.hasOwn(patch, 'max_items')) {
    updates.push('max_items = ?');
    params.push(checkMaxItems(patch.max_items));
  }
  if (Object.hasOwn(patch, 'enabled')) {
    if (typeof patch.enabled !== 'boolean') throw new Error('enabled must be a boolean.');
    updates.push('enabled = ?');
    params.push(patch.enabled ? 1 : 0);
  }
  if (!updates.length) throw new Error('Provide at least one field to update.');
  db.prepare(`UPDATE rss_feeds SET ${updates.join(', ')} WHERE id = ?`).run(...params, existing.id);
  return hydrateFeed(db.prepare('SELECT * FROM rss_feeds WHERE id = ?').get(existing.id), db);
}

function deleteRssFeed(db, id) {
  const res = db.prepare('DELETE FROM rss_feeds WHERE id = ?').run(id);
  return res.changes > 0;
}

async function fetchFeedXmlSafe(url, opts = {}) {
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  const lookupImpl = opts.lookupImpl || ((host, o) => dns.promises.lookup(host, o));
  const timeoutMs = Number.isFinite(Number(opts.timeoutMs)) ? Math.min(30000, Math.max(200, Number(opts.timeoutMs))) : DEFAULT_TIMEOUT_MS;

  const urlCheck = validateRssUrl(url);
  if (!urlCheck.ok) throw new Error(urlCheck.error);
  const dnsCheck = await verifyPublicDnsHost(urlCheck.url, lookupImpl);
  if (!dnsCheck.ok) throw new Error(dnsCheck.error);

  const res = await safeFetch(fetchImpl)(urlCheck.url, {
    method: 'GET',
    redirect: 'error',
    headers: {
      Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9',
      'User-Agent': 'OmniSocial-RSS-Poller/1.0',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res || !res.ok) {
    throw new Error(`Feed fetch failed with HTTP ${res ? res.status : 'unknown'}.`);
  }

  let xml = '';
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_XML_BYTES) {
          await reader.cancel().catch(() => {});
          throw new Error('Feed response exceeded 2 MiB safety cap.');
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
    }
    xml = Buffer.concat(chunks).toString('utf8');
  } else {
    xml = await res.text();
    if (Buffer.byteLength(xml, 'utf8') > MAX_XML_BYTES) {
      throw new Error('Feed response exceeded 2 MiB safety cap.');
    }
  }
  return xml;
}

async function pollFeedById(db, feedId, opts = {}) {
  const row = db.prepare('SELECT * FROM rss_feeds WHERE id = ?').get(feedId);
  if (!row) return null;
  const feed = hydrateFeed(row, db);
  const nowDate = opts.now instanceof Date ? opts.now : new Date();
  const nowIso = nowDate.toISOString();
  const maxItems = Math.min(feed.max_items, Number.isInteger(opts.maxItems) ? Math.max(1, opts.maxItems) : MAX_ITEMS_PER_POLL);
  const firstCheck = !row.last_polled_at || !db.prepare('SELECT 1 FROM rss_seen_items WHERE feed_id = ? LIMIT 1').get(feed.id);

  let parsed;
  try {
    const xml = await fetchFeedXmlSafe(feed.url, opts);
    parsed = parseFeedXml(xml);
  } catch (err) {
    const errMsg = String((err && err.message) || 'RSS poll failed.').slice(0, 500);
    db.prepare('UPDATE rss_feeds SET last_polled_at = ?, last_error = ? WHERE id = ?')
      .run(nowIso, errMsg, feed.id);
    return {
      ok: false,
      feed_id: feed.id,
      fetched: 0,
      imported: 0,
      skipped: 0,
      created_post_ids: [],
      error: errMsg,
    };
  }

  const createdPostIds = [];
  let imported = 0;
  let skipped = 0;

  const checkSeen = db.prepare('SELECT 1 FROM rss_seen_items WHERE feed_id = ? AND item_guid = ?');
  const markSeen = db.prepare('INSERT OR IGNORE INTO rss_seen_items (feed_id, item_guid, post_id, seen_at) VALUES (?, ?, ?, ?)');
  const insertPost = db.prepare(
    `INSERT INTO posts (
       user_id, platform, account, text, comment, media, date, time, status,
       workspace_id, author_id, post_type, timezone, platform_meta, creation_method,
       automation_id, sort_order
     ) VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, 'post', ?, '{}', 'rss', ?,
       (SELECT MIN(100000000, COALESCE(MAX(sort_order), -1) + 1) FROM posts WHERE workspace_id = ?))`
  );

  const channels = feed.channel_keys.length ? feed.channel_keys : ['Bluesky'];
  const postCountRow = db.prepare('SELECT COUNT(*) AS n FROM posts WHERE workspace_id = ?').get(feed.workspace_id);
  let currentWorkspacePosts = Number(postCountRow ? postCountRow.n : 0);

  let noRoom = false;
  for (const item of parsed.items) {
    const same = `${SAME_MARK}${crypto.createHash('sha256').update(`${item.title}|${item.link}`).digest('hex').slice(0, 32)}`;
    if (checkSeen.get(feed.id, item.guid) || (item.link && item.title && checkSeen.get(feed.id, same))) {
      skipped += 1;
      continue;
    }
    if (imported >= maxItems) {
      // The first check takes the newest articles and leaves the old ones alone for good.
      // Later, what does not fit into one check waits for the next.
      if (!firstCheck) break;
      markSeen.run(feed.id, item.guid, null, nowIso);
      continue;
    }
    if (currentWorkspacePosts + channels.length > 5000) {
      noRoom = true;
      break;
    }
    const baseText = renderRssTemplate(feed.template, item, feed.name);
    if (!baseText) {
      skipped += 1;
      continue;
    }
    const targetStatus = ALLOWED_TARGET_STATUSES.includes(feed.target_status) ? feed.target_status : 'draft';
    let firstPostId = null;

    for (const ck of channels) {
      const colon = ck.indexOf(':');
      const platform = colon > 0 ? ck.slice(0, colon) : ck;
      const account = colon > 0 ? ck.slice(colon + 1) : '';
      const spec = getChannelSpec(platform);
      const maxLen = (spec && spec.maxChars) || 3000;
      const trimmedText = baseText.length > maxLen ? `${baseText.slice(0, Math.max(1, maxLen - 1))}…` : baseText;
      const slot = findNextOpenSlot(db, {
        workspaceId: feed.workspace_id,
        channelKey: ck,
        platform,
        account,
        fromUtc: new Date(nowDate.getTime() + 60000),
      });
      const info = insertPost.run(
        feed.user_id,
        platform,
        account,
        trimmedText,
        item.image || '',
        slot.found ? slot.date : '',
        slot.found ? (slot.time || '09:00') : '',
        targetStatus,
        feed.workspace_id,
        feed.user_id,
        slot.timezone || 'Asia/Karachi',
        feed.id,
        feed.workspace_id
      );
      const postId = Number(info.lastInsertRowid);
      if (firstPostId === null) firstPostId = postId;
      createdPostIds.push(postId);
      currentWorkspacePosts += 1;
    }

    markSeen.run(feed.id, item.guid, firstPostId, nowIso);
    markSeen.run(feed.id, same, null, nowIso);
    imported += 1;

    enqueueWebhookEvent(db, {
      workspaceId: feed.workspace_id,
      eventType: 'rss.item_imported',
      idempotencySuffix: `${feed.id}:${crypto.createHash('sha256').update(item.guid).digest('hex').slice(0, 16)}`,
      now: nowDate,
      payload: {
        feed_id: feed.id,
        feed_name: feed.name,
        item_guid: item.guid,
        title: item.title,
        link: item.link,
        post_id: firstPostId,
        target_status: targetStatus,
      },
    });
  }

  const problem = noRoom ? 'This workspace has 5,000 posts, which is the limit. Delete some old ones first.' : '';
  db.prepare('UPDATE rss_feeds SET last_polled_at = ?, last_error = ? WHERE id = ?')
    .run(nowIso, problem, feed.id);

  return {
    ok: true,
    feed_id: feed.id,
    format: parsed.format,
    fetched: parsed.items.length,
    imported,
    skipped,
    created_post_ids: createdPostIds,
    error: problem,
  };
}

async function pollDueFeeds(db, opts = {}) {
  const nowDate = opts.now instanceof Date ? opts.now : new Date();
  let rows = [];
  try {
    rows = db.prepare('SELECT * FROM rss_feeds WHERE enabled = 1 ORDER BY id ASC').all();
  } catch {
    return { checked: 0, polled: 0, results: [] };
  }
  const results = [];
  for (const row of rows) {
    const intervalMs = Math.max(15, Number(row.poll_interval_minutes || 60)) * 60000;
    const lastMs = row.last_polled_at ? Date.parse(row.last_polled_at) : 0;
    if (lastMs && Number.isFinite(lastMs) && (nowDate.getTime() - lastMs) < intervalMs) {
      continue;
    }
    const res = await pollFeedById(db, row.id, opts);
    if (res) results.push(res);
  }
  return { checked: rows.length, polled: results.length, results };
}

module.exports = {
  ALLOWED_MODES,
  ALLOWED_TARGET_STATUSES,
  DEFAULT_TEMPLATE,
  parseFeedXml,
  renderRssTemplate,
  validateRssUrl,
  normalizeChannelKeys,
  fetchFeedXmlSafe,
  createRssFeed,
  listRssFeeds,
  updateRssFeed,
  deleteRssFeed,
  pollFeedById,
  pollDueFeeds,
};
