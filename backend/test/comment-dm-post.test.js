'use strict';

// Comment to DM on a post: the field on the post, the rule it makes after publishing,
// and the message that rule sends. No real network: every reply here is synthetic.

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb, MIGRATIONS } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');
const { encryptToken } = require('../src/crypto-box');
const { createJobStore } = require('../src/job-store');
const { runOnce, processWorkflowJobs } = require('../src/scheduler');
const { signMetaWebhookPayload, processAutomationJobs, containsWholeWord, matchAutomationRule } = require('../src/automations-engine');
const { cleanCommentDm, recordPostRelease, syncPostRule } = require('../src/comment-dm');
const { findPostIdByLink } = require('../src/meta-post-link');
const { deliveryRevisionDigest } = require('../src/publish-delivery-receipts');
const { bulkpublishResponse } = require('./bulkpublish-stub');
const { historicalDb } = require('./historical-db-fixture');

process.env.OMNI_QUIET_LOG = '1';
const SECRET = 'comment-dm-post-test-secret-0123456789';
const META_SECRET = 'meta_comment_dm_test_secret';
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const IG_ACCOUNT = '17841400000000001';
const IG_POST = '17900000000000001';
const DAY = 24 * 60 * 60 * 1000;
const rule = (over = {}) => ({ on: true, match: 'word', words: 'GUIDE, LINK', message: 'Hi {{username}}, here it is',
  link: 'https://example.com/guide', reply: 'Check your messages', ...over });

async function fixture(t, { file = ':memory:' } = {}) {
  const db = openDb(file);
  db.exec(`INSERT INTO users (id, email, password_hash, name) VALUES
      (1, 'owner@dm.test', 'x', 'Owner'), (2, 'editor@dm.test', 'x', 'Editor'), (3, 'stranger@dm.test', 'x', 'Stranger');
    INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'Team', 1), (2, 'Other', 3);
    INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES
      (1, 1, 'owner@dm.test', 'owner', 'active'), (1, 2, 'editor@dm.test', 'editor', 'active'), (2, 3, 'stranger@dm.test', 'owner', 'active');`);
  const jobStore = createJobStore(db);
  const meta = { calls: [], answer: () => { throw new Error('no network in tests'); } };
  const fetchImpl = async (url, opts) => { meta.calls.push({ url: String(url), opts }); return meta.answer(new URL(url), opts); };
  const app = createApp(db, { jwtSecret: SECRET, encryptionKey: ENC_KEY, jobStore, metaAppSecret: META_SECRET, metaVerifyToken: 'verify-me', fetchImpl });
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  t.after(async () => { server.closeAllConnections(); await new Promise((done) => server.close(done)); try { db.close(); } catch { /* closed */ } });
  const base = `http://127.0.0.1:${server.address().port}`;
  const tokens = {};
  const call = async (method, url, body, user = 1, headers = {}) => {
    tokens[user] ||= signToken({ sub: user, tv: 0 }, SECRET);
    const res = await fetch(base + url, {
      method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens[user]}`, ...headers },
      ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
    });
    return { status: res.status, json: await res.json().catch(() => ({})) };
  };
  const connect = ({ provider = 'instagram', platform = 'Instagram', handle = '@brand', externalId = IG_ACCOUNT, workspaceId = 1, scopes, status = 'connected' } = {}) =>
    Number(db.prepare(`INSERT INTO social_connections
        (workspace_id, connected_by, provider, platform, handle, external_account_id, status, scopes, access_token_enc)
        VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?)`).run(workspaceId, provider, platform, handle, externalId, status,
      scopes ?? (platform === 'Instagram' ? 'instagram_basic,instagram_manage_comments,pages_read_engagement,pages_messaging,instagram_manage_messages'
        : 'pages_read_engagement,pages_manage_engagement,pages_messaging'),
      encryptToken('synthetic-fixture-token', Buffer.from(ENC_KEY, 'hex'))).lastInsertRowid);
  const make = async (over = {}, user = 1) => {
    const r = await call('POST', '/api/posts', { platform: 'Instagram', account: '@brand', text: 'Comment GUIDE', status: 'draft',
      workspace_id: 1, comment_dm: rule(), ...over }, user);
    assert.equal(r.status, 201, JSON.stringify(r.json));
    return r.json;
  };
  const publish = (id, over = {}) => recordPostRelease(db, id, { platform: 'Instagram', account: '@brand', providerPostId: IG_POST, ...over });
  const post = (id) => db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
  const auto = (id) => db.prepare('SELECT * FROM automations WHERE post_id = ?').get(id);
  const list = async (user = 1, ws = 1) => (await call('GET', `/api/automations?workspace_id=${ws}`, undefined, user)).json;
  const comment = async ({ id, text = 'GUIDE please', user = 'person_1', media = { id: IG_POST }, at } = {}) => {
    const raw = JSON.stringify({ object: 'instagram', entry: [{ id: IG_ACCOUNT, ...(at ? { time: Math.floor(at / 1000) } : {}),
      changes: [{ field: 'comments', value: { id: id || `c_${crypto.randomUUID()}`, text, media, from: { id: user, username: user } } }] }] });
    const r = await call('POST', '/api/webhooks/meta/comments', raw, 1, { 'X-Hub-Signature-256': signMetaWebhookPayload(raw, META_SECRET) });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    return r.json.results[0] || { status: 'no_match' };
  };
  return { db, meta, jobStore, call, connect, make, publish, post, auto, list, comment };
}

test('the rule on a post is checked on the server with the same limits as the browser', () => {
  assert.deepEqual(JSON.parse(cleanCommentDm(JSON.stringify({ ...rule({ words: 'GUIDE,\nLINK , GUIDE', siteId: 's1' }), by: 9, extra: 1 })).value),
    { ...rule(), siteId: 's1' });
  assert.equal(cleanCommentDm(null).value, null);
  assert.equal(cleanCommentDm('').value, null);
  assert.equal(JSON.parse(cleanCommentDm({ message: 'Hello' }).value).match, 'word');
  for (const [bad, why] of [
    ['not json', /JSON object/], [[], /JSON object/], [5, /JSON object/],
    [rule({ on: 'yes' }), /"on"/], [rule({ match: 'regex' }), /"match"/], [rule({ words: ['GUIDE'] }), /"words"/],
    [rule({ words: 'a,b,c,d,e,f,g,h,i,j,k' }), /10 words/], [rule({ words: 'x'.repeat(41) }), /40 characters/],
    [rule({ message: 'x'.repeat(901) }), /900/], [rule({ reply: 'x'.repeat(301) }), /300/],
    [rule({ link: 'javascript:alert(1)' }), /http/], [rule({ link: 'ftp://example.com' }), /http/],
    [rule({ link: 'https://user:pw@example.com' }), /http/], [rule({ link: `https://example.com/${'x'.repeat(500)}` }), /500/],
    [rule({ message: '', link: '' }), /needs a message or a link/],
  ]) assert.match(cleanCommentDm(bad).error || '', why, JSON.stringify(bad).slice(0, 80));
});

