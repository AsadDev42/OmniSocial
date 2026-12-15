"""Test Personal weekday settings, timezone boundaries, and backup persistence."""
import json, os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright
root=Path(__file__).resolve().parents[1]
live=os.getenv("OMNI_DAYS_LIVE")
url=live or "http://localhost:8981/"
seed={"sm-queue-slots":["22:00"],"sm-accounts-list":[{"name":"Instagram — Alpha","user":"@qa_a"},
        {"name":"Instagram — Beta","user":"@qa_b"}],
      "sm-account-queue-times":[{"platform":"Instagram","account":"@qa_a","slots":["22:00","23:00"]}],
      "sm-posts":[{"id":15,"text":"Previous draft in the first slot","platform":"Instagram","account":"@qa_a",
        "status":"draft","date":"2027-01-05","time":"03:00","timezone":"UTC"}]}
with sync_playwright() as pw:
    cfg={"executable_path":os.getenv("CHROMIUM_PATH"),"args":["--no-sandbox"]}
    if live:
        cfg["proxy"]={"server":os.environ["HTTPS_PROXY"]}
        cfg["args"].append("--ignore-certificate-errors")
    browser=pw.chromium.launch(**cfg)
    for w in (390,1440):
        ctx=browser.new_context(viewport={"width":w,"height":920},has_touch=w<700,timezone_id="Pacific/Kiritimati",service_workers="block",accept_downloads=True)
        def serve(r):
            u=urlsplit(r.request.url)
            if u.netloc!=urlsplit(url).netloc:return r.abort()
            if live:return r.continue_()
            file=root/(u.path.strip("/") or "index.html")
            return r.fulfill(path=file) if file.is_file() else r.fulfill(status=404)
        ctx.route("**/*",serve)
        p=ctx.new_page()
        p.set_default_timeout(40000 if live else 7000)
        p.clock.set_fixed_time(datetime(2027,1,5,2,0,tzinfo=timezone.utc))
        p.add_init_script(f"""if(window===window.top&&!sessionStorage.getItem('days-fixture')){{
            for(const [k,v] of Object.entries({json.dumps(seed)})) localStorage.setItem(k,JSON.stringify(v));
            localStorage.setItem('sm-onboard-manual','1');
            sessionStorage.setItem('days-fixture','1');
        }}""")
        p.goto(url+"#settings",wait_until="domcontentloaded")
        scope=p.get_by_label("Posting schedule")
        days=p.get_by_role("group",name="Posting days")
        expect(days).not_to_be_visible()
        scope.select_option(label="Instagram · @qa_a")
        expect(days.locator("input:checked")).to_have_count(7)
        for checkbox in days.get_by_role("checkbox").all():checkbox.uncheck()
        p.get_by_role("button",name="Save time slots").click()
        expect(p.locator("#toast")).to_contain_text("Choose at least one posting day")
        expect(days.get_by_role("checkbox",name="Monday")).to_be_focused()
        days.get_by_role("checkbox",name="Monday").check()
        p.get_by_role("button",name="Save time slots").click()
        def go(name):
            p.evaluate("(name)=>location.hash=name",name)
            expect(p.locator("#s-"+name)).to_be_visible()
        go("composer")
        p.locator("#p-tz").select_option("America/New_York")
        account=p.locator("#p-account")
        account.select_option("@qa_a")
        expect(p.locator("#slot-hint")).to_contain_text("Mon · New York")
        next_slot=p.locator("#queue-slot-btn")
        next_slot.click()
        expect(p.locator("#p-date")).to_have_value("2027-01-04")
        expect(p.locator("#p-time")).to_have_value("23:00")
        account.select_option("@qa_b")
        next_slot.click()
        expect(p.locator("#p-time")).to_have_value("22:00")
        go("settings")
        scope.select_option(label="Instagram · @qa_a")
        days.get_by_role("checkbox",name="Monday").uncheck()
        days.get_by_role("checkbox",name="Sunday").check()
        p.get_by_role("button",name="Save time slots").click()
        with p.expect_download() as dl:p.get_by_role("button",name="Export backup").click()
        blob=Path(dl.value.path()).read_bytes()
        assert json.loads(blob)["extra"]["sm-account-queue-times"][0]["days"]==[0]
        p.get_by_role("button",name="Use default times").click()
        expect(days.locator("input:checked")).to_have_count(7)
        p.locator('input[data-act="importData"]').set_input_files({"name":"queue-backup.json","mimeType":"application/json","buffer":blob})
        expect(p.locator("#ask-msg")).to_contain_text("Personal account queue times")
        p.locator("#ask-ok").click()
        p.reload(wait_until="domcontentloaded")
        scope.select_option(label="Instagram · @qa_a")
        expect(days.locator("input:checked")).to_have_count(1)
        expect(days.get_by_role("checkbox",name="Sunday")).to_be_checked()
        go("composer")
        account.select_option("@qa_a")
        next_slot.click()
        expect(p.locator("#p-date")).to_have_value("2027-01-10")
        expect(p.locator("#p-status")).to_have_value("draft")
        assert p.evaluate("JSON.parse(localStorage.getItem('sm-posts')).length")==1
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print(w,"weekday only, draft-local Monday vs UTC Tuesday, occupied slot, another account, reset and backup restore",flush=True)
        ctx.close()
    browser.close()
