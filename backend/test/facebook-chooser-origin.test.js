'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const crypto = require('node:crypto');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

test('Facebook manager chooser uses exact cross-origin routes and explicit Messenger permission', async t => {
  const allowed = 'https://omnisocial-ui.fixture.invalid';
  const before = process.env.CORS_ORIGINS;
  process.env.CORS_ORIGINS = allowed;
  const db = openDb(':memory:');
  const app = createApp(db, {
    jwtSecret: crypto.randomBytes(32).toString('hex'),
    env: { OMNI_OAUTH_FACEBOOK_CLIENT_ID: 'fixture-app-id', OMNI_OAUTH_FACEBOOK_CLIENT_SECRET: 'fixture-only-app-secret' },
    fetchImpl: async () => assert.fail('OAuth starts and preflights must never call providers'),
  });
  const server = app.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(async()=>{ await new Promise(resolve=>server.close(resolve)); db.close();
    if (before === undefined) delete process.env.CORS_ORIGINS; else process.env.CORS_ORIGINS = before; });
  const base = 'http://127.0.0.1:'+server.address().port;
  const preflight = (path,method='POST',origin=allowed) => fetch(base+path,{
    method:'OPTIONS',
    headers:{Origin:origin,'Access-Control-Request-Method':method,'Access-Control-Request-Headers':'authorization,content-type'},
  });
  for (const path of ['start','pages','pages/preview']) {
    const result = await preflight('/api/oauth/connect/facebook/'+path);
    assert.equal(result.status,204);
    assert.equal(result.headers.get('access-control-allow-origin'),allowed);
    assert.equal((await preflight('/api/oauth/connect/facebook/'+path,'DELETE')).status,405);
  }
  for (const method of ['GET','POST']) assert.equal((await preflight('/api/oauth-apps/byok',method)).status,204);
  for (const provider of ['instagram','instagram-standalone']) {
    const start = '/api/oauth/connect/'+provider+'/start';
    assert.equal((await preflight(start)).status,204);
    assert.equal((await preflight(start,'GET')).status,405);
    assert.equal((await preflight(start,'POST','https://not-listed.invalid')).status,403);
  }
  assert.equal((await preflight('/api/oauth/connect/instagram-standalone/pages/preview')).status,404);
  assert.equal((await preflight('/api/oauth/connect/facebook/pages/preview','POST','https://not-listed.invalid')).status,403);
  assert.equal((await preflight('/api/oauth/connect/not-facebook/pages/preview')).status,404);
  const auth = await fetch(base+'/api/auth/register',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({email:'facebook-chooser-origin@example.invalid',name:'Fixture owner',password:'Synthetic-only-Origin-4!'}),
  }).then(r=>r.json());
  assert.ok(auth.token);
  const start = (return_url, facebook_messenger) => fetch(base+'/api/oauth/connect/facebook/start',{
    method:'POST',headers:{Authorization:'Bearer '+auth.token,'Content-Type':'application/json',Origin:allowed},
    body: JSON.stringify({return_url,...(facebook_messenger ? {facebook_messenger:true}: {})}),
  });
  for (const bad of ['https://not-listed.invalid/index.html#connect',allowed+'/index.html?x=1#connect',allowed+'/unrelated#connect'])
    assert.equal((await start(bad,false)).status,400);
  for (const optional of [false,true]) {
    const result = await start(allowed+'/OmniSocial/index.html#connect',optional);
    const started = await result.json();
    assert.equal(result.status,200,JSON.stringify(started));
    const url = new URL(started.authorization_url);
    const scopes = url.searchParams.get('scope').split(',');
    assert.ok(scopes.includes('pages_read_engagement'));
    assert.equal(scopes.includes('pages_manage_metadata'),optional);
    assert.equal(scopes.includes('pages_messaging'),optional);
  }
});
