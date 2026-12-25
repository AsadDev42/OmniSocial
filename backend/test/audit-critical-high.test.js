'use strict';
/* The critical and high findings of the audit of December 25: one check for each repaired fault.
   All people, tokens and channels are invented, and no address outside is called. */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp, ROOT } = require('./app-sandbox');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');
const { loadKey, encryptToken } = require('../src/crypto-box');
const { runOnce } = require('../src/scheduler');
const { createJobStore } = require('../src/job-store');
const { neverSent, maybeSent, unclearStatus } = require('../src/delivery-errors');
const { signMetaWebhookPayload, processAutomationJobs } = require('../src/automations-engine');

const SECRET = 'fixture-secret-for-this-test-only-123';
const answer = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });

/* A team with an owner (1), an editor (2), an admin (3) and a viewer (4), and a second team of the owner. */
async function server(t, options = {}) {
  const db = openDb(':memory:');
  for (const [id, name] of [[1, 'owner'], [2, 'editor'], [3, 'admin'], [4, 'viewer']]) {
    db.prepare('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)').run(id, name + '@example.invalid', 'x');
  }
  db.exec("INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'Client A', 1), (2, 'Client B', 1)");
  for (const [ws, id, role] of [[1, 1, 'owner'], [1, 2, 'editor'], [1, 3, 'admin'], [1, 4, 'viewer'], [2, 1, 'owner']]) {
    db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (?, ?, ?, ?, 'active')").run(ws, id, role + '@example.invalid', role);
  }
  const app = createApp(db, { jwtSecret: SECRET, fetchImpl: async () => { throw new Error('no network in this test'); }, ...options });
  const s = await new Promise((done) => { const x = app.listen(0, '127.0.0.1', () => done(x)); });
  t.after(() => { s.closeAllConnections(); s.close(); db.close(); });
  const http = async (method, address, who, body) => {
    const token = typeof who === 'number' ? signToken({ sub: who }, SECRET) : who;
    const r = await fetch(`http://127.0.0.1:${s.address().port}${address}`, { method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
    return { status: r.status, data: await r.json() };
  };
  const raw = (address, body, headers) => fetch(`http://127.0.0.1:${s.address().port}${address}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body });
  const post = (author, status, text, ws = 1) => Number(db.prepare(`INSERT INTO posts (user_id, author_id, workspace_id, platform, account, text, date, time, status, approved_by)
    VALUES (?, ?, ?, 'Facebook Page', '@brand', ?, '2099-01-05', '10:00', ?, ?)`).run(author, author, ws, text, status, status === 'ready' ? 1 : null).lastInsertRowid);
  const row = (id) => db.prepare('SELECT text, status, approved_by, date FROM posts WHERE id = ?').get(id);
  const tool = async (key, name, args = {}) => {
    const r = await http('POST', '/api/mcp', key, { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } });
    return { error: Boolean(r.data.error || r.data.result?.isError), text: r.data.result?.content?.[0]?.text || r.data.error?.message || '' };
  };
  const key = async (who, scopes) => (await http('POST', '/api/api-keys', who, { workspace_id: 1, name: 'k', scopes })).data.secret;
  return { db, http, raw, post, row, tool, key };
}

/* ---------- 1: a sync while a post goes out ---------- */
test('a sync while the post is on its way does not send it twice', async (t) => {
  const tokenKey = loadKey(crypto.randomBytes(32).toString('hex'), SECRET), sent = [];
  let during = null;
  const up = async (_url, init) => {
    sent.push(JSON.parse(init.body).text);
    if (during) { const run = during; during = null; await run(); }
    return answer({ ok: true, result: { message_id: sent.length, chat: { id: -1001, username: 'queue_fixture' } } });
  };
  const f = await server(t, { fetchImpl: up });
  f.db.prepare(`INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status, access_token_enc, external_account_id)
    VALUES (1, 1, 'direct', 'Telegram Channel', '@q', 'connected', ?, '7')`).run(encryptToken(JSON.stringify({ botToken: '123456789:fixture_only_channel_token_12345', chatId: '@queue_fixture' }), tokenKey));
  const due = new Date(Date.now() - 3e5).toISOString();
  const mine = (text, more = {}) => ({ platform: 'Telegram Channel', account: '@q', text, comment: '', media: '', date: due.slice(0, 10), time: due.slice(11, 16), status: 'ready', recycle: 0,
    post_type: 'post', timezone: 'UTC', history: '[]', variants: '{}', result_reach: 0, result_saves: 0, result_clicks: 0, sort_order: 0, ...more });
  assert.equal((await f.http('POST', '/api/sync', 1, { posts: [mine('Hello')] })).status, 200);
  const id = f.db.prepare('SELECT id FROM posts').get().id;
  const version = () => f.db.prepare('SELECT sync_version v FROM users WHERE id = 1').get().v;
  during = async () => assert.equal((await f.http('POST', '/api/sync', 1, { base_version: version(), posts: [mine('Hello', { server_id: id }), mine('Other', { status: 'draft' })] })).status, 200);
  const tick = (now) => runOnce(f.db, {}, now, { tokenKey, fetchImpl: up, lookupImpl: async () => [{ address: '149.154.167.220', family: 4 }], pollRss: false, processDigests: false, processPlugs: false, processAutomations: false });
  for (const minutes of [0, 1, 2]) await tick(new Date(Date.now() + minutes * 60000));
  assert.deepEqual(sent, ['Hello']);
  assert.equal(f.row(id).status, 'posted');
});

test('a sync from an app that does not know a setting leaves that setting alone', async (t) => {
  const f = await server(t);
  const base = { platform: 'Telegram Channel', account: '@q', text: 'Later', status: 'draft', date: '2099-01-01', time: '10:00' };
  await f.http('POST', '/api/sync', 1, { posts: [base] });
  const { id } = f.db.prepare('SELECT id FROM posts').get();
  f.db.prepare('UPDATE posts SET repeat_every_days = 7, thread_delay_minutes = 10 WHERE id = ?').run(id);
  const { v } = f.db.prepare('SELECT sync_version v FROM users WHERE id = 1').get();
  assert.equal((await f.http('POST', '/api/sync', 1, { base_version: v, posts: [{ ...base, text: 'Later!', server_id: id }] })).status, 200);
  assert.deepEqual({ ...f.db.prepare('SELECT text, repeat_every_days r, thread_delay_minutes d FROM posts WHERE id = ?').get(id) }, { text: 'Later!', r: 7, d: 10 });
});

/* ---------- 2: a reply that may have gone out ---------- */
test('only an error from before the connection counts as never sent', () => {
  const broken = (code) => Object.assign(new TypeError('fetch failed'), { cause: { code } });
  assert.equal(neverSent(broken('ECONNREFUSED')), true);
  assert.equal(maybeSent(broken('ECONNRESET')), true);
  assert.deepEqual([500, 503, 408, 400, 429].map((s) => Boolean(unclearStatus(s))), [true, true, true, false, false]);
});

for (const [what, fail] of [['the connection breaks', () => { throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } }); }],
  ['Meta answers 502', () => answer({ error: { message: 'Bad gateway' } }, 502)]]) {
  test(`a public reply is not repeated when ${what}`, async (t) => {
    const encryptionKey = crypto.randomBytes(32), start = Date.now(), appSecret = 'fixture-meta-app-secret';
    const f = await server(t, { metaAppSecret: appSecret, metaVerifyToken: 'fixture' });
    const connection = Number(f.db.prepare(`INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, external_account_id, status, scopes, access_token_enc)
      VALUES (1, 1, 'facebook', 'Facebook Page', 'P', '123456789', 'connected', 'pages_read_engagement,pages_manage_engagement,pages_messaging', ?)`).run(encryptToken('synthetic', encryptionKey)).lastInsertRowid);
    const rule = await f.http('POST', '/api/automations', 1, { workspace_id: 1, name: 'n', platform: 'Facebook Page', connection_id: connection, enabled: true, match_type: 'keyword_contains', keywords: ['INFO'], public_reply_templates: ['Thanks'], dm_templates: ['Here'] });
    assert.equal(rule.status, 201);
    const raw = JSON.stringify({ object: 'page', entry: [{ id: '123456789', changes: [{ field: 'feed', value: { item: 'comment', verb: 'add', comment_id: '123456789_9', post_id: '123456789_8', message: 'INFO', from: { id: '987654321', name: 'F' } } }] }] });
    const hook = await f.raw('/api/webhooks/meta/comments', raw, { 'X-Hub-Signature-256': signMetaWebhookPayload(raw, appSecret) });
    assert.equal(hook.status, 200);
    let replies = 0;
    for (let i = 0; i < 6; i++) {
      await processAutomationJobs(f.db, { now: new Date(start + i * 120000), encryptionKey, fetchImpl: async (u) => {
        if (!String(u).endsWith('/comments')) return answer({ message_id: 'm' });
        replies++;
        return fail();
      } });
    }
    assert.equal(replies, 1);
    assert.equal(f.db.prepare('SELECT status FROM automation_runs').get().status, 'verify_hold');
  });
}

test('a server that stops while sending holds the job; it is not sent again', () => {
  const db = openDb(':memory:'), store = createJobStore(db), at = (n) => new Date(Date.parse('2026-12-25T09:00:00Z') + n * 60000).toISOString();
  db.exec("INSERT INTO users (id, email, password_hash) VALUES (1, 'a@example.invalid', 'x'); INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'W', 1)");
  store.enqueue({ workspaceId: 1, jobType: 'fixture', payload: {}, idempotencyKey: 'one', scheduledForUtc: at(0) });
  const [job] = store.claimDue({ workerId: 'w1', limit: 1, nowIso: at(1), jobTypes: ['fixture'] });
  assert.ok(store.markDispatchStarted(job.id, 'w1', { reason: 'Check it first', nowIso: at(1) }).ok);
  store.reclaimExpiredLeases(at(600));
  assert.equal(store.claimDue({ workerId: 'w2', limit: 1, nowIso: at(601), jobTypes: ['fixture'] }).length, 0);
  assert.equal(db.prepare('SELECT state FROM workflow_jobs').get().state, 'verify_hold');
  db.close();
});

/* ---------- 6: the public API follows the roles of the app ---------- */
test('a viewer changes nothing through the public API', async (t) => {
  const f = await server(t), id = f.post(1, 'ready', 'Approved'), q = '?workspace_id=1';
  for (const [method, address, body] of [['PATCH', '/api/v1/posts/' + id, { text: 'x' }], ['PATCH', '/api/v1/posts/' + id + '/reschedule', { date: '2099-02-02', time: '11:00' }], ['DELETE', '/api/v1/posts/' + id],
    ['POST', '/api/v1/webhooks', { target_url: 'https://hooks.example.com/x', events: ['post.ready'] }], ['POST', '/api/v1/rss-feeds', { feed_url: 'https://feed.example.com/x.xml', name: 'f' }]]) {
    assert.equal((await f.http(method, address + q, 4, body)).status, 403, method + ' ' + address);
  }
  assert.deepEqual({ ...f.row(id) }, { text: 'Approved', status: 'ready', approved_by: 1, date: '2099-01-05' });
  assert.equal((await f.http('POST', '/api/v1/webhooks' + q, 2, { target_url: 'https://hooks.example.com/x', events: ['post.ready'] })).status, 403, 'webhooks are for admins');
});

test('an editor changes only own posts, and an approved one goes back to review', async (t) => {
  const f = await server(t), q = '?workspace_id=1', theirs = f.post(1, 'ready', 'Of the owner'), out = f.post(2, 'posted', 'Is out');
  assert.equal((await f.http('PATCH', '/api/v1/posts/' + theirs + q, 2, { text: 'x' })).status, 403);
  assert.equal((await f.http('PATCH', '/api/v1/posts/' + out + q, 2, { text: 'x' })).status, 403);
  const edited = f.post(2, 'ready', 'Mine'), moved = f.post(2, 'ready', 'Mine too'), byAdmin = f.post(2, 'ready', 'Third');
  assert.equal((await f.http('PATCH', '/api/v1/posts/' + edited + q, 2, { text: 'Changed after approval' })).status, 200);
  assert.equal((await f.http('PATCH', '/api/v1/posts/' + moved + '/reschedule' + q, 2, { date: '2099-02-02', time: '11:00' })).status, 200);
  for (const id of [edited, moved]) assert.deepEqual([f.row(id).status, f.row(id).approved_by], ['review', null]);
  assert.equal((await f.http('PATCH', '/api/v1/posts/' + byAdmin + q, 3, { text: 'Admin edit' })).status, 200);
  assert.equal(f.row(byAdmin).status, 'ready');
});

/* ---------- 7: access ends with the membership ---------- */
test('the key of a person who left the team stops at once', async (t) => {
  const f = await server(t), key = await f.key(3, ['post.read']);
  assert.equal((await f.http('GET', '/api/v1/posts', key)).status, 200);
  f.db.prepare('DELETE FROM workspace_members WHERE workspace_id = 1 AND user_id = 3').run();
  assert.equal((await f.http('GET', '/api/v1/posts', key)).status, 401);
  assert.notEqual((await f.http('POST', '/api/mcp', key, { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'list_posts', arguments: {} } })).status, 200);
});

/* ---------- 8: a key sees one workspace, and only what it may read ---------- */
test('a key works in its own workspace only', async (t) => {
  const f = await server(t);
  f.post(1, 'draft', 'Text of client A');
  const other = f.post(1, 'draft', 'Text of client B', 2);
  const key = await f.key(1, ['post.read', 'post.draft', 'mcp.read', 'channel.read']);
  const list = await f.tool(key, 'list_posts');
  assert.ok(!list.error && list.text.includes('client A') && !list.text.includes('client B'), list.text.slice(0, 300));
  const spaces = await f.tool(key, 'list_workspaces');
  assert.ok(spaces.text.includes('Client A') && !spaces.text.includes('Client B'));
  assert.equal((await f.tool(key, 'get_post', { id: other })).error, true);
  assert.equal((await f.tool(key, 'update_post', { id: other, text: 'x' })).error, true);
  assert.equal((await f.tool(key, 'list_team_members', { workspace_id: 2 })).error, true);
  assert.equal(f.row(other).text, 'Text of client B');
});

test('a key reads only what its rights name', async (t) => {
  const f = await server(t), key = await f.key(1, ['slot.read']);
  for (const name of ['list_posts', 'list_outreach', 'list_inbox', 'list_workspaces', 'list_accounts', 'publish_queue']) {
    const r = await f.tool(key, name);
    assert.ok(r.error && /scope_insufficient/.test(r.text), name + ': ' + r.text.slice(0, 120));
  }
});

/* ---------- 9: tokens in .env belong to the owner of the server ---------- */
test('only the owner of the server uses the platform tokens in .env', async (t) => {
  const used = [], env = { FACEBOOK_PAGE_TOKEN: 'fixture', FACEBOOK_PAGE_ID: '99', WHATSAPP_TOKEN: 'fixture', WHATSAPP_PHONE_NUMBER_ID: '77', WHATSAPP_VERIFY_TOKEN: 'fixture', OMNI_SUPERADMIN_EMAILS: 'owner@example.invalid' };
  const f = await server(t, { env, completeDeps: { env }, fetchImpl: async (u) => { used.push(String(u)); return answer({ id: '99_1' }); } });
  const publish = (who) => f.http('POST', '/api/complete/publish-now', who, { post: { platforms: ['Facebook Page'], platform: 'Facebook Page', text: 'Hello', caption: 'Hello' } });
  const stranger = await publish(3);
  assert.equal(stranger.data.result.ok, false);
  assert.equal((await f.http('POST', '/api/complete/whatsapp/connect', 3, { method: 'meta_api' })).data.code, 'not_connected');
  await publish(1);
  assert.equal(used.length, 0, 'the address of the owner is not confirmed yet');
  f.db.prepare("UPDATE users SET email_verified_at = datetime('now') WHERE id = 1").run();
  const own = await publish(1);
  assert.ok(own.data.result.ok && used.length > 0, JSON.stringify(own.data).slice(0, 300));
});

/* ---------- 3: editing a post that changed meanwhile ---------- */
function editing(change, form) {
  const app = loadApp();
  app.run(`posts=[{id:1,order:1,platform:"Instagram",account:"@a",text:"Old text",status:"ready",date:"2099-01-01",time:"10:00",timezone:"Asia/Karachi",comment:"",history:[]}];editId=1;keepOwnBase();${change}`);
  app.ctx.__form = { platform: 'Instagram', account: '@a', text: 'Old text', status: 'ready', date: '2099-01-01', time: '10:00', timezone: 'Asia/Karachi', comment: '', history: [{ what: 'Post edited' }], ...form };
  return JSON.parse(app.run('JSON.stringify(ownEdit(posts[0],__form))'));
}
test('a post that went out while its editor was open stays posted', () => {
  const saved = editing('Object.assign(posts[0],{status:"posted",date:"2026-12-25",time:"09:00",history:[{what:"Published"}]});', { comment: 'First comment' });
  assert.deepEqual([saved.status, saved.date, saved.time, saved.comment], ['posted', '2026-12-25', '09:00', 'First comment']);
  assert.deepEqual(saved.history.map((h) => h.what), ['Published', 'Post edited']);
});
test('an edit writes only what was changed in it', () => {
  const saved = editing('posts[0].text="Newer text";', { date: '2099-02-02' });
  assert.deepEqual([saved.text, saved.date], ['Newer text', '2099-02-02']);
  assert.equal(editing('', { text: 'My text' }).text, 'My text');
});
test('new data waits while someone writes in the editor', () => {
  const sync = fs.readFileSync(path.join(ROOT, 'sync-records.js'), 'utf8'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const pages = /pages === "queue" && \[([^\]]+)\]/.exec(sync)[1].split(',').map((x) => x.trim().replace(/"/g, ''));
  for (const page of pages) assert.ok(html.includes(`id="s-${page}"`), page + ' is a page of the app');
});

/* ---------- 5: a backup that fills most of the room ---------- */
function room(app, limit) {
  const box = app.ctx.localStorage, set = box.setItem;
  box.setItem = (k, v) => {
    let size = String(v).length;
    for (let i = 0; i < box.length; i++) if (box.key(i) !== String(k)) size += box.getItem(box.key(i)).length;
    if (size > limit) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
    set(k, v);
  };
}
test('lists that fill more than half of the room are saved', () => {
  const app = loadApp();
  app.run('posts=[{id:1,text:"x".repeat(60000)}]');
  room(app, 90000);
  assert.equal(app.run('saveAll()'), true);
  assert.equal(JSON.parse(app.ctx.localStorage.getItem('sm-posts'))[0].text.length, 60000);
});
test('when the lists do not fit, all of them stay as they were', () => {
  const app = loadApp();
  app.run('posts=[{id:1,text:"old"}];outreach=[{id:2,brand:"Old"}];saveAll()');
  const before = ['sm-posts', 'sm-outreach', 'sm-inbox', 'sm-stats'].map((k) => app.ctx.localStorage.getItem(k));
  room(app, 90000);
  app.run('posts=[{id:1,text:"n".repeat(60000)}];outreach=[{id:2,brand:"n".repeat(60000)}]');
  assert.equal(app.run('saveAll()'), false);
  assert.deepEqual(['sm-posts', 'sm-outreach', 'sm-inbox', 'sm-stats'].map((k) => app.ctx.localStorage.getItem(k)), before);
});

/* ---------- 4: STOP ---------- */
function contacts(chats) {
  const app = loadApp({ storage: { 'sm-demo-off': '1', 'sm-wa-local-threads': chats } });
  let built = false;
  app.ctx.document.getElementById = (id) => (id === 'crm-mounted' && !built ? null : app.el(id));
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'contacts-crm.js'), 'utf8'), app.ctx, { filename: 'contacts-crm.js' });
  built = true;
  return app;
}
test('a person who wrote STOP in WhatsApp does not become a lead with a reminder', () => {
  const app = contacts([{ id: 'w1', displayName: 'Mira', phone: '+92 300 1234567', optedOut: true, messages: [] }]);
  const add = (phone) => JSON.parse(app.run(`JSON.stringify(OmniContacts.upsert({name:"P ${phone}",phone:"${phone}",stage:"lead",followUpAt:"2099-01-01"}))`));
  const stopped = add('0300 1234567'), other = add('0300 7654321');
  assert.deepEqual([stopped.stage, stopped.optedOut, stopped.followUpAt], ['opted_out', true, '']);
  assert.deepEqual([other.stage, other.optedOut, other.followUpAt], ['lead', false, '2099-01-01']);
});
test('a funnel does not offer people who wrote STOP', () => {
  const source = fs.readFileSync(path.join(ROOT, 'funnel-flow.js'), 'utf8');
  const rows = [{ displayName: 'Stopped', phone: '1', optedOut: true }, { displayName: 'Open', phone: '2' }];
  const start = source.indexOf('  function whatsappPeople()'), end = source.indexOf('  function outreachPeople()');
  const people = vm.runInNewContext(source.slice(start, end) + ';whatsappPeople()', { rows: () => rows });
  assert.deepEqual(Array.from(people, (p) => p.name), ['Open']);
});
