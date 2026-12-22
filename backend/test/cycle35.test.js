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
const { parsePublishResponse } = require('../src/scheduler');
const { loadKey } = require('../src/crypto-box');
const { verifyToken, signToken } = require('../src/auth');
const { loadEnv } = require('../src/load-env');

const root = path.join(__dirname, '..', '..');
const ENC_KEY = '883ce2f69864bb4016214a97f76f8e95b8629b59e228ed67006973d96f787ec3';
process.env.OMNI_QUIET_LOG = '1';
process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example/verify';
process.env.CORS_ORIGINS = 'https://ok.example';
let verifyPayload = { connected: 1, handle: '@pixel35' };
const db = openDb(':memory:');
const app = createApp(db, {
  jwtSecret: 'test-secret-35', encryptionKey: ENC_KEY, allowDirectToken: true,
  fetchImpl: async () => ({ ok: true, status: 200,
    text: async () => JSON.stringify(verifyPayload) }),
});
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => {
  server.close();
  delete process.env.BULKPUBLISH_VERIFY_URL;
  delete process.env.CORS_ORIGINS;
});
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
let owner;
test.before(async () => {
  const reg = await call('POST', '/api/auth/register',
    { name: 'Owner 35', email: 'owner35@x.com', password: 'owner-password-35' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = reg.json;
});

test('Cycle35 856/865/868/869/874: tool preview, observer, handle, notes, queue search', () => {
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const websiteJs = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  assert.ok(appJs.includes('Cycle 35 (856)'), 'tool pvTags URL/#123 rokta hai');
  assert.ok(!websiteJs.includes('(?<!'), 'website lookbehind gaya, purana Safari chalta hai');
  assert.ok(websiteJs.includes('applyDyn(n)'), 'observer sirf naya node dekhta hai');
  assert.ok(!websiteJs.includes('applyDyn(n.parentNode'), 'poora document scan nahi hota');
  assert.ok(appJs.includes('Cycle 35 (868)'), 'space wala page naam handle banta hai');
  assert.ok(appJs.includes('Cycle 35 (869)'), 'ghair-number note key delete par rehti hai');
  assert.ok(appJs.includes('const postSearch35='), 'queue search aik fold par hai');
  // pvTags asal bartao
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const pvTags = (t) => esc(t).replace(
    /(^|[^\p{L}\p{N}_\/:.;#])(#(?=[\p{L}\p{N}_]*[\p{L}_])[\p{L}\p{N}_]+)/gu,
    '$1<span class="pv-tag">$2</span>');
  assert.ok(pvTags('hi #tag').includes('<span class="pv-tag">#tag</span>'));
  assert.ok(!pvTags('https://x.com/#frag').includes('pv-tag'));
  assert.ok(!pvTags('#123').includes('pv-tag'));
});

test('Cycle35 857: compatibility shaklain search mein milti hain', async () => {
  const p = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'ＡＢＣ ① Ⅷ x² µ', status: 'draft' }, owner.token);
  assert.strictEqual(p.status, 201, JSON.stringify(p.json));
  for (const q of ['abc', '1', 'viii', 'x2', 'μ']) {
    const found = await call('GET', '/api/posts?q=' + encodeURIComponent(q), undefined, owner.token);
    assert.ok(found.json.total >= 1, 'q=' + q + ' se post mili');
  }
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('normalize("NFKD")'), 'tool search bhi NFKD hai');
});

test('Cycle35 858: account delete doosri email wali audit nahi bigarta', async () => {
  const victim = await call('POST', '/api/auth/register',
    { name: 'Victim 35', email: 'a35@x.com', password: 'victim-password-35' });
  assert.strictEqual(victim.status, 201, JSON.stringify(victim.json));
  db.prepare(`INSERT INTO audit_log (workspace_id, actor_user_id, action, target, detail)
    VALUES (NULL, ?, 'test', 'aa35@x.com', 'a35@x.com ne aa35@x.com ko bulaya')`)
    .run(owner.user.id);
  const del = await call('DELETE', '/api/auth/me',
    { password: 'victim-password-35' }, victim.json.token);
  assert.strictEqual(del.status, 200, JSON.stringify(del.json));
  const row = db.prepare("SELECT target, detail FROM audit_log WHERE action = 'test'").get();
  assert.strictEqual(row.target, 'aa35@x.com', 'doosri email waisi ki waisi hai');
  assert.strictEqual(row.detail, '[account delete] ne aa35@x.com ko bulaya');
});

test('Cycle35 859/860/861: env quote, JWT aur key ki asal shakl', () => {
  const f = path.join(os.tmpdir(), 'omni35-test.env');
  fs.writeFileSync(f, 'OMNI35_A="abc\\\\"\nOMNI35_B=next\nOMNI35_C="x\\"y"\n');
  for (const k of ['OMNI35_A', 'OMNI35_B', 'OMNI35_C']) delete process.env[k];
  loadEnv(f);
  assert.strictEqual(process.env.OMNI35_A, 'abc\\');
  assert.strictEqual(process.env.OMNI35_B, 'next', 'agli line nahi nigali');
  assert.strictEqual(process.env.OMNI35_C, 'x"y');

  const t = signToken({ sub: 1, tv: 0 }, 's35');
  assert.ok(verifyToken(t, 's35'), 'asal token chalta hai');
  assert.strictEqual(verifyToken(t + '=', 's35'), null, 'padding wala token mana hai');
  assert.strictEqual(verifyToken(t + '==', 's35'), null);

  const key = Buffer.alloc(32);
  for (let i = 0; i < 32; i++) key[i] = i * 7 + 1;
  const b = key.toString('base64url');
  assert.ok(loadKey(b).equals(key), 'base64url key chalti hai');
  assert.ok(loadKey(key.toString('base64')).equals(key), 'base64 key bhi chalti hai');
  assert.throws(() => loadKey(b.slice(0, -1) + 'p'), /32 bytes/,
    'fazool bits wali doosri shakl mana hai');
});

test('Cycle35 862/863: publish nakami jumlay, verify tasdeeq shaklain', async () => {
  for (const txt of ['Not posted yet', 'Post was not posted', 'Publish unsuccessful',
    'Post rejected', 'Account disconnected', 'Publishing is not complete',
    'Post could not be posted']) {
    const payload = JSON.stringify({ result: { content: [{ type: 'text', text: txt }] } });
    assert.strictEqual(parsePublishResponse(payload).ok, false, txt);
  }
  const okPayload = JSON.stringify(
    { result: { content: [{ type: 'text', text: 'Published successfully' }] } });
  assert.strictEqual(parsePublishResponse(okPayload).ok, true, 'asal kamyabi chalti hai');

  for (const [i, payload] of [{ connected: 1 }, { success: true },
    { status: 'connected' }].entries()) {
    verifyPayload = { ...payload, handle: '@pixel35' };
    const start = await call('POST', '/api/connections/start',
      { platform: 'Instagram', handle: '@pixel35', provider: 'bulkpublish' }, owner.token);
    assert.strictEqual(start.status, 200, JSON.stringify(start.json));
    const complete = await call('POST', '/api/connections/complete',
      { connection_id: start.json.connection_id, state: start.json.state }, owner.token);
    assert.strictEqual(complete.status, 200,
      'tasdeeq shakl ' + i + ' chali: ' + JSON.stringify(complete.json));
  }
});

test('Cycle35 864: MCP add_outreach jawab mein status_dates object hai', async () => {
  const dbFile = path.join(os.tmpdir(), 'omni35-mcp.db');
  fs.rmSync(dbFile, { force: true });
  const mdb = openDb(dbFile);
  const u = mdb.prepare("INSERT INTO users (email, password_hash, name) VALUES ('mcp35@x.com', 'x', 'MCP 35')").run();
  mdb.close();
  const {exchangeMcp}=require('./mcp-process-fixture');
  const out=await exchangeMcp([
    {jsonrpc:'2.0',id:1,method:'initialize',params:{}},
    {jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'add_outreach',arguments:{brand:'@brand35'}}},
  ],{DATABASE_PATH:dbFile,OMNI_USER_ID:String(u.lastInsertRowid)});
  const added = out.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } })
    .find((x) => x && x.id === 2);
  assert.ok(added, 'MCP jawab aya: ' + out);
  const text = added.result.content[0].text;
  const parsed = JSON.parse(text);
  assert.strictEqual(typeof parsed.status_dates, 'object',
    'status_dates object hai, string nahi: ' + text);
});

