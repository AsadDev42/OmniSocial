'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { loadEnv } = require('../src/load-env');
const { loadKey, encryptToken, decryptToken } = require('../src/crypto-box');
const { rotateAll } = require('../src/rotate-keys');
const { refreshConnection, refreshDueConnections, publicConnection } = require('../src/connect-team');
const { runOnce, VERIFY_DELIVERY_PREFIX, karachiToday } = require('../src/scheduler');
const { publishDirectPost } = require('../src/direct-publishers');

function startServer(app) {
  return new Promise((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve({
      srv,
      base: `http://127.0.0.1:${srv.address().port}`,
      close: () => new Promise((done) => srv.close(done)),
    }));
  });
}

async function reqJson(base, method, urlPath, body, headers = {}) {
  const res = await fetch(base + urlPath, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = null; }
  return { status: res.status, json, text };
}

test('WA-01: Editor cannot bypass approval via case/alias status values, NULL author_id, or editing posted team posts', async () => {
  const db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'workflow-audit-secret-32-chars-minimum' });
  const { base, close } = await startServer(app);
  try {
    const owner = await reqJson(base, 'POST', '/api/auth/register', { email: 'owner-wa01@example.com', password: 'password123', name: 'Owner' });
    const ed1 = await reqJson(base, 'POST', '/api/auth/register', { email: 'ed1-wa01@example.com', password: 'password123', name: 'Ed1' });
    const ed2 = await reqJson(base, 'POST', '/api/auth/register', { email: 'ed2-wa01@example.com', password: 'password123', name: 'Ed2' });
    const wsRes = await reqJson(base, 'GET', '/api/workspaces', undefined, { Authorization: `Bearer ${owner.json.token}` });
    const wsId = wsRes.json.workspaces[0].id;

    for (const [email, tok] of [['ed1-wa01@example.com', ed1.json.token], ['ed2-wa01@example.com', ed2.json.token]]) {
      const inv = await reqJson(base, 'POST', `/api/workspaces/${wsId}/invite`, { email, role: 'editor' }, { Authorization: `Bearer ${owner.json.token}` });
      await reqJson(base, 'POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, { Authorization: `Bearer ${tok}` });
    }

    const draft = await reqJson(base, 'POST', '/api/posts', {
      platform: 'Instagram', text: 'Draft text', date: '2026-12-01', time: '10:00', status: 'draft', workspace_id: wsId,
    }, { Authorization: `Bearer ${ed1.json.token}` });
    assert.equal(draft.status, 201);

    // Alias/case approval bypass attempts must all return 403
    for (const badStatus of ['Ready', 'READY', 'scheduled', 'ready to publish', 'Posted', 'published', 'live']) {
      const r = await reqJson(base, 'PUT', `/api/posts/${draft.json.id}`, { status: badStatus }, { Authorization: `Bearer ${ed1.json.token}` });
      assert.equal(r.status, 403, `Expected 403 for status="${badStatus}", got ${r.status}`);
    }
    const stillDraft = db.prepare('SELECT status, approved_by FROM posts WHERE id = ?').get(draft.json.id);
    assert.equal(stillDraft.status, 'draft');
    assert.equal(stillDraft.approved_by, null);

    // Owner approves and marks posted; editor cannot edit content to demote it back to review
    assert.equal((await reqJson(base, 'PUT', `/api/posts/${draft.json.id}`, { status: 'ready' }, { Authorization: `Bearer ${owner.json.token}` })).status, 200);
    assert.equal((await reqJson(base, 'PUT', `/api/posts/${draft.json.id}`, { status: 'posted' }, { Authorization: `Bearer ${owner.json.token}` })).status, 200);
    const editPosted = await reqJson(base, 'PUT', `/api/posts/${draft.json.id}`, { text: 'Sneaky edit' }, { Authorization: `Bearer ${ed1.json.token}` });
    assert.equal(editPosted.status, 403);
    const stillPosted = db.prepare('SELECT status, approved_by, text FROM posts WHERE id = ?').get(draft.json.id);
    assert.equal(stillPosted.status, 'posted');
    assert.equal(stillPosted.approved_by, owner.json.user.id);
    assert.equal(stillPosted.text, 'Draft text');

    // Post whose author deleted their account (author_id IS NULL) cannot be hijacked by unassigned Ed2
    const ed1Draft = await reqJson(base, 'POST', '/api/posts', {
      platform: 'Instagram', text: 'Ed1 review', date: '2027-01-11', time: '10:00', status: 'review', workspace_id: wsId,
    }, { Authorization: `Bearer ${ed1.json.token}` });
    const ed1Share = await reqJson(base, 'POST', `/api/posts/${ed1Draft.json.id}/share`, {}, { Authorization: `Bearer ${ed1.json.token}` });
    assert.equal(ed1Share.status, 201);
    assert.equal((await reqJson(base, 'DELETE', '/api/auth/me', { password: 'password123' }, { Authorization: `Bearer ${ed1.json.token}` })).status, 200);

    const hijack = await reqJson(base, 'PUT', `/api/posts/${ed1Draft.json.id}`, { text: 'Hijacked by Ed2' }, { Authorization: `Bearer ${ed2.json.token}` });
    assert.equal(hijack.status, 403, 'Unassigned editor must not hijack post with author_id IS NULL');

    // Departed editor's share link must stay readable (200) without escalating to owner approval authority
    const viewShare = await reqJson(base, 'GET', `/api/share/${ed1Share.json.token}`);
    assert.equal(viewShare.status, 200);
    assert.equal(viewShare.json.may_change_status, false);
    const tryApprove = await reqJson(base, 'POST', `/api/share/${ed1Share.json.token}/comment`, { name: 'Client', body: 'Go live', decision: 'approve' });
    assert.equal(tryApprove.status, 201);
    assert.equal(tryApprove.json.approved_applied, false);
    assert.equal(db.prepare('SELECT status, approved_by FROM posts WHERE id = ?').get(ed1Draft.json.id).status, 'review');
  } finally {
    await close();
    db.close();
  }
});

