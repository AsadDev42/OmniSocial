"""Personal Queue: same-millisecond IDs after a reload, second tab and backup."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8794/#"
NOW = datetime(2027, 1, 4, 12, tzinfo=timezone.utc)


def run(browser, width):
    ctx = browser.new_context(viewport={"width": width, "height": 900},
                              is_mobile=width < 500, has_touch=width < 500, service_workers="block")
    ctx.set_default_timeout(6000)
    traffic = []

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != "localhost:8794" or url.path.startswith("/api/"):
            traffic.append(url.path)
            return route.abort()
        path = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    ctx.add_init_script("""if (!localStorage.getItem('sm-accounts-list'))
        localStorage.setItem('sm-accounts-list',JSON.stringify([{name:'Instagram',user:'@zone_fixture'}]))""")

    def tab():
        page = ctx.new_page()
        page.clock.set_fixed_time(NOW)
        page.goto(BASE + "composer")
        if page.locator("#entry-manual").is_visible():
            page.locator("#entry-manual").click()
        return page

    def save(page, caption):
        page.locator("#p-text").fill(caption)
        page.locator("#add-post-btn").click()
        expect(page.locator("#p-error")).to_have_text("")

    def saved():
        rows = first.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
        assert len(rows) == len({row["id"] for row in rows})
        return {row["text"]: row["id"] for row in rows}

    first = tab()
    save(first, "Original")
    original = saved()["Original"]
    second = tab()
    save(second, "Another draft")
    another = saved()["Another draft"]
    first.reload()
    save(first, "After reload")
    third = saved()["After reload"]
    assert saved() == {"Original": original, "Another draft": another, "After reload": third}

    first.goto(BASE + "queue")
    row = first.locator(f'#posts .item[data-post-id="{another}"]')
    row.locator('[data-act="editPost"]').click()
    expect(first.locator("#p-text")).to_have_value("Another draft")
    save(first, "Updated")
    first.goto(BASE + "queue")
    assert saved() == {"Original": original, "Updated": another, "After reload": third}
    row.locator('[data-act="toggleMore"]').click()
    row.locator('[data-act="delPost"]').click()
    assert saved() == {"Original": original, "After reload": third}
    first.locator("#toast").get_by_role("button", name="Undo").click()
    second.reload()
    assert saved() == {"Original": original, "Updated": another, "After reload": third}

    # A missing ID appears first. The next generated ID belongs to a later row.
    second.goto(BASE + "settings")
    fixture = {"posts": [dict(platform="Instagram", account="@zone_fixture", text=text, id=key)
                         for text, key in [("Repair", None), ("Keep", original), ("High", 2**53 - 1)]]}
    second.locator('input[data-act="importData"]').set_input_files(
        dict(name="fixture.json", mimeType="application/json", buffer=json.dumps(fixture).encode()))
    second.locator("#ask-ok").click()
    second.reload()
    ids = saved()
    assert ids["Keep"] == original and ids["High"] == 2**53 - 1 and 0 < ids["Repair"] < 2**53 - 1
    second.goto(BASE + "composer")
    save(second, "After import")
    assert saved() == {**ids, "After import": saved()["After import"]} and not traffic
    print(width, "PASS same clock: second tab, reload, edit, delete, undo, import and save", flush=True)
    ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        run(browser, width)
    browser.close()
