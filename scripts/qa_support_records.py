"""Private Support records with an actual local SQLite API, no staff, email or provider."""
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from qa_support_staff import open_workspace_support

ROOT=Path(__file__).resolve().parents[1]
SERVER=r"""
const {createApp}=require('./backend/src/app'),{openDb}=require('./backend/src/db');
const db=openDb(':memory:');
const app=createApp(db,{registrationOpen:true,jwtSecret:require('node:crypto').randomBytes(32).toString('hex'),
  env:{},fetchImpl(){throw Error('No outside transport in the Support fixture');}});
const server=app.listen(0,'127.0.0.1',()=>console.log('PORT '+server.address().port));
process.on('SIGTERM',()=>{server.close(()=>{db.close();process.exit(0)});server.closeAllConnections()});
"""
ENDPOINT="/api/support/tickets"

def run(browser,base,width):
    contexts=[]
    outside=[]
    writes=[]
    saved=[]
    delayed=[True]
    def open_page(identity=None):
        ctx=browser.new_context(viewport={"width":width,"height":930},has_touch=width<500,is_mobile=width<500,
                                service_workers="block",reduced_motion="reduce")
        contexts.append(ctx)
        if identity:
            email,token=identity
            ctx.add_init_script("if(window===top){localStorage.setItem('sm-backend',JSON.stringify("+json.dumps({"url":base,"token":token,"email":email})+"));}")
        def route(r):
            uri=urlsplit(r.request.url)
            if uri.netloc!=urlsplit(base).netloc:
                outside.append(uri.path);return r.abort()
            if uri.path.startswith("/api/"):
                if r.request.method=="POST" and uri.path==ENDPOINT:
                    writes.append((r.request.header_value("Idempotency-Key"),r.request.post_data_json))
                    if delayed[0]:
                        delayed[0]=False
                        result=r.fetch()
                        assert result.status==201
                        saved.append(result.json()["ticket"]["reference"])
                        return r.abort()
                return r.continue_()
            if uri.path=="/sw.js":return r.fulfill(status=404)
            f=ROOT/(uri.path.strip("/") or "index.html")
            return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
        ctx.route("**/*",route)
        page=ctx.new_page();page.set_default_timeout(9000);page.goto(base+"/#dashboard")
        open_workspace_support(page, width)
        panel=page.get_by_role("dialog",name="Help and support")
        expect(panel).to_be_visible()
        return page,panel

    def register(request,label):
        email=f"support-{label}-{width}@example.invalid"
        result=request.post(base+"/api/auth/register",data={"name":"Synthetic account","email":email,"password":"isolated-demo-password-2026"})
        assert result.ok,result.status
        return email,result.json()["token"]

    setup=browser.new_context();contexts.append(setup)
    try:
        signedout,panel=open_page()
        expect(panel).to_contain_text("Nothing is submitted before you sign in")
        expect(panel.get_by_role("button",name="Save support record")).to_be_hidden()
        guide=panel.get_by_role("link",name="Open the help guide")
        expect(guide).to_have_attribute("href","help.html")
        with signedout.expect_popup() as opened:
            guide.click()
        guide_page=opened.value
        expect(guide_page.get_by_role("heading",name="Save a private support record")).to_be_visible()
        expect(guide_page.get_by_text("Workspace → Help and support",exact=True)).to_be_visible()
        guide_page.close()
        assert not writes
        panel.get_by_role("button",name="Close",exact=True).press("Enter")
        expect(signedout.locator("#more-open" if width <= 760 else "#nav-support")).to_be_focused()
        signedout.locator("#cmd-open").press("Enter")
        cmd=signedout.locator("#cmd-input")
        cmd.fill("support record")
        expect(signedout.locator("#cmd-list").get_by_role("option",name="Help and support",exact=False)).to_have_count(1)
        cmd.press("Enter")
        expect(panel).to_be_visible()
        panel.get_by_role("button",name="Close",exact=True).press("Enter")
        expect(signedout.locator("#cmd-open")).to_be_focused()
        expect(signedout.locator("#s-entry")).to_be_visible()
        assert signedout.evaluate("location.hash") == "#dashboard"
        assert not writes
        open_workspace_support(signedout,width)
        panel.get_by_role("button",name="Open sign-in settings").click()
        expect(signedout.locator("#s-settings")).to_be_visible()
        a=register(setup.request,"a");b=register(setup.request,"b")
        page,panel=open_page(a)
        expect(panel).to_contain_text("no support staff available")
        expect(panel).to_contain_text("No support records yet")
        title=f"Example Support record {width}"
        message="A synthetic calendar record displayed the wrong date in a disposable workspace."
        panel.get_by_label("Category").select_option("publishing")
        panel.get_by_label("Subject").fill(title)
        panel.get_by_label("What happened?").fill(message)
        button=panel.get_by_role("button",name="Save support record")
        button.click()
        expect(panel).to_contain_text("Save was not confirmed")
        expect(panel.get_by_label("What happened?")).to_have_value(message)
        button.click()
        expect(panel).to_contain_text("No message was sent")
        expect(panel).to_contain_text(saved[0])
        assert len(writes)==2 and writes[0]==writes[1]
        expect(panel).to_contain_text(title)
        row=panel.locator(".item").filter(has_text=title)
        row.get_by_role("button",name="View record",exact=True).click()
        expect(row).to_contain_text(message)
        expect(row).to_contain_text("This record is read-only.")
        expect(row.get_by_role("textbox",name="Reply to support")).to_have_count(0)
        expect(row.get_by_role("button",name="Save reply",exact=True)).to_have_count(0)
        expect(panel.get_by_role("button",name="Save support record")).to_be_visible()
        panel.get_by_role("button",name="Close",exact=True).click()
        expect(page.locator("#more-open" if width <= 760 else "#nav-support")).to_be_focused()
        expect(panel).to_have_count(0)
        _,other=open_page(b)
        expect(other).to_contain_text("No support records yet")
        assert setup.request.get(base+ENDPOINT+"/"+saved[0],headers={"Authorization":"Bearer "+b[1]}).status==404
        assert not outside,outside
        print(f"{width}px: local guide, unstaffed private intake/read, exact retry, own records only, no outside delivery")
    finally:
        for ctx in contexts:ctx.close()

if __name__=="__main__":
    proc=subprocess.Popen(["node","-e",SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True,
        env={**os.environ,"NODE_USE_ENV_PROXY":"0","OMNI_QUIET_LOG":"1"})
    try:
        port=next(int(line[5:]) for line in proc.stdout if line.startswith("PORT "))
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,
                                       args=["--no-sandbox","--disable-dev-shm-usage"])
            for width in (320,390,1440):run(browser,"http://127.0.0.1:"+str(port),width)
            browser.close()
    finally:
        proc.terminate();proc.wait(timeout=8)
