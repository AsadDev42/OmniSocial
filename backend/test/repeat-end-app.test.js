'use strict';
/* The last day of a repeating post, in the real app.js: copies, words, CSV and the sync with the real server. No request leaves this machine. */
process.env.OMNI_QUIET_LOG = '1';
const test = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');
const { loadApp } = require('./app-sandbox');

const NOW = Date.parse('2026-12-23T10:00:00Z');
const row = (fields) => ({ id: 1, order: 1, platform: 'Instagram', account: '@studio', text: 'Studio news', date: '2026-12-23', time: '09:00',
  status: 'ready', timezone: 'UTC', post_type: 'post', variants: {}, history: [], recycle: 7, ...fields });
const open = (list, more = {}) => loadApp({ now: NOW, storage: { 'sm-posts': list }, ...more });

async function server(t) {
  const db = openDb(':memory:'), secret = 'fixture-only-repeat-end';
  for (const [id, who] of [[1, 'owner'], [2, 'editor']]) db.prepare("INSERT INTO users(id,email,password_hash) VALUES(?,?,'x')").run(id, who + '@example.invalid');
  db.exec("INSERT INTO workspaces(id,name,owner_id) VALUES(1,'Studio',1)");
  for (const [id, role] of [[1, 'owner'], [2, 'editor']]) db.prepare("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(1,?,?,?,'active')").run(id, `u${id}@example.invalid`, role);
  const live = createApp(db, { jwtSecret: secret });
  const s = await new Promise((ok) => { const x = live.listen(0, '127.0.0.1', () => ok(x)); });
  t.after(async () => { s.closeAllConnections?.(); await new Promise((ok) => s.close(ok)); db.close(); });
  const url = 'http://127.0.0.1:' + s.address().port, token = (id = 1) => signToken({ sub: id }, secret);
  const api = async (method, at, body) => {
    const r = await fetch(url + at, { method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, body: await r.json() };
  };
  /* The app signed in to this server */
  const app = (list, id = 1) => {
    const a = loadApp({ storage: { 'sm-posts': list }, fetch: (u, o) => fetch(u, o) });
    a.run(`Object.assign(backend,${JSON.stringify({ url, token: token(id), email: 'owner@example.invalid' })});0`);
    return a;
  };
  return { db, api, app };
}

test('a repeat stops after its last day, and the copy on that day is still made', () => {
  const a = open([]);
  assert.deepEqual(a.call('nextRepeat', row({ recycle_until: '2026-12-30' })), { date: '2026-12-30', ended: false });
  assert.deepEqual(a.call('nextRepeat', row({ recycle_until: '2026-12-29' })), { date: '2026-12-30', ended: true });
  assert.equal(a.call('nextRepeat', row({})).ended, false, 'no last day means it goes on');
  assert.equal(a.call('nextRepeat', row({ recycle: 0, recycle_until: '2026-12-24' }), 14).ended, false, 'a last day without a repeat says nothing');
});

test('marking a post as posted makes the next copy only up to the last day, one by one and in bulk', async () => {
  const goes = open([row({ recycle_until: '2027-01-10' })]);
  await goes.run('setPostStatus(1,"posted",{now:true})');
  const made = goes.run('posts');
  assert.equal(made.length, 2);
  assert.deepEqual([made[1].date, made[1].status, made[1].recycle, made[1].recycle_until], ['2026-12-30', 'draft', 7, '2027-01-10']);

  const last = open([row({ recycle_until: '2026-12-29' })]);
  await last.run('setPostStatus(1,"posted",{now:true})');
  assert.equal(last.run('posts.length'), 1);
  assert.match(last.toasts.at(-1), /last repeat/);

  const bulk = open([row({ recycle_until: '2026-12-29' }), row({ id: 2, text: 'Another one' })]);
  bulk.run('selectedPosts.add(1);selectedPosts.add(2)');
  await bulk.run('bulkStatus("posted")');
  assert.deepEqual(bulk.run('posts.filter(p=>p.status==="draft").map(p=>p.text)'), ['Another one']);
  assert.match(bulk.toasts.at(-1), /1 post was the last of its repeat/);
});

test('Repeat in 7 days respects the last day and says why there is no copy', () => {
  const a = open([row({ recycle_until: '2026-12-29' })]);
  a.run('recyclePost(1)');
  assert.equal(a.run('posts.length'), 1);
  assert.match(a.toasts.at(-1), /repeats until Tue 29 Dec/);
});

test('the words and the plan under the field are right', () => {
  const a = open([]);
  assert.equal(a.call('repeatWords', row({})), 'every 7 days');
  assert.equal(a.call('repeatWords', row({ recycle_until: '2026-12-30' })), 'every 7 days until Wed 30 Dec');
  assert.equal(a.call('repeatWords', row({ recycle_until: '2027-01-06' })), 'every 7 days until Wed 6 Jan 2027');
  assert.deepEqual(a.call('repeatPlan', 7, '2026-12-23', '2027-01-13'), { n: 3, last: '2027-01-13' });
  assert.deepEqual(a.call('repeatPlan', 30, '2026-12-23', '2027-01-13'), { n: 0, last: '' });
});

test('the Queue row and the card both say when the repeat ends', () => {
  const a = open([row({ recycle_until: '2027-01-20' })]);
  a.run('renderPosts()');
  assert.match(a.el('posts').innerHTML, /Repeats every 7 days until Wed 20 Jan 2027/);
  assert.doesNotMatch(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', '..', 'app.js'), 'utf8'), /Repeats every /, 'the words come from repeatWords only');
});

test('a damaged last day is dropped, and one without a repeat does not count', () => {
  const a = open([row({ recycle_until: '2027-02-30' }), row({ id: 2, text: 'b', recycle: 0, recycle_until: '2027-02-10' }), row({ id: 3, text: 'c' })]);
  assert.deepEqual(a.run('posts.map(p=>p.recycle_until===undefined?"unknown":p.recycle_until)'), ['', '', 'unknown']);
});

test('Stop repeating changes one post and Undo brings back both the repeat and its last day', async () => {
  const a = open([row({ recycle_until: '2027-01-10' }), row({ id: 2, text: 'Other' })]);
  a.run('var undo;toast=(m,u)=>{__toast(m);undo=u;}');
  await a.run('stopRepeat(1)');
  assert.deepEqual(a.run('posts.map(p=>[p.recycle,p.recycle_until||""])'), [[0, ''], [7, '']]);
  a.run('undo()');
  assert.deepEqual(a.run('[posts[0].recycle,posts[0].recycle_until]'), [7, '2027-01-10']);
});

test('CSV carries the last day out and back, and explains a wrong one', () => {
  const a = open([]);
  assert.ok(a.run('CSV_HEAD.posts').includes('recycle_until'));
  const read = (over) => a.run(`(()=>{const v=${JSON.stringify({ text: 'Hello', platform: 'Instagram', account: '@studio', recycle: '7', recycle_until: '2027-01-10', ...over })};const get=n=>v[n]||"";return readPostLine(get,get,new Map(),2);})()`);
  assert.equal(read({}).item.recycle_until, '2027-01-10');
  assert.match(read({ recycle_until: 'soon' }).why, /not a date/);
  assert.match(read({ recycle: '' }).why, /Add 7, 14 or 30/);
});

test('personal sync: the last day reaches the server, comes back, and a browser that never saw it does not wipe it', async (t) => {
  const { db, api, app } = await server(t);
  const a = app([row({ status: 'draft', recycle_until: '2099-01-10' })]);
  await a.run('backendPushInner(true)');
  assert.deepEqual({ ...db.prepare('SELECT recycle,recycle_until FROM posts').get() }, { recycle: 7, recycle_until: '2099-01-10' });

  /* Another device of the same person takes it in */
  const b = app([]);
  await b.run('backendPullInner(true)');
  assert.deepEqual(b.run('posts.map(p=>[p.recycle,p.recycle_until])'), [[7, '2099-01-10']]);

  /* A browser with the post from before this version: it has no idea of a last day. The server refuses, nothing is lost,
     and the next look at the server brings the day here. */
  const id = db.prepare('SELECT id FROM posts').get().id, version = (await api('GET', '/api/sync')).body.sync_version;
  const c = app([row({ status: 'draft', server_id: id, text: 'Changed here' })]);
  c.storage.setItem('sm-sync-hashes', JSON.stringify({ scope: c.run('syncScope()'), map: {}, version }));
  await assert.rejects(c.run('backendPushInner(true)'), (e) => e.code === 'sync_conflict');
  assert.equal(db.prepare('SELECT recycle_until FROM posts').get().recycle_until, '2099-01-10');
  assert.equal(JSON.parse(c.storage.getItem('sm-sync-hashes')).version, null, 'so the next round asks the server first');
  await c.run('backendPullInner(true)');
  assert.deepEqual(c.run('posts.map(p=>[p.text,!!p.server_id,p.recycle_until||""])'), [['Studio news', true, '2099-01-10'], ['Changed here', false, '']], 'the server post keeps its day, the text changed here stays as a draft of its own');

  /* Taking the day away on purpose does travel */
  b.run('posts[0].recycle_until="";store.set("sm-posts",posts)');
  await b.run('backendPushInner(true)');
  assert.deepEqual({ ...db.prepare('SELECT recycle,recycle_until FROM posts WHERE id=?').get(id) }, { recycle: 7, recycle_until: '' });
});

test('a YouTube title of the old app no longer stops the sync: it shows in Title, and a planned post keeps it', async (t) => {
  const { db, app } = await server(t);
  const add = db.prepare("INSERT INTO posts(user_id,platform,account,text,status,post_type,youtube_title,date,time) VALUES(1,'YouTube','@s',?,?,'video',?,?,'12:00')");
  add.run('Old draft', 'draft', 'My old title', ''); add.run('Old plan', 'ready', 'Planned title', '2099-01-10');
  const a = app([]);
  await a.run('backendPullInner(true)');
  assert.deepEqual(a.run('posts.map(p=>OmniPostParts.optsOf(p).title)').sort(), ['My old title', 'Planned title']);
  a.run('posts.forEach(p=>{p.comment="Changed here"});store.set("sm-posts",posts)');
  await a.run('backendPushInner(true)');
  const saved = Object.fromEntries(db.prepare('SELECT text,comment,youtube_title,platform_meta FROM posts').all().map((r) => [r.text, r]));
  assert.equal(saved['Old draft'].comment, 'Changed here', 'the posts were sent');
  assert.deepEqual([saved['Old draft'].youtube_title, JSON.parse(saved['Old draft'].platform_meta).title], [null, 'My old title']);
  assert.equal(saved['Old plan'].youtube_title, 'Planned title');
  assert.deepEqual(a.run('posts.filter(p=>p.youtube_title).map(p=>p.text)'), ['Old plan']);
  /* A browser that has the post from before and knows no title loses nothing either */
  const id = db.prepare("SELECT id FROM posts WHERE text='Old plan'").get().id;
  const b = app([{ id: 9, order: 1, platform: 'YouTube', account: '@s', text: 'Old plan', date: '2099-01-10', time: '12:00', status: 'ready', timezone: 'Asia/Karachi', post_type: 'video', server_id: id }]);
  b.storage.setItem('sm-sync-hashes', JSON.stringify({ scope: b.run('syncScope()'), map: {}, version: db.prepare('SELECT sync_version v FROM users WHERE id=1').get().v }));
  await assert.rejects(b.run('backendPushInner(true)'), (e) => e.code === 'sync_conflict');
  assert.equal(db.prepare('SELECT youtube_title t FROM posts WHERE id=?').get(id).t, 'Planned title');
});

test('team post: stopping happens on the server, and a post marked as posted by hand gives the team its next copy', async (t) => {
  const { db, api, app } = await server(t);
  const make = async (text, more) => (await api('POST', '/api/posts', { platform: 'Instagram', account: '@studio', text, workspace_id: 1, timezone: 'UTC', status: 'draft', recycle: 7, ...more })).body.id;
  const stop = await make('Stop me', { recycle_until: '2099-01-10' }), next = await make('Again', { recycle_until: '2099-01-10' }), over = await make('Last one', { recycle_until: '2001-01-01' });
  const a = app([]);
  await a.run('loadWorkspaces().then(()=>mergeTeamPosts())');
  const local = (sid) => a.run(`posts.find(p=>p.server_id===${sid})`);
  assert.equal(local(stop).recycle_until, '2099-01-10');

  await a.run(`stopRepeat(${local(stop).id})`);
  assert.deepEqual({ ...db.prepare('SELECT recycle,recycle_until FROM posts WHERE id=?').get(stop) }, { recycle: 0, recycle_until: '' });
  assert.deepEqual([local(stop).recycle, local(stop).recycle_until], [0, '']);

  const again = await a.run(`repeatInTeam(posts.find(p=>p.server_id===${next}))`);
  assert.match(again.note, /team draft/);
  assert.deepEqual({ ...db.prepare('SELECT status,recycle_until,workspace_id FROM posts WHERE id=?').get(again.made) }, { status: 'draft', recycle_until: '2099-01-10', workspace_id: 1 });
  assert.ok(local(again.made), 'the copy is in this browser too');

  assert.match((await a.run(`repeatInTeam(posts.find(p=>p.server_id===${over}))`)).note, /last repeat/);
  assert.equal(db.prepare("SELECT count(*) n FROM posts WHERE text='Last one'").get().n, 1);
});

test('someone who may not change a team post gets the reason, and nothing changes here', async (t) => {
  const { api, app } = await server(t);
  const id = (await api('POST', '/api/posts', { platform: 'Instagram', account: '@studio', text: 'Not yours', workspace_id: 1, timezone: 'UTC', status: 'draft', recycle: 7 })).body.id;
  const a = app([], 2);
  await a.run('loadWorkspaces().then(()=>mergeTeamPosts())');
  await a.run(`stopRepeat(posts.find(p=>p.server_id===${id}).id)`);
  assert.match(a.toasts.at(-1), /author or a workspace manager/);
  assert.equal(a.run('posts[0].recycle'), 7);
});
