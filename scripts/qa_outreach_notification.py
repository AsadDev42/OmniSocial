"""Open the brand named in an in-app follow-up alert, without external traffic."""
from datetime import datetime, timezone
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8959/"
POST = dict(id=55, text="Synthetic review draft", platform="Instagram",
            account="@fixture_sender", status="review")
BRAND = "@synthetic_brand1"
PREFIX = "Synthetic design studio with an intentionally identical name "
ROWS = [
    dict(id=1, brand=BRAND, status="sent", date="2026-06-03"),
    dict(id=2, brand=BRAND + "2", status="sent", date="2026-06-01"),
    dict(id=3, brand=PREFIX + "alpha", status="sent", date="2026-06-02"),
    dict(id=4, brand=PREFIX + "beta", status="sent", date="2026-06-02"),
    dict(id=5, brand="@closed_fixture", status="closed", date="2026-06-01")
]


def check(browser, width):
    touch = width < 761
    ctx = browser.new_context(viewport={"width": width, "height": 820},
                              is_mobile=touch, has_touch=touch, reduced_motion="reduce")
    ctx.set_default_timeout(4000)
    external = []

    def route(req):
        url = urlsplit(req.request.url)
        if url.netloc != "localhost:8959" or url.path.startswith("/api/"):
            external.append(url.netloc)
            return req.abort()
        file = ROOT / (url.path.strip("/") or "index.html")
        return req.fulfill(path=file) if file.is_file() else req.fulfill(status=404)

    ctx.route("**/*", route)
    # No real permission request even if a future UI regression tries one.
    ctx.add_init_script("""if (window === top && window.Notification) {
      window.notificationCalls = 0;
      Notification.requestPermission = () => {
        window.notificationCalls++;
        return Promise.resolve("denied");
      };
    }""")
    page = ctx.new_page()
    page.clock.set_fixed_time(datetime(2026, 6, 16, 10, tzinfo=timezone.utc))
    page.goto(BASE + "#outreach")
    page.evaluate("""({rows, post})=>{
       localStorage.setItem('sm-outreach',JSON.stringify(rows));
       localStorage.setItem('sm-posts',JSON.stringify([post]));
    }""", dict(rows=ROWS, post=POST))
    page.reload()
    locator = page.locator
    raw = "localStorage.getItem('sm-outreach')"
    before = page.evaluate(raw)
    records = locator("#outreach-list .item")
    title = records.locator(".text")
    filters = locator("#o-filter")
    notify = locator("#header-notif-btn")
    menu = locator("#header-notif-menu")

    def activate(el):
        if touch:
            el.tap()
        else:
            el.focus()
            page.keyboard.press("Enter")

    def alert(label):
        activate(notify)
        expect(menu).to_be_visible()
        hit = menu.get_by_role("button").filter(
            has=locator(".shell-notif-title").get_by_text(label, exact=True)
        )
        expect(hit).to_have_count(1)
        return hit

    # The status filter cannot hide the exact target selected in the header.
    filters.select_option("closed")
    page.goto(BASE + "#library")
    activate(alert("Follow up with " + BRAND))
    expect(menu).to_be_hidden()
    expect(locator("#s-outreach")).to_be_visible()
    expect(filters).to_have_value("")
    expect(records).to_have_count(1)
    expect(title).to_have_text(BRAND)
    expect(title).to_be_focused()
    expect(title).to_be_in_viewport()
    assert page.url == BASE + "#outreach"
    assert page.evaluate(raw) == before
    page.go_back()
    expect(locator("#s-library")).to_be_visible()

    # Alert labels must expose the first distinguishing character.
    long_brand = PREFIX + "beta"
    activate(alert("Follow up with " + long_brand))
    expect(records).to_have_count(1)
    expect(title).to_have_text(long_brand)
    expect(title).to_be_focused()
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")

    # Aggregate entry remains a whole-list action, not the last exact selection.
    page.goto(BASE + "#dashboard")
    activate(locator("[data-outreach-due]"))
    expect(filters).to_have_value("due")
    expect(records).to_have_count(4)

    # A neighbouring non-outreach alert still keeps its existing route and filter.
    activate(alert("Instagram · @fixture_sender"))
    expect(locator("#s-queue")).to_be_visible()
    expect(locator("#q-filter")).to_have_value("review")

    # Cached labels in this tab must not bypass a replacement or deletion.
    for updated in [[dict(ROWS[0], brand="@replacement_fixture"), *ROWS[1:]], ROWS[1:]]:
        page.goto(BASE + "#library")
        activate(notify)
        current = menu.get_by_role("button").filter(
            has=locator(".shell-notif-title").get_by_text("Follow up with " + BRAND, exact=True)
        )
        expect(current).to_have_count(1)
        other = ctx.new_page()
        other.goto(BASE + "#library")
        other.evaluate("rows=>localStorage.setItem('sm-outreach',JSON.stringify(rows))", updated)
        after = other.evaluate(raw)
        other.close()
        activate(current)
        expect(menu).to_be_hidden()
        expect(notify).to_be_focused()
        expect(locator("#toast")).to_contain_text("Reload")
        expect(locator("#s-library")).to_be_visible()
        assert page.evaluate(raw) == after

    assert page.evaluate("window.notificationCalls") == 0
    assert not external, external
    print(width, "PASS exact title/focus, similar and long labels, aggregate, Back, stale replacement and deletion, no sends", flush=True)
    ctx.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                     args=["--no-sandbox", "--disable-dev-shm-usage"])
        for viewport in (320, 390, 1440):
            check(browser, viewport)
