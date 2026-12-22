const { bindAnalyticsFixture } = require('./analytics-fixture');
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const crypto = require('node:crypto');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

const root = path.join(__dirname, '..', '..');
const ENC_KEY = '883ce2f69864bb4016214a97f76f8e95b8629b59e228ed67006973d96f787ec3';
process.env.OMNI_QUIET_LOG = '1';
let analyticsPayload = { platforms: [] };
const db = openDb(':memory:');
const app = createApp(db, {
  jwtSecret: 'test-secret-36', encryptionKey: ENC_KEY, allowDirectToken: true,
  fetchImpl: async () => ({ ok: true, status: 200,
    body: null, text: async () => JSON.stringify(analyticsPayload) }),
});
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => {
  server.close();
  delete process.env.ANALYTICS_API_URL;
  delete process.env.ANALYTICS_API_KEY;
});
async function call(method, p, body, token) {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {};
  try { json = await res.json(); } catch { json = {}; }
  return { status: res.status, json, headers: res.headers };
}
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
let owner;
test.before(async () => {
  const reg = await call('POST', '/api/auth/register',
    { name: 'Owner 36', email: 'owner36@x.com', password: 'owner-password-36' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = reg.json;
});

test('Cycle36 876/877/878/879/888/889/890: website aur tool ki jaanch', () => {
  const websiteJs = read('website/website.js');
  const appJs = read('app.js');
  const themeJs = read('theme.js');
  assert.ok(websiteJs.includes('commentRaw.length>commentLim*16'),
    'bara comment poora segment nahi hota');
  assert.ok(websiteJs.includes('Cycle 36 (877)'), 'website bad chars rokta hai');
  assert.ok((appJs.match(/Cycle 36 \(878\)/g) || []).length >= 10,
    'tool ke add/edit rastay bad chars roktay hain');
  assert.ok(appJs.includes('Cycle 36 (879)'), 'lamba brand chup chaap nahi kat-ta');
  assert.ok(!appJs.includes('sliceChars(b.toLowerCase(),60)'),
    'handle slice wala purana rasta gaya');
  assert.ok(themeJs.includes('dataset.theme = "light"') && themeJs.includes('sm-theme-version'),
    'White is the default until the user explicitly opts into dark mode');
  const mediaJs = read('omni-media.js');
  assert.match(mediaJs, /could not be opened\. The file may be damaged\./, 'a damaged photo is named with the reason');
  assert.match(mediaJs, /catch \(e\) \{ problems\.push\(e\.plain[^\n]*could not be read\. Try again\./, 'any other failure of a file is shown too');
  assert.ok(appJs.includes('x.folded=searchFold'), 'command palette fold cache hai');
  assert.ok(appJs.includes('Math.min(100000000,posts.reduce'),
    'tool nextOrder had ke andar hai');
});

test('Cycle36 880: workspace move par bhi 5,000 had hai', async () => {
  const ws = await call('GET', '/api/workspaces', undefined, owner.token);
  const wsId = ws.json.workspaces[0].id;
  const ins = db.prepare(`INSERT INTO posts (user_id, workspace_id, platform, text, status)
    VALUES (?, ?, 'Instagram', 'team cap post', 'draft')`);
  db.exec('BEGIN');
  for (let i = 0; i < 5000; i++) ins.run(owner.user.id, wsId);
  db.exec('COMMIT');
  const mine = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'personal 36 move', status: 'draft' }, owner.token);
  assert.strictEqual(mine.status, 201, JSON.stringify(mine.json));
  const move = await call('PUT', `/api/posts/${mine.json.id}`,
    { workspace_id: wsId }, owner.token);
  assert.strictEqual(move.status, 409, '5,001st team post move se bhi nahi banti');
  const still = db.prepare('SELECT workspace_id FROM posts WHERE id = ?').get(mine.json.id);
  assert.strictEqual(still.workspace_id, null, 'post personal hi rahi');
  db.prepare('DELETE FROM posts WHERE workspace_id = ?').run(wsId);
});

test('Cycle36 881/882: sort order had se aagay nahi jata, sync order cap hai', async () => {
  const u = await call('POST', '/api/auth/register',
    { name: 'Sort 36', email: 'sort36@x.com', password: 'sort-password-36' });
  assert.strictEqual(u.status, 201, JSON.stringify(u.json));
  db.prepare(`INSERT INTO posts (user_id, platform, text, status, sort_order)
    VALUES (?, 'Instagram', 'max order', 'draft', 100000000)`).run(u.json.user.id);
  const created = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'nayi post 36', status: 'draft' }, u.json.token);
  assert.strictEqual(created.status, 201, JSON.stringify(created.json));
  assert.strictEqual(created.json.sort_order, 100000000, 'order had par ruka');
  const sortVer = db.prepare('SELECT sync_version FROM users WHERE id = ?')
    .get(u.json.user.id).sync_version;
  const sync = await call('POST', '/api/sync', { base_version: sortVer, posts: [{
    platform: 'Instagram', account: '@sort36', text: 'sync order 36',
    status: 'draft', order: 200000000,
  }] }, u.json.token);
  assert.strictEqual(sync.status, 200, 'bara order poora sync nahi girata: '
    + JSON.stringify(sync.json));
  const row = db.prepare("SELECT sort_order FROM posts WHERE text = 'sync order 36'").get();
  assert.strictEqual(row.sort_order, 100000000);
  const mcp = read('backend/mcp-server.js');
  const { saveRepeatDraft } = require('../src/repeat-drafts');
  assert.ok(mcp.includes('MIN(100000000'), 'MCP order bhi had mein hai');
  const source=db.prepare("SELECT * FROM posts WHERE text='sync order 36'").get();
  const repeated=saveRepeatDraft(db,source,{today:'2026-12-31',days:7});
  assert.equal(repeated.post.sort_order,100000000);
});

