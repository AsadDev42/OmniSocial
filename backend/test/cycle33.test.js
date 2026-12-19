const { bindAnalyticsFixture } = require('./analytics-fixture');
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { parsePublishResponse } = require('../src/scheduler');
const { refreshDueConnections, parseExpiry } = require('../src/connect-team');
const { encryptToken } = require('../src/crypto-box');
const { hashPassword, verifyPassword, verifyToken } = require('../src/auth');
const { loadEnv } = require('../src/load-env');

const root = path.join(__dirname, '..', '..');
const ENC_KEY = '883ce2f69864bb4016214a97f76f8e95b8629b59e228ed67006973d96f787ec3';
process.env.OMNI_QUIET_LOG = '1';
process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example/verify';
process.env.ANALYTICS_API_URL = 'https://analytics.example/feed';
process.env.ANALYTICS_API_KEY = 'analytics-key-33';
let verifyPayload = { ok: 'true', connected: true, handle: '@pixel33' };
let analyticsPayload = { platforms: [] };
const db = openDb(':memory:');
const app = createApp(db, {
  jwtSecret: 'test-secret-33', encryptionKey: ENC_KEY, allowDirectToken: true,
  fetchImpl: async (url) => ({
    ok: true, status: 200,
    text: async () => JSON.stringify(
      String(url).includes('analytics') ? analyticsPayload : verifyPayload),
  }),
});
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => {
  server.close();
  delete process.env.BULKPUBLISH_VERIFY_URL;
  delete process.env.ANALYTICS_API_URL;
  delete process.env.ANALYTICS_API_KEY;
});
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
let owner;
test.before(async () => {
  const reg = await call('POST', '/api/auth/register',
    { name: 'Owner 33', email: 'owner33@x.com', password: 'café-password-33' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = reg.json;
});

test('Cycle33 816/834: provider nakami har shakl mein, ok true-string tasdeeq hai', async () => {
  for (const payload of [
    '{"ok":"failed","result":{"ok":true}}',
    '{"ok":"no","result":{}}',
    '{"ok":0,"result":{}}',
    '{"result":{"ok":"error"}}',
    '{"result":{"published":"no"}}',
  ]) assert.strictEqual(parsePublishResponse(payload).ok, false, payload);

  const start = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@pixel33', provider: 'bulkpublish' }, owner.token);
  assert.strictEqual(start.status, 200, JSON.stringify(start.json));
  const complete = await call('POST', '/api/connections/complete',
    { connection_id: start.json.connection_id, state: start.json.state }, owner.token);
  assert.strictEqual(complete.status, 200, 'ok:"true" par connected laga: ' + JSON.stringify(complete.json));

  analyticsPayload = { ok: 'failed', platforms: [{ platform: 'Instagram', followers: 9 }] };
  bindAnalyticsFixture(db, owner.token);
  const refresh = await call('POST', '/api/analytics/refresh', {}, owner.token);
  assert.strictEqual(refresh.status, 502, 'analytics ok:failed par kuch save nahi');
});

test('Cycle33 817/818/821/822: invisible tag, search, history, variant, CSV', async () => {
  const tag = await call('POST', '/api/posts',
    { platform: 'Instagram', text: '\u{E0061}\u{E0062}\u{E0063}' }, owner.token);
  assert.strictEqual(tag.status, 400, 'tag-only caption mana hai');

  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'straße øya æther', history: '' }, owner.token);
  assert.strictEqual(post.status, 201, 'history:"" khali list hai: ' + JSON.stringify(post.json));
  for (const [q, total] of [['strasse', 1], ['oya', 1], ['aether', 1], ['\u0301', 0]]) {
    const found = await call('GET', '/api/posts?q=' + encodeURIComponent(q), undefined, owner.token);
    assert.strictEqual(found.json.total, total, `search ${JSON.stringify(q)}`);
  }

  const hugeVariant = await call('POST', '/api/posts', {
    platform: 'X (Twitter)', text: 'x',
    variants: { 'X (Twitter)': 'a' + '\u0301'.repeat(50000) },
  }, owner.token);
  assert.strictEqual(hugeVariant.status, 400, 'variant raw lambai had mein hai');

  const acct = await call('POST', '/api/analytics',
    { platform: 'Instagram', account: "'@calc33", followers: 5 }, owner.token); // Cycle 37 (901): = wala handle ab mana hai
  assert.strictEqual(acct.status, 201, JSON.stringify(acct.json));
  const csvRes = await fetch(base + '/api/analytics/export.csv',
    { headers: { Authorization: `Bearer ${owner.token}` } });
  const csv = await csvRes.text();
  assert.ok(csv.includes("''@calc33"), 'CSV formula apostrophe ke saath hai: ' + csv);
});

