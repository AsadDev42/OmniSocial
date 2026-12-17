"""One Chromium. Delayed workspace account read against disposable SQLite; no provider or send."""
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import tempfile
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from qa_queue_day_compose import ROOT, SERVER, api

MESSAGE = "Local fictional DM.\nKeep its second line."
CONNECTED = "@loopback_receiving_account"
LOCAL = "@saved_local_option"


def run(browser, base, db, width, has_local):
    email = f"arrival-fixture-{width}@example.invalid"
    token = api(base,"POST","auth/register",{"email":email,"name":"Synthetic capture user",
                "password":"Local-fixture-password-only!12"})["token"]
    ws = api(base,"GET","workspaces",token=token)["workspaces"][0]["id"]
    with sqlite3.connect(db) as sql:
        sql.execute("INSERT INTO social_connections(workspace_id,platform,handle,status) "
                    "VALUES (?,'Instagram',?,'connected'),(?,'YouTube','@wrong_platform','connected')", (ws,CONNECTED,ws))
    entries = {"sm-backend":json.dumps({"email":email,"url":base.rstrip("/"),"token":token}),
               "sm-workspace-id":str(ws),"sm-local-owner":base.rstrip("/")+"|"+email}
    if has_local:
        entries["sm-accounts-list"] = json.dumps([{"name":"Instagram","user":LOCAL}])
    ctx=browser.new_context(viewport={"width":width,"height":900},is_mobile=width<760,
                            has_touch=width<760,reduced_motion="reduce")
    try:
        ctx.add_init_script("if(top===window)for(const[k,v]of Object.entries("+json.dumps(entries)+"))"
                            "if(localStorage.getItem(k)===null)localStorage.setItem(k,v);")
        delayed,unexpected,errors = [],[],[]
        def serve(route):
            u = urlsplit(route.request.url)
            if u.netloc!=urlsplit(base).netloc or route.request.method!="GET":
                unexpected.append((route.request.method,u.path));return route.abort()
            if u.path=="/api/connections" and not delayed:
                assert u.query=="workspace_id="+str(ws)
                delayed.append(route)
                return
            if u.path.startswith("/api/"):
                return route.continue_()
            if u.path=="/sw.js":
                return route.fulfill(status=404)
            f=ROOT/(u.path.strip("/") or "index.html")
            return route.fulfill(path=f) if f.is_file() else route.fulfill(status=404)
        ctx.route("**/*",serve)
        p=ctx.new_page()
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.set_default_timeout(10000)
        p.goto(base+"#inbox",wait_until="domcontentloaded",timeout=20000)
        l=p.locator
        expect(l("#s-inbox")).to_be_visible()
        log=l("#in-log")
        log.tap() if width<760 else log.press("Enter")
        l("#in-platform").select_option("Instagram")
        receiving=l("#in-account")
        expect(receiving.locator("option")).to_have_count(2 if has_local else 1)
        if has_local:
            receiving.select_option(LOCAL)
        l("#in-type").select_option("comment")
        l("#in-date").fill("2026-12-08")
        l("#in-sender").fill("@fictional_sender")
        l("#in-message").fill(MESSAGE)
        before=p.evaluate("JSON.stringify([history.state,localStorage.getItem('sm-accounts-list'),localStorage.getItem('sm-inbox')])")
        assert len(delayed)==1
        with p.expect_response(lambda r:urlsplit(r.url).path=="/api/connections") as arrival:
            delayed[0].continue_()
        confirmed=arrival.value.json()
        assert arrival.value.ok and confirmed["workspace_id"]==ws
        assert any(row["handle"]==CONNECTED for row in confirmed["connections"])
        expect(receiving.locator('option[value="'+CONNECTED+'"]')).to_have_count(1)
        expect(receiving.locator('option[value="@wrong_platform"]')).to_have_count(0)
        expect(receiving).to_have_value(LOCAL if has_local else "")
        expect(l("#in-sender")).to_have_value("@fictional_sender")
        expect(l("#in-type")).to_have_value("comment")
        expect(l("#in-date")).to_have_value("2026-12-08")
        expect(l("#in-message")).to_have_value(MESSAGE)
        expect(l("#in-message")).to_be_focused()
        expect(l("#in-account-hint")).to_be_hidden()
        assert p.evaluate("JSON.stringify([history.state,localStorage.getItem('sm-accounts-list'),localStorage.getItem('sm-inbox')])")==before
        assert not unexpected and not errors,(unexpected,errors)
        print(f"{width}px PASS delayed exact workspace read populates open capture without altering focus, fields, selection, history or storage",flush=True)
    finally:
        ctx.close()


if __name__=="__main__":
    with tempfile.TemporaryDirectory(prefix="omni-inbox-receiving-") as tmp:
        db=Path(tmp)/"fixture.db"
        script=SERVER.replace("registrationOpen:true,", "registrationOpen:true, env:{}, fetchImpl(){throw Error('No provider transport in this fixture');},")
        with subprocess.Popen(["node","-e",script,str(db)],cwd=ROOT,stdout=subprocess.PIPE,text=True,
            env={"PATH":os.environ["PATH"],"OMNI_QUIET_LOG":"1","NODE_USE_ENV_PROXY":"0"}) as proc:
            try:
                base="http://127.0.0.1:"+str(int(proc.stdout.readline()))+"/"
                with sync_playwright() as pw:
                    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,
                                              args=["--no-sandbox","--disable-dev-shm-usage"])
                    for width,local in ((320,False),(390,True),(1440,False)):
                        run(browser,base,db,width,local)
                    browser.close()
            finally:
                proc.terminate()
                proc.wait(timeout=10)
