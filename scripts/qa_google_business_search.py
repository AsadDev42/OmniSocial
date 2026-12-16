"""The approved platform aliases find the existing account, not an extra connection."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright
ROOT=Path(os.environ.get("OMNI_QA_ROOT",Path(__file__).resolve().parents[1]))
BASE="http://omni-gbp-alias.test/"
HANDLE="@street_corner_fixture"

def assets(r):
    url=urlsplit(r.request.url)
    f=ROOT/(url.path.strip("/") or "index.html")
    if url.netloc=="omni-gbp-alias.test" and r.request.method=="GET" and f.is_file():
        return r.fulfill(path=f)
    return r.abort()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (390,1440):
        c=b.new_context(viewport={"width":width,"height":920},service_workers="block",
                        is_mobile=width<500,has_touch=width<500)
        c.route("**/*",assets)
        p=c.new_page();p.set_default_timeout(5000);p.goto(BASE+"#accounts")
        for name in ("Google Business Profile","Instagram"):
            p.locator("#add-account-btn").click()
            p.locator("#qa-platform").select_option(name)
            p.locator("#qa-handle").fill(HANDLE)
            p.get_by_role("button",name="Save account",exact=True).click()
        directory=p.locator("#accounts-list .item")
        expect(directory).to_have_count(2)
        for alias in ("GBP","GMB","Google Business Profile"):
            p.locator("#acc-search").fill(alias)
            if os.getenv("EXPECT_BASELINE_ALIASES_MISSING") and alias!="Google Business Profile":
                expect(p.locator("#accounts-list")).to_contain_text("No matching accounts")
            else:
                expect(directory).to_have_count(1)
                expect(directory.first).to_contain_text("Google Business Profile")
        p.get_by_role("button",name="Manage connections",exact=True).click()
        connections=p.locator("#connect-list .item")
        expect(connections).to_have_count(2)
        for alias in ("GBP","GMB","Google Business Profile"):
            p.locator("#conn-search").fill(alias)
            if os.getenv("EXPECT_BASELINE_ALIASES_MISSING") and alias!="Google Business Profile":
                expect(p.locator("#connect-list")).to_contain_text("No matching accounts")
            else:
                expect(connections).to_have_count(1)
                expect(connections.first).to_contain_text("Google Business Profile")
                expect(connections.first).to_contain_text("Not connected")
        p.locator("#conn-filter").select_option("connected")
        expect(p.locator("#connect-list")).to_contain_text("No matching accounts")
        p.locator("#conn-filter").select_option("disconnected")
        expect(connections).to_have_count(1)
        p.get_by_role("button",name="Back to accounts",exact=True).click()
        p.get_by_role("button",name=f"Connection details for Google Business Profile {HANDLE}",exact=True).click()
        expect(p.locator("#s-connect .pagehead .sub")).to_have_text(f"Google Business Profile · {HANDLE}")
        expect(connections).to_have_count(1)
        expect(connections.first).to_contain_text("Not connected")
        assert p.evaluate("JSON.parse(localStorage.getItem('sm-accounts-list')).length") == 2
        if os.getenv("EXPECT_BASELINE_ALIASES_MISSING"):
            print(width,"BASELINE both account-directory searches miss GBP and GMB; exact platform name works",flush=True)
        else:
            print(width,"PASS GBP/GMB and full name find the same existing Google Business Profile account; exact detail, same-handle IG isolation and status filter unchanged",flush=True)
        c.close()
    b.close()
