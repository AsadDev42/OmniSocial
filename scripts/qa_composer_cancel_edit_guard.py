"""Cancel-first escape hatch for an actual queued Composer edit."""
import json
import os
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture, DAY

BASE = "http://127.0.0.1:8937/"
saved_post = dict(id=602, platform="Instagram", account="@fixture", date=DAY,
                  status="draft", text="Original queued caption", comment="Original queued comment")
base_draft = dict(platform="Instagram", account="@fixture", status="draft",
                  text="Independent draft caption", comment="Independent draft comment", time="15:00")
seed = {"sm-posts": [saved_post], "sm-accounts-list": [{"name": "Instagram", "user": "@fixture"}],
        "sm-composer-draft-v2": base_draft}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320, 390, 1440):
        ctx, page, act, go, open_day, traffic, writes = browser_fixture(browser, BASE, width, seed)
        l = page.locator
        page.goto(BASE + "#queue")
        records = page.evaluate("localStorage.getItem('sm-posts')")
        edit = l('#posts [data-post-id="602"] [data-act="editPost"]')
        caption, comment, cancel = l("#p-text"), l("#p-comment"), l("#cancel-edit")
        prompt = l("#ask-dialog")
        act(edit)
        expect(caption).to_have_value(saved_post["text"])
        act(cancel)
        expect(prompt).to_be_hidden()
        expect(caption).to_have_value(base_draft["text"])
        go("queue")
        act(edit)
        caption.fill("Unsaved exact caption")
        comment.fill("Unsaved exact comment")
        act(cancel)
        expect(prompt).to_be_visible()
        expect(l("#ask-cancel")).to_be_focused()
        page.keyboard.press("Escape")
        expect(prompt).to_be_hidden()
        expect(cancel).to_be_focused()
        expect(caption).to_have_value("Unsaved exact caption")
        expect(comment).to_have_value("Unsaved exact comment")
        act(cancel)
        act(l("#ask-cancel"))
        expect(caption).to_have_value("Unsaved exact caption")
        act(cancel)
        expect(l("#ask-ok")).to_have_text("Discard changes")
        act(l("#ask-ok"))
        expect(caption).to_have_value(base_draft["text"])
        expect(comment).to_have_value(base_draft["comment"])
        expect(caption).to_be_focused()
        page.reload()
        expect(caption).to_have_value(base_draft["text"])
        expect(comment).to_have_value(base_draft["comment"])
        assert json.loads(page.evaluate("localStorage.getItem('sm-posts')")) == json.loads(records)
        assert not traffic and not writes
        print(width, "PASS clean exit, safe default, Escape, keep exact edit, discard/stash/reload, no post write", flush=True)
        ctx.close()
    browser.close()
