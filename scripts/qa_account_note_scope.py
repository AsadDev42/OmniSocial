"""Accounts notes follow the actual account, not the stale display index of a tab."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright
ROOT = Path(os.environ.get("OMNI_QA_ROOT", Path(__file__).resolve().parents[1]))
BASE = "http://account-note-scope.test/"
A = "@fixture_first"
B = "@fixture_second"
C = "@fixture_third"

def serve(route):
    url = urlsplit(route.request.url)
    path = ROOT / (url.path.strip("/") or "index.html")
    if url.netloc == "account-note-scope.test" and route.request.method == "GET" and path.is_file():
        return route.fulfill(path=path)
    return route.abort()

def account(page, handle):
    return page.locator("#accounts-list .item").filter(has_text=handle)

def add(page, platform, handle):
    page.get_by_role("button", name="Add account", exact=True).click()
    page.locator("#qa-platform").select_option(platform)
    page.locator("#qa-handle").fill(handle)
    page.get_by_role("button", name="Save account", exact=True).click()
    expect(account(page, handle)).to_have_count(1)

def note(page, handle, text):
    field = account(page, handle).locator(".note-input")
    field.fill(text)
    field.press("Tab")
    return field

def raw(page):
    return page.evaluate("localStorage.getItem('sm-notes')")

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (390, 1440):
        ctx = browser.new_context(viewport={"width":width,"height":900}, is_mobile=width == 390, has_touch=width == 390, service_workers="block")
        ctx.route("**/*", serve)
        original = ctx.new_page()
        original.goto(BASE + "#accounts")
        add(original, "Instagram", A)
        add(original, "Instagram", B)
        add(original, "TikTok", C)
        note(original, B, "Second brand briefing")
        note(original, C, "Third brand private editorial note")

        latest = ctx.new_page()
        latest.goto(BASE + "#accounts")
        account(latest, A).get_by_role("button", name="Delete", exact=True).click()
        expect(latest.locator("#ask-msg")).to_contain_text(A)
        latest.locator("#ask-ok").click()
        expect(account(latest, A)).to_have_count(0)
        expected = raw(latest)

        field = note(original, B, "Second brand updated briefing")
        actual = raw(original)
        latest.reload()
        if os.getenv("EXPECT_BASELINE_NOTE_BUG"):
            assert expected != actual, (width, expected, actual)
            expect(account(latest,C).locator(".note-input")).to_have_value("Second brand updated briefing")
            print(width, "BASELINE: edited second brand but third brand now shows its note; third brand original note lost")
            ctx.close()
            continue

        assert expected == actual, (width, expected, actual)
        expect(original.locator("#toast")).to_contain_text("Your note was not saved")
        expect(field).to_have_value("Second brand updated briefing")
        expect(account(latest,B).locator(".note-input")).to_have_value("Second brand briefing")
        expect(account(latest,C).locator(".note-input")).to_have_value("Third brand private editorial note")
        original.reload()
        note(original, B, "Second brand confirmed after reload")
        original.reload()
        expect(account(original,B).locator(".note-input")).to_have_value("Second brand confirmed after reload")
        expect(account(original,C).locator(".note-input")).to_have_value("Third brand private editorial note")

        latest.reload()
        note(latest, C, "Third brand newer note in another tab")
        expected = raw(latest)
        note(original, B, "Second brand unsaved conflict")
        expect(original.locator("#toast")).to_contain_text("Your note was not saved")
        assert raw(original) == expected
        original.reload()
        expect(account(original,B).locator(".note-input")).to_have_value("Second brand confirmed after reload")
        expect(account(original,C).locator(".note-input")).to_have_value("Third brand newer note in another tab")
        # Change a synthetic owner/session marker only, keeping the actual account and note bytes identical.
        expected = raw(original)
        latest.evaluate("localStorage.setItem('sm-local-owner', 'qa-browser-owner-changed')")
        field = note(original, B, "Second brand note from the old session")
        expect(original.locator("#toast")).to_contain_text("The browser session changed")
        expect(field).to_have_value("Second brand note from the old session")
        assert raw(original) == expected

        original.reload()
        original.evaluate("""() => {
            const save = Storage.prototype.setItem;
            Storage.prototype.setItem = function(key, value) {
                if (key === 'sm-notes') {
                    Storage.prototype.setItem = save;
                    throw new DOMException('Disk full', 'QuotaExceededError');
                }
                return save.call(this, key, value);
            };
        }""")
        field = note(original, B, "Second brand note when storage is full")
        expect(original.locator("#toast")).to_contain_text("Could not save")
        expect(field).to_have_value("Second brand note when storage is full")
        assert raw(original) == expected
        original.reload()
        expect(account(original,B).locator(".note-input")).to_have_value("Second brand confirmed after reload")
        expect(account(original,C).locator(".note-input")).to_have_value("Third brand newer note in another tab")
        print(width, "PASS reorder, newer peer note, owner and quota guards; operator text preserved, correct notes after reload")
        ctx.close()
    browser.close()
