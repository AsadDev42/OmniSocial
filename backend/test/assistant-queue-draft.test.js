'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');

test('Assistant Team draft: exact HTTP receipt, idempotency and editor/viewer isolation', async (t) => {
  const db = openDb(':memory:');
  const secret = 'synthetic-assistant-queue-test';
  const user = (name) => Number(db.prepare(
    'INSERT INTO users (email,password_hash,name) VALUES (?,?,?)').run(name+'@example.invalid','not-a-password',name).lastInsertRowid);
  const owner = user('owner'), editor = user('editor'), viewer = user('viewer'), outsider = user('outsider');
  const ws = Number(db.prepare('INSERT INTO workspaces (name,owner_id) VALUES (?,?)').run('Fixture Team',owner).lastInsertRowid);
  const member = db.prepare("INSERT INTO workspace_members (workspace_id,user_id,email,role,status) VALUES (?,?,?,?,'active')");
  member.run(ws,editor,'editor@example.invalid','editor');
  member.run(ws,viewer,'viewer@example.invalid','viewer');
  const server = createApp(db,{jwtSecret:secret}).listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));db.close();});
  const key = 'assistant-draft:cmsg_0000000000000001:Instagram';
  const payload = { platform:'Instagram',text:'Exact caption from the review.',status:'draft',workspace_id:ws };
  const request=async(actor,body,idem=key)=>{
    const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/posts',{
      method:'POST',headers:{authorization:'Bearer '+signToken({sub:actor,tv:0},secret),'content-type':'application/json','Idempotency-Key':idem},
      body:JSON.stringify(body)
    });
    return { status:r.status, row:await r.json() };
  };
  assert.equal((await request(viewer,payload)).status,403);
  assert.equal((await request(outsider,payload)).status,403);
  const first=await request(editor,payload);
  assert.equal(first.status,201);
  assert.equal(first.row.text,payload.text);
  assert.equal(first.row.workspace_id,ws);
  assert.equal(first.row.status,'draft');
  assert.ok(!first.row.date && !first.row.time && !first.row.account);
  const again=await request(editor,payload);
  assert.equal(again.status,200);
  assert.equal(again.row.id,first.row.id);
  assert.equal((await request(editor,{...payload,text:'Different caption'})).status,409);
  db.prepare('DELETE FROM workspace_members WHERE workspace_id=? AND user_id=?').run(ws,editor);
  assert.equal((await request(editor,payload)).status,403);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM posts').get().n,1);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM publish_queue').get().n,0);
});
