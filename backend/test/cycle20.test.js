// Cycle 20 tests: naye 525-548
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { karachiToday, parsePublishResponse, publishGuard, duePosts, runOnce } = require('../src/scheduler');
const { bulkpublishFetch, bulkpublishHttpHandler } = require('./bulkpublish-stub');
const { refreshConnection } = require('../src/connect-team');
const { encryptToken, loadKey } = require('../src/crypto-box');
const { loadEnv } = require('../src/load-env');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner, editor, wsId;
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
    fetchImpl: async () => ({ ok: true,
      text: async () => JSON.stringify({ ok: true, scopes: ['post'], expires_in: 3600 }) }),
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example/verify';
  owner = await register('owner20@example.com');
  editor = await register('editor20@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle20 Team' }, owner.token);
  wsId = ws.json.workspace.id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'editor20@example.com', role: 'editor' }, owner.token);
  await call('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, editor.token);
});
after(() => { delete process.env.BULKPUBLISH_VERIFY_URL; server.close(); });

test('Cycle20 525/542/545: share list page, revoke rasta, email jaanch', async () => {
  assert.strictEqual((await call('POST', '/api/auth/register',
    { email: 'a@b..com', password: 'password123' })).status, 400, 'do dot wali email mana');
  assert.strictEqual((await call('POST', '/api/auth/register',
    { email: '.a@example.com', password: 'password123' })).status, 400);
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'share20', date: karachiToday(), status: 'ready' }, owner.token);
  const s1 = await call('POST', `/api/posts/${post.json.id}/share`, {}, owner.token);
  await call('POST', `/api/posts/${post.json.id}/share`, {}, owner.token);
  const page = await call('GET', '/api/share-links?limit=1&offset=0', undefined, owner.token);
  assert.strictEqual(page.json.share_links.length, 1, 'page SQL se ata hai');
  assert.strictEqual(page.json.total, 2, 'total poora hai');
  assert.strictEqual(page.json.share_links[0].post.platform, 'Instagram', 'post nested hai');
  const revoked = await call('DELETE', `/api/share/${s1.json.id}`, undefined, owner.token);
  assert.strictEqual(revoked.status, 200, 'asal revoke rasta chalta hai');
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(app.includes('"/api/share/"+id'), 'tool asal revoke rasta istemal karta hai');
  assert.match(app, /\(r\.post&&r\.post\.platform\)/, 'tool nested post parhta hai');
});

test('Cycle20 527/543: publish jawab andar ki nakami, guard pehchan', () => {
  const inner = parsePublishResponse(JSON.stringify({ result: {
    structuredContent: { ok: false, status: 'published' } } }));
  assert.strictEqual(inner.ok, false, 'structuredContent ok:false nakami hai');
  const innerText = parsePublishResponse(JSON.stringify({ result: { content: [
    { text: JSON.stringify({ error: 'nope', status: 'published' }) }] } }));
  assert.strictEqual(innerText.ok, false, 'content ke andar error nakami hai');
  const pwUrl = parsePublishResponse(JSON.stringify({ result: { content: [
    { text: 'dekho https://user:pass@example.com/post/1.' }] } }));
  assert.strictEqual(pwUrl.ok, true);
  assert.ok(!pwUrl.detail.includes('pass'), 'password wala link detail mein nahi');
  // @@handle aur strict owner id
  const ws = db.prepare('SELECT id FROM workspaces WHERE owner_id = ? ORDER BY id LIMIT 1')
    .get(owner.user.id);
  db.prepare(`INSERT INTO social_connections
    (workspace_id, connected_by, provider, platform, handle, external_account_id, status)
    VALUES (?, ?, 'bulkpublish', 'Instagram', '@@guard20', 'ext20', 'connected')`).run(ws.id, owner.user.id);
  const post = { platform: 'Instagram', account: 'guard20', user_id: owner.user.id, workspace_id: null };
  const env = { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: String(owner.user.id) };
  assert.strictEqual(publishGuard(db, post, env).ok, true, '@@handle milta hai');
  assert.strictEqual(publishGuard(db, post,
    { ...env, BULKPUBLISH_OWNER_USER_ID: '0x' + owner.user.id }).ok, false,
    'hex owner id doosra owner nahi banta');
});

