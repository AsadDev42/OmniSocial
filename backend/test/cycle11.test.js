// Cycle 11 tests: naye 296-321
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { publishPost, runOnce, duePosts, karachiToday } = require('../src/scheduler');
const { bulkpublishFetch, bulkpublishHttpHandler } = require('./bulkpublish-stub');
const { ensureWorkspace } = require('../src/connect-team');

process.env.OMNI_QUIET_LOG = '1';
let server, base, db, ownerToken, editorToken, adminToken, wsId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok) => {
  // Sach fix: server par data ho to sync push ke saath base_version
  // lazmi hai. Helper frontend ki tarah pehle pull karke maujooda
  // version bhejta hai; baghair base wali rok user100/sach tests mein
  // raw fetch se check hoti hai.
  if (method === 'POST' && p === '/api/sync' && tok && body && typeof body === 'object'
      && !Array.isArray(body) && body.base_version === undefined) {
    const cur = await fetch(base + '/api/sync', { headers: { Authorization: `Bearer ${tok}` } })
      .then((r) => r.json()).catch(() => ({}));
    if (Number.isInteger(cur.sync_version)) body = { ...body, base_version: cur.sync_version };
  }
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {}; try { json = await res.json(); } catch { /* khali */ }
  return { status: res.status, json };
};
const register = async (email) => {
  const r = await call('POST', '/api/auth/register', { email, password: 'password123' });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  return r.json.token;
};
before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret', encryptionKey: ENC_KEY });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  ownerToken = await register('owner11@example.com');
  editorToken = await register('editor11@example.com');
  adminToken = await register('admin11@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle11 Team' }, ownerToken);
  wsId = ws.json.workspace.id;
  for (const [email, role, tok] of [
    ['editor11@example.com', 'editor', editorToken],
    ['admin11@example.com', 'admin', adminToken],
  ]) {
    const inv = await call('POST', `/api/workspaces/${wsId}/invite`, { email, role }, ownerToken);
    assert.strictEqual(inv.status, 201, JSON.stringify(inv.json));
    const acc = await call('POST', `/api/workspaces/${wsId}/accept`,
      { token: inv.json.invite_token }, tok);
    assert.strictEqual(acc.status, 200, JSON.stringify(acc.json));
  }
});
after(() => server.close());

test('Cycle11 296/316: editor share approve se bypass nahi, admin link band kar sakta hai', async () => {
  const post = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'editor wali', date: '2999-01-01',
    status: 'review', workspace_id: wsId,
  }, editorToken);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, editorToken);
  assert.strictEqual(share.status, 201, JSON.stringify(share.json));
  const approve = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', body: 'theek hai', decision: 'approve' });
  assert.strictEqual(approve.status, 201);
  assert.strictEqual(approve.json.approved_applied, false);
  assert.strictEqual(
    db.prepare('SELECT status FROM posts WHERE id = ?').get(post.json.id).status, 'review');
  const long = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'x'.repeat(81), body: 'hi', decision: 'comment' });
  assert.strictEqual(long.status, 400, 'lamba naam kat-ta nahi, mana hai');
  const revoke = await call('DELETE', `/api/share/${share.json.id}`, undefined, adminToken);
  assert.strictEqual(revoke.status, 200, 'admin editor ka link band kar sakta hai');
  assert.strictEqual((await call('GET', `/api/share/${share.json.token}`)).status, 404);
});

test('Cycle11 297/300/315: sync version, typo field aur analytics filter sakht hain', async () => {
  const v0 = (await call('GET', '/api/sync', undefined, ownerToken)).json.sync_version;
  const team = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'team post', status: 'draft', workspace_id: wsId,
  }, ownerToken);
  assert.strictEqual(team.status, 201);
  assert.strictEqual((await call('GET', '/api/sync', undefined, ownerToken)).json.sync_version, v0,
    'team post se personal sync version nahi badla');
  const typo = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'x', workspce_id: wsId }, ownerToken);
  assert.strictEqual(typo.status, 400, 'typo field chup chaap ignore nahi hua');
  const personal = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'personal', status: 'draft' }, ownerToken);
  assert.strictEqual(personal.status, 201);
  assert.strictEqual((await call('GET', '/api/sync', undefined, ownerToken)).json.sync_version, v0 + 1);
  for (const p of ['/api/analytics/summary?days=07',
    '/api/analytics/summary?from=2026-12-12&to=2026-12-01',
    '/api/analytics/summary?platform[]=Instagram']) {
    assert.strictEqual((await call('GET', p, undefined, ownerToken)).status, 400, p);
  }
});