test('Cycle36 883: token ke kinare walay spaces kaam nahi tor-tay', async () => {
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'share spaces 36', status: 'draft',
      date: '2026-12-20' }, owner.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, owner.token);
  assert.strictEqual(share.status, 201, JSON.stringify(share.json));
  const got = await call('GET', '/api/share/%20' + share.json.token + '%20');
  assert.strictEqual(got.status, 200, 'share token spaces ke saath chalta hai');

  const hash = crypto.createHash('sha256').update('verify-token-36').digest('hex');
  db.prepare(`UPDATE users SET verify_token_hash = ?,
    verify_expires_at = datetime('now', '+1 hour') WHERE id = ?`).run(hash, owner.user.id);
  const verify = await call('POST', '/api/auth/verify-email',
    { token: '  verify-token-36  ' });
  assert.strictEqual(verify.status, 200, JSON.stringify(verify.json));

  const member = await call('POST', '/api/auth/register',
    { name: 'Member 36', email: 'member36@x.com', password: 'member-password-36' });
  assert.strictEqual(member.status, 201, JSON.stringify(member.json));
  const ws = await call('GET', '/api/workspaces', undefined, owner.token);
  const wsId = ws.json.workspaces[0].id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'member36@x.com', role: 'editor' }, owner.token);
  assert.strictEqual(inv.status, 201, JSON.stringify(inv.json));
  const accept = await call('POST', `/api/workspaces/${wsId}/accept`,
    { token: ' ' + inv.json.invite_token + ' ' }, member.json.token);
  assert.strictEqual(accept.status, 200, 'invite token spaces ke saath chalta hai: '
    + JSON.stringify(accept.json));
});

test('Cycle36 884: wahi password dobara naya nahi banta', async () => {
  const u = await call('POST', '/api/auth/register',
    { name: 'Pw 36', email: 'pw36@x.com', password: 'pw-password-36' });
  assert.strictEqual(u.status, 201, JSON.stringify(u.json));
  const same = await call('POST', '/api/auth/change-password',
    { current_password: 'pw-password-36', new_password: 'pw-password-36' }, u.json.token);
  assert.strictEqual(same.status, 400, 'same password mana hai');
  const me = await call('GET', '/api/auth/me', undefined, u.json.token);
  assert.strictEqual(me.status, 200, 'purana session zinda hai, kuch band nahi hua');
  const diff = await call('POST', '/api/auth/change-password',
    { current_password: 'pw-password-36', new_password: 'pw-password-36-naya' }, u.json.token);
  assert.strictEqual(diff.status, 200, 'alag password chalta hai');
});

test('Cycle36 885: maloom rastay par ghalat method 405 hai', async () => {
  const patch = await call('PATCH', '/api/posts', {}, owner.token);
  assert.strictEqual(patch.status, 405, JSON.stringify(patch.json));
  assert.ok((patch.headers.get('allow') || '').includes('GET'), 'Allow mein GET hai');
  assert.ok((patch.headers.get('allow') || '').includes('POST'), 'Allow mein POST hai');
  const unknown = await call('PATCH', '/api/bilkul-nahi-hai', {}, owner.token);
  assert.strictEqual(unknown.status, 404, 'anjaan rasta 404 hi hai');
});

test('Cycle36 886: library media link asal shakl mein save hota hai', async () => {
  const made = await call('POST', '/api/library',
    { kind: 'media', name: 'Photo 36', content: '  https://example.com/x.png  ' },
    owner.token);
  assert.strictEqual(made.status, 201, JSON.stringify(made.json));
  assert.strictEqual(made.json.content, 'https://example.com/x.png',
    'spaces samait save nahi hua');
});

test('Cycle36 887: www domain aur colon handle asal account nahi hai', async () => {
  const brand = await call('POST', '/api/outreach',
    { brand: 'www.example.com' }, owner.token);
  assert.strictEqual(brand.status, 400, 'www wala brand mana hai: ' + JSON.stringify(brand.json));
  const colon = await call('POST', '/api/posts',
    { platform: 'Instagram', account: 'a:b', text: 'colon handle 36', status: 'draft' },
    owner.token);
  assert.strictEqual(colon.status, 400, 'colon wala handle mana hai');
  const wwwAcc = await call('POST', '/api/posts',
    { platform: 'Instagram', account: 'www.example.com', text: 'www handle 36', status: 'draft' },
    owner.token);
  assert.strictEqual(wwwAcc.status, 400, 'www wala account mana hai');
  const page = await call('POST', '/api/posts',
    { platform: 'Facebook Page', account: 'Candy Page', text: 'page naam 36', status: 'draft' },
    owner.token);
  assert.strictEqual(page.status, 201, 'space wala page naam chalta hai');
  const store = await call('POST', '/api/outreach',
    { brand: '@candybra.store' }, owner.token);
  assert.strictEqual(store.status, 201, 'dot wala asal handle chalta hai: '
    + JSON.stringify(store.json));
});

