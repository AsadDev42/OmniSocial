"""Two real loopback servers; the only synthetic input is an inbound customer event."""
from pathlib import Path
from subprocess import Popen, PIPE
from urllib.parse import urlparse
from urllib.request import Request, urlopen
import json
import os

from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
password = "Synthetic-Inbox-QA-41"
env = dict(os.environ, NO_PROXY="127.0.0.1,localhost", no_proxy="127.0.0.1,localhost", NODE_USE_ENV_PROXY="0")
env.pop("NODE_OPTIONS", None)
proc = Popen(
    ["node", "--import", "./whatsapp-tool/node_modules/tsx/dist/loader.mjs",
     "whatsapp-tool/apps/api/tests/run-omni-inbox-browser-fixture.ts"],
    cwd=root, env=env, stdin=PIPE, stdout=PIPE, text=True, bufsize=1
)

def wait_line(prefix):
    for line in proc.stdout:
        if line.startswith(prefix):
            return line.strip().removeprefix(prefix)
    raise RuntimeError("Inbox fixture terminated before " + prefix)

try:
    port = wait_line("INBOX_FIXTURE_PORT=")
    base = "http://127.0.0.1:" + port
    def post(path, payload, token=None):
        headers = {"Content-Type": "application/json"}
        if token:
            headers["Authorization"] = "Bearer " + token
        with urlopen(Request(base + "/api/" + path, data=json.dumps(payload).encode(), headers=headers), timeout=5) as response:
            return json.load(response)
    users = {}
    for role in ("owner", "editor", "viewer"):
        email = role + "@example.invalid"
        users[role] = post("auth/register", {"name": role, "email": email, "password": password})
        if role != "owner":
            invite = post("workspaces/1/invite", {"email": email, "role": role}, users["owner"]["token"])
            post("workspaces/1/accept", {"token": invite["invite_token"]}, users[role]["token"])

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-dev-shm-usage"])
        for width, role, assigned in ((390, "editor", False), (1440, "owner", False), (390, "editor", True), (1440, "viewer", False)):
            ctx = browser.new_context(viewport={"width": width, "height": 950}, is_mobile=width == 390, has_touch=width == 390, service_workers="block")
            calls = []
            def route(r):
                url = urlparse(r.request.url)
                if url.netloc != "127.0.0.1:" + port:
                    return r.abort()
                if url.path.startswith("/api/"):
                    if "/whatsapp/inbox" in url.path:
                        calls.append((r.request.method, url.path))
                    return r.continue_()
                f = root / (url.path.strip("/") or "index.html")
                return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
            ctx.route("**/*", route)
            p = ctx.new_page()
            p.set_default_timeout(6500)
            status = p.locator("#wa-inbox-status")
            picker = p.locator("#wa-inbox-workspace")
            thread = p.locator("#wa-inbox-thread")
            p.goto(base + "/#whatsapp")
            expect(p.locator("#wa-inbox-signin")).to_be_visible()
            assert not calls
            p.locator("#wa-inbox-signin").click()
            expect(p.locator("#settings-title")).to_have_text("Sign in for WhatsApp")
            expect(p.locator("#be-url")).to_be_focused()
            assert not calls
            p.locator("#be-url").fill(base)
            p.locator("#be-email").fill(role + "@example.invalid")
            if role == "editor" and not assigned:
                p.locator("#be-pass").fill("fixture-invalid-password")
                with p.expect_response(lambda r: r.url.endswith("/api/auth/login")) as rejected:
                    p.get_by_role("button", name="Sign in", exact=True).click()
                    if p.locator("#ask-dialog").is_visible():
                        p.locator("#ask-ok").click()
                assert rejected.value.status == 401
                expect(p.locator("#settings-title")).to_have_text("Sign in for WhatsApp")
                assert not calls
            p.locator("#be-pass").fill(password)
            with p.expect_response(lambda r: r.url.endswith("/api/auth/login")) as login:
                p.get_by_role("button", name="Sign in", exact=True).click()
                if p.locator("#ask-dialog").is_visible():
                    p.locator("#ask-ok").click()
            assert login.value.status == 200
            p.wait_for_function("() => !!JSON.parse(localStorage.getItem('sm-backend')||'{}').token")
            expect(p).to_have_url(base + "/#whatsapp")
            expect(p.locator("#s-whatsapp")).to_be_visible()
            expect(p.locator("#wa-inbox-title")).to_have_text("Shared WhatsApp Inbox")
            expect(picker.locator("option[value='1']")).to_have_count(1)
            p.reload()
            expect(picker.locator("option[value='1']")).to_have_count(1)
            picker.select_option("1")
            if role != "viewer":
                if role == "editor" and not assigned:
                    expect(status).to_contain_text("No WhatsApp conversations yet")
                    proc.stdin.write("seed\n")
                    proc.stdin.flush()
                    wait_line("INBOX_SEEDED")
                    p.locator("#wa-inbox-refresh").click()
                p.get_by_role("button", name="Browser QA contact", exact=False).click()
                expect(thread).to_contain_text("<strong>Can I get an update?</strong>")
                expect(thread).to_contain_text("Received")
                expect(thread.locator("strong")).to_have_count(0)
                if assigned:
                    p.locator('[data-triage="mine"]').click()
                    expect(p.get_by_role("button", name="Browser QA contact", exact=False)).to_be_visible()
                    expect(p.locator("#wa-assign-select option:checked")).to_have_text("editor (you)")
                    p.locator('[data-triage="all"]').click()
                if role == "owner":
                    save_contact = p.get_by_role("button", name="Save to Contacts", exact=True)
                    expect(save_contact).to_be_visible()
                    before_contact_calls = [call for call in calls if call[0] != "GET"]
                    save_contact.click()
                    expect(p.locator("#toast")).to_contain_text("Saved to Contacts")
                    saved_contacts = p.evaluate("JSON.parse(localStorage.getItem('sm-contacts') || '[]')")
                    exact = [record for record in saved_contacts if record.get("name") == "Browser QA contact"]
                    assert len(exact) == 1, saved_contacts
                    assert exact[0]["source"] == "WhatsApp Inbox" and exact[0]["channel"] == "WhatsApp Business", exact
                    assert "Can I get an update?" not in json.dumps(saved_contacts)
                    assert [call for call in calls if call[0] != "GET"] == before_contact_calls
                    pa = p.locator("#wa-assign-select")
                    expect(pa).to_be_enabled()
                    expect(pa.locator("option").filter(has_text="viewer")).to_have_count(0)
                    expect(pa.locator("option").filter(has_text="@")).to_have_count(0)
                    with p.expect_response(lambda r: r.url.endswith("/assign")) as response:
                        pa.select_option(label="editor")
                    assert response.value.status == 200
                    expect(p.get_by_role("button", name="Browser QA contact", exact=False)).to_contain_text("Assigned: editor")
                    p.locator("#wa-reply-text").fill("Synthetic dry-run receipt")
                    p.locator("#wa-reply-send-btn").click()
                    expect(thread).to_contain_text("Test reply (not sent)")
                    p.reload()
                    expect(picker.locator("option[value='1']")).to_have_count(1)
                    picker.select_option("1")
                    p.get_by_role("button", name="Browser QA contact", exact=False).click()
                    expect(thread).to_contain_text("Test reply (not sent)")
                    assert "stub-msg-" not in p.evaluate("localStorage.getItem('sm-wa-service-meter') || ''")

                takeover = p.locator("#wa-takeover-btn")
                expect(takeover).to_have_text("Resume automation")
                takeover.click()
                expect(takeover).to_have_text("Take over")
                takeover.click()
                expect(takeover).to_have_text("Resume automation")
                p.locator("#wa-inbox-refresh").click()
                expect(p.get_by_role("button", name="Browser QA contact", exact=False)).to_be_visible()

                assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
                assert not p.evaluate("JSON.stringify(localStorage).includes('Can I get an update?')")
                if role == "editor":
                    picker.select_option("2")
                    expect(status).to_contain_text("isn’t connected to this workspace")
                    expect(thread).to_be_empty()
                    expect(p.get_by_role("button", name="Browser QA contact", exact=False)).to_have_count(0)
                    picker.select_option("1")
                    p.get_by_role("button", name="Browser QA contact", exact=False).click()
                    expect(thread).to_contain_text("Can I get an update?")
                p.evaluate("openSection('dashboard')")
                expect(thread).to_be_empty()
            else:
                expect(status).to_contain_text("don’t have access")
                expect(thread).to_be_empty()
                assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
            writes = [(method, path) for method, path in calls if method != "GET"]
            assert calls and (not writes if role == "viewer" else len(writes) == (4 if role == "owner" else 2) and sum(path.endswith("/takeover") for _, path in writes) == 2 and sum(path.endswith("/reply") for _, path in writes) == (1 if role == "owner" else 0))
            print(width, role, "PASS real local Inbox HTTP", flush=True)
            ctx.close()
finally:
    proc.terminate()
    proc.wait(timeout=10)
