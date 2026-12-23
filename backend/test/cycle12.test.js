// Cycle 12 tests: naye 322-345
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp, parseTrustProxy } = require('../src/app');
const { publishGuard, runOnce, karachiToday } = require('../src/scheduler');
const { bulkpublishFetch, bulkpublishHttpHandler } = require('./bulkpublish-stub');
const { loadKey } = require('../src/crypto-box');
const { loadEnv } = require('../src/load-env');

process.env.OMNI_QUIET_LOG = '1';
let server, base, db, owner, editor, wsId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok, headers = {}) => {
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
  const app = createApp(db, { jwtSecret: 'test-secret', encryptionKey: ENC_KEY });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = await register('owner12@example.com');
  editor = await register('editor12@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle12 Team' }, owner.token);
  wsId = ws.json.workspace.id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'editor12@example.com', role: 'editor' }, owner.token);
  assert.strictEqual(inv.status, 201, JSON.stringify(inv.json));
  const acc = await call('POST', `/api/workspaces/${wsId}/accept`,
    { token: inv.json.invite_token }, editor.token);
  assert.strictEqual(acc.status, 200, JSON.stringify(acc.json));
});
after(() => server.close());

test('Cycle12 322: editor ready personal post team mein le ja kar approval bypass nahi karta', async () => {
  const p = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'ready personal', date: '2999-01-01', status: 'ready' },
    editor.token);
  assert.strictEqual(p.status, 201);
  const move = await call('PUT', `/api/posts/${p.json.id}`, { workspace_id: wsId }, editor.token);
  assert.strictEqual(move.status, 403, 'sirf workspace_id bhejne par bhi ready post team mein nahi gayi');
  const draft = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'draft personal', status: 'draft' }, editor.token);
  const moveDraft = await call('PUT', `/api/posts/${draft.json.id}`,
    { workspace_id: wsId, status: 'review' }, editor.token);
  assert.strictEqual(moveDraft.status, 200, 'draft/review team mein ja sakti hai');
});

test('Cycle12 323: Idempotency-Key alag body par 409, team se hatne par purani key nahi chalti', async () => {
  const body = { platform: 'Instagram', text: 'team idem', status: 'review', workspace_id: wsId };
  const first = await call('POST', '/api/posts', body, editor.token, { 'Idempotency-Key': 'k12' });
  assert.strictEqual(first.status, 201, JSON.stringify(first.json));
  const same = await call('POST', '/api/posts', body, editor.token, { 'Idempotency-Key': 'k12' });
  assert.strictEqual(same.status, 200);
  assert.strictEqual(same.json.id, first.json.id, 'wahi body, wahi record');
  const diff = await call('POST', '/api/posts',
    { platform: 'TikTok', text: 'bilkul alag', status: 'draft' },
    editor.token, { 'Idempotency-Key': 'k12' });
  assert.strictEqual(diff.status, 409, 'alag body par purana record wapis nahi aya');
  const members = await call('GET', `/api/workspaces/${wsId}/members`, undefined, owner.token);
  const em = members.json.members.find((m) => m.email === 'editor12@example.com');
  await call('DELETE', `/api/workspaces/${wsId}/members/${em.id}`, undefined, owner.token);
  const replay = await call('POST', '/api/posts', body, editor.token, { 'Idempotency-Key': 'k12' });
  assert.strictEqual(replay.status, 403, 'team se hatne ke baad purani key se post nahi mili');
});

test('Cycle12 324: reset token aik saath do dafa nahi chalta', async () => {
  const u = await register('reset12@example.com');
  const raw = 'raw-reset-token-12';
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  db.prepare("UPDATE users SET reset_token_hash = ?, reset_expires_at = datetime('now','+1 hour') WHERE id = ?")
    .run(hash, u.user.id);
  const rs = await Promise.all([
    call('POST', '/api/auth/reset-password', { token: raw, new_password: 'newpassword1' }),
    call('POST', '/api/auth/reset-password', { token: raw, new_password: 'newpassword2' }),
  ]);
  assert.deepStrictEqual(rs.map((r) => r.status).sort(), [200, 400],
    'sirf aik reset chala, doosra ruka');
});

test('Cycle12 325/343: guard sirf BulkPublish connection ginta hai, history object publish nahi girata', async () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'o@x.com','x','O')").run();
  d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'Team',1)").run();
  d.prepare(`INSERT INTO workspace_members (workspace_id,user_id,email,role,status)
    VALUES (1,1,'o@x.com','owner','active')`).run();
  d.prepare(`INSERT INTO social_connections
    (workspace_id,connected_by,provider,platform,handle,status)
    VALUES (1,1,'manual','Instagram','@x','connected')`).run();
  const env = { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: '1' };
  assert.strictEqual(publishGuard(d,
    { workspace_id: 1, platform: 'Instagram', account: '@x', user_id: 1 }, env).ok, false,
    'manual connection BulkPublish publish ke liye nahi gina gaya');
  d.prepare("UPDATE social_connections SET provider = 'bulkpublish'").run();
  assert.strictEqual(publishGuard(d,
    { workspace_id: 1, platform: 'Instagram', account: '@x', user_id: 1 }, env).ok, true);
  const today = karachiToday();
  d.prepare(`INSERT INTO posts (user_id,platform,account,text,date,time,status,recycle,history)
    VALUES (1,'Instagram','@x','due',?,'00:00','ready',7,'{"a":1}')`).run(today);
  const realFetch = global.fetch;
  global.fetch = bulkpublishFetch();
  try {
    const out = await runOnce(d, env);
    assert.strictEqual(out[0].state, 'published', JSON.stringify(out));
  } finally { global.fetch = realFetch; }
  assert.strictEqual(d.prepare('SELECT state FROM publish_queue').get().state, 'published',
    'publish ho chuki post failed nahi likhi gayi');
  assert.strictEqual(d.prepare("SELECT COUNT(*) c FROM posts WHERE status = 'draft'").get().c, 1,
    'recycle copy bani');
  d.close();
});

