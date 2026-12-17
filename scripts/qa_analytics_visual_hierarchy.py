"""Verify first record entry and populated report hierarchy in both themes."""
from pathlib import Path
from urllib.parse import urlsplit
from datetime import date, timedelta
import json
import os

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
origin = "http://localhost:8819"
records = [dict(platform="Instagram", account="@studio", date=(date.today() - timedelta(days=2)).isoformat(),
                followers=120, reach=80, engagement=10, posts_count=2, source="manual")]

def run(browser, width, theme, has_records):
    with browser.new_context(viewport={"width": width, "height": 900}, color_scheme=theme,
                             accept_downloads=True, service_workers="block") as ctx:
        outside = []
        def serve(route):
            url = urlsplit(route.request.url)
            if url.netloc != "localhost:8819":
                outside.append(url.netloc)
                return route.abort()
            file = root / (url.path.lstrip("/") or "index.html")
            return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
        ctx.route("**/*", serve)
        ctx.add_init_script(f"localStorage.setItem('sm-theme-version','2'); localStorage.setItem('sm-theme','{theme}');")
        if has_records:
            ctx.add_init_script("if (!localStorage.getItem('sm-stats')) localStorage.setItem('sm-stats',"
                                + json.dumps(json.dumps(records)) + ");")
        page = ctx.new_page()
        page.set_default_timeout(5000)
        page.goto(origin + "/#analytics")
        if page.locator("#entry-manual").is_visible():
            page.locator("#entry-manual").click()
            page.goto(origin + "/#analytics")
        view = page.locator("#s-analytics")
        expect(view).to_be_visible()
        expect(page.locator("html")).to_have_attribute("data-theme", theme)
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        capture = view.get_by_role("link", name="Record metrics")
        expect(capture).to_have_count(1)
        if has_records:
            evidence = view.locator("#an-evidence")
            expect(evidence).to_contain_text("1 manual record")
            assert evidence.bounding_box()["y"] < view.locator(".an-filters").bounding_box()["y"]
            first_week = view.get_by_role("button", name="7 days", exact=True)
            first_week.focus()
            first_week.press("Space")
            expect(first_week).to_have_attribute("aria-pressed", "true")
            with page.expect_download() as download:
                view.get_by_role("button", name="Export CSV (1)", exact=True).click()
            assert "@studio" in download.value.path().read_text(encoding="utf-8-sig")
        else:
            expect(view.locator("#an-first-record")).to_be_visible()
            expect(view.locator("#an-switcher")).to_be_hidden()
            assert view.locator("#record-metrics-title").bounding_box()["y"] < view.locator("#an-activity-title").bounding_box()["y"]
            expect(view.get_by_role("button", name="Export CSV", exact=True)).to_be_hidden()
        capture.click()
        expect(view.locator("#record-metrics-title")).to_be_focused()
        assert not outside, outside

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 843, 1440):
        for theme in ("light", "dark"):
            for populated in (False, True):
                run(browser, width, theme, populated)
            print(f"{width}px {theme}: first entry, report hierarchy, range keyboard, CSV pass")
    browser.close()
