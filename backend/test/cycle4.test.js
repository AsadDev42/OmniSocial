const { bindAnalyticsFixture } = require('./analytics-fixture');
// Cycle 4 tests: 54/65/73/78/87/89/90/165/167/175/176/179
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { runOnce, publishGuard } = require('../src/scheduler');

process.env.OMNI_QUIET_LOG = '1';
let server, base, db, token, userId, workspaceId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
let analyticsPayload = { platforms: [] };

before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY,
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => analyticsPayload }),
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const reg = await call('POST', '/api/auth/register',
    { email: 'cycle4@test.pk', password: 'password123', name: 'Cycle Four' });
  token = reg.json.token; userId = reg.json.user.id;
  const ws = await call('GET', '/api/workspaces', undefined, token);
  workspaceId = ws.json.workspaces[0].id;
});
after(() => { server.close(); delete process.env.ANALYTICS_API_URL; delete process.env.ANALYTICS_API_KEY; });

const call = async (method, p, body, tok) => {
  // Sach fix: server par data ho to sync push ke saath base_version
  // lazmi hai. Helper frontend ki tarah pehle pull karke maujooda
  // version bhejta hai; baghair base wali rok user100/sach tests mein
  // raw fetch se check hoti hai.
  if (method === 'POST' && p === '/api/sync' && tok && body && typeof body === 'object'
      && !Array.isArray(body) && body.base_version === undefined) {
    const cur = await fetch(base + '/api/sync', { headers: { Authorization: `Bearer ${tok}` } })
      .then((r) => r.json()).catch(() => ({}));
    if (Number.isInteger(cur.sync_version)) body = { ...body, base_version: cur.sync_version };
  }
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
};
const yesterday = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10);

test('Cycle4 167: health mein scheduler ki ghalti ki tafseel nahi', async () => {
  const h = await call('GET', '/health');
  assert.strictEqual(h.json.ok, true);
  assert.strictEqual('last_error' in h.json.scheduler, false);
  assert.strictEqual(typeof h.json.scheduler.has_error, 'boolean');
});

test('Cycle4 73: pagination, filter, search, total', async () => {
  for (let i = 0; i < 3; i++) {
    await call('POST', '/api/posts',
      { platform: 'Instagram', text: `Cycle4 post ${i}`, status: 'draft' }, token);
  }
  await call('POST', '/api/posts', { platform: 'TikTok', text: 'Alag platform', status: 'draft' }, token);
  const page = await call('GET', '/api/posts?limit=2&offset=0&platform=Instagram&q=Cycle4', undefined, token);
  assert.strictEqual(page.json.posts.length, 2);
  assert.strictEqual(page.json.total, 3);
  const page2 = await call('GET', '/api/posts?limit=2&offset=2&platform=Instagram&q=Cycle4', undefined, token);
  assert.strictEqual(page2.json.posts.length, 1);
  assert.notStrictEqual(page.json.posts[0].id, page2.json.posts[0].id);
  assert.strictEqual((await call('GET', '/api/posts?limit=0', undefined, token)).status, 400);
  assert.strictEqual((await call('GET', '/api/posts?status=nope', undefined, token)).status, 400);
});

test('Cycle4 65: sync id aur publish queue history mehfooz', async () => {
  const first = await call('POST', '/api/sync', {
    posts: [{ platform: 'Instagram', account: '@pixel_2tech', text: 'Sync wali post', date: yesterday(), time: '09:00', status: 'ready' }],
  }, token);
  assert.strictEqual(first.status, 200);
  const loaded = await call('GET', '/api/sync', undefined, token);
  const postId = loaded.json.posts[0].id;
  db.prepare("INSERT INTO publish_queue (user_id, post_id, due_at, state, detail) VALUES (?, ?, ?, 'copy_paste', 'API key nahi hai, copy-paste mode')")
    .run(userId, postId, `${yesterday()} 09:00`);
  const second = await call('POST', '/api/sync', {
    posts: [{ id: postId, platform: 'Instagram', account: '@pixel_2tech', text: 'Sync wali post badli hui', date: yesterday(), time: '10:00', status: 'ready' }],
  }, token);
  assert.strictEqual(second.status, 200);
  const again = await call('GET', '/api/sync', undefined, token);
  assert.strictEqual(again.json.posts.length, 1);
  assert.strictEqual(again.json.posts[0].id, postId, 'post id wahi rehni chahiye');
  assert.strictEqual(again.json.posts[0].text, 'Sync wali post badli hui');
  const queue = db.prepare('SELECT * FROM publish_queue WHERE post_id = ?').all(postId);
  assert.strictEqual(queue.length, 1, 'queue history nahi urni chahiye');
  assert.strictEqual(queue[0].detail, 'API key nahi hai, copy-paste mode');
  const visible=await call('GET', '/api/queue?post_id='+postId, undefined, token);
  assert.strictEqual(visible.status, 200);
  assert.strictEqual(visible.json.queue[0].detail, 'No publishing API key is configured. Publish manually.');
});

