"""The real website draft stays pending through a first-run Accounts detour."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://handoff-detour.test/OmniSocial/"
APP = BASE + "index.html"
TEXT = "Fictional clip caption from the website"
MEDIA = "https://example.invalid/clip.jpg"
COMMENT = "Keep this first comment"
KEY = "sm-composer-draft-v2"
PENDING = "sm-try-caption"


def run(browser,width,reload_on_detour):
    ctx = browser.new_context(viewport={"width": width, "height": 890}, has_touch=width<761,
                              is_mobile=width<761, service_workers="block", reduced_motion="reduce")
    blocked = []
    try:
        def use(r):
            u = urlsplit(r.request.url)
            if u.netloc != urlsplit(BASE).netloc or r.request.method != "GET" or not u.path.startswith("/OmniSocial/"):
                blocked.append((r.request.method,u.path))
                return r.abort()
            p = (ROOT / u.path.removeprefix("/OmniSocial/")).resolve()
            if p.is_dir():
                p = p / "index.html"
            return r.fulfill(path=p) if p.is_relative_to(ROOT) and p.is_file() else r.fulfill(status=404)
        ctx.route("**/*",use)
        page=ctx.new_page()
        page.set_default_timeout(8000)
        l=page.locator
        storage=lambda key:page.evaluate("(k)=>localStorage.getItem(k)",key)
        pending=lambda:page.evaluate("(k)=>sessionStorage.getItem(k)",PENDING)
        page.goto(BASE+"website/",wait_until="domcontentloaded")
        l("#try-platform").select_option("Threads")
        l("#try-text").fill(TEXT)
        l("#try-comment").fill(COMMENT)
        l("#try-media").fill(MEDIA)
        l('#try-form button[type=submit]').click()
        expect(page).to_have_url(APP+"#composer")
        expect(l("#entry-local-note")).to_contain_text("Continue with your Threads draft")
        assert storage(KEY) is None
        if width<761:
            l("#more-open").tap()
            l('#more-sheet [data-more-section="accounts"]').tap()
        else:
            l('#nav [data-s="accounts"]').press("Enter")
        expect(page).to_have_url(APP+"#accounts")
        expect(l("#s-accounts")).to_be_visible()
        if reload_on_detour:
            page.reload(wait_until="domcontentloaded")
        expect(l("#s-accounts")).to_be_visible()
        assert storage(KEY) is None
        assert pending() and json.loads(pending())["text"] == TEXT
        l(("#bottomnav" if width<761 else "#nav")+' [data-s="composer"]').click()
        expect(l("#s-entry")).to_be_visible()
        expect(l("#entry-local-note")).to_contain_text("Continue with your Threads draft")
        assert storage(KEY) is None
        l("#entry-manual").click()
        expect(l("#s-composer")).to_be_visible()
        expect(l("#p-platform")).to_have_value("Threads")
        expect(l("#p-text")).to_have_value(TEXT)
        expect(l("#p-media")).to_have_value(MEDIA)
        expect(l("#p-comment")).to_have_value(COMMENT)
        assert storage(KEY) and pending() is None
        assert not blocked
        print(width,"reload" if reload_on_detour else "same document",
              "PASS exact website draft after detour; explicit local choice; no requests outside fixture",flush=True)
    finally:
        ctx.close()


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390,1440):
        for reloaded in (False,True):
            run(browser,width,reloaded)
    browser.close()
