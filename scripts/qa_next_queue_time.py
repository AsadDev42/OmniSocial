"""Browser smoke for the no-recipient state and exact account slot choice."""
import json, os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LIVE = os.getenv("OMNI_SLOT_LIVE")
HOME = LIVE or "http://localhost:8981/"
SEED = {
    "sm-queue-slots":["09:00","10:00","11:00"],
    "sm-accounts-list":[{"name":"Instagram — QA Alpha","user":"@qa_alpha"},
                        {"name":"Instagram — QA Beta","user":"@qa_beta"}],
    "sm-posts":[
        {"id":90,"date":"2027-01-04","time":"09:00","timezone":"America/New_York",
         "text":"Alpha original","platform":"Instagram","account":"@qa_alpha","status":"draft"},
        {"id":91,"date":"2027-01-04","time":"10:00","timezone":"America/New_York",
         "text":"Beta original","platform":"Instagram","account":"@qa_beta","status":"draft"},
    ]
}
with sync_playwright() as pw:
    cfg = {"executable_path":os.getenv("CHROMIUM_PATH"), "args":["--no-sandbox"]}
    if LIVE:
        cfg["proxy"]={"server":os.environ["HTTPS_PROXY"]}
        cfg["args"].append("--ignore-certificate-errors")
    browser=pw.chromium.launch(**cfg)
    for width in (390,1440):
        ctx=browser.new_context(viewport={"width":width,"height":900},service_workers="block")
        def serve(route):
            url=urlsplit(route.request.url)
            if url.netloc!=urlsplit(HOME).netloc: return route.abort()
            if LIVE: return route.continue_()
            file=ROOT/(url.path.strip("/") or "index.html")
            return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
        ctx.route("**/*",serve)
        page=ctx.new_page()
        page.clock.set_fixed_time(datetime(2027,1,4,12,0,tzinfo=timezone.utc))
        page.add_init_script(f"""if(window===window.top&&!sessionStorage.getItem('slot-fixture')){{
          for (const [key,value] of Object.entries({json.dumps(SEED)})) localStorage.setItem(key,JSON.stringify(value));
          sessionStorage.setItem('slot-fixture','1');
        }}""")
        page.goto(HOME+"#composer")
        expect(page.locator("#s-composer")).to_be_visible()
        field=page.locator("#p-account")
        choose=page.locator("#queue-slot-btn")
        page.locator("#p-tz").select_option("America/New_York")
        platform=page.locator("#p-platform")
        set_platform="(e, value)=>{e.value=value;e.dispatchEvent(new Event('change',{bubbles:true}));}"
        platform.evaluate(set_platform, "TikTok")
        expect(field).to_have_value("")
        initial=page.locator("#p-time").input_value()
        choose.click()
        expect(field).to_be_focused()
        expect(page.locator("#toast")).to_contain_text("Choose an account")
        expect(page.locator("#p-time")).to_have_value(initial)
        platform.evaluate(set_platform, "Instagram")
        field.select_option("@qa_alpha")
        choose.click()
        expect(page.locator("#p-date")).to_have_value("2027-01-04")
        expect(page.locator("#p-time")).to_have_value("10:00")
        field.select_option("@qa_beta")
        choose.click()
        expect(page.locator("#p-time")).to_have_value("09:00")
        expect(page.locator("#p-status")).to_have_value("draft")
        assert len(json.loads(page.evaluate("localStorage.getItem('sm-posts')")))==2
        print(width, "no account prompt + exact account suggestion, no publish or new post")
        ctx.close()
    browser.close()
