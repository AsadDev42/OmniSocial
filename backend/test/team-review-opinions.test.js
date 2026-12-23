'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');

test('advisory Team input is distinct, exact to the review, active-only and non-final', async t => {
  const db = openDb(':memory:'), secret = 'fixture-only-team-opinions';
  for (let i=1;i<=6;i++) db.prepare('INSERT INTO users(id,email,password_hash,name) VALUES(?,?,?,?)')
    .run(i, `reviewer${i}@example.invalid`, 'unused-fixture', 'Fixture reviewer '+i);
  db.exec("INSERT INTO workspaces(id,owner_id,name) VALUES(1,1,'Studio'),(2,5,'Other team')");
  for (const [workspace,id,role] of [[1,1,'owner'],[1,2,'editor'],[1,3,'admin'],[1,4,'viewer'],[1,6,'editor'],[2,5,'owner']])
    db.prepare('INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(?,?,?,?,?)')
      .run(workspace,id,`reviewer${id}@example.invalid`,role,'active');
  db.exec(`INSERT INTO posts (id,user_id,author_id,workspace_id,platform,account,text,date,time,timezone,status)
    VALUES(7,2,2,1,'Instagram','@synthetic','Exact draft one','2030-02-15','12:00','UTC','review'),
    (8,2,2,NULL,'Instagram','@private','Personal','2030-02-15','12:00','UTC','review')`);
  const server = createApp(db,{jwtSecret:secret}).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(async()=>{server.closeAllConnections?.();await new Promise(r=>server.close(r));db.close();});
  const base='http://127.0.0.1:'+server.address().port+'/api';
  async function request(path,who,body){
    const response=await fetch(base+path,{method:body?'POST':'GET',redirect:'error',
      headers:{Authorization:'Bearer '+signToken({sub:who,tv:0},secret),...(body?{'Content-Type':'application/json'}:{})},
      ...(body?{body:JSON.stringify(body)}:{})});
    return {status:response.status,body:await response.json()};
  }
  const path='/posts/7/review-opinion';
  const version=async()=> (await request('/posts',1)).body.posts.find(p=>p.id===7);
  let post = await version();
  let v = post.review_decision_version;
  assert.equal((await request(path,1)).status,200);
  assert.equal(post.review_input_supported,true);
  const vote=(who,opinion,revision=v)=>request(path,who,{opinion,review_decision_version:revision});
  assert.equal((await vote(2,'support')).status,403);
  assert.equal((await vote(4,'support')).status,403);
  assert.equal((await vote(5,'support')).status,404);
  assert.equal((await request('/posts/8/review-opinion',2)).status,404);
  assert.equal((await vote(1,'ready')).status,400);
  assert.equal((await vote(1,'support','0'.repeat(64))).status,409);
  assert.equal((await vote(1,'support')).body.support,1);
  assert.equal((await vote(1,'support')).body.support,1);
  assert.equal((await vote(3,'changes')).body.changes,1);
  assert.equal((await vote(6,'support')).body.support,2);
  db.exec("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(1,6,'second-record@example.invalid','editor','active')");
  assert.equal((await request(path,1)).body.support,2);
  const before=await request(path,2);
  assert.deepEqual(before.body,{post_id:7,workspace_id:1,review_decision_version:v,support:2,changes:1,changes_by:before.body.changes_by,my_opinion:null,can_record:false});
  assert.equal((await vote(3,'support')).body.support,3);
  db.exec("DELETE FROM workspace_members WHERE user_id=6");
  assert.equal((await request(path,1)).body.support,2);
  post=await version();
  assert.equal(post.status,'review');
  assert.equal(post.approved_by,null);
  assert.equal(post.review_decision_version,v);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM publish_queue').get().n,0);
  db.exec("UPDATE posts SET text='Exact revision two' WHERE id=7");
  const fresh=await version();
  assert.notEqual(fresh.review_decision_version,v);
  assert.equal((await request(path,1)).body.support,0);
  assert.equal((await vote(1,'support')).status,409);
  assert.equal((await request('/posts/7/review-decision',3,{decision:'approve',review_decision_version:fresh.review_decision_version})).body.status,'ready');
  assert.equal((await request(path,1)).status,409);
});

