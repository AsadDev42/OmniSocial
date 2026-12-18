"""Verify exact Accounts → Connections scope with genuine app controls."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8994/"
SHARED = "@fixture_shared"
EXPIRED = "@fixture_expired"
VERIFIED = "@fixture_verified"
DISABLED = "@fixture_disabled"
MANUAL = "@fixture_manual"
ORPHAN = "@fixture_local_only"

def fixture(platform, handle):
    return dict(name=platform, user=handle, url="", color="#8b5cf6")

def connection(i, platform, handle, status):
    return dict(id=i, platform=platform, handle=handle, provider="bulkpublish",
                workspace_id=71, status=status)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                  args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in map(int,os.getenv("ACCOUNT_WIDTHS","320,390,1440").split(",")):
        touch=width<=760
        def activate(el):
            return el.tap() if touch else el.click()
        def setup(role=None, available=True, profiles=False):
            context=browser.new_context(viewport={"width":width,"height":900},is_mobile=touch,
                                        has_touch=touch,service_workers="block",reduced_motion="reduce")
            writes=[]; external=[]
            if role:
                seed={"sm-backend":{"url":BASE.rstrip("/"),"email":"fixture@example.invalid","token":"fixture"},
                      "sm-accounts-list":[fixture("Instagram",SHARED),fixture("TikTok",SHARED),fixture("Instagram",EXPIRED)]}
                context.add_init_script("if(window===top)for(const [k,v] of Object.entries("+json.dumps(seed)+
                                        ")) if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));")
            def route(req):
                url=urlsplit(req.request.url)
                if url.netloc!="localhost:8994":
                    external.append(req.request.url)
                    return req.abort()
                if url.path.startswith("/api/"):
                    if req.request.method!="GET":
                        writes.append((req.request.method,url.path))
                        return req.fulfill(status=403,json={"error":"No writes authorized in this fixture"})
                    fixtures=[
                        connection(72,"Instagram",SHARED,"pending"),
                        {**connection(73,"Instagram",EXPIRED,"connected"),"expiry_state":"expired"},
                        connection(74,"TikTok",SHARED,"connected"),
                        connection(75,"Instagram",VERIFIED,"connected"),
                        {**connection(76,"Bluesky",DISABLED,"connected"),"provider":"direct","disabled":True,
                         "publishing_queue":{"paused":False,"revision":2}},
                        {**connection(77,"TikTok",MANUAL,"connected"),"provider":"manual"},
                    ]
                    if profiles:
                        fixtures.extend([
                            connection(78,"TikTok",VERIFIED,"connected"),
                            connection(79,"Facebook Page","@ambiguous_page","connected"),
                            connection(80,"Instagram","123456789","connected"),
                            connection(81,"Threads","@pending_threads","pending"),
                            connection(83,"Threads","@..","connected"),
                            {**connection(82,"X (Twitter)","@disabled_profile","connected"),"disabled":True},
                        ])
                    if not available:
                        fixtures=fixtures[4:] # Only a disabled and a manual record.
                    if url.path=="/api/connections" and role:
                        return req.fulfill(json={"workspace_id":71,"role":role,"connections":fixtures})
                    if url.path=="/api/workspaces" and role:
                        return req.fulfill(json={"workspaces":[{"id":71,"name":"Fixture workspace","role":role}]})
                    return req.fulfill(json={"posts":[],"audit":[],"members":[]})
                file=ROOT/(url.path.strip("/") or "index.html")
                return req.fulfill(path=file) if file.is_file() else req.fulfill(status=404)
            context.route("**/*",route)
            page=context.new_page()
            page.set_default_timeout(5500)
            page.goto(BASE+"#accounts")
            return context,page,writes,external

        def exact(page,platform,handle):
            button=page.get_by_role("button",name=f"Connection details for {platform} {handle}",exact=True)
            activate(button)
            expect(page).to_have_url(BASE+"#connect")
            expect(page.locator("#connections-title")).to_be_focused()
            expect(page.locator("#connections-title")).to_have_text("Connection details")
            expect(page.locator("#s-connect .pagehead .sub")).to_have_text(f"{platform} · {handle}")
            expect(page.locator("#conn-toolbar")).to_be_hidden()
            rows=page.locator("#connect-list .item")
            expect(rows).to_have_count(1)
            expect(rows.first).to_contain_text(platform)
            expect(rows.first).to_contain_text(handle)
            if width <= 580:
                expect(rows.first).to_have_css("display","grid")
                assert rows.first.evaluate("""row => {
                    const actions = row.querySelector('.acts');
                    const main = row.querySelector('.main');
                    if (!actions?.getClientRects().length) return true;
                    const a = actions.getBoundingClientRect(), b = main.getBoundingClientRect();
                    return a.top >= b.bottom - 1 && a.right <= innerWidth + 1;
                }"""), "An action squeezed into the account identity column"
            assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
            return rows.first

        context,p,writes,external=setup()
        for platform in ("Instagram","TikTok"):
            activate(p.locator("#add-account-btn"))
            p.locator("#qa-platform").select_option(platform)
            p.locator("#qa-handle").fill(SHARED)
            activate(p.get_by_role("button",name="Save account",exact=True))
        saved_rows=p.locator("#accounts-list .item")
        expect(saved_rows).to_have_count(2)
        expect(saved_rows.first).to_have_css("border-bottom-width","1px")
        for saved_row in saved_rows.all():
            expect(saved_row).to_have_css("border-top-width","0px")
            expect(saved_row.locator(".note-input")).to_be_visible()
            if width <= 580:
                expect(saved_row).to_have_css("display","grid")
        row=exact(p,"Instagram",SHARED)
        expect(row).to_contain_text("Not connected")
        expect(row).not_to_contain_text("TikTok")
        activate(row.get_by_role("button",name="Mark locally",exact=True))
        expect(p.locator("#ask-msg")).to_contain_text(f"Mark {SHARED} on Instagram")
        activate(p.locator("#ask-cancel"))
        expect(row).to_contain_text("Not connected")
        activate(row.get_by_role("button",name="Mark locally",exact=True))
        activate(p.locator("#ask-ok"))
        expect(row).to_contain_text("not a verified connection")
        p.go_back()
        ig=p.locator("#accounts-list .item").filter(has_text="Instagram")
        expect(ig).to_contain_text("Marked locally")
        expect(p.locator("#accounts-list .item").filter(has_text="TikTok")).to_contain_text("Not connected")
        p.go_forward()
        p.reload()
        expect(p.locator("#connections-title")).to_have_text("Connection details")
        expect(row).to_contain_text("Marked locally")
        activate(p.get_by_role("button",name="View all connections",exact=True))
        expect(p.locator("#connect-list .item")).to_have_count(2)
        p.go_back(); expect(p.locator("#connect-list .item")).to_have_count(1)
        p.go_forward(); expect(p.locator("#connect-list .item")).to_have_count(2)

        activate(p.get_by_role("button",name="Mark local account",exact=True))
        p.locator("#ask-select").select_option("Instagram")
        activate(p.get_by_role("button",name="Continue",exact=True))
        p.locator("#ask-input").fill(ORPHAN)
        activate(p.locator("#ask-ok"))
        expect(p.locator("#ask-msg")).to_contain_text("does not verify or connect")
        activate(p.locator("#ask-ok"))
        orphan=p.locator("#connect-list .item").filter(has_text="fixture_local_only")
        expect(orphan).to_contain_text("Not saved as an account for drafts")
        p.reload()
        expect(orphan).to_contain_text("Marked locally")
        p.goto(BASE+"#composer")
        expect(p.locator("#p-account option").filter(has_text="fixture_local_only")).to_have_count(0)
        p.go_back()
        expect(orphan).to_contain_text("Marked locally")
        activate(orphan.get_by_role("button",name="Remove local mark",exact=True))
        activate(p.locator("#ask-cancel"))
        expect(orphan).to_have_count(1)
        activate(orphan.get_by_role("button",name="Remove local mark",exact=True))
        activate(p.locator("#ask-ok"))
        expect(orphan).to_have_count(0)
        assert len(p.evaluate("JSON.parse(localStorage.getItem('sm-accounts-list'))"))==2
        p.goto(BASE+"#composer")
        expect(p.locator("#p-account option").filter(has_text="fixture_local_only")).to_have_count(0)
        assert not writes and not external,(writes,external)
        context.close()

        for role in ("owner","viewer"):
            context,p,writes,external=setup(role)
            directory=p.locator("#accounts-list")
            expect(directory).to_contain_text("Pending verification")
            expect(p.locator("#nav-accounts")).to_have_text("2 connected")
            expect(p.locator("#nav button[data-s=connect]")).to_have_count(0)
            expect(p.locator("#accounts-conn-summary")).to_contain_text("2 verified provider connections")
            expect(p.locator("#accounts-conn-summary")).to_contain_text("0 verified direct accounts")
            p.locator("#acc-search").fill("Bluesky")
            p.locator("#acc-group").select_option("text")
            p.locator("#acc-conn").select_option("disabled")
            expect(directory.locator(".item")).to_have_count(1)
            disabled=exact(p,"Bluesky",DISABLED)
            expect(disabled).to_contain_text("Disabled")
            expect(disabled).not_to_contain_text("Provider confirmed this exact account")
            expect(disabled.locator("[data-publishing-id], [data-act=connectPlatform]")).to_have_count(0)
            expect(p.locator('#nav [data-s=accounts]')).to_have_attribute("aria-current","page")
            p.reload()
            expect(p.locator("#connect-list .item")).to_have_count(1)
            expect(p.locator("#connect-list .item")).to_contain_text(DISABLED)
            p.go_back()
            expect(directory.locator(".item")).to_have_count(1)
            expect(p.locator("#acc-search")).to_have_value("Bluesky")
            expect(p.locator("#acc-group")).to_have_value("text")
            expect(p.locator("#acc-conn")).to_have_value("disabled")
            expect(p.locator("#accounts-title")).to_be_focused()
            p.locator("#acc-search").fill("")
            p.locator("#acc-group").select_option("")
            p.locator("#acc-conn").select_option("pending")
            expect(directory.locator(".item")).to_have_count(1)
            pending=exact(p,"Instagram",SHARED)
            expect(pending).to_contain_text("Provider confirmation is still missing")
            expect(pending.get_by_role("button",name="Finish verification",exact=True)).to_have_count(
                1 if role=="owner" else 0)
            p.go_back()
            expect(directory.locator(".item")).to_have_count(1)
            p.locator("#acc-conn").select_option("reconnect_needed")
            expired=exact(p,"Instagram",EXPIRED)
            expect(expired).to_contain_text("Reconnect required")
            expect(expired.locator(".connection-capabilities")).to_contain_text("Connection not verified")
            expect(expired.get_by_role("link",name="Open Inbox")).to_have_attribute("href","#inbox")
            expect(expired.get_by_role("link",name="Open Comments")).to_have_attribute("href","#comments")
            expect(expired.get_by_role("button",name="Reconnect",exact=True)).to_have_count(1 if role=="owner" else 0)
            p.go_back()
            p.locator("#acc-conn").select_option("connected")
            verified=exact(p,"TikTok",SHARED)
            expect(verified).to_contain_text("Provider confirmed this exact account")
            expect(verified.locator(".connection-capabilities")).to_contain_text("No connected reader")
            expect(verified.get_by_role("link",name="Open Analytics")).to_have_attribute("href","#analytics")
            if role=="owner":
                activate(verified.get_by_role("button",name="Disconnect",exact=True))
                expect(p.locator("#ask-msg")).to_contain_text(f"Disconnect {SHARED} on TikTok")
                activate(p.locator("#ask-cancel"))
            else:
                expect(verified.get_by_role("button",name="Disconnect",exact=True)).to_have_count(0)
            p.go_back()
            exact(p,"Instagram",VERIFIED) # Returned by the workspace, not saved locally.
            activate(p.get_by_role("button",name="View all connections",exact=True))
            p.locator("#conn-filter").select_option("pending")
            expect(p.locator("#connect-list .item")).to_have_count(1)
            expect(p.locator("#connect-list .item").first).to_contain_text("Pending verification")
            assert not writes and not external,(writes,external)
            context.close()
        for role in ("owner","viewer"):
            context,p,writes,external=setup(role, profiles=True)
            for platform, url in (
                ("Instagram","https://www.instagram.com/fixture_verified/"),
                ("TikTok","https://www.tiktok.com/@fixture_verified"),
            ):
                row=p.locator("#accounts-list .item").filter(has=p.get_by_role(
                    "button",name=f"Connection details for {platform} {VERIFIED}",exact=True))
                link=row.get_by_role("link",name=f"Open {platform} {VERIFIED} profile",exact=True)
                expect(link).to_have_attribute("href",url)
                expect(link).to_have_attribute("target","_blank")
                expect(link).to_have_attribute("rel","noopener noreferrer")
                expect(row.locator("[data-edit-account]")).to_have_count(0)
            for platform, handle in (
                ("Facebook Page","@ambiguous_page"),("Instagram","123456789"),
                ("Threads","@pending_threads"),("Threads","@.."),("X (Twitter)","@disabled_profile"),
                ("TikTok",MANUAL),("Bluesky",DISABLED),
            ):
                row=p.locator("#accounts-list .item").filter(has=p.get_by_role(
                    "button",name=f"Connection details for {platform} {handle}",exact=True))
                expect(row).to_have_count(1)
                expect(row.get_by_role("link")).to_have_count(0)
            expect(p.locator("#s-accounts .pagehead .sub")).to_contain_text("bios and covers")
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert not writes and not external,(writes,external)
            context.close()
        context,p,writes,external=setup("owner", available=False)
        expect(p.locator("#accounts-conn-summary")).to_contain_text("0 verified provider connections")
        p.goto(BASE+"#queue")
        expect(p.locator("#s-entry")).to_be_visible()
        activate(p.locator("#s-entry").get_by_role("button",name="Connect your accounts",exact=True))
        expect(p.locator("#s-connect")).to_be_visible()
        expect(p.locator("#connect-summary")).to_contain_text("0 /")
        expect(p.locator("#entry-continue")).to_be_hidden()
        assert not writes and not external,(writes,external)
        context.close()
        print(width,"PASS exact same-handle isolation; history/reload/filter/focus, local mark/add/remove, pending/verified/expired/disabled/manual, locked gate, owner/viewer fixtures, zero external or write requests",flush=True)
    browser.close()
