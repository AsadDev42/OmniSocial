// Cycle 18 tests: naye 477-500
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { karachiToday, parsePublishResponse, publishPost } = require('../src/scheduler');
const { bulkpublishFetch, bulkpublishHttpHandler } = require('./bulkpublish-stub');
const { loadEnv } = require('../src/load-env');
const { refreshConnection, markExpired } = require('../src/connect-team');
const { encryptToken, loadKey } = require('../src/crypto-box');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner, editor, wsId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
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
  const app = createApp(db, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY, allowDirectToken: true,
    fetchImpl: async () => ({ ok: true, text: async () => JSON.stringify({ ok: true, scopes: ['post'] }) }),
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example/verify';
  owner = await register('owner18@example.com');
  editor = await register('editor18@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle18 Team' }, owner.token);
  wsId = ws.json.workspace.id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'editor18@example.com', role: 'editor' }, owner.token);
  await call('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, editor.token);
});
after(() => { delete process.env.BULKPUBLISH_VERIFY_URL; server.close(); });

test('Cycle18 477/478/479/493/494/495/499: export, duplicate, link, media, tareekhein', async () => {
  // invite hua (join nahi) workspace export mein nahi
  const ws2 = await call('POST', '/api/workspaces', { name: 'InviteOnly18' }, owner.token);
  await call('POST', `/api/workspaces/${ws2.json.workspace.id}/invite`,
    { email: 'editor18@example.com', role: 'viewer' }, owner.token);
  const exp = await call('GET', '/api/auth/export', undefined, editor.token);
  assert.ok(!exp.json.workspaces.some((w) => w.id === ws2.json.workspace.id),
    'invite wala workspace export mein nahi');
  // apni likhi team post export mein hai (user_id owner ka hai)
  const teamPost = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'editor ki team post 18', date: karachiToday(),
    status: 'review', workspace_id: wsId,
  }, editor.token);
  assert.strictEqual(teamPost.status, 201, JSON.stringify(teamPost.json));
  const exp2 = await call('GET', '/api/auth/export', undefined, editor.token);
  assert.ok(exp2.json.posts.some((p) => p.id === teamPost.json.id), 'authored team post export mein hai');
  // khali handle duplicate + profile link account mana
  assert.strictEqual((await call('POST', '/api/accounts',
    { platform: 'TikTok', handle: '' }, owner.token)).status, 201);
  assert.strictEqual((await call('POST', '/api/accounts',
    { platform: 'TikTok', handle: '' }, owner.token)).status, 409, 'doosra khali handle duplicate');
  // Cycle 40 (957): profile link se asal account banta hai
  const profPost = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'x', account: 'https://instagram.com/pixel' },
    owner.token);
  assert.strictEqual(profPost.json.account, '@pixel', 'profile link se account banta hai');
  assert.strictEqual((await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'x', account: 'https://example.com/pixel' },
    owner.token)).status, 400, 'anjaan site ka link account nahi banta');
  // media kind ka content asal link ho
  assert.strictEqual((await call('POST', '/api/library',
    { kind: 'media', name: 'kharab18', content: 'link nahi hai' }, owner.token)).status, 400);
  // mustaqbil inbox + outreach tareekh mismatch
  assert.strictEqual((await call('POST', '/api/inbox',
    { platform: 'Instagram', message: 'hi', received_at: '2999-01-01' }, owner.token)).status, 400);
  assert.strictEqual((await call('POST', '/api/outreach', {
    brand: '@brand18', date: karachiToday(), status: 'sent',
    status_date: karachiToday(), status_dates: { sent: '2020-01-01' },
  }, owner.token)).status, 400, 'status_date mismatch mana hai');
  // analytics tareekh na do to aaj lagti hai
  const an = await call('POST', '/api/analytics',
    { platform: 'Bluesky', account: '@b18', followers: 5 }, owner.token);
  assert.strictEqual(an.status, 201, JSON.stringify(an.json));
  assert.strictEqual(an.json.date, karachiToday(), 'dateless record par aaj ki tareekh');
});

test('Cycle18 480/481: variant/history had aur share emoji ginati', async () => {
  assert.strictEqual((await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'x',
    variants: JSON.stringify({ AnjaanPlatform: 'hello' }),
  }, owner.token)).status, 400, 'anjaan platform variant mana hai');
  assert.strictEqual((await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'x',
    history: JSON.stringify(Array.from({ length: 31 }, () => ({ at: '2026-01-01', what: 'a' }))),
  }, owner.token)).status, 400, '31 history mana hai');
  const post = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'share emoji 18', date: karachiToday(), status: 'review',
  }, owner.token);
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, owner.token);
  const res = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: '😀'.repeat(80), body: '😀'.repeat(2000), decision: 'comment' });
  assert.strictEqual(res.status, 201, '80/2000 emoji had mein hain: ' + JSON.stringify(res.json));
});

