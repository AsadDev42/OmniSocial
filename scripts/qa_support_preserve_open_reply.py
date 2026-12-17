"""Real loopback support receipts and refreshes must preserve newer unsent reply text."""
import json
import os
import subprocess
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from qa_support_staff import SERVER, ROOT, PATH

FIRST = "First fictional request"
SECOND = "Second fictional request"
BASE_REPLY = "My exact unsent follow-up."
REPLY = BASE_REPLY + "\nKeep both lines and the trailing spaces.  "


def exercise(browser, fixture, width):
    base, frontend = "http://127.0.0.1:" + str(fixture["port"]), fixture["frontend"]
    email, token, _ = fixture["accounts"]["owner"]
    auth = {"Authorization": "Bearer " + token}
    seed = {"url": base, "email": email, "token": token}
    with browser.new_context(viewport={"width": width, "height": 920}, is_mobile=width < 500,
                             has_touch=width < 500, service_workers="block", reduced_motion="reduce") as ctx:
        outside, writes, held = [], [], {}
        hold, allowed = set(), {PATH}

        def route(r):
            url = urlsplit(r.request.url)
            method = r.request.method
            if url.netloc not in (urlsplit(frontend).netloc, urlsplit(base).netloc):
                outside.append(url.netloc)
                return r.abort()
            if url.path.startswith("/api/") and method not in ("GET", "OPTIONS"):
                writes.append((method, url.path, r.request.post_data_json))
                if method != "POST" or url.path not in allowed:
                    return r.abort()
            if method in hold and url.path == PATH:
                hold.remove(method)
                held[method] = (r, r.fetch())
                return
            return r.continue_()

        ctx.route("**/*", route)
        ctx.add_init_script("if(window===top&&!localStorage.getItem('sm-backend'))"
                            "localStorage.setItem('sm-backend',JSON.stringify("+json.dumps(seed)+"));")
        page = ctx.new_page()
        page.set_default_timeout(10000)
        panel = page.get_by_role("dialog", name="Help and support")
        save = panel.get_by_role("button", name="Save support record")
        close = panel.get_by_role("button", name="Close", exact=True)
        refresh = panel.get_by_role("button", name="Refresh records", exact=True)
        status = panel.locator("#support-status")
        first = panel.locator(".item").filter(has_text=FIRST)
        second = panel.locator(".item").filter(has_text=SECOND)
        reply = first.get_by_role("textbox", name="Reply to support", exact=True)

        def activate(locator):
            (locator.tap if width < 500 else locator.click)()

        def open_panel():
            activate(page.locator("#header-profile-btn"))
            activate(page.get_by_role("button", name="Help and support", exact=True))
            expect(panel).to_be_visible()
            expect(save).to_be_visible()

        def request(subject):
            panel.get_by_label("Subject").fill(subject)
            panel.get_by_label("What happened?").fill("Fictional problem description for this isolated audit.")
            activate(save)

        def open_first():
            activate(first.get_by_role("button", name="View record", exact=True))
            expect(reply).to_be_visible()

        def release(method, expected, as_status=None):
            route, response = held.pop(method)
            assert response.status == expected
            route.fulfill(response=response, **({"status": as_status} if as_status else {}))

        page.goto(frontend + "/#dashboard")
        open_panel()
        request(FIRST)
        expect(first).to_have_count(1)
        ref = ctx.request.get(base + PATH, headers=auth).json()["tickets"][0]["reference"]
        allowed.add(PATH + "/" + ref + "/replies")
        activate(close)
        page.reload()
        open_panel()
        open_first()

        # History starts before a new request is committed; it cannot replace the
        # newer receipt or the independent reply still being written.
        hold.add("GET")
        activate(refresh)
        expect(refresh).to_be_disabled()
        reply.fill(BASE_REPLY)
        hold.add("POST")
        request(SECOND)
        expect(save).to_be_disabled()
        reply.fill(REPLY)
        expect(reply).to_be_focused()
        expect(reply).to_have_value(REPLY)
        release("POST", 201)
        expect(second).to_have_count(1)
        expect(reply).to_have_value(REPLY)
        expect(reply).to_be_focused()
        release("GET", 200)
        expect(refresh).to_be_enabled()
        expect(reply).to_have_value(REPLY)
        expect(second).to_have_count(1)
        expect(status).to_contain_text("saved. No message was sent.")

        # Explicit refresh began with an empty reply, but the user typed while
        # the list was in flight. Do not replace the reply or its focus.
        reply.fill("")
        hold.add("GET")
        activate(refresh)
        expect(refresh).to_be_disabled()
        reply.fill(REPLY)
        release("GET", 200)
        expect(status).to_contain_text("Refresh paused to keep your unsaved reply")
        expect(reply).to_have_value(REPLY)
        expect(reply).to_be_focused()

        # A transient failure also leaves in-progress text and existing history.
        reply.fill("")
        hold.add("GET")
        activate(refresh)
        expect(refresh).to_be_disabled()
        reply.fill(REPLY)
        release("GET", 200, as_status=503)
        expect(status).to_contain_text("Could not refresh support records")
        expect(reply).to_have_value(REPLY)
        expect(second).to_have_count(1)
        assert ctx.request.get(base + PATH + "/" + ref, headers=auth).json()["ticket"]["thread"] == []

        # Deliberate save uses the first, exact record. A later intentional
        # Refresh and full reload both continue to work.
        activate(first.get_by_role("button", name="Save reply", exact=True))
        expect(first).to_contain_text("Keep both lines and the trailing spaces.")
        expect(reply).to_have_value("")
        activate(refresh)
        open_first()
        expect(first).to_contain_text("Requester replied")
        activate(close)
        page.reload()
        open_panel()
        open_first()
        expect(first).to_contain_text("Requester replied")
        expect(second).to_have_count(1)
        history = ctx.request.get(base + PATH + "/" + ref, headers=auth).json()["ticket"]
        assert len(history["thread"]) == 1 and history["thread"][0]["message"] == REPLY.strip()
        assert [w[:2] for w in writes] == [("POST", PATH), ("POST", PATH), ("POST", PATH + "/" + ref + "/replies")], writes
        assert not outside, outside
        print(f"{width}px PASS mounted reply retained in pending save/older refresh, deferred newer edit, transient refresh failure, exact saved reply and reload", flush=True)