test('workspace-required policy needs two explicit active non-author approvals for the exact release', async t => {
  const db = openDb(':memory:'), secret = 'required-review-fixture-secret';
  for (let id=1;id<=5;id++) {
    db.prepare('INSERT INTO users(id,email,password_hash,name) VALUES(?,?,?,?)')
      .run(id,`approval${id}@example.invalid`,'fixture','Reviewer '+id);
  }
  db.exec("INSERT INTO workspaces(id,owner_id,name) VALUES(1,1,'Studio'),(2,5,'Other studio')");
  for (const [ws,id,role] of [[1,1,'owner'],[1,2,'editor'],[1,3,'admin'],[1,4,'editor'],[2,5,'owner']])
    db.prepare('INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(?,?,?,?,?)')
      .run(ws,id,`approval${id}@example.invalid`,role,'active');
  db.exec(`INSERT INTO posts(id,user_id,author_id,workspace_id,platform,account,text,date,time,timezone,status)
    VALUES(7,2,2,1,'Instagram','@fixture','Exact draft','2030-03-01','12:00','UTC','review')`);
  const server=createApp(db,{jwtSecret:secret}).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));db.close();});
  const base='http://127.0.0.1:'+server.address().port+'/api';
  const req=async(path,who,body,method=body?'POST':'GET')=>{
    const r=await fetch(base+path,{method,headers:{Authorization:'Bearer '+signToken({sub:who,tv:0},secret),
      ...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
    return {status:r.status,body:await r.json()};
  };
  const policy='/workspaces/1/two-person-approval',op='/posts/7/review-opinion',decision='/posts/7/review-decision';
  const post=async()=> (await req('/posts',1)).body.posts.find(p=>p.id===7);
  let v=(await post()).review_decision_version;
  assert.equal((await req(op,1,{opinion:'support',review_decision_version:v})).status,200);
  assert.equal((await req(policy,3,{enabled:true},'PUT')).status,403);
  assert.equal((await req(policy,1,{enabled:true},'PUT')).body.required_approvals,2);
  v=(await post()).review_decision_version;
  const approve=()=>req(decision,3,{decision:'approve',review_decision_version:v});
  const vote=(who,opinion='support',revision=v)=>req(op,who,{formal:true,opinion,review_decision_version:revision});
  assert.equal((await req(op,1)).body.support,0);
  assert.equal((await req(op,1,{opinion:'support',review_decision_version:v})).status,409);
  assert.equal((await vote(2)).status,403);
  assert.equal((await approve()).body.code,'review_quorum_required');
  const share=await req('/posts/7/share',1,{days:1,feedback_only:false});
  assert.equal(share.status,201);
  const link='/share/'+share.body.token;
  assert.equal((await req(link,1)).body.may_change_status,false);
  const guest=await req(link+'/comment',1,{decision:'approve',body:'Synthetic guest feedback'});
  assert.equal(guest.body.approved_applied,false);
  assert.equal(guest.body.post_status,'review');
  assert.equal((await req('/posts/7',1,{status:'ready'},'PUT')).status,409);
  assert.equal((await vote(1)).body.support,1);
  assert.equal((await vote(1)).body.support,1);
  assert.equal((await vote(4,'changes')).body.changes,1);
  assert.equal((await vote(3)).body.support,2);
  assert.equal((await approve()).status,409);
  assert.equal((await vote(4)).body.changes,0);
  db.exec("UPDATE posts SET text='Changed draft' WHERE id=7");
  assert.equal((await approve()).body.code,'review_refresh_required');
  v=(await post()).review_decision_version;
  assert.equal((await vote(1)).body.support,1);
  assert.equal((await approve()).status,409);
  assert.equal((await vote(4)).body.support,2);
  assert.equal((await approve()).body.status,'ready');
  assert.equal((await req(policy,1,{enabled:false},'PUT')).status,409);
  assert.equal((await req('/posts/7',3,{text:'Different content'},'PUT')).status,409);
  const {validDispatchApproval}=require('../src/team-review-policy');
  assert.equal(validDispatchApproval(db,await post()),true);
  db.exec(`INSERT INTO social_connections(workspace_id,connected_by,platform,provider,handle,status,external_account_id)
    VALUES(1,1,'Instagram','bulkpublish','@fixture','connected','71')`);
  const calls=[],native=global.fetch,edge='https://approval-fixture.example.invalid/mcp';
  const tick=()=>require('../src/scheduler').runOnce(db,{BULKPUBLISH_API_KEY:'local-fixture',
    BULKPUBLISH_OWNER_USER_ID:'1',BULKPUBLISH_API_URL:edge},new Date('2030-03-01T12:02:00Z'));
  global.fetch=async(url,args)=>{
    assert.equal(String(url),edge);
    const {id,params}=JSON.parse(args.body);
    calls.push(params.name);
    const value=params.name==='list_channels'?[{id:71,platform:'instagram',handle:'@fixture'}]:{id:321,status:'draft'};
    if(params.name==='create_post')db.exec("UPDATE workspace_members SET role='viewer' WHERE user_id=4");
    return new Response(JSON.stringify({jsonrpc:'2.0',id,result:{content:[{type:'text',text:JSON.stringify(value)}]}}),
      {headers:{'content-type':'application/json'}});
  };
  try {
    assert.equal((await tick())[0]?.state,'skipped');
    assert.deepEqual(calls,['list_channels','create_post']);
    assert.deepEqual(await tick(),[]);
    assert.deepEqual(calls,['list_channels','create_post']);
  } finally {global.fetch=native;}
  const ready=await post();
  assert.equal(ready.required_approval_held,true);
  assert.equal(validDispatchApproval(db,ready),false);
  assert.equal((await req(decision,3,{decision:'reopen',review_decision_version:ready.review_decision_version})).body.status,'review');
  assert.equal((await req(op,1)).body.support,0);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM publish_queue').get().n,0);
  assert.equal((await req(policy,1,{enabled:false},'PUT')).body.required_approvals,0);
  assert.equal(db.prepare('SELECT requires_two_reviewers n FROM workspaces WHERE id=2').get().n,0);
});
