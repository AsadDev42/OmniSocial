const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { openDb, MIGRATIONS } = require('../src/db');
const { historicalDb } = require('./historical-db-fixture');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');
const { runOnce, zonedToday } = require('../src/scheduler');

function seed(db) {
  db.exec(`INSERT INTO users(email,password_hash)
    VALUES ('repeat-owner@example.invalid','fixture'),('repeat-viewer@example.invalid','fixture'),('repeat-other@example.invalid','fixture');
    INSERT INTO workspaces(name,owner_id) VALUES ('Repeat QA',1);
    INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES
      (1,1,'repeat-owner@example.invalid','owner','active'),(1,2,'repeat-viewer@example.invalid','viewer','active');`);
}
async function apiFixture(t) {
  const db = openDb(':memory:');
  seed(db);
  const secret = 'synthetic-repeat-test-secret';
  const server = await new Promise(resolve => {
    const app = createApp(db,{jwtSecret:secret});
    const node = app.listen(0,'127.0.0.1',()=>resolve(node));
  });
  t.after(async () => {
    await new Promise(resolve => {server.close(resolve);server.closeAllConnections();});
    db.close();
  });
  const call = async (endpoint,body,uid=1,method=body===undefined?'GET':'POST') => {
    const response = await fetch('http://127.0.0.1:'+server.address().port+'/api/'+endpoint,{
      method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+signToken({sub:uid},secret)},
      body:JSON.stringify(body)
    });
    return {status:response.status,body:await response.json()};
  };
  return {db,call};
}
const addDays = (db, date, n) => db.prepare("SELECT date(?,?) d").get(date, '+'+n+' days').d;
const base = {platform:'Instagram',account:'@repeat_fixture',text:'Save for a limited campaign',recycle:7,timezone:'UTC'};

test('migration 28 preserves legacy cadence and receipt fields, then reopens without changing rows', () => {
  const folder=mkdtempSync(join(tmpdir(),'omni-repeat-expiry-'));
  try {
    const file=join(folder,'qa.sqlite');
    const beforeExpiry=MIGRATIONS.findIndex(sql=>sql.includes('ADD COLUMN recycle_until'));
    assert.ok(beforeExpiry>=27);
    let db=historicalDb(file,beforeExpiry);
    db.exec("INSERT INTO users(email,password_hash) VALUES ('legacy@example.invalid','fixture');"+
      "INSERT INTO posts(user_id,platform,text,status,recycle) VALUES (1,'Instagram','Legacy scheduled series','draft',14);");
    db.close();
    for(let i=0;i<2;i++){
      db=openDb(file);
      try {
        const row=db.prepare("SELECT text,status,recycle,recycle_until FROM posts WHERE id=1").get();
        assert.equal(db.prepare('PRAGMA user_version').get().user_version,MIGRATIONS.length);
        assert.deepEqual({...row},{text:'Legacy scheduled series',status:'draft',recycle:14,recycle_until:''});
        assert.ok(db.prepare('SELECT youtube_title FROM posts WHERE id=1').get());
      }finally{db.close();}
    }
  }finally{rmSync(folder,{recursive:true,force:true});}
});

test('REST persists the inclusive date, rejects invalid and stale values, excludes other owners and stops safely', async t => {
  const {db,call}=await apiFixture(t);
  const today=zonedToday('UTC'), end=addDays(db,today,7), last=addDays(db,today,6);
  for(const change of [{recycle_until:'2027-02-29'},{recycle_until:null},{recycle_until:'2027/03/03'},{recycle:0,recycle_until:end}]){
    assert.equal((await call('posts',{...base,...change})).status,400);
  }
  const created=await call('posts',{...base,recycle_until:end,workspace_id:1});
  assert.equal(created.status,201,JSON.stringify(created.body));
  const id=created.body.id;
  assert.equal(created.body.recycle_until,end);
  assert.equal((await call('posts/'+id,{text:'Updated campaign'},1,'PUT')).body.recycle_until,end);
  const request={action:'draft',date:end,recycle_until:end};
  assert.equal((await call('posts/'+id+'/repeat',request,2)).status,403);
  assert.equal((await call('posts/'+id+'/repeat',request,3)).status,404);
  assert.equal((await call('posts/'+id,{recycle_until:last},2,'PUT')).status,403);
  const copy=await call('posts/'+id+'/repeat',request);
  assert.equal(copy.status,201,JSON.stringify(copy.body));
  assert.deepEqual([copy.body.post.date,copy.body.post.recycle_until,copy.body.post.status,copy.body.post.workspace_id],
    [end,end,'draft',1]);
  assert.equal((await call('posts/'+id+'/repeat',request)).body.created,false);
  assert.equal((await call('posts/'+id,{recycle_until:last},1,'PUT')).body.recycle_until,last);
  assert.equal((await call('posts/'+id+'/repeat',request)).status,409);
  const expired=await call('posts/'+id+'/repeat',{action:'draft',date:end,recycle_until:last});
  assert.equal(expired.status,409);
  assert.equal(expired.body.code,'repeat_ended');
  const stopped=await call('posts/'+id+'/repeat',{action:'stop'});
  assert.equal(stopped.status,200);
  assert.deepEqual([stopped.body.post.recycle,stopped.body.post.recycle_until],[0,'']);
  const savedCopy=db.prepare('SELECT recycle_until,status FROM posts WHERE id=?').get(copy.body.post.id);
  assert.deepEqual({...savedCopy},{recycle_until:end,status:'draft'});
  assert.equal(db.prepare('SELECT count(*) n FROM publish_queue').get().n,0);
});

