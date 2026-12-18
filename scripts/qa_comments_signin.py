"""Real loopback Comments sign-in, with no provider calls."""
import json
import os
import subprocess
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
APP=r"""
const {openDb}=require('./backend/src/db');
const {createApp}=require('./backend/src/app');
const {hashPassword}=require('./backend/src/auth');
(async()=>{
const db=openDb(':memory:');
const password=await hashPassword('Synthetic-comments-qa-pass!');
db.prepare("INSERT INTO users(id,email,password_hash,name) VALUES(1,?,?,?)")
  .run('comments@example.invalid',password,'QA Comment Reviewer');
const app=createApp(db,{jwtSecret:'fixture-comments-login-no-network-only',fetchImpl:async()=>{throw Error('No outbound provider transport');}});
const server=app.listen(0,'127.0.0.1',()=>console.log(server.address().port));
})().catch(err=>{console.error(err);process.exitCode=1;});
"""
env={**os.environ,"NODE_USE_ENV_PROXY":"0","OMNI_QUIET_LOG":"1"}
proc=subprocess.Popen(["node","-e",APP],cwd=ROOT,env=env,stdout=subprocess.PIPE,text=True)
try:
    line=proc.stdout.readline().strip()
    assert line.isdigit(),line
    base="http://127.0.0.1:"+line
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
        for width in (320,390,1440):
            ctx=browser.new_context(viewport={"width":width,"height":850},has_touch=width<760,service_workers="block")
            calls=[];outside=[]
            def serve(route):
                req=route.request
                u=urlsplit(req.url)
                if u.netloc!=urlsplit(base).netloc:
                    outside.append(u.netloc);return route.abort()
                if u.path.startswith("/api/"):
                    calls.append((req.method,u.path))
                    return route.continue_()
                f=ROOT/(u.path.strip("/") or "index.html")
                return route.fulfill(path=f) if f.is_file() else route.abort()
            ctx.route("**/*",serve)
            p=ctx.new_page()
            p.goto(base+"/#comments")
            l=p.locator
            expect(l("#comments-title")).to_be_visible()
            opener=l("#comments-signin")
            expect(opener).to_be_visible()
            l("#s-comments summary").filter(has_text="Instagram comments").click()
            expect(l("#s-comments").get_by_role("button",name="Check workspace connections")).to_be_hidden()
            l(".yt-comments summary").click()
            expect(l("#yt-comments-form")).to_be_hidden()
            expect(l("#yt-comments-access a")).to_be_hidden()
            assert not calls
            opener.focus();opener.press("Enter")
            expect(l("#settings-title")).to_have_text("Sign in for Comments")
            expect(l("#be-url")).to_be_focused()
            l("#be-url").fill(base)
            l("#be-email").fill("comments@example.invalid")
            l("#be-pass").fill("Synthetic-comments-qa-pass!")
            with p.expect_response(lambda res:res.url.endswith("/api/auth/login")) as reply:
                p.get_by_role("button",name="Sign in",exact=True).click()
                if l("#ask-dialog").is_visible():l("#ask-ok").click()
            assert reply.value.status==200
            expect(p).to_have_url(base+"/#comments")
            expect(l("#comments-title")).to_be_visible()
            expect(l("#comments-signin")).to_be_hidden()
            expect(l("#s-inbox")).to_be_hidden()
            assert not outside and not any("meta-inbox" in path or "youtube" in path for _,path in calls),calls
            print(width,"PASS Comments → real sign-in → Comments without provider reads",flush=True)
            ctx.close()
        browser.close()
finally:
    proc.terminate()
    proc.wait(timeout=8)
