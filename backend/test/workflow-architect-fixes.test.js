'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const crypto = require('node:crypto');
const http = require('node:http');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { loadKey, encryptToken } = require('../src/crypto-box');
const {
  parsePublishResponse,
  runOnce,
  startScheduler,
  VERIFY_DELIVERY_PREFIX,
  karachiToday,
} = require('../src/scheduler');
const { publishDirectPost, isPrivateOrSpecialIp } = require('../src/direct-publishers');

const REPO_ROOT = path.resolve(__dirname, '../..');

async function startApp(t, db, opts = {}) {
  const app = createApp(db, {
    jwtSecret: 'workflow-architect-fixes-test-secret-32chars',
    registrationOpen: true,
    whatsappInboxEnv: {},
    ...opts,
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  t.after(async () => {
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
    try { db.close(); } catch { /* already closed */ }
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const req = async (method, urlPath, body, token, extraHeaders = {}) => {
    const res = await fetch(base + urlPath, {
      method,
      redirect: 'manual',
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
      ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* non-json */ }
    return { status: res.status, headers: res.headers, text, json };
  };
  const register = async (email, name = 'Tester') => {
    const r = await req('POST', '/api/auth/register', { email, name, password: 'StrongPassword123!' });
    assert.equal(r.status, 201, JSON.stringify(r.json));
    return r.json;
  };
  return { base, req, register };
}

// =========================================================================
// SUBSYSTEM A: Scheduler, Direct Publishers & MCP Workflows
// =========================================================================

test('WF-A1: parsePublishResponse marks explicit failure payloads as provider_error while keeping draft non-fatal', () => {
  const errCases = [
    JSON.stringify({ result: { content: [{ type: 'text', text: JSON.stringify({ success: false, message: 'quota hit' }) }] } }),
    JSON.stringify({ result: { content: [{ type: 'text', text: JSON.stringify({ ok: false, error: 'bad token' }) }] } }),
    JSON.stringify({ result: { content: [{ type: 'text', text: JSON.stringify({ status: 'failed' }) }] } }),
    JSON.stringify({ result: { content: [{ type: 'text', text: JSON.stringify({ error: 'channel disconnected' }) }] } }),
  ];
  for (const raw of errCases) {
    const parsed = parsePublishResponse(raw);
    assert.equal(parsed.ok, false, raw);
    assert.equal(parsed.code, 'provider_error', raw);
  }
  const draft = parsePublishResponse(JSON.stringify({
    result: { content: [{ type: 'text', text: JSON.stringify({ id: 'p_123', status: 'draft' }) }] },
  }));
  assert.equal(draft.ok, false);
  assert.notEqual(draft.code, 'provider_error');
});

test('WF-A2: direct-publishers WordPress ignores OmniSocial queue statuses, Telegram routes video URLs & rejects HTTP 200 non-JSON', async () => {
  const wpCalls = [];
  const wpRes = await publishDirectPost({
    platform: 'wordpress',
    config: {
      siteUrl: 'https://blog.example.com',
      username: 'editor',
      appPassword: 'abcd efgh ijkl mnop',
    },
    post: {
      title: 'Title Line',
      text: 'Body text for WordPress.',
      status: 'ready', // OmniSocial queue status — must NOT be sent as WordPress post status!
    },
    fetchImpl: async (url, init) => {
      wpCalls.push({ url, body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ id: 99, status: 'draft', link: 'https://blog.example.com/?p=99' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });
  assert.equal(wpRes.ok, true, JSON.stringify(wpRes));
  assert.equal(wpCalls.length, 1);
  assert.equal(wpCalls[0].body.status, 'draft');

  // Telegram routes .mp4 video URLs to sendVideo
  const tgUrls = [];
  const tgVid = await publishDirectPost({
    platform: 'telegram',
    config: { botToken: '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890', chatId: '@demochan' },
    post: { text: 'Launch clip', media: 'https://cdn.example.com/clip.mp4', post_type: 'video' },
    fetchImpl: async (url) => {
      tgUrls.push(String(url));
      return new Response(JSON.stringify({ ok: true, result: { message_id: 77 } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });
  assert.equal(tgVid.ok, true, JSON.stringify(tgVid));
  assert.match(tgUrls[0], /\/sendVideo$/);

  // Telegram classifies HTTP 200 non-JSON proxy HTML as invalid_response (never crashes or confirms)
  const tgHtml = await publishDirectPost({
    platform: 'telegram',
    config: { botToken: '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890', chatId: '@demochan' },
    post: { text: 'Plain message' },
    fetchImpl: async () => new Response('<html>502 proxy page</html>', {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    }),
  });
  assert.equal(tgHtml.ok, false);
  assert.equal(tgHtml.code, 'invalid_response');
});

test('WF-A3: scheduler channel-hold race removes unsubmitted claim without spurious copy_paste & startScheduler().stop() drains cleanly', async (t) => {
  const db = openDb(':memory:');
  t.after(() => { try { db.close(); } catch {} });

  const u = db.prepare("INSERT INTO users (email, password_hash, name) VALUES ('sched@example.invalid', 'h', 'Sched')").run();
  const uid = Number(u.lastInsertRowid);
  const ws = db.prepare("INSERT INTO workspaces (name, owner_id) VALUES ('WS', ?)").run(uid);
  const wid = Number(ws.lastInsertRowid);
  db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (?, ?, 'sched@example.invalid', 'owner', 'active')").run(wid, uid);
  const connRun = db.prepare("INSERT INTO social_connections (workspace_id, connected_by, platform, handle, provider, status, external_account_id) VALUES (?, ?, 'Instagram', '@heldacct', 'bulkpublish', 'connected', '555')").run(wid, uid);
  db.prepare("INSERT INTO channel_publishing (connection_id, paused, revision) VALUES (?, 1, 1)").run(Number(connRun.lastInsertRowid));

  const today = karachiToday();
  const p2 = db.prepare("INSERT INTO posts (user_id, workspace_id, platform, account, text, date, time, timezone, status) VALUES (?, ?, 'Instagram', '@heldacct', 'Post on paused channel', ?, '00:02', 'Asia/Karachi', 'ready')").run(uid, wid, today);
  const p2Id = Number(p2.lastInsertRowid);

  let hitCount = 0;
  const mockSrv = http.createServer((_req, res) => {
    hitCount++;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
  });
  await new Promise((r) => mockSrv.listen(0, '127.0.0.1', r));
  t.after(() => new Promise((r) => mockSrv.close(r)));

  const env = {
    BULKPUBLISH_API_KEY: 'bp_synthetic_test_key_123456',
    BULKPUBLISH_OWNER_USER_ID: String(uid),
    BULKPUBLISH_API_URL: `http://127.0.0.1:${mockSrv.address().port}/mcp`,
  };

  await runOnce(db, env);
  assert.equal(hitCount, 0, 'paused/held channel post must never call provider');
  const q2 = db.prepare('SELECT state, detail FROM publish_queue WHERE post_id = ?').get(p2Id);
  assert.equal(q2, undefined, 'held channel post must not leave a spurious copy_paste queue row');

  // Verify startScheduler().stop() drains gracefully
  const sched = startScheduler(db, 600000);
  assert.equal(typeof sched.stop, 'function');
  await sched.stop();
});

test('WF-A4: scheduler commits published + posted + sync_version atomically with millisecond updated_at', async (t) => {
  const db = openDb(':memory:');
  t.after(() => { try { db.close(); } catch {} });

  const u = db.prepare("INSERT INTO users (email, password_hash, name) VALUES ('atomic@example.invalid', 'h', 'Atomic')").run();
  const uid = Number(u.lastInsertRowid);
  const ws = db.prepare("INSERT INTO workspaces (name, owner_id) VALUES ('WS', ?)").run(uid);
  const wid = Number(ws.lastInsertRowid);
  db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (?, ?, 'atomic@example.invalid', 'owner', 'active')").run(wid, uid);
  db.prepare("INSERT INTO social_connections (workspace_id, connected_by, platform, handle, provider, status, external_account_id) VALUES (?, ?, 'LinkedIn Profile', '@atomic', 'bulkpublish', 'connected', '777')").run(wid, uid);

  const today = karachiToday();
  // Personal post (workspace_id = NULL) advances user's sync_version atomically with published + posted
  const postRun = db.prepare("INSERT INTO posts (user_id, workspace_id, platform, account, text, date, time, timezone, status) VALUES (?, NULL, 'LinkedIn Profile', '@atomic', 'Atomic commit post', ?, '00:01', 'Asia/Karachi', 'ready')").run(uid, today);
  const postId = Number(postRun.lastInsertRowid);
  const syncBefore = db.prepare('SELECT sync_version FROM users WHERE id = ?').get(uid).sync_version;

  const mockSrv = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      const name = body.params?.name;
      let inner = {};
      if (name === 'list_channels') inner = [{ id: 777, platform: 'linkedin', handle: '@atomic' }];
      else if (name === 'create_post') inner = { id: 'ext_999', status: 'draft' };
      else if (name === 'publish_post') inner = { id: 'ext_999', status: 'published', published: true };
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        jsonrpc: '2.0',
        id: body.id || 1,
        result: { content: [{ type: 'text', text: JSON.stringify(inner) }] },
      }));
    });
  });
  await new Promise((r) => mockSrv.listen(0, '127.0.0.1', r));
  t.after(() => new Promise((r) => mockSrv.close(r)));

  const env = {
    BULKPUBLISH_API_KEY: 'bp_synthetic_atomic_key_123456',
    BULKPUBLISH_OWNER_USER_ID: String(uid),
    BULKPUBLISH_API_URL: `http://127.0.0.1:${mockSrv.address().port}/mcp`,
  };

  await runOnce(db, env);

  const qRow = db.prepare('SELECT state, updated_at, detail FROM publish_queue WHERE post_id = ?').get(postId);
  const pRow = db.prepare('SELECT status FROM posts WHERE id = ?').get(postId);
  const syncAfter = db.prepare('SELECT sync_version FROM users WHERE id = ?').get(uid).sync_version;
  assert.equal(qRow?.state, 'published', JSON.stringify(qRow));
  assert.match(qRow?.updated_at || '', /\.\d{3}$/, 'updated_at should carry millisecond precision');
  assert.equal(pRow?.status, 'posted');
  assert.ok(syncAfter > syncBefore, 'sync_version should advance when scheduler commits posted state');
});

// =========================================================================
// SUBSYSTEM B: Auth, Workspace, Share Links, Rate Limit & Sync Workflows
// =========================================================================

test('WF-B1: editor approval bypass via uppercase/alias statuses (READY, scheduled, published) is blocked with 403', async (t) => {
  const db = openDb(':memory:');
  const { req, register } = await startApp(t, db);
  const owner = await register('owner-b1@example.invalid', 'Owner');
  const editor = await register('editor-b1@example.invalid', 'Editor');

  const ws = await req('POST', '/api/workspaces', { name: 'Agency' }, owner.token);
  assert.equal(ws.status, 201);
  const wid = ws.json.workspace.id;

  const inv = await req('POST', `/api/workspaces/${wid}/invite`, { email: editor.user.email, role: 'editor' }, owner.token);
  assert.equal(inv.status, 201, JSON.stringify(inv.json));
  const acc = await req('POST', `/api/workspaces/${wid}/accept`, { token: inv.json.invite_token }, editor.token);
  assert.equal(acc.status, 200, JSON.stringify(acc.json));

  const created = await req('POST', '/api/posts', {
    workspace_id: wid,
    platform: 'Instagram',
    text: 'Draft copy',
    status: 'draft',
  }, editor.token);
  assert.equal(created.status, 201, JSON.stringify(created.json));
  const pid = created.json.id;

  for (const statusAttempt of ['READY', 'Ready', 'scheduled', 'ready to post', 'Published', 'LIVE']) {
    const put = await req('PUT', `/api/posts/${pid}`, { status: statusAttempt }, editor.token);
    assert.equal(put.status, 403, `status="${statusAttempt}" must be rejected 403, got ${put.status}: ${put.text}`);
  }
  const check = db.prepare('SELECT status FROM posts WHERE id = ?').get(pid);
  assert.equal(check.status, 'draft');
});

test('WF-B2: DELETE /api/auth/me forces feedback_only=1 on reassigned editor share links & sanitizes sole-owner workspaces', async (t) => {
  const db = openDb(':memory:');
  const { req, register } = await startApp(t, db);
  const owner = await register('owner-b2@example.invalid', 'Owner');
  const editor = await register('editor-b2@example.invalid', 'Editor');

  const ws = await req('POST', '/api/workspaces', { name: 'Client Team' }, owner.token);
  const wid = ws.json.workspace.id;
  const inv = await req('POST', `/api/workspaces/${wid}/invite`, { email: editor.user.email, role: 'editor' }, owner.token);
  assert.equal(inv.status, 201);
  const acc = await req('POST', `/api/workspaces/${wid}/accept`, { token: inv.json.invite_token }, editor.token);
  assert.equal(acc.status, 200);

  // Editor creates post in review + creates a share link
  const p = await req('POST', '/api/posts', {
    workspace_id: wid,
    platform: 'Instagram',
    text: 'Client review post',
    status: 'review',
    date: '2026-12-25',
    time: '12:00',
  }, editor.token);
  assert.equal(p.status, 201, JSON.stringify(p.json));
  const share = await req('POST', `/api/posts/${p.json.id}/share`, {}, editor.token);
  assert.equal(share.status, 201, JSON.stringify(share.json));
  const shareToken = share.json.token;

  // Editor deletes their account — share link is reassigned to owner, MUST become feedback_only=1
  const delEditor = await req('DELETE', '/api/auth/me', { password: 'StrongPassword123!' }, editor.token);
  assert.equal(delEditor.status, 200);

  const linkRow = db.prepare('SELECT user_id, feedback_only FROM share_links WHERE post_id = ?').get(p.json.id);
  assert.equal(linkRow.user_id, owner.user.id);
  assert.equal(linkRow.feedback_only, 1, 'reassigned editor share link must stay feedback_only=1');

  // Public client approval MUST NOT promote post to ready
  const approve = await req('POST', `/api/share/${shareToken}/comment`, {
    name: 'Client',
    decision: 'approve',
    body: 'Looks good',
  });
  assert.equal(approve.status, 201, JSON.stringify(approve.json));
  assert.equal(approve.json.approved_applied, false);
  assert.equal(db.prepare('SELECT status FROM posts WHERE id = ?').get(p.json.id).status, 'review');

  // Now test sole-owner DELETE /api/auth/me sanitizing another member's ready post (member is editor so no successor owner/admin exists)
  const teammate = await register('mate-b2@example.invalid', 'Mate');
  const inv2 = await req('POST', `/api/workspaces/${wid}/invite`, { email: teammate.user.email, role: 'editor' }, owner.token);
  assert.equal(inv2.status, 201);
  const acc2 = await req('POST', `/api/workspaces/${wid}/accept`, { token: inv2.json.invite_token }, teammate.token);
  assert.equal(acc2.status, 200);

  const matePost = await req('POST', '/api/posts', {
    workspace_id: wid,
    platform: 'Instagram',
    text: 'Ready team post by mate',
    status: 'review',
    date: '2026-12-26',
    time: '12:00',
  }, teammate.token);
  assert.equal(matePost.status, 201, JSON.stringify(matePost.json));
  const matePostId = matePost.json.id;
  const appr = await req('PUT', `/api/posts/${matePostId}`, { status: 'ready' }, owner.token);
  assert.equal(appr.status, 200, JSON.stringify(appr.json));
  db.prepare("INSERT INTO publish_queue (post_id, user_id, due_at, state, detail) VALUES (?, ?, '2026-12-26 12:00', 'queued', 'pending')").run(matePostId, teammate.user.id);
  // Teammate leaves workspace so owner is now the sole remaining active member (workspace will dissolve on owner delete)
  const leaveRes = await req('POST', `/api/workspaces/${wid}/leave`, {}, teammate.token);
  assert.equal(leaveRes.status, 200, JSON.stringify(leaveRes.json));
  // Re-attach post to workspace_id + ready to test the sole-owner dissolution sanitization path
  db.prepare("UPDATE posts SET workspace_id = ?, status = 'ready' WHERE id = ?").run(wid, matePostId);
  db.prepare("INSERT OR REPLACE INTO publish_queue (post_id, user_id, due_at, state, detail) VALUES (?, ?, '2026-12-26 12:00', 'queued', 'pending')").run(matePostId, teammate.user.id);
  const mateSyncBefore = db.prepare('SELECT sync_version FROM users WHERE id = ?').get(teammate.user.id).sync_version;

  const delOwner = await req('DELETE', '/api/auth/me', { password: 'StrongPassword123!' }, owner.token);
  assert.equal(delOwner.status, 200);

  const afterPost = db.prepare('SELECT workspace_id, status FROM posts WHERE id = ?').get(matePostId);
  assert.equal(afterPost.workspace_id, null);
  assert.equal(afterPost.status, 'draft', 'former teammate ready post must downgrade to draft when sole owner deletes account');
  assert.equal(db.prepare('SELECT 1 FROM publish_queue WHERE post_id = ?').get(matePostId), undefined);
  const mateSyncAfter = db.prepare('SELECT sync_version FROM users WHERE id = ?').get(teammate.user.id).sync_version;
  assert.ok(mateSyncAfter > mateSyncBefore);
});

test('WF-B3: invited member DELETE returns 409 invite_cancel_required and role PUT rotates invite_revision', async (t) => {
  const db = openDb(':memory:');
  const { req, register } = await startApp(t, db);
  const owner = await register('owner-b3@example.invalid', 'Owner');
  const invitee = await register('invitee-b3@example.invalid', 'Invitee');

  const ws = await req('POST', '/api/workspaces', { name: 'InvWS' }, owner.token);
  const wid = ws.json.workspace.id;
  const inv = await req('POST', `/api/workspaces/${wid}/invite`, { email: invitee.user.email, role: 'editor' }, owner.token);
  assert.equal(inv.status, 201);
  const oldToken = inv.json.invite_token;
  const memberRow = db.prepare("SELECT id, invite_revision FROM workspace_members WHERE workspace_id = ? AND status = 'invited'").get(wid);
  assert.ok(memberRow);

  // DELETE /members/:memberId on an invited row returns 409 invite_cancel_required
  const delInvited = await req('DELETE', `/api/workspaces/${wid}/members/${memberRow.id}`, undefined, owner.token);
  assert.equal(delInvited.status, 409, JSON.stringify(delInvited.json));
  assert.equal(delInvited.json.code, 'invite_cancel_required');

  // PUT /members/:memberId role change rotates invite_revision so oldToken is rejected
  const putRole = await req('PUT', `/api/workspaces/${wid}/members/${memberRow.id}`, { role: 'viewer' }, owner.token);
  assert.equal(putRole.status, 200, JSON.stringify(putRole.json));
  const updatedRow = db.prepare('SELECT invite_revision, role FROM workspace_members WHERE id = ?').get(memberRow.id);
  assert.equal(updatedRow.role, 'viewer');
  assert.notEqual(updatedRow.invite_revision, memberRow.invite_revision);
});

test('WF-B4: Bearer case permutations share one rate-limit bucket', async (t) => {
  const db = openDb(':memory:');
  const { req, register } = await startApp(t, db);
  const user = await register('rate-b4@example.invalid', 'RateUser');

  const schemes = ['Bearer', 'bearer', 'BEARER', 'BeArEr', 'bEaReR', 'beArEr'];
  let hit429 = false;
  for (let i = 0; i < 15; i++) {
    const scheme = schemes[i % schemes.length];
    const r = await req('POST', '/api/auth/change-password', {
      current_password: 'WrongPassword123!',
      new_password: 'NewStrongPassword123!',
    }, null, { Authorization: `${scheme} ${user.token}` });
    if (r.status === 429) {
      hit429 = true;
      break;
    }
  }
  assert.equal(hit429, true, 'mixed-case Bearer prefixes must share the same rate-limit key and hit 429');
});

test('WF-B5: POST /api/sync preserves NULL analytics metrics & POST /api/outreach/opt-outs bumps sync_version', async (t) => {
  const db = openDb(':memory:');
  const { req, register } = await startApp(t, db);
  const user = await register('sync-b5@example.invalid', 'SyncUser');

  const sync1 = await req('POST', '/api/sync', {
    stats: [{
      platform: 'Instagram',
      account: '@syncacct',
      date: '2026-12-10',
      followers: 1200,
    }],
  }, user.token);
  assert.equal(sync1.status, 200, JSON.stringify(sync1.json));

  const row = db.prepare('SELECT followers, reach, engagement, posts_count FROM stats WHERE user_id = ?').get(user.user.id);
  assert.equal(row.followers, 1200);
  assert.equal(row.reach, null, 'omitted reach must stay NULL, not silently become 0');
  assert.equal(row.engagement, null, 'omitted engagement must stay NULL, not silently become 0');
  assert.equal(row.posts_count, null, 'omitted posts_count must stay NULL, not silently become 0');

  // Seed an open outreach row so blocking it atomically closes the row AND bumps sync_version
  const oRes = await req('POST', '/api/outreach', { brand: 'DoNotContactBrand', status: 'sent', date: '2026-12-10' }, user.token);
  assert.equal(oRes.status, 201, JSON.stringify(oRes.json));
  const vBefore = db.prepare('SELECT sync_version FROM users WHERE id = ?').get(user.user.id).sync_version;
  const opt = await req('POST', '/api/outreach/opt-outs', { brand: 'DoNotContactBrand', blocked: true }, user.token);
  assert.equal(opt.status, 200, JSON.stringify(opt.json));
  const vAfter = db.prepare('SELECT sync_version FROM users WHERE id = ?').get(user.user.id).sync_version;
  assert.ok(vAfter > vBefore, 'opt-out closing an open outreach row must bump sync_version');
  assert.equal(db.prepare('SELECT status FROM outreach WHERE id = ?').get(oRes.json.id).status, 'closed');
});

test('WF-B6: connection refresh returns 404 cleanly if deleted mid-flight & WhatsApp template reply validates templateName', async (t) => {
  const db = openDb(':memory:');
  const prevRefresh = process.env.TOKEN_REFRESH_URL;
  const prevVerify = process.env.BULKPUBLISH_VERIFY_URL;
  const prevKey = process.env.BULKPUBLISH_API_KEY;
  const prevOwner = process.env.BULKPUBLISH_OWNER_USER_ID;
  t.after(() => {
    if (prevRefresh === undefined) delete process.env.TOKEN_REFRESH_URL; else process.env.TOKEN_REFRESH_URL = prevRefresh;
    if (prevVerify === undefined) delete process.env.BULKPUBLISH_VERIFY_URL; else process.env.BULKPUBLISH_VERIFY_URL = prevVerify;
    if (prevKey === undefined) delete process.env.BULKPUBLISH_API_KEY; else process.env.BULKPUBLISH_API_KEY = prevKey;
    if (prevOwner === undefined) delete process.env.BULKPUBLISH_OWNER_USER_ID; else process.env.BULKPUBLISH_OWNER_USER_ID = prevOwner;
  });
  process.env.TOKEN_REFRESH_URL = 'https://provider.example.invalid/refresh';
  process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example.invalid/verify';
  process.env.BULKPUBLISH_API_KEY = 'bp_synthetic_key_999999';

  const tokenSecret = crypto.randomBytes(32).toString('hex');
  const encKey = loadKey(tokenSecret, 'workflow-architect-fixes-test-secret-32chars');
  let deleteCid = null;
  const { req, register } = await startApp(t, db, {
    encryptionKey: tokenSecret,
    whatsappInboxEnv: {
      OMNI_WHATSAPP_SERVICE_URL: 'https://wa-companion.example.invalid',
      OMNI_WHATSAPP_SERVICE_KEY: 's'.repeat(48),
      OMNI_WHATSAPP_WORKSPACE_ID: '1',
      OMNI_WHATSAPP_INSTALLATION_ID: 'inst-1',
    },
    fetchImpl: async (url) => {
      if (String(url).includes('/verify')) {
        return new Response(JSON.stringify({
          ok: true,
          connected: true,
          external_account_id: 'ext-race-1',
          expires_in: 3600,
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      // Simulate concurrent deletion of the connection while upstream refresh is in flight
      if (deleteCid) db.prepare('DELETE FROM social_connections WHERE id = ?').run(deleteCid);
      return new Response(JSON.stringify({
        ok: true,
        connected: true,
        access_token: 'fresh-access-token',
        expires_in: 3600,
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });

  const owner = await register('owner-b6@example.invalid', 'Owner');
  process.env.BULKPUBLISH_OWNER_USER_ID = String(owner.user.id);
  const ws = await req('POST', '/api/workspaces', { name: 'RefreshWS' }, owner.token);
  const wid = ws.json.workspace.id;
  const startConn = await req('POST', '/api/connections/start', {
    workspace_id: wid,
    platform: 'Instagram',
    handle: '@race',
    provider: 'bulkpublish',
  }, owner.token);
  assert.equal(startConn.status, 200, JSON.stringify(startConn.json));
  deleteCid = startConn.json.connection_id;
  const compConn = await req('POST', '/api/connections/complete', {
    connection_id: deleteCid,
    state: startConn.json.state,
  }, owner.token);
  assert.equal(compConn.status, 200, JSON.stringify(compConn.json));
  db.prepare('UPDATE social_connections SET refresh_token_enc = ? WHERE id = ?')
    .run(encryptToken('synthetic-refresh-token', encKey), deleteCid);

  const ref = await req('POST', `/api/connections/${deleteCid}/refresh`, {}, owner.token);
  assert.equal(ref.status, 404, `expected 404 on deleted connection, got ${ref.status}: ${ref.text}`);

  // WhatsApp template reply with empty templateName must fail 400 before hitting companion
  // Workspace 1 is the owner's default workspace bound in OMNI_WHATSAPP_WORKSPACE_ID='1'
  const waBad = await req('POST', '/api/workspaces/1/whatsapp/inbox/conv-1/reply', {
    mode: 'template',
    templateName: '   ',
    body: 'hello',
  }, owner.token);
  assert.equal(waBad.status, 400, JSON.stringify(waBad.json));
});

// =========================================================================
// SUBSYSTEM D: Frontend Module & SPA Workflow Contracts
// =========================================================================

test('WF-D1: sites-funnels version restore handles object snapshots and legacy array snapshots without SyntaxError', () => {
  const src = fs.readFileSync(path.join(REPO_ROOT, 'sites-funnels.js'), 'utf8');
  assert.match(src, /const snapPages = Array\.isArray\(ver\.snapshot\) \? ver\.snapshot : ver\.snapshot\?\.pages;/, 'version restore must extract pages from object or legacy array snapshot');
  assert.match(src, /snapshot:\s*\{\s*name:\s*proj\.name\s*\|\|\s*"",\s*domain:\s*proj\.domain\s*\|\|\s*"",\s*pages:\s*JSON\.parse\(JSON\.stringify\(proj\.pages\)\)\s*\}/, 'save version must persist object snapshot matching restore contract');
  assert.match(src, /recordBackupBaselineKey\s*\(\s*KEY,\s*json\s*\)/, 'sites-funnels save must update backup baseline');

  // Execute the exact snapshot/restore extraction logic in a VM for both object and legacy array formats
  const roundTrip = vm.runInNewContext(`(() => {
    const pages = [{ id: 'p1', name: 'Home', blocks: [{ type: 'hero', heading: 'Hi' }] }];
    const objVer = { snapshot: { name: 'Site A', domain: 'a.example.com', pages } };
    const arrVer = { snapshot: pages };
    const extract = (ver) => {
      const snapPages = Array.isArray(ver.snapshot) ? ver.snapshot : ver.snapshot?.pages;
      if (!Array.isArray(snapPages) || !snapPages.length) throw new Error('empty');
      return JSON.parse(JSON.stringify(snapPages));
    };
    return { obj: extract(objVer), arr: extract(arrVer) };
  })()`);
  assert.equal(roundTrip.obj.length, 1);
  assert.equal(roundTrip.arr.length, 1);
});

test('A client link loads only from a safe address, and an old answer never replaces a newer one', async () => {
  const { loadApp } = require('./app-sandbox');
  const reply = (body) => ({ ok: true, status: 200, json: async () => body });
  const asked = [];
  for (const be of ['http://evil.example', 'https://a:b@api.example', 'https://api.example?x=1', 'javascript:alert(1)']) {
    loadApp({ search: '?share=tok&be=' + encodeURIComponent(be), fetch: async (url) => { asked.push(String(url)); return reply({}); } });
  }
  assert.deepEqual(asked.filter((url) => url.includes('/api/share/')), []);

  const waiting = [];
  const app = loadApp({ search: '?share=tok&be=' + encodeURIComponent('https://api.example'),
    fetch: (url) => (String(url).includes('/api/share/') ? new Promise((resolve) => waiting.push(resolve)) : Promise.reject(new Error('offline'))) });
  const second = app.run('openShareView()');
  assert.equal(waiting.length, 2);
  waiting[1](reply({ post: { platform: 'Instagram', text: 'New <i>text</i>' } }));
  await second;
  waiting[0](reply({ post: { platform: 'Instagram', text: 'Old text' } }));
  await new Promise((resolve) => setImmediate(resolve));
  assert.match(app.el('share-body').innerHTML, /New &lt;i&gt;text&lt;\/i&gt;/);
  assert.doesNotMatch(app.el('share-body').innerHTML, /Old text/);
});

test('WF-D2: frontend modules enforce storage integrity, baseline sync, and SPA safety guards', () => {
  const appJs = fs.readFileSync(path.join(REPO_ROOT, 'app.js'), 'utf8');
  const waJs = fs.readFileSync(path.join(REPO_ROOT, 'whatsapp-inbox.js'), 'utf8');
  const cmJs = fs.readFileSync(path.join(REPO_ROOT, 'composer-media.js'), 'utf8');
  const crmJs = fs.readFileSync(path.join(REPO_ROOT, 'contacts-crm.js'), 'utf8');
  const cmpJs = fs.readFileSync(path.join(REPO_ROOT, 'campaigns-ai.js'), 'utf8');
  const compJs = fs.readFileSync(path.join(REPO_ROOT, 'competitors.js'), 'utf8');

  // app.js workflow guards
  assert.match(appJs, /window\.recordBackupBaselineKey\s*=\s*recordBackupBaselineKey/);
  assert.doesNotMatch(appJs, /toast\("A new version is available\. Refresh the page",\s*\(\)\s*=>\s*location\.reload\(\)\)/);
  assert.match(appJs, /const currentUrl=\(backend\.url\|\|""\)\.trim\(\)\.replace\(\/\\\/\$\/,""\);[\s\S]*?res\.status===401&&requestToken&&requestToken===backend\.token&&url===currentUrl/);
  assert.match(appJs, /let shareCtx=null,shareLoadSeq=0;/);
  // Deleting the backend account signs out through backendLogout(), which leaves personal records on this device.
  assert.match(appJs, /e\.target\.id==="delete-account-btn"[\s\S]*?backendLogout\(\);toast\("Account deleted"\)/);
  assert.match(appJs, /beStatus\("Logged out of the backend\. Local data is unchanged"\)/);

  // Replies refresh the scoped live thread, not the destructive thread-open
  // path. Browser outcome coverage also checks notes, older history and typing.
  const replyAt = waJs.indexOf('async function submitReply');
  const replyHandler = waJs.slice(replyAt, waJs.indexOf('replyForm.addEventListener', replyAt));
  assert.match(replyHandler, /if \(liveCurrent\(liveInbox\)\) \{\s*if \(liveInbox\.busy\) liveInbox\.refreshAfterReply = true;\s*else void updateLiveInbox\(liveInbox\);/);
  assert.doesNotMatch(replyHandler, /showThread\(/);
  assert.match(waJs, /window\.recordBackupBaselineKey\?\.\(LOCAL_KEY,\s*raw\)/);
  assert.match(waJs, /OmniContacts\.saveManualSource/);

  // composer-media.js OPFS orphan cleanup + upload requireSaved + Library compose guards
  assert.match(cmJs, /deleteOpfsBlob/);
  assert.match(cmJs, /requireSaved:\s*true/);
  assert.match(cmJs, /recordBackupBaselineKey\s*\(\s*LIB_KEY,\s*raw\s*\)/);

  // contacts-crm.js 2,000 cap + deduped timeline + baseline sync
  assert.match(crmJs, /MAX_CONTACTS\s*=\s*2000/);
  assert.match(crmJs, /recordBackupBaselineKey\s*\(\s*KEY,\s*raw\s*\)/);

  // campaigns-ai.js read-only overview refresh + baseline sync
  assert.doesNotMatch(cmpJs, /refreshOverviewGrowth[\s\S]{0,400}OmniSites\.load\(\)/);
  assert.match(cmpJs, /recordBackupBaselineKey\s*\(\s*AI_KEY/);
  assert.match(cmpJs, /recordBackupBaselineKey\s*\(\s*CAMP_KEY/);

  // competitors.js baseline sync
  assert.match(compJs, /recordBackupBaselineKey\?\.\(KEY,\s*raw\)/);
  assert.match(compJs, /recordBackupBaselineKey\?\.\(META_KEY,\s*raw\)/);
});

// =========================================================================
// SUBSYSTEM E: W-47 Direct Zero-Audit Publishing & 75/75 Registry Integrity
// =========================================================================

test('WF-E1: W-47 DNS SSRF block, onBeforeSend point-of-no-return, duePosts opts.tokenKey recovery, 10-platform aliases & multi-workspace ambiguity', async (t) => {
  // 1. Private/special IP classifier covers IPv4, CGNAT, metadata, IPv6 ULA/loopback & IPv4-mapped IPv6
  for (const priv of ['127.0.0.1', '10.0.0.5', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '::1', 'fc00::1', 'fe80::1', '::ffff:127.0.0.1', '64:ff9b::169.254.169.254']) {
    assert.equal(isPrivateOrSpecialIp(priv), true, `${priv} must be blocked as private/special`);
  }
  assert.equal(isPrivateOrSpecialIp('93.184.216.34'), false);
  assert.equal(isPrivateOrSpecialIp('2606:2800:220:1:248:1893:25c8:1946'), false);

  // 2. Direct publisher blocks DNS-rebound private IP BEFORE onBeforeSend or fetchImpl
  let fetchCalled = false;
  let beforeSendCalled = false;
  const ssrfRes = await publishDirectPost({
    platform: 'mastodon',
    post: { text: 'Hello public world' },
    config: { instanceUrl: 'https://rebind.example.com', accessToken: 'tok-secret-1234' },
    lookupImpl: async () => [{ address: '169.254.169.254', family: 4 }],
    onBeforeSend: () => { beforeSendCalled = true; },
    fetchImpl: async () => { fetchCalled = true; throw new Error('must not run'); },
  });
  assert.equal(ssrfRes.ok, false);
  assert.equal(ssrfRes.code, 'ssrf_blocked');
  assert.equal(beforeSendCalled, false, 'onBeforeSend must NOT arm delivery hold when SSRF guard blocks');
  assert.equal(fetchCalled, false, 'fetchImpl must NEVER be called when DNS resolves to private IP');

  // 3. End-to-end API + scheduler: 10-platform aliases, copy_paste recovery with opts.tokenKey, pre-send hold hygiene & multi-workspace ambiguity
  const db = openDb(':memory:');
  t.after(() => db.close());
  const keyHex = crypto.randomBytes(32).toString('hex');
  const key = loadKey(keyHex);
  const { req } = await startApp(t, db, { encryptionKey: keyHex });

  const reg = await req('POST', '/api/auth/register', {
    email: 'directqa@example.invalid',
    password: 'synthetic-password-123',
  });
  assert.equal(reg.status, 201);
  const { token, user } = reg.json;

  // All 10 platform aliases canonicalize cleanly (e.g. wordpress -> WordPress, dev.to -> Dev.to, slack -> Slack)
  const wpConn = await req('POST', '/api/connections/direct', {
    platform: 'wordpress',
    handle: '@myblog',
    config: { siteUrl: 'https://blog.example.com', username: 'editor', applicationPassword: 'wp-app-password-1234' },
  }, token);
  assert.equal(wpConn.status, 201, JSON.stringify(wpConn.json));
  assert.equal(wpConn.json.connection.platform, 'WordPress');

  const devConn = await req('POST', '/api/connections/direct', {
    platform: 'dev.to',
    handle: '@devauthor',
    config: { apiKey: 'devto-api-key-123456' },
  }, token);
  assert.equal(devConn.status, 201, JSON.stringify(devConn.json));
  assert.equal(devConn.json.connection.platform, 'Dev.to');

  // Personal post created before Bluesky direct connection lands in copy_paste; once connected, duePosts(..., opts) recovers it!
  const today = karachiToday(new Date());
  const postIns = db.prepare(
    `INSERT INTO posts(user_id,platform,account,text,date,time,status,timezone)
     VALUES(?,?,?,?,?,'00:01','ready','Asia/Karachi')`
  ).run(user.id, 'Bluesky', '@asad.bsky.social', 'Direct recovery test post', today);
  const postId = Number(postIns.lastInsertRowid);

  // First tick: no Bluesky connection -> copy_paste
  const firstRun = await runOnce(db, {}, new Date(), { tokenKey: key });
  assert.equal(firstRun.find((r) => r.postId === postId)?.state, 'copy_paste');

  // Connect Bluesky direct channel via API
  const bskyConn = await req('POST', '/api/connections/direct', {
    platform: 'bluesky',
    handle: '@asad.bsky.social',
    config: { identifier: 'asad.bsky.social', appPassword: 'bsky-app-password-9999' },
  }, token);
  assert.equal(bskyConn.status, 201, JSON.stringify(bskyConn.json));

  // Second tick passing ONLY opts.tokenKey (empty env): duePosts MUST pass opts to publishGuard and publish!
  const mockBskyFetch = async (url) => {
    if (String(url).includes('createSession')) {
      return { ok: true, status: 200, text: async () => JSON.stringify({ did: 'did:plc:abc123', accessJwt: 'jwt-123', handle: 'asad.bsky.social' }) };
    }
    return { ok: true, status: 200, text: async () => JSON.stringify({ uri: 'at://did:plc:abc123/app.bsky.feed.post/3k123', cid: 'bafy123' }) };
  };
  const secondRun = await runOnce(db, {}, new Date(), { tokenKey: key, fetchImpl: mockBskyFetch });
  assert.equal(secondRun.find((r) => r.postId === postId)?.state, 'published', JSON.stringify(secondRun));

  // Pre-send validation failure (>300 graphemes on Bluesky) must NOT leave delivery-verification-required: in publish_queue
  const longIns = db.prepare(
    `INSERT INTO posts(user_id,platform,account,text,date,time,status,timezone)
     VALUES(?,?,?,?,?,'00:01','ready','Asia/Karachi')`
  ).run(user.id, 'Bluesky', '@asad.bsky.social', 'x'.repeat(350), today);
  const longId = Number(longIns.lastInsertRowid);
  const longRun = await runOnce(db, {}, new Date(), { tokenKey: key, fetchImpl: mockBskyFetch });
  const longRes = longRun.find((r) => r.postId === longId);
  assert.equal(longRes?.state, 'failed');
  assert.equal(String(longRes?.detail || '').startsWith(VERIFY_DELIVERY_PREFIX), false, 'Pre-send validation must not arm delivery-verification hold');

  // Personal multi-workspace direct ambiguity fails closed instead of guessing
  const ws2 = await req('POST', '/api/workspaces', { name: 'Second WS' }, token);
  assert.equal(ws2.status, 201);
  const bskyConn2 = await req('POST', '/api/connections/direct', {
    workspace_id: ws2.json.workspace.id,
    platform: 'bluesky',
    handle: '@asad.bsky.social',
    config: { identifier: 'asad.bsky.social', appPassword: 'bsky-app-password-8888' },
  }, token);
  assert.equal(bskyConn2.status, 201);
  const ambigIns = db.prepare(
    `INSERT INTO posts(user_id,platform,account,text,date,time,status,timezone)
     VALUES(?,?,?,?,?,'00:01','ready','Asia/Karachi')`
  ).run(user.id, 'Bluesky', '@asad.bsky.social', 'Ambiguous personal direct post', today);
  const ambigRun = await runOnce(db, {}, new Date(), { tokenKey: key, fetchImpl: mockBskyFetch });
  const ambigRes = ambigRun.find((r) => r.postId === Number(ambigIns.lastInsertRowid));
  assert.equal(ambigRes?.state, 'copy_paste');
  assert.match(String(ambigRes?.detail || ''), /multiple active connections across workspaces/i);

  // Verify env.TOKEN_ENCRYPTION_KEY works directly with runOnce (not only env.TOKEN_SECRET)
  const { publishGuard } = require('../src/scheduler');
  const envGuard = publishGuard(db, { user_id: user.id, workspace_id: wpConn.json.connection.workspace_id, platform: 'WordPress', account: '@myblog' }, { TOKEN_ENCRYPTION_KEY: keyHex });
  assert.equal(envGuard.ok, true, 'publishGuard must resolve env.TOKEN_ENCRYPTION_KEY');

  // Verify POST /api/analytics/refresh uses BEGIN IMMEDIATE
  const appSrc = fs.readFileSync(path.join(REPO_ROOT, 'backend', 'src', 'app.js'), 'utf8');
  assert.match(appSrc, /app\.post\('\/api\/analytics\/refresh'[\s\S]{0,4000}db\.exec\('BEGIN IMMEDIATE'\)/);
});

test('WF-E2: Workflow Registry reaches 75/75 Approved (0 Missing), all specs exist on disk, and schema version matches MIGRATIONS.length', () => {
  const { MIGRATIONS } = require('../src/db');
  const regPath = path.join(REPO_ROOT, 'docs', 'workflows', 'REGISTRY.md');
  const reg = fs.readFileSync(regPath, 'utf8');

  assert.ok(reg.includes(`PRAGMA user_version = ${MIGRATIONS.length}`), `REGISTRY.md must document PRAGMA user_version = ${MIGRATIONS.length}`);
  const workflowRows = [...reg.matchAll(/^\|\s*(W-\d+)\s*\|\s*([^|]+)\|\s*`?(WORKFLOW-[^|`\s]+\.md|—)`?\s*\|\s*([^|]+)\|/gm)];
  assert.equal(workflowRows.length, 75, 'REGISTRY.md View 1 must contain all 75 workflows');

  const missingRows = workflowRows.filter((m) => /Missing/i.test(m[4]) || m[3] === '—');
  assert.deepEqual(missingRows.map((m) => m[1]), [], 'Zero Missing workflows should remain in REGISTRY.md');

  for (const [, id, , specFile] of workflowRows) {
    const full = path.join(REPO_ROOT, 'docs', 'workflows', specFile);
    assert.ok(fs.existsSync(full), `Spec file missing on disk for ${id}: ${specFile}`);
  }
});

// =========================================================================
// SUBSYSTEM F: RC-6 Operator Hold Resolution & RC-10 Reply Idempotency
// =========================================================================

test('WF-RC6: POST /api/queue/:postId/resolve-hold resolves confirmed_published & confirmed_not_published holds with strict RBAC and in-flight guard', async (t) => {
  const { VERIFY_DELIVERY_PREFIX } = require('../src/scheduler');
  const db = openDb(':memory:');
  const { req, register } = await startApp(t, db);
  const owner = await register('rc6-owner@example.invalid', 'Owner');
  const editor = await register('rc6-editor@example.invalid', 'Editor');
  const outsider = await register('rc6-outsider@example.invalid', 'Outsider');

  // 1) Personal post with delivery-verification-required failed hold -> confirmed_published
  const pRes = await req('POST', '/api/posts', {
    platform: 'Instagram',
    account: '@rc6personal',
    text: 'Personal post awaiting verification',
    status: 'ready',
    date: '2026-12-10',
    time: '09:00',
  }, owner.token);
  assert.equal(pRes.status, 201, JSON.stringify(pRes.json));
  const personalPostId = pRes.json.id;
  db.prepare(
    `INSERT INTO publish_queue (user_id, post_id, due_at, state, detail, processed_at)
     VALUES (?, ?, '2026-12-10 09:00', 'failed', ?, strftime('%Y-%m-%d %H:%M:%f','now'))`
  ).run(owner.user.id, personalPostId, VERIFY_DELIVERY_PREFIX + ' Timeout after publish handoff');
  const { deliveryRevisionDigest } = require('../src/publish-delivery-receipts');
  const syntheticPost = db.prepare('SELECT * FROM posts WHERE id = ?').get(personalPostId);
  const syntheticHold = db.prepare('SELECT id FROM publish_queue WHERE post_id = ?').get(personalPostId);
  db.prepare('INSERT INTO publish_delivery_receipts (queue_id, revision_sha256) VALUES (?, ?)').run(syntheticHold.id, deliveryRevisionDigest(syntheticPost));

  const qBefore = await req('GET', `/api/queue?post_id=${personalPostId}`, undefined, owner.token);
  assert.equal(qBefore.status, 200);
  assert.equal(qBefore.json.queue[0].verification_required, true);
  assert.equal(qBefore.json.queue[0].can_resolve_hold, true);
  assert.equal(qBefore.json.queue[0].can_retry, false);

  // Outsider gets 404; bad inputs get 400
  assert.equal((await req('POST', `/api/queue/${personalPostId}/resolve-hold`, { resolution: 'confirmed_published' }, outsider.token)).status, 404);
  assert.equal((await req('POST', `/api/queue/${personalPostId}/resolve-hold`, { resolution: 'bogus' }, owner.token)).status, 400);
  assert.equal((await req('POST', `/api/queue/${personalPostId}/resolve-hold`, {
    resolution: 'confirmed_not_published',
    provider_post_url: 'https://instagram.com/p/abc',
  }, owner.token)).status, 400);
  assert.equal((await req('POST', `/api/queue/${personalPostId}/resolve-hold`, {
    resolution: 'confirmed_published',
    provider_post_url: 'http://insecure.example/post/1',
  }, owner.token)).status, 400);

  const syncBefore = db.prepare('SELECT sync_version FROM users WHERE id = ?').get(owner.user.id).sync_version;
  const pubRes = await req('POST', `/api/queue/${personalPostId}/resolve-hold`, {
    resolution: 'confirmed_published',
    provider_post_url: 'https://instagram.com/p/confirmed123',
    note: 'Verified live on Instagram profile',
  }, owner.token);
  assert.equal(pubRes.status, 200, JSON.stringify(pubRes.json));
  assert.equal(pubRes.json.ok, true);
  assert.equal(pubRes.json.resolution, 'confirmed_published');
  assert.equal(pubRes.json.post_status, 'posted');
  assert.equal(pubRes.json.resolved_holds, 1);

  const personalPostAfter = db.prepare('SELECT status FROM posts WHERE id = ?').get(personalPostId);
  assert.equal(personalPostAfter.status, 'posted');
  const personalQueueAfter = db.prepare('SELECT state, detail FROM publish_queue WHERE post_id = ?').get(personalPostId);
  assert.equal(personalQueueAfter.state, 'published');
  assert.match(personalQueueAfter.detail, /Operator confirmed published/);
  assert.match(personalQueueAfter.detail, /https:\/\/instagram\.com\/p\/confirmed123/);
  const syncAfter = db.prepare('SELECT sync_version FROM users WHERE id = ?').get(owner.user.id).sync_version;
  assert.ok(syncAfter > syncBefore, 'confirmed_published must bump personal sync_version');

  // Calling resolve-hold a second time returns 409 NO_DELIVERY_HOLD
  const repeatRes = await req('POST', `/api/queue/${personalPostId}/resolve-hold`, { resolution: 'confirmed_published' }, owner.token);
  assert.equal(repeatRes.status, 409);
  assert.equal(repeatRes.json.code, 'NO_DELIVERY_HOLD');

  // 2) Workspace post: editor gets 403; live in-flight queued hold gets 409 DELIVERY_IN_PROGRESS;
  //    settled hold resolved as confirmed_not_published unlocks POST /api/queue/:postId/retry + writes audit_log
  const ws = await req('POST', '/api/workspaces', { name: 'RC6 Team' }, owner.token);
  const wid = ws.json.workspace.id;
  const inv = await req('POST', `/api/workspaces/${wid}/invite`, { email: editor.user.email, role: 'editor' }, owner.token);
  await req('POST', `/api/workspaces/${wid}/accept`, { token: inv.json.invite_token }, editor.token);

  const tRes = await req('POST', '/api/posts', {
    workspace_id: wid,
    platform: 'Instagram',
    account: '@rc6team',
    text: 'Team post awaiting verification',
    status: 'ready',
    date: '2026-12-10',
    time: '10:00',
  }, owner.token);
  assert.equal(tRes.status, 201, JSON.stringify(tRes.json));
  const teamPostId = tRes.json.id;

  // Insert a fresh (<15m) queued hold -> must block with 409 DELIVERY_IN_PROGRESS
  const liveIns = db.prepare(
    `INSERT INTO publish_queue (user_id, post_id, due_at, state, detail, created_at)
     VALUES (?, ?, '2026-12-10 10:00', 'queued', ?, datetime('now'))`
  ).run(owner.user.id, teamPostId, VERIFY_DELIVERY_PREFIX + ' In-flight handoff');
  const liveHoldId = Number(liveIns.lastInsertRowid);

  assert.equal((await req('POST', `/api/queue/${teamPostId}/resolve-hold`, { resolution: 'confirmed_not_published' }, editor.token)).status, 403);
  const inFlightRes = await req('POST', `/api/queue/${teamPostId}/resolve-hold`, { resolution: 'confirmed_not_published' }, owner.token);
  assert.equal(inFlightRes.status, 409, JSON.stringify(inFlightRes.json));
  assert.equal(inFlightRes.json.code, 'DELIVERY_IN_PROGRESS');

  // Transition the row to failed (worker exited with ambiguous timeout)
  db.prepare("UPDATE publish_queue SET state = 'failed', processed_at = strftime('%Y-%m-%d %H:%M:%f','now') WHERE id = ?").run(liveHoldId);

  // Retry is still blocked with 409 before hold resolution
  assert.equal((await req('POST', `/api/queue/${teamPostId}/retry`, {}, owner.token)).status, 409);

  // Owner resolves hold as confirmed_not_published
  const notPubRes = await req('POST', `/api/queue/${teamPostId}/resolve-hold`, {
    resolution: 'confirmed_not_published',
    note: 'Checked Instagram feed — nothing posted',
  }, owner.token);
  assert.equal(notPubRes.status, 200, JSON.stringify(notPubRes.json));
  assert.equal(notPubRes.json.post_status, 'ready');
  assert.equal(notPubRes.json.can_retry, true);

  const auditRow = db.prepare("SELECT action, target, detail FROM audit_log WHERE workspace_id = ? AND action = 'queue.hold_resolved_not_published'").get(wid);
  assert.ok(auditRow, 'workspace hold resolution must record audit_log entry');
  assert.equal(auditRow.target, `post ${teamPostId}`);

  // Retry is now cleanly unblocked and clears the failed row
  const retryAfter = await req('POST', `/api/queue/${teamPostId}/retry`, {}, owner.token);
  assert.equal(retryAfter.status, 200, JSON.stringify(retryAfter.json));
  assert.equal(retryAfter.json.cleared, 1);
});

test('WF-RC10: WhatsApp reply route validates & forwards Idempotency-Key, maps 409 conflict, and skips duplicate audit on replay', async (t) => {
  const db = openDb(':memory:');
  const forwardedHeaders = [];
  let modeBehavior = 'first';
  const mockFetch = async (url, init = {}) => {
    forwardedHeaders.push({ url: String(url), idem: init.headers?.['Idempotency-Key'] || null });
    if (modeBehavior === 'conflict') {
      return new Response(JSON.stringify({ error: 'Idempotency key was already used for a different reply.' }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const replay = modeBehavior === 'replay';
    return new Response(JSON.stringify({
      ok: true,
      id: 'wamid.idem.0001',
      conversationId: '11111111-1111-4111-8111-111111111111',
      direction: 'outbound',
      kind: 'text',
      mode: 'text',
      body: 'Order confirmed!',
      status: 'accepted',
      timestamp: '2026-12-17T10:00:00.000Z',
      dryRun: false,
      engine: 'cloud-api',
      ...(replay ? { idempotentReplay: true } : {}),
    }), {
      status: replay ? 200 : 201,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const { req, register } = await startApp(t, db, {
    whatsappInboxEnv: {
      OMNI_WHATSAPP_WORKSPACE_ID: '2',
      OMNI_WHATSAPP_INSTALLATION_ID: 'inst-rc10-test',
      OMNI_WHATSAPP_SERVICE_KEY: 'K'.repeat(48),
      OMNI_WHATSAPP_SERVICE_URL: 'https://companion.example.invalid/',
    },
    whatsappInboxFetch: mockFetch,
  });
  const owner = await register('rc10-owner@example.invalid', 'Owner');
  const ws = await req('POST', '/api/workspaces', { name: 'RC10 WS' }, owner.token);
  assert.equal(ws.json.workspace.id, 2);

  const convId = '11111111-1111-4111-8111-111111111111';
  const endpoint = `/api/workspaces/2/whatsapp/inbox/${convId}/reply`;

  // Malformed key & mismatched header/body rejected with 400 before hitting Companion
  const badKey = await req('POST', endpoint, { body: 'Hi', requestId: 'bad!' }, owner.token);
  assert.equal(badKey.status, 400);
  const mismatch = await req('POST', endpoint, { body: 'Hi', requestId: 'reply-key-11111111' }, owner.token, {
    'Idempotency-Key': 'reply-key-22222222',
  });
  assert.equal(mismatch.status, 400);
  assert.equal(forwardedHeaders.length, 0);

  // First send forwards Idempotency-Key -> 201 and 1 audit entry
  modeBehavior = 'first';
  const first = await req('POST', endpoint, { body: 'Order confirmed!' }, owner.token, {
    'Idempotency-Key': 'reply-key-11111111',
  });
  assert.equal(first.status, 201, JSON.stringify(first.json));
  assert.equal(first.json.id, 'wamid.idem.0001');
  assert.equal(forwardedHeaders[0].idem, 'reply-key-11111111');
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM audit_log WHERE workspace_id = 2 AND action = 'whatsapp.replied'").get().n, 1);

  // Idempotent replay from Companion -> 200 with idempotentReplay:true and NO duplicate audit row
  modeBehavior = 'replay';
  const replay = await req('POST', endpoint, { body: 'Order confirmed!', requestId: 'reply-key-11111111' }, owner.token);
  assert.equal(replay.status, 200, JSON.stringify(replay.json));
  assert.equal(replay.json.idempotentReplay, true);
  assert.equal(replay.json.id, 'wamid.idem.0001');
  assert.equal(forwardedHeaders[1].idem, 'reply-key-11111111');
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM audit_log WHERE workspace_id = 2 AND action = 'whatsapp.replied'").get().n, 1);

  // Conflicting payload with same key -> Companion 409 surfaces cleanly as 409 whatsapp_reply_conflict
  modeBehavior = 'conflict';
  const conflict = await req('POST', endpoint, { body: 'Different text' }, owner.token, {
    'Idempotency-Key': 'reply-key-11111111',
  });
  assert.equal(conflict.status, 409, JSON.stringify(conflict.json));
  assert.equal(conflict.json.code, 'whatsapp_reply_conflict');
});
