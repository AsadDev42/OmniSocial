"""A connection history item stays bound to the workspace which opened it."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import expect, sync_playwright

root=Path(__file__).resolve().parents[1]
base="http://localhost:8995"
handle="@fixture_shared"
ws=[{"id":71,"name":"First workspace","role":"owner"},{"id":72,"name":"Second workspace","role":"owner"}]
seed={"sm-backend":{"url":base,"email":"fixture@example.invalid","token":"fixture-only"},
      "sm-accounts-list":[{"name":"Instagram","user":handle}]}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390,1440):
        with browser.new_context(viewport={"width":width,"height":900},has_touch=width<761,
                                 service_workers="block",reduced_motion="reduce") as ctx:
            forbidden=[]
            ctx.add_init_script(f"""for(const [k,v] of Object.entries({json.dumps(seed)}))
                if(!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(v));
                if(!localStorage.getItem('sm-workspace-id')) localStorage.setItem('sm-workspace-id','71');""")
            def serve(r):
                u=urlsplit(r.request.url)
                if u.netloc!="localhost:8995" or r.request.method!="GET":
                    forbidden.append(r.request.url)
                    return r.abort()
                if u.path.startswith("/api/"):
                    if u.path=="/api/workspaces": return r.fulfill(json={"workspaces":ws})
                    if u.path=="/api/connections":
                        scope=int(parse_qs(u.query).get("workspace_id",[71])[0])
                        rows=[dict(id=scope*10,workspace_id=scope,platform="Instagram",handle=handle,
                                   status="connected",provider="bulkpublish")]
                        extra=dict(rows[0],id=scope*10+1,handle="@only_second")
                        return r.fulfill(json=dict(workspace_id=scope,role="owner",
                                                   connections=rows+([extra] if scope==72 else [])))
                    for w in ws:
                        if u.path==f"/api/workspaces/{w['id']}/members":
                            return r.fulfill(json=dict(workspace=w,role="owner",members=[]))
                    return r.fulfill(json={"posts":[],"audit":[]})
                p=root/(u.path.lstrip("/") or "index.html")
                return r.fulfill(path=p) if p.is_file() else r.fulfill(status=404)
            ctx.route("**/*",serve); page=ctx.new_page(); page.set_default_timeout(5500)
            l=page.locator
            page.goto(base+"/#accounts")
            exact=page.get_by_role("button",name=f"Connection details for Instagram {handle}",exact=True)
            l("#acc-search").fill(handle)
            exact.click()
            expect(l("#connections-title")).to_have_text("Connection details")
            expect(l("#connect-list .item")).to_have_count(1)
            page.reload()
            expect(l("#connections-title")).to_have_text("Connection details")
            page.goto(base+"/#team")
            expect(l("#team-ws-select")).to_have_value("71")
            l("#team-ws-select").select_option("72")
            expect(l("#team-ws-name")).to_contain_text("Second workspace")
            page.go_back()
            expect(l("#s-connect")).to_be_visible()
            expect(l("#connections-title")).to_have_text("Connections")
            expect(l("#s-connect .pagehead .sub")).to_contain_text("different workspace")
            expect(l("#connect-list")).to_contain_text("@only_second")
            expect(l("#conn-toolbar")).to_be_visible()
            page.reload()
            expect(l("#connections-title")).to_have_text("Connections")
            expect(l("#connect-list")).to_contain_text("@only_second")
            page.go_back()
            expect(l("#s-accounts")).to_be_visible()
            expect(l("#acc-search")).to_have_value("")
            expect(l("#accounts-list")).to_contain_text("@only_second")
            page.goto(base+"/#accounts")
            exact.click()
            expect(l("#connections-title")).to_have_text("Connection details")
            expect(l("#connect-list .item")).to_have_count(1)
            expect(l("#connect-list")).not_to_contain_text("@only_second")
            assert not forbidden,forbidden
            print(width,"PASS workspace-bound details through Back, reload, and reopening exact current account",flush=True)
    browser.close()
