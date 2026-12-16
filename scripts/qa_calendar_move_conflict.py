"""Date validity, consistency, and two-tab protection on the real Calendar route."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8794/#"
NOW = datetime(2027, 1, 4, 12, tzinfo=timezone.utc)
PAST, ORIGINAL, NEXT = "2027-01-04", "2027-01-05", "2027-01-06"
ROWS = [dict(id=number, text=text, status=status, date=ORIGINAL, time="09:10",
             timezone="Asia/Karachi", platform="Instagram", account="@calendar_fixture")
        for number, text, status in [(101, "Ready card", "ready"), (102, "Draft card", "draft"),
                                     (103, "Sibling caption", "draft"), (104, "Published card", "posted")]]
ROWS[-1]["date"] = "2027-01-03"
SEED = {"sm-posts": ROWS, "sm-accounts-list": [{"name": "Instagram", "user": "@calendar_fixture"}]}


def run(browser, width, case):
    ctx = browser.new_context(viewport={"width": width, "height": 930}, timezone_id="America/Los_Angeles",
                              is_mobile=width < 500, has_touch=width < 500, service_workers="block")
    ctx.set_default_timeout(5000)
    traffic = []

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != "localhost:8794" or url.path.startswith("/api/"):
            traffic.append(route.request.url)
            return route.abort()
        path = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    ctx.add_init_script("for (const [key, value] of Object.entries(" + json.dumps(SEED) + "))"
                        "if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));")

    def tab(route):
        p = ctx.new_page()
        p.clock.set_fixed_time(NOW)
        p.goto(BASE + route)
        return p

    first, second = tab("calendar"), tab("queue")
    first.locator("#cal-view-week").click()
    rows = lambda: {r["id"]: r for r in second.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")}
    toast = first.locator("#toast")
    card = lambda number: first.locator(f'#cal [data-post-id="{number}"]')
    day = lambda date: first.locator(f'#cal [data-date="{date}"]')

    def move(number, date):
        expect(card(number)).to_have_attribute("draggable", "true")
        card(number).drag_to(day(date).locator(".daybtn"))

    def alter_sibling():
        second.reload()
        second.locator('#posts [data-post-id="103"] [data-act="editPost"]').click()
        second.locator("#p-text").fill("Saved elsewhere while Calendar was open")
        second.locator("#add-post-btn").click()
        expect(second.locator("#toast")).to_contain_text("Post updated")
        assert rows()[103]["text"] == "Saved elsewhere while Calendar was open"

    if case == "stale-confirm":
        move(101, PAST)
        expect(first.locator("#ask-msg")).to_contain_text("This time has passed")
        expect(first.locator("#ask-cancel")).to_be_focused()
        alter_sibling()
        latest = rows()
        first.locator("#ask-ok").click()
        assert rows() == latest, (case, [(i, r["date"], r["text"]) for i, r in rows().items()])
        expect(toast).to_contain_text("The Personal queue changed in another tab")
        expect(day(ORIGINAL).locator('[data-post-id="101"]')).to_be_visible()
    elif case == "stale-drop":
        alter_sibling()
        latest = rows()
        move(102, NEXT)
        assert rows() == latest
        expect(toast).to_contain_text("The Personal queue changed in another tab")
        expect(day(ORIGINAL).locator('[data-post-id="102"]')).to_be_visible()
    elif case == "stale-undo":
        move(102, NEXT)
        expect(toast).to_contain_text("Date moved")
        assert rows()[102]["date"] == NEXT
        alter_sibling()
        latest = rows()
        toast.get_by_role("button", name="Undo", exact=True).click()
        assert rows() == latest
        expect(toast).to_contain_text("Undo was not applied")
        expect(day(NEXT).locator('[data-post-id="102"]')).to_be_visible()
    elif case in {"blocked-read", "blocked-write"}:
        latest = rows()
        first.evaluate("""method => {
            const orig = Storage.prototype[method];
            Storage.prototype[method] = function (key, ...args) {
                if (key === 'sm-posts') throw new DOMException('Unavailable', 'SecurityError');
                return orig.call(this, key, ...args);
            };
        }""", "getItem" if case == "blocked-read" else "setItem")
        move(102, NEXT)
        assert rows() == latest
        expect(toast).to_contain_text("Could not check" if case == "blocked-read" else "Could not save.")
        expect(day(ORIGINAL).locator('[data-post-id="102"]')).to_be_visible()
    elif case == "normal":
        move(101, PAST)
        first.locator("#ask-cancel").click()
        assert rows()[101]["date"] == ORIGINAL
        move(101, PAST)
        first.locator("#ask-ok").click()
        saved = rows()[101]
        assert (saved["date"], saved["time"], saved["timezone"], saved["account"], saved["status"]) == (
            PAST, "09:10", "Asia/Karachi", "@calendar_fixture", "ready")
        toast.get_by_role("button", name="Undo", exact=True).click()
        assert rows()[101]["date"] == ORIGINAL
        move(102, NEXT)
        expect(day(NEXT).locator('[data-post-id="102"]')).to_be_visible()
        first.reload()
        expect(day(NEXT).locator('[data-post-id="102"]')).to_be_visible()
        first.goto(BASE + "queue")
        first.locator('#posts [data-post-id="102"] [data-act="editPost"]').click()
        expect(first.locator("#p-date")).to_have_value(NEXT)
        expect(first.locator("#p-status")).to_have_value("draft")
        expect(first.locator("#p-account")).to_have_value("@calendar_fixture")
    elif case == "mobile-edit":
        card(102).tap()
        expect(first.locator("#p-text")).to_have_value("Draft card")
        first.locator("#p-date").fill(NEXT)
        alter_sibling()
        latest = rows()
        first.locator("#add-post-btn").click()
        assert rows() == latest
        expect(first.locator("#p-error")).to_contain_text("Personal queue changed")
        assert first.locator("#p-date").input_value() == NEXT
        first.reload()
        first.goto(BASE + "calendar")
        first.locator("#cal-view-week").click()
        card(102).tap()
        first.locator("#p-date").fill(NEXT)
        first.locator("#add-post-btn").click()
        assert (rows()[102]["date"], rows()[103]["text"]) == (NEXT, latest[103]["text"])
    assert not traffic, traffic
    print(width, "PASS", case, flush=True)
    ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    cases = ("stale-confirm", "stale-drop", "stale-undo", "blocked-read", "blocked-write", "normal")
    only = os.environ.get("QA_CALENDAR_CASE")
    for case in ([only] if only else cases):
        run(browser, 1440, case)
    if not only:
        for width in (320, 390):
            run(browser, width, "mobile-edit")
    browser.close()
