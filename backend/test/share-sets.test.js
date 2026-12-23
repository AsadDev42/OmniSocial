'use strict';
// One link for a client to approve many posts (src/share-sets.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

async function setup(t) {
  const db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: crypto.randomBytes(32).toString('hex'), env: {} });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => { server.closeAllConnections?.(); await new Promise((r) => server.close(r)); db.close(); });
  const call = async (method, path, body, token) => {
    const res = await fetch(base + path, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { json = null; }
    return { status: res.status, text, json, headers: res.headers };
  };
  let n = 0;
  const person = async () => {
    const r = await call('POST', '/api/auth/register', { email: `set${++n}@example.invalid`, password: crypto.randomBytes(12).toString('hex') + 'Aa1', name: 'Owner' });
    assert.equal(r.status, 201, r.text);
    return { token: r.json.token, id: r.json.user.id };
  };
  const post = async (who, text, more = {}) => {
    const r = await call('POST', '/api/posts', { platform: 'Instagram', account: '@studio', text, status: 'draft', date: '2031-05-0' + (1 + (n++ % 9)), time: '10:00', ...more }, who.token);
    assert.equal(r.status, 201, r.text);
    return r.json;
  };
  const share = async (who, posts, more = {}) => {
    const r = await call('POST', '/api/share-sets', { name: 'May plan', days: 7, post_ids: posts.map((p) => p.id), ...more }, who.token);
    assert.equal(r.status, 201, r.text);
    return r.json;
  };
  const open = (link, password) => call('POST', `/api/share-set/${link.token}/open`, password === undefined ? {} : { password });
  const answer = (link, body) => call('POST', `/api/share-set/${link.token}/answer`, body);
  const row = (id) => db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
  const sets = async (who) => (await call('GET', '/api/share-sets', null, who.token)).json.share_sets;
  return { db, call, person, post, share, open, answer, row, sets };
}
const of = (view, id) => view.posts.find((p) => p.id === id);

test('a client opens the list without a login, approves one post and the app counts it', async (t) => {
  const c = await setup(t), me = await c.person();
  const a = await c.post(me, 'First'), b = await c.post(me, 'Second'), link = await c.share(me, [a, b]);
  const seen = await c.open(link);
  assert.equal(seen.status, 200);
  assert.equal(seen.headers.get('cache-control'), 'no-store');
  assert.equal(seen.json.posts.length, 2);
  assert.ok(!/token|password|user_id|@example/.test(seen.text), seen.text);
  const before = c.db.prepare('SELECT sync_version v FROM users WHERE id = ?').get(me.id).v;
  const r = await c.answer(link, { name: 'Sara', decision: 'approve', posts: [{ id: a.id, version: of(seen.json, a.id).version }] });
  assert.equal(r.status, 201, r.text);
  assert.equal(of(r.json, a.id).state, 'approved');
  assert.equal(of(r.json, b.id).state, 'waiting');
  assert.equal(c.row(a.id).status, 'ready');
  assert.ok(c.db.prepare('SELECT sync_version v FROM users WHERE id = ?').get(me.id).v > before);
  const [set] = await c.sets(me);
  assert.deepEqual([set.total, set.counts.approved, set.counts.waiting], [2, 1, 1]);
  assert.ok(!('token_hash' in set) && !('password_hash' in set));
  const kept = c.db.prepare('SELECT token_hash FROM share_sets').get().token_hash;
  assert.notEqual(kept, link.token);
});

test('a post without a time that is approved gets one and still counts as approved', async (t) => {
  const c = await setup(t), me = await c.person(), a = await c.post(me, 'No time', { time: '' }), link = await c.share(me, [a]);
  const seen = await c.open(link);
  const r = await c.answer(link, { decision: 'approve', posts: [{ id: a.id, version: seen.json.posts[0].version }] });
  assert.equal(r.json.posts[0].state, 'approved');
  assert.ok(c.row(a.id).time);
});

test('a post that changes after the approval shows as changed and asks again', async (t) => {
  const c = await setup(t), me = await c.person(), a = await c.post(me, 'One'), link = await c.share(me, [a]);
  const v1 = (await c.open(link)).json.posts[0].version;
  await c.answer(link, { decision: 'approve', posts: [{ id: a.id, version: v1 }] });
  const put = await c.call('PUT', `/api/posts/${a.id}`, { text: 'One, new words' }, me.token);
  assert.ok(put.status < 300, put.text);
  const seen = (await c.open(link)).json;
  assert.equal(seen.posts[0].state, 'changed');
  assert.equal((await c.sets(me))[0].counts.changed, 1);
  const old = await c.answer(link, { decision: 'approve', posts: [{ id: a.id, version: v1 }] });
  assert.equal(old.status, 409);
  assert.equal(old.json.code, 'review_changed');
  assert.equal(old.json.posts[0].text, 'One, new words');
  const again = await c.answer(link, { decision: 'approve', posts: [{ id: a.id, version: seen.posts[0].version }] });
  assert.equal(again.json.posts[0].state, 'approved');
});

