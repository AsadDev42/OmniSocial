'use strict';
// Write a post, Queue, topics, repeats and CSV: work that was lost or left half done without a word.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadApp, ROOT } = require('./app-sandbox');
const { openDb } = require('../src/db');
const { saveRepeatDraft } = require('../src/repeat-drafts');

const IG = { platform: 'Instagram', account: '@paperboat' }, FB = { platform: 'Facebook Page', account: '@paperboatshop' };
const REVIEW = { storage: { 'sm-prefs': { post: { review: true } } } };
const post = (more = {}) => ({ id: 1, order: 1, ...IG, text: 'Saved caption', status: 'draft', date: '', time: '', history: [], ...more });
function editor(posts, options = {}, form = {}) {
  const app = loadApp(options);
  app.run(`posts=${JSON.stringify(posts)};`);
  for (const [id, value] of Object.entries({ 'p-text': '', 'p-platform': IG.platform, 'p-account': IG.account, 'p-status': 'draft', 'p-date': '', 'p-time': '', 'p-tz': 'Asia/Karachi', 'p-recycle': '0',
    'p-recycle-until': '', 'p-workspace': '', 'p-media': '', 'p-comment': '', 'p-variant-x': '', 'p-variant-li': '', 'p-type': 'post', ...form })) app.el(id).value = value;
  app.run('renderAccountSelect=a=>{if(a)document.getElementById("p-account").value=a;};');
  return app;
}
const reply = body => ({ ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) });
const importPosts = (app, csv) => { app.ctx.__file = csv; app.run('csvPlan=planCSV(__file,"posts","posts.csv");confirmCSV()'); };

const EVERY_DAY = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, ['18:00']]));
const topic = (more = {}) => ({ id: 'topic1', name: 'Tips', color: 'blue', targets: [IG], slots: EVERY_DAY, loop: true, paused: false, done: {}, items: [], ...more });
function withTopics(posts, topics) {
  const app = loadApp({ storage: { 'sm-topics': topics } });
  app.run(`posts=sanitizePosts(${JSON.stringify(posts)});`);
  // the window of a topic needs a page, so the function behind its button is called directly
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'topics.js'), 'utf8').replace('window.OmniTopics = {', 'window.__T={moveIn,change,topics:()=>topics};window.OmniTopics = {'), app.ctx);
  return app;
}

for (const [what, change, seen] of [['title and who can see it', 'posts[0].opts={YouTube:{title:"New title",who:"unlisted"}}', { YouTube: { title: 'New title', who: 'unlisted' } }], ['choices taken away', 'posts[0].opts={}', undefined]])
  test('a pull keeps a change of only the platform choices: ' + what, async () => {
    const server = { id: 77, platform: 'YouTube', account: '@paperboat', text: 'Caption', comment: '', media: '', date: '2099-01-01', time: '10:00', status: 'ready', recycle: 0, post_type: 'post', timezone: 'Asia/Karachi', variants: '{}', workspace_id: null, sort_order: 1, history: '[]' };
    const app = loadApp({ fetch: async url => reply(/\/api\/sync/.test(String(url)) ? { sync_version: 9, posts: [server] } : {}) });
    app.run(`backend.url="http://localhost:8080";backend.token="t";backend.email="mira@example.invalid";setLocalOwner();
      posts=sanitizePosts([{id:1,server_id:77,order:1,platform:"YouTube",account:"@paperboat",text:"Caption",status:"ready",date:"2099-01-01",time:"10:00",timezone:"Asia/Karachi",history:[],opts:{YouTube:{title:"Old title",who:"private"}}}]);saveAll();`);
    server.platform_meta = app.run('metaForServer(posts[0])');
    app.run('saveSyncMarks({posts:toMarks("posts",markRows("posts",posts))})');
    assert.equal(app.run('onServerAsIs(posts[0])'), true);
    app.run(change + ';saveAll()');
    assert.equal(app.run('onServerAsIs(posts[0])'), false, 'the app knows that the server does not have it');
    app.answer(true, true, true);
    await app.run('backendPullInner(true)');
    const opts = app.run('posts')[0].opts;
    assert.deepEqual(opts && Object.keys(opts).length ? opts : undefined, seen);
  });

test('marks from before this fix still fit a post without platform choices', () => {
  const app = loadApp();
  const sig = app.run(`SYNC_ROWS.posts.sig(${JSON.stringify(post())})`);
  assert.ok(!sig.some(x => /^opts/.test(String(x))));
});

test('undo of an import takes out the posts that a topic planned from it, and no others', () => {
  const app = withTopics([{ ...post({ id: 5, text: 'Kept', status: 'ready', date: '2099-01-01', time: '10:00' }), topicId: 'gone1' }], [topic()]);
  importPosts(app, 'text,platform,account,topic\nImported tip,Instagram,@paperboat,Tips');
  assert.ok(app.run('posts.length') > 5, 'the topic planned the new post');
  app.run('undoCSV()');
  assert.deepEqual(app.run('posts.map(p=>p.text)'), ['Kept']);
  assert.equal(app.run('__T.topics()[0].items.length'), 0);
});

