"""Choose the exact posting account; captions and near handles are not account IDs."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LOCAL = "http://localhost:8794/"
NOW = datetime(2027, 1, 4, 12, tzinfo=timezone.utc)


def row(id_, text, account, platform="Instagram", status="draft", date="2027-01-08"):
    return dict(id=id_, platform=platform, text=text, status=status, account=account,
                date=date, time="18:00", timezone="Asia/Karachi")


ROWS = [
    row(11, "Exact account, queued", "@queue_brand", status="ready"),
    row(12, "Exact account, draft", "QUEUE_BRAND"),
    row(13, "Different account with a longer handle", "@queue_brand2"),
    row(14, "A caption mentioned @queue_brand", "@different_account"),
    row(15, "Same handle, other network", "@queue_brand", "TikTok"),
    row(16, "Not assigned to an account", ""),
    row(17, "Wide label", "@workspace_really_long_" + "z" * 75),
]
SEED = {"sm-posts": ROWS, "sm-accounts-list": [
    {"name": "Instagram", "user": "@queue_brand"}, {"name": "Instagram", "user": "@queue_brand2"},
    {"name": "TikTok", "user": "@queue_brand"}, {"name": "Instagram", "user": "@different_account"},
]}


def context(browser, width, base, seed, connection=None):
    ctx = browser.new_context(viewport={"width": width, "height": 930},
                              is_mobile=width < 500, has_touch=width < 500, service_workers="block")
    ctx.set_default_timeout(5500)
    traffic = []

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != urlsplit(base).netloc:
            traffic.append(route.request.url)
            return route.abort()
        if url.path.startswith("/api/"):
            traffic.append((route.request.method, url.path))
            if not connection:
                return route.abort()
            if url.path == "/api/connections":
                return route.fulfill(json=connection)
            return route.continue_()
        path = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    ctx.add_init_script("for (const [key, value] of Object.entries(" + json.dumps(seed) + "))"
                        "if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));")
    page = ctx.new_page()
    page.clock.set_fixed_time(NOW)
    page.goto(base + "#queue")
    loc = page.locator
    expect(loc("#s-queue")).to_be_visible()
    if not loc("#q-toolbar").is_visible():
        loc("#q-filter-toggle").click()
    return ctx, page, traffic


def verify_local(browser, width):
    ctx, page, traffic = context(browser, width, LOCAL, SEED)
    loc = page.locator
    posts = loc("#posts .item")
    account = page.get_by_role("combobox", name="Filter by account", exact=True)
    search = loc("#q-search")
    search.fill("@queue_brand")
    expect(posts).to_have_count(5)
    search.fill("")
    expect(posts).to_have_count(7)
    print(width, "search also matches nearby handles and caption text", flush=True)

    loc("#q-platform").focus()
    page.keyboard.press("Tab")
    expect(account).to_be_focused()
    # Change destinations after starting a bulk selection: previous rows must not stay selected.
    loc('#posts [data-post-id="13"] .pick').check()
    target = account.locator("option").filter(has_text="Instagram · @queue_brand · Personal")
    expect(target).to_have_count(1)
    account.select_option(label="Instagram · @queue_brand · Personal")
    expect(loc("#bulkbar")).to_be_hidden()
    expect(posts).to_have_count(2)
    assert posts.evaluate_all("els => els.map(el => +el.dataset.postId)") == [11, 12]
    expect(loc("#q-chips .n")).to_have_text(["2", "1", "0", "1", "0"])
    expect(loc("#q-count")).to_have_text("2 matching posts · Instagram · @queue_brand · Personal")
    filters = loc("#q-filter-toggle")
    expect(filters).to_have_text("More filters (1)")
    filters.click()
    expect(loc("#q-toolbar")).to_be_hidden()
    expect(search).to_be_visible()
    expect(loc("#q-chips")).to_be_visible()
    expect(posts).to_have_count(2)
    filters.click()
    expect(account).to_have_value(target.get_attribute("value"))
    search.fill("does not match a caption")
    expect(posts).to_have_count(0)
    expect(account.locator("option:checked")).to_have_text("Instagram · @queue_brand · Personal")
    search.fill("")
    loc('[data-q-status="ready"]').click()
    expect(posts).to_have_count(1)
    loc('#posts [data-post-id="11"] [data-act="editPost"]').click()
    expect(loc("#p-text")).to_have_value("Exact account, queued")
    page.go_back()
    expect(posts).to_have_count(1)
    expect(account.locator("option:checked")).to_have_text("Instagram · @queue_brand · Personal")
    expect(loc("#q-clear-filters")).to_be_visible()
    loc("#q-clear-filters").click()
    expect(posts).to_have_count(7)

    if not account.is_visible():
        loc("#q-filter-toggle").click()
    account.select_option(label="Instagram · " + ROWS[-1]["account"] + " · Personal")
    expect(loc("#q-count")).to_contain_text(ROWS[-1]["account"])
    assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
    account.select_option(label="No account")
    expect(posts).to_have_count(1)
    expect(posts).to_contain_text("Not assigned to an account")
    account.select_option(label="Instagram · @queue_brand · Personal")
    loc('#posts [data-post-id="11"] .pick').check()
    loc("#q-platform").select_option("TikTok")
    expect(account).to_have_value("")
    expect(loc("#bulkbar")).to_be_hidden()
    expect(posts).to_have_count(1)
    expect(posts).to_contain_text("Same handle, other network")
    page.goto(LOCAL + "#calendar")
    day = loc('#cal .day[data-date="2027-01-08"]')
    day.locator(".month-summary" if width < 500 else ".day-more").click()
    expect(loc("#q-day-scope")).to_contain_text("2027-01-08")
    if not account.is_visible():
        loc("#q-filter-toggle").click()
    account.select_option(label="Instagram · @queue_brand · Personal")
    expect(posts).to_have_count(2)
    loc("#q-date-clear").click()
    expect(posts).to_have_count(2)
    expect(account.locator("option:checked")).to_have_text("Instagram · @queue_brand · Personal")
    assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")
    assert not traffic, traffic
    print(width, "PASS exact account, clear/search/status counts, scope reset, selection, Edit/Back, viewport", flush=True)
    ctx.close()


def verify_review_scope(browser, width):
    # Same-day near matches, same handle on another network and a different day.
    seed = {**SEED, "sm-posts": [*ROWS,
        row(18, "Review on the selected day", "@queue_brand", status="review"),
        row(19, "Review other account", "@queue_brand2", status="review"),
        row(20, "Review other network", "@queue_brand", "TikTok", "review"),
        row(21, "Review next day", "@queue_brand", status="review", date="2027-01-09"),
    ]}
    ctx, page, traffic = context(browser, width, LOCAL, seed)
    loc = page.locator
    loc('#s-queue [data-plan-view="calendar"]').click()
    loc("#cal-workspace").select_option("personal")
    day = loc('#cal .day[data-date="2027-01-08"]')
    day.locator(".month-summary" if width < 500 else ".day-more").click()
    if not loc("#q-account").is_visible():
        loc("#q-filter-toggle").click()
    label = "Instagram · @queue_brand · Personal"
    loc("#q-account").select_option(label=label)
    expect(loc("#posts .item")).to_have_count(3)
    review = loc('#q-chips [data-q-status="review"]')
    queue = loc('#s-queue [data-plan-view="queue"]')
    review.focus()
    page.keyboard.press("Enter")
    for repeat in (False, True):
        if repeat:
            queue.click()
        expect(loc("#q-day-scope")).to_contain_text("2027-01-08")
        expect(loc("#q-workspace")).to_have_value("personal")
        expect(loc("#q-account option:checked")).to_have_text(label)
        expect(review).to_have_attribute("aria-pressed", "true")
        expect(queue).to_have_attribute("aria-pressed", "true")
        expect(loc("#posts .item")).to_have_count(1)
        expect(loc('#posts [data-post-id="18"]')).to_be_visible()
    expect(loc('#s-queue [data-plan-view="review"]')).to_have_count(0)
    page.go_back()
    expect(loc("#s-calendar")).to_be_visible()
    expect(loc("#cal-workspace")).to_have_value("personal")
    loc('#s-calendar [data-plan-view="review"]').click()
    expect(loc("#q-filter")).to_have_value("review")
    expect(loc("#posts .item")).to_have_count(4)
    assert not traffic, traffic
    print(width, "PASS Calendar day, scoped Review, reselect Queue, Back and Calendar review", flush=True)
    ctx.close()


def verify_reassigned_selection(browser, width):
    ctx, page, traffic = context(browser, width, LOCAL, SEED)
    ctx.grant_permissions(["clipboard-read", "clipboard-write"])
    loc = page.locator
    loc("#q-account").select_option(label="Instagram · @queue_brand · Personal")
    for id_ in (11, 12):
        loc(f'#posts [data-post-id="{id_}"] .pick').check()
    loc('[data-q-status="ready"]').click()
    expect(loc("#bulkbar .n")).to_contain_text("including 1 hidden")
    loc('#posts [data-post-id="11"] [data-act="editPost"]').click()
    loc("#p-account").select_option("@different_account")
    loc("#add-post-btn").click()
    expect(loc("#toast")).to_contain_text("Post updated")
    page.go_back()
    expect(loc("#s-queue")).to_be_visible()
    # Only 12 is still in this account. Status hides it but does not deselect it.
    expect(loc("#bulkbar .n")).to_contain_text("1 post selected, including 1 hidden")
    loc('[data-q-status=""]').click()
    expect(loc('#posts [data-post-id="12"] .pick')).to_be_checked()
    loc('#bulkbar [data-act="bulkCopy"]').click()
    expect(loc("#toast")).to_contain_text("1 post copied")
    copied = page.evaluate("navigator.clipboard.readText()")
    assert ROWS[1]["text"] in copied and ROWS[0]["text"] not in copied
    loc("#bulkbar").get_by_text("Move to draft", exact=True).click()
    expect(loc("#toast")).to_contain_text("No posts changed")
    loc('#bulkbar [data-act="bulkDelete"]').click()
    expect(loc("#ask-msg")).to_contain_text("Delete 1 post?")
    # Simulate a filter refresh behind the open confirmation, not a second user click.
    loc("#q-account").select_option(label="TikTok · @queue_brand · Personal", force=True)
    loc("#ask-ok").click()
    expect(loc("#toast")).to_contain_text("The selected posts changed")
    expect(loc("#bulkbar")).to_be_hidden()
    assert page.evaluate("JSON.parse(localStorage.getItem('sm-posts')).length") == len(ROWS)
    loc("#q-account").select_option(label="Instagram · QUEUE_BRAND · Personal", force=True)
    loc('#posts [data-post-id="12"] .pick').check()
    loc('#bulkbar [data-act="bulkDelete"]').click()
    expect(loc("#ask-msg")).to_contain_text("Delete 1 post?")
    loc("#ask-ok").click()
    expect(loc("#toast")).to_contain_text("1 post deleted")
    page.reload()
    posts = {p["id"]: p for p in page.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")}
    assert 12 not in posts and posts[11]["status"] == "ready" and posts[11]["account"] == "@different_account"
    assert not traffic, traffic
    ctx.close()
    print(width, "PASS Edit reassignment drops only out-of-account selections for copy, status, delete")


def verify_workspaces(browser, port):
    base = "http://127.0.0.1:" + port + "/"

    def api(method, path, data=None, token=None):
        headers = {"Content-Type": "application/json"}
        if token:
            headers["Authorization"] = "Bearer " + token
        request = Request(base + "api/" + path, data=None if data is None else json.dumps(data).encode(),
                          headers=headers, method=method)
        with urlopen(request, timeout=6) as response:
            return json.load(response)

    name, mail = "Queue accounts fixture", "queue-account-scope@example.invalid"
    token = api("POST", "auth/register", dict(name=name, email=mail, password="Only-fixture-queue-scope-42"))["token"]
    first = api("POST", "workspaces", {"name": "Alpha studio"}, token)["workspace"]["id"]
    second = api("POST", "workspaces", {"name": "Beta studio"}, token)["workspace"]["id"]
    for workspace, caption in [(first, "Alpha Studio row"), (second, "Beta Studio row")]:
        post = row(0, caption, "@queue_brand")
        post.pop("id")
        api("POST", "posts", {**post, "workspace_id": workspace}, token)
    ctx, page, traffic = context(browser, 1440, base, {
        **SEED, "sm-workspace-id": first, "sm-backend": {"url": base.rstrip("/"), "email": mail, "token": token},
    }, connection={"workspace_id": first, "role": "owner", "connections": [
        {"workspace_id": first, "platform": "Instagram", "handle": "@queue_brand", "status": "connected", "provider": "fixture-only"},
    ]})
    loc = page.locator
    account = page.get_by_role("combobox", name="Filter by account", exact=True)
    posts = loc("#posts .item")
    expect(posts).to_have_count(9)
    account.select_option(label="Instagram · @queue_brand · Alpha studio")
    expect(posts).to_have_count(1)
    expect(posts).to_contain_text("Alpha Studio row")
    loc("#q-workspace").select_option(str(second))
    expect(account).to_have_value("")
    expect(account.locator("option")).to_have_text(["All accounts", "Instagram · @queue_brand · Beta studio"])
    account.select_option(label="Instagram · @queue_brand · Beta studio")
    expect(posts).to_have_count(1)
    expect(posts).to_contain_text("Beta Studio row")
    loc("#q-workspace").select_option("personal")
    expect(account).to_have_value("")
    expect(posts).to_have_count(7)
    assert traffic and all(isinstance(entry, tuple) and entry[0] == "GET" for entry in traffic), traffic
    print(1440, "PASS exact same handle across two authorized workspaces and Personal; no API writes from app", flush=True)
    ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    only = os.environ.get("QA_ACCOUNT_FILTER_WIDTH")
    for width in ([int(only)] if only else (320, 390, 1440)):
        verify_local(browser, width)
        verify_review_scope(browser, width)
        verify_reassigned_selection(browser, width)
    if os.getenv("QA_ASSIGNMENT_PORT"):
        verify_workspaces(browser, os.environ["QA_ASSIGNMENT_PORT"])
    browser.close()
