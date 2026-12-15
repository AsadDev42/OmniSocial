"""Verify local Sites and Funnels version numbering, persistence and restore."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8893/"
def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != "localhost:8893":
        return route.abort()
    path = ROOT / (url.path.strip("/") or "index.html")
    return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 920}, service_workers="block")
        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.goto(BASE + "#sites")
        page.locator("#entry-local button").click()
        pages = page.locator("#site-page-select")
        selected = pages.locator("option").nth(1).get_attribute("value")
        pages.select_option(selected)
        title = page.locator("#se-page-title")
        save = page.locator("#site-publish-btn")
        versions = page.locator("#site-versions-card .item")
        for number in range(1, 23):
            title.fill(f"Fixture page {number}")
            save.click()
        expect(versions).to_have_count(20)
        expect(versions.nth(0).locator("b")).to_have_text("v22")
        expect(versions.nth(1).locator("b")).to_have_text("v21")
        page.reload()
        expect(versions.nth(0).locator("b")).to_have_text("v22")
        pages.select_option(selected)
        versions.nth(1).get_by_role("button", name="Restore").click()
        expect(pages).to_have_value(selected)
        expect(title).to_have_value("Fixture page 21")
        page.reload()
        pages.select_option(selected)
        expect(title).to_have_value("Fixture page 21")
        page.evaluate("""() => {
            const write = Storage.prototype.setItem;
            Storage.prototype.setItem = function(key, value) {
                if (key === 'sm-sites') throw new DOMException('Fixture quota', 'QuotaExceededError');
                return write.call(this, key, value);
            };
        }""")
        save.click()
        expect(page.get_by_text("Version not saved. Browser storage is unavailable or full.", exact=True)).to_be_visible()
        expect(versions.nth(0).locator("b")).to_have_text("v22")
        versions.nth(0).get_by_role("button", name="Restore").click()
        expect(page.get_by_text("Version not restored. Browser storage is unavailable or full.", exact=True)).to_be_visible()
        expect(title).to_have_value("Fixture page 21")
        print(f"{width}px: unique version labels, 20-version retention, exact restore after reload")
        ctx.close()
