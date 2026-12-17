"""Four-width, two-theme check for project creation, editor and sandbox preview."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8978/"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 843, 1440):
        for theme in ("light", "dark"):
            ctx = browser.new_context(viewport={"width":width,"height":800}, has_touch=width<741,
                                      service_workers="block", reduced_motion="reduce")
            outside = []
            def serve(r):
                u = urlsplit(r.request.url)
                if u.netloc != "localhost:8978" or r.request.method != "GET":
                    outside.append(r.request.url)
                    return r.abort()
                f = ROOT / (u.path.strip("/") or "index.html")
                return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
            ctx.route("**/*", serve)
            ctx.add_init_script(f"localStorage.setItem('sm-theme-version','2');localStorage.setItem('sm-theme','{theme}');")
            page = ctx.new_page()
            page.set_default_timeout(5500)
            page.goto(BASE + "#sites")
            if page.locator("#entry-manual").is_visible():
                page.locator("#entry-manual").click()
                page.goto(BASE + "#sites")
            l = page.locator
            expect(l("html")).to_have_attribute("data-theme",theme)
            summary = l("#site-new-project summary")
            expect(summary).to_be_visible()
            expect(l("#site-new-website")).to_be_hidden()
            expect(l("#site-project-select")).to_be_visible()
            assert summary.bounding_box()["y"] < l("#site-project-select").bounding_box()["y"]
            assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
            summary.focus()
            summary.press("Enter")
            expect(l("#site-new-website")).to_be_visible()
            l("#site-new-website").press("Escape")
            expect(summary).to_be_focused()
            expect(l("#site-new-funnel")).to_be_hidden()
            for button, project_name, page_name in (
                ("#site-new-website","Fixture website","Home"),
                ("#site-new-funnel","Fixture funnel","Step 1: Opt-in"),
                ("#site-gen-bio-btn","Fixture bio","Bio Page")
            ):
                summary.click()
                l(button).click()
                expect(l("#se-proj-name")).to_be_focused()
                expect(l("#se-page-title")).to_have_value(page_name)
                assert l("#site-new-project").get_attribute("open") is None
                l("#se-proj-name").fill(project_name)
            frame = l("#site-preview-frame")
            expect(frame).to_have_attribute("sandbox","")
            expect(l(".site-preview-scope")).to_contain_text("Nothing is publicly hosted")
            l("[data-site-vp=mobile]").click()
            expect(l("[data-site-vp=mobile]")).to_have_attribute("aria-pressed","true")
            expect(frame).to_have_class("site-preview-frame vp-mobile")
            if width < 741:
                page.get_by_role("link",name="Back to editor",exact=True).click()
                expect(l("#site-editor-pane")).to_be_focused()
                expect(page).to_have_url(BASE+"#sites")
            page.reload()
            for name in ("Fixture website","Fixture funnel","Fixture bio"):
                expect(l("#site-project-select")).to_contain_text(name)
            summary.click()
            expect(l("#site-gen-bio-btn")).to_have_text("Update Link in Bio")
            assert not outside,outside
            print(width,theme,"project chooser, three kinds, save/reload, preview and focus passed",flush=True)
            ctx.close()
    browser.close()
