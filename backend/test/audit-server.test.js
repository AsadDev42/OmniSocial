'use strict';
/* Team work and client links: the real app.js against the real server with an in-memory database.
   One test for each thing that went wrong. No request leaves this machine. */
process.env.OMNI_QUIET_LOG = '1';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Module = require('node:module');
const { DatabaseSync } = require('node:sqlite');
const os = require('node:os');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');
const { deliveryRevisionDigest, sameDeliveryRevision } = require('../src/publish-delivery-receipts');

/* The shared sandbox, but its timers are kept, so a test can let two minutes pass. */
const SANDBOX = path.join(__dirname, 'app-sandbox.js');
const timers = [];
globalThis.__auditTimers = timers;
const source = fs.readFileSync(SANDBOX, 'utf8').replace('setInterval: () => 0', 'setInterval: (fn, ms) => { globalThis.__auditTimers.push([fn, ms]); return 0; }, AbortSignal');
assert.match(source, /__auditTimers/);
const box = new Module(SANDBOX, module);
box.filename = SANDBOX; box.paths = module.paths; box._compile(source, SANDBOX);
const { loadApp, standIn, ROOT } = box.exports;

const PEOPLE = { owner: 1, admin: 2, editor: 3, editor2: 4, viewer: 5 };
const mail = (who) => `${who}@example.invalid`;
const RULE = JSON.stringify({ on: true, match: 'word', words: 'GUIDE', message: 'Here it is', link: 'https://example.com/guide' });

