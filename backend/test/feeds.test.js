'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { createRssFeed, updateRssFeed, pollFeedById, pollDueFeeds, listRssFeeds } = require('../src/rss-poller');
const { findFeed, feedsOf } = require('../src/feed-finder');

const lookupImpl = async (host) => {
  if (host === 'gone.example') throw new Error('ENOTFOUND');
  return [{ address: host === 'inside.example' ? '10.0.0.5' : '93.184.216.34', family: 4 }];
};
const article = (n, extra = '') => `<item><title>Article ${n}</title><link>https://site.example/a/${n}</link><guid>id-${n}</guid><description>About ${n}</description>${extra}</item>`;
const rss = (items) => `<?xml version="1.0"?><rss version="2.0"><channel><title>Site news</title>${items.join('')}</channel></rss>`;
const page = (body, status = 200, headers = {}) => new Response(status >= 300 && status < 400 ? null : body, { status, headers });

function setUp(t) {
  const db = openDb(':memory:');
  t.after(() => db.close());
  db.exec("INSERT INTO users (id, email, password_hash) VALUES (1, 'feeds@example.test', 'x'); INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'W', 1); INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (1, 1, 'feeds@example.test', 'owner', 'active')");
  const make = (more = {}) => createRssFeed(db, { workspaceId: 1, userId: 1, name: 'News', url: 'https://site.example/feed', channelKeys: ['LinkedIn Page'], ...more });
  const check = (id, xml, now = new Date('2026-12-23T08:00:00Z')) => pollFeedById(db, id, { now, lookupImpl, fetchImpl: async () => page(xml) });
  return { db, make, check, posts: () => db.prepare('SELECT * FROM posts ORDER BY id').all() };
}

test('The first check takes the newest articles only; an old archive does not flood the queue', async (t) => {
  const { make, check, posts } = setUp(t);
  const feed = make({ maxItems: 3 });
  assert.equal(feed.max_items, 3);
  const many = Array.from({ length: 15 }, (_, i) => article(15 - i));
  assert.equal((await check(feed.id, rss(many))).imported, 3);
  assert.deepEqual(posts().map((p) => p.text.split('\n')[0]), ['Article 15', 'Article 14', 'Article 13']);
  assert.equal((await check(feed.id, rss(many))).imported, 0, 'the older ones never come');

  const busy = [article(20), article(19), article(18), article(17), article(16), ...many];
  assert.equal((await check(feed.id, rss(busy))).imported, 3);
  assert.equal((await check(feed.id, rss(busy))).imported, 2, 'what did not fit comes with the next check');
  assert.equal(posts().length, 8);
});

test('Ten articles are the most for one check', async (t) => {
  const { db, make, check } = setUp(t);
  assert.equal((await check(make().id, rss(Array.from({ length: 30 }, (_, i) => article(i))))).imported, 10);
  for (const maxItems of [0, 11, 2.5, '3']) assert.throws(() => make({ maxItems }), /between 1 and 10/);
  assert.throws(() => updateRssFeed(db, listRssFeeds(db, 1)[0].id, { max_items: 50 }), /between 1 and 10/);
});

test('The same article comes once, also when the site gives it a new id', async (t) => {
  const { make, check, posts } = setUp(t);
  const feed = make();
  assert.equal((await check(feed.id, rss([article(1), article(1)]))).imported, 1);
  assert.equal((await check(feed.id, rss([article(1).replace('id-1', 'https://site.example/?p=1')]))).imported, 0);
  assert.equal(posts().length, 1);
  assert.equal((await check(feed.id, rss([article(2), article(1)]))).imported, 1);
});

test('A feed without titles makes drafts from its text; an empty article is left out', async (t) => {
  const { make, check, posts } = setUp(t);
  const feed = make();
  const out = await check(feed.id, rss(['<item><guid>n1</guid><description><![CDATA[<p>Only a <b>text</b></p>]]></description></item>', '<item><guid>n2</guid></item>']));
  assert.equal(out.imported, 1);
  assert.equal(posts()[0].text, 'Only a text');
});

test('Nothing is ever ready to post, on no way', async (t) => {
  const { db, make, check, posts } = setUp(t);
  for (const targetStatus of ['ready', 'posted', '']) assert.throws(() => make({ targetStatus }), /draft or review/);
  const feed = make({ targetStatus: 'review' });
  assert.throws(() => updateRssFeed(db, feed.id, { target_status: 'ready' }), /draft or review/);
  await check(feed.id, rss([article(1)]));
  await pollDueFeeds(db, { now: new Date('2026-12-24T08:00:00Z'), lookupImpl, fetchImpl: async () => page(rss([article(2)])) });
  assert.deepEqual(posts().map((p) => p.status), ['review', 'review']);
});

