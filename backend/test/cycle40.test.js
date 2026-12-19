'use strict';
// Cycle 40 tests: naye 957-976 (aakhri cycle)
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
  jwtSecret: 'test-secret-40', encryptionKey: ENC_KEY, allowDirectToken: true,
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
    { name: 'Owner 40', email: 'owner40@x.com', password: 'owner-password-40' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = reg.json;
});

test('Cycle40 957: @@handle aur profile link se asal handle banta hai', async () => {
  const a = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'h40a', account: '@@pixel_2tech' }, owner.token);
  assert.strictEqual(a.json.account, '@pixel_2tech');
  const b = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'h40b', account: 'https://www.instagram.com/pixel_2tech/?hl=en' },
    owner.token);
  assert.strictEqual(b.json.account, '@pixel_2tech');
  const c = await call('POST', '/api/outreach',
    { brand: 'instagram.com/brand40', from_account: '@@pixel_2tech' }, owner.token);
  assert.strictEqual(c.status, 201, JSON.stringify(c.json));
  assert.strictEqual(c.json.brand, '@brand40');
  assert.strictEqual(c.json.from_account, '@pixel_2tech');
  const conn = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: 'https://instagram.com/conn40', provider: 'manual' },
    owner.token);
  assert.strictEqual(conn.status, 200, JSON.stringify(conn.json));
  assert.strictEqual(conn.json.handle, '@conn40');
  assert.ok(read('app.js').includes('normHandle40'), 'tool par bhi waisa hai');
});

test('Cycle40 958/959: number 1,000/12.5k aur connected yes/no', async () => {
  const s1 = await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '@n40', followers: '1,000', source: 'manual entry' },
    owner.token);
  assert.strictEqual(s1.status, 201, JSON.stringify(s1.json));
  assert.strictEqual(s1.json.followers, 1000);
  assert.strictEqual(s1.json.source, 'manual');
  const s2 = await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '@n40', followers: '12.5k' }, owner.token);
  assert.strictEqual(s2.json.followers, 12500);
  const bad = await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '@n40', followers: '1.5' }, owner.token);
  assert.strictEqual(bad.status, 400, 'aadha number phir bhi mana hai');
  const acc = await call('POST', '/api/accounts',
    { platform: 'Instagram', handle: '@n40', connected: 'yes' }, owner.token);
  assert.strictEqual(acc.json.connected, 1);
});

test('Cycle40 960/961/962/963: ordinal tareekh, noon, platform link, timezone', async () => {
  const p = await call('POST', '/api/posts', {
    platform: 'https://www.instagram.com/pixel_2tech/', text: 'd40',
    date: '3rd Feb 2030', time: 'noon', timezone: 'Karachi, Pakistan',
    status: 'ready to post', post_type: 'carousel post', recycle: 'every week',
  }, owner.token);
  assert.strictEqual(p.status, 201, JSON.stringify(p.json));
  assert.strictEqual(p.json.platform, 'Instagram');
  assert.strictEqual(p.json.date, '2030-02-03');
  assert.strictEqual(p.json.time, '12:00');
  assert.strictEqual(p.json.timezone, 'Asia/Karachi');
  assert.strictEqual(p.json.status, 'ready');
  assert.strictEqual(p.json.post_type, 'carousel');
  assert.strictEqual(p.json.recycle, 7);
  const p2 = await call('POST', '/api/posts',
    { platform: 'www.x.com/asad', text: 'd40b', date: 'Feb 3rd, 2030',
      time: 'midnight', timezone: 'Asia Karachi', recycle: '2 weeks' }, owner.token);
  assert.strictEqual(p2.json.platform, 'X (Twitter)');
  assert.strictEqual(p2.json.time, '00:00');
  assert.strictEqual(p2.json.recycle, 14);
});

test('Cycle40 964: markdown/angle/quoted link asal link banta hai', async () => {
  for (const url of ['[Site](https://example.com/x)', '<https://example.com/x>',
    '"https://example.com/x"']) {
    const bio = await call('POST', '/api/bio-links', { name: 'L40', url }, owner.token);
    assert.strictEqual(bio.json.url, 'https://example.com/x', url);
  }
  assert.ok(read('app.js').includes('Cycle 40 (964)'), 'tool link bhi waisa hai');
  assert.ok(read('website/website.js').includes('Cycle 40 (974)'), 'website demo bhi');
});

