'use strict';
/* The medium and low findings of the audit of December 25 that live on the server: one check for each repaired fault.
   All people, tokens and channels are invented, and no address outside is called. */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { hashPassword, signToken } = require('../src/auth');
const { loadKey, encryptToken } = require('../src/crypto-box');
const { runOnce, processWorkflowJobs } = require('../src/scheduler');
const { saveRepeatDraft } = require('../src/repeat-drafts');
const { deliveryRevisionDigest } = require('../src/publish-delivery-receipts');
const { createNativeDeps } = require('../src/native-engine');
const { completeRouter } = require('../src/complete-routes');

const SECRET = 'fixture-secret-for-this-test-only-456';
const answer = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
const refuse = async () => { throw new Error('no network in this test'); };

function makeDb(t) {
  const db = openDb(':memory:');
  for (const [id, name] of [[1, 'owner'], [2, 'viewer']]) db.prepare('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)').run(id, name + '@example.invalid', hashPassword('Old-password-123'));
  db.exec("INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'Client A', 1)");
  for (const [id, role] of [[1, 'owner'], [2, 'viewer']]) db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (1, ?, ?, ?, 'active')").run(id, role + '@example.invalid', role);
  t.after(() => db.close());
  return db;
}
async function serve(t, db, options = {}) {
  const app = createApp(db, { jwtSecret: SECRET, fetchImpl: refuse, ...options });
  const s = await new Promise((done) => { const x = app.listen(0, '127.0.0.1', () => done(x)); });
  t.after(() => { s.closeAllConnections(); s.close(); });
  return async (method, address, who, body, headers = {}) => {
    const token = typeof who === 'number' ? signToken({ sub: who }, SECRET) : who;
    const r = await fetch(`http://127.0.0.1:${s.address().port}${address}`, { method, body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body),
      headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), 'Content-Type': 'application/json', ...headers } });
    return { status: r.status, data: await r.json().catch(() => null) };
  };
}
/* A Telegram channel and a post that is due now. reply: what Telegram answers. */
async function channel(t, reply) {
  const db = makeDb(t), sent = [], tokenKey = loadKey(crypto.randomBytes(32).toString('hex'), SECRET);
  db.prepare(`INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status, access_token_enc, external_account_id)
    VALUES (1, 1, 'direct', 'Telegram Channel', '@q', 'connected', ?, '7')`).run(encryptToken(JSON.stringify({ botToken: '123456789:fixture_only_channel_token_12345', chatId: '@queue_fixture' }), tokenKey));
  const up = async (_url, init) => { sent.push(JSON.parse(init.body).text); return reply ? reply() : answer({ ok: true, result: { message_id: sent.length, chat: { id: -1001, username: 'queue_fixture' } } }); };
  const http = await serve(t, db, { fetchImpl: up });
  const due = new Date(Date.now() - 3e5).toISOString();
  const add = (more = {}) => {
    const p = { user_id: 1, author_id: 1, platform: 'Telegram Channel', account: '@q', text: 'Part one', date: due.slice(0, 10), time: due.slice(11, 16), timezone: 'UTC', status: 'ready', ...more };
    return Number(db.prepare(`INSERT INTO posts (${Object.keys(p)}) VALUES (${Object.keys(p).map(() => '?')})`).run(...Object.values(p)).lastInsertRowid);
  };
  const tick = (n = 0) => runOnce(db, {}, new Date(Date.now() + n * 60000), { tokenKey, fetchImpl: up, lookupImpl: async () => [{ address: '149.154.167.220', family: 4 }],
    pollRss: false, processDigests: false, processPlugs: false, processAutomations: false, processWorkflows: false });
  const row = (id) => db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
  return { db, http, sent, add, tick, row };
}
const timeout = () => { throw Object.assign(new Error('timeout'), { name: 'TimeoutError' }); };
const held = (db, id) => db.prepare('SELECT * FROM publish_queue WHERE post_id = ? ORDER BY id DESC LIMIT 1').get(id);

/* ---------- a post with more parts ---------- */
test('a post with more parts is not sent in half and not marked Posted', async (t) => {
  const c = await channel(t), id = c.add({ thread_items: JSON.stringify([{ text: 'Part two' }]) });
  for (const n of [0, 1, 2]) await c.tick(n);
  assert.deepEqual(c.sent, []);
  assert.equal(c.row(id).status, 'ready');
  assert.equal(held(c.db, id).state, 'copy_paste');
  assert.match(held(c.db, id).detail, /more parts/);
  assert.equal(c.db.prepare('SELECT COUNT(*) n FROM publish_queue').get().n, 1, 'one line in the queue, not one each minute');
});

