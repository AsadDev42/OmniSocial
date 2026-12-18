"""A real fresh owner invites an Editor and Admin before exact Queue handoff; no emails or providers."""
import argparse
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
from secrets import token_urlsafe
import sqlite3
import subprocess
import tempfile
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = """
const express=require('./backend/node_modules/express');
const {createApp}=require('./backend/src/app'),{openDb}=require('./backend/src/db');
const db=openDb(process.argv[1]), site=express();
site.use(express.static(process.cwd()));
site.use(createApp(db,{registrationOpen:true,jwtSecret:require('node:crypto').randomBytes(32).toString('hex'),
  env:{}, fetchImpl(){throw Error('All provider traffic is forbidden');}}));
site.listen(0,'127.0.0.1',function(){console.log(this.address().port)});
"""
ACCOUNT = "@synthetic_review_workspace"
FUTURE = (datetime.now(timezone.utc) + timedelta(days=12)).date().isoformat()
CAPTION = "A fictional editor's first workspace review"
PROTECTED = "Separate unsent Personal caption; never a workspace post"


def run(browser, base, db, width, baseline, required=False):
    contexts, outbound, writes, errors = [], [], [], []
    legacy=set()
    identities = {role: f"fresh-{role}-{width}@example.invalid" for role in ("owner", "editor", "admin")}
    studio = f"Fresh review studio {width}"
    mobile = width < 500

    def act(control):
        control.tap() if mobile else control.press("Enter")

    def page(role):
        ctx = browser.new_context(viewport={"width": width, "height": 900}, has_touch=mobile,
                                  is_mobile=mobile, reduced_motion="reduce")
        contexts.append(ctx)
        ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=base)

        def route(r):
            request = r.request
            u = urlsplit(request.url)
            if u.netloc != urlsplit(base).netloc:
                outbound.append(u.path)
                return r.abort()
            if u.path == "/sw.js":
                return r.fulfill(status=404)
            method = request.method
            if u.path.startswith("/api/") and method not in ("GET", "HEAD", "OPTIONS"):
                writes.append((role, method, u.path))
                allowed = ((method == "POST" and
                            (u.path in ("/api/auth/register", "/api/workspaces", "/api/posts") or
                             re.fullmatch(r"/api/workspaces/\d+/(invite|accept)", u.path) or
                             re.fullmatch(r"/api/posts/\d+/(review-decision|review-opinion)", u.path)))
                           or (method == "PUT" and (re.fullmatch(r"/api/posts/\d+", u.path) or
                               (required and re.fullmatch(r"/api/workspaces/\d+/two-person-approval",u.path)))))
                if not allowed:
                    return r.abort()
            if method=="GET" and role in legacy and re.fullmatch(r"/api/workspaces/\d+/members",u.path):
                src=r.fetch()
                payload=src.json()
                payload.get("workspace",{}).pop("required_approvals",None)
                return r.fulfill(response=src,json=payload)
            return r.continue_()

        ctx.route("**/*", route)
        p = ctx.new_page()
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.set_default_timeout(8500)
        return p

    def nav(p, target):
        menu = p.locator(f'#nav [data-s="{target}"]')
        low = p.locator(f'#bottomnav [data-s="{target}"]')
        if menu.is_visible():
            act(menu)
        elif low.is_visible():
            act(low)
        else:
            act(p.locator("#more-open"))
            act(p.locator(f'#more-list [data-more-section="{target}"]'))
        expect(p.locator("#s-"+target)).to_be_visible()

    def signup(p, role):
        l = p.locator
        l("#be-url").fill(base)
        l("#be-email").fill(identities[role])
        l("#be-pass").fill(token_urlsafe(25))
        with p.expect_response(lambda r: r.url.endswith("/api/auth/register") and r.request.method == "POST") as created:
            act(p.get_by_role("button", name="Create account", exact=True))
            if l("#ask-dialog").is_visible():
                act(l("#ask-ok"))
        assert created.value.status == 201

    def invite(p, role):
        p.locator("#team-email").fill(identities[role])
        p.locator("#team-role").select_option(role)
        act(p.get_by_role("button", name="Create invitation link", exact=True))
        row = p.locator("#team-list .item").filter(has_text=identities[role])
        expect(row).to_contain_text("Invited")
        act(row.get_by_role("button", name="Copy invitation link", exact=True))
        expect(p.locator("#toast")).to_contain_text("Invitation link copied")
        value = p.evaluate("navigator.clipboard.readText()")
        parsed = urlsplit(value)
        assert parsed.netloc == urlsplit(base).netloc
        assert parse_qs(parsed.fragment.split("?", 1)[1])["invite_ws"] == [str(ws)]
        return value

    def join(role, link):
        p = page(role)
        p.goto(link, wait_until="domcontentloaded")
        expect(p.locator("#team-accept-details")).to_have_attribute("open", "")
        assert "invite_token" not in p.url
        act(p.get_by_role("button", name="Sign in or create account", exact=True))
        if p.locator("#ask-dialog").is_visible():
            act(p.locator("#ask-ok"))
        expect(p.locator("#s-settings")).to_be_visible()
        signup(p, role)
        expect(p.locator("#team-accept-details")).to_be_visible()
        with p.expect_response(lambda r: r.url.endswith(f"/api/workspaces/{ws}/accept")) as accepted:
            act(p.get_by_role("button", name="Join workspace", exact=True))
        assert accepted.value.status == 200
        expect(p.locator("#toast")).to_contain_text("Workspace joined")
        expect(p.locator("#team-ws-select")).to_have_value(str(ws))
        assert not p.evaluate("sessionStorage.getItem('sm-invite-landing-v2')")
        p.reload(wait_until="domcontentloaded")
        expect(p.locator("#team-ws-select")).to_have_value(str(ws))
        expect(p.locator("#team-status")).to_contain_text(f"Your role: {role.title()}")
        assert p.evaluate("localStorage.getItem('sm-workspace-id')") == str(ws)
        with sqlite3.connect(db) as con:
            assert con.execute("SELECT role,status,invite_token_hash FROM workspace_members WHERE workspace_id=? AND email=?",
                               (ws, identities[role])).fetchone() == (role, "active", None)
        return p

    def filter_workspace(p, selection):
        if p.locator("#q-filter-toggle").is_visible() and not p.locator("#q-workspace").is_visible():
            act(p.locator("#q-filter-toggle"))
        p.locator("#q-workspace").select_option(selection)
        expect(p.locator("#q-workspace")).to_have_value(selection)

    def state():
        with sqlite3.connect(db) as con:
            return con.execute("SELECT id,workspace_id,author_id,status,approved_by FROM posts WHERE text=? AND workspace_id=?",
                               (CAPTION, ws)).fetchone()

    def user_id(role):
        with sqlite3.connect(db) as con:
            return con.execute("SELECT id FROM users WHERE email=?", (identities[role],)).fetchone()[0]

    try:
        owner = page("owner")
        owner.goto(base + "/#queue", wait_until="domcontentloaded")
        act(owner.locator("#entry-start"))
        signup(owner, "owner")
        expect(owner.locator("#connect-list")).to_contain_text("No connections yet")
        nav(owner, "team")
        owner.locator("#team-new-ws").fill(studio)
        act(owner.get_by_role("button", name="Create workspace", exact=True))
        expect(owner.locator("#online-invite-scope")).to_contain_text(studio)
        with sqlite3.connect(db) as con:
            ws = con.execute("SELECT id FROM workspaces WHERE name=?", (studio,)).fetchone()[0]
            # Only verified-channel eligibility is a fixture; all seats and posts use the UI.
            con.execute("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES(?,'Instagram',?,'connected')",
                        (ws, ACCOUNT))
        policy=owner.get_by_role("region",name="Two-person approval",exact=True)
        expect(policy.locator("#team-approval-state")).to_have_text("Off")
        expect(policy.get_by_role("button",name="Require two-person approval",exact=True)).to_have_count(1)
        if required:
            act(policy.get_by_role("button",name="Require two-person approval",exact=True))
            act(owner.locator("#ask-cancel"))
            expect(policy.locator("#team-approval-state")).to_have_text("Off")
            assert not any("two-person-approval" in row[2] for row in writes)
            act(policy.get_by_role("button",name="Require two-person approval",exact=True))
            act(owner.locator("#ask-ok"))
            expect(policy.locator("#team-approval-state")).to_have_text("Required")
            expect(policy.get_by_role("button",name="Turn off two-person approval",exact=True)).to_be_visible()
        links = {role: invite(owner, role) for role in ("editor", "admin")}
        editor = join("editor", links["editor"])
        admin = join("admin", links["admin"])
        for other in (editor,admin):
            tile=other.get_by_role("region",name="Two-person approval",exact=True)
            expect(tile.locator("#team-approval-state")).to_have_text("Required" if required else "Off")
            expect(tile.get_by_role("button")).to_have_count(0)
        nav(editor, "queue")
        filter_workspace(editor, str(ws))
        expect(editor.locator("#q-day-scope")).to_be_hidden()
        new_post = editor.locator("#s-queue").get_by_role("button", name="New post", exact=True)
        act(new_post)
        l = editor.locator
        expect(l("#s-composer")).to_be_visible()
        expected_scope = "" if baseline else str(ws)
        expect(l("#p-workspace")).to_have_value(expected_scope)
        if not baseline:
            for field in ("#p-account", "#p-assignee", "#p-date"):
                expect(l(field)).to_have_value("")
        l("#p-platform").select_option("Instagram")
        l("#p-account").select_option(ACCOUNT)
        l("#p-text").fill(CAPTION)
        l("#p-date").fill(FUTURE)
        l("#p-time").fill("14:30")
        l("#p-tz").select_option("UTC")

        if baseline:
            l("#p-status").select_option("review")
            expect(l("#add-post-btn")).to_have_text("Save for local review")
            act(l("#add-post-btn"))
            assert state() is None
            nav(admin, "queue")
            filter_workspace(admin, str(ws))
            expect(admin.locator("#posts")).not_to_contain_text(CAPTION)
            assert editor.evaluate("JSON.parse(localStorage.getItem('sm-posts')).some(p=>p.text===" + json.dumps(CAPTION) + "&&!p.workspace_id)")
            assert not outbound and not errors
            print(f"{width}px baseline: joined Editor's Team-filtered New post opened Personal; actual local review not visible to Admin", flush=True)
            return

        expect(l("#p-status")).to_have_value("draft")
        expect(l("#p-status option[value=ready]")).to_be_disabled()
        expect(l("#p-status option[value=posted]")).to_be_disabled()
        act(l("#add-post-btn"))
        expect(l("#toast")).to_contain_text("Team post saved")
        first = state()
        assert first and first[1:] == (ws, user_id("editor"), "draft", None)

        # An independent Personal draft must not move into the Team during the handoff.
        nav(editor, "queue")
        filter_workspace(editor, "personal")
        act(new_post)
        l("#p-workspace").select_option("")
        l("#p-text").fill(PROTECTED)
        editor.wait_for_function("JSON.parse(localStorage.getItem('sm-composer-draft-v2')||'{}').text===" + json.dumps(PROTECTED))
        nav(editor, "queue")
        filter_workspace(editor, str(ws))
        act(new_post)
        expect(l("#ask-msg")).to_contain_text(studio)
        expect(l("#ask-msg")).to_contain_text("stay in Personal")
        expect(l("#ask-cancel")).to_be_focused()
        act(l("#ask-cancel"))
        expect(l("#s-queue")).to_be_visible()
        act(new_post)
        act(l("#ask-ok"))
        expect(l("#s-composer")).to_be_visible()
        expect(l("#p-workspace")).to_have_value(str(ws))
        expect(l("#p-text")).not_to_have_value(PROTECTED)
        assert editor.evaluate("JSON.parse(localStorage.getItem('sm-composer-draft-v2')).text") == PROTECTED

        nav(editor, "queue")
        filter_workspace(editor, str(ws))
        editor_card = l("#posts .item").filter(has_text=CAPTION)
        act(editor_card.get_by_role("button", name="Submit for review", exact=True))
        expect(editor_card.get_by_text("In review", exact=True)).to_be_visible()
        expect(editor_card.get_by_role("button", name="Approve", exact=True)).to_have_count(0)
        assert state() == (first[0], ws, user_id("editor"), "review", None)
        nav(admin, "queue")
        filter_workspace(admin, str(ws))
        admin_card = admin.locator("#posts .item").filter(has_text=CAPTION)
        expect(admin_card).to_contain_text(studio)
        expect(admin_card.get_by_text("In review", exact=True)).to_be_visible()
        expect(admin.locator("#posts")).not_to_contain_text(PROTECTED)
        input_name = "Team approvals" if required else "Team input"
        release_name = "Release to Ready" if required else "Approve"
        def add_input(p, card, choice, expected):
            act(card.get_by_role("button", name=input_name,exact=True))
            expect(p.locator("#ask-msg")).to_contain_text(expected)
            expect(p.locator("#ask-msg")).to_contain_text("Final release is separate" if required else "does not approve or publish")
            p.locator("#ask-select").select_option(choice)
            act(p.locator("#ask-ok"))
            expect(p.locator("#toast")).to_contain_text("The draft is still in review")
            assert state() == (first[0], ws, user_id("editor"), "review", None)

        owner.reload(wait_until="domcontentloaded")
        expect(owner.locator("#nav-accounts")).to_have_text("1 connected")
        nav(owner, "queue")
        filter_workspace(owner, str(ws))
        owner_card=owner.locator("#posts .item").filter(has_text=CAPTION)
        if required:
            add_input(owner,owner_card,"Approve this draft","0 of 2 approvals")
            act(admin_card.get_by_role("button", name=release_name,exact=True))
            act(admin.locator("#ask-ok"))
            expect(admin.locator("#toast")).to_contain_text("Two teammates must approve")
            assert state() == (first[0], ws, user_id("editor"), "review", None)
            add_input(admin,admin_card,"Approve this draft","1 of 2 approvals")
            admin.reload(wait_until="domcontentloaded")
            act(admin_card.get_by_role("button",name=input_name,exact=True))
            expect(admin.locator("#ask-msg")).to_contain_text("2 of 2 approvals")
            expect(admin.locator("#ask-select")).to_have_value("Approve this draft")
        else:
            add_input(owner,owner_card,"Support this draft","0 support · 0 suggest changes")
            add_input(admin,admin_card,"Suggest changes","1 support · 0 suggest changes")
            admin.reload(wait_until="domcontentloaded")
            act(admin_card.get_by_role("button",name=input_name,exact=True))
            expect(admin.locator("#ask-msg")).to_contain_text("1 support · 1 suggest changes")
            expect(admin.locator("#ask-select")).to_have_value("Suggest changes")
        act(admin.locator("#ask-cancel"))
        act(admin_card.get_by_role("button", name=release_name, exact=True))
        expect(admin.locator("#ask-msg")).to_contain_text(ACCOUNT)
        expect(admin.locator("#ask-msg")).to_contain_text("14:30")
        act(admin.locator("#ask-ok"))
        expect(admin_card.locator(".badge.ready")).to_have_text("Ready")
        assert state() == (first[0], ws, user_id("editor"), "ready", user_id("admin"))
        admin.reload(wait_until="domcontentloaded")
        expect(admin_card.locator(".badge.ready")).to_have_text("Ready")
        if required:
            act(admin_card.get_by_role("button",name="Return to Review",exact=True))
            act(admin.locator("#ask-ok"))
            expect(admin_card.get_by_text("In review",exact=True)).to_be_visible()
            act(admin_card.get_by_role("button",name=input_name,exact=True))
            expect(admin.locator("#ask-msg")).to_contain_text("0 of 2 approvals")
            act(admin.locator("#ask-cancel"))
        with sqlite3.connect(db) as con:
            assert con.execute("SELECT COUNT(*) FROM posts WHERE workspace_id=?", (ws,)).fetchone()[0] == 1
            assert con.execute("SELECT COUNT(*) FROM publish_queue").fetchone()[0] == 0
            other = con.execute("SELECT id FROM workspaces WHERE owner_id=?", (user_id("editor"),)).fetchone()[0]
        assert other != ws
        nav(editor, "queue")
        filter_workspace(editor, str(other))
        act(new_post)
        expect(l("#s-queue")).to_be_visible()
        expect(l("#toast")).to_contain_text("in Team first to use its accounts")
        assert editor.evaluate("localStorage.getItem('sm-workspace-id')") == str(ws)
        assert not outbound and not errors, (outbound, errors)
        expected_writes = [
            ("editor", "POST", "/api/posts"),
            ("editor", "PUT", f"/api/posts/{first[0]}"),
            ("owner", "POST", f"/api/posts/{first[0]}/review-opinion"),
            ("admin", "POST", f"/api/posts/{first[0]}/review-opinion"),
            ("admin", "POST", f"/api/posts/{first[0]}/review-decision"),
        ]
        if required:
            expected_writes.insert(3, ("admin","POST",f"/api/posts/{first[0]}/review-decision"))
            expected_writes.append(("admin","POST",f"/api/posts/{first[0]}/review-decision"))
        assert [entry for entry in writes if entry[2].startswith("/api/posts")] == expected_writes, writes
        legacy.add("owner")
        nav(owner,"team")
        owner.reload(wait_until="domcontentloaded")
        expect(policy.locator("#team-approval-state")).to_have_text("Backend update required")
        expect(policy.get_by_role("button")).to_have_count(0)
        assert all(p.evaluate("document.documentElement.scrollWidth <= innerWidth") for p in (owner, editor, admin))
        print(f"{width}px PASS fresh Team journey, "+("required approval, release and reopen" if required else "advisory input and Admin release")+"; no delivery or email",flush=True)
    finally:
        for context in contexts:
            context.close()


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--expect-baseline", action="store_true")
    ap.add_argument("--width", type=int)
    ap.add_argument("--required",action="store_true")
    args = ap.parse_args()
    with tempfile.TemporaryDirectory(prefix="omni-review-seats-") as tmp, sync_playwright() as pw:
        db = str(Path(tmp)/"review.sqlite")
        env = {"PATH": os.environ["PATH"], "OMNI_QUIET_LOG": "1", "NODE_USE_ENV_PROXY": "0", "NO_PROXY": "127.0.0.1,localhost"}
        with subprocess.Popen(["node", "-e", SERVER, db], cwd=ROOT, stdout=subprocess.PIPE, text=True, env=env) as proc:
            try:
                base = "http://127.0.0.1:"+str(int(proc.stdout.readline()))
                b = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                       args=["--no-sandbox", "--disable-dev-shm-usage"])
                for w in (args.width,) if args.width else (320,390,1440):
                    run(b,base,db,w,args.expect_baseline,args.required)
                b.close()
            finally:
                proc.terminate()
