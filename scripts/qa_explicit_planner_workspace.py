"""Read-only user journey; all fixture setup is confined to disposable loopback SQLite."""
import json
import os
import sqlite3
import subprocess
import tempfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
from qa_queue_day_compose import DAY, SERVER, api, browser_fixture


def review(browser, base, db, width):
    email = "explicit-planner-fixture@example.invalid"
    token = api(base, "POST", "auth/register", {
        "email": email, "name": "Fixture owner", "password": "Disposable-browser-only-aa!12"
    })["token"]
    first = api(base, "GET", "workspaces", token=token)["workspaces"][0]["id"]
    second = api(base, "POST", "workspaces", {"name": "Beta Studio Fixture"}, token)["workspace"]["id"]
    labels = ("Alpha editorial fixture", "Beta editorial fixture")
    groups = {}
    with sqlite3.connect(db) as sql:
        for ws in (first, second):
            sql.execute(
                "INSERT INTO social_connections(workspace_id,platform,handle,status) "
                "VALUES (?,'Instagram','@synthetic','connected')", (ws,))
    for ws, name in zip((first, second), labels):
        groups[ws] = api(base, "POST", "customers", {"workspace_id": ws, "name": name}, token)["customer"]["id"]
        for row in range(4):
            api(base, "POST", "posts", {"platform": "Instagram", "account": "@synthetic",
                "status": "draft", "date": DAY, "time": f"08:0{row}", "text": f"{name} draft {row}",
                "workspace_id": ws, "customer_id": groups[ws]}, token)
    api(base, "POST", "posts", {"platform": "Instagram", "account": "@synthetic",
        "status": "draft", "date": DAY, "time": "10:00", "text": "Outside first group",
        "workspace_id": first}, token)
    personal = [{"id": 3000+i, "platform": "Instagram", "account": "@personal_fixture",
                 "status": "draft", "date": DAY, "time": f"09:0{i}", "text": f"Personal fixture {i}"}
                for i in range(4)]
    seed = {"sm-backend": {"url": base.rstrip("/"), "email": email, "token": token},
            "sm-workspace-id": first, "sm-posts": personal}
    ctx, page, act, go, open_day, traffic, writes = browser_fixture(browser, base, width, seed)
    try:
        ctx.add_init_script("if(top===window&&!localStorage.getItem('sm-local-owner'))"
            "localStorage.setItem('sm-local-owner',"+json.dumps(base.rstrip("/")+"|"+email)+");")
        l = page.locator
        page.goto(base + "#calendar")
        expect(l("#s-calendar")).to_be_visible()
        ws, clients = l("#cal-workspace"), l("#au-cal-client-filter")
        summary = l("#cal-summary strong")
        expect(clients.locator(f'option[value="{groups[first]}"]')).to_contain_text(labels[0])
        for old_scope, scope, description in (
            (str(first), str(second), "Team A → Team B"),
            (str(first), "personal", "Team A → Personal"),
            ("", str(second), "All posts → Team B"),
        ):
            go("calendar")
            ws.select_option(old_scope)
            clients.select_option(groups[first])
            expect(summary).to_have_text("4 scheduled posts")
            ws.select_option(scope)
            expect(summary).to_have_text("4 scheduled posts")
            expect(clients).to_have_value("")
            expect(clients).to_be_disabled()
            open_day(DAY)
            expect(l("#q-day-scope")).to_contain_text(
                "Personal posts" if scope == "personal" else "Team: Beta Studio Fixture")
            expect(l("#q-count")).to_contain_text("4 matching posts")
            expect(l("#au-queue-client-banner")).to_contain_text("not applied to this workspace")
            expect(l("#posts .item[data-post-id]")).to_have_count(4)
            print(width, description, "PASS four matching posts in Calendar and dated Queue", flush=True)
        go("calendar")
        ws.select_option(str(first))
        clients.select_option(groups[first])
        open_day(DAY)
        expect(l("#q-count")).to_contain_text("4 matching posts")
        workspace = l("#q-workspace")
        if not workspace.is_visible():
            act(l("#q-filter-toggle"))
        workspace.select_option(str(second))
        expect(l("#q-count")).to_contain_text("4 matching posts")
        expect(l("#au-queue-client-banner")).to_contain_text("not applied to this workspace")
        page.go_back()
        expect(l("#s-calendar")).to_be_visible()
        expect(clients).to_have_value(groups[first])
        expect(summary).to_have_text("4 scheduled posts")
        ws.select_option(str(second))
        open_day(DAY)
        page.reload()
        expect(l("#q-day-scope")).to_contain_text("Team: Beta Studio Fixture")
        expect(l("#q-count")).to_contain_text("4 matching posts")
        go("calendar")
        ws.select_option(str(first))
        clients.select_option(groups[first])
        open_day(DAY)
        page.reload()
        expect(l("#q-count")).to_contain_text("4 matching posts")
        expect(l("#au-queue-client-banner")).to_contain_text(labels[0])
        expect(l("#posts")).not_to_contain_text("Outside first group")
        assert not writes and not traffic, (writes, traffic)
        print(width, "Dated Queue workspace change: no mutation or off-loopback requests", flush=True)
    finally:
        ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/tmp/chromium"),
                                    args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (320, 390, 1440):
        with tempfile.TemporaryDirectory(prefix="omni-planner-scope-review-") as tmp:
            db = Path(tmp) / "journey.db"
            with subprocess.Popen(["node", "-e", SERVER, str(db)], cwd=ROOT,
                env={"PATH": os.environ["PATH"], "OMNI_QUIET_LOG": "1"}, stdout=subprocess.PIPE, text=True) as server:
                try:
                    base = "http://127.0.0.1:" + str(int(server.stdout.readline())) + "/"
                    review(browser, base, db, width)
                finally:
                    server.terminate()
                    server.wait(timeout=10)
    browser.close()
