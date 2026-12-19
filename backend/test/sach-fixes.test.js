const { bindAnalyticsFixture } = require('./analytics-fixture');
// Sach fixes tests: jhoota jawab nahi, flow asal mein complete hai.
// 1 forgot/verify email service na ho to sach, webhook fail par bhi ishara
// 2 sync base_version lazmi jab server par data ho
// 3 share link owner ko list/comments, revoke
// 4 workspace leave par owner_id naye owner par
// 5 publish payload: post_type, external_account_id, guzra scheduled_at nahi,
//   provider post id/url queue detail mein
// 6 BulkPublish refresh par jhooti tasalli nahi
// 7 analytics live flag sirf env par nahi, configured alag hai
// 8 team sharing ka sach API jawab mein
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { runOnce, publishPost, parsePublishResponse, karachiToday } = require('../src/scheduler');
const { refreshConnection } = require('../src/connect-team');

process.env.OMNI_QUIET_LOG = '1';
const ENC_KEY = crypto.randomBytes(32).toString('hex');
let server, base, db, token, userId, workspaceId;

// Is app mein AUTH_WEBHOOK_URL set nahi hai: email service lagi nahi.
const call = async (method, p, body, tok) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {}; try { json = await res.json(); } catch { /* khali */ }
  return { status: res.status, json };
};

before(async () => {
  delete process.env.AUTH_WEBHOOK_URL;
  delete process.env.ANALYTICS_API_URL;
  delete process.env.ANALYTICS_API_KEY;
  db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret', encryptionKey: ENC_KEY });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const reg = await call('POST', '/api/auth/register', { email: 'sach@test.pk', password: 'password123' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  token = reg.json.token; userId = reg.json.user.id;
  assert.strictEqual(reg.json.email_service_configured, false,
    'register par bhi sach: verify email nahi jayegi');
  const ws = await call('GET', '/api/workspaces', undefined, token);
  workspaceId = ws.json.workspaces[0].id;
});
after(() => server.close());

test('Sach 1: forgot, email service na ho to jhoota bhej-diya nahi, sab ko aik sach', async () => {
  const known = await call('POST', '/api/auth/forgot-password', { email: 'sach@test.pk' });
  const unknown = await call('POST', '/api/auth/forgot-password', { email: 'nahi-hai@test.pk' });
  assert.strictEqual(known.status, 503);
  assert.strictEqual(unknown.status, 503);
  assert.strictEqual(known.json.message, unknown.json.message, 'email hai ya nahi, leak nahi');
  assert.match(known.json.message, /No email service .* is set up/);
  assert.match(known.json.message, /Contact the server owner|reset-password CLI/);
  assert.strictEqual(known.json.email_sent, false);
  assert.ok(!/Verify token sent by email/.test(known.json.message));
});

test('Sach 1: resend-verify, email service na ho to 503 sach', async () => {
  const r = await call('POST', '/api/auth/resend-verify', {}, token);
  assert.strictEqual(r.status, 503);
  assert.strictEqual(r.json.email_sent, false);
  assert.match(r.json.message, /No email service .* is set up/);
});

test('Sach 1: webhook fail ho to resend par sach, forgot jawab mein ishara', async () => {
  const d2 = openDb(':memory:');
  const app2 = createApp(d2, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY,
    authWebhookUrl: 'https://mail.example.test/hook',
    fetchImpl: async () => ({ ok: false, status: 500, json: async () => ({}) }),
  });
  const srv = app2.listen(0);
  await new Promise((r) => srv.on('listening', r));
  const b = `http://127.0.0.1:${srv.address().port}`;
  const c2 = async (method, p, body, tok) => {
    const res = await fetch(b + p, {
      method,
      headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, json: await res.json().catch(() => ({})) };
  };
  try {
    const reg = await c2('POST', '/api/auth/register', { email: 'fail@test.pk', password: 'password123' });
    const resend = await c2('POST', '/api/auth/resend-verify', {}, reg.json.token);
    assert.strictEqual(resend.status, 502, 'webhook fail chhupa nahi');
    assert.strictEqual(resend.json.email_sent, false);
    const forgot = await c2('POST', '/api/auth/forgot-password', { email: 'fail@test.pk' });
    const forgotUnknown = await c2('POST', '/api/auth/forgot-password', { email: 'koi-nahi@test.pk' });
    assert.strictEqual(forgot.status, 200);
    assert.strictEqual(forgot.json.message, forgotUnknown.json.message);
    assert.match(forgot.json.message, /If no email arrives, the email service/i);
  } finally { srv.close(); d2.close(); }
});

