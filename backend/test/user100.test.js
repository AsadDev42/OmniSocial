// 100-user real-world test se milay issue ke regression tests.
// Poora 100 personas wala run: npm run test:user100 (scripts/user100.js)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

let server, base;
before(async () => {
  const db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret', trustProxy: 1 });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const call = async (method, path, body, token, ip = '203.0.113.7') => {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json', 'X-Forwarded-For': ip,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
};

test('User100: aik IP (office/NAT) se 30 alag users register ho sakte hain', async () => {
  for (let i = 1; i <= 30; i++) {
    const r = await call('POST', '/api/auth/register',
      { email: `nat${i}@test.pk`, password: 'password123' });
    assert.strictEqual(r.status, 201, `user ${i}: ${JSON.stringify(r.json)}`);
  }
});

test('User100: aik account par brute-force phir bhi rukta hai', async () => {
  await call('POST', '/api/auth/register', { email: 'victim@test.pk', password: 'password123' });
  let last;
  for (let i = 0; i < 21; i++) {
    last = await call('POST', '/api/auth/login', { email: 'victim@test.pk', password: 'ghalat-password' });
  }
  assert.strictEqual(last.status, 429);
  // Doosra banda usi IP se login kar sakta hai
  const other = await call('POST', '/api/auth/login', { email: 'nat1@test.pk', password: 'password123' });
  assert.strictEqual(other.status, 200);
});

test('User100: do device sync, purana base 409 aur data mehfooz', async () => {
  const reg = await call('POST', '/api/auth/register',
    { email: 'twodevice@test.pk', password: 'password123' }, undefined, '198.51.100.9');
  const token = reg.json.token;
  const pull = await call('GET', '/api/sync', undefined, token, '198.51.100.9');
  const v0 = pull.json.sync_version;
  assert.ok(Number.isInteger(v0));
  const a = await call('POST', '/api/sync', {
    posts: [{ platform: 'Instagram', text: 'device A post', status: 'draft' }], base_version: v0,
  }, token, '198.51.100.9');
  assert.strictEqual(a.status, 200, JSON.stringify(a.json));
  assert.ok(a.json.sync_version > v0);
  const b = await call('POST', '/api/sync', {
    posts: [{ platform: 'Instagram', text: 'device B purana', status: 'draft' }], base_version: v0,
  }, token, '198.51.100.10');
  assert.strictEqual(b.status, 409);
  const afterSync = await call('GET', '/api/sync', undefined, token, '198.51.100.9');
  assert.deepStrictEqual(afterSync.json.posts.map((p) => p.text), ['device A post']);
  // Sach fix: server par data ho to baghair base_version push 409 hai,
  // khali ya purani push se doosray device ka data nahi urta
  const legacy = await call('POST', '/api/sync', {
    posts: [{ platform: 'Instagram', text: 'legacy push', status: 'draft' }],
  }, token, '198.51.100.9');
  assert.strictEqual(legacy.status, 409);
  assert.strictEqual(legacy.json.code, 'base_version_required');
  const emptyPush = await call('POST', '/api/sync', { posts: [] }, token, '198.51.100.9');
  assert.strictEqual(emptyPush.status, 409, 'khali push bhi data nahi urati');
  const stillThere = await call('GET', '/api/sync', undefined, token, '198.51.100.9');
  assert.deepStrictEqual(stillThere.json.posts.map((p) => p.text), ['device A post']);
});

test('User100: API limit per-user hai, aik user ki burst doosray ko nahi rokti', async () => {
  const u1 = await call('POST', '/api/auth/register',
    { email: 'burst1@test.pk', password: 'password123' }, undefined, '198.51.100.20');
  const u2 = await call('POST', '/api/auth/register',
    { email: 'burst2@test.pk', password: 'password123' }, undefined, '198.51.100.20');
  let last;
  for (let i = 0; i < 305; i++) {
    last = await call('GET', '/api/posts', undefined, u1.json.token, '198.51.100.20');
  }
  assert.strictEqual(last.status, 429);
  const other = await call('GET', '/api/posts', undefined, u2.json.token, '198.51.100.20');
  assert.strictEqual(other.status, 200);
});

test('RealWorld: double click / slow retry duplicate post nahi banata', async () => {
  const reg = await call('POST', '/api/auth/register',
    { email: 'idem@test.pk', password: 'password123' }, undefined, '198.51.100.30');
  const payload = { platform: 'Instagram', text: 'double click post', status: 'draft' };
  const post = (key) => fetch(`${base}/api/posts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json', 'X-Forwarded-For': '198.51.100.30',
      Authorization: `Bearer ${reg.json.token}`, 'Idempotency-Key': key,
    },
    body: JSON.stringify(payload),
  }).then(async (r) => ({ status: r.status, json: await r.json() }));
  const [a, b] = await Promise.all([post('key-1'), post('key-1')]);
  assert.strictEqual(a.json.id, b.json.id);
  const retry = await post('key-1');
  assert.strictEqual(retry.json.id, a.json.id);
  const fresh = await post('key-2');
  assert.notStrictEqual(fresh.json.id, a.json.id);
  const list = await call('GET', '/api/posts?q=double%20click', undefined, reg.json.token, '198.51.100.30');
  assert.strictEqual(list.json.total, 2);
});

test('RealWorld: expire token, toota JSON aur bara data saaf reject', async () => {
  const { signToken } = require('../src/auth');
  const reg = await call('POST', '/api/auth/register',
    { email: 'expire@test.pk', password: 'password123' }, undefined, '198.51.100.31');
  const expired = signToken({ sub: reg.json.user.id, tv: 0 }, 'test-secret', -10);
  assert.strictEqual((await call('GET', '/api/posts', undefined, expired, '198.51.100.31')).status, 401);
  const bad = await fetch(`${base}/api/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.json.token}` },
    body: '{toota json',
  });
  assert.strictEqual(bad.status, 400);
  const huge = await fetch(`${base}/api/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${reg.json.token}` },
    body: JSON.stringify({ platform: 'Instagram', text: 'x'.repeat(11 * 1024 * 1024) }),
  });
  assert.strictEqual(huge.status, 413);
});

test('RealWorld: member nikaal do to team access foran band, ghalat email invite accept nahi', async () => {
  const owner = await call('POST', '/api/auth/register',
    { email: 'rw-owner@test.pk', password: 'password123' }, undefined, '198.51.100.32');
  const ws = (await call('POST', '/api/workspaces', { name: 'RW Team' }, owner.json.token, '198.51.100.32')).json.workspace;
  const inv = await call('POST', `/api/workspaces/${ws.id}/invite`,
    { email: 'rw-editor@test.pk', role: 'editor' }, owner.json.token, '198.51.100.32');
  const wrong = await call('POST', '/api/auth/register',
    { email: 'rw-wrong@test.pk', password: 'password123' }, undefined, '198.51.100.33');
  assert.strictEqual((await call('POST', `/api/workspaces/${ws.id}/accept`,
    { token: inv.json.invite_token }, wrong.json.token, '198.51.100.33')).status, 400);
  const editor = await call('POST', '/api/auth/register',
    { email: 'rw-editor@test.pk', password: 'password123' }, undefined, '198.51.100.34');
  assert.strictEqual((await call('POST', `/api/workspaces/${ws.id}/accept`,
    { token: inv.json.invite_token }, editor.json.token, '198.51.100.34')).status, 200);
  const teamPost = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'team wali post', status: 'draft', workspace_id: ws.id },
    owner.json.token, '198.51.100.32');
  assert.strictEqual(teamPost.status, 201);
  const members = await call('GET', `/api/workspaces/${ws.id}/members`, undefined, owner.json.token, '198.51.100.32');
  const em = members.json.members.find((m) => m.email === 'rw-editor@test.pk');
  assert.strictEqual((await call('DELETE', `/api/workspaces/${ws.id}/members/${em.id}`,
    undefined, owner.json.token, '198.51.100.32')).status, 200);
  const after = await call('GET', '/api/posts?limit=50', undefined, editor.json.token, '198.51.100.34');
  assert.ok(!after.json.posts.some((p) => p.id === teamPost.json.id), 'nikla member team post nahi dekh sakta');
  assert.strictEqual((await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'nikla editor', status: 'draft', workspace_id: ws.id },
    editor.json.token, '198.51.100.34')).status, 403);
});
