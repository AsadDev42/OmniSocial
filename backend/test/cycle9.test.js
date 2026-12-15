// Cycle 9 tests: naye 249-272 (CSP/delegation regression samait)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { parsePublishResponse, publishPost, runOnce, karachiToday } = require('../src/scheduler');
const { refreshConnection } = require('../src/connect-team');
const { encryptToken } = require('../src/crypto-box');

process.env.OMNI_QUIET_LOG = '1';
let server, base, db, token, userId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = {}; try { json = JSON.parse(text); } catch { /* csv */ }
  return { status: res.status, json, text };
};
before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret', encryptionKey: ENC_KEY });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const r = await call('POST', '/api/auth/register', { email: 'c9@example.com', password: 'password123' });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  token = r.json.token; userId = r.json.user.id;
});
after(() => server.close());

test('Cycle9 249/267/268: duplicate attribute nahi, data-act2 hai, SW mein 404 hai', () => {
  const root = path.join(__dirname, '..', '..');
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  // Har template tag mein aik attribute do dafa nahi (249 wali ghalti)
  for (const tag of appJs.match(/<[a-zA-Z][^>]{0,600}>/g) || []) {
    const attrs = [...tag.matchAll(/\s([a-zA-Z-]+)=/g)].map((m) => m[1]);
    const dup = attrs.filter((a, i) => attrs.indexOf(a) !== i);
    assert.deepStrictEqual(dup, [], tag.slice(0, 200));
  }
  assert.ok(appJs.includes('data-act2="rememberPrev"'));
  assert.ok(appJs.includes('data-act="saveNote"'));
  assert.ok(appJs.includes('out.catch'), 'async ghalti toast mein ati hai');
  const actions = appJs.match(/const ACTIONS=\{([^}]+)\}/)[1].split(',').map((x) => x.trim());
  assert.strictEqual(new Set(actions).size, actions.length, 'ACTIONS mein duplicate nahi');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(sw.includes('./404.html') && sw.includes('./404.css') && sw.includes('omnisocial-v41'));
});

test('Cycle9 251/252/260/261/262/263/264/270/271/272/273: tool walay fix mojood hain', () => {
  const root = path.join(__dirname, '..', '..');
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('const noAuth=['), 'auth par purana token nahi jata');
  assert.ok(appJs.includes('setBackendUrlFromInput'), 'address badlay to token saaf');
  assert.ok(appJs.includes('Legacy URL/email are ignored'), 'backup cannot change the sign-in address');
  assert.ok(appJs.includes('Delete team posts individually through the workspace'), 'bulkDelete team skip');
  assert.ok(appJs.includes('server se delete hui team post'), 'merge deleted hatata hai');
  assert.ok(appJs.includes('const clonePost='), 'copy history/variants alag');
  assert.ok(!appJs.includes('text.slice(0,63206)'), 'CSV purani had nahi');
  assert.ok(appJs.includes('\\uFEFF'), 'CSV BOM saaf');
  assert.ok(appJs.includes('.map(csvCell).join'), 'analytics CSV formula rok');
  assert.ok(appJs.includes('Could not save the result to the server'), 'team result server par');
  assert.ok(appJs.includes('["owner","admin","editor","viewer"]'), 'owner transfer UI');
  assert.ok(appJs.includes('details[open]'), 'dashboard refresh focus nahi torta');
  assert.ok(appJs.includes('shareSending'), 'share do click rok');
  assert.ok(appJs.includes('View all ${dayPosts.length} posts'), 'calendar +N aur');
});

test('Cycle9 250: sync pull mein team post duplicate nahi ati', async () => {
  const ws = await call('GET', '/api/workspaces', undefined, token);
  const wsId = ws.json.workspaces[0].id;
  const team = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'team wali', workspace_id: wsId, status: 'draft' }, token);
  assert.strictEqual(team.status, 201, JSON.stringify(team.json));
  const personal = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'meri wali', status: 'draft' }, token);
  assert.strictEqual(personal.status, 201);
  const sync = await call('GET', '/api/sync', undefined, token);
  const texts = sync.json.posts.map((p) => p.text);
  assert.ok(texts.includes('meri wali'));
  assert.ok(!texts.includes('team wali'), 'team post sync mein nahi: ' + texts.join(','));
});

test('Cycle9 257/258: workspace id type aur connect type sakht hain', async () => {
  const badWs = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@x', workspace_id: true }, token);
  assert.strictEqual(badWs.status, 404, JSON.stringify(badWs.json));
  const badHandle = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: { x: 1 } }, token);
  assert.strictEqual(badHandle.status, 400);
  const ws = await call('GET', '/api/workspaces', undefined, token);
  const start = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@c9test', workspace_id: ws.json.workspaces[0].id }, token);
  assert.strictEqual(start.status, 200, JSON.stringify(start.json));
  const badScopes = await call('POST', '/api/connections/complete',
    { connection_id: start.json.connection_id, state: start.json.state, scopes: { x: 1 } }, token);
  assert.strictEqual(badScopes.status, 400);
});

