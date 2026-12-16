"""Click the real Team dialog while a synthetic invitee accepts the invitation."""
import json
import os
import subprocess
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SERVER=r"""
const express=require('./backend/node_modules/express'),{openDb}=require('./backend/src/db'),
      {createApp}=require('./backend/src/app');
const app=express(),db=openDb(':memory:');
app.get('/sw.js',(_,res)=>res.sendStatus(404));
app.use(express.static(process.cwd()));
app.use(createApp(db,{jwtSecret:'synthetic-invitation-acceptance'}));
const s=app.listen(0,'127.0.0.1',()=>console.log('fixture '+s.address().port));"""
process=subprocess.Popen(["node","-e",SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True,
    env={**os.environ,"OMNI_QUIET_LOG":"1"})
try:
    port=next(line.split()[1] for line in process.stdout if line.startswith("fixture "))
    base="http://127.0.0.1:"+port
    def rpc(method,path,body=None,token=None):
        h={"Content-Type":"application/json"}
        if token: h["Authorization"]="Bearer "+token
        data=None if body is None else json.dumps(body).encode()
        with urlopen(Request(base+path,data=data,headers=h,method=method),timeout=15) as response:
            return json.load(response)
    def register(name):
        email=f"{name}@example.invalid"
        row=rpc("POST","/api/auth/register",
                {"email":email,"password":"integration-only-925","name":name})
        return email,row["token"]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox"])
        for width in (390,1440):
            owner,token=register("owner"+str(width))
            member,member_token=register("editor"+str(width))
            still_pending=f"pending{width}@example.invalid"
            ws=rpc("POST","/api/workspaces",{"name":"QA Workspace"},token)["workspace"]["id"]
            inv=rpc("POST",f"/api/workspaces/{ws}/invite",{"email":member,"role":"editor"},token)
            second=rpc("POST",f"/api/workspaces/{ws}/invite",{"email":still_pending},token)
            ctx=browser.new_context(viewport={"width":width,"height":940},has_touch=width<500)
            calls=[]
            def local_only(route):
                u=urlsplit(route.request.url)
                if u.netloc!=urlsplit(base).netloc: return route.abort()
                if route.request.method=="DELETE": calls.append(u.path)
                return route.continue_()
            ctx.route("**/*",local_only)
            ctx.add_init_script("""if(window===top){
              localStorage.setItem('sm-backend',%s);
              localStorage.setItem('sm-workspace-id',%s);
              localStorage.setItem('sm-local-owner',%s);
            }"""%(json.dumps(json.dumps({"url":base,"token":token,"email":owner})),json.dumps(str(ws)),json.dumps(base+"|"+owner)))
            page=ctx.new_page()
            page.set_default_timeout(17000)
            page.set_default_navigation_timeout(25000)
            page.goto(base+"/#team")
            expect(page.locator("#team-status")).to_contain_text("Your role:")
            current=page.locator("#team-list .item").filter(has_text=member)
            current.get_by_role("button",name="Cancel invitation").click()
            expect(page.locator("#ask-msg")).to_contain_text("cancel the invitation")
            rpc("POST",f"/api/workspaces/{ws}/accept",{"token":inv["invite_token"]},member_token)
            with page.expect_response(lambda response: "/invitations/" in response.url and response.request.method=="DELETE") as result:
                page.locator("#ask-ok").click()
            assert result.value.status==409
            expect(current).to_contain_text("Active")
            pending=page.locator("#team-list .item").filter(has_text=still_pending)
            pending.get_by_role("button",name="Replace link").click()
            expect(page.locator("#ask-msg")).to_contain_text("Replace the invitation link")
            newer=rpc("POST",f"/api/workspaces/{ws}/invite",
                      {"email":still_pending,"replace":True,"revision":second["invite_revision"]},token)
            with page.expect_response(lambda response: response.url.endswith("/invite") and response.request.method=="POST") as result:
                page.locator("#ask-ok").click()
            assert result.value.status==409
            current_server=rpc("GET",f"/api/workspaces/{ws}/members",token=token)
            assert next(m for m in current_server["members"] if m["email"]==still_pending)["invite_revision"]==newer["invite_revision"]
            expect(pending).to_contain_text("Invited")
            pending.get_by_role("button",name="Cancel invitation").click()
            with page.expect_response(lambda response: "/invitations/" in response.url and response.request.method=="DELETE") as result:
                page.locator("#ask-ok").click()
            assert result.value.status==200
            expect(pending).to_have_count(0)
            expect(current).to_contain_text("Active")
            assert len(calls)==2 and all("/invitations/" in path for path in calls)
            print(f"{width}: stale confirmation leaves the new Editor active, newer link survives stale replacement, current invite cancels",flush=True)
            ctx.close()
        browser.close()
finally:
    process.terminate()
    process.wait(timeout=10)