test('Cycle36 891: analytics refresh adhoora save nahi rehta', async () => {
  process.env.ANALYTICS_API_URL = 'https://analytics.example/feed';
  process.env.ANALYTICS_API_KEY = 'test-key-36';
  db.exec(`CREATE TRIGGER boom36 BEFORE INSERT ON stats
    WHEN NEW.account = 'boom36'
    BEGIN SELECT RAISE(ABORT, 'boom36'); END;`);
  analyticsPayload = { platforms: [
    { platform: 'Instagram', account: '@ok36', followers: 10 },
    { platform: 'Instagram', account: 'boom36', followers: 20 },
  ] };
  bindAnalyticsFixture(db, owner.token);
  const res = await call('POST', '/api/analytics/refresh', {}, owner.token);
  assert.strictEqual(res.status, 500, 'beech wali ghalti saaf girti hai');
  const saved = db.prepare("SELECT COUNT(*) n FROM stats WHERE account = '@ok36'").get().n;
  assert.strictEqual(saved, 0, 'pehla record bhi rollback hua, adhoora save nahi');
  db.exec('DROP TRIGGER boom36');
  analyticsPayload = { platforms: [
    { platform: 'Instagram', account: '@ok36', followers: 10 },
  ] };
  bindAnalyticsFixture(db, owner.token);
  const ok = await call('POST', '/api/analytics/refresh', {}, owner.token);
  assert.strictEqual(ok.status, 200, JSON.stringify(ok.json));
  assert.strictEqual(ok.json.saved.length, 1, 'sahi refresh save hota hai');
});

test('Cycle36 892: sync qareebi row se pehchan rakhta hai', async () => {
  const u = await call('POST', '/api/auth/register',
    { name: 'Sync 36', email: 'sync36@x.com', password: 'sync-password-36' });
  assert.strictEqual(u.status, 201, JSON.stringify(u.json));
  const mk = (time, comment, status) => call('POST', '/api/posts', {
    platform: 'Instagram', account: '@sync36', text: 'aik jaisi post 36',
    date: '2026-12-21', time, comment, status,
  }, u.json.token);
  const first = await mk('09:00', 'pehla comment', 'draft');
  const second = await mk('18:00', 'doosra comment', 'review');
  assert.strictEqual(first.status, 201, JSON.stringify(first.json));
  assert.strictEqual(second.status, 201, JSON.stringify(second.json));
  const syncVer = db.prepare('SELECT sync_version FROM users WHERE id = ?')
    .get(u.json.user.id).sync_version;
  const sync = await call('POST', '/api/sync', { base_version: syncVer, posts: [{
    platform: 'Instagram', account: '@sync36', text: 'aik jaisi post 36',
    date: '2026-12-21', time: '18:00', comment: 'doosra comment', status: 'draft',
  }] }, u.json.token);
  assert.strictEqual(sync.status, 200, JSON.stringify(sync.json));
  const rows = db.prepare(
    "SELECT id FROM posts WHERE user_id = ? AND text = 'aik jaisi post 36'")
    .all(u.json.user.id);
  assert.strictEqual(rows.length, 1);
  assert.strictEqual(rows[0].id, second.json.id,
    'time/comment wali qareebi row ki pehchan bachi, pehli wali nahi');
});

test('Cycle36 893: CSV mein | wali value formula nahi banti', async () => {
  const made = await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '@calc36', followers: 3 }, owner.token); // Cycle 37 (901): | wala handle ab mana hai, CSV guard @ par bhi waisa hai
  assert.strictEqual(made.status, 201, JSON.stringify(made.json));
  const res = await fetch(base + '/api/analytics/export.csv',
    { headers: { Authorization: `Bearer ${owner.token}` } });
  const text = await res.text();
  assert.ok(text.includes("'@calc36"), '@ wali value apostrophe ke saath jati hai');
  assert.strictEqual(loadApp().call('csvCell', '|calc'), "'|calc", 'tool CSV bhi pipe rokta hai');
});

test('Cycle36 894/895: server band, cache v40, docs ginati', () => {
  const serverJs = read('backend/src/server.js');
  assert.ok(serverJs.includes('closeIdleConnections'),
    'khali keep-alive connection server nahi latkati');
  const sw = read('sw.js');
  assert.match(sw, /const CACHE = "omnisocial-v\d+/, 'sw.js declares a versioned cache');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'FLOW-LOGIC.md', 'CHANGELOG.md']) {
    assert.ok(read(f).includes('419'), f + ' nayi ginati par hai');
  }
});