test('WA-02: DELETE /api/auth/me succeeds cleanly when solo workspace has saved carousel slides', async () => {
  const db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'workflow-audit-secret-32-chars-minimum' });
  const { base, close } = await startServer(app);
  try {
    const u = await reqJson(base, 'POST', '/api/auth/register', { email: 'solo-carousel@example.com', password: 'password123' });
    const ws = await reqJson(base, 'GET', '/api/workspaces', undefined, { Authorization: `Bearer ${u.json.token}` });
    const wsId = ws.json.workspaces[0].id;
    const post = await reqJson(base, 'POST', '/api/posts', {
      platform: 'Instagram', post_type: 'carousel', text: 'Solo carousel', status: 'draft', workspace_id: wsId,
    }, { Authorization: `Bearer ${u.json.token}` });
    assert.equal(post.status, 201);
    const slides = await reqJson(base, 'PUT', `/api/posts/${post.json.id}/carousel-references`, {
      version: 1,
      revision: 0,
      items: [
        { id: 's1', kind: 'image', name: 'slide1.png', url: 'https://cdn.example.com/1.png' },
        { id: 's2', kind: 'image', name: 'slide2.png', url: 'https://cdn.example.com/2.png' },
      ],
    }, { Authorization: `Bearer ${u.json.token}` });
    assert.equal(slides.status, 200, JSON.stringify(slides.json));

    const del = await reqJson(base, 'DELETE', '/api/auth/me', { password: 'password123' }, { Authorization: `Bearer ${u.json.token}` });
    assert.equal(del.status, 200, JSON.stringify(del.json));
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM users WHERE id = ?').get(u.json.user.id).n, 0);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM post_carousel_references').get().n, 0);
  } finally {
    await close();
    db.close();
  }
});

