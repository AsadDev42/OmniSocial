'use strict';
// The Reviews tab of the My team page (team.js) against the real server: who gets the Review button, how many approvals
// there are, who asks for changes, the rule of two, and that posts on the server are decided only in the shared window.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');

const source = fs.readFileSync(path.join(__dirname, '../../team.js'), 'utf8').replace(/\r\n/g, '\n');
const from = source.indexOf('  /* ---------- Reviews ---------- */'), to = source.indexOf('  /* ---------- Activity ---------- */');
const reviews = source.slice(from, to);
const secret = 'team-page-reviews-fixture-secret';
const PEOPLE = { owner: 1, editor: 2, admin: 3, editor2: 4, viewer: 5 };

/* The Reviews tab in the browser of one person */
function browser({ role = '', posts, call, who, members = [], two, audit = [] }) {
  const pane = { innerHTML: '' }, opened = [], windows = [];
  const env = {
    posts, backend: { token: role ? 'yes' : '' }, workspaces: role ? [{ id: 1, role }] : [], myRole: role, teamInfo: { two }, auditLog: audit,
    window: { OmniTeamApproval: { open: id => opened.push(id), button: p => `<button data-post-part="team-reopen" data-post-ref="${p.id}">Return to review</button>` } },
    beFetch: async at => { const r = await call(at.replace('/api', ''), PEOPLE[who]); if (r.status >= 400) throw new Error(r.body.error); return r.body; },
    document: { addEventListener() {}, createElement: () => ({ setAttribute() {}, addEventListener() {}, remove() {}, showModal() { windows.push(this.innerHTML); } }), body: { append() {} } },
    esc: v => String(v), numId: v => v, plural: (n, one, many) => n + ' ' + (n === 1 ? one : many), OmniPostParts: { tile: () => '' }, basePlatform: v => v, memberName: () => '', isOverduePost: () => false,
    postSentBack: p => { const h = p.history?.at(-1)?.what || '', m = /^(?:Sent back by (.*?)|Changes requested): (.*)$/.exec(h); return p.status === 'draft' && m ? { by: m[1] || '', note: m[2] } : null; },
    hasVisible: v => !!String(v || '').trim(), toast: () => {}, store: { set: () => true }, addHistory: (p, what) => (p.history ||= []).push({ at: '2030-01-01', what }),
    setPostStatus: async (id, next) => { const p = posts.find(x => x.id === id); p.status = next; p.history.push({ what: 'Status' }); return true; }, mergeTeamPosts: async () => {}, loadTeam: async () => {}
  };
  const inner = `const $ = (q, d) => q === "#tm-reviews" ? pane : d ? { addEventListener() {}, value: "me" } : null, FULL = "full", tab = "reviews", reviewer = "me", after = () => {}, render = () => paintReviews(), online = () => !!backend.token,
    nameOf = id => id === "me" ? "You" : id, reviewerOf = () => "me", person = () => true, asOption = () => "", caption = p => p.text, when = () => "", short = v => String(v), dayWords = v => v, byDate = () => 0, actor = mail => mail.split("@")[0],
    waiting = () => posts.filter(p => p.status === "review"), empty = (t, x) => t + x, menu = () => "", people = () => members;`;
  const api = new Function(...Object.keys(env), 'pane', 'members', `"use strict";${inner}\n${reviews}\nreturn { paintReviews, openReview, votesLine, takesPart, decide, sayOn };`)(...Object.values(env), pane, members);
  return { ...api, pane, opened, windows, show: async () => { api.paintReviews(); await new Promise(r => setTimeout(r, 60)); return pane.innerHTML; } };
}

