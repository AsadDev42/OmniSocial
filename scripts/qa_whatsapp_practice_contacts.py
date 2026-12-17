"""Fictional WhatsApp practice must never appear in regular Contacts or its export."""
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://whatsapp-practice-crm.test/OmniSocial/"
BEFORE = os.getenv("QA_PRACTICE_BASELINE") == "1"
SAMPLE = "Sample inquiry (Brand lead)"
PERSONA = "Disposable fictional practice visitor"
MANUAL = "@fixture_manual_message"
BODY = "Synthetic unsent practice reply"


def exercise(browser, width):
    touch = width == 320
    attempts = []
    ctx = browser.new_context(viewport={"width": width, "height": 900}, is_mobile=touch,
                              has_touch=touch, service_workers="block", reduced_motion="reduce")
    ctx.add_init_script("""if (!localStorage.getItem("sm-accounts-list"))
        localStorage.setItem("sm-accounts-list", JSON.stringify([{name:"Instagram",user:"@fixture_receiving"}]));""")

    def serve(route):
        req = route.request
        url = urlsplit(req.url)
        if not req.url.startswith(BASE) or req.method != "GET" or url.path.startswith("/OmniSocial/api/"):
            attempts.append((req.method, req.url))
            return route.abort()
        dest = (ROOT / url.path.removeprefix("/OmniSocial/")).resolve()
        if dest.is_dir():
            dest /= "index.html"
        return route.fulfill(path=dest) if dest.is_relative_to(ROOT) and dest.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    p = ctx.new_page()
    p.clock.set_fixed_time(datetime(2026, 12, 18, 10, tzinfo=timezone.utc))

    def act(control):
        expect(control).to_be_visible()
        if touch:
            control.tap()
        else:
            control.scroll_into_view_if_needed()
            control.focus()
            expect(control).to_be_focused()
            p.keyboard.press("Enter")

    def open_section(section):
        p.goto(BASE + "index.html#" + section, wait_until="domcontentloaded")
        target, entry = p.locator("#s-" + section + ".active"), p.locator("#s-entry.active #entry-manual")
        expect(target.or_(entry).first).to_be_visible(timeout=12000)
        if entry.is_visible():
            act(entry)
        expect(target).to_be_visible(timeout=12000)

    def rows():
        return p.evaluate("JSON.parse(localStorage.getItem('sm-contacts')||'[]')")

    def tools():
        details = p.locator("#crm-data-tools")
        if not details.evaluate("el => el.open"):
            act(details.locator("summary"))

    def sync_crm():
        tools()
        act(p.get_by_role("button", name="Sync Outreach & Inbox", exact=True))

    def csv():
        tools()
        with p.expect_download() as download:
            act(p.get_by_role("button", name="Export CSV", exact=True))
        return Path(download.value.path()).read_bytes()

    try:
        open_section("whatsapp")
        wa = p.locator("#s-whatsapp.active")
        act(wa.get_by_role("button", name="Try local practice", exact=True))
        expect(wa.locator("#wa-inbox-title")).to_have_text("Local WhatsApp inbox")
        expect(wa.locator("#wa-inbox-status")).to_contain_text("Nothing is sent to WhatsApp")
        sample = wa.locator('[data-conversation="local-demo-1"]')
        act(sample)
        expect(wa.locator("#wa-inbox-thread-title")).to_have_text(SAMPLE)
        expect(wa.locator("#wa-inbox-thread-title")).to_be_focused()
        wa.locator("#wa-reply-text").fill(BODY)
        act(wa.get_by_role("button", name="Save draft", exact=True))
        expect(p.locator("#toast")).to_contain_text("not sent")
        expect(wa.locator("#wa-inbox-thread")).not_to_contain_text(BODY)

        direct = wa.locator("#wa-log-contact-btn")
        if BEFORE:
            act(direct)
            expect(p.locator("#toast")).to_contain_text("Saved to Contacts")
            assert [(row["name"], row["source"]) for row in rows()] == [(SAMPLE, "WhatsApp Inbox")]
        else:
            expect(direct).to_be_hidden()
            direct.evaluate("button => button.click()")  # Even a retained button cannot export practice.
            assert p.evaluate("localStorage.getItem('sm-contacts')") is None

        act(wa.locator("#wa-inbox-new-local"))
        for value in (PERSONA, "Fictional incoming practice message"):
            p.locator("#ask-input").fill(value)
            act(p.locator("#ask-ok"))
        expect(wa.locator("#wa-inbox-thread-title")).to_have_text(PERSONA)
        act(sample)
        expect(wa.locator("#wa-reply-text")).to_have_value(BODY)
        act(wa.get_by_role("button", name="Exit local practice", exact=True))
        expect(wa.locator("#wa-inbox-title")).to_have_text("Shared WhatsApp Inbox")
        if not BEFORE:
            expect(direct).to_be_hidden()
            direct.evaluate("button => button.click()")
            assert p.evaluate("localStorage.getItem('sm-contacts')") is None

        open_section("contacts")
        sync_crm()
        if BEFORE:
            # The bulk source reads a different browser key even after leaving practice.
            contaminated = {row["source"] for row in rows()}
            assert "WhatsApp local inbox" in contaminated, contaminated
            assert b"WhatsApp local inbox" in csv()
            print(f"{width}px BASELINE: direct Save and bulk Sync added ordinary Contacts; CSV contains practice", flush=True)
            return
        expect(p.locator("#toast")).to_contain_text("Nothing in Outreach or Manual Inbox to sync yet")
        assert p.evaluate("localStorage.getItem('sm-contacts')") is None
        tools()
        act(p.get_by_role("button", name="Export CSV", exact=True))
        expect(p.locator("#toast")).to_contain_text("No contacts to export yet")

        open_section("inbox")
        act(p.locator("#in-log"))
        p.locator("#in-platform").select_option("Instagram")
        p.locator("#in-account").select_option("@fixture_receiving")
        p.locator("#in-sender").fill(MANUAL)
        p.locator("#in-message").fill("Fictional fixture for a real manual-entry pathway")
        act(p.get_by_role("button", name="Save message", exact=True))
        expect(p.locator("#inbox-list")).to_contain_text(MANUAL)
        open_section("contacts")
        sync_crm()
        expect(p.locator("#toast")).to_contain_text("Synced 1 new contact")
        assert [(row["handle"], row["source"]) for row in rows()] == [(MANUAL, "Manual inbox")]
        baseline_csv = csv()
        assert MANUAL.encode() in baseline_csv and b"Manual inbox" in baseline_csv

        open_section("whatsapp")
        act(wa.get_by_role("button", name="Try local practice", exact=True))
        act(sample)
        expect(wa.locator("#wa-reply-text")).to_have_value(BODY)
        expect(direct).to_be_hidden()
        direct.evaluate("button => button.click()")
        act(wa.get_by_role("button", name="Exit local practice", exact=True))
        open_section("contacts")
        sync_crm()
        assert len(rows()) == 1 and csv() == baseline_csv
        p.reload(wait_until="domcontentloaded")
        expect(p.locator("#crm-data-tools")).to_be_visible()
        assert len(rows()) == 1 and csv() == baseline_csv
        print(f"{width}px: practice keeps drafts but cannot add Contacts; real Manual Inbox import and CSV persist", flush=True)
    finally:
        assert not attempts, attempts
        ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    try:
        for width in (320, 1440):
            exercise(browser, width)
    finally:
        browser.close()
