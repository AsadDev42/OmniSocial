"""Exercise the same native dropdown geometry throughout the workspace."""
from pathlib import Path
from urllib.parse import urlsplit
import os

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "http://localhost:8874"
ROUTES = ("composer", "queue", "calendar", "accounts", "connect",
          "outreach", "analytics", "team", "library", "whatsapp", "settings", "dashboard")


def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != "localhost:8874":
        return route.abort()
    path = ROOT / url.path.lstrip("/")
    if path == ROOT:
        path = path / "index.html"
    return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)


with sync_playwright() as playwright:
    launch = playwright.chromium.launch if os.getenv("QA_BROWSER") != "firefox" else playwright.firefox.launch
    browser = launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width in (320, 390, 768, 1024, 1440):
        for theme in ("light", "dark"):
            ctx = browser.new_context(viewport={"width": width, "height": 860},
                                      color_scheme=theme, has_touch=width < 761,
                                      service_workers="block")
            ctx.route("**/*", serve)
            page = ctx.new_page()
            count = 0
            for section in ROUTES:
                page.goto(f"{HOST}/#{section}")
                if section == "queue" and width < 761:
                    page.locator("#q-filter-toggle").click()
                assert page.evaluate("document.documentElement.scrollWidth") == width, (width, theme, section)
                fields = page.locator("select:not([multiple]):not([size]):visible")
                values = fields.evaluate_all("""fields => fields.filter(e =>
                    e.getBoundingClientRect().width > 24 && !e.closest('[aria-hidden=true]')
                ).map(e => {
                    const s = getComputedStyle(e)
                    return [e.id, s.appearance, s.backgroundPositionX, s.backgroundSize,
                            s.paddingInlineEnd, s.backgroundImage]
                })""")
                for name, appearance, position, size, end, image in values:
                    assert appearance == "none" and position in ("right 12px", "calc(100% - 12px)") and size == "16px 16px" and int(float(end[:-2])) >= 36 and image != "none", (
                        width, theme, section, name, appearance, position, size, end)
                count += len(values)
            assert count >= 20, count
            page.goto(f"{HOST}/#composer")
            status = page.get_by_label("Status", exact=True)
            status.focus()
            page.keyboard.press("End")
            expect(status).not_to_have_value("draft")
            page.keyboard.press("Home")
            expect(status).to_have_value("draft")
            expect(status).to_be_focused()
            page.emulate_media(forced_colors="active")
            expect(status).to_have_css("appearance", "auto")
            expect(status).to_have_css("background-image", "none")
            print(f"{width}px {theme}: {count} visible dropdowns, native keyboard and forced colors passed")
            ctx.close()
    browser.close()