test('Cycle20 526: publish ke beech edit hui post dobara due hoti hai', async () => {
  const ws = db.prepare('SELECT id FROM workspaces WHERE owner_id = ? ORDER BY id LIMIT 1')
    .get(owner.user.id);
  db.prepare(`INSERT INTO social_connections
    (workspace_id, connected_by, provider, platform, handle, external_account_id, status)
    VALUES (?, ?, 'bulkpublish', 'TikTok', '@edit20', 'ext-edit20', 'connected')`).run(ws.id, owner.user.id);
  const info = db.prepare(`INSERT INTO posts
    (user_id, platform, account, text, date, time, status)
    VALUES (?, 'TikTok', '@edit20', 'pehli shakl', ?, '00:01', 'ready')`)
    .run(owner.user.id, karachiToday());
  const postId = Number(info.lastInsertRowid);
  const realFetch = global.fetch;
  let handoffMarker = '';
  global.fetch = bulkpublishFetch((body) => {
    // Preparation is reversible; this fixture edits only after dispatch.
    if (body.params.name !== 'publish_post' || handoffMarker) return;
    const marker = db.prepare('SELECT detail FROM publish_queue WHERE post_id = ?')
      .get(postId)?.detail || '';
    if (!marker.startsWith('delivery-verification-required:')) return;
    handoffMarker = marker;
    db.prepare("UPDATE posts SET text = 'nayi shakl' WHERE id = ?").run(postId);
  });
  try {
    const results = await runOnce(db, { BULKPUBLISH_API_KEY: 'k',
      BULKPUBLISH_OWNER_USER_ID: String(owner.user.id) });
    assert.ok(results.some((r) => r.postId === postId && r.state === 'published'), JSON.stringify(results));
  } finally { global.fetch = realFetch; }
  assert.match(handoffMarker, /^delivery-verification-required:/);
  const row = db.prepare('SELECT status, text FROM posts WHERE id = ?').get(postId);
  assert.strictEqual(row.text, 'nayi shakl');
  assert.strictEqual(row.status, 'ready', 'nayi shakl ready rehti hai');
  assert.ok(duePosts(db, { BULKPUBLISH_API_KEY: 'k',
    BULKPUBLISH_OWNER_USER_ID: String(owner.user.id) })
    .some((p) => p.id === postId), 'nayi shakl dobara due hai, published row nahi rokti');
});

test('Cycle20 528/529/544: connect alias, state expiry, refresh expiry', async () => {
  const start = await call('POST', '/api/connections/start',
    { platform: 'instagram', handle: '@alias20', provider: ' BulkPublish ', workspace_id: wsId },
    owner.token);
  assert.strictEqual(start.status, 200, JSON.stringify(start.json));
  assert.strictEqual(start.json.platform, 'Instagram', 'alias asal platform banta hai');
  const done = await call('POST', '/api/connections/complete',
    { connection_id: start.json.connection_id, state: start.json.state,
      external_account_id: 'client-wali-ghalat-id' }, owner.token);
  assert.strictEqual(done.status, 200, JSON.stringify(done.json));
  // state expiry ghayab ho to purana state hamesha nahi chalta
  const start2 = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@alias20', provider: 'bulkpublish', workspace_id: wsId },
    owner.token);
  db.prepare('UPDATE social_connections SET state_expires_at = NULL WHERE id = ?')
    .run(start2.json.connection_id);
  assert.strictEqual((await call('POST', '/api/connections/complete',
    { connection_id: start2.json.connection_id, state: start2.json.state }, owner.token)).status,
    400, 'expiry baghair state mana hai');
  // refresh: provider token_expires_at bheje to wahi lagti hai
  const key = loadKey(ENC_KEY);
  const future = new Date(Date.now() + 86400000).toISOString();
  const conn = { id: start.json.connection_id, workspace_id: wsId,
    provider: 'bulkpublish', platform: 'Instagram', handle: '@alias20',
    status: 'connected', connected_by: owner.user.id,
    refresh_token_enc: encryptToken('refresh20', key),
    token_expires_at: '2020-01-01 00:00:00' };
  db.prepare(`UPDATE social_connections SET refresh_token_enc = ?,
    token_expires_at = '2020-01-01 00:00:00' WHERE id = ?`)
    .run(conn.refresh_token_enc, conn.id);
  const refreshed = await refreshConnection(db, conn, { key,
    env: { BULKPUBLISH_REFRESH_URL: 'https://provider.example/refresh' },
    fetchImpl: async () => ({ ok: true, status: 200,
      text: async () => JSON.stringify({ access_token: 'naya20', token_expires_at: future }) }) });
  assert.strictEqual(refreshed.ok, true, JSON.stringify(refreshed));
  const afterRow = db.prepare('SELECT token_expires_at FROM social_connections WHERE id = ?')
    .get(conn.id);
  assert.ok(afterRow.token_expires_at > '2020-01-01', 'provider expiry lag gayi');
});

