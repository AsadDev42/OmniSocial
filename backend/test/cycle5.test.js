// Cycle 5 tests: 77/80/81/88/138/168/188/189/191/195/196 + sync contract
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { openDb, MIGRATIONS } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken, verifyToken } = require('../src/auth');
const { loadKey, encryptToken, decryptToken, rotateToken } = require('../src/crypto-box');
const { parseExpiry, expiryState, refreshConnection } = require('../src/connect-team');
const { rotateAll } = require('../src/rotate-keys');

process.env.OMNI_QUIET_LOG = '1';
let server, base, db, token, userId, workspaceId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');

before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret', encryptionKey: ENC_KEY });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const reg = await call('POST', '/api/auth/register',
    { email: 'cycle5@test.pk', password: 'password123', name: 'Cycle Five' });
  token = reg.json.token; userId = reg.json.user.id;
  const ws = await call('GET', '/api/workspaces', undefined, token);
  workspaceId = ws.json.workspaces[0].id;
});
after(() => server.close());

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

test('Cycle5 81: token muddat 1 din', () => {
  const payload = verifyToken(signToken({ sub: 1 }, 's'), 's');
  assert.strictEqual(payload.exp - payload.iat, 24 * 3600);
});

test('Cycle5 80: register duplicate ka jawab aam hai, email ka pata nahi chalta', async () => {
  const dup = await call('POST', '/api/auth/register',
    { email: 'cycle5@test.pk', password: 'password123' });
  assert.strictEqual(dup.status, 409);
  assert.ok(!/pehle se registered/.test(dup.json.error));
});

test('Cycle5 80: rate limit hisaab database mein hai', async () => {
  await call('GET', '/api/auth/me', undefined, token);
  const n = db.prepare("SELECT COUNT(*) c FROM rate_limits WHERE key LIKE 'auth-me:%'").get().c;
  assert.ok(n >= 1);
});

test('Cycle5 138: sync contract, tool jo bhejta hai server wahi wapis deta hai', async () => {
  const push = await call('POST', '/api/sync', {
    posts: [{ platform: 'Instagram', account: '@pixel_2tech', text: 'Contract post', date: '2026-12-20', time: '09:00', status: 'ready', sort_order: 0 }],
    outreach: [{ brand: '@brandx', from_account: '@pixel_2tech', date: '2026-12-12', status: 'sent', status_date: '2026-12-12', status_dates: { sent: '2026-12-12' } }],
    stats: [{ platform: 'Instagram', date: '2026-12-12', followers: 100, reach: 50 }],
    bio: [{ name: 'Portfolio', url: 'https://example.com', sort: 0 }],
    accounts: [{ platform: 'Instagram', handle: '@pixel_2tech', note: 'note', connected: true }],
  }, token);
  assert.strictEqual(push.status, 200, JSON.stringify(push.json));
  const pull = await call('GET', '/api/sync', undefined, token);
  assert.strictEqual(pull.json.posts[0].text, 'Contract post');
  assert.strictEqual(pull.json.posts[0].account, '@pixel_2tech');
  assert.deepStrictEqual(pull.json.outreach[0].status_dates, { sent: '2026-12-12' });
  assert.strictEqual(pull.json.stats[0].followers, 100);
  assert.strictEqual(pull.json.bio[0].name, 'Portfolio');
  assert.strictEqual(pull.json.accounts[0].connected, 1);
});

test('Cycle5 191: posts/due limit aur total', async () => {
  const due = await call('GET', '/api/posts/due?limit=1', undefined, token);
  assert.strictEqual(due.status, 200);
  assert.ok(due.json.posts.length <= 1);
  assert.strictEqual(typeof due.json.total, 'number');
  assert.strictEqual((await call('GET', '/api/posts/due?limit=0', undefined, token)).status, 400);
});

test('Cycle5 188/77: expiry dono shaklon mein, expiring_soon nishaan', () => {
  const soon = new Date(Date.now() + 2 * 24 * 3600 * 1000);
  assert.ok(parseExpiry(soon.toISOString()) > new Date());
  assert.ok(parseExpiry(soon.toISOString().slice(0, 19).replace('T', ' ')) > new Date());
  assert.strictEqual(parseExpiry('ghalat-tareekh'), null);
  assert.strictEqual(expiryState({ status: 'connected', token_expires_at: soon.toISOString() }), 'expiring_soon');
  assert.strictEqual(expiryState({ status: 'connected', token_expires_at: '2020-01-01 00:00:00' }), 'expired');
});

