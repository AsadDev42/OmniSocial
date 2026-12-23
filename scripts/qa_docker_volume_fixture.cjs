'use strict';
// Run inside the container; HTTP remains on its private loopback.
const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:3000';
const credentials = {email: 'docker-volume-fixture@example.invalid', password: 'Omni-Disposable-Volume-908!', name: 'QA container owner'};
// The smallest valid PNG, 1 by 1 pixel.
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
const fixtureCaption = 'Exact scheduled draft persists across container replacement';
async function call(status, route, method = 'GET', body, token) {
  const response = await fetch(base + route, {
    method,
    headers: {
      ...(body ? {'Content-Type': 'application/json'} : {}),
      ...(token ? {Authorization: 'Bearer ' + token} : {}),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(response.status, status, method + ' ' + route);
  return response;
}
async function api(...args) { return (await call(...args)).json(); }
async function main() {
  const phase = process.argv[2];
  const health = await api(200,'/health');
  assert.ok(health.ok && health.db);
  assert.equal(health.scheduler.mode,'off');
  assert.match(await (await call(200,'/OmniSocial/')).text(), /name="omni-hosted" content="hosted"/);
  const website = await call(200,'/OmniSocial/website/');
  assert.match(await website.text(), /OmniSocial/);
  const cache = await (await call(200,'/OmniSocial/sw.js')).text();
  for (const name of ['SHELL','WEBSITE_PROOF']) {
    const match = cache.match(new RegExp('const '+name+' = (\\[[^\\]]+\\])'));
    if (!match && name !== 'SHELL') continue; // the second list is optional, as in backend/src/hosted.js
    assert.ok(match, 'Missing service worker list ' + name);
    const paths = JSON.parse(match[1].replace(/,\s*\]$/,']'));
    for (const file of paths) assert.ok((await (await call(200,'/OmniSocial/'+file)).arrayBuffer()).byteLength,file);
  }
  if (phase === 'create') {
    const user = await api(201,'/api/auth/register','POST',credentials);
    assert.equal(user.email_service_configured,false);
    const workspaces = await api(200,'/api/workspaces','GET',undefined,user.token);
    const ws = workspaces.workspaces.find(w=>w.role==='owner').id;
    const post = await api(201,'/api/posts','POST',{
      workspace_id:ws, platform:'Instagram', account:'@disposable_fixture', text:fixtureCaption,
      status:'draft', post_type:'post', timezone:'Asia/Karachi', date:'2090-12-12', time:'12:30',
    },user.token);
    assert.ok(Number.isInteger(post.id));
    const second = await api(403,'/api/auth/register','POST',{...credentials,email:'second-'+credentials.email});
    assert.equal(second.code,'registration_closed');
    // An uploaded file must be on the volume, or the next deploy loses it.
    const file = await api(201,'/api/media','POST',{workspace_id:ws,filename:'proof.png',content_base64:png},user.token);
    process.stdout.write(JSON.stringify({id:post.id,workspace:ws,media:file.item.id}));
  } else {
    assert.ok(phase === 'verify' || phase === 'restore');
    const {id,workspace,media} = JSON.parse(process.argv[3]);
    const closed = await api(403,'/api/auth/register','POST',{});
    assert.equal(closed.code,'registration_closed');
    const {token} = await api(200,'/api/auth/login','POST',{email:credentials.email,password:credentials.password});
    const workspaces = await api(200,'/api/workspaces','GET',undefined,token);
    assert.ok(workspaces.workspaces.some(w=>w.id===workspace && w.role==='owner'));
    const {posts} = await api(200,'/api/posts','GET',undefined,token);
    const post = posts.find(p=>p.id===id);
    assert.ok(post && post.workspace_id===workspace);
    assert.equal(post.text,fixtureCaption);
    assert.equal(post.status,'draft');
    assert.equal(post.date,'2090-12-12');
    assert.equal(post.time,'12:30');
    assert.equal(post.timezone,'Asia/Karachi');
    if (phase === 'verify') { // the checkpoint holds the database only
      const file = await call(200,'/api/media/'+media+'/blob','GET',undefined,token);
      // The server saves a cleaned copy, so compare the kind of file and not every byte.
      assert.equal(Buffer.from(await file.arrayBuffer()).subarray(1,4).toString(),'PNG');
    }
    const step = phase === 'restore' ? 'Restored volume' : 'Container replacement';
    console.log(step + ': exact draft and workspace verified, with scheduler and signup closed.');
  }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