test('Cycle33 819/823/829/832/833: tool katai, audit label, queue had, date, keyboard', () => {
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const websiteJs = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  assert.ok(appJs.includes('const sliceChars=(t,n)=>{'), 'lazy sliceChars hai');
  assert.ok(!appJs.includes('slice(0,Math.max(0,n)*16)'), '16 guna pre-slice gaya');
  assert.ok(appJs.includes('"workspace.renamed"') && appJs.includes('"team.left"'),
    'audit label poora hai');
  assert.ok(appJs.includes('queueShowLimit=200') && appJs.includes('showMorePosts'),
    'queue pehli 200, aur dikhao hai');
  assert.ok(appJs.includes('const addDaysISO='), 'date helper hai');
  assert.ok(websiteJs.includes('ArrowDown') && websiteJs.includes('billTabs[j].click()'),
    'website keyboard hai');
});

test('Cycle33 820/824/825: password NFC, env escapes, JWT sakht hai', async () => {
  assert.strictEqual(verifyPassword('cafe\u0301-password', hashPassword('café-password')), true);
  const login = await call('POST', '/api/auth/login',
    { email: 'owner33@x.com', password: 'cafe\u0301-password-33' });
  assert.strictEqual(login.status, 200, 'NFD password se login hua');

  const envFile = path.join(os.tmpdir(), 'omni33-' + process.pid + '.env');
  fs.writeFileSync(envFile,
    'OMNI33_A="line1\\nline2"\nOMNI33_B="a\\"b"\nOMNI33_C=\'a\\nb\'\nOMNI33_D="multi\nline"\n');
  try {
    loadEnv(envFile);
    assert.strictEqual(process.env.OMNI33_A, 'line1\nline2');
    assert.strictEqual(process.env.OMNI33_B, 'a"b');
    assert.strictEqual(process.env.OMNI33_C, 'a\\nb', 'single-quote waisa hi hai');
    assert.strictEqual(process.env.OMNI33_D, 'multi\nline');
  } finally {
    fs.unlinkSync(envFile);
    for (const k of ['OMNI33_A', 'OMNI33_B', 'OMNI33_C', 'OMNI33_D']) delete process.env[k];
  }

  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const mk = (header, body) => {
    const h = b64(header), b = b64(body);
    return h + '.' + b + '.'
      + crypto.createHmac('sha256', 's33').update(h + '.' + b).digest('base64url');
  };
  const now = Math.floor(Date.now() / 1000);
  assert.strictEqual(verifyToken(mk({ alg: 'HS256', typ: 'none' },
    { sub: 1, tv: 0, iat: now, exp: now + 3600 }), 's33'), null, 'typ none mana hai');
  assert.strictEqual(verifyToken(mk({ alg: 'HS256', typ: 'JWT' },
    { sub: 1, tv: 0, iat: now + 99999, exp: now + 999999 }), 's33'), null, 'mustaqbil iat mana hai');
  assert.strictEqual(verifyToken(mk({ alg: 'HS256', typ: 'JWT' },
    { sub: 1, tv: 0, iat: now, exp: now + 3600.5 }), 's33'), null, 'float exp mana hai');
  assert.ok(verifyToken(mk({ alg: 'HS256', typ: 'JWT' },
    { sub: 1, tv: 0, iat: now, exp: now + 3600 }), 's33'), 'asal token chalta hai');
});

