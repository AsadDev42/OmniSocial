// Connect (aik baar OAuth, encrypted token, disconnect, refresh) + Team roles tests
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { decryptToken, loadKey } = require('../src/crypto-box');

let server, base, db, ownerToken, editorToken, workspaceId;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
let refreshCalls = 0;

before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, {
    jwtSecret: 'test-secret',
    encryptionKey: ENC_KEY,
    allowDirectToken: true, // Cycle 4 (89): direct token sirf jaan boojh kar opt-in par
    fetchImpl: async (url) => {
      if (String(url).includes('/verify')) {
        return { ok: true, status: 200, json: async () => ({ ok: true, handle: '@pixel_2tech' }) };
      }
      refreshCalls++;
      return { ok: true, status: 200, json: async () => ({ access_token: 'naya-access-token', refresh_token: 'naya-refresh-token', expires_in: 3600 }) };
    },
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  process.env.BULKPUBLISH_REFRESH_URL = 'https://provider.example/refresh';
  process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example/verify';
});
after(() => { server.close(); delete process.env.BULKPUBLISH_REFRESH_URL; delete process.env.BULKPUBLISH_VERIFY_URL; });

const call = async (method, path, body, token) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
};

test('register par personal workspace khud banta hai, owner role ke saath', async () => {
  const reg = await call('POST', '/api/auth/register', { email: 'owner@test.pk', password: 'password123', name: 'Owner' });
  assert.strictEqual(reg.status, 201);
  ownerToken = reg.json.token;
  const ws = await call('GET', '/api/workspaces', undefined, ownerToken);
  assert.strictEqual(ws.json.workspaces.length, 1);
  assert.strictEqual(ws.json.workspaces[0].role, 'owner');
  workspaceId = ws.json.workspaces[0].id;
});

test('invite by email, token se join, editor role', async () => {
  const reg = await call('POST', '/api/auth/register', { email: 'editor@test.pk', password: 'password123', name: 'Editor' });
  editorToken = reg.json.token;
  const inv = await call('POST', `/api/workspaces/${workspaceId}/invite`, { email: 'editor@test.pk', role: 'editor' }, ownerToken);
  assert.strictEqual(inv.status, 201);
  assert.ok(inv.json.invite_token);
  // Ghalat token nahi chalega
  const bad = await call('POST', `/api/workspaces/${workspaceId}/accept`, { token: 'ghalat' }, editorToken);
  assert.strictEqual(bad.status, 400);
  const ok = await call('POST', `/api/workspaces/${workspaceId}/accept`, { token: inv.json.invite_token }, editorToken);
  assert.strictEqual(ok.json.role, 'editor');
  const members = await call('GET', `/api/workspaces/${workspaceId}/members`, undefined, ownerToken);
  assert.strictEqual(members.json.members.length, 2);
  // Dobara invite nahi
  assert.strictEqual((await call('POST', `/api/workspaces/${workspaceId}/invite`, { email: 'editor@test.pk', role: 'viewer' }, ownerToken)).status, 409);
});

test('approval flow: editor draft/review, ready sirf admin/owner', async () => {
  const draft = await call('POST', '/api/posts', { platform: 'Instagram', text: 'Editor ki post', status: 'review', date: '2026-12-20', time: '19:30', workspace_id: workspaceId }, editorToken);
  assert.strictEqual(draft.status, 201);
  const readyTry = await call('POST', '/api/posts', { platform: 'Instagram', text: 'Seedha ready', status: 'ready', date: '2026-12-20', workspace_id: workspaceId }, editorToken);
  assert.strictEqual(readyTry.status, 403);
  const approveTry = await call('PUT', `/api/posts/${draft.json.id}`, { status: 'ready' }, editorToken);
  assert.strictEqual(approveTry.status, 403);
  const approved = await call('PUT', `/api/posts/${draft.json.id}`, { status: 'ready' }, ownerToken);
  assert.strictEqual(approved.json.status, 'ready');
  assert.ok(approved.json.approved_by);
  // Editor team ki posts dekh sakta hai
  const list = await call('GET', '/api/posts', undefined, editorToken);
  assert.ok(list.json.posts.some((p) => p.id === draft.json.id));
});