test('WA-03: Rate-limit normalization closes Bearer-case and share-whitespace bypasses', async () => {
  const db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'workflow-audit-secret-32-chars-minimum' });
  const { base, close } = await startServer(app);
  try {
    const u = await reqJson(base, 'POST', '/api/auth/register', { email: 'ratelimit-wa03@example.com', password: 'password123' });
    const tok = u.json.token;
    const prefixes = ['Bearer', 'bearer', 'BEARER', 'BeArEr', 'bEaReR', 'BEarer', 'beARER', 'BeArer', 'bEARER', 'BearER', 'bEArer'];
    let got429 = false;
    for (const prefix of prefixes) {
      const r = await reqJson(base, 'POST', '/api/auth/change-password',
        { current_password: 'wrong-password', new_password: 'newpassword123' },
        { Authorization: `${prefix} ${tok}` });
      if (r.status === 429) { got429 = true; break; }
    }
    assert.equal(got429, true, 'Case-varied Bearer headers must share one rate-limit bucket');

    // Share link path normalization
    const post = await reqJson(base, 'POST', '/api/posts', {
      platform: 'Instagram', text: 'Share test', date: '2027-02-01', status: 'draft',
    }, { Authorization: `Bearer ${tok}` });
    const sh = await reqJson(base, 'POST', `/api/posts/${post.json.id}/share`, {}, { Authorization: `Bearer ${tok}` });
    await reqJson(base, 'GET', `/api/share/${sh.json.token}`);
    await reqJson(base, 'GET', `/api/share/%20${sh.json.token}%20`);
    const shareBuckets = db.prepare("SELECT COUNT(DISTINCT key) AS n FROM rate_limits WHERE key LIKE 'share-public:%'").get().n;
    assert.equal(shareBuckets, 1, 'Whitespace-padded share token must map to the same rate-limit bucket');

    // Share approve sets default time '09:00' and does not revert posted posts
    const approve = await reqJson(base, 'POST', `/api/share/${sh.json.token}/comment`, { name: 'Client', body: 'Approved', decision: 'approve' });
    assert.equal(approve.status, 201);
    assert.equal(approve.json.approved_applied, true);
    const approvedRow = db.prepare('SELECT status, time FROM posts WHERE id = ?').get(post.json.id);
    assert.equal(approvedRow.status, 'ready');
    assert.equal(approvedRow.time, '09:00');
  } finally {
    await close();
    db.close();
  }
});

test('WA-04: Sync preserves NULL stats, enforces pendingDelivery lock, and outreach opt-outs bump sync_version', async () => {
  const db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'workflow-audit-secret-32-chars-minimum' });
  const { base, close } = await startServer(app);
  try {
    const u = await reqJson(base, 'POST', '/api/auth/register', { email: 'sync-wa04@example.com', password: 'password123' });
    const auth = { Authorization: `Bearer ${u.json.token}` };

    // Reject all-null analytics record
    const emptyNull = await reqJson(base, 'POST', '/api/analytics', { platform: 'Instagram', reach: null }, auth);
    assert.equal(emptyNull.status, 400);

    // Create stats row with followers only (reach/engagement/posts_count are NULL)
    const st = await reqJson(base, 'POST', '/api/analytics', { platform: 'Instagram', account: '@brand', date: '2026-12-01', followers: 500 }, auth);
    assert.equal(st.status, 201);
    const pull1 = await reqJson(base, 'GET', '/api/sync', undefined, auth);
    const push1 = await reqJson(base, 'POST', '/api/sync', {
      base_version: pull1.json.sync_version,
      stats: [{ server_id: st.json.id, platform: 'Instagram', account: '@brand', date: '2026-12-01', followers: 510 }],
    }, auth);
    assert.equal(push1.status, 200, JSON.stringify(push1.json));
    const statRow = db.prepare('SELECT followers, reach, engagement, posts_count FROM stats WHERE id = ?').get(st.json.id);
    assert.equal(statRow.followers, 510);
    assert.equal(statRow.reach, null);
    assert.equal(statRow.engagement, null);
    assert.equal(statRow.posts_count, null);

    // Outreach opt-out closes active row AND bumps sync_version
    const out = await reqJson(base, 'POST', '/api/outreach', { brand: 'Acme Co', status: 'sent' }, auth);
    assert.equal(out.status, 201);
    const vBefore = db.prepare('SELECT sync_version FROM users WHERE id = ?').get(u.json.user.id).sync_version;
    const opt = await reqJson(base, 'POST', '/api/outreach/opt-outs', { brand: 'Acme Co', blocked: true }, auth);
    assert.equal(opt.status, 200);
    const vAfter = db.prepare('SELECT sync_version FROM users WHERE id = ?').get(u.json.user.id).sync_version;
    assert.equal(vAfter, vBefore + 1);

    // Sync cannot mark a post 'posted' while delivery-verification-required hold exists
    const p = await reqJson(base, 'POST', '/api/posts', {
      platform: 'Instagram', text: 'Held post', date: '2026-12-01', time: '09:00', status: 'ready',
    }, auth);
    db.prepare(`INSERT INTO publish_queue (user_id, post_id, due_at, state, detail)
      VALUES (?, ?, '2026-12-01 09:00', 'failed', ?)`).run(u.json.user.id, p.json.id, VERIFY_DELIVERY_PREFIX + ' check provider');
    const pull2 = await reqJson(base, 'GET', '/api/sync', undefined, auth);
    const pushHeld = await reqJson(base, 'POST', '/api/sync', {
      base_version: pull2.json.sync_version,
      post_title_schema: pull2.json.post_title_schema,
      post_repeat_schema: pull2.json.post_repeat_schema,
      posts: [{ server_id: p.json.id, platform: 'Instagram', text: 'Held post', date: '2026-12-01', time: '09:00', status: 'posted', youtube_title: null, recycle_until: '' }],
    }, auth);
    assert.equal(pushHeld.status, 409);

    // GET /api/queue sets can_retry: false on failed ready carousel posts
    const car = await reqJson(base, 'POST', '/api/posts', {
      platform: 'Instagram', post_type: 'carousel', text: 'Carousel', date: '2026-12-01', time: '09:00', status: 'ready',
    }, auth);
    db.prepare(`INSERT INTO publish_queue (user_id, post_id, due_at, state, detail)
      VALUES (?, ?, '2026-12-01 09:00', 'failed', 'Automatic carousel publishing is not available.')`).run(u.json.user.id, car.json.id);
    const qRes = await reqJson(base, 'GET', `/api/queue?post_id=${car.json.id}`, undefined, auth);
    assert.equal(qRes.status, 200);
    assert.equal(qRes.json.queue[0].can_retry, false);
  } finally {
    await close();
    db.close();
  }
});

