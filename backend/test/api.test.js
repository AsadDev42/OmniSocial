// API tests: node --test test/  (in-memory SQLite, asal server ephemeral port par)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { runOnce } = require('../src/scheduler');

let server, base, token, db;

before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret' });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const call = async (method, path, body, auth = true) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
};

test('health check', async () => {
  const r = await call('GET', '/health', undefined, false);
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.json.ok, true);
});

test('register + login + me', async () => {
  const reg = await call('POST', '/api/auth/register', { email: 'asad@test.pk', password: 'password123', name: 'Asad' }, false);
  assert.strictEqual(reg.status, 201);
  assert.ok(reg.json.token);
  token = reg.json.token;

  const dup = await call('POST', '/api/auth/register', { email: 'asad@test.pk', password: 'password123' }, false);
  assert.strictEqual(dup.status, 409);

  const bad = await call('POST', '/api/auth/login', { email: 'asad@test.pk', password: 'ghalat' }, false);
  assert.strictEqual(bad.status, 401);

  const login = await call('POST', '/api/auth/login', { email: 'asad@test.pk', password: 'password123' }, false);
  assert.strictEqual(login.status, 200);
  token = login.json.token;

  const me = await call('GET', '/api/auth/me');
  assert.strictEqual(me.json.user.email, 'asad@test.pk');
});

test('bina login ke API band hai', async () => {
  const r = await call('GET', '/api/posts', undefined, false);
  assert.strictEqual(r.status, 401);
});

test('posts CRUD + validation', async () => {
  const created = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'Test post', date: '2020-01-01', time: '09:00', status: 'ready',
  });
  assert.strictEqual(created.status, 201);
  const id = created.json.id;

  const badStatus = await call('POST', '/api/posts', { platform: 'X', text: 'x', status: 'hacked' });
  assert.strictEqual(badStatus.status, 400);

  const badUrl = await call('POST', '/api/posts', { platform: 'X', text: 'x', media: 'javascript:alert(1)' });
  assert.strictEqual(badUrl.status, 400);

  const list = await call('GET', '/api/posts');
  assert.strictEqual(list.json.posts.length, 1);

  const upd = await call('PUT', `/api/posts/${id}`, { status: 'review' });
  assert.strictEqual(upd.json.status, 'review');
  await call('PUT', `/api/posts/${id}`, { status: 'ready' });

  const due = await call('GET', '/api/posts/due');
  assert.strictEqual(due.json.posts.length, 1);
});

test('baqi resources: accounts, outreach, analytics, library, bio-links', async () => {
  assert.strictEqual((await call('POST', '/api/accounts', { platform: 'Instagram', handle: '@pixel_2tech', connected: true })).status, 201);
  assert.strictEqual((await call('POST', '/api/outreach', { brand: 'Test Brand', from_account: '@pixel_2tech', status: 'sent' })).status, 201);
  assert.strictEqual((await call('POST', '/api/analytics', { platform: 'Instagram', followers: 100, reach: 500 })).status, 201);
  assert.strictEqual((await call('POST', '/api/library', { kind: 'hashtag', name: 'Design', content: '#design #video' })).status, 201);
  assert.strictEqual((await call('POST', '/api/bio-links', { name: 'Portfolio', url: 'https://pixel2tech.com' })).status, 201);
  assert.strictEqual((await call('POST', '/api/bio-links', { name: 'Bad', url: 'javascript:alert(1)' })).status, 400);
});

test('sync save aur load', async () => {
  const save = await call('POST', '/api/sync', {
    posts: [{ platform: 'Threads', text: 'Sync post', status: 'draft' }],
    outreach: [{ brand: 'Sync Brand', status: 'followup' }],
    bio: [{ name: 'Site', url: 'https://pixel2tech.com' }],
  });
  assert.strictEqual(save.status, 200);
  assert.strictEqual(save.json.counts.posts, 1);

  const load = await call('GET', '/api/sync');
  assert.strictEqual(load.json.posts[0].text, 'Sync post');
  assert.strictEqual(load.json.outreach[0].brand, 'Sync Brand');
  assert.strictEqual(load.json.bio[0].name, 'Site');
});

test('scheduler: due ready post copy-paste queue mein jati hai (key nahi hai)', async () => {
  await call('POST', '/api/posts', { platform: 'Instagram', text: 'Due post', date: '2020-01-01', time: '09:00', status: 'ready' });
  const results = await runOnce(db, {}); // koi API key nahi
  assert.strictEqual(results.length, 1);
  assert.strictEqual(results[0].state, 'copy_paste');
  const queue = await call('GET', '/api/queue');
  assert.strictEqual(queue.json.queue[0].state, 'copy_paste');
  // Dobara chalane par wohi post phir queue nahi hoti
  assert.strictEqual((await runOnce(db, {})).length, 0);
});

test('delete', async () => {
  const list = await call('GET', '/api/posts');
  const id = list.json.posts[0].id;
  assert.strictEqual((await call('DELETE', `/api/posts/${id}`)).status, 200);
  assert.strictEqual((await call('DELETE', `/api/posts/${id}`)).status, 404);
});

test('QA fixes: invalid date, empty post, sync absent key preserve', async () => {
  assert.strictEqual((await call('POST', '/api/posts', { platform: 'Instagram', text: 'x', date: '2026-02-30' })).status, 400);
  assert.strictEqual((await call('POST', '/api/posts', { platform: '', text: '' })).status, 400);
  assert.strictEqual((await call('POST', '/api/posts', { platform: 'Instagram', text: 'x', time: '25:99' })).status, 400);
  const before = await call('GET', '/api/library');
  const n = before.json.library.length;
  await call('POST', '/api/sync', { posts: [{ platform: 'Instagram', text: 'only posts' }] });
  const after = await call('GET', '/api/library');
  assert.strictEqual(after.json.library.length, n);
});
