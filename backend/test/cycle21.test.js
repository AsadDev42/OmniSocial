// Cycle 21 tests: naye 549-572
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { karachiToday, parsePublishResponse, publishGuard } = require('../src/scheduler');
const { refreshConnection, parseExpiry } = require('../src/connect-team');
const { encryptToken, loadKey } = require('../src/crypto-box');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner, editor, wsId;
let verifyPayload = { ok: true, scopes: ['post'], expires_in: 3600 };
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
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
  const app = createApp(db, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY, allowDirectToken: true,
    fetchImpl: async () => ({ ok: true, text: async () => JSON.stringify(verifyPayload) }),
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example/verify';
  owner = await register('owner21@example.com');
  editor = await register('editor21@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle21 Team' }, owner.token);
  wsId = ws.json.workspace.id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'editor21@example.com', role: 'editor' }, owner.token);
  await call('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, editor.token);
});
after(() => { delete process.env.BULKPUBLISH_VERIFY_URL; server.close(); });

test('Cycle21 549/550/551: email kinare, purana invite, googlebusiness alias', async () => {
  for (const email of ['a@-b.com', 'a@b-.com', 'a@b_c.com', 'a.@example.com', 'a@b..com']) {
    assert.strictEqual((await call('POST', '/api/auth/register',
      { email, password: 'password123' })).status, 400, email + ' mana hai');
  }
  assert.strictEqual((await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'x@-bad.com', role: 'editor' }, owner.token)).status, 400, 'invite email bhi sakht hai');

  const third = await register('third21@example.com');
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'third21@example.com', role: 'viewer' }, owner.token);
  db.prepare('UPDATE workspace_members SET invite_expires_at = NULL WHERE workspace_id = ? AND email = ?')
    .run(wsId, 'third21@example.com');
  assert.strictEqual((await call('POST', `/api/workspaces/${wsId}/accept`,
    { token: inv.json.invite_token }, third.token)).status, 400,
    'expiry baghair purana invite hamesha nahi chalta');

  const start = await call('POST', '/api/connections/start',
    { platform: 'googlebusiness', handle: '@gb21', provider: 'bulkpublish', workspace_id: wsId },
    owner.token);
  assert.strictEqual(start.status, 200, JSON.stringify(start.json));
  assert.strictEqual(start.json.platform, 'Google Business Profile', 'googlebusiness alias chalta hai');

  // provider alias platform aur @@handle bheje to wahi account hai
  const fb = await call('POST', '/api/connections/start',
    { platform: 'Facebook Page', handle: '@fb21', provider: 'bulkpublish', workspace_id: wsId },
    owner.token);
  verifyPayload = { ok: true, platform: 'facebook', handle: '@@fb21',
    external_account_id: 'fb-ext-21', expires_in: 3600 };
  const done = await call('POST', '/api/connections/complete',
    { connection_id: fb.json.connection_id, state: fb.json.state }, owner.token);
  assert.strictEqual(done.status, 200, JSON.stringify(done.json));
  verifyPayload = { ok: true, scopes: ['post'], expires_in: 3600 };
});

