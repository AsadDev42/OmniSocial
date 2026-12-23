'use strict';
// A saved post that is open for editing can take more accounts: it keeps its own, every other one gets a new post.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./app-sandbox');

const IG = { platform: 'Instagram', account: '@brand' }, IG2 = { platform: 'Instagram', account: '@shop' }, LI = { platform: 'LinkedIn Profile', account: '@me' };
function editor(post = {}, options = {}) {
  const app = loadApp(options);
  app.run(`posts=${JSON.stringify([{ id: 1, order: 1, ...IG, text: 'Saved caption', status: 'draft', date: '', time: '', history: [{ at: 'x', what: 'Post created (Draft)' }], ...post }])};workspaces=[{id:5,name:"Team",role:"owner"}];editId=1;`);
  for (const [id, value] of Object.entries({ 'p-text': 'New caption', 'p-platform': IG.platform, 'p-account': IG.account, 'p-status': post.status || 'draft', 'p-date': post.date || '', 'p-time': post.time || '',
    'p-tz': 'Asia/Karachi', 'p-recycle': '0', 'p-recycle-until': '', 'p-workspace': '', 'p-media': '', 'p-comment': '', 'p-variant-x': '', 'p-variant-li': '', 'p-type': 'post' })) app.el(id).value = value;
  /* the select of the stand-in page keeps what it is given */
  app.run('renderAccountSelect=a=>{if(a)document.getElementById("p-account").value=a;};');
  return app;
}
const picked = app => app.run('pickedAccounts()').map(t => t.account);
const saved = app => app.run('posts').map(p => [p.id === 1, p.account, p.text, p.status, p.date]);

test('ticking a second and third account while editing keeps the first one', () => {
  const app = editor();
  app.call('toggleAccount', IG2); app.call('toggleAccount', LI);
  assert.deepEqual(picked(app), ['@brand', '@shop', '@me']);
  app.call('toggleAccount', IG2);
  assert.deepEqual(picked(app), ['@brand', '@me']);
  app.call('toggleAccount', IG);
  assert.deepEqual(picked(app), ['@me'], 'the post can still be moved to another account');
});

test('saving updates the open post and adds one new post for each other account', async () => {
  const app = editor();
  app.call('toggleAccount', IG2); app.call('toggleAccount', LI);
  await app.run('addPost()');
  assert.deepEqual(saved(app), [[true, '@brand', 'New caption', 'draft', ''], [false, '@shop', 'New caption', 'draft', ''], [false, '@me', 'New caption', 'draft', '']]);
  assert.ok(app.toasts.some(t => t.includes('Post updated. 2 new posts added to Queue')), app.toasts.join(' / '));
  const history = app.run('posts').map(p => p.history.map(h => h.what));
  assert.deepEqual(history, [['Post created (Draft)', 'Post edited'], ['Post created (Draft)'], ['Post created (Draft)']], 'a new post does not take over the history');
});

test('a new account of a post that is already out starts as a draft, not as posted', async () => {
  const app = editor({ status: 'posted', date: '2026-01-05', time: '10:00' });
  app.call('toggleAccount', IG2);
  await app.run('addPost()');
  assert.deepEqual(saved(app), [[true, '@brand', 'New caption', 'posted', '2026-01-05'], [false, '@shop', 'New caption', 'draft', '']]);
});

test('with the check before Ready on, the new account waits for it', async () => {
  const app = editor({ status: 'ready', date: '2099-01-05', time: '10:00' }, { storage: { 'sm-prefs': JSON.stringify({ post: { review: true } }) } });
  app.call('toggleAccount', IG2);
  await app.run('addPost()');
  assert.deepEqual(saved(app).map(p => p[3]), ['ready', 'review']);
});

test('a team post: the open one is changed, the others are made, and a refused one is not lost', async () => {
  const sent = []; let id = 90;
  const app = editor({ server_id: 77, workspace_id: 5 }, { fetch: async (url, o = {}) => {
    const body = o.body ? JSON.parse(o.body) : {}, post = /\/api\/posts/.test(String(url)); if (post) sent.push([o.method, new URL(String(url)).pathname, body.account]);
    const no = post && body.account === '@me', out = no ? { error: 'Limit reached' } : { id: ++id, workspace_id: 5 };
    return { ok: !no, status: no ? 400 : 200, headers: { get: () => 'application/json' }, json: async () => out, text: async () => JSON.stringify(out) };
  } });
  app.run('backend.url="http://localhost:8080";backend.token="t";window.dmOnServer=async()=>false;'); app.el('p-workspace').value = '5';
  app.call('toggleAccount', IG2); app.call('toggleAccount', LI);
  await app.run('addPost()');
  assert.deepEqual(sent, [['PUT', '/api/posts/77', '@brand'], ['POST', '/api/posts', '@shop'], ['POST', '/api/posts', '@me']]);
  const list = app.run('posts');
  assert.deepEqual(list.map(p => [p.account, p.workspace_id, p.status]), [['@brand', 5, 'draft'], ['@shop', 5, 'draft'], ['@me', null, 'draft']]);
  assert.ok(app.toasts.some(t => t.includes('Not saved for the team: LinkedIn Profile')), app.toasts.join(' / '));
});
