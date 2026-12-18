"""Failed Personal Queue edit retains its inputs and offers an honest retry."""
import json
import os

from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

BASE = "http://compose-save-recovery.test/"


def exercise(browser, width):
    rows = [{"id": 731, "platform": "Instagram", "account": "@fictional",
             "text": "Original draft", "status": "draft"},
            {"id": 732, "platform": "Instagram", "account": "@fictional",
             "text": "Untouched sibling", "status": "draft"}]
    context, page, act, go, _, traffic, writes = browser_fixture(
        browser, BASE, width, {"sm-accounts-list": [{"name": "Instagram", "user": "@fictional"}],
                               "sm-posts": rows})
    l = page.locator
    try:
        page.goto(BASE + "#queue")
        if l("#entry-manual").is_visible():
            act(l("#entry-manual"))
        go("queue")
        act(l('#posts [data-post-id="731"] [data-act="editPost"]'))
        l("#p-text").fill("Exact recovered draft")
        l("#p-comment").fill("Exact recovered comment")
        before = page.evaluate("localStorage.getItem('sm-posts')")
        page.evaluate("""() => {
          const original = Storage.prototype.setItem;
          window.allowQueueWrites = false;
          Storage.prototype.setItem = function (key, value) {
            if (key === 'sm-posts' && !window.allowQueueWrites)
              throw new DOMException('Fixture capacity limit', 'QuotaExceededError');
            return original.call(this, key, value);
          };
        }""")
        act(l("#add-post-btn"))
        assert page.evaluate("localStorage.getItem('sm-posts')") == before
        expect(l("#p-text")).to_have_value("Exact recovered draft")
        expect(l("#p-comment")).to_have_value("Exact recovered comment")
        expect(l("#toast")).not_to_have_class("show", timeout=3500)
        expect(l("#composer-save-recovery")).to_contain_text("Post not saved", timeout=1000)
        expect(l("#composer-save-recovery")).to_contain_text("try saving again")
        expect(l("#composer-save-recovery")).to_be_in_viewport()
        assert l("#p-text").get_attribute("aria-invalid") is None
        page.evaluate("window.allowQueueWrites = true")
        act(l("#add-post-btn"))
        expect(l("#toast")).to_contain_text("Post updated")
        expect(l("#composer-save-recovery")).to_have_text("")
        go("queue")
        page.reload()
        expect(l('#posts [data-post-id="731"]')).to_contain_text("Exact recovered draft")
        expect(l('#posts [data-post-id="732"]')).to_contain_text("Untouched sibling")
        after = json.loads(page.evaluate("localStorage.getItem('sm-posts')"))
        assert len(after) == 2 and next(x for x in after if x["id"] == 731)["comment"] == "Exact recovered comment"
        assert not traffic and not writes, (traffic, writes)
    finally:
        context.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"),
                                    args=["--no-sandbox"])
        for width in (320, 390, 1440):
            exercise(browser, width)
            print(f"{width}px: failed Queue save, persistent guidance, exact retry/reload passed")
