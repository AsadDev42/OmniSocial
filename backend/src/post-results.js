'use strict';

// Reads the numbers of published posts and accounts from the platform the account is connected to.
// A post's public link is only taken apart or compared with the account's own posts. It is never opened.

const crypto = require('node:crypto');
const { decryptToken } = require('./crypto-box');
const { postKey } = require('./meta-post-link');
const { refreshConnection, parseExpiry } = require('./connect-team');
const { runImmediate } = require('./sqlite-transactions');
const {
  normalizePostPlatform,
  normalizeAccountPlatform,
  toNullableInt,
  askForPost,
  findPostConnection,
  needsNewLogin,
  upsertPostMetrics,
  syncChannelAnalytics,
} = require('./live-analytics');

const HOUR_MS = 3600000;
const LIMITS = Object.freeze({
  posts: 25, // posts in one request
  accounts: 12, // accounts in one request
  hourly: 200, // reads for one workspace in an hour
  pauseMs: 300, // between two calls to a platform
  budgetMs: 20000, // after this time the rest waits for the next request
  listPages: 10, // pages of 50 posts looked through to find a link
});

// What each platform gives for a single post, by its own API pages. See docs/POST-NUMBERS.md.
const GIVES = Object.freeze({
  instagram: ['reach', 'saves'],
  'instagram-standalone': ['reach', 'saves'],
  facebook: ['reach', 'clicks'],
  linkedin: ['reach', 'saves', 'clicks'],
  linkedin_page: ['reach', 'clicks'],
  youtube: ['views'],
  tiktok: ['views'],
  'tiktok-business': ['reach'],
  threads: ['views'],
  x: ['views', 'saves', 'clicks'],
  pinterest: ['views', 'saves', 'clicks'],
  vk: ['views'],
});
const ONLY_REACTIONS = new Set(['reddit', 'tumblr', 'farcaster', 'dribbble']);
const LABELS = Object.freeze({
  instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', linkedin_page: 'LinkedIn', youtube: 'YouTube',
  tiktok: 'TikTok', threads: 'Threads', x: 'X', pinterest: 'Pinterest', gbp: 'Google Business Profile', vk: 'VK',
  reddit: 'Reddit', tumblr: 'Tumblr', farcaster: 'Farcaster', dribbble: 'Dribbble',
});
const ID_SHAPE = Object.freeze({
  instagram: /^\d{10,25}$/,
  facebook: /^\d{5,25}_\d{5,25}$/,
  linkedin: /^urn:li:(?:share|ugcPost):\d{5,25}$/,
  linkedin_page: /^urn:li:(?:share|ugcPost):\d{5,25}$/,
  youtube: /^[A-Za-z0-9_-]{11}$/,
  tiktok: /^\d{15,25}$/,
  threads: /^\d{10,25}$/,
  x: /^\d{5,25}$/,
  pinterest: /^\d{10,25}$/,
  vk: /^-?\d{1,20}_\d{1,20}$/,
});
const LINK_HOSTS = Object.freeze({
  instagram: /^(?:(?:www|m)\.)?instagram\.com$/,
  facebook: /^(?:(?:(?:www|m|web|business)\.)?facebook\.com|fb\.watch|fb\.me)$/,
  linkedin: /^(?:[a-z]{2,3}\.)?linkedin\.com$/,
  linkedin_page: /^(?:[a-z]{2,3}\.)?linkedin\.com$/,
  youtube: /^(?:(?:(?:www|m|music)\.)?youtube\.com|youtu\.be)$/,
  tiktok: /^(?:(?:www|m|vm|vt)\.)?tiktok\.com$/,
  threads: /^(?:www\.)?threads\.(?:net|com)$/,
  x: /^(?:(?:www|mobile|m)\.)?(?:x|twitter)\.com$/,
  pinterest: /^(?:(?:[a-z]{2,3}\.)?pinterest\.(?:com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})|pin\.it)$/,
  vk: /^(?:(?:www|m)\.)?vk\.(?:com|ru)$/,
});
// These platforms do not show their own post ID in the link, so the account's posts are looked through.
const LISTS = Object.freeze({
  instagram: { base: 'https://graph.facebook.com/v21.0', path: 'media', link: 'permalink' },
  'instagram-standalone': { base: 'https://graph.instagram.com/v21.0', path: 'media', link: 'permalink' },
  facebook: { base: 'https://graph.facebook.com/v21.0', path: 'published_posts', link: 'permalink_url' },
  threads: { base: 'https://graph.threads.net/v1.0', path: 'threads', link: 'permalink' },
});

