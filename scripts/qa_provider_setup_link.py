"""Exercise the connection dialog without contacting a social provider."""
from pathlib import Path
from urllib.parse import urlparse
import json
import os

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
APP_HOST = "localhost:8943"
FIXTURE_PROVIDER = "https://fixture.invalid/start"
SEED = {
    "sm-accounts-list": [
        dict(name="WhatsApp Business", user="15551234567", url="", color="#25d366"),
        dict(name="Facebook Group", user="QA Manual Group", url="", color="#1877f2"),
    ],
    "sm-backend": dict(url=f"http://{APP_HOST}", email="owner@example.invalid", token="synthetic"),
    "sm-workspace-id": "1",
}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        context = browser.new_context(viewport=dict(width=width, height=900),
                                      has_touch=width < 400, is_mobile=width < 400,
                                      service_workers="block")
        context.add_init_script(
            "for(const [k,v] of Object.entries(" + json.dumps(SEED) + "))"
            "if(!localStorage.getItem(k))localStorage.setItem(k,k==='sm-workspace-id'?v:JSON.stringify(v));"
            "window.open=()=>null;"
        )
        setup_url = FIXTURE_PROVIDER
        completed = []
        start_workspace = 1
        saved = None
        outcome = None
        record = dict(id=2, workspace_id=1, platform="WhatsApp Business",
                      handle="15551234567", provider="upload-post", status="connected")

        def route(request):
            url = urlparse(request.request.url)
            if request.request.url == FIXTURE_PROVIDER:
                return request.fulfill(body="<title>Fixture provider setup</title>", content_type="text/html")
            if url.netloc != APP_HOST:
                return request.abort()
            if url.path == "/api/workspaces":
                return request.fulfill(json={"workspaces": [dict(id=1, name="Fixture", role="owner")]})
            if url.path == "/api/connections/start":
                assert request.request.post_data_json["provider"] == "upload-post"
                return request.fulfill(json=dict(connection_id=2, state="test", connect_url=setup_url,
                                                 workspace_id=start_workspace, platform=record["platform"],
                                                 handle=record["handle"], provider=record["provider"]))
            if url.path == "/api/connections/complete":
                completed.append(request.request.post_data_json)
                if outcome is None:
                    return request.fulfill(status=409, json={"error": "Provider unverified"})
                return request.fulfill(json={"connection": outcome})
            if url.path == "/api/connections":
                return request.fulfill(json=dict(workspace_id=1, role="owner", connections=[saved] if saved else []))
            if url.path.startswith("/api/"):
                return request.fulfill(json=dict(posts=[], total=0))
            path = ROOT / (url.path.strip("/") or "index.html")
            return request.fulfill(path=path) if path.is_file() else request.fulfill(status=404)

        context.route("**/*", route)
        page = context.new_page()
        page.goto(f"http://{APP_HOST}/#accounts")
        page.get_by_role("button", name="Manage connections").click()
        manual = page.locator("#connect-list .item").filter(has_text="QA Manual Group")
        expect(manual).to_contain_text("Manual only")
        expect(manual.get_by_role("button")).to_have_count(0)
        row = page.locator("#connect-list .item").filter(has_text="15551234567")
        dialog = page.locator("#ask-dialog")

        def start():
            row.get_by_role("button", name="Connect account").click()
            expect(dialog.locator("#ask-input")).to_be_visible()
            dialog.get_by_role("button", name="OK", exact=True).click()

        start()
        link = dialog.get_by_role("link", name="Open provider setup")
        expect(link).to_be_focused()
        expect(link).to_have_attribute("href", FIXTURE_PROVIDER)
        assert {"noopener", "noreferrer"} <= set(link.get_attribute("rel").split())
        with context.expect_page() as popup_event:
            link.tap() if width < 400 else link.press("Enter")
        popup = popup_event.value
        expect(popup).to_have_title("Fixture provider setup")
        assert popup.evaluate("opener === null")
        popup.close()
        dialog.get_by_role("button", name="Cancel").click()
        expect(dialog).to_be_hidden()
        assert not completed

        for setup_url in ("", "http://fixture.invalid/start", "https://user:pass@fixture.invalid/start"):
            start()
            expect(page.locator("#toast")).to_contain_text("No secure provider setup link is available")
            expect(dialog).to_be_hidden()
            assert not completed

        setup_url = FIXTURE_PROVIDER
        start()
        dialog.get_by_role("button", name="Verify connection").click()
        expect(page.locator("#toast")).to_contain_text("Could not confirm the connection")
        assert completed == [dict(connection_id=2, state="test")]
        expect(row).to_contain_text("Not connected")
        for outcome in ({**record, "status": "pending"}, {**record, "handle": "15551234568"},
                        {**record, "workspace_id": 2}, {**record, "id": 99},
                        {**record, "provider": "bulkpublish"}):
            start()
            dialog.get_by_role("button", name="Verify connection").click()
            expect(page.locator("#toast")).to_contain_text("Connection not confirmed")
            expect(row).to_contain_text("Not connected")

        start_workspace = 2
        count = len(completed)
        start()
        expect(page.locator("#toast")).to_contain_text("Could not confirm the connection")
        expect(dialog).to_be_hidden()
        assert len(completed) == count

        start_workspace = 1
        start()
        expect(dialog.get_by_role("button", name="Verify connection")).to_be_visible()
        page.evaluate("location.hash = '#accounts'")
        expect(page.locator("#s-accounts")).to_be_visible()
        dialog.get_by_role("button", name="Verify connection").click()
        expect(page.locator("#toast")).to_contain_text("Start again from Connections")
        assert len(completed) == count

        page.get_by_role("button", name="Manage connections").click()
        start()
        outcome = saved = record
        dialog.get_by_role("button", name="Verify connection").click()
        expect(page.locator("#toast")).to_contain_text("The provider confirmed it")
        expect(row.locator(".badge")).to_have_text("Connected")
        page.reload()
        expect(row.locator(".badge")).to_have_text("Connected")
        assert len(completed) == count + 1
        print(width, "stale screen blocked, five bad receipts rejected, exact receipt survived reload")
        print(width, "explicit provider link, popup isolation, cancel, invalid URLs and failed verification passed")
        context.close()
