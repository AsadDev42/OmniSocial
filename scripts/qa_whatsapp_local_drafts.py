"""Browser regression: a local reply draft must never appear in the wrong thread."""
from pathlib import Path
from urllib.parse import urlparse
import os

from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        context = browser.new_context(viewport={"width": width, "height": 950})
        api_calls = []
        def static_files(route):
            url = urlparse(route.request.url)
            if url.hostname != "127.0.0.1":
                return route.abort()
            if url.path.startswith("/api/"):
                api_calls.append(url.path)
                return route.abort()
            path = root / (url.path.lstrip("/") or "index.html")
            return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)
        context.route("**/*", static_files)
        page = context.new_page()
        page.set_default_timeout(6000)
        page.goto("http://127.0.0.1/#whatsapp")
        page.locator("#entry-manual").click()
        page.locator("#wa-inbox-local-btn").click()
        sample = page.get_by_role("button", name="Sample inquiry", exact=False)
        reply = page.locator("#wa-reply-text")
        page.locator("#wa-inbox-new-local").click()
        for value in ("Second QA contact", "Incoming question"):
            page.locator("#ask-input").fill(value)
            page.locator("#ask-ok").click()
        other = page.get_by_role("button", name="Second QA contact", exact=False)
        expect(reply).to_have_value("")
        reply.fill("Unsent and unsaved for second contact only")
        sample.click()
        expect(reply).to_have_value("")
        before = page.evaluate("""() => JSON.parse(localStorage.getItem('sm-wa-local-threads'))
          .find(row => row.id === 'local-demo-1').lastMessageAt""")
        reply.fill("Draft just for sample contact")
        page.locator("#wa-reply-draft-btn").click()
        expect(page.locator("#wa-inbox-thread")).not_to_contain_text("Draft just for sample contact")
        after = page.evaluate("""() => JSON.parse(localStorage.getItem('sm-wa-local-threads'))
          .find(row => row.id === 'local-demo-1').lastMessageAt""")
        assert before == after
        other.click()
        expect(reply).to_have_value("")
        sample.click()
        expect(reply).to_have_value("Draft just for sample contact")
        page.reload()
        page.locator("#wa-inbox-local-btn").click()
        sample.click()
        expect(reply).to_have_value("Draft just for sample contact")
        expect(page.locator("#wa-bot-badge")).to_have_text("Automation active")
        assert not api_calls, api_calls
        context.close()
        print(f"PASS: local draft isolation and reload at {width}px")
