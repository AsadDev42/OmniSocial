"""Two fictional workspace group lists stay isolated through switch, retry and logout."""
import json
import os
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8996"
W = [{"id": 71, "name": "Workspace A", "role": "owner"}, {"id": 72, "name": "Workspace B", "role": "owner"}]
LOCAL = [{"id": "local_fixture", "name": "On this device"}]
GROUPS = {71: [{"id": "cust_fixture_A", "name": "Workspace A group", "workspace_id": 71}],
          72: [{"id": "cust_fixture_B", "name": "Workspace B group", "workspace_id": 72}]}
seed = {"sm-backend": {"url": BASE, "email": "fixture@example.invalid", "token": "fixture-only"},
        "sm-client-groups": LOCAL}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        with browser.new_context(viewport={"width": width, "height": 900},
                                 has_touch=width < 761, service_workers="block", reduced_motion="reduce") as ctx:
            requests, pending, unexpected, creates = [], [], [], []
            count_b = [0]
            ctx.add_init_script(f"""for(const [k,v] of Object.entries({json.dumps(seed)}))
                if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));
                if(!localStorage.getItem('sm-workspace-id'))localStorage.setItem('sm-workspace-id','71');""")
            def payload(ws):
                return {"workspace_id": ws, "customers": GROUPS[ws]}
            def serve(r):
                u = urlsplit(r.request.url)
                if u.netloc != "localhost:8996":
                    unexpected.append(u.path)
                    return r.abort()
                if u.path == "/api/auth/logout" and r.request.method == "POST":
                    return r.fulfill(json={"ok": True})
                if u.path == "/api/customers" and r.request.method == "POST":
                    body = r.request.post_data_json
                    creates.append(body)
                    return r.fulfill(json={"customer": {"id": "cust_created_fixture", **body}})
                if r.request.method != "GET":
                    unexpected.append((r.request.method, u.path))
                    return r.abort()
                if u.path.startswith("/api/"):
                    ws = int(parse_qs(u.query).get("workspace_id", [71])[0])
                    if u.path == "/api/workspaces":
                        return r.fulfill(json={"workspaces": W})
                    if u.path == "/api/connections":
                        return r.fulfill(json={"workspace_id": ws, "role": "owner", "connections": [
                            {"id": ws, "workspace_id": ws, "platform": "Instagram", "handle": "@fixture",
                             "status": "connected", "provider": "bulkpublish"}]})
                    if u.path == "/api/customers":
                        requests.append(ws)
                        if ws == 72:
                            count_b[0] += 1
                            if count_b[0] == 1:
                                return r.fulfill(status=503, json={"error": "Fixture offline"})
                            if count_b[0] == 3:
                                pending.append(r)
                                return
                        return r.fulfill(json=payload(ws))
                    for w in W:
                        if u.path == f"/api/workspaces/{w['id']}/members":
                            return r.fulfill(json={"workspace": w, "role": "owner", "members": []})
                    return r.fulfill(json={"posts": [], "audit": []})
                p = ROOT / (u.path.lstrip("/") or "index.html")
                return r.fulfill(path=p) if p.is_file() else r.fulfill(status=404)
            ctx.route("**/*", serve)
            page = ctx.new_page()
            page.set_default_timeout(6000)
            l = page.locator
            page.goto(BASE + "/#calendar")
            client = l("#au-cal-client-filter")
            expect(client.locator("option")).to_have_text(["All clients", "Client: Workspace A group"])
            client.select_option("cust_fixture_A")
            expect(client).to_have_value("cust_fixture_A")
            page.goto(BASE + "/#team")
            selector = l("#team-ws-select")
            expect(selector).to_have_value("71")
            selector.select_option("72")
            expect(l("#au-client-sidebar")).to_contain_text("Could not load client groups")
            expect(client.locator("option")).to_have_text(["Client groups unavailable"])
            expect(l("#au-client-sidebar")).not_to_contain_text("On this device")
            page.goto(BASE + "/#calendar")
            l("#au-cal-client-retry").click()
            expect(client.locator("option")).to_have_text(["All clients", "Client: Workspace B group"])
            expect(client).to_have_value("")
            page.goto(BASE + "/#team")
            selector.select_option("71")
            expect(client.locator("option")).to_have_text(["All clients", "Client: Workspace A group"])
            selector.select_option("72")
            expect(client).to_be_disabled()
            for _ in range(20):
                if pending:
                    break
                page.wait_for_timeout(50)
            assert pending and requests.count(72) == 3
            selector.select_option("71")
            expect(client.locator("option")).to_have_text(["All clients", "Client: Workspace A group"])
            pending.pop().fulfill(json=payload(72))
            page.goto(BASE + "/#calendar")
            expect(client.locator("option")).to_have_text(["All clients", "Client: Workspace A group"])
            expect(client).to_have_value("")
            if width == 1440:
                l("#au-client-sidebar").get_by_role("button",name="Manage clients",exact=True).click()
                l("#au-cust-name").fill("New hosted fixture group")
                page.get_by_role("button",name="Create client group",exact=True).click()
                expect(client.locator("option")).to_have_text(
                    ["All clients", "Client: Workspace A group", "Client: New hosted fixture group"])
                assert len(creates) == 1 and creates[0]["workspace_id"] == 71
                assert page.evaluate("JSON.parse(localStorage.getItem('sm-client-groups'))") == LOCAL
                l("dialog[data-client-groups]").get_by_role("button",name="Close",exact=True).click()
            page.goto(BASE + "/#settings")
            l('[data-act="backendLogout"]').click()
            expect(client.locator("option")).to_have_text(["All clients", "Client: On this device"])
            assert page.evaluate("JSON.parse(localStorage.getItem('sm-client-groups'))") == LOCAL
            assert not unexpected, unexpected
            print(width, "PASS active client scope; failure/retry; delayed reply discarded; local data unchanged", flush=True)
    browser.close()
