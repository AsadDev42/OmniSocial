"""Complete a first manual message without leaving Inbox; no provider or send."""
from pathlib import Path
from urllib.parse import urlsplit
import os

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8871/"
ACCOUNT = "@fictional_qa_studio"
SENDER = "@fictional_qa_sender"
MESSAGE = "Can you send the review link?\nFriday works for this example."


def serve(route, external):
    url = urlsplit(route.request.url)
    if url.netloc != "localhost:8871":
        external.append(route.request.url)
        route.abort()
        return
    path = (ROOT / (url.path.strip("/") or "index.html")).resolve()
    if path.is_relative_to(ROOT) and path.is_file():
        route.fulfill(path=path)
    else:
        route.fulfill(status=404)


def capture(page):
    page.get_by_role("button", name="Log message", exact=True).click()
    page.locator("#in-platform").select_option("Instagram")
    page.locator("#in-type").select_option("comment")
    page.locator("#in-date").fill("2026-12-01")
    page.locator("#in-sender").fill(SENDER)
    page.locator("#in-message").fill(MESSAGE)


def account_bytes(page):
    return page.evaluate("""() => ['sm-accounts-list','sm-custom-accounts','sm-inbox']
       .map(key => localStorage.getItem(key))""")


def filled(page):
    for field, value in (("platform","Instagram"), ("type","comment"),
                         ("date","2026-12-01"), ("sender", SENDER), ("message", MESSAGE)):
        expect(page.locator("#in-" + field)).to_have_value(value)


def handle(page, value=ACCOUNT):
    page.locator("#ask-input").fill(value)
    page.locator("#ask-ok").click()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        external = []
        context = browser.new_context(viewport={"width": width, "height": 780},
                                      has_touch=width < 500, service_workers="block")
        context.route("**/*", lambda route: serve(route, external))
        page = context.new_page()
        page.set_default_timeout(3500)
        page.goto(BASE + "#inbox")
        page.get_by_role("button", name="Use local planner").click()
        capture(page)
        before = account_bytes(page)
        setup = page.get_by_role("button", name="Add receiving account", exact=True)
        account = page.locator("#in-account")

        # Save with no account points at an actionable empty state, not a dead select.
        page.get_by_role("button", name="Save message", exact=True).click()
        expect(page.locator("#toast")).to_contain_text("Add a receiving account")
        expect(setup).to_be_focused()
        assert setup.bounding_box()["height"] >= (44 if width < 500 else 40)
        setup.click()
        expect(page.locator("#ask-msg")).to_contain_text("Instagram")
        expect(page.locator("#ask-select")).to_be_hidden()
        page.keyboard.press("Escape")
        filled(page)
        expect(page).to_have_url(BASE + "#inbox")
        assert account_bytes(page) == before

        setup.click()
        handle(page)
        expect(page).to_have_url(BASE + "#inbox")
        expect(account).to_have_value(ACCOUNT)
        expect(account).to_be_focused()
        expect(page.locator("#toast")).to_contain_text("Not connected")
        assert account_bytes(page)[2] == before[2]
        filled(page)
        add_another = page.get_by_role("button", name="Add another receiving account", exact=True)

        saved = account_bytes(page)
        add_another.click()
        handle(page, "@FICTIONAL_QA_STUDIO")
        expect(page.locator("#toast")).to_contain_text("already on the list")
        assert account_bytes(page) == saved
        expect(account).to_have_value(ACCOUNT)
        filled(page)

        # Simulate asynchronous scope/route/input changes while the native dialog is modal.
        for change in (
            "() => {workspaceId = 77}",
            "() => {document.querySelector('#in-sender').value = '@other_qa_sender'}",
            "() => {openSection('accounts'); history.back()}",
        ):
            add_another.click()
            page.evaluate(change)
            expect(page).to_have_url(BASE + "#inbox")
            handle(page, "@fictional_stale")
            expect(page.locator("#toast")).to_contain_text("Inbox setup changed")
            assert account_bytes(page) == saved
            page.evaluate("() => {workspaceId = null}")
            page.locator("#in-sender").fill(SENDER)
            filled(page)
            expect(account).to_have_value(ACCOUNT)

        # Browser storage denial must not leave a phantom receiving account.
        page.evaluate("""() => {
           const savedSet = Storage.prototype.setItem;
           window.restoreQaStorage = () => {Storage.prototype.setItem = savedSet};
           Storage.prototype.setItem = function(key, value) {
              if (key === 'sm-accounts-list') throw new DOMException('QA storage denied', 'QuotaExceededError');
              return savedSet.call(this, key, value);
           };
        }""")
        add_another.click()
        handle(page, "@fictional_denied")
        expect(page.locator("#toast")).to_contain_text("It was not added")
        assert account_bytes(page) == saved
        expect(account).to_have_value(ACCOUNT)
        filled(page)
        page.evaluate("window.restoreQaStorage()")

        # Platforms with an optional profile URL have a second Cancel boundary.
        page.locator("#in-platform").select_option("Facebook Page")
        setup.click()
        expect(page.locator("#ask-msg")).to_contain_text("Facebook Page")
        handle(page, "@fictional_qa_page")
        expect(page.locator("#ask-msg")).to_contain_text("profile URL")
        page.keyboard.press("Escape")
        assert account_bytes(page) == saved
        expect(page.locator("#in-message")).to_have_value(MESSAGE)
        page.locator("#in-platform").select_option("Instagram")
        account.select_option(ACCOUNT)
        filled(page)

        # A second browser tab adds the same handle on a different platform while
        # this dialog is open. Fail safely rather than overwrite its account list.
        add_another.click()
        other = context.new_page()
        other.goto(BASE + "#accounts")
        other.locator("#add-account-btn").click()
        other.locator("#qa-platform").select_option("TikTok")
        other.locator("#qa-handle").fill("@fictional_cross_tab")
        other.get_by_role("button", name="Save account", exact=True).click()
        expect(other.locator("#toast")).to_contain_text("Account saved")
        updated = account_bytes(other)
        other.close()
        handle(page, "@fictional_second")
        expect(page.locator("#toast")).to_contain_text("Account list changed")
        assert account_bytes(page) == updated
        filled(page)
        expect(account).to_have_value(ACCOUNT)

        # Save the original capture, reload it and check the exact receiving account.
        page.get_by_role("button", name="Save message", exact=True).click()
        expect(page.locator("#inbox-list")).to_contain_text(SENDER)
        page.reload()
        page.locator("#inbox-list [data-inbox-id]").click()
        reader = page.locator("#in-reader")
        expect(reader).to_contain_text("Instagram · " + ACCOUNT + " · Comment")
        expect(reader).to_contain_text(MESSAGE)
        reader.get_by_role("button", name="Write reply draft").click()
        page.locator("#ask-textarea").fill("Thanks, Friday works.")
        page.locator("#ask-ok").click()
        expect(reader).to_contain_text("Reply draft saved")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert external == []
        print(width, "cancel, exact select, duplicate, stale workspace/input/route, storage denial, optional URL cancel, concurrent accounts, message reload and unsent reply pass", flush=True)
        context.close()
    browser.close()