const READS_SQL = `
CREATE TABLE IF NOT EXISTS analytics_reads (
  workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  read_key TEXT NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
  external_id TEXT NOT NULL DEFAULT '',
  basis TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'waiting',
  reason TEXT NOT NULL DEFAULT '',
  numbers_json TEXT NOT NULL DEFAULT '{}',
  read_at TEXT,
  checked_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, read_key)
);`;

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const digest = (...parts) => crypto.createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 32);
const parseNumbers = (raw) => { try { const v = JSON.parse(raw); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} or ${list[list.length - 1]}` : list[0] || '');
const nameOf = (platform, raw) => LABELS[platform] || String(raw || 'this platform').slice(0, 40);
const keyOf = (conn, platform) => (['instagram-standalone', 'tiktok-business'].includes(conn.provider) ? conn.provider : platform);

const STEP_OF = Object.freeze({ reconnect: 'connect', permission: 'connect', not_found: 'link' });

/** What is missing even when the platform answers, in one sentence. */
function missingNote(gives, name) {
  if (!gives) return '';
  const missing = ['reach', 'saves', 'clicks'].filter((k) => !gives.includes(k));
  if (!missing.length) return '';
  return `${name} does not give ${words(missing)} for a post${gives.includes('views') && missing.includes('reach') ? ', but it gives views' : ''}.`;
}

function parseLink(raw) {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > 500) return null;
  try {
    const u = new URL(raw.trim());
    return /^https?:$/.test(u.protocol) && !u.username && !u.password && !u.port ? u : null;
  } catch { return null; }
}

/** The platform's own ID when the link carries it. '' when it does not. */
function idFromLink(platform, u) {
  const path = u.pathname;
  const first = (re) => { const m = re.exec(path); return m ? m[1] : ''; };
  switch (platform) {
    case 'youtube': {
      const id = u.hostname === 'youtu.be' ? path.split('/')[1] || ''
        : u.searchParams.get('v') || first(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})/);
      return ID_SHAPE.youtube.test(id) ? id : '';
    }
    case 'tiktok': return first(/^\/@[^/]+\/(?:video|photo)\/(\d{15,25})/);
    case 'x': return first(/\/status(?:es)?\/(\d{5,25})/);
    case 'pinterest': return first(/^\/pin\/(?:[^/]*--)?(\d{10,25})/);
    case 'vk': return first(/\/wall(-?\d{1,20}_\d{1,20})/) || (/^wall(-?\d{1,20}_\d{1,20})/.exec(u.searchParams.get('w') || '') || [])[1] || '';
    case 'linkedin':
    case 'linkedin_page': {
      let text = path;
      try { text = decodeURIComponent(path); } catch { /* the plain path is used */ }
      const m = /(?:urn:li:|[-_])(share|ugcPost)[:-](\d{5,25})/.exec(text);
      return m ? `urn:li:${m[1]}:${m[2]}` : '';
    }
    default: return '';
  }
}

const listKey = (platform, link) => (platform === 'threads'
  ? (/\/(?:post|t)\/([A-Za-z0-9_-]{5,80})/.exec(link.pathname) || [])[1] || ''
  : postKey(platform === 'instagram' ? 'Instagram' : 'Facebook Page', link.href));

/** Turns a refusal into one of our own reasons. The platform's own error text is never passed on. */
function refusal(answer, name) {
  const text = String(answer.error || '');
  if (/not enough viewers/i.test(text)) return { status: 'no_numbers', reason: `${name} shows numbers only after enough people have seen the post.` };
  if (answer.code === 'rate_limited' || answer.status === 429) {
    return { status: 'try_later', reason: `${name} asked OmniSocial to wait. It is tried again in an hour.`, stop: true };
  }
  if (needsNewLogin(answer)) return { status: 'reconnect', reason: `The login of this ${name} account has ended. Connect it again.`, step: 'connect', stop: true };
  if (answer.code === 'invalid_post' || answer.status === 404 || /does not exist|not found|cannot be found|no longer available/i.test(text)) {
    return { status: 'not_found', reason: `${name} did not find this post in the connected account. Check the link and the account.`, step: 'link' };
  }
  if (answer.status === 403 || /permission|scope|not authorized|unauthorized|access denied|\(#(?:10|200)\)/i.test(text)) {
    return { status: 'permission', reason: `${name} did not give permission to read post numbers. Connect the account again and allow insights. The app may also need ${name}'s approval.`, step: 'connect', stop: true };
  }
  return { status: 'try_later', reason: `${name} did not answer. It is tried again in an hour.` };
}

