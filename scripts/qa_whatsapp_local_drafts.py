"""Browser regression: a local reply draft must never appear in the wrong thread."""
from pathlib import Path
from urllib.parse import urlparse
import os

from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        context = browser.new_context(viewport={"width": width, "height": 950})
        api_calls, errors = [], []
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
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(6000)
        page.goto("http://127.0.0.1/?demo=0#whatsapp")  # Without a sign-in the page opens the chats on this device.
        back = page.locator("#wa-back-to-list")
        state = page.locator("#wa-reply-state")

        def to_list():  # A phone shows the list or the chat, not both.
            if back.is_visible():
                back.click()

        def pick(chat):
            to_list()
            chat.click()

        def new_chat(field, value, message):
            to_list()
            page.locator("#wa-inbox-new-local").click()
            page.locator(field).fill(value)
            page.locator("#wa-new-text").fill(message)
            page.get_by_role("button", name="Add conversation", exact=True).click()

        sample = page.get_by_role("button", name="Sample inquiry", exact=False)
        reply = page.locator("#wa-reply-text")
        new_chat("#wa-new-name", "Second QA contact", "Incoming question")
        other = page.get_by_role("button", name="Second QA contact", exact=False)
        expect(reply).to_have_value("")
        reply.fill("Unsent text for the second contact only")
        pick(sample)
        expect(reply).to_have_value("")
        before = page.evaluate("""() => JSON.parse(localStorage.getItem('sm-wa-local-threads'))
          .find(row => row.id === 'local-demo-1').lastMessageAt""")
        reply.fill("Draft just for sample contact")
        expect(state).to_contain_text("Unsent text is saved")  # Drafts save by themselves.
        expect(page.locator("#wa-inbox-thread")).not_to_contain_text("Draft just for sample contact")
        after = page.evaluate("""() => JSON.parse(localStorage.getItem('sm-wa-local-threads'))
          .find(row => row.id === 'local-demo-1').lastMessageAt""")
        assert before == after
        pick(other)
        expect(reply).to_have_value("Unsent text for the second contact only")
        pick(sample)
        expect(reply).to_have_value("Draft just for sample contact")
        page.reload()
        pick(sample)
        expect(reply).to_have_value("Draft just for sample contact")
        expect(page.locator("#wa-bot-badge")).to_have_text("No live automation")
        assert not api_calls, api_calls
        save_error = page.locator("#wa-draft-save-error")
        saved_before = page.evaluate("localStorage.getItem('sm-wa-local-threads')")
        revised = "Keep this unsaved text\nwhile browser storage is full"

        def deny_storage(exception):
            page.evaluate("""(exception) => {
              const previousSetItem = Storage.prototype.setItem;
              window.restoreWaStorage = () => { Storage.prototype.setItem = previousSetItem; };
              Storage.prototype.setItem = function (key, value) {
                if (key === 'sm-wa-local-threads') throw new DOMException('QA denied', exception);
                return previousSetItem.call(this, key, value);
              };
            }""", exception)

        def failed_save(exception):
            scroll_width = page.evaluate("document.documentElement.scrollWidth")
            deny_storage(exception)
            reply.fill(revised)
            expect(save_error).to_be_visible(timeout=2000)
            expect(save_error).to_contain_text("Your unsent text could not be saved. Copy it")
            assert page.evaluate("document.documentElement.scrollWidth") == scroll_width
            notice = save_error.bounding_box()
            assert notice["x"] >= 0 and notice["x"] + notice["width"] <= width
            expect(reply).to_have_value(revised)
            expect(page.locator("#wa-inbox-thread")).not_to_contain_text("Keep this unsaved text")
            assert page.evaluate("localStorage.getItem('sm-wa-local-threads')") == saved_before

        failed_save("QuotaExceededError")
        page.reload()
        pick(sample)
        expect(save_error).to_be_hidden()
        expect(reply).to_have_value("Draft just for sample contact")
        failed_save("SecurityError")
        page.evaluate("window.restoreWaStorage()")
        reply.fill(revised)
        expect(save_error).to_be_hidden()
        expect(state).to_contain_text("Unsent text is saved")
        page.reload()
        pick(sample)
        expect(reply).to_have_value(revised)
        expect(page.locator("#wa-inbox-thread")).not_to_contain_text("Keep this unsaved text")
        pick(other)
        expect(reply).to_have_value("Unsent text for the second contact only")
        takeover = page.locator("#wa-takeover-btn")
        warning = page.locator("#wa-takeover-error")
        label = page.locator("#wa-bot-badge")
        pick(sample)
        expect(page.locator("#wa-hub-head")).to_contain_text("Saved on this device")
        for current, error in ((False, "QuotaExceededError"), (True, "SecurityError")):
            mode = "Takeover on" if current else "No live automation"
            saved = page.evaluate("localStorage.getItem('sm-wa-local-threads')")
            deny_storage(error)
            takeover.click()
            expect(warning).to_contain_text("Try again")
            expect(label).to_have_text(mode)
            expect(takeover).to_have_attribute("aria-pressed", str(current).lower())
            assert ("Takeover" in (sample.text_content() or "")) == current
            assert page.evaluate("localStorage.getItem('sm-wa-local-threads')") == saved
            assert page.evaluate("document.documentElement.scrollWidth") <= width
            page.evaluate("window.restoreWaStorage()")
            takeover.click()
            expect(warning).to_be_hidden()
            expect(reply).to_have_value(revised)
            page.reload()
            pick(other)
            expect(label).to_have_text("No live automation")
            pick(sample)
            expect(label).to_have_text("No live automation" if current else "Takeover on")
            expect(takeover).to_have_text("Take over" if current else "End takeover")
            expect(reply).to_have_value(revised)
        search = page.locator("#wa-inbox-search")
        number, shown = "+92 (300) 123-4567", "+92 300 1234567"

        def add_number():
            new_chat("#wa-p-number", number, "Question about a test order")

        to_list()
        search.fill("Sample")
        page.locator('[data-triage="unread"]').click()
        deny_storage("QuotaExceededError")
        add_number()
        expect(page.locator(".wa-dialog-error")).to_contain_text("The chat was not saved")
        page.keyboard.press("Escape")
        expect(search).to_have_value("Sample")
        expect(page.locator('[data-triage="unread"]')).to_have_attribute("aria-pressed", "true")
        page.evaluate("window.restoreWaStorage()")
        add_number()
        expect(search).to_have_value("")
        expect(page.locator('[data-triage="all"]')).to_have_attribute("aria-pressed", "true")
        lead = page.get_by_role("button", name=shown)
        expect(lead).to_have_attribute("aria-current", "true")
        page.reload()
        pick(sample)
        to_list()
        search.fill("923001234567")
        expect(lead).to_be_visible()
        lead.press("Enter")
        expect(page.locator("#wa-inbox-thread-title")).to_have_text(shown)
        to_list()
        search.fill("Lead 1234567")
        expect(lead).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth") <= width
        assert not api_calls, api_calls
        assert not errors, errors
        context.close()
        print(f"PASS: {width}px local draft isolation, denied storage, original after reload, retry and local takeover in both directions")