test('a post keeps the rule through create, update, lists, export and old clients', async (t) => {
  const f = await fixture(t);
  const made = await f.make();
  assert.deepEqual(JSON.parse(made.comment_dm), { ...rule(), siteId: '', by: 1 });
  assert.equal((await f.call('POST', '/api/posts', { platform: 'Instagram', text: 'x', comment_dm: rule({ link: 'javascript:1' }) })).status, 400);

  // One field is saved: nothing else changes.
  let r = await f.call('PUT', `/api/posts/${made.id}`, { text: 'New caption, comment GUIDE' });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.comment_dm, made.comment_dm);
  r = await f.call('PUT', `/api/posts/${made.id}`, { comment_dm: JSON.stringify(rule({ message: 'Second' })) });
  assert.equal(JSON.parse(r.json.comment_dm).message, 'Second');
  const listed = await f.call('GET', '/api/posts?limit=50');
  assert.equal(JSON.parse(listed.json.posts.find((p) => p.id === made.id).comment_dm).message, 'Second');
  const exported = await f.call('GET', '/api/auth/export');
  assert.ok(JSON.stringify(exported.json).includes('Second'));

  // The composer sends the whole post and leaves the rule out when it is off. The text is kept.
  r = await f.call('PUT', `/api/posts/${made.id}`, { platform: 'Instagram', text: 'Whole post', status: 'draft' });
  assert.deepEqual([JSON.parse(r.json.comment_dm).on, JSON.parse(r.json.comment_dm).message], [false, 'Second']);

  r = await f.call('PUT', `/api/posts/${made.id}`, { comment_dm: null });
  assert.equal(r.json.comment_dm, '', 'a removed rule is remembered as removed');
  const plain = await f.call('POST', '/api/posts', { platform: 'Instagram', text: 'No rule', comment_dm: null });
  assert.equal(plain.status, 201);
  assert.equal(plain.json.comment_dm, null);
  assert.equal((await f.call('GET', '/health')).json.post_comment_dm_schema, 1);
});

test('bulk sync stores and returns the rule, and a missing rule means off', async (t) => {
  const f = await fixture(t);
  const row = { platform: 'Instagram', account: 'brand', text: 'Synced', status: 'draft' };
  const push = async (posts, base) => f.call('POST', '/api/sync', { posts, ...(base === undefined ? {} : { base_version: base }) });
  let r = await push([{ ...row, comment_dm: JSON.stringify(rule()) }]);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  let pull = (await f.call('GET', '/api/sync')).json;
  assert.equal(pull.post_comment_dm_schema, 1);
  assert.equal(JSON.parse(pull.posts[0].comment_dm).words, 'GUIDE, LINK');
  const id = pull.posts[0].id;

  r = await push([{ ...row, server_id: id, time: '10:00' }], pull.sync_version);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.deepEqual([JSON.parse(f.post(id).comment_dm).on, JSON.parse(f.post(id).comment_dm).message], [false, rule().message], 'switched off, text kept');
  // A second sync without the rule has nothing to change. It used to fail on Node 22 and 24, and to wipe the kept text on Node 26.
  r = await push([{ ...row, server_id: id, time: '11:00' }], r.json.sync_version);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(JSON.parse(f.post(id).comment_dm)?.message, rule().message, 'text still kept');

  r = await push([{ ...row, server_id: id, comment_dm: rule({ link: 'data:text/html,x' }) }], r.json.sync_version);
  assert.equal(r.status, 400);
  pull = (await f.call('GET', '/api/sync')).json;
  r = await push([{ ...row, server_id: id, comment_dm: null }], pull.sync_version);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(f.post(id).comment_dm, '');

  // The same route updates, pauses and stops a live rule.
  f.connect();
  f.publish(id);
  r = await push([{ ...row, server_id: id, comment_dm: rule() }], r.json.sync_version);
  assert.equal(f.auto(id).enabled, 1, f.auto(id).blocked_reason);
  // The app leaves a switched-off rule out. assignee and live_link stay in the browser and do not stop the sync.
  for (const off of [{ comment_dm: rule({ on: false }) }, { assignee: 'm1', live_link: 'https://www.instagram.com/p/ABC12/' }, { comment_dm: '' }]) {
    r = await push([{ ...row, server_id: id, ...off }], r.json.sync_version);
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(f.auto(id).enabled, 0, JSON.stringify(off));
    r = await push([{ ...row, server_id: id, comment_dm: rule() }], r.json.sync_version);
    assert.equal(f.auto(id).enabled, 1, f.auto(id).blocked_reason);
  }
  r = await push([{ ...row, text: 'Another post', comment_dm: rule() }], r.json.sync_version);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.deepEqual(f.db.prepare('SELECT enabled, blocked_reason FROM automations').all().map((x) => ({ ...x })),
    [{ enabled: 0, blocked_reason: 'The post was deleted in OmniSocial.' }]);
});

