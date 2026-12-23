// Cycle 15 tests: naye 398-423
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { duePosts, karachiToday, postDueKarachi } = require('../src/scheduler');
const { refreshDueConnections } = require('../src/connect-team');
const { encryptToken } = require('../src/crypto-box');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner, editor, wsId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok, headers) => {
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
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}), ...(headers || {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {}; try { json = await res.json(); } catch { /* khali */ }
  return { status: res.status, json, headers: res.headers };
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
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = await register('owner15@example.com');
  editor = await register('editor15@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle15 Team' }, owner.token);
  wsId = ws.json.workspace.id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'editor15@example.com', role: 'editor' }, owner.token);
  await call('POST', `/api/workspaces/${wsId}/accept`,
    { token: inv.json.invite_token }, editor.token);
});
after(() => server.close());

test('Cycle15 398: publish ke baad edit hui post dobara due hai', () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'o@x.com','x')").run();
  const today = karachiToday();
  const id = Number(d.prepare(`INSERT INTO posts (user_id,platform,text,date,time,status,updated_at)
    VALUES (1,'Instagram','v1',?,'00:00','ready','2000-01-01 00:00:00.000')`).run(today).lastInsertRowid);
  d.prepare(`INSERT INTO publish_queue (user_id,post_id,due_at,state,processed_at)
    VALUES (1,?,?,'published','2020-01-01 00:00:00.000')`).run(id, today);
  d.prepare("UPDATE posts SET text = 'v2' WHERE id = ?").run(id);
  assert.strictEqual(duePosts(d, {}).length, 1, 'edit ke baad nayi shakl due hai');
  d.close();
});

test('Cycle15 399: post_type/timezone sync mein chaltay hain, due waqt timezone se hai', async () => {
  assert.strictEqual(postDueKarachi({ date: '2026-12-12', time: '09:00', timezone: 'Asia/Dubai' }),
    '2026-12-12 10:00');
  assert.strictEqual(postDueKarachi({ date: '2026-12-12', time: '20:00', timezone: 'America/New_York' }),
    '2026-12-13 06:00');
  const sync = await call('POST', '/api/sync', { posts: [{
    platform: 'Instagram', text: 'reel wali', date: karachiToday(), time: '09:00',
    status: 'draft', post_type: 'reel', timezone: 'Asia/Dubai',
  }] }, owner.token);
  assert.strictEqual(sync.status, 200, JSON.stringify(sync.json));
  const row = db.prepare("SELECT post_type, timezone FROM posts WHERE text = 'reel wali'").get();
  assert.deepStrictEqual({ ...row }, { post_type: 'reel', timezone: 'Asia/Dubai' });
  const bad = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'x', timezone: 'Mars/Olympus',
  }, owner.token);
  assert.strictEqual(bad.status, 400, 'anjaan timezone mana hai');
});

test('Cycle15 400: workspace delete par ready draft, share link band', async () => {
  const ws = await call('POST', '/api/workspaces', { name: 'Urne wali' }, owner.token);
  const id = ws.json.workspace.id;
  const post = await call('POST', '/api/posts', {
    platform: 'Instagram', text: 'team ready', date: karachiToday(),
    status: 'ready', workspace_id: id,
  }, owner.token);
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, owner.token);
  assert.strictEqual((await call('DELETE', `/api/workspaces/${id}`, undefined, owner.token)).status, 200);
  const row = db.prepare('SELECT workspace_id, status, approved_by FROM posts WHERE id = ?').get(post.json.id);
  assert.strictEqual(row.workspace_id, null);
  assert.strictEqual(row.status, 'draft', 'ready personal ready nahi banti');
  assert.strictEqual(row.approved_by, null);
  assert.strictEqual((await call('GET', `/api/share/${share.json.token}`)).status, 404);
});

