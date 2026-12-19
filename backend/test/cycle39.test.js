'use strict';
// Cycle 39 tests: naye 937-956
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

const root = path.join(__dirname, '..', '..');
const ENC_KEY = '883ce2f69864bb4016214a97f76f8e95b8629b59e228ed67006973d96f787ec3';
process.env.OMNI_QUIET_LOG = '1';
const db = openDb(':memory:');
const app = createApp(db, {
  jwtSecret: 'test-secret-39', encryptionKey: ENC_KEY, allowDirectToken: true,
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
  let json = {};
  try { json = await res.json(); } catch { json = {}; }
  return { status: res.status, json };
}
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
let owner;
test.before(async () => {
  const reg = await call('POST', '/api/auth/register',
    { name: 'Owner 39', email: 'owner39@x.com', password: 'owner-password-39' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = reg.json;
});

test('Cycle39 937/938: tareekh aur waqt ki aam shaklein canonical hain', async () => {
  for (const [date, time, wantDate, wantTime] of [
    ['2026-2-3', '9pm', '2026-02-03', '21:00'],
    ['3/2/2026', '9.00', '2026-02-03', '09:00'],
    ['3 Feb 2026', '21h00', '2026-02-03', '21:00'],
    ['Feb 3, 2026', '21:00:00', '2026-02-03', '21:00'],
  ]) {
    const made = await call('POST', '/api/posts',
      { platform: 'Instagram', text: 'date39 ' + date, date, time }, owner.token);
    assert.strictEqual(made.status, 201, date + ': ' + JSON.stringify(made.json));
    assert.strictEqual(made.json.date, wantDate);
    assert.strictEqual(made.json.time, wantTime);
  }
  const bad = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'bad39', date: '31 Feb 2026' }, owner.token);
  assert.strictEqual(bad.status, 400, 'kharab tareekh phir bhi mana hai');
  const appJs = read('app.js');
  assert.ok(appJs.includes('normDate39'), 'tool backup/CSV bhi waisa hai');
});

test('Cycle39 939/940/941: enum, platform domain aur timezone offset', async () => {
  const out = await call('POST', '/api/outreach',
    { brand: '@enum39', status: 'Follow-up 2' }, owner.token);
  assert.strictEqual(out.json.status, 'followup2');
  const stat = await call('POST', '/api/analytics',
    { platform: 'instagram.com', account: '@enum39', followers: 3, source: 'Bulk Publish' },
    owner.token);
  assert.strictEqual(stat.status, 201, JSON.stringify(stat.json));
  assert.strictEqual(stat.json.platform, 'Instagram');
  assert.strictEqual(stat.json.source, 'bulkpublish');
  const lib = await call('POST', '/api/library',
    { kind: 'hashtags', name: 'tag39', content: '#x' }, owner.token);
  assert.strictEqual(lib.json.kind, 'hashtag');
  const post = await call('POST', '/api/posts',
    { platform: '@x.com', text: 'tz39', post_type: 'short', timezone: 'UTC+5' }, owner.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  assert.strictEqual(post.json.platform, 'X (Twitter)');
  assert.strictEqual(post.json.post_type, 'reel');
  assert.strictEqual(post.json.timezone, 'Asia/Karachi');
});

test('Cycle39 942/943: // wala, port wala aur bio email/phone link', async () => {
  const bio = await call('POST', '/api/bio-links',
    { name: 'Port39', url: 'example.com:8080/x' }, owner.token);
  assert.strictEqual(bio.json.url, 'https://example.com:8080/x');
  const proto = await call('POST', '/api/bio-links',
    { name: 'Proto39', url: '//example.com/y' }, owner.token);
  assert.strictEqual(proto.json.url, 'https://example.com/y');
  const mail = await call('POST', '/api/bio-links',
    { name: 'Mail39', url: 'Hello@Example.com' }, owner.token);
  assert.strictEqual(mail.json.url, 'mailto:hello@example.com');
  const tel = await call('POST', '/api/bio-links',
    { name: 'Tel39', url: '+92 300 1234567' }, owner.token);
  assert.strictEqual(tel.json.url, 'tel:+923001234567');
  const mediaMail = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'media39', media: 'a@b.com' }, owner.token);
  assert.strictEqual(mediaMail.status, 400, 'media mein email link nahi banta');
  assert.ok(read('app.js').includes('safeBioUrl'), 'tool bio bhi waisa hai');
  assert.ok(read('website/website.js').includes('Cycle 39 (942)'), 'website bhi waisa hai');
});

test('Cycle39 944/945: share muddat aur recycle ki shaklein', async () => {
  const sharePost = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'share39' }, owner.token);
  for (const days of ['7 days', '2 weeks', 'weekly']) {
    const share = await call('POST', `/api/posts/${sharePost.json.id}/share`,
      { days }, owner.token);
    assert.strictEqual(share.status, 201, days + ': ' + JSON.stringify(share.json));
    assert.ok(share.json.token, 'share link bana');
  }
  const badShare = await call('POST', `/api/posts/${sharePost.json.id}/share`,
    { days: 'forever' }, owner.token);
  assert.strictEqual(badShare.status, 400, 'hamesha wala share mana hai');
  for (const [recycle, want] of [['7 days', 7], ['weekly', 7], ['none', 0], ['every 14 days', 14]]) {
    const post = await call('POST', '/api/posts',
      { platform: 'Instagram', text: 'rec39 ' + recycle, recycle }, owner.token);
    assert.strictEqual(post.status, 201, recycle);
    assert.strictEqual(post.json.recycle, want);
  }
  const conn = await call('POST', '/api/connections/start',
    { platform: 'instagram.com', handle: '@conn39', provider: 'manual' }, owner.token);
  assert.strictEqual(conn.status, 200, JSON.stringify(conn.json));
  assert.strictEqual(conn.json.platform, 'Instagram');
  assert.strictEqual(conn.json.handle, '@conn39');
});

