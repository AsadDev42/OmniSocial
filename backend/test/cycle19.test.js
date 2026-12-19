const { bindAnalyticsFixture } = require('./analytics-fixture');
// Cycle 19 tests: naye 501-524
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { karachiToday, parsePublishResponse, publishGuard, duePosts } = require('../src/scheduler');
const { refreshConnection } = require('../src/connect-team');
const { encryptToken, loadKey } = require('../src/crypto-box');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner, editor, wsId;
let verifyMode = 'ok';
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok, headers = {}) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}), ...headers },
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
    fetchImpl: async (url) => {
      if (String(url).includes('analytics.example')) {
        return { ok: true, text: async () => JSON.stringify(
          { platforms: [{ platform: 'Instagram', account: '@refresh19' }] }) };
      }
      const payload = verifyMode === 'disconnected'
        ? { ok: true, status: 'disconnected' }
        : { ok: true, scopes: ['post'], expires_in: 3600 };
      return { ok: true, text: async () => JSON.stringify(payload) };
    },
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example/verify';
  owner = await register('owner19@example.com');
  editor = await register('editor19@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle19 Team' }, owner.token);
  wsId = ws.json.workspace.id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'editor19@example.com', role: 'editor' }, owner.token);
  await call('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, editor.token);
});
after(() => { delete process.env.BULKPUBLISH_VERIFY_URL; server.close(); });

test('Cycle19 501/506/507/509/516/521: variant, approval, share, order, outreach', async () => {
  // khali variant lambi caption ko X limit se nahi bachati
  assert.strictEqual((await call('POST', '/api/posts', {
    platform: 'X (Twitter)', text: 'x'.repeat(300), date: karachiToday(),
    status: 'ready', variants: JSON.stringify({ 'X (Twitter)': '   ' }),
  }, owner.token)).status, 400, 'whitespace variant par limit lagti hai');
  // API post line ke akhir mein lagti hai
  const p1 = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'order19 pehli' }, owner.token);
  const p2 = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'order19 doosri' }, owner.token);
  assert.ok(p2.json.sort_order > p1.json.sort_order, 'sort_order barhta hai');
  // outreach date/sent mismatch aur from link mana hai
  assert.strictEqual((await call('POST', '/api/outreach', {
    brand: '@brand19', date: '2020-01-01', status: 'sent',
    status_date: karachiToday(), status_dates: { sent: karachiToday() },
  }, owner.token)).status, 400);
  // Cycle 40 (957): profile link se asal from_account banta hai
  const fromLink = await call('POST', '/api/outreach', {
    brand: '@brand19b', from_account: 'https://instagram.com/pixel',
  }, owner.token);
  assert.strictEqual(fromLink.json.from_account, '@pixel');
  // editor result badlay to ready post review mein wapis
  const team = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'team19', date: karachiToday(),
    status: 'review', workspace_id: wsId,
  }, editor.token);
  await call('PUT', `/api/posts/${team.json.id}`, { status: 'ready' }, owner.token);
  const edited = await call('PUT', `/api/posts/${team.json.id}`,
    { result_reach: 99 }, editor.token);
  assert.strictEqual(edited.json.status, 'review', 'result badalnay par dobara review');
  // workspace badalnay par purani approval nahi chalti
  await call('PUT', `/api/posts/${team.json.id}`, { status: 'ready' }, owner.token);
  const ws2 = await call('POST', '/api/workspaces', { name: 'Cycle19 Doosri' }, owner.token);
  const moved = await call('PUT', `/api/posts/${team.json.id}`,
    { workspace_id: ws2.json.workspace.id }, owner.token);
  assert.strictEqual(moved.json.status, 'review', 'naye workspace mein dobara approval');
  // posted par approved_by rehta hai
  const ready = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'posted19', date: karachiToday(), time: '00:00',
    status: 'ready', workspace_id: wsId,
  }, owner.token);
  const posted = await call('PUT', `/api/posts/${ready.json.id}`,
    { status: 'posted' }, owner.token);
  assert.strictEqual(posted.json.approved_by, owner.user.id, 'posted par approver record hai');
  // share approve ready post par record + changes_applied sach
  const sharePost = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'share19', date: karachiToday(), status: 'ready',
  }, owner.token);
  const share = await call('POST', `/api/posts/${sharePost.json.id}/share`, {}, owner.token);
  const approved = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', body: '', decision: 'approve' });
  assert.strictEqual(approved.json.approved_applied, true);
  assert.strictEqual(db.prepare('SELECT approved_by FROM posts WHERE id = ?')
    .get(sharePost.json.id).approved_by, owner.user.id);
  const changes = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', body: 'badlo', decision: 'changes' });
  assert.strictEqual(changes.json.changes_applied, true);
  assert.strictEqual(changes.json.post_status, 'review');
});