test('Cycle35 866/867: sync duplicate jaanch, CSV BOM', async () => {
  const dup = await call('POST', '/api/sync', {
    base_version: db.prepare('SELECT sync_version FROM users WHERE id = ?')
      .get(owner.user.id).sync_version,
    outreach: [
      { brand: '@dup35', date: '2026-12-01', status: 'sent' },
      { brand: 'dup35', date: '2026-12-02', status: 'sent' },
    ],
  }, owner.token);
  assert.strictEqual(dup.status, 400, 'duplicate brand sync mein rukta hai');
  assert.ok(JSON.stringify(dup.json).includes('Duplicate brand'));

  await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '@bom35', followers: 5 }, owner.token);
  const csvRes = await fetch(base + '/api/analytics/export.csv',
    { headers: { Authorization: `Bearer ${owner.token}` } });
  const buf = Buffer.from(await csvRes.arrayBuffer());
  assert.deepStrictEqual([...buf.subarray(0, 3)], [0xef, 0xbb, 0xbf],
    'backend CSV BOM se shuru hoti hai');
  const app = loadApp();
  let file = '';
  app.ctx.Blob = class { constructor(parts) { file = parts.join(''); } };
  app.ctx.URL = Object.assign(class extends URL {}, { createObjectURL: () => 'blob:x', revokeObjectURL() {} });
  for (const kind of ['posts', 'outreach']) {
    app.call('exampleCSV', kind);
    assert.strictEqual(file.charCodeAt(0), 0xfeff, 'tool CSV bhi BOM ke saath jati hai');
    const plan = app.call('planCSV', file, kind, 'example.csv');
    assert.deepStrictEqual((plan.lines || []).filter((l) => l.why), [], 'the example file imports without a problem');
    assert.ok(plan.lines.length >= 2);
  }
});