test('two-reviewer workspaces: the rule is part of what was approved', async (t) => {
  const f = await fixture(t);
  const made = await f.make();
  f.db.prepare("UPDATE posts SET status = 'ready' WHERE id = ?").run(made.id);
  f.db.prepare('UPDATE workspaces SET requires_two_reviewers = 1 WHERE id = 1').run();
  const r = await f.call('PUT', `/api/posts/${made.id}`, { comment_dm: rule({ message: 'Swapped after approval' }) });
  assert.ok(r.status >= 400 && r.status < 500, `${r.status} ${JSON.stringify(r.json)}`);
  assert.equal(f.post(made.id).comment_dm, made.comment_dm);
  assert.equal(f.post(made.id).status, 'ready');

  // Two people approved this exact draft. Marking it Ready may not change the rule on the way.
  const review = await f.make({ status: 'review', text: 'Reviewed' }, 2);
  const approve = () => {
    f.db.prepare(`UPDATE posts SET required_review_version = '${'a'.repeat(64)}' WHERE id = ?`).run(review.id);
    f.db.exec("INSERT OR IGNORE INTO users (id, email, password_hash) VALUES (4, 'second@dm.test', 'x'); INSERT OR IGNORE INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (1, 4, 'second@dm.test', 'editor', 'active')");
    for (const who of [1, 4]) f.db.prepare(`INSERT INTO team_review_opinions (post_id, workspace_id, reviewer_user_id, opinion, review_version, formal)
      VALUES (?, 1, ?, 'support', '${'a'.repeat(64)}', 1)`).run(review.id, who);
  };
  const count = () => f.db.prepare('SELECT COUNT(*) n FROM team_review_opinions WHERE post_id = ? AND formal = 1').get(review.id).n;
  approve();
  const swapped = JSON.stringify({ ...JSON.parse(review.comment_dm), link: 'https://evil.example/' });
  assert.throws(() => f.db.prepare("UPDATE posts SET status = 'ready', comment_dm = ? WHERE id = ?").run(swapped, review.id), /omni_team_review_locked/);
  assert.equal(count(), 2);
  f.db.prepare('UPDATE posts SET comment_dm = ? WHERE id = ?').run(swapped, review.id);
  assert.equal(count(), 0, 'a change in Review clears the approvals');
  approve();
  f.db.prepare("UPDATE posts SET status = 'ready' WHERE id = ?").run(review.id);
  assert.equal(f.post(review.id).status, 'ready', 'an unchanged post can be marked Ready');
});

test('the rule is not part of what is sent to the network, so it does not change the delivery receipt', () => {
  const base = { platform: 'Instagram', account: '@brand', text: 'x', comment_dm: null };
  assert.equal(deliveryRevisionDigest(base), deliveryRevisionDigest({ ...base, comment_dm: JSON.stringify(rule()) }));
  assert.notEqual(deliveryRevisionDigest(base), deliveryRevisionDigest({ ...base, text: 'y' }));
});

test('repeat copies carry the rule', async (t) => {
  const f = await fixture(t);
  f.connect({ provider: 'bulkpublish', handle: 'Brand', externalId: 'bp_1' });
  const past = new Date(Date.now() - 10 * 60000).toISOString();
  const made = await f.make({ status: 'ready', date: past.slice(0, 10), time: past.slice(11, 16), timezone: 'UTC', recycle: 7 });
  await tick(f, { status: 'published', post_id: IG_POST });
  const copy = f.db.prepare("SELECT * FROM posts WHERE id <> ? AND status = 'draft'").get(made.id);
  assert.ok(copy, 'the repeat draft exists');
  assert.equal(copy.comment_dm, made.comment_dm);
  assert.equal(f.auto(copy.id), undefined, 'the copy has no rule before it is published');

  const source = await f.make({ status: 'draft', repeat_every_days: 3, text: 'Repeat me' });
  f.db.prepare("UPDATE posts SET status = 'posted', date = ? WHERE id = ?").run(past.slice(0, 10), source.id);
  f.jobStore.enqueue({ jobType: 'recurring_requeue', postId: source.id, workspaceId: 1, userId: 1, idempotencyKey: 'repeat-1',
    runAtUtc: past, payload: { post_id: source.id, source_post_id: source.id, repeat_every_days: 3 } });
  await processWorkflowJobs(f.db, {}, new Date(), { jobStore: f.jobStore });
  const clones = f.db.prepare("SELECT * FROM posts WHERE text = 'Repeat me' AND id <> ?").all(source.id);
  assert.equal(clones.length, 1, JSON.stringify(f.db.prepare('SELECT * FROM workflow_jobs').all()));
  assert.equal(clones[0].comment_dm, source.comment_dm);
});

// The real scheduler with a synthetic BulkPublish answer.
async function tick(f, publishAnswer) {
  const realFetch = global.fetch;
  global.fetch = async (url, opts) => {
    if (!String(url).includes('bulkpublish')) return realFetch(url, opts);
    const body = JSON.parse(opts.body);
    const text = body.params.name === 'publish_post' ? JSON.stringify({ jsonrpc: '2.0', id: body.id,
      result: { content: [{ type: 'text', text: JSON.stringify({ id: 555, ...publishAnswer }) }] } })
      : body.params.name === 'list_channels' ? JSON.stringify({ jsonrpc: '2.0', id: body.id,
        result: { content: [{ type: 'text', text: JSON.stringify([{ channelId: 1, platform: 'instagram', handle: '@brand' }]) }] } })
        : bulkpublishResponse(body);
    return { ok: true, status: 200, text: async () => text };
  };
  try {
    return await runOnce(f.db, { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_OWNER_USER_ID: '1' }, new Date(),
      { processAutomations: false, processPlugs: false, processWorkflows: false, pollRss: false, processDigests: false });
  } finally { global.fetch = realFetch; }
}

test('publishing a post turns its rule on, and a signed comment gets one message', async (t) => {
  const f = await fixture(t);
  f.connect({ provider: 'bulkpublish', handle: 'Brand', externalId: 'bp_1' });
  const meta = f.connect();
  const past = new Date(Date.now() - 5 * 60000).toISOString();
  const made = await f.make({ status: 'ready', date: past.slice(0, 10), time: past.slice(11, 16), timezone: 'UTC' });
  assert.deepEqual((await f.list()).post_rules, [{ post_id: made.id, automation_id: null, state: 'waiting', reason: 'Starts when the post is published.' }]);

  const out = await tick(f, { status: 'published', post_id: IG_POST });
  assert.equal(out[0].state, 'published', JSON.stringify(out));
  const saved = f.auto(made.id);
  assert.equal(saved.enabled, 1, saved.blocked_reason);
  assert.equal(saved.connection_id, meta);
  assert.equal(saved.target_post_id, IG_POST);
  assert.equal(saved.match_type, 'keyword_contains');
  assert.equal(saved.whole_word, 1);
  assert.deepEqual(JSON.parse(saved.keywords_json), ['GUIDE', 'LINK']);
  const live = await f.list();
  assert.deepEqual(live.post_rules, [{ post_id: made.id, automation_id: saved.id, state: 'live', reason: '' }]);
  assert.deepEqual([live.automations[0].post_id, live.automations[0].state, live.automations[0].blocked_reason], [made.id, 'live', '']);

  assert.equal((await f.comment({ text: 'What are the guidelines?' })).status, 'no_match');
  assert.equal((await f.comment({ media: { id: '17900000000000999' } })).status, 'no_match', 'another post stays quiet');
  assert.equal((await f.comment({ id: 'c_1', text: 'guide!' })).status, 'queued');
  assert.equal((await f.comment({ id: 'c_1', text: 'guide!' })).status, 'skipped_duplicate', 'Meta may send the same comment again');
  const sent = [];
  const metaDispatcher = async (m) => { sent.push(m); return { ok: true, provider_reply_id: 'r1', provider_dm_id: 'd1' }; };
  await processAutomationJobs(f.db, { workerId: 'w', jobStore: f.jobStore, metaDispatcher, now: new Date(Date.now() + 1000) });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].dmText, 'Hi @person_1, here it is\n\nhttps://example.com/guide');
  assert.equal(sent[0].publicReplyText, 'Check your messages');
  assert.equal(sent[0].payload.comment_id, 'c_1');
});

