"""Click the populated Calendar → Queue → New post path without providers.

Run with Python Playwright and Chromium. Local badge/follow-up examples are fixtures.
The Team tests use disposable SQLite, create link-only invites and save drafts.
They have no scheduler or provider transport.
"""
import json
import os
import sqlite3
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DAY, OTHER = "2026-12-22", "2026-12-23"
CLOCK = datetime(2026, 12, 16, 12, tzinfo=timezone.utc)

def browser_fixture(browser, base, width, seed):
    mobile = width < 760
    context = browser.new_context(viewport={"width": width, "height": 860}, is_mobile=mobile,
                                  has_touch=mobile, service_workers="block", reduced_motion="reduce")
    traffic, writes = [], []
    def route(r):
        u = urlsplit(r.request.url)
        if u.netloc != urlsplit(base).netloc:
            traffic.append(r.request.url)
            return r.abort()
        if u.path.startswith("/api/"):
            if r.request.method != "GET":
                writes.append((u.path, r.request.method, r.request.post_data_json))
                if not seed.get("sm-backend") or (u.path, r.request.method) != ("/api/posts", "POST"):
                    return r.abort()
            return r.continue_() if seed.get("sm-backend") else r.abort()
        f = ROOT / (u.path.strip("/") or "index.html")
        return r.fulfill(path=f) if f.is_file() else r.abort()
    context.route("**/*", route)
    context.add_init_script("if(top===window)for(const [k,v] of Object.entries("+json.dumps(seed)+"))"
                            "if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));")
    p = context.new_page()
    p.set_default_timeout(4500)
    p.clock.set_fixed_time(CLOCK)
    p.on("dialog", lambda dialog: dialog.accept() if dialog.type == "beforeunload" else dialog.dismiss())
    def activate(el):
        el.tap() if mobile else el.press("Enter")
    def go(section):
        activate(p.locator(("#bottomnav" if mobile else "#nav")+f" [data-s='{section}']"))
        expect(p.locator("#s-"+section)).to_be_visible()
    def open_day(day=DAY):
        cell = p.locator(f"#cal .day[data-date='{day}']")
        activate(cell.locator(".month-summary" if mobile else ".day-more"))
        expect(p.locator("#q-day-scope")).to_contain_text(day)
        expect(p.locator("#q-day-scope")).to_be_focused()
    return context, p, activate, go, open_day, traffic, writes

