"""Actual loopback server: editor submits, owner approves, Calendar agrees."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
import json, os, re

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://127.0.0.1:" + os.getenv("QA_ASSIGNMENT_PORT", "8831") + "/"
DAY = (datetime.now(timezone.utc).date() + timedelta(days=1)).isoformat()
PASSWORD = "Omni-local-fixture-only-27"

def api(method, path, payload=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    with urlopen(Request(BASE + "api/" + path,
                         data=json.dumps(payload).encode() if payload is not None else None,
                         method=method, headers=headers), timeout=5) as response:
        return json.load(response)

def register(email):
    return api("POST", "auth/register",
               {"email": email, "password": PASSWORD, "name": email.split("@")[0]})["token"]

def context(browser, width, email, token):
    c = browser.new_context(viewport={"width": width, "height": 900},
                            has_touch=width <= 390, service_workers="block")
    preference = json.dumps({"url": BASE.rstrip("/"), "token": token, "email": email})
    c.add_init_script("if (!localStorage.getItem('sm-backend')) localStorage.setItem('sm-backend',"
                      + json.dumps(preference) + ");")
    def route(request):
        url = urlsplit(request.request.url)
        if url.netloc not in (urlsplit(BASE).netloc,):
            return request.abort()
        if url.path.startswith("/api/"):
            return request.continue_()
        file = ROOT / (url.path.strip("/") or "index.html")
        return request.fulfill(path=file) if file.is_file() else request.fulfill(status=404)
    c.route("**/*", route)
    return c

def post_with_caption(token, caption):
    rows = api("GET", "posts", token=token)["posts"]
    return next(row for row in rows if row["text"] == caption)

def month_day(page, width, status):
    page.goto(BASE + "#calendar")
    opt = page.locator("#cal-workspace")
    expect(opt.locator(f'option[value="{workspace}"]')).to_have_count(1)
    opt.select_option(str(workspace))
    # The fixture uses tomorrow in UTC; around month end the target can be in the next month.
    cell = page.locator(f'#cal .day[data-date="{DAY}"]')
    if not cell.count():
        page.locator("#cal-next").click()
    control = cell.locator(".month-summary" if width <= 390 else ".daybtn")
    expect(control).to_have_attribute("aria-label", re.compile(r"1 post, 1 " + status))
    if width <= 390:
        control.click()
        expect(page.locator("#q-day-scope")).to_contain_text(DAY)
        expect(page.locator("#posts .item").filter(has_text=caption)).to_be_visible()
    else:
        cell.locator(".day-post").click()

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (390, 1440):
        owner_email = f"revamp-owner-{width}@example.invalid"
        editor_email = f"revamp-editor-{width}@example.invalid"
        owner, editor = register(owner_email), register(editor_email)
        workspace = api("GET", "workspaces", token=owner)["workspaces"][0]["id"]
        invite = api("POST", f"workspaces/{workspace}/invite", {"email": editor_email, "role": "editor"}, owner)
        api("POST", f"workspaces/{workspace}/accept", {"token": invite["invite_token"]}, editor)
        owner_members = api("GET", "workspaces", token=owner)["assignment_members"]
        reviewer_id = next(m["id"] for m in owner_members if m["workspace_id"] == workspace and m["is_me"])
        caption = f"Real loopback review handoff {width}"
        creator = context(browser, width, editor_email, editor)
        cp = creator.new_page()
        cp.goto(BASE + "#composer")
        expect(cp.locator(f'#p-workspace option[value="{workspace}"]')).to_have_count(1)
        cp.locator("#p-workspace").select_option(str(workspace))
        cp.locator("#p-account").select_option(index=1)
        cp.locator("#p-text").fill(caption)
        cp.locator("#p-date").fill(DAY)
        cp.locator("#p-time").fill("19:00")
        cp.locator("#p-tz").select_option("UTC")
        cp.locator("#p-status").select_option("review")
        cp.locator("#p-assignee").select_option(str(reviewer_id))
        expect(cp.locator("#p-assignee-hint")).to_contain_text("No notification is sent")
        expect(cp.locator("#add-post-btn")).to_have_text("Submit for review")
        cp.locator("#add-post-btn").click()
        expect(cp.locator("#toast")).to_contain_text("Team post saved for review")
        saved = post_with_caption(owner, caption)
        assert saved["status"] == "review" and saved["workspace_id"] == workspace and saved["account"] and saved["assignee_member_id"] == reviewer_id
        cp.goto(BASE + "#queue")
        editor_row = cp.locator("#posts .item").filter(has_text=caption)
        expect(editor_row).to_contain_text("In review")
        expect(editor_row.get_by_role("button", name="Approve", exact=True)).to_have_count(0)
        cp.goto(BASE + "#composer")
        cp.locator("#p-text").fill("Unrelated personal draft remains separate")
        cp.goto(BASE + "#queue")
        editor_row.get_by_role("button", name="Edit", exact=True).click()
        expect(cp.locator("#p-text")).to_have_value(caption)
        amended = caption + " amended by editor"
        cp.locator("#p-text").fill(amended)
        cp.locator("#add-post-btn").click()
        expect(cp.locator("#toast")).to_contain_text("Team post saved")
        expect(cp.locator("#p-text")).to_have_value("Unrelated personal draft remains separate")
        amended_row = post_with_caption(owner, amended)
        assert amended_row["id"] == saved["id"] and amended_row["status"] == "review"
        caption = amended
        editor_row = cp.locator("#posts .item").filter(has_text=caption)
        reviewer = context(browser, width, owner_email, owner)
        rp = reviewer.new_page()
        month_day(rp, width, "In review")
        rp.goto(BASE + "#queue")
        row = rp.locator("#posts .item").filter(has_text=caption)
        rp.get_by_role("button",name="Assigned to me",exact=True).click()
        expect(row).to_be_visible()
        expect(rp.locator("#posts .item")).to_have_count(1)
        row.get_by_role("button", name="Approve", exact=True).click()
        expect(rp.locator("#ask-msg")).to_contain_text("Ready, not Posted")
        rp.locator("#ask-ok").click()
        expect(row).to_contain_text("Ready")
        approved = post_with_caption(owner, caption)
        assert approved["id"] == saved["id"] and approved["status"] == "ready" and approved["approved_by"]
        rp.reload()
        expect(row).to_contain_text("Ready")
        month_day(rp, width, "Ready")
        cp.reload()
        expect(editor_row).to_contain_text("Ready")
        print(f"{width}px editor submits → owner sees same calendar record → approves → both see Ready after reload, no publishing", flush=True)
        creator.close()
        reviewer.close()