test('parts with a wait time and a plain post still go out', async (t) => {
  const c = await channel(t);
  const later = c.add({ thread_items: JSON.stringify([{ text: 'Part two' }]), thread_delay_minutes: 5 }), plain = c.add({ text: 'Plain', thread_items: '[]' });
  await c.tick();
  assert.deepEqual(c.sent.sort(), ['Part one', 'Plain']);
  assert.deepEqual([c.row(later).status, c.row(plain).status], ['posted', 'posted']);
  assert.equal(c.db.prepare("SELECT COUNT(*) n FROM workflow_jobs WHERE job_type = 'delayed_thread_item'").get().n, 1);
});

/* ---------- a held post ---------- */
const confirm = (c, id) => c.http('POST', `/api/queue/${id}/resolve-hold`, 1, { resolution: 'confirmed_published', expected_hold_id: held(c.db, id).id });

test('a held post can be confirmed after a sync, and gets its repeat copy', async (t) => {
  const c = await channel(t, timeout), id = c.add({ recycle: 7, thread_delay_minutes: 5, thread_items: JSON.stringify([{ text: 'Part two' }]) });
  await c.tick();
  assert.match(held(c.db, id).detail, /^delivery-verification-required:/);
  c.db.prepare('UPDATE posts SET sort_order = 9 WHERE id = ?').run(id); // what a sync does: a new place in the list and a new time
  assert.equal((await c.http('GET', '/api/queue?post_id=' + id, 1)).data.queue[0].can_confirm_published, true);
  const r = await confirm(c, id);
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(c.row(id).status, 'posted');
  const copies = c.db.prepare('SELECT * FROM posts WHERE id != ?').all(id);
  assert.deepEqual(copies.map((p) => [p.status, p.text, p.thread_delay_minutes]), [['draft', 'Part one', 5]]);
  assert.equal(c.db.prepare("SELECT COUNT(*) n FROM workflow_jobs WHERE job_type = 'delayed_thread_item'").get().n, 1);
});

test('a held post with a changed text can still not be confirmed', async (t) => {
  const c = await channel(t, timeout), id = c.add({ recycle: 7 });
  await c.tick();
  c.db.prepare("UPDATE posts SET text = 'Something else' WHERE id = ?").run(id);
  const r = await confirm(c, id);
  assert.deepEqual([r.status, r.data.code], [409, 'DELIVERY_REVISION_CHANGED']);
  assert.equal(c.db.prepare('SELECT COUNT(*) n FROM posts').get().n, 1);
});

test('a hold from before this version can still be confirmed', async (t) => {
  const c = await channel(t, timeout), id = c.add();
  await c.tick();
  c.db.prepare('UPDATE publish_delivery_receipts SET revision_sha256 = ?').run(deliveryRevisionDigest(c.row(id)));
  assert.equal((await confirm(c, id)).status, 200);
});

/* ---------- repeat copies ---------- */
test('two posts that differ only in photo or options both get a repeat copy, with every setting', (t) => {
  const db = makeDb(t);
  const add = (files, meta) => Number(db.prepare(`INSERT INTO posts (user_id, platform, account, text, status, recycle, media_files, platform_meta, thread_delay_minutes)
    VALUES (1, 'Instagram', '@q', 'Same words', 'posted', 7, ?, ?, 15)`).run(files, meta).lastInsertRowid);
  const ids = [add('[{"asset_id":"a"}]', '{}'), add('[{"asset_id":"b"}]', '{}'), add('[{"asset_id":"b"}]', '{"a":1,"b":2}')];
  const repeat = (id) => saveRepeatDraft(db, db.prepare('SELECT * FROM posts WHERE id = ?').get(id), { today: '2031-01-01', days: 7 });
  const made = ids.map(repeat);
  assert.deepEqual(made.map((m) => m.created), [true, true, true]);
  assert.deepEqual(made.map((m) => m.post.thread_delay_minutes), [15, 15, 15]);
  assert.deepEqual(ids.map((id) => repeat(id).created), [false, false, false], 'a second try makes no second copy');
});

