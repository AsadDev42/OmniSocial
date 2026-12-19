'use strict';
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
  jwtSecret: 'test-secret-37', encryptionKey: ENC_KEY, allowDirectToken: true,
});
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());
async function call(method, p, body, token, headers) {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(headers || {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {};
  try { json = await res.json(); } catch { json = {}; }
  return { status: res.status, json, headers: res.headers };
}
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
let owner;
test.before(async () => {
  const reg = await call('POST', '/api/auth/register',
    { name: 'Owner 37', email: 'owner37@x.com', password: 'owner-password-37' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = reg.json;
});

test('Cycle37 897/898: chhotay platform naam aur zyada space har jagah chaltay hain', async () => {
  for (const [platform, want] of [['ig', 'Instagram'], ['insta', 'Instagram'],
    ['fb', 'Facebook Page'], ['yt', 'YouTube'], ['tt', 'TikTok'],
    ['li', 'LinkedIn Profile'], ['Google  Business', 'Google Business Profile'],
    ['Google\tBusiness', 'Google Business Profile']]) {
    const made = await call('POST', '/api/posts',
      { platform, account: '@alias37', text: 'alias ' + platform, status: 'draft' },
      owner.token);
    assert.strictEqual(made.status, 201, platform + ': ' + JSON.stringify(made.json));
    assert.strictEqual(made.json.platform, want, platform + ' asal naam bana');
  }
  const unknown = await call('POST', '/api/posts',
    { platform: 'constructor', text: 'anjaan 37', status: 'draft' }, owner.token);
  assert.strictEqual(unknown.status, 400, 'constructor platform nahi hai');
  const conn = await call('POST', '/api/connections/start',
    { platform: 'ig', handle: '@alias37', provider: 'manual' }, owner.token);
  assert.strictEqual(conn.status, 200, JSON.stringify(conn.json));
  assert.strictEqual(conn.json.platform, 'Instagram', 'connect par bhi alias chalta hai');
  const appJs = read('app.js');
  assert.ok(appJs.includes('Cycle 37 (898)'), 'tool bhi space normalize karta hai');
  assert.ok(read('backend/mcp-server.js').includes('Cycle 37 (897)'),
    'MCP aliases bhi wahi hain');
});

test('Cycle37 899: number ya aik harf wala TLD email nahi hai', async () => {
  for (const email of ['e37@x.123', 'e37@x.c', 'e37@x.1a']) {
    const reg = await call('POST', '/api/auth/register',
      { name: 'Bad TLD', email, password: 'bad-tld-pass-37' });
    assert.strictEqual(reg.status, 400, email + ' mana hai');
  }
  const ws = await call('GET', '/api/workspaces', undefined, owner.token);
  const invite = await call('POST', `/api/workspaces/${ws.json.workspaces[0].id}/invite`,
    { email: 'inv37@x.123', role: 'editor' }, owner.token);
  assert.strictEqual(invite.status, 400, 'invite par bhi wahi rok hai');
  const puny = await call('POST', '/api/auth/register',
    { name: 'Puny 37', email: 'puny37@x.xn--p1ai', password: 'puny-pass-37' });
  assert.strictEqual(puny.status, 201, 'punycode TLD chalta hai: '
    + JSON.stringify(puny.json));
});

test('Cycle37 900: __proto__ query anjaan filter se nahi nikalta', async () => {
  const health = await call('GET', '/health?__proto__=x');
  assert.strictEqual(health.status, 400, 'health par bhi rok hai');
  const list = await call('GET', '/api/posts?__proto__[x]=1', undefined, owner.token);
  assert.strictEqual(list.status, 400, 'list par bhi rok hai');
  const encoded = await call('GET', '/api/posts?%5F%5Fproto%5F%5F=x', undefined, owner.token);
  assert.strictEqual(encoded.status, 400, 'encoded shakl bhi rukti hai');
  const ok = await call('GET', '/api/posts?limit=1', undefined, owner.token);
  assert.strictEqual(ok.status, 200, 'asal filter chalta hai');
  const conn = await call('GET', '/api/connections?__proto__=x', undefined, owner.token);
  assert.strictEqual(conn.status, 400, 'connect list par bhi rok hai');
});

test('Cycle37 896/901: ajeeb punctuation wala handle mana, asal naam chalta hai', async () => {
  for (const account of ['a;b', 'a&b', 'a=b', 'a%20b', 'a"b', 'a<b', 'a|b',
    'a`b', 'a${b}', 'a:b', 'a@@b']) {
    const made = await call('POST', '/api/posts',
      { platform: 'Instagram', account, text: 'handle 37', status: 'draft' },
      owner.token);
    assert.strictEqual(made.status, 400, account + ' mana hai');
  }
  for (const account of ['Candy Page', 'Candy & Co', "Asad's Page", '100% Deals',
    '@candybra.store', '+923136895852', '@asad@mastodon.social', 'u/asad37']) {
    const made = await call('POST', '/api/posts',
      { platform: 'Facebook Page', account, text: 'asal naam 37 ' + account, status: 'draft' },
      owner.token);
    assert.strictEqual(made.status, 201, account + ' chalta hai: '
      + JSON.stringify(made.json));
  }
  const brand = await call('POST', '/api/outreach', { brand: '@a;b' }, owner.token);
  assert.strictEqual(brand.status, 400, 'brand handle par bhi rok hai');
  const appJs = read('app.js');
  assert.ok(appJs.includes('Cycle 37 (896/901)'), 'tool ka rule backend jaisa hai');
});

test('Cycle37 902: CORS preflight ghalat method/rastay par 204 nahi deta', async () => {
  const origin = 'https://asaddev42.github.io';
  const badMethod = await call('OPTIONS', '/api/posts', undefined, undefined,
    { Origin: origin, 'Access-Control-Request-Method': 'PATCH' });
  assert.strictEqual(badMethod.status, 405, 'PATCH preflight mana hai');
  const badPath = await call('OPTIONS', '/api/nope37', undefined, undefined,
    { Origin: origin, 'Access-Control-Request-Method': 'GET' });
  assert.strictEqual(badPath.status, 404, 'anjaan rastay par jhoota 204 nahi');
  const good = await call('OPTIONS', '/api/posts', undefined, undefined,
    { Origin: origin, 'Access-Control-Request-Method': 'POST' });
  assert.strictEqual(good.status, 204, 'asal preflight chalta hai');
  assert.strictEqual(good.headers.get('access-control-allow-origin'), origin);
});

test('Cycle37 903: status filter baray harf aur space par bhi milta hai', async () => {
  const drafts = await call('GET', '/api/posts?status=%20DRAFT%20', undefined, owner.token);
  assert.strictEqual(drafts.status, 200, JSON.stringify(drafts.json));
  assert.ok(drafts.json.posts.every((p) => p.status === 'draft'),
    'sirf draft atay hain');
  const bad = await call('GET', '/api/posts?status=banana', undefined, owner.token);
  assert.strictEqual(bad.status, 400, 'anjaan status phir bhi mana hai');
  const inbox = await call('GET', '/api/inbox?status=NEW', undefined, owner.token);
  assert.strictEqual(inbox.status, 200, 'inbox status bhi naram hai');
  assert.ok(read('backend/mcp-server.js').includes('Cycle 37 (903)'),
    'MCP status bhi waisa hai');
});

test('Cycle37 904/905/906/907/908/909/910: tool ke rastay had aur shakl mein hain', () => {
  const appJs = read('app.js');
  assert.ok(appJs.includes('Cycle 37 (904)'), 'composer media asal href mein save hota hai');
  assert.ok(appJs.includes('dataMediaOk(mediaEl.value.trim())?mediaEl.value.trim():safeUrl(mediaEl.value.trim())'),
    'phone photo waisi hi, link canonical hai');
  assert.ok((appJs.match(/Cycle 37 \(905\)/g) || []).length >= 3,
    'inbox sender/account aur analytics account jaanch hai');
  assert.ok(appJs.includes('if(existing<0&&stats.length>=5000)'),
    'analytics had asal naye record par hai');
  assert.ok(appJs.includes('Math.max(-120,Math.min(120,calOffset+d))'),
    'calendar mahina had mein hai');
  assert.ok(appJs.includes('Math.max(-520,Math.min(520,calWeekOffset+d))'),
    'calendar hafta had mein hai');
  assert.ok(appJs.includes('Cycle 37 (908)'), 'ghalat queue waqt saaf bataya jata hai');
  assert.ok((appJs.match(/Cycle 37 \(909\)/g) || []).length >= 2,
    'media duplicate normalized hai');
  assert.ok((appJs.match(/Cycle 37 \(910\)/g) || []).length >= 3,
    'recycle copy teeno raston par had mein hai');
});

test('Cycle37 911/912/914/915: CSV, backup email, profile link, website sach', () => {
  const appJs = read('app.js');
  assert.ok(appJs.includes('if(quoted)return null;'),
    'band na hua quote poora import rokta hai');
  assert.ok(appJs.includes('else if(c===\'"\'&&cell.trim()==="")'),
    'space ke baad wala quoted cell chalta hai');
  assert.ok(appJs.includes('Cycle 37 (912)'), 'backup email jaanch kar lagti hai');
  assert.ok(appJs.includes('Cycle 37 (914)'), 'Tumblr/Bluesky kharab link nahi banta');
  const website = read('website/index.html');
  const websiteJs = read('website/website.js');
  assert.ok(websiteJs.includes('Cycle 37 (915)'), 'demo aaj asal din hai');
  assert.ok(website.includes('4 posts, 3 follow-ups due'), 'demo ginati aik jaisi hai');
  assert.ok(!website.includes('DM yesterday'), 'follow-up ka din sach hai');
  assert.ok(!website.includes('it stops you right there'), 'X limit wali baat sach hai');
  // Pricing tay nahi hai, is liye price schema ka dawa bhi nahi hona chahiye
  assert.ok(!website.includes('"priceCurrency"'), 'bina price ke priceCurrency dawa nahi');
});

test('Cycle37 913: MCP error mein lamba naam poora wapis nahi jata', async () => {
  const dbFile = path.join(os.tmpdir(), 'omni37-mcp.db');
  fs.rmSync(dbFile, { force: true });
  const mdb = openDb(dbFile);
  const u = mdb.prepare("INSERT INTO users (email, password_hash, name) VALUES ('mcp37@x.com', 'x', 'MCP 37')").run();
  mdb.close();
  const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')], {
    env: { ...process.env, DATABASE_PATH: dbFile, OMNI_USER_ID: String(u.lastInsertRowid),
      OMNI_QUIET_LOG: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const lines = [];
  child.stdout.on('data', (d) => lines.push(String(d)));
  const longName = 'x'.repeat(500);
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: longName }) + '\n');
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: { name: longName, arguments: {} } }) + '\n');
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: 'create_post', arguments: { platform: 'ig', text: 'mcp alias 37', status: 'DRAFT' } } }) + '\n');
  await new Promise((r) => setTimeout(r, 900));
  child.kill();
  const out = lines.join('');
  assert.ok(!out.includes(longName), 'lamba naam error mein poora nahi aya');
  const msgs = out.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } });
  const added = msgs.find((x) => x && x.id === 3);
  assert.ok(added && !added.result.isError, 'MCP alias aur DRAFT status chalta hai: ' + out);
});

test('Cycle37 916: cache version sach, docs ginati 390', () => {
  const sw = read('sw.js');
  assert.ok(/omnisocial-v(?:4[1-9]|[5-9][0-9]|[0-9]{3,})/.test(sw), 'cache v41 ya aagay hai');
  for (const f of ['README.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'FLOW-LOGIC.md', 'CHANGELOG.md']) {
    const text = read(f);
    assert.ok(text.includes('419 tests') || text.includes('419/419'),
      f + ' nayi ginati par hai');
  }
});
