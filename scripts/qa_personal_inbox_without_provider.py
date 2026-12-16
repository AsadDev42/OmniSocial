"""Real browser Features → Personal Manual Inbox, with a disposable loopback workspace."""
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
import json
import os
import subprocess

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PASSWORD = "Only-fixture-manual-inbox-402!"
OWNER = "manual-log-owner@example.invalid"
OTHER = "manual-log-other@example.invalid"
HANDLE = "@manual_inbox_fixture"
NOTE = "An incoming fixture, logged from the original app."
BACKEND = """const {openDb}=require('./backend/src/db');
const {createApp}=require('./backend/src/app');
const app=createApp(openDb(':memory:'), {jwtSecret:require('node:crypto').randomBytes(32).toString('hex')});
const server=app.listen(0,'127.0.0.1',()=>console.log(server.address().port));"""


def backend():
    return subprocess.Popen(["node", "-e", BACKEND], cwd=ROOT, stdout=subprocess.PIPE, encoding="utf-8",
                            env={"PATH": os.environ["PATH"], "OMNI_QUIET_LOG": "1"})


def api(base, path, method="GET", token=None, data=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    with urlopen(Request(base + "/api/" + path, method=method, headers=headers,
                         data=None if data is None else json.dumps(data).encode()), timeout=8) as response:
        return json.load(response)


def fixture(base, email):
    token = api(base, "auth/register", "POST",
                data={"name": "Offline Inbox fixture", "email": email, "password": PASSWORD})["token"]
    ws = api(base, "workspaces", token=token)["workspaces"][0]["id"]
    assert api(base, f"connections?workspace_id={ws}", token=token)["connections"] == []
    return {"url": base, "email": email, "token": token}, ws


def context(browser, width, base, seed=None, allow_sign_in=False, connected_ws=None):
    ctx = browser.new_context(viewport={"width": width, "height": 925}, is_mobile=width == 390,
                              has_touch=width == 390, service_workers="block", reduced_motion="reduce")
    ctx.set_default_timeout(5300)
    traffic = []

    def route(r):
        u = urlsplit(r.request.url)
        method = r.request.method
        if u.netloc != urlsplit(base).netloc:
            return r.abort()
        if u.path.startswith("/api/"):
            traffic.append((method, u.path))
            if connected_ws and u.path == "/api/connections" and method == "GET":
                return r.fulfill(json={"workspace_id": connected_ws, "role": "owner", "connections": [
                    {"workspace_id": connected_ws, "platform": "Instagram", "handle": HANDLE,
                     "status": "connected", "provider": "fixture-only"}]})
            if method == "GET" or (allow_sign_in and method == "POST" and u.path == "/api/auth/login"):
                return r.continue_()
            return r.abort()
        path = ROOT / (u.path.lstrip("/") or "index.html")
        return r.fulfill(path=path) if path.is_file() and method == "GET" else r.fulfill(status=404)

    ctx.route("**/*", route)
    if seed:
        ctx.add_init_script("for(const [k,v] of Object.entries(" + json.dumps(seed) + "))"
                            "if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));")
    return ctx, traffic


def come_from_features(page, base):
    page.goto(base + "/website/features.html#replies")
    page.locator("#replies").get_by_role("link", name="Inbox", exact=True).click()
    expect(page).to_have_url(base + "/index.html#inbox")


def add_first_message(page):
    loc = page.locator
    expect(loc("#s-inbox")).to_be_visible()
    expect(loc("#manual-inbox-title")).to_be_focused()
    expect(loc("#s-inbox .pagehead")).to_contain_text("Nothing is fetched or sent")
    loc("#in-log").click()
    loc("#in-platform").select_option("Instagram")
    loc("#in-sender").fill("@fixture_sender")
    loc("#in-message").fill(NOTE)
    loc("#in-add-account").click()
    expect(loc("#ask-msg")).to_contain_text("receiving handle")
    loc("#ask-input").fill(HANDLE)
    loc("#ask-ok").click()
    expect(loc("#in-account")).to_have_value(HANDLE)
    expect(loc("#in-message")).to_have_value(NOTE)
    loc("#s-inbox").get_by_role("button", name="Save message", exact=True).click()
    expect(loc("#toast")).to_contain_text("Added to the manual inbox")
    page.reload()
    expect(loc("#s-inbox")).to_be_visible()
    row = loc("#inbox-list [data-inbox-id]")
    expect(row).to_contain_text(NOTE)
    row.click()
    expect(loc("#in-reader")).to_contain_text(HANDLE)
    expect(loc("#in-reader")).to_contain_text(NOTE)
    assert page.evaluate("JSON.parse(localStorage.getItem('sm-inbox')).length") == 1


def check(base, browser, width, session, ws, other):
    seed = {"sm-backend": session, "sm-workspace-id": ws}
    ctx, traffic = context(browser, width, base, seed)
    page = ctx.new_page()
    come_from_features(page, base)
    add_first_message(page)
    assert page.evaluate("localStorage.getItem('sm-local-owner')") == base + "|" + OWNER
    page.goto(base + "/index.html#composer")
    expect(page.locator("#s-entry")).to_be_visible()
    expect(page.locator("#entry-description")).to_contain_text("provider-confirmed channel")
    page.goto(base + "/index.html#whatsapp")
    expect(page.locator("#s-whatsapp")).to_be_visible()
    page.go_back()
    expect(page.locator("#s-entry")).to_be_visible()
    assert all(method == "GET" for method, _ in traffic), traffic

    # A second tab signs in as a different account. Preserve the saved log;
    # the original tab must not continue showing it or editing it as that account.
    come_from_features(page, base)
    page.locator("#inbox-list [data-inbox-id]").click()
    page.get_by_role("button", name="Write reply draft", exact=True).click()
    page.locator("#ask-textarea").fill("Never send this draft")
    second = ctx.new_page()
    second.goto(base + "/terms.html")
    second.evaluate("(s)=>localStorage.setItem('sm-backend',JSON.stringify(s))", other)
    expect(page.locator("#s-entry")).to_be_visible()
    expect(page.locator("#entry-start")).to_have_text("Reload inbox")
    expect(page.locator("#ask-dialog")).to_be_hidden()
    expect(page.get_by_text(NOTE, exact=True)).to_have_count(0)
    assert page.evaluate("JSON.parse(localStorage.getItem('sm-inbox'))[0].reply") == ""
    page.reload()
    expect(page.locator("#entry-start")).to_have_text("Open Settings")
    expect(page.locator("#entry-description")).to_contain_text("from another sign-in")
    expect(page.get_by_text(NOTE, exact=True)).to_have_count(0)
    page.locator("#entry-start").click()
    expect(page).to_have_url(base + "/index.html#settings")
    expect(page.locator("#sync-banner")).to_be_visible()
    page.go_back()
    expect(page.locator("#entry-start")).to_have_text("Open Settings")
    assert page.evaluate("localStorage.getItem('sm-local-owner')") == base + "|" + OWNER
    ctx.close()

    # A reported connected channel never unlocks data already owned by someone else.
    row = {"id": 51, "platform": "Instagram", "account": HANDLE, "sender": "@fixture_sender",
           "message": NOTE, "status": "new", "message_type": "dm", "received_at": "2026-12-15"}
    ctx, traffic = context(browser, width, base, {**seed, "sm-inbox": [row]},
                           connected_ws=ws)
    page = ctx.new_page()
    page.goto(base + "/terms.html")
    page.evaluate("(owner)=>localStorage.setItem('sm-local-owner',owner)", base + "|" + OTHER)
    come_from_features(page, base)
    expect(page.locator("#entry-start")).to_have_text("Open Settings")
    expect(page.locator("#s-inbox")).to_be_hidden()
    assert page.locator("#more-count-inbox").text_content() == ""
    page.goto(base + "/index.html#composer")
    expect(page.locator("#s-composer")).to_be_visible()  # waited for the connected fixture
    page.goto(base + "/index.html#inbox")
    expect(page.locator("#entry-start")).to_have_text("Open Settings")
    expect(page.get_by_text(NOTE, exact=True)).to_have_count(0)
    assert page.evaluate("JSON.parse(localStorage.getItem('sm-inbox'))[0].message") == NOTE
    assert all(method == "GET" for method, _ in traffic), traffic
    ctx.close()

    # A visitor signs in directly from the Inbox route, not from a connected workspace.
    ctx, traffic = context(browser, width, base, allow_sign_in=True)
    page = ctx.new_page()
    come_from_features(page, base)
    expect(page.locator("#entry-manual")).to_have_text("Open manual inbox")
    page.locator("#entry-start").click()
    expect(page.locator("#s-settings")).to_be_visible()
    page.locator("#be-url").fill(base)
    page.locator("#be-email").fill(OWNER)
    page.locator("#be-pass").fill(PASSWORD)
    page.locator("#be-signin-btn").click()
    expect(page.locator("#ask-msg")).to_contain_text("server")
    page.locator("#ask-ok").click()
    expect(page).to_have_url(base + "/index.html#inbox")
    add_first_message(page)
    assert [path for method, path in traffic if method != "GET"] == ["/api/auth/login"], traffic
    ctx.close()
    print(width, "PASS no-provider log and reload, direct sign-in, separate Compose/WhatsApp,",
          "session switch and another owner's records hidden; no messages sent", flush=True)


if __name__ == "__main__":
    proc = backend()
    try:
        port = proc.stdout.readline().strip()
        assert port.isdecimal(), port
        base = "http://127.0.0.1:" + port
        owner, ws = fixture(base, OWNER)
        other, _ = fixture(base, OTHER)
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],
                                         args=["--no-sandbox", "--disable-dev-shm-usage"])
            for width in (390, 1440):
                check(base, browser, width, owner, ws, other)
            browser.close()
    finally:
        proc.terminate()
        proc.wait(timeout=8)
