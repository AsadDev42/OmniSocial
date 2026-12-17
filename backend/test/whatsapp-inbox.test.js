'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  openDb,
  normalizeHandle,
  normalizeSearchText,
  buildSearchNorm,
  inspectNormShadowSchema,
  ensureNormShadowColumns,
} = require('../src/db');
const { createApp } = require('../src/app');

test('WhatsApp read gateway binds login, role, workspace, installation and response fields', async () => {
  const db = openDb(':memory:');
  let calls = [];
  let upstream = () => Response.json({ conversations: [{ id: 'thread-1', displayName: 'Fixture', waId: 'hidden', serviceKey: 'hidden' }] });
  const key = 'fixture-whatsapp-read-only-key-32chars';
  const app = createApp(db, {
    jwtSecret: 'whatsapp-boundary-fixture',
    whatsappInboxEnv: {
      OMNI_WHATSAPP_WORKSPACE_ID: '1', OMNI_WHATSAPP_INSTALLATION_ID: 'fixture-installation',
      OMNI_WHATSAPP_SERVICE_URL: 'https://companion.invalid', OMNI_WHATSAPP_SERVICE_KEY: key
    },
    whatsappInboxFetch: async (url, opts) => { calls.push([url, opts]); return upstream(url, opts); }
  });
  const server = await new Promise(done => { const s = app.listen(0, '127.0.0.1', () => done(s)); });
  const rpc = (path, token, body, method = body ? 'POST' : 'GET') => fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
    method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  try {
    const users = {};
    for (const who of ['owner', 'editor', 'viewer', 'other']) {
      const email = who + '@example.invalid';
      const registration = await rpc('auth/register', null, { email, password: 'Synthetic-Password-41' });
      assert.equal(registration.status, 201);
      users[who] = await registration.json();
      if (who === 'editor' || who === 'viewer') {
        const invite = await rpc('workspaces/1/invite', users.owner.token, { email, role: who });
        assert.equal(invite.status, 201);
        const accepted = await rpc('workspaces/1/accept', users[who].token, { token: (await invite.json()).invite_token });
        assert.equal(accepted.status, 200);
      }
    }
    const inbox = 'workspaces/1/whatsapp/inbox';
    assert.equal((await rpc(inbox)).status, 401);
    for (const who of ['viewer', 'other']) {
      const rejected = await rpc(inbox, users[who].token);
      assert.equal(rejected.status, 403);
      assert.equal((await rejected.json()).code, 'whatsapp_forbidden');
    }
    const unbound = await rpc('workspaces/4/whatsapp/inbox', users.other.token);
    assert.equal(unbound.status, 503);
    assert.equal((await unbound.json()).code, 'whatsapp_unavailable');
    assert.notEqual((await rpc(inbox + '/thread-1', users.owner.token, { body: 'not sent' })).status, 200);
    assert.equal(calls.length, 0);
    const listed = await rpc(inbox + '?url=https://ignored.invalid', users.editor.token);
    assert.equal(listed.status, 200);
    assert.equal(listed.headers.get('cache-control'), 'no-store');
    const list = await listed.json();
    assert.deepEqual(list.conversations, [{ id: 'thread-1', displayName: 'Fixture' }]);
    assert.equal(list.assignees.filter(m => m.isMe).length, 1);
    assert.ok(list.assignees.every(m => Object.keys(m).sort().join(',') === 'id,isMe,label'));
    assert.equal(calls[0][0], 'https://companion.invalid/internal/omni-inbox/conversations');
    assert.equal(calls[0][1].headers.Authorization, 'Bearer ' + key);
    assert.equal(calls[0][1].headers['X-Omni-Installation-Id'], 'fixture-installation');
    assert.equal(calls[0][1].headers['X-Omni-Workspace-Id'], '1');
    assert.equal(calls[0][1].redirect, 'error');
    upstream = () => Response.json({ messages: [{ id: 'message-1', conversationId: 'thread-1', direction: 'inbound', body: 'Fixture text', mediaId: 'hidden' }] });
    assert.deepEqual(await (await rpc(inbox + '/thread-1', users.owner.token)).json(), { messages: [{ id: 'message-1', conversationId: 'thread-1', direction: 'inbound', body: 'Fixture text' }] });
    const cursor = 'v1.bWVzc2FnZS1hbmNob3I.' + 'A'.repeat(43);
    const older = inbox + '/thread-1?before=' + cursor;
    const afterRecentList = inbox + '?before=' + cursor;
    const listFixture = { id: 'thread-2', displayName: 'Older fixture', waId: 'hidden' };
    upstream = () => Response.json({ conversations: [listFixture], nextCursor: cursor });
    const recentList = await (await rpc(inbox, users.owner.token)).json();
    assert.equal(recentList.nextCursor, cursor);
    assert.deepEqual(recentList.conversations, [{ id: 'thread-2', displayName: 'Older fixture' }]);
    upstream = url => {
      const target = new URL(url);
      assert.equal(target.pathname, '/internal/omni-inbox/conversations');
      assert.deepEqual([...target.searchParams], [['before', cursor]]);
      return Response.json({ conversations: [listFixture], nextCursor: null });
    };
    const olderList = await (await rpc(afterRecentList, users.editor.token)).json();
    assert.equal(olderList.nextCursor, null);
    assert.deepEqual(olderList.conversations, recentList.conversations);
    assert.equal(olderList.assignees.filter(m => m.isMe).length, 1);
    upstream = () => Response.json({ conversations: [listFixture] });
    assert.equal((await rpc(afterRecentList, users.owner.token)).status, 502);
    assert.equal((await rpc(afterRecentList, users.viewer.token)).status, 403);
    const listCalls = calls.length;
    assert.equal((await rpc(afterRecentList + '&before=duplicate', users.owner.token)).status, 400);
    assert.equal(calls.length, listCalls);
    const beforeInvalid = calls.length;
    assert.equal((await rpc(inbox + '/thread-1?before=' + 'A'.repeat(1500), users.owner.token)).status, 400);
    assert.equal((await rpc(older + '&before=' + cursor, users.owner.token)).status, 400);
    assert.equal((await rpc(older, users.viewer.token)).status, 403);
    assert.equal(calls.length, beforeInvalid);
    const recent = { id: 'recent-1', conversationId: 'thread-1', direction: 'inbound', body: 'Recent' };
    const earlier = { id: 'earlier-1', conversationId: 'thread-1', direction: 'inbound', body: 'Older' };
    upstream = () => Response.json({ messages: [recent], nextCursor: cursor });
    assert.deepEqual(await (await rpc(inbox + '/thread-1', users.owner.token)).json(), {
      messages: [recent], nextCursor: cursor,
    });
    upstream = url => {
      const target = new URL(url);
      assert.equal(target.pathname, '/internal/omni-inbox/conversations/thread-1/messages');
      assert.deepEqual([...target.searchParams], [['before', cursor]]);
      return Response.json({ messages: [earlier], nextCursor: null });
    };
    assert.deepEqual(await (await rpc(older, users.editor.token)).json(), {
      messages: [earlier], nextCursor: null,
    });
    upstream = () => Response.json({ messages: [recent] }); // Legacy companion ignores before.
    assert.equal((await rpc(older, users.owner.token)).status, 502);
    upstream = () => new Response('', { status: 400 });
    assert.equal((await rpc(older, users.owner.token)).status, 400);
    upstream = () => {
      db.prepare('UPDATE users SET token_version=token_version+1 WHERE id=?').run(users.owner.user.id);
      return Response.json({ messages: [earlier], nextCursor: null });
    };
    const revoked = await rpc(older, users.owner.token);
    assert.equal(revoked.status, 401);
    assert.doesNotMatch(await revoked.text(), /earlier-1|Older/);
    const login = await rpc('auth/login', null, { email: 'owner@example.invalid', password: 'Synthetic-Password-41' });
    assert.equal(login.status, 200);
    users.owner.token = (await login.json()).token;
    upstream = () => Response.json({ messages: [{ id: 'message-1', conversationId: 'unrelated', direction: 'inbound' }] });
    assert.equal((await rpc(inbox + '/thread-1', users.owner.token)).status, 502);
    upstream = () => new Response('', { status: 404 });
    assert.equal((await rpc(inbox + '/thread-1', users.owner.token)).status, 404);
    upstream = () => {
      db.prepare("UPDATE workspace_members SET role='viewer' WHERE workspace_id=1 AND user_id=?").run(users.editor.user.id);
      return Response.json({ conversations: [{ id: 'thread-1' }] });
    };
    assert.equal((await rpc(inbox, users.editor.token)).status, 403);
  } finally { await new Promise(done => server.close(done)); db.close(); }
});

