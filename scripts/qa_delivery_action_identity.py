"""Exact Queue recovery actions using a real disposable Express/SQLite API; no provider writes."""
import argparse
import json
import os
import subprocess
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from qa_delivery_published_review import FIXTURE, ROOT

TEAM_SHADOW = "Separate browser-only draft with Team attempt's numeric ID"
PERSONAL_SHADOW = "Separate browser-only draft with Personal attempt's numeric ID"


def run(browser, cfg, width, theme, baseline):
    base, fixtures = cfg["base"], cfg["posts"]
    exact, personal = fixtures["exact"], fixtures["personal"]
    context = browser.new_context(viewport={"width": width, "height": 930}, has_touch=width < 500,
                                  is_mobile=width < 500, reduced_motion="reduce", color_scheme=theme)
    context.grant_permissions(["clipboard-read", "clipboard-write"], origin=base)
    outside, writes, errors = [], [], []
    owner = "owner@example.invalid"
    seed = {
        "sm-backend": {"url": base, "token": cfg["owner"], "email": owner},
        "sm-local-owner": base + "|" + owner, "sm-workspace-id": "1",
        "sm-theme": theme, "sm-theme-version": "2",
        # Restoration accepts legacy positive browser IDs, but they are not server links.
        "sm-posts": [
            {"id": exact["id"], "platform": "Tumblr", "text": TEAM_SHADOW, "status": "draft"},
            {"id": personal["id"], "platform": "Reddit", "text": PERSONAL_SHADOW, "status": "draft"},
        ],
    }
    context.add_init_script("if(window===top)for(const [k,v] of Object.entries("+json.dumps(seed)+"))"
                            "if(!localStorage.getItem(k))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));")

    def serve(route):
        request = route.request
        url = urlsplit(request.url)
        if url.netloc != urlsplit(base).netloc:
            outside.append(url.path)
            return route.abort()
        if url.path == "/sw.js":
            return route.fulfill(status=404)
        if url.path.startswith("/api/") and request.method not in ("GET", "HEAD", "OPTIONS"):
            writes.append((request.method, url.path))
            return route.abort()
        return route.continue_()

    context.route("**/*", serve)
    page = context.new_page()
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.set_default_timeout(9000)
    panel = page.locator("#publish-queue")

    def visit(section):
        page.goto(base + "/#" + section, wait_until="domcontentloaded")
        expect(page.locator("#s-" + section)).to_be_visible()

    def delivery_row(record):
        return panel.locator(".item").filter(has=page.get_by_text(record["caption"], exact=True))

    def open_from_queue(record):
        post = page.locator("#posts .item").filter(has=page.get_by_text(record["caption"], exact=True))
        with page.expect_response(lambda r: r.url == base + "/api/queue?post_id=" + str(record["id"])) as response:
            post.get_by_role("button", name="Review delivery", exact=True).click()
        assert response.value.ok and all(row["post_id"] == record["id"] for row in response.value.json()["queue"])
        expect(delivery_row(record)).to_contain_text("Delivery unconfirmed")
        return delivery_row(record)

    def copy_and_edit(row, expected, expected_scope):
        row.get_by_role("button", name="Copy caption", exact=True).click()
        expect(page.locator("#toast")).to_contain_text("Caption copied")
        assert page.evaluate("navigator.clipboard.readText()") == expected
        row.get_by_role("button", name="Edit post", exact=True).click()
        expect(page.locator("#s-composer")).to_be_visible()
        expect(page.locator("#p-text")).to_have_value(expected)
        expect(page.locator("#p-workspace")).to_have_value(expected_scope)

    try:
        visit("queue")
        expect(page.locator("#posts")).to_contain_text(TEAM_SHADOW)
        team_row = open_from_queue(exact)
        expect(team_row.get_by_role("button", name="Record as published", exact=True)).to_be_visible()
        if baseline:
            copy_and_edit(team_row, TEAM_SHADOW, "")
            assert not outside and not writes and not errors, (outside, writes, errors)
            print(f"{width}px {theme}: baseline copied/opened the separate browser draft from exact held Team activity", flush=True)
            return

        copy_and_edit(team_row, exact["caption"], "1")
        page.locator("#cancel-edit").click()
        visit("queue")
        expect(page.locator("#posts")).to_contain_text(PERSONAL_SHADOW)
        personal_global = delivery_row(personal)
        with page.expect_response(lambda r: r.url == base + "/api/queue?post_id=" + str(personal["id"])) as response:
            personal_global.get_by_role("button", name="Review delivery record", exact=True).click()
        assert response.value.ok
        missing = delivery_row(personal)
        expect(missing.get_by_role("button", name="Record as published", exact=True)).to_be_visible()
        expect(missing.get_by_role("button", name="Copy caption", exact=True)).to_have_count(0)
        expect(missing.get_by_role("button", name="Edit post", exact=True)).to_have_count(0)
        expect(missing).to_contain_text("The exact post isn’t loaded in Queue")
        expect(panel).not_to_contain_text(PERSONAL_SHADOW)
        assert page.evaluate("navigator.clipboard.readText()") == exact["caption"]

        # Use existing explicit sync to load the real Personal post, without placing a write.
        visit("settings")
        page.get_by_role("button", name="Download server data", exact=True).click()
        expect(page.locator("#ask-msg")).to_contain_text("This is not a merge")
        page.locator("#ask-ok").click()
        expect(page.locator("#toast")).to_contain_text("Server data applied")
        visit("queue")
        matching = open_from_queue(personal)
        copy_and_edit(matching, personal["caption"], "")

        state = context.request.get(base + "/fixture/state").json()
        assert state["providerCalls"] == 0 and not outside and not writes and not errors, (outside, writes, errors)
        assert all(row["state"] in ("queued", "failed") and row["status"] == "ready" for row in state["rows"])
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print(f"{width}px {theme}: exact Team/Personal copy and edit, missing match hidden, authorized review intact; no writes", flush=True)
    finally:
        context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--expect-baseline", action="store_true")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                     args=["--no-sandbox", "--disable-dev-shm-usage"])
        for width, theme in ((1440, "light"),) if args.expect_baseline else ((320, "light"), (390, "dark"), (1440, "light")):
            server = subprocess.Popen(["node", "-e", FIXTURE], cwd=ROOT, stdout=subprocess.PIPE, text=True,
                                      env={**os.environ, "OMNI_QUIET_LOG": "1", "NODE_USE_ENV_PROXY": "0"})
            try:
                run(browser, json.loads(server.stdout.readline()), width, theme, args.expect_baseline)
            finally:
                server.terminate()
                server.wait(timeout=8)
        browser.close()
