"""Verify local workspace alerts and a disposable real server inbox share one header trigger."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sqlite3
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import expect, sync_playwright

ROOT = Path(os.environ.get("OMNI_QA_ROOT", Path(__file__).resolve().parents[1]))
SERVER = """
const {createApp}=require('./backend/src/app'),{openDb}=require('./backend/src/db');
const app=createApp(openDb(process.argv[1]),{registrationOpen:true,
  jwtSecret:require('node:crypto').randomBytes(32).toString('hex')});
const server=app.listen(0,'127.0.0.1',()=>console.log(server.address().port));
"""
BRAND = "@fictional_garden"
OTHER = BRAND + "_retail"

def fixture(db):
    with sqlite3.connect(db) as sql:
        sql.execute("insert into system_announcements(id,title,message) values ('qa-fixed','Fixture announcement','Internal QA only')")

def run(browser, base, db, width):
    email = f"notification-qa-{width}@example.invalid"
    request = Request(base+"/api/auth/register",data=json.dumps({"email":email,"password":"Disposable-Test-Secret-14"}).encode(),
                      headers={"Content-Type":"application/json"})
    token = json.load(urlopen(request,timeout=8))["token"]
    with sqlite3.connect(db) as sql:
        user = sql.execute("select id from users where email=?",(email,)).fetchone()[0]
        ws = sql.execute("select id from workspaces where owner_id=?",(user,)).fetchone()[0]
        sql.execute("insert into social_connections(workspace_id,platform,handle,status) values (?,'Instagram','@fictional_sender','connected')",(ws,))
        sql.executemany("insert into notifications (id,user_id,workspace_id,event_type,title,body) values (?,?,?,'approval.requested',?,'QA only')",
                        [(f"n-{width}-{i}",user,ws,f"Fixture server item {i}") for i in (1,2)])
    touch = width < 761
    c = browser.new_context(viewport={"width":width,"height":860},is_mobile=touch,has_touch=touch,reduced_motion="reduce")
    external, errors, attempted_writes = [], [], []
    seed = {"sm-backend":{"url":base,"email":email,"token":token},"sm-local-owner":base+"|"+email,
            "sm-accounts-list":[{"name":"Instagram","user":"@fictional_sender"}],
            "sm-outreach":[dict(id=i,brand=brand,status="sent",date="2026-06-01",**{"from":"@fictional_sender"})
                           for i,brand in enumerate((BRAND,OTHER),1)]}
    c.add_init_script("if(window===top){for(const [k,v] of Object.entries("+json.dumps(seed)+
                      "))if(localStorage.getItem(k)===null)localStorage.setItem(k,k==='sm-local-owner'?v:JSON.stringify(v));"
                      "window.osNotifCalls=0; if(window.Notification)Notification.requestPermission=()=>{window.osNotifCalls++;return Promise.resolve('denied')};}")
    def route(r):
        req=r.request
        path=urlsplit(req.url).path
        if urlsplit(req.url).netloc!=urlsplit(base).netloc:
            external.append(req.url)
            return r.abort()
        if path == "/sw.js":
            return r.fulfill(status=404)
        if req.method not in ("GET","HEAD"):
            attempted_writes.append((req.method,path))
            return r.abort()
        if path.startswith("/api/"):
            return r.continue_()
        f=ROOT/(path.strip("/") or "index.html")
        return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
    c.route("**/*",route)
    p=c.new_page()
    p.set_default_timeout(10000)
    p.on("pageerror",lambda e:errors.append((str(e),e.stack)))
    p.clock.set_fixed_time(datetime(2026,6,17,12,tzinfo=timezone.utc))
    try:
        p.goto(base+"/#accounts")
        l=p.locator
        bell=l("#header-notif-btn")
        menu=l("#header-notif-menu")
        drawer=l("#omni-notif-drawer")
        server=l("#header-server-notif-open")
        expect(l("#omni-locale-btn")).to_be_visible()
        legacy=l("#omni-inbox-bell-btn")
        if os.getenv("EXPECT_TWO_BELLS"):
            expect(bell).to_be_visible()
            expect(legacy).to_be_visible()
            expect(l("#omni-inbox-badge")).to_have_text("3")
            print(width,"BASELINE: workspace and server use two physical header bells",flush=True)
            return
        expect(legacy).to_have_count(0)
        expect(l(".app-header #header-notif-btn")).to_have_count(1)
        assert bell.bounding_box()["height"] >= (44 if touch else 36)
        assert p.evaluate("[innerWidth,document.documentElement.scrollWidth]")==[width,width]
        def hit(control):
            control.tap() if touch else control.press("Enter")
        p.goto(base+"/#outreach")
        expect(l("#s-outreach")).to_be_visible()
        expect(bell).to_have_attribute("aria-label","Notifications (2 workspace unread; 3 server updates)")
        expect(l("#header-notif-badge")).to_have_text("2")
        hit(bell)
        expect(menu).to_be_visible()
        expect(server).to_have_accessible_name("Server notifications and digest preferences 3")
        expect(l("#header-server-notif-count")).to_have_text("3")
        entry=menu.get_by_role("button").filter(has=l(".shell-notif-title").get_by_text("Follow up with "+BRAND,exact=True))
        hit(entry)
        expect(menu).to_be_hidden()
        expect(l("#s-outreach")).to_be_visible()
        expect(l("#outreach-list .item")).to_have_count(1)
        expect(l("#outreach-list .item .text")).to_have_text(BRAND)
        expect(l("#outreach-list .item .text")).to_be_focused()
        expect(bell).to_have_attribute("aria-label","Notifications (1 workspace unread; 3 server updates)")
        hit(bell)
        hit(l("#header-notif-mark-all"))
        expect(l("#header-notif-badge")).to_have_text("3")
        expect(bell).to_have_attribute("aria-label","Notifications (3 server updates)")
        hit(server)
        expect(menu).to_be_hidden()
        expect(bell).to_have_attribute("aria-expanded","false")
        expect(drawer).to_be_visible()
        expect(drawer.get_by_role("tab",name="Inbox (2)")).to_have_attribute("aria-selected","true")
        expect(drawer).to_contain_text("Fixture server item 1")
        hit(drawer.get_by_role("tab",name="Announcements (1)"))
        expect(drawer).to_contain_text("Fixture announcement")
        hit(drawer.get_by_role("tab",name="Digest preferences"))
        expect(drawer.get_by_role("button",name="Save preferences")).to_be_visible()
        p.keyboard.press("Escape")
        expect(drawer).to_have_count(0)
        expect(bell).to_be_focused()
        assert p.evaluate("window.osNotifCalls") == 0
        assert not external and not errors and not attempted_writes,(external,errors,attempted_writes)
        with sqlite3.connect(db) as sql:
            assert sql.execute("select read_at,emailed_at from notifications where user_id=?",(user,)).fetchall()==[(None,None),(None,None)]
        print(width,"PASS one bell, separate 2/3 counts, exact follow-up and focus, server Inbox/Announcements/Digest and no sends/writes",flush=True)
    finally:
        c.close()

with TemporaryDirectory(prefix="omni-one-notification-trigger-") as tmp, sync_playwright() as pw:
    database=Path(tmp)/"test.sqlite3"
    with subprocess.Popen(["node","-e",SERVER,str(database)],cwd=ROOT,stdout=subprocess.PIPE,text=True,
                          env={**os.environ,"OMNI_QUIET_LOG":"1"}) as server:
        try:
            base="http://127.0.0.1:"+str(int(server.stdout.readline().strip()))
            fixture(database)
            browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
            for width in (320,390,1440):
                run(browser,base,database,width)
            browser.close()
        finally:
            server.terminate()
