"""Calendar status is visible and accessible on each individual post."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://calendar-chip-status.test/"
DAY = "2027-03-13"
NEXT = "2027-03-14"
OTHER = "2027-03-15"
ROWS = [
    (101, "Fruit delivery", "Posted", DAY, "Threads", "@calendar_qa", "00:15"),
    (102, "Coffee recipe", "Ready", DAY, "Threads", "@calendar_qa", "01:30"),
    (103, "Studio photos", "Draft", DAY, "Threads", "@calendar_qa", "02:30"),
    (104, "Market listing", "In review", NEXT, "Google Business Profile", "@listing_qa", "04:30"),
    (105, "Other day only", "Draft", OTHER, "Threads", "@calendar_qa", "05:30"),
]
SEED = {
    "sm-onboard-manual": 1,
    "sm-accounts-list": [
        {"name": "Threads", "user": "@calendar_qa"},
        {"name": "Google Business Profile", "user": "@listing_qa"},
    ],
    "sm-posts": [
        dict(id=id, text=title, status="review" if state == "In review" else state.lower(),
             date=day, platform=platform, account=handle, time=time, timezone="Asia/Karachi")
        for id, title, state, day, platform, handle, time in ROWS
    ],
}


def run(browser, width, theme):
    mobile = width < 500
    context = browser.new_context(
        viewport={"width": width, "height": 900}, is_mobile=mobile, has_touch=mobile,
        reduced_motion="reduce", forced_colors="active" if theme == "dark" else "none",
    )
    unexpected = []

    def serve(route):
        req = route.request
        if req.method != "GET" or not req.url.startswith(BASE) or urlsplit(req.url).path.startswith("/api/"):
            unexpected.append((req.method, req.url))
            return route.abort()
        file = ROOT / (urlsplit(req.url).path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)

    context.route("**/*", serve)
    seed = dict(SEED, **{"sm-theme": theme, "sm-theme-version": "2"})
    context.add_init_script("if (window===top) for (const [k,v] of Object.entries(" + json.dumps(seed)
                            + ")) if (localStorage.getItem(k)===null) "
                              "localStorage.setItem(k,typeof v==='string' ? v:JSON.stringify(v));")
    page = context.new_page()
    page.on("pageerror", lambda error: unexpected.append(str(error)))
    page.clock.set_fixed_time(datetime(2027, 3, 12, 20, tzinfo=timezone.utc))
    page.set_default_timeout(5000)
    loc = page.locator

    def activate(control):
        if mobile:
            control.tap()
        else:
            control.press("Enter")

    def card(id):
        return loc(f'#cal .day-post[data-post-id="{id}"]')

    def valid_cards():
        for id, title, state, day, platform, _, time in ROWS[:4]:
            button = card(id)
            state_text = button.locator(".cal-post-state")
            expect(button).to_be_visible()
            expect(state_text).to_be_visible()
            expect(state_text).to_have_text(state)
            expect(button).to_have_accessible_name(f"Open {platform} post: {title} · {state} · {time} · Asia/Karachi (UTC+05:00)")
            assert state_text.evaluate("""el => {
                const line = el.parentElement.getBoundingClientRect();
                const text = el.getBoundingClientRect();
                return text.width > 0 && text.left >= line.left && text.right <= line.right;
            }"""), (width, id, state, "status clipped")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width

    page.goto(BASE + "#calendar")
    expect(loc("html")).to_have_attribute("data-theme", theme)
    expect(loc("#cal")).to_have_class("cal month")
    if mobile:
        expect(card(101)).to_be_hidden()  # Phone Month intentionally uses a day summary.
        summary = loc(f'#cal .day[data-date="{DAY}"] .month-summary')
        expect(summary).to_have_accessible_name(f"{DAY}, today, 3 posts, 1 Posted, 1 Ready, 1 Draft. View posts in queue")
        activate(summary)
        expect(loc("#s-queue")).to_be_visible()
        expect(loc("#q-day-scope")).to_contain_text(DAY)
        expect(loc("#posts .item")).to_have_count(3)
        expect(loc("#posts")).not_to_contain_text("Other day only")
        activate(loc('#bottomnav [data-s="calendar"]'))
    else:
        valid_cards()

    activate(loc("#cal-view-week"))
    expect(loc("#cal")).to_have_class("cal week")
    valid_cards()
    assert page.evaluate("JSON.parse(localStorage.getItem('sm-posts')).length") == 5
    activate(card(104))
    expect(loc("#s-composer")).to_be_visible()
    expect(loc("#p-text")).to_have_value("Market listing")
    expect(loc("#p-status")).to_have_value("review")
    expect(loc("#p-date")).to_have_value(NEXT)
    expect(loc("#p-platform")).to_have_value("Google Business Profile")
    assert not unexpected, unexpected
    print(width, theme, "PASS Draft/Ready/Posted/In review visible, unclipped and named; real exact Queue/Compose handoffs, no provider requests", flush=True)
    context.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        for theme in ("light", "dark"):
            run(browser, width, theme)
    browser.close()
