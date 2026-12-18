const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

test('Private support history is exact, idempotent, account-scoped, and durable', async (t) => {
  const dir=mkdtempSync(join(tmpdir(),'omni-support-fixture-'));
  const file=join(dir,'support.sqlite');
  const secret='synthetic-support-session-only-for-local-test';
  const password='synthetic-fixture-password-not-a-real-credential';
  const intake='/api/support/tickets';
  const support={staff_available:false,viewer_is_staff:false,notifications_available:false};
  let db,server,base,externalCalls=0;
  const open=async()=>{
    db=openDb(file);
    server=createApp(db,{jwtSecret:secret,registrationOpen:true,
      fetchImpl:async()=>{externalCalls++;throw Error('Outbound is not allowed for this local fixture.');}})
      .listen(0,'127.0.0.1');
    await new Promise(resolve=>server.once('listening',resolve));
    base='http://127.0.0.1:'+server.address().port;
  };
  const close=async()=>{
    if(server){await new Promise(resolve=>server.close(resolve));server=null;}
    if(db){db.close();db=null;}
  };
  t.after(async()=>{await close();rmSync(dir,{recursive:true,force:true});});
  await open();
  const call=async(method,path,{token,payload,key}={})=>{
    const response=await fetch(base+path,{method,headers:{...(token?{authorization:'Bearer '+token}:{}),
      ...(payload?{'content-type':'application/json'}:{}),...(key?{'idempotency-key':key}:{})},
      body:payload===undefined?undefined:JSON.stringify(payload)});
    return {status:response.status,data:await response.json(),cache:response.headers.get('cache-control')};
  };
  const register=async(local)=>{
    const email=local+'@example.invalid';
    const r=await call('POST','/api/auth/register',{payload:{email,password,name:local}});
    assert.equal(r.status,201);
    return {email,token:r.data.token};
  };
  await t.test('requires sign-in; opens the new migration after delivery receipts',async()=>{
    assert.equal((await call('GET',intake)).status,401);
    assert.equal((await call('POST',intake,{payload:{},key:randomUUID()})).status,401);
    assert.equal(db.prepare('PRAGMA user_version').get().user_version,42);
    assert.ok(db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name='publish_delivery_receipts'").get());
  });
  const owner=await register('fixture-requester'),admin=await register('fixture-team-admin'),
    unrelated=await register('fixture-non-member');
  const w=await call('GET','/api/workspaces',{token:owner.token});
  const ws=w.data.workspaces[0].id;
  const invite=await call('POST','/api/workspaces/'+ws+'/invite',{token:owner.token,payload:{email:admin.email,role:'admin',replace:false}});
  assert.equal(invite.status,201);
  assert.equal((await call('POST','/api/workspaces/'+ws+'/accept',{token:admin.token,payload:{token:invite.data.invite_token}})).status,200);
  const key=randomUUID();
  const payload={category:'connections',subject:'Synthetic missing channel label',message:'Here is a fictional report.\nIt contains no client data.'};
  let receipt;
  await t.test('validates before recording and never accepts additional private metadata',async()=>{
    for(const bad of [{...payload,category:'unknown'},{...payload,subject:'\u200B'},{...payload,message:' '},
      {...payload,subject:'Line\nBreak'},{...payload,subject:'a'.repeat(121)},{...payload,message:'m'.repeat(4001)},
      {...payload,workspace_id:ws},{...payload,diagnostics:{record:'not accepted'}}]){
      assert.equal((await call('POST',intake,{token:owner.token,payload:bad,key:randomUUID()})).status,400);
    }
    assert.equal((await call('POST',intake,{token:owner.token,payload})).status,400);
    assert.equal((await call('POST',intake,{token:owner.token,payload,key:'not-a-uuid'})).status,400);
    const empty=await call('GET',intake,{token:owner.token});
    assert.deepEqual(empty.data,{tickets:[],support});
  });
  await t.test('records once, returns exact reference when normal retry overlaps, no fictitious notification',async()=>{
    const submitted=await Promise.all([0,1].map(()=>call('POST',intake,{token:owner.token,payload,key})));
    assert.deepEqual(submitted.map(x=>x.status).sort(),[200,201]);
    const [first,second]=submitted;
    assert.equal(first.cache,'no-store');
    assert.deepEqual(first.data,second.data);
    receipt=first.data.ticket;
    assert.match(receipt.reference,/^[0-9a-f-]{36}$/);
    assert.deepEqual(first.data.support,support);
    assert.equal(receipt.status,'recorded');
    assert.deepEqual([receipt.category,receipt.subject,receipt.message],[payload.category,payload.subject,payload.message]);
    assert.equal((await call('POST',intake,{token:owner.token,payload:{...payload,message:'Different report text'},key})).status,409);
    const list=await call('GET',intake,{token:owner.token});
    assert.equal(list.data.tickets.length,1);
    assert.ok(!Object.hasOwn(list.data.tickets[0],'message'));
    assert.ok(!Object.hasOwn(list.data.tickets[0],'user_id'));
  });
  await t.test('the same workspace admin and unrelated account only see their own history',async()=>{
    const path=intake+'/'+receipt.reference;
    for(const account of [admin,unrelated]){
      assert.deepEqual((await call('GET',intake,{token:account.token})).data,{tickets:[],support});
      const hidden=await call('GET',path,{token:account.token});
      const missing=await call('GET',intake+'/'+randomUUID(),{token:account.token});
      assert.equal(hidden.status,404);
      assert.deepEqual(hidden,missing);
    }
    const own=await call('GET',path,{token:owner.token});
    assert.deepEqual(own.data,{ticket:receipt,support});
    assert.equal(own.cache,'no-store');
    assert.equal((await call('GET',intake+'?workspace_id='+ws,{token:owner.token})).status,400);
    assert.equal((await call('GET',intake+'?email='+unrelated.email,{token:owner.token})).status,400);
  });
  await t.test('survives a restart; deletion of the account erases its own records without notifying anyone',async()=>{
    await close();await open();
    const again=await call('GET',intake+'/'+receipt.reference,{token:owner.token});
    assert.deepEqual(again.data,{ticket:receipt,support});
    const retried=await call('POST',intake,{token:owner.token,payload,key});
    assert.equal(retried.status,200);
    assert.deepEqual(retried.data,{ticket:receipt,support});
    assert.equal((await call('DELETE','/api/auth/me',{token:owner.token,payload:{password}})).status,200);
    assert.equal(db.prepare('SELECT COUNT(*) AS total FROM support_tickets').get().total,0);
    assert.equal((await call('GET',intake,{token:owner.token})).status,401);
    assert.equal(externalCalls,0);
  });
});
