"""Search → Compose must not change a schedule until a reviewed time is accepted."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LIVE = os.getenv("OMNI_TIME_REVIEW_LIVE")
HOME = LIVE or "http://omni.test:8797/"
DRAFT = "sm-composer-draft-v2"


def exercise(browser, width):
    touch = width < 500
    ctx = browser.new_context(viewport={"width": width, "height": 760}, is_mobile=touch,
                              has_touch=touch, reduced_motion="reduce")
    ctx.set_default_timeout(25000 if LIVE else 4000)
    traffic, errors = [], []

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != urlsplit(HOME).netloc or "/api/" in url.path or route.request.method != "GET":
            traffic.append(url.path)
            return route.abort()
        if LIVE:
            return route.continue_()
        file = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    p = ctx.new_page()
    p.on("pageerror", lambda error: errors.append(str(error)))
    p.clock.set_fixed_time(datetime(2027, 1, 4, 12, tzinfo=timezone.utc))
    l = p.locator

    def hit(el):
        el.tap() if touch else el.press("Enter")

    def search():
        if touch:
            hit(l("#cmd-open"))
        else:
            p.keyboard.press("Control+k")
        l("#cmd-input").fill("Suggest a posting time")
        if touch:
            hit(l("#cmd-list [role=option]").first)
        else:
            l("#cmd-input").press("Enter")
        assert p.url.endswith("#composer")

    def raw(key=DRAFT):
        return p.evaluate("key => localStorage.getItem(key)", key)

    def expect_time(day, at):
        expect(l("#p-date")).to_have_value(day)
        expect(l("#p-time")).to_have_value(at)

    p.goto(HOME + "#dashboard")
    expect(l("#s-entry")).to_be_visible()
    search()
    expect(l("#s-entry")).to_be_visible()
    assert raw() is None, "Search created a hidden schedule behind setup"
    expect_time("", "")
    hit(l("#entry-manual"))
    expect_time("", "")

    # The only seeded data is the synthetic saved destination list.
    p.evaluate("""localStorage.setItem('sm-accounts-list',JSON.stringify([
        {name:'Instagram',user:'@omni_time_long_handle_example'},{name:'LinkedIn Page',user:'@fixture_page'}]))""")
    p.reload()
    l("#p-platform").select_option("Instagram")
    l("#p-account").select_option("@omni_time_long_handle_example")
    l("#p-text").fill("Check the exact instant")
    l("#p-comment").fill("Do not replace this")
    l("#p-tz").select_option("America/New_York")
    l("#p-date").fill("2027-01-05")
    l("#p-time").fill("14:20")
    saved = raw()
    before = raw("sm-posts")
    nav = "#bottomnav" if touch else "#nav"
    hit(l(nav + ' [data-s="queue"]'))
    search()
    expect(l("#s-composer")).to_be_visible()
    expect(l("#ask-cancel")).to_be_focused()
    expect(l("#ask-msg")).to_contain_text("2027-01-05 09:30")
    expect(l("#ask-msg")).to_contain_text("America/New_York")
    expect(l("#ask-msg")).to_contain_text("14:20")
    expect(l("#ask-msg")).to_contain_text("19:30")
    assert raw() == saved
    assert p.evaluate("document.documentElement.scrollWidth === innerWidth && document.querySelector('#ask-dialog').scrollWidth <= document.querySelector('#ask-dialog').clientWidth")
    hit(l("#ask-cancel"))
    expect_time("2027-01-05", "14:20")
    btn = l('[data-act="bestTime"]')
    expect(btn).to_be_focused()
    expect(btn).to_be_in_viewport()
    assert raw() == saved and raw("sm-posts") == before
    p.go_back()
    expect(l("#s-queue")).to_be_visible()
    # Back while the prompt is still visible must dismiss just that prompt.
    search()
    expect(l("#ask-dialog")).to_be_visible()
    p.go_back()
    expect(l("#s-queue")).to_be_visible()
    expect(l("#ask-dialog")).to_be_hidden()
    assert raw() == saved
    p.go_forward()
    expect(l("#s-composer")).to_be_visible()
    hit(btn)
    hit(l("#ask-ok"))
    expect_time("2027-01-05", "09:30")
    expect(l("#tz-hint")).to_contain_text("09:30")
    assert raw("sm-posts") == before
    p.reload()
    expect_time("2027-01-05", "09:30")
    expect(l("#p-comment")).to_have_value("Do not replace this")
    hit(l("#add-post-btn"))
    hit(l(nav + ' [data-s="queue"]'))
    p.reload()
    row = l("#posts .item").filter(has_text="Check the exact instant")
    expect(row).to_have_count(1)
    expect(row).to_contain_text("09:30")
    expect(row).to_contain_text("America/New_York")
    queued = raw("sm-posts")
    hit(row.get_by_role("button", name="Edit", exact=True))
    independent = raw()
    l("#p-date").fill("2027-07-07")
    hit(l(nav + ' [data-s="dashboard"]'))
    search()
    expect(l("#ask-msg")).to_contain_text("2027-07-07 10:30")
    hit(l("#ask-ok"))
    expect_time("2027-07-07", "10:30")
    expect(l("#add-post-btn")).to_have_text("Save changes")
    assert raw("sm-posts") == queued and raw() == independent
    hit(l("#cancel-edit"))
    hit(l("#ask-ok"))
    l("#p-platform").select_option("LinkedIn Page")
    l("#p-account").select_option("@fixture_page")
    l("#p-tz").select_option("America/Los_Angeles")
    l("#p-text").fill("Check a cross-day suggestion")
    hit(btn)
    # Tuesday at 10:00 in Karachi is Monday at 21:00 in Los Angeles.
    expect(l("#ask-msg")).to_contain_text("2027-01-04 21:00")
    expect(l("#ask-msg")).to_contain_text("2027-01-05 10:00")
    hit(l("#ask-ok"))
    expect_time("2027-01-04", "21:00")

    # A different tab changes the draft during review.
    l("#p-time").fill("16:45")
    hit(btn)
    sibling = ctx.new_page()
    sibling.goto(HOME + "#composer")
    sibling.locator("#p-text").fill("Newer Personal draft")
    latest = raw()
    assert json.loads(latest)["text"] == "Newer Personal draft"
    hit(l("#ask-ok"))
    expect_time("2027-01-04", "16:45")
    assert raw() == latest and raw("sm-posts") == queued
    expect(l("#draft-conflict")).to_be_visible()
    assert not traffic and not errors, (traffic, errors)
    print(width, "PASS locked search, review/cancel, Back/Forward, DST, Queue, edit, date crossing and second-tab guard", flush=True)
    ctx.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        cfg = {"executable_path": os.getenv("CHROMIUM_PATH"), "args": ["--no-sandbox"]}
        if LIVE:
            cfg["proxy"] = {"server": os.environ["HTTPS_PROXY"]}
            cfg["args"].append("--ignore-certificate-errors")
        b = pw.chromium.launch(**cfg)
        for w in (320, 390, 1440):
            exercise(b, w)
        b.close()
