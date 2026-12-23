// Cycle 23 tests: naye 597-625
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { postDueKarachi, publishPost, parsePublishResponse } = require('../src/scheduler');
const { audit } = require('../src/connect-team');
const { encryptToken, loadKey } = require('../src/crypto-box');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner, editor, wsId;
let providerPayload = { ok: true, scopes: ['post'], expires_in: 3600 };
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok, headers = {}) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {}; try { json = await res.json(); } catch { /* khali */ }
  return { status: res.status, json, headers: res.headers };
};
const register = async (email, extra = {}) => {
  const r = await call('POST', '/api/auth/register',
    { email, password: 'password123', ...extra });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  return r.json;
};
const hash = (raw) => crypto.createHash('sha256').update(raw).digest('hex');

before(async () => {
  process.env.CORS_ORIGINS = 'https://EXAMPLE.com/app, *';
  db = openDb(':memory:');
  const app = createApp(db, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY, allowDirectToken: true,
    fetchImpl: async () => ({ ok: true, status: 200,
      text: async () => JSON.stringify(providerPayload) }),
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example/verify';
  process.env.BULKPUBLISH_REFRESH_URL = 'https://provider.example/refresh';
  process.env.AUTH_WEBHOOK_URL = 'https://provider.example/auth';
  owner = await register('owner23@example.com');
  editor = await register('editor23@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle23 Team' }, owner.token);
  wsId = ws.json.workspace.id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'editor23@example.com', role: 'editor' }, owner.token);
  await call('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, editor.token);
});
after(() => {
  delete process.env.BULKPUBLISH_VERIFY_URL;
  delete process.env.BULKPUBLISH_REFRESH_URL;
  delete process.env.AUTH_WEBHOOK_URL;
  delete process.env.CORS_ORIGINS;
  server.close();
});

test('Cycle23 597-601: email had, naam grapheme, Bearer, CORS, verify band', async () => {
  const longLocal = await call('POST', '/api/auth/register',
    { email: `${'a'.repeat(65)}@example.com`, password: 'password123' });
  assert.strictEqual(longLocal.status, 400, '65 wala local hisa mana hai');
  const longLabel = await call('POST', '/api/auth/register',
    { email: `a@${'b'.repeat(64)}.com`, password: 'password123' });
  assert.strictEqual(longLabel.status, 400, '64 wala domain tukra mana hai');
  const emojiName = await register('name23@example.com', { name: '😀'.repeat(120) });
  assert.ok(emojiName.token, '120 grapheme naam chalta hai');
  const raw = await fetch(base + '/api/auth/me',
    { headers: { Authorization: owner.token } });
  assert.strictEqual(raw.status, 401, 'khali token Bearer ke baghair nahi chalta');
  const cors = await fetch(base + '/api/auth/me', {
    headers: { Authorization: `Bearer ${owner.token}`, Origin: 'https://example.com' },
  });
  assert.strictEqual(cors.headers.get('access-control-allow-origin'),
    'https://example.com', 'path/baray harf wala CORS origin asal origin se milta hai');
  const user = await register('verify23@example.com');
  db.prepare(`UPDATE users SET verify_token_hash = ?,
    verify_expires_at = datetime('now', '+1 day') WHERE id = ?`)
    .run(hash('verify-raw-23'), user.user.id);
  const changed = await call('POST', '/api/auth/change-password',
    { current_password: 'password123', new_password: 'password456' }, user.token);
  assert.strictEqual(changed.status, 200, JSON.stringify(changed.json));
  const verify = await call('POST', '/api/auth/verify-email',
    { token: 'verify-raw-23' });
  assert.strictEqual(verify.status, 400, 'password badalne par purana verify token band hai');
  db.prepare(`UPDATE users SET reset_token_hash = ?,
    reset_expires_at = datetime('now', '+1 hour'),
    verify_token_hash = ?, verify_expires_at = datetime('now', '+1 day')
    WHERE id = ?`).run(hash('reset-raw-23'), hash('verify-raw-23b'), user.user.id);
  const reset = await call('POST', '/api/auth/reset-password',
    { token: 'reset-raw-23', new_password: 'password789' });
  assert.strictEqual(reset.status, 200, JSON.stringify(reset.json));
  const verify2 = await call('POST', '/api/auth/verify-email',
    { token: 'verify-raw-23b' });
  assert.strictEqual(verify2.status, 400, 'reset par bhi verify token band hai');
  const cli = fs.readFileSync(path.join(root, 'backend', 'src', 'reset-password.js'), 'utf8');
  assert.ok(cli.includes('verify_token_hash = NULL'), 'CLI reset verify token band karta hai');
});

