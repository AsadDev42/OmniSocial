const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

test('cancel exact pending revision without removing an accepted or replacement invite', async t => {
  const db = openDb(':memory:');
  const origin = 'https://omni-test.example.invalid';
  const previous=process.env.CORS_ORIGINS; process.env.CORS_ORIGINS=origin;
  t.after(() => { if(previous===undefined)delete process.env.CORS_ORIGINS;else process.env.CORS_ORIGINS=previous; });
  const server = createApp(db, {jwtSecret:'synthetic-cancel-only'})
    .listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:'+server.address().port;
  const call = async (method, path, body, token, extra) => {
    const res = await fetch(base+path,{method,headers:{
      ...(body===undefined?{}:{'Content-Type':'application/json'}),
      ...(token?{Authorization:'Bearer '+token}:{}),...extra},
      ...(body===undefined?{}:{body:JSON.stringify(body)})});
    return {status:res.status,headers:res.headers,json:res.status===204?null:await res.json()};
  };
  const user = async name => {
    const email = name+'@example.invalid';
    const r = await call('POST','/api/auth/register',{email,name,password:'synthetic-account-724'});
    assert.equal(r.status,201,JSON.stringify(r.json));
    return {email,token:r.json.token};
  };
  const owner = await user('owner'), recipient = await user('recipient'), outsider = await user('outsider');
  const {json:{workspace}} = await call('POST','/api/workspaces',{name:'Synthetic team'},owner.token);
  const ws = '/api/workspaces/'+workspace.id;
  const invite = async (email,replace=false,role='editor') => {
    const r=await call('POST',ws+'/invite',{email,role,replace},owner.token);
    assert.equal(r.status,201,JSON.stringify(r.json));
    const {json:{members}}=await call('GET',ws+'/members',undefined,owner.token);
    return {...r.json,id:members.find(m=>m.email===email).id};
  };
  const cancel = (row,actor=owner) => call('DELETE',ws+'/invitations/'+row.id,{revision:row.invite_revision},actor.token);
  const first=await invite(recipient.email);
  const replacement=await invite(recipient.email,true);
  assert.equal(replacement.id,first.id);
  const staleReplace=await call('POST',ws+'/invite',{email:recipient.email,role:'editor',
    replace:true,revision:first.invite_revision},owner.token);
  assert.equal(staleReplace.status,409);
  assert.equal((await cancel(first)).status,409);
  assert.equal((await cancel(replacement,outsider)).status,403);
  assert.equal((await call('POST',ws+'/accept',{token:replacement.invite_token},recipient.token)).status,200);
  assert.equal((await cancel(replacement)).status,409);
  const member=await call('GET',ws+'/members',undefined,recipient.token);
  assert.equal(member.status,200);
  assert.equal(member.json.role,'editor');
  assert.equal(db.prepare('SELECT status FROM workspace_members WHERE id=?').get(first.id).status,'active');
  const pending=await invite(outsider.email);
  const gone=await cancel(pending);
  assert.equal(gone.status,200,JSON.stringify(gone.json));
  assert.equal((await call('POST',ws+'/accept',{token:pending.invite_token},outsider.token)).status,400);
  const audit=await call('GET',ws+'/audit',undefined,owner.token);
  assert.equal(audit.json.audit.filter(a=>a.action==='team.invite_canceled').length,1);
  assert.equal(audit.json.audit.filter(a=>a.action==='team.removed').length,0);
  const cors=await call('OPTIONS',ws+'/invitations/'+pending.id,undefined,null,
    {Origin:origin,'Access-Control-Request-Method':'DELETE','Access-Control-Request-Headers':'authorization,content-type'});
  assert.equal(cors.status,204);
  assert.equal(cors.headers.get('access-control-allow-origin'),origin);
});
