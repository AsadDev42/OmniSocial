// Cycle 7 tests: 4/40/42/74/140/141/142/147 + naye 215-233 backend walay
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { runOnce, karachiToday } = require('../src/scheduler');
const { bulkpublishFetch, bulkpublishHttpHandler } = require('./bulkpublish-stub');

process.env.OMNI_QUIET_LOG = '1';
let server, base, db, token, userId, workspaceId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const authMail = []; // webhook par gaya token yahan pakra jata hai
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
  const text = await res.text();
  let json = {}; try { json = JSON.parse(text); } catch { /* csv */ }
  return { status: res.status, json, text };
};
const register = async (email) => {
  const r = await call('POST', '/api/auth/register', { email, password: 'password123' });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  return r.json;
};
before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY,
    authWebhookUrl: 'https://mail.example.test/hook',
    fetchImpl: async (url, opts) => {
      authMail.push(JSON.parse(opts.body));
      return { ok: true, status: 200, json: async () => ({}) };
    },
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const reg = await register('cycle7@test.pk');
  token = reg.token; userId = reg.user.id;
  const ws = await call('GET', '/api/workspaces', undefined, token);
  workspaceId = ws.json.workspaces[0].id;
});
after(() => server.close());

test('Cycle7 74: email verify webhook token se, phir verified', async () => {
  const mail = authMail.find((m) => m.type === 'email_verify' && m.email === 'cycle7@test.pk');
  assert.ok(mail && mail.token, 'verify token webhook par gaya');
  const bad = await call('POST', '/api/auth/verify-email', { token: 'ghalat-token' });
  assert.strictEqual(bad.status, 400);
  const ok = await call('POST', '/api/auth/verify-email', { token: mail.token });
  assert.strictEqual(ok.status, 200);
  const me = await call('GET', '/api/auth/me', undefined, token);
  assert.strictEqual(me.json.user.email_verified, true);
  // Token dobara nahi chalta
  assert.strictEqual((await call('POST', '/api/auth/verify-email', { token: mail.token })).status, 400);
});

test('Cycle7 74: forgot/reset, jawab aam, purana login token band', async () => {
  const unknown = await call('POST', '/api/auth/forgot-password', { email: 'nahi-hai@test.pk' });
  assert.strictEqual(unknown.status, 200);
  assert.ok(!JSON.stringify(unknown.json).includes('token bhej diya gaya hai. Token')
    || unknown.json.ok === true);
  const before2 = authMail.length;
  const r = await call('POST', '/api/auth/forgot-password', { email: 'cycle7@test.pk' });
  assert.strictEqual(r.status, 200);
  assert.strictEqual(r.json.message, unknown.json.message, 'jawab dono ka aik jaisa');
  const mail = authMail.slice(before2).find((m) => m.type === 'password_reset');
  assert.ok(mail && mail.token);
  const reset = await call('POST', '/api/auth/reset-password',
    { token: mail.token, new_password: 'naya-password-456' });
  assert.strictEqual(reset.status, 200);
  // Purana token band, purana password bhi nahi chalta
  assert.strictEqual((await call('GET', '/api/auth/me', undefined, token)).status, 401);
  assert.strictEqual((await call('POST', '/api/auth/login',
    { email: 'cycle7@test.pk', password: 'password123' })).status, 401);
  const login = await call('POST', '/api/auth/login',
    { email: 'cycle7@test.pk', password: 'naya-password-456' });
  assert.strictEqual(login.status, 200);
  token = login.json.token;
  // Reset token aik dafa hi chalta hai
  assert.strictEqual((await call('POST', '/api/auth/reset-password',
    { token: mail.token, new_password: 'aik-aur-password' })).status, 400);
});

test('Cycle7 140/141: inbox CRUD + sync, post result fields', async () => {
  const add = await call('POST', '/api/inbox',
    { platform: 'Instagram', sender: '@brand', message: 'Price kya hai?', status: 'new' }, token);
  assert.strictEqual(add.status, 201);
  const list = await call('GET', '/api/inbox?status=new', undefined, token);
  assert.strictEqual(list.json.total, 1);
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'Result wali post', status: 'posted',
      result_reach: 12000, result_saves: 340, result_clicks: 56 }, token);
  assert.strictEqual(post.status, 201);
  assert.strictEqual(post.json.result_reach, 12000);
  const sync = await call('GET', '/api/sync', undefined, token);
  assert.strictEqual(sync.json.inbox.length, 1);
  const push = await call('POST', '/api/sync', {
    inbox: [{ platform: 'TikTok', sender: '@doosra', message: 'Collab karo ge?', status: 'read' }],
  }, token);
  assert.strictEqual(push.status, 200);
  assert.strictEqual(push.json.counts.inbox, 1);
});