test('connect aik baar: token encrypted save, jawab mein kabhi nahi ata', async () => {
  const start = await call('POST', '/api/connections/start', { platform: 'Instagram', handle: '@pixel_2tech', workspace_id: workspaceId }, ownerToken);
  assert.strictEqual(start.status, 200);
  assert.ok(start.json.state);
  assert.ok(start.json.connect_url.includes('bulkpublish'));
  // Editor connect nahi kar sakta
  assert.strictEqual((await call('POST', '/api/connections/start', { platform: 'TikTok', handle: '@x', workspace_id: workspaceId }, editorToken)).status, 403);
  const done = await call('POST', '/api/connections/complete', {
    connection_id: start.json.connection_id, state: start.json.state,
    external_account_id: 'ig-123', access_token: 'asal-access-token', refresh_token: 'asal-refresh-token', expires_in: 3600,
  }, ownerToken);
  assert.strictEqual(done.json.connection.status, 'connected');
  assert.strictEqual(JSON.stringify(done.json).includes('asal-access-token'), false);
  const row = db.prepare('SELECT * FROM social_connections WHERE id = ?').get(start.json.connection_id);
  assert.ok(row.access_token_enc.startsWith('v1.'));
  assert.strictEqual(row.access_token_enc.includes('asal'), false);
  assert.strictEqual(decryptToken(row.access_token_enc, loadKey(ENC_KEY)), 'asal-access-token');
  const list = await call('GET', `/api/connections?workspace_id=${workspaceId}`, undefined, ownerToken);
  assert.strictEqual(list.json.connections[0].status, 'connected');
  assert.strictEqual(JSON.stringify(list.json).includes('token_enc'), false);
});

test('refresh hook: provider se naya token, status connected rehta hai', async () => {
  const list = await call('GET', `/api/connections?workspace_id=${workspaceId}`, undefined, ownerToken);
  const id = list.json.connections[0].id;
  const r = await call('POST', `/api/connections/${id}/refresh`, {}, ownerToken);
  assert.strictEqual(r.json.ok, true);
  assert.strictEqual(refreshCalls, 1);
  const row = db.prepare('SELECT * FROM social_connections WHERE id = ?').get(id);
  assert.strictEqual(decryptToken(row.access_token_enc, loadKey(ENC_KEY)), 'naya-access-token');
  assert.ok(row.last_refreshed_at);
});

test('disconnect marzi se: token foran delete, dobara connect wahi se', async () => {
  const list = await call('GET', `/api/connections?workspace_id=${workspaceId}`, undefined, ownerToken);
  const id = list.json.connections[0].id;
  const off = await call('DELETE', `/api/connections/${id}`, undefined, ownerToken);
  assert.strictEqual(off.json.connection.status, 'disconnected');
  const row = db.prepare('SELECT * FROM social_connections WHERE id = ?').get(id);
  assert.strictEqual(row.access_token_enc, null);
  assert.strictEqual(row.refresh_token_enc, null);
  // Provider reference mode: token BulkPublish ke paas, hum sirf reference rakhte hain
  const start = await call('POST', '/api/connections/start', { platform: 'Instagram', handle: '@pixel_2tech', workspace_id: workspaceId }, ownerToken);
  const done = await call('POST', '/api/connections/complete', {
    connection_id: start.json.connection_id, state: start.json.state, external_account_id: 'ig-123',
  }, ownerToken);
  assert.strictEqual(done.json.connection.status, 'connected');
  assert.strictEqual(done.json.connection.has_token, false);
});

