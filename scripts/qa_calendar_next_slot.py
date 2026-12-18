"""Calendar and Compose resolve the same exact Personal posting slots."""
import os
from datetime import datetime, timezone
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

BASE = "http://127.0.0.1:8937/"
CLOCK = datetime(2027, 1, 4, 13, tzinfo=timezone.utc)
TZ = "America/New_York"

def trial(browser, width):
    def post(id, account, text, date="", time="09:00", timezone=TZ):
        return dict(id=id, account=account, text=text, date=date, time=time,
                    timezone=timezone, status="draft", platform="Instagram")
    alpha = "@slot_alpha"
    beta = "@slot_beta"
    seed = {"sm-onboard-manual": 1, "sm-queue-slots": ["11:00"],
            "sm-accounts-list": [{"name": "Instagram — Alpha", "user": alpha},
                                 {"name": "Instagram — Beta", "user": beta}],
            "sm-account-queue-times": [
                {"platform": "Instagram", "account": alpha, "slots": ["12:00"],
                 "days": [2], "daySlots": {"2": ["10:00", "14:00"]}},
                {"platform": "Instagram", "account": beta, "slots": ["11:00"], "days": [1]}],
            "sm-posts": [
                post(20, alpha, "Exact slot draft"),
                post(21, alpha, "Own reserved cross-zone equivalent", "2027-01-05", "15:00", "UTC"),
                post(22, beta, "Other account same instant", "2027-01-05", "14:00"),
                post(23, beta, "Fully occupied slots"),
                post(24, beta, "Beta reserved one", "2027-01-04", "11:00"),
                post(25, beta, "Beta reserved two", "2027-01-11", "11:00"),
                post(26, beta, "Beta reserved three", "2027-01-18", "11:00")]}
    context, p, act, _, _, traffic, writes = browser_fixture(browser, BASE, width, seed)
    p.clock.set_fixed_time(CLOCK)
    loc = p.locator
    try:
        p.goto(BASE + "#calendar")
        if loc("#entry-manual").is_visible():
            act(loc("#entry-manual"))
            p.goto(BASE + "#calendar")
        record = lambda id: p.evaluate("(id)=>JSON.parse(localStorage.getItem('sm-posts')).find(p=>p.id===id)", id)
        exact = lambda row: {k: row.get(k) for k in (
            "id", "account", "text", "date", "time", "timezone", "status", "platform")}
        original = [exact(record(id)) for id in range(20, 27)]
        act(loc('#cal-unscheduled [data-post-id="20"]').get_by_role("button", name="Next slot"))
        expect(loc("#toast")).to_contain_text("2027-01-05 at 14:00")
        actual = record(20)
        assert (actual["date"], actual["time"], actual["status"]) == ("2027-01-05", "14:00", "draft")
        assert [exact(record(id)) for id in range(21, 27)] == original[1:]
        act(loc("#toast").get_by_role("button", name="Undo"))
        assert [exact(record(id)) for id in range(20, 27)] == original
        act(loc('#cal-unscheduled [data-post-id="23"]').get_by_role("button", name="Next slot"))
        expect(loc("#toast")).to_contain_text("No open slot was found")
        assert [exact(record(id)) for id in range(20, 27)] == original
        act(loc('#cal-unscheduled [data-post-id="20"]').get_by_role("button", name="Edit", exact=True))
        expect(loc("#p-account")).to_have_value(alpha)
        act(loc("#queue-slot-btn"))
        expect(loc("#p-date")).to_have_value("2027-01-05")
        expect(loc("#p-time")).to_have_value("14:00")
        assert [exact(record(id)) for id in range(20, 27)] == original
        p.go_back()
        expect(loc("#s-calendar")).to_be_visible()
        settings_tab = context.new_page()
        settings_tab.goto(BASE + "#settings")
        settings_tab.get_by_label("Posting schedule").select_option(label="Instagram · " + alpha)
        settings_tab.locator("#slot-day-2").fill("15:45")
        settings_tab.get_by_role("button", name="Save time slots").click()
        expect(settings_tab.locator("#slot-day-2")).to_have_value("15:45")
        act(loc('#cal-unscheduled [data-post-id="20"]').get_by_role("button", name="Next slot"))
        expect(loc("#toast")).to_contain_text("2027-01-05 at 15:45")
        p.reload()
        updated = exact(record(20))
        assert updated == {**original[0], "date": "2027-01-05", "time": "15:45"}
        assert [exact(record(id)) for id in range(21, 27)] == original[1:]
        assert not traffic and not writes
        print(width, "PASS exact weekday/override, zoned collision, account separation, exact Undo, no-slot no-write, Compose parity")
    finally:
        context.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
        for w in (320, 390, 1440):
            trial(b, w)
        b.close()