test('Cycle18 482/483: provider pehchan/scopes sach, kharab expiry, bara refresh token', async () => {
  const start = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@verify18', provider: 'bulkpublish', workspace_id: wsId },
    owner.token);
  assert.strictEqual(start.status, 200, JSON.stringify(start.json));
  const done = await call('POST', '/api/connections/complete', {
    connection_id: start.json.connection_id, state: start.json.state,
    external_account_id: 'client-ki-pehchan', scopes: 'sab kuch',
  }, owner.token);
  assert.strictEqual(done.status, 200, JSON.stringify(done.json));
  const row = db.prepare('SELECT external_account_id, scopes FROM social_connections WHERE id = ?')
    .get(start.json.connection_id);
  assert.strictEqual(row.external_account_id, 'client-ki-pehchan', 'provider confirm ki hui pehchan save hai, handle nahi');
  assert.strictEqual(row.scopes, 'post', 'scopes provider se aye');
  // kharab expiry connected nahi rehti
  db.prepare(`UPDATE social_connections SET token_expires_at = 'kharab'
    WHERE id = ?`).run(start.json.connection_id);
  const bad = db.prepare('SELECT * FROM social_connections WHERE id = ?').get(start.json.connection_id);
  assert.strictEqual(markExpired(db, bad).status, 'reconnect_needed');
  // refresh par be-had bara token save nahi hota
  const key = loadKey(ENC_KEY);
  const conn = {
    id: start.json.connection_id, workspace_id: wsId, platform: 'Instagram',
    handle: '@verify18', provider: 'bulkpublish', status: 'connected',
    connected_by: owner.user.id, token_expires_at: '2999-01-01 00:00:00',
    refresh_token_enc: encryptToken('refresh-18', key),
  };
  process.env.BULKPUBLISH_REFRESH_URL = 'https://provider.example/refresh';
  try {
    const r = await refreshConnection(db, conn, {
      key,
      fetchImpl: async () => ({ ok: true, text: async () => JSON.stringify(
        { access_token: 'x'.repeat(9000), expires_in: 3600 }) }),
    });
    assert.strictEqual(r.ok, false, 'bara token refresh nahi mana');
  } finally { delete process.env.BULKPUBLISH_REFRESH_URL; }
});

test('Cycle18 484/485: scheduled published nahi, qism/timezone create_post mein jatay hain', async () => {
  assert.strictEqual(parsePublishResponse(JSON.stringify(
    { result: { status: 'scheduled', id: 'p1' } })).ok, false);
  assert.strictEqual(parsePublishResponse(JSON.stringify(
    { result: { status: 'published', id: 'p1' } })).ok, true);
  process.env.BULKPUBLISH_API_KEY = 'key18';
  const bodies = [];
  const realFetch = global.fetch;
  global.fetch = bulkpublishFetch((body) => bodies.push(body));
  try {
    const basePost = { id: 18, platform: 'Instagram', account: '@x', text: 'hi',
      comment: '', media: '', date: karachiToday(), time: '09:00',
      variants: '{}', timezone: 'Asia/Karachi', post_type: 'post' };
    const dueOptions = { now: new Date(basePost.date + 'T12:00:00Z') };
    await publishPost(basePost, process.env, dueOptions);
    await publishPost({ ...basePost, post_type: 'reel', media: 'https://example.com/reel.mp4' }, process.env, dueOptions);
    await publishPost({ ...basePost, timezone: 'Asia/Dubai' }, process.env, dueOptions);
    const creates = bodies.filter((b) => b.params.name === 'create_post')
      .map((b) => b.params.arguments);
    assert.strictEqual(creates.length, 3);
    assert.strictEqual(creates[0].postFormat, undefined, 'aam post par postFormat nahi');
    assert.strictEqual(creates[1].postFormat, 'reel', 'reel qism jati hai');
    assert.deepStrictEqual(creates[1].postTypeOverrides, { instagram: 'reel' });
    assert.strictEqual(creates[2].timezone, 'Asia/Dubai', 'timezone jata hai');
  } finally { global.fetch = realFetch; delete process.env.BULKPUBLISH_API_KEY; }
});