async function studio(t, two = false) {
  const db = openDb(':memory:');
  for (const [name, id] of Object.entries(PEOPLE)) db.prepare('INSERT INTO users(id,email,password_hash,name) VALUES(?,?,?,?)').run(id, `${name}@example.invalid`, 'fixture', name);
  db.exec("INSERT INTO workspaces(id,owner_id,name) VALUES(1,1,'Studio')");
  for (const [name, id] of Object.entries(PEOPLE))
    db.prepare('INSERT INTO workspace_members(id,workspace_id,user_id,email,role,status) VALUES(?,1,?,?,?,?)').run(id + 10, id, `${name}@example.invalid`, name.replace('2', ''), 'active');
  db.exec(`INSERT INTO posts(id,user_id,author_id,workspace_id,platform,account,text,date,time,timezone,status)
    VALUES(7,2,2,1,'Instagram','@fixture','Draft','2030-03-01','12:00','UTC','review')`);
  const origin = 'https://app.example.invalid';
  const server = createApp(db, { jwtSecret: secret, corsOrigins: [origin] }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => { server.closeAllConnections(); await new Promise(r => server.close(r)); db.close(); });
  const call = async (at, who, body, method = body ? 'POST' : 'GET') => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}/api${at}`, { method, headers: { Authorization: 'Bearer ' + signToken({ sub: who, tv: 0 }, secret), 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, body: await r.json() };
  };
  if (two) assert.equal((await call('/workspaces/1/two-person-approval', 1, { enabled: true }, 'PUT')).status, 200);
  const row = async who => (await call('/posts', PEOPLE[who])).body.posts.find(p => p.id === 7);
  const vote = async (who, opinion) => call('/posts/7/review-opinion', PEOPLE[who], { opinion, review_decision_version: (await row('owner')).review_decision_version, ...(two ? { formal: true } : {}) });
  /* the post as the browser keeps it: the fields of team-approval.js are on it */
  const as = async (who, more = {}) => {
    const x = await row(who);
    const post = { id: 70, server_id: 7, workspace_id: 1, platform: x.platform, text: x.text, status: x.status, history: [], review_decision_version: x.review_decision_version, review_input_supported: x.review_input_supported, required_approvals: x.required_approvals || 0 };
    const members = Object.entries(PEOPLE).map(([name, id]) => ({ id: 'o' + (id + 10), name: name === who ? 'You' : name, role: name.replace('2', ''), login: { id: id + 10 } }));
    return browser({ role: who.replace('2', ''), who, posts: [post], call, members, two: two ? 2 : 0, ...more });
  };
  return { db, call, vote, as };
}

test('posts on the server are decided only in the shared window', async t => {
  assert.ok(from > 0 && to > from, 'the review part of team.js is found');
  assert.doesNotMatch(source, /review-decision|reviewVersions|opinion: "support"/, 'team.js sends no decision and no opinion itself');
  const s = await studio(t), b = await s.as('owner');
  await b.openReview(70);
  assert.deepEqual(b.opened, [70]);
  assert.equal(b.windows.length, 0);
});

test('owner, admin and editor get the Review button, a viewer does not, and the list itself never approves', async t => {
  const s = await studio(t);
  for (const who of ['owner', 'admin', 'editor2', 'viewer']) {
    const html = await (await s.as(who)).show();
    assert.equal(/data-tm="review"[^>]*>Review</.test(html), who !== 'viewer', who);
    assert.equal(/data-tm="to-queue"[^>]*>Show in Queue</.test(html), who === 'viewer', who);
    assert.doesNotMatch(html, />Approve</);
  }
  const out = browser({ posts: [{ id: 70, server_id: 7, workspace_id: 1, status: 'review', text: 'Draft' }] });
  assert.match(await out.show(), /Log in to the server to review it/);
  const old = browser({ role: 'owner', posts: [{ id: 70, server_id: 7, workspace_id: 1, status: 'review', text: 'Draft' }] });
  assert.match(await old.show(), /Waits for an owner or admin</, 'a post saved before the server told its version');
});

test('the list shows how many approve and who asks for changes, with the rule read from the post', async t => {
  const s = await studio(t, true);
  await s.vote('owner', 'support');
  await s.vote('editor2', 'changes');
  const admin = await s.as('admin', { two: 0 });
  assert.match(await admin.show(), /1 of 2 approvals\. editor2 asks for changes/, 'the open team says nothing about this post');
  const own = await s.as('editor2');
  assert.match(await own.show(), /1 of 2 approvals\. You ask for changes/);
  await s.vote('editor2', 'support');
  assert.match(await (await s.as('admin')).show(), /2 of 2 approvals\. An owner or admin can mark it Ready/);
});

test('one person counts once and the writer does not count', async t => {
  const s = await studio(t, true);
  await s.vote('owner', 'support');
  assert.equal((await s.vote('owner', 'support')).body.support, 1);
  const own = await s.vote('editor', 'support');
  assert.equal(own.status, 403);
  assert.match(own.body.error, /Ask another team member/);
  assert.match(await (await s.as('admin')).show(), /1 of 2 approvals</);
});

test('the server names who asks for changes by member number, only while it counts', async t => {
  const s = await studio(t);
  await s.vote('editor2', 'changes');
  await s.vote('admin', 'changes');
  const asks = async () => (await s.call('/posts/7/review-opinion', 1)).body;
  assert.deepEqual((await asks()).changes_by, [13, 14]);
  s.db.exec("UPDATE workspace_members SET role='viewer' WHERE id=14");
  assert.deepEqual((await asks()).changes_by, [13]);
  assert.equal((await s.call('/posts/7/review-opinion', 5)).status, 403, 'a viewer does not see it');
  s.db.exec("UPDATE posts SET text='Changed draft' WHERE id=7");
  assert.deepEqual((await asks()).changes_by, []);
});

test('a browser on another address may load and send opinions', async t => {
  const db = openDb(':memory:'), origin = 'https://asaddev42.github.io', server = createApp(db, { jwtSecret: secret }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => { server.closeAllConnections(); await new Promise(r => server.close(r)); db.close(); });
  for (const method of ['GET', 'POST']) {
    const r = await fetch(`http://127.0.0.1:${server.address().port}/api/posts/7/review-opinion`, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': method, 'Access-Control-Request-Headers': 'authorization,content-type' } });
    assert.equal(r.status, 204, method);
  }
});