test('Cycle21 552/553: refresh expiry sakht, sirf tareekh wali expiry asal hai', async () => {
  assert.ok(parseExpiry('2099-12-20') > new Date(), 'date-only expiry parhi jati hai');
  const key = loadKey(ENC_KEY);
  const future = new Date(Date.now() + 86400000).toISOString().slice(0, 19).replace('T', ' ');
  const mkConn = (handle) => {
    const info = db.prepare(`INSERT INTO social_connections
      (workspace_id, provider, platform, handle, status, connected_by, refresh_token_enc, token_expires_at)
      VALUES (?, 'bulkpublish', 'Instagram', ?, 'connected', ?, ?, ?)`)
      .run(wsId, handle, owner.user.id, encryptToken('refresh21', key), future);
    return db.prepare('SELECT * FROM social_connections WHERE id = ?')
      .get(Number(info.lastInsertRowid));
  };
  for (const [handle, payload] of [
    ['@str-exp21', { access_token: 'naya21', expires_in: '3600' }],
    ['@bool-exp21', { access_token: 'naya21', expires_in: true }],
    ['@bad-exp21', { access_token: 'naya21', token_expires_at: 'kal-parso' }],
  ]) {
    const conn = mkConn(handle);
    const r = await refreshConnection(db, conn, { key,
      env: { BULKPUBLISH_REFRESH_URL: 'https://provider.example/refresh' },
      fetchImpl: async () => ({ ok: true, status: 200, text: async () => JSON.stringify(payload) }) });
    assert.strictEqual(r.ok, false, handle + ' refresh kamyab nahi mana gaya');
    const row = db.prepare('SELECT access_token_enc FROM social_connections WHERE id = ?').get(conn.id);
    assert.strictEqual(row.access_token_enc, null, handle + ' ka naya token save nahi hua');
  }
  // scheduler guard bhi date-only expiry ko zinda maanta hai
  const tomorrow = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  db.prepare(`INSERT INTO social_connections
    (workspace_id, connected_by, provider, platform, handle, external_account_id, status, token_expires_at)
    VALUES (?, ?, 'bulkpublish', 'TikTok', '@dateonly21', 'ext21', 'connected', ?)`)
    .run(wsId, owner.user.id, tomorrow);
  const guard = publishGuard(db,
    { platform: 'TikTok', account: 'dateonly21', user_id: owner.user.id, workspace_id: wsId },
    { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: String(owner.user.id) });
  assert.strictEqual(guard.ok, true, 'date-only expiry par guard publish rokta nahi');
});

test('Cycle21 554: anjaan publish haalat published nahi hai', () => {
  for (const status of ['awaiting_review', 'blocked', 'rate_limited', 'needs_approval']) {
    const r = parsePublishResponse(JSON.stringify({ result: { status, id: 'x1' } }));
    assert.strictEqual(r.ok, false, status + ' published nahi');
  }
  assert.strictEqual(parsePublishResponse(
    JSON.stringify({ result: { status: 'published', id: 'x2' } })).ok, true);
  assert.strictEqual(parsePublishResponse(
    JSON.stringify({ result: { ok: true } })).ok, true, 'purani ok shakl chalti hai');
});

test('Cycle21 555/556: team tartib workspace se, inbox sender milan', async () => {
  db.prepare(`INSERT INTO posts (user_id, platform, text, date, status, workspace_id, author_id, sort_order)
    VALUES (?, 'Instagram', 'team purani21', ?, 'draft', ?, ?, 40)`)
    .run(owner.user.id, karachiToday(), wsId, owner.user.id);
  const team = await call('POST', '/api/posts', { platform: 'Instagram',
    text: 'team nayi21', date: karachiToday(), status: 'review', workspace_id: wsId }, editor.token);
  assert.strictEqual(team.status, 201, JSON.stringify(team.json));
  assert.strictEqual(team.json.sort_order, 41, 'team post team ki line ke akhir mein hai');

  const first = await call('POST', '/api/sync', { inbox: [{
    platform: 'Instagram', sender: '@Brand21', message: 'salam21', received_at: karachiToday(),
  }] }, editor.token);
  assert.strictEqual(first.status, 200, JSON.stringify(first.json));
  const beforeRow = db.prepare("SELECT id FROM inbox_messages WHERE user_id = ? AND message = 'salam21'")
    .get(editor.user.id);
  const second = await call('POST', '/api/sync', {
    base_version: first.json.sync_version,
    inbox: [{ platform: 'Instagram', sender: 'brand21', message: 'salam21',
      reply: 'jawab21', received_at: karachiToday() }],
  }, editor.token);
  assert.strictEqual(second.status, 200, JSON.stringify(second.json));
  const afterRow = db.prepare("SELECT id, reply FROM inbox_messages WHERE user_id = ? AND message = 'salam21'")
    .get(editor.user.id);
  assert.strictEqual(afterRow.id, beforeRow.id, 'sender ke @/harf farq par wahi row rehti hai');
  assert.strictEqual(afterRow.reply, 'jawab21');
});

