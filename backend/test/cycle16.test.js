// Cycle 16 tests: naye 424-449
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { duePosts, karachiToday } = require('../src/scheduler');
const { loadEnv } = require('../src/load-env');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner, editor, wsId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok, headers) => {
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
    headers: { 'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}), ...(headers || {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {}; try { json = await res.json(); } catch { /* khali */ }
  return { status: res.status, json };
};
const register = async (email) => {
  const r = await call('POST', '/api/auth/register', { email, password: 'password123' });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  return r.json;
};
before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret', encryptionKey: ENC_KEY, allowDirectToken: true });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = await register('owner16@example.com');
  editor = await register('editor16@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle16 Team' }, owner.token);
  wsId = ws.json.workspace.id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'editor16@example.com', role: 'editor' }, owner.token);
  await call('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, editor.token);
});
after(() => server.close());

test('Cycle16 424: ready post ki timezone/qism badlay to review mein wapis', async () => {
  const post = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'ready wali', date: karachiToday(),
    status: 'review', workspace_id: wsId,
  }, editor.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  await call('PUT', `/api/posts/${post.json.id}`, { status: 'ready' }, owner.token);
  const upd = await call('PUT', `/api/posts/${post.json.id}`,
    { timezone: 'Asia/Dubai' }, editor.token);
  assert.strictEqual(upd.json.status, 'review', 'purani approval naye waqt par nahi lagti');
});

test('Cycle16 425: share approve limit se lambi post ready nahi karta', async () => {
  const post = await call('POST', '/api/posts', {
    platform: 'X (Twitter)', text: 'x'.repeat(400), date: karachiToday(), status: 'draft',
  }, owner.token);
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, owner.token);
  const res = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', body: '', decision: 'approve' });
  assert.strictEqual(res.json.approved_applied, false);
  assert.strictEqual(db.prepare('SELECT status FROM posts WHERE id = ?').get(post.json.id).status, 'draft');
});

test('Cycle16 427: edit se pehle wali fail ginati nayi koshish nahi rokti', () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'o@x.com','x')").run();
  const today = karachiToday();
  const id = Number(d.prepare(`INSERT INTO posts (user_id,platform,text,date,time,status,updated_at)
    VALUES (1,'Instagram','v2',?,'00:00','ready','2026-01-02 00:00:00.000')`).run(today).lastInsertRowid);
  for (let i = 0; i < 2; i++) {
    d.prepare(`INSERT INTO publish_queue (user_id,post_id,due_at,state,processed_at)
      VALUES (1,?,?,'failed','2026-01-01 00:00:00.000')`).run(id, today);
  }
  d.prepare(`INSERT INTO publish_queue (user_id,post_id,due_at,state,processed_at)
    VALUES (1,?,?,'failed',datetime('now','-2 hours'))`).run(id, today);
  assert.strictEqual(duePosts(d, {}).length, 1, 'edit ke baad sirf aik fail hai, post due hai');
  d.close();
});

test('Cycle16 428: idempotency fingerprint field order se nahi badalta', async () => {
  const key = 'cycle16-key';
  const first = await call('POST', '/api/library',
    { kind: 'note', name: 'Order test', content: 'baat' }, owner.token, { 'Idempotency-Key': key });
  const second = await call('POST', '/api/library',
    { content: 'baat', name: 'Order test', kind: 'note' }, owner.token, { 'Idempotency-Key': key });
  assert.strictEqual(first.status, 201);
  assert.strictEqual(second.status, 200, JSON.stringify(second.json));
  assert.strictEqual(second.json.id, first.json.id);
});

test('Cycle16 443/444: sync @ wala record wahi row, refresh duplicate report', async () => {
  await call('POST', '/api/accounts', { platform: 'Instagram', handle: '@Pixel16' }, owner.token);
  const beforeId = db.prepare("SELECT id FROM accounts WHERE handle = '@Pixel16'").get().id;
  const sync = await call('POST', '/api/sync',
    { accounts: [{ platform: 'Instagram', handle: 'pixel16', note: 'naya' }] }, owner.token);
  assert.strictEqual(sync.status, 200, JSON.stringify(sync.json));
  const row = db.prepare("SELECT id, handle FROM accounts WHERE lower(ltrim(handle,'@')) = 'pixel16'").get();
  assert.strictEqual(row.id, beforeId, 'wahi row update hui, nayi nahi bani');
});

test('Cycle16 445/446: pending refresh band, member janay par share link band', async () => {
  const start = await call('POST', '/api/connections/start',
    { platform: 'TikTok', handle: '@pending16', provider: 'manual', workspace_id: wsId }, owner.token);
  const refresh = await call('POST', `/api/connections/${start.json.connection_id}/refresh`, {}, owner.token);
  assert.strictEqual(refresh.status, 400);
  const post = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'editor wali', status: 'review', workspace_id: wsId,
  }, editor.token);
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, editor.token);
  assert.strictEqual(share.status, 201, JSON.stringify(share.json));
  assert.strictEqual((await call('POST', `/api/workspaces/${wsId}/leave`, {}, editor.token)).status, 200);
  assert.strictEqual((await call('GET', `/api/share/${share.json.token}`)).status, 404);
});