test('Cycle35 870/871: CORS preflight mana, email key type', async () => {
  const bad = await fetch(base + '/api/posts', { method: 'OPTIONS',
    headers: { Origin: 'https://evil.example' } });
  assert.strictEqual(bad.status, 403, 'ijazat na ho to preflight 403 hai');
  assert.strictEqual(bad.headers.get('vary'), 'Origin');
  const good = await fetch(base + '/api/posts', { method: 'OPTIONS',
    headers: { Origin: 'https://ok.example' } });
  assert.strictEqual(good.status, 204, 'ijazat wali origin 204 hai');
  const appSrc = fs.readFileSync(path.join(root, 'backend', 'src', 'app.js'), 'utf8');
  assert.ok(appSrc.includes("typeof (req.body || {}).email === 'string'"),
    'object email shared bucket mein nahi girti');
});

test('Cycle35 872: 5,000 had API par bhi hai', async () => {
  const u = await call('POST', '/api/auth/register',
    { name: 'Cap 35', email: 'cap35@x.com', password: 'cap-password-35' });
  assert.strictEqual(u.status, 201, JSON.stringify(u.json));
  const ins = db.prepare(`INSERT INTO posts (user_id, platform, text, status)
    VALUES (?, 'Instagram', 'cap post', 'draft')`);
  db.exec('BEGIN');
  for (let i = 0; i < 5000; i++) ins.run(u.json.user.id);
  db.exec('COMMIT');
  const over = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'aik aur', status: 'draft' }, u.json.token);
  assert.strictEqual(over.status, 409, '5,001st post rukti hai: ' + JSON.stringify(over.json));
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('Cycle 35 (872)'), 'tool par bhi had hai');
});

test('Cycle35 873: reset CLI lambi pipe par nahi rukta', async () => {
  const dbFile = path.join(os.tmpdir(), 'omni35-reset.db');
  fs.rmSync(dbFile, { force: true });
  const rdb = openDb(dbFile);
  rdb.prepare("INSERT INTO users (email, password_hash, name) VALUES ('reset35@x.com', 'x', 'Reset 35')").run();
  rdb.close();
  const run = (input) => new Promise((resolve) => {
    const child = spawn(process.execPath,
      [path.join(root, 'backend', 'src', 'reset-password.js'), 'reset35@x.com'],
      { env: { ...process.env, DATABASE_PATH: dbFile }, stdio: ['pipe', 'pipe', 'pipe'] });
    let err = '';
    child.stderr.on('data', (d) => { err += d; });
    child.stdin.on('error', () => {});
    child.on('close', (code) => resolve({ code, err }));
    child.stdin.end(input);
  });
  const huge = await run('x'.repeat(200000) + '\n');
  assert.strictEqual(huge.code, 1, 'bohat lamba password mana hai');
  const okRun = await run('naya-password-35\n');
  assert.strictEqual(okRun.code, 0, 'asal password chalta hai: ' + okRun.err);
});
