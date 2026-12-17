"""Connections directory starts with access, preserves exact scope, and keeps capability hints readable."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8998/"
HANDLE = "@fixture_pair"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 843, 1440):
        for theme in ("light", "dark"):
            with browser.new_context(viewport={"width": width, "height": 900}, has_touch=width < 600,
                                     service_workers="block", reduced_motion="reduce") as ctx:
                external = []
                def serve(route):
                    url = urlsplit(route.request.url)
                    if url.netloc != "localhost:8998" or url.path.startswith("/api/"):
                        external.append(route.request.url)
                        return route.abort()
                    file = ROOT / (url.path.lstrip("/") or "index.html")
                    return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
                ctx.route("**/*", serve)
                accounts = [{"name": name, "user": HANDLE} for name in ("Instagram", "TikTok", "Reddit")]
                ctx.add_init_script(f"""localStorage.setItem('sm-theme-version','2');
                    localStorage.setItem('sm-theme','{theme}');
                    localStorage.setItem('sm-accounts-list',{json.dumps(json.dumps(accounts))});""")
                p = ctx.new_page()
                p.set_default_timeout(5000)
                p.goto(BASE + "#connect")
                if p.locator("#entry-manual").is_visible():
                    p.locator("#entry-manual").click()
                    p.goto(BASE + "#connect")
                screen = p.locator("#s-connect")
                expect(screen).to_be_visible()
                expect(p.locator("html")).to_have_attribute("data-theme", theme)
                summary = screen.locator("#connect-summary")
                prefs = screen.locator("#channel-profile summary")
                search = screen.locator("#conn-search")
                expect(summary).to_contain_text("a local mark does not confirm a connection")
                assert summary.bounding_box()["y"] < prefs.bounding_box()["y"] < search.bounding_box()["y"]
                expect(screen.locator("#channel-form")).to_be_hidden()
                prefs.focus()
                prefs.press("Enter")
                expect(screen.locator("#channel-form")).to_be_visible()
                prefs.press("Enter")
                expect(screen.locator("#channel-form")).to_be_hidden()
                rows = screen.locator("#connect-list .item")
                expect(rows).to_have_count(3)
                assert len(screen.locator("#connect-list").evaluate(
                    "(e) => getComputedStyle(e).gridTemplateColumns.trim().split(/ +/)")) == 1
                search.fill("Reddit")
                expect(rows).to_have_count(1)
                expect(rows.first.locator(".desc")).to_be_visible()
                expect(rows.first.locator(".title")).to_contain_text("Manual only")
                expect(rows.first.get_by_role("button", name="Mark locally")).to_have_count(0)
                assert p.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
                p.goto(BASE + "#accounts")
                p.get_by_role("button", name=f"Connection details for TikTok {HANDLE}", exact=True).click()
                expect(screen.locator("#connections-title")).to_have_text("Connection details")
                expect(screen.locator(".pagehead .sub")).to_have_text("TikTok · " + HANDLE)
                expect(screen.locator("#conn-toolbar")).to_be_hidden()
                expect(screen.locator("#channel-profile")).to_be_hidden()
                expect(rows).to_have_count(1)
                expect(rows.first.locator(".desc")).to_be_visible()
                assert not external, external
                print(width, theme, "PASS access first, keyboard preferences, one list, explicit manual route, exact detail", flush=True)
    browser.close()
