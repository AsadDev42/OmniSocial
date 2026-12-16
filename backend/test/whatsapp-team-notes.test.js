'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { openDb, MIGRATIONS, normalizeHandle, normalizeSearchText } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');

const secret = 'only-shared-note-test-synthetic-key';
const root = 'workspaces/1/whatsapp/inbox';
const note = 'Team handoff: check the draft before taking over.';
const origin = 'https://app.fixture.invalid';

async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'omnisocial-notes-'));
  const dbPath = join(dir, 'omni.sqlite');
  let db = openDb(dbPath);
  db.exec(`
    INSERT INTO users(id,email,password_hash,name) VALUES
      (1,'owner@example.invalid','fixture','Owner Fixture'),
      (2,'editor@example.invalid','fixture','Editor Fixture'),
      (3,'viewer@example.invalid','fixture','Viewer Fixture'),
      (4,'other@example.invalid','fixture','Other Fixture'),
      (5,'second-editor@example.invalid','fixture','Second Editor');
    INSERT INTO workspaces(id,name,owner_id) VALUES (1,'Scoped Inbox',1),(2,'Other Inbox',4);
    INSERT INTO workspace_members(workspace_id,user_id,email,role,status)
      SELECT 1,id,email,CASE id WHEN 1 THEN 'owner' WHEN 3 THEN 'viewer' ELSE 'editor' END,'active'
      FROM users WHERE id!=4;
    INSERT INTO workspace_members(workspace_id,user_id,email,role,status)
      VALUES(2,4,'other@example.invalid','owner','active');
  `);
  const previousOrigins = process.env.CORS_ORIGINS;
  process.env.CORS_ORIGINS=origin;
  t.after(()=>{
    if (previousOrigins===undefined) delete process.env.CORS_ORIGINS;
    else process.env.CORS_ORIGINS=previousOrigins;
  });
  const calls = [];
  const state = { fail: false, hook: null, invalid: false };
  let server, api;
  const close = () => new Promise((resolve,reject) => server.close(err => err ? reject(err) : resolve()));
  async function boot(install) {
    const app = createApp(db, {
      jwtSecret: secret,
      whatsappInboxEnv: {
        OMNI_WHATSAPP_WORKSPACE_ID: '1', OMNI_WHATSAPP_INSTALLATION_ID: install,
        OMNI_WHATSAPP_SERVICE_URL: 'https://companion.fixture.invalid',
        OMNI_WHATSAPP_SERVICE_KEY: 'only-synthetic-companion-key-123456789'
      },
      whatsappInboxFetch: async (url, opts) => {
        calls.push([url, opts.method, opts.body]);
        assert.match(url, /^https:\/\/companion\.fixture\.invalid\/internal\/omni-inbox\/conversations\/[^/]+\/messages$/);
        assert.equal(opts.method, 'GET');
        assert.equal(opts.body, undefined);
        assert.equal(opts.headers['X-Omni-Installation-Id'], install);
        if (state.hook) await state.hook();
        if (state.fail) return Response.json({}, {status: 503});
        if (url.endsWith('/missing/messages')) return Response.json({}, {status: 404});
        const conversationId = url.split('/').at(-2);
        return Response.json({messages: [{id: 'only-incoming', direction: 'inbound',
          conversationId: state.invalid ? 'different-conversation' : conversationId, body:'Synthetic inbound'}]});
      }
    });
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    api = 'http://127.0.0.1:' + server.address().port + '/api/';
  }
  await boot('fixture-installation-a');
  t.after(async () => { await close(); db.close(); rmSync(dir,{recursive:true,force:true}); });
  return {
    state, calls, get db(){ return db; },
    async request(path, {who=1, body, method=body===undefined?'GET':'POST',headers={}}={}) {
      const token = who ? signToken({sub: who, tv: 0}, secret) : '';
      const response = await fetch(api + path, {method, headers:{...headers,
        ...(token ? {Authorization:'Bearer '+token} : {}), ...(body!==undefined ? {'Content-Type':'application/json'} : {})},
        ...(body!==undefined ? {body:JSON.stringify(body)} : {})});
      return {status:response.status, headers:response.headers,
        body:response.status===204?null:await response.json()};
    },
    async reopen(install='fixture-installation-a'){
      await close(); db.close(); db=openDb(dbPath); await boot(install);
    }
  };
}

