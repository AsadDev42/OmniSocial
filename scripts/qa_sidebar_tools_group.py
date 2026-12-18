"""Verify the optional sidebar group does not change canonical destinations."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

BASE="http://sidebar-tools.test/"
ROOT=Path(__file__).resolve().parents[1]

def serve(route):
    u=urlsplit(route.request.url)
    path=(ROOT / (u.path.strip("/") or "index.html")).resolve()
    return route.fulfill(path=path) if u.netloc=="sidebar-tools.test" and path.is_relative_to(ROOT) and path.is_file() else route.abort()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (768,1024,1440):
        ctx=browser.new_context(viewport={"width":width,"height":850},service_workers="block")
        ctx.route("**/*",serve)
        ctx.add_init_script("localStorage.setItem('sm-onboard-manual','1')")
        p=ctx.new_page()
        p.goto(BASE+"#dashboard")
        group=p.locator("#nav-extra-tools")
        label=group.locator("summary")
        campaigns=group.locator('[data-s="campaigns"]')
        sites=group.locator('[data-s="sites"]')
        expect(campaigns).to_be_hidden()
        expect(sites).to_be_hidden()
        expect(p.locator('#nav [data-s="inbox"]')).to_be_visible()
        expect(p.locator('#nav [data-s="comments"]')).to_be_visible()
        label.press("Enter")
        expect(campaigns).to_be_visible()
        expect(sites).to_be_visible()
        campaigns.press("Enter")
        expect(p.locator("#s-campaigns")).to_be_visible()
        expect(campaigns).to_have_attribute("aria-current","page")
        sites.click()
        expect(p).to_have_url(BASE+"#sites")
        expect(sites).to_have_attribute("aria-current","page")
        p.go_back()
        expect(p).to_have_url(BASE+"#campaigns")
        expect(campaigns).to_have_attribute("aria-current","page")
        p.goto(BASE+"#sites")
        p.reload()
        expect(group).to_have_attribute("open","")
        expect(sites).to_have_attribute("aria-current","page")
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        print(width,"More tools keyboard, separate routes, Back and direct-link reload passed",flush=True)
        ctx.close()
    browser.close()