test('a post on hold offers "Return to review" from the shared file, and a post sent back names the person', async () => {
  const on = { server_id: 7, workspace_id: 1, platform: 'Instagram', text: 'Draft' };
  const b = browser({ role: 'owner', two: 2, posts: [{ ...on, id: 70, status: 'ready', required_approval_held: true }, { ...on, id: 71, server_id: 8, status: 'draft', history: [{ what: 'Changes requested: Shorter hook' }] }],
    audit: [{ action: 'post.changes_requested', target: 'post 8', actor_email: 'noor@example.invalid', created_at: '2030-01-01 10:00:00' }] });
  const html = await b.show();
  assert.match(html, /On hold/);
  assert.match(html, /data-post-part="team-reopen"/);
  assert.match(html, /<b>noor:<\/b> Shorter hook/);
});

test('there is one switch for the rule, and only an owner can turn it', async () => {
  const at = (role, two) => browser({ role, two, posts: [] }).show();
  assert.match(await at('owner', 2), /id="tm-rule-on" checked>/);
  assert.match(await at('owner', 0), /id="tm-rule-on">/);
  assert.match(await at('admin', 0), /Only an owner can change this\..*id="tm-rule-on" disabled/s);
  assert.doesNotMatch(await at('owner', undefined), /tm-rule-on/, 'an older server has no such rule');
  assert.doesNotMatch(await at('', undefined), /tm-rule-on/);
});

test('without a server this page keeps its own window: comment, send back, approve', async () => {
  const post = { id: 70, status: 'review', platform: 'Instagram', text: 'Draft', history: [] }, b = browser({ posts: [post] });
  assert.match(await b.show(), /data-tm="review"[^>]*>Review</);
  await b.openReview(70);
  assert.equal(b.opened.length, 0);
  assert.match(b.windows[0], /data-do="edit".*data-do="say".*data-do="back".*data-do="ok"/s);
  assert.equal(b.sayOn(post, 'me', 'Check the price'), true);
  assert.equal(post.history.at(-1).what, 'Comment by You: Check the price');
  assert.equal(await b.decide(post, 'back', 'me', 'Too long'), true);
  assert.equal(post.status, 'draft');
  post.status = 'review';
  assert.equal(await b.decide(post, 'ok', 'me', ''), true);
  assert.equal(post.status, 'ready');
  assert.match(post.history.at(-1).what, /^Approved by You/);
});
