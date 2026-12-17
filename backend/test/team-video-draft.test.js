'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');
const { automatedDeliveryIssue } = require('../vendor/post-media');
const { postOut } = require('../src/mcp-core');
const { duePosts } = require('../src/scheduler');

const asset = 'med_111111111111111111';
const elsewhere = 'med_222222222222222222';
const photo = 'med_333333333333333333';

async function fixture(t) {
  const db = openDb(':memory:');
  db.exec(`
    INSERT INTO users(id,email,password_hash,name) VALUES
      (1,'owner@example.invalid','fixture','Owner'),
      (2,'editor@example.invalid','fixture','Editor'),
      (3,'viewer@example.invalid','fixture','Viewer'),
      (4,'other@example.invalid','fixture','Other');
    INSERT INTO workspaces(id,owner_id,name) VALUES (1,1,'Studio'),(2,1,'Other Studio'),(3,4,'Unrelated');
    INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES
      (1,1,'owner@example.invalid','owner','active'),
      (1,2,'editor@example.invalid','editor','active'),
      (1,3,'viewer@example.invalid','viewer','active'),
      (2,1,'owner@example.invalid','owner','active'),
      (3,4,'other@example.invalid','owner','active');
    INSERT INTO media_assets(id,workspace_id,user_id,filename,mime_type,media_kind,size_bytes,
      sha256,object_key) VALUES
      ('${asset}',1,1,'clip.webm','video/webm','video',10,'fixture','ws-1/one.webm'),
      ('${elsewhere}',2,1,'other.webm','video/webm','video',10,'fixture','ws-2/two.webm'),
      ('${photo}',1,1,'photo.png','image/png','image',10,'fixture','ws-1/photo.png');
  `);
  let outbound = 0;
  const secret = 'local-team-draft-fixture';
  const server = createApp(db, { jwtSecret: secret, env: {}, fetchImpl() {
    outbound++; throw new Error('Team draft fixture only permits loopback');
  } }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    server.closeAllConnections?.();
    await new Promise(resolve => server.close(resolve));
    db.close();
    assert.equal(outbound, 0);
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = async (path, who, method = 'GET', body, headers = {}) => {
    const r = await fetch(base + '/api/' + path, { method, redirect: 'error', headers: {
      ...(who ? { Authorization: 'Bearer ' + signToken({sub:who,tv:0}, secret) } : {}),
      ...(body ? {'Content-Type':'application/json'} : {}),
      ...headers,
    }, ...(body ? { body:JSON.stringify(body) } : {}) });
    return { status:r.status, body:r.status === 204 ? null : await r.json(), headers:r.headers };
  };
  return { db, request };
}

const draft = (more = {}) => ({workspace_id:1, platform:'Instagram', account:'@studio',
  text:'Synthetic private video', post_type:'reel', status:'draft', media:'', team_video_asset_id:asset, ...more});

test('Team REST stores one exact Studio reference; role, workspace and MIME are enforced', async t => {
  const {db, request} = await fixture(t);
  for (const [actor, post, status] of [
    [3,draft(),403], [4,draft(),403], [1,draft({team_video_asset_id:elsewhere}),400],
    [1,draft({team_video_asset_id:photo}),400], [1,draft({workspace_id:null}),409],
    [1,draft({post_type:'carousel'}),409], [1,draft({media:'https://example.com/clip.webm'}),409],
  ]) assert.equal((await request('posts',actor,'POST',post)).status,status);
  const made=await request('posts',2,'POST',draft(),{'Idempotency-Key':'studio-attach'});
  assert.equal(made.status,201,JSON.stringify(made.body));
  const id=made.body.id;
  const retried=await request('posts',2,'POST',draft(),{'Idempotency-Key':'studio-attach'});
  assert.equal(retried.status,200);
  assert.equal(retried.body.id,id);
  assert.equal(made.body.team_video_asset_id,asset);
  assert.equal(made.body.media,'');
  const latest=(await request('posts',3)).body.posts.find(row=>row.id===id);
  assert.equal(latest.team_video_asset_id,asset);
  assert.equal(latest.media,'');
  assert.equal((await request('posts',4)).body.posts.length,0);
  assert.equal((await request('posts/'+id,3,'PUT',{text:'viewer cannot edit'})).status,403);
  const edited=await request('posts/'+id,2,'PUT',{text:'Keep the original'});
  assert.equal(edited.status,200);
  assert.equal(edited.body.team_video_asset_id,asset);
  assert.equal(db.prepare('SELECT count(*) n FROM posts').get().n,1);

  const read=await request('media/'+asset,3);
  assert.equal(read.status,200);
  assert.equal(read.headers.get('cache-control'),'private, no-store');
  assert.equal(read.body.item.id,asset);
  assert.ok(read.body.item.signed_url_expires_at);
  assert.equal((await request('media/'+asset,0)).status,401);
  assert.equal((await request('media/'+asset,4)).status,403);
  const member=db.prepare('SELECT id FROM workspace_members WHERE user_id=3 AND workspace_id=1').get().id;
  assert.equal((await request('workspaces/1/members/'+member,1,'DELETE')).status,200);
  assert.equal((await request('media/'+asset,3)).status,403);
  assert.equal((await request('posts',3)).body.posts.length,0);
});

test('Team draft asset cannot reach share, repeat, delivery or Personal export; missing scope remains visible', async t => {
  const {db,request}=await fixture(t);
  const post=await request('posts',1,'POST',draft({team_video_asset_id:null}));
  assert.equal(post.status,201);
  const route='posts/'+post.body.id;
  const guest=await request(route+'/share',1,'POST',{feedback_only:true});
  assert.equal(guest.status,201);
  assert.equal((await request(route,1,'PUT',{team_video_asset_id:asset,expected_team_video_asset_id:null})).status,200);
  const staleDetach=await request(route,1,'PUT',{team_video_asset_id:null,expected_team_video_asset_id:null,text:'Do not overwrite newer draft'});
  assert.equal(staleDetach.status,409);
  assert.equal(staleDetach.body.code,'team_video_changed');
  assert.equal((await request('share/'+guest.body.token,0)).status,404);
  for (const patch of [{status:'review'},{status:'ready'},{status:'posted'},
    {workspace_id:2},{workspace_id:null,team_video_asset_id:null},{recycle:7},
    {status:'ready',team_video_asset_id:null},{media:'https://example.com/clip.webm',team_video_asset_id:null}]) {
    const r=await request(route,1,'PUT',patch);
    assert.equal(r.status,409,JSON.stringify(r.body));
    assert.equal(r.body.code,'team_video_draft_only');
  }
  assert.equal((await request(route+'/share',1,'POST',{feedback_only:true})).status,409);
  assert.equal((await request(route+'/repeat',1,'POST',{action:'draft',date:'2027-03-11'})).status,409);
  const row=db.prepare('SELECT * FROM posts WHERE id=?').get(post.body.id);
  assert.match(automatedDeliveryIssue(row),/only on their draft/);
  assert.deepEqual(duePosts(db, {}, new Date('2027-04-01T12:00:00Z')),[]);
  assert.equal(Object.hasOwn(postOut(row),'team_video_asset_id'),false);
  const exportPayload=(await request('auth/export',1)).body.posts.find(p=>p.id===post.body.id);
  assert.ok(exportPayload);
  assert.equal(Object.hasOwn(exportPayload,'team_video_asset_id'),false);
  assert.equal(exportPayload.media,'');
  assert.equal((await request('media/'+asset,1,'DELETE')).status,200);
  assert.equal((await request('media/'+asset,1)).status,404);
  assert.equal((await request(route,1,'PUT',{text:'Keep draft after asset removal'})).body.team_video_asset_id,asset);
  assert.equal((await request(route,1,'PUT',{team_video_asset_id:null,expected_team_video_asset_id:asset})).status,200);
  const staleAttach=await request(route,1,'PUT',{team_video_asset_id:asset,expected_team_video_asset_id:asset});
  assert.equal(staleAttach.status,409);
  assert.equal(staleAttach.body.code,'team_video_changed');
  assert.equal((await request('share/'+guest.body.token,0)).status,404);
  assert.equal(db.prepare('SELECT team_video_asset_id id FROM posts WHERE id=?').get(post.body.id).id,null);
});

test('Allowed settings authorize exact Studio preflight and existing workspace delete detaches private draft', async t => {
  const {db,request}=await fixture(t);
  const origin='https://asaddev42.github.io';
  const preflight={'Origin':origin,'Access-Control-Request-Method':'GET','Access-Control-Request-Headers':'authorization'};
  assert.equal((await request('media/'+asset,0,'OPTIONS',null,preflight)).status,204);
  assert.equal((await request('media/'+asset,0,'OPTIONS',null,{...preflight,'Access-Control-Request-Method':'PUT'})).status,405);
  const saved=await request('posts',1,'POST',draft());
  assert.equal(saved.status,201);
  assert.equal((await request('workspaces/1',1,'DELETE')).status,200);
  const retained=db.prepare('SELECT workspace_id,team_video_asset_id,status,media FROM posts WHERE id=?').get(saved.body.id);
  assert.deepEqual({...retained},{workspace_id:null,team_video_asset_id:null,status:'draft',media:''});
});

test('Personal sync retains its shape, updates normally, and never imports the Team reference', async t => {
  const {request}=await fixture(t);
  const personal={platform:'Instagram',text:'Existing Personal draft',status:'draft'};
  const created=await request('posts',1,'POST',personal);
  const team=await request('posts',1,'POST',draft());
  assert.equal(created.status,201);
  assert.equal(team.status,201);
  const pre=(await request('sync',1)).body;
  assert.deepEqual(pre.posts.map(p=>p.id),[created.body.id]);
  assert.equal(Object.hasOwn(pre.posts[0],'team_video_asset_id'),false);
  const changed=await request('sync',1,'POST',{base_version:pre.sync_version,posts:[
    {...personal,id:created.body.id,text:'Updated on another device'},
  ]});
  assert.equal(changed.status,200,JSON.stringify(changed.body));
  const after=(await request('sync',1)).body;
  assert.equal(after.posts[0].text,'Updated on another device');
  assert.equal(Object.hasOwn(after.posts[0],'team_video_asset_id'),false);
  const mismatch=await request('sync',1,'POST',{base_version:after.sync_version,posts:[
    {...personal,id:created.body.id,team_video_asset_id:asset},
  ]});
  assert.equal(mismatch.status,400);
  assert.equal((await request('posts',1)).body.posts.find(p=>p.id===team.body.id).team_video_asset_id,asset);
});
