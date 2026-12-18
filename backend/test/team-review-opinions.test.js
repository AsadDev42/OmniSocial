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
  assert.deepEqual(before.body,{post_id:7,workspace_id:1,review_decision_version:v,support:2,changes:1,my_opinion:null,can_record:false});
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
