const { bindAnalyticsFixture } = require('./analytics-fixture');
// Cycle 14 tests: naye 372-397
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { duePosts, parsePublishResponse, effectiveText, karachiToday } = require('../src/scheduler');

process.env.OMNI_QUIET_LOG = '1';
let server, base, db, app, owner, admin, editor, viewer, wsId;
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
const join = async (user, email, role) => {
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`, { email, role }, owner.token);
  assert.strictEqual(inv.status, 201, JSON.stringify(inv.json));
  const acc = await call('POST', `/api/workspaces/${wsId}/accept`,
    { token: inv.json.invite_token }, user.token);
  assert.strictEqual(acc.status, 200, JSON.stringify(acc.json));
};
before(async () => {
  db = openDb(':memory:');
  app = createApp(db, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY, allowDirectToken: true,
    fetchImpl: async () => ({
      ok: true, status: 200,
      text: async () => JSON.stringify({ platforms: Array.from({ length: 101 }, (_, i) => ({
        platform: 'Instagram', account: `acc${i}`, followers: i,
      })) }),
    }),
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  owner = await register('owner14@example.com');
  admin = await register('admin14@example.com');
  editor = await register('editor14@example.com');
  viewer = await register('viewer14@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle14 Team' }, owner.token);
  wsId = ws.json.workspace.id;
  await join(admin, 'admin14@example.com', 'admin');
  await join(editor, 'editor14@example.com', 'editor');
  await join(viewer, 'viewer14@example.com', 'viewer');
});
after(() => server.close());

test('Cycle14 372/373/374/382: scheduler atka nahi, nakami published nahi, variant jati hai', () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'o@x.com','x','O')").run();
  d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'Team',1)").run();
  const today = karachiToday();
  const info = d.prepare(`INSERT INTO posts (user_id,platform,account,text,date,time,status,updated_at)
    VALUES (1,'Instagram','@pixel','due post',?,'00:00','ready','2000-01-01 00:00:00.000')`).run(today);
  const id = Number(info.lastInsertRowid);
  d.prepare(`INSERT INTO publish_queue (user_id,post_id,due_at,state,detail)
    VALUES (1,?,?,'copy_paste','connected account nahi hai, copy-paste mode')`).run(id, `${today} 00:00`);
  const env = { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: '1' };
  assert.strictEqual(duePosts(d, env).length, 0, 'guard fail ho to dobara queue nahi');
  d.prepare(`INSERT INTO social_connections (workspace_id,connected_by,provider,platform,handle,status)
    VALUES (1,1,'bulkpublish','Instagram','@pixel','connected')`).run();
  assert.strictEqual(duePosts(d, env).length, 1, 'account connect hotay hi post due hai, edit lazmi nahi');
  // Failed 3 dafa, phir edit: dobara due
  d.prepare("DELETE FROM publish_queue WHERE post_id = ?").run(id);
  for (let i = 0; i < 3; i++) {
    d.prepare(`INSERT INTO publish_queue (user_id,post_id,due_at,state,detail,processed_at)
      VALUES (1,?,?,'failed','masla',datetime('now','-2 hours'))`).run(id, `${today} 00:00`);
  }
  assert.strictEqual(duePosts(d, env).length, 0, 'edit se pehle failed post ruki hai');
  d.prepare("UPDATE posts SET text = 'theek ki hui' WHERE id = ?").run(id);
  assert.strictEqual(duePosts(d, env).length, 1, 'edit ke baad failed post dobara due hai');
  assert.strictEqual(parsePublishResponse('{"result":{"ok":false}}').ok, false);
  assert.strictEqual(parsePublishResponse('{"result":{"status":"failed"}}').ok, false);
  assert.strictEqual(parsePublishResponse('{"result":{"ok":true}}').ok, true);
  assert.strictEqual(effectiveText({ platform: 'X (Twitter)', text: 'lamba',
    variants: '{"X (Twitter)":"chhota"}' }), 'chhota');
  d.close();
});

test('Cycle14 375/376: approval nayi baat par nahi lagti, editor link ready nahi girata', async () => {
  const today = karachiToday();
  const p = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'approved baat', date: today, status: 'ready', workspace_id: wsId },
    owner.token);
  assert.strictEqual(p.status, 201, JSON.stringify(p.json));
  const edit = await call('PUT', `/api/posts/${p.json.id}`,
    { text: 'admin ne badli baat' }, admin.token);
  assert.strictEqual(edit.status, 200, JSON.stringify(edit.json));
  assert.strictEqual(edit.json.status, 'review', 'doosray admin ki tabdeeli par dobara approval');
  assert.strictEqual(edit.json.approved_by, null);
  const ready = await call('PUT', `/api/posts/${p.json.id}`, { status: 'ready' }, owner.token);
  assert.strictEqual(ready.json.status, 'ready');
  // Editor apni post par share link bana kar changes dabaye to ready nahi girti
  const ep = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'editor post', date: today, status: 'review', workspace_id: wsId },
    editor.token);
  await call('PUT', `/api/posts/${ep.json.id}`, { status: 'ready' }, owner.token);
  const share = await call('POST', `/api/posts/${ep.json.id}/share`, {}, editor.token);
  assert.strictEqual(share.status, 201, JSON.stringify(share.json));
  const dec = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Editor khud', body: 'badlo', decision: 'changes' });
  assert.strictEqual(dec.status, 201);
  const row = db.prepare('SELECT status FROM posts WHERE id = ?').get(ep.json.id);
  assert.strictEqual(row.status, 'ready', 'editor ke link se ready post review mein nahi gayi');
});

test('Cycle14 377/378: @handle duplicate nahi, workspace_id coercion nahi', async () => {
  const a = await call('POST', '/api/connections/start',
    { platform: 'TikTok', handle: '@Cycle14', provider: 'manual', workspace_id: wsId }, owner.token);
  const b = await call('POST', '/api/connections/start',
    { platform: 'TikTok', handle: 'cycle14', provider: 'manual', workspace_id: wsId }, owner.token);
  assert.strictEqual(a.json.connection_id, b.json.connection_id, 'wahi connection hai');
  const acc1 = await call('POST', '/api/accounts',
    { platform: 'TikTok', handle: '@dup14' }, owner.token);
  assert.strictEqual(acc1.status, 201);
  const acc2 = await call('POST', '/api/accounts',
    { platform: 'TikTok', handle: 'dup14' }, owner.token);
  assert.strictEqual(acc2.status, 409, 'doosra account nahi bana');
  const p = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'coercion check', status: 'draft' }, owner.token);
  for (const bad of [true, [wsId], '0x1']) {
    const r = await call('PUT', `/api/posts/${p.json.id}`, { workspace_id: bad }, owner.token);
    assert.strictEqual(r.status, 400, `workspace_id ${JSON.stringify(bad)} par 400`);
  }
});

test('Cycle14 379/380/394: analytics account aik, mustaqbil latest nahi, zyada record report', async () => {
  const today = karachiToday();
  await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '@Pixel14', date: today, followers: 10 }, owner.token);
  await call('POST', '/api/analytics',
    { platform: 'Instagram', account: 'pixel14', date: today, followers: 20 }, owner.token);
  const n = db.prepare("SELECT COUNT(*) c FROM stats WHERE user_id = ? AND platform = 'Instagram' AND date = ?")
    .get(owner.user.id, today).c;
  assert.strictEqual(n, 1, 'aik hi record hai');
  db.prepare(`INSERT INTO stats (user_id,date,platform,account,followers)
    VALUES (?, '2999-01-01', 'Instagram', 'pixel14', 999999)`).run(owner.user.id);
  const sum = await call('GET', '/api/analytics/summary?platform=Instagram', undefined, owner.token);
  const ig = sum.json.platforms.find((x) => x.platform === 'Instagram');
  assert.strictEqual(ig.latest.followers, 20, 'mustaqbil wala latest nahi bana');
  process.env.ANALYTICS_API_URL = 'https://example.com/analytics';
  process.env.ANALYTICS_API_KEY = 'test-key';
  try {
    bindAnalyticsFixture(db, owner.token);
    const ref = await call('POST', '/api/analytics/refresh', {}, owner.token);
    assert.strictEqual(ref.status, 200, JSON.stringify(ref.json));
    assert.ok(ref.json.skipped.some((x) => /more than 100 records/.test(x.error || '')),
      'baqi record chup chaap ghayab nahi hue');
  } finally {
    delete process.env.ANALYTICS_API_URL;
    delete process.env.ANALYTICS_API_KEY;
  }
});

test('Cycle14 381/383: platform limit aur history/variants shakal', async () => {
  const long = 'x'.repeat(281);
  const bad = await call('POST', '/api/posts',
    { platform: 'X (Twitter)', text: long, date: karachiToday(), status: 'ready' }, owner.token);
  assert.strictEqual(bad.status, 400, 'X par 281 ready nahi');
  const ok = await call('POST', '/api/posts',
    { platform: 'X (Twitter)', text: long, date: karachiToday(), status: 'ready',
      variants: JSON.stringify({ 'X (Twitter)': 'chhoti shakl' }) }, owner.token);
  assert.strictEqual(ok.status, 201, JSON.stringify(ok.json));
  const badVar = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'hi', status: 'draft', variants: '[]' }, owner.token);
  assert.strictEqual(badVar.status, 400);
  const badHist = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'hi', status: 'draft', history: '{}' }, owner.token);
  assert.strictEqual(badHist.status, 400);
});

test('Cycle14 393/395: kharab URL 500 nahi, viewer ko team queue nahi', async () => {
  const res = await fetch(`${base}/api/posts/%E0%A4%A`, {
    headers: { Authorization: `Bearer ${owner.token}` },
  });
  assert.strictEqual(res.status, 400, 'client ghalti par 400');
  const today = karachiToday();
  const p = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'viewer check', date: today, time: '00:00',
      status: 'ready', workspace_id: wsId }, owner.token);
  db.prepare(`INSERT INTO publish_queue (user_id,post_id,due_at,state,detail)
    VALUES (?,?,?,'failed','andar ki baat')`).run(owner.user.id, p.json.id, `${today} 00:00`);
  const vq = await call('GET', '/api/queue', undefined, viewer.token);
  assert.ok(!vq.json.queue.some((q) => q.post_id === p.json.id), 'viewer ko queue detail nahi');
  const vd = await call('GET', '/api/posts/due', undefined, viewer.token);
  assert.ok(!vd.json.posts.some((x) => x.id === p.json.id), 'viewer ko due team post nahi');
  const eq = await call('GET', '/api/queue', undefined, editor.token);
  assert.ok(eq.json.queue.some((q) => q.post_id === p.json.id), 'editor ko queue dikhti hai');
});

test('Cycle14 396/397: aik jaisi posts ki id bachti hai, purani idempotency key saaf', async () => {
  const mk = () => call('POST', '/api/posts',
    { platform: 'Instagram', text: 'aik jaisi', date: '2026-12-01', status: 'draft' }, viewer.token);
  const p1 = await mk(); const p2 = await mk();
  const beforeIds = [p1.json.id, p2.json.id].sort((a, b) => a - b);
  const sync = await call('POST', '/api/sync', { posts: [
    { platform: 'Instagram', text: 'aik jaisi', date: '2026-12-01', status: 'draft' },
    { platform: 'Instagram', text: 'aik jaisi', date: '2026-12-01', status: 'draft' },
  ] }, viewer.token);
  assert.strictEqual(sync.status, 200, JSON.stringify(sync.json));
  const afterIds = db.prepare(
    "SELECT id FROM posts WHERE user_id = ? AND text = 'aik jaisi' ORDER BY id")
    .all(viewer.user.id).map((r) => r.id);
  assert.deepStrictEqual(afterIds, beforeIds, 'dono purani id mehfooz hain');
  db.prepare(`INSERT INTO idempotency_keys (user_id,resource,key,record_id,created_at)
    VALUES (?,'posts','purani-key',?,datetime('now','-40 days'))`).run(viewer.user.id, p1.json.id);
  app.locals.sweepRateLimits();
  const left = db.prepare("SELECT COUNT(*) c FROM idempotency_keys WHERE key = 'purani-key'").get().c;
  assert.strictEqual(left, 0, '40 din purani key saaf ho gayi');
});

test('Cycle14 382/384-392: tool, MCP aur env fix mojood hain', () => {
  const root = path.join(__dirname, '..', '..');
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const mcp = fs.readFileSync(path.join(root, 'backend', 'mcp-server.js'), 'utf8');
  const env = fs.readFileSync(path.join(root, 'backend', '.env.example'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(appJs.includes('Cycle 14 (385)') && appJs.includes('Cycle 14 (386)'), 'owner demote + disconnect confirm');
  const calendar = appJs.slice(appJs.indexOf('function renderCal()'), appJs.indexOf('let dragCalId'));
  assert.match(calendar, /const weekday=new Date\(anchor\+"T12:00:00Z"\)\.getUTCDay\(\)/,
    'Week uses the UTC weekday for the selected civil date');
  assert.match(calendar, /monday\.setDate\(monday\.getDate\(\)-\(\(monday\.getDay\(\)\+6\)%7\)\+calWeekOffset\*7\)/,
    'Week computes the preceding Monday, including Sundays');
  assert.match(calendar, /const first=\(new Date\(y,m,1\)\.getDay\(\)\+6\)%7/,
    'Month offsets its first row from Monday in UTC');
  assert.ok(appJs.includes('Cycle 14 (389)'), 'CSV jaanch');
  assert.ok(appJs.includes('Cycle 14 (384)') && appJs.includes('Cycle 14 (387)'), 'lambai jaanch + puranay nishaan saaf');
  assert.ok(mcp.includes('text_length') && mcp.includes('checkPlatformLimit'), 'MCP jawab had mein, limit jaanch');
  assert.ok(mcp.includes('ensureWorkspace(db, USER_ID)'), 'MCP naya user workspace ke saath');
  assert.ok(env.includes('TOKEN_REFRESH_URL=') && env.includes('OLD_TOKEN_ENCRYPTION_KEY='), 'env example mukammal');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41, 'cache naya hai');
});

test('Retry is offered only for the latest eligible attempt to a workspace manager', async () => {
  const due = karachiToday();
  const ready = await call('POST','/api/posts',{ platform:'Instagram', text:'Fixture retry one',
    status:'ready', date:due, time:'09:00', workspace_id:wsId }, owner.token);
  const draft = await call('POST','/api/posts',{ platform:'Instagram', text:'Fixture retry two',
    status:'draft', date:due, time:'09:00', workspace_id:wsId }, owner.token);
  assert.equal(ready.status, 201); assert.equal(draft.status, 201);
  const add = db.prepare(`INSERT INTO publish_queue (user_id,post_id,due_at,state,detail) VALUES (?,?,?,?,?)`);
  add.run(owner.user.id, ready.json.id, due+' 08:00', 'failed', 'Older attempt');
  add.run(owner.user.id, ready.json.id, due+' 09:00', 'failed', 'Definitely unsent');
  add.run(owner.user.id, draft.json.id, due+' 09:00', 'failed', 'No longer Ready');
  const get = (id,u) => call('GET',`/api/queue?post_id=${id}`,undefined,u.token);
  const manager = await get(ready.json.id,owner);
  assert.deepStrictEqual(manager.json.queue.map(r=>[r.post_id,r.can_retry]),[[ready.json.id,true],[ready.json.id,false]]);
  assert.deepStrictEqual((await get(ready.json.id,editor)).json.queue.map(r=>r.can_retry),[false,false]);
  assert.deepStrictEqual((await get(draft.json.id,owner)).json.queue.map(r=>r.can_retry),[false]);
});

test('Server repeat draft and stop stay within the source workspace', async () => {
  const original=await call('POST','/api/posts',{platform:'Instagram',text:'Team repeat fixture',account:'@scope',
    time:'19:00',timezone:'Asia/Karachi',recycle:7,workspace_id:wsId},owner.token);
  assert.equal(original.status,201);
  const dest=db.prepare("SELECT date(?, '+7 days') d").get(karachiToday()).d;
  const lookalike=await call('POST','/api/posts',{platform:'Instagram',text:'Team repeat fixture',account:'@scope',
    date:dest,time:'19:00',timezone:'Asia/Karachi',recycle:7},owner.token);
  assert.equal(lookalike.status,201);
  const url=`/api/posts/${original.json.id}/repeat`;
  assert.equal((await call('POST',url,{action:'draft',date:'2020-01-01'},owner.token)).status,409);
  const created=await call('POST',url,{action:'draft',date:dest},owner.token);
  assert.equal(created.status,201);
  assert.equal(created.json.post.workspace_id,wsId);
  assert.notEqual(created.json.post.id,lookalike.json.id);
  assert.equal(created.json.post.status,'draft');
  const promoted=await call('PUT',`/api/posts/${created.json.post.id}`,{status:'ready'},owner.token);
  assert.equal(promoted.status,200);
  const again=await call('POST',url,{action:'draft',date:dest},owner.token);
  assert.equal(again.status,200);
  assert.equal(again.json.post.id,created.json.post.id);
  assert.equal(again.json.post.status,'ready');
  assert.equal(again.json.created,false);
  const stop=await call('POST',url,{action:'stop'},owner.token);
  assert.equal(stop.status,200);
  assert.equal(stop.json.post.recycle,0);
  assert.equal(db.prepare('SELECT recycle FROM posts WHERE id=?').get(created.json.post.id).recycle,7);
});
