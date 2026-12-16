"""Reddit stays selectable for drafts; an older provider row does not unlock publishing."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "127.0.0.1:8768"
BASE = f"http://{HOST}/"
WORKSPACE = {"id": 11, "name": "Fixture only", "role": "owner"}
LEGACY = {
    "id": 912, "workspace_id": 11, "platform": "Reddit", "handle": "u/legacy_fixture",
    "status": "connected", "provider": "upload-post", "pending_reconnect": True,
    "expiry_state": "expiring_soon", "connected_at": "2026-12-01",
    "token_expires_at": "2026-12-18", "publishing_queue": {"revision": 1, "paused": False},
}
HANDLE = "u/manual_fixture"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        for legacy in (False, True):
            context = browser.new_context(viewport={"width": width, "height": 850},
                                          is_mobile=width < 500, has_touch=width < 500, reduced_motion="reduce")
            denied, faults = [], []

            def route(request):
                url = urlsplit(request.request.url)
                if url.netloc != HOST or request.request.method != "GET":
                    denied.append((request.request.method, request.request.url))
                    return request.abort()
                if url.path == "/api/connections":
                    return request.fulfill(json={"connections": [LEGACY] if legacy else [],
                                                 "workspace_id": 11, "role": "owner"})
                if url.path == "/api/workspaces":
                    return request.fulfill(json={"workspaces": [WORKSPACE], "assignment_members": []})
                if url.path.startswith("/api/"):
                    return request.fulfill(json={"members": [], "posts": [], "total": 0, "audit": [],
                                                 "workspace": WORKSPACE, "workspace_id": 11, "role": "owner"})
                file = ROOT / (url.path.strip("/") or "index.html")
                return request.fulfill(path=file) if file.is_file() else request.fulfill(status=404)
            context.route("**/*", route)
            seed = {"sm-onboard-manual": "1"}
            if legacy:
                seed["sm-backend"] = json.dumps({"url": BASE.rstrip("/"), "email": "legacy@example.invalid",
                                                  "token": "browser-fixture-only"})
            else:
                seed["sm-connected"] = json.dumps({"Reddit|u/old_local_fixture": True})
            context.add_init_script("if (window === top) { for (const [k,v] of Object.entries(" + json.dumps(seed)
                                    + ")) if(!localStorage.getItem(k))localStorage.setItem(k,v); }")
            p = context.new_page()
            p.on("pageerror", lambda exc: faults.append(str(exc)))
            p.set_default_timeout(5500)
            p.goto(BASE + "#accounts")
            if legacy:
                account = p.locator("#accounts-list .item").filter(has_text=LEGACY["handle"])
                expect(account).to_contain_text("Manual only")
                expect(account).not_to_contain_text("Connected")
                expect(p.locator("#nav-accounts")).to_have_text("")
                account.get_by_role("button", name="Connection details", exact=False).click()
                record = p.locator("#connect-list .item").filter(has_text=LEGACY["handle"])
                expect(record).to_be_visible()
                expect(record).to_contain_text("Manual only")
                expect(record).not_to_contain_text("still active")
                expect(record).not_to_contain_text("connected:")
                expect(record.get_by_role("button", name="Disconnect old connection")).to_be_visible()
                record.get_by_role("button", name="Disconnect old connection").click()
                expect(p.locator("#ask-cancel")).to_be_focused()
                p.locator("#ask-cancel").click()
                expect(record).to_be_visible()
                expect(p.locator("#entry-continue")).to_be_hidden()
                p.goto(BASE + "#composer")
                expect(p.locator("#s-entry")).to_be_visible()
                expect(p.locator("#s-composer")).to_be_hidden()
                p.goto(BASE + "#accounts")
                expect(account).to_contain_text("Manual only")
                assert p.evaluate("localStorage.getItem('sm-accounts-list')") is None
            else:
                region = p.get_by_role("region", name="Available platforms", exact=True)
                region.locator("summary").click()
                region.get_by_role("button", name="Add Reddit account", exact=True).click()
                dialog = p.get_by_role("dialog", name="Add account")
                p.locator("#qa-handle").fill(HANDLE)
                dialog.get_by_role("button", name="Save account", exact=True).click()
                row = p.locator("#accounts-list .item").filter(has_text=HANDLE)
                expect(row).to_contain_text("Manual only")
                saved = p.evaluate("localStorage.getItem('sm-accounts-list')")
                p.reload()
                expect(row).to_contain_text("Manual only")
                row.get_by_role("button", name="Connection details", exact=False).click()
                record = p.locator("#connect-list .item").filter(has_text=HANDLE)
                expect(record).to_contain_text("Post on Reddit yourself")
                expect(record).to_contain_text("MCP: Manual only")
                expect(record.get_by_role("button", name="Mark locally")).to_have_count(0)
                p.goto(BASE + "#composer")
                p.locator("#p-platform").select_option("Reddit")
                p.locator("#p-account").select_option(HANDLE)
                expect(p.locator("#p-account")).to_have_value(HANDLE)
                assert p.evaluate("localStorage.getItem('sm-accounts-list')") == saved
                p.goto(BASE + "#connect")
                old_mark = p.locator("#connect-list .item").filter(has_text="u/old_local_fixture")
                expect(old_mark).to_contain_text("Manual only")
                expect(old_mark).to_contain_text("Not saved as an account for drafts")
                old_mark.get_by_role("button", name="Remove old local mark").click()
                expect(p.locator("#ask-cancel")).to_be_focused()
                p.locator("#ask-cancel").click()
                expect(old_mark).to_be_visible()
                assert p.evaluate("localStorage.getItem('sm-connected')") == seed["sm-connected"]
            assert not denied and not faults, (denied, faults)
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
            print(width, "legacy provider stays visible, inactive, and removable on explicit confirmation only" if legacy
                  else "manual Reddit account saved, reloads, and can be selected in Compose; old local-only mark retained without Connect", flush=True)
            context.close()
    browser.close()