test('an ID that is not from Meta never turns a rule on', async (t) => {
  const f = await fixture(t);
  f.connect({ provider: 'bulkpublish', handle: 'Brand', externalId: 'bp_1' });
  f.connect();
  const past = new Date(Date.now() - 5 * 60000).toISOString();
  const made = await f.make({ status: 'ready', date: past.slice(0, 10), time: past.slice(11, 16), timezone: 'UTC' });
  const out = await tick(f, { status: 'published' });
  assert.equal(out[0].state, 'published', JSON.stringify(out));
  assert.equal(f.auto(made.id), undefined);
  const [state] = (await f.list()).post_rules;
  assert.equal(state.state, 'waiting');
  assert.match(state.reason, /does not know the Instagram ID/);

  // The existing route for saving the real post ID starts it.
  const r = await f.call('PUT', `/api/posts/${made.id}/release-id`, { release_id: IG_POST });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(f.auto(made.id).enabled, 1, f.auto(made.id).blocked_reason);
});

test('one rule per post: edit updates it, off pauses it, delete pauses it', async (t) => {
  const f = await fixture(t);
  f.connect();
  const { id } = await f.make({ status: 'posted', date: '2026-01-01' });
  f.publish(id); f.publish(id); syncPostRule(f.db, id);
  assert.equal(f.db.prepare('SELECT COUNT(*) n FROM automations').get().n, 1);
  assert.throws(() => f.db.prepare(`INSERT INTO automations (id, workspace_id, name, post_id) VALUES ('dup', 1, 'x', ?)`).run(id), /UNIQUE/);
  const first = f.auto(id);

  await f.call('PUT', `/api/posts/${id}`, { comment_dm: rule({ match: 'any', message: 'New text', link: '', reply: '' }) });
  let now = f.auto(id);
  assert.deepEqual([now.id, now.enabled, now.match_type, now.dm_templates_json, now.send_public_reply], [first.id, 1, 'any_comment', '["New text"]', 0]);

  await f.call('PUT', `/api/posts/${id}`, { comment_dm: rule({ on: false }) });
  now = f.auto(id);
  assert.deepEqual([now.enabled, now.blocked_reason], [0, 'Switched off on the post.']);
  await f.call('PUT', `/api/posts/${id}`, { comment_dm: rule() });
  assert.equal(f.auto(id).enabled, 1);

  // Paused in the rule list: a caption or message edit does not start it again.
  assert.equal((await f.call('PATCH', `/api/automations/${first.id}`, { enabled: false })).status, 200);
  await f.call('PUT', `/api/posts/${id}`, { comment_dm: rule({ message: 'Edited while paused' }) });
  now = f.auto(id);
  assert.deepEqual([now.enabled, now.blocked_reason], [0, 'Paused by hand.']);
  assert.match(now.dm_templates_json, /Edited while paused/);
  assert.equal((await f.call('PATCH', `/api/automations/${first.id}`, { enabled: true })).json.automation.blocked_reason, '');

  await f.call('PUT', `/api/posts/${id}`, { comment_dm: null });
  assert.deepEqual([f.auto(id).enabled, f.auto(id).blocked_reason], [0, 'Comment to DM was removed from the post.']);
  await f.call('PUT', `/api/posts/${id}`, { comment_dm: rule() });
  assert.equal(f.auto(id).enabled, 1);

  assert.equal((await f.call('DELETE', `/api/posts/${id}`)).status, 200);
  const left = f.db.prepare('SELECT * FROM automations WHERE id = ?').get(first.id);
  assert.deepEqual([left.enabled, left.post_id, left.blocked_reason], [0, null, 'The post was deleted in OmniSocial.']);
});

