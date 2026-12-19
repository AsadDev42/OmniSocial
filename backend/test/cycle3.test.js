// Cycle 3 tests: 49/50/51/52/69/70/71/72/75/76/79/153-backend/157/158/161
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { runOnce, publishGuard } = require('../src/scheduler');
const { bulkpublishFetch, bulkpublishHttpHandler } = require('./bulkpublish-stub');

process.env.OMNI_QUIET_LOG = '1';
let server, base, db, ownerToken, editorToken, workspaceId, ownerId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
let verifyOk = true;

before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY, allowDirectToken: true,
    fetchImpl: async (url) => String(url).includes('/verify')
      ? { ok: true, status: 200, json: async () => ({ ok: verifyOk, handle: '@pixel_2tech' }) }
      : { ok: true, status: 200, json: async () => ({ access_token: 'naya', expires_in: 3600 }) },
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const reg = await call('POST', '/api/auth/register', { email: 'owner3@test.pk', password: 'password123', name: 'Owner' });
  ownerToken = reg.json.token; ownerId = reg.json.user.id;
  const ws = await call('GET', '/api/workspaces', undefined, ownerToken);
  workspaceId = ws.json.workspaces[0].id;
  const ed = await call('POST', '/api/auth/register', { email: 'editor3@test.pk', password: 'password123' });
  editorToken = ed.json.token;
  const inv = await call('POST', `/api/workspaces/${workspaceId}/invite`, { email: 'editor3@test.pk', role: 'editor' }, ownerToken);
  assert.ok(inv.json.invite_expires_at, 'invite expiry milni chahiye (75)');
  await call('POST', `/api/workspaces/${workspaceId}/accept`, { token: inv.json.invite_token }, editorToken);
});
after(() => { server.close(); delete process.env.BULKPUBLISH_VERIFY_URL; });

const call = async (method, p, body, token) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, json: await res.json().catch(() => ({})) };
};

test('Cycle3 79: health mein db + scheduler haal, request id header', async () => {
  const r = await call('GET', '/health');
  assert.strictEqual(r.json.ok, true);
  assert.strictEqual(r.json.db, true);
  assert.ok('scheduler' in r.json && 'last_run_at' in r.json.scheduler);
  assert.ok(r.headers.get('x-request-id'));
});

test('Cycle3 49/50: post account + workspace approval, account sync mein rehta hai', async () => {
  const p = await call('POST', '/api/posts', {
    platform: 'Instagram', account: '@candybra.store', text: 'Candy wali post',
    status: 'review', date: '2026-12-20', workspace_id: workspaceId,
  }, editorToken);
  assert.strictEqual(p.status, 201);
  assert.strictEqual(p.json.account, '@candybra.store');
  assert.strictEqual(p.json.workspace_id, workspaceId);
  const sync = await call('GET', '/api/sync', undefined, ownerToken);
  assert.ok(!sync.json.posts.some((x) => x.id === p.json.id), 'workspace post personal sync mein nahi');
});

test('Cycle3 51/52/76/161: OAuth verify baghair connected nahi, har account alag, provider band list', async () => {
  delete process.env.BULKPUBLISH_VERIFY_URL;
  const start = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@pixel_2tech', workspace_id: workspaceId }, ownerToken);
  const unverified = await call('POST', '/api/connections/complete',
    { connection_id: start.json.connection_id, state: start.json.state, external_account_id: 'ig-1' }, ownerToken);
  assert.strictEqual(unverified.status, 409);
  let list = await call('GET', `/api/connections?workspace_id=${workspaceId}`, undefined, ownerToken);
  assert.strictEqual(list.json.connections.find((c) => c.handle === '@pixel_2tech').status, 'pending');

  process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example/verify';
  verifyOk = false;
  const start2 = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@pixel_2tech', workspace_id: workspaceId }, ownerToken);
  assert.strictEqual((await call('POST', '/api/connections/complete',
    { connection_id: start2.json.connection_id, state: start2.json.state, external_account_id: 'ig-1' }, ownerToken)).status, 409);

  verifyOk = true;
  const start3 = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@pixel_2tech', workspace_id: workspaceId }, ownerToken);
  const done = await call('POST', '/api/connections/complete',
    { connection_id: start3.json.connection_id, state: start3.json.state, external_account_id: 'ig-1' }, ownerToken);
  assert.strictEqual(done.json.connection.status, 'connected');

  // Doosra Instagram account alag row (52), pehla disconnect nahi hota
  const start4 = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@asadf_creations', workspace_id: workspaceId }, ownerToken);
  await call('POST', '/api/connections/complete',
    { connection_id: start4.json.connection_id, state: start4.json.state, access_token: 'tok-2' }, ownerToken);
  list = await call('GET', `/api/connections?workspace_id=${workspaceId}`, undefined, ownerToken);
  const igs = list.json.connections.filter((c) => c.platform === 'Instagram');
  assert.strictEqual(igs.length, 2);
  assert.ok(igs.every((c) => c.status === 'connected'));

  // 161: connected ko dobara start karne se status pending nahi hota
  await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@pixel_2tech', workspace_id: workspaceId }, ownerToken);
  list = await call('GET', `/api/connections?workspace_id=${workspaceId}`, undefined, ownerToken);
  const px = list.json.connections.find((c) => c.handle === '@pixel_2tech');
  assert.strictEqual(px.status, 'connected');
  assert.strictEqual(px.pending_reconnect, true);

  // 76: ajnabi provider reject, handle lazmi
  assert.strictEqual((await call('POST', '/api/connections/start',
    { platform: 'TikTok', handle: '@x', provider: 'jo-marzi', workspace_id: workspaceId }, ownerToken)).status, 400);
  assert.strictEqual((await call('POST', '/api/connections/start',
    { platform: 'TikTok', handle: '', workspace_id: workspaceId }, ownerToken)).status, 400);
});