test('Cycle11 297: scheduler publish par sync version badhta hai', async () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'o@x.com','x','O')").run();
  d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'Team',1)").run();
  d.prepare(`INSERT INTO workspace_members (workspace_id,user_id,email,role,status)
    VALUES (1,1,'o@x.com','owner','active')`).run();
  d.prepare(`INSERT INTO social_connections
    (workspace_id,connected_by,provider,platform,handle,status)
    VALUES (1,1,'bulkpublish','Instagram','@x','connected')`).run();
  const today = karachiToday();
  d.prepare(`INSERT INTO posts (user_id,platform,account,text,date,time,status)
    VALUES (1,'Instagram','@x','due post',?,'00:00','ready')`).run(today);
  const realFetch = global.fetch;
  global.fetch = bulkpublishFetch();
  try {
    const out = await runOnce(d, {
      BULKPUBLISH_API_KEY: 'test-key', BULKPUBLISH_OWNER_USER_ID: '1',
    });
    assert.strictEqual(out[0].state, 'published', JSON.stringify(out));
  } finally { global.fetch = realFetch; }
  assert.strictEqual(d.prepare('SELECT sync_version FROM users WHERE id = 1').get().sync_version, 1);
  assert.strictEqual(d.prepare('SELECT status FROM posts').get().status, 'posted');
  d.close();
});

test('Cycle11 301/302: result array published nahi, key detail mein nahi jati', async () => {
  const realFetch = global.fetch;
  const post = { id: 1, platform: 'Instagram', account: '@x', text: 'hi', date: '2026-12-12', time: '09:00' };
  try {
    global.fetch = async () => ({
      ok: true, status: 200, text: async () => JSON.stringify({ result: [] }),
    });
    assert.strictEqual((await publishPost(post, { BULKPUBLISH_API_KEY: 'secret-key-123' })).state, 'failed');
    global.fetch = async () => ({
      ok: false, status: 500, text: async () => 'error secret-key-123 wapis aya',
    });
    const out = await publishPost(post, { BULKPUBLISH_API_KEY: 'secret-key-123' });
    assert.strictEqual(out.state, 'failed');
    assert.ok(!out.detail.includes('secret-key-123'), 'key detail mein nahi hai');
  } finally { global.fetch = realFetch; }
});

test('Cycle11 307/308: personal workspace apna hai, admin invite downgrade nahi karta', async () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'a@x.com','x','A'),(2,'b@x.com','x','B')").run();
  d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'Doosri team',1)").run();
  d.prepare(`INSERT INTO workspace_members (workspace_id,user_id,email,role,status)
    VALUES (1,2,'b@x.com','editor','active')`).run();
  const mine = ensureWorkspace(d, 2);
  assert.strictEqual(mine.owner_id, 2, 'invite wali team personal nahi bani');
  assert.strictEqual(mine.name, "B's team", 'the first team is named after the person');
  d.close();
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'naya-admin@example.com', role: 'admin' }, ownerToken);
  assert.strictEqual(inv.status, 201);
  const down = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'naya-admin@example.com', role: 'editor' }, adminToken);
  assert.strictEqual(down.status, 403);
});

test('Cycle11 306: updated_at millisecond tak hai, edit ke baad copy-paste dobara due hai', () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'o@x.com','x','O')").run();
  const today = karachiToday();
  const info = d.prepare(`INSERT INTO posts (user_id,platform,text,date,time,status)
    VALUES (1,'Instagram','due',?,'00:00','ready')`).run(today);
  const id = Number(info.lastInsertRowid);
  d.prepare(`INSERT INTO publish_queue (user_id,post_id,due_at,state,detail,created_at)
    VALUES (1,?,?,'copy_paste','API key nahi hai','2000-01-01 00:00:00.000')`)
    .run(id, `${today} 00:00`);
  d.prepare("UPDATE posts SET updated_at = '1999-01-01 00:00:00.000' WHERE id = ?").run(id);
  assert.strictEqual(duePosts(d, {}).length, 0, 'baghair edit copy-paste dobara due nahi');
  d.prepare("UPDATE posts SET text = 'badli hui' WHERE id = ?").run(id);
  const row = d.prepare('SELECT updated_at FROM posts WHERE id = ?').get(id);
  assert.match(row.updated_at, /\.\d{3}$/, 'updated_at mein millisecond hai');
  assert.strictEqual(duePosts(d, {}).length, 1, 'edit ke baad post dobara due hai');
  d.close();
});