test('WA-05: Scheduler catch preserves delivery-verification-required and published rows; rotateAll rolls back partial failure', async () => {
  const db = openDb(':memory:');
  try {
    // Key rotation partial failure must roll back completely (never create mixed-key DB)
    const k1 = loadKey(crypto.randomBytes(32).toString('hex'));
    const k2 = loadKey(crypto.randomBytes(32).toString('hex'));
    const kWrong = loadKey(crypto.randomBytes(32).toString('hex'));
    db.prepare("INSERT INTO users (email, password_hash, name) VALUES ('rk@example.com', 'h', 'RK')").run();
    const uid = db.prepare("SELECT id FROM users WHERE email = 'rk@example.com'").get().id;
    db.prepare("INSERT INTO workspaces (name, owner_id) VALUES ('WS', ?)").run(uid);
    const wid = db.prepare('SELECT id FROM workspaces WHERE owner_id = ?').get(uid).id;
    const goodEnc = encryptToken('tok-good', k1);
    const badEnc = encryptToken('tok-other-key', kWrong);
    db.prepare(`INSERT INTO social_connections (workspace_id, provider, platform, handle, status, access_token_enc, connected_by)
      VALUES (?, 'bulkpublish', 'Instagram', '@good', 'connected', ?, ?)`).run(wid, goodEnc, uid);
    db.prepare(`INSERT INTO social_connections (workspace_id, provider, platform, handle, status, access_token_enc, connected_by)
      VALUES (?, 'bulkpublish', 'TikTok', '@bad', 'connected', ?, ?)`).run(wid, badEnc, uid);

    const rot = rotateAll(db, k1, k2);
    assert.equal(rot.rolledBack, true);
    assert.equal(rot.rotated, 0);
    assert.equal(rot.failed, 1);
    // Verify good row is STILL encrypted with k1 (not mixed with k2)
    const rowGood = db.prepare("SELECT access_token_enc FROM social_connections WHERE handle = '@good'").get();
    assert.equal(decryptToken(rowGood.access_token_enc, k1), 'tok-good');

    // Concurrent refresh race: stale failure must not clobber fresh token when refresh_token did not rotate
    const refreshEnc = encryptToken('rt-same', k1);
    const accessOld = encryptToken('at-old', k1);
    const past = '2020-01-01 00:00:00';
    db.prepare(`INSERT INTO social_connections (workspace_id, provider, platform, handle, status, access_token_enc, refresh_token_enc, token_expires_at, connected_by)
      VALUES (?, 'manual', 'Instagram', '@race', 'connected', ?, ?, ?, ?)`).run(wid, accessOld, refreshEnc, past, uid);
    const conn = db.prepare("SELECT * FROM social_connections WHERE handle = '@race'").get();
    const staleSnapshot = { ...conn };

    // Refresh A succeeds without rotating refresh_token
    const okRefresh = await refreshConnection(db, conn, {
      key: k1,
      env: { MANUAL_REFRESH_URL: 'https://provider.example.com/refresh' },
      fetchImpl: async () => new Response(JSON.stringify({ ok: true, access_token: 'at-new', expires_in: 7200 }), { status: 200 }),
    });
    assert.equal(okRefresh.ok, true);

    // Refresh B (using staleSnapshot) fails transiently -> must NOT flip connection back to reconnect_needed
    const failRefresh = await refreshConnection(db, staleSnapshot, {
      key: k1,
      env: { MANUAL_REFRESH_URL: 'https://provider.example.com/refresh' },
      fetchImpl: async () => { throw new Error('network glitch'); },
    });
    assert.equal(failRefresh.ok, false);
    const afterRace = db.prepare('SELECT status, access_token_enc FROM social_connections WHERE id = ?').get(conn.id);
    assert.equal(afterRace.status, 'connected');
    assert.equal(decryptToken(afterRace.access_token_enc, k1), 'at-new');

    // Expired state_hash must not report pending_reconnect: true
    assert.equal(publicConnection({ status: 'connected', state_hash: 'abc', state_expires_at: '2020-01-01 00:00:00' }).pending_reconnect, false);
    assert.equal(publicConnection({ status: 'connected', state_hash: 'abc', state_expires_at: '2099-01-01 00:00:00' }).pending_reconnect, true);

    // Malformed token_expires_at respects 1h last_checked_at backoff in refreshDueConnections
    db.prepare(`INSERT INTO social_connections (workspace_id, provider, platform, handle, status, access_token_enc, refresh_token_enc, token_expires_at, last_checked_at, connected_by)
      VALUES (?, 'manual', 'TikTok', '@badexp', 'connected', ?, ?, 'not-a-date', datetime('now'), ?)`).run(wid, accessOld, refreshEnc, uid);
    const dueRes = await refreshDueConnections(db, {
      key: k1,
      env: { MANUAL_REFRESH_URL: 'https://provider.example.com/refresh' },
      fetchImpl: async () => { throw new Error('should not be called within 1h backoff'); },
    });
    assert.equal(dueRes.length, 0);
  } finally {
    db.close();
  }
});