test('WhatsApp write gateway enforces roles on assign, human takeover, and reply receipt', async () => {
  const db = openDb(':memory:');
  const sent = [];
  let fixture = { ok: true, conversationId: 'thread-1', mode: 'text', id: 'wa_sent_1', status: 'sent', timestamp: '2026-12-14T18:00:00Z', dryRun: false, engine: 'cloud-api' };
  const key = 'fixture-whatsapp-read-only-key-32chars';
  const app = createApp(db, {
    jwtSecret: 'whatsapp-write-fixture',
    whatsappInboxEnv: {
      OMNI_WHATSAPP_WORKSPACE_ID: '1', OMNI_WHATSAPP_INSTALLATION_ID: 'fixture-installation',
      OMNI_WHATSAPP_SERVICE_URL: 'https://companion.invalid', OMNI_WHATSAPP_SERVICE_KEY: key
    },
    whatsappInboxFetch: async (url, opts) => {
      if (opts.method === 'POST') {
        sent.push({ url, opts, body: JSON.parse(opts.body) });
        if (url.endsWith('/takeover')) {
          const parsed = JSON.parse(opts.body);
          return Response.json({ ok: true, conversationId: 'thread-1', botMuted: parsed.botMuted });
        }
        return Response.json(fixture);
      }
      if (url.endsWith('/messages')) {
        return Response.json({ messages: [{ id: 'm1', conversationId: 'thread-1', direction: 'inbound', body: 'Hello' }] });
      }
      return Response.json({ conversations: [{ id: 'thread-1', displayName: 'Client A', botMuted: true }] });
    }
  });
  const server = await new Promise(done => { const s = app.listen(0, '127.0.0.1', () => done(s)); });
  const rpc = (path, token, body) => fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
    method: body !== undefined ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  try {
    const owner = await (await rpc('auth/register', null, { email: 'owner-w@example.invalid', name: 'Ayesha', password: 'Synthetic-Password-41' })).json();
    const viewer = await (await rpc('auth/register', null, { email: 'viewer-w@example.invalid', password: 'Synthetic-Password-41' })).json();
    const inv = await (await rpc('workspaces/1/invite', owner.token, { email: 'viewer-w@example.invalid', role: 'viewer' })).json();
    await rpc('workspaces/1/accept', viewer.token, { token: inv.invite_token });
    const base = 'workspaces/1/whatsapp/inbox/thread-1';
    assert.equal((await rpc(base + '/assign', viewer.token, { assignee: 'Ali' })).status, 403);
    assert.equal((await rpc(base + '/takeover', viewer.token, { paused: true })).status, 403);
    assert.equal((await rpc(base + '/reply', viewer.token, { body: 'Hi' })).status, 403);
    const ownEntry = (await (await rpc('workspaces/1/whatsapp/inbox', owner.token)).json()).assignees.find(m => m.isMe);
    const assigned = await rpc(base + '/assign', owner.token, { memberId: ownEntry.id });
    assert.equal(assigned.status, 200);
    assert.equal((await assigned.json()).assignee, 'Ayesha');
    const paused = await rpc(base + '/takeover', owner.token, { paused: true });
    assert.equal(paused.status, 200);
    const pausedBody = await paused.json();
    assert.equal(pausedBody.humanTakeover, true);
    assert.equal(pausedBody.companionSynced, true);
    const listAfter = await (await rpc('workspaces/1/whatsapp/inbox', owner.token)).json();
    assert.equal(listAfter.conversations[0].assignee, 'Ayesha');
    assert.equal(listAfter.conversations[0].humanTakeover, true);
    const badReply = await rpc(base + '/reply', owner.token, { body: '   ' });
    assert.equal(badReply.status, 400);
    const okReply = await rpc(base + '/reply', owner.token, { body: 'We have your project update ready.', mode: 'text' });
    assert.equal(okReply.status, 201);
    const receipt = await okReply.json();
    assert.equal(receipt.status, 'accepted');
    const takeoverPosts = sent.filter((c) => c.url.endsWith('/takeover'));
    const replyPosts = sent.filter((c) => c.url.endsWith('/reply'));
    assert.equal(takeoverPosts.length, 1);
    assert.deepEqual(takeoverPosts[0].body, {
      botMuted: true,
      reason: 'human_takeover',
      updatedBy: owner.user.id,
    });
    assert.equal(replyPosts.length, 1);
    assert.equal(replyPosts[0].body.body, 'We have your project update ready.');
    for (const status of ['queued', 'delivered', 'read', 'failed']) {
      fixture.status = status;
      const response = await rpc(base + '/reply', owner.token, { body: 'Fixture' });
      assert.equal((await response.json()).status, status);
    }
    fixture = { ...fixture, id: 'stub-msg-1', status: 'sent', dryRun: true, engine: 'stub' };
    const dry = await rpc(base + '/reply', owner.token, { body: 'Dry fixture' });
    assert.equal((await dry.json()).status, 'dry_run');
    for (const invalid of [{}, { ...fixture, conversationId: 'other' }, { ...fixture, dryRun: false, engine: 'cloud-api' }]) {
      fixture = invalid;
      const response = await rpc(base + '/reply', owner.token, { body: 'Ambiguous response' });
      assert.equal(response.status, 502);
      const data = await response.json();
      assert.equal(data.code, 'whatsapp_reply_unconfirmed');
      assert.equal(data.id, undefined);
    }
  } finally { await new Promise(done => server.close(done)); db.close(); }
});