test('Cycle7 142: share link, public comment/approve, revoke', async () => {
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'Client ko dikhana hai', status: 'review' }, token);
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, token);
  assert.strictEqual(share.status, 201);
  assert.ok(share.json.token);
  const pub = await call('GET', `/api/share/${share.json.token}`);
  assert.strictEqual(pub.status, 200);
  assert.strictEqual(pub.json.post.text, 'Client ko dikhana hai');
  assert.strictEqual(pub.json.post.workspace_id, undefined, 'andar wali baat bahar nahi');
  const comment = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', body: 'Logo bara karo', decision: 'changes' });
  assert.strictEqual(comment.status, 201);
  const approve = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', body: '', decision: 'approve' });
  assert.strictEqual(approve.status, 201);
  const pub2 = await call('GET', `/api/share/${share.json.token}`);
  assert.strictEqual(pub2.json.comments.length, 2);
  const revoke = await call('DELETE', `/api/share/${share.json.id}`, undefined, token);
  assert.strictEqual(revoke.status, 200);
  assert.strictEqual((await call('GET', `/api/share/${share.json.token}`)).status, 404);
});

test('Cycle7 215: analytics account-wise, 2 Instagram aik din dono rehte hain', async () => {
  for (const [account, followers] of [['@pixel_2tech', 5000], ['@asadf_creations', 900]]) {
    const r = await call('POST', '/api/analytics',
      { platform: 'Instagram', account, date: '2026-12-11', followers }, token);
    assert.ok([200, 201].includes(r.status), JSON.stringify(r.json));
  }
  const summary = await call('GET', '/api/analytics/summary?platform=Instagram', undefined, token);
  const ig = summary.json.platforms.filter((x) => x.latest);
  assert.strictEqual(ig.length, 2, 'har account ki alag entry');
  assert.strictEqual(summary.json.totals.followers, 5900);
});

test('Cycle7 216/220/221: editor ready post badlay to review, due team ko, email chhupa', async () => {
  const editor = await register('editor7@test.pk');
  const invite = await call('POST', `/api/workspaces/${workspaceId}/invite`,
    { email: 'editor7@test.pk', role: 'editor' }, token);
  assert.strictEqual(invite.status, 201);
  const accept = await call('POST', `/api/workspaces/${workspaceId}/accept`,
    { token: invite.json.invite_token }, editor.token);
  assert.strictEqual(accept.status, 200);
  // Editor review post, admin ready kare
  const today = karachiToday();
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'Team post asal', date: today, time: '00:01',
      status: 'review', workspace_id: workspaceId }, editor.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  const ready = await call('PUT', `/api/posts/${post.json.id}`, { status: 'ready' }, token);
  assert.strictEqual(ready.json.status, 'ready');
  assert.strictEqual(ready.json.approved_by, userId);
  // Due list admin ko bhi dikhti hai (220)
  const due = await call('GET', '/api/posts/due', undefined, token);
  assert.ok(due.json.posts.some((p) => p.id === post.json.id));
  // Editor text badlay to dobara review, approved_by saaf (216)
  const edited = await call('PUT', `/api/posts/${post.json.id}`,
    { text: 'Team post badli hui' }, editor.token);
  assert.strictEqual(edited.json.status, 'review');
  assert.strictEqual(edited.json.approved_by, null);
  // Editor ko owner ki email poori nahi dikhti (221)
  const members = await call('GET', `/api/workspaces/${workspaceId}/members`, undefined, editor.token);
  const owner = members.json.members.find((m) => m.role === 'owner');
  assert.ok(owner.email.startsWith('•••@'), owner.email);
  const own = members.json.members.find((m) => m.email === 'editor7@test.pk');
  assert.ok(own, 'apni email apni dikhti hai');
});

test('Cycle7 219: owner account delete kare to workspace editor ko transfer', async () => {
  const owner = await register('owner7@test.pk');
  const member = await register('member7@test.pk');
  const ws = await call('GET', '/api/workspaces', undefined, owner.token);
  const wsId = ws.json.workspaces[0].id;
  const invite = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'member7@test.pk', role: 'admin' }, owner.token);
  await call('POST', `/api/workspaces/${wsId}/accept`,
    { token: invite.json.invite_token }, member.token);
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'Team ki post rehni chahiye', status: 'review',
      workspace_id: wsId }, owner.token);
  assert.strictEqual(post.status, 201);
  const del = await call('DELETE', '/api/auth/me', { password: 'password123' }, owner.token);
  assert.strictEqual(del.status, 200);
  const row = db.prepare('SELECT owner_id FROM workspaces WHERE id = ?').get(wsId);
  assert.ok(row, 'workspace zinda hai');
  assert.strictEqual(row.owner_id, member.user.id);
  const kept = db.prepare('SELECT text FROM posts WHERE id = ?').get(post.json.id);
  assert.ok(kept, 'team post bhi reh gayi');
});

