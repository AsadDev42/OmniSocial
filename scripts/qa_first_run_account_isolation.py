"""A fresh browser never inherits known starter identities. Existing account saves survive."""
from pathlib import Path
from urllib.parse import urlsplit
import os
from playwright.sync_api import expect, sync_playwright

root=Path(__file__).resolve().parents[1]
base="http://localhost:8846/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (390,1440):
        ctx=browser.new_context(viewport={"width":width,"height":930},service_workers="block")
        def serve(r):
            u=urlsplit(r.request.url)
            p=root/(u.path.strip("/") or "index.html")
            return r.fulfill(path=p) if u.netloc=="localhost:8846" and p.is_file() else r.abort()
        ctx.route("**/*",serve)
        p=ctx.new_page()
        p.goto(base+"#accounts")
        expect(p.locator("#accounts-list")).to_contain_text("No accounts yet")
        assert p.locator("#accounts-list").get_by_text("@pixel_2tech",exact=False).count()==0
        p.goto(base+"#composer")
        p.get_by_role("button",name="Plan on this device").click()
        expect(p.locator("#p-account")).to_have_value("")
        expect(p.locator("#s-composer")).to_be_visible()
        expect(p.locator("#s-composer")).not_to_contain_text("@pixel_2tech")
        p.goto(base+"#accounts")
        p.locator("#add-account-btn").click()
        p.locator("#qa-platform").select_option("Instagram")
        p.locator("#qa-handle").fill("@fictional-test-operator")
        p.get_by_role("button", name="Save account").click()
        expect(p.locator("#accounts-list")).to_contain_text("@fictional-test-operator")
        p.reload()
        expect(p.locator("#accounts-list")).to_contain_text("@fictional-test-operator")
        p.goto(base+"#composer")
        expect(p.locator("#p-account")).to_have_value("@fictional-test-operator")
        ctx.close()
        old=browser.new_context(viewport={"width":width,"height":930},service_workers="block")
        old.route("**/*",serve)
        old.add_init_script("""if(!localStorage.getItem('sm-notes'))localStorage.setItem('sm-notes',JSON.stringify({'0':'Synthetic legacy note'}));""")
        p=old.new_page();p.goto(base+"#accounts")
        expect(p.locator("#accounts-list input").first).to_have_value("Synthetic legacy note")
        old.close()
        print(f"{width}px: empty first-run accounts, blank audio-free preview identity, user-added handle reload, legacy note retained",flush=True)
