"""A stale Change account prompt must not rewrite a reviewed manual Inbox record."""
from pathlib import Path
from urllib.parse import urlsplit
import json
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


def add_account(page, handle):
    page.locator("#add-account-btn").click()
    page.locator("#qa-platform").select_option("Instagram")
    page.locator("#qa-handle").fill(handle)
    page.get_by_role("button", name="Save account", exact=True).click()
    expect(page.locator("#toast")).to_contain_text("Account saved")


def select_account(page, handle):
    page.locator("#ask-input").fill(handle)
    page.locator("#ask-ok").click()


OTHER = "@fictional_second"
REPLACEMENT = "@fictional_third"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        external = []
        context = browser.new_context(viewport={"width": width, "height": 780},
                                      has_touch=width < 500, service_workers="block")
        context.route("**/*", lambda route: serve(route, external))
        page = context.new_page()
        page.goto(BASE + "#inbox")
        page.get_by_role("button", name="Open manual inbox").click()
        capture(page)
        page.get_by_role("button", name="Add receiving account", exact=True).click()
        select_account(page, ACCOUNT)
        page.get_by_role("button", name="Add another receiving account", exact=True).click()
        select_account(page, OTHER)
        page.locator("#in-account").select_option(ACCOUNT)
        page.get_by_role("button", name="Save message", exact=True).click()
        page.locator("#inbox-list [data-inbox-id]").click()
        reader = page.locator("#in-reader")
        expect(reader).to_contain_text(ACCOUNT)
        reader.get_by_role("button", name="Write reply draft").click()
        page.locator("#ask-textarea").fill("This draft is still unsent.")
        page.locator("#ask-ok").click()
        expect(reader).to_contain_text("This draft is still unsent.")
        original = page.evaluate("localStorage.getItem('sm-inbox')")
        change = reader.get_by_role("button", name="Change account")
        change.click()
        expect(page.locator("#ask-msg")).to_contain_text(OTHER)
        other = context.new_page()
        other.goto(BASE + "#accounts")
        row = other.locator("#accounts-list .item").filter(has_text=OTHER)
        row.locator("[data-delete-account]").click()
        other.locator("#ask-ok").click()
        expect(other.locator("#toast")).to_contain_text("Account removed")
        add_account(other, REPLACEMENT)
        select_account(page, OTHER)
        assert page.evaluate("localStorage.getItem('sm-inbox')") == original, "stale dialog rewrote the Inbox record"
        expect(page.locator("#toast")).to_contain_text("Saved accounts changed")
        expect(reader).to_contain_text(ACCOUNT)
        expect(reader).to_contain_text("This draft is still unsent.")
        page.reload()
        expect(reader).to_contain_text(ACCOUNT)
        change.click()
        expect(page.locator("#ask-msg")).not_to_contain_text(OTHER)
        select_account(page, REPLACEMENT)
        expect(page.locator("#toast")).to_contain_text("Receiving account saved")
        page.reload()
        expect(reader).to_contain_text(REPLACEMENT)
        expect(reader).to_contain_text(MESSAGE)
        expect(reader).to_contain_text("This draft is still unsent.")
        expected = json.loads(original)
        assert len(expected) == 1
        expected[0]["account"] = REPLACEMENT
        actual = page.evaluate("JSON.parse(localStorage.getItem('sm-inbox'))")
        assert len(actual) == 1 and all(actual[0][k] == v for k, v in expected[0].items()), (actual, expected)
        assert actual[0].get("server_id") is None and not actual[0].get("server_scope")
        assert external == []
        print(width, "stale account refused, original record preserved, fresh selection survives reload", flush=True)
        context.close()
    browser.close()