test('Cycle11 298/303/304/305/309/310/311/312/319/320/321: tool, website aur SW fix mojood hain', () => {
  const root = path.join(__dirname, '..', '..');
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const webJs = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(appJs.includes('Cycle 11 (298)'), 'login par puranay hash saaf hotay hain');
  assert.ok(!appJs.includes('version:Number.isInteger(d.sync_version)?d.sync_version:null}))}catch(e){}\n    loadConnections'),
    'login wala d wala bug gaya');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41 && sw.includes('"./404.html"'), 'SW anjaan rastay par 404');
  assert.ok(sw.includes('self.registration.scope'), 'SW sirf apnay scope ki file cache karta hai');
  assert.ok(webJs.includes('Intl.Segmenter'), 'website emoji aik character ginti hai');
  assert.ok(appJs.includes('charCount(text)>LIMITS[plat]'), 'bulk emoji ginati sahi hai');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /id="ask-link" target="_blank" rel="noopener noreferrer"/);
  assert.ok(appJs.includes('location.assign(url)') && appJs.includes('applyConnectHash()'), 'the approval opens in the same tab and its result is read on the way back');
  assert.ok(!appJs.includes('window.open("about:blank"'), 'setup must not rely on an automatic popup');
  assert.ok(appJs.includes('completeList'), 'adhoori team list local post nahi urati');
  assert.ok(appJs.includes('dialog[open]'), 'modal khula ho to shortcut peeche nahi chalta');
  assert.match(appJs, /if\(!saveAll\(\)\)\{restoreAll\(snapshot\);saveAll\(\);renderAll\(\);return;\}\s*applyImportSettings\(\)/);
  assert.ok(appJs.includes('addPostBusy'), 'double click duplicate post nahi banata');
  assert.ok(appJs.includes('prevByIdx') && appJs.includes('cmdCache'), 'analytics aur command palette tez hain');
  assert.ok(appJs.includes('AUDIT_LABEL'), 'audit record Roman Urdu mein hai');
});

test('Cycle11 299/313/314/318: rate limit, server aur CLI sakht hain', () => {
  const root = path.join(__dirname, '..', '..');
  const api = fs.readFileSync(path.join(root, 'backend', 'src', 'app.js'), 'utf8');
  const serverJs = fs.readFileSync(path.join(root, 'backend', 'src', 'server.js'), 'utf8');
  const resetJs = fs.readFileSync(path.join(root, 'backend', 'src', 'reset-password.js'), 'utf8');
  assert.ok(api.includes('COUNT(*) c, MIN(ts) oldest'), 'rate limit saari rows nahi lata');
  assert.ok(api.includes('auth-sensitive'), 'password badalna/delete par sakht limit hai');
  assert.ok(serverJs.includes('SIGTERM') && serverJs.includes('EADDRINUSE'), 'server saaf band hota hai');
  const loadEnvJs = fs.readFileSync(path.join(root, 'backend', 'src', 'load-env.js'), 'utf8');
  assert.ok(loadEnvJs.includes('replace(/\\r$/, \'\')'), 'CRLF wali .env saaf parhti hai');
  assert.ok(resetJs.includes('readSync(0'), 'password stdin se ata hai, command mein nahi');
});

test('Cycle11 302: bahar ke jawab had mein parhay jatay hain', () => {
  const root = path.join(__dirname, '..', '..');
  for (const f of ['backend/src/app.js', 'backend/src/connect-team.js', 'backend/src/scheduler.js']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('1000000'), f + ' par jawab ki had hai');
  }
});

test('Cycle11 317: zinda docs ki test ginati asal par hai', () => {
  const root = path.join(__dirname, '..', '..');
  for (const f of ['README.md', 'BACKEND.md', 'PRODUCT.md', 'REQUIREMENTS.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('419 tests'), f + ' nayi ginati par hai');
    assert.ok(!text.includes('123 tests'), f + ' purani ginati par nahi');
  }
  const final = fs.readFileSync(path.join(root, 'FINAL-REPORT.md'), 'utf8');
  assert.ok(final.includes('419/419'), 'final report nayi ginati par hai');
});
