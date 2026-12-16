"""Check optional Team setup with real loopback auth, roles and invitation writes.

Run with backend node_modules, Python Playwright and CHROMIUM_PATH if needed.
Only the channel status is a fixture; no email or social calls are permitted.
"""
from collections import Counter
from pathlib import Path
from secrets import token_urlsafe
from urllib.parse import parse_qs, urlsplit
import os
import sqlite3
import subprocess
import tempfile

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = """
const {createApp}=require('./backend/src/app'),{openDb}=require('./backend/src/db');
const app=createApp(openDb(process.argv[1]),{registrationOpen:true,
  jwtSecret:require('node:crypto').randomBytes(32).toString('hex')});
const server=app.listen(0,'127.0.0.1',()=>console.log(server.address().port));
"""


def visit(browser, base, db, width):
    touch = width < 760
    ctx = browser.new_context(viewport={"width":width,"height":800}, is_mobile=touch,
                              has_touch=touch, service_workers="block", reduced_motion="reduce")
    ctx.grant_permissions(["clipboard-read","clipboard-write"])
    writes, external, errors = Counter(), [], []
    fail_roster = False

    def serve(r):
        url = urlsplit(r.request.url)
        if url.netloc != urlsplit(base).netloc:
            external.append(url.path)
            return r.abort()
        if url.path.startswith("/api/"):
            if r.request.method != "GET":
                writes[url.path] += 1
                if url.path not in ("/api/auth/register","/api/workspaces") and not url.path.endswith("/invite"):
                    return r.abort()
            if fail_roster and url.path.endswith("/members"):
                return r.abort()
            return r.continue_()
        target = ROOT / (url.path.strip("/") or "index.html")
        return r.fulfill(path=target) if target.is_file() else r.abort()

    ctx.route("**/*",serve)
    p=ctx.new_page()
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(7500)
    l=p.locator
    owner,recipient=f"owner-{width}@example.invalid",f"recipient-{width}@example.invalid"

    def act(el):
        el.tap() if touch else el.press("Enter")

    def direct(section):
        p.goto(base + "/#" + section)

    direct("queue")
    act(l("#entry-start"))
    l("#be-url").fill(base)
    l("#be-email").fill(owner)
    l("#be-pass").fill(token_urlsafe(24))
    act(p.get_by_role("button",name="Create account",exact=True))
    act(l("#ask-ok"))
    expect(l("#connect-list")).to_contain_text("No connections yet")
    with sqlite3.connect(db) as con:
        ws=con.execute("SELECT workspace_id FROM workspace_members WHERE email=?",(owner,)).fetchone()[0]
        con.execute("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES (?,'Instagram','@fixture','connected')",(ws,))
    p.reload()
    expect(l("#entry-continue")).to_be_visible()
    fail_roster=True
    act(l("#entry-invite"))
    expect(l("#team-list")).to_contain_text("Could not load the team")
    expect(l("#team-email")).to_be_hidden()
    fail_roster=False
    act(p.get_by_role("button",name="Try again",exact=True))
    expect(l("#team-invite-title")).to_be_focused()
    expect(l("#team-email")).to_be_in_viewport()
    expect(l("#online-invite-scope")).to_contain_text("OmniSocial does not send an email.")
    return_to=p.get_by_role("button",name="Continue to Queue",exact=True)
    expect(return_to).to_be_in_viewport()
    p.reload()
    expect(l("#team-invite-title")).to_be_focused()
    act(return_to)  # Decline by proceeding without a mutation.
    expect(l("#s-queue")).to_be_visible()
    assert writes=={"/api/auth/register":1}
    p.go_back()
    expect(l("#team-invite-title")).to_be_focused()
    p.go_back()
    expect(l("#entry-invite")).to_be_visible()
    act(l("#entry-invite"))
    expect(l("#team-invite-title")).to_be_focused()
    l("#team-new-ws").fill("Review Room")
    act(p.get_by_role("button",name="Create workspace",exact=True))
    expect(l("#team-ws-name")).to_contain_text("Review Room")
    expect(l("#team-invite-title")).to_be_focused()
    expect(l("#online-invite-scope")).to_contain_text("link to Review Room")
    l("#team-email").fill(recipient)
    act(p.get_by_role("button",name="Create invitation link",exact=True))
    expect(l("#team-invite-out")).to_contain_text("No email was sent.")
    copy=p.get_by_role("button",name="Copy invitation link",exact=True)
    expect(copy).to_have_count(1)
    expect(copy).to_be_focused()
    expect(copy).to_be_in_viewport()
    expect(return_to).to_be_in_viewport()
    p.reload()
    expect(l("#team-invite-title")).to_be_focused()
    expect(l("#team-invite-out")).to_contain_text("No email was sent.")
    act(copy)
    expect(l("#toast")).to_contain_text("Invitation link copied.")
    frag=urlsplit(p.evaluate("navigator.clipboard.readText()"))
    assert frag.netloc==urlsplit(base).netloc and frag.fragment.startswith("team?")
    args=parse_qs(frag.fragment.split("?",1)[1])
    new_ws=int(args["invite_ws"][0])
    assert new_ws!=ws and args["invite_token"][0] not in p.url and args["invite_token"][0] not in p.locator("body").inner_text()
    assert writes=={"/api/auth/register":1,"/api/workspaces":1,f"/api/workspaces/{new_ws}/invite":1}
    with sqlite3.connect(db) as con:
        member=con.execute("SELECT status,invite_token_hash FROM workspace_members WHERE email=? AND workspace_id=?",(recipient,new_ws)).fetchone()
        assert member[0]=="invited" and member[1] and member[1]!=args["invite_token"][0]
    act(return_to)
    expect(l("#connect-list")).to_contain_text("No connections yet")
    expect(l("#entry-continue")).to_be_hidden()
    assert p.evaluate("history.state.omniSetup")=="queue"
    assert p.evaluate("localStorage.getItem('sm-workspace-id')")==str(new_ws)
    direct("team")
    expect(l("#team-ws-name")).to_contain_text("Review Room")
    expect(return_to).to_be_hidden()
    assert not external
    assert not [e for e in errors if not ("serviceWorker" in e and "sandboxed" in e)], errors
    ctx.close()
    print(width, "PASS owner retry, one ready invite, no email, same-tab copy, skip/Back/reload and reconnect in changed workspace", flush=True)


with tempfile.TemporaryDirectory() as directory:
    db=str(Path(directory)/"team.sqlite")
    env={"PATH":os.environ["PATH"],"OMNI_QUIET_LOG":"1"}
    with subprocess.Popen(["node","-e",SERVER,db],cwd=ROOT,env=env,stdout=subprocess.PIPE,text=True) as server:
        try:
            base="http://127.0.0.1:"+str(int(server.stdout.readline()))
            with sync_playwright() as pw:
                b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                     args=["--no-sandbox","--disable-dev-shm-usage"])
                for width in (320,390,1440):
                    visit(b,base,db,width)
                b.close()
        finally:
            server.terminate()
