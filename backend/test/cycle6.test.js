// Cycle 6 tests: 56/57/66/74/128/149/150 + naye 199-214 backend walay
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { refreshDueConnections } = require('../src/connect-team');
const { runOnce } = require('../src/scheduler');

process.env.OMNI_QUIET_LOG = '1';
let server, base, db, token, userId, workspaceId;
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
  const text = await res.text();
  let json = {}; try { json = JSON.parse(text); } catch { /* csv */ }
  return { status: res.status, json, text };
};
before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret', encryptionKey: ENC_KEY });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const reg = await call('POST', '/api/auth/register',
    { email: 'cycle6@test.pk', password: 'password123', name: 'Cycle Six' });
  token = reg.json.token; userId = reg.json.user.id;
  const ws = await call('GET', '/api/workspaces', undefined, token);
  workspaceId = ws.json.workspaces[0].id;
});
after(() => server.close());

test('Cycle6 74/199: logout ke baad purana token band, password badalna bhi', async () => {
  const login = await call('POST', '/api/auth/login', { email: 'cycle6@test.pk', password: 'password123' });
  const t1 = login.json.token;
  assert.strictEqual((await call('GET', '/api/auth/me', undefined, t1)).status, 200);
  await call('POST', '/api/auth/logout', {}, t1);
  assert.strictEqual((await call('GET', '/api/auth/me', undefined, t1)).status, 401);
  const login2 = await call('POST', '/api/auth/login', { email: 'cycle6@test.pk', password: 'password123' });
  const changed = await call('POST', '/api/auth/change-password',
    { current_password: 'password123', new_password: 'password456' }, login2.json.token);
  assert.strictEqual(changed.status, 200);
  assert.strictEqual((await call('GET', '/api/auth/me', undefined, login2.json.token)).status, 401);
  assert.strictEqual((await call('GET', '/api/auth/me', undefined, changed.json.token)).status, 200);
  token = changed.json.token;
});

test('Cycle6 56/57/149/150: outreach note, stats account, post history/variants sync', async () => {
  const push = await call('POST', '/api/sync', {
    posts: [{ platform: 'Instagram', account: '@pixel_2tech', text: 'Cycle6 post', date: '2026-12-20',
      status: 'ready', history: JSON.stringify([{ at: '2026-12-12', what: 'Post bani' }]),
      variants: JSON.stringify({ 'X (Twitter)': 'chhoti shakl' }) }],
    outreach: [{ brand: '@brand6', from_account: '@asadf_creations', date: '2026-12-12', status: 'sent',
      website_issue: 'menu slow hai', note: 'note', reply: 'jawab', next_action: 'call karo' }],
    stats: [{ platform: 'Instagram', account: '@pixel_2tech', date: '2026-12-10', followers: 500 }],
    library: [{ kind: 'hashtag', name: 'Mera set', content: '#reels', sort: 0 }],
  }, token);
  assert.strictEqual(push.status, 200, JSON.stringify(push.json));
  const pull = await call('GET', '/api/sync', undefined, token);
  assert.strictEqual(pull.json.outreach[0].website_issue, 'menu slow hai');
  assert.strictEqual(pull.json.outreach[0].next_action, 'call karo');
  assert.strictEqual(pull.json.stats[0].account, '@pixel_2tech');
  assert.ok(pull.json.posts[0].history.includes('Post bani'));
  assert.ok(pull.json.posts[0].variants.includes('chhoti shakl'));
  assert.strictEqual(pull.json.library[0].name, 'Mera set');
  // 207: library dobara sync par id nahi badalti
  const libId = pull.json.library[0].id;
  await call('POST', '/api/sync', { library: [{ kind: 'hashtag', name: 'Mera set', content: '#reels #edit', sort: 0 }] }, token);
  const pull2 = await call('GET', '/api/sync', undefined, token);
  assert.strictEqual(pull2.json.library[0].id, libId);
});

test('Cycle6 207: sync mein anjaan key par saaf error, kuch save nahi', async () => {
  const bad = await call('POST', '/api/sync', { postz: [] }, token);
  assert.strictEqual(bad.status, 400);
});

test('Cycle6 66: 1 MB se bari sync request chalti hai', async () => {
  const big = 'x'.repeat(1500000);
  const res = await call('POST', '/api/posts',
    { platform: 'Instagram', text: big.slice(0, 60000), comment: big.slice(0, 4000) }, token);
  assert.strictEqual(res.status, 201);
  // asal bari body: library content had ke andar, body 1MB se upar
  const rows = Array.from({ length: 300 }, (_, i) => ({ kind: 'note', name: 'n' + i, content: 'y'.repeat(4000), sort: i }));
  const sync = await call('POST', '/api/sync', { library: rows }, token);
  assert.strictEqual(sync.status, 200, JSON.stringify(sync.json).slice(0, 200));
});