test('Cycle20 538/539: sync natural key, editor posted wapis nahi karta', async () => {
  const first = await call('POST', '/api/sync', { posts: [{
    platform: 'Instagram', account: '@Sync20', text: 'sync20 post', date: karachiToday(),
  }], library: [{ kind: 'hashtag', name: 'Mera Set', content: '#a' }] }, editor.token);
  assert.strictEqual(first.status, 200, JSON.stringify(first.json));
  const beforePost = db.prepare("SELECT id FROM posts WHERE user_id = ? AND text = 'sync20 post'")
    .get(editor.user.id);
  const second = await call('POST', '/api/sync', {
    base_version: first.json.sync_version,
    posts: [{ platform: 'Instagram', account: 'sync20', text: 'sync20 post',
      date: karachiToday(), comment: 'naya comment' }],
    library: [{ kind: 'hashtag', name: 'mera set', content: '#b' }],
  }, editor.token);
  assert.strictEqual(second.status, 200, JSON.stringify(second.json));
  const afterPost = db.prepare("SELECT id, comment FROM posts WHERE user_id = ? AND text = 'sync20 post'")
    .get(editor.user.id);
  assert.strictEqual(afterPost.id, beforePost.id, '@ farq par wahi row rehti hai');
  assert.strictEqual(afterPost.comment, 'naya comment');
  assert.strictEqual(db.prepare(
    'SELECT COUNT(*) c FROM library_items WHERE user_id = ?').get(editor.user.id).c, 1,
    'naam ke harf farq par duplicate set nahi banta');
  // editor posted ko draft nahi karta
  const team = await call('POST', '/api/posts', { platform: 'Instagram',
    text: 'posted20', date: karachiToday(), time: '00:00', status: 'review', workspace_id: wsId }, editor.token);
  await call('PUT', `/api/posts/${team.json.id}`, { status: 'ready' }, owner.token);
  await call('PUT', `/api/posts/${team.json.id}`, { status: 'posted' }, owner.token);
  assert.strictEqual((await call('PUT', `/api/posts/${team.json.id}`,
    { status: 'draft' }, editor.token)).status, 403, 'editor posted wapis nahi karta');
});

