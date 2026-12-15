"""Check local setup account validation; no external connection is made."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != "localhost:8893":
        return route.abort()
    path = ROOT / (url.path.strip("/") or "index.html")
    return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        ctx = browser.new_context(viewport={"width":width,"height":900}, service_workers="block")
        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.goto("http://localhost:8893/#campaigns")
        entry = page.locator("#entry-manual")
        if entry.is_visible():
            entry.click()
        page.locator("#camp-tab-mcp").click()
        identity = page.locator("#mcp-userid-input")
        cards = page.locator("#mcp-hub-cards [data-mcp-copy]")
        expect(identity).to_have_attribute("aria-invalid", "true")
        expect(cards).to_have_count(0)
        identity.fill("23")
        expect(identity).to_have_attribute("aria-invalid", "false")
        expect(page.locator('[data-mcp-client="claude"] pre')).to_contain_text('"OMNI_USER_ID": "23"')
        identity.fill("1000000001")
        expect(cards).to_have_count(0)
        expect(page.locator("#mcp-userid-status")).to_contain_text("Enter your local account ID")
        print(f"{width}px: invalid IDs have no copy controls; valid ID is preserved")
        ctx.close()
