'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const {openDb}=require('../src/db');
const {createApp}=require('../src/app');
const {signToken}=require('../src/auth');
const {loadKey,encryptToken}=require('../src/crypto-box');
const {
  runOnce,duePosts,VERIFY_DELIVERY_PREFIX,OPERATOR_RETRY_REQUIRED_PREFIX,OPERATOR_RETRY_AUTHORIZED_PREFIX,
}=require('../src/scheduler');

test('negative delivery resolution fences the worker until authorized retry, even after edits, cooldown or stale claim',async t=>{
  const db=openDb(':memory:');
  const secret='only-fixture-session-secret-32-characters';
  const tokenKey=loadKey(crypto.randomBytes(32).toString('hex'),secret);
  db.exec("INSERT INTO users(id,email,password_hash) VALUES(1,'queue-fixture@example.invalid','fixture'),(2,'outsider@example.invalid','fixture');"
    +"INSERT INTO workspaces(id,name,owner_id) VALUES(1,'Synthetic recovery',1);"
    +"INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(1,1,'queue-fixture@example.invalid','owner','active');");
  const config={botToken:'123456789:fixture_only_channel_token_12345',chatId:'@queue_fixture'};
  db.prepare("INSERT INTO social_connections(workspace_id,connected_by,provider,platform,handle,status,access_token_enc,external_account_id) VALUES(1,1,'direct','Telegram Channel','@queue_fixture','connected',?,?)")
    .run(encryptToken(JSON.stringify(config),tokenKey),'7');
  const attempts=[];
  const upstream=async(raw,init)=>{
    const url=new URL(raw);
    assert.equal(url.hostname,'api.telegram.org');
    assert.equal(url.pathname.endsWith('/sendMessage'),true);
    assert.equal(init.method,'POST');
    attempts.push(JSON.parse(init.body).text);
    if (attempts.length===1)
      throw Object.assign(Error('Synthetic response timeout after handoff'),{name:'TimeoutError'});
    return Response.json({ok:true,result:{message_id:77331}});
  };
  const app=createApp(db,{jwtSecret:secret,fetchImpl:upstream});
  const server=await new Promise(resolve=>{
    const s=app.listen(0,'127.0.0.1',()=>resolve(s));
  });
  t.after(async()=>{await new Promise(done=>server.close(done));db.close();});
  const base='http://127.0.0.1:'+server.address().port;
  const now=new Date();
  const due=new Date(now.getTime()-5*60000).toISOString();
  const http=(method,url,body,user=1)=>fetch(base+url,{
    method,headers:{Authorization:'Bearer '+signToken({sub:user},secret),'Content-Type':'application/json'},
    ...(body===undefined?{}:{body:JSON.stringify(body)}),
  });
  const tick=()=>runOnce(db,{},now,{tokenKey,fetchImpl:upstream,lookupImpl:async()=>[{address:'149.154.167.220',family:4}],
    processPlugs:false,processAutomations:false,processWorkflows:false,pollRss:false,processDigests:false});
  const readDue=()=>duePosts(db,{},now,{tokenKey}).map(p=>p.id);
  const status=post=>db.prepare('SELECT status FROM posts WHERE id=?').get(post).status;
  const attempt=(post)=>db.prepare('SELECT * FROM publish_queue WHERE post_id=? ORDER BY id DESC LIMIT 1').get(post);
  const ageFailure=post=>{
    db.prepare("UPDATE publish_queue SET processed_at=strftime('%Y-%m-%d %H:%M:%f','now','-61 minutes') WHERE post_id=?").run(post);
    db.prepare("UPDATE posts SET updated_at=strftime('%Y-%m-%d %H:%M:%f','now','-62 minutes') WHERE id=?").run(post);
  };
  const create=async(text)=>{
    const res=await http('POST','/api/posts',{platform:'Telegram Channel',account:'@queue_fixture',text,
      status:'ready',date:due.slice(0,10),time:due.slice(11,16),timezone:'UTC'});
    assert.equal(res.status,201,await res.clone().text());
    return (await res.json()).id;
  };
  const post=await create('Synthetic scheduled note');
  const first=await tick();
  assert.equal(first.find(r=>r.postId===post)?.state,'failed',JSON.stringify(first));
  assert.equal(attempts.length,1);
  const held=attempt(post);
  assert.ok(held.detail.startsWith(VERIFY_DELIVERY_PREFIX));
  assert.equal((await tick()).length,0,'worker must leave original hold alone');
  const queueUrl='/api/queue?post_id='+post;
  const resolution='/api/queue/'+post+'/resolve-hold';
  const retry='/api/queue/'+post+'/retry';
  const preflight=await fetch(base+resolution,{method:'OPTIONS',headers:{
    Origin:'https://asaddev42.github.io','Access-Control-Request-Method':'POST',
    'Access-Control-Request-Headers':'authorization,content-type',
  }});
  assert.equal(preflight.status,204);
  const queue=async()=>(await http('GET',queueUrl)).json();
  assert.equal((await queue()).hold_resolution_schema,1);
  assert.equal((await queue()).queue[0].can_resolve_hold,true);

  const body={resolution:'confirmed_not_published',note:'Fixture checked and found no published post',expected_hold_id:held.id};
  const invalid=await http('POST',resolution,{...body,expected_hold_id:0});
  assert.equal(invalid.status,400);
  assert.equal((await invalid.json()).code,'INVALID_HOLD_ID');
  const stale=await http('POST',resolution,{...body,expected_hold_id:held.id+1});
  assert.equal(stale.status,409);
  assert.equal((await stale.json()).code,'DELIVERY_HOLD_CHANGED');
  const extra=Number(db.prepare("INSERT INTO publish_queue(user_id,post_id,due_at,state,detail) VALUES(1,?,?,'failed',?)")
    .run(post,held.due_at,VERIFY_DELIVERY_PREFIX+' Independent fictional attempt').lastInsertRowid);
  assert.ok((await queue()).queue.every(row=>!row.can_resolve_hold));
  const ambiguous=await http('POST',resolution,body);
  assert.equal(ambiguous.status,409);
  assert.equal((await ambiguous.json()).code,'DELIVERY_HOLD_CHANGED');
  db.prepare('DELETE FROM publish_queue WHERE id=?').run(extra);

  const done=await http('POST',resolution,body);
  assert.equal(done.status,200,await done.clone().text());
  assert.equal((await done.json()).can_retry,true);
  assert.ok(attempt(post).detail.startsWith(OPERATOR_RETRY_REQUIRED_PREFIX));
  const waiting=(await queue()).queue[0];
  assert.equal(waiting.operator_retry_required,true);
  assert.equal(waiting.can_retry,true);
  assert.doesNotMatch(waiting.detail,/operator-retry-required:/);
  assert.match(waiting.detail,/explicit retry/);
  ageFailure(post);
  assert.ok(!readDue().includes(post),'cooldown age does not release the post');
  assert.deepEqual(await tick(),[]);
  assert.equal(attempts.length,1);
  assert.equal((await http('PUT','/api/posts/'+post,{status:'draft'})).status,200);
  assert.equal((await http('PUT','/api/posts/'+post,{status:'ready',text:'Revised synthetic note',
    date:due.slice(0,10),time:new Date(now.getTime()-3*60000).toISOString().slice(11,16)})).status,200);
  assert.ok(!readDue().includes(post),'Draft → Ready and a new due schedule cannot release the gate');
  assert.deepEqual(await tick(),[]);
  const wrongUser=await http('POST',retry,{},2);
  assert.equal(wrongUser.status,404);
  assert.equal(attempt(post).state,'failed');
  assert.equal(attempts.length,1);

  // A historical negative record from an older server must remain equally safe.
  db.prepare("UPDATE publish_queue SET detail='Operator confirmed not published — Looked at the exact account' WHERE id=?").run(held.id);
  ageFailure(post);
  assert.equal((await queue()).queue[0].operator_retry_required,true);
  assert.deepEqual(await tick(),[]);
  const explicit=await http('POST',retry,{});
  assert.equal(explicit.status,200,await explicit.clone().text());
  assert.equal((await explicit.json()).cleared,1);
  assert.ok(attempt(post).detail.startsWith(OPERATOR_RETRY_AUTHORIZED_PREFIX));
  assert.equal((await queue()).queue[0].operator_retry_required,false);
  assert.equal((await queue()).queue[0].can_retry,false);
  const after=await tick();
  assert.equal(after.find(r=>r.postId===post)?.state,'published',JSON.stringify(after));
  assert.equal(status(post),'posted');
  assert.deepEqual(await tick(),[]);
  assert.deepEqual(attempts,['Synthetic scheduled note','Revised synthetic note']);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM publish_queue WHERE post_id=? AND state='published'").get(post).n,1);
  assert.match(db.prepare('SELECT detail FROM publish_queue WHERE id=?').get(held.id).detail,/Looked at the exact account/);

  // Normal failures still obey the one-hour cooldown. Simulate a gate installed
  // after due selection but before INSERT on the same production worker path.
  const ordinary=await create('Ordinary retry fixture');
  db.prepare("INSERT INTO publish_queue (user_id,post_id,due_at,state,detail,processed_at) VALUES(1,?,?,'failed','Provider declined before handoff',strftime('%Y-%m-%d %H:%M:%f','now'))")
    .run(ordinary,held.due_at);
  assert.ok(!readDue().includes(ordinary));
  ageFailure(ordinary);
  assert.ok(readDue().includes(ordinary));
  const normalPrepare=db.prepare.bind(db);
  let injected=false;
  db.prepare=(sql)=>{
    if (!injected && sql.includes('INSERT INTO publish_queue') && sql.includes('WHERE NOT EXISTS')) {
      injected=true;
      normalPrepare("INSERT INTO publish_queue(user_id,post_id,due_at,state,detail) VALUES(1,?,?,'failed',?)")
        .run(ordinary,held.due_at,OPERATOR_RETRY_REQUIRED_PREFIX+' Synthetic concurrent check');
    }
    return normalPrepare(sql);
  };
  try { assert.deepEqual(await tick(),[]); } finally { db.prepare=normalPrepare; }
  assert.equal(injected,true);
  assert.equal(status(ordinary),'ready');
  assert.equal(attempts.length,2);
});