def local_run(browser, width):
    base = "http://127.0.0.1:8937/"
    posts = [{"id": 100+i, "platform": "Instagram", "account": "@fictional_studio", "date": DAY,
              "time": f"10:0{i}", "text": f"Original synthetic row {i}", "status": "draft"} for i in range(4)]
    seed = {"sm-posts": posts, "sm-accounts-list": [{"name": "Instagram", "user": "@fictional_studio"}]}
    ctx, p, act, go, open_day, traffic, writes = browser_fixture(browser, base, width, seed)
    try:
        l = p.locator
        raw = lambda key: p.evaluate("localStorage.getItem("+json.dumps(key)+")")
        new = l("#s-queue").get_by_role("button", name="New post", exact=True)
        p.goto(base+"#calendar")
        l("#cal-workspace").select_option("personal")
        open_day()
        expect(new).to_have_count(1)
        act(new)
        expect(l("#s-composer")).to_be_visible()
        expect(l("#p-date")).to_have_value(DAY)  # Fails on the pre-fix release.
        expect(l("#p-workspace")).to_have_value("")
        expect(l("#p-status")).to_have_value("draft")
        expect(l("#p-text")).to_be_focused()
        expect(l("#cancel-edit")).to_be_hidden()
        l("#p-text").fill("Second post for the same calendar day")
        act(l("#add-post-btn"))
        expect(l("#toast")).to_contain_text("Added to queue")
        saved = json.loads(raw("sm-posts"))
        assert len(saved) == 5 and saved[-1]["date"] == DAY and saved[-1]["text"].startswith("Second post")
        p.go_back()
        expect(l("#q-day-scope")).to_contain_text(DAY+" · Personal posts")
        expect(l("#posts .item[data-post-id]")).to_have_count(5)
        p.reload()
        expect(l("#posts .item[data-post-id]")).to_have_count(5)
        expect(new).to_have_accessible_description(DAY+" · Personal posts")
        act(l("#q-date-clear"))
        expect(l("#q-day-scope")).to_be_hidden()
        act(new)
        expect(l("#p-date")).to_have_value("")
        expect(l("#p-text")).to_be_focused()
        assert json.loads(raw("sm-posts")) == saved
        print(width, "PASS fulfilled day creation, save, Back/reload, and normal Queue after Clear date", flush=True)

        # Keep a distinct draft (and optional queued edit), with no intervention
        # in the user's queue until the requested explicit save.
        l("#p-text").fill("Unqueued personal draft")
        l("#p-comment").fill("My first comment")
        l("#p-media").fill("https://example.invalid/studio.png")
        l("#p-date").fill(OTHER)
        l("#p-time").fill("21:15")
        before = raw("sm-composer-draft-v2")
        original = raw("sm-posts")
        go("calendar")
        l("#cal-workspace").select_option("personal")
        open_day()
        act(new)
        expect(l("#ask-msg")).to_contain_text(f"Use {DAY} for your current draft?")
        expect(l("#ask-cancel")).to_be_focused()
        act(l("#ask-cancel"))
        expect(l("#s-queue")).to_be_visible()
        assert raw("sm-composer-draft-v2") == before and raw("sm-posts") == original
        row = l('#posts [data-post-id="100"]')
        act(row.get_by_role("button", name="Edit", exact=True))
        l("#p-text").fill("Do not save this edit")
        p.go_back()
        expect(l("#q-day-scope")).to_contain_text(DAY)
        act(new)
        expect(l("#ask-msg")).to_contain_text("Leave this edit?")
        act(l("#ask-cancel"))
        expect(l("#s-queue")).to_be_visible()
        assert raw("sm-composer-draft-v2") == before and raw("sm-posts") == original
        act(new)
        expect(l("#ask-msg")).to_contain_text("Leave this edit?")
        act(l("#ask-ok"))
        expect(l("#ask-msg")).to_contain_text(f"Use {DAY} for your current draft?")
        act(l("#ask-ok"))
        expect(l("#p-date")).to_have_value(DAY)
        expect(l("#p-time")).to_have_value("21:15")
        expect(l("#p-text")).to_have_value("Unqueued personal draft")
        expect(l("#p-comment")).to_have_value("My first comment")
        expect(l("#p-media")).to_have_value("https://example.invalid/studio.png")
        expect(l("#cancel-edit")).to_be_hidden()
        assert raw("sm-posts") == original
        p.reload()
        expect(l("#p-date")).to_have_value(DAY)
        expect(l("#p-text")).to_have_value("Unqueued personal draft")
        expect(l("#p-media")).to_have_value("https://example.invalid/studio.png")
        # A stale modal must not apply its old date after browser navigation.
        l("#p-date").fill(OTHER)
        before = raw("sm-composer-draft-v2")
        go("calendar"); open_day()
        act(new)
        expect(l("#ask-msg")).to_contain_text(DAY)
        p.go_back()
        expect(l("#s-calendar")).to_be_visible()
        if l("#ask-dialog").is_visible():
            act(l("#ask-ok"))
            expect(l("#toast")).to_contain_text("The queue date or draft changed")
        assert raw("sm-composer-draft-v2") == before
        open_day()
        p.evaluate("history.replaceState({omniSection:'queue'}, '', location.href)")
        act(new)
        expect(l("#toast")).to_contain_text("The queue date or draft changed")
        expect(l("#s-queue")).to_be_visible()
        assert raw("sm-composer-draft-v2") == before and raw("sm-posts") == original
        print(width, "PASS stale modal and missing matching history cannot apply a date", flush=True)
        assert not traffic and not writes, (traffic, writes)
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        print(width, "PASS Cancel and explicit queued-edit exit preserve the independent draft and original queued rows", flush=True)
    finally:
        ctx.close()

SERVER = """
const {createApp}=require('./backend/src/app');
const {openDb}=require('./backend/src/db');
const app=createApp(openDb(process.argv[1]),{registrationOpen:true,
  jwtSecret:require('node:crypto').randomBytes(32).toString('hex')});
const server=app.listen(0,'127.0.0.1',()=>console.log(server.address().port));
"""

def api(base, method, path, payload=None, token=None):
    headers = {"Content-Type":"application/json"}
    if token:
        headers["Authorization"] = "Bearer "+token
    body = json.dumps(payload).encode() if payload is not None else None
    with urlopen(Request(base+"api/"+path, data=body, headers=headers, method=method), timeout=5) as res:
        return json.load(res)