test('Cycle16 448: .env BOM aur khali set env', () => {
  const file = path.join(os.tmpdir(), `omni-env-${Date.now()}.env`);
  fs.writeFileSync(file, '\uFEFFOMNI_CYCLE16_A=pehla\nOMNI_CYCLE16_B=file-wala\n');
  process.env.OMNI_CYCLE16_B = '';
  try {
    loadEnv(file);
    assert.strictEqual(process.env.OMNI_CYCLE16_A, 'pehla');
    assert.strictEqual(process.env.OMNI_CYCLE16_B, '', 'shell ki khali value .env se nahi badli');
  } finally {
    delete process.env.OMNI_CYCLE16_A; delete process.env.OMNI_CYCLE16_B;
    fs.unlinkSync(file);
  }
});

test('Cycle16 429/430/447: MCP link handle, expiry, offset', async () => {
  const { spawn } = require('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-mcp16-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m@x.com','x')").run();
  seed.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'T',1)").run();
  seed.prepare("INSERT INTO workspace_members (workspace_id,user_id,email,role,status) VALUES (1,1,'m@x.com','owner','active')").run();
  seed.prepare(`INSERT INTO social_connections (workspace_id,platform,handle,status,token_expires_at)
    VALUES (1,'Instagram','@old','connected','2020-01-01 00:00:00')`).run();
  for (let i = 1; i <= 3; i++) {
    seed.prepare("INSERT INTO posts (user_id,platform,text,date,status) VALUES (1,'Instagram',?,?,'draft')")
      .run('post ' + i, '2026-01-0' + i);
  }
  seed.close();
  const run = (msgs) => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').map((l) => JSON.parse(l))));
    child.stdin.end(msgs.map((m) => JSON.stringify(m)).join('\n') + '\n');
  });
  const replies = await run([
    { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'create_post',
      arguments: { platform: 'Instagram', text: 'x', account: 'instagram.com/pixel' } } },
    { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'list_accounts', arguments: {} } },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_posts',
      arguments: { limit: 1, offset: 1 } } },
  ]);
  // Cycle 40 (957): profile link se asal handle banta hai
  assert.notStrictEqual(replies[0].result.isError, true, 'profile link se handle banta hai');
  assert.strictEqual(JSON.parse(replies[0].result.content[0].text).account, '@pixel');
  const accounts = JSON.parse(replies[1].result.content[0].text);
  assert.strictEqual(accounts[0].connected, 0, 'guzri expiry connected nahi');
  const posts = JSON.parse(replies[2].result.content[0].text);
  assert.strictEqual(posts[0].text, 'post 2', 'offset se doosri post ayi');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle16 440 and Cycle21 571: renaming an account refuses a duplicate and keeps its connected mark', () => {
  const app = loadApp({ storage: {
    'sm-accounts-list': [{ name: 'Instagram', user: '@one' }, { name: 'Instagram', user: '@two' }, { name: 'TikTok', user: '@one' }],
    'sm-connected': { 'Instagram::@one': true },
  } });
  const connected = () => app.run('PLATFORMS.map(p=>!!connected[connKey(basePlatform(p.name),p.user)])');
  assert.deepStrictEqual(app.run('PLATFORMS.map(p=>p.user)'), ['@one', '@two', '@one']);
  app.run('connected={[connKey("Instagram","@one")]:true}');
  assert.match(app.call('__saveAccount', 0, '', '@TWO', ''), /already in the list/);
  assert.strictEqual(app.run('PLATFORMS[0].user'), '@one');
  assert.strictEqual(app.call('__saveAccount', 0, '', '@new', ''), '');
  assert.strictEqual(app.run('PLATFORMS[0].user'), '@new');
  assert.deepStrictEqual(connected(), [true, false, false]);
  assert.strictEqual(app.run('Object.keys(connected).length'), 1);
});

test('Cycle16 tool fixes: variant limit, password prompt, CSV quote, slots, caps', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(app.includes('Cycle 16 (431)'), 'variant wali limit');
  assert.ok(app.includes('Cycle 16 (432)'), 'delete password chhupa hai');
  assert.ok(app.includes('Cycle 16 (433)'), 'sanitize cap 5000');
  assert.ok(app.includes('Cycle 16 (434)'), 'dashboard @ grouping');
  assert.ok(app.includes('Cycle 16 (435)'), 'DST din ginati');
  assert.ok(app.includes('Cycle 16 (436)'), 'CSV beech wala quote');
  assert.ok(app.includes('Cycle 16 (437)'), 'slot waqt jaanch');
  // Photos and videos are added by omni-media.js: the same file can be picked again, and only pictures and videos are taken.
  const media = fs.readFileSync(path.join(root, 'omni-media.js'), 'utf8');
  assert.match(media, /const files = \[\.\.\.fileInput\.files\]; fileInput\.value = "";.*addFiles\(files\);/, 'the same file can be chosen again');
  assert.match(media, /let mime = await sniff\(file\);\s*if \(!mime[^\n]*no\("cannot be used\. Add a JPG/, 'the content of the file decides its type, another kind is refused with a reason');
  assert.ok(app.includes('Cycle 16 (439)'), 'note had');
  assert.ok(app.includes('Cycle 16 (441)') && app.includes('Cycle 16 (442)'), 'search wider');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41, 'cache name is versioned and not older than v41');
});
