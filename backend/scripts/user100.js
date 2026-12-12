// 100-user real-world test: distinct IPs (trust proxy + XFF), in-memory DB
process.env.OMNI_QUIET_LOG='1';
const path=require('path').join(__dirname,'..');
const {openDb}=require(path+'/src/db');
const {createApp}=require(path+'/src/app');
const PLATFORMS=["Instagram","Facebook Page","Facebook Group","LinkedIn Profile","LinkedIn Page","YouTube","TikTok","X (Twitter)","Threads","Pinterest","Snapchat","WhatsApp Business","Telegram Channel","Discord","Reddit","Google Business Profile","Bluesky","Mastodon","Tumblr"];
const ARCH=[
 ['creator','Mobile creator'],['agency','Agency owner'],['freelancer','Freelancer'],['smallbiz','Small business'],
 ['editor','Team editor'],['viewer','Team viewer/client'],['heavy','Heavy poster 100 posts'],['analytics','Analytics watcher'],
 ['outreach','Outreach wala'],['newbie','Naya user / galat data']];
const personas=[];
for(let a=0;a<10;a++)for(let v=0;v<10;v++)personas.push({id:a*10+v+1,arch:ARCH[a][0],label:`${ARCH[a][1]} #${v+1}`,variant:v,
 device:v%2?'desktop':'mobile',platform:PLATFORMS[(a*10+v)%19]});