def team_run(browser, base, db, width):
    user_mail=f"queue-day-operator-{width}@example.invalid"
    def register(email, name):
        return api(base,"POST","auth/register",{"email":email,"name":name,"password":"Synthetic-day-entry-only!"})["token"]
    operator=register(user_mail,"Calendar Operator")
    owner=register(f"queue-day-owner-{width}@example.invalid","Calendar Owner")
    ws=api(base,"GET","workspaces",token=operator)["workspaces"][0]["id"]
    with sqlite3.connect(db) as db_conn:
        db_conn.execute("INSERT INTO social_connections(workspace_id,platform,handle,status) "
                        "VALUES (?,'Instagram','@fixture_team','connected')",(ws,))
    keys = {}
    for role,name in (("editor","Studio Two"),("viewer","View only")):
        target=api(base,"POST","workspaces",{"name":name},owner)["workspace"]["id"]
        invite=api(base,"POST",f"workspaces/{target}/invite",{"email":user_mail,"role":role},owner)["invite_token"]
        api(base,"POST",f"workspaces/{target}/accept",{"token":invite},operator)
        for i in range(4):
            api(base,"POST","posts",{"platform":"Instagram","account":"@fixture_team","status":"draft",
                "date":DAY,"time":"14:20","text":f"{name} fixture {i}","workspace_id":target},owner)
        keys[role]=target
    seed={"sm-backend":{"email":user_mail,"token":operator,"url":base.rstrip("/")},"sm-workspace-id":ws}
    ctx,p,act,go,open_day,traffic,writes=browser_fixture(browser,base,width,seed)
    try:
        l=p.locator
        new=l("#s-queue").get_by_role("button",name="New post",exact=True)
        p.goto(base+"#calendar")
        expect(l("#s-calendar")).to_be_visible()
        expect(l(f'#cal-workspace option[value="{keys["editor"]}"]')).to_contain_text("Studio Two")
        l("#cal-workspace").select_option(str(keys["editor"]))
        open_day()
        expect(l("#q-day-scope")).to_contain_text(DAY+" · Team: Studio Two")
        act(new)
        expect(l("#p-date")).to_have_value(DAY)
        expect(l("#p-workspace")).to_have_value(str(keys["editor"]))
        expect(l("#p-account")).to_have_value("")
        expect(l("#p-status")).to_have_value("draft")
        caption=f"Fresh Studio Two draft from {width}"
        l("#p-text").fill(caption); act(l("#add-post-btn"))
        expect(l("#toast")).to_contain_text("Team post saved (Draft)")
        exists=lambda token: [row for row in api(base,"GET","posts",token=token)["posts"] if row["text"]==caption]
        saved=exists(operator)
        assert len(saved)==1 and saved[0]["date"]==DAY and saved[0]["workspace_id"]==keys["editor"] and saved[0]["status"]=="draft"
        assert len(writes)==1 and writes[0][2]["workspace_id"]==keys["editor"]
        print(width, "PASS exact Team editor draft saved through the local API; no account copied from another workspace",flush=True)

        # A Viewer can't start a draft inside the filtered workspace, even
        # though the user is an Editor in a different workspace.
        go("calendar"); l("#cal-workspace").select_option(str(keys["viewer"])); open_day()
        expect(l("#q-day-scope")).to_contain_text("Team: View only")
        act(new)
        expect(l("#toast")).to_contain_text("You cannot create a post in this workspace")
        expect(l("#s-queue")).to_be_visible()
        assert len(writes)==1

        # An existing Personal draft never transfers into the other team.
        go("composer")
        l("#p-workspace").select_option("")
        l("#p-text").fill("Personal only; do not transfer")
        l("#p-date").fill(OTHER)
        go("calendar"); l("#cal-workspace").select_option(str(keys["editor"])); open_day()
        act(new)
        expect(l("#ask-msg")).to_contain_text("Your draft will stay in Personal")
        act(l("#ask-ok"))
        expect(l("#p-date")).to_have_value(DAY)
        expect(l("#p-workspace")).to_have_value("")
        expect(l("#p-text")).to_have_value("Personal only; do not transfer")
        assert len(writes)==1 and not traffic, (writes,traffic)
        print(width, "PASS viewer cannot create; explicit retarget keeps the existing draft Personal",flush=True)
    finally:
        ctx.close()

def main():
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                    args=["--no-sandbox","--disable-dev-shm-usage"])
        for width in (320,390,1440):
            local_run(browser,width)
        if not os.environ.get("QA_DAY_LOCAL_ONLY"):
            with tempfile.TemporaryDirectory() as temp:
                db=Path(temp)/"queue-day.db"
                env={"PATH":os.environ["PATH"],"OMNI_QUIET_LOG":"1"}
                with subprocess.Popen(["node","-e",SERVER,str(db)],cwd=ROOT,env=env,
                                      stdout=subprocess.PIPE,text=True) as server:
                    try:
                        base="http://127.0.0.1:"+str(int(server.stdout.readline()))+"/"
                        for width in (320,390,1440):
                            team_run(browser,base,db,width)
                    finally:
                        server.terminate()
                        server.wait(timeout=10)
        browser.close()

if __name__=="__main__":
    main()
