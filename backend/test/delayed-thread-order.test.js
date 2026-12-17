'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../src/db');
const { createJobStore } = require('../src/job-store');
const { enqueuePostPublishWorkflowJobs, processWorkflowJobs, VERIFY_DELIVERY_PREFIX } = require('../src/scheduler');
const rootId = 'a'.repeat(64);
const eventId = n => String(n + 1).padStart(64, '0');
const anchor = Date.parse('2026-12-17T08:00:00Z');
const atSeconds = seconds => new Date(anchor + seconds * 1000);
function fixture(t) {
  const db = openDb(':memory:');
  t.after(() => db.close());
  db.exec(`INSERT INTO users(id,email,password_hash) VALUES(1,'thread@example.invalid','fixture');
    INSERT INTO workspaces(id,name,owner_id) VALUES (1,'Synthetic thread',1);
    INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES (1,1,'thread@example.invalid','owner','active');
    INSERT INTO posts(id,user_id,workspace_id,status,platform,account,text,date,time,thread_delay_minutes,thread_items)
      VALUES(1,1,1,'posted','Nostr','@fixture','Root fixture','2026-12-17','08:00',1,'["First reply","Second reply","Third reply"]');`);
  const post = db.prepare('SELECT * FROM posts WHERE id=1').get();
  const jobs = enqueuePostPublishWorkflowJobs(db, post, {provider_post_id:rootId}, atSeconds(0)).threadJobs;
  const store = createJobStore(db);
  const read = idx => store.listJobs({workspaceId:1}).jobs.find(job=>job.id===jobs[idx].id);
  const tick = (seconds, threadDispatcher) => processWorkflowJobs(db, {}, atSeconds(seconds), {
    workerId: 'thread-fixture', threadDispatcher,
    fetchImpl() { throw new Error('No provider network permitted'); },
    transport() { throw new Error('No relay traffic permitted'); },
  });
  return {db,jobs,store,read,tick};
}

test('An overdue delayed thread passes exact preceding receipts and preserves the original root',async t=>{
  const {read,tick} = fixture(t);
  const calls=[];
  await tick(240, job=>{
    calls.push([job.payload.item_index,job.payload.root_provider_post_id,job.payload.parent_provider_post_id]);
    return {state:'published',provider_post_id:eventId(job.payload.item_index)};
  });
  assert.deepEqual(calls,[[0,rootId,rootId],[1,rootId,eventId(0)],[2,rootId,eventId(1)]]);
  assert.equal(read(2).result.provider_post_id,eventId(2));
});

test('Retry then unresolved acknowledgement cannot move siblings or spend their retry budget',async t=>{
  const {read,tick,store} = fixture(t);
  const calls=[];
  const failure = job => {
    const {item_index:index}=job.payload;
    calls.push(index);
    if (index !== 0) return {state:'published',provider_post_id:eventId(index)};
    return {state:'failed',detail:calls.length===1 ? 'Known pre-submit failure' : VERIFY_DELIVERY_PREFIX+' No receipt'};
  };
  await tick(240,failure);
  assert.deepEqual(calls,[0]);
  assert.equal(read(1).attempt,0);
  assert.equal(read(2).attempt,0);
  await tick(310,failure);
  assert.equal(read(0).state,'verify_hold');
  for (let i=0;i<7;i++) await tick(380+i*70,failure);
  assert.deepEqual(calls,[0,0]);
  assert.equal(read(1).state,'pending');
  assert.equal(read(2).state,'pending');
  assert.equal(read(1).attempt,0);
  assert.equal(read(2).attempt,0);
  store.resolveVerification(read(0).id,{state:'completed',result:{state:'published',provider_post_id:eventId(0)},
    nowIso:atSeconds(900).toISOString()});
  const resumes=[];
  await tick(960,job=>{
    resumes.push(job.payload.parent_provider_post_id);
    return {state:'published',provider_post_id:eventId(job.payload.item_index)};
  });
  assert.deepEqual(resumes,[eventId(0),eventId(1)]);
});