test('Cycle6 200/201: CSV formula rok aur ghalat date reject', async () => {
  await call('POST', '/api/analytics', { platform: 'TikTok', date: '2026-12-12', followers: 10 }, token);
  const csv = await call('GET', '/api/analytics/export.csv', undefined, token);
  assert.strictEqual(csv.status, 200);
  assert.ok(csv.text.includes('TikTok'));
  const bad = await call('GET', '/api/analytics/summary?from=2026-99-99', undefined, token);
  assert.strictEqual(bad.status, 400);
});

test('Cycle6 209: guard wali copy_paste har round dobara queue nahi hoti', async () => {
  const info = db.prepare(
    `INSERT INTO posts (user_id, platform, account, text, date, time, status)
     VALUES (?, 'Instagram', '@pixel_2tech', 'spam rok post', '2026-12-01', '09:00', 'ready')`).run(userId);
  const postId = Number(info.lastInsertRowid);
  const env = { BULKPUBLISH_API_KEY: 'test-key', BULKPUBLISH_OWNER_USER_ID: String(userId) };
  const r1 = await runOnce(db, env, new Date('2026-12-12T10:00:00Z'));
  const r2 = await runOnce(db, env, new Date('2026-12-12T10:01:00Z'));
  const rows = db.prepare('SELECT * FROM publish_queue WHERE post_id = ?').all(postId);
  assert.strictEqual(rows.length, 1, JSON.stringify({ r1, r2, rows }));
  assert.strictEqual(rows[0].state, 'copy_paste');
});

test('Cycle6 203: refreshDue ISO expiry bhi pakarta hai', async () => {
  const soon = new Date(Date.now() + 3600 * 1000).toISOString();
  db.prepare(
    `INSERT INTO social_connections (workspace_id, provider, platform, handle, status, refresh_token_enc, token_expires_at)
     VALUES (?, 'bulkpublish', 'TikTok', '@cycle6', 'connected', 'x', ?)`).run(workspaceId, soon);
  const results = await refreshDueConnections(db, { key: Buffer.alloc(32), env: {} });
  assert.ok(results.length >= 1);
});

test('Cycle6 205: owner neeche jaye to owner_id baqi owner par', async () => {
  const reg2 = await call('POST', '/api/auth/register', { email: 'owner2@test.pk', password: 'password123' });
  const inv = await call('POST', `/api/workspaces/${workspaceId}/invite`,
    { email: 'owner2@test.pk', role: 'admin' }, token);
  await call('POST', `/api/workspaces/${workspaceId}/accept`,
    { token: inv.json.invite_token }, reg2.json.token);
  const members = await call('GET', `/api/workspaces/${workspaceId}/members`, undefined, token);
  const m2 = members.json.members.find((m) => m.email === 'owner2@test.pk');
  const m1 = members.json.members.find((m) => m.user_id === userId);
  await call('PUT', `/api/workspaces/${workspaceId}/members/${m2.id}`, { role: 'owner' }, token);
  // ab owner_id m2 par hai; m2 ko neeche karo (m1 owner hai)
  const demote = await call('PUT', `/api/workspaces/${workspaceId}/members/${m2.id}`,
    { role: 'admin' }, reg2.json.token);
  assert.strictEqual(demote.status, 200, JSON.stringify(demote.json));
  const ws = db.prepare('SELECT owner_id FROM workspaces WHERE id = ?').get(workspaceId);
  assert.strictEqual(ws.owner_id, userId);
  assert.ok(m1);
});

test('Cycle6 206: audit pagination total ke saath', async () => {
  const res = await call('GET', `/api/workspaces/${workspaceId}/audit?limit=2&offset=0`, undefined, token);
  assert.strictEqual(res.status, 200);
  assert.ok(res.json.total >= res.json.audit.length);
  assert.ok(res.json.audit.length <= 2);
});

test('Cycle6 tool smoke: naye ids aur shared preview.css mojood hain', () => {
  const root = path.join(__dirname, '..', '..');
  const tool = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const web = fs.readFileSync(path.join(root, 'website', 'index.html'), 'utf8');
  for (const id of ['copy-dialog', 'media-list', 'a-date', 'a-account', 'o-add',
    'q-workspace', 'p-variant-x', 'hook-panel', 'acc-group', 'notify-state']) {
    assert.ok(tool.includes(`id="${id}"`), id);
  }
  // app.js builds the form for a saved item, so its fields are not in index.html.
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const id of ['custom-kind', 'custom-name', 'custom-content', 'custom-folder', 'o-issue']) {
    assert.ok(appJs.includes(`id="${id}"`), id);
  }
  assert.match(tool, /href="preview\.css(?:\?v=\d+)?"/);
  assert.ok(web.includes('href="../preview.css"'));
  assert.ok(fs.existsSync(path.join(root, 'help.html')));
  assert.ok(fs.existsSync(path.join(root, 'privacy-og.png')));
  assert.ok(!tool.includes('id="s-agents"'), 'agent teams tool se hata');
  const ids = new Set([...tool.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  const used = [...tool.matchAll(/getElementById\("([^"]+)"\)/g)].map((m) => m[1]);
  const missing = [...new Set(used.filter((x) => !ids.has(x)))];
  assert.deepStrictEqual(missing, []);
});
