"""Run both AI DM surfaces against synthetic CRM data in a real browser."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8839"
FIXTURE = json.dumps([{
    "id": "crm-existing", "name": "Existing QA contact",
    "handle": "@existing.qa", "email": "existing@example.invalid",
    "stage": "customer", "owner": "Original owner", "note": "Keep this note",
    "optedOut": False, "source": "Manual",
}])

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 930}, service_workers="block")
        held, external = [], []

        def route(request):
            url = urlsplit(request.request.url)
            if url.netloc == "localhost:8839":
                path = ROOT / (url.path.strip("/") or "index.html")
                return request.fulfill(path=path) if path.is_file() else request.fulfill(status=404)
            if url.netloc == "127.0.0.1:11434" and url.path == "/v1/chat/completions":
                held.append(request)
                return
            external.append(url.netloc)
            return request.abort()

        ctx.route("**/*", route)
        page = ctx.new_page()
        page.set_default_timeout(7000)
        page.add_init_script(f"""
        if (localStorage.getItem('sm-contacts') === null) {{
          localStorage.setItem('sm-contacts', {json.dumps(FIXTURE)});
        }}
        """)
        page.goto(ORIGIN + "/#campaigns")
        if page.locator("#entry-manual").is_visible():
            page.locator("#entry-manual").click()
            page.goto(ORIGIN + "/#campaigns")
        page.locator("#camp-tab-aidm").click()
        initial = page.evaluate("localStorage.getItem('sm-contacts')")
        thread = page.get_by_role("region", name="Multi-turn test transcript")
        state = page.locator("#flow-sim-status-badge")
        handle = page.get_by_label("Test contact handle")
        handle.fill("@existing.qa")

        page.locator("#flow-sim-t2").click()
        expect(thread).not_to_contain_text("Test lead")
        page.locator("#flow-sim-t1").click()
        expect(state).to_contain_text("Waiting for contact info")
        page.locator("#flow-sim-t2").click()
        expect(state).to_have_text("Lead capture preview")
        expect(thread).to_contain_text("ig-pricing-comment-dm")
        expect(thread).to_contain_text("Contacts were not changed")
        page.locator("#flow-sim-t3-stop").click()
        expect(thread).to_contain_text("Test opt-out")
        page.locator("#flow-sim-t1").click()
        expect(thread).to_contain_text("This test thread opted out")
        assert not held

        handle.fill("@new-test.qa")
        page.locator("#flow-sim-t3-esc").click()
        expect(state).to_have_text("Handoff preview")
        expect(thread).to_contain_text("Handoff preview: Sales team")
        expect(thread).not_to_contain_text("Test opt-out")
        page.locator("#flow-sim-reset").click()
        page.locator("#flow-capture-enabled").uncheck()
        page.locator("#flow-sim-t1").click()
        expect(state).to_have_text("Draft active")
        page.locator("#flow-sim-t2").click()
        expect(thread).not_to_contain_text("Test lead")

        result = page.get_by_role("region", name="AI DM sandbox result")
        page.locator("#ai-try-stop").click()
        expect(result).to_contain_text("no contact changed")
        expect(result.get_by_role("button", name="Record opt-out in Contacts")).to_have_count(0)
        page.locator("#ai-try-price").click()
        expect(result.get_by_role("button", name="Copy draft")).to_be_visible()
        expect(result.get_by_role("button", name="Save to Contacts")).to_have_count(0)

        page.locator("#ai-llm-provider").select_option("ollama")
        page.locator("#ai-ollama-url").fill("http://127.0.0.1:11434/v1")
        page.locator("#ai-try-price").click()
        expect(result).to_contain_text("Local rules")
        page.locator("#ai-try-stop").click()
        expect(result).to_contain_text("Model skipped")
        assert len(held) == 1
        with page.expect_response("http://127.0.0.1:11434/v1/chat/completions"):
            held.pop().fulfill(json={"choices":[{"message":{"content":"Late draft must not appear"}}]})
        expect(result).to_contain_text("Model skipped")
        expect(result).not_to_contain_text("Late draft")

        page.locator("#flow-sim-reset").click()
        page.locator("#flow-sim-t1").click()
        expect(thread).to_contain_text("Asking local Ollama")
        page.locator("#flow-sim-t3-stop").click()
        expect(thread).to_contain_text("superseded the model request")
        assert len(held) == 1
        with page.expect_response("http://127.0.0.1:11434/v1/chat/completions"):
            held.pop().fulfill(json={"choices":[{"message":{"content":"Late flow must not appear"}}]})
        expect(thread).to_contain_text("Test opt-out")
        expect(thread).not_to_contain_text("Late flow")

        provider_status = page.locator("#ai-llm-status")
        page.locator("#ai-test-msg").fill("Pricing please")
        page.locator("#ai-llm-test").click()
        expect(provider_status).to_contain_text("Testing")
        page.locator("#ai-test-msg").fill("STOP")
        page.locator("#ai-llm-test").click()
        expect(provider_status).to_contain_text("Model skipped")
        assert len(held) == 1
        with page.expect_response("http://127.0.0.1:11434/v1/chat/completions"):
            held.pop().fulfill(json={"choices":[{"message":{"content":"Late provider test must not appear"}}]})
        expect(provider_status).to_contain_text("Model skipped")
        expect(provider_status).not_to_contain_text("Late provider test")

        assert page.evaluate("localStorage.getItem('sm-contacts')") == initial
        page.reload()
        assert page.evaluate("localStorage.getItem('sm-contacts')") == initial
        assert not external, external
        print(f"{width}px: lead, STOP, handoff and stale model outcomes stayed in the test; Contacts unchanged after reload", flush=True)
        ctx.close()
    browser.close()