test('Cycle4 54: bohat purani ready post khud publish nahi hoti', async () => {
  const info = db.prepare(
    `INSERT INTO posts (user_id, platform, account, text, date, time, status)
     VALUES (?, 'Instagram', '@pixel_2tech', 'Purani due post', '2020-01-01', '09:00', 'ready')`).run(userId);
  const results = await runOnce(db, {
    BULKPUBLISH_API_KEY: 'test-key', BULKPUBLISH_OWNER_USER_ID: String(userId),
  });
  const mine = results.find((r) => r.postId === Number(info.lastInsertRowid));
  assert.strictEqual(mine.state, 'copy_paste');
  assert.match(mine.detail, /days overdue/);
});

test('Cycle4 78: updated_at har table mein, trigger se badalta hai', () => {
  const tables = ['users', 'accounts', 'outreach', 'stats', 'library_items', 'bio_links',
    'publish_queue', 'workspaces', 'workspace_members'];
  for (const tbl of tables) {
    const cols = db.prepare(`PRAGMA table_info(${tbl})`).all().map((c) => c.name);
    assert.ok(cols.includes('updated_at'), `${tbl} mein updated_at hona chahiye`);
  }
  db.prepare("UPDATE users SET updated_at = '2020-01-01 00:00:00' WHERE id = ?").run(userId);
  db.prepare("UPDATE users SET name = 'Naya Naam' WHERE id = ?").run(userId);
  const row = db.prepare('SELECT updated_at FROM users WHERE id = ?').get(userId);
  assert.notStrictEqual(row.updated_at, '2020-01-01 00:00:00');
});

test('Cycle4 89: direct token browser se default band hai', async () => {
  const start = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@pixel_2tech', provider: 'bulkpublish', workspace_id: workspaceId }, token);
  assert.strictEqual(start.status, 200);
  const done = await call('POST', '/api/connections/complete',
    { connection_id: start.json.connection_id, state: start.json.state, access_token: 'browser-token' }, token);
  assert.strictEqual(done.status, 400);
  assert.match(done.json.error, /Direct tokens are not accepted from the browser/);
  const row = db.prepare('SELECT status, access_token_enc FROM social_connections WHERE id = ?')
    .get(start.json.connection_id);
  assert.notStrictEqual(row.status, 'connected');
  assert.strictEqual(row.access_token_enc, null);
});

test('Cycle4 165: expiry timezone offset ke saath sahi parhi jati hai', () => {
  // Kal ki expiry +05:00 mein: string compare mein aagay lag sakti hai,
  // asal waqt mein guzar chuki hai, guard band hona chahiye.
  const past = new Date(Date.now() - 86400000).toISOString().slice(0, 19) + '+00:00';
  db.prepare(
    `INSERT OR REPLACE INTO social_connections
       (workspace_id, connected_by, provider, platform, handle, status, token_expires_at)
     VALUES (?, ?, 'bulkpublish', 'TikTok', '@pixel2tech', 'connected', ?)`
  ).run(workspaceId, userId, past);
  const guard = publishGuard(db,
    { user_id: userId, platform: 'TikTok', account: '@pixel2tech', workspace_id: null },
    { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: String(userId) });
  assert.strictEqual(guard.ok, false);
});

