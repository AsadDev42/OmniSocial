"""Deleting a local outreach record requires consent and never overwrites a newer tab."""
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://outreach-delete.test/"
TARGET = "@fixture_scope"
OTHER = "@fixture_scope_more"
SENDER = "@fixture_sender_a"
SECOND_SENDER = "@fixture_sender_b"


def row(id, brand, sender):
    return dict(id=id, brand=brand, **{"from": sender}, date="2026-12-09", status="closed",
                statusDate="2026-12-12", statusDates={"sent": "2026-12-09", "closed": "2026-12-12"},
                note=f"Note for {brand}", website_issue="Synthetic issue", reply="No thanks",
                next_action="No follow-up")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (390, 1440):
        touch = width == 390
        context = browser.new_context(viewport={"width":width, "height":900}, is_mobile=touch,
                                      has_touch=touch, service_workers="block")
        traffic = []

        def serve(route):
            request = route.request
            url = urlsplit(request.url)
            if not request.url.startswith(BASE) or request.method != "GET" or url.path.startswith("/api/"):
                traffic.append((request.method, request.url))
                return route.abort()
            p = ROOT / (url.path.strip("/") or "index.html")
            return route.fulfill(path=p) if p.is_file() else route.fulfill(status=404)

        context.route("**/*", serve)
        page = context.new_page()
        page.set_default_timeout(4500)
        page.clock.set_fixed_time(datetime(2026, 12, 16, 14, tzinfo=timezone.utc))
        page.goto(BASE + "#outreach")
        page.evaluate("""rows => {
            localStorage.setItem("sm-outreach", JSON.stringify(rows));
            localStorage.setItem("sm-outreach-opt-outs", JSON.stringify([{brand: rows[0].brand}]));
        }""", [row(1,TARGET,SENDER), row(2,OTHER,SECOND_SENDER)])
        page.reload()
        raw = lambda: page.evaluate('localStorage.getItem("sm-outreach")')
        active = lambda brand, p=page: p.locator("#outreach-list .item").filter(
            has=p.get_by_text(brand, exact=True))
        first = active(TARGET)
        second = active(OTHER)
        expect(first).to_be_visible()
        start = raw()

        def hit(control):
            if touch:
                control.tap()
            else:
                control.focus()
                control.press("Enter")

        def confirm(target=first):
            hit(target.get_by_role("button", name="Delete", exact=True))
            expect(page.locator("#ask-dialog")).to_be_visible()
            expect(page.locator("#ask-cancel")).to_be_focused()
            expect(page.locator("#ask-ok")).to_have_text("Delete")

        page.locator("#o-search").fill(TARGET)
        confirm()
        expect(page.locator("#ask-msg")).to_contain_text(f"{TARGET} ({SENDER})")
        expect(page.locator("#ask-msg")).to_contain_text("do-not-contact")
        expect(page.locator("#ask-msg")).not_to_contain_text(OTHER)
        assert raw() == start
        if touch:
            hit(page.locator("#ask-cancel"))
        else:
            page.keyboard.press("Enter")
        expect(page.locator("#ask-dialog")).to_be_hidden()
        assert raw() == start
        expect(first).to_be_visible()
        expect(second).to_be_visible()

        confirm()
        hit(page.locator("#ask-ok"))
        expect(first).to_have_count(0)
        expect(second).to_be_visible()
        assert page.evaluate('JSON.parse(localStorage.getItem("sm-outreach"))') == [row(2,OTHER,SECOND_SENDER)]
        assert page.evaluate('JSON.parse(localStorage.getItem("sm-outreach-opt-outs"))')[0]["brand"] == TARGET
        hit(page.locator("#toast").get_by_role("button", name="Undo"))
        expect(first).to_be_visible()
        page.reload()
        expect(first).to_contain_text(f"Note for {TARGET}")
        expect(first).to_contain_text("Do not contact")
        assert raw() == start

        other = context.new_page()
        other.clock.set_fixed_time(datetime(2026, 12, 16, 14, tzinfo=timezone.utc))
        other.goto(BASE + "#outreach")

        def change_date(brand, date):
            active(brand, other).get_by_role("button", name="Change message date").click()
            other.locator("#ask-input").fill(date)
            other.locator("#ask-ok").click()
            expect(active(brand, other)).to_contain_text(f"DM: {date}")

        confirm()
        change_date(TARGET, "2026-12-08")
        changed = raw()
        hit(page.locator("#ask-ok"))
        expect(page.locator("#toast")).to_contain_text("Reload Outreach")
        assert raw() == changed
        page.reload()
        expect(first).to_contain_text("DM: 2026-12-08")

        confirm()
        hit(page.locator("#ask-ok"))
        expect(first).to_have_count(0)
        other.reload()
        change_date(OTHER, "2026-12-07")
        changed = raw()
        hit(page.locator("#toast").get_by_role("button", name="Undo"))
        expect(page.locator("#toast")).to_contain_text("Reload Outreach")
        assert raw() == changed
        page.reload()
        expect(first).to_have_count(0)
        expect(second).to_contain_text("DM: 2026-12-07")
        assert not traffic, traffic
        print(width, "PASS scoped safe-default confirmation, cancel/no write, Undo/reload, opt-out, stale delete and stale Undo", flush=True)
        context.close()
    browser.close()
