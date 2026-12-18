"""Settings keeps one server download action and protects prior-account browser data."""
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
FIXTURE=r"""
const express=require('./backend/node_modules/express');
const {openDb}=require('./backend/src/db');const {createApp}=require('./backend/src/app');
const db=openDb(':memory:'), app=express();
app.use(express.static(process.cwd()));
app.use(createApp(db,{jwtSecret:'settings-sync-isolated-browser'}));
const server=app.listen(0,'127.0.0.1',async()=>{
  try{
    const base='http://127.0.0.1:'+server.address().port, password='fixture-only-710';
    const request=async(path, body, token)=>{
      const r=await fetch(base+path,{method:'POST',headers:{
        'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})
      },body:JSON.stringify(body)});
      if(!r.ok)throw new Error(path+' '+r.status);
      return r.json();
    };
    const owner='first-owner@example.invalid', current='current-owner@example.invalid';
    await request('/api/auth/register',{name:'Previous owner',email:owner,password});
    const signed=await request('/api/auth/register',{name:'Current owner',email:current,password});
    await request('/api/posts',{text:'Server only draft',platform:'Instagram',status:'draft'},signed.token);
    await request('/api/accounts',{platform:'Instagram',handle:'@server_demo',note:'Server account note'},signed.token);
    console.log('FIXTURE '+JSON.stringify({base,owner,current,password}));
  }catch(e){console.error(e);process.exit(1);}
});
"""
env={**os.environ,"OMNI_QUIET_LOG":"1","NODE_USE_ENV_PROXY":"0"}
server=subprocess.Popen(["node","-e",FIXTURE],cwd=ROOT,env=env,stdout=subprocess.PIPE,text=True)
def stored_posts(page):
    return page.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]').map(p=>p.text)")

try:
    fixture=next((json.loads(x[8:]) for x in server.stdout if x.startswith("FIXTURE ")),None)
    assert fixture
    url=fixture["base"]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
        for width in (390,1440):
            context=browser.new_context(viewport={"width":width,"height":920},service_workers="block",accept_downloads=True)
            context.add_init_script("""(({url,owner,withPost})=>{
              if(sessionStorage.getItem('sync-fixture'))return;
              sessionStorage.setItem('sync-fixture','true');
              if(withPost)localStorage.setItem('sm-posts',JSON.stringify([{id:17,platform:'Instagram',status:'draft',text:'Previous local draft'}]));
              localStorage.setItem('sm-accounts-list',JSON.stringify([{name:'Instagram — Previous demo',user:'@previous_demo',url:'',color:'#888'}]));
              localStorage.setItem('sm-local-owner',url+'|'+owner);
              localStorage.setItem('sm-backend-host',new URL(url).host);
            })("""+json.dumps({"url":url,"owner":fixture["owner"],"withPost":width==1440})+");")
            local_posts=["Previous local draft"] if width==1440 else []
            interrupted=[False]; omit_accounts=[False]; writes=[]
            def route(r):
                u=urlsplit(r.request.url)
                if u.netloc!=urlsplit(url).netloc:return r.abort()
                if u.path=="/api/sync":
                    if r.request.method=="POST":writes.append(r.request.post_data)
                    if r.request.method=="GET" and interrupted[0]:
                        interrupted[0]=False
                        return r.abort("failed")
                    if r.request.method=="GET" and omit_accounts[0]:
                        omit_accounts[0]=False
                        real=r.fetch()
                        snapshot=real.json()
                        del snapshot["accounts"]
                        return r.fulfill(response=real,json=snapshot)
                return r.continue_()
            context.route("**/*",route)
            page=context.new_page();page.goto(url+"/#settings")
            page.locator("#be-url").fill(url)
            page.locator("#be-email").fill(fixture["current"])
            page.locator("#be-pass").fill(fixture["password"])
            page.get_by_role("button",name="Sign in",exact=True).click()
            expect(page.locator("#be-status")).to_contain_text(fixture["current"])
            download=page.get_by_role("button",name="Download server data",exact=True)
            expect(download).to_have_count(1)
            banner=page.locator("#sync-banner")
            expect(banner).to_contain_text("Upload is paused until you confirm ownership.")
            recovery=page.get_by_role("button",name="Open backup tools",exact=True)
            backup=page.get_by_role("button",name="Export backup",exact=True)
            expect(recovery).to_be_visible()
            expect(page.locator('#s-settings [data-act="exportData"]')).to_have_count(1)
            page.get_by_role("button",name="Upload local data",exact=True).click()
            expect(page.locator("#be-status")).to_contain_text("belongs to another account")
            expect(page.locator("#sync-mine-btn")).to_be_focused()
            assert not writes and stored_posts(page)==local_posts
            interrupted[0]=True
            download.press("Enter")
            expect(page.locator("#be-status")).to_contain_text("Request failed")
            expect(recovery).to_be_visible()
            assert not writes and stored_posts(page)==local_posts
            if width==390:
                omit_accounts[0]=True
                download.press("Enter")
                expect(page.locator("#be-status")).to_contain_text("did not return every personal data category")
                assert stored_posts(page)==local_posts
                assert page.evaluate("JSON.parse(localStorage.getItem('sm-accounts-list'))[0].user")=="@previous_demo"
            downloads=[]
            page.on("download", lambda download: downloads.append(download))
            recovery.press("Enter")
            expect(page.locator("#library-backup-title")).to_be_focused()
            assert not downloads
            with page.expect_download() as saved: backup.press("Enter")
            restored=json.loads(Path(saved.value.path()).read_text())
            assert [p["text"] for p in restored["posts"]]==local_posts
            assert [a['user'] for a in restored['extra']['sm-accounts-list']]==['@previous_demo']
            download.press("Enter")
            expect(page.locator("#ask-msg")).to_contain_text("1 saved social account")
            expect(page.locator("#ask-msg")).to_contain_text("This is not a merge")
            expect(page.locator("#ask-cancel")).to_be_focused()
            page.locator("#ask-cancel").press("Enter")
            assert stored_posts(page)==local_posts
            page.get_by_role("button",name="This local data belongs to me",exact=True).click()
            expect(page.locator("#ask-msg")).to_contain_text("This does not upload or replace anything.")
            expect(page.locator("#ask-cancel")).to_be_focused()
            page.locator("#ask-ok" if width==1440 else "#ask-cancel").press("Enter")
            owner=page.evaluate("localStorage.getItem('sm-local-owner')")
            assert owner == url+"|"+(fixture["current"] if width==1440 else fixture["owner"])
            assert not writes and stored_posts(page)==local_posts
            download.press("Enter")
            expect(page.locator("#ask-msg")).to_contain_text("This is not a merge")
            page.locator("#ask-ok").click()
            expect(page.locator("#toast")).to_contain_text("Server data applied")
            assert stored_posts(page)==["Server only draft"]
            expect(download).to_have_count(1)
            expect(banner).to_be_hidden()
            page.goto(url+"/#accounts")
            expect(page.locator('#s-accounts')).to_be_visible()
            expect(page.locator('#s-accounts')).to_contain_text('@server_demo')
            expect(page.locator('#s-accounts')).not_to_contain_text('@previous_demo')
            page.reload()
            expect(page.locator('#s-accounts')).to_contain_text('@server_demo')
            expect(page.locator('#s-accounts')).not_to_contain_text('@previous_demo')
            assert page.evaluate("JSON.parse(localStorage.getItem('sm-notes'))[0]")=="Server account note"
            assert not writes
            print(width,"one download; wrong-account push blocked; interruption and cancel preserve local data; backup and confirmed social-account replacement verified",flush=True)
            context.close()
        browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