test('WhatsApp takeover forwards botMuted to companion, handles 404/405/offline gracefully, and preserves roles & inbox deepEqual', async () => {
  const db = openDb(':memory:');
  const calls = [];
  const key = 'fixture-whatsapp-takeover-sync-key-32c';
  let providerMuted = false;
  let takeoverHandler = (url, opts) => {
    const body = JSON.parse(opts.body);
    return Response.json({ ok: true, conversationId: 'thread-sync', botMuted: body.botMuted });
  };
  const app = createApp(db, {
    jwtSecret: 'whatsapp-takeover-sync-fixture',
    whatsappInboxEnv: {
      OMNI_WHATSAPP_WORKSPACE_ID: '1',
      OMNI_WHATSAPP_INSTALLATION_ID: 'inst-takeover',
      OMNI_WHATSAPP_SERVICE_URL: 'https://companion.invalid',
      OMNI_WHATSAPP_SERVICE_KEY: key,
    },
    whatsappInboxFetch: async (url, opts) => {
      calls.push({ url, opts });
      if (opts.method === 'POST' && url.endsWith('/takeover')) {
        return takeoverHandler(url, opts);
      }
      return Response.json({ conversations: [{ id: 'thread-sync', displayName: 'Sync Client', botMuted: providerMuted }] });
    },
  });
  const server = await new Promise((done) => { const s = app.listen(0, '127.0.0.1', () => done(s)); });
  const rpc = (path, token, body) => fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, {
    method: body !== undefined ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  try {
    const users = {};
    for (const role of ['owner', 'admin', 'editor', 'viewer']) {
      const email = role + '-tk@example.invalid';
      const reg = await rpc('auth/register', null, { email, password: 'Synthetic-Password-41' });
      assert.equal(reg.status, 201);
      users[role] = await reg.json();
      if (role !== 'owner') {
        const inv = await rpc('workspaces/1/invite', users.owner.token, { email, role });
        assert.equal(inv.status, 201);
        const acc = await rpc('workspaces/1/accept', users[role].token, { token: (await inv.json()).invite_token });
        assert.equal(acc.status, 200);
      }
    }

    // The roster does not change the shape of conversation rows without metadata
    const initialList = await rpc('workspaces/1/whatsapp/inbox', users.owner.token);
    assert.equal(initialList.status, 200);
    assert.deepEqual((await initialList.json()).conversations,
      [{ id: 'thread-sync', displayName: 'Sync Client', botMuted: false }]);

    const base = 'workspaces/1/whatsapp/inbox/thread-sync/takeover';

    // Viewer is blocked with 403 and triggers no companion call or DB write
    const viewerRes = await rpc(base, users.viewer.token, { paused: true });
    assert.equal(viewerRes.status, 403);
    assert.equal((await viewerRes.json()).code, 'whatsapp_forbidden');
    assert.equal(calls.filter((c) => c.opts.method === 'POST').length, 0);

    // Editor takeover forwards botMuted: true, custom reason, updatedBy, and exact auth headers
    const editorRes = await rpc(base, users.editor.token, { paused: true, reason: 'Billing escalation' });
    assert.equal(editorRes.status, 200);
    const editorBody = await editorRes.json();
    assert.equal(editorBody.humanTakeover, true);
    assert.equal(editorBody.companionSynced, true);
    const tkCall1 = calls.find((c) => c.opts.method === 'POST');
    assert.equal(tkCall1.url, 'https://companion.invalid/internal/omni-inbox/conversations/thread-sync/takeover');
    assert.equal(tkCall1.opts.redirect, 'error');
    assert.equal(tkCall1.opts.headers.Authorization, 'Bearer ' + key);
    assert.equal(tkCall1.opts.headers['X-Omni-Workspace-Id'], '1');
    assert.equal(tkCall1.opts.headers['X-Omni-Installation-Id'], 'inst-takeover');
    assert.deepEqual(JSON.parse(tkCall1.opts.body), {
      botMuted: true,
      reason: 'Billing escalation',
      updatedBy: users.editor.user.id,
    });

    // Admin resume forwards botMuted: false
    const adminRes = await rpc(base, users.admin.token, { paused: false });
    assert.equal(adminRes.status, 200);
    const adminBody = await adminRes.json();
    assert.equal(adminBody.humanTakeover, false);
    assert.equal(adminBody.companionSynced, true);
    const tkCalls = calls.filter((c) => c.opts.method === 'POST');
    assert.deepEqual(JSON.parse(tkCalls[1].opts.body), {
      botMuted: false,
      reason: 'automation_resumed',
      updatedBy: users.admin.user.id,
    });

    // HTTP success alone is not an acknowledgement; role-safe reads can recover.
    for (const handler of [
      () => new Response('', { status: 404 }),
      () => new Response('', { status: 405 }),
      () => Response.json({ ok: true, conversationId: 'different', botMuted: true }),
      () => Response.json({ ok: true, conversationId: 'thread-sync', botMuted: false }),
      () => new Response('not JSON', { status: 200 }),
      () => { throw new Error('ECONNREFUSED'); }
    ]) {
      takeoverHandler = handler;
      const failed = await rpc(base, users.owner.token, { paused: true });
      assert.equal(failed.status, 502);
      assert.equal((await failed.json()).code, 'whatsapp_takeover_unconfirmed');
      assert.equal(db.prepare('SELECT human_takeover FROM whatsapp_thread_meta WHERE workspace_id=1 AND conversation_id=?').get('thread-sync').human_takeover, 0);
    }

    // A supervisor can change the real bot state directly in the companion.
    providerMuted = true;
    const fresh = await rpc('workspaces/1/whatsapp/inbox', users.owner.token);
    assert.equal((await fresh.json()).conversations[0].humanTakeover, true);

    // Mid-flight role revocation rejects with 403 and does not overwrite SQLite state
    takeoverHandler = () => {
      db.prepare("UPDATE workspace_members SET role='viewer' WHERE workspace_id=1 AND user_id=?").run(users.editor.user.id);
      return Response.json({ ok: true, conversationId: 'thread-sync', botMuted: false });
    };
    const revokedRes = await rpc(base, users.editor.token, { paused: false });
    assert.equal(revokedRes.status, 403);
    assert.equal((await revokedRes.json()).code, 'whatsapp_forbidden');
    assert.equal(
      db.prepare('SELECT human_takeover FROM whatsapp_thread_meta WHERE workspace_id=1 AND conversation_id=?').get('thread-sync').human_takeover,
      0
    );
  } finally {
    await new Promise((done) => server.close(done));
    db.close();
  }
});

test('db.js exports pure JS normalizers matching SQLite UDFs and idempotent shadow-column migration helper', () => {
  const db = openDb(':memory:');
  try {
    // Parity between pure JS helpers and registered SQLite omni_norm / omni_search functions
    for (const sample of ['@ÄBC', 'A\u0308bc', '  @@Pixel_2Tech  ', '', null, undefined]) {
      const sqlVal = db.prepare('SELECT omni_norm(?) AS v').get(sample ?? null).v;
      assert.equal(normalizeHandle(sample), sqlVal);
    }
    for (const sample of ['café', 'ﬁle ς ſ', 'ß æ œ ø đ ð ł þ ŋ ħ ŧ ı', 'ＡＢＣ ① Ⅷ x² µ', '', null]) {
      const sqlVal = db.prepare('SELECT omni_search(?) AS v').get(sample ?? null).v;
      assert.equal(normalizeSearchText(sample), sqlVal);
    }
    assert.equal(buildSearchNorm({ text: 'Café ﬁle', platform: 'Instagram' }, ['text', 'platform']), 'cafe file\ninstagram');

    // Default openDb leaves local SQLite schema untouched until opt-in shadow migration runs
    const beforeCheck = inspectNormShadowSchema(db);
    assert.equal(beforeCheck.ready, false);
    assert.ok(beforeCheck.missingColumns.includes('posts.search_norm'));
    assert.ok(beforeCheck.missingColumns.includes('accounts.handle_norm'));
    assert.ok(beforeCheck.missingIndexes.includes('idx_posts_search_norm'));

    // Seed rows and verify first migration adds columns, indexes, and backfills via pure JS
    db.prepare("INSERT INTO users (id, email, password_hash, name) VALUES (1, 'norm@example.invalid', 'x', 'Norm')").run();
    db.prepare("INSERT INTO workspaces (id, name, owner_id) VALUES (1, 'WS', 1)").run();
    db.prepare("INSERT INTO posts (user_id, platform, account, text) VALUES (1, 'Instagram', '@ÄBC', 'Café ﬁle ＡＢＣ')").run();
    db.prepare("INSERT INTO accounts (user_id, platform, handle, note) VALUES (1, 'Instagram', '@@ÄBC', 'Main')").run();
    db.prepare("INSERT INTO outreach (user_id, brand, note) VALUES (1, '@Brand_Ä', 'Follow up café')").run();
    db.prepare("INSERT INTO stats (user_id, date, platform, account, followers) VALUES (1, '2026-12-14', 'Instagram', '@ÄBC', 100)").run();
    db.prepare("INSERT INTO social_connections (workspace_id, platform, handle) VALUES (1, 'Instagram', '@ÄBC')").run();

    const first = ensureNormShadowColumns(db);
    assert.equal(first.ready, true);
    assert.ok(first.appliedColumns.includes('posts.search_norm'));
    assert.ok(first.appliedColumns.includes('accounts.handle_norm'));
    assert.ok(first.appliedIndexes.includes('idx_posts_search_norm'));
    assert.equal(first.backfilledRows, 5);

    const postRow = db.prepare('SELECT account_norm, search_norm FROM posts WHERE user_id = 1').get();
    assert.equal(postRow.account_norm, 'äbc');
    assert.ok(postRow.search_norm.includes('cafe file abc'));
    assert.equal(db.prepare('SELECT handle_norm FROM accounts WHERE user_id = 1').get().handle_norm, 'äbc');
    assert.equal(db.prepare('SELECT brand_norm FROM outreach WHERE user_id = 1').get().brand_norm, 'brand_ä');
    assert.equal(db.prepare('SELECT account_norm FROM stats WHERE user_id = 1').get().account_norm, 'äbc');
    assert.equal(db.prepare('SELECT handle_norm FROM social_connections WHERE workspace_id = 1').get().handle_norm, 'äbc');

    // Second invocation is a 100% idempotent no-op
    const second = ensureNormShadowColumns(db);
    assert.equal(second.ready, true);
    assert.deepEqual(second.appliedColumns, []);
    assert.deepEqual(second.appliedIndexes, []);
    assert.equal(second.backfilledRows, 0);
    assert.equal(inspectNormShadowSchema(db).ready, true);
  } finally {
    db.close();
  }

  // Opt-in flag on openDb initializes shadow columns immediately
  const optDb = openDb(':memory:', { enableNormShadowColumns: true });
  try {
    assert.equal(inspectNormShadowSchema(optDb).ready, true);
  } finally {
    optDb.close();
  }
});