test('a recurring copy keeps the separate YouTube title', async (t) => {
  const db = makeDb(t);
  const id = Number(db.prepare(`INSERT INTO posts (user_id, platform, account, text, date, time, timezone, status, repeat_every_days, youtube_title, post_type)
    VALUES (1, 'YouTube', '@q', 'Words', '2031-01-01', '10:00', 'UTC', 'posted', 7, 'My title', 'video')`).run().lastInsertRowid);
  const now = new Date('2031-01-01T10:00:00Z');
  require('../src/scheduler').enqueuePostPublishWorkflowJobs(db, db.prepare('SELECT * FROM posts WHERE id = ?').get(id), {}, now);
  await processWorkflowJobs(db, {}, now, {});
  assert.deepEqual(db.prepare('SELECT youtube_title FROM posts WHERE id != ?').all(id).map((r) => r.youtube_title), ['My title']);
});

/* ---------- client approval ---------- */
const draft = (db, more = {}) => {
  const p = { user_id: 1, author_id: 1, platform: 'Instagram', account: '@q', text: 'Hello', date: '2099-01-05', time: '10:00', status: 'review', ...more };
  return Number(db.prepare(`INSERT INTO posts (${Object.keys(p)}) VALUES (${Object.keys(p).map(() => '?')})`).run(...Object.values(p)).lastInsertRowid);
};

test('a client cannot approve options or parts that changed after they looked', async (t) => {
  const db = makeDb(t), http = await serve(t, db);
  for (const change of ["platform_meta = '{\"title\":\"New\"}'", "thread_items = '[{\"text\":\"New part\"}]'"]) {
    const id = draft(db, { platform_meta: '{"title":"Old"}' });
    const link = (await http('POST', `/api/posts/${id}/share`, 1, {})).data;
    const seen = await http('GET', '/api/share/' + link.token);
    db.exec(`UPDATE posts SET ${change} WHERE id = ${id}`);
    const r = await http('POST', `/api/share/${link.token}/comment`, null, { name: 'Client', decision: 'approve', version: seen.data.version });
    assert.deepEqual([r.status, r.data.code], [409, 'post_changed']);
    assert.equal(db.prepare('SELECT status FROM posts WHERE id = ?').get(id).status, 'review');
  }
});

test('a feedback link and a set answer notice changed options', async (t) => {
  const db = makeDb(t), http = await serve(t, db), id = draft(db, { platform_meta: '{"title":"Old","x":1}' });
  const link = (await http('POST', `/api/posts/${id}/share`, 1, { feedback_only: true })).data;
  const set = (await http('POST', '/api/share-sets', 1, { name: 'May', post_ids: [id] })).data;
  const open = await http('POST', `/api/share-set/${set.token}/open`, null, {});
  assert.equal((await http('POST', `/api/share-set/${set.token}/answer`, null, { name: 'C', decision: 'approve', posts: [{ id, version: open.data.posts[0].version }] })).status, 201);
  const state = async () => (await http('GET', '/api/share-sets', 1)).data.share_sets[0].posts[0].state;
  db.prepare("UPDATE posts SET platform_meta = '{\"x\":1,\"title\":\"Old\"}' WHERE id = ?").run(id); // the same options in another order
  assert.equal((await http('GET', '/api/share/' + link.token)).status, 200);
  assert.equal(await state(), 'approved');
  db.prepare("UPDATE posts SET platform_meta = '{\"title\":\"New\"}' WHERE id = ?").run(id);
  assert.equal((await http('GET', '/api/share/' + link.token)).data.code, 'review_changed');
  assert.equal(await state(), 'changed');
});

