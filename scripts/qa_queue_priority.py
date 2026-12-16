"""Walk Queue → exact account → draft menu, against real app and isolated records."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LOCAL = "http://localhost:8794/"
NOW = datetime(2027, 1, 4, 12, tzinfo=timezone.utc)
ACCOUNT = "Instagram · @queue_brand · Personal"
LABEL = "Move draft to front"


def row(id_, text, account="@queue_brand", platform="Instagram", status="draft", day=8, order=100000000):
    return dict(id=id_, platform=platform, text=text, status=status, account=account,
                order=order, date=f"2027-01-{day:02d}", time="18:00", timezone="Asia/Karachi")


ROWS = [
    row(11, "First draft"), row(12, "Second draft", "QUEUE_BRAND", day=9),
    dict(row(13, "Urgent draft", day=10), comment="Leave this comment intact",
         variants={"Instagram": "An alternate caption"}, media="https://example.invalid/clip.mp4"),
    row(14, "Scheduled in the same account", status="ready", order=0),
    row(15, "Published in the same account", status="posted", day=3, order=1),
    row(16, "Similar handle in another account", "@queue_brand2", order=2),
    row(17, "Same handle on another network", platform="TikTok", order=3),
    row(18, "No account yet", "", order=4),
]
SEED = {"sm-posts": ROWS, "sm-accounts-list": [
    {"name": "Instagram", "user": "@queue_brand"},
    {"name": "Instagram", "user": "@queue_brand2"},
    {"name": "TikTok", "user": "@queue_brand"},
]}


def context(browser, width, base=LOCAL, seed=SEED):
    ctx = browser.new_context(viewport={"width": width, "height": 930}, is_mobile=width < 500,
                              has_touch=width < 500, service_workers="block", reduced_motion="reduce")
    ctx.set_default_timeout(18000)
    ctx.set_default_navigation_timeout(90000)
    api, external = [], []

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != urlsplit(base).netloc:
            external.append(route.request.url)
            return route.abort()
        if url.path.startswith("/api/"):
            api.append((route.request.method, url.path))
            return route.abort() if base == LOCAL else route.continue_()
        path = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    ctx.add_init_script("for (const [k,v] of Object.entries(" + json.dumps(seed) + ")) "
                        "if (localStorage.getItem(k)===null) localStorage.setItem(k,k==='sm-local-owner'?v:JSON.stringify(v));")
    return ctx, api, external


def open_queue(ctx, base=LOCAL):
    page = ctx.new_page()
    page.clock.set_fixed_time(NOW)
    page.goto(base + "#queue", wait_until="domcontentloaded")
    expect(page.locator("#s-queue")).to_be_visible()
    return page


def filter_account(page, label=ACCOUNT):
    account = page.get_by_role("combobox", name="Filter by account", exact=True)
    if not account.is_visible():
        page.locator("#q-filter-toggle").click()
    account.select_option(label=label)


def post(page, id_):
    return page.locator(f'#posts [data-post-id="{id_}"]')


def menu_for(page, id_):
    return post(page, id_).get_by_role("button", name="More", exact=True)


def prioritize(page, width):
    menu = menu_for(page, 13)
    button = post(page, 13).get_by_role("menuitem", name=LABEL, exact=True)
    if width < 500:
        menu.tap()
        button.tap()
    else:
        menu.press("Enter")
        expect(button).to_be_visible()
        for _ in range(12):
            if button.evaluate("el => el === document.activeElement"):
                break
            page.keyboard.press("ArrowDown")
        expect(button).to_be_focused()
        page.keyboard.press("Enter")
    return page.locator("#toast")


def snapshot(page):
    return page.evaluate("Object.fromEntries(JSON.parse(localStorage.getItem('sm-posts')).map(p=>[p.id,p]))")


def draft_ids(page):
    return page.locator("#posts [data-post-id]").evaluate_all(
        "els=>els.map(el=>+el.dataset.postId).filter(id=>[11,12,13].includes(id))")


def sort_control(page):
    return page.locator("#q-sort")


def verify_local(browser, width):
    ctx, api, external = context(browser, width)
    try:
        page = open_queue(ctx)
        expect(page.locator("#posts [data-act='prioritizeLocalDraft']")).to_have_count(0)
        filter_account(page)
        assert draft_ids(page) == [11, 12, 13]
        assert post(page, 11).get_by_role("menuitem", name=LABEL, include_hidden=True).count() == 0
        assert post(page, 14).get_by_role("menuitem", name=LABEL, include_hidden=True).count() == 0
        assert post(page, 15).get_by_role("menuitem", name=LABEL, include_hidden=True).count() == 0
        before = page.evaluate("Object.fromEntries(posts.map(p=>[p.id,p]))")
        toast = prioritize(page, width)
        expect(toast).to_contain_text("Only the manual order changed")
        expect(menu_for(page, 13)).to_be_focused()
        expect(sort_control(page)).to_have_value("manual")
        assert draft_ids(page) == [13, 11, 12]
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        after = snapshot(page)
        for id_, original in before.items():
            assert {**after[id_], "order": original["order"]} == original
            if int(id_) not in (11, 12, 13):
                assert after[id_] == original
        toast.get_by_role("button", name="Undo", exact=True).click()
        expect(toast).to_contain_text("Original draft order restored")
        assert draft_ids(page) == [11, 12, 13]
        assert snapshot(page) == before
        prioritize(page, width)
        page.reload()
        filter_account(page)
        expect(sort_control(page)).to_have_value("date")
        sort_control(page).select_option("manual")
        assert draft_ids(page) == [13, 11, 12]
        assert snapshot(page) == after
        filter_account(page, "TikTok · @queue_brand · Personal")
        expect(page.locator("#posts .text")).to_have_text("Same handle on another network")
        expect(page.locator("#posts [data-act='prioritizeLocalDraft']")).to_have_count(0)
        filter_account(page, "No account")
        expect(page.locator("#posts [data-act='prioritizeLocalDraft']")).to_have_count(0)
        assert not api and not external, (api, external)
        print(width, "PASS exact scope, keyboard focus, unchanged dates/status/media, legacy rank, Undo, reload", flush=True)
    finally:
        ctx.close()


def verify_conflict(browser, scenario):
    ctx, api, external = context(browser, 1440)
    try:
        first = open_queue(ctx)
        filter_account(first)
        toast = first.locator("#toast")
        if scenario == "storage full":
            before = snapshot(first)
            first.evaluate("""() => {
              const original = Storage.prototype.setItem;
              Storage.prototype.setItem = function (key, value) {
                if (key === 'sm-posts') throw new DOMException('Full','QuotaExceededError');
                return original.call(this,key,value);
              };
            }""")
            prioritize(first, 1440)
            expect(toast).to_contain_text("Browser storage is full")
            expect(sort_control(first)).to_have_value("date")
            assert snapshot(first) == before and draft_ids(first) == [11, 12, 13]
        else:
            second = open_queue(ctx)
            if scenario == "stale undo":
                prioritize(first, 1440)
                expect(toast).to_contain_text("Only the manual order changed")
                second.reload()
            post(second, 16).get_by_role("button", name="Edit", exact=True).click()
            second.locator("#p-text").fill("A newer saved draft in the other tab")
            second.locator("#add-post-btn").click()
            expect(second.locator("#toast")).to_contain_text("Post updated")
            newest = snapshot(second)
            assert newest["16"]["text"] == "A newer saved draft in the other tab"
            if scenario == "stale undo":
                toast.get_by_role("button", name="Undo", exact=True).click()
                expect(toast).to_contain_text("Undo was not applied")
                assert draft_ids(first) == [13, 11, 12]
            else:
                prioritize(first, 1440)
                expect(toast).to_contain_text("The Personal queue changed in another tab")
                assert draft_ids(first) == [11, 12, 13]
            assert snapshot(first) == newest
        assert not api and not external, (api, external)
        print(1440, "PASS", scenario, flush=True)
    finally:
        ctx.close()


SERVER = r"""
const {createApp}=require('./backend/src/app');
const {openDb}=require('./backend/src/db');
const {signToken}=require('./backend/src/auth');
const db=openDb(':memory:');
const key=require('node:crypto').randomBytes(32).toString('hex');
const email='queue-priority-owner@example.invalid';
db.prepare("INSERT INTO users(email,password_hash) VALUES (?,'no-login')").run(email);
db.prepare("INSERT INTO workspaces(owner_id,name) VALUES (1,'Fixture Team')").run();
db.prepare("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES (1,1,?,'owner','active')").run(email);
db.prepare("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES (1,'Instagram','@queue_brand','connected')").run();
db.exec(`INSERT INTO posts(workspace_id,user_id,platform,account,text,date,time,status,sort_order) VALUES
 (1,1,'Instagram','@queue_brand','Team draft one','2027-01-08','18:00','draft',0),
 (1,1,'Instagram','@queue_brand','Team draft two','2027-01-10','18:00','draft',1)`);
