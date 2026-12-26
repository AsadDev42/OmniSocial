'use strict';

// The report of Analytics, built on the server for the weekly or monthly mail.
// Same numbers, same words and same order as the page people print (anContext, anSentence and anPaper in app.js).
// If you change a sentence there, change it here too. The test mail-report.test.js runs both on the same data.

const { createPostResults } = require('./post-results');
const { normalizeAccountPlatform } = require('./live-analytics');
const { zonedToday, addDaysToIsoDate, normalizeTimeZone, effectiveText } = require('./scheduler');
const { plain } = require('./mail-layout');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const NAMES = Object.freeze({ instagram: 'Instagram', facebook: 'Facebook Page', linkedin: 'LinkedIn Profile', linkedin_page: 'LinkedIn Page', youtube: 'YouTube', tiktok: 'TikTok', threads: 'Threads', x: 'X (Twitter)', pinterest: 'Pinterest' });
const FOOT = 'Account numbers are the latest ones logged for each account. Posts are the ones marked Posted.';

const num = (n) => Number(n || 0).toLocaleString('en');
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const norm = (a) => String(a || '').trim().replace(/^@+/, '').normalize('NFC').toLowerCase();
const percent = (part, whole) => Math.round(part / whole * 1000) / 10; // one digit after the point

/** Posts and numbers without a workspace are the person's own. They belong to the first workspace that person has. */
function isHome(db, ws) {
  const first = db.prepare(`SELECT MIN(w.id) id FROM workspaces w JOIN workspace_members m ON m.workspace_id = w.id AND m.user_id = w.owner_id AND m.status = 'active'
    WHERE w.owner_id = ?`).get(ws.owner_id).id;
  return first === ws.id;
}

/* What the server knows about the accounts: typed or synced numbers, the numbers it read itself, and daily followers. */
function accountRows(db, ws, home, results) {
  const groups = new Map();
  const add = (platform, account, row, fill) => {
    const name = String(platform || '').trim();
    if (!name || !/^\d{4}-\d\d-\d\d$/.test(row.date)) return;
    const key = `${name}|${norm(account)}`;
    if (!groups.has(key)) groups.set(key, { platform: name, account: String(account || '').trim(), rows: new Map() });
    const rows = groups.get(key).rows;
    if (!fill || !rows.has(row.date)) rows.set(row.date, { date: row.date, followers: row.followers ?? null, reach: +row.reach || 0, engagement: +row.engagement || 0 });
  };
  if (home) for (const r of db.prepare('SELECT platform, account, date, followers, reach, engagement FROM stats WHERE user_id = ? ORDER BY id').all(ws.owner_id)) add(r.platform, r.account, r);
  for (const r of results.accounts) add(r.platform, r.account, r, true);
  // The reach of a snapshot can cover a day or a month, so only its followers are used.
  const snaps = db.prepare(`SELECT s.platform, s.account_handle, s.snapshot_date, s.followers, c.platform AS own FROM analytics_channel_snapshots s
    LEFT JOIN social_connections c ON c.id = s.connection_id WHERE s.workspace_id = ? AND s.followers IS NOT NULL ORDER BY s.snapshot_date`).all(ws.id);
  for (const r of snaps) {
    const same = [...groups.values()].find((g) => normalizeAccountPlatform(g.platform) === normalizeAccountPlatform(r.platform) && norm(g.account) === norm(r.account_handle));
    add(same ? same.platform : r.own || NAMES[normalizeAccountPlatform(r.platform)] || r.platform, r.account_handle, { date: r.snapshot_date, followers: r.followers }, true);
  }
  const all = [...groups.values()].map((g) => ({ ...g, rows: [...g.rows.values()].sort((a, b) => (a.date < b.date ? -1 : 1)) }));
  const named = new Set(all.filter((g) => norm(g.account)).map((g) => g.platform));
  return all.filter((g) => norm(g.account) || !named.has(g.platform));
}

const known = new WeakMap();
function storedResults(db, ws) {
  if (!known.has(db)) known.set(db, createPostResults(db));
  const posts = new Map(known.get(db).savedPosts({ workspaceId: ws.id, userId: ws.owner_id }).map((r) => [r.id, r.numbers || {}]));
  const accounts = db.prepare("SELECT numbers_json FROM analytics_reads WHERE workspace_id = ? AND read_key LIKE 'a:%' AND read_at IS NOT NULL").all(ws.id)
    .map((r) => { try { return JSON.parse(r.numbers_json); } catch { return {}; } }).filter((r) => r && r.platform && r.date);
  return { posts, accounts };
}

/* 0 in reach and engagement means "not entered" and is never read as a drop. */
const HAS = { followers: (r) => r.followers !== null, reach: (r) => r.reach > 0 };
const asOf = (g, day, field) => { let found = null; for (const r of g.rows) { if (r.date > day) break; if (HAS[field](r)) found = r; } return found; };
const was = (g, field, before, now) => asOf(g, before, field) || (() => { const first = g.rows.find(HAS[field]); return first && first !== now ? first : null; })();