test('links and answers from before keep working when the post was not saved since', async (t) => {
  const db = makeDb(t);
  const plain = draft(db), old = draft(db, { platform_meta: '{"title":"T"}' }), saved = draft(db, { platform_meta: '{"title":"T"}' });
  // The value of the earlier version, written out here so that a change of it is noticed.
  const before = crypto.createHash('sha256').update(JSON.stringify([1, null, 'Instagram', '@q', 'Hello', '', '', 'post', '2099-01-05', '10:00', 'Asia/Karachi', 0, '[]'])).digest('hex');
  const link = (post, made) => { const raw = crypto.randomBytes(8).toString('hex');
    db.prepare("INSERT INTO share_links (post_id, user_id, token_hash, expires_at, feedback_only, review_binding, review_scope, created_at) VALUES (?, 1, ?, '2099-01-01 00:00:00', 1, ?, 'p:1', ?)")
      .run(post, crypto.createHash('sha256').update(raw).digest('hex'), before, made); return raw; };
  const links = [link(plain, '2020-01-01 00:00:00'), link(old, '2098-01-01 00:00:00'), link(saved, '2020-01-01 00:00:00')];
  db.prepare("INSERT INTO share_sets (id, user_id, review_scope, name, token_hash, expires_at, created_at) VALUES (1, 1, 'p:1', 'S', 'h', '2099-01-01 00:00:00', '2020-01-01 00:00:00')").run();
  for (const [post, made] of [[plain, '2020-01-01 00:00:00'], [old, '2098-01-01 00:00:00'], [saved, '2020-01-01 00:00:00']]) {
    db.prepare('INSERT INTO share_set_posts (set_id, post_id) VALUES (1, ?)').run(post);
    db.prepare("INSERT INTO share_set_answers (set_id, post_id, binding, decision, created_at) VALUES (1, ?, ?, 'approve', ?)").run(post, crypto.createHash('sha256').update(before + '[]').digest('hex'), made);
  }
  const http = await serve(t, db);
  assert.deepEqual(await Promise.all(links.map(async (l) => (await http('GET', '/api/share/' + l)).status)), [200, 200, 409]);
  const posts = (await http('GET', '/api/share-sets', 1)).data.share_sets[0].posts;
  assert.deepEqual([plain, old, saved].map((id) => posts.find((p) => p.id === id).state), ['approved', 'approved', 'changed']);
});

/* ---------- accounts ---------- */
test('an address on the server admin list counts only when it is confirmed', async (t) => {
  const db = makeDb(t), http = await serve(t, db, { env: { OMNI_SUPERADMIN_EMAILS: 'owner@example.invalid' } });
  assert.equal((await http('GET', '/api/admin/health', 1)).status, 403);
  db.exec("UPDATE users SET email_verified_at = datetime('now') WHERE id = 1");
  assert.equal((await http('GET', '/api/admin/health', 1)).status, 200);
});

test('the first single sign-on ends the password, sessions and keys of an unconfirmed account', async (t) => {
  const db = makeDb(t);
  const github = async (url) => String(url).endsWith('/access_token') ? answer({ access_token: 'fixture', token_type: 'bearer' })
    : String(url).endsWith('/emails') ? answer([{ email: 'owner@example.invalid', primary: true, verified: true }]) : answer({ id: 9, login: 'o', name: 'O', email: null });
  const http = await serve(t, db, { fetchImpl: github, lookupImpl: async () => [{ address: '93.184.216.34', family: 4 }],
    env: { OMNI_OAUTH_GITHUB_CLIENT_ID: 'id', OMNI_OAUTH_GITHUB_CLIENT_SECRET: 'fixture', OMNI_OAUTH_REDIRECT_BASE: 'https://app.example.com' } });
  const key = (await http('POST', '/api/api-keys', 1, { workspace_id: 1, name: 'k', scopes: ['post.read'] })).data.secret;
  assert.ok(key);
  const sign = async () => { const start = await http('POST', '/api/auth/sso/github/start', null, {});
    return http('POST', '/api/auth/sso/github/callback', null, { code: 'c', state: start.data.state }); };
  const first = await sign();
  assert.equal(first.status, 200, JSON.stringify(first.data));
  assert.equal((await http('GET', '/api/auth/me', first.data.token)).status, 200);
  assert.equal((await http('GET', '/api/auth/me', 1)).status, 401, 'the older session ends');
  assert.equal((await http('POST', '/api/auth/login', null, { email: 'owner@example.invalid', password: 'Old-password-123' })).status, 401);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM api_keys WHERE revoked_at IS NULL').get().n, 0);
  assert.equal((await sign()).status, 200);
  assert.equal((await http('GET', '/api/auth/me', first.data.token)).status, 200, 'a later sign-on changes nothing');
});