test('asking for a change sends the post back to draft with the note', async (t) => {
  const c = await setup(t), me = await c.person(), a = await c.post(me, 'One', { status: 'ready' }), link = await c.share(me, [a]);
  const v = (await c.open(link)).json.posts[0].version, posts = [{ id: a.id, version: v }];
  assert.equal((await c.answer(link, { decision: 'changes', body: '  ', posts })).status, 400);
  const long = 'Use the blue picture.\nAnd shorter, please. ' + 'x'.repeat(300);
  const r = await c.answer(link, { name: 'Sara: Client', decision: 'changes', body: long, posts });
  assert.equal(r.status, 201, r.text);
  assert.equal(r.json.posts[0].state, 'changes');
  assert.equal(r.json.posts[0].request, long);
  const now = c.row(a.id), last = JSON.parse(now.history).at(-1);
  assert.equal(now.status, 'draft');
  assert.match(last.what, /^Sent back by Sara {2}Client: Use the blue picture\. And shorter/);
  assert.ok([...last.what].length <= 120);
  assert.equal((await c.sets(me))[0].posts[0].note, long);
  // the post can still be saved with this history
  const put = await c.call('PUT', `/api/posts/${a.id}`, { text: 'Two', history: now.history }, me.token);
  assert.ok(put.status < 300, put.text);
});

test('approve all that are left skips posts with an open request and posts that changed meanwhile', async (t) => {
  const c = await setup(t), me = await c.person(), list = [];
  for (const x of ['a', 'b', 'c', 'd']) list.push(await c.post(me, x));
  const link = await c.share(me, list), seen = (await c.open(link)).json, posts = seen.posts.map((p) => ({ id: p.id, version: p.version }));
  await c.answer(link, { decision: 'changes', body: 'New picture', posts: posts.filter((p) => p.id === list[1].id) });
  await c.call('PUT', `/api/posts/${list[2].id}`, { text: 'c, other words' }, me.token);
  const r = await c.answer(link, { decision: 'approve', rest: true, posts });
  assert.equal(r.status, 201, r.text);
  assert.deepEqual([r.json.recorded, r.json.skipped], [2, 2]);
  assert.equal(of(r.json, list[1].id).state, 'changes');
  assert.equal(of(r.json, list[2].id).state, 'waiting');
  assert.deepEqual(list.map((p) => c.row(p.id).status), ['ready', 'draft', 'draft', 'ready']);
  assert.equal((await c.answer(link, { decision: 'approve', posts })).status, 400); // many posts only with rest
});

test('a closed link and a link past its last day do not open', async (t) => {
  const c = await setup(t), me = await c.person(), other = await c.person(), a = await c.post(me, 'One'), link = await c.share(me, [a]);
  assert.equal((await c.call('DELETE', `/api/share-sets/${link.id}`, null, other.token)).status, 404);
  assert.equal((await c.call('DELETE', `/api/share-sets/${link.id}`, null, me.token)).status, 200);
  assert.equal((await c.open(link)).status, 404);
  assert.equal((await c.answer(link, { decision: 'approve', posts: [{ id: a.id, version: 'x' }] })).status, 404);
  const late = await c.share(me, [a]);
  c.db.prepare("UPDATE share_sets SET expires_at = '2020-01-01 00:00:00' WHERE id = ?").run(late.id);
  assert.equal((await c.open(late)).status, 404);
  assert.equal((await c.open({ token: 'nothing' })).status, 404);
});

test('a password is asked, tells nothing before it is right, and wrong tries are limited', async (t) => {
  const c = await setup(t), me = await c.person(), a = await c.post(me, 'Secret plan'), link = await c.share(me, [a], { password: 'blue-door' });
  const ask = await c.open(link);
  assert.equal(ask.status, 401);
  assert.equal(ask.json.code, 'password_needed');
  assert.ok(!/May plan|Secret plan/.test(ask.text));
  for (let i = 0; i < 4; i++) assert.equal((await c.open(link, 'wrong' + i)).json.code, 'password_wrong');
  assert.equal((await c.open(link, 'blue-door')).status, 200); // a right one does not count as a try
  assert.equal((await c.open(link, 'wrong')).status, 401);
  const stop = await c.open(link, 'blue-door');
  assert.equal(stop.status, 429);
  assert.ok(Number(stop.headers.get('retry-after')) > 0);
  assert.equal((await c.answer(link, { password: 'blue-door', decision: 'approve', posts: [{ id: a.id, version: 'x' }] })).status, 429);
  c.db.prepare('DELETE FROM rate_limits').run();
  assert.equal((await c.answer(link, { decision: 'approve', posts: [{ id: a.id, version: 'x' }] })).status, 401);
  const many = await Promise.all(Array.from({ length: 12 }, (_, i) => c.open(link, 'guess' + i)));
  assert.equal(many.filter((r) => r.status === 401).length, 5);
});

