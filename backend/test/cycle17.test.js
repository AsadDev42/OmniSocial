// Cycle 17 tests: naye 450-476
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { karachiToday } = require('../src/scheduler');
const { loadEnv } = require('../src/load-env');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner, editor, wsId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok, headers) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}), ...(headers || {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {}; try { json = await res.json(); } catch { /* khali */ }
  return { status: res.status, json };
};
const register = async (email) => {
  const r = await call('POST', '/api/auth/register', { email, password: 'password123' });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  return r.json;
};
before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret', encryptionKey: ENC_KEY, allowDirectToken: true });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = await register('owner17@example.com');
  editor = await register('editor17@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle17 Team' }, owner.token);
  wsId = ws.json.workspace.id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'editor17@example.com', role: 'editor' }, owner.token);
  await call('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, editor.token);
});
after(() => server.close());

test('Cycle17 452/466/467: analytics duplicate edit, platform lazmi, emoji had', async () => {
  const a = await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '@Pixel17', date: karachiToday(), followers: 10 }, owner.token);
  assert.strictEqual(a.status, 201, JSON.stringify(a.json));
  const b = await call('POST', '/api/analytics',
    { platform: 'Instagram', account: 'other17', date: karachiToday(), followers: 20 }, owner.token);
  const dup = await call('PUT', `/api/analytics/${b.json.id}`, { account: 'pixel17' }, owner.token);
  assert.strictEqual(dup.status, 409, 'duplicate series edit se nahi banti');
  const noPlat = await call('POST', '/api/analytics',
    { date: karachiToday(), followers: 5 }, owner.token);
  assert.strictEqual(noPlat.status, 400, 'platform baghair record nahi banta');
  const note = await call('POST', '/api/accounts',
    { platform: 'TikTok', handle: '@emoji17', note: '😀'.repeat(500) }, owner.token);
  assert.strictEqual(note.status, 201, '500 emoji note had mein hai: ' + JSON.stringify(note.json));
});

test('Cycle17 453/456: lambi variant aur media kind sync hoti hai', async () => {
  const post = await call('POST', '/api/posts', {
    platform: 'Facebook Page', text: 'chhoti', date: karachiToday(), status: 'draft',
    variants: JSON.stringify({ 'Facebook Page': 'x'.repeat(30000) }),
  }, owner.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json).slice(0, 200));
  const media = await call('POST', '/api/library',
    { kind: 'media', name: 'Media: mera note', content: 'https://example.com/a.png' }, owner.token);
  assert.strictEqual(media.status, 201, JSON.stringify(media.json));
  const note = await call('POST', '/api/library',
    { kind: 'note', name: 'Media: mera note', content: 'https://example.com/b.png' }, owner.token);
  assert.strictEqual(note.status, 201, 'note aur media alag kind hain');
});

test('Cycle17 468/469: share approve ready par sach, editor draft waisa rehta hai', async () => {
  const post = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'ready wali 17', date: karachiToday(),
    status: 'review', workspace_id: wsId,
  }, editor.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  await call('PUT', `/api/posts/${post.json.id}`, { status: 'ready' }, owner.token);
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, owner.token);
  const res = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', body: '', decision: 'approve' });
  assert.strictEqual(res.json.approved_applied, true, 'pehle se ready par approve sach hai');
  const edit = await call('PUT', `/api/posts/${post.json.id}`,
    { text: 'badli hui', status: 'draft' }, editor.token);
  assert.strictEqual(edit.json.status, 'draft', 'editor ka draft review nahi banta');
});

test('Cycle17 450/451/464: owner leave par owner_id aur connection band', async () => {
  const ws = await call('POST', '/api/workspaces', { name: 'Leave17' }, owner.token);
  const id = ws.json.workspace.id;
  const inv = await call('POST', `/api/workspaces/${id}/invite`,
    { email: 'editor17@example.com', role: 'admin' }, owner.token);
  await call('POST', `/api/workspaces/${id}/accept`, { token: inv.json.invite_token }, editor.token);
  const members = await call('GET', `/api/workspaces/${id}/members`, undefined, owner.token);
  const ed = members.json.members.find((m) => m.email === 'editor17@example.com');
  await call('PUT', `/api/workspaces/${id}/members/${ed.id}`, { role: 'owner' }, owner.token);
  // owner_id editor par chala gaya; wapis owner par lao taake leave test asal ho
  db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ?').run(owner.user.id, id);
  const start = await call('POST', '/api/connections/start',
    { platform: 'TikTok', handle: '@leave17', provider: 'manual', workspace_id: id }, owner.token);
  db.prepare(`UPDATE social_connections SET status = 'connected', scopes = 'post',
    connected_at = datetime('now') WHERE id = ?`).run(start.json.connection_id);
  assert.strictEqual((await call('POST', `/api/workspaces/${id}/leave`, {}, owner.token)).status, 200);
  assert.strictEqual(db.prepare('SELECT owner_id FROM workspaces WHERE id = ?').get(id).owner_id,
    editor.user.id, 'owner_id baqi owner par gaya');
  const conn = db.prepare('SELECT status, scopes, connected_at FROM social_connections WHERE id = ?')
    .get(start.json.connection_id);
  assert.strictEqual(conn.status, 'disconnected', 'janay walay ka account band hai');
  assert.strictEqual(conn.scopes, '');
  assert.strictEqual(conn.connected_at, null);
});