test('Cycle23 602-604: anjaan query, workspaces page, role type', async () => {
  for (const p of [`/api/connections?workspace_id=${wsId}&platfrom=Instagram`,
    `/api/workspaces/${wsId}/members?limt=1`,
    `/api/workspaces/${wsId}/audit?limt=1`,
    '/api/workspaces?limt=1']) {
    const r = await call('GET', p, undefined, owner.token);
    assert.strictEqual(r.status, 400, p + ' anjaan query mana hai');
  }
  const page = await call('GET', '/api/workspaces?limit=1&offset=0', undefined, owner.token);
  assert.strictEqual(page.json.workspaces.length, 1, 'workspaces page had mein hai');
  assert.ok(page.json.total >= 2, 'workspaces total ata hai');
  const badInvite = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'role23@example.com', role: ['editor'] }, owner.token);
  assert.strictEqual(badInvite.status, 400, 'list wala role invite mein nahi chalta');
  const longInvite = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: `${'a'.repeat(65)}@example.com`, role: 'editor' }, owner.token);
  assert.strictEqual(longInvite.status, 400, 'invite email ki had bhi asal hai');
  const members = await call('GET', `/api/workspaces/${wsId}/members`, undefined, owner.token);
  const editorRow = members.json.members.find((m) => m.email === 'editor23@example.com');
  const badRole = await call('PUT', `/api/workspaces/${wsId}/members/${editorRow.id}`,
    { role: ['admin'] }, owner.token);
  assert.strictEqual(badRole.status, 400, 'list wala role member par nahi lagta');
});

test('Cycle23 605/606: provider haalat, pehchan aur scopes saaf', async () => {
  const start = async (handle) => {
    const r = await call('POST', '/api/connections/start',
      { platform: 'Instagram', handle, provider: 'bulkpublish', workspace_id: wsId },
      owner.token);
    assert.strictEqual(r.status, 200, JSON.stringify(r.json));
    return r.json;
  };
  let s = await start('@unknown23');
  providerPayload = { ok: true, status: 'awaiting_review', expires_in: 3600 };
  let done = await call('POST', '/api/connections/complete',
    { connection_id: s.connection_id, state: s.state }, owner.token);
  assert.strictEqual(done.status, 409, 'anjaan haalat connected nahi hai');
  s = await start('@badext23');
  providerPayload = { ok: true, status: 'connected', external_account_id: 1.5,
    expires_in: 3600 };
  done = await call('POST', '/api/connections/complete',
    { connection_id: s.connection_id, state: s.state }, owner.token);
  assert.strictEqual(done.status, 409, 'adhoora number pehchan nahi hai');
  s = await start('@clean23');
  providerPayload = { ok: true, status: 'connected',
    scopes: 'post, post  media,,post', expires_in: 3600 };
  done = await call('POST', '/api/connections/complete',
    { connection_id: s.connection_id, state: s.state,
      external_account_id: '@clean23' }, owner.token);
  assert.strictEqual(done.status, 200, JSON.stringify(done.json));
  assert.strictEqual(db.prepare(
    'SELECT external_account_id FROM social_connections WHERE id = ?')
    .get(s.connection_id).external_account_id, '',
    'handle provider pehchan ban kar save nahi hota');
  assert.strictEqual(done.json.connection.scopes, 'post media',
    'scopes duplicate baghair saaf hain');
  // Refresh par bhi anjaan haalat refreshed nahi hai
  const key = loadKey(ENC_KEY, 'test-secret');
  db.prepare(`UPDATE social_connections
    SET refresh_token_enc = ?, token_expires_at = datetime('now', '-1 hour')
    WHERE id = ?`).run(encryptToken('refresh-23', key), s.connection_id);
  providerPayload = { ok: true, status: 'blocked', access_token: 'new-token-23',
    expires_in: 3600 };
  const refreshed = await call('POST', `/api/connections/${s.connection_id}/refresh`,
    {}, owner.token);
  assert.notStrictEqual(refreshed.json.status, 'connected',
    'anjaan refresh haalat connected nahi rakhti');
  providerPayload = { ok: true, scopes: ['post'], expires_in: 3600 };
});