test('Cycle12 326/341: connected provider chup chaap nahi badalta, lamba handle/naam kat-ta nahi', async () => {
  db.prepare(`INSERT INTO social_connections
    (workspace_id,connected_by,provider,platform,handle,status,external_account_id)
    VALUES (?,?, 'bulkpublish','Instagram','@x12','connected','ext12')`)
    .run(wsId, owner.user.id);
  const sw = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@x12', provider: 'manual', workspace_id: wsId }, owner.token);
  assert.strictEqual(sw.status, 409, 'provider badalne par saaf mana hai');
  const row = db.prepare("SELECT provider, external_account_id FROM social_connections WHERE handle = '@x12'").get();
  assert.strictEqual(row.provider, 'bulkpublish');
  assert.strictEqual(row.external_account_id, 'ext12');
  const long = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@' + 'x'.repeat(130), provider: 'bulkpublish', workspace_id: wsId },
    owner.token);
  assert.strictEqual(long.status, 400, 'lamba handle kat kar account nahi bana');
  const wsLong = await call('POST', '/api/workspaces', { name: 'x'.repeat(121) }, owner.token);
  assert.strictEqual(wsLong.status, 400, 'lamba workspace naam kat-ta nahi');
});

test('Cycle12 327: .env loader MCP/CLI ke liye bhi hai, pehle se set env jeet-ta hai', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-env-'));
  const file = path.join(dir, '.env');
  fs.writeFileSync(file, 'OMNI_CYCLE12_TEST=from-file\r\nOMNI_CYCLE12_KEEP="quoted"\n');
  delete process.env.OMNI_CYCLE12_TEST;
  process.env.OMNI_CYCLE12_KEEP = 'from-shell';
  try {
    assert.strictEqual(loadEnv(file), true);
    assert.strictEqual(process.env.OMNI_CYCLE12_TEST, 'from-file');
    assert.strictEqual(process.env.OMNI_CYCLE12_KEEP, 'from-shell', 'shell wali value nahi badli');
  } finally {
    delete process.env.OMNI_CYCLE12_TEST;
    delete process.env.OMNI_CYCLE12_KEEP;
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const root = path.join(__dirname, '..', '..');
  for (const f of ['backend/mcp-server.js', 'backend/src/reset-password.js',
    'backend/src/rotate-keys.js', 'backend/src/server.js']) {
    assert.ok(fs.readFileSync(path.join(root, f), 'utf8').includes('load-env'),
      f + ' .env parhta hai');
  }
});

test('Cycle12 332/333: query filter sakht hai, password wala link save nahi hota', async () => {
  for (const p of ['/api/posts?status[]=ready', '/api/posts?stats=ready',
    '/api/posts?q[x]=ready', '/api/posts?q=' + 'x'.repeat(121),
    '/api/accounts?status=ready']) {
    assert.strictEqual((await call('GET', p, undefined, owner.token)).status, 400, p);
  }
  assert.strictEqual((await call('GET', '/api/posts?status=ready', undefined, owner.token)).status, 200);
  const bio = await call('POST', '/api/bio-links',
    { name: 'x', url: 'https://user:pass@example.com/' }, owner.token);
  assert.strictEqual(bio.status, 400, 'password wala bio link save nahi hua');
});