const server=createApp(db,{jwtSecret:key}).listen(0,'127.0.0.1',()=>console.log(JSON.stringify({
 url:'http://127.0.0.1:'+server.address().port,token:signToken({sub:1},key),email
})));
"""


def verify_team_boundary(browser):
    proc = subprocess.Popen(["node", "-e", SERVER], cwd=ROOT, stdout=subprocess.PIPE, text=True,
                            env={**os.environ, "OMNI_QUIET_LOG": "1"})
    try:
        session = json.loads(proc.stdout.readline())
        base = session["url"] + "/"
        owner = session["url"] + "|" + session["email"]
        seed = {**SEED, "sm-backend": session, "sm-local-owner": owner}
        team_label = "Instagram · @queue_brand · Fixture Team"

        def team_posts():
            request = Request(base + "api/posts",
                              headers={"Authorization": "Bearer " + session["token"]})
            with urlopen(request, timeout=20) as response:
                records = json.load(response)["posts"]
                return [record for record in records if record["workspace_id"] == 1]

        for different_owner in (False, True):
            if different_owner:
                seed["sm-local-owner"] = session["url"] + "|someone-else@example.invalid"
            original = team_posts()
            assert len(original) == 2
            ctx, api, external = context(browser, 1440, base, seed)
            try:
                page = open_queue(ctx, base)
                expect(page.locator("#posts .text").filter(has_text="Team draft two")).to_be_visible()
                filter_account(page, team_label)
                expect(page.locator("#posts [data-act='prioritizeLocalDraft']")).to_have_count(0)
                filter_account(page)
                if different_owner:
                    expect(page.locator("#posts [data-act='prioritizeLocalDraft']")).to_have_count(0)
                else:
                    expect(prioritize(page, 1440)).to_contain_text("Only the manual order changed")
                    assert draft_ids(page) == [13, 11, 12]
                assert team_posts() == original
                assert api and all(method == "GET" for method, _ in api), api
                assert not external, external
                print(1440, "PASS isolated backend: "+("unowned browser data excluded" if different_owner
                          else "same-handle Team rows unchanged and no API writes"), flush=True)
            finally:
                ctx.close()
    finally:
        proc.terminate()
        proc.wait(timeout=10)


with sync_playwright() as pw:
    expect.set_options(timeout=20000)
    browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    only = os.environ.get("QA_PRIORITY_CASE")
    if not only or only == "local":
        width = os.environ.get("QA_PRIORITY_WIDTH")
        for w in (int(width),) if width else (320, 390, 1440):
            verify_local(browser, w)
    if not only or only == "conflict":
        for scenario in ("storage full", "stale move", "stale undo"):
            verify_conflict(browser, scenario)
    if not only or only == "team":
        verify_team_boundary(browser)
    browser.close()