test('A failed check keeps its reason, a paused feed is not read, a new address starts fresh', async (t) => {
  const { db, make, posts } = setUp(t);
  const feed = make({ maxItems: 1 });
  const read = (xml, status) => ({ now: new Date('2026-12-23T08:00:00Z'), lookupImpl, fetchImpl: async () => page(xml, status) });
  assert.equal((await pollFeedById(db, feed.id, read('', 500))).ok, false);
  assert.match(listRssFeeds(db, 1)[0].last_error, /500/);
  assert.equal((await pollFeedById(db, feed.id, read(rss([article(2), article(1)])))).imported, 1, 'after a failed first check it is still the first');
  assert.equal(listRssFeeds(db, 1)[0].last_error, '');
  updateRssFeed(db, feed.id, { enabled: false });
  assert.equal((await pollDueFeeds(db, { ...read(rss([article(3)])), now: new Date('2027-01-01T08:00:00Z') })).polled, 0);
  updateRssFeed(db, feed.id, { url: 'https://other.example/feed', enabled: true });
  const other = [31, 32, 33].map((n) => article(n));
  assert.equal((await pollFeedById(db, feed.id, read(rss(other)))).imported, 1);
  assert.equal((await pollFeedById(db, feed.id, read(rss(other)))).imported, 0);
  assert.equal(posts().length, 2);
});

test('A website address leads to its feed, and never inside the network', async () => {
  const seen = [];
  const site = { 'https://blog.example/': () => page('<!DOCTYPE html><html><head><link rel="alternate" type="application/rss+xml" title="Comments" href="/comments/feed"><link href="/news.xml?a=1&amp;b=2" type="application/rss+xml" rel="alternate"></head></html>'),
    'https://blog.example/news.xml?a=1&b=2': () => page(rss([article(1), article(2)])),
    'https://moved.example/': () => page('', 301, { location: 'https://blog.example/news.xml?a=1&b=2' }),
    'https://round.example/': () => page('', 302, { location: 'https://round.example/' }),
    'https://trap.example/': () => page('', 302, { location: 'http://169.254.169.254/latest/meta-data' }),
    'https://trap2.example/': () => page('', 302, { location: 'https://inside.example/feed' }),
    'https://plain.example/': () => page('<html><body>Hello</body></html>'), 'https://plain.example/rss.xml': () => page(rss([article(5)])),
    'https://none.example/': () => page('<html></html>'), 'https://down.example/': () => { throw new Error('socket'); } };
  const fetchImpl = async (url) => { seen.push(url); return (site[url] || (() => page('', 404)))(); };
  const find = (url) => findFeed(url, { fetchImpl, lookupImpl });
  const found = await find('blog.example');
  assert.deepEqual([found.url, found.title, found.total, found.items[0].title], ['https://blog.example/news.xml?a=1&b=2', 'Site news', 2, 'Article 1']);
  assert.equal((await find('http://moved.example')).url, 'https://blog.example/news.xml?a=1&b=2', 'the address after the redirect is the one to keep');
  assert.equal((await find('https://plain.example/')).url, 'https://plain.example/rss.xml');
  await assert.rejects(find('none.example'), /No feed was found/);
  await assert.rejects(find('gone.example'), /was not found/);
  await assert.rejects(find('down.example'), /did not answer/);
  await assert.rejects(find('round.example'), /too many times/);
  await assert.rejects(find('trap.example'), /cannot be used/);
  await assert.rejects(find('trap2.example'), /not on the public internet/);
  for (const bad of ['', 'not a site', 'localhost:3000', 'https://127.0.0.1/feed', 'javascript:alert(1)']) await assert.rejects(find(bad), { plain: true }, bad);
  assert.ok(!seen.some((u) => /169\.254|inside|127\.0/.test(u)), 'the inner addresses were never asked');
  assert.deepEqual(feedsOf('<link rel=alternate type=application/atom+xml href=/a><link rel="alternate" hreflang="de" href="/de">', 'https://x.example/'), ['https://x.example/a']);
});

test('The address of the page works end to end and says what is wrong', async (t) => {
  const db = openDb(':memory:');
  const fetchImpl = async (url) => page(url.includes('/feed') ? rss([article(1)]) : '', url.includes('/feed') ? 200 : 404);
  const app = createApp(db, { jwtSecret: randomBytes(32).toString('hex'), encryptionKey: randomBytes(32).toString('hex'), registrationOpen: true, schedulerMode: 'off', authWebhookUrl: 'disabled-for-local-test', fetchImpl, lookupImpl });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); db.close(); });
  const call = async (method, path, body, token) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, data: await res.json() };
  };
  const { token } = (await call('POST', '/api/auth/register', { email: 'feed-api@example.test', password: 'a-Long-test-pass-1', name: 'Test' })).data;
  assert.equal((await call('POST', '/api/rss-feeds/check', { url: 'https://site.example/feed' })).status, 401);
  const found = await call('POST', '/api/rss-feeds/check', { url: 'https://site.example/feed' }, token);
  assert.equal(found.data.feed.items[0].title, 'Article 1');
  assert.deepEqual((await call('POST', '/api/rss-feeds/check', { url: 'https://nothing.example/' }, token)), { status: 400, data: { error: 'There is no page at this address.' } });
  const made = await call('POST', '/api/rss-feeds', { name: 'Site', url: found.data.feed.url, channel_keys: ['Instagram:@me'], max_items: 2, target_status: 'draft' }, token);
  assert.equal(made.data.feed.max_items, 2);
  assert.equal((await call('POST', '/api/rss-feeds', { name: 'Site', url: found.data.feed.url, channel_keys: ['Instagram'], target_status: 'ready' }, token)).status, 400);
  const polled = await call('POST', `/api/rss-feeds/${made.data.feed.id}/poll`, {}, token);
  assert.equal(polled.data.imported, 1);
  const post = db.prepare('SELECT status, platform, account FROM posts').get();
  assert.deepEqual({ ...post }, { status: 'draft', platform: 'Instagram', account: '@me' });
});