async function studio(t) {
  const db = openDb(':memory:'), secret = 'fixture-only-audit-server';
  for (const [who, id] of Object.entries(PEOPLE)) db.prepare("INSERT INTO users(id,email,password_hash) VALUES(?,?,'x')").run(id, mail(who));
  db.exec("INSERT INTO workspaces(id,name,owner_id) VALUES(1,'Studio',1)");
  for (const [who, role] of [['owner', 'owner'], ['admin', 'admin'], ['editor', 'editor'], ['editor2', 'editor'], ['viewer', 'viewer']])
    db.prepare("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(1,?,?,?,'active')").run(PEOPLE[who], mail(who), role);
  const app = createApp(db, { jwtSecret: secret, fetchImpl: async () => { throw new Error('no outside network in tests'); } });
  const server = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
  t.after(async () => { server.closeAllConnections?.(); await new Promise((ok) => server.close(ok)); db.close(); });
  const url = 'http://127.0.0.1:' + server.address().port, token = (who) => signToken({ sub: PEOPLE[who] }, secret);
  const api = async (who, method, at, body) => {
    const r = await fetch(url + at, { method, headers: { ...(who ? { Authorization: 'Bearer ' + token(who) } : {}), 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, body: await r.json() };
  };
  const post = async (who, fields = {}) => {
    const r = await api(who, 'POST', '/api/posts', { platform: 'Instagram', account: '@studio', workspace_id: 1, timezone: 'UTC', date: '2099-02-15', time: '12:00', text: 'First text', status: 'review', ...fields });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    return r.body.id;
  };
  return { db, app, url, token, api, post, row: (id) => db.prepare('SELECT * FROM posts WHERE id=?').get(id) };
}

function browser(s, who, { network } = {}) {
  timers.length = 0;
  const app = loadApp({ fetch: network || fetch, storage: { 'sm-demo-off': '1', 'sm-backend': { url: s.url, email: mail(who), token: s.token(who) }, 'sm-local-owner': s.url + '|' + mail(who) } });
  const mine = [...timers], dialogs = [];
  app.ctx.__dialog = (o) => { dialogs.push(o); return standIn(); };
  app.run('postDialog=(o)=>__dialog(o)');
  const local = (id) => app.run('posts').find((p) => p.server_id === id);
  return { ...app, dialogs, local,
    load: async () => { await app.run('loadWorkspaces()'); for (let i = 0; i < 100 && !app.run('posts.some(p=>p.server_id)'); i++) await app.run('mergeTeamPosts()'); },
    card: (id) => app.run(`postHTML(posts.find(p=>p.server_id===${id}),false,true)`) + app.run(`postHTML(posts.find(p=>p.server_id===${id}))`),
    twoMinutes: () => { const due = mine.filter(([, ms]) => ms === 120000); assert.equal(due.length, 1); due[0][0](); },
    /* opens a post in the editor, as Edit does */
    edit: (id) => app.run(`editPost(posts.find(p=>p.server_id===${id}).id);keepEditBase()`),
    write: (text) => { app.el('p-text').value = text; },
    save: () => app.run('addPostInner()') };
}
const until = async (check, what) => { for (let i = 0; i < 300; i++) { const v = await check(); if (v) return v; await new Promise((ok) => setTimeout(ok, 10)); } assert.fail('Never happened: ' + what); };
const share = async (s, who, id, body = {}) => { const r = await s.api(who, 'POST', `/api/posts/${id}/share`, body); assert.equal(r.status, 201, JSON.stringify(r.body)); return '/api/share/' + r.body.token; };
const approve = (s, at, extra = {}) => s.api(null, 'POST', at + '/comment', { name: 'Mina', body: '', decision: 'approve', ...extra });

test('1: a client cannot approve text that was changed after the page was opened', async (t) => {
  const s = await studio(t), id = await s.post('owner'), at = await share(s, 'owner', id);
  const seen = (await s.api(null, 'GET', at)).body;
  assert.ok(seen.version);
  assert.equal((await s.api('admin', 'PUT', '/api/posts/' + id, { text: 'Text the client never saw' })).status, 200);
  for (const extra of [{ version: seen.version }, {}]) { // the page of today, and a page from an older app
    const r = await approve(s, at, extra);
    assert.equal(r.status, 409); assert.equal(r.body.code, 'post_changed');
  }
  assert.equal(s.row(id).status, 'review');
  assert.equal((await s.api(null, 'GET', at)).body.comments.length, 0);
  assert.equal((await s.api(null, 'POST', at + '/comment', { body: 'Please use blue', decision: 'changes', version: seen.version })).status, 201, 'a note still arrives');
  const now = (await s.api(null, 'GET', at)).body;
  assert.equal((await approve(s, at, { version: now.version })).status, 201);
  assert.equal(s.row(id).status, 'ready');
  assert.equal((await approve(s, at, { version: 7 })).status, 400);
});

test('1: links that were sent before the update are checked too', async (t) => {
  const s = await studio(t), id = await s.post('owner'), at = await share(s, 'owner', id);
  s.db.exec('UPDATE share_links SET shown_version = NULL');
  assert.equal((await approve(s, at)).body.code, 'post_changed', 'nobody knows what that open page shows');
  assert.equal((await s.api(null, 'GET', at)).status, 200);
  assert.equal((await approve(s, at)).status, 201);
});

test('1: the page of the client sends its version, shows the new post and keeps the comment', async (t) => {
  const s = await studio(t), id = await s.post('owner'), at = await share(s, 'owner', id), b = browser(s, 'viewer');
  Object.assign(b.ctx.location, { search: `?share=${at.split('/').pop()}&be=${encodeURIComponent(s.url)}` });
  await b.run('openShareView()');
  assert.match(b.el('share-body').innerHTML, /First text/);
  await s.api('admin', 'PUT', '/api/posts/' + id, { text: 'Second text' });
  b.el('share-comment').value = 'My words'; b.el('share-name').value = '';
  await b.run('sendShareDecision("approve")');
  assert.match(b.toasts.at(-1), /This post changed/);
  await until(() => /Second text/.test(b.el('share-body').innerHTML), 'the new post on the page');
  assert.equal(b.el('share-comment').value, 'My words');
  assert.equal(s.row(id).status, 'review');
  await b.run('sendShareDecision("approve")');
  assert.equal(s.row(id).status, 'ready');
});

test('1: an older server gets no version', async () => {
  const sent = [], network = async (url, init) => {
    if (init?.method === 'POST' && /\/comment$/.test(url)) sent.push(JSON.parse(init.body));
    return { ok: true, status: 200, json: async () => ({ post: { platform: 'Instagram', text: 'Old server' }, comments: [] }) };
  };
  const b = loadApp({ fetch: network, search: '?share=abc&be=' + encodeURIComponent('https://old.example.invalid') });
  await until(() => /Old server/.test(b.el('share-body').innerHTML), 'the post');
  b.el('share-comment').value = 'Nice'; b.el('share-name').value = '';
  await b.run('sendShareDecision("comment")');
  assert.deepEqual(sent, [{ name: '', body: 'Nice', decision: 'comment' }]);
});

test('2: the single client link lists the photos and videos of the post', async (t) => {
  const s = await studio(t), id = await s.post('owner', { media_files: JSON.stringify([{ asset_id: null, kind: 'image', name: 'menu.jpg', alt: '' }, { asset_id: null, kind: 'video', name: 'tour.mp4', alt: '' }]) });
  const got = (await s.api(null, 'GET', await share(s, 'owner', id))).body;
  assert.deepEqual(got.files.map((f) => [f.kind, f.name, f.url]), [['image', 'menu.jpg', null], ['video', 'tour.mp4', null]]);
  const b = loadApp();
  const html = b.call('sharePics', [{ kind: 'image', name: 'a.jpg', alt: '', url: '/api/media/a?sig=1' }, { kind: 'video', name: 'b.mp4', alt: 'Tour', url: 'https://files.example/b.mp4' }, got.files[0]]);
  assert.match(html, /<img data-share-src="\/api\/media\/a\?sig=1"/); assert.match(html, /<video[^>]+data-share-src="https:\/\/files\.example\/b\.mp4"/); assert.match(html, /menu\.jpg<\/b>/);
  assert.equal(b.run('sharePics(undefined)'), '');
});

test('2: a stored picture gets an address, a picture of another team does not', async (t) => {
  const s = await studio(t);
  s.app.locals.mediaStorage = { driverName: 'local', signUrl: (key) => ({ url: '/signed/' + key }) };
  s.db.exec("INSERT INTO workspaces(id,name,owner_id) VALUES(2,'Other',2)");
  const add = s.db.prepare("INSERT INTO media_assets(id,workspace_id,user_id,filename,mime_type,media_kind,size_bytes,sha256,object_key,storage_driver,status) VALUES(?,?,1,'dot.png','image/png','image',9,?,?,'local','ready')");
  const ours = 'med_' + 'a'.repeat(18), theirs = 'med_' + 'b'.repeat(18);
  add.run(ours, 1, 'a'.repeat(64), 'a'); add.run(theirs, 2, 'b'.repeat(64), 'b');
  const id = await s.post('owner', { media_files: JSON.stringify([ours, theirs].map((x) => ({ asset_id: x, kind: 'image', name: 'dot.png', alt: 'A dot' }))) });
  const { files } = (await s.api(null, 'GET', await share(s, 'owner', id))).body;
  assert.deepEqual(files.map((f) => f.url), ['/signed/' + ours, null]);
});

test('3: saving over the change of a teammate asks first and keeps what was written', async (t) => {
  const s = await studio(t), id = await s.post('owner'), b = browser(s, 'admin');
  await b.load(); b.edit(id); b.write('Admin text');
  await s.api('owner', 'PUT', '/api/posts/' + id, { text: 'Owner text' });
  await b.run('mergeTeamPosts(true)'); // the list is newer now, the editor is not
  assert.notEqual(await b.save(), true);
  assert.equal(s.row(id).text, 'Owner text');
  assert.equal(b.el('p-text').value, 'Admin text');
  assert.match(b.el('p-error').textContent, /Not saved yet/);
  assert.equal(await b.save(), true, 'the second time is a choice');
  assert.equal(s.row(id).text, 'Admin text');
});

test('3: the new version can be loaded into the editor', async (t) => {
  const s = await studio(t), id = await s.post('owner'), b = browser(s, 'admin');
  await b.load(); b.edit(id); b.write('Admin text');
  await s.api('owner', 'PUT', '/api/posts/' + id, { text: 'Owner text' });
  b.answer(true); await b.save();
  assert.equal(b.el('p-text').value, 'Owner text');
  assert.equal(s.row(id).text, 'Owner text');
  b.write('Owner text, better'); assert.equal(await b.save(), true);
  assert.equal(s.row(id).text, 'Owner text, better');
});

test('3: own changes and results of others do not ask', async (t) => {
  const s = await studio(t), id = await s.post('owner'), b = browser(s, 'admin');
  await b.load();
  await s.api('admin', 'PUT', '/api/posts/' + id, { date: '2099-03-01' }); // as Calendar does: here and on the server
  b.run(`posts.find(p=>p.server_id===${id}).date="2099-03-01"`);
  await s.api('owner', 'PUT', '/api/posts/' + id, { result_reach: 5 });
  b.edit(id); b.write('Admin text');
  assert.equal(await b.save(), true, b.el('p-error').textContent);
  assert.equal(s.row(id).text, 'Admin text'); assert.equal(s.row(id).result_reach, 5);
});

test('3: older apps save as before, and an older server gets no version', async (t) => {
  const s = await studio(t), id = await s.post('owner');
  assert.equal((await s.api('admin', 'PUT', '/api/posts/' + id, { text: 'Old app' })).status, 200);
  const sent = [], old = async (url, init) => {
    if (init?.method === 'PUT') sent.push(JSON.parse(init.body));
    const r = await fetch(url, init), d = await r.json();
    for (const p of [d, ...(d.posts || [])]) { delete p.edit_version; delete p.viewer_access; delete p.live_url; }
    return { ok: r.ok, status: r.status, json: async () => d };
  };
  const b = browser(s, 'admin', { network: old });
  await b.load(); b.edit(id); b.write('New app'); assert.equal(await b.save(), true);
  await b.run(`setPostStatus(posts.find(p=>p.server_id===${id}).id,"draft",{link:"https://example.com/p/1"})`);
  assert.equal(sent.length, 2);
  for (const body of sent) { assert.ok(!('expected_version' in body)); assert.ok(!('live_url' in body)); }
});

test('4: every two minutes the bell learns of failed posts, reviews and client replies, also with sync on', async (t) => {
  const s = await studio(t), failed = await s.post('owner', { status: 'ready' }), at = await share(s, 'owner', failed);
  for (const sync of [false, true]) {
    const b = browser(s, 'owner'); await b.load();
    b.ctx.OmniSync = { on: () => sync, session() {} };
    b.run('currentSection="dashboard"');
    b.ctx.document.hidden = false;
    s.db.prepare("INSERT INTO publish_queue(user_id,post_id,due_at,state,detail) VALUES(1,?,'2099-02-15 12:00','failed','Rejected')").run(failed);
    const waiting = await s.post('editor', { text: 'Please review ' + sync });
    assert.equal((await s.api(null, 'POST', at + '/comment', { body: 'Looks good ' + sync, decision: 'comment' })).status, 201);
    b.twoMinutes();
    await until(() => b.run('publishFailed.length') === 1 && b.local(waiting) && b.run('shareNewsCount') > 0, 'the news, sync ' + sync);
    assert.match(b.run('notifItems().needs.map(x=>x.title)').join(' | '), /client repl/);
    assert.equal(b.storage.getItem('sm-share-seen'), null, 'not on screen, so not seen');
    b.run('currentSection="queue"'); await b.run('loadShareLinks()');
    assert.notEqual(b.storage.getItem('sm-share-seen'), null);
    await b.run('loadShareLinks(true)'); assert.equal(b.run('shareNewsCount'), 0);
    s.db.exec('DELETE FROM publish_queue');
  }
});

test('5: who approves a post stands behind its Comment to DM rule', async (t) => {
  const s = await studio(t), by = (id) => JSON.parse(s.row(id).comment_dm).by;
  const viaReview = await s.post('editor', { comment_dm: RULE }), viaStatus = await s.post('editor', { comment_dm: RULE });
  assert.equal(by(viaReview), PEOPLE.editor);
  const version = (await s.api('admin', 'GET', '/api/posts')).body.posts.find((p) => p.id === viaReview).review_decision_version;
  assert.equal((await s.api('admin', 'POST', `/api/posts/${viaReview}/review-decision`, { decision: 'approve', review_decision_version: version })).status, 200);
  assert.equal((await s.api('owner', 'PUT', '/api/posts/' + viaStatus, { status: 'ready' })).status, 200);
  assert.deepEqual([by(viaReview), by(viaStatus)], [PEOPLE.admin, PEOPLE.owner]);
  const rules = (await s.api('admin', 'GET', '/api/automations?workspace_id=1')).body.post_rules;
  assert.ok(rules.every((r) => !/owner or admin/.test(r.reason)), JSON.stringify(rules));
});

test('5: with two approvals the approved version is not touched', async (t) => {
  const s = await studio(t), id = await s.post('editor', { comment_dm: RULE });
  s.db.exec('UPDATE workspaces SET requires_two_reviewers=1 WHERE id=1');
  const before = s.row(id).comment_dm;
  assert.notEqual((await s.api('owner', 'PUT', '/api/posts/' + id, { status: 'ready' })).status, 200);
  assert.equal(s.row(id).comment_dm, before);
});

test('5: comment-dm.js keeps the reason the server gives', () => {
  const file = fs.readFileSync(path.join(ROOT, 'comment-dm.js'), 'utf8');
  assert.match(file, /posts: Array\.isArray\(d\.post_rules\)/);
  const why = vm.runInNewContext(/const whyPaused = ([^\n]+)/.exec(file)[1].replace(/;$/, ''), { seen: { data: { posts: [{ post_id: 4, state: 'paused', reason: 'Not connected.' }, { post_id: 5, state: 'live', reason: '' }] } } });
  assert.equal(why({ server_id: 4, status: 'ready' }), 'Not connected.');
  assert.equal(why({ server_id: 5, status: 'ready' }), ''); assert.equal(why({ server_id: 4, status: 'draft' }), '');
});

test('6: people see only what the server lets them do with a team post', async (t) => {
  const s = await studio(t), mine = await s.post('editor'), other = await s.post('owner'), given = await s.post('owner', { status: 'draft' }), done = await s.post('owner', { status: 'ready' });
  const member = s.db.prepare('SELECT id FROM workspace_members WHERE user_id=?').get(PEOPLE.editor).id;
  assert.equal((await s.api('owner', 'PUT', '/api/posts/' + given, { assignee_member_id: member })).status, 200);
  s.db.prepare("UPDATE posts SET status='posted', date='2020-01-01' WHERE id=?").run(done);
  const ACTS = ['editPost', 'postNow', 'markPosted', 'sharePostLink', 'cycleStatus', 'delPost', 'editPostResult'];
  const shown = (b, id) => ACTS.filter((a) => b.card(id).includes(`data-act="${a}"`));
  const viewer = browser(s, 'viewer'); await viewer.load();
  for (const id of [mine, other, done]) { assert.deepEqual(shown(viewer, id), []); assert.match(viewer.card(id), /View details/); }
  viewer.run(`cycleStatus(posts.find(p=>p.server_id===${other}).id)`);
  assert.equal(viewer.dialogs.length, 0); assert.match(viewer.toasts.at(-1), /Your role/);
  const editor = browser(s, 'editor'); await editor.load();
  assert.deepEqual(shown(editor, mine), ['editPost', 'sharePostLink', 'cycleStatus', 'delPost']);
  assert.deepEqual(shown(editor, given), ['editPost', 'cycleStatus']);
  assert.deepEqual(shown(editor, other), []); assert.deepEqual(shown(editor, done), []);
  editor.run(`cycleStatus(posts.find(p=>p.server_id===${mine}).id)`);
  assert.deepEqual([...editor.dialogs[0].body.matchAll(/data-status="(\w+)"/g)].map((m) => m[1]).sort(), ['draft', 'review']);
  /* and the server agrees */
  assert.equal((await s.api('editor', 'PUT', '/api/posts/' + given, { text: 'Assigned text' })).status, 200);
  assert.equal((await s.api('editor', 'DELETE', '/api/posts/' + given)).status, 403);
  assert.equal((await s.api('editor', 'PUT', '/api/posts/' + other, { text: 'No' })).status, 403);
  const owner = browser(s, 'owner'); await owner.load();
  assert.deepEqual(shown(owner, mine), ['editPost', 'postNow', 'markPosted', 'sharePostLink', 'cycleStatus', 'delPost', 'editPostResult']);
});

test('7: the link of a live team post reaches the teammates, and can be taken out again', async (t) => {
  const s = await studio(t), id = await s.post('owner', { status: 'ready' }), a = browser(s, 'owner'), b = browser(s, 'admin'), link = 'https://www.instagram.com/p/abc123/';
  s.db.prepare("UPDATE posts SET date='2020-01-01' WHERE id=?").run(id);
  await a.load(); await b.load();
  const p = (x) => `posts.find(p=>p.server_id===${id})`;
  await a.run(`setPostStatus(${p()}.id,"posted",{link:"${link}"})`);
  assert.equal(s.row(id).live_url, link);
  await b.run('mergeTeamPosts()'); assert.equal(b.local(id).live_url, link);
  const next = 'https://www.instagram.com/p/xyz789/';
  await b.run(`savePostResult(${p()},{reach:1,saves:0,clicks:0},"${next}")`);
  await a.run('mergeTeamPosts()'); assert.equal(a.local(id).live_url, next);
  await b.run(`savePostResult(${p()},{reach:1,saves:0,clicks:0},"")`);
  await a.run('mergeTeamPosts()'); assert.equal(a.local(id).live_url, '');
  for (const bad of ['javascript:alert(1)', 'https://a b', 5, 'https://example.com/' + 'x'.repeat(500)])
    assert.equal((await s.api('owner', 'PUT', '/api/posts/' + id, { live_url: bad })).status, 400, String(bad).slice(0, 30));
});

test('7: a link that only this browser knows stays, and old delivery receipts still match', async (t) => {
  const s = await studio(t), id = await s.post('owner'), b = browser(s, 'owner');
  await b.load(); b.run(`posts.find(p=>p.server_id===${id}).live_url="https://example.com/p/2"`);
  await b.run('mergeTeamPosts()'); assert.equal(b.local(id).live_url, 'https://example.com/p/2');
  const now = s.row(id), { live_url: _gone, ...before } = now;
  assert.equal(deliveryRevisionDigest(now), deliveryRevisionDigest(before));
  assert.ok(sameDeliveryRevision(now, { ...now, live_url: 'https://example.com/p/2' }));
});

test('The new columns are added to a database that exists already, and its rows stay', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'omni-audit-')), 'old.db');
  try {
    openDb(file).close();
    const old = new DatabaseSync(file);
    old.exec("ALTER TABLE posts DROP COLUMN live_url; ALTER TABLE share_links DROP COLUMN shown_version; INSERT INTO users(id,email,password_hash) VALUES(1,'a@example.invalid','x'); INSERT INTO posts(user_id,platform,text) VALUES(1,'Instagram','Kept')");
    old.close();
    for (let i = 0; i < 2; i++) { const db = openDb(file); assert.deepEqual({ ...db.prepare('SELECT text, live_url FROM posts').get() }, { text: 'Kept', live_url: null }); db.prepare('SELECT shown_version FROM share_links').all(); db.close(); }
  } finally { fs.rmSync(path.dirname(file), { recursive: true, force: true }); }
});

