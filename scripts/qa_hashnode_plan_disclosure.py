"""Check Hashnode's plan boundary on the same pages an operator uses."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://hashnode-fixture.test/OmniSocial/"
HANDLE = "writing.example.test"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, theme in ((320, "light"), (1440, "dark")):
        context = browser.new_context(viewport={"width": width, "height": 850},
                                      color_scheme=theme, service_workers="block")
        denied = []
        def serve(route):
            if not route.request.url.startswith(BASE) or route.request.method != "GET":
                denied.append(route.request.url)
                return route.abort()
            path = (ROOT / urlsplit(route.request.url).path.removeprefix("/OmniSocial/")).resolve()
            if path.is_dir():
                path /= "index.html"
            return route.fulfill(path=path) if path.is_relative_to(ROOT) and path.is_file() else route.fulfill(status=404)
        context.route("**/*", serve)
        context.add_init_script("if (window===top) localStorage.setItem('sm-onboard-manual','1')")
        page = context.new_page()
        page.goto(BASE + "website/platforms.html")
        page.locator("#find-platform").fill("Hashnode")
        expect(page.locator(".platform-row:visible")).to_contain_text("Hashnode Pro")
        page.get_by_role("link", name="Open Social accounts").click()
        expect(page).to_have_url(BASE + "index.html#accounts")
        page.locator("#add-account-btn").click()
        page.locator("#qa-platform").select_option("Hashnode")
        page.locator("#qa-handle").fill(HANDLE)
        page.get_by_role("button", name="Save account", exact=True).click()
        row = page.locator("#accounts-list .item").filter(has_text=HANDLE)
        expect(row).to_contain_text("Not connected")
        row.get_by_role("button", name="Connection details", exact=False).click()
        record = page.locator("#connect-list .item").filter(has_text=HANDLE)
        expect(record).to_contain_text("Hashnode Pro")
        expect(record).to_contain_text("Publish manually")
        expect(record).not_to_contain_text("$0")
        page.goto(BASE + "website/tools/character-counter.html")
        page.locator("#cc-search").fill("Hashnode")
        expect(page.locator("#cc-platform-grid")).to_contain_text("Hashnode Pro")
        assert not denied, denied
        print(f"{width}px {theme}: public directory → local account → exact setup and counter agree; no provider requests", flush=True)
        context.close()
    browser.close()
