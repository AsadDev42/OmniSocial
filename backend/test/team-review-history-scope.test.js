'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { openDb, MIGRATIONS } = require('../src/db');
const { historicalDb } = require('./historical-db-fixture');
const { mkdtempSync, rmSync } = require('node:fs');
const path = require('node:path');
const { tmpdir } = require('node:os');
const { createHash } = require('node:crypto');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');

test('Team client history belongs to active roles, including list and share export, not former issuers', async t => {
  const secret = 'loopback-review-history-only';
  const db = openDb(':memory:');
  db.exec(`
    INSERT INTO users(id,email,password_hash,name) VALUES
      (1,'manager-a@example.invalid','fixture','Manager A'),
      (2,'editor-a@example.invalid','fixture','Editor A'),
      (3,'manager-b@example.invalid','fixture','Manager B'),
      (4,'viewer-a@example.invalid','fixture','Viewer A');
    INSERT INTO workspaces(id,owner_id,name) VALUES (1,1,'Workspace A'),(2,3,'Workspace B');
    INSERT INTO workspace_members(workspace_id,user_id,email,role,status)
      VALUES(1,1,'manager-a@example.invalid','owner','active'),
      (1,2,'editor-a@example.invalid','editor','active'),
      (2,3,'manager-b@example.invalid','owner','active'),
      (1,4,'viewer-a@example.invalid','viewer','active');
    INSERT INTO posts(id,user_id,author_id,workspace_id,platform,account,text,status)
      VALUES (8,2,2,1,'Instagram','@fictional-a','Review A','review'),
             (9,2,2,NULL,'Instagram','@personal','Private own draft','draft'),
             (10,3,3,2,'TikTok','@fictional-b','Review B','review');
    INSERT INTO publish_queue(post_id,user_id,due_at,state,detail) VALUES
      (8,2,'2030-01-01 09:00','copy_paste','Fictional team delivery detail'),
      (9,2,'2030-01-01 09:00','copy_paste','Fictional personal delivery detail');
  `);
  const server = createApp(db,{jwtSecret:secret,whatsappInboxEnv:{}}).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(async () => {
    server.closeAllConnections?.();
    await new Promise(resolve=>server.close(resolve));
    db.close();
  });
  const base='http://127.0.0.1:'+server.address().port;
  const request = async (path, who, method='GET', body) => {
    const r = await fetch(base+'/api/'+path, {method,redirect:'error',
      headers:{...(who?{Authorization:'Bearer '+signToken({sub:who,tv:0},secret)}:{}),
        ...(body?{'Content-Type':'application/json'}:{})},
      ...(body?{body:JSON.stringify(body)}:{})});
    return {status:r.status, body:await r.json()};
  };
  const share = async (id,author,label) => {
    const link=await request('posts/'+id+'/share',author,'POST',{days:2,feedback_only:true});
    assert.equal(link.status,201,JSON.stringify(link.body));
    const comment=await request('share/'+link.body.token+'/comment',null,'POST',
      {name:'Synthetic reviewer',body:label,decision:'comment'});
    assert.equal(comment.status,201,JSON.stringify(comment.body));
    return link.body.id;
  };
  const linkA=await share(8,2,'Workspace A discussion');
  const own=await share(9,2,'Personal issuer discussion');
  const linkB=await share(10,3,'Workspace B discussion');
  const list = async who => (await request('share-links',who)).body.share_links.map(x=>x.id).sort((a,b)=>a-b);
  const history = (id,who) => request('share-links/'+id+'/comments',who);
  assert.deepEqual(await list(1),[linkA]);
  assert.deepEqual(await list(2),[linkA,own]);
  assert.deepEqual(await list(3),[linkB]);
  assert.deepEqual(await list(4),[]);
  const first=await history(linkA,2);
  assert.deepEqual(first.body.comments.map(x=>x.body),['Workspace A discussion']);
  assert.equal(first.body.share_link.post.workspace_id,1);
  const whileEditor=(await request('auth/export',2)).body;
  assert.deepEqual(whileEditor.posts.map(p=>p.id),[8,9]);
  assert.deepEqual(whileEditor.publish_queue.map(q=>q.post_id),[8,9]);
  assert.equal((await history(linkA,3)).status,404);
  assert.equal((await history(linkA,4)).status,404);
  assert.equal((await history(own,1)).status,404);
  assert.equal((await history(linkA,0)).status,401);

  // A reliably accepted first-time teammate can later lose the role or leave.
  const editorMember=db.prepare('SELECT id FROM workspace_members WHERE workspace_id=1 AND user_id=2').get().id;
  assert.equal((await request('workspaces/1/members/'+editorMember,1,'PUT',{role:'viewer'})).status,200);
  assert.deepEqual(await list(2),[own]);
  assert.equal((await history(linkA,2)).status,404);
  assert.equal((await request('share/'+linkA,2,'DELETE')).status,404);
  let exported=(await request('auth/export',2)).body;
  assert.deepEqual(exported.share_links.map(x=>x.id),[own]);
  assert.deepEqual(exported.posts.map(p=>p.id),[8,9]);
  assert.deepEqual(exported.publish_queue.map(q=>q.post_id),[9]);
  assert.deepEqual(exported.share_comments.map(x=>x.body),['Personal issuer discussion']);
  assert.equal((await request('workspaces/1/members/'+editorMember,1,'DELETE')).status,200);
  assert.equal((await history(linkA,2)).status,404);
  exported=(await request('auth/export',2)).body;
  assert.deepEqual(exported.posts.map(p=>p.id),[9]);
  assert.deepEqual(exported.publish_queue.map(q=>q.post_id),[9]);
  assert.deepEqual(exported.share_comments.map(x=>x.body),['Personal issuer discussion']);

  // Restore one exactly proven snapshot the way the real upgrading server does.
  db.prepare('UPDATE share_links SET review_scope=NULL WHERE id=?').run(linkB);
  createApp(db,{jwtSecret:secret,whatsappInboxEnv:{}});
  assert.equal(db.prepare('SELECT review_scope FROM share_links WHERE id=?').get(linkB).review_scope,'w:2');

  // Actually move the post through Express with an admin in both workspaces.
  db.exec("INSERT INTO workspace_members (workspace_id,user_id,email,role,status) VALUES (2,1,'manager-a@example.invalid','admin','active')");
  const moved=await request('posts/8',1,'PUT',{workspace_id:2,platform:'Facebook Page',account:'@fictional-b-new',text:'Unrelated newer caption'});
  assert.equal(moved.status,200,JSON.stringify(moved.body));
  assert.equal(moved.body.workspace_id,2);
  assert.deepEqual(await list(3),[linkB]);
  assert.equal((await history(linkA,3)).status,404);
  assert.equal((await request('share/'+linkA,3,'DELETE')).status,404);
  const historyA=(await history(linkA,1)).body;
  assert.equal(historyA.share_link.review_version,'changed');
  assert.deepEqual(historyA.share_link.post,{platform:'',account:'',text:'',status:'',date:'',time:'',workspace_id:1});
  assert.equal(historyA.share_link.revoked,true);
  assert.deepEqual(historyA.comments.map(x=>x.body),['Workspace A discussion']);
  assert.ok(!JSON.stringify(historyA).includes('Unrelated newer caption'));
  assert.ok(!JSON.stringify(historyA).includes('Workspace B discussion'));
  assert.ok(historyA.comments.every(x=>x.created_at&&!Object.hasOwn(x,'token_hash')));
});


