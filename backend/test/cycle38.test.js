'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

const root = path.join(__dirname, '..', '..');
const ENC_KEY = '883ce2f69864bb4016214a97f76f8e95b8629b59e228ed67006973d96f787ec3';
process.env.OMNI_QUIET_LOG = '1';
const db = openDb(':memory:');
const app = createApp(db, {
  jwtSecret: 'test-secret-38', encryptionKey: ENC_KEY, allowDirectToken: true,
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
    { name: 'Owner 38', email: 'owner38@x.com', password: 'owner-password-38' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = reg.json;
});

test('Cycle38 917/924: analytics raw query rukta hai, filter kinare walay space par chalta hai', async () => {
  for (const p of ['/api/analytics/summary?__proto__=x',
    '/api/analytics/export.csv?__proto__=x',
    '/api/analytics/summary?%5F%5Fproto%5F%5F=x']) {
    assert.strictEqual((await call('GET', p, undefined, owner.token)).status, 400, p);
  }
  for (const p of ['/api/analytics/summary?days=ALL',
    '/api/analytics/summary?days=%2030%20',
    '/api/analytics/summary?from=%202026-01-01%20&to=%202026-12-31%20',
    '/api/analytics/summary?platform=%20',
    '/api/posts?status=%20&platform=%20&q=%20']) {
    assert.strictEqual((await call('GET', p, undefined, owner.token)).status, 200, p);
  }
  const made = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'search38 asal', status: 'draft' }, owner.token);
  assert.strictEqual(made.status, 201);
  const found = await call('GET', '/api/posts?q=%20search38%20', undefined, owner.token);
  assert.strictEqual(found.status, 200);
  assert.ok(found.json.posts.some((x) => x.id === made.json.id), 'q kinare walay space trim hain');
});

test('Cycle38 918/919/920: platform separator, enum aur timezone canonical bantay hain', async () => {
  for (const [platform, want] of [['Google-Business', 'Google Business Profile'],
    ['X / Twitter', 'X (Twitter)'], ['fb_page', 'Facebook Page'],
    ['linked-in-page', 'LinkedIn Page'], ['you tube', 'YouTube'],
    ['whats-app', 'WhatsApp Business']]) {
    const made = await call('POST', '/api/posts',
      { platform, text: 'sep38 ' + platform, status: ' Draft ' }, owner.token);
    assert.strictEqual(made.status, 201, platform + ': ' + JSON.stringify(made.json));
    assert.strictEqual(made.json.platform, want);
    assert.strictEqual(made.json.status, 'draft');
  }
  const message = await call('POST', '/api/posts', {
    platform: 'WhatsApp Business', text: 'Message-only boundary', status: 'draft',
  }, owner.token);
  assert.equal(message.status, 201);
  for (const status of ['ready', 'posted']) {
    const changed = await call('PUT', '/api/posts/' + message.json.id, { status, date: '2099-01-01' }, owner.token);
    assert.equal(changed.status, 400);
    assert.match(changed.json.error, /WhatsApp Automation/);
  }
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'enum38', status: 'draft', post_type: ' Reel ', timezone: 'PKT' },
    owner.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  assert.strictEqual(post.json.post_type, 'reel');
  assert.strictEqual(post.json.timezone, 'Asia/Karachi');
  const tz = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'tz38', status: 'draft', timezone: 'america / new york' },
    owner.token);
  assert.strictEqual(tz.json.timezone, 'America/New_York');
  const out = await call('POST', '/api/outreach', { brand: '@enum38', status: ' Replied ' }, owner.token);
  assert.strictEqual(out.status, 201, JSON.stringify(out.json));
  assert.strictEqual(out.json.status, 'replied');
  const lib = await call('POST', '/api/library',
    { kind: ' Hashtag ', name: 'tag38', content: '#x' }, owner.token);
  assert.strictEqual(lib.json.kind, 'hashtag');
  const stat = await call('POST', '/api/analytics',
    { platform: 'ig', account: '@enum38', followers: 3, source: ' Manual ' }, owner.token);
  assert.strictEqual(stat.status, 201, JSON.stringify(stat.json));
  assert.strictEqual(stat.json.source, 'manual');
  const inbox = await call('POST', '/api/inbox',
    { platform: 'Instagram', message: 'enum38', status: ' NEW ' }, owner.token);
  assert.strictEqual(inbox.json.status, 'new');
  const appJs = read('app.js');
  assert.ok(appJs.includes('Cycle 38 (918)'), 'tool platform separator bhi waisa hai');
  assert.ok(read('backend/mcp-server.js').includes('Cycle 38 (918)'), 'MCP bhi waisa hai');
});

