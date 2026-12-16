// Exercise the real local REST API, SQLite and worker. Only the provider is synthetic.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const http = require('node:http');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');
const { karachiNowString, duePosts, publishGuard, runOnce } = require('../src/scheduler');

async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'omni-channel-'));
  const file = join(dir, 'fixture.db');
  const key = randomBytes(32).toString('hex');
  const servers = [];
  let db = openDb(file);
  t.after(() => {
    for (const server of servers) { server.closeAllConnections(); server.close(); }
    db.close(); rmSync(dir, { recursive: true, force: true });
  });
  async function listen(server) {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    servers.push(server);
    return 'http://127.0.0.1:' + server.address().port;
  }
  for (const [i,role] of ['owner','admin','editor','viewer','outsider'].entries()) {
    const email = role + '@example.invalid';
    db.prepare("INSERT INTO users (email,password_hash) VALUES (?,'no-login')").run(email);
    if (!i) db.exec("INSERT INTO workspaces (name,owner_id) VALUES ('Team',1),('Other',1)");
    if (role !== 'outsider') db.prepare(`INSERT INTO workspace_members (workspace_id,user_id,email,role,status)
      VALUES (1,?,?,?,'active')`).run(i+1,email,role);
  }
  db.exec(`INSERT INTO workspace_members (workspace_id,user_id,email,role,status)
    VALUES (2,1,'owner@example.invalid','owner','active');
    INSERT INTO social_connections (workspace_id,connected_by,platform,handle,status,external_account_id)
    VALUES (1,1,'Instagram','@first','connected','71'),(1,1,'Instagram','@second','connected','72'),
           (2,1,'Instagram','@FIRST','connected','71'),(1,1,'Instagram','@pending','pending','');
  `);
  let base = await listen(http.createServer(createApp(db, {jwtSecret:key})));
  const req = async (path, body, uid = 1, method = body === undefined ? 'GET' : 'POST') => {
    const res = await fetch(base + '/api/' + path, {method, headers:{'Content-Type':'application/json',
      ...(uid ? {Authorization:'Bearer ' + signToken({sub:uid},key)} : {})},body:JSON.stringify(body)});
    return {status:res.status, data:await res.json()};
  };
  const calls = [];
  const hooks = {};
  const transport = await listen(http.createServer((req,res) => {
    let data = '';
    req.on('data', chunk => { data += chunk; });
    req.on('end', async () => {
      const {id,params} = JSON.parse(data);
      calls.push(params);
      if (hooks[params.name]) await hooks[params.name]();
      const parsed = params.name === 'list_channels'
        ? [{channelId:71,platform:'instagram',handle:'@first'},{channelId:72,platform:'instagram',handle:'@second'}]
        : {id:401, status:params.name === 'publish_post' ? 'published' : 'draft'};
      res.writeHead(200,{'content-type':'application/json'});
      res.end(JSON.stringify({jsonrpc:'2.0',id,result:{content:[{type:'text',text:JSON.stringify(parsed)}]}}));
    });
  }));
  const env = {BULKPUBLISH_API_KEY:'fixture-only-local', BULKPUBLISH_API_URL:transport+'/mcp', BULKPUBLISH_OWNER_USER_ID:'1'};
  const post = (account='@first', ws=1, stamp=karachiNowString()) => Number(db.prepare(
    `INSERT INTO posts (workspace_id,user_id,platform,account,text,date,time,status)
    VALUES (?,1,'Instagram',?,'Local fixture',?,?,'ready')`).run(ws,account,...stamp.split(' ')).lastInsertRowid);
  return {
    get db(){ return db; }, get base(){ return base; }, env, req, calls, hooks, post,
    async reopen(){
      db.close(); db = openDb(file);
      base = await listen(http.createServer(createApp(db, {jwtSecret:key})));
    },
    change: (paused,revision,uid=1) => req('connections/1/publishing',{workspace_id:1,paused,revision},uid),
    read: async () => (await req('connections?workspace_id=1')).data.connections.find(c => c.id === 1).publishing_queue,
    tick: now => runOnce(db,env,now),
  };
}

