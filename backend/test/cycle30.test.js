'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { secretUrlOk } = require('../src/connect-team');

const root = path.join(__dirname, '..', '..');
const ENC_KEY = '883ce2f69864bb4016214a97f76f8e95b8629b59e228ed67006973d96f787ec3';
process.env.OMNI_QUIET_LOG = '1';
const db = openDb(':memory:');
const app = createApp(db, {
  jwtSecret: 'test-secret-30', encryptionKey: ENC_KEY, allowDirectToken: true,
  fetchImpl: async () => ({ ok: true, status: 200,
    text: async () => JSON.stringify({ ok: true }) }),
});
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());

async function call(method, p, body, token) {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = {};
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  return { status: res.status, json };
}
let owner;
test.before(async () => {
  const reg = await call('POST', '/api/auth/register',
    { name: 'Owner 30', email: 'owner30@x.com', password: 'owner-password-30' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = { token: reg.json.token, user: reg.json.user };
});

test('Cycle30 753/763: na-dikhne wala text aur khali history mana hai', async () => {
  for (const body of [
    { platform: 'Instagram', text: '‍‌' },
    { platform: 'Instagram', text: '́' },
    { platform: 'Instagram', text: 'ok', comment: '‍' },
    { platform: 'X', text: 'x'.repeat(300), status: 'ready',
      date: '2026-12-20', variants: { 'X (Twitter)': '‍' } },
    { platform: 'Instagram', text: 'h', history: [{}] },
    { platform: 'Instagram', text: 'h2', history: [{ at: '2026-01-01', what: '‍' }] },
  ]) {
    const r = await call('POST', '/api/posts', body, owner.token);
    assert.strictEqual(r.status, 400, JSON.stringify(body).slice(0, 80));
  }
  const brand = await call('POST', '/api/outreach', { brand: '‍' }, owner.token);
  assert.strictEqual(brand.status, 400);
  const ws = await call('POST', '/api/workspaces', { name: '‍' }, owner.token);
  assert.strictEqual(ws.status, 400);
  const reg = await call('POST', '/api/auth/register',
    { name: '‍', email: 'zwj30@x.com', password: 'password-12345' });
  assert.strictEqual(reg.status, 400);
  // Urdu ZWNJ aur emoji ZWJ asal text hai, chalta hai
  const ok = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'میں‌ نے 👨‍👩‍👧 دیکھا ❤️' }, owner.token);
  assert.strictEqual(ok.status, 201, JSON.stringify(ok.json));
});

test('Cycle30 760/761: summary kul do dafa nahi, account asal shakl mein', async () => {
  await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '@Pixel_2Tech', followers: 100 }, owner.token);
  await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '', followers: 1000 }, owner.token);
  const sum = await call('GET', '/api/analytics/summary', undefined, owner.token);
  assert.strictEqual(sum.status, 200);
  assert.strictEqual(sum.json.totals.followers, 100, 'named account asal ginati hai');
  const named = sum.json.platforms.find((p) => p.account === '@Pixel_2Tech');
  assert.ok(named, 'account @ aur baray harf samait ata hai');
});

test('Cycle30 762: ready post approve sync version bhi badhata hai', async () => {
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'ready30', status: 'ready', date: '2026-12-20' },
    owner.token);
  assert.strictEqual(post.status, 201);
  const before = db.prepare('SELECT sync_version FROM users WHERE id = ?')
    .get(owner.user.id).sync_version;
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, owner.token);
  const appr = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', body: 'ok', decision: 'approve' });
  assert.strictEqual(appr.status, 201);
  assert.strictEqual(appr.json.approved_applied, true);
  const after = db.prepare('SELECT sync_version FROM users WHERE id = ?')
    .get(owner.user.id).sync_version;
  assert.strictEqual(after, before + 1);
  const zwj = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: '‍', body: '‍', decision: 'comment' });
  assert.strictEqual(zwj.status, 400, 'na-dikhne wala comment mana hai');
});

test('Cycle30 769: secret URL IPv6 localhost par bhi chalta hai', () => {
  assert.strictEqual(secretUrlOk('http://[::1]:3000/hook'), true);
  assert.strictEqual(secretUrlOk('http://127.0.0.1:3000/hook'), true);
  assert.strictEqual(secretUrlOk('http://example.com/hook'), false);
});

test('Cycle30 753: MCP na-dikhne wala text/variant mana hai', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni30-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m30@x.com','x')").run();
  seed.close();
  const lines = [
    { jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name: 'create_post', arguments: { platform: 'Instagram', text: '‍' } } },
    { jsonrpc: '2.0', id: 2, method: 'tools/call',
      params: { name: 'create_post', arguments: {
        platform: 'X', text: 'x'.repeat(300), status: 'ready', date: '2026-12-20',
        variants: { 'X (Twitter)': '‍' } } } },
    { jsonrpc: '2.0', id: 3, method: 'tools/call',
      params: { name: 'add_outreach', arguments: { brand: '‍' } } },
  ];
  const replies = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath,
      [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').filter(Boolean)
      .map((l) => JSON.parse(l))));
    child.stdin.end(lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
  });
  assert.strictEqual(replies.length, 3);
  replies.forEach((r) => assert.ok(r.result.isError, 'na-dikhne wala mana hai'));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle30 tool: outreach restart, normBrand, duplicate account, queue sort', () => {
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('o.statusDates={sent:today}'), 'purani tareekhein saaf');
  assert.ok(appJs.includes('"p","reel","reels","stories","explore"'),
    'instagram post link brand nahi');
  assert.ok(appJs.includes('sameAccount(x.account,accountVal)'),
    'composer duplicate account par hai');
  assert.ok(appJs.includes('x.date===target&&sameAccount(x.account,p.account)'),
    'recycle duplicate account par hai');
  assert.ok(appJs.includes('manualSortGate'), 'queue move manual sort par hai');
  assert.ok(appJs.includes('openQueueDay'), 'calendar +N filter wala hai');
  assert.ok(appJs.includes('shownText'), 'lamba caption kata hua dikhta hai');
  assert.ok(appJs.includes('detailSeries'), 'analytics chart had mein hai');
  assert.ok(appJs.includes('team post","team posts'), 'CSV export sach kehta hai');
});

test('Cycle30 website/css/docs: preview had, touch 44, sach copy', () => {
  const web = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  assert.ok(web.includes('over 70,000'), 'ginati had par rukti hai');
  assert.ok(web.includes('hasVisible'), 'na-dikhne wala caption rukta hai');
  const css = fs.readFileSync(path.join(root, 'app.css'), 'utf8');
  assert.ok(css.includes('.more-menu button,.sidefoot .ghost'),
    'tablet touch target 44 hai');
  const llms = fs.readFileSync(path.join(root, 'llms.txt'), 'utf8')
    + fs.readFileSync(path.join(root, 'llms-full.txt'), 'utf8');
  assert.ok(!llms.includes('one HTML file'), 'one HTML wala jhoot nahi');
  assert.ok(!llms.includes('no post or account limits'), 'no limits wala jhoot nahi');
  const site = fs.readFileSync(path.join(root, 'website', 'index.html'), 'utf8');
  assert.ok(!site.includes('from the Library'), 'section ka asal naam hai');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE = "omnisocial-v\d+/, 'sw.js declares a versioned cache');
});
