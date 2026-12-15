"""Personal day-specific times through the visible Settings and Composer controls."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
live = os.getenv("OMNI_WEEKDAY_TIMES_LIVE")
url = live or "http://localhost:8981/"
key = "sm-account-queue-times"
seed = {
    "sm-queue-slots": ["22:00"],
    "sm-accounts-list": [
        {"name": "Instagram — Alpha", "user": "@qa_a"},
        {"name": "Instagram — Beta", "user": "@qa_b"},
    ],
    key: [{"platform": "Instagram", "account": "@qa_a", "slots": ["21:30"], "days": [1, 2]}],
    "sm-posts": [{"id": 15, "text": "Occupied Monday slot", "platform": "Instagram",
                  "account": "@qa_a", "status": "draft", "date": "2027-01-05",
                  "time": "03:00", "timezone": "UTC"}],
}


def serve(route):
    parsed = urlsplit(route.request.url)
    if parsed.netloc != urlsplit(url).netloc or route.request.method != "GET":
        return route.abort()
    if live:
        return route.continue_()
    file = root / (parsed.path.strip("/") or "index.html")
    return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)


def run(ctx, width):
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(40000 if live else 6000)
    # The browser is already on Tuesday, but the draft in New York is Monday at 21:00.
    page.clock.set_fixed_time(datetime(2027, 1, 5, 2, tzinfo=timezone.utc))
    page.add_init_script(f"""if(window===window.top&&!sessionStorage.getItem('seeded')){{
      for(const [k,v] of Object.entries({json.dumps(seed)})) localStorage.setItem(k,JSON.stringify(v));
      localStorage.setItem('sm-onboard-manual','1');
      sessionStorage.setItem('seeded','1');
    }}""")
    page.goto(url + "#settings", wait_until="domcontentloaded")
    scope = page.get_by_label("Posting schedule")
    days = page.get_by_role("group", name="Posting days")
    summary = days.locator("summary")
    monday = page.get_by_label("Monday times", exact=True)
    tuesday = page.get_by_label("Tuesday times", exact=True)
    save = page.get_by_role("button", name="Save time slots")
    account = page.locator("#p-account")
    zone = page.locator("#p-tz")
    hint = page.locator("#slot-hint")

    def stored():
        return page.evaluate("k => JSON.parse(localStorage.getItem(k))", key)

    def settings():
        if page.locator("#more-open").is_visible():
            page.locator("#more-open").click()
            page.locator('[data-more-section="settings"]').click()
        else:
            page.locator("#nav-settings").click()
        scope.select_option(label="Instagram · @qa_a")

    def compose():
        page.locator('button[data-s="composer"]:visible').click()
        account.select_option("@qa_a")
        zone.select_option("America/New_York")

    def suggest(date, time):
        page.get_by_role("button", name="Use the next open slot").click()
        expect(page.locator("#p-date")).to_have_value(date)
        expect(page.locator("#p-time")).to_have_value(time)
        expect(page.locator("#p-status")).to_have_value("draft")

    def restore(data):
        page.locator('input[data-act="importData"]').set_input_files(
            {"name": "weekdays.json", "mimeType": "application/json", "buffer": data})

    expect(days).not_to_be_visible()
    scope.select_option(label="Instagram · @qa_a")
    expect(page.locator("#slot-times")).to_have_value("21:30")
    summary.click()
    expect(monday).to_have_value("")
    expect(page.get_by_label("Wednesday times", exact=True)).not_to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    monday.fill("22:00, 25:00")
    summary.click()
    save.click()
    expect(monday).to_be_focused()
    expect(monday).to_have_attribute("aria-invalid", "true")
    assert stored() == seed[key]
    monday.fill("11 pm, 22:00, 23:00")
    tuesday.fill("07:20")
    page.evaluate("""k => {
        window.originalWrite=Storage.prototype.setItem;
        Storage.prototype.setItem=function(name,value){
          if(name===k) throw new DOMException('Synthetic only','QuotaExceededError');
          return originalWrite.call(this,name,value);
        };
    }""", key)
    save.click()
    expect(page.locator("#toast")).to_contain_text("Could not save")
    expect(monday).to_have_value("11 pm, 22:00, 23:00")
    assert stored() == seed[key]
    page.evaluate("() => {Storage.prototype.setItem=window.originalWrite;}")
    tuesday.press("Enter")
    expected = [{**seed[key][0], "daySlots": {"1": ["22:00", "23:00"], "2": ["07:20"]}}]
    assert stored() == expected
    page.reload(wait_until="domcontentloaded")
    scope.select_option(label="Instagram · @qa_a")
    if not monday.is_visible():
        summary.click()
    expect(monday).to_have_value("22:00, 23:00")
    expect(tuesday).to_have_value("07:20")
    with page.expect_download() as dl:
        page.get_by_role("button", name="Export backup").click()
    backup = Path(dl.value.path()).read_bytes()
    assert json.loads(backup)["extra"][key] == expected

    compose()
    expect(hint).to_contain_text("Mon 22:00, 23:00")
    expect(hint).to_contain_text("Tue 07:20")
    expect(hint).not_to_contain_text("21:30")
    suggest("2027-01-04", "23:00")
    zone.select_option("UTC")
    suggest("2027-01-05", "07:20")
    account.select_option("@qa_b")
    expect(hint).to_contain_text("Default times: 22:00")
    suggest("2027-01-05", "22:00")
    settings()
    if not tuesday.is_visible():
        summary.click()
    tuesday.fill("")
    days.get_by_role("checkbox", name="Monday").uncheck()
    expect(monday).not_to_be_visible()
    save.click()
    assert stored() == [{**seed[key][0], "days": [2]}]
    compose()
    suggest("2027-01-05", "21:30")
    settings()
    for malformed in ({"3": ["06:00"]}, {"2": ["25:00"]}, {"2": []}, {"2": ["08:00"] * 25}):
        bad = {"extra": {key: [{**seed[key][0], "daySlots": malformed}]}}
        restore(json.dumps(bad).encode())
        expect(page.locator("#toast")).to_contain_text("No restorable personal data")
        assert stored() == [{**seed[key][0], "days": [2]}]
    page.get_by_role("button", name="Use default times").click()
    expect(page.locator("#slot-times")).to_have_value("22:00")
    assert stored() == []
    restore(backup)
    expect(page.locator("#ask-msg")).to_contain_text("Personal account queue times")
    page.locator("#ask-ok").click()
    page.reload(wait_until="domcontentloaded")
    assert stored() == expected
    compose()
    suggest("2027-01-04", "23:00")
    assert page.evaluate("JSON.parse(localStorage.getItem('sm-posts')).length") == 1
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors, errors
    print(width, "PASS Personal weekday times, occupied slot, time zones, fallback, account isolation,"
          " validation, quota failure, reload, reset and backup restore", flush=True)


with sync_playwright() as pw:
    config = {"executable_path": os.getenv("CHROMIUM_PATH"), "args": ["--no-sandbox"]}
    if live and os.getenv("HTTPS_PROXY"):
        config["proxy"] = {"server": os.environ["HTTPS_PROXY"]}
    browser = pw.chromium.launch(**config)
    for width in (320, 390, 1440):
        context = browser.new_context(viewport={"width": width, "height": 920}, has_touch=width < 700,
                                      timezone_id="Pacific/Kiritimati",
                                      accept_downloads=True, ignore_https_errors=bool(os.getenv("OMNI_QA_PROXY_CERT")))
        context.route("**/*", serve)
        run(context, width)
        context.close()
    browser.close()