def check_staff_switch(browser, fixture):
    """An own receipt after switching into Staff must not insert in Staff's list."""
    base, frontend = "http://127.0.0.1:" + str(fixture["port"]), fixture["frontend"]
    email, token, _ = fixture["accounts"]["operator"]
    seed = {"url": base, "email": email, "token": token}
    with browser.new_context(viewport={"width": 1440, "height": 920},
                             service_workers="block", reduced_motion="reduce") as ctx:
        outside, held = [], []
        def inspect(r):
            uri = urlsplit(r.request.url)
            if uri.netloc not in (urlsplit(base).netloc, urlsplit(frontend).netloc):
                outside.append(uri.netloc)
                return r.abort()
            if r.request.method == "POST" and uri.path == PATH:
                held.append((r, r.fetch()))
                return
            return r.continue_()
        ctx.route("**/*", inspect)
        ctx.add_init_script("if(window===top&&!localStorage.getItem('sm-backend'))"
                            "localStorage.setItem('sm-backend',JSON.stringify("+json.dumps(seed)+"));")
        page = ctx.new_page()
        page.set_default_timeout(10000)
        page.goto(frontend + "/#dashboard")
        page.locator("#header-profile-btn").click()
        page.get_by_role("button", name="Help and support", exact=True).click()
        panel = page.get_by_role("dialog", name="Help and support")
        title = "Fictional staff user's own support request"
        panel.get_by_label("Subject").fill(title)
        panel.get_by_label("What happened?").fill("Only this fictional requester owns this record.")
        panel.get_by_role("button", name="Save support record").click()
        expect(panel.get_by_role("button", name="Save support record")).to_be_disabled()
        panel.get_by_role("button", name="Staff inbox", exact=True).click()
        expect(panel.get_by_role("heading", name="Staff inbox", exact=True)).to_be_visible()
        assert len(held) == 1
        route, response = held.pop()
        assert response.status == 201
        route.fulfill(response=response)
        expect(panel.locator("#support-status")).to_contain_text("saved. No message was sent.")
        expect(panel.locator(".item").filter(has_text=title)).to_have_count(0)
        panel.get_by_role("button", name="Your support records", exact=True).click()
        expect(panel.locator(".item").filter(has_text=title)).to_have_count(1)
        panel.get_by_role("button", name="Staff inbox", exact=True).click()
        expect(panel.locator(".item").filter(has_text=FIRST)).to_be_visible()
        gone = ctx.request.delete(base + "/api/auth/me", headers={"Authorization": "Bearer " + token},
                                  data={"password":"No-real-account-password-2026"})
        assert gone.ok
        panel.get_by_role("button", name="Refresh records", exact=True).click()
        expect(panel).to_have_count(0)
        assert not outside, outside
        print("1440px PASS pending own receipt never enters Staff list, own history exact, invalidated staff view clears", flush=True)


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                             args=["--no-sandbox", "--disable-dev-shm-usage"])
        for view in (390, 1440):
            proc = subprocess.Popen(["node", "-e", SERVER], cwd=ROOT, stdout=subprocess.PIPE, text=True,
                env={**os.environ, "NODE_USE_ENV_PROXY": "0", "OMNI_QUIET_LOG": "1"})
            try:
                fixture = next(json.loads(line[8:]) for line in proc.stdout if line.startswith("FIXTURE "))
                exercise(browser, fixture, view)
                if view == 1440:
                    check_staff_switch(browser, fixture)
            finally:
                proc.terminate()
                proc.wait(timeout=8)
        browser.close()