test('the link of one client never shows or changes a post of another', async (t) => {
  const c = await setup(t), me = await c.person(), other = await c.person();
  const a = await c.post(me, 'Client A'), b = await c.post(me, 'Client B'), x = await c.post(other, 'Someone else');
  const one = await c.share(me, [a]), two = await c.share(me, [b]);
  const seen = await c.open(one);
  assert.ok(!seen.text.includes('Client B') && !seen.text.includes('Someone else'));
  const vB = (await c.open(two)).json.posts[0].version;
  assert.equal((await c.answer(one, { decision: 'approve', posts: [{ id: b.id, version: vB }] })).status, 404);
  const rest = await c.answer(one, { decision: 'approve', rest: true, posts: [{ id: b.id, version: vB }, { id: x.id, version: 'x' }] });
  assert.equal(rest.json.recorded, 0);
  assert.equal(c.row(b.id).status, 'draft');
  const take = await c.call('POST', '/api/share-sets', { name: 'x', post_ids: [a.id, x.id] }, me.token);
  assert.equal(take.status, 404);
  assert.deepEqual(await c.sets(other), []);
});

test('a post that moves to a team leaves the personal link, and one link has one place', async (t) => {
  const c = await setup(t), me = await c.person(), a = await c.post(me, 'Mine'), b = await c.post(me, 'Moves');
  const link = await c.share(me, [a, b]);
  const ws = c.db.prepare('SELECT id FROM workspaces WHERE owner_id = ?').get(me.id).id;
  c.db.prepare('UPDATE posts SET workspace_id = ? WHERE id = ?').run(ws, b.id);
  assert.deepEqual((await c.open(link)).json.posts.map((p) => p.text), ['Mine']);
  const mixed = await c.call('POST', '/api/share-sets', { name: 'x', post_ids: [a.id, b.id] }, me.token);
  assert.equal(mixed.status, 409);
  assert.equal(mixed.json.code, 'mixed_places');
  c.db.prepare("UPDATE posts SET youtube_title = 'T', platform = 'YouTube', post_type = 'video' WHERE id = ?").run(a.id);
  assert.equal((await c.call('POST', '/api/share-sets', { name: 'x', post_ids: [a.id] }, me.token)).json.code, 'not_shareable');
});

test('in a team that needs two approvals the answer is kept and the status stays', async (t) => {
  const c = await setup(t), me = await c.person(), a = await c.post(me, 'Team post');
  const ws = c.db.prepare('SELECT id FROM workspaces WHERE owner_id = ?').get(me.id).id;
  c.db.prepare("UPDATE posts SET workspace_id = ?, status = 'review' WHERE id = ?").run(ws, a.id);
  c.db.prepare('UPDATE workspaces SET requires_two_reviewers = 1 WHERE id = ?').run(ws);
  const link = await c.share(me, [a]), v = (await c.open(link)).json.posts[0].version;
  const r = await c.answer(link, { decision: 'approve', posts: [{ id: a.id, version: v }] });
  assert.deepEqual([r.status, r.json.recorded, r.json.applied], [201, 1, 0]);
  assert.equal(c.row(a.id).status, 'review');
  assert.equal(r.json.posts[0].state, 'approved');
});

test('wrong input is refused in plain words', async (t) => {
  const c = await setup(t), me = await c.person(), a = await c.post(me, 'One');
  const make = (b) => c.call('POST', '/api/share-sets', { name: 'x', post_ids: [a.id], ...b }, me.token);
  for (const b of [{ name: ' ' }, { days: 0 }, { days: 91 }, { password: 'abc' }, { post_ids: [] }, { post_ids: ['1'] }, { more: 1 }, { brand: { color: 'red' } }]) assert.equal((await make(b)).status, 400, JSON.stringify(b));
  assert.equal((await c.call('GET', '/api/share-sets')).status, 401);
  assert.equal((await c.call('GET', '/api/share-set/abc/open')).status, 405);
});