test('expire token baghair refresh ke reconnect_needed, sirf wohi account', async () => {
  const start = await call('POST', '/api/connections/start', { platform: 'TikTok', handle: '@asad', workspace_id: workspaceId }, ownerToken);
  await call('POST', '/api/connections/complete', {
    connection_id: start.json.connection_id, state: start.json.state,
    access_token: 'purana-token', token_expires_at: '2020-01-01 00:00:00',
  }, ownerToken);
  const list = await call('GET', `/api/connections?workspace_id=${workspaceId}`, undefined, ownerToken);
  const tiktok = list.json.connections.find((c) => c.platform === 'TikTok');
  const insta = list.json.connections.find((c) => c.platform === 'Instagram');
  assert.strictEqual(tiktok.status, 'pending'); // Cycle 15 (402): guzri expiry par connected lagta hi nahi
  assert.strictEqual(insta.status, 'connected');
});

test('role badalna, member hatana, akhri owner mehfooz', async () => {
  const members = await call('GET', `/api/workspaces/${workspaceId}/members`, undefined, ownerToken);
  const editor = members.json.members.find((m) => m.email === 'editor@test.pk');
  const owner = members.json.members.find((m) => m.role === 'owner');
  assert.strictEqual((await call('PUT', `/api/workspaces/${workspaceId}/members/${owner.id}`, { role: 'admin' }, ownerToken)).status, 400);
  const promoted = await call('PUT', `/api/workspaces/${workspaceId}/members/${editor.id}`, { role: 'admin' }, ownerToken);
  assert.strictEqual(promoted.json.member.role, 'admin');
  // Admin doosra admin invite nahi kar sakta
  assert.strictEqual((await call('POST', `/api/workspaces/${workspaceId}/invite`, { email: 'x@test.pk', role: 'admin' }, editorToken)).status, 403);
  const removed = await call('DELETE', `/api/workspaces/${workspaceId}/members/${editor.id}`, undefined, ownerToken);
  assert.strictEqual(removed.json.ok, true);
});

test('audit log: connect, disconnect, invite sab likha hai', async () => {
  const r = await call('GET', `/api/workspaces/${workspaceId}/audit`, undefined, ownerToken);
  const actions = r.json.audit.map((a) => a.action);
  for (const expected of ['connection.connected', 'connection.disconnected', 'connection.refreshed', 'team.invited', 'team.joined', 'post.approved']) {
    assert.ok(actions.includes(expected), `audit mein ${expected} hona chahiye`);
  }
  assert.ok(r.json.audit.every((a) => a.actor_email));
});


test('Cycle2: editor workspace se nikaal kar approval bypass nahi kar sakta (issue 68)', async () => {
  const owner = await call('POST', '/api/auth/register', { email: 'c2owner@test.pk', password: 'password123' });
  const editor = await call('POST', '/api/auth/register', { email: 'c2editor@test.pk', password: 'password123' });
  const ws = await call('GET', '/api/workspaces', undefined, owner.json.token);
  const wsId = ws.json.workspaces[0].id;
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'c2editor@test.pk', role: 'editor' }, owner.json.token);
  await call('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, editor.json.token);
  const draft = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'Review wali', status: 'review', date: '2026-12-20', workspace_id: wsId },
    editor.json.token);
  assert.strictEqual(draft.status, 201);
  // workspace_id 0 ya null karke nikaalna + ready karna: dono rukay
  assert.strictEqual((await call('PUT', `/api/posts/${draft.json.id}`,
    { workspace_id: 0, status: 'ready' }, editor.json.token)).status, 403);
  assert.strictEqual((await call('PUT', `/api/posts/${draft.json.id}`,
    { workspace_id: null, status: 'ready' }, editor.json.token)).status, 403);
  // Owner nikaal sakta hai, workspace_id asal mein null ho jata hai (FK error nahi)
  const removed = await call('PUT', `/api/posts/${draft.json.id}`,
    { workspace_id: null }, owner.json.token);
  assert.strictEqual(removed.status, 200, JSON.stringify(removed.json));
  assert.strictEqual(removed.json.workspace_id, null);
});

