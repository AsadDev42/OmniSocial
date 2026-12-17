"""Verify the local Contacts entry, directory and secondary data controls."""
from pathlib import Path
from urllib.parse import urlsplit
import os
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8947"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 843, 1440):
        for theme in ("light", "dark"):
            with browser.new_context(viewport={"width": width, "height": 700}, has_touch=width < 600,
                                     service_workers="block", accept_downloads=True) as ctx:
                outside = []
                def serve(route):
                    parts = urlsplit(route.request.url)
                    if parts.netloc != "localhost:8947" or parts.path.startswith("/api/"):
                        outside.append(route.request.url)
                        return route.abort()
                    file = ROOT / (parts.path.strip("/") or "index.html")
                    return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
                ctx.route("**/*", serve)
                ctx.add_init_script(f"localStorage.setItem('sm-theme-version','2'); localStorage.setItem('sm-theme','{theme}')")
                page = ctx.new_page()
                page.set_default_timeout(5000)
                page.goto(ORIGIN + "/#contacts")
                page.locator("#entry-manual").click()
                page.goto(ORIGIN + "/#contacts")
                expect(page.locator("html")).to_have_attribute("data-theme", theme)
                add = page.locator("#crm-add-toggle")
                name = page.locator("#crm-name")
                search = page.get_by_role("searchbox", name="Search contacts")
                expect(add).to_be_visible()
                expect(name).to_be_hidden()
                expect(search).to_be_visible()
                expect(page.locator("#crm-import-btn")).to_be_hidden()
                expect(page.locator("#crm-export-btn")).to_be_hidden()
                assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
                assert search.bounding_box()["y"] < 560
                add.click()
                expect(name).to_be_focused()
                name.fill("Fictional lead")
                name.press("Escape")
                expect(add).to_be_focused()
                expect(name).to_be_hidden()
                add.click()
                expect(name).to_have_value("Fictional lead")
                page.get_by_role("button", name="Save contact", exact=True).click()
                expect(add).to_be_focused()
                expect(name).to_be_hidden()
                expect(page.locator("#crm-list")).to_contain_text("Fictional lead")
                search.fill("fictional")
                expect(page.locator("#crm-count")).to_have_text("1 contact")
                page.locator("#crm-list [data-crm-select]").click()
                expect(page.locator("#crm-detail-title")).to_be_focused()
                page.locator("#crm-back").click()
                expect(search).to_have_value("fictional")
                page.locator("#crm-view-pipeline").click()
                expect(page.locator("#crm-kanban")).to_contain_text("Fictional lead")
                expect(page.locator("#crm-kpis")).to_be_visible()
                page.locator("#crm-data-tools summary").press("Enter")
                expect(page.locator("#crm-import-btn")).to_be_visible()
                expect(page.locator("#crm-sync-btn")).to_be_visible()
                with page.expect_download() as csv:
                    page.locator("#crm-export-btn").click()
                assert b"Fictional lead" in Path(csv.value.path()).read_bytes()
                page.reload()
                expect(page.locator("#crm-list")).to_contain_text("Fictional lead")
                page.goto(ORIGIN + "/#calendar")
                page.locator("#cmd-open").click()
                page.locator("#cmd-input").fill("Add contact")
                page.locator("#cmd-list button").filter(has_text="Add contact").click()
                expect(name).to_be_focused()
                assert not outside, outside
                print(width, theme, "PASS keyboard add, hide/reopen, save, search, pipeline, CSV, reload", flush=True)
    browser.close()