test('Sach 2: sync, khali server par pehli push baghair base, phir base lazmi', async () => {
  const first = await call('POST', '/api/sync', {
    posts: [{ platform: 'Instagram', text: 'pehli post', status: 'draft' }],
  }, token);
  assert.strictEqual(first.status, 200, JSON.stringify(first.json));
  const noBase = await call('POST', '/api/sync', { posts: [] }, token);
  assert.strictEqual(noBase.status, 409, 'khali push data nahi urati');
  assert.strictEqual(noBase.json.code, 'base_version_required');
  const pull = await call('GET', '/api/sync', undefined, token);
  assert.deepStrictEqual(pull.json.posts.map((p) => p.text), ['pehli post']);
  const withBase = await call('POST', '/api/sync', {
    posts: [{ platform: 'Instagram', text: 'pehli post', status: 'draft' }],
    base_version: pull.json.sync_version,
  }, token);
  assert.strictEqual(withBase.status, 200);
});

test('Sach 3: share link owner list/comments, doosra banda nahi dekh sakta, revoke', async () => {
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'Client wali post', status: 'review', date: '2026-12-20' }, token);
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, token);
  assert.strictEqual(share.status, 201);
  const comment = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', body: 'Logo bara karo', decision: 'changes' });
  assert.strictEqual(comment.status, 201);

  const list = await call('GET', '/api/share-links', undefined, token);
  assert.strictEqual(list.status, 200);
  const mine = list.json.share_links.find((l) => l.id === share.json.id);
  assert.ok(mine, 'owner ko apna link list mein milta hai');
  assert.strictEqual(mine.active, true);
  assert.strictEqual(mine.comments, 1);
  assert.strictEqual(mine.changes_requested, 1);
  assert.ok(!JSON.stringify(list.json).includes(share.json.token), 'token list mein nahi');

  const comments = await call('GET', `/api/share-links/${share.json.id}/comments`, undefined, token);
  assert.strictEqual(comments.status, 200);
  assert.strictEqual(comments.json.comments[0].body, 'Logo bara karo');

  const other = await call('POST', '/api/auth/register', { email: 'ajnabi@test.pk', password: 'password123' });
  const otherList = await call('GET', '/api/share-links', undefined, other.json.token);
  assert.ok(!otherList.json.share_links.some((l) => l.id === share.json.id));
  assert.strictEqual(
    (await call('GET', `/api/share-links/${share.json.id}/comments`, undefined, other.json.token)).status,
    404);

  const revoke = await call('DELETE', `/api/share/${share.json.id}`, undefined, token);
  assert.strictEqual(revoke.status, 200);
  const afterRevoke = await call('GET', '/api/share-links', undefined, token);
  assert.strictEqual(afterRevoke.json.share_links.find((l) => l.id === share.json.id).active, false);
});

