"""Synthetic WhatsApp inbox: local previews must commit before clearing the reply."""
import json
import os
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, template in ((320, ""), (390, "follow_up_check_in"), (1440, "")):
        context = browser.new_context(viewport={"width": width, "height": 950}, has_touch=width < 760)
        blocked = []
        errors = []

        def serve(route):
            url = urlparse(route.request.url)
            if url.hostname != "127.0.0.1" or url.path.startswith("/api/"):
                blocked.append((route.request.method, route.request.url))
                return route.abort()
            file = ROOT / (url.path.lstrip("/") or "index.html")
            return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)

        context.route("**/*", serve)
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(5000)
        loc = page.locator
        sample = page.get_by_role("button", name="Sample inquiry", exact=False)
        page.goto("http://127.0.0.1/#whatsapp")
        loc("#entry-manual").click()
        loc("#wa-inbox-local-btn").click()
        sample.click()

        reply = loc("#wa-reply-text")
        picker = loc("#wa-template-select")
        preview = loc("#wa-reply-send-btn")
        timeline = loc("#wa-inbox-thread")
        meter = loc("#wa-meter-wrap")
        failure = loc("#wa-draft-save-error")
        reply.fill("Earlier saved draft")
        loc("#wa-reply-draft-btn").click()
        expect(meter).to_have_text("0 local previews · Nothing sent")
        expect(loc("#wa-bot-badge")).to_have_text("No live automation")
        raw = "localStorage.getItem('sm-wa-local-threads')"
        before = page.evaluate(raw)
        page.evaluate("""() => {
          const original = Storage.prototype.setItem;
          window.allowPreviewSave = () => { Storage.prototype.setItem = original; };
          Storage.prototype.setItem = function (key, value) {
            if (key === 'sm-wa-local-threads') throw new DOMException('QA full', 'QuotaExceededError');
            return original.call(this, key, value);
          };
        }""")
        picker.select_option(template)
        word = "Edited preview line 1\nEdited preview line 2"
        reply.fill(word)
        preview.click()
        expect(failure).to_have_text("Preview not saved. Try Save preview again or copy your text before leaving.", timeout=1000)
        expect(loc("#toast")).to_contain_text("Preview not saved. Nothing was sent.")
        expect(reply).to_have_value(word)
        expect(picker).to_have_value(template)
        expect(timeline).not_to_contain_text("Edited preview line 1")
        expect(meter).to_have_text("0 local previews · Nothing sent")
        expect(loc("#wa-bot-badge")).to_have_text("No live automation")
        assert page.evaluate(raw) == before

        page.evaluate("window.allowPreviewSave()")
        preview.click()
        expect(failure).to_be_hidden()
        expect(reply).to_have_value("")
        expect(meter).to_have_text("1 local preview · Nothing sent")
        expect(timeline).to_contain_text("Edited preview line 1")
        after = json.loads(page.evaluate(raw))[0]
        assert "draft" not in after
        assert len(after["messages"]) == len(json.loads(before)[0]["messages"]) + 1
        record = after["messages"][-1]
        assert (record["body"], record["status"], record["templateName"]) == (
            word, "template_preview" if template else "local_preview", template
        )
        page.reload()
        loc("#wa-inbox-local-btn").click()
        sample.click()
        expect(meter).to_have_text("1 local preview · Nothing sent")
        expect(timeline).to_contain_text("Edited preview line 2")
        expect(loc("#wa-bot-badge")).to_have_text("Test takeover on")
        expect(reply).to_have_value("")
        # The setup panel can attempt a harmless readiness GET; the fixture blocks it.
        assert all(call == ("GET", "http://localhost:4000/ready") for call in blocked), blocked
        assert not errors, errors
        print(width, "PASS unchanged draft/history/state on quota; retry records one unsent",
              record["status"], "and survives reload", flush=True)
        context.close()
    browser.close()