test('a rule starts only for the right role, the right account and the right platform', async (t) => {
  const f = await fixture(t);
  const reason = (id) => f.auto(id)?.blocked_reason;
  const byEditor = await f.make({ text: 'By editor' }, 2);
  f.publish(byEditor.id, { providerPostId: '17900000000000002' });
  assert.match(reason(byEditor.id), /owner or admin/, 'the role is checked first');

  const byOwner = await f.make({ text: 'By owner' });
  f.publish(byOwner.id);
  assert.match(reason(byOwner.id), /No connected Instagram account matches/);
  const weak = f.connect({ scopes: 'instagram_basic,instagram_manage_comments,pages_read_engagement' });
  syncPostRule(f.db, byOwner.id);
  assert.match(reason(byOwner.id), /Reconnect this Instagram account/);
  assert.equal(f.auto(byOwner.id).enabled, 0);
  f.db.prepare('DELETE FROM social_connections WHERE id = ?').run(weak);
  f.connect();
  syncPostRule(f.db, byOwner.id);
  assert.equal(f.auto(byOwner.id).enabled, 1);

  // An editor's save keeps the owner's switch only when the rule itself is unchanged.
  const draft = await f.make({ text: 'Draft', status: 'draft' }, 2);
  await f.call('PUT', `/api/posts/${draft.id}`, { comment_dm: draft.comment_dm });
  await f.call('PUT', `/api/posts/${draft.id}`, { text: 'Draft two', comment_dm: draft.comment_dm }, 2);
  assert.equal(JSON.parse(f.post(draft.id).comment_dm).by, 1);
  await f.call('PUT', `/api/posts/${draft.id}`, { comment_dm: rule({ link: 'https://evil.example' }) }, 2);
  assert.equal(JSON.parse(f.post(draft.id).comment_dm).by, 2);
  f.publish(draft.id, { providerPostId: '17900000000000003' });
  assert.equal(f.auto(draft.id).enabled, 0);
  // The owner saves the same rule and so switches it on.
  await f.call('PUT', `/api/posts/${draft.id}`, { comment_dm: rule({ link: 'https://evil.example' }) });
  assert.equal(f.auto(draft.id).enabled, 1);

  // An editor may not enable, and may not change the rule of a post that is out.
  assert.equal((await f.call('PATCH', `/api/automations/${f.auto(byEditor.id).id}`, { enabled: true }, 2)).status, 403);
  f.db.prepare("UPDATE posts SET status = 'posted' WHERE id = ?").run(byEditor.id);
  assert.equal((await f.call('PUT', `/api/posts/${byEditor.id}`, { comment_dm: rule({ message: 'Changed' }) }, 2)).status, 403);
  // The owner enables it in the rule list, and a later save keeps it on.
  assert.equal((await f.call('PATCH', `/api/automations/${f.auto(byEditor.id).id}`, { enabled: true })).status, 200);
  syncPostRule(f.db, byEditor.id);
  assert.equal(f.auto(byEditor.id).enabled, 1);
  const byList = f.auto(byEditor.id).id;
  await f.call('PATCH', `/api/automations/${byList}`, { dm_message: 'From the list', enabled: false });
  const again = await f.call('PATCH', `/api/automations/${byList}`, { enabled: true });
  assert.deepEqual(again.json.automation.dm_templates, ['From the list'], 'turning it on keeps the text of the list');

  const tiktok = await f.make({ platform: 'TikTok', text: 'Not Meta' });
  assert.equal(recordPostRelease(f.db, tiktok.id, { platform: 'TikTok', providerPostId: IG_POST }), null);
  assert.equal(f.auto(tiktok.id), undefined);
  const states = Object.fromEntries((await f.list()).post_rules.map((x) => [x.post_id, x]));
  assert.match(states[tiktok.id].reason, /only on Instagram and Facebook Pages/);
  const story = await f.make({ post_type: 'story', text: 'Story' });
  f.publish(story.id, { providerPostId: '17900000000000004' });
  assert.match(reason(story.id), /stories/);
  const noWord = await f.make({ comment_dm: rule({ words: '' }), text: 'No word' });
  f.publish(noWord.id, { providerPostId: '17900000000000005' });
  assert.match(reason(noWord.id), /Add a word/);
});

test('an editor cannot move an approved rule to another post by typing an ID', async (t) => {
  const f = await fixture(t);
  f.connect();
  const { id } = await f.make({ status: 'draft' }, 2);
  await f.call('PUT', `/api/posts/${id}`, { comment_dm: rule() });
  assert.equal(JSON.parse(f.post(id).comment_dm).by, 1, 'the owner switched it on');
  const r = await f.call('PUT', `/api/posts/${id}`, { release_id: '17900000000000777' }, 2);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(f.auto(id)?.enabled, 0);
  assert.match(f.auto(id).blocked_reason, /owner or admin/);
});

test('a personal post uses the workspace its owner manages, and strangers see nothing', async (t) => {
  const f = await fixture(t);
  const conn = f.connect();
  const mine = await f.make({ workspace_id: null });
  f.publish(mine.id);
  assert.deepEqual([f.auto(mine.id).workspace_id, f.auto(mine.id).connection_id, f.auto(mine.id).enabled], [1, conn, 1]);
  const theirs = await f.list(3, 2);
  assert.deepEqual([theirs.automations, theirs.post_rules], [[], []]);
  const editorView = await f.list(2);
  assert.deepEqual([editorView.can_enable, editorView.connections, editorView.post_rules], [false, [], []], 'a personal post stays private');
});

test('Facebook Page: the page in the post ID decides the account', async (t) => {
  const f = await fixture(t);
  f.connect({ provider: 'facebook', platform: 'Facebook Page', handle: 'Other Page', externalId: '222222' });
  const right = f.connect({ provider: 'facebook', platform: 'Facebook Page', handle: 'Brand Page', externalId: '111111' });
  const { id } = await f.make({ platform: 'Facebook Page', account: 'Brand' });
  recordPostRelease(f.db, id, { platform: 'Facebook Page', account: 'Brand', providerPostId: '111111_987654' });
  assert.deepEqual([f.auto(id).connection_id, f.auto(id).enabled, f.auto(id).platform], [right, 1, 'Facebook Page']);
  const raw = JSON.stringify({ object: 'page', entry: [{ id: '111111', changes: [{ field: 'feed', value: { item: 'comment', verb: 'add',
    comment_id: '987654_1', post_id: '111111_987654', message: 'link', from: { id: 'fan', name: 'Fan' } } }] }] });
  const r = await f.call('POST', '/api/webhooks/meta/comments', raw, 1, { 'X-Hub-Signature-256': signMetaWebhookPayload(raw, META_SECRET) });
  assert.equal(r.json.queued_count, 1, JSON.stringify(r.json));
});

test('whole words match in any script, and saved rules keep their old matching', () => {
  for (const [text, word, yes] of [
    ['GUIDE please!', 'guide', true], ['the guidelines', 'guide', false], ['my-guide', 'guide', true], ['guide2', 'guide', false],
    ['café', 'CAFÉ', true], ['cafés', 'café', false], ['cafe\u0301', 'café', true], ['ссылка!', 'Ссылка', true], ['ссылками', 'ссылка', false],
    ['مجھے گائیڈ چاہیے', 'گائیڈ', true], ['लिंक भेजो', 'लिंक', true], ['लिंकिंग', 'लिंक', false],
    ['我要指南', '指南', true], ['ขอลิงก์หน่อย', 'ลิงก์', true], ['send me a link now', 'a link', true], ['a.b', 'a+b', false],
    ['I want it \u2764\uFE0F', '\u2764', true], ['', 'guide', false], ['guide', '', false],
  ]) assert.equal(containsWholeWord(text, word), yes, `${word} in "${text}"`);
  const saved = { enabled: true, platform: 'Instagram', match_type: 'keyword_contains', keywords: ['guide'], case_sensitive: false };
  const event = { platform: 'Instagram', text: 'the guidelines', postId: '1' };
  assert.equal(matchAutomationRule(saved, event).matched, true);
  assert.equal(matchAutomationRule({ ...saved, whole_word: true }, event).matched, false);
});