test('owner pauses, admin resumes, stale controls and unauthorized or unsupported changes fail closed', async t => {
  const x = await fixture(t);
  assert.equal((await x.read()).paused,false);
  for (const id of [0,3,4,5]) assert.equal((await x.change(true,0,id)).status,id ? 403 : 401);
  const params={workspace_id:1,revision:0,paused:true};
  for (const bad of [{paused:'false'},{revision:false},{extra:true}])
    assert.equal((await x.req('connections/1/publishing',{...params,...bad})).status,400);
  assert.equal((await x.req('connections/3/publishing',params)).status,409);
  assert.equal((await x.req('connections/4/publishing',params)).status,409);
  assert.equal((await x.change(true,0)).status,200);
  const old=(await x.read()).revision;
  x.db.exec("UPDATE social_connections SET status='disconnected' WHERE id=1; UPDATE social_connections SET status='connected' WHERE id=1");
  assert.equal((await x.change(false,old)).status,409);
  assert.equal((await x.read()).paused,true);
  assert.equal((await x.change(false,(await x.read()).revision,2)).status,200);
  assert.deepEqual(x.db.prepare("SELECT actor_user_id FROM audit_log WHERE action LIKE 'publishing.%' ORDER BY id").all().map(r=>r.actor_user_id),[1,2]);
  assert.equal(x.calls.length,0);
});

test('same-handle aliases cannot bypass Personal pause; independent workspace and account still run', async t => {
  const x=await fixture(t);
  const a=x.post('FIRST'), b=x.post('@second'), other=x.post('@first',2), personal=x.post('@first',null);
  assert.equal((await x.change(true,0)).status,200);
  await x.reopen();
  assert.equal((await x.read()).paused,true);
  assert.equal(publishGuard(x.db,x.db.prepare('SELECT * FROM posts WHERE id=?').get(personal),x.env).hold,'paused');
  const q=await x.req('queue');
  assert.deepEqual(q.data.channel_holds.map(s=>s.post_id).sort(),[a,personal]);
  assert.deepEqual((await x.req('queue',undefined,5)).data.channel_holds,[]);
  assert.deepEqual((await x.tick()).map(r=>[r.postId,r.state]),[[b,'published'],[other,'published']]);
  assert.deepEqual(x.calls.filter(r=>r.name==='create_post').map(r=>r.arguments.channels[0].channelId),[72,71]);
  assert.equal(x.db.prepare("SELECT count(*) n FROM publish_queue WHERE post_id IN (?,?)").get(a,personal).n,0);
  assert.equal((await x.change(false,1)).status,200);
  await x.reopen();
  assert.equal((await x.change(true,0)).status,409);
  assert.deepEqual(await x.tick(),[]);
  assert.deepEqual((await x.req('queue?post_id='+a)).data.channel_holds.map(s=>s.reason),['missed']);
  const future = new Date(Date.now()+3600000);
  const [date,time] = karachiNowString(future).split(' ');
  const edit=await x.req('posts/'+a,{date,time},1,'PUT');
  assert.equal(edit.status,200,JSON.stringify(edit.data));
  assert.deepEqual((await x.req('queue?post_id='+a)).data.channel_holds,[]);
  assert.deepEqual(await x.tick(),[]);
  assert.deepEqual((await x.tick(future)).map(r=>[r.postId,r.state]),[[a,'published']]);
  assert.deepEqual(await x.tick(future),[]);
  assert.equal(x.calls.filter(r=>r.name==='publish_post').length,3);
});

test('paused rows do not consume worker capacity or erase failed evidence on retry', async t => {
  const x=await fixture(t);
  const held=x.post();
  for (let i=0;i<51;i++)x.post();
  const b=x.post('@second');
  x.db.prepare(`INSERT INTO publish_queue(user_id,post_id,due_at,state,detail) VALUES(1,?,'2026-01-01 10:00','failed','Fixture')`).run(held);
  assert.equal((await x.change(true,0)).status,200);
  assert.deepEqual(duePosts(x.db,x.env).map(p=>p.id),[b]);
  for (const state of ['paused','missed']){
    const status=(await x.req('queue?post_id='+held)).data;
    assert.equal(status.channel_holds[0].reason,state);
    assert.equal(status.queue[0].can_retry,false);
    const retry=await x.req('queue/'+held+'/retry',{});
    assert.equal(retry.status,409);
    assert.equal(retry.data.code,'CHANNEL_HOLD');
    if (state==='paused') assert.equal((await x.change(false,1)).status,200);
  }
  assert.equal(x.db.prepare('SELECT count(*) n FROM publish_queue WHERE post_id=?').get(held).n,1);
});

