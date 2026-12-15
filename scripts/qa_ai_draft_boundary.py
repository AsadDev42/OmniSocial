"""Use only synthetic inputs; intercept the optional loopback model."""
from pathlib import Path
from urllib.parse import urlsplit
import os
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
origin = "http://localhost:8839"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        context = browser.new_context(viewport={"width": width, "height": 930}, service_workers="block")
        requests = []

        def route(r):
            u = urlsplit(r.request.url)
            if u.hostname == "localhost" and u.port == 8839:
                p = root / (u.path.strip("/") or "index.html")
                return r.fulfill(path=p) if p.is_file() else r.fulfill(status=404)
            requests.append((r.request.method, u.hostname, u.path))
            if u.hostname == "127.0.0.1" and u.port == 11434 and u.path == "/v1/chat/completions":
                assert not r.request.headers.get("authorization")
                return r.fulfill(json={"choices": [{"message": {"content": "Synthetic local model draft."}}]})
            return r.abort()

        context.route("**/*", route)
        page = context.new_page()
        page.add_init_script("""if(!sessionStorage.getItem('fixture-seeded')) {
          localStorage.setItem('sm-ai-dm-keys', JSON.stringify({groqKey:'synthetic-value',cfToken:'synthetic-token'}));
          localStorage.setItem('sm-ai-dm', JSON.stringify({tone:'Fixture tone', llm:{provider:'groq'}}));
          sessionStorage.setItem('fixture-seeded','yes');
        }""")
        page.goto(origin + "/#campaigns")
        if page.locator("#entry-manual").is_visible():
            page.locator("#entry-manual").click()
            page.goto(origin + "/#campaigns")
        page.locator("#camp-tab-aidm").click()
        mode = page.locator("#ai-llm-provider")
        status = page.locator("#ai-llm-status")
        assert page.evaluate("!Object.keys(localStorage).includes('sm-ai-dm-keys')"), "Legacy key container remained"
        expect(mode).to_have_value("local")
        expect(page.locator('#ai-llm-provider option[value=groq]')).to_be_disabled()
        expect(page.locator('#ai-llm-provider option[value=cloudflare]')).to_be_disabled()
        expect(page.locator("#ai-llm-form input[type=password]")).to_have_count(0)
        page.locator("#ai-llm-test").click()
        expect(status).to_contain_text("Nothing left this browser")
        assert not requests
        mode.select_option("ollama")
        page.locator("#ai-ollama-url").fill("https://example.invalid/v1")
        page.locator("#ai-llm-test").click()
        expect(status).to_contain_text("loopback")
        assert not requests
        page.locator("#ai-ollama-url").fill("http://127.0.0.1:11434/v1")
        page.locator("#ai-test-msg").fill("STOP")
        page.locator("#ai-llm-test").click()
        expect(status).to_contain_text("Model skipped")
        assert not requests
        page.locator("#ai-test-msg").fill("Tell me the monthly price")
        before = page.evaluate("localStorage.getItem('sm-ai-dm')")
        page.locator("#ai-llm-test").click()
        expect(status).to_contain_text("Synthetic local model draft")
        assert page.evaluate("localStorage.getItem('sm-ai-dm')") == before
        page.locator("#ai-llm-save").click()
        assert requests == [("POST", "127.0.0.1", "/v1/chat/completions")]
        page.reload()
        page.locator("#camp-tab-aidm").click()
        expect(mode).to_have_value("ollama")
        assert page.evaluate("!Object.keys(localStorage).includes('sm-ai-dm-keys')")
        print(f"{width}px: legacy keys removed, rule drafts offline, blocked requests don't leave browser, admitted loopback request is draft-only", flush=True)
        context.close()
