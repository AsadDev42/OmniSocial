const {test}=require('node:test');
const assert=require('node:assert/strict');
const { openDb }=require('../src/db');
const { createApp }=require('../src/app');

test('Workspace assignment is scoped, persistent, and editable by the assigned editor',async()=>{
  const db=openDb(':memory:');
  const server=createApp(db,{jwtSecret:'synthetic-assignment-test'}).listen(0,'127.0.0.1');
  await new Promise(r=>server.once('listening',r));
  const base='http://127.0.0.1:'+server.address().port+'/api';
  const request=async(method,path,payload,token)=>{
    const res=await fetch(base+path,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},
      body:payload===undefined?undefined:JSON.stringify(payload)});
    return {status:res.status,body:await res.json()};
  };
  const reg=async name=>(await request('POST','/auth/register',{
    email:name+'@example.invalid',name,password:'synthetic-fixture-password'
  })).body.token;
  try {
    const owner=await reg('assignment-owner'),editor=await reg('assignment-editor'),viewer=await reg('assignment-viewer');
    const own=(await request('GET','/workspaces',undefined,owner)).body.workspaces[0].id;
    const extra=(await request('POST','/workspaces',{name:'Second workspace'},owner)).body.workspace.id;
    for(const [name,role,token] of [['assignment-editor','editor',editor],['assignment-viewer','viewer',viewer],['assignment-pending','editor',null]]){
      const invite=(await request('POST','/workspaces/'+own+'/invite',{email:name+'@example.invalid',role},owner)).body;
      if(token)assert.equal((await request('POST','/workspaces/'+own+'/accept',{token:invite.invite_token},token)).status,200);
    }
    const roster=(await request('GET','/workspaces',undefined,owner)).body.assignment_members;
    assert(!roster.some(m=>m.name.includes('viewer')||m.name.includes('pending')));
    const member=roster.find(m=>m.workspace_id===own&&m.name==='assignment-editor');
    const data={platform:'Instagram',text:'Assigned workspace draft',status:'draft',workspace_id:own,assignee_member_id:member.id};
    assert.equal((await request('POST','/posts',{...data,workspace_id:extra},owner)).status,400);
    const made=await request('POST','/posts',data,owner);
    assert.equal(made.status,201);
    const url='/posts/'+made.body.id;
    const editorCopy=(await request('GET','/posts',undefined,editor)).body.posts.find(p=>p.id===made.body.id);
    assert.equal(editorCopy.assignee_member_id,member.id);
    assert.equal((await request('PUT',url,{text:'Assigned editor revised this draft'},editor)).status,200);
    assert.equal((await request('PUT',url,{status:'ready',date:'2027-01-01'},editor)).status,403);
    assert.equal((await request('PUT',url,{assignee_member_id:null},editor)).status,403);
    assert.equal((await request('PUT',url,{text:'Viewer cannot edit'},viewer)).status,403);
    const moved=await request('PUT',url,{workspace_id:extra},owner);
    assert.equal(moved.status,200);
    assert.equal(moved.body.assignee_member_id,null);
    const reassigned=await request('PUT',url,{workspace_id:own,assignee_member_id:member.id},owner);
    assert.equal(reassigned.body.assignee_member_id,member.id);
    assert.equal((await request('PUT','/workspaces/'+own+'/members/'+member.id,{role:'viewer'},owner)).status,200);
    assert.equal(db.prepare('SELECT assignee_member_id FROM posts WHERE id=?').get(made.body.id).assignee_member_id,null);
  }finally{
    await new Promise(r=>server.close(r));db.close();
  }
});

test('Co-owner promotion preserves the primary owner unless transfer is explicit',async()=>{
  const db=openDb(':memory:');
  const server=createApp(db,{jwtSecret:'synthetic-owner-test'}).listen(0,'127.0.0.1');
  await new Promise(r=>server.once('listening',r));
  const base='http://127.0.0.1:'+server.address().port+'/api';
  const request=async(method,path,payload,token)=>{
    const res=await fetch(base+path,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},
      body:payload===undefined?undefined:JSON.stringify(payload)});
    return {status:res.status,body:await res.json()};
  };
  const reg=async name=>(await request('POST','/auth/register',{
    email:name+'@example.invalid',name,password:'synthetic-fixture-password'
  })).body;
  try{
    const owner=await reg('role-owner'),peer=await reg('role-peer');
    const ws=(await request('GET','/workspaces',undefined,owner.token)).body.workspaces[0].id;
    const prefix='/workspaces/'+ws;
    assert.equal((await request('POST',prefix+'/leave',{},owner.token)).status,400);
    const roster=() => request('GET',prefix+'/members',undefined,owner.token);
    assert.equal((await roster()).body.owner_count,1);
    const invite=await request('POST',prefix+'/invite',{email:'role-peer@example.invalid',role:'editor'},owner.token);
    assert.equal((await request('POST',prefix+'/accept',{token:invite.body.invite_token},peer.token)).status,200);
    const m=(await roster()).body.members.find(m=>m.email==='role-peer@example.invalid');
    const path=prefix+'/members/'+m.id;
    const promote=await request('PUT',path,{role:'owner',primary:false,from_role:'editor'},owner.token);
    assert.equal(promote.status,200);
    assert.equal(promote.body.owner_id,owner.user.id);
    assert.equal((await roster()).body.owner_count,2);
    assert.equal((await request('PUT',path,{role:'viewer',from_role:'editor'},owner.token)).status,409);
    const transfer=await request('PUT',path,{role:'owner',primary:true,from_role:'owner'},owner.token);
    assert.equal(transfer.body.owner_id,peer.user.id);
    assert.equal((await roster()).body.owner_count,2);
    assert.equal((await request('POST',prefix+'/leave',{},owner.token)).status,200);
    const remaining=await request('GET',prefix+'/members',undefined,peer.token);
    assert.equal(remaining.body.owner_count,1);
    assert.equal(remaining.body.workspace.owner_id,peer.user.id);
  }finally{await new Promise(r=>server.close(r));db.close();}
});
