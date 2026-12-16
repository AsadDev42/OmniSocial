"""Team workspace scope under a slow roster; loopback Express only, no email or providers."""
import json,os,subprocess,tempfile
from pathlib import Path
from secrets import token_urlsafe
from urllib.parse import urlsplit
from urllib.request import Request,urlopen
from playwright.sync_api import expect,sync_playwright

ROOT=Path(os.environ.get("OMNI_QA_ROOT",Path(__file__).resolve().parents[1]))
SERVER=r"""
const {createApp}=require('./backend/src/app'),{openDb}=require('./backend/src/db');
const app=createApp(openDb(process.argv[1]),{registrationOpen:true,
  jwtSecret:require('node:crypto').randomBytes(32).toString('hex')});
const server=app.listen(0,'127.0.0.1',()=>console.log(server.address().port));
"""
def call(base,path,method="GET",body=None,token=None):
    headers={"Content-Type":"application/json"}
    if token:headers["Authorization"]="Bearer "+token
    return json.load(urlopen(Request(base+path,headers=headers,method=method,
        data=json.dumps(body).encode() if body is not None else None),timeout=8))
def record_failed_after_logout(base,workspace,token):
    from urllib.error import HTTPError
    try:call(base,f"/api/workspaces/{workspace}/members",token=token)
    except HTTPError as error:return error.code==401
    return False