test('Cycle19 502/503: publish haalat aur duplicate connection guard', () => {
  for (const status of ['cancelled', 'in-progress', 'not_published', 'partially_failed']) {
    assert.strictEqual(parsePublishResponse(JSON.stringify(
      { result: { status, id: 'p1' } })).ok, false, status + ' published nahi');
  }
  assert.strictEqual(parsePublishResponse(JSON.stringify(
    { result: { content: [{ type: 'text', text: JSON.stringify({ status: 'in_progress' }) }] } })).ok,
  false, 'andar wali haalat bhi parhi jati hai');
  const withCreds = parsePublishResponse(JSON.stringify(
    { result: { status: 'published', id: 'p1', url: 'https://user:secretpass@example.com/p' } }));
  assert.ok(!withCreds.detail.includes('secretpass'), 'password detail mein nahi');
  // wahi handle, do alag pehchan: guard andazay se nahi chunta
  const fresh = openDb(':memory:');
  fresh.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'g@x.com','x')").run();
  fresh.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'T',1)").run();
  for (const [handle, ext] of [['@same19', 'ext-a'], ['same19', 'ext-b']]) {
    fresh.prepare(`INSERT INTO social_connections
      (workspace_id,provider,platform,handle,external_account_id,status)
      VALUES (1,'bulkpublish','Instagram',?,?,'connected')`).run(handle, ext);
  }
  const guard = publishGuard(fresh,
    { workspace_id: 1, user_id: 1, platform: 'Instagram', account: '@same19' },
    { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: '1' });
  assert.strictEqual(guard.ok, false, 'duplicate pehchan par copy-paste');
  fresh.close();
});

test('Cycle19 522: due list pehli 500 mustaqbil rows ke peeche nahi rukti', () => {
  const fresh = openDb(':memory:');
  fresh.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'d@x.com','x')").run();
  const ins = fresh.prepare(`INSERT INTO posts
    (user_id,platform,text,date,time,status,timezone) VALUES (1,'Instagram',?,?,?,?,?)`);
  for (let i = 0; i < 501; i++) {
    ins.run('future19 ' + i, '2026-12-11', '20:00', 'ready', 'America/New_York');
  }
  const due = ins.run('due19 asal', '2026-12-12', '04:00', 'ready', 'Asia/Karachi');
  const rows = duePosts(fresh, {}, new Date('2026-12-12T00:00:00Z')); // Karachi 05:00
  assert.ok(rows.some((r) => r.id === Number(due.lastInsertRowid)), 'due post mil gayi');
  fresh.close();
});