test('a line for a full topic is counted as left out', () => {
  const full = topic({ paused: true, items: Array.from({ length: 200 }, (_, i) => ({ id: 'i' + i, texts: ['Tip ' + i], files: [], used: 0, turn: 0 })) });
  const app = withTopics([], [full]);
  importPosts(app, 'text,platform,topic\nOne too many,Instagram,Tips');
  assert.equal(app.run('csvDone.left'), 1);
  assert.equal(app.toasts.at(-1), '0 posts added. 1 line did not fit into a topic');
  importPosts(app, 'text,platform,topic\nOne too many,Instagram,Tips\nFits,Instagram,News');
  assert.equal(app.run('csvDone.left'), 1);
  assert.equal(app.toasts.at(-1), '1 post added to topics. 1 line did not fit into a topic');
});

test('a draft that moves into a topic keeps its first comment, picture link and choices', () => {
  const app = withTopics([post({ comment: 'Link in bio', media: 'https://example.com/boat.jpg', opts: { Instagram: { as: 'reel', with: ['mira'] } } })], [topic({ targets: [IG, FB] })]);
  const opts = app.run('posts[0].opts');
  assert.equal(opts.Instagram.as, 'reel');
  app.run('__T.moveIn("topic1",posts.map(p=>({id:p.id,text:p.text,files:[],p})),true)');
  const [ig, fb] = ['Instagram', 'Facebook Page'].map(name => app.run('posts').find(p => p.platform === name));
  assert.deepEqual([ig.comment, ig.media, ig.opts, ig.post_type], ['Link in bio', 'https://example.com/boat.jpg', opts, 'reel']);
  assert.deepEqual([fb.comment, fb.opts], ['Link in bio', undefined], 'choices of Instagram do not go to Facebook');
  app.run('OmniTopics.load();__T.change("topic1",t=>{t.items[0].texts=["Better caption"]})');
  const after = app.run('posts').find(p => p.platform === 'Instagram');
  assert.deepEqual([after.text, after.comment, after.media], ['Better caption', 'Link in bio', 'https://example.com/boat.jpg']);
});

test('pressing Edit again on the open post keeps what was typed', async () => {
  const app = editor([post()]);
  await app.run('editPost(1)');
  app.el('p-text').value = 'A long new text';
  app.run('saveComposerDraft()');
  await app.run('editPost(1)');
  assert.equal(app.el('p-text').value, 'A long new text');
  assert.ok(app.storage.getItem('sm-composer-draft-v2').includes('A long new text'));
});

test('pressing Edit again without changes shows the post as it is now', async () => {
  const app = editor([post()]);
  await app.run('editPost(1)');
  app.run('posts[0].date="2099-02-02"');
  await app.run('editPost(1)');
  assert.equal(app.el('p-date').value, '2099-02-02');
});

test('a repeat draft of the server keeps the platform choices, thread and alt texts', () => {
  const db = openDb(':memory:');
  db.exec("INSERT INTO users(email,password_hash) VALUES('mira@example.invalid','x')");
  const meta = JSON.stringify({ title: 'My title', privacy: 'private' });
  const id = db.prepare(`INSERT INTO posts(user_id,platform,account,text,date,time,status,recycle,platform_meta,thread_items,alt_texts)
    VALUES(1,'YouTube','@paperboat','Text','2026-12-20','10:00','posted',7,?,'["Second"]','["A boat"]')`).run(meta).lastInsertRowid;
  const made = saveRepeatDraft(db, db.prepare('SELECT * FROM posts WHERE id=?').get(id), { today: '2026-12-24', days: 7 });
  assert.equal(made.created, true);
  assert.deepEqual([made.post.platform_meta, made.post.thread_items, made.post.alt_texts], [meta, '["Second"]', '["A boat"]']);
});

test('stopping a repeat also stops the copy that waits in Queue, and Undo brings both back', async () => {
  const other = post({ id: 9, text: 'Another series', recycle: 7 });
  const app = editor([post({ status: 'posted', date: '2026-12-20', recycle: 7 }), post({ id: 2, date: '2099-01-01', recycle: 7, recycle_until: '2099-03-01' }), other]);
  app.run('toast=(m,u)=>{__toast(m);globalThis.__undo=u}');
  await app.run('stopRepeat(1)');
  assert.deepEqual(app.run('posts.map(p=>[p.id,p.recycle])'), [[1, 0], [2, 0], [9, 7]]);
  app.run('__undo()');
  assert.deepEqual(app.run('posts.map(p=>[p.id,p.recycle,p.recycle_until||""])'), [[1, 7, ''], [2, 7, '2099-03-01'], [9, 7, '']]);
});