test('Cycle15 401/417/419: @brand duplicate, q literal, token type saaf', async () => {
  assert.strictEqual((await call('POST', '/api/outreach', { brand: '@Brand15' }, owner.token)).status, 201);
  assert.strictEqual((await call('POST', '/api/outreach', { brand: 'brand15' }, owner.token)).status, 409);
  await call('POST', '/api/posts', { platform: 'Instagram', text: '100% pakka' }, owner.token);
  await call('POST', '/api/posts', { platform: 'Instagram', text: 'aam baat' }, owner.token);
  const q = await call('GET', '/api/posts?q=%25', undefined, owner.token);
  assert.ok(q.json.posts.every((p) => p.text.includes('%')), 'q=% sirf % wali post deta hai');
  assert.ok(q.json.posts.length >= 1);
  assert.strictEqual((await call('POST', '/api/auth/verify-email', { token: { x: 1 } })).status, 400);
  assert.strictEqual((await call('POST', '/api/auth/reset-password',
    { token: ['x'], new_password: 'password123' })).status, 400);
  assert.strictEqual((await call('POST', `/api/workspaces/${wsId}/accept`,
    { token: { x: 1 } }, editor.token)).status, 400);
});

test('Cycle15 402/422: guzri expiry connected nahi, link handle nahi', async () => {
  const start = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@past15', provider: 'manual' }, owner.token);
  const comp = await call('POST', '/api/connections/complete', {
    connection_id: start.json.connection_id, state: start.json.state,
    access_token: 'tok123', token_expires_at: '2020-01-01 00:00:00',
  }, owner.token);
  assert.strictEqual(comp.status, 400);
  const link = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: 'https://instagram.com/pixel_2tech', provider: 'manual' }, owner.token);
  // Cycle 40 (957): profile link se asal handle banta hai, anjaan site mana hai
  assert.strictEqual(link.status, 200, 'profile link se handle banta hai');
  assert.strictEqual(link.json.handle, '@pixel_2tech');
  const badLink = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: 'https://example.com/pixel', provider: 'manual' }, owner.token);
  assert.strictEqual(badLink.status, 400, 'anjaan site ka link handle nahi banta');
});

test('Cycle15 403: refresh par guzri expiry reconnect mangti hai, loop nahi', async () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'o@x.com','x')").run();
  d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'T',1)").run();
  const kbuf = Buffer.from(ENC_KEY, 'hex');
  d.prepare(`INSERT INTO social_connections
    (workspace_id,provider,platform,handle,status,access_token_enc,refresh_token_enc,token_expires_at)
    VALUES (1,'bulkpublish','Instagram','@x','connected',?,?,'2020-01-01 00:00:00')`)
    .run(encryptToken('a', kbuf), encryptToken('r', kbuf));
  let calls = 0;
  const fetchImpl = async () => {
    calls++;
    return { ok: true, status: 200,
      text: async () => JSON.stringify({ access_token: 'new', expires_in: 'junk' }) };
  };
  const env = { BULKPUBLISH_REFRESH_URL: 'https://example.com/refresh' };
  await refreshDueConnections(d, { key: kbuf, fetchImpl, env });
  await refreshDueConnections(d, { key: kbuf, fetchImpl, env });
  assert.strictEqual(calls, 1, 'provider har round nahi maara jata');
  assert.strictEqual(d.prepare('SELECT status FROM social_connections').get().status,
    'reconnect_needed');
  d.close();
});

test('Cycle15 409/415: share variant dikhata hai, retry sach batata hai', async () => {
  const post = await call('POST', '/api/posts', {
    platform: 'X (Twitter)', text: 'lamba asal caption jo X par nahi jayega',
    date: karachiToday(), status: 'draft',
    variants: JSON.stringify({ 'X (Twitter)': 'chhoti X shakl' }),
  }, owner.token);
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, owner.token);
  const view = await call('GET', `/api/share/${share.json.token}`);
  assert.strictEqual(view.json.post.text, 'chhoti X shakl', 'client wohi dekhta hai jo publish hogi');
  await call('PUT', `/api/posts/${post.json.id}`, { status: 'ready' }, owner.token);
  const retry = await call('POST', `/api/queue/${post.json.id}/retry`, {}, owner.token);
  assert.strictEqual(retry.json.cleared, 0);
  assert.ok(retry.json.note.includes('no failed entry'), 'retry jhooti tasalli nahi deta');
});