test('An earlier manual completion never becomes a substitute parent for later automatic replies',async t=>{
  const {read,tick} = fixture(t);
  const calls=[];
  await tick(240,job=>{
    calls.push(job.payload.item_index);
    return {state:'copy_paste',detail:'Manual review needed'};
  });
  assert.deepEqual(calls,[0]);
  assert.equal(read(2).result.state,'copy_paste');
  assert.match(read(2).result.detail,/previous reply/i);
  assert.match(read(2).result.detail,/no reply was sent/i);
});

test('An expired elected worker with a persisted submission marker cannot resubmit; later jobs keep their budget',async t=>{
  const {read,store,tick,jobs} = fixture(t);
  const [leased]=store.claimDue({workerId:'crashed',limit:1,leaseMs:1000,nowIso:atSeconds(60).toISOString()});
  assert.equal(leased.id,jobs[0].id);
  assert.equal(store.markThreadDispatchStarted(leased.id,'crashed',{
    attempt:leased.attempt,reason:VERIFY_DELIVERY_PREFIX+' Relay acceptance unconfirmed',nowIso:atSeconds(60).toISOString(),
  }).ok,true);
  assert.equal(read(0).state,'leased');
  assert.equal(read(0).verify_hold,true);
  const calls=[];
  const result=await tick(240,job=>{calls.push(job.id);return {state:'published',provider_post_id:eventId(0)};});
  assert.equal(result.reclaimedInfo.held,1);
  assert.deepEqual(calls,[]);
  assert.equal(read(0).state,'verify_hold');
  assert.equal(read(1).attempt,0);
  assert.equal(read(2).attempt,0);
  store.moveToDeadLetter(leased.id,null,'Operator concluded earlier reply cannot be verified',atSeconds(270).toISOString());
  await tick(310,job=>{calls.push(job.id);return {state:'published',provider_post_id:eventId(0)};});
  assert.deepEqual(calls,[]);
  assert.equal(read(1).result.state,'copy_paste');
  assert.equal(read(2).result.state,'copy_paste');
});

test('A transport failure after the marker is not retried even when the adapter throws',async t=>{
  const {read,tick}=fixture(t);
  const calls=[];
  await tick(240,(job,_source,mark)=>{
    calls.push(job.payload.item_index);
    mark();
    assert.equal(read(0).verify_hold,true);
    throw new Error('Synthetic loss of response after marker');
  });
  assert.deepEqual(calls,[0]);
  assert.equal(read(0).state,'verify_hold');
  await tick(420,job=>{calls.push(job.payload.item_index);});
  assert.deepEqual(calls,[0]);
  assert.equal(read(1).attempt,0);
});

test('A purported success with no exact event receipt remains unverified and cannot release a later reply',async t=>{
  const {read,tick}=fixture(t);
  const calls=[];
  await tick(240,job=>{
    calls.push(job.payload.item_index);
    return {state:'published',provider_post_id:rootId};
  });
  assert.deepEqual(calls,[0]);
  assert.equal(read(0).state,'verify_hold');
  assert.equal(read(0).result,null);
  assert.equal(read(1).attempt,0);
});

test('A save failure after accepted transport cannot fall through to automatic retry',async t=>{
  const {db,read,store, jobs}=fixture(t);
  const calls=[];
  await processWorkflowJobs(db,{},atSeconds(240),{
    workerId:'failure-fixture',
    jobStore:{ ...store, complete(id,...args) {
      if (id===jobs[0].id) throw new Error('Synthetic receipt save failure');
      return store.complete(id,...args);
    }},
    threadDispatcher(job,_source,mark){
      calls.push(job.payload.item_index);
      mark();
      return {state:'published',provider_post_id:eventId(0)};
    },
  });
  assert.deepEqual(calls,[0]);
  assert.equal(read(0).state,'verify_hold');
  assert.match(read(0).last_error,/could have reached a relay/i);
  assert.equal(read(1).attempt,0);
});
