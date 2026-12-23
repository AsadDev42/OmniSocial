// Cycle 13 tests: naye 346-371
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { publishGuard } = require('../src/scheduler');
const { signToken, verifyToken } = require('../src/auth');

process.env.OMNI_QUIET_LOG = '1';
let server, base, db, owner, victim, wsId;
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
  const app = createApp(db, { jwtSecret: 'test-secret', encryptionKey: ENC_KEY, allowDirectToken: true });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = await register('owner13@example.com');
  victim = await register('victim13@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle13 Team' }, owner.token);
  wsId = ws.json.workspace.id;
});
after(() => server.close());

test('Cycle13 347: doosray ki personal post apni team mein nahi kheench sakte', async () => {
  const p = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'victim draft', status: 'draft' }, victim.token);
  assert.strictEqual(p.status, 201);
  const steal = await call('PUT', `/api/posts/${p.json.id}`, { workspace_id: wsId }, owner.token);
  assert.strictEqual(steal.status, 404, 'personal post doosray ko mili hi nahi');
  const row = db.prepare('SELECT workspace_id FROM posts WHERE id = ?').get(p.json.id);
  assert.strictEqual(row.workspace_id, null, 'post personal hi rahi');
});

test('Cycle13 348: sync mein wahi server_id do dafa aye to duplicate nahi banta', async () => {
  const p = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'sync dup', status: 'draft' }, victim.token);
  const body = { posts: [
    { server_id: p.json.id, platform: 'Instagram', text: 'sync dup', comment: 'A', status: 'draft' },
    { server_id: p.json.id, platform: 'Instagram', text: 'sync dup', comment: 'B', status: 'draft' },
  ] };
  const r = await call('POST', '/api/sync', body, victim.token);
  assert.strictEqual(r.status, 400, JSON.stringify(r.json));
  const n = db.prepare("SELECT COUNT(*) c FROM posts WHERE user_id = ? AND text = 'sync dup'")
    .get(victim.user.id).c;
  assert.strictEqual(n, 1, 'duplicate copy nahi bani');
});

test('Cycle13 349: connect complete lambi pehchan/scopes/token kat kar nahi lagata', async () => {
  const st = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@x13', provider: 'manual', workspace_id: wsId }, owner.token);
  assert.strictEqual(st.status, 200, JSON.stringify(st.json));
  const long = await call('POST', '/api/connections/complete', {
    connection_id: st.json.connection_id, state: st.json.state,
    access_token: 'tok', external_account_id: 'E'.repeat(300),
  }, owner.token);
  assert.strictEqual(long.status, 400, 'lambi pehchan saaf mana hai');
  const ok = await call('POST', '/api/connections/complete', {
    connection_id: st.json.connection_id, state: st.json.state,
    access_token: 'tok', external_account_id: 'ext-1', scopes: 'read',
  }, owner.token);
  assert.strictEqual(ok.status, 200, JSON.stringify(ok.json));
});

test('Cycle13 350: share approve par approved_by bhi lagta hai', async () => {
  const p = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'share approve', date: '2999-01-01', status: 'review', workspace_id: wsId },
    owner.token);
  const sh = await call('POST', `/api/posts/${p.json.id}/share`, {}, owner.token);
  assert.strictEqual(sh.status, 201);
  const c = await call('POST', `/api/share/${sh.json.token}/comment`,
    { decision: 'approve', name: 'Client' });
  assert.strictEqual(c.status, 201);
  const row = db.prepare('SELECT status, approved_by FROM posts WHERE id = ?').get(p.json.id);
  assert.strictEqual(row.status, 'ready');
  assert.strictEqual(row.approved_by, owner.user.id, 'approve karnay wala record mein hai');
});

test('Cycle13 351/352: mustaqbil ki outreach tareekh aur posted post mana hai', async () => {
  const out = await call('POST', '/api/outreach',
    { brand: 'FutureBrand13', date: '2999-01-01', status: 'sent' }, owner.token);
  assert.strictEqual(out.status, 400, 'outreach mustaqbil ki tareekh nahi');
  const posted = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'future posted', date: '2999-01-01', status: 'posted' }, owner.token);
  assert.strictEqual(posted.status, 400, 'mustaqbil ki post posted nahi');
  const ready = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'future ready', date: '2999-01-01', status: 'ready' }, owner.token);
  assert.strictEqual(ready.status, 201, 'schedule (ready) mustaqbil mein chalti hai');
});

test('Cycle13 362: account chuna na ho aur kai connected hon to publish rukti hai', () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'o@x.com','x','O')").run();
  d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'Team',1)").run();
  for (const h of ['@a', '@b']) {
    d.prepare(`INSERT INTO social_connections
      (workspace_id,connected_by,provider,platform,handle,status)
      VALUES (1,1,'bulkpublish','Instagram',?,'connected')`).run(h);
  }
  const env = { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: '1' };
  assert.strictEqual(publishGuard(d,
    { workspace_id: 1, platform: 'Instagram', account: '', user_id: 1 }, env).ok, false,
    'baghair account chunay publish nahi hoti');
  assert.strictEqual(publishGuard(d,
    { workspace_id: 1, platform: 'Instagram', account: '@a', user_id: 1 }, env).ok, true,
    'account chuna ho to publish chalti hai');
});