function createPostResults(db, deps = {}) {
  db.exec(READS_SQL);
  const { encryptionKey = null, adapters = null, adapterResolver = null, lookupImpl = null } = deps;
  const env = deps.env || process.env;
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const limits = { ...LIMITS, ...(deps.resultLimits || {}) };
  const hourly = new Map();

  const saved = db.prepare('SELECT * FROM analytics_reads WHERE workspace_id = ? AND read_key = ?');
  // Two people opening Analytics at once must not ask twice, so the read is claimed first.
  const claim = db.prepare(`INSERT INTO analytics_reads (workspace_id, read_key, user_id, post_id, basis, checked_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(workspace_id, read_key) DO UPDATE SET checked_at = excluded.checked_at, basis = excluded.basis
      WHERE analytics_reads.checked_at <= ? OR analytics_reads.basis != excluded.basis
        OR (analytics_reads.status = 'waiting' AND analytics_reads.checked_at <= ?)`);
  const finish = db.prepare(`UPDATE analytics_reads SET external_id = ?, status = ?, reason = ?, numbers_json = ?, read_at = COALESCE(?, read_at)
    WHERE workspace_id = ? AND read_key = ?`);
  const connectionsOf = (workspaceId) => db.prepare(
    `SELECT * FROM social_connections WHERE workspace_id = ? AND disabled = 0 AND sync_paused = 0 AND status IN ('connected', 'reconnect_needed') ORDER BY id`
  ).all(workspaceId);

  // Counts every read of a workspace in the running hour.
  function mayAsk(workspaceId, nowMs) {
    const h = hourly.get(workspaceId);
    if (!h || nowMs - h.start >= HOUR_MS || nowMs < h.start) { hourly.set(workspaceId, { start: nowMs, count: 1 }); return true; }
    if (h.count >= limits.hourly) return false;
    h.count += 1;
    return true;
  }

  // Google's logins last one hour, so a login that is about to end is renewed first.
  async function liveConnection(conn, userId, now) {
    const ends = parseExpiry(conn.token_expires_at);
    if (!ends || ends.getTime() - now.getTime() > 300000) return conn;
    try { await refreshConnection(db, conn, { key: encryptionKey, fetchImpl, env, actorUserId: userId }); } catch { /* the old login is tried */ }
    return db.prepare('SELECT * FROM social_connections WHERE id = ?').get(conn.id) || conn;
  }

  /** Looks for a link in the account's own newest posts. The list is kept for the other posts of this request. */
  async function findInAccount(run, conn, platform, link, token) {
    const key = listKey(platform, link);
    if (!key) return { unclear: true };
    const spec = LISTS[keyOf(conn, platform)];
    const account = String(conn.external_account_id || (platform === 'threads' ? 'me' : ''));
    if (!spec || !/^[A-Za-z0-9._-]{1,64}$/.test(account)) return { answer: { code: 'invalid_config' } };
    if (!run.lists.has(conn.id)) run.lists.set(conn.id, { ids: new Map(), after: '', pages: 0, done: false });
    const list = run.lists.get(conn.id);
    const hit = () => list.ids.get(key) || (platform === 'facebook' && /^\d+$/.test(key) ? [...list.ids.values()].find((id) => id.endsWith(`_${key}`)) : '');
    while (!hit() && !list.done && list.pages < limits.listPages) {
      const url = new URL(`${spec.base}/${encodeURIComponent(account)}/${spec.path}`);
      url.searchParams.set('fields', `id,${spec.link}`);
      url.searchParams.set('limit', '50');
      if (list.after) url.searchParams.set('after', list.after);
      await run.pause();
      let res; let data = null;
      try {
        res = await fetchImpl(url.href, { method: 'GET', redirect: 'error', headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10000) });
        data = await res.json().catch(() => null);
      } catch { return { answer: { code: 'network_error' } }; }
      if (!res.ok || !data || !Array.isArray(data.data)) {
        const code = Number(data && data.error && data.error.code);
        return { answer: {
          code: code === 190 || code === 102 ? 'auth_expired' : [4, 17, 32, 613].includes(code) ? 'rate_limited' : 'upstream_error',
          status: res.status,
          error: [10, 200].includes(code) ? 'permission' : '',
        } };
      }
      for (const row of data.data) {
        const id = String((row && row.id) || '');
        const own = parseLink(row && row[spec.link]);
        const ownKey = own && listKey(platform, own);
        if (ownKey && ID_SHAPE[platform].test(id)) list.ids.set(ownKey, id);
      }
      list.pages += 1;
      // Only the cursor is used: the ready-made next address is not followed.
      list.after = data.paging && data.paging.next ? String((data.paging.cursors && data.paging.cursors.after) || '') : '';
      if (!list.after) list.done = true;
    }
    return hit() ? { id: hit() } : {};
  }

  // The link the publishing service gave back when OmniSocial published the post.
  function publishedLink(postId) {
    if (!postId) return '';
    const row = db.prepare("SELECT detail FROM publish_queue WHERE post_id = ? AND state = 'published' ORDER BY id DESC LIMIT 1").get(postId);
    const m = row && /\| provider_post_url: (https?:\/\/\S+)/.exec(row.detail || '');
    return m ? m[1] : '';
  }

  async function readOne(run, item) {
    const { workspaceId, userId, now } = run;
    const base = { ref: item.ref, id: item.id || null, platform: item.platform, numbers: {}, read_at: null, note: '', step: '' };
    const say = (status, reason, extra = {}) => ({ ...base, status, reason, ...extra });

    let post = null;
    if (item.id) {
      post = db.prepare('SELECT * FROM posts WHERE id = ?').get(item.id);
      if (!post || (post.workspace_id === null ? post.user_id !== userId : post.workspace_id !== workspaceId)) {
        // A sync can give a personal post a new number on the server. Then only what the app sent counts.
        if (!item.platform) return say('not_found', 'This post is not in this workspace on the server.');
        post = null;
        base.id = null;
      }
    }
    // The person's own app knows a personal post best. A team post is what the server has.
    const team = post && post.workspace_id !== null;
    const known = team ? post : item;
    if (team && post.status !== 'posted') return say('not_posted', 'This post is not marked as posted yet.');
    const rawPlatform = known.platform;
    const platform = normalizePostPlatform(rawPlatform);
    const name = nameOf(platform, rawPlatform);
    base.platform = rawPlatform;
    base.from = name;
    if (platform === 'gbp') return say('not_supported', 'Google stopped giving numbers for single posts in 2023. Type them in.');
    if (ONLY_REACTIONS.has(platform)) return say('not_supported', `${name} gives no reach, saves or clicks for a post. Type them in.`);
    if (!platform || !GIVES[platform]) return say('not_supported', `OmniSocial cannot read numbers from ${name}. Type them in.`);

    const release = (post && db.prepare('SELECT * FROM post_releases WHERE post_id = ?').get(post.id)) || {};
    const rows = run.connections.filter((c) => normalizePostPlatform(c.platform) === platform);
    const { conn: found, several } = findPostConnection(rows, {
      account: known.account, connectionId: release.connection_id, externalAccountId: release.external_account_id,
    });
    if (several) return say('choose_account', `More than one ${name} account is connected. Choose the account of this post.`, { step: 'account' });
    if (!found) return say('not_connected', `Connect this ${name} account, then its numbers come in by themselves.`, { step: 'connect' });
    if (found.status !== 'connected') return say('reconnect', `The login of this ${name} account has ended. Connect it again.`, { step: 'connect' });
    if (!found.access_token_enc) {
      return say('not_connected', `This account posts through a publishing service, which does not pass on post numbers. Connect ${name} directly.`, { step: 'connect' });
    }
    const gives = GIVES[keyOf(found, platform)];
    base.note = missingNote(gives, name);
    if (run.stopped.has(found.id)) return { ...base, ...run.stopped.get(found.id) };

    const published = publishedLink(post && post.id);
    const links = [published, item.live_url].map(parseLink).filter(Boolean);
    if (published && !item.live_url) base.live_url = published;
    const link = links.find((u) => LINK_HOSTS[platform].test(u.hostname.toLowerCase())) || null;
    let externalId = [post && post.release_id, release.provider_post_id].map((v) => String(v || '').trim()).find((v) => ID_SHAPE[platform].test(v))
      || (link ? idFromLink(platform, link) : '');
    if (!externalId && !link) {
      return links.length ? say('link_wrong', `The saved link is not a link to a ${name} post.`, { step: 'link' })
        : say('link_missing', 'The link of the live post is missing. Add it, then the numbers come in.', { step: 'link' });
    }
    if (!externalId && (!LISTS[platform] || !listKey(platform, link))) {
      return say('link_unclear', platform.startsWith('linkedin')
        ? 'This LinkedIn link does not carry the number LinkedIn needs to find the post. Type the numbers in.'
        : 'This link does not show which post it is. Open the post and copy its full link.', platform.startsWith('linkedin') ? {} : { step: 'link' });
    }
    const date = String(known.date || '');
    if (platform === 'pinterest' && /^\d{4}-\d{2}-\d{2}$/.test(date) && now.getTime() - Date.parse(date) > 89 * 86400000) {
      return say('too_old', 'Pinterest only looks back 90 days, so this pin is not read any more.');
    }

    const readKey = post ? `p${post.id}` : `u${userId}:${digest(platform, externalId || link.href)}`;
    // A new link or a new login may be tried at once.
    const target = digest(externalId || link.href);
    const basis = `${target}:${digest(found.id, found.connected_at, found.scopes)}`;
    const show = (row, extra = {}) => ({
      ...base, status: row.status, reason: row.reason, numbers: parseNumbers(row.numbers_json), read_at: row.read_at, checked_at: row.checked_at, ...extra,
      step: STEP_OF[row.status] || '',
    });
    const before = saved.get(workspaceId, readKey);
    const cutoff = new Date(now.getTime() - HOUR_MS).toISOString();
    const stale = new Date(now.getTime() - 120000).toISOString();
    const samePost = Boolean(before && before.basis.startsWith(`${target}:`));
    const old = samePost ? before.numbers_json : '{}';
    if (samePost && before.basis === basis && before.checked_at > cutoff && !(before.status === 'waiting' && before.checked_at <= stale)) {
      return before.status === 'waiting' ? say('waiting', 'OmniSocial is reading this post now.') : show(before);
    }
    if (Date.now() - run.startedAt > limits.budgetMs) { run.more = true; return say('later', 'This post is read next.'); }
    if (!mayAsk(workspaceId, now.getTime())) {
      return say('limit', `OmniSocial reads at most ${limits.hourly} posts in an hour. This one is read later.`);
    }
    if (!claim.run(workspaceId, readKey, team ? null : userId, post ? post.id : null, basis, now.toISOString(), cutoff, stale).changes) {
      return say('waiting', 'OmniSocial is reading this post now.');
    }

    let conn = found;
    if (!externalId && samePost) externalId = before.external_id;
    const end = ({ status, reason, stop, step = '' }) => {
      // Numbers of an earlier read stay. Only the reason changes.
      finish.run(externalId, status, reason, old, null, workspaceId, readKey);
      if (stop) run.stopped.set(conn.id, { status, reason, step });
      return { ...show(saved.get(workspaceId, readKey)), step };
    };
    conn = await liveConnection(found, userId, now);
    const token = conn.status === 'connected' ? decryptToken(conn.access_token_enc, encryptionKey) : null;
    if (!token) return end(refusal({ code: 'auth_expired' }, name));
    if (!externalId) {
      const looked = await findInAccount(run, conn, platform, link, token);
      if (looked.answer) return end(refusal(looked.answer, name));
      if (!looked.id) {
        return end({ status: 'not_found', step: 'link', reason: `This post was not found in the latest posts of ${conn.handle || `the connected ${name} account`}. Check the link and the account.` });
      }
      externalId = looked.id;
    }
    await run.pause();
    const answer = await askForPost({
      conn, platform, externalId, workspaceId, postId: post ? post.id : null, accessToken: token,
      adapters, adapterResolver, fetchImpl, lookupImpl, now,
    });
    run.verifyActor();
    if (answer.code === 'no_adapter') return end({ status: 'not_supported', reason: `OmniSocial cannot read numbers from ${name}. Type them in.` });
    if (!answer.ok) return end(refusal(answer, name));

    const m = answer.metrics;
    const numbers = {};
    for (const [field, value] of Object.entries({
      reach: m.reach, saves: m.saves ?? m.bookmarks, clicks: m.clicks, views: m.views ?? m.impressions, likes: m.likes, comments: m.comments, shares: m.shares ?? m.reposts,
    })) {
      const n = toNullableInt(value);
      if (n !== null) numbers[field] = n;
    }
    if (!['reach', 'saves', 'clicks', 'views'].some((k) => numbers[k] !== undefined)) {
      if (answer.insights) return end(refusal(answer.insights, name));
      return end({ status: 'no_numbers', reason: platform === 'facebook'
        ? 'Facebook gave no numbers for this post. New posts can take a day. If this stays, the login is missing the read_insights permission.'
        : `${name} gave no numbers for this post. New posts can take up to two days, and the post must belong to the connected account.` });
    }

    const readAt = now.toISOString();
    return runImmediate(db, 'post_results', () => {
      // The account can be removed or changed while the platform answers.
      const still = db.prepare('SELECT status, disabled, sync_paused, external_account_id FROM social_connections WHERE id = ? AND workspace_id = ?').get(conn.id, workspaceId);
      const row = post ? db.prepare('SELECT * FROM posts WHERE id = ?').get(post.id) : null;
      if (!still || still.status !== 'connected' || still.disabled || still.sync_paused || still.external_account_id !== conn.external_account_id
          || (post && (!row || row.workspace_id !== post.workspace_id || (team && row.status !== 'posted')))) {
        return end({ status: 'try_later', reason: 'The account or the post changed while the numbers were read. Try again later.' });
      }
      finish.run(externalId, 'read', '', JSON.stringify({ ...parseNumbers(old), ...numbers }), readAt, workspaceId, readKey);
      // A personal post is written by the person's own app and comes here with the next sync.
      if (team) {
        upsertPostMetrics(db, workspaceId, row.id, { ...m, platform, connection_id: conn.id, external_post_id: externalId, source: 'live_adapter' }, { now });
        const next = ['reach', 'saves', 'clicks'].map((k) => numbers[k] ?? row[`result_${k}`]);
        if (next[0] !== row.result_reach || next[1] !== row.result_saves || next[2] !== row.result_clicks) {
          db.prepare('UPDATE posts SET result_reach = ?, result_saves = ?, result_clicks = ? WHERE id = ?').run(...next, row.id);
        }
      }
      return show(saved.get(workspaceId, readKey));
    });
  }

  function startRun({ workspaceId, userId, now, verifyActor = () => {} }) {
    let asked = false;
    return {
      workspaceId, userId, now, verifyActor, startedAt: Date.now(), more: false, lists: new Map(), stopped: new Map(),
      connections: connectionsOf(workspaceId),
      pause: async () => { if (asked && limits.pauseMs) await sleep(limits.pauseMs); asked = true; },
    };
  }

  async function refreshPosts({ workspaceId, userId, items, now = new Date(), verifyActor }) {
    const run = startRun({ workspaceId, userId, now, verifyActor });
    const posts = [];
    for (const item of items) posts.push(await readOne(run, item));
    return { posts, more: run.more };
  }

  /** What was read before, for people who may look but not refresh. */
  function savedPosts({ workspaceId, userId }) {
    return db.prepare(`SELECT r.*, p.platform AS platform FROM analytics_reads r JOIN posts p ON p.id = r.post_id
      WHERE r.workspace_id = ? AND r.read_at IS NOT NULL AND (p.workspace_id = r.workspace_id OR (p.workspace_id IS NULL AND p.user_id = ?))
      ORDER BY r.read_at DESC LIMIT 500`).all(workspaceId, userId).map((row) => {
      const platform = normalizePostPlatform(row.platform);
      const name = nameOf(platform, row.platform);
      return { ref: null, id: row.post_id, platform: row.platform, from: name, status: row.reason ? row.status : 'read', reason: row.reason, step: STEP_OF[row.status] || '',
        note: missingNote(GIVES[platform], name), numbers: parseNumbers(row.numbers_json), read_at: row.read_at, checked_at: row.checked_at };
    });
  }

  // Reach and engagement of the last seven days, like the numbers people type in once a week.
  function weekRecord(conn, platform, totals, date) {
    const followers = toNullableInt(totals.followers);
    // LinkedIn counts the people of each day, so its sum over a week is not the reach of the week.
    const reach = platform === 'linkedin_page' ? null : toNullableInt(totals.reach);
    // TikTok gives the likes of all time, not of the week.
    const parts = platform === 'tiktok' && conn.provider !== 'tiktok-business' ? []
      : [totals.likes, totals.comments, totals.shares, totals.saves].map(toNullableInt).filter((n) => n !== null);
    const engagement = toNullableInt(totals.engagements) ?? (parts.length ? parts.reduce((a, b) => a + b, 0) : null);
    return { platform: conn.platform, account: conn.handle || '', date, followers, reach, engagement };
  }

  async function refreshAccounts({ workspaceId, userId, now = new Date(), date, verifyActor }) {
    const run = startRun({ workspaceId, userId, now, verifyActor });
    const cutoff = new Date(now.getTime() - HOUR_MS).toISOString();
    const accounts = [];
    const readable = run.connections.filter((c) => c.access_token_enc && normalizeAccountPlatform(c.platform)).slice(0, limits.accounts);
    for (const first of readable) {
      const platform = normalizeAccountPlatform(first.platform);
      const name = nameOf(platform, first.platform);
      const base = { connection_id: first.id, platform: first.platform, account: first.handle || '', from: name, record: null };
      if (first.status !== 'connected') { accounts.push({ ...base, status: 'reconnect', reason: `The login of ${first.handle || `your ${name} account`} has ended. Connect it again.`, step: 'connect' }); continue; }
      const readKey = `a:${first.id}`;
      const basis = digest(first.connected_at, first.scopes);
      const before = saved.get(workspaceId, readKey);
      if (before && before.basis === basis && before.checked_at > cutoff) {
        const record = parseNumbers(before.numbers_json);
        accounts.push({ ...base, status: before.status, reason: before.reason, read_at: before.read_at, record: record.date ? record : null });
        continue;
      }
      if (Date.now() - run.startedAt > limits.budgetMs) { run.more = true; break; }
      if (!mayAsk(workspaceId, now.getTime())
          || !claim.run(workspaceId, readKey, null, null, basis, now.toISOString(), cutoff, cutoff).changes) continue;
      await run.pause();
      const conn = await liveConnection(first, userId, now);
      let result;
      try {
        result = await syncChannelAnalytics(db, workspaceId, conn.id, { period: 7, adapters, adapterResolver, encryptionKey, fetchImpl, lookupImpl, now, verifyActor: run.verifyActor });
      } catch (err) {
        if (err && err.status === 403) throw err;
        result = { status: 'upstream_error' };
      }
      const record = result.totals ? weekRecord(conn, platform, result.totals, date) : null;
      const usable = record && (record.followers !== null || record.reach !== null || record.engagement !== null);
      const why = usable ? { status: 'read', reason: '' }
        : result.status === 'reconnect_needed' ? refusal({ code: 'auth_expired' }, name)
          : result.status === 'upstream_error' ? refusal({ code: result.code || 'upstream_error', status: result.upstream_status, error: result.boundary_reason }, name)
            : { status: 'no_numbers', reason: `${name} gave no numbers for this account.` };
      finish.run('', why.status, why.reason, usable ? JSON.stringify(record) : (before ? before.numbers_json : '{}'), usable ? now.toISOString() : null, workspaceId, readKey);
      accounts.push({ ...base, status: why.status, reason: why.reason, step: why.step || '', read_at: usable ? now.toISOString() : before && before.read_at, record: usable ? record : null });
    }
    return { accounts, more: run.more };
  }

  return { refreshPosts, savedPosts, refreshAccounts, limits };
}

module.exports = { createPostResults, idFromLink, parseLink, GIVES, LIMITS };