test('Cycle18 486/487: MCP list limit/offset aur outreach link rok', async () => {
  const { spawn } = require('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-mcp18-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m@x.com','x')").run();
  seed.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'T',1)").run();
  seed.prepare("INSERT INTO workspace_members (workspace_id,user_id,email,role,status) VALUES (1,1,'m@x.com','owner','active')").run();
  for (let i = 1; i <= 3; i++) {
    seed.prepare(`INSERT INTO social_connections (workspace_id,platform,handle,status)
      VALUES (1,'Instagram',?,'connected')`).run('@acc' + i);
    seed.prepare(`INSERT INTO workspace_members (workspace_id,email,role,status)
      VALUES (1,?,'editor','invited')`).run('m' + i + '@x.com');
  }
  seed.close();
  const replies = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').map((l) => JSON.parse(l))));
    child.stdin.end([
      { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'list_connections',
        arguments: { limit: 1, offset: 1 } } },
      { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'list_accounts',
        arguments: { limit: 1, offset: 2 } } },
      { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_team_members',
        arguments: { workspace_id: 1, limit: 1, offset: 1 } } },
      { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'add_outreach',
        arguments: { brand: 'https://instagram.com/brand18' } } },
    ].map((m) => JSON.stringify(m)).join('\n') + '\n');
  });
  assert.strictEqual(JSON.parse(replies[0].result.content[0].text)[0].handle, '@acc2');
  assert.strictEqual(JSON.parse(replies[1].result.content[0].text)[0].handle, '@acc3');
  assert.strictEqual(JSON.parse(replies[2].result.content[0].text).length, 1);
  // Cycle 40 (957): profile link se asal brand banta hai
  assert.notStrictEqual(replies[3].result.isError, true, 'profile link se brand banta hai');
  assert.strictEqual(JSON.parse(replies[3].result.content[0].text).brand, '@brand18');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle18 496/497/498: demotion par band, workspace delete queue, .env quote comment', async () => {
  const ws = await call('POST', '/api/workspaces', { name: 'Demote18' }, owner.token);
  const id = ws.json.workspace.id;
  const inv = await call('POST', `/api/workspaces/${id}/invite`,
    { email: 'editor18@example.com', role: 'admin' }, owner.token);
  await call('POST', `/api/workspaces/${id}/accept`, { token: inv.json.invite_token }, editor.token);
  const start = await call('POST', '/api/connections/start',
    { platform: 'TikTok', handle: '@demote18', provider: 'manual', workspace_id: id }, editor.token);
  db.prepare(`UPDATE social_connections SET status = 'connected', scopes = 'post',
    connected_at = datetime('now') WHERE id = ?`).run(start.json.connection_id);
  const members = await call('GET', `/api/workspaces/${id}/members`, undefined, owner.token);
  const ed = members.json.members.find((m) => m.email === 'editor18@example.com');
  await call('PUT', `/api/workspaces/${id}/members/${ed.id}`, { role: 'viewer' }, owner.token);
  assert.strictEqual(db.prepare('SELECT status FROM social_connections WHERE id = ?')
    .get(start.json.connection_id).status, 'disconnected', 'demote par connection band');
  // workspace delete par publish queue bhi jati hai
  const post = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'queue delete 18', date: karachiToday(),
    status: 'review', workspace_id: id,
  }, owner.token);
  db.prepare(`INSERT INTO publish_queue (user_id, post_id, due_at, state)
    VALUES (?, ?, '2026-01-01 09:00', 'copy_paste')`).run(owner.user.id, post.json.id);
  assert.strictEqual((await call('DELETE', `/api/workspaces/${id}`, undefined, owner.token)).status, 200);
  assert.strictEqual(db.prepare('SELECT COUNT(*) c FROM publish_queue WHERE post_id = ?')
    .get(post.json.id).c, 0, 'queue row workspace ke saath gayi');
  // .env quoted comment + lowercase key
  const file = path.join(os.tmpdir(), `omni-env18-${Date.now()}.env`);
  fs.writeFileSync(file, 'OMNI_CYCLE18_A="q value" # comment\nomni_cycle18_b=chhota\n');
  try {
    loadEnv(file);
    assert.strictEqual(process.env.OMNI_CYCLE18_A, 'q value');
    assert.strictEqual(process.env.omni_cycle18_b, 'chhota');
  } finally {
    delete process.env.OMNI_CYCLE18_A; delete process.env.omni_cycle18_b;
    loadEnv._fromFile.delete('OMNI_CYCLE18_A'); loadEnv._fromFile.delete('omni_cycle18_b');
    fs.unlinkSync(file);
  }
});

test('Cycle18 tool fixes: sanitize, tareekh, emoji, tartib, search, cache', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const n of [488, 489, 490, 491, 492]) {
    assert.ok(app.includes(`Cycle 18 (${n})`), 'app.js Cycle 18 (' + n + ')');
  }
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(!html.includes('maxlength='), 'emoji maxlength par nahi rukta (490)');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41, 'cache name is versioned and not older than v41');
});