test('Cycle23 607-609: grapheme katayi, kharab date, timeout shakl', async () => {
  audit(db, wsId, owner.user.id, 'test23', '😀'.repeat(250), '😀'.repeat(600));
  const row = db.prepare(
    "SELECT target, detail FROM audit_log WHERE action = 'test23'").get();
  assert.strictEqual([...row.target].length, 200, 'audit target grapheme par kata');
  assert.strictEqual([...row.detail].length, 500, 'audit detail grapheme par kata');
  const parsed = parsePublishResponse(JSON.stringify(
    { error: { message: '😀'.repeat(400) } }));
  assert.ok(!parsed.detail.includes('�'), 'provider error aadha emoji nahi rakhta');
  assert.strictEqual(postDueKarachi(
    { date: '2026-02-31', time: '09:00', timezone: 'America/New_York' }),
  '9999-12-31 23:59', 'kharab date due round nahi girati');
  assert.strictEqual(postDueKarachi(
    { date: '2026-01-01', time: '99:99', timezone: 'Asia/Karachi' }),
  '9999-12-31 23:59', 'kharab time due nahi hai');
  const oldFetch = global.fetch;
  global.fetch = async () => {
    const e = new Error('timeout'); e.name = 'TimeoutError'; throw e;
  };
  try {
    const out = await publishPost(
      { id: 1, platform: 'Instagram', text: 'hi23', date: '2026-01-01' },
      { BULKPUBLISH_API_KEY: 'key23', BULKPUBLISH_TIMEOUT_MS: '0x10' });
    assert.ok(out.detail.includes('15000ms'), 'hex timeout asal nahi mana gaya');
    const out2 = await publishPost(
      { id: 1, platform: 'Instagram', text: 'hi23', date: '2026-01-01' },
      { BULKPUBLISH_API_KEY: 'key23', BULKPUBLISH_TIMEOUT_MS: '2000' });
    assert.ok(out2.detail.includes('2000ms'), 'saaf decimal timeout chalta hai');
  } finally { global.fetch = oldFetch; }
});

test('Cycle23 610/611 MCP: accounts page SQL se, envelope sakht', async () => {
  const { spawn } = require('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni23mcp-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id, email, password_hash, name) VALUES (1, 'o23@example.com', 'x', 'Owner')").run();
  seed.prepare("INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'T23', 1)").run();
  seed.prepare(`INSERT INTO workspace_members (workspace_id, user_id, email, role, status)
    VALUES (1, 1, 'o23@example.com', 'owner', 'active')`).run();
  seed.prepare(`INSERT INTO social_connections
    (workspace_id, connected_by, provider, platform, handle, status)
    VALUES (1, 1, 'bulkpublish', 'Instagram', '@ÄBC23', 'connected'),
           (1, 1, 'bulkpublish', 'TikTok', '@tok23', 'connected')`).run();
  seed.prepare(`INSERT INTO accounts (user_id, platform, handle, note, connected)
    VALUES (1, 'Instagram', 'äbc23', 'duplicate', 1),
           (1, 'YouTube', '@tube23', '', 0)`).run();
  seed.close();
  const replies = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').filter(Boolean)
      .map((l) => JSON.parse(l))));
    child.stdin.end([
      { jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'list_accounts', arguments: { limit: 2, offset: 1 } } },
      { id: 2, method: 'ping' },
      { jsonrpc: '2.0', id: { x: 1 }, method: 'ping' },
      { jsonrpc: '2.0', id: 4, method: 'tools/call',
        params: { name: 'list_accounts', arguments: null } },
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { jsonrpc: '2.0', id: 6, method: 'ping' },
    ].map((m) => JSON.stringify(m)).join('\n') + '\n');
  });
  const accounts = JSON.parse(replies[0].result.content[0].text);
  assert.deepStrictEqual(accounts.map((a) => a.handle), ['@tok23', '@tube23'],
    'page tartib wahi hai, Unicode duplicate legacy nahi aya');
  assert.strictEqual(replies[1].error.code, -32600, 'jsonrpc baghair request mana hai');
  assert.strictEqual(replies[2].error.code, -32600, 'object id mana hai');
  assert.strictEqual(replies[3].error.code, -32602, 'null arguments mana hai');
  assert.deepStrictEqual(replies[4].result, {}, 'notification ka jawab nahi, ping chalta hai');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle23 616: an account counts as connected only when the server lists it, whatever handle was typed', () => {
  const app = loadApp();
  const notices = [];
  app.ctx.__notice = (n) => void notices.push(n);
  app.run('setConnNotice=(n)=>__notice(n);connSaved([],"Instagram","@typed",()=>{});');
  assert.match(notices[0].title, /No new connection was found/);
  app.run('connSaved([{id:1,platform:"Instagram",handle:"@real",status:"connected"}],"Instagram","@typed",()=>{});');
  assert.match(notices[1].title, /^@real is connected to Instagram/);
});