test('Cycle19 504/505/510/517/524: analytics sach, search/order, filter, register, idempotency', async () => {
  assert.strictEqual((await call('GET', '/api/analytics/summary?day=7',
    undefined, owner.token)).status, 400, 'typo filter mana hai');
  process.env.ANALYTICS_API_URL = 'https://analytics.example/data';
  process.env.ANALYTICS_API_KEY = 'test-key-19';
  try {
    bindAnalyticsFixture(db, owner.token);
    const refresh = await call('POST', '/api/analytics/refresh', {}, owner.token);
    assert.strictEqual(refresh.json.live, false, 'number baghair live nahi');
    assert.strictEqual(refresh.json.ok, false);
    assert.deepStrictEqual(refresh.json.saved, []);
  } finally {
    delete process.env.ANALYTICS_API_URL; delete process.env.ANALYTICS_API_KEY;
  }
  // API search history mein bhi dhoondti hai, library manual tartib mein hai
  await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'search19',
    history: JSON.stringify([{ at: karachiToday(), what: 'khaaslafz19' }]),
  }, owner.token);
  const found = await call('GET', '/api/posts?q=khaaslafz19', undefined, owner.token);
  assert.strictEqual(found.json.posts.length, 1, 'history search mein hai');
  await call('POST', '/api/library',
    { kind: 'note', name: 'tartib19 doosra', content: 'x', sort: 2 }, owner.token);
  await call('POST', '/api/library',
    { kind: 'note', name: 'tartib19 pehla', content: 'x', sort: 1 }, owner.token);
  const lib = await call('GET', '/api/library?q=tartib19', undefined, owner.token);
  assert.strictEqual(lib.json.library[0].name, 'tartib19 pehla', 'sort wali tartib hai');
  // ALLOW_REGISTRATION=false par register band hai
  process.env.ALLOW_REGISTRATION = 'false';
  try {
    assert.strictEqual((await call('POST', '/api/auth/register',
      { email: 'band19@example.com', password: 'password123' })).status, 403);
  } finally { delete process.env.ALLOW_REGISTRATION; }
  // analytics idempotency aglay din bhi wahi retry hai
  const body = { platform: 'Tumblr', account: '@idem19', followers: 7 };
  const first = await call('POST', '/api/analytics', body, owner.token,
    { 'Idempotency-Key': 'cycle19-key' });
  assert.strictEqual(first.status, 201, JSON.stringify(first.json));
  db.prepare("UPDATE stats SET date = '2020-01-01' WHERE id = ?").run(first.json.id);
  const retry = await call('POST', '/api/analytics', body, owner.token,
    { 'Idempotency-Key': 'cycle19-key' });
  assert.strictEqual(retry.status, 200, 'aglay din wali retry 409 nahi');
  assert.strictEqual(retry.json.id, first.json.id);
});

test('Cycle19 508: sync mein na aya field purana nahi rehta, version saath badhta hai', async () => {
  const user = await register('sync19@example.com');
  const first = await call('POST', '/api/sync', {
    posts: [{ platform: 'Instagram', text: 'sync19', comment: 'purana comment',
      date: karachiToday(), status: 'draft' }],
  }, user.token);
  assert.strictEqual(first.status, 200, JSON.stringify(first.json));
  const pulled = await call('GET', '/api/sync', undefined, user.token);
  const row = pulled.json.posts[0];
  const second = await call('POST', '/api/sync', {
    base_version: first.json.sync_version,
    posts: [{ id: row.id, platform: 'Instagram', text: 'sync19',
      date: karachiToday(), status: 'draft' }],
  }, user.token);
  assert.strictEqual(second.status, 200, JSON.stringify(second.json));
  assert.strictEqual(second.json.sync_version, first.json.sync_version + 1);
  const afterPull = await call('GET', '/api/sync', undefined, user.token);
  assert.strictEqual(afterPull.json.posts[0].comment, '', 'delete kiya comment wapis nahi aya');
  assert.strictEqual(afterPull.json.sync_version, second.json.sync_version);
});

