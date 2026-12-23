'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createApp } = require('../src/app');
const { openDb } = require('../src/db');
const { signToken } = require('../src/auth');
const { encryptToken } = require('../src/crypto-box');

const PAGE = '1111111111', PAGE_TOKEN = 'synthetic-page-token-one';
const IG = '17841412345678901', IG_TOKEN = 'synthetic-instagram-token';
const PAGE_SCOPES = 'pages_show_list pages_read_engagement pages_manage_engagement';
const IG_SCOPES = 'instagram_business_basic instagram_business_manage_comments';
const BASE = '/api/workspaces/1/post-comments/accounts';
const POST = PAGE + '_501', COMMENT = '501_9001', MEDIA = '17900000000000001', IG_COMMENT = '17900000000000099';
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/* A small stand-in for Meta. `on(method, path, body)` may answer first. */
function meta(state = {}) {
  return (url, init) => {
    const path = url.pathname.replace(/^\/v\d+\.0\//, ''), body = init.body ? JSON.parse(init.body) : null;
    const own = state.on?.(init.method, path, body);
    if (own) return own;
    if (path === 'me') return json(url.host === 'graph.instagram.com' ? { id: '555', user_id: IG, username: 'studio.one' } : { id: PAGE, name: 'Studio One' });
    if (path === PAGE + '/published_posts') return json({ data: [{
      id: POST, message: 'First post\nwith two lines', created_time: '2026-12-20T09:00:00+0000', permalink_url: 'https://www.facebook.com/' + PAGE + '/posts/501',
      full_picture: 'https://scontent.fbcdn.net/a.jpg', shares: { count: 3 }, reactions: { summary: { total_count: 12 } },
      comments: { summary: { total_count: 2 }, data: [
        { id: COMMENT, message: 'Which cafe is this?', created_time: '2026-12-22T10:00:00+0000', from: { id: '77', name: 'Rabia Khan' }, like_count: 1, user_likes: false, is_hidden: false,
          comments: { data: [{ id: '501_9002', message: 'It is in Gulberg.', created_time: '2026-12-22T11:00:00+0000', from: { id: PAGE } }, { id: '501_9003', message: 'Thanks', from: { id: '77' } }] } },
        { id: '501_9004', message: 'Our own note', created_time: '2026-12-22T10:30:00+0000', from: { id: PAGE, name: 'Studio One' } } ] },
    }, { id: 'not an id', message: 'dropped' }] });
    if (path === IG + '/media') return json({ data: [{
      id: MEDIA, owner: { id: IG }, caption: 'Reel one', media_type: 'VIDEO', timestamp: '2026-12-21T08:00:00+0000', permalink: 'https://www.instagram.com/reel/abc/',
      media_url: 'https://scontent.cdninstagram.com/v.mp4', thumbnail_url: 'https://evil.example/t.jpg', like_count: 40, comments_count: 1,
      comments: { data: [{ id: IG_COMMENT, text: 'So clean', timestamp: '2026-12-23T07:00:00+0000', username: 'umer', like_count: 0, hidden: false,
        replies: { data: [{ id: '1', text: 'Thank you', timestamp: '2026-12-23T07:30:00+0000', username: 'Studio.One' }] } }] },
    }, { id: '17900000000000002', owner: { id: '999' }, caption: 'Not ours' }] });
    if (init.method === 'POST' && /\/(comments|replies)$/.test(path)) return json({ id: '501_9100' });
    return json({ success: true });
  };
}

async function setup(t, state, options = {}) {
  const db = openDb(':memory:'), key = crypto.randomBytes(32), secret = crypto.randomBytes(32).toString('hex'), calls = [];
  for (const id of [1, 2, 3, 4]) db.prepare('INSERT INTO users(id,email,password_hash) VALUES(?,?,?)').run(id, 'person' + id + '@example.invalid', 'x');
  db.exec("INSERT INTO workspaces(id,name,owner_id) VALUES(1,'One',1),(2,'Two',4)");
  db.exec("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES (1,1,'a@example.invalid','owner','active'),(1,2,'b@example.invalid','editor','active'),(1,3,'c@example.invalid','viewer','active'),(2,4,'d@example.invalid','owner','active')");
  const add = (id, ws, provider, platform, account, token, scopes, expiry = null) => db.prepare('INSERT INTO social_connections(id,workspace_id,connected_by,provider,platform,handle,external_account_id,access_token_enc,scopes,status,disabled,token_expires_at) VALUES(?,?,?,?,?,?,?,?,?,?,0,?)')
    .run(id, ws, ws === 1 ? 1 : 4, provider, platform, 'account ' + id, account, encryptToken(token, key), scopes, 'connected', expiry);
  add(1, 1, 'facebook', 'Facebook Page', PAGE, PAGE_TOKEN, PAGE_SCOPES);
  add(2, 1, 'instagram-standalone', 'Instagram', IG, IG_TOKEN, IG_SCOPES, '2030-01-01T00:00:00Z');
  add(3, 1, 'facebook', 'Facebook Page', '3333333333', PAGE_TOKEN, 'pages_read_engagement');
  add(4, 1, 'instagram', 'Instagram', '4444444444', IG_TOKEN, 'instagram_basic');
  add(5, 1, 'instagram-standalone', 'Instagram', IG, IG_TOKEN, IG_SCOPES, '2020-01-01T00:00:00Z');
  add(6, 2, 'facebook', 'Facebook Page', PAGE, PAGE_TOKEN, PAGE_SCOPES);
  const app = createApp(db, { jwtSecret: secret, encryptionKey: key.toString('hex'), ...options, metaCommentsFetch: async (address, init) => {
    const url = new URL(address);
    assert.equal(url.origin, init.headers.Authorization === 'Bearer ' + IG_TOKEN ? 'https://graph.instagram.com' : 'https://graph.facebook.com');
    assert.equal(init.redirect, 'error');
    assert.ok(!address.includes('token='), 'the token never goes into an address');
    calls.push([init.method, url.pathname.replace(/^\/v\d+\.0\//, ''), init.body ? JSON.parse(init.body) : null]);
    return meta(state)(url, init);
  } });
  const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  t.after(async () => { await new Promise(resolve => server.close(resolve)); db.close(); });
  const request = async (path, { user = 1, method = 'GET', body } = {}) => {
    const r = await fetch('http://127.0.0.1:' + server.address().port + path, { method, body: body && JSON.stringify(body),
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(user ? { Authorization: 'Bearer ' + signToken({ sub: user }, secret) } : {}) } });
    const text = await r.text(); let data = null; try { data = JSON.parse(text); } catch { /* not JSON */ }
    return { status: r.status, json: data, text, headers: r.headers };
  };
  const act = (conn, body, user) => request(BASE + '/' + conn + '/actions', { method: 'POST', body, user });
  return { db, request, act, calls, writes: () => calls.filter(c => c[0] !== 'GET') };
}
const rid = n => 'request-number-' + String(n).padStart(4, '0');

test('the account list says who can be answered and why not, without asking Meta', async t => {
  const { request, calls } = await setup(t);
  assert.equal((await request(BASE, { user: 0 })).status, 401);
  assert.equal((await request(BASE, { user: 3 })).status, 403);
  assert.equal((await request(BASE, { user: 4 })).status, 403);
  const { json: out, text } = await request(BASE, { user: 2 });
  const by = Object.fromEntries(out.accounts.map(a => [a.connection_id, a]));
  assert.deepEqual(by[1].can, ['reply', 'comment', 'like', 'hide', 'delete']);
  assert.deepEqual(by[2].can, ['reply', 'comment', 'hide', 'delete'], 'Instagram has no call for a like');
  assert.deepEqual([by[3].state, by[3].can], ['ready', []], 'reading works without the permission to act');
  assert.match(by[4].reason, /Instagram Login/);
  assert.match(by[5].reason, /expired/);
  assert.equal(by[6], undefined);
  assert.ok(!text.includes(PAGE_TOKEN) && !text.includes(IG_TOKEN));
  assert.deepEqual(calls, []);
});

test('the newest posts come with their comments, own answers and numbers', async t => {
  const { request } = await setup(t);
  const page = (await request(BASE + '/1/latest')).json;
  assert.equal(page.posts.length, 1);
  const p = page.posts[0];
  assert.deepEqual([p.likes, p.shares, p.total, p.picture, p.url], [12, 3, 2, 'https://scontent.fbcdn.net/a.jpg', 'https://www.facebook.com/' + PAGE + '/posts/501']);
  assert.equal(p.comments.length, 1, 'comments of the Page itself are not somebody to answer');
  assert.deepEqual([p.comments[0].sender, p.comments[0].text, p.comments[0].at], ['Rabia Khan', 'Which cafe is this?', '2026-12-22T10:00:00.000Z']);
  assert.deepEqual(p.comments[0].answers, [{ text: 'It is in Gulberg.', at: '2026-12-22T11:00:00.000Z' }]);
  const ig = (await request(BASE + '/2/latest')).json;
  assert.equal(ig.posts.length, 1, 'a post of another owner is left out');
  assert.equal(ig.posts[0].picture, '', 'a picture from an unknown address is left out');
  assert.equal(ig.posts[0].video, true);
  assert.equal(ig.posts[0].shares, null);
  assert.deepEqual(ig.posts[0].comments[0].answers.map(a => a.text), ['Thank you']);
  assert.equal((await request(BASE + '/5/latest')).status, 409);
  assert.equal((await request(BASE + '/6/latest')).status, 404);
  assert.equal((await request(BASE + '/1/latest?limit=5')).status, 400);
});

test('reply, comment, like, hide and delete go to the official address once', async t => {
  const { request, act, writes } = await setup(t);
  const fb = (await request(BASE + '/1/latest')).json.posts[0], ig = (await request(BASE + '/2/latest')).json.posts[0];
  const sent = await act(1, { action: 'reply', ref: fb.comments[0].ref, text: 'Hello Rabia', request_id: rid(1) });
  assert.deepEqual([sent.status, sent.json.state], [200, 'sent']);
  assert.equal((await act(1, { action: 'reply', ref: fb.comments[0].ref, text: 'Hello Rabia', request_id: rid(1) })).json.state, 'sent');
  assert.equal((await act(1, { action: 'reply', ref: fb.comments[0].ref, text: 'Other words', request_id: rid(1) })).status, 409);
  await act(1, { action: 'comment', ref: fb.ref, text: 'A note from us', request_id: rid(2) });
  for (const action of ['like', 'unlike', 'hide', 'unhide', 'delete']) assert.equal((await act(1, { action, ref: fb.comments[0].ref })).json.state, 'done');
  await act(2, { action: 'reply', ref: ig.comments[0].ref, text: 'Thanks', request_id: rid(3) });
  await act(2, { action: 'comment', ref: ig.ref, text: 'More soon', request_id: rid(4) });
  await act(2, { action: 'hide', ref: ig.comments[0].ref });
  await act(2, { action: 'delete', ref: ig.comments[0].ref }, 2);
  assert.deepEqual(writes(), [
    ['POST', COMMENT + '/comments', { message: 'Hello Rabia' }], ['POST', POST + '/comments', { message: 'A note from us' }],
    ['POST', COMMENT + '/likes', null], ['DELETE', COMMENT + '/likes', null], ['POST', COMMENT, { is_hidden: true }], ['POST', COMMENT, { is_hidden: false }], ['DELETE', COMMENT, null],
    ['POST', IG_COMMENT + '/replies', { message: 'Thanks' }], ['POST', MEDIA + '/comments', { message: 'More soon' }], ['POST', IG_COMMENT, { hide: true }], ['DELETE', IG_COMMENT, null] ]);
});

test('nothing is written without the right, the permission or a matching reference', async t => {
  const { request, act, writes, db } = await setup(t);
  const fb = (await request(BASE + '/1/latest')).json.posts[0], ref = fb.comments[0].ref;
  assert.equal((await act(1, { action: 'like', ref }, 3)).status, 403, 'a viewer cannot act');
  assert.equal((await act(3, { action: 'like', ref })).status, 409, 'no permission to manage comments');
  assert.equal((await act(2, { action: 'hide', ref })).status, 400, 'a reference of another account');
  assert.equal((await act(2, { action: 'like', ref })).status, 409, 'Instagram cannot like');
  assert.equal((await act(1, { action: 'comment', ref, text: 'x', request_id: rid(1) })).status, 400, 'a comment is not a post');
  assert.equal((await act(1, { action: 'hide', ref: ref.slice(0, -3) + 'abc' })).status, 400);
  assert.equal((await act(1, { action: 'publish', ref })).status, 400);
  assert.equal((await act(1, { action: 'like', ref, extra: 1 })).status, 400);
  assert.equal((await act(1, { action: 'reply', ref, text: '   ', request_id: rid(1) })).status, 400);
  assert.equal((await act(1, { action: 'reply', ref, text: 'Hi', request_id: 'short' })).status, 400);
  assert.equal((await act(1, { action: 'reply', ref, text: 'x'.repeat(8001), request_id: rid(1) })).status, 400);
  db.exec("UPDATE social_connections SET scopes='pages_read_engagement' WHERE id=1");
  assert.equal((await act(1, { action: 'hide', ref })).status, 409);
  assert.deepEqual(writes(), []);
});

test('a refusal, a lost answer and a removed comment are told apart', async t => {
  const state = {};
  const { request, act, writes } = await setup(t, state);
  const ref = (await request(BASE + '/1/latest')).json.posts[0].comments[0].ref;
  state.on = method => method === 'POST' ? json({ error: { code: 200, message: 'secret detail' } }, 403) : null;
  const refused = await act(1, { action: 'reply', ref, text: 'Hi', request_id: rid(1) });
  assert.deepEqual([refused.status, refused.json.code], [409, 'COMMENT_SETUP']);
  assert.ok(!refused.text.includes('secret detail'));
  state.on = null;
  assert.equal((await act(1, { action: 'reply', ref, text: 'Hi', request_id: rid(1) })).json.state, 'sent', 'a refused text can be tried again');
  state.on = method => { if (method === 'POST') throw new Error('connection lost'); };
  const lost = await act(1, { action: 'reply', ref, text: 'Again', request_id: rid(2) }), before = writes().length;
  assert.deepEqual([lost.status, lost.json.state], [202, 'unconfirmed']);
  state.on = null;
  assert.equal((await act(1, { action: 'reply', ref, text: 'Again', request_id: rid(2) })).status, 202, 'it is not sent a second time');
  assert.equal(writes().length, before);
  state.on = method => method === 'DELETE' ? json({ error: { code: 100, error_subcode: 33 } }, 400) : null;
  assert.equal((await act(1, { action: 'delete', ref })).json.code, 'COMMENT_GONE');
  state.on = method => method === 'DELETE' ? json({ error: { code: 4 } }, 400) : null;
  assert.equal((await act(1, { action: 'delete', ref })).status, 429);
  state.on = (method, path) => path === 'me' ? json({ id: '999' }) : null;
  assert.equal((await act(1, { action: 'delete', ref })).json.code, 'COMMENT_SETUP', 'the token belongs to another Page');
});

test('nothing is written when access is taken away while Meta answers', async t => {
  const state = {};
  const { request, act, writes, db } = await setup(t, state);
  const ref = (await request(BASE + '/1/latest')).json.posts[0].comments[0].ref;
  state.on = (method, path) => { if (path === 'me') db.exec("UPDATE workspace_members SET role='viewer' WHERE user_id=2"); return null; };
  assert.equal((await act(1, { action: 'delete', ref }, 2)).status, 403);
  assert.deepEqual(writes(), []);
});