test('Sach 4: owner workspace chhore to owner_id baqi owner par', async () => {
  const second = await call('POST', '/api/auth/register', { email: 'doosra-owner@test.pk', password: 'password123' });
  const inv = await call('POST', `/api/workspaces/${workspaceId}/invite`,
    { email: 'doosra-owner@test.pk', role: 'editor' }, token);
  await call('POST', `/api/workspaces/${workspaceId}/accept`, { token: inv.json.invite_token }, second.json.token);
  const members = await call('GET', `/api/workspaces/${workspaceId}/members`, undefined, token);
  const secondMember = members.json.members.find((m) => m.email === 'doosra-owner@test.pk');
  const promote = await call('PUT', `/api/workspaces/${workspaceId}/members/${secondMember.id}`,
    { role: 'owner' }, token);
  assert.strictEqual(promote.status, 200, JSON.stringify(promote.json));
  // Promote par owner_id doosray par gaya tha; pehlay ko wapis owner_id
  // par rakh kar leave check karo ke leave par bhi owner_id badalta hai
  db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ?').run(userId, workspaceId);
  const leave = await call('POST', `/api/workspaces/${workspaceId}/leave`, {}, token);
  assert.strictEqual(leave.status, 200, JSON.stringify(leave.json));
  const ws = db.prepare('SELECT owner_id FROM workspaces WHERE id = ?').get(workspaceId);
  assert.strictEqual(ws.owner_id, second.json.user.id, 'owner_id janay walay par atka nahi');
});

test('Sach 5: publish payload aur provider id/url queue detail mein', async () => {
  const d2 = openDb(':memory:');
  d2.prepare("INSERT INTO users (id, email, password_hash, name) VALUES (1, 'o@x.pk', 'x', 'O')").run();
  d2.prepare("INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'Team', 1)").run();
  d2.prepare(`INSERT INTO social_connections
    (workspace_id, connected_by, provider, platform, handle, external_account_id, status)
    VALUES (1, 1, 'bulkpublish', 'Instagram', '@pixel_2tech', 'ig-ext-9', 'connected')`).run();
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const info = d2.prepare(`INSERT INTO posts
    (user_id, platform, account, text, date, time, status, post_type, timezone, media)
    VALUES (1, 'Instagram', '@pixel_2tech', 'Reel wali post', ?, '09:00', 'ready', 'reel', 'Asia/Karachi', 'https://example.invalid/reel.mp4')`)
    .run(yesterday);
  const postId = Number(info.lastInsertRowid);
  const realFetch = global.fetch;
  const sentBodies = [];
  global.fetch = async (url, opts) => {
    const body = JSON.parse(opts.body);
    sentBodies.push(body);
    const name = body.params.name;
    const obj = name === 'list_channels'
      ? [{ channelId: 41, platform: 'instagram', handle: '@pixel_2tech' }]
      : name === 'upload_media' ? { id: 456 }
      : name === 'create_post' ? { id: 123, status: 'draft' }
      : { id: 123, status: 'published', url: 'https://instagram.com/p/abc' };
    return { ok: true, status: 200, text: async () => JSON.stringify({
      jsonrpc: '2.0', id: body.id,
      result: { content: [{ type: 'text', text: JSON.stringify(obj) }] },
    }) };
  };
  try {
    const results = await runOnce(d2, { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: '1' });
    assert.ok(results.some((r) => r.postId === postId && r.state === 'published'), JSON.stringify(results));
    assert.deepStrictEqual(sentBodies.map((b) => b.params.name),
      ['list_channels', 'upload_media', 'create_post', 'publish_post']);
    const args = sentBodies[2].params.arguments;
    assert.deepStrictEqual(args.mediaFileIds, [456]);
    assert.strictEqual(args.postFormat, 'reel');
    assert.deepStrictEqual(args.postTypeOverrides, { instagram: 'reel' });
    assert.deepStrictEqual(args.channels, [{ channelId: 41, platform: 'instagram' }]);
    assert.strictEqual(args.status, 'draft');
    assert.strictEqual(args.scheduled_at, undefined, 'purana field nahi bheja');
    assert.strictEqual(args.publish_immediately, undefined);
    assert.strictEqual(args.external_account_id, undefined);
    assert.deepStrictEqual(sentBodies[3].params.arguments, { postId: 123 });
    const queue = d2.prepare('SELECT detail FROM publish_queue WHERE post_id = ? ORDER BY id DESC').get(postId);
    assert.match(queue.detail, /provider_post_id: 123/);
    assert.match(queue.detail, /provider_post_url: https:\/\/instagram\.com\/p\/abc/);
  } finally { global.fetch = realFetch; d2.close(); }

  // Mustaqbil ka waqt ho to provider par kuch nahi banta: scheduler due
  // honay par bhejay ga, do jagah schedule hokar do dafa nahi jayegi
  let calls2 = 0;
  global.fetch = async () => { calls2++; return { ok: true, status: 200, text: async () => '{}' }; };
  try {
    const future = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const out2 = await publishPost({ id: 7, platform: 'Instagram', account: '@x', text: 'kal wali',
      date: future, time: '09:00', post_type: 'post', timezone: 'Asia/Karachi' },
      { BULKPUBLISH_API_KEY: 'k' }, { connection: { handle: '@x', external_account_id: 'ext-7' } });
    assert.strictEqual(out2.state, 'copy_paste');
    assert.strictEqual(calls2, 0, 'mustaqbil post par provider call nahi');
  } finally { global.fetch = realFetch; }

  // Envelope wala id post id nahi banta
  const parsed = parsePublishResponse(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { ok: true } }));
  assert.strictEqual(parsed.provider_post_id, undefined);
  assert.ok(karachiToday());
});

