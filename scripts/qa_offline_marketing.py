"""Verify initial service worker fill, not a warmed-up browser HTTP cache."""
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

BASE = "http://127.0.0.1:8841/OmniSocial/"
ROUTES = ("", "features.html", "publishing.html", "platforms.html", "pricing.html",
          "compare.html", "automation.html", "roadmap.html", "faq.html", "changelog.html")
PROOF = ("editorial.css", "screens/calendar.webp", "screens/calendar-mobile.webp",
         "screens/composer.webp", "screens/queue.webp", "screens/outreach.webp",
         "screens/reports.webp", "screens/workspace.webp")

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 950})
        page = ctx.new_page()
        page.goto(BASE + "#compose")
        page.wait_for_function("() => navigator.serviceWorker.controller !== null", timeout=15000)
        assert page.evaluate("""async paths => {
          const cacheName = (await caches.keys()).find(name => name.startsWith('omnisocial-'));
          if (!cacheName) return false;
          const cache = await caches.open(cacheName);
          return (await Promise.all(paths.map(p => cache.match(p)))).every(r => r?.ok);
        }""", [BASE + "website/" + item for item in PROOF])
        ctx.set_offline(True)
        for route in ROUTES:
            page.goto(BASE + "website/" + route, wait_until="domcontentloaded")
            expect(page.get_by_role("heading", level=1)).to_be_visible()
            page.wait_for_function("""() => Array.from(document.styleSheets).some(s => s.href?.endsWith('/editorial.css') && s.cssRules.length > 0)""")
            shot = page.locator("main figure.proof-shot img").first
            shot.scroll_into_view_if_needed()
            assert shot.evaluate("image => image.decode().then(() => image.naturalWidth)") > 300, route
            if not route:
                if width == 390:
                    assert shot.evaluate("image => image.currentSrc").endswith("/calendar-mobile.webp")
                # The first Home visit is already offline: this exercises the
                # same-origin parser in the service worker's install cache.
                page.locator("#try-platform").select_option("X (Twitter)")
                page.locator("#try-text").fill("界" * 141)
                expect(page.locator("#try-count")).to_contain_text("282 / 280 weighted characters")
                expect(page.locator("#try-card .pv-cut")).to_have_text("界")
        page.goto(BASE + "#compose", wait_until="domcontentloaded")
        expect(page.locator("#entry-manual")).to_be_visible()
        page.locator("#entry-manual").click()
        page.get_by_role("button", name="New post", exact=True).click()
        expect(page.locator("#p-text")).to_be_visible()
        assert page.evaluate("""async url => {
          try { await fetch(url); return false; } catch { return true; }
        }""", BASE + "api/health"), "Offline API requests must not receive cached HTML"
        print(f"{width}px: 10 website routes retain real visuals while offline; weighted X count and local Compose work, API remains network-only", flush=True)
        ctx.close()
    class PartialRelease(SimpleHTTPRequestHandler):
        def translate_path(self, path):
            return str(Path(__file__).resolve().parents[1] / path.split("?", 1)[0].lstrip("/"))

        def do_GET(self):
            if self.path.startswith("/website/screens/calendar-mobile.webp"):
                return self.send_error(404)
            return super().do_GET()

        def log_message(self, *args):
            pass

    fixture = ThreadingHTTPServer(("127.0.0.1", 0), PartialRelease)
    thread = Thread(target=fixture.serve_forever, daemon=True)
    thread.start()
    try:
        ctx = browser.new_context(viewport={"width": 390, "height": 950})
        page = ctx.new_page()
        root = f"http://127.0.0.1:{fixture.server_port}/"
        page.goto(root)
        page.wait_for_function("() => navigator.serviceWorker.controller !== null", timeout=15000)
        assert not page.evaluate("async path => !!(await caches.match(path))", root + "website/screens/calendar-mobile.webp")
        ctx.set_offline(True)
        page.reload(wait_until="domcontentloaded")
        expect(page.locator("#entry-manual")).to_be_visible()
        page.locator("#entry-manual").click()
        page.get_by_role("button", name="New post", exact=True).click()
        expect(page.locator("#p-text")).to_be_visible()
        print("Missing public screenshot did not block installing or reopening Compose offline.", flush=True)
        ctx.close()
    finally:
        fixture.shutdown()
        fixture.server_close()
    browser.close()