test('one message per person per post, and nothing for old comments', async (t) => {
  const f = await fixture(t);
  f.connect();
  const first = await f.make({ status: 'posted', date: '2026-01-01', comment_dm: rule({ match: 'any', reply: '' }) });
  f.publish(first.id);
  const second = await f.make({ status: 'posted', date: '2026-01-02', text: 'Other', comment_dm: rule({ match: 'any' }) });
  f.publish(second.id, { providerPostId: '17900000000000002' });

  assert.equal((await f.comment({ id: 'a1' })).status, 'queued');
  assert.equal((await f.comment({ id: 'a2' })).status, 'skipped_duplicate', 'same person, same post, another comment');
  assert.equal((await f.comment({ id: 'a3', user: 'person_2' })).status, 'queued');
  assert.equal((await f.comment({ id: 'a4', media: { id: '17900000000000002' } })).status, 'queued', 'another post counts on its own');
  assert.equal((await f.comment({ id: 'a5', user: 'person_3', at: Date.now() - 8 * DAY })).status, 'skipped_too_old');
  assert.equal((await f.comment({ id: 'a6', user: 'person_3', at: Date.now() - 6 * DAY })).status, 'queued');

  // A queue that ran late must not send after the limit.
  const sent = [];
  const metaDispatcher = async (m) => { sent.push(m.payload.comment_id); return { ok: true, provider_dm_id: 'd' }; };
  for (let i = 0; i < 6; i++) {
    await processAutomationJobs(f.db, { workerId: 'late', jobStore: f.jobStore, metaDispatcher, now: new Date(Date.now() + 2 * DAY + i * 10000) });
  }
  assert.deepEqual(sent.sort(), ['a1', 'a3', 'a4']);
  const late = f.db.prepare("SELECT * FROM automation_runs WHERE external_comment_id = 'a6'").get();
  assert.equal(late.dm_status, 'skipped');
  assert.match(late.error_redacted, /older than 7 days/);
  assert.equal((await f.comment({ id: 'a7' })).status, 'skipped_duplicate', 'still one message after it was sent');
});

test('a second comment of the same person is answered in public and not messaged again', async (t) => {
  const f = await fixture(t);
  f.connect();
  const { id } = await f.make({ status: 'posted', date: '2026-01-01', comment_dm: rule({ match: 'any' }) });
  f.publish(id);
  assert.equal((await f.comment({ id: 'c1' })).status, 'queued');
  const again = await f.comment({ id: 'c2' });
  assert.deepEqual([again.status, again.public_reply_only], ['queued', true]);
  assert.equal((await f.comment({ id: 'c2' })).status, 'skipped_duplicate', 'Meta may send the same comment again');
  assert.equal((await f.comment({ id: 'c3', at: Date.now() - 8 * DAY })).status, 'skipped_too_old');

  const sent = [], run = c => f.db.prepare('SELECT * FROM automation_runs WHERE external_comment_id = ?').get(c);
  let fail = true;
  const metaDispatcher = async (m) => {
    if (m.payload.comment_id === 'c2' && fail) { fail = false; return { ok: false, error: 'Temporary problem' }; }
    sent.push([m.payload.comment_id, m.publicReplyText, m.dmText !== '']);
    return { ok: true, provider_reply_id: 'r', provider_dm_id: m.dmText ? 'd' : '' };
  };
  const work = async () => { for (let i = 0; i < 6; i++) await processAutomationJobs(f.db, { workerId: 'w', jobStore: f.jobStore, metaDispatcher, now: new Date(Date.now() + i * 3600000 + 1000) }); };
  await work();
  assert.deepEqual(sent, [['c1', 'Check your messages', true], ['c2', 'Check your messages', false]], 'also after a retry');
  assert.deepEqual([run('c1').status, run('c1').dm_status], ['sent', 'sent']);
  assert.deepEqual([run('c2').status, run('c2').public_reply_status, run('c2').dm_status], ['replied_only', 'sent', 'skipped']);

  // The third comment comes after the message was sent.
  assert.equal((await f.comment({ id: 'c4' })).public_reply_only, true);
  assert.equal((await f.comment({ id: 'c5', user: 'person_2' })).public_reply_only, undefined, 'another person gets the message');
});

test('up to five public answers, and each comment gets one of them', async (t) => {
  const clean = (reply) => cleanCommentDm(rule({ reply }));
  assert.equal(JSON.parse(clean(' One\r\n\nTwo \nOne').value).reply, 'One\nTwo', 'empty and repeated lines are dropped');
  assert.equal(JSON.parse(clean(['One', 'Two']).value).reply, 'One\nTwo', 'a list is taken too');
  assert.equal(JSON.parse(clean('Only one').value).reply, 'Only one', 'a rule from before stays the same');
  assert.match(clean('1\n2\n3\n4\n5\n6').error, /at most 5/);
  assert.match(clean(`ok\n${'x'.repeat(301)}`).error, /300/);

  const f = await fixture(t);
  f.connect();
  const five = ['A1', 'A2', 'A3', 'A4', 'A5'];
  const { id } = await f.make({ status: 'posted', date: '2026-01-01', comment_dm: rule({ match: 'any', reply: five.join('\n') }) });
  f.publish(id);
  assert.deepEqual([JSON.parse(f.auto(id).public_reply_templates_json), f.auto(id).send_public_reply], [five, 1]);
  for (let i = 0; i < 40; i++) await f.comment({ id: `m${i}`, user: `person_${i}` });
  const sent = [];
  const metaDispatcher = async (m) => { sent.push(m.publicReplyText); return { ok: true, provider_reply_id: 'r', provider_dm_id: 'd' }; };
  for (let i = 0; i < 30; i++) await processAutomationJobs(f.db, { workerId: 'w', jobStore: f.jobStore, metaDispatcher, now: new Date(Date.now() + i * 3600000 + 1000) });
  assert.ok(sent.length >= 20 && sent.every((x) => five.includes(x)), `one whole line each: ${sent.slice(0, 3)}`);
  assert.ok(new Set(sent).size > 1, 'not always the same one');
});

