const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const {openDb}=require('../src/db');
const {createApp}=require('../src/app');
const {runOnce,karachiNowString}=require('../src/scheduler');

async function fixture(t){
  const db=openDb(':memory:');
  const nativeFetch=global.fetch;
  const app=createApp(db,{jwtSecret:randomBytes(32).toString('hex'),
    fetchImpl:async()=>{throw Error('App integration transport is not allowed in this fixture.');}});
  let server;
  await new Promise(resolve=>{server=app.listen(0,'127.0.0.1',resolve);});
  const base='http://127.0.0.1:'+server.address().port+'/api/';
  const transport='https://fixture.example.invalid/mcp';
  t.after(async()=>{global.fetch=nativeFetch; await new Promise(resolve=>server.close(resolve));db.close();});
  let token;
  const req=async(path,method='GET',data)=>{
    const response=await nativeFetch(base+path,{method,headers:{'Content-Type':'application/json',
      ...(token?{Authorization:'Bearer '+token}:{})},body:data===undefined?undefined:JSON.stringify(data)});
    return {status:response.status,data:await response.json()};
  };
  const registered=await req('auth/register','POST',{email:'scheduler-owner@example.invalid',
    name:'Test operator',password:'synthetic-publish-fixture-123'});
  assert.equal(registered.status,201);
  const userId=registered.data.user.id;
  token=registered.data.token;
  const workspace=(await req('workspaces')).data.workspaces[0].id;
  db.prepare(`INSERT INTO social_connections (workspace_id,connected_by,platform,provider,handle,status,external_account_id)
    VALUES (?,?,'Instagram','bulkpublish','@studio_fixture','connected','71')`).run(workspace,userId);
  const calls=[],hooks={};
  const responses={
    list_channels:[{id:71,platform:'instagram',handle:'@studio_fixture'}],
    create_post:{id:321,status:'draft'},
    publish_post:{id:321,status:'published'},
  };
  global.fetch=async(url,args)=>{
    assert.equal(String(url),transport,'scheduler must touch only the in-process mock');
    const {id,params}=JSON.parse(args.body);
    calls.push(params);
    const response=hooks[params.name]?await hooks[params.name](params):undefined;
    if(response instanceof Response)return response;
    return new Response(JSON.stringify({jsonrpc:'2.0',id,result:{content:[{
      type:'text',text:JSON.stringify(response??responses[params.name]),
    }]}}),{headers:{'Content-Type':'application/json'}});
  };
  const env={BULKPUBLISH_API_KEY:'fixture-only-in-process',BULKPUBLISH_OWNER_USER_ID:String(userId),
    BULKPUBLISH_API_URL:transport};
  const now=new Date(), future=new Date(now.getTime()+60*60*1000);
  const slot=at=>{const [date,time]=karachiNowString(at).split(' ');return {date,time,timezone:'Asia/Karachi'};};
  const ready=async(text='Ready caption')=>{
    const saved=await req('posts','POST',{platform:'Instagram',account:'@studio_fixture',text,
      status:'ready',...slot(new Date(now.getTime()-60000))});
    assert.equal(saved.status,201,saved.data.error);
    return saved.data.id;
  };
  const read=id=>db.prepare('SELECT * FROM posts WHERE id=?').get(id);
  const queue=id=>db.prepare('SELECT state,detail FROM publish_queue WHERE post_id=? ORDER BY id').all(id);
  return {req,calls,hooks,ready,read,queue,tick:(at=now)=>runOnce(db,env,at),future,slot};
}

for(const scenario of ['return to Draft','edit caption','reschedule']){
  test('preparation is abandoned when owner chooses '+scenario,async t=>{
    const x=await fixture(t);
    const id=await x.ready();
    const patch=scenario==='return to Draft'?{status:'draft'}:scenario==='edit caption'
      ?{text:'Only the reviewed updated caption'}:x.slot(x.future);
    x.hooks.create_post=async()=>{
      const edited=await x.req('posts/'+id,'PUT',patch);
      assert.equal(edited.status,200,edited.data.error);
    };
    const result=await x.tick();
    assert.deepEqual(x.calls.map(c=>c.name),['list_channels','create_post']);
    assert.equal(result[0].state,'skipped');
    assert.match(result[0].detail,/no publish request was sent/i);
    assert.equal(x.read(id).status,patch.status??'ready');
    if(patch.time)assert.equal(x.read(id).time,patch.time);
    if(patch.text)assert.equal(x.read(id).text,patch.text);
    assert.deepEqual(x.queue(id),[],'an unsubmitted preparation does not count as an attempt');
    delete x.hooks.create_post;
    if(scenario==='return to Draft')assert.deepEqual(await x.tick(x.future),[]);
    else{
      if(scenario==='reschedule')assert.deepEqual(await x.tick(),[]);
      const sent=await x.tick(scenario==='reschedule'?x.future:undefined);
      assert.deepEqual(sent.map(o=>o.state),['published']);
      assert.equal(x.read(id).status,'posted');
      if(patch.text)assert.equal(x.calls.filter(c=>c.name==='create_post').at(-1).arguments.content,patch.text);
      assert.deepEqual(await x.tick(x.future),[]);
    }
    assert.equal(x.calls.filter(c=>c.name==='publish_post').length,scenario==='return to Draft'?0:1);
  });
}

test('a pre-send failure can retry; a pending receipt stays Ready and held',async t=>{
  const x=await fixture(t);
  const id=await x.ready('Independent receipt check');
  let created=false;
  x.hooks.create_post=()=>created?{id:501,status:'draft'}:new Response('fixture unavailable',{status:503});
  assert.deepEqual((await x.tick()).map(o=>o.state),['failed']);
  assert.equal(x.read(id).status,'ready');
  const first=(await x.req('queue?post_id='+id)).data.queue[0];
  assert.equal(first.can_retry,true);
  assert.equal(first.verification_required,false);
  assert.equal((await x.req('queue/'+id+'/retry','POST',{})).status,200);
  created=true;
  x.hooks.publish_post=()=>({id:501,status:'pending'});
  assert.deepEqual((await x.tick()).map(o=>o.state),['failed']);
  assert.equal(x.read(id).status,'ready');
  const held=(await x.req('queue?post_id='+id)).data.queue[0];
  assert.equal(held.can_retry,false);
  assert.equal(held.verification_required,true);
  assert.equal((await x.req('queue/'+id+'/retry','POST',{})).status,409);
  assert.deepEqual(await x.tick(x.future),[]);
  assert.equal(x.calls.filter(c=>c.name==='publish_post').length,1);
});
