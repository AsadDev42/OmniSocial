"""Verify WhatsApp conversation-first layout without real provider traffic."""
from pathlib import Path
from urllib.parse import urlsplit
import os

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8987/"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 843, 1440):
        for scheme in ("light", "dark"):
            with browser.new_context(viewport={"width": width, "height": 760},
                                     color_scheme=scheme, has_touch=width < 500,
                                     service_workers="block") as ctx:
                reads, unexpected = [], []

                def serve(route):
                    req = route.request
                    url = urlsplit(req.url)
                    if req.method == "GET" and url.netloc == "localhost:4000" and url.path == "/ready":
                        reads.append(req.url)
                        return route.fulfill(json={"service":"whatsapp-automation-tool-api", "status":"ready",
                                                  "mode":"stub", "checks":{"database":"memory"}},
                                             headers={"Access-Control-Allow-Origin":"*"})
                    if req.method != "GET" or url.netloc != "localhost:8987" or url.path.startswith("/api/"):
                        unexpected.append((req.method, req.url))
                        return route.abort()
                    path = ROOT / (url.path.strip("/") or "index.html")
                    return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

                ctx.route("**/*", serve)
                ctx.add_init_script(f"localStorage.setItem('sm-theme-version','2'); localStorage.setItem('sm-theme','{scheme}')")
                page = ctx.new_page()
                page.set_default_timeout(6000)
                page.goto(BASE + "#whatsapp")
                if page.locator("#entry-manual").is_visible():
                    page.locator("#entry-manual").click()
                    page.goto(BASE + "#whatsapp")
                screen = page.locator("#s-whatsapp")
                expect(screen).to_be_visible()
                expect(page.locator("html")).to_have_attribute("data-theme", scheme)
                summary = screen.locator("#wa-companion > summary")
                practice = screen.get_by_role("button", name="Try local practice", exact=True)
                expect(screen.locator("#wa-url")).to_be_hidden()
                expect(screen.locator("#wa-inbox-status")).to_contain_text("cannot send messages")
                assert practice.bounding_box()["y"] < summary.bounding_box()["y"]
                assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
                assert not reads and not unexpected, (reads, unexpected)
                practice.focus()
                practice.press("Enter")
                expect(screen.locator("#wa-inbox-title")).to_have_text("Local WhatsApp inbox")
                expect(screen.locator("#wa-inbox-status")).to_contain_text("Nothing is sent to WhatsApp")
                expect(screen.locator("#wa-inbox-list")).to_contain_text("Sample inquiry")
                expect(screen.locator("#wa-rule-preview")).to_be_visible()
                screen.get_by_role("button", name="Exit local practice", exact=True).click()
                expect(screen.locator("#wa-inbox-title")).to_have_text("Shared WhatsApp Inbox")
                expect(screen.locator("#wa-inbox-grid")).to_be_hidden()
                summary.focus()
                summary.press("Enter")
                expect(screen.locator("#wa-url")).to_be_visible()
                assert not reads and not unexpected, (reads, unexpected)
                screen.get_by_role("button", name="Check again", exact=True).click()
                expect(screen.locator("#wa-status")).to_contain_text("ready in test mode")
                expect(screen.locator("#wa-inbox-status")).to_contain_text("Sign in")
                assert reads == ["http://localhost:4000/ready"] and not unexpected
                summary.press("Enter")
                expect(screen.locator("#wa-url")).to_be_hidden()
                screen.get_by_role("button", name="Go to Manual inbox", exact=True).click()
                expect(page.locator("#s-inbox")).to_be_visible()
                page.go_back()
                expect(screen).to_be_visible()
                print(f"{width} {scheme}: signed-out, local practice, setup disclosure, fixture readiness and Back passed", flush=True)
    browser.close()