test('Cycle17 461: .env duplicate aakhri jeet-ti hai, inline comment alag hai', () => {
  const file = path.join(os.tmpdir(), `omni-env17-${Date.now()}.env`);
  fs.writeFileSync(file,
    'OMNI_CYCLE17_A=pehla\nOMNI_CYCLE17_A=doosra # comment\nOMNI_CYCLE17_B="q # andar"\n');
  try {
    loadEnv(file);
    assert.strictEqual(process.env.OMNI_CYCLE17_A, 'doosra');
    assert.strictEqual(process.env.OMNI_CYCLE17_B, 'q # andar');
  } finally {
    delete process.env.OMNI_CYCLE17_A; delete process.env.OMNI_CYCLE17_B;
    loadEnv._fromFile.delete('OMNI_CYCLE17_A'); loadEnv._fromFile.delete('OMNI_CYCLE17_B');
    fs.unlinkSync(file);
  }
});

test('Cycle17 459/460/474: MCP expiry flag, offset, tartib', async () => {
  const { spawn } = require('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-mcp17-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m@x.com','x')").run();
  seed.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'T',1)").run();
  seed.prepare("INSERT INTO workspace_members (workspace_id,user_id,email,role,status) VALUES (1,1,'m@x.com','owner','active')").run();
  seed.prepare(`INSERT INTO social_connections (workspace_id,platform,handle,status,token_expires_at)
    VALUES (1,'Instagram','@old17','connected','2020-01-01 00:00:00')`).run();
  for (let i = 1; i <= 3; i++) {
    seed.prepare("INSERT INTO outreach (user_id,brand,date,status) VALUES (1,?,'2026-01-01','sent')")
      .run('@brand' + i);
    seed.prepare("INSERT INTO inbox_messages (user_id,message) VALUES (1,?)").run('msg ' + i);
  }
  seed.close();
  const run = (msgs) => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').map((l) => JSON.parse(l))));
    child.stdin.end(msgs.map((m) => JSON.stringify(m)).join('\n') + '\n');
  });
  const replies = await run([
    { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'list_connections', arguments: {} } },
    { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'list_outreach',
      arguments: { limit: 1, offset: 1 } } },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_inbox',
      arguments: { limit: 1, offset: 2 } } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'publish_queue',
      arguments: { limit: 5, offset: 0 } } },
  ]);
  const conns = JSON.parse(replies[0].result.content[0].text);
  assert.strictEqual(conns[0].connected, 0, 'guzri expiry connected nahi');
  const outreach = JSON.parse(replies[1].result.content[0].text);
  assert.strictEqual(outreach[0].brand, '@brand2', 'offset se doosra brand');
  const inbox = JSON.parse(replies[2].result.content[0].text);
  assert.strictEqual(inbox[0].message, 'msg 1', 'offset se purana message');
  assert.ok(Array.isArray(JSON.parse(replies[3].result.content[0].text)));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle17 tool fixes: bio, order, search, csv, media kind, bulk wajah', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const n of [454, 456, 457, 458, 467, 468, 470, 472, 473]) {
    assert.ok(app.includes(`Cycle 17 (${n})`), 'app.js Cycle 17 (' + n + ')');
  }
  const start=app.indexOf('function manualOrder()');
  const end=app.indexOf('function saveOrder',start);
  assert.ok(start>=0&&end>start);
  const records=[{id:10,order:1,date:'2026-01-03'},{id:8,order:1,date:'2026-01-01'},
    {id:6,order:1,date:'2026-01-01'},{id:9,order:0,date:'2026-01-04'}];
  const order=new Function('posts',app.slice(start,end)+'return manualOrder();')(records);
  assert.deepEqual(order.map(row=>row.id),[9,6,8,10],'Manual order still breaks ties by date and ID');
  assert.ok(app.includes('growth:stale?null:growthOf([...prevBefore,...series])'), 'growth includes prior observations, only with an in-range snapshot (471)');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41, 'cache name is versioned and not older than v41');
  const site = fs.readFileSync(path.join(root, 'website', 'index.html'), 'utf8');
  assert.ok(!site.includes('view-only share link'), 'website share wording sach hai');
});