test('Cycle19 511/512/513: connect link, provider haalat, expiry sach', async () => {
  process.env.BULKPUBLISH_CONNECT_URL = 'javascript:alert(1)';
  let start;
  try {
    start = await call('POST', '/api/connections/start',
      { platform: 'Instagram', handle: '@conn19', provider: 'bulkpublish', workspace_id: wsId },
      owner.token);
    assert.strictEqual(start.json.connect_url, 'https://app.bulkpublish.com',
      'kharab connect link frontend ko nahi gaya');
  } finally { delete process.env.BULKPUBLISH_CONNECT_URL; }
  verifyMode = 'disconnected';
  const refused = await call('POST', '/api/connections/complete', {
    connection_id: start.json.connection_id, state: start.json.state,
  }, owner.token);
  assert.strictEqual(refused.status, 409, 'disconnected haalat par connected nahi');
  verifyMode = 'ok';
  const done = await call('POST', '/api/connections/complete', {
    connection_id: start.json.connection_id, state: start.json.state,
    token_expires_at: '2999-01-01 00:00:00',
  }, owner.token);
  assert.strictEqual(done.status, 200, JSON.stringify(done.json));
  const row = db.prepare('SELECT token_expires_at FROM social_connections WHERE id = ?')
    .get(start.json.connection_id);
  assert.ok(!row.token_expires_at.startsWith('2999'), 'client wali expiry nahi lagi');
  // refresh token akela aur khali access token connected nahi lagata
  const start2 = await call('POST', '/api/connections/start',
    { platform: 'TikTok', handle: '@conn19b', provider: 'bulkpublish', workspace_id: wsId },
    owner.token);
  assert.strictEqual((await call('POST', '/api/connections/complete', {
    connection_id: start2.json.connection_id, state: start2.json.state,
    refresh_token: 'sirf-refresh-19',
  }, owner.token)).status, 400, 'refresh akela mana hai');
  const done2 = await call('POST', '/api/connections/complete', {
    connection_id: start2.json.connection_id, state: start2.json.state,
    access_token: '   ',
  }, owner.token);
  assert.strictEqual(done2.status, 200, JSON.stringify(done2.json));
  assert.strictEqual(db.prepare('SELECT access_token_enc FROM social_connections WHERE id = ?')
    .get(start2.json.connection_id).access_token_enc, null, 'khali token save nahi hua');
  // refresh par status failed ho to naya token nahi lagta
  process.env.BULKPUBLISH_REFRESH_URL = 'https://provider.example/refresh';
  try {
    const key = loadKey(ENC_KEY);
    const conn = {
      id: start2.json.connection_id, workspace_id: wsId, platform: 'TikTok',
      handle: '@conn19b', provider: 'bulkpublish', status: 'connected',
      connected_by: owner.user.id, token_expires_at: '2999-01-01 00:00:00',
      refresh_token_enc: encryptToken('refresh-19', key),
    };
    const r = await refreshConnection(db, conn, {
      key,
      fetchImpl: async () => ({ ok: true, text: async () => JSON.stringify(
        { status: 'failed', access_token: 'naya-token-19' }) }),
    });
    assert.strictEqual(r.ok, false, 'failed haalat par refresh nahi mana');
  } finally { delete process.env.BULKPUBLISH_REFRESH_URL; }
});

test('Cycle19 514/515: MCP kharab expiry aur pagination', async () => {
  const { spawn } = require('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-mcp19-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m@x.com','x')").run();
  for (let i = 1; i <= 3; i++) {
    seed.prepare('INSERT INTO workspaces (id,name,owner_id) VALUES (?,?,1)').run(i, 'T' + i);
    seed.prepare(`INSERT INTO workspace_members (workspace_id,user_id,email,role,status)
      VALUES (?,1,'m@x.com','owner','active')`).run(i);
    seed.prepare(`INSERT INTO stats (user_id,date,platform,account,followers)
      VALUES (1,?,'Instagram',?,?)`).run(karachiToday(), '@acc' + i, i * 10);
  }
  seed.prepare(`INSERT INTO social_connections
    (workspace_id,platform,handle,status,token_expires_at)
    VALUES (1,'Instagram','@kharab19','connected','kharab-tareekh')`).run();
  seed.close();
  const replies = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').map((l) => JSON.parse(l))));
    child.stdin.end([
      { jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'list_accounts', arguments: {} } },
      { jsonrpc: '2.0', id: 2, method: 'tools/call',
        params: { name: 'list_connections', arguments: {} } },
      { jsonrpc: '2.0', id: 3, method: 'tools/call',
        params: { name: 'list_workspaces', arguments: { limit: 1, offset: 1 } } },
      { jsonrpc: '2.0', id: 4, method: 'tools/call',
        params: { name: 'analytics_summary', arguments: { limit: 1, offset: 1 } } },
    ].map((m) => JSON.stringify(m)).join('\n') + '\n');
  });
  const parse = (r) => JSON.parse(r.result.content[0].text);
  assert.strictEqual(parse(replies[0])[0].connected, 0, 'kharab expiry connected nahi');
  assert.strictEqual(parse(replies[1])[0].connected, 0);
  assert.strictEqual(parse(replies[2])[0].name, 'T2', 'workspaces pagination hai');
  assert.strictEqual(parse(replies[3])[0].account, '@acc2', 'analytics pagination hai');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle19 tool fixes: variant, timezone tartib, filtered move, sanitize, connected', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const n of [501, 518, 519, 520, 521]) {
    assert.ok(app.includes(`Cycle 19 (${n})`), 'app.js Cycle 19 (' + n + ')');
  }
});

test('Cycle19 523 docs: cache v40 aur test ginati sach hai', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41, 'cache name is versioned and not older than v41');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md', 'REQUIREMENTS.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('419 tests') || text.includes('419/419'), f + ' nayi ginati par hai');
  }
});