test('workspace review decisions transition once and keep change feedback with the draft', async () => {
  const review = { platform: 'Instagram', account: '@qa_review', text: 'Test review only', status: 'review',
    date: '2099-06-01', time: '12:00', workspace_id: workspaceId };
  const draft = await call('POST', '/api/posts', review, ownerToken);
  assert.strictEqual(draft.status, 201);
  const version = async post => (await call('GET', '/api/posts?status=review', undefined, ownerToken))
    .json.posts.find(row => row.id === post.json.id).review_decision_version;
  const go = async (post, body) => call('POST', `/api/posts/${post.json.id}/review-decision`,
    { review_decision_version: await version(post), ...body }, ownerToken);
  const decisionPath = `/api/posts/${draft.json.id}/review-decision`;
  const legacy = await call('POST', decisionPath, { decision: 'approve' }, ownerToken);
  assert.strictEqual(legacy.status, 409);
  assert.strictEqual(legacy.json.code, 'review_refresh_required');
  const older = await version(draft);
  assert.match(older, /^[a-f0-9]{64}$/);
  assert.strictEqual((await call('PUT', `/api/posts/${draft.json.id}`, { text:'A revised caption' }, ownerToken)).status, 200);
  const stale = await call('POST', decisionPath, { decision:'approve', review_decision_version:older }, ownerToken);
  assert.strictEqual(stale.status, 409);
  assert.strictEqual(stale.json.code, 'review_refresh_required');
  assert.deepStrictEqual({...db.prepare('SELECT text,status,approved_by FROM posts WHERE id=?').get(draft.json.id)},
    {text:'A revised caption',status:'review',approved_by:null});
  assert.strictEqual(db.prepare("SELECT count(*) AS n FROM audit_log WHERE action='post.approved' AND target=?")
    .get(`post ${draft.json.id}`).n, 0);
  const current = { decision:'approve', review_decision_version:await version(draft) };
  assert.notStrictEqual(current.review_decision_version, older);
  const duplicate = await Promise.all([call('POST', decisionPath, current, ownerToken), call('POST', decisionPath, current, ownerToken)]);
  assert.deepStrictEqual(duplicate.map(x => x.status).sort(), [200, 409]);
  assert.strictEqual(duplicate.find(x => x.status === 200).json.status, 'ready');
  assert.strictEqual(db.prepare("SELECT count(*) AS n FROM audit_log WHERE action = 'post.approved' AND target = ?")
    .get(`post ${draft.json.id}`).n, 1);
  assert.strictEqual((await call('PUT', `/api/posts/${draft.json.id}`, { status: 'ready' }, ownerToken)).status, 200);
  assert.strictEqual(db.prepare("SELECT count(*) AS n FROM audit_log WHERE action = 'post.approved' AND target = ?")
    .get(`post ${draft.json.id}`).n, 1);
  const missing = await call('POST', '/api/posts', { ...review, account: '', text: 'Missing recipient' }, ownerToken);
  assert.strictEqual((await go(missing, { decision: 'approve' })).status, 400);
  const overdue = await call('POST', '/api/posts', { ...review, date: '2001-06-01', text: 'Past review' }, ownerToken);
  assert.strictEqual((await go(overdue, { decision: 'approve', confirm_due: false })).status, 409);
  const revise = await call('POST', '/api/posts', { ...review, text: 'Needs revision' }, ownerToken);
  assert.strictEqual((await go(revise, { decision: 'changes', note: '   ' })).status, 400);
  const good = await go(revise, { decision: 'changes', note: 'Shorten the introduction.' });
  assert.strictEqual(good.status, 200);
  assert.strictEqual(good.json.status, 'draft');
  assert.strictEqual(good.json.approved_by, null);
  assert.match(JSON.parse(good.json.history).at(-1).what, /Shorten the introduction/);
});