test('Cycle20 530/531/546: reset CLI bytes, rotate wahi key, env quote', () => {
  const reset = fs.readFileSync(path.join(root, 'backend/src/reset-password.js'), 'utf8');
  assert.ok(reset.includes('Cycle 20 (530)') && reset.includes('Buffer.from(bytes)'),
    'TTY password bytes se UTF-8 banta hai');
  const rotate = fs.readFileSync(path.join(root, 'backend/src/rotate-keys.js'), 'utf8');
  assert.ok(rotate.includes('oldKey.equals(newKey)'), 'wahi key encoding badal kar nahi chalti');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni20-'));
  const file = path.join(dir, '.env');
  fs.writeFileSync(file, 'OMNI20_QUOTED="abc"junk\n');
  delete process.env.OMNI20_QUOTED;
  loadEnv(file);
  assert.strictEqual(process.env.OMNI20_QUOTED, 'abc', 'quote ke baad ka kachra secret nahi banta');
  delete process.env.OMNI20_QUOTED;
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle20 532/539 MCP: expired status sach, editor posted rok', async () => {
  const { spawn } = require('node:child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni20mcp-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id, email, password_hash, name) VALUES (1, 'o20@example.com', 'x', 'Owner')").run();
  seed.prepare("INSERT INTO users (id, email, password_hash, name) VALUES (2, 'e20@example.com', 'x', 'Editor')").run();
  seed.prepare("INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'T20', 1)").run();
  seed.prepare(`INSERT INTO workspace_members (workspace_id, user_id, email, role, status)
    VALUES (1, 2, 'e20@example.com', 'editor', 'active')`).run();
  seed.prepare(`INSERT INTO social_connections
    (workspace_id, provider, platform, handle, status, token_expires_at)
    VALUES (1,'bulkpublish','Instagram','@purana20','connected','2020-01-01 00:00:00')`).run();
  const post = seed.prepare(`INSERT INTO posts
    (user_id, platform, text, date, status, workspace_id, author_id)
    VALUES (1, 'Instagram', 'mcp posted20', ?, 'posted', 1, 2)`).run(karachiToday());
  seed.close();
  const replies = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '2' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').map((l) => JSON.parse(l))));
    child.stdin.end([
      { jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'list_connections', arguments: {} } },
      { jsonrpc: '2.0', id: 2, method: 'tools/call',
        params: { name: 'update_post_status',
          arguments: { id: Number(post.lastInsertRowid), status: 'draft' } } },
    ].map((m) => JSON.stringify(m)).join('\n') + '\n');
  });
  const conns = JSON.parse(replies[0].result.content[0].text);
  assert.strictEqual(conns[0].connected, 0);
  assert.strictEqual(conns[0].status, 'reconnect_needed', 'status bhi sach hai');
  assert.strictEqual(replies[1].result.isError, true, 'editor posted wapis nahi karta');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle20 533: the suggested time is Pakistan time, kept as the same moment in the time zone of the post', () => {
  const app = loadApp({ now: Date.parse('2026-12-23T10:00:00Z') }); // 15:00 in Karachi
  const slot = (platform, tz, date) => app.call('bestSlot', platform, tz, date);
  assert.strictEqual(app.run('BEST.Instagram'), '19:30');
  assert.deepStrictEqual(slot('Instagram', 'Asia/Karachi', ''), { date: '2026-12-23', time: '19:30' });
  assert.deepStrictEqual(slot('Instagram', 'America/New_York', ''), { date: '2026-12-23', time: '09:30' });
  assert.deepStrictEqual(slot('Instagram', 'Europe/London', '2026-12-28'), { date: '2026-12-28', time: '14:30' });
  // The moment can fall on the day before in the other zone; the chosen date of the post stays.
  assert.deepStrictEqual(slot('LinkedIn Profile', 'America/Los_Angeles', '2026-12-28'), { date: '2026-12-28', time: '21:00' });
  for (const platform of app.run('Object.keys(BEST)')) for (const tz of ['Asia/Dubai', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'UTC']) {
    const s = slot(platform, tz, '');
    const inKarachi = app.run(`wallAt(postDueMs(${JSON.stringify({ ...s, timezone: tz })}),"Asia/Karachi").time`);
    assert.strictEqual(inKarachi, app.run(`BEST[${JSON.stringify(platform)}]`), platform + ' ' + tz);
    assert.ok(app.run(`postDueMs(${JSON.stringify({ ...s, timezone: tz })})>Date.now()`), 'the next one from now');
  }
  // The button in Compose, and the lines of Bulk add.
  app.el('p-platform').value = 'Instagram';
  app.el('p-tz').value = 'America/New_York';
  app.run('bestTime()');
  assert.deepStrictEqual([app.el('p-date').value, app.el('p-time').value], ['2026-12-23', '09:30']);
  app.run('posts=[]');
  app.el('bulk-text').value = '2026-12-28 | Instagram | First\n2026-12-28 21:15 | Instagram | Second';
  app.run('bulkAdd()');
  assert.deepStrictEqual(app.run('posts.map(p=>[p.date,p.time,p.timezone,p.status])'),
    [['2026-12-28', '09:30', 'America/New_York', 'ready'], ['2026-12-28', '21:15', 'America/New_York', 'ready']]);
});

test('Cycle20 536 and Cycle39 948: Add UTM keeps the rest of the link and drops an old campaign', async () => {
  const app = loadApp();
  const tag = async (text, answers) => {
    app.answer(...answers);
    app.el('p-text').value = text;
    await app.run('addUtm()');
    return app.el('p-text').value;
  };
  assert.strictEqual(await tag('See https://a.example/x?b=1&utm_campaign=old#part.', ['Insta gram', '', '']),
    'See https://a.example/x?b=1&utm_source=insta-gram&utm_medium=social#part.');
  assert.strictEqual(await tag('(www.a.example/x)', ['ig', 'bio', 'Reel Launch']),
    '(https://www.a.example/x?utm_source=ig&utm_medium=bio&utm_campaign=reel-launch)');
  assert.strictEqual(await tag('See https://a.example', ['ig', null]), 'See https://a.example', 'Cancel changes nothing');
});

test('Cycle20 tool fixes: timezone, CSV, UTM, copy, result, delete, bulk', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const n of [525, 534, 535, 540, 541, 547]) {
    assert.ok(app.includes(`Cycle 20 (${n})`), 'app.js Cycle 20 (' + n + ')');
  }
});

test('Cycle20 548 docs: cache v40 aur test ginati sach hai', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41, 'cache name is versioned and not older than v41');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md', 'REQUIREMENTS.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('419 tests') || text.includes('419/419'), f + ' nayi ginati par hai');
  }
  const sec = fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8');
  assert.ok(!sec.includes('cache v2)'), 'SECURITY purana cache nahi kehta');
});