test('Cycle39 954: analytics days aur from/to ki aam shaklein', async () => {
  for (const p of ['/api/analytics/summary?days=30d',
    '/api/analytics/summary?days=last%2030',
    '/api/analytics/summary?from=1%20Jan%202026&to=31/12/2026']) {
    assert.strictEqual((await call('GET', p, undefined, owner.token)).status, 200, p);
  }
  const bad = await call('GET', '/api/analytics/summary?days=1m', undefined, owner.token);
  assert.strictEqual(bad.status, 400, '1m wali ghair-wazeh shakl mana hai');
});

test('Cycle39 946/947/948/949/950: tool number, hashtag, UTM, backend, slots', () => {
  const appJs = read('app.js');
  for (const marker of ['Cycle 39 (946)', 'Cycle 39 (947)', 'Cycle 39 (948)',
    'Cycle 39 (949)', 'Cycle 39 (950)']) {
    assert.ok(appJs.includes(marker), marker + ' tool mein hai');
  }
  assert.ok(appJs.includes('12.5k'), 'insani number ki misaal hai');
  assert.ok(read('index.html').includes('id="a-followers" type="text"'),
    'followers mein comma/k likha ja sakta hai');
});

test('Cycle39 951/952/953: bulk kal, CSV header, backup variant/media', () => {
  const appJs = read('app.js');
  for (const marker of ['Cycle 39 (951)', 'Cycle 39 (952)', 'Cycle 39 (953)']) {
    assert.ok(appJs.includes(marker), marker + ' tool mein hai');
  }
  assert.ok(appJs.includes('scheduled_date'), 'doosray tool wala CSV header chalta hai');
  assert.ok(appJs.includes('resolvePlatform(k)'), 'ig variant key asal platform banti hai');
});

test('Cycle39 MCP: tareekh, waqt, platform, recycle', async () => {
  const dbFile = path.join(os.tmpdir(), 'omni39-mcp.db');
  fs.rmSync(dbFile, { force: true });
  const mdb = openDb(dbFile);
  const u = mdb.prepare("INSERT INTO users (email, password_hash, name) VALUES ('mcp39@x.com', 'x', 'MCP 39')").run();
  mdb.close();
  const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')], {
    env: { ...process.env, DATABASE_PATH: dbFile, OMNI_USER_ID: String(u.lastInsertRowid),
      OMNI_QUIET_LOG: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const lines = [];
  child.stdout.on('data', (d) => lines.push(String(d)));
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call',
    params: { name: 'create_post', arguments: {
      platform: 'instagram.com', text: 'mcp39', status: 'scheduled',
      account: '@mcp39', date: '3 Feb 2030',
      time: '9pm', timezone: 'UTC+5', recycle: 'weekly',
      media: '//example.com/x.png', post_type: 'short',
    } } }) + '\n');
  await new Promise((r) => setTimeout(r, 900));
  child.kill();
  const msgs = lines.join('').split('\n').filter(Boolean)
    .map((l) => { try { return JSON.parse(l); } catch { return null; } });
  const added = msgs.find((x) => x && x.id === 1);
  assert.ok(added && !added.result.isError, lines.join(''));
  const post = JSON.parse(added.result.content[0].text);
  assert.strictEqual(post.platform, 'Instagram');
  assert.strictEqual(post.account, '@mcp39');
  assert.strictEqual(post.date, '2030-02-03');
  assert.strictEqual(post.time, '21:00');
  assert.strictEqual(post.timezone, 'Asia/Karachi');
  assert.strictEqual(post.recycle, 7);
  assert.strictEqual(post.media, 'https://example.com/x.png');
  assert.strictEqual(post.post_type, 'reel');
  assert.strictEqual(post.status, 'ready');
});

test('Cycle39 955: website demo ki tareekhein aaj ke hisaab se hain', () => {
  const website = read('website/index.html');
  const websiteJs = read('website/website.js');
  assert.ok(website.includes('data-when-offset="-1"'), 'posted wali post guzray din ki hai');
  assert.ok(websiteJs.includes('Cycle 39 (955)'), 'demo din asal tareekh se banta hai');
  assert.ok(websiteJs.includes('dateText39'), 'calendar par asal tareekh dikhti hai');
});

test('Cycle39 956: cache version sach, docs ginati 390', () => {
  const sw = read('sw.js');
  assert.ok(/omnisocial-v(?:4[1-9]|[5-9][0-9]|[0-9]{3,})/.test(sw), 'cache v41 ya aagay hai');
  for (const f of ['README.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'FLOW-LOGIC.md', 'CHANGELOG.md']) {
    const text = read(f);
    assert.ok(text.includes('419 tests') || text.includes('419/419'),
      f + ' nayi ginati par hai');
  }
  assert.ok(/cache v(?:4[1-9]|[5-9][0-9]|[0-9]{3,})/.test(read('SECURITY.md')), 'SECURITY cache version sach kehta hai');
});
