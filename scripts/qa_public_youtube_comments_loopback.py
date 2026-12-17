import json, os, subprocess, pathlib
from playwright.sync_api import sync_playwright, expect
root=pathlib.Path(__file__).resolve().parents[1]
node=r'''
const http=require('node:http'), path=require('node:path'), fs=require('node:fs');
const {openDb}=require('./backend/src/db');
const {signToken}=require('./backend/src/auth');
const {createApp}=require('./backend/src/app');
const db=openDb(':memory:');
const email='ui-fixture@example.invalid', secret='loopback-fixture-no-production', id='Fixture_123';
db.prepare('INSERT INTO users (id,email,password_hash) VALUES (?,?,?)').run(1,email,'irrelevant-fixture-hash');
const log=[];
const api=createApp(db,{jwtSecret:secret,schedulerMode:'off',youtubeCommentsEnv:{OMNI_YOUTUBE_COMMENTS_ENABLED:'1',OMNI_YOUTUBE_COMMENTS_USER_ID:'1',OMNI_YOUTUBE_COMMENTS_VIDEO_IDS:id,OMNI_YOUTUBE_COMMENTS_KEY:'fixture-only'},
 youtubeCommentsFetch:async(url)=>{log.push(url.pathname);return url.pathname.endsWith('/videos')?Response.json({items:[{id,status:{privacyStatus:'public'}}]}):
 Response.json({items:[{snippet:{videoId:id,totalReplyCount:1,topLevelComment:{id:'loopback-comment',snippet:{videoId:id,authorDisplayName:'Disposable reader',textDisplay:'A real local adapter result with fixture upstream.',publishedAt:'2026-12-15T09:30:00Z'}}}}]});}});
const mime={'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.html':'text/html','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;
 if(p==='/__qa_upstream')return res.end(JSON.stringify(log));
 if(p.startsWith('/api/'))return api(req,res);
 const f=path.resolve(process.cwd(),'.'+(p==='/'?'/index.html':p));
 if(!f.startsWith(process.cwd()+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
server.listen(0,'127.0.0.1',()=>console.log(JSON.stringify({base:'http://127.0.0.1:'+server.address().port,email,token:signToken({sub:1},secret)})));
'''
proc=subprocess.Popen(['node','-e',node], cwd=root, text=True, stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,env={**os.environ,'OMNI_QUIET_LOG':'1'})
try:
 setup=json.loads(proc.stdout.readline()); base=setup['base']
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--no-proxy-server'])
  for idx,w in enumerate((390,1440)):
   c=b.new_context(viewport={'width':w,'height':870},is_mobile=w==390,has_touch=w==390)
   c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
   settings={'url':base,'email':setup['email'],'token':setup['token']}
   seed={'sm-backend':json.dumps(settings),'sm-local-owner':base+'|'+setup['email'],'sm-onboard-manual':'1'}
   c.add_init_script('if (window===top) for(const [k,v] of Object.entries('+json.dumps(seed)+')) if(!localStorage.getItem(k))localStorage.setItem(k,v)')
   page=c.new_page()
   page.goto(base+'/#inbox')
   page.locator('#in-sources-toggle').click()
   area=page.locator('.yt-comments'); area.locator('summary').click()
   assert len(c.request.get(base+'/__qa_upstream').json())==idx*2
   page.locator('#yt-comments-video').fill('Fixture_123')
   area.get_by_role('button',name='Load YouTube comments').click()
   expect(area.locator('#yt-comments-results')).to_contain_text('A real local adapter result with fixture upstream.',timeout=10000)
   assert c.request.get(base+'/__qa_upstream').json()[idx*2:]==['/youtube/v3/videos','/youtube/v3/commentThreads']
   print(w,'PASS real browser / signed Express endpoint / both fixture upstream operations; no YouTube contact',flush=True)
   c.close()
  b.close()
finally:
 proc.terminate();proc.wait(timeout=5)
