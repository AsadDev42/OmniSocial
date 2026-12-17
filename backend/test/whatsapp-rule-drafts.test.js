'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

test('WhatsApp rule drafts are scoped, revisioned, manager-only, and never call the companion', async () => {
  const db = openDb(':memory:');
  const servers = [];
  let upstreamCalls = 0;
  const start = async (installation, origin = 'https://stub.example.invalid') => {
    const app = createApp(db, {
      jwtSecret: 'loopback-whatsapp-rule-fixture',
      whatsappInboxEnv: {
        OMNI_WHATSAPP_WORKSPACE_ID: '1',
        OMNI_WHATSAPP_INSTALLATION_ID: installation,
        OMNI_WHATSAPP_SERVICE_KEY: 'synthetic-rules-key-not-for-deploy-000',
        OMNI_WHATSAPP_SERVICE_URL: origin,
      },
      whatsappInboxFetch: async () => { upstreamCalls++; throw Error('Rule drafts must not call the companion'); }
    });
    const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
    servers.push(server);
    return 'http://127.0.0.1:' + server.address().port;
  };
  const rpc = async (base, path, token, options = {}) => {
    return fetch(base + path, {
      method: options.method || 'GET',
      headers: {
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(options.data ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
      ...(options.data ? { body: JSON.stringify(options.data) } : {}),
    });
  };
  try {
    const base = await start('install-one'), second = await start('install-two'),
      moved = await start('install-one', 'https://other.example.invalid');
    const users = {};
    for (const role of ['owner', 'admin', 'editor', 'viewer']) {
      const email = role + '@example.invalid';
      const reg = await rpc(base, '/api/auth/register', null, {method:'POST',data:{email,name:role,password:'Synthetic-Rules-Account-42'}});
      assert.equal(reg.status, 201);
      users[role] = (await reg.json()).token;
      if (role === 'owner') continue;
      const invited = await rpc(base, '/api/workspaces/1/invite', users.owner, {method:'POST',data:{email,role}});
      assert.ok(invited.ok, 'invite fixture');
      const accepted = await rpc(base, '/api/workspaces/1/accept', users[role], {method:'POST',
        data:{token:(await invited.json()).invite_token}});
      assert.ok(accepted.ok, 'invite acceptance fixture');
    }
    const path = '/api/workspaces/1/whatsapp/rule-drafts';
    const put = (base, token, data, kind = 'welcome') => rpc(base, path + '/' + kind, token,{method:'PUT',data});
    const empty = await (await rpc(base, path, users.owner)).json();
    assert.deepEqual(empty.drafts, []);
    assert.equal(empty.draftOnly, true);
    assert.equal(empty.workspaceId, 1);
    assert.match(empty.stamp, /^[a-f\d]{64}$/);
    assert.notEqual(empty.stamp, (await (await rpc(second, path, users.owner)).json()).stamp);
    assert.notEqual(empty.stamp, (await (await rpc(moved, path, users.owner)).json()).stamp);
    const first = {reply:'Welcome draft only', keyword:'', paused:true, revision:0, stamp:empty.stamp};
    assert.equal((await rpc(base, path, null)).status, 401);
    for (const role of ['editor','viewer']) {
      assert.equal((await rpc(base, path, users[role])).status, 403);
      assert.equal((await put(base, users[role], first)).status, 403);
    }
    assert.equal((await rpc(base, path.replace('/1/','/2/'), users.admin)).status, 503);
    assert.equal((await put(second, users.owner, first)).status, 409);
    assert.equal((await put(moved, users.owner, first)).status, 409);
    const saved = await put(base, users.admin, first);
    assert.equal(saved.status, 200);
    assert.equal(saved.headers.get('cache-control'), 'no-store');
    assert.deepEqual((await saved.json()).draft, {kind:'welcome',reply:first.reply,keyword:'',paused:true,revision:1});
    assert.equal((await put(base, users.owner, {...first, reply:'Stale overwrite'})).status, 409);
    assert.equal((await put(base, users.owner, {...first, revision:1, start:true})).status, 400);
    const resumed = await (await put(base, users.owner, {...first, paused:false, revision:1})).json();
    assert.equal(resumed.draft.paused, false);
    assert.equal(resumed.draft.revision, 2);
    assert.equal(resumed.draftOnly, true);
    const keyword = await put(base, users.owner, {...first, reply:'Pricing draft', keyword:'Price list'}, 'keyword');
    assert.equal(keyword.status, 200);
    const listed = await (await rpc(base, path, users.admin)).json();
    assert.deepEqual(listed.drafts.map(r=>r.kind).sort(), ['keyword','welcome']);
    assert.deepEqual((await (await rpc(second, path, users.owner)).json()).drafts, []);
    assert.deepEqual((await (await rpc(moved, path, users.owner)).json()).drafts, []);
    assert.equal(db.prepare('SELECT count(*) n FROM whatsapp_rule_drafts').get().n, 2);
    db.prepare('DELETE FROM workspaces WHERE id=1').run();
    assert.equal(db.prepare('SELECT count(*) n FROM whatsapp_rule_drafts').get().n, 0);
    assert.equal(upstreamCalls, 0);
  } finally {
    for (const server of servers) { server.closeAllConnections(); await new Promise(resolve=>server.close(resolve)); }
    db.close();
  }
});
