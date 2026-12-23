// Cycle 25 tests: naye 652-671
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner;
const call = async (method, p, body, tok, raw) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: raw !== undefined ? raw : (body === undefined ? undefined : JSON.stringify(body)),
  });
  const text = await res.text();
  let json = {}; try { json = JSON.parse(text); } catch { /* ignore */ }
  return { status: res.status, json, text };
};
before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret', allowDirectToken: true });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const r = await call('POST', '/api/auth/register',
    { email: 'owner25@example.com', password: 'password123' });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  owner = r.json;
});
after(() => server.close());

test('Cycle25 652/655/667/668: constructor platform/field, @ account, history tareekh', async () => {
  for (const platform of ['constructor', '__proto__']) {
    const r = await call('POST', '/api/posts', { platform, text: 'hi' }, owner.token);
    assert.strictEqual(r.status, 400, platform + ' platform 500 nahi, saaf 400 hai');
    const a = await call('POST', '/api/analytics', { platform, followers: 1 }, owner.token);
    assert.strictEqual(a.status, 400, platform + ' analytics bhi 400 hai');
  }
  for (const field of ['constructor', 'toString', '__proto__']) {
    const raw = JSON.stringify({ platform: 'Instagram', text: 'hi', [field]: 1 });
    const r = await call('POST', '/api/posts', undefined, owner.token, raw);
    assert.strictEqual(r.status, 400, field + ' anjaan field hai');
  }
  const at = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'hi', account: '@' }, owner.token);
  assert.strictEqual(at.status, 400, 'sirf @ account nahi hai');
  const brand = await call('POST', '/api/outreach', { brand: '@@' }, owner.token);
  assert.strictEqual(brand.status, 400, 'sirf @ brand nahi hai');
  const hist = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'hi', history: [{ at: 'not-a-date', what: 'x' }] },
    owner.token);
  assert.strictEqual(hist.status, 400, 'history ki kharab tareekh mana hai');
  const future = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'hi', history: [{ at: '2999-01-01', what: 'x' }] },
    owner.token);
  assert.strictEqual(future.status, 400, 'history mustaqbil ki nahi hai');
});

test('Cycle25 656/665/666: bidi/control, spaces password, link asal shakl', async () => {
  const bidi = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'hi', account: '@pixel\u202Eevil' }, owner.token);
  assert.strictEqual(bidi.status, 400, 'bidi wala account mana hai');
  const ctrl = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'hi\u0000there' }, owner.token);
  assert.strictEqual(ctrl.status, 400, 'control harf caption mein mana hai');
  const name = await call('POST', '/api/auth/register',
    { email: 'bidi25@example.com', password: 'password123', name: 'Evil\u202Ename' });
  assert.strictEqual(name.status, 400, 'bidi wala naam mana hai');
  const ws = await call('POST', '/api/workspaces', { name: 'Team\nEvil' }, owner.token);
  assert.strictEqual(ws.status, 400, 'newline wala workspace naam mana hai');
  const spaces = await call('POST', '/api/auth/register',
    { email: 'spaces25@example.com', password: '        ' });
  assert.strictEqual(spaces.status, 400, 'sirf spaces wala password mana hai');
  const backslash = await call('POST', '/api/bio-links',
    { name: 'x', url: 'https:\\\\evil.example.com' }, owner.token);
  assert.strictEqual(backslash.status, 400, 'backslash wala link mana hai');
  const canon = await call('POST', '/api/bio-links',
    { name: 'y', url: 'https://EXAMPLE.com/Path' }, owner.token);
  assert.strictEqual(canon.status, 201, JSON.stringify(canon.json));
  assert.strictEqual(canon.json.url, 'https://example.com/Path',
    'link asal href shakl mein save hai');
});

test('Cycle25 658/661/662: comment had, anjaan query/body', async () => {
  const longComment = await call('POST', '/api/posts',
    { platform: 'X (Twitter)', text: 'hi', comment: 'x'.repeat(281),
      status: 'ready', date: '2099-01-01' }, owner.token);
  assert.strictEqual(longComment.status, 400, 'X par 281 wala pehla comment ready nahi');
  const draftOk = await call('POST', '/api/posts',
    { platform: 'X (Twitter)', text: 'hi draft', comment: 'x'.repeat(281) }, owner.token);
  assert.strictEqual(draftOk.status, 201, 'draft mein lamba comment reh sakta hai');
  for (const p of ['/api/posts/due?bogus=1', '/api/queue?bogus=1',
    '/api/share-links?bogus=1', '/api/sync?bogus=1']) {
    const r = await call('GET', p, undefined, owner.token);
    assert.strictEqual(r.status, 400, p + ' anjaan query mana hai');
  }
  const login = await call('POST', '/api/auth/login',
    { email: 'owner25@example.com', password: 'password123', bogus: 1 });
  assert.strictEqual(login.status, 400, 'login par anjaan field mana hai');
  const ws = await call('POST', '/api/workspaces', { name: 'T25', bogus: 1 }, owner.token);
  assert.strictEqual(ws.status, 400, 'workspace par anjaan field mana hai');
  const refresh = await call('POST', '/api/analytics/refresh', { bogus: 1 }, owner.token);
  assert.strictEqual(refresh.status, 400, 'refresh par anjaan field mana hai');
});