test('migration retains ambiguous old links and feedback, without guessing scope or blocking a replacement', async t => {
  const folder=mkdtempSync(path.join(tmpdir(),'omni-review-scope-'));
  let original, db, server;
  t.after(async () => {
    if (server) {
      server.closeAllConnections?.();
      await new Promise(resolve => server.close(resolve));
    }
    try { db?.close(); } catch { /* already closed */ }
    try { original?.close(); } catch { /* already closed */ }
    rmSync(folder, { recursive: true, force: true });
  });
  const file=path.join(folder,'legacy.sqlite');
  const beforeScope=MIGRATIONS.findIndex(sql=>sql.includes('ADD COLUMN review_scope'));
  original=historicalDb(file,beforeScope);
  original.exec(`
    INSERT INTO users(id,email,password_hash) VALUES (1,'former@example.invalid','fixture');
    INSERT INTO posts(id,user_id,platform,text,status) VALUES (1,1,'Instagram','Only the current post','draft');
  `);
  const raw='fictional-opaque-legacy-link';
  const oldLink=original.prepare("INSERT INTO share_links(post_id,user_id,token_hash,expires_at,feedback_only) VALUES (1,1,?,'2090-01-01T00:00:00Z',0)");
  oldLink.run(createHash('sha256').update(raw).digest('hex'));
  for(let n=1;n<20;n++)oldLink.run(createHash('sha256').update(raw+n).digest('hex'));
  original.prepare("INSERT INTO share_comments(share_id,body,decision) VALUES (1,'Ambiguous archived review','comment')").run();
  original.close();
  original=null;
  db=openDb(file);
  const secret='loopback-legacy-scope-fixture';
  server=createApp(db,{jwtSecret:secret,whatsappInboxEnv:{}}).listen(0,'127.0.0.1');
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/api/';
  const oldView=await fetch(base+'share/'+raw);
  assert.equal(oldView.status,404);
  assert.ok(!(await oldView.text()).includes('Only the current post'));
  const headers={Authorization:'Bearer '+signToken({sub:1,tv:0},secret),'Content-Type':'application/json'};
  const history=await fetch(base+'share-links/1/comments',{headers});
  assert.equal(history.status,404);
  const list=await fetch(base+'share-links',{headers});
  assert.equal((await list.json()).total,0);
  const saved=db.prepare('SELECT body FROM share_comments WHERE share_id=1').get();
  assert.equal(saved.body,'Ambiguous archived review');
  assert.equal(db.prepare('SELECT review_scope FROM share_links WHERE id=1').get().review_scope,null);
  const replacement=await fetch(base+'posts/1/share',{headers,method:'POST',body:'{"days":2,"feedback_only":true}'});
  assert.equal(replacement.status,201);
  const link=await replacement.json();
  assert.equal((await fetch(base+'share/'+link.token)).status,200);
});
