"""Keep an exact Personal destination chosen before writing; no provider requests."""
import json
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

# An insecure .test origin also keeps service workers out of sandboxed site previews.
BASE = "http://compose-destination.test/"
DRAFT = "sm-composer-draft-v2"
SELECTED = "@fictional_tiktok_b"
ACCOUNTS = [{"name": "Instagram", "user": "@fictional_instagram"},
            {"name": "TikTok", "user": "@fictional_tiktok_a"},
            {"name": "TikTok", "user": SELECTED}]
QUEUED = {"id": 731, "platform": "Instagram", "account": "@fictional_instagram",
          "text": "An unrelated queued draft", "status": "draft"}


def raw(page, key=DRAFT):
    return page.evaluate("(key) => localStorage.getItem(key)", key)


def enter_composer(page, act):
    page.goto(BASE + "#composer")
    if page.locator("#entry-manual").is_visible():
        act(page.locator("#entry-manual"))
    expect(page.locator("#s-composer")).to_be_visible()


def exact_destination(l, *, unavailable=False):
    expect(l("#p-platform")).to_have_value("TikTok")
    expect(l("#p-account")).to_have_value(SELECTED)
    expect(l("#p-text")).to_have_value("")
    choice = l("#p-account option:checked")
    if unavailable:
        expect(choice).to_have_attribute("data-missing", "true")
        expect(choice).to_contain_text("unavailable")
        expect(l("#account-hint")).to_contain_text("original account")
    else:
        expect(choice).not_to_contain_text("unavailable")


def transfer(browser, width, archive):
    fresh, page, act, _, _, traffic, writes = browser_fixture(browser, BASE, width, {})
    l = page.locator
    try:
        page.goto(BASE + "#settings")
        l('input[data-act="importData"]').set_input_files(
            dict(name="destination-backup.json", mimeType="application/json", buffer=archive))
        expect(l("#ask-msg")).to_contain_text("1 Composer draft")
        act(l("#ask-ok"))
        expect(l("#toast")).to_contain_text("Backup restored")
        enter_composer(page, act)
        exact_destination(l)
        page.reload()
        exact_destination(l)
        assert len(json.loads(raw(page, "sm-posts"))) == 1
        assert not traffic and not writes, (traffic, writes)
    finally:
        fresh.close()


def exercise(browser, width):
    context, page, act, go, _, traffic, writes = browser_fixture(
        browser, BASE, width, {"sm-accounts-list": ACCOUNTS, "sm-posts": [QUEUED]}
    )
    l = page.locator
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    overview = l("#overview-compose")
    try:
        enter_composer(page, act)
        post_list = raw(page, "sm-posts")
        expect(l("#p-platform")).to_have_value("Instagram")
        expect(l("#discard-draft")).to_be_hidden()
        go("dashboard")
        expect(overview).to_have_text("New post")
        assert raw(page) is None
        act(overview)
        l("#p-platform").select_option("TikTok")
        l("#p-account").select_option(SELECTED)
        exact_destination(l)
        page.reload()                 # Red on r292: both selections reset to Instagram.
        exact_destination(l)
        saved = json.loads(raw(page))
        assert saved["destinationChosen"] is True and saved["status"] == "draft"
        go("dashboard")
        expect(overview).to_have_text("Continue draft")
        act(overview)
        exact_destination(l)

        act(l("#add-post-btn"))
        expect(l("#p-error")).to_contain_text("Enter a caption")
        l("#p-status").select_option("ready")
        act(l("#add-post-btn"))
        expect(l("#p-error")).to_contain_text("Enter a caption")
        assert raw(page, "sm-posts") == post_list
        l("#p-status").select_option("draft")

        go("queue")
        act(l('#posts [data-post-id="731"] [data-act="editPost"]'))
        expect(l("#p-text")).to_have_value(QUEUED["text"])
        act(l("#cancel-edit"))
        exact_destination(l)

        act(l("#discard-draft"))
        expect(l("#ask-cancel")).to_be_focused()
        act(l("#ask-cancel"))
        page.reload()
        exact_destination(l)

        page.goto(BASE + "#settings")
        with page.expect_download() as download:
            act(page.get_by_role("button", name="Export backup", exact=True))
        archive = Path(download.value.path()).read_bytes()
        packed = json.loads(archive)
        assert packed["draft"]["destinationChosen"] is True and packed["draft"]["account"] == SELECTED
        assert len(packed["posts"]) == 1

        page.goto(BASE + "#accounts")
        row = l("#accounts-list .item").filter(has_text=SELECTED)
        act(row.get_by_role("button", name="Delete", exact=True))
        expect(l("#ask-msg")).to_contain_text(SELECTED)
        act(l("#ask-ok"))
        expect(row).to_have_count(0)
        enter_composer(page, act)
        exact_destination(l, unavailable=True)
        page.reload()
        exact_destination(l, unavailable=True)

        act(l("#discard-draft"))
        act(l("#ask-ok"))
        expect(l("#discard-draft")).to_be_hidden()
        assert raw(page) is None and raw(page, "sm-posts") == post_list
        go("dashboard")
        expect(overview).to_have_text("New post")
        page.reload()
        expect(overview).to_have_text("New post")

        assert not errors and not traffic and not writes, (errors, traffic, writes)
        transfer(browser, width, archive)
        print(width, "PASS exact destination before caption, Continue, blank Draft/Ready blocked, edit cancel, discard, removal, backup and clean defaults", flush=True)
    finally:
        context.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
        for width in (320, 390, 1440):
            exercise(browser, width)
        browser.close()