test('Workspace notes hand off across members and restart, without a reply, address or browser migration', async t=>{
  const x=await fixture(t);
  const thread=root+'/thread-a', snapshot=who=>x.request(thread+'?include=team-notes',{who});
  const payload={text:note,requestId:randomUUID()};
  const initial=await snapshot(2);
  assert.equal(initial.status,200);
  assert.deepEqual(initial.body.teamNotes,[]);
  assert.equal(initial.body.messages.length,1);
  const first=await x.request(thread+'/notes',{body:payload});
  assert.equal(first.status,201,JSON.stringify(first.body));
  assert.equal(first.headers.get('cache-control'),'no-store');
  assert.equal(first.body.teamNotes[0].author,'Owner Fixture');
  assert.equal(first.body.teamNotes[0].text,note);
  assert.equal(first.body.teamNotes[0].canRemove,true);
  assert.ok(!JSON.stringify(first.body).includes('@example.invalid'));
  assert.equal((await x.request(thread+'/notes',{body:payload})).status,200);
  assert.equal((await x.request(thread+'/notes',{body:{...payload,text:'different'}})).status,409);
  const only=x.calls.slice();
  assert.ok(only.length>0&&only.every(([url,method,input])=>!url.includes('reply')&&method==='GET'&&input===undefined));
  await x.reopen();
  const teammate=await snapshot(2);
  assert.deepEqual(teammate.body.teamNotes,[{...first.body.teamNotes[0],canRemove:false}]);
  assert.ok(teammate.body.messages.every(row=>row.direction==='inbound'&&row.body!==note));
  assert.deepEqual((await x.request(root+'/thread-b?include=team-notes')).body.teamNotes,[]);
  assert.equal(Object.hasOwn((await x.request(thread)).body,'teamNotes'),false);
  await x.reopen('fixture-installation-b');
  assert.deepEqual((await snapshot(2)).body.teamNotes,[]);
  const id=first.body.teamNotes[0].id;
  assert.equal((await x.request(thread+'/notes/'+id,{method:'DELETE'})).status,404);
  await x.reopen();
  assert.equal((await x.request(thread+'/notes/'+id,{who:2,method:'DELETE'})).status,403);
  assert.equal((await x.request(thread+'/notes/'+id,{method:'DELETE'})).status,200);
  assert.deepEqual((await snapshot(2)).body.teamNotes,[]);
  assert.equal((await x.request(thread+'/notes',{body:payload})).status,409);
  assert.equal(x.db.prepare('SELECT text FROM whatsapp_team_notes WHERE id=?').get(id).text,null);
});

