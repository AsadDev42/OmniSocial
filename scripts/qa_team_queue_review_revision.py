"""Independent Stage 04: actual UI and disposable Express/SQLite, no provider or sends."""
from datetime import datetime,timedelta,timezone
import json,os,sqlite3,subprocess,tempfile
from pathlib import Path
from secrets import token_urlsafe
from urllib.parse import urlsplit
from urllib.request import Request,urlopen
from playwright.sync_api import expect,sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SERVER="""
const {createApp}=require('./backend/src/app'); const {openDb}=require('./backend/src/db');
const app=createApp(openDb(process.argv[1]),{registrationOpen:true,jwtSecret:require('node:crypto').randomBytes(32).toString('hex')});
app.listen(0,'127.0.0.1',function(){console.log(this.address().port)});
"""
DAY=(datetime.now(timezone.utc)+timedelta(days=20)).date().isoformat()

def call(base,path,data=None,token=None):
    headers={"Content-Type":"application/json"}
    if token:headers["Authorization"]="Bearer "+token
    return json.load(urlopen(Request(base+path,headers=headers,
        data=json.dumps(data).encode() if data is not None else None),timeout=8))

def run(browser,base,db,w):
    roles=("owner","editor","admin")
    emails={r:f"stage04-{r}-{w}@example.invalid" for r in roles}
    tokens={r:call(base,"/api/auth/register",{"email":emails[r],"password":token_urlsafe(22)})["token"] for r in roles}
    with sqlite3.connect(db) as con:
        users={r:con.execute("SELECT id FROM users WHERE email=?",(emails[r],)).fetchone()[0] for r in roles}
        ws=con.execute("SELECT id FROM workspaces WHERE owner_id=?",(users["owner"],)).fetchone()[0]
        con.execute("UPDATE workspaces SET name='Stage 04 review studio' WHERE id=?",(ws,))
        con.executemany("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(?,?,?,?,'active')",
                         [(ws,users[r],emails[r],r) for r in ("editor","admin")])
        con.execute("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES(?,'Instagram','@stage04_fixture','connected')",(ws,))
    outside=[]; traffic=[]; contexts=[]; mobile=w<500

    def act(el):
        el.tap() if mobile else el.press("Enter")

    def page(role, route):
        c=browser.new_context(viewport={"width":w,"height":930},is_mobile=mobile,has_touch=mobile,
                              service_workers="block",reduced_motion="reduce")
        contexts.append(c)
        seed={"sm-backend":{"url":base,"token":tokens[role],"email":emails[role]},"sm-workspace-id":ws}
        c.add_init_script("if(window===top)for(const [k,v] of Object.entries("+json.dumps(seed)+"))"
                          "if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));")
        def serve(r):
            u=urlsplit(r.request.url); method=r.request.method
            if u.netloc!=urlsplit(base).netloc:
                outside.append(u.path);return r.abort()
            if u.path.startswith("/api/"):
                if method!="GET":
                    traffic.append((role,method,u.path))
                    if method not in ("POST","PUT") or not u.path.startswith("/api/posts"):
                        return r.abort()
                return r.continue_()
            f=ROOT/(u.path.strip("/") or "index.html")
            return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
        c.route("**/*",serve)
        p=c.new_page();p.set_default_timeout(9000)
        p.goto(base+"/#"+route)
        expect(p.locator("#s-"+route)).to_be_visible()
        return p

    def rows():
        d=call(base,"/api/posts?limit=500",token=tokens["admin"])
        return {r["id"]:r for r in d["posts"] if r["workspace_id"]==ws}

    def card(p,caption):
        return p.locator("#posts .item").filter(has_text=caption)

    editor=page("editor","composer")
    l=editor.locator
    def submit(caption,when):
        expect(l(f'#p-workspace option[value="{ws}"]')).to_have_count(1)
        l("#p-workspace").select_option(str(ws))
        l("#p-platform").select_option("Instagram")
        l("#p-account").select_option("@stage04_fixture")
        l("#p-text").fill(caption)
        l("#p-date").fill(DAY); l("#p-time").fill(when)
        l("#p-status").select_option("review")
        act(l("#add-post-btn"))
        expect(l("#toast")).to_contain_text("Team post saved for review")
        return next(x["id"] for x in rows().values() if x["text"]==caption)
    a=submit("Stage04 first review target","12:30")
    b=submit("Stage04 second review target","14:30")
    editor.goto(base+"/#queue")
    ea=card(editor,"Stage04 first review target")
    expect(ea).to_contain_text("Waiting for an admin or owner")
    expect(ea.get_by_role("button",name="Approve",exact=True)).to_have_count(0)
    assert {rows()[i]["status"] for i in (a,b)}=={"review"}

    admin=page("admin","queue")
    A=admin.locator
    first=card(admin,"Stage04 first review target");second=card(admin,"Stage04 second review target")
    if mobile:
        assert first.get_by_role("button",name="Approve",exact=True).bounding_box()["height"]>=44
    approve=first.get_by_role("button",name="Approve",exact=True)
    act(approve)
    expect(A("#ask-msg")).to_contain_text("@stage04_fixture")
    expect(A("#ask-msg")).to_contain_text("12:30")
    expect(A("#ask-cancel")).to_be_focused()
    act(A("#ask-cancel"))
    assert rows()[a]["status"]==rows()[b]["status"]=="review"
    act(approve)
    act(A("#ask-ok"))
    expect(first.locator(".badge.ready")).to_have_text("Ready")
    expect(second.get_by_text("In review",exact=True)).to_be_visible()
    assert rows()[a]["status"]=="ready" and rows()[a]["approved_by"]==users["admin"] and rows()[b]["status"]=="review"
    admin.reload()
    expect(first.locator(".badge.ready")).to_have_text("Ready")
    print(w,"PASS real Editor → review; Admin cancel and exact Ready approval survive reload. Sibling stays in review; owner admin_id correct; no provider.",flush=True)

    act(second.get_by_role("button",name="Approve",exact=True))
    expect(A("#ask-msg")).to_contain_text("14:30")
    editor.reload()
    eb=card(editor,"Stage04 second review target")
    act(eb.get_by_role("button",name="Edit",exact=True))
    expect(l("#p-status")).to_have_value("review")
    l("#p-text").fill("Stage04 revised caption Admin did not review")
    l("#p-time").fill("16:30")
    act(l("#add-post-btn"))
    expect(l("#toast")).to_contain_text("Team post saved for review")
    assert rows()[b]["text"]=="Stage04 revised caption Admin did not review" and rows()[b]["time"]=="16:30"
    act(A("#ask-ok"))
    expect(A("#ask-dialog")).to_be_hidden()
    expect(A("#toast")).to_contain_text("review the latest post")
    persisted=rows()[b]
    assert (persisted["status"],persisted["time"],persisted["text"],persisted["approved_by"])==(
        "review","16:30","Stage04 revised caption Admin did not review",None)
    revised=card(admin,"Stage04 revised caption Admin did not review")
    expect(revised.get_by_text("In review",exact=True)).to_be_visible()
    assert rows()[a]["status"]=="ready"
    act(revised.get_by_role("button",name="Approve",exact=True))
    expect(A("#ask-msg")).to_contain_text("16:30")
    act(A("#ask-ok"))
    expect(revised.locator(".badge.ready")).to_have_text("Ready")
    assert rows()[b]["status"]=="ready" and rows()[b]["approved_by"]==users["admin"]

    editor.goto(base+"/#composer")
    third=submit("Stage04 requests a new draft","18:00")
    admin.reload()
    request_card=card(admin,"Stage04 requests a new draft")
    act(request_card.get_by_role("button",name="Request changes",exact=True))
    A("#ask-input").fill("Use the shorter caption.")
    act(A("#ask-ok"))
    expect(request_card).to_contain_text("Changes requested: Use the shorter caption.")
    assert rows()[third]["status"]=="draft" and rows()[third]["approved_by"] is None
    admin.reload()
    expect(request_card).to_contain_text("Changes requested: Use the shorter caption.")
    assert rows()[a]["status"]==rows()[b]["status"]=="ready"
    assert not outside,outside
    print(w,"PASS stale confirm left the current edit in review, explicit refreshed confirmation became Ready, and change feedback survived reload",flush=True)
    for c in contexts:c.close()

with tempfile.TemporaryDirectory() as temp:
    db=temp+"/stage04.sqlite"
    with subprocess.Popen(["node","-e",SERVER,db],cwd=ROOT,stdout=subprocess.PIPE,text=True,
                          env={**os.environ,"OMNI_QUIET_LOG":"1"}) as proc:
        try:
            base="http://127.0.0.1:"+str(int(proc.stdout.readline()))
            with sync_playwright() as pw:
                b=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox"])
                for width in (390,1440):run(b,base,db,width)
                b.close()
        finally:
            proc.terminate()