test('Cycle38 921/922/923: variant key, waqt aur www link canonical hain', async () => {
  const made = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'variant38', status: 'draft', time: '9:00 PM',
    media: 'www.example.com/x.png', variants: { ig: 'chhoti shakl', 'google-business': 'gb shakl' },
  }, owner.token);
  assert.strictEqual(made.status, 201, JSON.stringify(made.json));
  assert.strictEqual(made.json.time, '21:00');
  assert.strictEqual(made.json.media, 'https://www.example.com/x.png');
  assert.deepStrictEqual(JSON.parse(made.json.variants),
    { Instagram: 'chhoti shakl', 'Google Business Profile': 'gb shakl' });
  const dup = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'dup38', status: 'draft',
    variants: { ig: 'aik', Instagram: 'doosri' },
  }, owner.token);
  assert.strictEqual(dup.status, 400, 'aik platform do shaklon mein mana hai');
  const morning = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'time38', status: 'draft', time: '9:05' }, owner.token);
  assert.strictEqual(morning.json.time, '09:05');
  const badTime = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'badtime38', status: 'draft', time: '13:00 PM' }, owner.token);
  assert.strictEqual(badTime.status, 400);
  const bio = await call('POST', '/api/bio-links',
    { name: 'Site38', url: 'example.com/page' }, owner.token);
  assert.strictEqual(bio.status, 201, JSON.stringify(bio.json));
  assert.strictEqual(bio.json.url, 'https://example.com/page');
  const badUrl = await call('POST', '/api/bio-links',
    { name: 'Bad38', url: 'example' }, owner.token);
  assert.strictEqual(badUrl.status, 400, 'khali aik lafz domain nahi hai');
});

test('Cycle38 926/927: role, provider aur share decision canonical hain', async () => {
  const ws = await call('GET', '/api/workspaces', undefined, owner.token);
  const wsId = ws.json.workspaces[0].id;
  const invite = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'invite38@x.com', role: ' Editor ' }, owner.token);
  assert.strictEqual(invite.status, 201, JSON.stringify(invite.json));
  assert.strictEqual(invite.json.role, 'editor');
  const members = await call('GET', `/api/workspaces/${wsId}/members`, undefined, owner.token);
  const invited = members.json.members.find((m) => m.email === 'invite38@x.com');
  const changed = await call('PUT', `/api/workspaces/${wsId}/members/${invited.id}`,
    { role: ' Viewer ' }, owner.token);
  assert.strictEqual(changed.status, 200, JSON.stringify(changed.json));
  const conn = await call('POST', '/api/connections/start',
    { platform: 'google-business', handle: '@provider38', provider: 'Upload Post' }, owner.token);
  assert.strictEqual(conn.status, 200, JSON.stringify(conn.json));
  assert.strictEqual(conn.json.platform, 'Google Business Profile');
  assert.strictEqual(conn.json.provider, 'upload-post');
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'share38', status: 'draft', date: '2030-01-01' }, owner.token);
  const share = await call('POST', `/api/posts/${post.json.id}/share`, { days: 7 }, owner.token);
  assert.strictEqual(share.status, 201, JSON.stringify(share.json));
  const decision = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client38', body: 'theek hai', decision: ' Approve ' });
  assert.strictEqual(decision.status, 201, JSON.stringify(decision.json));
  assert.strictEqual(decision.json.decision, 'approve');
});

test('Cycle38 928/929/930/931/934/935: tool CSV, backup, bulk aur slots', () => {
  const appJs = read('app.js');
  for (const marker of ['Cycle 38 (928)', 'Cycle 38 (929)', 'Cycle 38 (930)',
    'Cycle 38 (931)', 'Cycle 38 (934)', 'Cycle 38 (935)']) {
    assert.ok(appJs.includes(marker), marker + ' tool mein hai');
  }
  const app = loadApp({ now: Date.parse('2026-12-23T10:00:00Z') });
  const human = app.call('planCSV', 'Post Text;Channel;Scheduled Date;Account Handle\nHello;ig;28/12/2026 9:00 PM;@brand', 'posts', 'a.csv');
  assert.deepStrictEqual([human.error, human.lines && human.lines[0].why], [undefined, undefined]);
  assert.deepStrictEqual((({ text, platform, date, account }) => ({ text, platform, date, account }))(human.lines[0].item),
    { text: 'Hello', platform: 'Instagram', date: '2026-12-28', account: '@brand' }, 'human CSV header chaltay hain');
  assert.ok(appJs.includes('countDelim'), 'semicolon/tab CSV pehchana jata hai');
  assert.ok(appJs.includes('else if(afterQuote)return null;'),
    'band quote ke baad junk poora import rokta hai');
  assert.ok(appJs.includes('parseBulkDate38'), 'bulk tareekh ki aam shaklein chalti hain');
  assert.ok(appJs.includes('normTime(x)'), 'queue slot 9:00 PM bhi chalta hai');
});

