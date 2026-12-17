"""Actual Overview, Calendar, scoped Queue and Compose journeys: no network writes."""
import os

from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import CLOCK, browser_fixture

BASE = "http://127.0.0.1:8937/"
DAY = "2027-01-22"
FILTERS = ("#cal-workspace", "#cal-platform", "#cal-status")
VALUES = ("personal", "TikTok", "draft")
POST = {"id": 110, "platform": "TikTok", "account": "@qa_south", "date": DAY,
        "time": "11:30", "timezone": "America/New_York", "status": "draft",
        "text": "Exact preview for the winter shoot", "comment": "Fictional first comment"}
SEED = {"sm-posts": [POST, dict(POST, id=111, platform="Instagram", text="Other channel"),
                     dict(POST, id=112, status="ready", text="Ready is not published"),
                     dict(POST, id=113, date="2027-01-23", text="Other day")],
        "sm-accounts-list": [{"name": n, "user": "@qa_south"} for n in ("TikTok", "Instagram")]}


def exercise(browser, width, mode):
    context, p, act, go, _, traffic, writes = browser_fixture(browser, BASE, width, SEED)
    p.set_default_timeout(8000)
    loc = p.locator
    row = loc('#posts .item[data-post-id="110"]')
    cell = loc(f'#cal .day[data-date="{DAY}"]')

    def calendar(period):
        expect(loc("#cal-title")).to_contain_text(period)
        expect(loc("#cal-view-" + mode)).to_have_attribute("aria-pressed", "true")
        for selector, value in zip(FILTERS, VALUES):
            expect(loc(selector)).to_have_value(value)

    def compose():
        for selector, value in (("#p-text", POST["text"]), ("#p-date", DAY), ("#p-platform", "TikTok"),
                                ("#p-status", "draft"), ("#p-time", "11:30"),
                                ("#p-tz", "America/New_York"), ("#p-comment", POST["comment"])):
            expect(loc(selector)).to_have_value(value)
        assert p.evaluate("innerWidth===document.documentElement.scrollWidth")

    def queue(text=POST["text"]):
        expect(loc("#q-day-scope")).to_contain_text(DAY + " · Personal posts · TikTok · Draft")
        expect(loc("#posts .item[data-post-id]")).to_have_count(1)
        expect(row).to_contain_text(text)
        expect(row).to_contain_text("Draft")

    def records():
        return p.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")

    try:
        p.goto(BASE + "#dashboard")
        if loc("#entry-manual").is_visible():
            act(loc("#entry-manual"))
        expect(loc("#dash-next")).to_contain_text(POST["text"])
        go("calendar")
        act(loc("#cal-next"))
        for selector, value in zip(FILTERS, VALUES):
            loc(selector).select_option(value)
        original = records()
        history_size = p.evaluate("history.length")

        if mode == "month":
            calendar("January 2027")
            target = cell.locator(".month-summary")
            expect(target).to_have_accessible_name(DAY + ", 1 post, 1 Draft. View posts in queue")
            act(target)
            assert p.evaluate("history.length") == history_size + 1
            queue()
            act(row.get_by_role("button", name="Edit", exact=True))
            assert p.evaluate("history.length") == history_size + 2
            compose()
            revised = "Revised fictional winter shoot"
            loc("#p-text").fill(revised)
            act(loc("#add-post-btn"))
            expect(loc("#toast")).to_contain_text("Post updated")
            p.go_back()
            queue(revised)
            p.reload()
            queue(revised)
            p.go_back()
            calendar("January 2027")
            expect(target).to_be_focused()
            p.go_forward()
            queue(revised)
            p.go_back()
            calendar("January 2027")
            expect(target).to_be_focused()
            actual = {post["id"]: post for post in records()}
            assert len(actual) == len(original)
            for saved in original:
                for key, old in saved.items():
                    assert actual[saved["id"]][key] == (revised if saved["id"] == 110 and key == "text" else old)
            selector, value = ("#cal-platform", "Instagram") if width == 320 else ("#cal-workspace", "")
            loc(selector).select_option(value)
            assert p.evaluate("!history.state?.omniCalendar")
            p.reload()
            expect(loc("#cal-title")).to_contain_text("December 2026")
            expect(loc("#cal-platform")).to_have_value("")
        else:
            act(loc("#cal-view-week"))
            for _ in range(3):
                act(loc("#cal-next"))
            calendar("January 18 to January 24, 2027")
            target = cell.locator('button[data-post-id="110"]')
            expect(target).to_contain_text("Draft")
            act(target)
            assert p.evaluate("history.length") == history_size + 1
            compose()
            p.go_back()
            calendar("January 18 to January 24, 2027")
            expect(target).to_be_focused()
            p.reload()
            calendar("January 18 to January 24, 2027")
            expect(target).to_be_visible()
            if width == 1440:
                act(loc("#cal-next"))
                calendar("January 25 to January 31, 2027")
                assert p.evaluate("!history.state?.omniCalendar")
            act(loc("#cal-view-day"))
            expect(loc("#cal-day-panel")).to_be_visible()
            expect(loc("#cal")).to_be_hidden()
            assert p.evaluate("!history.state?.omniCalendar")
            assert records() == original

        expect(loc("#s-calendar")).to_be_visible()
        assert p.url == BASE + "#calendar"
        assert p.evaluate("!JSON.stringify(history.state).includes('@qa_south')")
        fresh = context.new_page()
        fresh.clock.set_fixed_time(CLOCK)
        fresh.goto(BASE + "#calendar")
        expect(fresh.locator("#cal-title")).to_contain_text("December 2026")
        expect(fresh.locator("#cal-view-month")).to_have_attribute("aria-pressed", "true")
        for selector in FILTERS:
            expect(fresh.locator(selector)).to_have_value("")
        assert not traffic and not writes, (traffic, writes)
        print(width, mode, "PASS exact draft, Back/reload/focus, fresh defaults, no writes/provider requests", flush=True)
    finally:
        context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for case in ((320, "month"), (390, "month"), (390, "week"), (1440, "week")):
        exercise(browser, *case)
    browser.close()
