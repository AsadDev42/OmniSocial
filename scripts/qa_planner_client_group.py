"""Product QA: client scope must be applied before the native count and row cap."""
import json
import os

from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

BASE = "http://127.0.0.1:8937/"
DAY = "2026-12-16"
first = dict(platform="Instagram", account="@fictional", date=DAY, time="08:00", status="draft")
outside = [dict(first, id=i, text=f"Other group {i}", customer_id="outside") for i in range(1, 206)]
inside = [dict(first, id=300+i, text=f"Selected group {i}", time=f"10:0{i}", customer_id="inside")
          for i in range(6)]
posts = outside + inside + [
    dict(inside[0], id=401, status="posted", text="Wrong status"),
    dict(inside[0], id=402, platform="YouTube", text="Wrong platform"),
    dict(outside[0], id=403, date="", text="Unscheduled outsider"),
]
seed = {"sm-posts": posts, "sm-client-groups": [
    {"id": "inside", "name": "Sample Group A"}, {"id": "outside", "name": "Sample Group B"},
    {"id": "empty", "name": "Sample Empty Group"},
]}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        ctx, p, act, go, open_day, traffic, writes = browser_fixture(browser, BASE, width, seed)
        l = p.locator
        p.goto(BASE + "#calendar")
        before = p.evaluate("localStorage.getItem('sm-posts')")
        # Filter changes are in-memory only.
        l("#au-cal-client-filter").select_option("inside")
        l("#cal-platform").select_option("Instagram")
        l("#cal-status").select_option("draft")
        expect(l("#cal-summary")).to_contain_text("6 scheduled posts")
        expect(l("#cal-unscheduled")).to_be_hidden()
        cell = l(f'#cal .day[data-date="{DAY}"]')
        chips = cell.locator(".day-post[data-post-id]")
        assert chips.evaluate_all("(nodes) => nodes.map(n => +n.dataset.postId)") == [300, 301, 302]
        act(l("#cal-view-week"))
        expect(chips).to_have_count(5)
        expect(cell.locator(".day-more")).to_contain_text("1 more")
        act(l("#cal-view-day"))
        expect(l("#cal-day-panel .au-day-card")).to_have_count(6)
        expect(l("#cal-day-panel")).not_to_contain_text("Wrong status")
        expect(l("#cal-day-panel")).not_to_contain_text("Wrong platform")
        act(l("#cal-view-list"))
        expect(l("#cal-list-panel .au-cal-list-row")).to_have_count(6)
        act(l("#cal-view-month"))
        open_day(DAY)
        cards = l("#posts .item[data-post-id]")
        expect(cards).to_have_count(6)
        expect(l("#q-count")).to_contain_text("6 matching posts")
        expect(l("#au-queue-client-banner")).to_contain_text("Sample Group A")
        assert cards.evaluate_all("(nodes) => nodes.map(n => +n.dataset.postId)") == list(range(300, 306))
        cards.first.locator(".pick").check()
        expect(l("#bulkbar")).to_contain_text("1 post selected")
        act(l("#au-queue-client-banner").get_by_role("button",name="Clear client filter"))
        expect(l("#q-count")).to_contain_text("Showing 200 of 211 matching posts")
        expect(l("#bulkbar")).to_be_hidden()
        p.go_back()
        expect(l("#s-calendar")).to_be_visible()
        l("#au-cal-client-filter").select_option("empty")
        expect(l("#cal-summary")).to_contain_text("0 scheduled posts")
        go("queue")
        expect(l("#q-count")).to_contain_text("0 matching posts")
        expect(l("#posts")).to_contain_text("No results match these filters")
        # A direct receipt should not inherit the empty client filter.
        p.evaluate("location.hash = '#queue?post=300'")
        expect(cards).to_have_count(1)
        expect(cards.first).to_contain_text("Selected group 0")
        expect(l("#au-queue-client-banner")).to_be_hidden()
        assert json.loads(p.evaluate("localStorage.getItem('sm-posts')")) == json.loads(before)
        assert not traffic and not writes
        print(width, "PASS client counts in four Calendar views; Queue cap, clear selection, empty and exact receipt")
        ctx.close()
    browser.close()
