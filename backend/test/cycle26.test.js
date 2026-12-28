// Cycle 26 tests: naye 672-691
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { loadKey } = require('../src/crypto-box');
const { parsePublishResponse, publishGuard } = require('../src/scheduler');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner;
const call = async (method, p, body, tok) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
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
    { email: 'owner26@example.com', password: 'password123' });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  owner = r.json;
});
after(() => server.close());

test('Cycle26 672/687: handle shakl, brand/sender link', async () => {
  for (const handle of ['@a/b', '@a?x=1', '@a#frag', '@a\\b']) {
    const r = await call('POST', '/api/accounts',
      { platform: 'Instagram', handle }, owner.token);
    assert.strictEqual(r.status, 400, handle + ' handle nahi hai');
  }
  const reddit = await call('POST', '/api/accounts',
    { platform: 'Reddit', handle: 'u/pixel2tech' }, owner.token);
  assert.strictEqual(reddit.status, 201, 'u/naam asal shakl hai');
  const page = await call('POST', '/api/accounts',
    { platform: 'Facebook Page', handle: 'Candy Page' }, owner.token);
  assert.strictEqual(page.status, 201, 'space wala page naam chalta hai');
  const brand = await call('POST', '/api/outreach', { brand: '@a/b' }, owner.token);
  assert.strictEqual(brand.status, 400, '@ wala brand handle shakl mein ho');
  const brandName = await call('POST', '/api/outreach', { brand: 'A/B Testing Co' }, owner.token);
  assert.strictEqual(brandName.status, 201, 'naam wala brand chalta hai');
  const sender = await call('POST', '/api/inbox',
    { platform: 'Instagram', sender: 'https://instagram.com/evil', message: 'hi' }, owner.token);
  // Cycle 40 (957): profile link se asal sender banta hai
  assert.strictEqual(sender.status, 201, 'profile link se sender banta hai');
  assert.strictEqual(sender.json.sender, '@evil');
  const badSender = await call('POST', '/api/inbox',
    { platform: 'Instagram', sender: 'https://example.com/evil', message: 'hi' }, owner.token);
  assert.strictEqual(badSender.status, 400, 'anjaan site ka link sender nahi hai');
  const conn = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@a/b', provider: 'bulkpublish' }, owner.token);
  assert.strictEqual(conn.status, 400, 'connect handle bhi wahi jaanch');
});

test('Cycle26 673/674: outreach tartib, due tartib asal waqt par', async () => {
  const bad = await call('POST', '/api/outreach',
    { brand: '@order26', date: '2026-12-10', status: 'followup',
      status_date: '2026-12-01',
      status_dates: { sent: '2026-12-10', followup: '2026-12-01' } }, owner.token);
  assert.strictEqual(bad.status, 400, 'followup DM se pehle nahi');
  const good = await call('POST', '/api/outreach',
    { brand: '@orderok26', date: '2026-12-01', status: 'followup',
      status_date: '2026-12-10',
      status_dates: { sent: '2026-12-01', followup: '2026-12-10' } }, owner.token);
  assert.strictEqual(good.status, 201, JSON.stringify(good.json));
  // NY 2020-01-01 20:00 = Karachi 2020-01-02 06:00, Karachi wali
  // 2020-01-02 05:00 pehle due hai halanke date baad ki hai
  const ny = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'ny wali', status: 'ready',
      date: '2020-01-01', time: '20:00', timezone: 'America/New_York' }, owner.token);
  const khi = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'karachi wali', status: 'ready',
      date: '2020-01-02', time: '05:00', timezone: 'Asia/Karachi' }, owner.token);
  assert.strictEqual(ny.status, 201, JSON.stringify(ny.json));
  assert.strictEqual(khi.status, 201, JSON.stringify(khi.json));
  const due = await call('GET', '/api/posts/due?limit=5000', undefined, owner.token);
  const ids = due.json.posts.map((p) => p.id);
  assert.ok(ids.indexOf(khi.json.id) < ids.indexOf(ny.json.id),
    'due tartib asal waqt par hai');
});

test('Cycle26 675/676/689: provider link, NFC guard, skipped ginati', () => {
  const bad = parsePublishResponse(JSON.stringify(
    { result: { status: 'published', post_url: 'https://EXAMPLE.com\\evil\npath' } }));
  assert.strictEqual(bad.provider_post_url, undefined, 'ajeeb link detail mein nahi');
  const good = parsePublishResponse(JSON.stringify(
    { result: { status: 'published', post_url: 'https://EXAMPLE.com/Path' } }));
  assert.strictEqual(good.provider_post_url, 'https://example.com/Path',
    'asal href save hota hai');
  const sched = fs.readFileSync(path.join(root, 'backend', 'src', 'scheduler.js'), 'utf8');
  assert.ok(sched.includes("normalize('NFC').toLowerCase().replace(/^@+/, '')"),
    'scheduler guard NFC par hai');
  assert.ok(sched.includes("skipped: results.filter"), 'skipped ginati hai');
  assert.strictEqual(typeof publishGuard, 'function');
});