test('Cycle7 217/218: recycle copy mein variants, queued claim unique', async () => {
  const today = karachiToday();
  db.prepare(`INSERT INTO social_connections
    (workspace_id, connected_by, provider, platform, handle, status, connected_at)
    VALUES (?, ?, 'bulkpublish', 'Instagram', '@pixel_2tech', 'connected', datetime('now'))`)
    .run(workspaceId, userId);
  const info = db.prepare(`INSERT INTO posts
    (user_id, platform, account, text, date, time, status, recycle, variants, history)
    VALUES (?, 'Instagram', '@pixel_2tech', 'Recycle wali', ?, '00:01', 'ready', 7, ?, ?)`)
    .run(userId, today, JSON.stringify({ 'X (Twitter)': 'chhoti shakl' }),
      JSON.stringify([{ at: today, what: 'Post bani' }]));
  const postId = Number(info.lastInsertRowid);
  // Asal publish ki jagah fetch stub: publishPost global fetch istemal karta hai
  const realFetch = global.fetch;
  global.fetch = bulkpublishFetch();
  try {
    const results = await runOnce(db, {
      BULKPUBLISH_API_KEY: 'test-key', BULKPUBLISH_OWNER_USER_ID: String(userId),
    });
    assert.ok(results.some((r) => r.postId === postId && r.state === 'published'),
      JSON.stringify(results));
  } finally { global.fetch = realFetch; }
  const copy = db.prepare(
    "SELECT * FROM posts WHERE text = 'Recycle wali' AND status = 'draft'").get();
  assert.ok(copy, 'recycle copy bani');
  assert.ok(String(copy.variants).includes('chhoti shakl'), 'variants saath gaye');
  assert.ok(JSON.parse(copy.history).some(h=>h.what==='Repeat draft created'));
  // Aik post ki do queued row nahi banti (claim rok)
  db.prepare("INSERT INTO publish_queue (user_id, post_id, due_at) VALUES (?, ?, ?)")
    .run(userId, copy.id, `${today} 09:00`);
  assert.throws(() => db.prepare(
    "INSERT INTO publish_queue (user_id, post_id, due_at) VALUES (?, ?, ?)")
    .run(userId, copy.id, `${today} 09:00`), /UNIQUE/);
});

test('Cycle7 222: provider doosray platform ka confirm kare to connected nahi', async () => {
  const db2 = openDb(':memory:');
  const app2 = createApp(db2, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY,
    fetchImpl: async () => ({
      ok: true, status: 200,
      json: async () => ({ ok: true, platform: 'TikTok', handle: '@pixel_2tech' }),
    }),
  });
  const srv = await new Promise((resolve) => {
    const s = app2.listen(0, () => resolve(s));
  });
  const base2 = `http://127.0.0.1:${srv.address().port}`;
  const call2 = async (method, p, body, tok) => {
    const res = await fetch(base2 + p, {
      method,
      headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, json: await res.json().catch(() => ({})) };
  };
  try {
    process.env.BULKPUBLISH_VERIFY_URL = 'https://verify.example.test/check';
    const reg = await call2('POST', '/api/auth/register',
      { email: 'verify7@test.pk', password: 'password123' });
    const start = await call2('POST', '/api/connections/start',
      { platform: 'Instagram', handle: '@pixel_2tech', provider: 'bulkpublish' }, reg.json.token);
    assert.strictEqual(start.status, 200, JSON.stringify(start.json));
    const done = await call2('POST', '/api/connections/complete',
      { connection_id: start.json.connection_id, state: start.json.state }, reg.json.token);
    assert.strictEqual(done.status, 409, 'platform mel nahi, connected nahi laga');
  } finally {
    delete process.env.BULKPUBLISH_VERIFY_URL;
    srv.close();
  }
});

test('Cycle7 tool smoke: dialog, inbox, calendar filter, share, auth buttons', () => {
  // Cycle 8 (123): JS app.js mein hai, smoke dono file parhta hai
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8')
    + fs.readFileSync(path.join(__dirname, '..', '..', 'app.js'), 'utf8');
  for (const id of ['ask-dialog', 'ask-input', 'inbox-list', 'in-platform', 'in-filter',
    'cal-workspace', 'share-dialog', 'share-comment']) {
    assert.ok(html.includes(`id="${id}"`), `${id} mojood hai`);
  }
  assert.ok(!/\bconfirm\(/.test(html), 'browser confirm nahi raha');
  assert.ok(!/\bprompt\(/.test(html), 'browser prompt nahi raha');
  const inline = (html.match(/style="/g) || []).length;
  assert.ok(inline <= 8, `inline style sirf dynamic walay (${inline})`);
  assert.ok(html.includes('forgotPassword') && html.includes('verifyEmailFlow'));
  assert.ok(html.includes('sharePostLink') && html.includes('editPostResult'));
  const site = fs.readFileSync(
    path.join(__dirname, '..', '..', 'website', 'index.html'), 'utf8');
  assert.ok(!site.includes('all 19 platform types'), 'website par ginati wala dawa nahi');
});
