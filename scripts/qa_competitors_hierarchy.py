"""Verify Competitors prioritizes tracking and comparison over optional sources."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "competitors.local.test"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 843, 1440):
        for theme in ("light", "dark"):
            ctx = browser.new_context(viewport={"width": width, "height": 900},
                                      has_touch=width < 760, service_workers="block", reduced_motion="reduce")
            traffic = []

            def serve(route):
                url = urlsplit(route.request.url)
                if url.netloc != HOST or url.path.startswith("/api/"):
                    traffic.append(route.request.url)
                    return route.abort()
                file = ROOT / (url.path.strip("/") or "index.html")
                return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)

            ctx.route("**/*", serve)
            ctx.add_init_script(f"localStorage.setItem('sm-theme-version','2'); localStorage.setItem('sm-theme','{theme}')")
            page = ctx.new_page()
            page.set_default_timeout(5000)
            page.goto(f"http://{HOST}/#competitors")
            if page.locator("#entry-manual").is_visible():
                page.locator("#entry-manual").click()
                page.evaluate("location.hash='competitors'")
            expect(page.locator("html")).to_have_attribute("data-theme", theme)
            section = page.locator("#s-competitors")
            name = section.locator("#comp-name")
            filter_ = section.locator("#comp-filter-plat")
            sources = section.locator(".comp-sources > summary")
            expect(name).to_be_visible()
            assert name.bounding_box()["y"] < filter_.bounding_box()["y"] < sources.bounding_box()["y"]
            expect(section.locator("#comp-bsky-form")).to_be_hidden()
            expect(section.locator("#comp-wiki")).to_be_hidden()
            name.fill("Fictional studio")
            section.locator("#comp-platform").select_option("Instagram")
            section.locator("#comp-handle").fill("@fixture_peer")
            section.get_by_role("button",name="Add competitor",exact=True).click()
            expect(section.locator("#comp-list")).to_contain_text("Fictional studio")
            filter_.select_option("Instagram")
            expect(section.locator("#comp-table-wrap")).to_contain_text("Fictional studio")
            page.reload()
            expect(section.locator("#comp-table-wrap")).to_contain_text("Fictional studio")
            sources.focus()
            sources.press("Enter")
            expect(section.locator("#comp-bsky-form")).to_be_visible()
            expect(section.locator("#comp-api-grid")).to_be_visible()
            expect(section.locator(".comp-sources")).to_contain_text("automated scraping stays off")
            expect(sources).to_be_focused()
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            assert not traffic, traffic
            print(f"{width} {theme}: tracking, comparison, reload, explicit optional sources, no external traffic",flush=True)
            ctx.close()
    browser.close()