def run(browser,base,w):
    def register(role):
        email=f"stage09-{role}-{w}@example.invalid";password=token_urlsafe(20)
        d=call(base,"/api/auth/register","POST",{"email":email,"password":password})
        return email,password,d["token"]
    owner,_,owner_token=register("owner")
    guest,guest_pass,guest_token=register("new-reviewer")
    admin,_,admin_token=register("admin")
    names=("Editorial studio A","Other brand B")
    a,b=[call(base,"/api/workspaces","POST",{"name":name},owner_token)["workspace"]["id"] for name in names]
    inv=call(base,f"/api/workspaces/{a}/invite","POST",{"email":admin,"role":"admin","replace":False},owner_token)
    call(base,f"/api/workspaces/{a}/accept","POST",{"token":inv["invite_token"]},admin_token)
    outside=[];writes=[];held=[];contexts=[];stall=[False]
    def page(email=None,token=None,ws=None,hold=False):
        c=browser.new_context(viewport={"width":w,"height":950},is_mobile=w<500,has_touch=w<500,service_workers="block",
                              reduced_motion="reduce")
        contexts.append(c)
        c.grant_permissions(["clipboard-read","clipboard-write"],origin=base)
        if token:
            entries={"sm-backend":json.dumps(dict(url=base,token=token,email=email)),
                     "sm-local-owner":base+"|"+email,"sm-workspace-id":str(ws)}
            c.add_init_script("if(window===top&&!localStorage.getItem('sm-backend'))"
                              "for(const [k,v] of Object.entries("+json.dumps(entries)+"))localStorage.setItem(k,v);")
        def route(r):
            u=urlsplit(r.request.url);method=r.request.method
            if u.netloc!=urlsplit(base).netloc:
                outside.append(u.netloc);return r.abort()
            if u.path.startswith("/api/"):
                if method!="GET":
                    writes.append((method,u.path))
                    if not u.path.startswith("/api/workspaces/") and u.path not in ("/api/auth/login","/api/auth/logout"):
                        return r.abort()
                if method=="GET" and hold and stall[0] and u.path==f"/api/workspaces/{b}/members":
                    held.append(r);return
                return r.continue_()
            f=ROOT/(u.path.strip("/") or "index.html")
            return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
        c.route("**/*",route)
        p=c.new_page();p.set_default_timeout(6500)
        return p
    def roster(ws):
        return call(base,f"/api/workspaces/{ws}/members",token=owner_token)["members"]
    def record(ws,email):
        return next((m for m in roster(ws) if m["email"]==email),None)
    p=page(owner,owner_token,a,hold=True)
    p.goto(base+"/#team")
    invite=p.get_by_role("button",name="Create invitation link",exact=True)
    scope=p.locator("#online-invite-scope")
    expect(scope).to_contain_text(names[0]);expect(invite).to_be_enabled()
    admin_page=page(admin,admin_token,a)
    admin_page.goto(base+"/#team")
    expect(admin_page.locator("#team-status")).to_contain_text("Your role: Admin")
    expect(admin_page.locator('#team-role option[value="admin"]')).to_be_disabled()
    expect(admin_page.locator("#team-list [data-act=changeRole]")).to_have_count(0)
    expect(admin_page.locator("#team-audit-wrap")).to_be_visible()
    print(w,"PASS actual Admin can invite Editor/Viewer but cannot invite Admin or change member roles",flush=True)
    p.bring_to_front()
    expect(scope).to_contain_text(names[0])
    unsafe=f"stage09-wrong-workspace-{w}@example.invalid"
    p.locator("#team-email").fill(unsafe)
    p.locator("#team-role").select_option("viewer")
    stall[0]=True
    p.locator("#team-ws-select").select_option(str(b))
    expect(p.locator('#team-list .skel').first).to_be_visible()
    if os.getenv("EXPECT_BASELINE_WRONG_TEAM"):
        expect(scope).to_contain_text(names[0]);expect(invite).to_be_enabled()
        with p.expect_response(lambda r:r.url.endswith(f"/api/workspaces/{b}/invite")) as reply:
            invite.click()
        assert reply.value.status==201
        assert record(a,unsafe) is None and record(b,unsafe)["role"]=="viewer"
        print(w,"BASELINE: visible form says 'link to Editorial studio A'; clicking actually creates a Viewer invitation in Other brand B while the roster is loading",flush=True)
        stall[0]=False
        for r in held:r.continue_()
    else:
        expect(invite).to_be_hidden()
        expect(p.locator('#team-invite-controls [data-act="inviteMember"]')).to_be_disabled()
        expect(p.locator("#ws-actions")).to_be_hidden()
        expect(p.locator("#team-audit-wrap")).to_be_hidden()
        assert not any(path.endswith("/invite") for _,path in writes)
        expect(p.locator("#team-status")).to_contain_text(names[1])
        expect(p.locator("#team-status")).to_contain_text("Loading")
        assert record(a,unsafe) is None and record(b,unsafe) is None
        stall[0]=False
        for r in held:r.continue_()
        expect(scope).to_contain_text(names[1])
        expect(invite).to_be_enabled()
        expect(p.locator("#team-email")).to_have_value("")
        print(w,"PASS stale invite controls disabled during switch; new workspace name shown and old input not reused",flush=True)

    expect(scope).to_contain_text(names[1]);p.locator("#team-ws-select").select_option(str(a))
    expect(scope).to_contain_text(names[0]);expect(invite).to_be_enabled()
    if not os.getenv("EXPECT_BASELINE_WRONG_TEAM"):
        expect(p.locator("#team-email")).to_have_value(unsafe)
        expect(p.locator("#team-role")).to_have_value("viewer")
        p.get_by_role("button",name="Refresh",exact=True).click()
        expect(scope).to_contain_text(names[0]);expect(invite).to_be_enabled()
        expect(p.locator("#team-email")).to_have_value(unsafe)
    p.locator("#team-email").fill(guest)
    p.locator("#team-role").select_option("viewer")
    invite.click()
    row=lambda email:p.locator("#team-list .item").filter(has_text=email)
    target=row(guest)
    expect(target).to_contain_text("Invited")
    assert record(a,guest)["status"]=="invited" and record(b,guest) is None
    old_version=record(a,guest)["invite_revision"]
    target.get_by_role("button",name="Copy invitation link").click()
    expect(p.locator("#toast")).to_contain_text("Invitation link copied. No email was sent.")
    old_link=p.evaluate("navigator.clipboard.readText()")
    target.get_by_role("button",name="Replace link").click()
    expect(p.locator("#ask-cancel")).to_be_focused()
    p.locator("#ask-cancel").click()
    assert record(a,guest)["invite_revision"]==old_version
    target.get_by_role("button",name="Replace link").click()
    p.locator("#ask-ok").click()
    expect(p.locator("#toast")).to_contain_text("previous link no longer works")
    assert record(a,guest)["invite_revision"]!=old_version
    target.get_by_role("button",name="Copy invitation link").click()
    expect(p.locator("#toast")).to_contain_text("Invitation link copied")
    link=p.evaluate("navigator.clipboard.readText()")
    assert old_link!=link
    viewer=page(guest,guest_token,b)
    viewer.goto(old_link)
    expect(viewer.locator("#invite-landing-note")).to_contain_text(guest)
    viewer.get_by_role("button",name="Join workspace",exact=True).click()
    expect(viewer.locator("#toast")).to_contain_text("may also have been replaced")
    assert record(a,guest)["status"]=="invited"
    viewer.goto(link)
    viewer.get_by_role("button",name="Join workspace",exact=True).click()
    expect(viewer.locator("#team-status")).to_contain_text("Your role: Viewer")
    expect(viewer.locator("#team-invite-controls")).to_be_hidden()
    expect(viewer.locator("#team-audit-wrap")).to_be_hidden()
    assert record(a,guest)["status"]=="active"
    p.reload()
    expect(target).to_contain_text("Active")
    toggle=target.get_by_label(guest+" role",exact=True)
    toggle.select_option("editor")
    expect(p.locator("#ask-msg")).to_contain_text("from Viewer to Editor")
    p.locator("#ask-cancel").click()
    assert record(a,guest)["role"]=="viewer"
    toggle.select_option("editor")
    p.locator("#ask-ok").click()
    expect(target).to_contain_text("role: Editor")
    viewer.reload()
    expect(viewer.locator("#team-status")).to_contain_text("Your role: Editor")
    expect(viewer.locator("#team-invite-controls")).to_be_hidden()
    pending=f"stage09-pending-{w}@example.invalid"
    p.locator("#team-email").fill(pending)
    invite.click()
    row(pending).get_by_role("button",name="Cancel invitation").click()
    p.locator("#ask-ok").click()
    expect(row(pending)).to_have_count(0)
    assert record(a,pending) is None and record(a,guest)["role"]=="editor"
    assert not outside,outside
    assert p.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
    print(w,"PASS exact pending/replacement/cancel (old link rejected, intended recipient joins), active vs invited, recipient Viewer→Editor after owner cancel+confirm, no outbound",flush=True)
    if not os.getenv("EXPECT_BASELINE_WRONG_TEAM"):
        logout=p.context.new_page();logout.goto(base+"/#settings")
        signout=logout.locator('[data-act=backendLogout]')
        expect(signout).to_be_visible()
        p.bring_to_front()
        p.locator("#team-email").fill("unsent-session-draft@example.invalid")
        stall[0]=True
        p.locator("#team-ws-select").select_option(str(b))
        expect(p.locator("#team-list .skel").first).to_be_visible()
        with logout.expect_response(lambda r:r.url.endswith("/api/auth/logout")) as result:
            signout.click()
        assert result.value.status==200
        expect(p.locator("#team-status")).to_contain_text("Sign in to invite teammates")
        stall[0]=False
        for r in held:
            try:r.continue_()
            except Exception:pass  # Prior delayed routes may already have been released.
        expect(p.locator("#team-invite-controls")).to_be_hidden()
        expect(p.locator("#team-email")).to_have_value("")
        assert record_failed_after_logout(base,a,owner_token)
        print(w,"PASS sign-out in sibling tab clears unsent workspace draft and keeps invite controls closed",flush=True)
    for c in contexts:c.close()

with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
    server=subprocess.Popen(["node","-e",SERVER,temp+"/team.sqlite"],cwd=ROOT,
                            stdout=subprocess.PIPE,text=True)
    try:
        base="http://127.0.0.1:"+server.stdout.readline().strip()
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                    args=["--no-sandbox","--disable-dev-shm-usage"])
        for width in (390,1440):run(browser,base,width)
        browser.close()
    finally:
        server.terminate();server.wait(timeout=10)