test('a post saved as posted for two accounts gets a repeat copy for each, with its own text', async () => {
  const app = editor([], {}, { 'p-text': 'Hello', 'p-status': 'posted', 'p-recycle': '7' });
  app.call('toggleAccount', FB);
  app.run(`setOwnFor(${JSON.stringify(FB)},"Hello page")`);
  await app.run('addPost()');
  const list = app.run('posts').map(p => [p.platform, p.status, p.recycle, p.text]);
  assert.deepEqual(list, [['Instagram', 'posted', 7, 'Hello'], ['Facebook Page', 'posted', 7, 'Hello page'], ['Instagram', 'draft', 7, 'Hello'], ['Facebook Page', 'draft', 7, 'Hello page']], app.el('p-error').textContent);
});

test('a team post saved as posted asks the server for its repeat copy', async () => {
  const sent = []; let id = 90;
  const app = editor([], { fetch: async (url, o = {}) => { sent.push((o.method || 'GET') + ' ' + new URL(String(url)).pathname); return reply(/\/repeat$/.test(String(url)) ? { created: false } : { id: ++id, workspace_id: 5 }); } },
    { 'p-text': 'Hello', 'p-status': 'posted', 'p-recycle': '7', 'p-workspace': '5' });
  app.run('workspaces=[{id:5,name:"Team",role:"owner"}];backend.url="http://localhost:8080";backend.token="t";dmOnServer=async()=>false;');
  app.call('toggleAccount', FB);
  await app.run('addPost()');
  assert.deepEqual(sent.filter(x => /repeat/.test(x)), ['POST /api/posts/91/repeat', 'POST /api/posts/92/repeat']);
  assert.match(app.toasts.at(-1), /2 team posts saved \(Posted\)\. A repeat copy already exists/);
});

test('bulk add and CSV import follow "Check before Ready"', () => {
  const app = editor([], REVIEW);
  app.el('bulk-text').value = '2099-01-05 10:00 | Instagram | From the box';
  app.run('bulkAdd()');
  assert.match(app.toasts.at(-1), /1 post is In review\. Settings asks for a check before Ready/);
  importPosts(app, 'text,platform,date,time,status\nFrom a file,Instagram,2099-01-05,10:00,ready');
  assert.match(app.toasts.at(-1), /1 post is In review/);
  assert.deepEqual(app.run('posts.map(p=>p.status)'), ['review', 'review']);
  const free = editor([]);
  importPosts(free, 'text,platform,date,time,status\nFrom a file,Instagram,2099-01-05,10:00,ready');
  assert.deepEqual(free.run('posts.map(p=>p.status)'), ['ready']);
});

test('CSV carries the platform choices and the live link there and back', () => {
  const opts = { YouTube: { title: 'My title', who: 'private' } };
  const app = editor([post({ platform: 'YouTube', status: 'posted', date: '2026-01-05', time: '10:00', live_url: 'https://example.com/v/1', opts: { YouTube: { ...opts.YouTube, thumb: { id: 'm12345678', name: 'a.jpg' } } } })]);
  app.run('downloadText=(n,r)=>{globalThis.__csv=r};exportCSV("posts");posts=[];');
  importPosts(app, app.run('__csv'));
  const [p] = app.run('posts');
  assert.deepEqual([p.opts, p.live_url], [opts, 'https://example.com/v/1']);
  assert.match(app.run('planCSV("text,platform,options\\nHi,YouTube,{broken","posts","x.csv").lines[0].why'), /options cell is damaged/);
  const old = app.run('planCSV("date,time,platform,account,status,text\\n2099-01-05,10:00,YouTube,@paperboat,draft,Old file","posts","x.csv").lines[0]');
  assert.ok(old.item && !('opts' in old.item) && !('live_url' in old.item), 'a file without the columns still loads');
});

test('a copy of a post that was sent back does not say Sent back', async () => {
  const app = editor([post({ history: [{ at: '2026-12-01', what: 'Post created (Draft)' }, { at: '2026-12-02', what: 'Sent back by Omar: fix the logo' }] })]);
  await app.run('dupPost(1)');
  assert.deepEqual(app.run('posts.map(p=>!!postSentBack(p))'), [true, false]);
});

test('a posted post that goes back to draft in the editor loses its live link', async () => {
  const app = editor([post({ status: 'posted', date: '2026-01-05', time: '10:00', live_url: 'https://example.com/p/1' })]);
  await app.run('editPost(1)');
  app.el('p-status').value = 'draft';
  await app.run('addPost()');
  const [p] = app.run('posts');
  assert.deepEqual([p.status, p.live_url || ''], ['draft', '']);
});