test('pause while a provider draft is being prepared prevents final handoff with no retry penalty', async t => {
  const x=await fixture(t);
  const id=x.post();
  let held;
  x.hooks.create_post=async()=>{held=await x.change(true,0);};
  const result=await x.tick();
  assert.equal(held.status,200);
  assert.deepEqual(x.calls.map(r=>r.name),['list_channels','create_post']);
  assert.equal(result[0].state,'skipped');
  assert.equal(x.db.prepare('SELECT status FROM posts WHERE id=?').get(id).status,'ready');
  assert.equal(x.db.prepare('SELECT count(*) n FROM publish_queue').get().n,0);
  assert.deepEqual(await x.tick(),[]);
});

test('Pages-origin preflight permits the authenticated POST, not other origins or methods', async t => {
  const x=await fixture(t);
  const origin='https://asaddev42.github.io';
  const preflight=(from,method)=>fetch(x.base+'/api/connections/1/publishing',{method:'OPTIONS',
    headers:{Origin:from,'Access-Control-Request-Method':method,'Access-Control-Request-Headers':'content-type, authorization'}});
  const ok=await preflight(origin,'POST');
  assert.equal(ok.status,204);
  assert.equal(ok.headers.get('access-control-allow-origin'),origin);
  assert.equal((await preflight(origin,'GET')).status,405);
  assert.equal((await preflight('https://unrelated.example.invalid','POST')).status,403);
  assert.equal((await x.change(true,0,0)).status,401);
});

test('paused and missed Personal slots stay held when the matching connection disconnects or expires', async t => {
  const x=await fixture(t);
  const personal=x.post('FIRST',null),other=x.post('@first',2);
  assert.equal((await x.change(true,0)).status,200);
  assert.equal((await x.req('connections/1',{},1,'DELETE')).status,200);
  await x.reopen();
  const check=async reason=>{
    const post=x.db.prepare('SELECT * FROM posts WHERE id=?').get(personal);
    assert.equal(publishGuard(x.db,post,x.env).hold,reason);
    assert.equal((await x.req('queue?post_id='+personal)).data.channel_holds[0].reason,reason);
    assert.equal((await x.req('queue/'+personal+'/retry',{})).status,409);
    assert.deepEqual(duePosts(x.db,x.env).map(p=>p.id),[other]);
  };
  await check('paused');
  assert.equal((await x.req('connections?workspace_id=1')).data.connections.find(c=>c.id===1).publishing_pause_retained,true);
  x.db.exec("UPDATE social_connections SET status='connected',external_account_id='71' WHERE id=1");
  assert.equal((await x.change(false,(await x.read()).revision)).status,200);
  x.db.exec("UPDATE social_connections SET status='reconnect_needed' WHERE id=1");
  await check('missed');
  assert.deepEqual((await x.tick()).map(r=>r.postId),[other]);
});

test('deleting or transferring the workspace cannot release a held Personal slot onto a duplicate channel', async t => {
  for (const action of ['delete','transfer']) {
    const x=await fixture(t);
    const id=x.post('@first',null);
    assert.equal((await x.change(true,0)).status,200);
    const result = action==='delete' ? await x.req('workspaces/1',{},1,'DELETE') :
      await x.req('workspaces/1/members/2',{role:'owner',primary:true},1,'PUT');
    assert.equal(result.status,200,JSON.stringify(result.data));
    await x.reopen();
    assert.equal((await x.req('queue?post_id='+id)).data.channel_holds[0].reason,'retired');
    assert.deepEqual(await x.tick(),[]);
    const now=new Date(Date.now()+3600000);
    const [date,time]=karachiNowString(now).split(' ');
    assert.equal((await x.req('posts/'+id,{date,time},1,'PUT')).status,200);
    assert.deepEqual((await x.tick(now)).map(r=>r.postId),[id]);
  }
});
