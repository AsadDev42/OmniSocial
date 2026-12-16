// API tests: node --test test/  (in-memory SQLite, asal server ephemeral port par)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { runOnce } = require('../src/scheduler');
const { bulkpublishFetch } = require('./bulkpublish-stub');

let server, base, token, db;

before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret' });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const call = async (method, path, body, auth = true) => {
  // Sach fix: sync push ke saath base_version lazmi hai jab server par
  // data ho; helper pehle pull karke maujooda version bhejta hai.
  if (method === 'POST' && path === '/api/sync' && auth && token && body
      && typeof body === 'object' && !Array.isArray(body) && body.base_version === undefined) {
    const cur = await fetch(base + '/api/sync', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json()).catch(() => ({}));
    if (Number.isInteger(cur.sync_version)) body = { ...body, base_version: cur.sync_version };
  }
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

// ---------- FIX batch B tests ----------
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { duePosts, karachiNowString } = require('../src/scheduler');

async function freshApp(options = {}) {
  const freshDb = openDb(':memory:');
  const app = createApp(freshDb, { jwtSecret: 'test-secret', ...options });
  const srv = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const freshBase = `http://127.0.0.1:${srv.address().port}`;
  const freshCall = async (method, p, body, tok) => {
    const res = await fetch(freshBase + p, {
      method,
      headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, headers: res.headers, json: await res.json().catch(() => ({})) };
  };
  const reg = await freshCall('POST', '/api/auth/register', { email: 'fresh@test.pk', password: 'password123' });
  return { db: freshDb, app, srv, base: freshBase, call: freshCall, token: reg.json.token, userId: reg.json.user.id };
}

function seedDuePost(freshDb, userId, extra = {}) {
  // Cycle 3 (issue 69): publish ke liye owner ka connected account lazmi hai
  const ws = freshDb.prepare('SELECT id FROM workspaces WHERE owner_id = ? ORDER BY id LIMIT 1').get(userId);
  if (ws) {
    freshDb.prepare(
      `INSERT OR IGNORE INTO social_connections (workspace_id, connected_by, provider, platform, handle, status)
       VALUES (?, ?, 'bulkpublish', 'Instagram', '@pixel_2tech', 'connected')`
    ).run(ws.id, userId);
  }
  const info = freshDb.prepare(
    `INSERT INTO posts (user_id, platform, account, text, date, time, status, recycle)
     VALUES (?, 'Instagram', '@pixel_2tech', ?, ?, ?, 'ready', ?)`
  ).run(userId, extra.text || 'Due', (extra.date || new Date(Date.now() - 86400000).toISOString().slice(0, 10)), extra.time || '09:00', extra.recycle || 0);
  return Number(info.lastInsertRowid);
}
const ownerEnv = (f, extra = {}) => ({ BULKPUBLISH_API_KEY: 'test-key', BULKPUBLISH_OWNER_USER_ID: String(f.userId), ...extra });

test('B: headers Permissions-Policy/CORP + CORS max-age', async () => {
  const res = await fetch(base + '/health', { headers: { Origin: 'http://localhost:3000' } });
  assert.match(res.headers.get('permissions-policy'), /camera=\(\)/);
  assert.strictEqual(res.headers.get('cross-origin-resource-policy'), 'same-origin');
  assert.strictEqual(res.headers.get('access-control-max-age'), '86400');
  const pre = await fetch(base + '/api/posts', { method: 'OPTIONS', headers: { Origin: 'http://localhost:3000' } });
  assert.strictEqual(pre.status, 204);
  assert.strictEqual(pre.headers.get('access-control-max-age'), '86400');
});

test('B: type coercion sakht (whitespace, object text, connected string, analytics, ready baghair date)', async () => {
  assert.strictEqual((await call('POST', '/api/posts', { platform: '   ', text: 'x' })).status, 400);
  assert.strictEqual((await call('POST', '/api/posts', { platform: 'Instagram', text: { a: 1 } })).status, 400);
  assert.strictEqual((await call('POST', '/api/posts', { platform: 'Instagram', text: 123 })).status, 400);
  assert.strictEqual((await call('POST', '/api/posts', { platform: 'Instagram', text: 'x', status: 'ready' })).status, 400);
  assert.strictEqual((await call('POST', '/api/posts', { platform: 'Instagram', text: 'x', status: 'ready', date: '' })).status, 400);
  // Cycle 40 (959): 'false'/'true' ab canonical haal hai, anjaan lafz mana hai
  assert.strictEqual((await call('POST', '/api/accounts', { platform: 'Threads', handle: '@x', connected: 'false' })).json.connected, 0);
  assert.strictEqual((await call('POST', '/api/accounts', { platform: 'Threads', handle: '@y', connected: 'maybe' })).status, 400);
  assert.strictEqual((await call('POST', '/api/analytics', {})).status, 400);
  assert.strictEqual((await call('POST', '/api/analytics', { platform: 'Instagram', followers: '' })).status, 400);
  assert.strictEqual((await call('POST', '/api/analytics', { platform: 'Instagram', followers: '100abc' })).status, 400); // Cycle 40 (958): '100' ab asal number hai
  assert.strictEqual((await call('POST', '/api/analytics', { platform: 'Instagram', followers: -5 })).status, 400);
  assert.strictEqual((await call('POST', '/api/analytics', { platform: 'Instagram', followers: 1.5 })).status, 400);
  assert.strictEqual((await call('POST', '/api/analytics', { platform: 'Instagram', followers: 1000000000001 })).status, 400);
  assert.strictEqual((await call('POST', '/api/analytics', { date: '', platform: '', followers: 0, reach: 0 })).status, 400);
  // PUT se ready baghair date bhi reject, date ke saath theek
  const draft = await call('POST', '/api/posts', { platform: 'Instagram', text: 'draft bina date' });
  assert.strictEqual(draft.status, 201);
  assert.strictEqual((await call('PUT', `/api/posts/${draft.json.id}`, { status: 'ready' })).status, 400);
  assert.strictEqual((await call('PUT', `/api/posts/${draft.json.id}`, { status: 'ready', date: '2030-01-01' })).status, 200);
  assert.strictEqual((await call('PUT', `/api/posts/${draft.json.id}`, { date: '' })).status, 400);
});

test('B: duplicate account 409 (POST aur PUT)', async () => {
  const first = await call('POST', '/api/accounts', { platform: 'YouTube', handle: '@asad', connected: true });
  assert.strictEqual(first.status, 201);
  const dup = await call('POST', '/api/accounts', { platform: 'YouTube', handle: '@asad' });
  assert.strictEqual(dup.status, 409);
  const other = await call('POST', '/api/accounts', { platform: 'YouTube', handle: '@doosra' });
  assert.strictEqual(other.status, 201);
  const putDup = await call('PUT', `/api/accounts/${other.json.id}`, { handle: '@asad' });
  assert.strictEqual(putDup.status, 409);
});

test('B: sync non-array wipe block + invalid items error report, purana data mehfooz', async () => {
  const beforePosts = (await call('GET', '/api/posts')).json.posts.length;
  const nonArray = await call('POST', '/api/sync', { posts: 'sab ura do' });
  assert.strictEqual(nonArray.status, 400);
  assert.ok(nonArray.json.errors.some((e) => e.key === 'posts'));
  assert.strictEqual((await call('GET', '/api/posts')).json.posts.length, beforePosts);

  const invalid = await call('POST', '/api/sync', {
    posts: [{ platform: 'Instagram', text: 'theek hai' }, { platform: 'Instagram' }, { platform: 'X', text: 'y', status: 'ready' }],
    accounts: [{ platform: 'Instagram', handle: '@a' }, { platform: 'Instagram', handle: '@a' }],
  });
  assert.strictEqual(invalid.status, 400);
  assert.strictEqual(invalid.json.errors.length, 3);
  assert.ok(invalid.json.errors.some((e) => e.key === 'posts' && e.index === 1));
  assert.ok(invalid.json.errors.some((e) => e.key === 'accounts' && /[Dd]uplicate/.test(e.error)));
  // Kuch bhi save/wipe nahi hua
  assert.strictEqual((await call('GET', '/api/posts')).json.posts.length, beforePosts);
});

test('B: password/email max length + object credentials reject + unknown user login 401', async () => {
  assert.strictEqual((await call('POST', '/api/auth/register',
    { email: `${'a'.repeat(250)}@test.pk`, password: 'password123' }, false)).status, 400);
  assert.strictEqual((await call('POST', '/api/auth/register',
    { email: 'lamba@test.pk', password: 'x'.repeat(129) }, false)).status, 400);
  assert.strictEqual((await call('POST', '/api/auth/register',
    { email: 'obj@test.pk', password: { a: 1 } }, false)).status, 400);
  assert.strictEqual((await call('POST', '/api/auth/login',
    { email: 'koi-nahi@test.pk', password: 'password123' }, false)).status, 401);
  assert.strictEqual((await call('POST', '/api/auth/login',
    { email: 'asad@test.pk', password: 'x'.repeat(129) }, false)).status, 400);
});

test('B: production mein JWT secret kam az kam 32', () => {
  const freshDb = openDb(':memory:');
  assert.throws(() => createApp(freshDb, { jwtSecret: 'chhota', nodeEnv: 'production' }), /32/);
  assert.ok(createApp(freshDb, { jwtSecret: 'kX9$mQ2!vR7#zL4&pW8@nB5^sD3*fG6hJ1', nodeEnv: 'production' })); // Cycle 26 (679): dohrata secret bhi mana hai
  assert.ok(createApp(freshDb, { jwtSecret: 'chhota', nodeEnv: 'development' }));
});

test('B: trust proxy default band, env/option se on', async () => {
  const a = await freshApp();
  assert.strictEqual(a.app.get('trust proxy'), false);
  a.srv.close();
  const b = await freshApp({ trustProxy: '1' });
  assert.strictEqual(b.app.get('trust proxy'), 1);
  b.srv.close();
  process.env.TRUST_PROXY = '1';
  try {
    const c = await freshApp();
    assert.strictEqual(c.app.get('trust proxy'), 1);
    c.srv.close();
  } finally { delete process.env.TRUST_PROXY; }
});

test('B: rate limit Retry-After + auth/me alag bucket + Map safai', async t => {
  const f = await freshApp();
  t.after(() => f.srv.close());
  const wrong = { email: 'fresh@test.pk', password: 'ghalat-password' };
  const first = await f.call('POST', '/api/auth/login', wrong);
  assert.strictEqual(first.status, 401);
  // Seed intervening failed attempts in the exact persisted bucket created by
  // the live request. Check both sides of the limit without 20 password hashes.
  const bucket = f.db.prepare("SELECT key, ts FROM rate_limits WHERE key LIKE 'auth-login:%'").get();
  assert.ok(bucket?.key.endsWith(':fresh@test.pk'));
  const insert = f.db.prepare("INSERT INTO rate_limits(key,ts) VALUES(?,?)");
  for (let i=0; i<18; i++) insert.run(bucket.key,bucket.ts);
  const allowed = await f.call('POST', '/api/auth/login', wrong);
  assert.strictEqual(allowed.status, 401, '20th attempt can still be checked');
  const last = await f.call('POST', '/api/auth/login', wrong);
  assert.strictEqual(last.status, 429);
  assert.ok(Number(last.headers.get('retry-after')) >= 1);
  assert.ok(last.json.retryAfter >= 1);
  // Login bucket full honay par bhi /me chalta hai (alag bucket)
  const me = await f.call('GET', '/api/auth/me', undefined, f.token);
  assert.strictEqual(me.status, 200);
  // Cycle 5 (80): hisaab database mein hai, purani entry sweep se gayab
  f.db.prepare('INSERT INTO rate_limits (key, ts) VALUES (?, ?)').run('auth:1.2.3.4', Date.now() - 16 * 60 * 1000);
  f.app.locals.sweepRateLimits();
  assert.strictEqual(f.db.prepare("SELECT COUNT(*) c FROM rate_limits WHERE key = 'auth:1.2.3.4'").get().c, 0);
});

test('B: scheduler JSON-RPC error par false published nahi', async () => {
  const f = await freshApp();
  const postId = seedDuePost(f.db, f.userId);
  const realFetch = global.fetch;
  global.fetch = async () => ({
    ok: true, status: 200,
    text: async () => JSON.stringify({ jsonrpc: '2.0', id: 1, error: { code: -32000, message: 'account connect nahi' } }),
  });
  try {
    const results = await runOnce(f.db, ownerEnv(f));
    assert.strictEqual(results.length, 1);
    assert.strictEqual(results[0].state, 'failed');
    assert.match(results[0].detail, /account connect nahi/);
    assert.strictEqual(f.db.prepare('SELECT status FROM posts WHERE id = ?').get(postId).status, 'ready');
  } finally { global.fetch = realFetch; f.srv.close(); }
});

test('B: scheduler isError result aur khali jawab bhi published nahi', async () => {
  const f = await freshApp();
  seedDuePost(f.db, f.userId);
  const realFetch = global.fetch;
  global.fetch = async () => ({
    ok: true, status: 200,
    text: async () => JSON.stringify({ jsonrpc: '2.0', id: 1, result: { isError: true, content: [{ type: 'text', text: 'limit khatam' }] } }),
  });
  try {
    const results = await runOnce(f.db, ownerEnv(f));
    assert.strictEqual(results[0].state, 'failed');
    assert.match(results[0].detail, /limit khatam/);
  } finally { global.fetch = realFetch; f.srv.close(); }
});

test('B: scheduler fetch timeout', async () => {
  const f = await freshApp();
  seedDuePost(f.db, f.userId);
  const realFetch = global.fetch;
  global.fetch = (url, opts) => new Promise((_, reject) => {
    opts.signal.addEventListener('abort', () => {
      const e = new Error('timed out'); e.name = 'TimeoutError'; reject(e);
    });
  });
  try {
    const results = await runOnce(f.db, ownerEnv(f, { BULKPUBLISH_TIMEOUT_MS: '50' }));
    assert.strictEqual(results[0].state, 'failed');
    assert.match(results[0].detail, /timeout/);
  } finally { global.fetch = realFetch; f.srv.close(); }
});

test('B: stuck queued recovery + copy_paste baad mein key se publish', async () => {
  const f = await freshApp();
  const postId = seedDuePost(f.db, f.userId);
  f.db.prepare(
    `INSERT INTO publish_queue (user_id, post_id, due_at, state, created_at)
     VALUES (?, ?, '2020-01-01 09:00', 'queued', datetime('now', '-1 hour'))`
  ).run(f.userId, postId);
  // Key nahi: stuck queued recover hokar copy_paste mein jati hai
  let results = await runOnce(f.db, {});
  assert.strictEqual(results.length, 1);
  assert.strictEqual(results[0].state, 'copy_paste');
  const stuck = f.db.prepare("SELECT * FROM publish_queue WHERE detail LIKE 'stuck-queued-recovered:%'").get();
  assert.ok(stuck && stuck.state === 'failed');
  // Baghair key dobara nahi uthti
  assert.strictEqual((await runOnce(f.db, {})).length, 0);
  // Key aa jaye to copy_paste wali khud publish ho jati hai
  const realFetch = global.fetch;
  global.fetch = bulkpublishFetch();
  try {
    results = await runOnce(f.db, ownerEnv(f));
    assert.strictEqual(results.length, 1);
    assert.strictEqual(results[0].state, 'published');
    assert.strictEqual(f.db.prepare('SELECT status FROM posts WHERE id = ?').get(postId).status, 'posted');
  } finally { global.fetch = realFetch; f.srv.close(); }
});

test('B: recycle date publish walay din (Karachi aaj) se', async () => {
  const f = await freshApp();
  seedDuePost(f.db, f.userId, { recycle: 7, date: '2026-12-12' });
  const realFetch = global.fetch;
  global.fetch = bulkpublishFetch();
  try {
    // 2026-12-12T20:00Z = Karachi 2026-12-13 01:00, recycle draft 2026-12-20 ki honi chahiye
    const results = await runOnce(f.db, ownerEnv(f), new Date('2026-12-12T20:00:00Z'));
    assert.strictEqual(results[0].state, 'published');
    const copy = f.db.prepare("SELECT * FROM posts WHERE status = 'draft'").get();
    assert.strictEqual(copy.date, '2026-12-20');
  } finally { global.fetch = realFetch; f.srv.close(); }
});

test('B: per-post try/catch, aik fail baqi chaltay hain', async () => {
  const f = await freshApp();
  const badId = seedDuePost(f.db, f.userId, { text: 'bad wali' });
  seedDuePost(f.db, f.userId, { text: 'theek wali' });
  f.db.exec(
    `CREATE TRIGGER fail_one BEFORE UPDATE ON publish_queue
     WHEN NEW.state = 'published' AND OLD.post_id = ${badId}
     BEGIN SELECT RAISE(ABORT, 'boom'); END;`
  );
  const realFetch = global.fetch;
  global.fetch = bulkpublishFetch();
  try {
    const results = await runOnce(f.db, ownerEnv(f));
    assert.strictEqual(results.length, 2);
    assert.strictEqual(results.filter((r) => r.state === 'failed').length, 1);
    assert.strictEqual(results.filter((r) => r.state === 'published').length, 1);
  } finally { global.fetch = realFetch; f.srv.close(); }
});

test('B: due Asia/Karachi waqt se, server timezone se nahi', async () => {
  const f = await freshApp();
  const karachi = karachiNowString();
  const asUtc = new Date(karachi.replace(' ', 'T') + ':00Z');
  const fmt = (d) => d.toISOString().slice(0, 10) + ' ' + d.toISOString().slice(11, 16);
  const pastKarachi = fmt(new Date(asUtc.getTime() - 60 * 60 * 1000)).split(' ');
  const futureKarachi = fmt(new Date(asUtc.getTime() + 2 * 60 * 60 * 1000)).split(' ');
  const dueId = seedDuePost(f.db, f.userId, { date: pastKarachi[0], time: pastKarachi[1] });
  seedDuePost(f.db, f.userId, { date: futureKarachi[0], time: futureKarachi[1] });
  const due = duePosts(f.db, {});
  assert.deepStrictEqual(due.map((p) => p.id), [dueId]);
  f.srv.close();
});

test('B: MCP validation (protocol version, date/time/status/brand/limit integer)', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-mcp-'));
  const child = spawn(process.execPath, [path.join(__dirname, '..', 'mcp-server.js')], {
    env: { ...process.env, DATABASE_PATH: path.join(dir, 'test.db'), OMNI_USER_ID: '1', OMNI_CREATE_USER: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const lines = [];
  let buffer = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    buffer += chunk;
    let idx;
    while ((idx = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (line) lines.push(JSON.parse(line));
    }
  });
  const send = (msg) => child.stdin.write(JSON.stringify(msg) + '\n');
  const waitFor = async (id) => {
    for (let i = 0; i < 100; i++) {
      const found = lines.find((l) => l.id === id);
      if (found) return found;
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error(`MCP jawab nahi aya id=${id}: ${JSON.stringify(lines)}`);
  };
  try {
    send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '9999-99-99' } });
    const init = await waitFor(1);
    assert.notStrictEqual(init.result.protocolVersion, '9999-99-99');
    assert.ok(['2024-11-05', '2025-03-26', '2025-06-18'].includes(init.result.protocolVersion));

    send({ jsonrpc: '2.0', id: 2, method: 'initialize', params: { protocolVersion: '2024-11-05' } });
    assert.strictEqual((await waitFor(2)).result.protocolVersion, '2024-11-05');

    const callTool = async (id, name, args) => {
      send({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
      return waitFor(id);
    };
    assert.strictEqual((await callTool(3, 'create_post',
      { platform: 'Instagram', text: 'x', date: '2026-02-30' })).result.isError, true);
    assert.strictEqual((await callTool(4, 'create_post',
      { platform: 'Instagram', text: 'x', time: '25:99' })).result.isError, true);
    assert.strictEqual((await callTool(5, 'create_post',
      { platform: 'Instagram', text: 'x', status: 'hacked' })).result.isError, true);
    assert.strictEqual((await callTool(6, 'create_post',
      { platform: 'Instagram', text: 'x', status: 'ready' })).result.isError, true);
    assert.strictEqual((await callTool(7, 'create_post',
      { platform: '   ', text: 'x' })).result.isError, true);
    assert.strictEqual((await callTool(8, 'list_posts', { limit: 1.5 })).result.isError, true);
    assert.strictEqual((await callTool(9, 'list_posts', { limit: '10abc' })).result.isError, true); // Cycle 40 (968): '10' ab asal ginati hai
    assert.strictEqual((await callTool(10, 'list_posts', { status: 'hacked' })).result.isError, true);
    assert.strictEqual((await callTool(11, 'list_outreach', { status: 'hacked' })).result.isError, true);
    assert.strictEqual((await callTool(12, 'add_outreach', { brand: '   ' })).result.isError, true);
    assert.strictEqual((await callTool(13, 'add_outreach',
      { brand: 'Brand', date: '12-12-2026' })).result.isError, true);
    assert.strictEqual((await callTool(14, 'delete_post', { id: 1.5 })).result.isError, true);
    const okPost = await callTool(15, 'create_post',
      { platform: 'Instagram', text: 'theek post', date: '2030-01-01', time: '09:00', status: 'ready' });
    assert.notStrictEqual(okPost.result.isError, true);
    const okOutreach = await callTool(16, 'add_outreach', { brand: 'Brand', date: '2026-12-12' });
    assert.notStrictEqual(okOutreach.result.isError, true);
  } finally {
    if(child.exitCode===null&&child.signalCode===null){
      const closed=new Promise(resolve=>child.once("close",resolve));
      child.stdin.end();
      child.kill();
      await closed;
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('B: mcp.json omnisocial server + type http, .gitignore secrets', () => {
  const root = path.join(__dirname, '..', '..');
  const mcp = JSON.parse(fs.readFileSync(path.join(root, 'mcp.json'), 'utf8'));
  assert.ok(mcp.mcpServers.omnisocial);
  assert.deepStrictEqual(mcp.mcpServers.omnisocial.args, ['backend/mcp-server.js']);
  assert.strictEqual(mcp.mcpServers['upload-post'].type, 'http');
  assert.strictEqual(mcp.mcpServers.postfast.type, 'http');
  for (const gi of [path.join(root, '.gitignore'), path.join(root, 'backend', '.gitignore')]) {
    const content = fs.readFileSync(gi, 'utf8');
    for (const pattern of ['mcp.local.json', '.env*', '*.pem', '*.key']) {
      assert.ok(content.split(/\r?\n/).includes(pattern), `${gi} mein ${pattern} nahi hai`);
    }
  }
});


// ---------- Cycle 2: sync contract (issues 61-64) ----------
test('Cycle2: /api/health alias + db check', async () => {
  const r = await call('GET', '/api/health', undefined, false);
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.json.ok, true);
  assert.strictEqual(r.json.db, true);
});

test('Cycle2: sync accounts/outreach status/order/bio-library sort round-trip', async () => {
  const f = await freshApp();
  const save = await f.call('POST', '/api/sync', {
    accounts: [
      { platform: 'Instagram', handle: '@asadf_creations', note: 'personal', connected: true },
      { platform: 'Instagram', handle: '@pixel_2tech', note: 'agency', connected: false },
    ],
    outreach: [
      { brand: '@brandone', from_account: '@pixel_2tech', date: '2026-12-01', status: 'followup2',
        status_date: '2026-12-08', status_dates: { sent: '2026-12-01', followup: '2026-12-04', followup2: '2026-12-08' } },
      { brand: '@brandtwo', from_account: '@asadf_creations', date: '2026-11-20', status: 'closed',
        status_date: '2026-12-02', status_dates: { sent: '2026-11-20', closed: '2026-12-02' } },
    ],
    posts: [
      { platform: 'Instagram', text: 'doosri', status: 'draft', order: 5 },
      { platform: 'Instagram', text: 'pehli', status: 'draft', sort_order: 2 },
    ],
    bio: [
      { name: 'Doosra', url: 'https://example.com/2', sort: 7 },
      { name: 'Pehla', url: 'https://example.com/1', sort: 3 },
    ],
    library: [
      { kind: 'hashtag', name: 'B', content: '#b', sort: 9 },
      { kind: 'hashtag', name: 'A', content: '#a', sort: 1 },
    ],
  }, f.token);
  assert.strictEqual(save.status, 200, JSON.stringify(save.json));
  const load = await f.call('GET', '/api/sync', undefined, f.token);
  assert.strictEqual(load.json.accounts.length, 2);
  assert.strictEqual(load.json.outreach[0].status, 'followup2');
  assert.strictEqual(load.json.outreach[0].status_date, '2026-12-08');
  assert.deepStrictEqual(load.json.outreach[0].status_dates,
    { sent: '2026-12-01', followup: '2026-12-04', followup2: '2026-12-08' });
  assert.strictEqual(load.json.outreach[1].status, 'closed');
  assert.deepStrictEqual(load.json.posts.map((x) => x.text), ['pehli', 'doosri']);
  assert.deepStrictEqual(load.json.bio.map((x) => x.name), ['Pehla', 'Doosra']);
  assert.deepStrictEqual(load.json.library.map((x) => x.name), ['A', 'B']);
  // Ghalat status_dates history reject, purana data mehfooz
  const bad = await f.call('POST', '/api/sync', {
    base_version: load.json.sync_version,
    outreach: [{ brand: '@x', status: 'sent', status_dates: { hacked: '2026-12-01' } }],
  }, f.token);
  assert.strictEqual(bad.status, 400);
  const again = await f.call('GET', '/api/sync', undefined, f.token);
  assert.strictEqual(again.json.outreach.length, 2);
  f.srv.close();
});

test('Cycle2: purani database (v3) migration se outreach history walay khaanay miltay hain', () => {
  const { DatabaseSync } = require('node:sqlite');
  const { MIGRATIONS } = require('../src/db');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-mig-'));
  const file = path.join(dir, 'old.db');
  const old = new DatabaseSync(file);
  for (let i = 0; i < 3; i++) old.exec(MIGRATIONS[i]);
  old.exec('PRAGMA user_version = 3');
  old.prepare("INSERT INTO users (email, password_hash) VALUES ('old@test.pk', 'x')").run();
  old.prepare("INSERT INTO outreach (user_id, brand, status) VALUES (1, '@purana', 'replied')").run();
  old.close();
  const db2 = openDb(file);
  assert.strictEqual(db2.prepare('PRAGMA user_version').get().user_version, MIGRATIONS.length);
  const row = db2.prepare('SELECT * FROM outreach').get();
  assert.strictEqual(row.brand, '@purana');
  assert.strictEqual(row.status_dates, '{}');
  db2.prepare("INSERT INTO outreach (user_id, brand, status) VALUES (1, '@band', 'closed')").run();
  db2.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Unconfirmed provider delivery is not retried automatically or from the API', async () => {
  const f = await freshApp();
  const id = seedDuePost(f.db, f.userId);
  const realFetch = global.fetch;
  const rpc = bulkpublishFetch();
  let publishCalls = 0;
  global.fetch = async (url, opts) => {
    if (String(url).startsWith(f.base)) return realFetch(url, opts);
    const payload = JSON.parse(opts.body);
    if (payload.params.name === 'publish_post') {
      publishCalls++;
      const inFlight = f.db.prepare('SELECT detail FROM publish_queue WHERE post_id = ?').get(id);
      assert.match(inFlight.detail, /^delivery-verification-required:/);
      throw new DOMException('Fixture response timed out', 'TimeoutError');
    }
    return rpc(url, opts);
  };
  try {
    const env = ownerEnv(f);
    const [attempt] = await runOnce(f.db, env);
    assert.match(attempt.detail, /^delivery-verification-required:/);
    assert.strictEqual(publishCalls, 1);
    assert.strictEqual(f.db.prepare('SELECT status FROM posts WHERE id = ?').get(id).status, 'ready');
    f.db.prepare("UPDATE posts SET updated_at = datetime('now', '+1 second') WHERE id = ?").run(id);
    assert.strictEqual((await runOnce(f.db, env)).length, 0, 'editing does not lift the delivery hold');
    const queue = await f.call('GET', '/api/queue', undefined, f.token);
    assert.strictEqual(queue.json.queue.find(x => x.post_id === id).verification_required, true);
    assert.ok(queue.json.delivery_holds.includes(id));
    const scoped = await f.call('GET', `/api/queue?post_id=${id}`, undefined, f.token);
    assert.deepStrictEqual(scoped.json.queue.map(x => [x.post_id, x.can_retry]), [[id, false]]);
    const manualRecord = await f.call('PUT', `/api/posts/${id}`, { status:'posted' }, f.token);
    assert.strictEqual(manualRecord.status, 409);
    assert.strictEqual(f.db.prepare('SELECT status FROM posts WHERE id = ?').get(id).status, 'ready');
    const retry = await f.call('POST', `/api/queue/${id}/retry`, {}, f.token);
    assert.strictEqual(retry.status, 409);
    assert.strictEqual(publishCalls, 1);
  } finally {
    global.fetch = realFetch;
    await new Promise(resolve => f.srv.close(resolve));
    f.db.close();
  }
});

test('Restart recovery preserves the hold for a provider handoff', async () => {
  const { VERIFY_DELIVERY_PREFIX } = require('../src/scheduler');
  const f = await freshApp();
  const id = seedDuePost(f.db, f.userId);
  f.db.prepare(`INSERT INTO publish_queue (user_id, post_id, due_at, state, detail, created_at)
    VALUES (?, ?, '2026-01-01 09:00', 'queued', ?, datetime('now', '-1 hour'))`)
    .run(f.userId, id, VERIFY_DELIVERY_PREFIX + ' Provider post ID: 555');
  try {
    const inFlight = await f.call('GET', `/api/queue?post_id=${id}`, undefined, f.token);
    assert.deepStrictEqual(inFlight.json.delivery_holds, [id]);
    assert.strictEqual(inFlight.json.queue[0].verification_required, true);
    assert.strictEqual(inFlight.json.queue[0].can_retry, false);
    assert.strictEqual((await f.call('POST', `/api/queue/${id}/retry`, {}, f.token)).status, 409);
    assert.deepStrictEqual(await runOnce(f.db, ownerEnv(f)), []);
    assert.deepStrictEqual({ ...f.db.prepare('SELECT state, detail FROM publish_queue WHERE post_id = ?').get(id) },
      { state: 'failed', detail: VERIFY_DELIVERY_PREFIX + ' Provider post ID: 555' });
  } finally {
    await new Promise(resolve => f.srv.close(resolve));
    f.db.close();
  }
});


test('A generic provider acknowledgment is not proof of publication', () => {
  const { parsePublishResponse } = require('../src/scheduler');
  const strict = { confirmDelivery: true };
  for (const result of [{ ok: true }, { status: 'success', id: 555 }]) {
    const response = parsePublishResponse(JSON.stringify({ result }), strict);
    assert.strictEqual(response.ok, false);
    assert.match(response.detail, /without confirming publication/);
  }
  assert.strictEqual(parsePublishResponse(JSON.stringify({ result: { status: 'published', id: 555 } }), strict).ok, true);
});

test('X weighted caption validates at the API and before provider handoff', async () => {
  const { publishPost } = require('../src/scheduler');
  const sample = { platform: 'X (Twitter)', account: '@qa', date: '2099-11-18', status: 'ready' };
  const rejected = await call('POST', '/api/posts', { ...sample, text: '🙂'.repeat(141) });
  assert.strictEqual(rejected.status, 400);
  assert.match(rejected.json.error, /280/);
  const accepted = await call('POST', '/api/posts', { ...sample, text: 'a'.repeat(256) + ' https://example.com/' + 'a'.repeat(40) });
  assert.strictEqual(accepted.status, 201, JSON.stringify(accepted.json));
  let attempts = 0;
  const oldFetch = global.fetch;
  try {
    global.fetch = async () => { attempts++; throw new Error('No provider request is allowed in this test.'); };
    const bad = await publishPost({ ...sample, date: '2001-01-01', text: '🙂'.repeat(141) }, { BULKPUBLISH_API_KEY: 'synthetic' });
    assert.strictEqual(bad.state, 'failed');
    assert.match(bad.detail, /280 weighted/);
    assert.strictEqual(attempts, 0);
  } finally { global.fetch = oldFetch; }
});

test('LinkedIn Page inherits visible Profile copy only when its own copy is blank', async () => {
  const { effectiveText } = require('../src/scheduler');
  const text = 'long main '.repeat(310);
  const variants = { 'LinkedIn Profile': 'Profile-only caption', 'LinkedIn Page': '  ' };
  const row = { platform: 'LinkedIn Page', account: 'qa-page', date: '2099-11-18', status: 'ready', text, variants: JSON.stringify(variants) };
  const accepted = await call('POST', '/api/posts', row);
  assert.strictEqual(accepted.status, 201, JSON.stringify(accepted.json));
  assert.strictEqual(effectiveText(row), 'Profile-only caption');
  assert.strictEqual(effectiveText({ ...row, variants: { ...variants, 'LinkedIn Page': 'Page-only caption' } }), 'Page-only caption');
});

test('Confirmed publication reuses an identical repeat promoted out of Draft', async () => {
  const f=await freshApp();
  const id=seedDuePost(f.db,f.userId,{recycle:7,date:'2026-12-30',text:'Fixture duplicate'});
  f.db.prepare("UPDATE posts SET timezone='America/New_York', time='02:30', variants=? WHERE id=?")
    .run(JSON.stringify({'Instagram':'Effective fixture caption'}),id);
  f.db.prepare("INSERT INTO posts (user_id,platform,account,text,date,time,status,timezone,variants) SELECT user_id,platform,account,text,'2027-01-07',time,'review',timezone,variants FROM posts WHERE id=?").run(id);
  const realFetch=global.fetch;global.fetch=bulkpublishFetch();
  try {
    const outcomes=await runOnce(f.db,ownerEnv(f),new Date('2026-12-31T16:00:00Z'));
    assert.equal(outcomes[0].state,'published');
    const copies=f.db.prepare("SELECT status,date,time,timezone,account,variants FROM posts WHERE text='Fixture duplicate' AND date='2027-01-07'").all();
    assert.equal(copies.length,1);
    assert.equal(copies[0].date,'2027-01-07');
    assert.equal(copies[0].status,'review');
    assert.deepEqual(await runOnce(f.db,ownerEnv(f),new Date('2026-12-31T16:01:00Z')),[]);
  } finally {global.fetch=realFetch;await new Promise(resolve=>f.srv.close(resolve));f.db.close();}
});

test('Do-not-contact stops survive brand deletion, alternate account and sync', async () => {
  const f=await freshApp();
  try{
    const brand='@synthetic-block',row={brand,from_account:'@first',status:'sent',date:'2026-12-01'};
    const made=await f.call('POST','/api/outreach',row,f.token);
    assert.equal(made.status,201);
    const block=await f.call('POST','/api/outreach/opt-outs',{brand:'@SYNTHETIC-BLOCK',blocked:true},f.token);
    assert.equal(block.status,200);
    const read=await f.call('GET','/api/outreach',undefined,f.token);
    assert.equal(read.json.outreach.find(x=>x.id===made.json.id).status,'closed');
    assert.equal((await f.call('PUT',`/api/outreach/${made.json.id}`,{status:'followup'},f.token)).status,409);
    assert.equal((await f.call('DELETE',`/api/outreach/${made.json.id}`,undefined,f.token)).status,200);
    assert.equal((await f.call('POST','/api/outreach',{...row,from_account:'@second'},f.token)).status,409);
    const sync=(await f.call('GET','/api/sync',undefined,f.token)).json;
    assert.equal((await f.call('POST','/api/sync',{base_version:sync.sync_version,outreach:[row]},f.token)).status,200);
    const after=(await f.call('GET','/api/outreach',undefined,f.token)).json.outreach;
    assert.equal(after.find(x=>x.brand.toLowerCase()===brand).status,'closed');
    assert.equal((await f.call('GET','/api/outreach/opt-outs',undefined,f.token)).json.opt_outs.length,1);
    assert.equal((await f.call('POST','/api/outreach/opt-outs',{brand,blocked:false},f.token)).status,200);
    const restored=(await f.call('GET','/api/outreach',undefined,f.token)).json.outreach;
    assert.equal(restored.find(x=>x.brand.toLowerCase()===brand).status,'closed');
  }finally{await new Promise(resolve=>f.srv.close(resolve));f.db.close();}
});

test('Manual inbox receiving account separates sync identity and reply confirmation', async()=>{
  const f=await freshApp();
  try{
    const seed={platform:'Instagram',sender:'@same',message:'Identical synthetic note',message_type:'dm',status:'read'};
    const upload=async rows=>{
      const current=await f.call('GET','/api/sync',undefined,f.token);
      return f.call('POST','/api/sync',{base_version:current.json.sync_version,inbox:rows},f.token);
    };
    assert.equal((await f.call('POST','/api/inbox',seed,f.token)).status,400);
    assert.equal((await upload([{...seed,account:'@alpha'},{...seed,account:'@beta'}])).status,200);
    const identities=()=>Object.fromEntries(f.db.prepare(
      "SELECT account,id FROM inbox_messages WHERE message='Identical synthetic note'").all().map(p=>[p.account,p.id]));
    const before=identities();
    assert.equal((await upload([{...seed,account:'@beta',reply:'Only a draft'},{...seed,account:'@alpha'}])).status,200);
    assert.deepEqual(identities(),before);
    const p=`/api/inbox/${before['@beta']}`;
    assert.equal((await f.call('PUT',p,{reply_confirmed:true},f.token)).status,400);
    const logged=await f.call('PUT',p,{status:'replied',reply_confirmed:true},f.token);
    assert.equal(logged.status,200);
    assert.equal(logged.json.reply_confirmed,1);
    assert.equal(logged.json.account,'@beta');
  }finally{
    await new Promise(resolve=>f.srv.close(resolve));f.db.close();
  }
});

test('analytics sync preserves separately unknown and measured zero metrics', async () => {
  const f=await freshApp();
  try {
    const date='2026-01-02';
    const a={date,platform:'Instagram',account:'@alpha',followers:9,reach:80,engagement:null,posts_count:0};
    const b={date,platform:'Instagram',account:'@beta',followers:0,reach:null,engagement:null,posts_count:null};
    const base=await f.call('GET','/api/sync',undefined,f.token);
    const wrote=await f.call('POST','/api/sync',{base_version:base.json.sync_version,stats:[a,b]},f.token);
    assert.equal(wrote.status,200,JSON.stringify(wrote.json));
    const current=await f.call('GET','/api/sync',undefined,f.token);
    const rows=current.json.stats;
    assert.equal(rows.length,2);
    for (const expected of [a,b]) {
      const got=rows.find(row=>row.account===expected.account);
      for (const [k,v] of Object.entries(expected)) assert.equal(got[k],v,k);
    }
    const report=await f.call('GET','/api/analytics/summary?days=all',undefined,f.token);
    assert.equal(report.json.totals.reach,80);
    assert.equal(report.json.totals.engagement,null);
    assert.equal(report.json.totals.posts,0);
    assert.equal(report.json.platforms.find(row=>row.account==='@alpha').engagementRate,null);
  } finally {await new Promise(resolve=>f.srv.close(resolve));f.db.close();}
});
