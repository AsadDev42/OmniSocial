"""Exercise Settings → exact account suggestion → backup/restore in Chromium."""
import json, os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright
root=Path(__file__).resolve().parents[1]
live=os.getenv("OMNI_ACCOUNT_SLOTS_LIVE")
url=live or "http://localhost:8981/"
seed={"sm-queue-slots":["11:00"],"sm-accounts-list":[
    {"name":"Instagram — Alpha","user":"@qa_alpha"},
    {"name":"Instagram — Beta","user":"@qa_beta"},
    {"name":"TikTok — Beta","user":"@qa_beta"}
]}
with sync_playwright() as pw:
    cfg={"executable_path":os.getenv("CHROMIUM_PATH"),"args":["--no-sandbox"]}
    if live:
        cfg["args"].append("--ignore-certificate-errors")
        cfg["proxy"]={"server":os.environ["HTTPS_PROXY"]}
    browser=pw.chromium.launch(**cfg)
    for width in (390,1440):
        ctx=browser.new_context(viewport={"width":width,"height":920},has_touch=width<700,service_workers="block",accept_downloads=True)
        external=[]
        def serve(r):
            u=urlsplit(r.request.url)
            if u.netloc!=urlsplit(url).netloc:
                external.append(u.netloc)
                return r.abort()
            if live:return r.continue_()
            f=root/(u.path.strip("/") or "index.html")
            return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
        ctx.route("**/*",serve)
        page=ctx.new_page()
        page.set_default_timeout(35000 if live else 7000)
        page.clock.set_fixed_time(datetime(2027,1,4,12,0,tzinfo=timezone.utc))
        page.add_init_script(f"""if(window===window.top&&!sessionStorage.getItem('queue-time-fixture')){{
          for(const [k,v] of Object.entries({json.dumps(seed)})) localStorage.setItem(k,JSON.stringify(v));
          localStorage.setItem('sm-onboard-manual','1');
          sessionStorage.setItem('queue-time-fixture','1');
        }}""")
        def go(section):
            page.evaluate("(section)=>location.hash=section",section)
            expect(page.locator("#s-"+section)).to_be_visible()
        page.goto(url+"#settings",wait_until="domcontentloaded")
        scope=page.get_by_label("Posting schedule")
        times=page.locator("#slot-times")
        expect(scope.locator("option")).to_have_count(4)
        expect(times).to_have_value("11:00")
        scope.select_option(label="Instagram · @qa_alpha")
        expect(page.locator("#slot-source")).to_contain_text("Uses the default times")
        times.fill("17:00; 12 pm; 12:00")
        page.get_by_role("button",name="Save time slots").click()
        expect(times).to_have_value("12:00, 17:00")
        expect(page.locator("#slot-default")).to_be_visible()
        scope.select_option(label="Instagram · @qa_beta")
        times.fill("14:00")
        page.get_by_role("button",name="Save time slots").click()
        scope.select_option(label="TikTok · @qa_beta")
        expect(times).to_have_value("11:00")
        expect(page.locator("#slot-default")).not_to_be_visible()
        go("composer")
        pf=page.locator("#p-platform")
        set_pf="(e, v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));}"
        account=page.locator("#p-account")
        choice=page.locator("#queue-slot-btn")
        page.locator("#p-tz").select_option("America/New_York")
        account.select_option("@qa_alpha")
        expect(page.locator("#slot-hint")).to_contain_text("Account times: 12:00, 17:00 · New York")
        choice.click()
        expect(page.locator("#p-time")).to_have_value("12:00")
        account.select_option("@qa_beta")
        choice.click()
        expect(page.locator("#p-time")).to_have_value("14:00")
        pf.evaluate(set_pf,"TikTok")
        expect(page.locator("#slot-hint")).to_contain_text("Default times: 11:00")
        choice.click()
        expect(page.locator("#p-time")).to_have_value("11:00")
        expect(page.locator("#p-status")).to_have_value("draft")
        assert page.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]').length") == 0
        go("settings")
        with page.expect_download() as dl:
            page.get_by_role("button",name="Export backup").click()
        backup=Path(dl.value.path()).read_bytes()
        overrides=json.loads(backup)["extra"]["sm-account-queue-times"]
        assert {(r["platform"],r["account"],tuple(r["slots"])) for r in overrides}=={
          ("Instagram","@qa_alpha",("12:00","17:00")),("Instagram","@qa_beta",("14:00",))}
        page.reload(wait_until="domcontentloaded")
        scope.select_option(label="Instagram · @qa_beta")
        expect(times).to_have_value("14:00")
        page.get_by_role("button",name="Use default times").click()
        expect(times).to_have_value("11:00")
        page.locator('input[data-act="importData"]').set_input_files({"name":"backup.json","mimeType":"application/json","buffer":backup})
        expect(page.locator("#ask-msg")).to_contain_text("Personal account queue times")
        page.locator("#ask-ok").click()
        page.reload(wait_until="domcontentloaded")
        scope.select_option(label="Instagram · @qa_beta")
        expect(times).to_have_value("14:00")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not external,external
        print(width,"exact platform/account overrides, fallback, draft-only, reset, export and restore",flush=True)
        ctx.close()
    browser.close()
