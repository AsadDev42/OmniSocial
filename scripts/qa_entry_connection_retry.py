"""Transient entry recovery through a real local session and controlled connection reads."""
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
from uuid import uuid4
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SERVER=r"""
const {createApp}=require('./backend/src/app'),{openDb}=require('./backend/src/db');
const db=openDb(':memory:');
const app=createApp(db,{registrationOpen:true,jwtSecret:require('node:crypto').randomBytes(32).toString('hex'),
    env:{},fetchImpl(){throw Error('No provider is allowed in this fixture');}});
const srv=app.listen(0,'127.0.0.1',()=>console.log('PORT '+srv.address().port));
process.on('SIGTERM',()=>{srv.close(()=>{db.close();process.exit(0)});srv.closeAllConnections()});
"""

def run(browser, base, width, initial_status, confirmed):
    context=browser.new_context(viewport={"width":width,"height":890},is_mobile=width<761,
        has_touch=width<761,service_workers="block",reduced_motion="reduce")
    try:
        email=f"retry-{uuid4().hex[:12]}@example.invalid"
        r=context.request.post(base+"/api/auth/register",data={"email":email,"name":"Synthetic retry account",
                                                              "password":"A-local-fixture-password"})
        assert r.status==201,r.status
        token=r.json()["token"]
        headers={"Authorization":"Bearer "+token}
        ws=context.request.get(base+"/api/workspaces",headers=headers).json()["workspaces"][0]["id"]
        assert ws
        seed={"sm-backend":{"url":base,"email":email,"token":token},"sm-workspace-id":str(ws)}
        context.add_init_script("if(window===top){const s="+json.dumps(seed)+";"
            "localStorage.setItem('sm-backend',JSON.stringify(s['sm-backend']));"
            "localStorage.setItem('sm-workspace-id',s['sm-workspace-id']);}")
        reads,writes,outside,waiting=[],[],[],[]
        def route(r):
            u=urlsplit(r.request.url)
            if u.netloc!=urlsplit(base).netloc:
                outside.append(u.path);return r.abort()
            if u.path=="/api/connections":
                reads.append((r.request.method,u.query))
                if len(reads)==1:
                    waiting.append(r)
                    return
                rows=[{"platform":"Instagram","handle":"@fictional","status":"connected","provider":"bulkpublish","workspace_id":ws}] if confirmed else []
                return r.fulfill(json={"connections":rows,"workspace_id":ws,"role":"owner"})
            if u.path.startswith("/api/"):
                if r.request.method not in ("GET","HEAD"):
                    writes.append(u.path)
                    return r.abort()
                return r.continue_()
            if u.path=="/sw.js":return r.fulfill(status=404)
            path=ROOT/(u.path.strip("/") or "index.html")
            return r.fulfill(path=path) if path.is_file() else r.fulfill(status=404)
        context.route("**/*",route)
        page=context.new_page();page.set_default_timeout(8500)
        page.goto(base+"/#queue")
        expect(page.get_by_role("button",name="Checking connections…",exact=True)).to_be_disabled()
        for _ in range(80):
            if waiting:break
            page.wait_for_timeout(25)
        assert waiting,"The startup connection check did not reach the local API"
        waiting.pop().fulfill(status=initial_status,json={"error":"Synthetic interrupted connection check"})
        retry=page.get_by_role("button",name="Retry connection check",exact=True)
        expect(retry).to_be_visible()
        handoff=page.locator("#entry-description")
        expect(handoff).to_contain_text("limiting requests" if initial_status==429 else "Could not check")
        expect(page.locator("#s-queue")).to_be_hidden()
        before=page.evaluate("history.length")
        if width<761:retry.tap()
        else:retry.press("Enter")
        if confirmed:
            expect(page.locator("#s-queue")).to_be_visible()
            expect(page.locator("#main")).to_be_focused()
        else:
            expect(page.get_by_role("button",name="Connect your accounts",exact=True)).to_be_visible()
            expect(page.locator("#s-queue")).to_be_hidden()
        assert page.url==base+"/#queue" and page.evaluate("history.length")==before
        assert reads==[("GET","workspace_id="+str(ws))]*2 and not writes and not outside, (reads,writes,outside)
        print(f"{width}px: HTTP {initial_status} recovery, {'same Queue resumed' if confirmed else 'honest connection setup'}, no writes or providers")
    finally:
        context.close()

if __name__=="__main__":
    proc=subprocess.Popen(["node","-e",SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True,
                          env={**os.environ,"OMNI_QUIET_LOG":"1","NODE_USE_ENV_PROXY":"0"})
    try:
        port=next(int(line[5:]) for line in proc.stdout if line.startswith("PORT "))
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
            for width,status,confirmed in [(320,429,True),(390,503,False),(1440,503,True)]:
                run(browser,"http://127.0.0.1:"+str(port),width,status,confirmed)
            browser.close()
    finally:
        proc.terminate();proc.wait(timeout=8)
