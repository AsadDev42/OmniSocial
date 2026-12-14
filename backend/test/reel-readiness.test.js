const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readinessIssue } = require('../vendor/post-media');
const { publishPost } = require('../src/scheduler');

const reel = media => ({ platform: 'Instagram', post_type: 'reel', media });
test('Reel readiness differentiates drafts, local files and public video link syntax', () => {
  for (const v of ['', 'https://example.invalid/photo.png', 'https://example.invalid/reel', 'https://user:pass@example.invalid/reel.mp4']) assert.ok(readinessIssue(reel(v)));
  assert.equal(readinessIssue(reel('https://example.invalid/Clip.MP4?token=123')), '');
  assert.equal(readinessIssue(reel('data:video/webm;base64,AAAA'), { local: true }), '');
  assert.ok(readinessIssue(reel('data:video/webm;base64,AAAA')));
  assert.equal(readinessIssue({ post_type: 'post', media: '' }), '');
});
test('provider call is not reached when a legacy Reel has no video', async () => {
  const result = await publishPost(reel('https://example.invalid/still.jpg'), {});
  assert.equal(result.state, 'failed');
  assert.match(result.detail, /needs a direct.+No post was sent/);
});
test('authenticated post API leaves incomplete Draft intact and requires video for Ready', async t => {
  const { openDb } = require('../src/db');
  const { createApp } = require('../src/app');
  const db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret' });
  const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  t.after(() => { server.close(); db.close(); });
  let token;
  const request = async (path, body, method = 'POST') => {
    const res = await fetch('http://127.0.0.1:' + server.address().port + path, {
      method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify(body),
    });
    return [res.status, await res.json()];
  };
  const [registered, user] = await request('/api/auth/register', { email: 'reel@example.invalid', password: 'synthetic-password123', name: 'Reel QA' });
  assert.equal(registered, 201);
  token = user.token;
  const [created, post] = await request('/api/posts', { ...reel(''), status: 'draft', text: 'My Reel', account: '@qa', date: '2090-12-12', time: '15:30' });
  assert.equal(created, 201);
  for (const media of ['', 'https://example.invalid/still.jpg']) {
    const [code, payload] = await request('/api/posts/' + post.id, { status: 'ready', media }, 'PUT');
    assert.equal(code, 400);
    assert.match(payload.error, /needs a direct/);
    assert.equal(db.prepare('SELECT status FROM posts WHERE id = ?').get(post.id).status, 'draft');
  }
  const [ready, result] = await request('/api/posts/' + post.id, { status: 'ready', media: 'https://example.invalid/reel.mp4' }, 'PUT');
  assert.equal(ready, 200, JSON.stringify(result));
  assert.equal(result.status, 'ready');
});