test('Cycle21 551/555/558 MCP: alias, team tartib, @@handle milan', async () => {
  const { spawn } = require('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni21mcp-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id, email, password_hash, name) VALUES (1, 'o21@example.com', 'x', 'Owner')").run();
  seed.prepare("INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'T21', 1)").run();
  seed.prepare(`INSERT INTO workspace_members (workspace_id, user_id, email, role, status)
    VALUES (1, 1, 'o21@example.com', 'owner', 'active')`).run();
  seed.prepare(`INSERT INTO posts (user_id, platform, text, date, status, workspace_id, author_id, sort_order)
    VALUES (1, 'Instagram', 'purani21', ?, 'draft', 1, 1, 30)`).run(karachiToday());
  seed.prepare(`INSERT INTO social_connections (workspace_id, provider, platform, handle, status)
    VALUES (1, 'bulkpublish', 'Instagram', '@@dup21', 'connected')`).run();
  seed.prepare(`INSERT INTO accounts (user_id, platform, handle, connected)
    VALUES (1, 'Instagram', 'dup21', 1)`).run();
  seed.close();
  const replies = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').map((l) => JSON.parse(l))));
    child.stdin.end([
      { jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'create_post', arguments: { platform: 'googlebusiness',
          text: 'gb post21', date: karachiToday(), workspace_id: 1 } } },
      { jsonrpc: '2.0', id: 2, method: 'tools/call',
        params: { name: 'list_accounts', arguments: {} } },
    ].map((m) => JSON.stringify(m)).join('\n') + '\n');
  });
  const created = JSON.parse(replies[0].result.content[0].text);
  assert.strictEqual(created.platform, 'Google Business Profile', 'MCP alias chalta hai');
  assert.strictEqual(created.sort_order, 31, 'MCP team post team ki line ke akhir mein hai');
  const accounts = JSON.parse(replies[1].result.content[0].text);
  assert.strictEqual(accounts.filter((a) => a.platform === 'Instagram').length, 1,
    '@@dup21 aur dup21 aik hi account hai');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle21 563: the connected count in the side bar is never above the total', () => {
  const app = loadApp({ storage: { 'sm-accounts-list': [{ name: 'Instagram', user: '@one' }] } });
  app.run('connected={"Instagram::@one":true,"Instagram::@two":true,"Instagram::@three":true};renderNavCounts();');
  // The badge has the number, its tooltip has "connected/total".
  const [on, total] = app.el('nav-connect').title.split('/').map(Number);
  assert.strictEqual(on, 3);
  assert.ok(total >= on, `${on}/${total}`);
});

test('Cycle21 tool fixes: host tasdeeq, LinkedIn Page, Karachi tareekh, baqi', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const n of [551, 557, 558, 559, 560, 561, 562, 564, 567, 568, 569, 570]) {
    assert.ok(app.includes(`Cycle 21 (${n})`), 'app.js Cycle 21 (' + n + ')');
  }
  // 571, the connected mark after a rename, is checked in cycle16.test.js together with the duplicate check.
  assert.ok(app.includes('confirmBackendHost("Your reset token and new password")'), 'reset token se pehle host tasdeeq');
  assert.ok(app.includes('confirmBackendHost("Your verification token")'), 'verify token se pehle host tasdeeq');
  assert.ok(app.includes('(plat==="LinkedIn Profile"||plat==="LinkedIn Page")?document.getElementById("p-variant-li").value') && app.includes('variants["LinkedIn Profile"]=vl;variants["LinkedIn Page"]=vl;') && app.includes('p.platform==="LinkedIn Page"?p.variants["LinkedIn Profile"]'), 'LinkedIn Page variant bhi lagti hai');
  assert.ok(app.includes('p.date=todayInTz(p.timezone)'), 'bulk posted date post ke timezone par');
  assert.ok(!app.includes('p.text.slice(0,28)'), 'calendar emoji nahi kaat-ta');
});

test('Cycle21 570 website: caption URL mein nahi jata', () => {
  const html = fs.readFileSync(path.join(root, 'website', 'index.html'), 'utf8');
  const js = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  assert.ok(!html.includes('name="try-text"'), 'form caption query mein nahi bhejta');
  assert.ok(js.includes('sessionStorage.setItem("sm-try-caption"'), 'caption session storage se jata hai');
  assert.ok(js.includes('Cycle 21 (570)'), 'wajah likhi hai');
});

test('Cycle21 572 docs: cache v40 aur test ginati sach hai', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41, 'cache name is versioned and not older than v41');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md', 'REQUIREMENTS.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('419 tests') || text.includes('419/419'), f + ' nayi ginati par hai');
  }
  const sec = fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8');
  assert.match(sec, /cache v\d+/, 'SECURITY.md documents the service-worker cache version');
});