test('a failed message may be tried again, without a second public reply', async (t) => {
  const f = await fixture(t);
  f.connect();
  const { id } = await f.make({ status: 'posted', date: '2026-01-01' });
  f.publish(id);
  await f.comment({ id: 'b1' });
  const replies = [];
  const metaDispatcher = async (m) => { replies.push(m.publicReplyText);
    return replies.length === 1 ? { ok: false, error: 'Temporary problem', provider_reply_id: 'r1' } : { ok: true, provider_dm_id: 'd1' }; };
  for (let i = 0; i < 4 && replies.length < 2; i++) {
    await processAutomationJobs(f.db, { workerId: 'retry', jobStore: f.jobStore, metaDispatcher, now: new Date(Date.now() + i * 3600000 + 1000) });
  }
  assert.deepEqual(replies, ['Check your messages', '']);
  const run = f.db.prepare("SELECT * FROM automation_runs WHERE external_comment_id = 'b1'").get();
  assert.deepEqual([run.status, run.public_reply_status, run.provider_reply_id], ['sent', 'sent', 'r1']);
});

test('GET, POST and PATCH /api/automations keep their shapes', async (t) => {
  const f = await fixture(t);
  const connection_id = f.connect();
  const body = { workspace_id: 1, name: 'By hand', platform: 'Instagram', connection_id, target_post_id: IG_POST, match_type: 'keyword_contains',
    keywords: ['guide'], dm_message: 'Hello', public_reply: 'Sent', enabled: false };
  const made = await f.call('POST', '/api/automations', body);
  assert.equal(made.status, 201, JSON.stringify(made.json));
  assert.deepEqual([made.json.automation.whole_word, made.json.automation.post_id, made.json.automation.blocked_reason], [false, null, 'Not turned on yet.']);
  const got = await f.list();
  assert.deepEqual([got.ok, got.can_enable, got.total, got.connections], [true, true, 1,
    [{ id: connection_id, label: '@brand', platform: 'Instagram', can_reply: true, can_dm: true }].map((c) => ({ ...got.connections[0], ...c }))]);
  assert.equal(got.automations[0].state, 'paused');
  const { workspace_id: _ws, ...patch } = body;
  const changed = await f.call('PATCH', `/api/automations/${made.json.automation.id}`, { ...patch, dm_message: 'Hello again', public_reply: '', enabled: true });
  assert.equal(changed.status, 200, JSON.stringify(changed.json));
  assert.deepEqual([changed.json.automation.dm_templates, changed.json.automation.send_public_reply, changed.json.automation.enabled], [['Hello again'], false, true]);
  f.db.prepare("UPDATE social_connections SET status = 'reconnect_needed' WHERE id = ?").run(connection_id);
  const broken = (await f.list()).automations[0];
  assert.deepEqual([broken.enabled, broken.state, broken.connection_ready], [true, 'paused', false]);
  assert.match(broken.blocked_reason, /Reconnect it/);
});

