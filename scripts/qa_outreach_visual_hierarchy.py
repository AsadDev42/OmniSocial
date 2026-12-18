"""Exercise the streamlined Outreach route with explicit, fictional senders."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
origin = "http://localhost:8929/"
seed = [{"name": "Instagram — Fixture studio", "user": "@fixture_studio"}]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (320, 390, 843, 1440):
        for theme in ("light", "dark"):
            with browser.new_context(viewport={"width": width, "height": 820}, has_touch=width < 720,
                                     service_workers="block", reduced_motion="reduce") as ctx:
                unplanned = []
                def serve(r):
                    url = urlsplit(r.request.url)
                    if url.netloc != "localhost:8929" or url.path.startswith("/api/"):
                        unplanned.append(url.path)
                        return r.abort()
                    path = root / (url.path.strip("/") or "index.html")
                    return r.fulfill(path=path) if path.is_file() else r.fulfill(status=404)
                ctx.route("**/*", serve)
                ctx.add_init_script(f"""localStorage.setItem('sm-theme-version','2');
                    localStorage.setItem('sm-theme','{theme}');
                    localStorage.setItem('sm-accounts-list', {json.dumps(json.dumps(seed))});""")
                page = ctx.new_page()
                page.set_default_timeout(5000)
                page.goto(origin + "#outreach")
                if page.locator("#entry-manual").is_visible():
                    page.locator("#entry-manual").click()
                    page.goto(origin + "#outreach")
                screen = page.locator("#s-outreach")
                expect(screen).to_be_visible()
                expect(page.locator("html")).to_have_attribute("data-theme", theme)
                assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
                brand = screen.locator("#o-brand")
                search = screen.locator("#o-search")
                brand_y = brand.bounding_box()["y"]
                assert brand_y < search.bounding_box()["y"]
                expect(screen.get_by_role("navigation",name="Related")).to_have_count(0)
                brand.fill("@fixture_brand")
                sender = screen.locator("#o-from")
                expect(sender).to_have_value("")
                sender.select_option("@fixture_studio")
                action = screen.get_by_role("button", name="Record sent message")
                expect(action).to_have_count(1)
                action.click()
                expect(page.locator("#toast")).to_contain_text("OmniSocial did not send it")
                page.reload()
                expect(screen.locator("#outreach-list")).to_contain_text("@fixture_brand")
                search.fill("not a matching brand")
                expect(screen.locator("#outreach-list .item")).to_have_count(0)
                search.fill("fixture_brand")
                expect(screen.locator("#outreach-list .item")).to_have_count(1)
                if width<761:
                    page.locator("#more-open").click()
                    page.locator('#more-list [data-more-section="inbox"]').click()
                else:
                    page.locator('#nav [data-s="inbox"]').click()
                expect(page.locator("#s-inbox")).to_be_visible()
                page.go_back()
                expect(screen).to_be_visible()
                assert not unplanned, unplanned
                print(f"{width} {theme} PASS: form starts at y={int(brand_y)}; exact sender, search, links and reload",flush=True)
    browser.close()