test('Scope, CORS, invalid conversation, capacity and revoked membership fail closed', async t=>{
  const x=await fixture(t);
  const thread=root+'/thread-a', payload={text:note,requestId:randomUUID()};
  for(const who of [0,3,4]){
    assert.equal((await x.request(thread+'/notes',{who,body:payload})).status,who?403:401);
    assert.equal((await x.request(thread+'?include=team-notes',{who})).status,who?403:401);
  }
  assert.equal(x.calls.length,0);
  const options={method:'OPTIONS',who:0,headers:{Origin:origin,'Access-Control-Request-Method':'POST',
    'Access-Control-Request-Headers':'authorization,content-type'}};
  const preflight=await x.request(thread+'/notes',options);
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
  assert.equal((await x.request(root+'/missing/notes',{body:payload})).status,404);
  assert.equal((await x.request(thread+'/notes',{body:{...payload, text:'  '}})).status,400);
  assert.equal((await x.request(thread+'/notes',{body:{...payload, text:'X'.repeat(1001)}})).status,400);
  assert.equal((await x.request(thread+'/notes',{body:{...payload, person:'@do_not_use'}})).status,400);
  x.state.fail=true;
  assert.equal((await x.request(thread+'/notes',{body:payload})).status,502);
  x.state.fail=false;
  x.state.invalid=true;
  assert.equal((await x.request(thread+'/notes',{body:payload})).status,502);
  x.state.invalid=false;
  x.state.hook=async()=>{ x.db.exec("UPDATE workspace_members SET role='viewer' WHERE user_id=2 AND workspace_id=1"); };
  assert.equal((await x.request(thread+'/notes',{who:2,body:payload})).status,403);
  x.state.hook=async()=>{ x.db.exec("UPDATE users SET token_version=1 WHERE id=5"); };
  assert.equal((await x.request(thread+'/notes',{who:5,body:payload})).status,401);
  x.state.hook=null;
  assert.equal(x.db.prepare('SELECT count(*) n FROM whatsapp_team_notes').get().n,0);
  const add=x.db.prepare(`INSERT INTO whatsapp_team_notes(workspace_id, origin, installation, conversation_id,
    author_id, request_id, text, created_at) VALUES (1,'https://companion.fixture.invalid',
    'fixture-installation-a','thread-a',1,?,?,'2027-01-01T00:00:00.000Z')`);
  for(let i=0;i<50;i++)add.run(randomUUID(),'Note '+i);
  assert.equal((await x.request(thread+'/notes',{body:payload})).status,409);
  assert.equal((await x.request(thread+'?include=team-notes')).body.teamNotes.length,50);
  assert.equal(x.db.prepare('SELECT count(*) n FROM whatsapp_team_notes').get().n,50);
});

test('Add notes to the prior schema without changing schedules or Team membership', t=>{
  const dir = mkdtempSync(join(tmpdir(), 'omni-notes-migration-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'old.sqlite');
  const raw=new DatabaseSync(file);
  try {
    raw.function('omni_norm',{deterministic:true},normalizeHandle);
    raw.function('omni_search',{deterministic:true},normalizeSearchText);
    const oldVersion=MIGRATIONS.findIndex(sql=>sql.includes('CREATE TABLE whatsapp_team_notes ('));
    assert.ok(oldVersion >= 25);
    for (const sql of MIGRATIONS.slice(0,oldVersion)) raw.exec(sql);
    raw.exec(`PRAGMA user_version=${oldVersion};
      INSERT INTO users(id,email,password_hash,name) VALUES(1,'old@example.invalid','fixture','Original owner');
      INSERT INTO workspaces(id,name,owner_id) VALUES(1,'Original workspace',1);
      INSERT INTO workspace_members(workspace_id,user_id,email,role,status)
        VALUES(1,1,'old@example.invalid','owner','active');
      INSERT INTO posts(id,user_id,workspace_id,platform,account,status,text,date,time,timezone)
        VALUES(3,1,1,'Instagram','@fixture','ready','Before migration','2027-01-01','09:00','UTC');
    `);
  } finally { raw.close(); }
  const upgraded=openDb(file);
  try {
    assert.equal(upgraded.prepare('PRAGMA user_version').get().user_version,MIGRATIONS.length);
    assert.equal(upgraded.prepare('SELECT count(*) n FROM whatsapp_team_notes').get().n,0);
    assert.deepEqual({...upgraded.prepare('SELECT status,date,time,timezone FROM posts WHERE id=3').get()},
      {status:'ready',date:'2027-01-01',time:'09:00',timezone:'UTC'});
    assert.equal(upgraded.prepare('SELECT role FROM workspace_members WHERE user_id=1').get().role,'owner');
  } finally { upgraded.close(); }
});
