"""Isolated 390px Compose → Express/SQLite → 1440px Queue title sync."""
import json, os, subprocess
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request,urlopen
from playwright.sync_api import sync_playwright,expect
fixture=r"""
const express=require('./backend/node_modules/express'),{openDb}=require('./backend/src/db'),{createApp}=require('./backend/src/app');
const db=openDb(':memory:'), web=express();
web.get('/sw.js',(_,res)=>res.sendStatus(404));web.use(express.static(process.cwd()));
web.post('/__fixture-connect',(_,res)=>{
 const user=db.prepare("SELECT id FROM users WHERE email='demo@example.invalid'").get();
 let ws=db.prepare("SELECT id FROM workspaces WHERE owner_id=? ORDER BY id").get(user.id);
 if(!ws){
   const insert=db.prepare("INSERT INTO workspaces(name,owner_id) VALUES('Synthetic',?)").run(user.id);
   ws={id:Number(insert.lastInsertRowid)};
   db.prepare("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES (?,?,'demo@example.invalid','owner','active')").run(ws.id,user.id);
 }
 db.prepare("INSERT INTO social_connections(workspace_id,connected_by,platform,handle,status,external_account_id,connected_at) VALUES (?,?,'YouTube','@qa_video','connected','qa-channel',datetime('now'))").run(ws.id,user.id);
 res.json({ok:true});
});
web.use(createApp(db,{jwtSecret:'isolated-youtube-title-sqlite-browser'}));
const srv=web.listen(0,'127.0.0.1',()=>console.log('FIXTURE '+srv.address().port));
"""
os.environ["OMNI_QUIET_LOG"]="1"
p=subprocess.Popen(["node","-e",fixture], cwd=Path(__file__).resolve().parents[1], stdout=subprocess.PIPE,text=True)
try:
 port=next(s.split()[1] for s in p.stdout if s.startswith("FIXTURE "))
 base="http://127.0.0.1:"+port
 email="demo@example.invalid"
 passw="test-only-secret-video"
 def request(path,body=None,token=None):
  h={"Content-Type":"application/json"}
  if token: h['Authorization']="Bearer "+token
  with urlopen(Request(base+path,data=None if body is None else json.dumps(body).encode(),headers=h),timeout=20) as r: return json.load(r)
 token=request("/api/auth/register",dict(name="Fixture",email=email,password=passw))["token"]
 request("/api/accounts",dict(platform="YouTube",handle="@qa_video"),token)
 request("/__fixture-connect",{})
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox"])
  sessions=[]
  title="Video title 🎬, take 2"; caption="This description is separate.\nNew line."
  for w in (390,1440):
   ctx=browser.new_context(viewport={"width":w,"height":900},has_touch=w==390)
   ctx.route("**/*",lambda route: route.continue_() if urlsplit(route.request.url).netloc==urlsplit(base).netloc else route.abort())
   init="if(window===top){localStorage.setItem('sm-onboard-manual','1');localStorage.setItem('sm-backend', "+json.dumps(json.dumps(dict(url=base,token=token,email=email)))+");localStorage.setItem('sm-local-owner',"+json.dumps(base+"|"+email)+");}"
   ctx.add_init_script(init); page=ctx.new_page(); page.set_default_timeout(20000); page.set_default_navigation_timeout(40000)
   page.goto(base+"/#settings")
   expect(page.locator("#be-status")).to_contain_text(email)
   download=page.get_by_role("button",name="Download server data",exact=True)
   download.click()
   expect(page.locator("#ask-ok")).to_be_visible();page.locator("#ask-ok").click()
   expect(page.locator("#toast")).to_contain_text("Server data applied")
   sessions.append((ctx,page))
   if w==390:
    page.goto(base+"/#composer")
    page.locator("#p-platform").select_option("YouTube")
    page.locator("#p-type").select_option("video")
    page.locator("#p-account").select_option("@qa_video")
    page.locator("#p-text").fill(caption);page.locator("#p-youtube-title").fill(title)
    page.locator("#add-post-btn").click()
    expect(page.locator("#toast")).to_contain_text("Added to queue")
    page.goto(base+"/#settings")
    page.get_by_role("button",name="Upload local data",exact=True).click()
    if page.locator("#ask-ok").is_visible():page.locator("#ask-ok").click()
    for _ in range(20):
     snap=request("/api/sync",token=token)
     if any(x.get("youtube_title")==title and x["text"]==caption for x in snap["posts"]): break
     page.wait_for_timeout(500)
    else: raise AssertionError(page.locator("#be-status").inner_text())
   else:
    page.goto(base+"/#queue")
    expect(page.locator("#posts")).to_contain_text(title)
    expect(page.locator("#posts")).to_contain_text("This description is separate.")
    assert page.evaluate("JSON.parse(localStorage.getItem('sm-posts')).some(p=>p.youtube_title==="+json.dumps(title)+")")
  print("390 save/upload → real SQLite → 1440 independent download/Queue: exact title and caption")
  for ctx, _ in sessions: ctx.close()
  browser.close()
finally:
 p.terminate();p.wait(timeout=10)
