'use strict';

// The report in the e-mail and the report people print must say the same. Both are made here from the same data.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./app-sandbox');
const { openDb } = require('../src/db');
const { buildReport } = require('../src/mail-report');
const { layout } = require('../src/mail-layout');

const NOW = Date.parse('2026-12-23T10:00:00Z');
const post = (id, date, over = {}) => ({ id, platform: 'Instagram', account: '@shop', text: `Post ${id}`, status: 'posted', date, time: '09:00', result_reach: 0, result_saves: 0, result_clicks: 0, ...over });
const stat = (id, platform, account, date, followers, reach = 0, engagement = 0) => ({ id, platform, account, date, followers, reach, engagement, posts_count: 0 });

function server({ posts = [], stats = [] }) {
  const db = openDb(':memory:');
  db.prepare("INSERT INTO users (id, email, password_hash, name) VALUES (1, 'owner@example.com', 'x', 'Asma')").run();
  const ws = Number(db.prepare("INSERT INTO workspaces (name, owner_id) VALUES ('Shop', 1)").run().lastInsertRowid);
  db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (?, 1, 'owner@example.com', 'owner', 'active')").run(ws);
  for (const p of posts) db.prepare('INSERT INTO posts (id, user_id, platform, account, text, status, date, time, result_reach, result_saves, result_clicks) VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(p.id, p.platform, p.account, p.text, p.status, p.date, p.time, p.result_reach, p.result_saves, p.result_clicks);
  for (const s of stats) db.prepare("INSERT INTO stats (user_id, platform, account, date, followers, reach, engagement, posts_count) VALUES (1, ?, ?, ?, ?, ?, ?, 0)").run(s.platform, s.account, s.date, s.followers, s.reach, s.engagement);
  return { db, ws: db.prepare('SELECT * FROM workspaces WHERE id = ?').get(ws) };
}
const text = (html) => html.replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
const all = (html, re) => [...html.matchAll(re)].map((m) => m.slice(1).map(text));
/* What is written on the printed page, in its order. */
function printed(data, days, brand) {
  const app = loadApp({ now: NOW, storage: { 'sm-posts': data.posts || [], 'sm-stats': data.stats || [] } });
  const html = app.run(`setAnalyticsRange(${days});anPaper(${JSON.stringify(brand)},"")`);
  const head = (cell) => { const small = /<small>(.*?)<\/small>/.exec(cell); return { name: text(cell.replace(/<small>.*<\/small>/, '')), small: small ? text(small[1]) : '' }; };
  return {
    title: all(html, /<h1>(.*?)<\/h1>/g)[0][0], line: all(html, /<\/h1><p>(.*?)<\/p>/g)[0][0], sentence: all(html, /<p class="an-paper-s">(.*?)<\/p>/g)[0][0],
    numbers: [...html.slice(html.indexOf('an-paper-k')).split('<section>')[0].matchAll(/<div><span>(.*?)<\/span><b>(.*?)<\/b><small>(.*?)<\/small>/g)].map((m) => ({ label: text(m[1]), value: text(m[2]), note: text(m[3]) })),
    sections: html.split('<section>').slice(1).map((s) => ({
      title: text(/<h2>(.*?)<\/h2>/.exec(s)[1]),
      bars: all(s, /<li><span>(.*?)<\/span>.*?<b>(.*?)<\/b>/g),
      rows: [...s.matchAll(/<tr><th scope="row">(.*?)<\/th>(.*?)<\/tr>/g)].map((m) => [head(m[1]), ...all(m[2], /<td class="num">(.*?)<\/td>/g).map((c) => c[0])]),
      columns: all(s, /<th scope="col"[^>]*>(.*?)<\/th>/g).map((c) => c[0]),
    })),
    foot: text(/<footer>(.*?)<\/footer>/s.exec(html)[1]),
  };
}
function same(data, cadence, brand = 'North Studio') {
  const { db, ws } = server(data), mail = buildReport(db, ws, { cadence, brand, timeZone: 'Asia/Karachi', now: new Date(NOW) }), page = printed(data, cadence === 'monthly' ? 30 : 7, brand);
  db.close();
  assert.equal(mail.title, page.title); assert.equal(mail.line, page.line); assert.equal(mail.foot, page.foot);
  assert.deepEqual(mail.parts[0], { kind: 'text', text: page.sentence });
  assert.deepEqual(mail.parts[1].items, page.numbers.filter((n) => n.label !== 'Comment to DM requests'));
  const sections = mail.parts.slice(2);
  assert.deepEqual(sections.map((s) => s.title), page.sections.map((s) => s.title));
  sections.forEach((s, i) => {
    if (s.kind === 'bars') assert.deepEqual(s.items.map((b) => [b.label, b.shown]), page.sections[i].bars);
    else if (s.title !== 'Followers') { assert.deepEqual(s.head, page.sections[i].columns); assert.deepEqual(s.rows, page.sections[i].rows); }
  });
  return mail;
}

const BUSY = {
  posts: [post(1, '2026-12-22', { result_reach: 1200, result_saves: 14, result_clicks: 9 }), post(2, '2026-12-20', { platform: 'TikTok', account: '@tv', text: 'Behind the "scenes" & more', result_reach: 5400 }), post(3, '2026-12-17'),
    post(4, '2026-12-12', { result_reach: 90 }), post(5, '2026-11-20'), post(6, '2026-12-21', { status: 'ready' }), post(7, '2026-12-28')],
  stats: [stat(1, 'Instagram', '@shop', '2026-12-01', 1000, 8000, 400), stat(2, 'Instagram', 'Shop', '2026-12-15', 1100, 9000, 500), stat(3, 'Instagram', '@shop', '2026-12-22', 1180, 12000, 480),
    stat(4, 'TikTok', '@tv', '2026-12-18', 5300, 40000, 3100), stat(5, 'TikTok', '@tv', '2026-12-23', 5260), stat(6, 'YouTube', '@film', '2026-11-02', 310), stat(7, 'Instagram', '', '2026-12-20', 9)],
};

test('a busy week and a busy month say the same in the e-mail and on the printed page', () => {
  const week = same(BUSY, 'weekly');
  assert.equal(week.empty, false);
  assert.match(week.parts[0].text, /^In the last 7 days you published 3 posts \(1 in the 7 days before\), gained 40 followers, and your weekly reach went up by /);
  assert.deepEqual(week.parts.map((p) => p.title).filter(Boolean), ['Followers', 'Posts by platform', 'Best posts', 'Results by platform', 'Accounts']);
  same(BUSY, 'monthly');
});

test('small and quiet cases say the same too', () => {
  same({ posts: [post(1, '2026-12-23')] }, 'weekly');
  same({ posts: [post(1, '2026-12-10')] }, 'weekly');
  same({ stats: [stat(1, 'X (Twitter)', '@one', '2026-12-22', 7)] }, 'weekly', '');
  same({ stats: [stat(1, 'X (Twitter)', '@one', '2026-12-01', 7, 100, 3), stat(2, 'X (Twitter)', '@one', '2026-12-22', 6, 100, 3)] }, 'weekly');
  same({ stats: [stat(1, 'X (Twitter)', '@one', '2026-12-01', 7, 200, 3), stat(2, 'X (Twitter)', '@one', '2026-12-22', 7, 100, 9)] }, 'weekly');
  same({ stats: [stat(1, 'X (Twitter)', '@one', '2026-10-01', 7, 200, 3)] }, 'monthly');
});

test('a workspace with nothing in it has no report', () => {
  const { db, ws } = server({});
  assert.equal(buildReport(db, ws, { now: new Date(NOW) }).empty, true);
  db.close();
});

test('the report uses only the own numbers of the workspace', () => {
  const { db, ws } = server(BUSY);
  const second = Number(db.prepare("INSERT INTO workspaces (name, owner_id) VALUES ('Second', 1)").run().lastInsertRowid);
  db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (?, 1, 'owner@example.com', 'owner', 'active')").run(second);
  db.prepare("INSERT INTO posts (user_id, workspace_id, platform, account, text, status, date) VALUES (1, ?, 'X', '@b', 'Only here', 'posted', '2026-12-22')").run(second);
  const other = buildReport(db, db.prepare('SELECT * FROM workspaces WHERE id = ?').get(second), { now: new Date(NOW) });
  assert.equal(other.parts[1].items[0].value, '1');
  assert.ok(!other.parts.some((p) => p.title === 'Accounts'));
  assert.equal(buildReport(db, ws, { now: new Date(NOW) }).parts[1].items[0].value, '3');
  db.close();
});

test('numbers the server read itself are in the report', () => {
  const { db, ws } = server({ posts: [post(1, '2026-12-22')] });
  buildReport(db, ws, { now: new Date(NOW) }); // makes the table of the reader
  const put = db.prepare("INSERT INTO analytics_reads (workspace_id, read_key, user_id, post_id, status, numbers_json, read_at, checked_at) VALUES (?, ?, 1, ?, 'ok', ?, '2026-12-23T08:00:00Z', '2026-12-23T08:00:00Z')");
  put.run(ws.id, 'a:9', null, JSON.stringify({ platform: 'Instagram', account: '@shop', date: '2026-12-22', followers: 640, reach: 3000, engagement: 120 }));
  db.prepare("INSERT INTO analytics_channel_snapshots (workspace_id, platform, account_handle, snapshot_date, followers) VALUES (?, 'instagram', 'shop', '2026-12-10', 600)").run(ws.id);
  const r = buildReport(db, ws, { now: new Date(NOW) });
  assert.deepEqual(r.parts[1].items.map((n) => [n.label, n.value]), [['Posts published', '1'], ['Followers', '640'], ['Weekly reach', '3,000'], ['Engagement rate', '4%']]);
  assert.match(r.parts[0].text, /gained 40 followers/);
  db.close();
});

test('the mail of the report has the same numbers in its text and in its HTML', () => {
  const { db, ws } = server(BUSY), r = buildReport(db, ws, { brand: 'North <Studio>', now: new Date(NOW) }), mail = layout({ brand: 'North <Studio>', color: 'teal', ...r, why: 'Why.', stopUrl: 'https://social.example.com/mail/stop/x/report', stopText: 'Stop' });
  db.close();
  for (const part of ['1,180', '5,260', '5,400', 'Behind the', 'Posts by platform', 'Best posts', 'Not logged']) { assert.ok(mail.text.includes(part), part); assert.ok(mail.html.includes(part), part); }
  assert.ok(!mail.html.includes('<Studio>') && mail.html.includes('North &lt;Studio&gt;'));
  assert.doesNotMatch(mail.html + mail.text, /native code|undefined|\[object/);
  assert.match(mail.text, /^North <Studio>\n\nSocial media report, 17 Dec to 23 Dec 2026\n\nIn the last 7 days/, 'the name is written once');
  assert.match(mail.text, /Followers\n- 18 Dec: Followers/);
  assert.doesNotMatch(mail.html, /<img|<script|<link|url\(|@import|https?:\/\/(?!social\.example\.com)/i);
});