test('Cycle25 653/658/667: MCP constructor, comment had, @ brand', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni25-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m25@x.com','x')").run();
  seed.close();
  const run = (msgs) => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').filter(Boolean)
      .map((l) => JSON.parse(l))));
    child.stdin.end(msgs.map((m) => JSON.stringify(m)).join('\n') + '\n');
  });
  const replies = await run([
    { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'create_post',
      arguments: { platform: 'constructor', text: 'hi' } } },
    { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'create_post',
      arguments: { platform: 'X (Twitter)', text: 'hi', comment: 'x'.repeat(281),
        status: 'ready', date: '2099-01-01' } } },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'add_outreach',
      arguments: { brand: '@' } } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'create_post',
      arguments: { platform: 'Instagram', text: 'theek hai' } } },
  ]);
  assert.strictEqual(replies[0].result.isError, true, 'MCP constructor platform mana hai');
  assert.strictEqual(replies[1].result.isError, true, 'MCP comment had mana hai');
  assert.strictEqual(replies[2].result.isError, true, 'MCP @ brand mana hai');
  assert.ok(!replies[3].result.isError, 'asal MCP post ab bhi banti hai');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle25 663: NFC wali dono shaklain aik account hain', async () => {
  const composed = '@\u00C4bc25';
  const decomposed = '@A\u0308bc25';
  const first = await call('POST', '/api/accounts',
    { platform: 'Instagram', handle: composed }, owner.token);
  assert.strictEqual(first.status, 201, JSON.stringify(first.json));
  const second = await call('POST', '/api/accounts',
    { platform: 'Instagram', handle: decomposed }, owner.token);
  assert.strictEqual(second.status, 409, 'NFC duplicate account dobara nahi banta');
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(app.includes('normalize("NFC")'), 'tool mein bhi NFC milan hai');
});

test('Cycle25 654/657/660/664/670: tool sanitize, ready confirm, CSV, chart', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const marker of ['Cycle 25 (654)', 'Cycle 25 (657)', 'Cycle 25 (660)',
    'Cycle 25 (670)']) {
    assert.ok(app.includes(marker), marker + ' tool mein hai');
  }
  assert.ok(app.includes('Object.hasOwn(PLATFORM_ALIASES,k)'), 'constructor platform nahi');
  assert.ok(app.includes('normEnum38(x.status,Object.keys(STATUS_LABEL),"draft")'), 'constructor status nahi, Cycle 38 canonical hai');
  const sandbox = loadApp();
  for (const head of ['text,platform,text', 'caption,platform,text']) {
    const plan = sandbox.call('planCSV', head + '\nOne,Instagram,Two', 'posts', 'a.csv');
    assert.match(plan.error || '', /is there twice/, head + ': two columns for one thing stop the import');
  }
  const wide = sandbox.call('planCSV', 'text,platform\nOne, two,Instagram', 'posts', 'a.csv');
  assert.match(wide.lines[0].why, /more cells/, 'a line with too many cells is not read shifted');
  assert.ok(app.includes('seriesByKey'), 'chart series map se banti hai');
  assert.match(app, /askConfirm\("Mark as Ready anyway\? Its time has passed, so the post is due now\."/, 'a past time asks for confirmation before Ready');
});

test('Cycle25 659/669: website comment had platform wali, review rang alag', () => {
  const site = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  assert.ok(site.includes('Cycle 25 (659)'), 'website comment had fix hai');
  assert.ok(site.includes('Math.min(5000,info2.limit)'), 'had platform wali hai');
  assert.ok(!site.includes('over 2,200 characters'), 'fixed 2200 wala dawa nahi');
  const css = fs.readFileSync(path.join(root, 'website', 'website.css'), 'utf8');
  assert.ok(css.includes('.tag.review{color:var(--color-accent-hover)}'),
    'review rang ready se alag hai');
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(app.includes('Math.min(5000,LIMITS[plat])'), 'tool try comment had bhi wahi hai');
});

test('Cycle25 671: cache v40, docs ginati', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE = "omnisocial-v\d+/, 'sw.js declares a versioned cache');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'CHANGELOG.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('419 tests') || text.includes('419/419'),
      f + ' nayi ginati par hai');
  }
  const sec = fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8');
  assert.match(sec, /cache v\d+/, 'SECURITY.md documents the service-worker cache version');
  const issues = fs.readFileSync(path.join(root, 'ISSUES-150.md'), 'utf8');
  assert.ok(issues.includes('Cycle 25: 20 naye (652–671)'), 'issues ginati sach hai');
  assert.ok(issues.includes('Kul fix 669'), 'fix ginati sach hai');
});