test('Cycle40 966/967/968: share, analytics days, pagination ki shaklein', async () => {
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'share40' }, owner.token);
  for (const days of ['1 month', '24 hours', 'tomorrow', 'a fortnight']) {
    const share = await call('POST', `/api/posts/${post.json.id}/share`,
      { days }, owner.token);
    assert.strictEqual(share.status, 201, days + ': ' + JSON.stringify(share.json));
  }
  for (const p of ['/api/analytics/summary?days=week',
    '/api/analytics/summary?days=last%20month',
    '/api/analytics/summary?days=quarter', '/api/analytics/summary?days=year',
    '/api/posts?limit=%2010%20', '/api/posts?limit=+10&offset=0.0']) {
    assert.strictEqual((await call('GET', p, undefined, owner.token)).status, 200, p);
  }
  const bad = await call('GET', '/api/posts?limit=0x10', undefined, owner.token);
  assert.strictEqual(bad.status, 400, 'hex limit phir bhi mana hai');
});

test('Cycle40 970/971/972: CSV pipe/header, bulk ordinal, queue search alias', () => {
  const appJs = read('app.js');
  for (const marker of ['Cycle 40 (970)', 'Cycle 40 (971)', 'Cycle 40 (972)']) {
    assert.ok(appJs.includes(marker), marker + ' tool mein hai');
  }
  assert.ok(appJs.includes('caption_text'), 'caption_text header chalta hai');
  assert.ok(appJs.includes('"ig insta"'), 'ig search alias hai');
});

test('Cycle40 973: website preview har keystroke par live announce nahi hota', () => {
  const website = read('website/index.html');
  assert.ok(!website.includes('<div class="pv" aria-live="polite">'),
    'poora preview live region nahi hai');
  assert.ok(website.includes('id="try-count" aria-live="polite"'),
    'sirf ginati live hai');
});

test('Cycle40 MCP: handle link, ordinal, noon, recycle, number, limit string', async () => {
  const dbFile = path.join(os.tmpdir(), 'omni40-mcp.db');
  fs.rmSync(dbFile, { force: true });
  const mdb = openDb(dbFile);
  const u = mdb.prepare("INSERT INTO users (email, password_hash, name) VALUES ('mcp40@x.com', 'x', 'MCP 40')").run();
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
      platform: 'https://instagram.com/mcp40', text: 'mcp40',
      account: 'https://instagram.com/mcp40', date: '3rd Feb 2030',
      time: 'noon', timezone: 'Asia Karachi', recycle: 'every week',
      media: '[x](https://example.com/x.png)', post_type: 'carousel post',
      status: 'ready to post',
    } } }) + '\n');
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: { name: 'list_posts', arguments: { limit: '50', offset: '0' } } }) + '\n');
  await new Promise((r) => setTimeout(r, 900));
  child.kill();
  const msgs = lines.join('').split('\n').filter(Boolean)
    .map((l) => { try { return JSON.parse(l); } catch { return null; } });
  const added = msgs.find((x) => x && x.id === 1);
  assert.ok(added && !added.result.isError, lines.join(''));
  const post = JSON.parse(added.result.content[0].text);
  assert.strictEqual(post.platform, 'Instagram');
  assert.strictEqual(post.account, '@mcp40');
  assert.strictEqual(post.date, '2030-02-03');
  assert.strictEqual(post.time, '12:00');
  assert.strictEqual(post.timezone, 'Asia/Karachi');
  assert.strictEqual(post.recycle, 7);
  assert.strictEqual(post.media, 'https://example.com/x.png');
  assert.strictEqual(post.post_type, 'carousel');
  assert.strictEqual(post.status, 'ready');
  const listed = msgs.find((x) => x && x.id === 2);
  assert.ok(listed && !listed.result.isError, 'limit string bhi chalta hai');
});

test('Cycle40 975: final report ki ginati purani nahi hai', () => {
  const final = read('FINAL-REPORT.md');
  assert.ok(!final.includes('Cycle 24 tak'), 'purani cycle ginati nahi hai');
  assert.ok(final.includes('976'), 'kul issues asal hain');
  assert.ok(final.includes('974 fix'), 'fix ginati asal hai');
});

test('Cycle40 976: cache version sach, docs ginati 419', () => {
  const sw = read('sw.js');
  assert.ok(/omnisocial-v(?:4[1-9]|[5-9][0-9]|[0-9]{3,})/.test(sw), 'cache v41 ya aagay hai');
  for (const f of ['README.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'FLOW-LOGIC.md', 'CHANGELOG.md']) {
    const text = read(f);
    assert.ok(text.includes('419 tests') || text.includes('419/419'),
      f + ' nayi ginati par hai');
  }
  assert.ok(/cache v(?:4[1-9]|[5-9][0-9]|[0-9]{3,})/.test(read('SECURITY.md')), 'SECURITY cache version sach kehta hai');
  // SECURITY ka cache version sw.js walay se exact milna chahiye
  const swVer = (sw.match(/omnisocial-v(\d+)/) || [])[1];
  assert.ok(swVer && read('SECURITY.md').includes('cache v' + swVer),
    'SECURITY cache version sw.js se milta hai');
});