test('Personal Sync preserves cutoff, rejects old and incomplete clients, and leaves unrelated records untouched', async t => {
  const {db,call}=await apiFixture(t);
  const date=addDays(db,zonedToday('UTC'),7);
  const saved=(await call('posts',{...base,recycle_until:date})).body;
  assert.ok(saved.id);
  assert.equal((await call('health')).body.post_repeat_schema,1);
  const loaded=(await call('sync')).body;
  assert.equal(loaded.post_repeat_schema,1);
  assert.equal(loaded.posts[0].recycle_until,date);
  const attempt={base_version:loaded.sync_version,posts:[{...base,server_id:saved.id}]};
  const before=db.prepare('SELECT * FROM posts').all();
  for(const [extra,code] of [[{},'repeat_schema_required'],[{post_repeat_schema:1},'repeat_conflict']]){
    const rejected=await call('sync',{...attempt,...extra});
    assert.equal(rejected.status,409);
    assert.equal(rejected.body.code,code);
    assert.deepEqual(db.prepare('SELECT * FROM posts').all(),before);
  }
  const other=await call('sync',{posts:[]},3);
  assert.equal(other.status,200);
  const success=await call('sync',{...attempt,post_repeat_schema:1,posts:[{...attempt.posts[0],recycle_until:date}]});
  assert.equal(success.status,200,JSON.stringify(success.body));
  assert.equal((await call('sync')).body.posts[0].recycle_until,date);
  const clear=await call('posts/'+saved.id,{recycle:0},1,'PUT');
  assert.equal(clear.status,200,JSON.stringify(clear.body));
  assert.deepEqual([clear.body.recycle,clear.body.recycle_until],[0,'']);
});

test('scheduler only generates one draft on the last local day; confirmed source receipts remain intact', async () => {
  const db=openDb(':memory:');
  seed(db);
  const now=new Date('2027-02-15T01:30:00Z'); // Still Feb 14 in the source zone.
  db.exec(`INSERT INTO social_connections(workspace_id,connected_by,platform,handle,status,external_account_id)
      VALUES (1,1,'Instagram','@repeat_fixture','connected','71');
    INSERT INTO posts(user_id,platform,account,text,status,recycle,recycle_until,date,time,timezone) VALUES
      (1,'Instagram','@repeat_fixture','Exactly on the last day','ready',7,'2027-02-21','2027-02-14','14:00','America/Los_Angeles'),
      (1,'Instagram','@repeat_fixture','Would go past the limit','ready',7,'2027-02-20','2027-02-14','14:01','America/Los_Angeles');`);
  const originalFetch=globalThis.fetch, calls=[];
  const local='http://127.0.0.1/fixture-repeat-transport';
  globalThis.fetch=async(url,opts)=>{
    assert.equal(url,local);
    const {id,params}=JSON.parse(opts.body);
    calls.push(params.name);
    const result=params.name==='list_channels'?[{channelId:71,platform:'instagram',handle:'@repeat_fixture'}]
      :{id:812,status:params.name==='publish_post'?'published':'draft'};
    return new Response(JSON.stringify({jsonrpc:'2.0',id,result:{content:[{type:'text',text:JSON.stringify(result)}]}}));
  };
  try {
    const env={BULKPUBLISH_API_URL:local,BULKPUBLISH_API_KEY:'synthetic-only',BULKPUBLISH_OWNER_USER_ID:'1'};
    const result=await runOnce(db,env,now);
    assert.deepEqual(result.map(r=>r.state),['published','published']);
    assert.equal(calls.filter(step=>step==='publish_post').length,2);
    assert.deepEqual((await runOnce(db,env,now)),[]);
    const drafts=db.prepare("SELECT text,date,status,recycle_until FROM posts WHERE status='draft'").all();
    assert.deepEqual(drafts.map(r=>({...r})),[{text:'Exactly on the last day',date:'2027-02-21',status:'draft',recycle_until:'2027-02-21'}]);
    assert.equal(db.prepare("SELECT count(*) n FROM publish_queue WHERE state='published'").get().n,2);
  }finally{globalThis.fetch=originalFetch;db.close();}
});
