"""Test competing Library edits in two tabs with fictional local records."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://library-conflicts.test/"


def run(browser, width):
    touch = width < 500
    ctx = browser.new_context(viewport={"width": width, "height": 850},
                              is_mobile=touch, has_touch=touch, service_workers="block")
    external = []
    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != "library-conflicts.test" or route.request.method != "GET" or url.path.startswith("/api/"):
            external.append(route.request.url)
            return route.abort()
        file = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    ctx.add_init_script("if (window === top) localStorage.setItem('sm-onboard-manual','1');")

    def open_library():
        page = ctx.new_page()
        page.set_default_timeout(5000)
        page.goto(ORIGIN + "#library")
        expect(page.locator("#s-library")).to_be_visible()
        return page

    def act(control):
        if touch:
            control.scroll_into_view_if_needed()
            control.tap()
        else:
            control.press("Enter")

    def fill(page, name, body):
        page.locator("#custom-kind").select_option("template")
        page.locator("#custom-name").fill(name)
        page.locator("#custom-content").fill(body)

    def save(page):
        act(page.get_by_role("button", name="Save item", exact=True))

    def names(page):
        return page.evaluate("JSON.parse(localStorage.getItem('sm-custom')).map(x => x.name)")

    def row(page, name):
        return page.locator("#prompts .clickrow").filter(has=page.get_by_text(name, exact=True))

    original, stale = open_library(), open_library()
    fill(original, "First caption", "Preserve this caption.")
    save(original)
    expect(row(original, "First caption")).to_be_visible()
    fill(stale, "Second caption", "Keep my unsaved input.")
    save(stale)
    assert names(stale) == ["First caption"], names(stale)
    expect(stale.locator("#custom-name")).to_have_value("Second caption")
    expect(stale.locator("#custom-content")).to_have_value("Keep my unsaved input.")
    expect(row(stale, "First caption")).to_be_visible()
    save(stale)
    assert names(stale) == ["First caption", "Second caption"]
    expect(stale.locator("#custom-name")).to_have_value("")
    original.reload()
    expect(row(original, "Second caption")).to_be_visible()

    fill(stale, "Third caption", "Committed from another tab.")
    save(stale)
    act(row(original, "First caption").get_by_role("button", name="Delete", exact=True))
    assert names(original) == ["First caption", "Second caption", "Third caption"]
    expect(row(original, "Third caption")).to_be_visible()
    act(row(original, "Second caption").get_by_role("button", name="Delete", exact=True))
    assert names(original) == ["First caption", "Third caption"]
    stale.reload()
    fill(stale, "Fourth caption", "Changed after Delete.")
    save(stale)
    act(original.get_by_role("button", name="Undo", exact=True))
    assert names(original) == ["First caption", "Third caption", "Fourth caption"]
    original.reload()
    expect(row(original, "Fourth caption")).to_be_visible()
    act(row(original, "First caption").get_by_role("button", name="Edit", exact=True))
    expect(original.locator("#ask-input")).to_have_value("First caption")
    original.locator("#ask-input").fill("Stale title")
    act(original.locator("#ask-ok"))
    expect(original.locator("#ask-textarea")).to_have_value("Preserve this caption.")
    original.locator("#ask-textarea").fill("Stale body")
    act(row(stale, "First caption").get_by_role("button", name="Delete", exact=True))
    assert names(stale) == ["Third caption", "Fourth caption"]
    act(original.locator("#ask-ok"))
    assert names(original) == ["Third caption", "Fourth caption"]
    expect(row(original, "First caption")).to_have_count(0)
    assert not external, external
    ctx.close()
    print(f"{width}px: concurrent Save/Edit/Delete/Undo protected; unsaved add retry and reload verified")


with sync_playwright() as play:
    browser = play.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium"),
                                   args=["--no-sandbox"])
    for width in (320, 390, 1440):
        run(browser, width)
    browser.close()
