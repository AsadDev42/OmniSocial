"""WhatsApp browser policy check. Synthetic local data; no provider/account sends."""
import os
from datetime import datetime, timedelta
from pathlib import Path
from subprocess import Popen, PIPE
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
env = dict(os.environ, NO_PROXY="127.0.0.1,localhost", no_proxy="127.0.0.1,localhost", NODE_USE_ENV_PROXY="0")
env.pop("NODE_OPTIONS", None)
proc = Popen(["node", "--import", "./whatsapp-tool/node_modules/tsx/dist/loader.mjs",
              "whatsapp-tool/apps/api/tests/run-omni-inbox-browser-fixture.ts"],
             cwd=ROOT, env=env, stdin=PIPE, stdout=PIPE, text=True, bufsize=1)


def wait_line(prefix):
    for line in proc.stdout:
        if line.startswith(prefix):
            return line.strip().removeprefix(prefix)
    raise RuntimeError("Inbox fixture stopped")


try:
    port = wait_line("INBOX_FIXTURE_PORT=")
    base = "http://127.0.0.1:" + port
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                     args=["--no-sandbox", "--disable-dev-shm-usage"])
        login = {"name": "Owner", "email": "owner@example.invalid", "password": "Synthetic-Inbox-QA-75"}
        assert browser.new_context().request.post(base + "/api/auth/register", data=login).ok
        proc.stdin.write("seed\n")
        proc.stdin.flush()
        wait_line("INBOX_SEEDED")
        for width in (390, 1440):
            ctx = browser.new_context(viewport={"width": width, "height": 950},
                                      is_mobile=width == 390, has_touch=width == 390)
            attempts, errors, held = [], [], []
            hold_loopback = False

            def route(r):
                u = urlparse(r.request.url)
                if u.netloc != "127.0.0.1:" + port:
                    return r.abort()
                if u.path.endswith("/reply"):
                    if hold_loopback and r.request.method == "POST" and r.request.post_data_json["mode"] == "text":
                        # Hold a real response from the loopback test adapter, never a provider.
                        response = r.fetch()
                        assert response.json()["dryRun"] is True
                        held.append((r, response))
                        return
                    attempts.append(r.request.method)
                    return r.abort()
                if u.path.startswith("/api/"):
                    return r.continue_()
                f = ROOT / (u.path.strip("/") or "index.html")
                return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)

            ctx.route("**/*", route)
            p = ctx.new_page()
            p.on("pageerror", lambda e: errors.append(str(e)))
            p.set_default_timeout(6000)
            loc = p.locator
            p.goto(base + "/#whatsapp")
            p.evaluate("""() => {
                const now = new Date();
                const month = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0');
                localStorage.setItem('sm-wa-service-meter', JSON.stringify({month,localCount:1001,serverCount:1001}));
            }""")
            p.reload()
            loc("#wa-inbox-signin").click()
            expect(loc("#settings-title")).to_have_text("Sign in for WhatsApp")
            loc("#be-url").fill(base)
            loc("#be-email").fill(login["email"])
            loc("#be-pass").fill(login["password"])
            p.get_by_role("button", name="Sign in", exact=True).click()
            if loc("#ask-dialog").is_visible():
                loc("#ask-ok").click()
            p.wait_for_function("() => !!JSON.parse(localStorage.getItem('sm-backend')||'{}').token")
            expect(p).to_have_url(base + "/#whatsapp")
            p.reload()
            contact = p.get_by_role("button", name="Browser QA contact", exact=False)
            with p.expect_response(lambda r: "/whatsapp/inbox/" in r.url and r.request.method == "GET") as got:
                contact.click()
            inbound = next(m for m in got.value.json()["messages"] if m["direction"] == "inbound")
            start = datetime.fromisoformat(inbound["timestamp"].replace("Z", "+00:00"))
            expect(loc("#wa-inbox-thread")).to_contain_text("Received")
            send, text, guard = loc("#wa-reply-send-btn"), loc("#wa-reply-text"), loc("#wa-billing-guard")
            modes = loc("#wa-template-select")
            expect(loc("#wa-inbox")).not_to_contain_text("1,000 free")
            expect(loc("#wa-inbox [role=progressbar]")).to_have_count(0)
            expect(send).to_be_enabled()
            modes.select_option(index=1)
            expect(send).to_be_disabled()
            expect(guard).to_contain_text("template")
            text.press("Control+Enter")
            expect(loc("#wa-reply-state")).to_contain_text("Unsent text is saved")  # Drafts save by themselves.
            loc("#wa-inbox-refresh").click()
            expect(modes).to_have_value("follow_up_check_in")
            expect(send).to_be_disabled()
            modes.select_option(index=0)
            text.fill("Keep this draft")
            expect(send).to_be_enabled()
            # A browser clock change must close the gate at submit, even before the ticker runs.
            p.clock.set_fixed_time(start + timedelta(hours=24))
            text.press("Control+Enter")
            expect(send).to_be_disabled()
            expect(loc("#wa-csw-pill")).to_contain_text("closed")
            expect(text).to_have_value("Keep this draft")
            expect(loc("#wa-reply-state")).to_contain_text("Unsent text is saved")
            if loc("#wa-back-to-list").is_visible():
                loc("#wa-back-to-list").click()
            contact.click()
            expect(text).to_have_value("Keep this draft")
            p.clock.set_fixed_time(start - timedelta(minutes=1))
            modes.select_option(index=0)
            expect(send).to_be_disabled()
            expect(guard).to_contain_text("verify")
            p.clock.set_fixed_time(start + timedelta(hours=24) - timedelta(seconds=1))
            modes.select_option(index=0)
            expect(send).to_be_enabled()
            assert not attempts
            hold_loopback = True
            with p.expect_request(lambda r: r.url.endswith("/reply")):
                send.click()
            expect(send).to_be_disabled()
            text.press("Control+Enter")
            if width == 390:
                loc("#wa-inbox-local-btn").click()
            text.fill("Draft typed while reply was in flight")
            assert len(held) == 1, len(held)
            hold_loopback = False
            with p.expect_response(lambda r: r.url.endswith("/reply")):
                held[0][0].fulfill(response=held[0][1])
            expect(send).to_be_enabled()
            expect(text).to_have_value("Draft typed while reply was in flight")
            if width != 390:
                loc("#wa-inbox-local-btn").click()
            expect(send).to_have_text("Save reply")
            expect(loc("#wa-inbox")).not_to_contain_text("1,000 free")
            # The 24-hour window is a rule of the official connection. Chats on this device do not show it.
            p.clock.set_fixed_time(start + timedelta(hours=49))
            if not text.is_visible():
                loc("#wa-inbox-list button[data-conversation]").first.click()
            text.fill("Private local preview")
            send.click()
            expect(loc("#wa-inbox-thread")).to_contain_text("Saved reply (not sent yet)")
            expect(loc("#wa-csw-pill")).not_to_contain_text("closed")
            modes.select_option(index=1)
            send.click()
            expect(loc("#wa-inbox-thread")).to_contain_text("Saved template reply (not sent yet)")
            if loc("#wa-back-to-list").is_visible():
                loc("#wa-back-to-list").click()
            loc("#wa-inbox-new-local").click()
            loc("#wa-new-name").fill("Another QA contact")
            loc("#wa-new-text").fill("A fresh customer message")
            p.get_by_role("button", name="Add conversation", exact=True).click()
            expect(loc("#wa-csw-pill")).to_contain_text("Waiting")
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not attempts and not errors, (attempts, errors)
            print(width, "PASS WhatsApp expired/unknown/template blocked, draft retained, local previews only")
            ctx.close()
finally:
    proc.terminate()
    proc.wait(timeout=10)