/* Change of the same accounts on both sides, so a new account is never shown as growth. */
function change(groups, field, today, before) {
  let cur = null, base = 0, now = 0, compared = 0, logged = 0;
  for (const g of groups) {
    const r = asOf(g, today, field);
    if (!r) continue;
    cur = (cur || 0) + (+r[field] || 0);
    if (r.date > before) logged++;
    const old = was(g, field, before, r);
    if (!old) continue;
    compared++; base += +old[field] || 0; now += +r[field] || 0;
  }
  const real = compared && logged;
  return { cur, logged, diff: real ? now - base : null, pct: real && base >= 20 && Math.abs(now - base) < base * 3 ? percent(Math.abs(now - base), base) : null }; // from 1 to 15 is 14 more, not 1400%
}
function rate(groups, today, before) {
  let e = 0, r = 0, e0 = 0, r0 = 0, e1 = 0, r1 = 0, logged = 0;
  for (const g of groups) {
    const now = asOf(g, today, 'reach');
    if (!now) continue;
    e += now.engagement; r += now.reach;
    if (now.date > before) logged++;
    const old = was(g, 'reach', before, now);
    if (!old) continue;
    e0 += old.engagement; r0 += old.reach; e1 += now.engagement; r1 += now.reach;
  }
  return { cur: r ? percent(e, r) : null, diff: r0 && r1 && logged ? percent(e1 / r1 - e0 / r0, 1) : null };
}
/* The followers of all accounts on the days something was logged, at most six of them, the first and the last included. */
function followerDays(groups, from, to) {
  const days = [...new Set(groups.flatMap((g) => g.rows.filter((r) => HAS.followers(r) && r.date >= from && r.date <= to).map((r) => r.date)))].sort();
  const picked = days.length <= 6 ? days : Array.from({ length: 6 }, (_, i) => days[Math.round(i * (days.length - 1) / 5)]);
  return picked.map((day) => [day, groups.reduce((sum, g) => sum + (+(asOf(g, day, 'followers') || {}).followers || 0), 0)]);
}

function sentence(c) {
  const you = [], n = c.done.length, f = c.followers, r = c.reach;
  if (n || c.earlier) you.push(`published ${count(n, 'post', 'posts')} (${c.earlier} in the ${c.days} days before)`);
  if (f.diff !== null) you.push(f.diff ? `${f.diff > 0 ? 'gained' : 'lost'} ${num(Math.abs(f.diff))}${Math.abs(f.diff) === 1 ? ' follower' : ' followers'}` : 'kept the same number of followers');
  const reach = r.diff !== null && r.pct !== null ? (r.diff ? `weekly reach went ${r.diff > 0 ? 'up' : 'down'} by ${r.pct}%` : 'weekly reach stayed the same') : '';
  const when = `In the last ${c.days} days`;
  if (you.length) return `${when} you ${you.join(reach ? ', ' : ' and ')}${reach ? `${you.length > 1 ? ',' : ''} and your ${reach}` : ''}.`;
  if (reach) return `${when} your ${reach}.`;
  return f.logged ? `${when} you logged your first account numbers.` : `Nothing was published or logged in the last ${c.days} days.`;
}

/**
 * The report of one workspace for the last 7 days (weekly) or 30 days (monthly).
 * ws is its row in workspaces. brand is the name on top.
 */
