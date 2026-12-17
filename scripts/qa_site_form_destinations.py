"""Review active destination states from the builder; do not contact any receiver."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8893/"
URL = "https://forms.example.invalid/qa-only"
MAIL = "qa@example.invalid"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 900}, has_touch=width < 500,
                                  accept_downloads=True)
        unwanted = []

        def serve(route):
            uri = urlsplit(route.request.url)
            if uri.netloc != "localhost:8893" or route.request.method != "GET":
                unwanted.append((route.request.method, uri.netloc))
                return route.abort()
            path = ROOT / (uri.path.strip("/") or "index.html")
            return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

        ctx.route("**/*", serve)
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(6000)
        page.goto(BASE + "#sites")
        if page.locator("#entry-local button").is_visible():
            page.locator("#entry-local button").click()

        def button(name):
            return page.get_by_role("button", name=name, exact=True)

        def download(name):
            with page.expect_download() as event:
                button(name).click()
            return event.value.path()

        def snapshot():
            return page.evaluate("localStorage.getItem('sm-sites')")

        contacts = page.evaluate("localStorage.getItem('sm-contacts')")
        page.locator("#site-new-project summary").click()
        button("+ New website").click()
        steps = page.get_by_label("Select page or funnel step")
        review = page.locator("#site-form-review")
        summary = review.locator("summary")
        rows = review.get_by_role("listitem")
        fields = page.locator("[data-blk-field=formAction]")
        expect(page.get_by_label("Page / step title")).to_have_value("Home")
        expect(summary).to_contain_text("1 disabled")
        if width < 500:
            assert summary.bounding_box()["height"] >= 44
        initial = snapshot()
        summary.press("Enter")
        expect(rows).to_have_count(1)
        expect(rows.first).to_contain_text("Contact")
        expect(rows.first).to_contain_text("No destination")
        assert rows.first.get_by_role("button").bounding_box()["height"] >= (44 if width < 500 else 40)
        with ZipFile(download("Download project ZIP")) as z:
            assert b"<form " not in z.read("contact.html")
        rows.first.get_by_role("button").press("Enter")
        expect(page.get_by_label("Page / step title")).to_have_value("Contact")
        expect(fields.first).to_be_focused()
        assert snapshot() == initial
        fields.first.fill("bad address")
        expect(rows.first).to_contain_text("Invalid address")
        expect(summary).to_contain_text("1 disabled")
        fields.first.fill("http://forms.example.invalid/test")
        expect(rows.first).to_contain_text("not encrypted")
        fields.first.fill(URL)
        expect(page.locator("#form-action-hint-0")).to_contain_text("Delivery hasn’t been tested")
        expect(summary).to_contain_text("1 web")
        expect(rows.first).to_contain_text("HTTPS")
        assert URL not in review.inner_text()
        button("+ Lead form").click()
        expect(summary).to_contain_text("1 disabled")
        steps.select_option(index=0)
        rows.nth(1).get_by_role("button").click()
        expect(fields.nth(1)).to_be_focused()
        fields.nth(1).fill(MAIL)
        expect(rows.nth(1)).to_contain_text("Email draft")
        expect(page.locator("#form-action-hint-1")).to_contain_text("email app")
        assert MAIL not in review.inner_text()
        page.reload()
        if page.locator("#entry-local button").is_visible():
            page.locator("#entry-local button").click()
        expect(summary).to_contain_text("1 email draft")
        summary.click()
        expect(rows).to_have_count(2)
        before = snapshot()
        with ZipFile(download("Download project ZIP")) as z:
            html = z.read("contact.html").decode()
            assert f'action="{URL}"' in html and f'action="mailto:{MAIL}"' in html
            assert b'contact.html#lead-form' in z.read("index.html")
        assert snapshot() == before
        rows.last.get_by_role("button").click()
        button("Custom code").click()
        expect(rows).to_have_count(1)
        expect(rows.first).to_contain_text("Custom code")
        expect(rows.first.get_by_role("button")).to_have_count(0)
        expect(summary).to_contain_text("unchecked")
        button("Visual blocks").click()
        expect(rows).to_have_count(2)
        page.locator("#site-new-project summary").click()
        button("+ New funnel").click()
        fields.first.fill(URL)
        button("Variant B (new)").click()
        fields.first.fill("")
        steps.select_option(index=1)
        expect(rows).to_have_count(1)
        expect(rows.first).to_contain_text("Variant B")
        expect(summary).to_contain_text("1 disabled")
        rows.first.get_by_role("button").click()
        expect(fields.first).to_be_focused()
        expect(fields.first).to_have_value("")
        assert "<form " not in download("Download HTML").read_text()
        with ZipFile(download("Download project ZIP")) as z:
            assert b"<form " not in z.read("index.html")
        button("Variant A").click()
        expect(rows.first).to_contain_text("Variant A")
        expect(summary).to_contain_text("1 web")
        assert f'action="{URL}"' in download("Download HTML").read_text()
        page.get_by_label("Page / step title").fill("QA" * 70)
        assert review.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
        # A failed editor save must not let a review shortcut discard the draft.
        steps.select_option(index=1)
        page.evaluate("""() => {
            const write = Storage.prototype.setItem;
            Storage.prototype.setItem = function(key, value) {
                if (key === 'sm-sites' && window.failSitesSave) throw new DOMException('Quota', 'QuotaExceededError');
                return write.call(this, key, value);
            };
            window.failSitesSave = true;
        }""")
        title = page.get_by_label("Page / step title")
        before = snapshot()
        title.fill("Unsaved draft")
        expect(page.locator("#toast")).to_contain_text("Edits not saved")
        rows.first.get_by_role("button").click()
        expect(page.locator("#toast")).to_contain_text("unsaved changes")
        expect(title).to_have_value("Unsaved draft")
        assert snapshot() == before
        page.evaluate("window.failSitesSave = false")
        title.fill("Offer")
        rows.first.get_by_role("button").click()
        expect(fields.first).to_be_focused()
        steps.select_option(index=1)

        # Another tab moves the target block. Never focus a stale index.
        other = ctx.new_page()
        other.goto(BASE + "#sites")
        other.locator("#site-project-select").select_option(page.locator("#site-project-select").input_value())
        other.locator("#site-page-select").select_option(index=0)
        other.get_by_role("button", name="Move Lead form block up").click()
        changed = snapshot()
        rows.first.get_by_role("button").click()
        expect(page.locator("#toast")).to_contain_text("changed in another tab")
        expect(title).to_have_value("Offer")
        assert snapshot() == changed
        other.close()
        assert page.evaluate("localStorage.getItem('sm-contacts')") == contacts
        assert not unwanted and not errors, (unwanted, errors)
        print(f"{width}px: disabled, invalid, web, email, custom, exact focus, variants, reload, HTML and ZIP agree; no sends")
        ctx.close()
    browser.close()