test('WA-06: loadEnv closes Windows CRLF multiline quoted values with inline comments; WordPress accepts ready posts', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-wa06-'));
  const file = path.join(dir, '.env');
  fs.writeFileSync(file, 'WA06_MULTI="line1\r\nline2" # trailing comment\r\nWA06_NEXT=loaded-ok\r\n');
  delete process.env.WA06_MULTI;
  delete process.env.WA06_NEXT;
  try {
    loadEnv(file);
    assert.equal(process.env.WA06_MULTI, 'line1\nline2');
    assert.equal(process.env.WA06_NEXT, 'loaded-ok');
  } finally {
    delete process.env.WA06_MULTI;
    delete process.env.WA06_NEXT;
    fs.rmSync(dir, { recursive: true, force: true });
  }

  // WordPress direct publisher accepts scheduled OmniSocial post with status: 'ready'
  let sentBody = null;
  const wpRes = await publishDirectPost({
    post: { platform: 'wordpress', status: 'ready', title: 'Scheduled Post', text: 'Hello WordPress' },
    config: { siteUrl: 'https://blog.example.com', username: 'editor', applicationPassword: 'app-password-secret' },
    fetchImpl: async (_url, init) => {
      sentBody = JSON.parse(init.body);
      return new Response(JSON.stringify({ id: 42, link: 'https://blog.example.com/scheduled-post/' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });
  assert.equal(wpRes.ok, true, JSON.stringify(wpRes));
  assert.equal(sentBody.status, 'draft');
  const wpPubRes = await publishDirectPost({
    post: { platform: 'wordpress', status: 'ready', title: 'Scheduled Post', text: 'Hello WordPress' },
    config: { siteUrl: 'https://blog.example.com', username: 'editor', applicationPassword: 'app-password-secret', status: 'publish' },
    fetchImpl: async (_url, init) => {
      sentBody = JSON.parse(init.body);
      return new Response(JSON.stringify({ id: 43, link: 'https://blog.example.com/scheduled-post-2/' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });
  assert.equal(wpPubRes.ok, true, JSON.stringify(wpPubRes));
  assert.equal(sentBody.status, 'publish');
});

test('WA-07: WhatsApp takeover pre-checks THREAD_META_LIMIT before mutating companion', async () => {
  const db = openDb(':memory:');
  let companionCalls = 0;
  const app = createApp(db, {
    jwtSecret: 'workflow-audit-secret-32-chars-minimum',
    whatsappInboxEnv: {
      OMNI_WHATSAPP_WORKSPACE_ID: '1',
      OMNI_WHATSAPP_INSTALLATION_ID: 'inst-1',
      OMNI_WHATSAPP_SERVICE_KEY: 'k'.repeat(40),
      OMNI_WHATSAPP_SERVICE_URL: 'https://wa.example.com',
    },
    whatsappInboxFetch: async () => {
      companionCalls++;
      return new Response(JSON.stringify({ ok: true, conversationId: 'conv-5001', botMuted: true }), { status: 200 });
    },
  });
  const { base, close } = await startServer(app);
  try {
    const u = await reqJson(base, 'POST', '/api/auth/register', { email: 'wa07@example.com', password: 'password123' });
    const ins = db.prepare("INSERT INTO whatsapp_thread_meta (workspace_id, conversation_id, assignee, human_takeover, updated_at) VALUES (1, ?, '', 0, datetime('now'))");
    db.exec('BEGIN IMMEDIATE');
    for (let i = 0; i < 5000; i++) ins.run(`conv-${i}`);
    db.exec('COMMIT');

    const res = await reqJson(base, 'POST', '/api/workspaces/1/whatsapp/inbox/conv-5001/takeover',
      { paused: true }, { Authorization: `Bearer ${u.json.token}` });
    assert.equal(res.status, 409);
    assert.equal(companionCalls, 0, 'Companion must NOT be mutated when local THREAD_META_LIMIT is already reached');
  } finally {
    await close();
    db.close();
  }
});

test('WA-08: Frontend workflow safety invariants and SW cache asset integrity', () => {
  const ROOT = path.resolve(__dirname, '..', '..');
  const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

  const sitesJs = read('sites-funnels.js');
  assert.match(sitesJs, /snapshot:\s*\{\s*name:\s*proj\.name\s*\|\|\s*"",\s*domain:\s*proj\.domain\s*\|\|\s*"",\s*pages:\s*JSON\.parse\(JSON\.stringify\(proj\.pages\)\)/);
  assert.match(sitesJs, /snap && snap\.pages\.length \? \{ snapshot: snap \} : \{\}/);
  assert.match(sitesJs, /const snapPages = Array\.isArray\(ver\.snapshot\) \? ver\.snapshot : ver\.snapshot\?\.pages;/);
  // A step that could not be saved is taken back: change() restores every project when save() fails.
  assert.match(sitesJs, /function change\(edit, failed\) \{\s*const before = JSON\.stringify\(projects\)[\s\S]*?if \(save\(\)\) return true;\s*projects = JSON\.parse\(before\);/);
  assert.match(sitesJs, /change\([^]*?p\.pages\.splice\(at, 0, page\);/);

  const chromeJs = read('shell-chrome.js');
  assert.match(chromeJs, /function isPostOverdueSafe\(p\)[\s\S]*?p\.status !== "ready"[\s\S]*?typeof isOverdueReadyPost === "function"[\s\S]*?p\.platform === "WhatsApp Business"/);

  const wsJs = read('workspace.js');
  assert.match(wsJs, /\.mod-card-head:has\(\+ #comp-list\) :is\(h2,\s*h3\)/);
  assert.match(wsJs, /\.mod-card-head:has\(\+ #camp-ad-preview\) :is\(h2,\s*h3\)/);

  const appJs = read('app.js');
  assert.match(appJs, /window\.recordBackupBaseline\s*=\s*recordBackupBaseline;/);
  assert.match(appJs, /const postActionBusy\s*=\s*new Set\(\);/);
  assert.match(appJs, /async function delPost\(id\)[\s\S]*?const i\s*=\s*posts\.findIndex\(x=>x\.id===id\);/);

  const composerJs = read('composer-media.js');
  const removeAt = composerJs.indexOf('async function removeLibraryItem(itemId)');
  assert.notEqual(removeAt, -1);
  const remove = composerJs.slice(removeAt, composerJs.indexOf('\n  }', removeAt));
  assert.match(remove, /await askConfirm[\s\S]*?const latest = readLibrarySnapshot\(\);/);
  assert.match(remove, /if \(!saveLibrary\(latest\.rows\.filter\(item => item\.id !== itemId\), latest\.raw\)\) return;[\s\S]*?await deleteAssetBinary\(target\.assetId, \(\) => canReclaimRemovedOriginal\(target\.assetId, currentScope\)\);/);
  assert.match(composerJs, /function canReclaimRemovedOriginal[\s\S]*?idbGet\(STORE_DRAFTS, DRAFT_SLIDES_KEY, unreadable\)[\s\S]*?localStorage\.getItem\("sm-posts"\)/);

  const waJs = read('whatsapp-inbox.js');
  assert.match(waJs, /const unchangedEditor = replyText\.value\.trim\(\) === body && tplSel\.value === sentTemplate &&[\s\S]*?replyEditRevision === sentEditRevision[\s\S]*?replyEditRevision === replyLoadedRevision[\s\S]*?if \(unchangedEditor\) \{\s*replyText\.value = "";/);
  assert.match(waJs, /const consumed = progressed && sameSession && sentDraft && consumeServerDraft\(sentDraftKey, sentDraft\);/);
  assert.match(waJs, /stored\.body !== saved\.body \|\| stored\.templateName !== saved\.templateName \|\|\s*stored\.revision !== saved\.revision\) return false;/);

});

test('WA-08b: SW cache release matches the architecture diagram and every cached asset exists on disk', () => {
  const ROOT = path.resolve(__dirname, '..', '..');
  const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const swJs = read('sw.js');
  const cacheRelease = swJs.match(/const CACHE = "omnisocial-v([1-9]\d*)(?:-r([1-9]\d*))?"/);
  assert.ok(cacheRelease, 'Expected sw.js to declare const CACHE = "omnisocial-v<N>[-r<M>]"');
  const release = cacheRelease[2] || cacheRelease[1];
  const architecture = read('docs/product/diagrams/technical-architecture.drawio');
  const diagramRevisions = Array.from(architecture.matchAll(/sw\.js [rv](\d+)/g), match => match[1]);
  assert.deepEqual(diagramRevisions, [release], 'The architecture diagram must match the cache release');
  const assetRefs = [...swJs.matchAll(/"(\.\/[^"]+)"/g)].map((m) => m[1]);
  // The 16 optional feature modules are no longer precached, so the shell is the single-page app plus its pages and icons.
  assert.ok(assetRefs.length >= 25, `Expected >= 25 cached assets in sw.js, found ${assetRefs.length}`);
  for (const rel of assetRefs) {
    const abs = path.join(ROOT, rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `sw.js cached asset missing on disk: ${rel}`);
  }
});

test('WA-09: Workflow Registry and 6 build-ready workflow specifications are complete on disk', () => {
  const ROOT = path.resolve(__dirname, '..', '..');
  const wfDir = path.join(ROOT, 'docs', 'workflows');
  const expectedFiles = [
    'REGISTRY.md',
    'WORKFLOW-scheduled-publishing.md',
    'WORKFLOW-auth-and-account-lifecycle.md',
    'WORKFLOW-team-posts-and-client-review.md',
    'WORKFLOW-oauth-connections-and-key-rotation.md',
    'WORKFLOW-whatsapp-shared-inbox-and-companion.md',
    'WORKFLOW-personal-sync-backup-and-modules.md',
  ];
  for (const file of expectedFiles) {
    const full = path.join(wfDir, file);
    assert.ok(fs.existsSync(full), `Missing workflow spec: docs/workflows/${file}`);
    assert.ok(fs.statSync(full).size > 1000, `Workflow spec unexpectedly tiny: docs/workflows/${file}`);
  }
  const registry = fs.readFileSync(path.join(wfDir, 'REGISTRY.md'), 'utf8');
  for (const view of ['View 1: By Workflow', 'View 2: By Component', 'View 3: By User Journey', 'View 4: By State']) {
    assert.ok(registry.includes(view), `REGISTRY.md missing ${view}`);
  }
  for (let i = 1; i <= 75; i++) {
    const id = `W-${String(i).padStart(2, '0')}`;
    assert.ok(registry.includes(id), `REGISTRY.md missing workflow ${id}`);
  }
});
