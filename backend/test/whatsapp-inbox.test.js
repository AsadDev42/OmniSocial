'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../src/db');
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
    assert.deepEqual(await listed.json(), { conversations: [{ id: 'thread-1', displayName: 'Fixture' }] });
    assert.equal(calls[0][0], 'https://companion.invalid/internal/omni-inbox/conversations');
    assert.equal(calls[0][1].headers.Authorization, 'Bearer ' + key);
    assert.equal(calls[0][1].headers['X-Omni-Installation-Id'], 'fixture-installation');
    assert.equal(calls[0][1].headers['X-Omni-Workspace-Id'], '1');
    assert.equal(calls[0][1].redirect, 'error');
    upstream = () => Response.json({ messages: [{ id: 'message-1', conversationId: 'thread-1', direction: 'inbound', body: 'Fixture text', mediaId: 'hidden' }] });
    assert.deepEqual(await (await rpc(inbox + '/thread-1', users.owner.token)).json(), { messages: [{ id: 'message-1', conversationId: 'thread-1', direction: 'inbound', body: 'Fixture text' }] });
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
