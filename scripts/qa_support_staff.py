"""Support staff workflow with fictional requester/operator, real localhost API, no notification."""
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
PATH="/api/support/tickets"
STAFF="/api/support/staff/tickets"
SERVER=r"""
const {createApp}=require('./backend/src/app'),{openDb}=require('./backend/src/db');
const db=openDb(':memory:');
const front=require('./backend/node_modules/express')();
front.get('/sw.js',(_req,res)=>res.sendStatus(404));
front.use(require('./backend/node_modules/express').static(process.cwd()));
const jwtSecret=require('node:crypto').randomBytes(32).toString('hex');
const opts={registrationOpen:true,jwtSecret,fetchImpl(){throw Error('No provider or mail in this fixture');}};
const listen=app=>new Promise(resolve=>{const server=app.listen(0,'127.0.0.1',()=>resolve(server));});
let server,ui;
(async()=>{
  const seed=await listen(createApp(db,{...opts,env:{}}));
  const base='http://127.0.0.1:'+seed.address().port,accounts={};
  for(const name of ['operator','owner','other']){
    const email=name+'@support-fixture.example.invalid';
    const r=await fetch(base+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({email,name:'Synthetic '+name,password:'No-real-account-password-2026'})});
    if(r.status!==201)throw Error('Local registration failed');
    const data=await r.json();accounts[name]=[email,data.token,data.user.id];
  }
  await new Promise(resolve=>{seed.close(resolve);seed.closeAllConnections()});
  if(accounts.operator[2]!==1)throw Error('Unexpected operator ID');
  ui=await listen(front);
  const frontend='http://127.0.0.1:'+ui.address().port;
  process.env.CORS_ORIGINS=frontend;
  server=await listen(createApp(db,{...opts,env:{OMNI_SUPPORT_OPERATOR_IDS:'1'}}));
  console.log('FIXTURE '+JSON.stringify({port:server.address().port,frontend,accounts}));
})().catch(err=>{console.error(err.message);process.exit(1)});
process.on('SIGTERM',()=>{ui?.close();ui?.closeAllConnections();server.close(()=>{db.close();process.exit(0)});server.closeAllConnections()});
"""

def open_workspace_support(page, width):
    """Use the only visible navigation entry for this viewport."""
    if width <= 760:
        opener = page.locator("#more-open")
        opener.click()
        page.locator("#more-sheet #more-support").click()
        expect(page.locator("#more-sheet")).to_be_hidden()
    else:
        opener = page.locator(".sidefoot #nav-support")
        opener.click()
    expect(page.get_by_role("dialog", name="Help and support")).to_be_visible()
    return opener


