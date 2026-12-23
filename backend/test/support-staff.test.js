const test = require('node:test');
const assert = require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {openDb}=require('../src/db');
const {createApp}=require('../src/app');

test('Explicit support operators can reply and close privately; only requester can reopen',async t=>{
  const filename=mkdtempSync(join(tmpdir(),'omni-staff-fixture-'));
  const secret='local-fictional-staff-session-for-test';
  const password='synthetic-not-a-real-account-password';
  const ownerPath='/api/support/tickets',staffPath='/api/support/staff/tickets';
  let db,server,base,outbound=0;
  const open=async supportOperatorIds=>{
    db=openDb(join(filename,'support.sqlite'));
    server=createApp(db,{jwtSecret:secret,registrationOpen:true,supportOperatorIds,
      fetchImpl:async()=>{outbound++;throw Error('No external fixture access');}}).listen(0,'127.0.0.1');
    await new Promise(resolve=>server.once('listening',resolve));
    base='http://127.0.0.1:'+server.address().port;
  };
  const close=async()=>{
    if(server){await new Promise(resolve=>server.close(resolve));server=null;}
    if(db){db.close();db=null;}
  };
  t.after(async()=>{await close();rmSync(filename,{recursive:true,force:true});});
  const req=async(method,path,token,payload,key)=>{
    const r=await fetch(base+path,{method,headers:{...(token?{authorization:'Bearer '+token}:{}),
      ...(key?{'idempotency-key':key}:{}),...(payload?{'content-type':'application/json'}:{})},
      body:payload===undefined?undefined:JSON.stringify(payload)});
    return {status:r.status,data:await r.json(),cache:r.headers.get('cache-control')};
  };
  const account=async label=>{
    const email=label+'@example.invalid';
    const r=await req('POST','/api/auth/register',null,{email,name:label,password});
    assert.equal(r.status,201);
    return {email,token:r.data.token,id:r.data.user.id};
  };
  const create=async a=>req('POST',ownerPath,a.token,
    {category:'publishing',subject:'Fictional test help',message:'A synthetic report for this local fixture only.'},randomUUID());

  await open([]);
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,47);
  const actor=await account('fixture-support-customer'),operator=await account('fixture-support-operator'),
    admin=await account('fixture-support-workspace-admin'),separate=await account('fixture-support-unrelated');
  const ws=(await req('GET','/api/workspaces',actor.token)).data.workspaces[0].id;
  const invitation=await req('POST','/api/workspaces/'+ws+'/invite',actor.token,{email:admin.email,role:'admin',replace:false});
  assert.equal(invitation.status,201);
  assert.equal((await req('POST','/api/workspaces/'+ws+'/accept',admin.token,{token:invitation.data.invite_token})).status,200);
  const started=await create(actor);
  assert.equal(started.status,201);
  const ref=started.data.ticket.reference,ownerUrl=ownerPath+'/'+ref,staffUrl=staffPath+'/'+ref;
  assert.equal(started.data.ticket.state,'open');
  assert.equal(started.data.ticket.revision,0);
  assert.deepEqual(started.data.support,{staff_available:false,viewer_is_staff:false,notifications_available:false});
  assert.equal((await req('GET',staffPath,operator.token)).status,404);
  assert.equal((await req('POST',ownerUrl+'/replies',actor.token,{revision:0,message:'No operator yet'},randomUUID())).status,409);

  await close();await open([operator.id,'invalid']);
  assert.equal((await req('GET',staffPath,operator.token)).status,404,'Malformed installation allowlist must fail closed');
  await close();await open([operator.id]);
  const allowed=await req('GET',staffPath,operator.token);
  assert.deepEqual(allowed.data.support,{staff_available:true,viewer_is_staff:true,notifications_available:false});
  assert.equal(allowed.data.tickets[0].reference,ref);
  assert.ok(!Object.hasOwn(allowed.data.tickets[0],'user_id'));
  assert.ok(!Object.hasOwn(allowed.data.tickets[0],'message'));
  for(const x of [actor,admin,separate]){
    assert.equal((await req('GET',staffPath,x.token)).status,403);
    assert.equal((await req('POST',staffUrl+'/replies',x.token,{revision:0,message:'ordinary account'},randomUUID())).status,403);
  }
  assert.equal((await req('GET',ownerUrl,separate.token)).status,404);
  assert.equal((await req('GET',ownerUrl,admin.token)).status,404);
  assert.equal((await req('GET',ownerUrl,operator.token)).status,404);
  assert.equal((await req('GET',staffUrl,operator.token)).data.ticket.message,started.data.ticket.message);

  const staffKey=randomUUID(),reply={revision:0,message:'An operator replied privately in the fixture.'};
  const duplicate=await Promise.all([0,1].map(()=>req('POST',staffUrl+'/replies',operator.token,reply,staffKey)));
  assert.deepEqual(duplicate.map(r=>r.status).sort(),[200,201]);
  const sent=duplicate.find(r=>r.status===201);
  assert.deepEqual(duplicate[0].data,duplicate[1].data);
  assert.equal(sent.cache,'no-store');
  assert.deepEqual(sent.data.event,{type:'reply',actor:'staff',message:reply.message,created_at:sent.data.event.created_at,revision:1});
  assert.equal(sent.data.ticket.revision,1);
  assert.equal((await req('POST',staffUrl+'/replies',operator.token,{...reply,message:'Different staff text'},staffKey)).status,409);
  const seen=await req('GET',ownerUrl,actor.token);
  assert.deepEqual(seen.data.ticket.thread,[sent.data.event]);
  assert.equal(seen.data.support.viewer_is_staff,false);

  const closePayload={revision:1},closed=await req('POST',staffUrl+'/close',operator.token,closePayload,randomUUID());
  assert.equal(closed.status,201);
  assert.equal(closed.data.ticket.state,'closed');
  assert.equal(closed.data.event.type,'closed');
  const repeatedReply=await req('POST',staffUrl+'/replies',operator.token,reply,staffKey);
  assert.equal(repeatedReply.status,200);
  assert.deepEqual(repeatedReply.data.event,sent.data.event);
  assert.equal(repeatedReply.data.ticket.state,'closed');
  assert.equal((await req('POST',ownerUrl+'/replies',actor.token,{revision:2,message:'Cannot reply to closed'},randomUUID())).status,409);
  assert.equal((await req('POST',ownerUrl+'/reopen',actor.token,{revision:1},randomUUID())).status,409);
  const reopened=await req('POST',ownerUrl+'/reopen',actor.token,{revision:2},randomUUID());
  assert.equal(reopened.status,201);
  assert.equal(reopened.data.ticket.state,'open');
  assert.equal(reopened.data.event.actor,'customer');
  const friendly=await req('POST',ownerUrl+'/replies',actor.token,{revision:3,message:'Thanks, more context.'},randomUUID());
  assert.equal(friendly.status,201);
  assert.equal(friendly.data.event.actor,'customer');
  assert.deepEqual(friendly.data.ticket.thread.map(e=>e.type),['reply','closed','reopened','reply']);
  const ownOperator=await create(operator);
  assert.equal(ownOperator.status,201);
  assert.equal((await req('POST',staffPath+'/'+ownOperator.data.ticket.reference+'/close',operator.token,{revision:0},randomUUID())).status,404);

  await close();await open([]);
  const history=await req('GET',ownerUrl,actor.token);
  assert.equal(history.data.ticket.revision,4);
  assert.deepEqual(history.data.ticket.thread,friendly.data.ticket.thread);
  assert.equal(history.data.support.staff_available,false);
  assert.equal((await req('GET',staffPath,operator.token)).status,404);
  assert.equal((await req('POST',ownerUrl+'/replies',actor.token,{revision:4,message:'Still no active operator'},randomUUID())).status,409);
  assert.equal((await req('DELETE','/api/auth/me',operator.token,{password})).status,200);
  assert.deepEqual((await req('GET',ownerUrl,actor.token)).data.ticket.thread,friendly.data.ticket.thread);
  assert.equal(db.prepare("SELECT COUNT(*) AS total FROM support_ticket_events WHERE actor='staff' AND actor_user_id IS NULL").get().total,2);
  assert.equal((await req('DELETE','/api/auth/me',actor.token,{password})).status,200);
  assert.equal(db.prepare('SELECT COUNT(*) AS total FROM support_ticket_events').get().total,0);
  assert.equal(outbound,0);
});