test('Cycle5 189: refresh fetch par timeout signal jata hai', async () => {
  const key = loadKey(ENC_KEY);
  // Cycle 10 (276): refresh asal row par chalta hai, nakli row par
  // naya token save nahi hota is liye test bhi asal row banata hai
  const expires = new Date(Date.now() - 1000).toISOString().slice(0, 19).replace('T', ' ');
  const info = db.prepare(`INSERT INTO social_connections
    (workspace_id, connected_by, provider, platform, handle, status, refresh_token_enc, token_expires_at)
    VALUES (?, ?, 'bulkpublish', 'Instagram', '@c5refresh', 'connected', ?, ?)`)
    .run(workspaceId, userId, encryptToken('refresh-1', key), expires);
  const row = db.prepare('SELECT * FROM social_connections WHERE id = ?')
    .get(Number(info.lastInsertRowid));
  let seenSignal = null;
  const result = await refreshConnection(db, row, {
    key, env: { BULKPUBLISH_REFRESH_URL: 'https://provider.example/refresh' },
    fetchImpl: async (url, opts) => {
      seenSignal = opts.signal;
      return { ok: true, status: 200, json: async () => ({ access_token: 'new-token', expires_in: 3600 }) };
    },
  });
  assert.ok(seenSignal, 'timeout signal lazmi hai');
  assert.strictEqual(result.ok, true);
});

test('Cycle5 88: production mein alag key lazmi, rotate kaam karta hai', () => {
  const oldEnv = process.env.NODE_ENV; const oldKey = process.env.TOKEN_ENCRYPTION_KEY;
  process.env.NODE_ENV = 'production'; delete process.env.TOKEN_ENCRYPTION_KEY;
  assert.throws(() => loadKey('', 'jwt-secret'), /TOKEN_ENCRYPTION_KEY is required in production/);
  if (oldEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = oldEnv;
  if (oldKey !== undefined) process.env.TOKEN_ENCRYPTION_KEY = oldKey;
  const k1 = loadKey(crypto.randomBytes(32).toString('hex'));
  const k2 = loadKey(crypto.randomBytes(32).toString('hex'));
  const enc = encryptToken('secret-token', k1);
  assert.strictEqual(decryptToken(rotateToken(enc, k1, k2), k2), 'secret-token');
  assert.strictEqual(rotateToken('kharab', k1, k2), null);
  const r = rotateAll(db, k1, k2);
  assert.strictEqual(typeof r.rotated, 'number');
});

test('Cycle5 195/196: invite wala owner nahi, ghalat expiry reject', async () => {
  const inv = await call('POST', `/api/workspaces/${workspaceId}/invite`,
    { email: 'naya@test.pk', role: 'editor' }, token);
  assert.strictEqual(inv.status, 201);
  const members = await call('GET', `/api/workspaces/${workspaceId}/members`, undefined, token);
  const invited = members.json.members.find((m) => m.email === 'naya@test.pk');
  const promote = await call('PUT', `/api/workspaces/${workspaceId}/members/${invited.id}`,
    { role: 'owner' }, token);
  assert.strictEqual(promote.status, 400);
  const start = await call('POST', '/api/connections/start',
    { workspace_id: workspaceId, platform: 'TikTok', handle: '@pixel2tech' }, token);
  const bad = await call('POST', '/api/connections/complete',
    { connection_id: start.json.connection_id, state: start.json.state, expires_in: 'abc' }, token);
  // verify route na honay par 409 bhi ho sakta hai; asal baat: connected nahi lagta
  assert.ok([400, 409].includes(bad.status));
  const conns = await call('GET', `/api/connections?workspace_id=${workspaceId}`, undefined, token);
  const tt = conns.json.connections.find((c) => c.platform === 'TikTok');
  assert.notStrictEqual(tt.status, 'connected');
  assert.ok('expiry_state' in tt);
});

test('Cycle5 168: duplicate migration se pehle ginati log hoti hai', () => {
  const file = path.join(os.tmpdir(), `omni-cycle5-${Date.now()}.db`);
  const raw = new DatabaseSync(file);
  for (let i = 0; i < 4; i++) raw.exec(MIGRATIONS[i]);
  raw.exec('PRAGMA user_version = 4');
  raw.prepare("INSERT INTO users (email, password_hash) VALUES ('a@test.pk', 'x')").run();
  const ins = raw.prepare("INSERT INTO stats (user_id, date, platform, followers) VALUES (1, '2026-12-01', 'Instagram', ?)");
  ins.run(10); ins.run(20);
  raw.close();
  const warnings = [];
  const origWarn = console.warn; console.warn = (m) => warnings.push(String(m));
  try { openDb(file).close(); } finally { console.warn = origWarn; }
  assert.ok(warnings.some((w) => /1 duplicate/.test(w)), warnings.join(' | '));
  fs.rmSync(file, { force: true });
});

test('Cycle5 138: tool ke har getElementById ka element mojood hai', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  const used = new Set([...html.matchAll(/getElementById\("([^"]+)"\)/g)].map((m) => m[1]));
  const missing = [...used].filter((id) => !ids.has(id));
  assert.deepStrictEqual(missing, []);
  const dupIds = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    .filter((id, i, arr) => arr.indexOf(id) !== i);
  assert.deepStrictEqual([...new Set(dupIds)], []);
});