test('Cycle4 175: analytics refresh missing field par purana number nahi urata', async () => {
  process.env.ANALYTICS_API_URL = 'https://analytics.example/feed';
  process.env.ANALYTICS_API_KEY = 'test';
  const today = new Date().toISOString().slice(0, 10);
  await call('POST', '/api/analytics',
    { platform: 'YouTube', date: today, followers: 500, reach: 900, engagement: 40, posts_count: 3, source: 'api' }, token);
  analyticsPayload = { platforms: [{ platform: 'YouTube', date: today, followers: 550 }] };
  bindAnalyticsFixture(db, token);
  const r = await call('POST', '/api/analytics/refresh', {}, token);
  assert.strictEqual(r.json.ok, true);
  const rows = await call('GET', '/api/analytics?platform=YouTube', undefined, token);
  const row = rows.json.analytics.find((x) => x.date === today);
  assert.strictEqual(row.followers, 550);
  assert.strictEqual(row.reach, 900, 'reach purana rehna chahiye, 0 nahi');
  assert.strictEqual(row.engagement, 40);
});

test('Cycle4 179: fail hui post dobara line mein lagti hai', async () => {
  const created = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'Retry wali', date: yesterday(), time: '09:00', status: 'ready' }, token);
  const postId = created.json.id;
  db.prepare("INSERT INTO publish_queue (user_id, post_id, due_at, state, detail) VALUES (?, ?, ?, 'failed', 'masla')")
    .run(userId, postId, `${yesterday()} 09:00`);
  const retry = await call('POST', `/api/queue/${postId}/retry`, {}, token);
  assert.strictEqual(retry.status, 200);
  assert.strictEqual(retry.json.cleared, 1);
  assert.strictEqual(db.prepare('SELECT COUNT(*) c FROM publish_queue WHERE post_id = ?').get(postId).c, 0);
});

test('Cycle4 176: naya owner bane to workspace owner_id bhi badalta hai', async () => {
  const ed = await call('POST', '/api/auth/register', { email: 'owner2@test.pk', password: 'password123' });
  const inv = await call('POST', `/api/workspaces/${workspaceId}/invite`,
    { email: 'owner2@test.pk', role: 'admin' }, token);
  await call('POST', `/api/workspaces/${workspaceId}/accept`, { token: inv.json.invite_token }, ed.json.token);
  const members = await call('GET', `/api/workspaces/${workspaceId}/members`, undefined, token);
  const member = members.json.members.find((m) => m.email === 'owner2@test.pk');
  const put = await call('PUT', `/api/workspaces/${workspaceId}/members/${member.id}`,
    { role: 'owner' }, token);
  assert.strictEqual(put.status, 200);
  const ws = db.prepare('SELECT owner_id FROM workspaces WHERE id = ?').get(workspaceId);
  assert.strictEqual(ws.owner_id, ed.json.user.id);
});

test('Cycle4 87+90: register band option, export saaf, delete password ke saath', async () => {
  const closedDb = openDb(':memory:');
  const closedApp = createApp(closedDb, { jwtSecret: 'test-secret', registrationOpen: false });
  const srv = await new Promise((resolve) => { const s = closedApp.listen(0, () => resolve(s)); });
  try {
    const res = await fetch(`http://127.0.0.1:${srv.address().port}/api/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'band@test.pk', password: 'password123' }),
    });
    assert.strictEqual(res.status, 403);
    const payload = await res.json();
    assert.strictEqual(payload.code, 'registration_closed');
    assert.match(payload.error, /sign in with an existing account or contact the workspace administrator/i);
    assert.strictEqual(closedDb.prepare('SELECT count(*) AS n FROM users').get().n, 0);
  } finally { srv.close(); }

  const exp = await call('GET', '/api/auth/export', undefined, token);
  assert.strictEqual(exp.status, 200);
  assert.strictEqual(exp.json.user.email, 'cycle4@test.pk');
  assert.strictEqual(JSON.stringify(exp.json).includes('password_hash'), false);
  assert.strictEqual(JSON.stringify(exp.json).includes('access_token_enc'), false);

  const wrong = await call('DELETE', '/api/auth/me', { password: 'ghalat-password' }, token);
  assert.strictEqual(wrong.status, 401);
  const gone = await call('DELETE', '/api/auth/me', { password: 'password123' }, token);
  assert.strictEqual(gone.status, 200);
  assert.strictEqual(db.prepare('SELECT COUNT(*) c FROM users WHERE id = ?').get(userId).c, 0);
});