/* The MCP block of Settings, taken out of the file and run with real requests. */
function keyBlock(s, who) {
  const file = fs.readFileSync(path.join(ROOT, 'settings-tabs.js'), 'utf8');
  const code = file.slice(file.indexOf('  /* Keys for an AI app.'), file.indexOf('  /* ---------- backup ---------- */'));
  assert.ok(code.length > 500);
  const parts = new Map(), saved = [], copied = [], toasts = [];
  const $ = (q) => { if (!parts.has(q)) { const on = {}; parts.set(q, { value: '', innerHTML: '', hidden: true, disabled: false, focus() {}, select() {}, addEventListener: (k, f) => { on[k] = f; }, fire: (e = {}) => on.click({ currentTarget: parts.get(q), ...e }) }); } return parts.get(q); };
  const ctx = { $, JSON, Date, String, encodeURIComponent, workspaceId: 1, backend: { url: s.url, token: s.token(who) }, console,
    row: (label, control, hint) => `[${label}|${control}|${hint}]`, esc: (v) => String(v), toast: (m) => toasts.push(m), copyText: (v) => copied.push(v),
    askDialog: async () => 'Desk helper', askConfirm: async () => true, store: { set: (...a) => saved.push(a) }, localStorage: { setItem: (...a) => saved.push(a) },
    beFetch: async (at, o = {}) => { const r = await s.api(who, o.method || 'GET', at, o.body && JSON.parse(o.body)); if (r.status >= 400) throw Object.assign(new Error(r.body.error), { status: r.status }); return r.body; } };
  vm.runInNewContext(code + '\n;globalThis.paintKeys = paintKeys;', ctx);
  return { ctx, $, saved, copied, toasts };
}