test('an invitation mail can only link to this app', async (t) => {
  const mails = [], http = await serve(t, makeDb(t), { env: { OMNI_PUBLIC_ORIGIN: 'https://social.example' }, mailer: { send: async (m) => { mails.push(m); return { delivered: true }; } } });
  const invite = (invite_url) => http('POST', '/api/notifications/invite', 1, { workspace_id: 1, email: 'x@example.com', invite_url });
  for (const bad of ['https://evil.example/login', '//evil.example', '/\\evil.example', 'https://social.example@evil.example/', 'https://social.example.evil.example/', 'javascript:alert(1)']) {
    assert.equal((await invite(bad)).status, 400, bad);
  }
  assert.equal(mails.length, 0);
  for (const good of ['https://social.example/#team?invite_ws=1', '/#team?invite_ws=1', 'http://localhost:3000/#team']) assert.equal((await invite(good)).status, 201, good);
});

/* ---------- approvals ---------- */
test('an approver cannot decide in the name of another person', async (t) => {
  const express = require('express'), saved = new Map(), app = express();
  app.use(express.json());
  app.use((req, _res, next) => { req.user = { id: 5, role: 'admin', workspaceId: '1' }; next(); });
  app.use(completeRouter({ approvals: { get: (id) => saved.get(id), set: (id, a) => saved.set(id, a) } }));
  const s = await new Promise((done) => { const x = app.listen(0, '127.0.0.1', () => done(x)); });
  t.after(() => { s.closeAllConnections(); s.close(); });
  const call = async (path, body) => { const r = await fetch(`http://127.0.0.1:${s.address().port}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, data: await r.json() }; };
  const make = async (chain) => (await call('/approvals', { post: { id: 1 }, chain })).data.approval.id;
  const forged = await call(`/approvals/${await make([{ userId: 9, role: 'client' }])}/decide`, { decision: 'approved', userId: 9, role: 'client' });
  assert.deepEqual([forged.status, forged.data.code], [409, 'not_your_turn']);
  assert.equal((await call(`/approvals/${await make([{ userId: 5 }])}/decide`, { decision: 'approved', comment: 'ok' })).status, 200);
});

/* ---------- the YouTube video link ---------- */
test('a YouTube video link never reaches an address inside the network', async () => {
  const asked = [];
  const run = async (link, answers = {}, address = '93.184.216.34') => {
    asked.length = 0;
    const deps = createNativeDeps({ env: {}, accounts: { YouTube: { token: 'fixture', channelId: 'c' } }, lookupImpl: async () => [{ address, family: 4 }],
      fetchFn: async (url) => { asked.push(String(url)); return answers[url]?.() || (String(url).includes('googleapis') ? answer({ id: 'vid' }) : new Response('film')); } });
    return (await deps.publishPost({ platforms: ['YouTube'], text: 'Hi', media: [link] })).results?.[0];
  };
  for (const bad of ['http://127.0.0.1/a.mp4', 'https://169.254.169.254/a.mp4', 'https://localhost/a.mp4']) { await run(bad); assert.deepEqual(asked, [], bad); }
  await run('https://inside.example/a.mp4', {}, '10.0.0.5');
  assert.deepEqual(asked, [], 'a name that points inside');
  const to = (location) => () => new Response(null, { status: 302, headers: { location } });
  await run('https://cdn.example/a.mp4', { 'https://cdn.example/a.mp4': to('http://169.254.169.254/latest') });
  assert.deepEqual(asked, ['https://cdn.example/a.mp4'], 'a redirect that points inside');
  await run('https://cdn.example/a.mp4', { 'https://cdn.example/a.mp4': () => new Response('x', { headers: { 'content-length': String(2 ** 31) } }) });
  assert.equal(asked.length, 1, 'a video that is too large is not read');
  const good = await run('https://cdn.example/a.mp4', { 'https://cdn.example/a.mp4': to('/b.mp4') });
  assert.equal(good?.ok, true, JSON.stringify(good));
  assert.equal(asked[1], 'https://cdn.example/b.mp4');
});

/* ---------- uploads ---------- */
test('a viewer is refused before the file is read', async (t) => {
  const http = await serve(t, makeDb(t)), body = Buffer.from('not a picture and not a form');
  const r = await http('POST', '/api/media?workspace_id=1', 2, body, { 'Content-Type': 'multipart/form-data' }); // a form without a boundary fails as soon as it is read
  assert.equal(r.status, 403);
  assert.equal((await http('POST', '/api/media?workspace_id=1', 1, body, { 'Content-Type': 'multipart/form-data' })).status, 400);
});
