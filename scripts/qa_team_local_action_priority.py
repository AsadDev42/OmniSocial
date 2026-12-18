from pathlib import Path
from urllib.parse import urlsplit,quote
from playwright.sync_api import sync_playwright,expect
import os,json,tempfile
ROOT=Path(__file__).resolve().parents[1]
BASE="http://localhost:8920/"
NAME="Fixture local assignee"
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,
                         args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (320,390,1440):
        mobile=width<=760
        height=568 if width==320 else 844 if width==390 else 900
        def setup(role=None):
            ctx=b.new_context(viewport={"width":width,"height":height},is_mobile=mobile,has_touch=mobile,
                              reduced_motion="reduce",service_workers="block")
            if role:
                val=json.dumps({"url":BASE.rstrip("/"),"email":"fixture@example.invalid","token":"fixture-only"})
                ctx.add_init_script("if(top===window)localStorage.setItem('sm-backend',"+json.dumps(val)+");")
            writes=[]; external=[]
            def serve(req):
                u=urlsplit(req.request.url)
                if u.netloc!="localhost:8920":
                    external.append(req.request.url);return req.abort()
                if u.path.startswith("/api/"):
                    if not role or req.request.method!="GET":
                        writes.append((req.request.method,u.path))
                        return req.fulfill(status=403,json={"error":"No writes allowed"})
                    workspace={"id":21,"name":"Fixture workspace","role":role,"owner_id":28}
                    if u.path=="/api/workspaces":
                        return req.fulfill(json={"workspaces":[workspace],"assignment_members":[]})
                    if u.path=="/api/workspaces/21/members":
                        return req.fulfill(json={"workspace":workspace,"role":role,"members":[
                            {"id":29,"user_id":28,"name":"Fixture owner","email":"fixture@example.invalid","role":"owner","status":"active"}
                        ],"owner_count":1})
                    return req.fulfill(json={"posts":[],"audit":[],"connections":[]})
                file=ROOT/(u.path.strip("/") or "index.html")
                return req.fulfill(path=file) if file.is_file() else req.fulfill(status=404)
            ctx.route("**/*",serve)
            return ctx,ctx.new_page(),writes,external
        def act(el):
            el.tap() if mobile else el.click()
        ctx,p,writes,external=setup()
        p.goto(BASE+"#dashboard")
        act(p.get_by_role("button",name="Plan on this device",exact=True))
        if mobile:
            act(p.locator("#more-open"))
            act(p.locator("#more-list [data-more-section=team]"))
        else:
            act(p.locator("#nav [data-s=team]"))
        expect(p).to_have_url(BASE+"#team")
        local=p.locator("#emp-open")
        signin=p.locator("#team-server-entry button")
        expect(local).to_be_visible()
        expect(signin).to_be_visible()
        expect(p.locator("#toast")).to_be_hidden(timeout=7000)
        lb,sb=local.bounding_box(),signin.bounding_box()
        print(width,"first view",height,"local",round(lb["y"]),round(lb["y"]+lb["height"]),
              "server",round(sb["y"]),round(sb["y"]+sb["height"]),flush=True)
        if os.getenv("TEAM_UX_SCREENSHOTS")=="1":
            p.screenshot(path=str(Path(tempfile.gettempdir())/f"omni-team-ux-candidate-{width}.png"))
        assert lb["y"]+lb["height"]<=height-(64 if mobile else 0),(lb,sb)
        assert p.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        assert p.locator(".team-access-grid").evaluate("e=>e.firstElementChild.id==='team-local-panel'")
        expect(local).to_have_class("btn")
        assert p.locator("#team-local-panel").evaluate("e=>getComputedStyle(e).borderTopWidth==='0px'")
        assert p.locator("#team-access-status").evaluate("e=>getComputedStyle(e).borderTopWidth==='0px'")
        if mobile:assert lb["height"]>=44
        if mobile:
            access=p.locator("#team-access-jump")
            expect(access).to_be_in_viewport()
            act(access)
            expect(p.locator("#workspace-access-title")).to_be_focused()
            expect(p).to_have_url(BASE+"#team")
        local.press("Enter") if not mobile else act(local)
        expect(p.locator("#emp-name")).to_be_focused()
        p.locator("#emp-name").fill(NAME)
        act(p.locator("#emp-save"))
        expect(p.locator("#emp-list")).to_contain_text(NAME)
        expect(local).to_be_focused()
        row=p.locator("#emp-list [data-employee-id]")
        edit=row.get_by_role("button",name="Edit",exact=True)
        expect(row.locator("select")).to_have_count(0)
        expect(p.locator("#nav-team")).to_have_text("1 local")
        expect(row).to_contain_text("Local role: Editor")
        assert row.locator("button").evaluate_all(
            "(buttons, min) => buttons.every(el => Math.min(el.getBoundingClientRect().width, el.getBoundingClientRect().height) >= min)",
            44 if mobile else 40)
        act(edit)
        expect(p.locator("#emp-name")).to_be_focused()
        p.locator("#emp-role").select_option("admin")
        act(p.locator("#emp-save"))
        expect(edit).to_be_focused()
        expect(p.locator("#toast")).to_contain_text("Local assignee updated in this browser.")
        expect(row).to_contain_text("Local role: Admin")
        act(edit)
        p.locator("#emp-role").select_option("viewer")
        act(p.locator("#emp-form").get_by_role("button",name="Cancel"))
        expect(row).to_contain_text("Local role: Admin")
        p.reload()
        expect(row).to_contain_text("Local role: Admin")
        expect(p.locator("#nav-team")).to_have_text("1 local")
        assert p.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        act(signin)
        expect(p.locator("#be-url")).to_be_focused()
        expect(p.locator("#be-url")).to_be_in_viewport()
        p.go_back()
        expect(row).to_contain_text("Local role: Admin")
        print(width,"PASS one local role editor, touch sizing, Edit/Save, Cancel, reload and Team → Settings → Back",flush=True)
        p.goto(BASE+"#composer")
        expect(p.locator("#p-assignee").get_by_text(NAME,exact=True)).to_have_count(1)
        p.locator("#p-assignee").select_option(label=NAME)
        p.locator("#p-text").fill("Exact local assignee draft")
        p.reload()
        expect(p.locator("#p-assignee option:checked")).to_have_text(NAME)
        assert not writes and not external,(writes,external)
        print(width,"PASS saved local assignee appears in exact Compose options and draft after reload; no server calls",flush=True)
        ctx.close()

        # Actual incoming invitation URL must still take precedence over local work.
        ctx,p,writes,external=setup()
        p.goto(BASE+"#team?invite_ws=21&invite_token=fixture-invite-token-21&be="+quote(BASE.rstrip("/"),safe=""))
        expect(p.get_by_text("Join the invited workspace",exact=True)).to_be_focused()
        assert p.locator(".team-access-grid").evaluate("e=>e.firstElementChild.classList.contains('team-online-panel')")
        expect(p.get_by_role("button",name="Sign in or create account",exact=True)).to_be_visible()
        expect(p.locator("#team-invite-controls")).to_be_hidden()
        act(p.get_by_role("button",name="Dismiss invitation",exact=True))
        expect(p.locator("#emp-open")).to_be_focused()
        expect(p.locator("#team-status")).to_have_text("Sign in to invite teammates and manage shared workspace access.")
        assert p.locator(".team-access-grid").evaluate("e=>e.firstElementChild.id==='team-local-panel'")
        assert not writes and not external,(writes,external)
        ctx.close()

        # Use mock-verified scoped responses only, never authenticate or send an invitation.
        for role in ("owner","viewer"):
            ctx,p,writes,external=setup(role)
            p.goto(BASE+"#team")
            expect(p.locator("#team-status")).to_contain_text("Your role: "+role.capitalize())
            assert p.locator(".team-access-grid").evaluate("e=>e.firstElementChild.classList.contains('team-online-panel')")
            expect(p.locator("#team-list")).to_contain_text("Fixture owner")
            expect(p.locator("#emp-open")).to_have_class("ghost")
            expect(p.locator("#team-server-entry")).to_be_hidden()
            if role=="owner":
                expect(p.get_by_role("button",name="Create invitation link",exact=True)).to_be_visible()
                expect(p.locator("#ws-delete-btn")).to_be_visible()
                assert p.locator("#team-list").bounding_box()["y"] < p.locator("#ws-actions").bounding_box()["y"]
                expect(p.locator("#ws-leave-btn")).to_be_disabled()
            else:
                expect(p.locator("#team-invite-controls")).to_be_hidden()
                expect(p.locator("#ws-delete-btn")).to_be_hidden()
                expect(p.locator("#team-audit-wrap")).to_be_hidden()
            assert not writes and not external,(writes,external)
            ctx.close()
        print(width,"PASS incoming invite remains first and focused; owner access preserved, viewer still restricted",flush=True)
    b.close()
