"""Overview offers one next step for analytics, with browser-local records only."""
from datetime import datetime, timezone
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://overview-metrics.test/"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, touch in ((320, True), (390, True), (1440, False)):
        context = browser.new_context(viewport={"width": width, "height": 740},
                                      has_touch=touch, is_mobile=touch,
                                      reduced_motion="reduce", service_workers="block")
        unexpected = []

        def serve(route):
            request = route.request
            url = urlsplit(request.url)
            if url.netloc != "overview-metrics.test" or request.method != "GET" or url.path.startswith("/api/"):
                unexpected.append(request.url)
                return route.abort()
            asset = ROOT / (url.path.strip("/") or "index.html")
            return route.fulfill(path=asset) if asset.is_file() else route.fulfill(status=404)

        context.route("**/*", serve)
        page = context.new_page()
        page.set_default_timeout(4000)
        page.clock.set_fixed_time(datetime(2026, 12, 16, 12, tzinfo=timezone.utc))
        page.on("pageerror", lambda error: unexpected.append(str(error)))
        page.goto(BASE + "#dashboard")
        card = page.locator('[aria-labelledby="followers-title"]')
        expect(page.locator("#s-entry")).to_be_visible()
        expect(card).to_be_hidden()
        page.locator("#entry-manual").click()
        expect(card.get_by_text("No analytics records yet.", exact=True)).to_be_visible()
        record = card.get_by_role("button", name="Record metrics", exact=True)
        expect(record).to_have_count(1)
        if touch:
            assert record.bounding_box()["height"] >= 44
        expect(card.get_by_role("button", name="Open analytics", exact=True)).to_have_count(0)

        def activate(el):
            if touch:
                el.tap()
            else:
                el.focus()
                expect(el).to_be_focused()
                page.keyboard.press("Enter")

        activate(record)
        expect(page).to_have_url(BASE + "#analytics")
        title = page.locator("#record-metrics-title")
        expect(title).to_be_focused()
        assert title.evaluate("""el => {
            const r = el.getBoundingClientRect();
            return r.top >= document.querySelector('.app-header').getBoundingClientRect().bottom
                && r.bottom <= (document.querySelector('#bottomnav').offsetHeight
                    ? document.querySelector('#bottomnav').getBoundingClientRect().top : innerHeight);
        }"""), title.bounding_box()

        page.go_back()
        expect(page).to_have_url(BASE + "#dashboard")
        expect(record).to_be_visible()
        activate(record)
        expect(title).to_be_focused()
        page.keyboard.press("Tab")
        expect(page.locator("#a-platform")).to_be_focused()
        page.locator("#a-account").select_option(label="Platform total (all accounts)")
        page.locator("#a-followers").fill("128")
        activate(page.locator('#s-analytics [data-act="addStat"]'))
        expect(page.locator("#stats")).to_contain_text("128 followers")

        page.go_back()
        expect(page).to_have_url(BASE + "#dashboard")
        opened = card.get_by_role("button", name="Open analytics", exact=True)
        expect(opened).to_have_count(1)
        expect(record).to_have_count(0)
        expect(card.locator(".chart")).to_contain_text("128 followers")
        page.reload()
        expect(card.locator(".chart")).to_contain_text("128 followers")
        activate(opened)
        expect(page).to_have_url(BASE + "#analytics")
        expect(page.locator("#main")).to_be_focused()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not unexpected, unexpected
        print(f"{width}px {'touch' if touch else 'keyboard'}: one CTA, handoff and Back, manual record retained after reload", flush=True)
        context.close()
    browser.close()
