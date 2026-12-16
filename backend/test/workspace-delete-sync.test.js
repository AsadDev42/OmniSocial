const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const {openDb}=require('../src/db');
const {createApp}=require('../src/app');

test('workspace removal preserves retained Personal drafts through ordinary two-device sync',async()=>{
  const db=openDb(':memory:');
  let outbound=0;
  const app=createApp(db,{jwtSecret:randomBytes(32).toString('hex'),fetchImpl:async()=>{
    outbound++;throw Error('The isolated journey must not call an external service.');
  }});
  let server;
  await new Promise(resolve=>{server=app.listen(0,'127.0.0.1',resolve);});
  const base='http://127.0.0.1:'+server.address().port+'/api';
  const password='synthetic-sync-fixture-password';
  const request=async(method,path,expected,{token,data}={})=>{
    const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',
      ...(token?{Authorization:'Bearer '+token}:{})},body:data===undefined?undefined:JSON.stringify(data)});
    const result=await res.json();
    assert.equal(res.status,expected,method+' '+path+(result.code?' ['+result.code+']':''));
    return result;
  };
  const account=async name=>request('POST','/auth/register',201,{data:{email:name+'@example.invalid',name,password}});
  const login=async a=>(await request('POST','/auth/login',200,{data:{email:a.user.email,password}})).token;
  const draft=(token,text,workspace_id)=>request('POST','/posts',201,{token,data:{
    platform:'Instagram',text,status:'draft',...(workspace_id?{workspace_id}:{}),
  }});
  const snapshot=token=>request('GET','/sync',200,{token});
  const rowsForSync=rows=>rows.map(({id,platform,text,status})=>({server_id:id,platform,text,status}));
  try {
    const owner=await account('studio-owner'),editor=await account('studio-editor'),other=await account('other-studio');
    // Device B has its own sign-in and cached Personal snapshot. No direct
    // writes to the database: the product's ordinary API creates every row.
    const ownerDeviceB=await login(owner);
    const editorDeviceB=await login(editor);
    const space=(await request('POST','/workspaces',201,{token:owner.token,data:{name:'Autumn launch'}})).workspace;
    const workspace='/workspaces/'+space.id;
    const invite=await request('POST',workspace+'/invite',201,{token:owner.token,data:{email:editor.user.email,role:'editor'}});
    await request('POST',workspace+'/accept',200,{token:editor.token,data:{token:invite.invite_token}});
    const ownerPersonal=await draft(ownerDeviceB,'Owner personal plan');
    const editorPersonal=await draft(editorDeviceB,'Editor personal plan');
    const thirdPersonal=await draft(other.token,'Unrelated personal plan');
    const ownerTeam=await draft(owner.token,'Owner team draft',space.id);
    const ownerTeamSecond=await draft(owner.token,'Second owner team draft',space.id);
    const editorTeam=await draft(editor.token,'Editor team draft',space.id);
    const beforeOther=await snapshot(other.token);
    const devices=[
      {token:ownerDeviceB,personal:ownerPersonal,retained:[ownerTeam,ownerTeamSecond],base:await snapshot(ownerDeviceB)},
      {token:editorDeviceB,personal:editorPersonal,retained:[editorTeam],base:await snapshot(editorDeviceB)},
    ];
    for(const d of devices)assert.deepEqual(d.base.posts.map(row=>row.id),[d.personal.id]);
    await request('DELETE',workspace,200,{token:owner.token});
    for (const d of devices) {
      // Editing a saved Personal draft on a stale device is a routine upload.
      const changed=rowsForSync(d.base.posts).map(row=>({...row,text:'Edited on the older Personal copy'}));
      const rejected=await request('POST','/sync',409,{token:d.token,data:{base_version:d.base.sync_version,posts:changed}});
      assert.equal(rejected.code,'sync_conflict');
      assert.equal(rejected.sync_version,d.base.sync_version+1);
      const next=await snapshot(d.token);
      assert.equal(next.sync_version,rejected.sync_version);
      assert.deepEqual(next.posts.map(p=>p.id).sort((a,b)=>a-b),[d.personal.id,...d.retained.map(p=>p.id)]);
      assert.equal(next.posts.find(p=>p.id===d.personal.id).text,d.personal.text);
      for(const a of d.retained) {
        const moved=next.posts.find(p=>p.id===a.id);
        assert.deepEqual([moved.workspace_id,moved.status,moved.author_id,moved.text],[null,'draft',a.author_id,a.text]);
      }
      const amended=rowsForSync(next.posts).map(row=>row.server_id===d.personal.id?{...row,text:'Reviewed edit'}:row);
      await request('POST','/sync',200,{token:d.token,data:{base_version:next.sync_version,posts:amended}});
      const persisted=(await snapshot(d.token)).posts;
      assert.equal(persisted.find(p=>p.id===d.personal.id).text,'Reviewed edit');
      assert.deepEqual(persisted.filter(p=>p.id!==d.personal.id).map(p=>p.id).sort((a,b)=>a-b),d.retained.map(p=>p.id));
    }
    const afterOther=await snapshot(other.token);
    assert.equal(afterOther.sync_version,beforeOther.sync_version);
    assert.deepEqual(afterOther.posts.map(p=>p.id),[thirdPersonal.id]);
    const current=await snapshot(ownerDeviceB);
    const empty=(await request('POST','/workspaces',201,{token:owner.token,data:{name:'Empty workspace'}})).workspace;
    await request('DELETE','/workspaces/'+empty.id,200,{token:owner.token});
    assert.equal((await snapshot(ownerDeviceB)).sync_version,current.sync_version);
  }finally{
    await new Promise(resolve=>server.close(resolve));db.close();
  }
  assert.equal(outbound,0);
});