test('8: a key for an AI app is made with a click, shown once, listed and revoked', async (t) => {
  const s = await studio(t), k = keyBlock(s, 'owner');
  k.ctx.paintKeys(true);
  assert.equal(s.db.prepare('SELECT COUNT(*) n FROM api_keys').get().n, 0, 'nothing is made without a click');
  await k.$('#wt-key-new').fire();
  const key = k.$('#wt-key-value').value;
  assert.match(key, /^omni_live_/); assert.equal(k.$('#wt-key-once').hidden, false);
  k.$('#wt-mcp-copy').fire(); assert.match(k.copied[0], new RegExp('Bearer ' + key));
  const mcp = () => fetch(s.url + '/api/mcp', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) }).then(async (r) => { await r.text(); return r.status; });
  assert.equal(await mcp(), 200);
  k.$('#wt-key-done').fire();
  assert.equal(k.$('#wt-key-value').value, ''); assert.equal(k.$('#wt-key-once').hidden, true);
  assert.match(k.$('#wt-key-list').innerHTML, /Desk helper/); assert.ok(!k.$('#wt-key-list').innerHTML.includes(key));
  const id = s.db.prepare('SELECT id FROM api_keys').get().id;
  await k.$('#wt-key-list').fire({ target: { closest: () => ({ dataset: { keyOff: id, keyName: 'Desk helper' } }) } });
  assert.equal(await mcp(), 401); assert.equal(k.$('#wt-key-list').innerHTML, '');
  assert.deepEqual(k.saved, []);
});

test('8: a viewer gets the reason, and signing out clears the key', async (t) => {
  const s = await studio(t), v = keyBlock(s, 'viewer');
  v.ctx.paintKeys(true); await v.$('#wt-key-new').fire();
  assert.match(v.toasts[0], /^The key could not be created\. /);
  const k = keyBlock(s, 'owner'); k.ctx.paintKeys(true); await k.$('#wt-key-new').fire(); assert.ok(k.$('#wt-key-value').value);
  k.ctx.backend.token = ''; k.ctx.paintKeys(false);
  assert.equal(k.$('#wt-key-value').value, ''); assert.equal(k.$('#wt-key-list').innerHTML, '');
});

test('the details of a post offer only what the role allows', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../app.js'), 'utf8');
  const body = src.slice(src.indexOf('function postDetails('), src.indexOf('/* The post is already live: keep the link'));
  assert.match(body, /can=postRights\(p\)/);
  assert.match(body, /can\.edit\?`<button[^`]*data-pd="editPost"/);
  assert.match(body, /hand&&can\.post\?/);
});
