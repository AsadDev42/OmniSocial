"""Overview sends a Team post to the correct saved date/workspace Queue scope."""
import os
import sqlite3
import subprocess
import tempfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import DAY, OTHER, ROOT, SERVER, api, browser_fixture


def check(browser, base, db, width):
    email = "overview-queue-fixture@example.invalid"
    token = api(base, "POST", "auth/register", {
        "email": email, "name": "Fixture owner", "password": "Disposable-browser-only-aa!12"
    })["token"]
    first = api(base, "GET", "workspaces", token=token)["workspaces"][0]["id"]
    second = api(base, "POST", "workspaces", {"name": "Beta example"}, token)["workspace"]["id"]
    with sqlite3.connect(db) as sql:
        sql.execute("INSERT INTO social_connections(workspace_id,platform,handle,status) "
                    "VALUES (?,'Instagram','@overview_example','connected')", (first,))
    sample = {"platform": "Instagram", "account": "@overview_example", "time": "08:00",
              "timezone": "UTC", "status": "draft"}
    for team, day, text in (
        (first, DAY, "Same first day, different workspace"),
        (second, OTHER, "Different day in Beta"),
        (second, DAY, "Open this dated Beta post"),
    ):
        api(base, "POST", "posts", {**sample, "workspace_id": team, "date": day, "text": text}, token)
    seed = {"sm-backend": {"url": base.rstrip("/"), "email": email, "token": token},
            "sm-workspace-id": first, "sm-local-owner": base.rstrip("/")+"|"+email}
    ctx, page, activate, _, _, external, writes = browser_fixture(browser, base, width, seed)
    try:
        l = page.locator
        page.goto(base + "#dashboard")
        row = l("#dash-next article").filter(has_text="Open this dated Beta post")
        expect(row).to_be_visible()
        expect(row).to_contain_text("Beta example")
        expect(row.locator('a[href*="?post="]')).to_have_count(0)
        activate(row.get_by_role("button", name="Open Team queue"))
        expect(page).to_have_url(base+"#queue")
        for _ in range(2):
            expect(l("#q-day-scope")).to_contain_text(DAY+" · Team: Beta example · Instagram · Draft")
            expect(l("#q-workspace")).to_have_value(str(second))
            expect(l("#posts [data-post-id]")).to_have_count(1)
            expect(l("#posts [data-post-id]").first).to_contain_text("Open this dated Beta post")
            page.reload()
        assert not external and not writes, (external,writes)
        print(width, "Team Overview → dated, filtered Queue → reload; only the intended fixture shown", flush=True)
    finally:
        ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (320, 1440):
        with tempfile.TemporaryDirectory(prefix="omni-overview-team-") as tmp:
            db = Path(tmp) / "fixture.db"
            with subprocess.Popen(["node", "-e", SERVER, str(db)], cwd=ROOT,
                                  env={"PATH":os.environ["PATH"], "OMNI_QUIET_LOG":"1"},
                                  stdout=subprocess.PIPE, text=True) as server:
                try:
                    base = "http://127.0.0.1:" + str(int(server.stdout.readline())) + "/"
                    check(browser, base, db, width)
                finally:
                    server.terminate()
                    server.wait(timeout=10)
    browser.close()
