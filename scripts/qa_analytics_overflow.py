"""Long analytics records must not make the app scroll sideways."""
from datetime import date, timedelta
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8811"
HANDLE = "@" + "verylongbrandaccount" * 4

def serve(route):
    url = urlsplit(route.request.url)
    path = ROOT / (url.path.lstrip("/") or "index.html")
    return (route.fulfill(path=path) if url.netloc == "localhost:8811" and path.is_file()
            else route.abort())

records = [
    dict(platform="Instagram", account=HANDLE, date=(date.today() - timedelta(days=i + 1)).isoformat(),
         followers=9_999_999_999 - i, reach=9_999_999_999, engagement=9_999_999_999,
         posts_count=9_999_999_999, source="manual")
    for i in range(4)
]

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 360, 368, 390, 1440):
        context = browser.new_context(viewport={"width": width, "height": 900}, service_workers="block")
        context.add_init_script("localStorage.setItem('sm-stats', JSON.stringify(" + json.dumps(records) + "));")
        context.route("**/*", serve)
        page = context.new_page()
        page.goto(ORIGIN + "/#analytics")
        dashboard = page.locator("#s-analytics")
        expect(dashboard).to_be_visible()
        card = dashboard.locator(".an-card").filter(has_text=HANDLE)
        card.focus()
        card.press("Space")
        expect(card).to_have_attribute("aria-pressed", "true")
        expect(card).to_be_focused()
        comparison = dashboard.locator("#an-compare td").filter(has_text=HANDLE)
        expect(comparison).to_contain_text("In report")
        expect(dashboard.locator("#an-compare button")).to_have_count(0)
        card.press("Enter")
        expect(card).to_have_attribute("aria-pressed", "false")
        expect(card).to_be_focused()
        expect(comparison).not_to_contain_text("In report")
        expect(dashboard.locator("#a-scope")).to_have_value("")
        sizes = page.evaluate("""() => {
            const compare = document.getElementById('an-compare');
            const edit = document.querySelector('#stats [data-act="editStat"]').getBoundingClientRect();
            return { page: document.documentElement.scrollWidth, viewport: innerWidth,
                     table: compare.scrollWidth, tableViewport: compare.clientWidth,
                     editLeft: edit.left, editRight: edit.right };
        }""")
        assert sizes["page"] == sizes["viewport"], sizes
        if width == 390:
            assert sizes["table"] > sizes["tableViewport"], sizes
        assert 0 <= sizes["editLeft"] < sizes["editRight"] <= width, sizes
        page.locator('#stats [data-act="editStat"]').first.click()
        expect(dashboard.locator("#a-account")).to_have_value(HANDLE)
        print(f"{width}px: document fits; long account record opens in Edit; comparison table stays contained")
        context.close()
    browser.close()