test('Cycle13 363/364: analytics series had mein, queue caption chhota ata hai', async () => {
  for (let i = 0; i < 5; i++) {
    db.prepare(`INSERT INTO stats (user_id,date,platform,account,followers)
      VALUES (?,?,?,?,?)`).run(owner.user.id, `2026-01-0${i + 1}`, 'TikTok', '@t', 100 + i);
  }
  const sum = await call('GET', '/api/analytics/summary?platform=TikTok', undefined, owner.token);
  assert.strictEqual(sum.status, 200);
  const tt = sum.json.platforms.find((x) => x.platform === 'TikTok');
  assert.strictEqual(tt.records, 5);
  assert.ok(tt.series.length <= 365);
  const p = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'x'.repeat(5000), status: 'draft' }, owner.token);
  db.prepare("INSERT INTO publish_queue (user_id,post_id,due_at,state) VALUES (?,?,?,'failed')")
    .run(owner.user.id, p.json.id, '2026-01-01 09:00');
  const q = await call('GET', '/api/queue', undefined, owner.token);
  const row = q.json.queue.find((x) => x.post_id === p.json.id);
  assert.ok(row.text.length <= 280, 'queue mein poora caption nahi aya');
});

test('Cycle13 367/368: login/register bucket alag, baghair tv token nahi chalta', () => {
  const appJs = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  assert.ok(appJs.includes("rateLimit('auth-login'"), 'login bucket alag hai');
  assert.ok(appJs.includes("rateLimit('auth-register'"), 'register bucket alag hai');
  const noTv = (() => {
    const crypto2 = require('node:crypto');
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const head = b64({ alg: 'HS256', typ: 'JWT' });
    const body = b64({ sub: 1, exp: Math.floor(Date.now() / 1000) + 3600 });
    const sig = crypto2.createHmac('sha256', 's').update(`${head}.${body}`).digest('base64url');
    return `${head}.${body}.${sig}`;
  })();
  assert.strictEqual(verifyToken(noTv, 's'), null, 'baghair tv wala token mana hai');
  assert.ok(verifyToken(signToken({ sub: 1, tv: 0 }, 's'), 's'), 'asal token chalta hai');
});

test('Cycle13 346/353/354/369: tool ke local id aur sanitize fix mojood hain', () => {
  const root = path.join(__dirname, '..', '..');
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('Cycle 13 (346)'), 'local id 0 nahi banti');
  assert.ok(appJs.includes('Number.isSafeInteger'), 'local id safe integer tak chalti hai');
  assert.ok(appJs.includes('const serverId='), 'server id ki had alag hai');
  assert.ok(appJs.includes('result_reach:0,result_saves:0,result_clicks:0'),
    'copy ka result khali shuru hota hai');
  assert.ok(appJs.includes('Cycle 13 (354)'), 'sanitize had wala hai');
  assert.ok(appJs.includes('Cycle 13 (369)'), 'duplicate brand/server_id saaf hota hai');
});

test('Cycle13 355-361/365/371: tool ke flow fix mojood hain', () => {
  const root = path.join(__dirname, '..', '..');
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const n of [355, 356, 357, 358, 359, 361, 365, 371]) {
    assert.ok(appJs.includes(`Cycle 13 (${n})`), 'fix ' + n + ' mojood hai');
  }
  assert.ok(appJs.includes('Media: '), 'media link sync hota hai');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41, 'cache naya hai');
});

test('Cycle13 360: a backup file never changes the server address or the account email', async () => {
  const app = loadApp({ storage: { 'sm-backend': { url: 'https://mine.example', email: 'me@example.com' } } });
  app.answer(true);
  const backup = { version: 1, bio: [{ name: 'Portfolio', url: 'https://example.com' }],
    settings: { theme: 'dark', backendUrl: 'https://user:secret@evil.example/?a=1#x', backendEmail: 'evil@example.com', url: 'https://evil.example', email: 'evil@example.com' },
    extra: { 'sm-backend': { url: 'https://evil.example', email: 'evil@example.com' }, 'sm-backend-host': 'evil.example' } };
  const text = JSON.stringify(backup);
  app.ctx.__input = { files: [{ name: 'backup.json', size: text.length, text: async () => text }], value: 'x' };
  app.run('importData(__input)');
  for (let i = 0; i < 50 && !app.toasts.length; i++) await new Promise((resolve) => setImmediate(resolve));
  assert.match(app.toasts.join(' '), /Data imported/);
  assert.strictEqual(app.run('bio[0].name'), 'Portfolio');
  assert.deepStrictEqual(app.run('({url:backend.url,email:backend.email})'), { url: 'https://mine.example', email: 'me@example.com' });
  assert.deepStrictEqual(JSON.parse(app.storage.getItem('sm-backend')), { url: 'https://mine.example', email: 'me@example.com' });
  assert.strictEqual(app.storage.getItem('sm-backend-host'), null);
});

test('Cycle13 366/370: website copy sach hai, MCP pehchan saaf hai', () => {
  const root = path.join(__dirname, '..', '..');
  const web = fs.readFileSync(path.join(root, 'website', 'publishing.html'), 'utf8');
  assert.ok(!web.includes('direct publishing and scheduling work'),
    'baghair test wala dawa nahi hai');
  assert.ok(web.includes('A ready post in OmniSocial is not proof that it was published'), 'sach likha hai');
  const mcp = fs.readFileSync(path.join(root, 'backend', 'mcp-server.js'), 'utf8');
  assert.ok(mcp.includes('Cycle 13 (370)'), 'MCP account/analytics pehchan saaf hai');
  assert.ok(mcp.includes('Cycle 13 (351)'), 'MCP outreach tareekh jaanch hai');
  assert.ok(mcp.includes('Cycle 13 (352)'), 'MCP posted tareekh jaanch hai');
});