test('Sach 6: BulkPublish refresh par jhooti valid tasalli nahi', async () => {
  const row = { id: 1, workspace_id: 1, connected_by: 1, provider: 'bulkpublish',
    platform: 'Instagram', handle: '@pixel_2tech', status: 'connected',
    refresh_token_enc: null, token_expires_at: null };
  const out = await refreshConnection(db, row, { key: ENC_KEY, env: {} });
  assert.strictEqual(out.ok, false);
  assert.strictEqual(out.refreshed, false);
  assert.strictEqual(out.expiry_managed_by, 'provider');
  assert.match(out.note, /held by the provider \(BulkPublish\)/);
  assert.ok(!/token is valid now/.test(out.note));
});

test('Sach 7: analytics summary env par live nahi kehti, configured alag', async () => {
  process.env.ANALYTICS_API_URL = 'https://analytics.example.test/feed';
  process.env.ANALYTICS_API_KEY = 'test-key';
  try {
    bindAnalyticsFixture(db, token);
    const s = await call('GET', '/api/analytics/summary', undefined, token);
    assert.strictEqual(s.json.live, false);
    assert.strictEqual(s.json.configured, true);
    assert.match(s.json.live_note, /refresh/);
  } finally {
    delete process.env.ANALYTICS_API_URL;
    delete process.env.ANALYTICS_API_KEY;
  }
  const s2 = await call('GET', '/api/analytics/summary', undefined, token);
  assert.strictEqual(s2.json.live, false);
  assert.strictEqual(s2.json.configured, false);
});

test('Sach 8: team sharing ka sach API jawab mein saaf hai', async () => {
  const ws = await call('GET', '/api/workspaces', undefined, token);
  assert.deepStrictEqual(ws.json.sharing.shared, ['posts', 'connections']);
  assert.ok(ws.json.sharing.personal_only.includes('outreach'));
  assert.ok(ws.json.sharing.personal_only.includes('analytics'));
  assert.ok(ws.json.sharing.personal_only.includes('inbox'));
  const outreach = await call('GET', '/api/outreach', undefined, token);
  assert.strictEqual(outreach.json.scope, 'personal');
  assert.match(outreach.json.sharing_note, /not shared with the team\/workspace/);
  const posts = await call('GET', '/api/posts', undefined, token);
  assert.strictEqual(posts.json.scope, 'personal_and_team');
});
