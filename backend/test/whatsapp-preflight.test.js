'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

test('Cross-origin preflight describes exactly the three existing WhatsApp POST operations', async t => {
  const allowed = 'https://allowed-omnisocial.fixture.invalid';
  const old = process.env.CORS_ORIGINS;
  process.env.CORS_ORIGINS = allowed;
  const db = openDb(':memory:');
  let companionCalls = 0;
  const app = createApp(db, {
    jwtSecret: 'preflight-only-synthetic-test',
    whatsappInboxEnv: {},
    whatsappInboxFetch: async () => { companionCalls++; assert.fail('OPTIONS must not call a companion'); }
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
    if (old === undefined) delete process.env.CORS_ORIGINS;
    else process.env.CORS_ORIGINS = old;
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const preflight = (path, method='POST', origin=allowed, headers='authorization,content-type') =>
    fetch(base + path, { method:'OPTIONS', redirect:'error', headers: {
      Origin: origin,
      'Access-Control-Request-Method': method,
      'Access-Control-Request-Headers': headers,
    } });
  const path = '/api/workspaces/1/whatsapp/inbox/conversation-1/';
  for (const name of ['assign','takeover','reply']) {
    const match = await preflight(path + name);
    assert.equal(match.status,204);
    assert.equal(match.headers.get('access-control-allow-origin'),allowed);
    assert.match(match.headers.get('access-control-allow-headers'),/authorization/i);
    const denied = await preflight(path + name, 'POST', 'https://unlisted.fixture.invalid');
    assert.equal(denied.status,403);
    assert.equal(denied.headers.get('access-control-allow-origin'),null);
    const wrong = await preflight(path + name, 'GET');
    assert.equal(wrong.status,405);
    assert.equal(wrong.headers.get('allow'),'POST, OPTIONS');
  }
  assert.equal((await preflight(path+'delete')).status,404);
  assert.equal((await preflight(path.replace('/1/','/0/')+'assign')).status,404);
  assert.equal((await preflight(path.replace('conversation-1','bad.id')+'assign')).status,404);
  assert.equal((await preflight(path+'reply','POST',allowed,'authorization,x-unlisted')).status,403);
  const drafts = '/api/workspaces/1/whatsapp/rule-drafts';
  assert.equal((await preflight(drafts,'GET')).status,204);
  assert.equal((await preflight(drafts,'POST')).status,405);
  assert.equal((await preflight(drafts+'/keyword','PUT')).status,204);
  assert.equal((await preflight(drafts+'/keyword','GET')).status,405);
  assert.equal((await preflight(drafts+'/unknown','PUT')).status,404);
  assert.equal((await preflight(drafts+'/keyword','PUT','https://unlisted.fixture.invalid')).status,403);
  assert.equal(companionCalls,0);
});
