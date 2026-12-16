const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { openDb, MIGRATIONS } = require('../src/db');
const { historicalDb } = require('./historical-db-fixture');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');
const { publishPost, publishGuard, runOnce } = require('../src/scheduler');

test('migration 27, exact title persistence, negotiated sync and manual-only dispatch', async t => {
  const folder = mkdtempSync(join(tmpdir(), 'omni-title-'));
  const path = join(folder, 'fixture.db');
  const beforeTitle=MIGRATIONS.findIndex(sql=>sql.includes("ADD COLUMN youtube_title"));
  assert.equal(beforeTitle,26);
  let db = historicalDb(path,beforeTitle);
  db.exec(`INSERT INTO users (email,password_hash) VALUES ('video-qa@example.invalid','fixture');
    INSERT INTO workspaces (name,owner_id) VALUES ('Video QA',1);
    INSERT INTO workspace_members (workspace_id,user_id,email,role,status)
      VALUES (1,1,'video-qa@example.invalid','owner','active');
    INSERT INTO posts (user_id,platform,post_type,account,text,status)
      VALUES (1,'YouTube','video','@video_qa','Legacy description','draft');`);
  db.close();
  db = openDb(path);
  t.after(() => { if(db.isOpen)db.close(); rmSync(folder,{recursive:true,force:true}); });
  assert.ok(db.prepare('PRAGMA user_version').get().user_version >= 27);
  assert.equal(db.prepare('SELECT text FROM posts WHERE id=1').get().text, 'Legacy description');
  assert.equal(db.prepare('SELECT youtube_title FROM posts WHERE id=1').get().youtube_title, null);
  assert.ok(db.prepare("SELECT name FROM sqlite_master WHERE name='whatsapp_team_notes'").get());

  const secret = 'synthetic-fixture-secret-only';
  const server = await new Promise(resolve => {
    const node = createApp(db, { jwtSecret: secret }).listen(0, '127.0.0.1', () => resolve(node));
  });
  t.after(() => { server.closeAllConnections();server.close(); });
  const url = 'http://127.0.0.1:' + server.address().port + '/api/';
  const token = signToken({ sub: 1 }, secret);
  const call = async (method, endpoint, body) => {
    const response = await fetch(url + endpoint, {
      method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body),
    });
    return { status: response.status, data: await response.json() };
  };
  const title = ' 🎥' + '字'.repeat(93) + ' e\u0301,"';
  const caption = 'The description is not the title.\nKeep it exactly.';
  assert.equal([...title].length,100);
  const base = { platform:'YouTube',post_type:'video',account:'@video_qa',text:caption,status:'draft' };
  assert.equal((await call('GET','health')).data.post_title_schema,1);
  for(const invalid of [
    {youtube_title:title+'x'}, {youtube_title:'   '}, {youtube_title:'Line\nTwo'},
    {youtube_title:'Wrong < shape'}, {youtube_title:title,platform:'Instagram'},
    {youtube_title:title,post_type:'post'}, {youtube_title:title,workspace_id:1},
  ]) {
    const result=await call('POST','posts',{...base,...invalid});
    assert.equal(result.status,400,JSON.stringify(result.data));
  }
  assert.equal(db.prepare('SELECT count(*) AS n FROM posts').get().n,1);
  assert.throws(()=>db.prepare("UPDATE posts SET youtube_title='Title',platform='Instagram' WHERE id=1").run(),/CHECK/);

  const saved=await call('POST','posts',{...base,youtube_title:title});
  assert.equal(saved.status,201,JSON.stringify(saved.data));
  const id=saved.data.id;
  assert.deepEqual([saved.data.youtube_title,saved.data.text],[title,caption]);
  const legacyEdit=await call('PUT','posts/'+id,{text:caption});
  assert.equal(legacyEdit.status,200,JSON.stringify(legacyEdit.data));
  assert.equal(legacyEdit.data.youtube_title,title);
  let snapshot=(await call('GET','sync')).data;
  assert.equal(snapshot.post_title_schema,1);
  assert.equal(snapshot.posts.find(p=>p.id===id).youtube_title,title);
  const durable=db.prepare('SELECT * FROM posts ORDER BY id').all();
  for(const old of [[],[{...base,server_id:id,text:'Would drop title'}]]){
    const response=await call('POST','sync',{posts:old,base_version:snapshot.sync_version});
    assert.equal(response.status,409);
    assert.equal(response.data.code,'post_title_schema_required');
    assert.deepEqual(db.prepare('SELECT * FROM posts ORDER BY id').all(),durable);
  }
  const note=await call('POST','sync',{library:[{name:'Still sync other sections',kind:'note',content:'Fixture'}],
    base_version:snapshot.sync_version});
  assert.equal(note.status,200,JSON.stringify(note.data));
  snapshot=(await call('GET','sync')).data;
  const withoutTitle=await call('POST','sync',{post_title_schema:1,base_version:snapshot.sync_version,
    posts:[{...base,server_id:id,text:'An incomplete newer row'}]});
  assert.equal(withoutTitle.status,409,JSON.stringify(withoutTitle.data));
  assert.deepEqual(db.prepare('SELECT * FROM posts ORDER BY id').all(),durable);

  const ready={...base,server_id:id,youtube_title:title,date:'2030-01-02',time:'00:01',timezone:'UTC',status:'ready'};
  const roundtrip=await call('POST','sync',{post_title_schema:1,base_version:snapshot.sync_version,
    posts:[{...base,server_id:1,text:'Legacy description',youtube_title:null},ready]});
  assert.equal(roundtrip.status,200,JSON.stringify(roundtrip.data));
  assert.deepEqual(db.prepare('SELECT youtube_title,text FROM posts WHERE id=?').get(id),Object.assign(Object.create(null),
    {youtube_title:title,text:caption}));
  assert.equal((await call('POST','posts/'+id+'/share',{feedback_only:true})).data.code,'title_review_unavailable');
  assert.equal((await call('PUT','posts/'+id,{youtube_title:null})).status,409);
  assert.equal((await call('PUT','posts/'+id,{workspace_id:1})).status,400);

  // A worker that read the row before the title edit must recheck it.
  db.exec(`INSERT INTO social_connections (workspace_id,connected_by,platform,handle,status,external_account_id)
    VALUES (1,1,'YouTube','@video_qa','connected','7');`);
  const record=db.prepare('SELECT * FROM posts WHERE id=?').get(id);
  const env={BULKPUBLISH_API_KEY:'fixture-not-a-provider-key',BULKPUBLISH_OWNER_USER_ID:'1',
    BULKPUBLISH_API_URL:'http://127.0.0.1:1/mcp'};
  assert.match(publishGuard(db,{...record,youtube_title:null},env).detail,/separate YouTube title/);
  const originalFetch=globalThis.fetch;
  let attempts=0;
  globalThis.fetch=async()=>{attempts++;throw new Error('Unexpected transport attempt');};
  try{
    assert.equal((await publishPost(record,env)).state,'copy_paste');
    const result=await runOnce(db,env,new Date('2030-01-02T00:05:00Z'));
    assert.ok(result.some(row=>row.postId===id&&row.state==='copy_paste'),JSON.stringify(result));
    assert.equal(attempts,0);
    assert.equal(db.prepare("SELECT status FROM posts WHERE id=?").get(id).status,'ready');
  }finally{globalThis.fetch=originalFetch;}
  const repeatDay=db.prepare("SELECT date('now','+14 days') AS d").get().d;
  db.prepare(`INSERT INTO posts (user_id,platform,account,post_type,date,time,timezone,text,status)
      VALUES (1,'YouTube','@video_qa','video',?,'00:01','UTC',?,'draft')`).run(repeatDay,caption);
  const repeat=await call('POST','posts/'+id+'/repeat',{action:'draft',date:repeatDay});
  assert.equal(repeat.status,201,JSON.stringify(repeat.data));
  assert.equal(repeat.data.created,true);
  assert.deepEqual([repeat.data.post.youtube_title,repeat.data.post.text,repeat.data.post.status],
    [title,caption,'draft']);
  assert.match(publishGuard(db,repeat.data.post,env).detail,/separate YouTube title/);
  const again=await call('POST','posts/'+id+'/repeat',{action:'draft',date:repeatDay});
  assert.equal(again.status,200);
  assert.equal(again.data.created,false);
  assert.equal(again.data.post.id,repeat.data.post.id);
  const lateId=Number(db.prepare(`INSERT INTO posts (user_id,platform,account,post_type,date,time,timezone,text,status)
    VALUES (1,'YouTube','@video_qa','video','2030-01-02','00:02','UTC','Legacy video awaiting preparation','ready')`)
    .run().lastInsertRowid);
  const providerSteps=[];
  globalThis.fetch=async(_url,options)=>{
    const rpc=JSON.parse(options.body);
    providerSteps.push(rpc.params.name);
    assert.equal(rpc.params.name,'list_channels','No provider call is allowed after a title appears');
    db.prepare('UPDATE posts SET youtube_title=? WHERE id=?').run(title,lateId);
    return new Response(JSON.stringify({jsonrpc:'2.0',id:rpc.id,
      result:{content:[{type:'text',text:JSON.stringify([{channelId:7,platform:'youtube',handle:'@video_qa'}])}]}}),
      {headers:{'content-type':'application/json'}});
  };
  try{await runOnce(db,env,new Date('2030-01-02T00:06:00Z'));}
  finally{globalThis.fetch=originalFetch;}
  assert.deepEqual(providerSteps,['list_channels']);
  assert.equal(db.prepare("SELECT status FROM posts WHERE id=?").get(lateId).status,'ready');
  assert.equal(db.prepare("SELECT youtube_title FROM posts WHERE id=?").get(lateId).youtube_title,title);
  const fresh=openDb(path);
  assert.equal(fresh.prepare('SELECT youtube_title FROM posts WHERE id=?').get(id).youtube_title,title);
  fresh.close();
  const clear=await call('PUT','posts/'+id,{status:'draft',youtube_title:null});
  assert.equal(clear.status,200,JSON.stringify(clear.data));
  assert.equal(clear.data.youtube_title,null);
  assert.equal(clear.data.text,caption);
});
