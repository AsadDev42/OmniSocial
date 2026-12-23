'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { isReader, createPressGuard } = require('../src/link-clicks');
const { getPostAnalytics } = require('../src/live-analytics');

const PHONE = 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';

async function start(t) {
  const db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: randomBytes(32).toString('hex'), encryptionKey: randomBytes(32).toString('hex'), registrationOpen: true, schedulerMode: 'off', authWebhookUrl: 'disabled-for-local-test' });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); db.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body, token) => {
    const res = await fetch(base + path, { method, redirect: 'manual', headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  const press = (slug, { ua = PHONE, method = 'GET', headers = {} } = {}) => fetch(`${base}/r/${slug}`, { method, redirect: 'manual', headers: { 'User-Agent': ua, ...headers } });
  const person = async (email) => {
    const reg = await call('POST', '/api/auth/register', { email, password: 'a-Long-test-pass-1', name: 'Test' });
    assert.ok(reg.data.token, JSON.stringify(reg.data));
    return { token: reg.data.token, ws: (await call('GET', '/api/workspaces', null, reg.data.token)).data.workspaces[0].id };
  };
  return { db, base, call, press, person };
}

test('One press counts once. Preview readers, HEAD and prefetch are sent on but not counted', async (t) => {
  const { db, call, press, person } = await start(t);
  const me = await person('links-count@example.test');
  const target = 'https://shop.example/p?id=7&utm_source=instagram&utm_medium=social&utm_campaign=spring%20sale#size';
  const made = await call('POST', '/api/short-links', { target_url: target, name: '  Spring   sale ' }, me.token);
  assert.equal(made.status, 201, JSON.stringify(made.data));
  const link = made.data.short_link;
  assert.equal(link.name, 'Spring sale');
  const clicks = () => db.prepare('SELECT clicks_count n FROM short_links WHERE id = ?').get(link.id).n;

  const first = await press(link.slug, { headers: { Referer: 'https://www.instagram.com/p/abc?x=1' } });
  assert.equal(first.status, 302);
  assert.equal(first.headers.get('location'), target, 'the tracking words stay as they are');
  assert.equal(first.headers.get('cache-control'), 'no-store');
  assert.equal(clicks(), 1);
  const again = await press(link.slug);
  assert.equal(again.headers.get('location'), target);
  assert.equal(clicks(), 1, 'a double press is one press');
  await press(link.slug, { ua: PHONE.replace('SM-A546E', 'Pixel 8') });
  assert.equal(clicks(), 2, 'another phone is another press');

  for (const ua of ['WhatsApp/2.23.20.0', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'Twitterbot/1.0', 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
    'TelegramBot (like TwitterBot)', 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)', 'LinkedInBot/1.0', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'curl/8.4.0', 'python-requests/2.31']) {
    const res = await press(link.slug, { ua });
    assert.equal(res.headers.get('location'), target, ua);
  }
  await press(link.slug, { method: 'HEAD', ua: `${PHONE} head` });
  await press(link.slug, { ua: `${PHONE} fetch`, headers: { 'Sec-Purpose': 'prefetch;prerender' } });
  assert.equal(clicks(), 2, 'readers do not count');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM short_link_clicks').get().n, 2);

  const stats = (await call('GET', `/api/short-links/${link.id}/stats?days=30&offset=300`, null, me.token)).data;
  assert.equal(stats.days.reduce((n, d) => n + d.clicks, 0), 2);
  assert.deepEqual(stats.sources, [{ site: 'instagram.com', clicks: 1 }]);
  assert.ok(Date.parse(stats.short_link.last_clicked_at));
  assert.ok(!JSON.stringify(stats).includes('SM-A546E'), 'the device is not stored in words');
});

test('In-app browsers and phones with "bot" in the name are people', () => {
  for (const ua of [PHONE, 'Mozilla/5.0 (Linux; Android 12; CUBOT P50) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 300.0.0', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 [FBAN/FBIOS;FBAV/440.0]']) {
    assert.equal(isReader({ 'user-agent': ua }), false, ua);
  }
  assert.equal(isReader({}), true, 'no name given');
  let now = 0;
  const press = createPressGuard({ now: () => now, perMinute: 3 });
  const one = (link) => press({ ip: '1.1.1.1', agent: 'a', link });
  assert.deepEqual([one('x'), one('x'), one('y'), one('z'), one('q')], [true, false, true, true, false], 'the same press once, and not without end');
  now = 11000;
  assert.equal(one('x'), false, 'the limit of the minute still holds');
  now = 61000;
  assert.equal(one('x'), true, 'a later press counts again');
});

test('A deleted link answers 404, comes back with undo, and its ending stays with its owner', async (t) => {
  const { db, base, call, press, person } = await start(t);
  const me = await person('links-owner@example.test'), other = await person('links-other@example.test');
  const link = (await call('POST', '/api/short-links', { target_url: 'https://a.example/', slug: 'menu' }, me.token)).data.short_link;
  await press('menu');
  assert.equal((await call('DELETE', `/api/short-links/${link.id}`, null, other.token)).status, 403);
  assert.equal((await call('DELETE', `/api/short-links/${link.id}`, null, me.token)).status, 200);
  assert.equal((await press('menu')).status, 404);
  const page = await fetch(`${base}/r/menu`, { headers: { Accept: 'text/html', 'User-Agent': PHONE } });
  assert.match(await page.text(), /This link no longer works/);
  assert.equal((await call('GET', `/api/short-links/${link.id}/stats`, null, me.token)).status, 404);
  assert.equal((await call('GET', '/api/short-links', null, me.token)).data.total, 0);
  assert.equal((await call('POST', '/api/short-links', { target_url: 'https://b.example/', slug: 'menu' }, other.token)).status, 409);
  assert.equal((await call('POST', `/api/short-links/${link.id}/restore`, {}, other.token)).status, 403);
  const back = await call('POST', `/api/short-links/${link.id}/restore`, {}, me.token);
  assert.equal(back.data.short_link.clicks_count, 1, 'the clicks come back too');
  assert.equal((await press('menu')).status, 302);

  await call('DELETE', `/api/short-links/${link.id}`, null, me.token);
  db.prepare("UPDATE short_links SET deleted_at = '2020-01-01T00:00:00.000Z' WHERE id = ?").run(link.id);
  await call('POST', '/api/short-links', { target_url: 'https://c.example/' }, me.token);
  assert.equal(db.prepare('SELECT target_url u FROM short_links WHERE id = ?').get(link.id).u, '', 'nothing but the ending is left after 30 days');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM short_link_clicks WHERE short_link_id = ?').get(link.id).n, 0);
  assert.equal((await call('POST', `/api/short-links/${link.id}/restore`, {}, me.token)).status, 404);
  assert.equal((await call('POST', '/api/short-links', { target_url: 'https://b.example/', slug: 'MENU' }, other.token)).status, 409);
  assert.equal((await call('POST', '/api/short-links', { target_url: 'https://d.example/', slug: 'menu' }, me.token)).status, 201);
});

test('Targets are web addresses only, and the press cannot change where it goes', async (t) => {
  const { db, base, call, press, person } = await start(t);
  const me = await person('links-target@example.test'), other = await person('links-stranger@example.test');
  for (const target_url of ['javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'ftp://a.example/', 'https://user:pass@a.example/', '//a.example', '', `${base}/r/abcdefg`]) {
    assert.equal((await call('POST', '/api/short-links', { target_url }, me.token)).status, 400, target_url);
  }
  const link = (await call('POST', '/api/short-links', { target_url: 'https://a.example/x?utm_source=a', slug: 'promo-1' }, me.token)).data.short_link;
  const steered = await fetch(`${base}/r/promo-1?url=https://evil.example&target_url=https://evil.example`, { redirect: 'manual', headers: { 'User-Agent': PHONE, 'X-Forwarded-Host': 'evil.example' } });
  assert.equal(steered.headers.get('location'), 'https://a.example/x?utm_source=a');
  assert.equal((await call('PATCH', `/api/short-links/${link.id}`, { target_url: 'https://evil.example/' }, other.token)).status, 403);
  assert.equal((await call('PATCH', `/api/short-links/${link.id}`, { target_url: 'javascript:alert(1)' }, me.token)).status, 400);
  assert.equal((await call('PATCH', `/api/short-links/${link.id}`, { clicks_count: 900 }, me.token)).status, 400);
  assert.equal((await call('PATCH', `/api/short-links/${link.id}`, { contact_id: 'Ali Khan +92 300' }, me.token)).status, 400, 'only the id of a contact is taken');
  const mine = await call('PATCH', `/api/short-links/${link.id}`, { name: 'Promo', slug: 'promo-2', contact_id: '1a2b3c', target_url: 'https://b.example/y' }, me.token);
  assert.deepEqual([mine.data.short_link.name, mine.data.short_link.contact_id, mine.data.short_link.target_url], ['Promo', '1a2b3c', 'https://b.example/y']);
  assert.equal((await press('promo-1')).status, 404);
  assert.equal((await press('promo-2')).headers.get('location'), 'https://b.example/y');
  db.prepare("UPDATE short_links SET target_url = 'javascript:alert(1)' WHERE id = ?").run(link.id);
  assert.equal((await press('promo-2')).status, 404, 'a bad target in the database is not opened');
  assert.equal((await call('POST', '/api/short-links', { target_url: 'https://a.example/', slug: 'api' }, me.token)).status, 400);
});

test('A workspace has a limit, and a link joins only a post of its own', async (t) => {
  const { db, call, person } = await start(t);
  const me = await person('links-limit@example.test'), other = await person('links-else@example.test');
  const post = Number(db.prepare("INSERT INTO posts (user_id, platform, text, status, workspace_id) VALUES (1, 'X (Twitter)', 'hi', 'posted', ?)").run(me.ws).lastInsertRowid);
  const link = (await call('POST', '/api/short-links', { target_url: 'https://a.example/', post_id: post }, me.token)).data.short_link;
  assert.equal(link.post_id, post);
  assert.equal((await call('POST', '/api/short-links', { target_url: 'https://a.example/', post_id: post }, other.token)).status, 404);
  assert.equal((await call('PATCH', `/api/short-links/${link.id}`, { post_id: 999999 }, me.token)).status, 404);
  db.prepare('UPDATE short_links SET clicks_count = 7 WHERE id = ?').run(link.id);
  const sum = () => getPostAnalytics(db, me.ws, post);
  assert.equal(JSON.stringify(sum()).includes(link.slug), true);
  await call('DELETE', `/api/short-links/${link.id}`, null, me.token);
  assert.equal(JSON.stringify(sum()).includes(link.slug), false, 'a deleted link leaves the numbers of the post');
  const add = db.prepare("INSERT INTO short_links (id, workspace_id, slug, target_url) VALUES (?, ?, ?, 'https://a.example/')");
  db.exec('BEGIN');
  for (let i = 0; i < 5000; i += 1) add.run(`sl_${i}`, me.ws, `fill-${i}`);
  db.exec('COMMIT');
  const full = await call('POST', '/api/short-links', { target_url: 'https://a.example/' }, me.token);
  assert.equal(full.status, 400);
  assert.match(full.data.error, /5000/);
  assert.equal((await call('POST', '/api/short-links', { target_url: 'https://a.example/' }, other.token)).status, 201, 'the limit of one workspace does not stop another');
});

test('A browser on another allowed site may use every new address', async (t) => {
  const { base } = await start(t);
  const ask = (path, method) => fetch(base + path, { method: 'OPTIONS', headers: { Origin: 'http://localhost:3000', 'Access-Control-Request-Method': method } });
  for (const [path, method] of [['/api/short-links/x', 'PATCH'], ['/api/short-links/x/restore', 'POST'], ['/api/rss-feeds/check', 'POST']]) {
    assert.equal((await ask(path, method)).status, 204, path);
  }
  assert.notEqual((await ask('/api/short-links/x/restore', 'DELETE')).status, 204);
});