test('Cycle3 69/70: scheduler guard fail-closed, account check, payload asal BulkPublish contract par', async () => {
  const post = { user_id: ownerId, platform: 'Instagram', account: '@icon.1q', workspace_id: null };
  assert.strictEqual(publishGuard(db, post, { BULKPUBLISH_API_KEY: 'k' }).ok, false, 'owner set na ho to band');
  const noConn = publishGuard(db, post, { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: String(ownerId) });
  assert.strictEqual(noConn.ok, false, 'chuna account connected na ho to band');
  assert.match(noConn.detail, /@icon\.1q/);
  const okGuard = publishGuard(db, { ...post, account: '@pixel_2tech' },
    { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: String(ownerId) });
  assert.strictEqual(okGuard.ok, true);

  const info = db.prepare(
    `INSERT INTO posts (user_id, platform, account, text, comment, date, time, status)
     VALUES (?, 'Instagram', '@pixel_2tech', 'Due post', '#tags', ?, '00:00', 'ready')`)
    .run(ownerId, new Date(Date.now() - 86400000).toISOString().slice(0, 10)); // kal ki due, stale nahi (54)
  const realFetch = global.fetch;
  const sentBodies = [];
  global.fetch = bulkpublishFetch((body) => sentBodies.push(body));
  try {
    const results = await runOnce(db, { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: String(ownerId) });
    assert.ok(results.some((r) => r.postId === Number(info.lastInsertRowid) && r.state === 'published'));
    // Asal contract: list_channels -> create_post draft -> publish_post
    assert.deepStrictEqual(sentBodies.map((b) => b.params.name),
      ['list_channels', 'create_post', 'publish_post']);
    const args = sentBodies[1].params.arguments;
    assert.strictEqual(args.content, 'Due post');
    assert.deepStrictEqual(args.channels, [{ channelId: 100, platform: 'instagram' }]);
    assert.strictEqual(args.status, 'draft');
    assert.deepStrictEqual(args.platformSpecific, { _firstComment: '#tags' });
    for (const old of ['account', 'first_comment', 'idempotency_key',
      'scheduled_at', 'publish_immediately', 'post_type', 'external_account_id']) {
      assert.strictEqual(args[old], undefined, `purana field ${old} nahi jata`);
    }
  } finally { global.fetch = realFetch; }
});

test('Cycle3 75: expire invite accept nahi hota', async () => {
  const reg = await call('POST', '/api/auth/register', { email: 'late3@test.pk', password: 'password123' });
  const inv = await call('POST', `/api/workspaces/${workspaceId}/invite`, { email: 'late3@test.pk', role: 'viewer' }, ownerToken);
  db.prepare("UPDATE workspace_members SET invite_expires_at = datetime('now', '-1 day') WHERE workspace_id = ? AND email = 'late3@test.pk'")
    .run(workspaceId);
  const r = await call('POST', `/api/workspaces/${workspaceId}/accept`, { token: inv.json.invite_token }, reg.json.token);
  assert.strictEqual(r.status, 400);
  assert.match(r.json.error, /expire/);
});