test('Cycle15 418: CORS origin ke akhir wala slash masla nahi', async () => {
  process.env.CORS_ORIGINS = 'https://example.com/';
  try {
    const d = openDb(':memory:');
    const app = createApp(d, { jwtSecret: 'test-secret', encryptionKey: ENC_KEY });
    const srv = app.listen(0);
    await new Promise((r) => srv.on('listening', r));
    const res = await fetch(`http://127.0.0.1:${srv.address().port}/health`,
      { headers: { Origin: 'https://example.com' } });
    assert.strictEqual(res.headers.get('access-control-allow-origin'), 'https://example.com');
    srv.close(); d.close();
  } finally { delete process.env.CORS_ORIGINS; }
});

test('Cycle15 404-407/410-412/416/420-423: tool walay fix mojood hain', () => {
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('sliceChars(_clean(val),LIMITS[k])'), 'variant 3000 par nahi kat-ti'); // Cycle 18 (480) + Cycle 27 (703)
  assert.ok(appJs.includes('editingPost&&editingPost.variants?editingPost.variants:{}'));
  assert.ok(appJs.includes('phone wali photo reload par nahi urti'));
  assert.ok(appJs.includes('base64 ka poora text preview mein nahi chapta'));
  // Analytics grouping shares the normalized connection identity.
  assert.match(appJs, /stats\.filter\(x=>x\.platform===def\.name&&normAcc\(x\.account\)===normAcc\(account\)\)/, 'analytics groups by platform and account');
  assert.match(appJs, /const normAcc=a=>String\(a\|\|""\)\.trim\(\)\.replace\(\/\^@\+\/,""\)[\s\S]*?\.toLowerCase\(\)/, 'analytics shares @ and case normalization');
  assert.ok(appJs.includes('aria-label="Renew the login of ${esc(r.p.user)}"') && /<textarea id="acc-note"[^>]*>\$\{esc\(notes\[st\.i\]\|\|""\)\}/.test(appJs), 'account naam escape hai');
  assert.match(appJs, /const plat=resolvePlatform\(basePlatform\(c\.name\)\);\s*if\(!plat\|\|!validHandle29\(c\.user\)/, 'an account record with an unknown platform is dropped, not connected or synced');
  assert.ok(appJs.includes('effectiveVariant(p)'), 'bulk copy variant'); // Cycle 19 (501)
  assert.ok(appJs.includes('"post_type","timezone","variants"'), 'CSV roundtrip columns');
  assert.ok(appJs.includes('sm-custom-accounts'), 'backup mein apnay accounts');
  assert.match(appJs, /charCount\(preserveText\(issue\)\)>1000\|\|charCount\(preserveText\(note\)\)>1000\|\|charCount\(preserveText\(reply\)\)>1000\|\|charCount\(preserveText\(next\)\)>500/);
  assert.match(appJs, /charCount\(preserveText\(next\)\)>500\)[^\n]*\n\s*return toast\("[^"]*Nothing was saved\."\);/);
  assert.match(appJs, /=renderMediaLinks\(q\)/, 'Library forwards the current search to the media renderer');
  assert.match(appJs, /if\(q&&!name\.includes\(q\)&&!url\.includes\(q\)\)continue;[\s\S]*?rows=matches\.slice\(0,200\)/, 'Media search filters names and URLs before limiting visible rows');
  assert.ok(appJs.includes('page khula rahe to due ki khabar'), 'notification interval');
  assert.ok(appJs.includes('curWs?curWs.name:""'), 'rename par purana naam');
});

test('Cycle15 408/413/414: MCP rok, docs ginati, cache naya', () => {
  const mcp = fs.readFileSync(path.join(root, 'backend', 'mcp-server.js'), 'utf8');
  assert.ok(mcp.includes('Editor sirf apni post ka result likh sakta hai'));
  assert.ok(mcp.includes('MCP wali post bhi line ke akhir mein lagti'));
  const backend = fs.readFileSync(path.join(root, 'BACKEND.md'), 'utf8');
  assert.ok(backend.includes('The public GitHub Pages app does not run this service.'), 'the backend guide distinguishes Pages from a server');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41, 'naya shell cache');
});