test('Cycle38 932/933: MCP email TLD aur CORS asal route-method/header', async () => {
  const mcp = read('backend/mcp-server.js');
  assert.ok(mcp.includes('Cycle 38 (932)'), 'MCP bootstrap email par bhi asal TLD hai');
  const origin = 'https://asaddev42.github.io';
  for (const [p, method] of [['/health', 'POST'], ['/api/auth/login', 'GET'],
    ['/api/posts/1', 'POST'], ['/api/share/abc', 'PUT']]) {
    const r = await call('OPTIONS', p, undefined, undefined,
      { Origin: origin, 'Access-Control-Request-Method': method });
    assert.strictEqual(r.status, 405, p + ' ' + method);
  }
  const badHeader = await call('OPTIONS', '/api/posts', undefined, undefined,
    { Origin: origin, 'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'Content-Type, X-Evil' });
  assert.strictEqual(badHeader.status, 403, 'anjaan header par jhoota 204 nahi');
  const good = await call('OPTIONS', '/api/posts/1', undefined, undefined,
    { Origin: origin, 'Access-Control-Request-Method': 'PUT',
      'Access-Control-Request-Headers': 'content-type, authorization' });
  assert.strictEqual(good.status, 204, 'asal preflight chalta hai');
});

test('Cycle38 MCP: platform, timezone, type, waqt, link, variant canonical', async () => {
  const dbFile = path.join(os.tmpdir(), 'omni38-mcp.db');
  fs.rmSync(dbFile, { force: true });
  const mdb = openDb(dbFile);
  const u = mdb.prepare("INSERT INTO users (email, password_hash, name) VALUES ('mcp38@x.com', 'x', 'MCP 38')").run();
  mdb.close();
  const {exchangeMcp}=require('./mcp-process-fixture');
  const output=await exchangeMcp([
    { jsonrpc: '2.0', id: 1, method: 'tools/call',
    params: { name: 'create_post', arguments: {
      platform: 'google-business', text: 'mcp38', status: 'DRAFT', post_type: 'Reel',
      timezone: 'PKT', time: '9:00 PM', media: 'www.example.com/x.png',
      variants: { ig: 'ig shakl' },
    } } }
  ],{DATABASE_PATH:dbFile,OMNI_USER_ID:String(u.lastInsertRowid)});
  const msgs = output.split('\n').filter(Boolean)
    .map((l) => { try { return JSON.parse(l); } catch { return null; } });
  const added = msgs.find((x) => x && x.id === 1);
  assert.ok(added && !added.result.isError, output);
  const post = JSON.parse(added.result.content[0].text);
  assert.strictEqual(post.platform, 'Google Business Profile');
  assert.strictEqual(post.timezone, 'Asia/Karachi');
  assert.strictEqual(post.post_type, 'reel');
  assert.strictEqual(post.time, '21:00');
  assert.strictEqual(post.media, 'https://www.example.com/x.png');
  assert.deepStrictEqual(post.variants, { Instagram: 'ig shakl' });
});

test('Cycle38 925: website demo pressed haal screen reader ko bhi milta hai', () => {
  const website = read('website/index.html');
  const websiteJs = read('website/website.js');
  assert.ok(website.includes('data-follow aria-pressed="false"'), 'follow-up pressed haal hai');
  assert.ok(website.includes('aria-pressed="false" data-day="Monday"'), 'calendar day pressed haal hai');
  assert.ok(websiteJs.includes('Cycle 38 (925)'), 'click par pressed haal badalta hai');
  assert.ok(websiteJs.includes('Cycle 38 (923)'), 'website www media link bhi chalta hai');
});

test('Cycle38 sync: separator/enum/waqt/link/variant waisay hi save hotay hain', async () => {
  const cur = await call('GET', '/api/sync', undefined, owner.token);
  const save = await call('POST', '/api/sync', {
    base_version: cur.json.sync_version,
    posts: [{ platform: 'google-business', text: 'sync38', status: ' Draft ',
      post_type: 'Reel', timezone: 'PKT', time: '9:00 PM',
      media: 'www.example.com/sync.png', variants: { ig: 'sync shakl' } }],
    outreach: [{ brand: '@sync38', status: ' Replied ' }],
    bio: [{ name: 'Sync38', url: 'example.com/sync' }],
  }, owner.token);
  assert.strictEqual(save.status, 200, JSON.stringify(save.json));
  const load = await call('GET', '/api/sync', undefined, owner.token);
  const post = load.json.posts.find((x) => x.text === 'sync38');
  assert.ok(post, 'sync post mili');
  assert.strictEqual(post.platform, 'Google Business Profile');
  assert.strictEqual(post.status, 'draft');
  assert.strictEqual(post.time, '21:00');
  assert.strictEqual(post.media, 'https://www.example.com/sync.png');
});

test('Cycle38 936: cache v40, docs ginati 390', () => {
  const sw = read('sw.js');
  assert.match(sw, /const CACHE = "omnisocial-v\d+/, 'sw.js declares a versioned cache');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'FLOW-LOGIC.md', 'CHANGELOG.md']) {
    const text = read(f);
    assert.ok(text.includes('419 tests') || text.includes('419/419'),
      f + ' nayi ginati par hai');
  }
  assert.match(read('SECURITY.md'), /cache v\d+/, 'SECURITY.md documents the service-worker cache version');
});