function buildReport(db, ws, { cadence = 'weekly', brand = '', timeZone = '', now = new Date() } = {}) {
  const today = zonedToday(normalizeTimeZone(timeZone) || 'Asia/Karachi', now), days = cadence === 'monthly' ? 30 : 7;
  const start = addDaysToIsoDate(today, -(days - 1)), before = addDaysToIsoDate(today, -days), prevFrom = addDaysToIsoDate(today, -(2 * days - 1));
  const day = (d, year) => `${+d.slice(8)} ${MONTHS[+d.slice(5, 7) - 1]}${year || d.slice(0, 4) !== today.slice(0, 4) ? ` ${d.slice(0, 4)}` : ''}`;
  const home = isHome(db, ws), results = storedResults(db, ws), groups = accountRows(db, ws, home, results);
  const posted = db.prepare(`SELECT * FROM posts WHERE status = 'posted' AND date BETWEEN ? AND ?
    AND (workspace_id = ?${home ? ' OR (workspace_id IS NULL AND user_id = ?)' : ''}) ORDER BY date, id`).all(prevFrom, today, ws.id, ...(home ? [ws.owner_id] : []));
  const done = posted.filter((p) => p.date >= start).map((p) => {
    // A number on the post wins: it was typed, or it was read and saved there.
    const read = results.posts.get(p.id) || {}, of = (k) => +p[`result_${k}`] || +read[k] || 0;
    return { platform: p.platform, date: p.date, text: plain(effectiveText(p), 80), reach: of('reach'), saves: of('saves'), clicks: of('clicks'),
      // Empty is "no numbers", which is not the same as 0.
      got: { reach: of('reach') || (read.reach ?? null), views: read.views ?? null, likes: read.likes ?? null, comments: read.comments ?? null } };
  });
  const c = { days, done, earlier: posted.length - done.length, followers: change(groups, 'followers', today, before), reach: change(groups, 'reach', today, before), rate: rate(groups, today, before) };

  const against = (x, unit) => (x.cur === null ? '' : x.diff === null ? 'Nothing to compare yet'
    : x.diff ? `${x.diff > 0 ? '+' : '-'}${unit ? `${Math.abs(x.diff)} ${unit}` : num(Math.abs(x.diff))}${x.pct ? ` (${x.pct}%)` : ''} vs ${days} days ago` : `No change vs ${days} days ago`);
  const numbers = [{ label: 'Posts published', value: num(done.length), note: `${c.earlier} in the ${days} days before` }];
  if (groups.length) numbers.push({ label: 'Followers', value: num(c.followers.cur), note: against(c.followers) });
  if (c.reach.cur !== null) numbers.push({ label: 'Weekly reach', value: num(c.reach.cur), note: against(c.reach) }, { label: 'Engagement rate', value: `${c.rate.cur}%`, note: against(c.rate, 'points') });

  const parts = [{ kind: 'text', text: sentence(c) }, { kind: 'numbers', items: numbers }];
  const line = followerDays(groups, start, today);
  if (line.length > 1) parts.push({ kind: 'table', title: 'Followers', head: ['Day', 'Followers'], rows: line.map(([d, n]) => [day(d), num(n)]) });
  const by = [...done.reduce((m, p) => m.set(p.platform, (m.get(p.platform) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
  if (by.length) parts.push({ kind: 'bars', title: 'Posts by platform', items: by.map(([label, value]) => ({ label, value, shown: num(value) })) });
  const seen = (p) => p.reach || p.got.views || 0, some = (n) => (n ? num(n) : ''); // like the printed page: views where a platform gives no reach
  const best = done.filter((p) => seen(p) || p.saves || p.clicks).sort((a, b) => seen(b) - seen(a) || b.saves - a.saves).slice(0, 5);
  if (best.length) parts.push({ kind: 'table', title: 'Best posts', head: ['Post', 'Date', 'Reach', 'Saves', 'Clicks'], rows: best.map((p) => [{ name: p.text, small: p.platform }, day(p.date), p.reach ? num(p.reach) : p.got.views ? `${num(p.got.views)} views` : '', some(p.saves), some(p.clicks)]) });
  const sum = (list, k) => list.reduce((n, p) => (p.got[k] === null ? n : (n || 0) + +p.got[k]), null);
  const fans = (name) => change(groups.filter((g) => g.platform === name), 'followers', today, before).cur || 0;
  const platforms = [...new Set([...groups.map((g) => g.platform), ...done.map((p) => p.platform)])].map((name) => {
    const list = done.filter((p) => p.platform === name), reach = sum(list, 'reach'), views = reach === null ? sum(list, 'views') : null;
    return { name, posts: list.length, fans: fans(name), reach, views, likes: sum(list, 'likes'), comments: sum(list, 'comments') };
  }).filter((r) => r.posts && [r.reach, r.views, r.likes, r.comments].some((v) => v !== null)).sort((a, b) => b.posts - a.posts || b.fans - a.fans);
  const shown = (v) => (v === null ? 'No numbers' : num(v));
  if (platforms.length) parts.push({ kind: 'table', title: 'Results by platform', head: ['Platform', 'Posts', 'Reach', 'Likes', 'Comments'], rows: platforms.map((r) => [{ name: r.name, small: '' }, num(r.posts), r.views === null ? shown(r.reach) : `${num(r.views)} views`, shown(r.likes), shown(r.comments)]) });
  if (groups.length) {
    const rows = groups.map((g) => ({ g, f: asOf(g, today, 'followers'), r: asOf(g, today, 'reach'), diff: change([g], 'followers', today, before).diff }))
      .sort((a, b) => (b.f ? b.f.followers : -1) - (a.f ? a.f.followers : -1));
    parts.push({ kind: 'table', title: 'Accounts', head: ['Account', 'Followers', 'Change', 'Weekly reach', 'Engagement rate'], rows: rows.map(({ g, f, r, diff }) => [
      { name: g.account || g.platform, small: g.account ? g.platform : '' }, f ? num(f.followers) : 'Not logged',
      diff === null ? 'No new record' : (diff > 0 ? '+' : diff < 0 ? '-' : '') + num(Math.abs(diff)),
      r ? num(r.reach) : 'Not logged', r ? `${percent(r.engagement, r.reach)}%` : 'Not logged']) });
  }
  const name = plain(brand, 60), period = `${day(start)} to ${day(today, true)}`;
  // The page is only made when there is a post or an account to write about.
  return { empty: !groups.length && !posted.length, title: name || 'Social media report', line: (name ? 'Social media report, ' : '') + period, period, parts, foot: FOOT };
}

module.exports = { buildReport, isHome };