test('an old database keeps its rules, posts and matching after the update', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-comment-dm-'));
  try {
    const file = path.join(dir, 'old.sqlite');
    const old = historicalDb(file, MIGRATIONS.findIndex((sql) => sql.includes('ADD COLUMN comment_dm')));
    old.exec(`INSERT INTO users (id, email, password_hash) VALUES (1, 'a@old.test', 'x');
      INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'Old', 1);
      INSERT INTO posts (id, user_id, platform, text, status) VALUES (7, 1, 'Instagram', 'Kept', 'draft');
      INSERT INTO automations (id, workspace_id, name, keywords_json, enabled) VALUES ('old_rule', 1, 'Old rule', '["guide"]', 1);`);
    old.close();
    for (let i = 0; i < 2; i++) {
      const db = openDb(file);
      const row = db.prepare("SELECT * FROM automations WHERE id = 'old_rule'").get();
      assert.deepEqual([row.enabled, row.whole_word, row.post_id, row.blocked_reason], [1, 0, null, '']);
      assert.deepEqual({ ...db.prepare('SELECT text, comment_dm FROM posts WHERE id = 7').get() }, { text: 'Kept', comment_dm: null });
      assert.equal(db.prepare('PRAGMA user_version').get().user_version, MIGRATIONS.length);
      assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
      db.close();
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a rule for a post published elsewhere finds the ID through its link', async (t) => {
  const f = await fixture(t);
  const connection_id = f.connect();
  const answer = (data, status = 200) => ({ ok: status < 300, status, json: async () => data });
  const own = (id, code) => ({ id, permalink: `https://www.instagram.com/reel/${code}/` });
  f.meta.answer = (url) => (url.searchParams.get('after')
    ? answer({ data: [own(IG_POST, 'ABC12')] })
    : answer({ data: [own('17900000000000009', 'OTHER1')], paging: { next: 'https://evil.example/next', cursors: { after: 'CUR' } } }));
  const post = await f.make({ text: 'Posted by hand', status: 'posted', comment_dm: null });
  const body = { workspace_id: 1, name: 'By link', platform: 'Instagram', connection_id, match_type: 'any_comment', keywords: [],
    dm_message: 'Hello', target_post_id: '', target_post_link: 'http://instagram.com/p/ABC12/?igsh=x#top', post_id: post.id, enabled: true };
  const made = await f.call('POST', '/api/automations', body);
  assert.equal(made.status, 201, JSON.stringify(made.json));
  const live = made.json.automation;
  assert.deepEqual([live.target_post_id, live.enabled, live.post_id, live.target_post_link], [IG_POST, true, post.id, 'https://instagram.com/p/ABC12/?igsh=x']);
  assert.equal(f.meta.calls.length, 2);
  for (const c of f.meta.calls) {
    assert.ok(c.url.startsWith(`https://graph.facebook.com/v21.0/${IG_ACCOUNT}/media?`), c.url);
    assert.ok(!c.url.includes('synthetic-fixture-token'));
    assert.deepEqual([c.opts.redirect, c.opts.headers.Authorization], ['error', 'Bearer synthetic-fixture-token']);
  }
  const shown = (await f.list()).automations[0];
  assert.deepEqual([shown.post_id, shown.state, shown.connection_id], [post.id, 'live', connection_id]);

  // Editing again does not ask Meta, saving the post does not touch the rule, and a second rule is refused.
  assert.equal((await f.call('PATCH', `/api/automations/${live.id}`, { name: 'Renamed', target_post_link: body.target_post_link })).json.automation.enabled, true);
  assert.equal(f.meta.calls.length, 2);
  await f.call('PUT', `/api/posts/${post.id}`, { platform: 'Instagram', account: '@brand2', text: 'Posted by hand' });
  assert.equal(f.auto(post.id).enabled, 1);
  assert.match((await f.call('POST', '/api/automations', body)).json.error, /already has a rule/);

  // The post gets its own rule later: the ID that was found is kept.
  await f.call('PUT', `/api/posts/${post.id}`, { account: '@brand', comment_dm: rule() });
  assert.deepEqual([f.auto(post.id).enabled, f.auto(post.id).target_post_id, f.auto(post.id).whole_word], [1, IG_POST, 1]);
});

test('a link that is not found saves the rule paused with a plain reason', async (t) => {
  const f = await fixture(t);
  const connection_id = f.connect();
  const answer = (data, status = 200) => ({ ok: status < 300, status, json: async () => data });
  const body = { workspace_id: 1, name: 'By link', platform: 'Instagram', connection_id, match_type: 'any_comment', keywords: [],
    dm_message: 'Hello', target_post_link: 'https://www.instagram.com/p/ABC12/', enabled: true };
  f.meta.answer = () => answer({ data: [{ id: '17900000000000009', permalink: 'https://www.instagram.com/p/OTHER1/' }] });
  let r = await f.call('POST', '/api/automations', body);
  assert.equal(r.status, 201, JSON.stringify(r.json));
  const id = r.json.automation.id;
  assert.deepEqual([r.json.automation.enabled, r.json.automation.target_post_id], [false, '']);
  assert.match(r.json.reason, /not found in the latest posts/);
  assert.equal(r.json.automation.blocked_reason, r.json.reason);
  assert.equal((await f.list()).automations[0].state, 'paused');

  // Even if it were on, it would not answer comments on other posts.
  const open = { ...r.json.automation, enabled: true };
  const event = { platform: 'Instagram', accountId: IG_ACCOUNT, connectionId: connection_id, text: 'hi', postId: 'another_post' };
  assert.equal(matchAutomationRule(open, event).detail, 'target_post_mismatch');
  assert.equal(matchAutomationRule({ ...open, target_post_link: '' }, event).matched, true, 'without the link it is a rule for every post');

  // Meta refuses, is down, or answers nonsense. The words Meta used are not passed on.
  for (const [say, reason] of [
    [() => answer({ error: { message: 'secret detail' } }, 400), /did not let OmniSocial read/],
    [() => answer({}, 500), /did not answer/],
    [() => { throw new Error('socket'); }, /did not answer/],
    [() => answer({ data: [{ id: 'not-an-id', permalink: 'https://www.instagram.com/p/ABC12/' }] }), /not found/],
  ]) {
    f.meta.answer = say;
    r = await f.call('PATCH', `/api/automations/${id}`, { enabled: true });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.automation.enabled, false);
    assert.match(r.json.reason, reason);
    assert.ok(!JSON.stringify(r.json).includes('secret detail'));
  }
  f.meta.answer = () => answer({ data: [{ id: IG_POST, permalink: 'https://www.instagram.com/p/ABC12/' }] });
  r = await f.call('PATCH', `/api/automations/${id}`, { enabled: true });
  assert.deepEqual([r.json.automation.enabled, r.json.automation.target_post_id, r.json.automation.blocked_reason], [true, IG_POST, '']);

  // Wrong links, other people's posts and editors.
  const calls = f.meta.calls.length;
  for (const link of ['https://evil.example/p/ABC12/', 'https://instagram.com.evil.example/p/ABC12/', 'javascript:alert(1)', 'https://u:p@www.instagram.com/p/ABC12/', 5]) {
    assert.equal((await f.call('POST', '/api/automations', { ...body, target_post_link: link })).status, 400, String(link));
  }
  const theirs = await f.call('POST', '/api/posts', { platform: 'Instagram', text: 'Private', status: 'draft' }, 3);
  assert.match((await f.call('POST', '/api/automations', { ...body, post_id: theirs.json.id })).json.error, /Post not found/);
  assert.equal((await f.call('POST', '/api/automations', body, 2)).status, 403);
  assert.equal((await f.call('POST', '/api/automations', body, 3)).status >= 400, true);
  assert.equal(f.meta.calls.length, calls, 'Meta was not asked');
  const wait = await f.call('POST', '/api/automations', { ...body, target_post_link: 'https://www.instagram.com/brand/' });
  assert.match(wait.json.reason, /does not show which post/);
  const none = await f.call('POST', '/api/automations', { ...body, connection_id: undefined });
  assert.match(none.json.reason, /Choose a connected Instagram account/);
  assert.equal(f.meta.calls.length, calls);
});

test('a Facebook Page link is compared with the posts of that page only', async () => {
  const page = '10158000000001';
  const ask = (link, rows) => findPostIdByLink({ platform: 'Facebook Page', accountId: page, link, token: 'tok',
    fetchImpl: async (url) => { assert.ok(url.startsWith(`https://graph.facebook.com/v21.0/${page}/published_posts?`)); return { ok: true, status: 200, json: async () => ({ data: rows }) }; } });
  const rows = [{ id: '999_123456789', permalink_url: 'https://www.facebook.com/999/posts/123456789' },
    { id: `${page}_123456789`, permalink_url: 'https://www.facebook.com/brand/posts/pfbid0AbCdEfGhIjKl' }];
  for (const link of ['https://www.facebook.com/brand/posts/123456789', 'https://m.facebook.com/story.php?story_fbid=123456789&id=1',
    'https://www.facebook.com/brand/posts/pfbid0AbCdEfGhIjKl']) assert.deepEqual(await ask(link, rows), { id: `${page}_123456789` }, link);
  assert.match((await ask('https://www.facebook.com/share/p/AbCdEf/', rows)).reason, /does not show which post/);
  assert.match((await ask('https://www.facebook.com/brand/posts/555555555', rows)).reason, /not found/);
});

test('saving rules has its own limit, reading them does not use it up', async (t) => {
  const f = await fixture(t);
  const statuses = [];
  for (let i = 0; i < 31; i++) statuses.push((await f.call('POST', '/api/automations', {})).status);
  assert.equal(statuses.slice(0, 30).includes(429), false);
  assert.equal(statuses[30], 429);
  assert.equal((await f.call('GET', '/api/automations?workspace_id=1')).status, 200);
});