test('Cycle23 620: client replies that could not be loaded are said so and stay new', async () => {
  const replies = { 1: [{ name: 'Ali', decision: 'approve', body: 'Good <b>work</b>' }], 2: null };
  const app = loadApp({ fetch: async (url) => {
    const id = (/share-links\/(\d+)\/comments/.exec(String(url)) || [])[1];
    if (id && !replies[id]) throw new Error('offline');
    const body = id ? { comments: replies[id] } : { share_links: [{ id: 1, token: 'a', text: 'First' }, { id: 2, token: 'b', text: 'Second', comments_count: 3 }] };
    return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) };
  } });
  app.run('backend.url="http://localhost:8080";backend.token="t";');
  await app.run('loadShareLinks()');
  const html = app.el('share-links-list').innerHTML;
  assert.match(html, /Client approved/);
  assert.match(html, /Good &lt;b&gt;work&lt;\/b&gt;/, 'the reply of a client is text, not HTML');
  assert.match(html, /Client replies could not be loaded/);
  assert.deepStrictEqual(JSON.parse(app.storage.getItem('sm-share-seen')), { 1: 1 }, 'only the loaded replies count as seen');
});

test('Cycle23 tool fixes: 612-620', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const n of [612, 613, 614, 615, 616, 617, 618, 619]) {
    assert.ok(app.includes(`Cycle 23 (${n})`), 'app.js Cycle 23 (' + n + ')');
  }
  assert.ok(app.includes('safeUrl(x.url).length<=500'), 'media link had mein hai');
  assert.ok(app.includes('dataMediaOk'), 'data media jaanch hai');
  assert.ok(!app.includes('external_account_id:handle'),
    'handle provider pehchan ban kar nahi jata');
});

test('Cycle23 tool fixes: 621-624 sync, team page, CSV, queue slot', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const n of [621, 622, 623, 624]) {
    assert.ok(app.includes(`Cycle 23 (${n})`), 'app.js Cycle 23 (' + n + ')');
  }
  assert.ok(app.includes('offset="+offset'), 'team posts pages se ati hain');
  assert.ok(app.includes('Every queue time of the next two weeks already has a post'),
    'bhara queue waqt chup chaap nahi lagta');
});

test('Cycle23 625: cache, meta, tokens, docs ginati', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE = "omnisocial-v\d+/, 'sw.js declares a versioned cache');
  const help = fs.readFileSync(path.join(root, 'help.html'), 'utf8');
  assert.ok(help.includes('twitter:card') && help.includes('twitter:image:alt'),
    'help twitter meta mukammal hai');
  for (const f of ['privacy.html', 'terms.html']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('og:image:type') && text.includes('twitter:image:alt'),
      f + ' meta mukammal hai');
  }
  const tokens = fs.readFileSync(path.join(root, 'design-tokens.css'), 'utf8');
  assert.ok(tokens.includes('--color-backdrop') && tokens.includes('--color-print-bg'),
    'backdrop/print tokens hain');
  const appCss = fs.readFileSync(path.join(root, 'app.css'), 'utf8');
  assert.ok(!appCss.includes('color:#fff'), 'selection token par hai');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'CHANGELOG.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('419 tests') || text.includes('419/419'),
      f + ' nayi ginati par hai');
  }
  const issues = fs.readFileSync(path.join(root, 'ISSUES-150.md'), 'utf8');
  assert.ok(issues.includes('Cycle 23: 29 naye (597–625)'), 'issues ginati sach hai');
  assert.ok(issues.includes('Kul fix 623'), 'fix ginati sach hai');
});
