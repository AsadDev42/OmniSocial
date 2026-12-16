"""Check local builder history. Set OMNI_PUBLIC=1 for a read-only Pages smoke."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LIVE = os.getenv("OMNI_PUBLIC") == "1"
BASE = "https://asaddev42.github.io/OmniSocial/" if LIVE else "http://localhost:8893/"
PROXY = {"server": os.environ["HTTPS_PROXY"]} if LIVE and os.getenv("HTTPS_PROXY") else None
HEADING = "A quieter launch"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"], proxy=PROXY)
    for width in (320, 390, 768, 1440):
        mobile = width <= 760
        ctx = browser.new_context(viewport={"width": width, "height": 720}, has_touch=mobile,
                                  is_mobile=mobile, reduced_motion="reduce")
        unexpected, errors = [], []

        def serve(route):
            uri = urlsplit(route.request.url)
            if (not route.request.url.startswith(BASE) or "/api/" in uri.path
                    or route.request.method != "GET"):
                unexpected.append((route.request.method, uri.netloc))
                return route.abort()
            if LIVE:
                return route.continue_()
            path = ROOT / (uri.path.strip("/") or "index.html")
            return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.set_default_timeout(25000 if LIVE else 5000)
        loc = page.locator
        page.goto(BASE + "#dashboard")
        loc("#entry-manual").click()

        def active(key):
            expect(page).to_have_url(BASE + "#" + key)
            expect(loc(".section.active")).to_have_id("s-" + key)
            expect(loc("#more-sheet")).to_be_hidden()
            expect(loc(f'#nav [data-s="{key}"]')).to_have_attribute("aria-current", "page")

        def visit(key):
            if mobile:
                loc("#more-open").tap()
                loc(f'[data-more-section="{key}"]').tap()
            else:
                loc(f'#nav [data-s="{key}"]').click()
            active(key)

        frame = loc("#site-preview-frame")
        preview = page.frame_locator("#site-preview-frame")
        heading = loc('[data-blk-idx="0"][data-blk-field="heading"]')

        def see(text):
            expect(preview.locator("h1").first).to_have_text(text)
            expect(frame).to_have_attribute("sandbox", "allow-scripts")
            assert frame.evaluate("el => el.contentDocument === null")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

        visit("campaigns")
        visit("sites")
        see(heading.input_value())
        # A srcdoc href="#lead-form" opens a nested copy of the workspace.
        cta = preview.get_by_text("Book a call", exact=True)
        cta.click()
        expect(preview.get_by_text("Set a lead form destination", exact=False)).to_be_visible()
        expect(preview.locator("a.s-btn")).to_have_count(0)
        expect(preview.locator("#lead-form button")).to_be_disabled()
        active("sites")
        page.go_back()
        active("campaigns")
        page.go_forward()
        active("sites")
        heading.fill("")
        heading.press_sequentially(HEADING)
        see(HEADING)
        expect(heading).to_be_focused()
        loc('[data-site-vp="mobile"]').click()
        expect(frame).to_have_class("site-preview-frame vp-mobile")
        see(HEADING)
        loc('[data-site-mode="code"]').click()
        loc("#se-custom-html").fill("<h1>Workshop</h1>")
        see("Workshop")
        loc('[data-site-mode="visual"]').click()
        see(HEADING)
        loc("#site-page-select").select_option(index=1)
        see(heading.input_value())
        loc("#site-page-select").select_option(index=0)
        see(HEADING)
        loc('[data-blk-field="formAction"]').fill("https://forms.example.invalid/site-test")
        cta.focus()
        page.keyboard.press("Enter")
        expect(preview.get_by_text("this button opens the lead form", exact=False)).to_be_visible()
        expect(preview.locator("#lead-form button")).to_be_disabled()
        with page.expect_download() as event:
            loc("#site-download-btn").click()
        exported = event.value.path().read_text()
        assert 'href="#lead-form">Book a call</a>' in exported
        assert "this button opens the lead form" not in exported
        visit("accounts")
        page.go_back()
        active("sites")
        see(HEADING)
        page.go_forward()
        active("accounts")
        page.go_back()
        active("sites")
        page.go_back()
        active("campaigns")
        page.go_forward()
        active("sites")
        page.reload()
        active("sites")
        expect(heading).to_have_value(HEADING)
        see(HEADING)
        assert not unexpected and not errors, (unexpected, errors)
        print(width, "PASS: navigation, edits, viewport, sandbox, saved heading", flush=True)
        ctx.close()