let base; const stats={req:0,byStatus:{},lat:[],errors:[]};
async function call(p,method,url,body,token,raw=false){
 const t0=Date.now(); stats.req++;
 const res=await fetch(base+url,{method,headers:{'Content-Type':'application/json','X-Forwarded-For':`198.51.100.${p.id}`,
  ...(token?{Authorization:`Bearer ${token}`}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 const txt=await res.text(); stats.lat.push(Date.now()-t0); stats.byStatus[res.status]=(stats.byStatus[res.status]||0)+1;
 let json={}; try{json=JSON.parse(txt)}catch{}
 return {status:res.status,json,text:txt};
}
const today=new Date().toISOString().slice(0,10);
const future=new Date(Date.now()+864e5*7).toISOString().slice(0,10);
async function runPersona(p){
 const checks=[]; const chk=(name,cond,detail='')=>{checks.push({name,ok:!!cond,detail}); if(!cond)stats.errors.push(`P${p.id} ${p.label}: ${name} ${detail}`)};
 const email=`user${p.id}@test.pk`, pw='password123';
 let r=await call(p,'POST','/api/auth/register',{email,password:pw,name:p.label});
 chk('register',r.status===201,JSON.stringify(r.json).slice(0,120)); const token=r.json.token; const uid=r.json.user&&r.json.user.id;
 r=await call(p,'POST','/api/auth/login',{email,password:'ghalat-password'}); chk('ghalat login 401',r.status===401,''+r.status);
 r=await call(p,'POST','/api/auth/login',{email,password:pw}); chk('login',r.status===200,''+r.status);
 r=await call(p,'GET','/api/auth/me',undefined,token); chk('me',r.status===200&&r.json.user.email===email);
 r=await call(p,'GET','/api/workspaces',undefined,token); chk('personal workspace',r.status===200&&r.json.workspaces.length>=1);
 const ws=r.json.workspaces&&r.json.workspaces[0]&&r.json.workspaces[0].id;
 // connect flow (provider verify nahi hai -> pending honest 409 expected)
 r=await call(p,'POST','/api/connections/start',{platform:p.platform,handle:'@user'+p.id,provider:'bulkpublish'},token);
 chk('connect start',r.status===200&&r.json.state,JSON.stringify(r.json).slice(0,120));
 const connId=r.json.connection_id, state=r.json.state;
 r=await call(p,'POST','/api/connections/complete',{connection_id:connId,state,external_account_id:'ext'+p.id},token);
 chk('connect complete bina verify pending (409, jhoota connected nahi)',r.status===409,''+r.status+' '+JSON.stringify(r.json).slice(0,100));
 r=await call(p,'GET','/api/connections',undefined,token); chk('connections list',r.status===200&&r.json.connections.length===1);
 r=await call(p,'DELETE',`/api/connections/${connId}`,undefined,token);
 chk('disconnect',r.status===200&&r.json.connection.status==='disconnected');
 // posts: draft -> review -> ready (schedule)
 const texts=[`Post ${p.id} hello duniya`,`اردو caption ${p.id} 🎬 #video`,`Line1\nLine2 ${p.id}`];
 let postId;
 for(let i=0;i<3;i++){ r=await call(p,'POST','/api/posts',{platform:p.platform,text:texts[i],date:future,time:'09:00',status:i===0?'draft':i===1?'review':'ready',workspace_id:ws},token);
   chk('post create '+i,r.status===201,JSON.stringify(r.json).slice(0,120)); if(i===0)postId=r.json.id; }
 r=await call(p,'PUT',`/api/posts/${postId}`,{status:'ready'},token); chk('approval ready (owner)',r.status===200&&r.json.status==='ready',JSON.stringify(r.json).slice(0,120));
 r=await call(p,'GET','/api/posts?limit=5000',undefined,token); chk('queue list',r.status===200&&r.json.total>=3);
 r=await call(p,'GET','/api/posts/due',undefined,token); chk('due list',r.status===200);
 r=await call(p,'GET','/api/queue',undefined,token); chk('publish queue',r.status===200);
 // analytics
 for(let i=0;i<3;i++){ r=await call(p,'POST','/api/analytics',{platform:p.platform,date:today,followers:1000+p.id*10+i*50,reach:5000,engagement:300,posts_count:5},token);
   chk('analytics record '+i,r.status===201||r.status===200,JSON.stringify(r.json).slice(0,100)); }
 r=await call(p,'GET','/api/analytics/summary',undefined,token); chk('analytics summary 19 platforms',r.status===200&&JSON.stringify(r.json).length>100);
 r=await call(p,'GET','/api/analytics/export.csv',undefined,token); chk('analytics CSV',r.status===200&&r.text.includes(','));
 // outreach/library/bio/inbox/accounts
 r=await call(p,'POST','/api/outreach',{brand:'Brand '+p.id,from_account:'@user'+p.id,status:'sent',date:today},token); chk('outreach',r.status===201);
 r=await call(p,'POST','/api/library',{kind:'hashtag',name:'Set '+p.id,content:'#design #video'},token); chk('library',r.status===201);
 r=await call(p,'POST','/api/bio-links',{name:'Portfolio',url:'https://example.com/'+p.id},token); chk('bio link',r.status===201);
 r=await call(p,'POST','/api/inbox',{platform:p.platform,sender:'@fan'+p.id,message:'Salam, price kya hai?',status:'new'},token); chk('inbox',r.status===201,JSON.stringify(r.json).slice(0,100));
 r=await call(p,'POST','/api/accounts',{platform:p.platform,handle:'@user'+p.id,connected:false},token); chk('account note',r.status===201);
 // share link client approval
 r=await call(p,'POST',`/api/posts/${postId}/share`,{},token); chk('share link',r.status===200||r.status===201,JSON.stringify(r.json).slice(0,150));
 const shareTok=r.json.token||r.json.share_token||(r.json.url||'').split('/').pop();
 if(shareTok){ const pub={id:p.id}; let r2=await call(pub,'GET',`/api/share/${shareTok}`); chk('share public view',r2.status===200,''+r2.status);
   r2=await call(pub,'POST',`/api/share/${shareTok}/comment`,{name:'Client',body:'Theek hai',decision:'approve'}); chk('share approve',r2.status===200||r2.status===201,''+r2.status); }
 // export / sync round-trip
 r=await call(p,'GET','/api/auth/export',undefined,token); chk('account export',r.status===200&&Array.isArray(r.json.posts)&&r.json.posts.length>=3);
 r=await call(p,'GET','/api/sync',undefined,token); chk('sync load',r.status===200);
 // invalid / empty / edge data (har persona kuch na kuch)
 r=await call(p,'POST','/api/posts',{platform:p.platform,text:'',status:'draft'},token); chk('khali post reject',r.status===400,''+r.status);
 r=await call(p,'POST','/api/posts',{platform:'NoSuchPlatform',text:'x'},token); chk('ghalat platform reject',r.status===400,''+r.status);
 r=await call(p,'POST','/api/posts',{platform:p.platform,text:'x',date:'2026-02-30'},token); chk('ghalat date reject',r.status===400,''+r.status);
 r=await call(p,'POST','/api/posts',{platform:p.platform,text:'x'.repeat(5000),status:'draft'},token); chk('lambi post 5000 chars',r.status===201,''+r.status);
 r=await call(p,'GET','/api/posts?limit=abc',undefined,token); chk('ghalat limit reject',r.status===400,''+r.status);
 r=await call(p,'GET','/api/posts',undefined,'nakli-token'); chk('nakli token 401',r.status===401,''+r.status);
 // archetype khaas
 if(p.arch==='heavy'){ const posts=Array.from({length:100},(_,i)=>({platform:p.platform,text:`Bulk post ${i} user ${p.id}`,date:future,time:'10:00',status:'draft'}));
   r=await call(p,'POST','/api/sync',{posts},token); chk('100 posts sync import',r.status===200&&r.json.counts&&r.json.counts.posts===100,JSON.stringify(r.json).slice(0,150));
   r=await call(p,'GET','/api/posts?limit=5000',undefined,token); chk('100+ posts list',r.status===200&&r.json.total>=100,'total='+(r.json.total)); }
 if(p.arch==='agency'||p.arch==='smallbiz'){
   r=await call(p,'POST','/api/workspaces',{name:'Team '+p.id},token); chk('team workspace',r.status===201);
   const tws=r.json.workspace.id;
   r=await call(p,'POST',`/api/workspaces/${tws}/invite`,{email:`member${p.id}@test.pk`,role:'editor'},token);
   chk('team invite editor',r.status===201&&r.json.invite_token,JSON.stringify(r.json).slice(0,120));
   p._invite={ws:tws,token:r.json.invite_token,email:`member${p.id}@test.pk`};
   r=await call(p,'GET',`/api/workspaces/${tws}/members`,undefined,token); chk('members list',r.status===200&&r.json.members.length>=2);
   r=await call(p,'GET',`/api/workspaces/${tws}/audit`,undefined,token); chk('audit log',r.status===200);
 }
 if(p.arch==='editor'||p.arch==='viewer'){
   // doosray owner ki team mein join karke role flow (owner yahi persona banata hai, phir member account)
   r=await call(p,'POST','/api/workspaces',{name:'Client Team '+p.id},token); const tws=r.json.workspace.id;
   const role=p.arch;
   r=await call(p,'POST',`/api/workspaces/${tws}/invite`,{email:`joiner${p.id}@test.pk`,role},token);
   const invTok=r.json.invite_token; chk('invite '+role,r.status===201);
   const jp={id:p.id}; let r2=await call(jp,'POST','/api/auth/register',{email:`joiner${p.id}@test.pk`,password:pw,name:'Joiner '+p.id});
   const jtok=r2.json.token; chk('joiner register',r2.status===201,''+r2.status);
   r2=await call(jp,'POST',`/api/workspaces/${tws}/accept`,{token:invTok},jtok); chk(role+' accept invite',r2.status===200&&r2.json.role===role,JSON.stringify(r2.json).slice(0,100));
   r2=await call(jp,'POST','/api/posts',{platform:p.platform,text:role+' ki post',date:future,time:'11:00',status:'draft',workspace_id:tws},jtok);
   if(role==='editor'){ chk('editor draft bana sakta hai',r2.status===201,''+r2.status);
     const ep=r2.json.id; r2=await call(jp,'PUT',`/api/posts/${ep}`,{status:'ready'},jtok);
     chk('editor approve NAHI kar sakta',r2.status===403,''+r2.status);
     r=await call(p,'PUT',`/api/posts/${ep}`,{status:'ready'},token); chk('owner approve karta hai',r.status===200,''+r.status);
   } else { chk('viewer post NAHI bana sakta',r2.status===403,''+r2.status);
     r2=await call(jp,'GET','/api/posts?limit=10',undefined,jtok); chk('viewer dekh sakta hai',r2.status===200); }
   // disconnect ijazat: editor/viewer connect nahi kar sakta
   r2=await call(jp,'POST','/api/connections/start',{platform:p.platform,handle:'@x'+p.id,provider:'bulkpublish',workspace_id:tws},jtok);
   chk(role+' connect NAHI kar sakta (admin+)',r2.status===403,''+r2.status);
 }
 if(p.arch==='newbie'){
   r=await call(p,'POST','/api/auth/register',{email:'ghalat-email',password:'short'}); chk('ghalat register reject',r.status===400,''+r.status);
   r=await call(p,'POST','/api/posts',{platform:p.platform,text:'ready baghair date',status:'ready'},token); chk('ready baghair date reject',r.status===400,''+r.status);
   r=await call(p,'POST','/api/analytics',{platform:p.platform,date:'2999-01-01',followers:10},token); chk('mustaqbil analytics reject',r.status===400,''+r.status);
   r=await call(p,'POST','/api/bio-links',{name:'Bad',url:'javascript:alert(1)'},token); chk('javascript link reject',r.status===400,''+r.status);
 }
 const passed=checks.filter(c=>c.ok).length;
 return {id:p.id,label:p.label,arch:p.arch,device:p.device,platform:p.platform,checks:checks.length,passed,failed:checks.filter(c=>!c.ok)};
}
(async()=>{
 const db=openDb(':memory:');
 const app=createApp(db,{jwtSecret:'test-secret-100-users',trustProxy:1});
 const srv=await new Promise(r=>{const s=app.listen(0,()=>r(s))});
 base=`http://127.0.0.1:${srv.address().port}`;
 const t0=Date.now(); const results=[]; let idx=0;
 async function worker(){ while(idx<personas.length){ const p=personas[idx++]; results.push(await runPersona(p)); } }
 await Promise.all(Array.from({length:10},worker));
 const secs=((Date.now()-t0)/1000).toFixed(1);
 results.sort((a,b)=>a.id-b.id);
 const lat=stats.lat.sort((a,b)=>a-b);
 const pct=q=>lat[Math.min(lat.length-1,Math.floor(lat.length*q))];
 console.log(JSON.stringify({secs,requests:stats.req,byStatus:stats.byStatus,
   latencyMs:{p50:pct(.5),p95:pct(.95),p99:pct(.99),max:lat[lat.length-1]},
   personasPass:results.filter(r=>r.failed.length===0).length,
   checksTotal:results.reduce((s,r)=>s+r.checks,0),checksPass:results.reduce((s,r)=>s+r.passed,0),
   failures:results.flatMap(r=>r.failed.map(f=>({persona:r.id,label:r.label,...f})))},null,1));
 if(process.env.USER100_OUT)require('fs').writeFileSync(process.env.USER100_OUT,JSON.stringify(results,null,1));

 // --- Extra real-world: same IP (office/NAT) 100 register + sync conflict ---
 const natCall=async(method,url,body,token)=>{const res=await fetch(base+url,{method,headers:{'Content-Type':'application/json','X-Forwarded-For':'203.0.113.99',...(token?{Authorization:`Bearer ${token}`}:{})},body:body===undefined?undefined:JSON.stringify(body)});return{status:res.status,json:await res.json().catch(()=>({}))}};
 let natOk=0; for(let i=1;i<=100;i++){const r=await natCall('POST','/api/auth/register',{email:`nat${i}@test.pk`,password:'password123'}); if(r.status===201)natOk++;}
 console.log('same-IP NAT register ok:',natOk,'/100');
 const u=await natCall('POST','/api/auth/register',{email:'twodevice@test.pk',password:'password123'});
 let r=await natCall('GET','/api/sync',undefined,u.json.token); const v0=r.json.sync_version;
 r=await natCall('POST','/api/sync',{posts:[{platform:'Instagram',text:'device A',status:'draft'}],base_version:v0},u.json.token);
 console.log('sync device A:',r.status,'version',r.json.sync_version);
 r=await natCall('POST','/api/sync',{posts:[{platform:'Instagram',text:'device B purana base',status:'draft'}],base_version:v0},u.json.token);
 console.log('sync device B purana base (409 hona chahiye):',r.status);
 r=await natCall('GET','/api/sync',undefined,u.json.token);
 console.log('sync final posts (device A mehfooz):',r.json.posts.map(p=>p.text).join(' | '));
 srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