test('Staff IDs must exist at startup; environment opt-in survives an actual v39 support migration',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'omni-staff-migration-'));
  const file=join(dir,'v39.sqlite'),key=randomUUID();
  const jwtSecret='synthetic-support-v39-migration-fixture';
  let db,server,base;
  const open=async config=>{
    db=openDb(file);
    server=createApp(db,{jwtSecret,registrationOpen:true,env:config}).listen(0,'127.0.0.1');
    await new Promise(resolve=>server.once('listening',resolve));
    base='http://127.0.0.1:'+server.address().port;
  };
  const close=async()=>{
    if(server){await new Promise(resolve=>server.close(resolve));server=null;}
    if(db){db.close();db=null;}
  };
  t.after(async()=>{await close();rmSync(dir,{recursive:true,force:true});});
  async function req(method,path,token,data){
    const response=await fetch(base+path,{method,
      headers:{...(token?{authorization:'Bearer '+token}:{}),...(data?{'content-type':'application/json'}:{})},
      body:data?JSON.stringify(data):undefined});
    return {status:response.status,data:await response.json()};
  }
  await open({OMNI_SUPPORT_OPERATOR_IDS:'1'});
  const fake=await req('POST','/api/auth/register',null,{
    email:'synthetic-v39@example.invalid',password:'not-a-live-account-password',name:'Synthetic requester'
  });
  assert.equal(fake.status,201);
  const {user,token}=fake.data;
  assert.equal(user.id,1);
  assert.equal((await req('GET','/api/support/staff/tickets',token)).status,404,
    'ID requested before registration is not promoted at runtime');

  const customer=await req('POST','/api/auth/register',null,{
    email:'synthetic-customer@example.invalid',password:'another-synthetic-password',name:'Synthetic reporter'
  });
  assert.equal(customer.status,201);
  // Take this disposable file back to the exact support schema immediately before v40.
  db.exec(`DROP TRIGGER team_required_insert_guard; DROP TRIGGER team_required_update_guard;
    DROP TRIGGER team_required_clear_receipt; DROP TRIGGER team_required_comment_dm_guard;
    DROP TRIGGER team_required_comment_dm_receipt; DROP TRIGGER team_required_media_files_guard;
    DROP TRIGGER team_required_media_files_receipt; DROP VIEW team_required_approval_counts;
    ALTER TABLE posts DROP COLUMN required_review_version; ALTER TABLE workspaces DROP COLUMN requires_two_reviewers;
    DROP TABLE funnel_leads; DROP TABLE funnel_visits; DROP TABLE funnel_files; DROP TABLE funnel_sites; DROP TABLE public_bio; DROP TABLE team_review_opinions; DROP TABLE support_ticket_events;
    ALTER TABLE support_tickets DROP COLUMN revision;
    ALTER TABLE support_tickets DROP COLUMN state;
    PRAGMA user_version=39;`);
  db.prepare(`INSERT INTO support_tickets
    (user_id,idempotency_sha256,reference,category,subject,message,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?)`).run(customer.data.user.id,'1'.repeat(64),key,'other','Existing private report',
      'Previously recorded synthetic text','2026-01-01T00:00:00Z','2026-01-01T00:00:00Z');
  await close();
  await open({OMNI_SUPPORT_OPERATOR_IDS:'1'});
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,47);
  const privateHistory=await req('GET','/api/support/tickets/'+key,customer.data.token);
  assert.equal(privateHistory.status,200);
  assert.equal(privateHistory.data.ticket.status,'recorded');
  assert.equal(privateHistory.data.ticket.state,'open');
  assert.equal(privateHistory.data.ticket.revision,0);
  assert.deepEqual(privateHistory.data.ticket.thread,[]);
  assert.equal(privateHistory.data.ticket.message,'Previously recorded synthetic text');
  assert.deepEqual(privateHistory.data.support,{staff_available:true,viewer_is_staff:false,notifications_available:false});
  const operatorList=await req('GET','/api/support/staff/tickets',token);
  assert.equal(operatorList.status,200);
  assert.equal(operatorList.data.tickets[0].reference,key);
  assert.equal(operatorList.data.next_offset,null);
  assert.deepEqual((await req('GET','/api/support/staff/tickets?offset=1',token)).data.tickets,[]);
  const removal=await req('DELETE','/api/auth/me',token,{password:'not-a-live-account-password'});
  assert.equal(removal.status,200);
  await close();
  await open({OMNI_SUPPORT_OPERATOR_IDS:'1'});
  const replacement=await req('POST','/api/auth/register',null,{
    email:'replacement@example.invalid',password:'replacement-fake-password',name:'Non-operator after deletion'
  });
  assert.equal(replacement.status,201);
  assert.ok(replacement.data.user.id>customer.data.user.id);
  assert.equal((await req('GET','/api/support/staff/tickets',replacement.data.token)).status,404);
});