test('workspace post listing identifies the signed-in user and preserves the authored record', async () => {
  const identity = await call('GET', '/api/auth/me', undefined, ownerToken);
  assert.strictEqual(identity.status, 200);
  const authored = await call('POST', '/api/posts', { platform: 'Instagram', account: '@qa_roles', text: 'Authorized draft',
    status: 'draft', workspace_id: workspaceId }, ownerToken);
  assert.strictEqual(authored.status, 201);
  const result = await call('GET', '/api/posts?status=draft', undefined, ownerToken);
  assert.strictEqual(result.status, 200);
  assert.strictEqual(result.json.viewer_user_id, identity.json.user.id);
  const row = result.json.posts.find(post => post.id === authored.json.id);
  assert.strictEqual(row.author_id, result.json.viewer_user_id);
  assert.strictEqual(row.workspace_id, workspaceId);
});

test('feedback-only client review records decisions without changing the publishing queue', async () => {
  const saved = await call('POST', '/api/posts', { platform: 'Instagram', account: '@qa_review', text: 'Feedback-only review',
    status: 'review', date: '2001-06-01', time: '12:00', workspace_id: workspaceId }, ownerToken);
  assert.strictEqual(saved.status, 201);
  const link = await call('POST', `/api/posts/${saved.json.id}/share`, { days: 14, feedback_only: true }, ownerToken);
  assert.strictEqual(link.status, 201);
  assert.strictEqual(link.json.feedback_only, true);
  const path = `/api/share/${link.json.token}`;
  assert.strictEqual((await call('GET', path)).json.may_change_status, false);
  const approval = await call('POST', path + '/comment', { decision: 'approve' });
  assert.strictEqual(approval.status, 201);
  assert.strictEqual(approval.json.post_status, 'review');
  assert.strictEqual(approval.json.approved_applied, false);
  assert.strictEqual((await call('POST', path + '/comment', { decision: 'changes', body: '  ' })).status, 400);
  const changes = await call('POST', path + '/comment', { decision: 'changes', body: 'Keep the first shot.' });
  assert.strictEqual(changes.status, 201);
  assert.strictEqual(changes.json.changes_applied, false);
  assert.strictEqual((await call('GET', path)).json.comments.length, 2);
  assert.strictEqual(db.prepare('SELECT status FROM posts WHERE id=?').get(saved.json.id).status, 'review');
});

test('Replacing an invitation is explicit and invalidates only its prior revision', async () => {
  const email='invite-replace@example.invalid';
  const r=await call('POST','/api/auth/register',{email,password:'synthetic-test-password'});
  assert.equal(r.status,201);
  const url=`/api/workspaces/${workspaceId}/invite`;
  const first=await call('POST',url,{email,role:'viewer',replace:false},ownerToken);
  assert.equal(first.status,201);
  assert.equal((await call('POST',url,{email,role:'editor',replace:false},ownerToken)).status,409);
  const roster=await call('GET',`/api/workspaces/${workspaceId}/members`,undefined,ownerToken);
  const record=roster.json.members.find(m=>m.email===email);
  assert.equal(record.invite_revision,first.json.invite_revision);
  assert.equal(record.invite_token,undefined);
  assert.equal(record.invite_token_hash,undefined);
  const second=await call('POST',url,{email,role:'viewer',replace:true},ownerToken);
  assert.equal(second.status,201);
  assert.notEqual(first.json.invite_revision,second.json.invite_revision);
  const accept=`/api/workspaces/${workspaceId}/accept`;
  assert.equal((await call('POST',accept,{token:first.json.invite_token},r.json.token)).status,400);
  const accepted=await call('POST',accept,{token:second.json.invite_token},r.json.token);
  assert.deepEqual(accepted.json,{ok:true,role:'viewer',workspace_id:workspaceId});
});
