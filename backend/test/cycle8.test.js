const { bindAnalyticsFixture } = require('./analytics-fixture');
// Cycle 8 tests: 82/123 (CSP + alag files) aur naye 229-248
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { verifyToken, signToken } = require('../src/auth');
const { runOnce, karachiToday } = require('../src/scheduler');
const { bulkpublishFetch, bulkpublishHttpHandler } = require('./bulkpublish-stub');

process.env.OMNI_QUIET_LOG = '1';
let server, base, db, token, userId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok, raw) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: raw !== undefined ? raw : (body === undefined ? undefined : JSON.stringify(body)),
  });
  const text = await res.text();
  let json = {}; try { json = JSON.parse(text); } catch { /* csv */ }
  return { status: res.status, json, text };
};
before(async () => {
  db = openDb(':memory:');
  process.env.ANALYTICS_API_URL = 'https://analytics.example.test/data';
  process.env.ANALYTICS_API_KEY = 'test-key';
  const app = createApp(db, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY,
    fetchImpl: async () => ({
      ok: true, status: 200,
      json: async () => ({ platforms: [
        { platform: 'Instagram', account: '@a', followers: 10 },
        { platform: 'Instagram', account: '@a', followers: 11 },
        { platform: 'TikTok', followers: 5, date: '2999-01-01' },
      ] }),
    }),
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const r = await call('POST', '/api/auth/register', { email: 'c8@example.com', password: 'password123' });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  token = r.json.token; userId = r.json.user.id;
});
after(() => { server.close(); delete process.env.ANALYTICS_API_URL; delete process.env.ANALYTICS_API_KEY; });

test('Cycle8 82/123: CSP sakht, inline handler/style nahi, CSS/JS alag files', () => {
  const root = path.join(__dirname, '..', '..');
  for (const f of ['index.html', 'website/index.html', 'help.html', 'privacy.html', '404.html']) {
    const s = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(!s.includes("script-src 'unsafe-inline'"), f);
    assert.ok(!s.includes("style-src 'self' 'unsafe-inline'"), f);
    assert.ok(!/\bon(click|change|input|focus)="/.test(s), f);
    assert.ok(!s.includes('style="'), f);
  }
  const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(idx.includes('app.css') && idx.includes('app.js') && idx.includes('theme.js'));
  // Keep the structural workspace additions within a strict HTML budget (LF-normalized).
  const idxLf = idx.replace(/\r\n/g, '\n');
  assert.ok(Buffer.byteLength(idxLf) < 70000, 'app HTML exceeds 70 KB: ' + Buffer.byteLength(idxLf));
  assert.ok(!/\bon(click|change|input|focus)="/.test(appJs));
  assert.ok(appJs.includes('data-act') && appJs.includes('const ACTIONS='));
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  for (const f of ['./app.css', './app.js', './theme.js', './website/website.css', './website/website.js']) {
    assert.ok(sw.includes(f), 'sw shell ' + f);
  }
  // Every style and script the app loads exists, works offline and is fetched again by an update.
  const version = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8')).version;
  const update = fs.readFileSync(path.join(root, 'update-check.js'), 'utf8');
  assert.ok(update.includes(`APP_VERSION = "${version}"`), 'update-check.js has the version of version.json');
  assert.ok(sw.includes(`omnisocial-v${version}`), 'sw.js has the version of version.json');
  const loaded = [...idx.matchAll(/<(?:script[^>]*\ssrc|link[^>]*\shref)="([^"]+\.(?:js|css))(\?v=(\d+))?"/g)];
  assert.ok(loaded.length > 30, 'the app files were found in index.html');
  for (const [, file, , v] of loaded) {
    assert.ok(!/^(?:https?:)?\/\//.test(file), file + ' comes from this site');
    assert.ok(fs.existsSync(path.join(root, file)), file + ' exists');
    assert.strictEqual(v, String(version), file + ' carries the version');
    assert.ok(sw.includes(`"./${file}`), file + ' is in the sw.js shell');
    assert.ok(update.includes(`bust("${file}" + q)`), file + ' is refreshed by update-check.js');
  }
});

test('Cycle8 233/244/248: ghalat workspace id 404, null body 400, ghalat type 400', async () => {
  assert.strictEqual((await call('GET', '/api/workspaces/abc/members', undefined, token)).status, 404);
  assert.strictEqual((await call('GET', '/api/workspaces/0/members', undefined, token)).status, 404);
  const ws = await call('GET', '/api/workspaces', undefined, token);
  const wsId = ws.json.workspaces[0].id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`, null, token, 'null');
  assert.strictEqual(inv.status, 400, JSON.stringify(inv.json));
  assert.strictEqual((await call('POST', '/api/workspaces', { name: { x: 1 } }, token)).status, 400);
  assert.strictEqual((await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'a'.repeat(250) + '@example.com' }, token)).status, 400);
});

test('Cycle8 234: outreach PUT se duplicate brand nahi banta', async () => {
  const a = await call('POST', '/api/outreach', { brand: '@brandone' }, token);
  const b = await call('POST', '/api/outreach', { brand: '@brandtwo' }, token);
  assert.strictEqual(a.status, 201); assert.strictEqual(b.status, 201);
  const put = await call('PUT', `/api/outreach/${b.json.id}`, { brand: '@BrandOne' }, token);
  assert.strictEqual(put.status, 409);
});

test('Cycle8 235/236/247: share approve post ready karta hai, export mein share hai, ghalat decision 400', async () => {
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'share wala', date: karachiToday(), status: 'review' }, token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, token);
  assert.strictEqual(share.status, 201);
  const bad = await call('POST', `/api/share/${share.json.token}/comment`, { decision: 'maybe', body: 'x' });
  assert.strictEqual(bad.status, 400);
  const badType = await call('POST', `/api/share/${share.json.token}/comment`, { body: { x: 1 } });
  assert.strictEqual(badType.status, 400);
  const ok = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', body: 'theek hai', decision: 'approve' });
  assert.strictEqual(ok.status, 201);
  assert.strictEqual(ok.json.post_status, 'ready');
  const afterPost = await call('GET', '/api/posts', undefined, token);
  assert.strictEqual(afterPost.json.posts.find((p) => p.id === post.json.id).status, 'ready');
  const exp = await call('GET', '/api/auth/export', undefined, token);
  assert.ok(exp.json.share_links.length >= 1 && exp.json.share_comments.length >= 1);
  assert.ok(!JSON.stringify(exp.json.share_links).includes('token_hash'));
  const changes = await call('POST', `/api/share/${share.json.token}/comment`,
    { body: 'badlo', decision: 'changes' });
  assert.strictEqual(changes.json.post_status, 'review');
});

test('Cycle8 240/246: analytics http par key nahi, mustaqbil skip, duplicate ginati nahi', async () => {
  bindAnalyticsFixture(db, token);
  const r = await call('POST', '/api/analytics/refresh', {}, token);
  assert.strictEqual(r.status, 200, JSON.stringify(r.json));
  assert.deepStrictEqual(r.json.saved, ['Instagram — @a']);
  assert.strictEqual(r.json.skipped.length, 2); // Cycle 16 (444): duplicate bhi report hota hai
  process.env.ANALYTICS_API_URL = 'http://analytics.example.test/data';
  bindAnalyticsFixture(db, token);
  const http = await call('POST', '/api/analytics/refresh', {}, token);
  assert.strictEqual(http.json.status, 'not_connected');
  process.env.ANALYTICS_API_URL = 'https://analytics.example.test/data';
});

test('Cycle8 231: resend-verify par rate limit hai', async () => {
  let last;
  for (let i = 0; i < 21; i++) last = await call('POST', '/api/auth/resend-verify', {}, token);
  assert.strictEqual(last.status, 429);
});

test('Cycle8 241/242: token alg/sub/exp sakht, busy_timeout laga hai', () => {
  const good = signToken({ sub: userId, tv: 0 }, 'test-secret');
  assert.ok(verifyToken(good, 'test-secret'));
  const [h, b, sig] = good.split('.');
  const badAlg = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const sig2 = crypto.createHmac('sha256', 'test-secret').update(`${badAlg}.${b}`).digest('base64url');
  assert.strictEqual(verifyToken(`${badAlg}.${b}.${sig2}`, 'test-secret'), null);
  const badSub = signToken({ sub: '1', tv: 0 }, 'test-secret');
  assert.strictEqual(verifyToken(badSub, 'test-secret'), null);
  assert.strictEqual(db.prepare('PRAGMA busy_timeout').get().timeout, 5000);
  void h; void sig;
});

test('Cycle8 232/237/238/243/245: CLI had, dialog queue, truncation, save marker, MCP id jaanch', () => {
  const root = path.join(__dirname, '..', '..');
  const cli = fs.readFileSync(path.join(root, 'backend/src/reset-password.js'), 'utf8');
  assert.ok(cli.includes('pwLen > 128') && cli.includes('reset_token_hash = NULL'));
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('askQueue') && appJs.includes('sm-save-marker'));
  assert.ok(appJs.includes('comment:hasVisible(_str(x.comment,5000))'));
  const mcp = fs.readFileSync(path.join(root, 'backend/mcp-server.js'), 'utf8');
  assert.ok(mcp.includes('OMNI_USER_ID positive integer'));
});

test('Cycle8 229/230: MCP viewer ko email chhupi, result likhna band', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-c8-'));
  const file = path.join(dir, 'db.sqlite');
  const d = openDb(file);
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'owner@x.com','x','Owner'),(2,'viewer@x.com','x','Viewer')").run();
  d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'Team',1)").run();
  d.prepare(`INSERT INTO workspace_members (workspace_id,user_id,email,role,status)
    VALUES (1,1,'owner@x.com','owner','active'),(1,2,'viewer@x.com','viewer','active')`).run();
  const post = d.prepare(`INSERT INTO posts (user_id,platform,text,status,workspace_id,author_id)
    VALUES (1,'Instagram','hi','posted',1,1)`).run();
  d.close();
  const {exchangeMcp}=require('./mcp-process-fixture');
  const out=await exchangeMcp([
    { jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name: 'list_team_members', arguments: { workspace_id: 1 } } },
    { jsonrpc: '2.0', id: 2, method: 'tools/call',
      params: { name: 'update_post_result', arguments: { id: Number(post.lastInsertRowid), reach: 10 } } }
  ],{DATABASE_PATH:file,OMNI_USER_ID:'2'});
  assert.ok(out.includes('•••@x.com'), out);
  assert.ok(!out.includes('owner@x.com'), out);
  assert.ok(out.includes('Not authorized to update post results'), out);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle8 239: publish ke dauraan post hat jaye to recycle copy nahi banti', async () => {
  const http = require('node:http');
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'o@x.com','x','O')").run();
  d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'Team',1)").run();
  d.prepare(`INSERT INTO workspace_members (workspace_id,user_id,email,role,status)
    VALUES (1,1,'o@x.com','owner','active')`).run();
  d.prepare(`INSERT INTO social_connections (workspace_id,connected_by,provider,platform,handle,status)
    VALUES (1,1,'bulkpublish','Instagram','@pixel_2tech','connected')`).run();
  const post = d.prepare(`INSERT INTO posts (user_id,platform,account,text,date,time,status,recycle,workspace_id,author_id)
    VALUES (1,'Instagram','@pixel_2tech','hi',?,'00:01','ready',7,1,1)`).run(karachiToday());
  const postId = Number(post.lastInsertRowid);
  let handoffMarker = '';
  const srv = http.createServer(bulkpublishHttpHandler((body) => {
    // The provider has received final dispatch; the user now moves it to Draft.
    if (body?.params?.name !== 'publish_post' || handoffMarker) return;
    handoffMarker = d.prepare('SELECT detail FROM publish_queue WHERE post_id=?')
      .get(postId)?.detail || '';
    if (!handoffMarker.startsWith('delivery-verification-required:')) return;
    d.prepare("UPDATE posts SET status='draft' WHERE id=?").run(postId);
  }));
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  try {
    const env = { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: '1',
      BULKPUBLISH_API_URL: `http://127.0.0.1:${srv.address().port}/mcp` };
    const results = await runOnce(d, env);
    assert.match(handoffMarker, /^delivery-verification-required:/);
    assert.strictEqual(results[0].state, 'published');
    assert.strictEqual(d.prepare('SELECT status FROM posts WHERE id=?').get(postId).status, 'draft');
    assert.strictEqual(d.prepare('SELECT COUNT(*) c FROM posts').get().c, 1, 'recycle copy nahi bani');
  } finally { srv.close(); d.close(); }
});
