"""Exercise saved reply controls without horizontal scroll or clipped labels."""
import os
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 768, 1440):
        context = browser.new_context(viewport={"width": width, "height": 900}, has_touch=width < 760)

        def serve(route):
            request_url = urlparse(route.request.url)
            if request_url.netloc != "127.0.0.1" or request_url.path.startswith("/api/"):
                return route.abort()
            file = ROOT / (request_url.path.strip("/") or "index.html")
            return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)

        context.route("**/*", serve)
        page = context.new_page()
        page.set_default_timeout(5000)
        page.goto("http://127.0.0.1/#whatsapp")
        loc = page.locator
        loc("#entry-manual").click()
        loc("#wa-inbox-local-btn").click()
        loc("#wa-sr-toggle-btn").click()
        title = "Narrow" * 12
        template = "check_" * 13
        answer = "Saved reply text " + "longbody" * 12
        loc("#wa-sr-title").fill(title)
        loc("#wa-sr-tpl").fill(template)
        loc("#wa-sr-body").fill(answer)
        loc("#wa-sr-save-btn").click()
        items = loc("#wa-sr-list .item")
        expect(items).to_have_count(4)
        custom = items.filter(has_text=title)
        expect(custom.locator(".mod-badge")).to_have_text("Template: " + template)
        assert page.evaluate("document.scrollingElement.scrollWidth") <= width
        for item in items.all():
            for button in item.get_by_role("button").all():
                rect = button.bounding_box()
                assert rect and rect["x"] >= 0 and rect["x"] + rect["width"] <= width
                if width < 760:
                    assert rect["height"] >= 44
        for selector in (".title span:first-child", ".mod-badge", ".desc"):
            assert custom.locator(selector).evaluate("(e) => e.scrollWidth <= e.clientWidth + 1")

        custom.get_by_role("button", name="Insert saved reply " + title).click()
        expect(loc("#wa-reply-text")).to_have_value(answer)
        expect(loc("#wa-reply-text")).to_be_focused()
        custom.get_by_role("button", name="Delete saved reply " + title).click()
        expect(items).to_have_count(3)
        page.reload()
        loc("#wa-inbox-local-btn").click()
        expect(items).to_have_count(3)
        assert page.evaluate("document.scrollingElement.scrollWidth") <= width
        print(width, "PASS long title, template, body, Insert and Delete; no horizontal overflow", flush=True)
        context.close()
    browser.close()