test('Cycle3 157/158: analytics duplicate update, outreach duplicate 409', async () => {
  await call('POST', '/api/analytics', { platform: 'Instagram', date: '2026-12-01', followers: 100 }, ownerToken);
  const again = await call('POST', '/api/analytics', { platform: 'Instagram', date: '2026-12-01', followers: 150 }, ownerToken);
  assert.strictEqual(again.json.followers, 150);
  const rows = db.prepare("SELECT * FROM stats WHERE user_id = ? AND platform = 'Instagram' AND date = '2026-12-01'").all(ownerId);
  assert.strictEqual(rows.length, 1);

  assert.strictEqual((await call('POST', '/api/outreach', { brand: '@brandx', status: 'sent' }, ownerToken)).status, 201);
  assert.strictEqual((await call('POST', '/api/outreach', { brand: '@BrandX', status: 'sent' }, ownerToken)).status, 409);
});

test('Cycle3 71/72: MCP tools (workspaces/connections/members), accounts connections se, ghalat user par error', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-mcp3-'));
  const dbPath = path.join(dir, 'test.db');
  // Seed: owner + workspace + connection + editor member
  const seed = openDb(dbPath);
  const { hashPassword } = require('../src/auth');
  seed.prepare("INSERT INTO users (id, email, password_hash, name) VALUES (1, 'o@test.pk', ?, 'Owner')").run(hashPassword('password123'));
  seed.prepare("INSERT INTO users (id, email, password_hash, name) VALUES (2, 'e@test.pk', ?, 'Editor')").run(hashPassword('password123'));
  seed.prepare("INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'Team', 1)").run();
  seed.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (1, 1, 'o@test.pk', 'owner', 'active')").run();
  seed.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (1, 2, 'e@test.pk', 'editor', 'active')").run();
  seed.prepare(`INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status)
                VALUES (1, 1, 'bulkpublish', 'Instagram', '@pixel_2tech', 'connected')`).run();
  seed.close();

  const runMcp = (env, lines) => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(__dirname, '..', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: dbPath, ...env }, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = ''; let err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    const deadline = setTimeout(() => {
      child.kill();
      reject(new Error('MCP fixture did not finish within 12 seconds.'));
    }, 12000);
    child.on('error', error => { clearTimeout(deadline); reject(error); });
    child.on('close', code => { clearTimeout(deadline); resolve({ code, out, err }); });
    child.stdin.on('error', error => { if (error.code !== 'EPIPE') reject(error); });
    child.stdin.end(lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
  });

  const bad = await runMcp({ OMNI_USER_ID: '99' }, [{ jsonrpc: '2.0', id: 1, method: 'tools/list' }]);
  assert.strictEqual(bad.code, 1);
  assert.match(bad.err, /OMNI_USER_ID=99/);

  const callTool = (id, name, args) => ({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
  const r = await runMcp({ OMNI_USER_ID: '2' }, [
    { jsonrpc: '2.0', id: 1, method: 'tools/list' },
    callTool(2, 'list_workspaces', {}),
    callTool(3, 'list_connections', {}),
    callTool(4, 'list_team_members', { workspace_id: 1 }),
    callTool(5, 'list_accounts', {}),
    callTool(6, 'create_post', { platform: 'Instagram', account: '@pixel_2tech', text: 'Editor review', status: 'review', date: '2026-12-20', workspace_id: 1 }),
    callTool(7, 'create_post', { platform: 'Instagram', text: 'Editor ready try', status: 'ready', date: '2026-12-20', workspace_id: 1 }),
    callTool(8, 'add_outreach', { brand: '@dupbrand' }),
    callTool(9, 'add_outreach', { brand: '@DupBrand' }),
  ]);
  assert.equal(r.code, 0, r.err || 'The fixture MCP process exited before replying.');
  const msgs = r.out.trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(msgs.map(message => message.id), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const toolNames = msgs[0].result.tools.map((t) => t.name);
  for (const n of ['list_workspaces', 'list_connections', 'list_team_members']) assert.ok(toolNames.includes(n), n);
  const text = (i) => msgs[i].result.content[0].text;
  assert.match(text(1), /"role": "editor"/);
  assert.match(text(2), /@pixel_2tech/);
  assert.ok(!text(2).includes('token_enc'));
  assert.match(text(3), /e@test\.pk/);
  assert.match(text(4), /"source": "connection"/);
  assert.match(text(5), /@pixel_2tech/);
  assert.strictEqual(msgs[6].result.isError, true, 'editor ready MCP se bhi nahi');
  assert.strictEqual(msgs[8].result.isError, true, 'duplicate outreach MCP par bhi rukta hai');
});
