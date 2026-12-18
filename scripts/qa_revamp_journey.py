"""Exercise a new personal post through entry, reload, Queue, Month and Week."""
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
import os

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
base = "http://localhost:8887/"

def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != "localhost:8887":
        return route.abort()
    path = root / (url.path.strip("/") or "index.html")
    return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (390, 1440):
        c = browser.new_context(viewport={"width": width, "height": 880},
                                has_touch=width < 761, service_workers="block")
        c.route("**/*", serve)
        pg = c.new_page()
        pg.clock.set_fixed_time(datetime(2027, 1, 4, 8, tzinfo=timezone.utc))
        pg.goto(base + "#dashboard")
        if width >= 761:
            pg.get_by_role("button", name="Collapse sidebar").click()
            expect(pg.get_by_role("navigation", name="Workspace sections").get_by_role("button", name="WhatsApp")).to_be_visible()
            pg.reload()
            expect(pg.get_by_role("button", name="Expand sidebar")).to_be_visible()
            assert pg.locator(".app-sidebar").evaluate("e=>e.getBoundingClientRect().width") <= 70
            pg.get_by_role("button", name="Expand sidebar").click()
        expect(pg.locator("#s-entry")).to_be_visible()
        pg.get_by_role("button", name="Plan on this device", exact=True).click()
        pg.goto(base + "#accounts")
        expect(pg.locator("#accounts-list")).to_contain_text("No accounts yet")
        pg.locator("#add-account-btn").click()
        pg.locator("#qa-platform").select_option("Instagram")
        pg.locator("#qa-handle").fill("@fixture_revamp")
        pg.get_by_role("button", name="Save account", exact=True).click()
        expect(pg.locator("#accounts-list")).to_contain_text("@fixture_revamp")
        pg.goto(base + "#dashboard")
        pg.get_by_role("button", name="New post", exact=True).click()
        caption = "Studio review exact draft from the actual composer"
        pg.locator("#p-text").fill(caption)
        pg.locator("#p-date").fill("2027-01-06")
        pg.locator("#p-time").fill("18:25")
        pg.locator("#p-tz").select_option("UTC")
        account = pg.locator("#p-account").input_value()
        assert account=="@fixture_revamp"
        if width < 761:
            pg.get_by_role("button", name="Skip to review").click()
            expect(pg.locator("#composer-review-title")).to_be_focused()
        pg.locator("#add-post-btn").click()
        page_posts = pg.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
        assert len(page_posts) == 1
        record = page_posts[0]
        assert [record[x] for x in ("text", "date", "time", "timezone", "account", "status")] == [
            caption, "2027-01-06", "18:25", "UTC", account, "draft"]
        pg.goto(base + "#queue")
        pg.reload()
        queue = pg.locator(f'#posts [data-post-id="{record["id"]}"]')
        expect(queue).to_contain_text(caption)
        pg.goto(base + "#calendar")
        month = pg.locator('#cal .day[data-date="2027-01-06"]')
        month_action = month.locator(".month-summary" if width < 761 else ".daybtn")
        expect(month_action).to_have_attribute(
            "aria-label", "2027-01-06, 1 post, 1 Draft. " + ("View posts in queue" if width < 761 else "Create a post"))
        if width < 761:
            month_action.click()
            expect(queue).to_contain_text(caption)
            expect(pg.locator("#q-day-scope")).to_contain_text("2027-01-06")
            pg.goto(base + "#calendar")
        pg.locator("#cal-view-week").click()
        card = pg.locator(f'#cal [data-act="openCalPost"][data-post-id="{record["id"]}"]')
        expect(card).to_be_visible()
        card.click()
        expect(pg.locator("#p-text")).to_have_value(caption)
        expect(pg.locator("#p-date")).to_have_value("2027-01-06")
        expect(pg.locator("#p-time")).to_have_value("18:25")
        expect(pg.locator("#p-account")).to_have_value(account)
        expect(pg.locator("#p-status")).to_have_value("draft")
        pg.goto(base + "#team")
        expect(pg.get_by_role("button", name="Sign in to the server", exact=True)).to_be_visible()
        expect(pg.get_by_role("button", name="Create workspace", exact=True)).to_have_count(0)
        expect(pg.get_by_role("button", name="Create invitation link", exact=True)).to_have_count(0)
        pg.get_by_role("button", name="Add local assignee", exact=True).click()
        expect(pg.locator("#emp-name")).to_be_visible()
        pg.locator("#emp-name").fill("Synthetic review assignee")
        pg.locator("#emp-save").click()
        expect(pg.locator("#emp-list")).to_contain_text("Synthetic review assignee")
        pg.reload()
        expect(pg.locator("#emp-list")).to_contain_text("Synthetic review assignee")
        print(f"{width}px new draft survives reload; exact Queue → Month → Week handoff; local Teammate saved", flush=True)
        c.close()