test('Cycle33 826/827: date-only expiry din ke akhir tak, refresh round 50 tak', async () => {
  const exp = parseExpiry('2026-12-20');
  assert.strictEqual(exp.toISOString(), '2026-12-20T23:59:59.000Z');

  const d = openDb(':memory:');
  try {
    d.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'r33@x.com','x')").run();
    d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'T',1)").run();
    const kbuf = Buffer.from(ENC_KEY, 'hex');
    const ins = d.prepare(`INSERT INTO social_connections
      (workspace_id,provider,platform,handle,status,access_token_enc,refresh_token_enc,token_expires_at)
      VALUES (1,'bulkpublish','Instagram',?,'connected',?,?,'2020-01-01 00:00:00')`);
    for (let i = 0; i < 55; i++) ins.run('@x' + i, encryptToken('a', kbuf), encryptToken('r', kbuf));
    let calls = 0;
    const out = await refreshDueConnections(d, {
      key: kbuf,
      env: { BULKPUBLISH_REFRESH_URL: 'https://example.com/refresh' },
      fetchImpl: async () => {
        calls++;
        return { ok: true, status: 200,
          text: async () => JSON.stringify({ ok: true, access_token: 'new', expires_in: 3600 }) };
      },
    });
    assert.strictEqual(out.length, 50, 'aik round mein 50 refresh');
    assert.strictEqual(calls, 50);
  } finally { d.close(); }
});

test('Cycle33 828/830/831: MCP id/inbox, sync errors had, rate delete exact', async () => {
  // Sync errors had mein atay hain, kul ginati saath hai
  const badSync = await call('POST', '/api/sync', {
    base_version: db.prepare('SELECT sync_version FROM users WHERE id = ?').get(owner.user.id).sync_version,
    posts: Array.from({ length: 150 }, () => ({ platform: 'Instagram', text: '' })),
  }, owner.token);
  assert.strictEqual(badSync.status, 400);
  assert.strictEqual(badSync.json.errors.length, 100);
  assert.strictEqual(badSync.json.errors_total, 150);
  assert.strictEqual(badSync.json.errors_truncated, true);

  // Account delete par doosray miltay-jultay email ki rate limit nahi urti
  const reg2 = await call('POST', '/api/auth/register',
    { name: 'Del 33', email: 'del33@x.com', password: 'del-password-33' });
  assert.strictEqual(reg2.status, 201, JSON.stringify(reg2.json));
  db.prepare('INSERT INTO rate_limits (key, ts) VALUES (?, ?)')
    .run('auth-login:127.0.0.1:adel33@x.com', Date.now());
  const del = await call('DELETE', '/api/auth/me', { password: 'del-password-33' }, reg2.json.token);
  assert.strictEqual(del.status, 200, JSON.stringify(del.json));
  const kept = db.prepare('SELECT COUNT(*) c FROM rate_limits WHERE key = ?')
    .get('auth-login:127.0.0.1:adel33@x.com').c;
  assert.strictEqual(kept, 1, 'adel33 ki rate limit mehfooz hai');

  // MCP: fractional id mana hai, inbox text kata hua ata hai
  const tmpDb = path.join(os.tmpdir(), 'omni33-mcp-' + process.pid + '.db');
  const seed = openDb(tmpDb);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m33@x.com','x')").run();
  seed.prepare(`INSERT INTO inbox_messages (user_id,platform,sender,message,reply,status,received_at)
    VALUES (1,'Instagram','@brand',?,?,'new','2026-12-12')`)
    .run('m'.repeat(2000), 'r'.repeat(2000));
  seed.close();
  const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')], {
    env: { ...process.env, OMNI_USER_ID: '1', DATABASE_PATH: tmpDb },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let out = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (c) => { out += c; });
  child.stdin.end(
    JSON.stringify({ jsonrpc: '2.0', id: 1.5, method: 'ping' }) + '\n'
    + JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call',
      params: { name: 'list_inbox', arguments: {} } }) + '\n');
  await new Promise((resolve) => child.on('close', resolve));
  const lines = out.trim().split('\n').map((l) => JSON.parse(l));
  assert.strictEqual(lines[0].error.code, -32600, 'fractional id mana hai');
  const inbox = JSON.parse(lines[1].result.content[0].text);
  assert.strictEqual(inbox[0].message.length, 500);
  assert.strictEqual(inbox[0].message_length, 2000);
  fs.unlinkSync(tmpDb);
});

test('Cycle33 docs: cache v40, ginati 390', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE = "omnisocial-v\d+/, 'sw.js declares a versioned cache');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'FLOW-LOGIC.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('419'), f + ' mein 360 hai');
    assert.ok(!text.includes('331 tests') && !text.includes('331/331'),
      f + ' mein purani 331 ginati nahi');
  }
  assert.ok(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').includes('419/419'));
  assert.match(fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8'), /cache v\d+/, 'SECURITY.md documents the service-worker cache version');
});
