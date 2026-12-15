"""Exercise exported form behavior, local test counts, variants and CRM isolation."""
import json
import os
from urllib.parse import parse_qs, urlsplit
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8893/"
CRM = json.dumps([{"id": "lead-fixture", "name": "Existing QA contact",
                   "email": "existing@example.invalid", "stage": "customer", "optedOut": False}])

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 930}, service_workers="block", accept_downloads=True)
        served, posts, other_requests = {}, [], []

        def serve(r):
            u = urlsplit(r.request.url)
            if u.netloc != "localhost:8893":
                other_requests.append(u.netloc)
                return r.abort()
            if u.path == "/fixture-lead":
                posts.append((r.request.method, parse_qs(r.request.post_data or "")))
                return r.fulfill(body="Fixture accepted the form.", content_type="text/plain")
            if u.path in served:
                return r.fulfill(body=served[u.path], content_type="text/html")
            path = ROOT / (u.path.strip("/") or "index.html")
            return r.fulfill(path=path) if path.is_file() else r.fulfill(status=404)

        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.set_default_timeout(7000)
        page.add_init_script(f"""
        if (!localStorage.getItem('sm-contacts')) localStorage.setItem('sm-contacts', {json.dumps(CRM)});
        const originalSiteWrite = Storage.prototype.setItem;
        Storage.prototype.setItem = function(key, value) {{
          if (key === 'sm-sites' && window.failSitesSave) throw new DOMException('Fixture quota','QuotaExceededError');
          return originalSiteWrite.call(this,key,value);
        }};
        """)
        page.goto(BASE + "#sites")
        if page.locator("#entry-local button").is_visible():
            page.locator("#entry-local button").click()
        projects, steps = page.locator("#site-project-select"), page.locator("#site-page-select")
        run = page.get_by_role("button", name="Run lead test")
        status = page.locator("#sl-status")
        count = page.locator("#site-lead-count")
        email = page.locator("#sl-email")
        projects.select_option(label="Lead Magnet Funnel (Funnel)")
        first, second = [steps.locator("option").nth(i).get_attribute("value") for i in (0,1)]
        step_project = projects.input_value()
        steps.select_option(second)
        expect(run).to_be_disabled()
        expect(status).to_contain_text("Add a visual Lead form")
        steps.select_option(first)
        expect(run).to_be_enabled()
        frame = page.frame_locator("#site-preview-frame")
        expect(frame.get_by_role("region", name="Lead form preview").get_by_role("button")).to_be_disabled()
        run.click()
        expect(status).to_contain_text("Enter a test email address or phone number")
        email.fill("not an email")
        run.click()
        expect(status).to_contain_text("Enter a valid test email")
        email.fill("existing@example.invalid")
        page.locator("#sl-utm-source").fill("instagram")
        page.locator("#sl-utm-campaign").fill("fixture")
        page.evaluate("window.failSitesSave = true")
        run.click()
        expect(status).to_contain_text("wasn’t saved")
        expect(email).to_have_value("existing@example.invalid")
        expect(count).to_have_text("0 tests")
        page.evaluate("window.failSitesSave = false")
        run.click()
        expect(status).to_contain_text("Variant A · instagram / fixture")
        expect(count).to_have_text("1 test")

        page.get_by_role("button", name="Variant B (new)", exact=True).click()
        email.fill("existing@example.invalid")
        run.click()
        expect(status).to_contain_text("Variant B")
        expect(count).to_have_text("2 tests")
        assert not posts
        assert page.evaluate("localStorage.getItem('sm-contacts')") == CRM
        assert "existing@example.invalid" not in page.evaluate("localStorage.getItem('sm-sites')")

        page.reload()
        projects.select_option(step_project)
        steps.select_option(first)
        expect(count).to_have_text("2 tests")
        page.get_by_role("button", name="Compare A / B").click()
        cards = page.locator("#site-ab-compare .site-block-item")
        expect(cards.nth(0)).to_contain_text("1 test lead")
        expect(cards.nth(1)).to_contain_text("1 test lead")

        other = ctx.new_page()
        other.goto(BASE + "#sites")
        other.locator("#site-project-select").select_option(step_project)
        other.locator("#site-page-select").select_option(first)
        other.locator("#se-page-title").fill("Newer tab page title")
        email.fill("later@example.invalid")
        run.click()
        expect(status).to_contain_text("changed in another tab")
        expect(email).to_have_value("later@example.invalid")
        expect(count).to_have_text("2 tests")
        page.reload()
        projects.select_option(step_project)
        steps.select_option(first)

        def download(path):
            with page.expect_download() as event:
                page.get_by_role("button", name="Download HTML", exact=True).click()
            served[path] = event.value.path().read_text()

        download("/export-disabled.html")
        exported = ctx.new_page()
        exported.goto(BASE + "export-disabled.html")
        expect(exported.locator("form")).to_have_count(0)
        expect(exported.get_by_role("region", name="Lead form unavailable").get_by_role("button")).to_be_disabled()

        page.locator("[data-blk-field=formAction]").fill(BASE + "fixture-lead")
        download("/export-ready.html")
        exported.goto(BASE + "export-ready.html")
        exported.get_by_label("Name", exact=True).fill("QA visitor")
        exported.get_by_label("Email or WhatsApp").fill("visitor@example.invalid")
        exported.locator("button[type=submit]").click()
        expect(exported.get_by_text("Fixture accepted the form.")).to_be_visible()
        assert posts == [("POST", {"source_project":["Lead Magnet Funnel"], "source_page":["Newer tab page title"],
                                   "variant":["B"], "name":["QA visitor"], "contact":["visitor@example.invalid"]})], posts
        assert not other_requests, other_requests
        assert page.evaluate("localStorage.getItem('sm-contacts')") == CRM
        print(f"{width}px: test counts and attribution isolated; stale and failed saves recover; actual exported HTML submits only to the synthetic configured endpoint", flush=True)
        ctx.close()
    browser.close()
