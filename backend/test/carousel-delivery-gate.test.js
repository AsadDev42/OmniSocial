const { test } = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../src/db');
const { publishPost, runOnce } = require('../src/scheduler');

const environment = {
  BULKPUBLISH_API_KEY: 'synthetic-placeholder',
  BULKPUBLISH_API_URL: 'https://provider.example.invalid',
  BULKPUBLISH_OWNER_USER_ID: '1',
};
const carousel = {
  post_type: 'carousel', platform: 'Instagram', account: '@qa',
  text: 'Synthetic ready legacy carousel',
  media: 'https://assets.example.invalid/first.jpg',
  date: '2090-12-12', time: '12:00', timezone: 'UTC',
};
const now = new Date('2090-12-12T12:01:00Z');

test('configured automatic transport cannot submit a carousel from the legacy scalar field', async t => {
  const provider = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Unexpected provider call'); });
  const result = await publishPost(carousel, environment, { now });
  assert.equal(provider.mock.callCount(), 0);
  assert.equal(result.state, 'failed');
  assert.match(result.detail, /carousel.*all slides in order.*No post was sent/i);
});

test('scheduler and retry stop a legacy carousel without touching the source post or calling a provider', async t => {
  const { createApp } = require('../src/app');
  const db = openDb(':memory:');
  const server = await new Promise(resolve => {
    const instance = createApp(db, { jwtSecret: 'test-secret' }).listen(0, '127.0.0.1', () => resolve(instance));
  });
  t.after(() => { server.close(); db.close(); });
  const go = globalThis.fetch.bind(globalThis);
  const origin = 'http://127.0.0.1:' + server.address().port;
  let token;
  const request = async (method, path, body) => {
    const response = await go(origin + path, {
      method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return [response.status, await response.json()];
  };
  const [registered, user] = await request('POST', '/api/auth/register', {
    email: 'carousel@example.invalid', password: 'synthetic-password123', name: 'Carousel QA',
  });
  assert.equal(registered, 201);
  token = user.token;
  const userId = db.prepare('SELECT id FROM users WHERE email=?').get('carousel@example.invalid').id;
  const workspace = db.prepare("INSERT INTO workspaces (name, owner_id) VALUES ('Carousel QA', ?)").run(userId).lastInsertRowid;
  db.prepare("INSERT INTO social_connections (workspace_id, platform, handle, provider, external_account_id, status) VALUES (?, 'Instagram', '@qa', 'bulkpublish', '44', 'connected')").run(workspace);
  // Old clients can still store legacy scalar data. Do not silently rewrite it.
  const [saved, row] = await request('POST', '/api/posts', { ...carousel, status: 'ready' });
  assert.equal(saved, 201, JSON.stringify(row));
  const provider = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Unexpected provider call'); });
  const events = await runOnce(db, environment, now);
  assert.equal(events.length, 1, JSON.stringify(events));
  assert.equal(events[0].state, 'failed');
  assert.match(events[0].detail, /carousel.*No post was sent/i);
  const attempt = db.prepare('SELECT state, detail FROM publish_queue WHERE post_id=?').get(row.id);
  assert.equal(attempt.state, 'failed');
  assert.match(attempt.detail, /all slides in order/);
  const [retry, retryBody] = await request('POST', '/api/queue/' + row.id + '/retry', {});
  assert.equal(retry, 400, JSON.stringify(retryBody));
  assert.match(retryBody.error, /carousel/i);
  assert.equal(provider.mock.callCount(), 0);
  const [read, result] = await request('GET', '/api/posts');
  assert.equal(read, 200);
  const persisted = result.posts.find(post => post.id === row.id);
  assert.equal(persisted.status, 'ready');
  assert.equal(persisted.media, carousel.media);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM publish_queue WHERE post_id=?').get(row.id).n, 1);
});