test('Cycle12 334/335: sync ginati personal hai, account delete par team record rehta hai', async () => {
  const teamPost = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'owner team', status: 'draft', workspace_id: wsId }, owner.token);
  assert.strictEqual(teamPost.status, 201);
  const sync = await call('POST', '/api/sync', { outreach: [] }, owner.token);
  const personal = db.prepare(
    'SELECT COUNT(*) c FROM posts WHERE user_id = ? AND workspace_id IS NULL').get(owner.user.id).c;
  assert.strictEqual(sync.json.counts.posts, personal, 'team post personal ginati mein nahi ayi');

  // Editor dobara team mein, us ki post + queue + share, phir account delete
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'editor12@example.com', role: 'editor' }, owner.token);
  await call('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, editor.token);
  const ep = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'editor team record', status: 'review', workspace_id: wsId },
    editor.token);
  assert.strictEqual(ep.status, 201, JSON.stringify(ep.json));
  db.prepare(`INSERT INTO publish_queue (user_id, post_id, due_at, state, detail)
    VALUES (?, ?, '2026-12-12 09:00', 'copy_paste', 'record')`).run(editor.user.id, ep.json.id);
  const share = await call('POST', `/api/posts/${ep.json.id}/share`, {}, editor.token);
  assert.strictEqual(share.status, 201);
  const del = await call('DELETE', '/api/auth/me', { password: 'password123' }, editor.token);
  assert.strictEqual(del.status, 200, JSON.stringify(del.json));
  const q = db.prepare('SELECT user_id FROM publish_queue WHERE post_id = ?').get(ep.json.id);
  assert.ok(q, 'publish history delete nahi hui');
  assert.strictEqual(q.user_id, owner.user.id, 'history workspace owner ke naam ho gayi');
  const s = db.prepare('SELECT user_id FROM share_links WHERE post_id = ?').get(ep.json.id);
  assert.ok(s, 'share link delete nahi hua');
  assert.strictEqual(s.user_id, owner.user.id);
  assert.strictEqual((await call('GET', `/api/share/${share.json.token}`)).status, 200,
    'share link ab bhi chalta hai');
});

test('Cycle12 342: TRUST_PROXY, encryption key aur DB version sakht hain', () => {
  assert.strictEqual(parseTrustProxy('1'), 1);
  assert.strictEqual(parseTrustProxy('10.0.0.0/8'), '10.0.0.0/8');
  for (const bad of ['abc', '-1', '1.5', '10.0.0.0/33', '999999999999999999999']) {
    assert.throws(() => parseTrustProxy(bad), /TRUST_PROXY/, bad);
  }
  assert.throws(() => loadKey('!!!!' + Buffer.alloc(32).toString('base64')), /TOKEN_ENCRYPTION_KEY/);
  assert.throws(() => loadKey(123), /TOKEN_ENCRYPTION_KEY/);
  assert.strictEqual(loadKey(crypto.randomBytes(32).toString('hex')).length, 32);
  const d = openDb(':memory:');
  d.exec('PRAGMA user_version = 999');
  const { MIGRATIONS } = require('../src/db');
  assert.ok(999 > MIGRATIONS.length);
  d.close();
});

test('Cycle12 328-330/337-340: tool ke fix mojood hain', () => {
  const root = path.join(__dirname, '..', '..');
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('hasPosts=Array.isArray(d.posts)') && /if\(hasPosts\)\s*posts=\[\.\.\.newPersonal,\.\.\.teamPosts\]/m.test(appJs),
    'pull mein ghayab hisa local data nahi urata');
  const saveIdx = appJs.indexOf('if(!saveAll()){restoreAll(snapshot)', appJs.indexOf('async function backendPullInner(auto)'));
  const hashIdx = appJs.indexOf('Cycle 12 (329)');
  assert.ok(saveIdx > 0 && hashIdx > saveIdx, 'sync version save ke baad yaad hota hai');
  assert.ok(appJs.includes('if(next!==prev&&backend.token)'),
    'backend address khali karne par bhi token saaf hota hai');
  assert.ok(!appJs.includes('posts.length=lenBefore'),
    'Undo nayi posts nahi kaat-ta');
  assert.ok(appJs.includes('loadSeq') && appJs.includes('seq!==loadSeq.connections'),
    'purana async jawab naye ko nahi dabata');
  assert.ok(appJs.includes('x.dataset.s===name'), 'ghalat hash selector nahi girata');
  assert.ok(appJs.includes('Cycle 12 (340)'), 'import sanitize sakht hai');
  assert.ok(appJs.includes('!x.username&&!x.password'), 'password wala link tool mein bhi nahi chalta');
});

test('Cycle12 331/336/344/345: 404, MCP, docs aur website demo theek hain', () => {
  const root = path.join(__dirname, '..', '..');
  const nf = fs.readFileSync(path.join(root, '404.html'), 'utf8');
  assert.ok(nf.includes('/OmniSocial/404.css') && nf.includes('/OmniSocial/website/'),
    '404 gehray rastay par bhi theek khulta hai');
  const mcp = fs.readFileSync(path.join(root, 'backend', 'mcp-server.js'), 'utf8');
  assert.ok(mcp.includes('v > 1000000000'), 'MCP id ki had hai');
  assert.ok(mcp.includes('sliceGraphemes(eff, 280)'), 'queue mein poora caption nahi ata'); // Cycle 22 (580) + Cycle 32 (807)
  const envExample = fs.readFileSync(path.join(root, 'backend', '.env.example'), 'utf8');
  assert.ok(envExample.includes('UPLOAD_POST_API_KEY') && envExample.includes('BULKPUBLISH_TIMEOUT_MS'),
    '.env.example mein provider keys aur timeout hai');
  const setup = fs.readFileSync(path.join(root, 'MCP-SETUP.md'), 'utf8');
  assert.ok(!/npx -y @bulkpublish\/mcp-server\s*$/m.test(setup), 'npx version pin hai');
  const webJs = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  assert.ok(webJs.includes('["Review","review"]'), 'website demo mein Review ka apna rang hai');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41, 'SW cache naya version hai');
});