test('Cycle9 265: mustaqbil ka analytics record API par nahi banta', async () => {
  const r = await call('POST', '/api/analytics',
    { platform: 'Instagram', date: '2999-01-01', followers: 10 }, token);
  assert.strictEqual(r.status, 400, JSON.stringify(r.json));
  const ok = await call('POST', '/api/analytics',
    { platform: 'Instagram', date: karachiToday(), followers: 10 }, token);
  assert.ok([200, 201].includes(ok.status), JSON.stringify(ok.json));
});

test('Cycle9 253/254: BulkPublish http par key nahi, result:null published nahi', async () => {
  assert.strictEqual(parsePublishResponse('{"jsonrpc":"2.0","id":1,"result":null}').ok, false);
  assert.strictEqual(parsePublishResponse('{"ok":false}').ok, false);
  assert.strictEqual(parsePublishResponse('{"jsonrpc":"2.0","id":1,"result":{"ok":true}}').ok, true);
  const out = await publishPost(
    { id: 1, platform: 'Instagram', text: 'hi', date: '2026-01-01', time: '09:00' },
    { BULKPUBLISH_API_KEY: 'test-key', BULKPUBLISH_API_URL: 'http://example.test/mcp' },
    { now: new Date('2026-01-01T12:00:00Z') });
  assert.strictEqual(out.state, 'failed');
  assert.ok(out.detail.includes('https'), out.detail);
});

test('Cycle9 255: reschedule hui post purani copy se publish nahi hoti', async () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'o@x.com','x','O')").run();
  const post = d.prepare(`INSERT INTO posts (user_id,platform,account,text,date,time,status)
    VALUES (1,'Instagram','@pixel_2tech','hi',?,'00:01','ready')`).run(karachiToday());
  const postId = Number(post.lastInsertRowid);
  // duePosts ke baad wali tabdeeli ki nakal: runOnce se pehle date aagay
  // kar do, taza row check usay rok dega (copy-paste queue bhi nahi banti)
  d.prepare("UPDATE posts SET date='2999-01-01' WHERE id=?").run(postId);
  const results = await runOnce(d, {});
  assert.strictEqual(results.length, 0, 'mustaqbil wali due hi nahi hai');
  // Ab date aaj, lekin time mustaqbil ka: due list mein nahi, phir bhi
  // taza check ka rasta seedha jaanch lo
  d.prepare("UPDATE posts SET date=?, time='23:59' WHERE id=?").run(karachiToday(), postId);
  const results2 = await runOnce(d, {}, new Date(Date.now() - 12 * 3600 * 1000));
  assert.strictEqual(results2.length, 0);
  assert.strictEqual(d.prepare('SELECT COUNT(*) c FROM publish_queue').get().c, 0);
  d.close();
});

test('Cycle9 256: refresh fail ho aur token valid ho to connected rehta hai', async () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'o@x.com','x','O')").run();
  d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'Team',1)").run();
  const key = Buffer.from(ENC_KEY, 'hex');
  const future = new Date(Date.now() + 12 * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' ');
  const info = d.prepare(`INSERT INTO social_connections
    (workspace_id,connected_by,provider,platform,handle,status,refresh_token_enc,token_expires_at)
    VALUES (1,1,'bulkpublish','Instagram','@x','connected',?,?)`)
    .run(encryptToken('refresh-me', key), future);
  const row = d.prepare('SELECT * FROM social_connections WHERE id=?').get(Number(info.lastInsertRowid));
  process.env.BULKPUBLISH_REFRESH_URL = 'https://provider.example.test/refresh';
  try {
    const out = await refreshConnection(d, row, {
      key, fetchImpl: async () => { throw new Error('provider down'); },
    });
    assert.strictEqual(out.ok, false);
    assert.strictEqual(out.status, 'connected');
    assert.strictEqual(
      d.prepare('SELECT status FROM social_connections WHERE id=?').get(row.id).status,
      'connected');
  } finally { delete process.env.BULKPUBLISH_REFRESH_URL; }
  d.close();
});

test('Cycle9 259: MCP outreach sent tareekh aur result had', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-c9-'));
  const file = path.join(dir, 'db.sqlite');
  const d = openDb(file);
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'owner@x.com','x','Owner')").run();
  const post = d.prepare(`INSERT INTO posts (user_id,platform,text,status)
    VALUES (1,'Instagram','hi','posted')`).run();
  d.close();
  const out = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(__dirname, '..', 'mcp-server.js')], {
      env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' },
    });
    let buf = '';
    child.stdout.on('data', (c) => { buf += c; });
    child.on('error', reject);
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name: 'add_outreach', arguments: { brand: '@c9brand', status: 'followup' } } }) + '\n');
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call',
      params: { name: 'update_post_result',
        arguments: { id: Number(post.lastInsertRowid), reach: 10000000000000 } } }) + '\n');
    setTimeout(() => { if(child.exitCode!==null||child.signalCode!==null)return resolve(buf); child.once("close",()=>resolve(buf)); child.kill(); }, 1200);
  });
  assert.ok(out.includes('sent') && out.includes('followup'), out);
  assert.ok(out.includes('1000000000000'), out);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle9 269: server default localhost, PORT jaanch', () => {
  const root = path.join(__dirname, '..', '..');
  const srv = fs.readFileSync(path.join(root, 'backend/src/server.js'), 'utf8');
  assert.ok(srv.includes("process.env.HOST || '127.0.0.1'"));
  assert.ok(srv.includes('port > 65535'));
});