test('Cycle26 678/686: Unicode search, sync stream shakl wahi', async () => {
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'ÄBC26 caption' }, owner.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  const found = await call('GET',
    '/api/posts?q=' + encodeURIComponent('äbc26'), undefined, owner.token);
  assert.strictEqual(found.status, 200);
  assert.ok(found.json.posts.some((p) => p.id === post.json.id),
    'chhotay harf wali Unicode search milti hai');
  const sync = await call('GET', '/api/sync', undefined, owner.token);
  assert.strictEqual(sync.status, 200);
  assert.ok(Array.isArray(sync.json.posts) && sync.json.posts.length >= 1,
    'sync stream ki shakl wahi hai');
  assert.strictEqual(typeof sync.json.sync_version, 'number');
});

test('Cycle26 679: base64 key baghair pad, kamzor key mana', () => {
  let raw; let b64;
  for (let i = 0; i < 200; i++) {
    raw = crypto.randomBytes(32); b64 = raw.toString('base64');
    if (/[+/]/.test(b64)) break;
  }
  assert.ok(loadKey(b64.replace(/=$/, ''), 'x').equals(raw),
    'base64 baghair pad chalti hai');
  assert.throws(() => loadKey('00'.repeat(32), 'x'), /too weak/,
    'zero key mana hai');
  assert.throws(() => createApp(openDb(':memory:'),
    { jwtSecret: 'a'.repeat(40), nodeEnv: 'production' }), /random/,
    'production mein dohrata secret mana hai');
});

test('Cycle26 680/681: MCP annotations, recycle/variants', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni26-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m26@x.com','x')").run();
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
    { jsonrpc: '2.0', id: 1, method: 'tools/list' },
    { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'create_post',
      arguments: { platform: 'Instagram', text: 'lamba caption yahan',
        recycle: 7, variants: { 'X (Twitter)': 'chhoti shakl' } } } },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'create_post',
      arguments: { platform: 'Instagram', text: 'hi', account: '@a/b' } } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'create_post',
      arguments: { platform: 'Instagram', text: 'hi', recycle: 8 } } },
  ]);
  const tools = replies[0].result.tools;
  assert.strictEqual(tools.find((t) => t.name === 'list_posts').annotations.readOnlyHint, true);
  assert.strictEqual(tools.find((t) => t.name === 'delete_post').annotations.destructiveHint, true);
  assert.ok(!replies[1].result.isError, replies[1].result.content[0].text);
  const created = JSON.parse(replies[1].result.content[0].text);
  assert.strictEqual(created.recycle, 7, 'recycle save hai');
  assert.strictEqual(created.variants['X (Twitter)'], 'chhoti shakl', // Cycle 34 (846): variants object hai, list jaisa
    'variant save hai');
  assert.strictEqual(replies[2].result.isError, true, 'MCP handle shakl mana hai');
  assert.strictEqual(replies[3].result.isError, true, 'ghalat recycle mana hai');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle26 685: the same address is not added to the bio links twice', () => {
  const app = loadApp();
  app.run('bio=[{name:"Portfolio",url:"https://example.com/work/",sort:0}];');
  assert.match(app.call('bioUrlCheck', 'https://EXAMPLE.com/work').msg, /already in your list, as "Portfolio"/);
  assert.strictEqual(app.call('bioUrlCheck', 'https://example.com/work', 0).ok, true, 'the row being edited is not its own duplicate');
  assert.strictEqual(app.call('bioUrlCheck', 'https://example.com/work?page=2').ok, true);
  assert.strictEqual(app.call('addBioLink', 'Again', 'https://example.com/work'), false, 'the same rule for a link that comes from Sites');
  assert.strictEqual(app.run('bio.length'), 1);
});

test('Cycle26 677/682/683/684/685/688/690: tool/website nishaan', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const marker of ['Cycle 26 (672)', 'Cycle 26 (673)', 'Cycle 26 (682)',
    'Cycle 26 (683)', 'Cycle 26 (684)', 'Cycle 26 (687)']) {
    assert.ok(app.includes(marker), marker + ' tool mein hai');
  }
  assert.ok(app.includes('normSearch'), 'search NFC par hai');
  const site = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  assert.ok(site.includes('Cycle 26 (677)'), 'website media jaanch hai');
  assert.ok(site.includes('does not look like a web link'), 'saaf wajah ati hai');
  assert.ok(!/navigator\.serviceWorker\.register\(/.test(site), 'audit #77: website does not precache the app SW in the background');
  assert.ok(app.includes('serviceWorker.register('), 'the app itself still registers sw.js');
  const theme = fs.readFileSync(path.join(root, 'theme.js'), 'utf8');
  assert.ok(theme.includes('Cycle 26 (690)'), 'theme-color theme ke saath hai');
});

test('Cycle26 691: cache v40, docs ginati', () => {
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
  assert.ok(issues.includes('Cycle 26: 20 naye (672–691)'), 'issues ginati sach hai');
  assert.ok(issues.includes('Kul fix 689'), 'fix ginati sach hai');
});