def run(browser,base,frontend,width,accounts):
    contexts=[];outside=[];mutations=[]
    prep=browser.new_context();contexts.append(prep)
    def auth(name):
        return {"Authorization":"Bearer "+accounts[name][1],"Idempotency-Key":str(uuid4())}
    def open_help(name):
        ctx=browser.new_context(viewport={"width":width,"height":940},has_touch=width<500,is_mobile=width<500,
                                service_workers="block",reduced_motion="reduce")
        contexts.append(ctx)
        email,token,_=accounts[name]
        seed={"url":base,"token":token,"email":email}
        ctx.add_init_script("if(window===top){localStorage.setItem('sm-backend',JSON.stringify("+json.dumps(seed)+"));}")
        def handle(r):
            u=urlsplit(r.request.url)
            if u.netloc not in (urlsplit(base).netloc,urlsplit(frontend).netloc):
                outside.append(u.path);return r.abort()
            if r.request.method=="POST" and u.path.startswith("/api/"):
                mutations.append((name,u.path))
                if not u.path.startswith("/api/support/"):return r.abort()
            return r.continue_()
        ctx.route("**/*",handle)
        page=ctx.new_page();page.set_default_timeout(10000)
        page.goto(frontend+"/#dashboard")
        open_workspace_support(page, width)
        panel=page.get_by_role("dialog",name="Help and support")
        expect(panel).to_be_visible()
        return page,panel
    try:
        assert prep.request.get(base+PATH,headers=auth("owner")).json()["support"]["viewer_is_staff"] is False
        assert prep.request.get(base+PATH,headers=auth("operator")).json()["support"]["viewer_is_staff"] is True
        title=f"Fictional support case at {width}px"
        created=prep.request.post(base+PATH,headers=auth("owner"),
                       data={"category":"account","subject":title,"message":"The synthetic request was received."})
        assert created.status==201,created.status
        ref=created.json()["ticket"]["reference"]
        allowed=prep.request.fetch(base+STAFF+"/"+ref+"/close",method="OPTIONS",headers={
            "Origin":frontend,"Access-Control-Request-Method":"POST",
            "Access-Control-Request-Headers":"authorization,content-type,idempotency-key"})
        assert allowed.status==204 and allowed.headers.get("access-control-allow-origin")==frontend
        wrong=prep.request.fetch(base+PATH+"/"+ref+"/close",method="OPTIONS",headers={
            "Origin":frontend,"Access-Control-Request-Method":"POST"})
        assert wrong.status==404
        opened=prep.request.get(base+PATH+"/"+ref,headers=auth("other"))
        assert opened.status==404,opened.status
        assert prep.request.get(base+STAFF,headers=auth("other")).status in (403,404)
        o,owner=open_help("owner");s,staff=open_help("operator");_,outsider=open_help("other")
        expect(outsider.get_by_role("button",name="Staff inbox",exact=True)).to_be_hidden()
        expect(outsider).not_to_contain_text(title)
        expect(owner.get_by_role("button",name="Staff inbox",exact=True)).to_be_hidden()
        staff.get_by_role("button",name="Staff inbox",exact=True).click()
        row=staff.locator(".item").filter(has_text=title)
        row.get_by_role("button",name="View record",exact=True).click()
        expect(row).to_contain_text("The synthetic request was received.")
        row.get_by_role("textbox",name="Reply to support").fill("Local staff replied with the next step.")
        row.get_by_role("button",name="Save reply",exact=True).click()
        expect(row).to_contain_text("Local staff replied with the next step.")
        expect(staff).to_contain_text("No notification was sent.")
        row.get_by_role("button",name="Close record",exact=True).click()
        s.locator("#ask-ok").click()
        expect(row).to_contain_text("Support closed this record")
        local=owner.locator(".item").filter(has_text=title)
        local.get_by_role("button",name="View record",exact=True).click()
        expect(local).to_contain_text("Local staff replied with the next step.")
        expect(local.get_by_role("button",name="Close record",exact=True)).to_have_count(0)
        local.get_by_role("button",name="Reopen record",exact=True).click()
        o.locator("#ask-ok").click()
        expect(local).to_contain_text("Requester reopened this record")
        local.get_by_role("textbox",name="Reply to support").fill("Requester follow-up after reopening.")
        local.get_by_role("button",name="Save reply",exact=True).click()
        expect(local).to_contain_text("Requester follow-up after reopening.")
        expected=[("operator",STAFF+"/"+ref+"/replies"),("operator",STAFF+"/"+ref+"/close"),
                  ("owner",PATH+"/"+ref+"/reopen"),("owner",PATH+"/"+ref+"/replies")]
        print(f"{width}px: configured staff reply/close, owner reopen/follow-up, unrelated account denied; no outbound traffic")
        if width==390:
            # The real server has exactly one configured fictional operator.
            # Close a second record before removing that account in this SQLite fixture.
            closed_title="Historical closed fixture"
            seeded=prep.request.post(base+PATH,headers=auth("owner"),data={
                "category":"account","subject":closed_title,"message":"A different fictional record."})
            assert seeded.status==201
            closed_ref=seeded.json()["ticket"]["reference"]
            closed=prep.request.post(base+STAFF+"/"+closed_ref+"/close",
                   headers=auth("operator"),data={"revision":0})
            assert closed.status==201
            before=prep.request.get(base+PATH+"/"+ref,headers=auth("owner")).json()["ticket"]
            draft="Unsent fictional reply while staff access ends.\nKeep both lines."
            local.get_by_role("textbox",name="Reply to support").fill(draft)
            removed=prep.request.delete(base+"/api/auth/me",headers=auth("operator"),
                                         data={"password":"No-real-account-password-2026"})
            assert removed.ok,removed.status
            with o.expect_response(lambda response:response.url.endswith(ref+"/replies")) as reply_response:
                local.get_by_role("button",name="Save reply",exact=True).click()
            assert reply_response.value.status==409 and reply_response.value.json()["code"]=="support_staff_unavailable"
            expect(owner.locator("#support-status")).to_contain_text("No support staff")
            expect(owner.locator("#support-status")).not_to_contain_text("This record changed")
            cached=local.get_by_role("textbox",name="Unsent support reply")
            expect(cached).to_have_value(draft)
            expect(cached).to_have_attribute("readonly","")
            expect(local.get_by_role("button",name="Save reply",exact=True)).to_have_count(0)
            actual=prep.request.get(base+PATH+"/"+ref,headers=auth("owner")).json()["ticket"]
            assert (actual["revision"],actual["thread"])==(before["revision"],before["thread"])
            owner.get_by_role("button",name="Refresh records",exact=True).click()
            expect(o.locator("#ask-msg")).to_contain_text("discard your unsaved reply")
            o.locator("#ask-cancel").click()
            expect(cached).to_have_value(draft)
            owner.get_by_role("button",name="Refresh records",exact=True).click()
            o.locator("#ask-ok").click()
            closed_row=owner.locator(".item").filter(has_text=closed_title)
            closed_row.get_by_role("button",name="View record",exact=True).click()
            expect(closed_row).to_contain_text("closed this record")
            expect(closed_row).to_contain_text("This record is read-only.")
            expect(closed_row.get_by_role("button",name="Reopen record",exact=True)).to_have_count(0)
            expect(owner.get_by_role("button",name="Save support record")).to_be_visible()
            expected.append(("owner",PATH+"/"+ref+"/replies"))
            print(f"{width}px: operator loss leaves exact record and unsent reply readable, historical reopen unavailable; no notifications")
        assert not outside,outside
        assert mutations==expected,mutations
    finally:
        for ctx in contexts:ctx.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,args=["--no-sandbox","--disable-dev-shm-usage"])
        for width in (320,390,1440):
            proc=subprocess.Popen(["node","-e",SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True,
                env={**os.environ,"NODE_USE_ENV_PROXY":"0","OMNI_QUIET_LOG":"1"})
            try:
                fixture=next(json.loads(line[8:]) for line in proc.stdout if line.startswith("FIXTURE "))
                run(browser,"http://127.0.0.1:"+str(fixture["port"]),fixture["frontend"],width,fixture["accounts"])
            finally:
                proc.terminate();proc.wait(timeout=8)
        browser.close()
