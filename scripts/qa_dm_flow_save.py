"""Exercise actual Flow Builder buttons through save failure, reload and recovery."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ENTRY = "http://localhost:8839/#campaigns"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 930}, service_workers="block")
        outbound = []

        def route(request):
            u = urlsplit(request.request.url)
            if u.netloc != "localhost:8839":
                outbound.append(u.netloc)
                return request.abort()
            p = ROOT / (u.path.strip("/") or "index.html")
            return request.fulfill(path=p) if p.is_file() else request.fulfill(status=404)

        ctx.route("**/*", route)
        ctx.add_init_script("""
          const put = Storage.prototype.setItem;
          Storage.prototype.setItem = function(key, value) {
            if (key === 'sm-ai-dm' && window.failDmSave) {
              throw new DOMException('Storage failure fixture','QuotaExceededError');
            }
            return put.call(this,key,value);
          };
        """)

        def open_builder(p):
            p.goto(ENTRY)
            if p.locator("#entry-manual").is_visible():
                p.locator("#entry-manual").click()
                p.goto(ENTRY)
            if p.locator("#camp-tab-aidm").get_attribute("aria-selected") != "true":
                p.locator("#camp-tab-aidm").click()

        page = ctx.new_page()
        page.set_default_timeout(7000)
        open_builder(page)
        name = page.get_by_label("Flow name")
        status = page.locator("#dm-save-status")
        save = page.get_by_role("button", name="Save flow draft")
        name.fill("Synthetic sample flow")
        page.evaluate("window.failDmSave = true")
        save.click()
        expect(status).to_contain_text("weren’t saved")
        expect(name).to_have_value("Synthetic sample flow")
        assert page.evaluate("localStorage.getItem('sm-ai-dm')") is None
        page.locator("#flow-new-btn").click()
        expect(name).to_have_value("Synthetic sample flow")
        expect(page.get_by_role("button", name="Custom Flow 4")).to_have_count(0)
        page.evaluate("window.failDmSave = false")
        save.click()
        page.reload()
        open_builder(page)
        expect(name).to_have_value("Synthetic sample flow")

        previous = page.evaluate("localStorage.getItem('sm-ai-dm')")
        page.locator("#flow-reset-starters").click()
        page.locator("#ask-cancel").click()
        expect(name).to_have_value("Synthetic sample flow")
        page.locator("#flow-delete-btn").click()
        page.locator("#ask-cancel").click()
        assert page.evaluate("localStorage.getItem('sm-ai-dm')") == previous

        page.locator("#ai-llm-test").click()
        expect(page.locator("#ai-llm-status")).to_contain_text("Nothing left this browser")
        assert page.evaluate("localStorage.getItem('sm-ai-dm')") == previous

        other = ctx.new_page()
        open_builder(other)
        other.get_by_label("Flow name").fill("Newer tab version")
        other.get_by_role("button", name="Save flow draft").click()
        expect(other.get_by_role("button", name="Newer tab version")).to_be_visible()
        name.fill("Stale unsaved edit")
        save.click()
        expect(status).to_contain_text("changed in another tab")
        expect(name).to_have_value("Stale unsaved edit")
        page.reload()
        open_builder(page)
        expect(name).to_have_value("Newer tab version")
        page.locator("#flow-reset-starters").click()
        page.locator("#ask-ok").click()
        expect(name).to_have_value("Pricing Comment-to-DM")

        page.evaluate("""() => {
          const cfg = JSON.parse(localStorage.getItem('sm-ai-dm'));
          cfg.flows = Array.from({length: 30},(_,i)=>({
            ...cfg.flows[0],id:'test'+i,name:'Existing draft '+i
          }));
          cfg.activeFlowId = 'test0';
          localStorage.setItem('sm-ai-dm', JSON.stringify(cfg));
        }""")
        page.reload()
        open_builder(page)
        expect(name).to_have_value("Existing draft 0")
        page.locator("#flow-new-btn").click()
        expect(status).to_contain_text("Flow limit reached")
        assert page.evaluate("JSON.parse(localStorage.getItem('sm-ai-dm')).flows.length") == 30
        page.locator("#flow-delete-btn").click()
        page.locator("#ask-ok").click()
        expect(name).to_have_value("Existing draft 1")
        page.locator("#flow-new-btn").click()
        expect(name).to_have_value("Custom Flow 30")
        page.reload()
        open_builder(page)
        expect(name).to_have_value("Custom Flow 30")
        assert page.evaluate("JSON.parse(localStorage.getItem('sm-ai-dm')).flows.length") == 30
        assert not outbound, outbound
        print(f"{width}px: honest failure/retry, stale conflict, test without save, cancel/confirm and capacity recovery", flush=True)
        ctx.close()
    browser.close()
