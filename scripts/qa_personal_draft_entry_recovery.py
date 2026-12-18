"""Read-only browser proof for the no-channel workspace gate; fixture responses only."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8780/"
OWNER = "stage01@example.invalid"
POST = dict(id=310, platform="Instagram", account="@stage01", text="Matching browser caption",
            comment="Matching browser first comment", status="draft", post_type="post")
TEAM = dict(POST, id=311, workspace_id=12, text="Other workspace caption")
SYNCED = dict(POST, id=312, server_id=95, text="Synced server caption")

def check(browser, role, owner_match=True, width=390, baseline=False, channel=None):
    context = browser.new_context(viewport={"width": width, "height": 860},
                                  is_mobile=width < 500, has_touch=width < 500,
                                  permissions=["clipboard-read", "clipboard-write"])
    traffic, blocked = [], []

    def serve(route):
        request = route.request
        url = urlsplit(request.url)
        if url.netloc != urlsplit(BASE).netloc or request.method != "GET":
            blocked.append((request.method, request.url))
            return route.abort()
        if url.path == "/sw.js":
            return route.fulfill(status=404)
        if url.path.startswith("/api/"):
            traffic.append(url.path)
            if url.path == "/api/workspaces":
                return route.fulfill(json={"workspaces": [{"id": 12, "name": "Fixture", "role": role}]})
            if url.path == "/api/connections":
                rows = [dict(id=9, workspace_id=12, provider="bulkpublish", platform="Instagram",
                             handle="@stage01", status="connected", expiry_state=channel)] if channel else []
                return route.fulfill(json={"workspace_id": 12, "role": role, "connections": rows})
            return route.fulfill(json={"workspace_id": 12, "posts": [], "members": [], "queue": []})
        path = ROOT / (url.path.lstrip("/") or "index.html")
        return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

    context.route("**/*", serve)
    if role != "signed-out":
        state = {"sm-backend": {"url": BASE.rstrip("/"), "token": "fixture-session", "email": OWNER},
                 "sm-posts": [POST, TEAM, SYNCED],
                 "sm-composer-draft-v2": {"text": "Unqueued matching draft", "workspace": ""}}
        owner = BASE.rstrip("/") + "|" + (OWNER if owner_match else "different@example.invalid")
        context.add_init_script("for(const [k,v] of Object.entries(" + json.dumps(state) +
            "))localStorage.setItem(k,JSON.stringify(v));localStorage.setItem('sm-local-owner'," +
            json.dumps(owner) + ");")

    page = context.new_page()
    page.goto(BASE + "#queue")
    if channel == "ok":
        expect(page.locator("#s-queue")).to_be_visible()
        expect(page.locator("#s-entry")).to_be_hidden()
    elif channel == "expired":
        # Wait for the scoped response to be rendered. The route must still be locked.
        expect(page.locator("#connect-summary")).to_contain_text("need fresh authorization")
        expect(page.locator("#s-entry")).to_be_visible()
        expect(page.locator("#s-queue")).to_be_hidden()
        page.get_by_role("button", name="Connect your accounts", exact=True).click()
        expect(page.locator("#s-connect")).to_be_visible()
        expect(page.locator("#connect-list")).to_contain_text("Reconnect required")
        expect(page.locator("#entry-continue")).to_be_hidden()
    elif role == "signed-out":
        expect(page.locator("#s-entry")).to_be_visible()
        expect(page.get_by_role("button", name="Plan on this device", exact=True)).to_be_visible()
        page.get_by_role("button", name="Sign in or create account", exact=True).click()
        expect(page.get_by_role("heading", name="Sign in for Queue", exact=True)).to_be_visible()
        expect(page.get_by_label("Backend address", exact=True)).to_be_editable()
        assert not traffic, traffic
    else:
        expect(page.locator("#s-entry")).to_be_visible()
        page.wait_for_function("document.getElementById('entry-title').textContent.trim()==='Queue'")
        expect(page.locator("#s-queue")).to_be_hidden()
        expect(page.get_by_role("button", name="Plan on this device", exact=True)).to_be_hidden()
        assert page.evaluate("JSON.parse(localStorage.getItem('sm-posts')).some(p=>p.id===310)")
        if baseline:
            expect(page.get_by_role("button", name="Connect your accounts", exact=True)).to_be_visible()
            page.get_by_role("button", name="Connect your accounts", exact=True).click()
            expect(page.locator("#connect-summary")).to_contain_text("View only")
            expect(page.locator('#s-connect [data-act="addAccountConnect"]')).to_be_hidden()
            expect(page.locator("#entry-continue")).to_be_hidden()
        else:
            recovery = page.get_by_role("button", name="Review Personal drafts", exact=True)
            if owner_match:
                expect(recovery).to_be_visible()
                recovery.click()
                dialog = page.get_by_role("dialog", name="Personal draft recovery", exact=True)
                expect(dialog).to_be_visible()
                expect(dialog.get_by_role("combobox", name="Saved draft")).to_contain_text("Unqueued draft")
                expect(dialog.get_by_role("combobox", name="Saved draft").locator("option")).to_have_count(2)
                dialog.get_by_role("combobox", name="Saved draft").select_option(index=1)
                expect(dialog.get_by_label("Caption", exact=True)).to_have_value(POST["text"])
                expect(dialog.get_by_label("First comment", exact=True)).to_have_value(POST["comment"])
                dialog.get_by_role("button", name="Copy caption", exact=True).click()
                assert page.evaluate("navigator.clipboard.readText()") == POST["text"]
                # Simulate a different browser tab changing local ownership. No backend write.
                page.evaluate("""() => {
                    localStorage.setItem('sm-local-owner', 'other-fixture');
                    window.dispatchEvent(new StorageEvent('storage', {key:'sm-local-owner'}));
                }""")
                expect(dialog).to_have_count(0)
                expect(recovery).to_be_hidden()
            else:
                expect(recovery).to_be_hidden()
                expect(page.get_by_role("dialog", name="Personal draft recovery", exact=True)).to_have_count(0)
            if role == "editor":
                action = page.get_by_role("button", name="Open Team", exact=True)
                expect(action).to_be_visible()
                action.click()
                expect(page.locator("#s-team")).to_be_visible()
                expect(page.locator("#s-queue")).to_be_hidden()
    assert not blocked, blocked
    print(f"{width}px {role}, same owner={owner_match}, baseline={baseline}, channel={channel}: entry and writes check passed")
    context.close()

with sync_playwright() as p:
    expect.set_options(timeout=12_000)
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    baseline = os.environ.get("STAGE01_BASELINE") == "1"
    try:
        check(browser, "signed-out")
        if baseline:
            check(browser, "editor", baseline=True)
        else:
            check(browser, "editor")
            check(browser, "editor", owner_match=False)
            check(browser, "owner", width=1440)
            check(browser, "owner", width=390, channel="expired")
            check(browser, "owner", width=1440, channel="ok")
    finally:
        browser.close()
