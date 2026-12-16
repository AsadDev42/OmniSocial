"""Real synthetic browser tabs: stale Queue writes must not replace newer posts."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8794/#"
NOW = datetime(2027, 1, 4, 12, tzinfo=timezone.utc)
ROWS = [dict(id=i, text=text, status=status, recycle=recycle, date="2027-01-02",
             time="09:10", timezone="Asia/Karachi", platform="Instagram", account="@queue_fixture")
        for i, text, status, recycle in [(101, "Ready post", "ready", 7), (102, "Sibling draft", "draft", 0),
                                          (103, "Already recorded", "posted", 0), (104, "Review post", "review", 0)]]
SEED = {"sm-posts": ROWS, "sm-accounts-list": [dict(name="Instagram", user="@queue_fixture")]}


def verify(browser, width, scenario):
    ctx = browser.new_context(viewport={"width": width, "height": 930},
                              is_mobile=width < 500, has_touch=width < 500, service_workers="block")
    ctx.set_default_timeout(5000)
    traffic = []

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != "localhost:8794" or url.path.startswith("/api/"):
            traffic.append(route.request.url)
            return route.abort()
        path = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    ctx.add_init_script("for (const [key, value] of Object.entries(" + json.dumps(SEED) + "))"
                        "if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));")

    def open_queue():
        page = ctx.new_page()
        page.clock.set_fixed_time(NOW)
        page.goto(BASE + "queue")
        expect(page.locator("#posts .item")).to_have_count(len(ROWS))
        return page

    first, second = open_queue(), open_queue()

    def row(page, number):
        return page.locator(f'#posts .item[data-post-id="{number}"]')

    def saved():
        return second.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")

    def alter_sibling():
        second.reload()
        row(second, 102).get_by_role("button", name="Edit", exact=True).click()
        second.locator("#p-text").fill("Newer content from the other tab")
        second.locator("#add-post-btn").click()
        expect(second.locator("#toast")).to_contain_text("Post updated.")
        assert next(r for r in saved() if r["id"] == 102)["text"] == "Newer content from the other tab"

    def action(kind):
        if kind in {"single-post", "undo-single-post", "same-tab-post", "read-failure"}:
            row(first, 101).get_by_role("button", name="Mark as posted", exact=True).click()
        elif kind in {"move-back", "overdue-ready", "stale-draft"}:
            row(first, {"move-back": 103, "overdue-ready": 104, "stale-draft": 102}[kind]).locator('[data-act="cycleStatus"]').click()
        elif kind in {"bulk-post", "undo-bulk-post"}:
            row(first, 101).get_by_role("checkbox").check()
            first.locator("#bulkbar").get_by_role("button", name="Mark posted", exact=True).click()
        elif kind in {"bulk-delete", "undo-bulk-delete", "same-tab-delete"}:
            row(first, 101).get_by_role("checkbox").check()
            first.locator("#bulkbar").get_by_role("button", name="Delete", exact=True).click()
        elif kind in {"single-delete", "undo-single-delete"}:
            row(first, 101).locator('[data-act="toggleMore"]').click()
            row(first, 101).locator('[data-act="delPost"]').click()

    confirm = first.locator("#ask-ok")
    toast = first.locator("#toast")
    has_dialog = scenario not in {"single-delete", "undo-single-delete", "stale-draft"}
    if scenario.startswith(("undo-", "same-tab-")):
        original = {r["id"]: r["status"] for r in saved()}
        action(scenario)
        if has_dialog:
            confirm.click()
        undo = toast.get_by_role("button", name="Undo", exact=True)
        expect(undo).to_be_visible()
        assert {r["id"]: r["status"] for r in saved()} != original
        if scenario.startswith("undo-"):
            alter_sibling()
            latest = saved()
            undo.click()
            assert saved() == latest, (scenario, saved())
            expect(toast).to_contain_text("Undo was not applied")
        else:
            undo.click()
            assert {r["id"]: r["status"] for r in saved()} == original
    elif scenario == "removed-target":
        action("single-post")
        expect(confirm).to_be_visible()
        row(second, 101).locator('[data-act="toggleMore"]').click()
        row(second, 101).locator('[data-act="delPost"]').click()
        expect(second.locator("#toast")).to_contain_text("Post deleted")
        latest = saved()
        assert all(post["id"] != 101 for post in latest)
        confirm.click()
        assert saved() == latest, (scenario, saved())
        expect(toast).to_contain_text("The Personal queue changed in another tab")
    elif scenario == "read-failure":
        action(scenario)
        first.evaluate("""() => {
          const read = Storage.prototype.getItem;
          Storage.prototype.getItem = function (key) {
            if (key === 'sm-posts') throw new DOMException('Unavailable', 'SecurityError');
            return read.call(this, key);
          };
        }""")
        latest = saved()
        confirm.click()
        assert saved() == latest, (scenario, saved())
        expect(toast).to_contain_text("Could not check your Personal queue")
    else:
        if has_dialog:
            action(scenario)
            expect(confirm).to_be_visible()
        alter_sibling()
        latest = saved()
        if has_dialog:
            confirm.click()
        else:
            action(scenario)
        assert saved() == latest, (scenario, saved())
        expect(toast).to_contain_text("The Personal queue changed in another tab")
        if scenario == "single-post":
            first.reload()
            action(scenario)
            confirm.click()
            after = {r["id"]: r for r in saved()}
            assert after[101]["status"] == "posted" and after[102]["text"] == "Newer content from the other tab"
    assert not traffic, traffic
    print(width, "PASS", scenario, flush=True)
    ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    cases = ("single-post", "bulk-post", "move-back", "overdue-ready", "stale-draft", "single-delete",
             "bulk-delete", "undo-single-post", "undo-bulk-post", "undo-single-delete", "undo-bulk-delete",
             "read-failure", "removed-target", "same-tab-post", "same-tab-delete")
    for width in (390, 1440):
        for scenario in ([os.environ["QA_QUEUE_CASE"]] if "QA_QUEUE_CASE" in os.environ else cases):
            verify(browser, width, scenario)
    browser.close()
