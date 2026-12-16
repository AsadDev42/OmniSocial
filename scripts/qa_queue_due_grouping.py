"""Queue separates elapsed Ready schedules from publication history and drafts."""
from datetime import datetime, timezone
import json
import os
import re
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8794/"
NOW = datetime(2026, 12, 15, 23, tzinfo=timezone.utc)


def post(id_, status, date, caption, time="09:10", tz="Asia/Karachi", platform="Instagram"):
    return dict(id=id_, platform=platform, account="@queue_fixture", status=status, date=date,
                text=caption, time=time, timezone=tz)


def verify(browser, width):
    ctx = browser.new_context(viewport={"width": width, "height": 930}, timezone_id="America/New_York",
                              is_mobile=width <= 390, has_touch=width <= 390, service_workers="block")
    traffic = []

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != "localhost:8794" or url.path.startswith("/api/"):
            traffic.append(route.request.url)
            return route.abort()
        path = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    rows = [
        post(101, "posted", "2026-12-14", "Publication history"),
        post(102, "ready", "2026-12-14", "Missed ready schedule"),
        post(103, "draft", "2026-12-14", "Unfinished"),
        post(104, "review", "2026-12-13", "Review marker"),
        post(105, "ready", "2026-12-16", "Tomorrow in New York", time="12:20", tz="America/New_York"),
        post(106, "draft", "2026-12-16", "Today in Karachi", time="12:20"),
        post(107, "draft", "", "Undated draft"),
        post(108, "ready", "2026-12-14", "Not a feed post", platform="WhatsApp Business"),
        post(109, "ready", "2026-11-01", "Ambiguous schedule", time="01:30", tz="America/New_York"),
    ]
    seed = {"sm-posts": rows, "sm-accounts-list": [dict(name="Instagram", user="@queue_fixture")]}
    ctx.add_init_script("for (const [key, value] of Object.entries(" + json.dumps(seed) + "))"
                        "if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));")
    page = ctx.new_page()
    page.set_default_timeout(6000)
    page.clock.set_fixed_time(NOW)
    page.goto(BASE + "#queue")
    loc = page.locator
    card = lambda id_: loc(f'#posts .item[data-post-id="{id_}"]')
    group = lambda id_: card(id_).locator("xpath=preceding-sibling::div[contains(@class,'daygroup')][1]")

    expect(group(102)).to_have_text("Overdue1 post")
    expect(card(102).locator(".badge.due")).to_have_text("Overdue")
    for number in (101, 103, 104, 105, 106, 108, 109):
        expect(card(number).locator(".badge").get_by_text("Overdue", exact=True)).to_have_count(0)
        expect(group(number)).not_to_contain_text("Overdue")
    expect(group(101)).to_contain_text("Monday, December 14")
    expect(group(105)).not_to_contain_text("Today")
    expect(group(106)).not_to_contain_text("Tomorrow")
    expect(group(107)).to_contain_text("No date")
    expect(card(109).locator(".badge.due")).to_have_text("Schedule needs review")

    if not loc("#q-chips").is_visible():
        loc("#q-filter-toggle").click()
    loc('[data-q-status="posted"]').click()
    expect(loc("#posts .item")).to_have_count(1)
    expect(card(101).locator(".badge.posted")).to_have_text("Posted · recorded locally")
    expect(group(101)).not_to_contain_text("Overdue")
    loc('[data-q-status="review"]').click()
    expect(loc("#posts .item")).to_have_count(1)
    expect(card(104).locator(".badge.review")).to_have_text("In review")
    expect(group(104)).not_to_contain_text("Overdue")
    loc('[data-q-status=""]').click()

    # Existing publication confirmation still defaults to Cancel and never fires a request.
    card(102).get_by_role("button", name="Mark as posted", exact=True).click()
    expect(loc("#ask-msg")).to_contain_text("only records the status in OmniSocial")
    expect(loc("#ask-cancel")).to_be_focused()
    loc("#ask-ok").click()
    page.reload()
    expect(card(102).locator(".badge.posted")).to_have_text("Posted · recorded locally")
    expect(group(102)).not_to_contain_text("Overdue")
    expect(loc("#posts .daygroup").filter(has_text="Overdue")).to_have_count(0)
    card(102).get_by_role("button", name="Edit", exact=True).click()
    expect(loc("#p-text")).to_have_value("Missed ready schedule")
    expect(loc("#p-status")).to_have_value("posted")
    expect(loc("#p-date")).to_have_value("2026-12-14")

    nav = "#bottomnav" if width <= 390 else "#nav"
    loc(nav + " [data-s=calendar]").click()
    expect(loc('.day[data-date="2026-12-14"] .daybtn')).to_have_attribute("aria-label", re.compile("2 Posted"))
    assert not traffic, traffic
    print(f"{width} PASS date groups, status filters, record publication, reload, edit, Calendar", flush=True)
    ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        verify(browser, width)
    browser.close()
