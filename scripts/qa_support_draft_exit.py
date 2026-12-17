"""Close and Escape in Help and support against a fictional, disposable SQLite API."""
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright
from qa_support_staff import SERVER, ROOT, PATH

SUBJECT = "Unsent support draft — 113"
MESSAGE = "Fictional description.\nKeep the second line verbatim."
REPLY = "Unsent fixture reply.\nDo not send this."


def exercise(browser, base, frontend, account, width):
    email, token, _ = account
    auth = {"Authorization": "Bearer "+token, "Idempotency-Key": str(uuid4())}
    seed = {"url": base, "email": email, "token": token}
    ctx = browser.new_context(viewport={"width": width, "height": 940}, has_touch=width < 500,
                              is_mobile=width < 500, service_workers="block", reduced_motion="reduce")
    try:
        outside, writes, held = [], [], []
        permit = set()
        ctx.add_init_script("if(window===top&&!localStorage.getItem('sm-backend'))"
                            "localStorage.setItem('sm-backend',JSON.stringify("+json.dumps(seed)+"));")
        def inspect(route):
            uri = urlsplit(route.request.url)
            if uri.netloc not in (urlsplit(frontend).netloc, urlsplit(base).netloc):
                outside.append(uri.netloc)
                return route.abort()
            if uri.path.startswith("/api/") and route.request.method not in ("GET","OPTIONS"):
                writes.append((route.request.method, uri.path))
                if route.request.method == "POST" and uri.path in permit:
                    permit.remove(uri.path)
                    held.append((route,route.fetch()))
                    return
                return route.abort()
            return route.continue_()
        ctx.route("**/*", inspect)
        existing = "Synthetic existing request for "+str(width)
        entered = ctx.request.post(base+PATH, headers=auth, data={"category":"account",
            "subject": existing, "message":"Fictional original ticket, not a client."})
        assert entered.status == 201, entered.status
        ref = entered.json()["ticket"]["reference"]
        p = ctx.new_page()
        p.set_default_timeout(6000)
        p.goto(frontend+"/#dashboard")
        profile = p.locator("#header-profile-btn")
        def open_desk():
            profile.click()
            p.get_by_role("button", name="Help and support", exact=True).click()
            expect(panel).to_be_visible()
            expect(panel.get_by_text(existing, exact=True)).to_be_visible()
        panel = p.get_by_role("dialog", name="Help and support")
        close = panel.get_by_role("button", name="Close", exact=True)
        subject, message = panel.get_by_label("Subject"), panel.get_by_label("What happened?")
        row = panel.locator(".item").filter(has_text=existing)
        reply = row.get_by_role("textbox", name="Reply to support")
        confirmation = p.locator("#ask-dialog")
        cancel, discard = confirmation.get_by_role("button",name="Cancel"), confirmation.get_by_role("button",name="Discard and close")
        open_desk()
        subject.fill(SUBJECT)
        message.fill(MESSAGE)
        close.click()
        if os.getenv("OMNI_SUPPORT_EXIT_BASELINE"):
            expect(panel).to_have_count(0)
            open_desk()
            expect(subject).to_have_value("")
            expect(message).to_have_value("")
            row.get_by_role("button",name="View record").click()
            reply.fill(REPLY)
            p.keyboard.press("Escape")
            expect(panel).to_have_count(0)
            print(f"{width}px BASELINE: Close and Escape silently dropped unsaved text", flush=True)
            return
        expect(confirmation).to_be_visible()
        expect(cancel).to_be_focused()
        expect(confirmation).to_contain_text("unsaved request")
        cancel.click()
        expect(panel).to_be_visible()
        expect(subject).to_have_value(SUBJECT)
        expect(message).to_have_value(MESSAGE)
        close.click()
        discard.click()
        expect(panel).to_have_count(0)
        expect(profile).to_be_focused()
        open_desk()
        expect(subject).to_have_value("")
        expect(message).to_have_value("")
        row.get_by_role("button",name="View record").click()
        reply.fill(REPLY)
        p.keyboard.press("Escape")
        expect(confirmation).to_contain_text("unsaved reply")
        expect(cancel).to_be_focused()
        p.keyboard.press("Escape")
        expect(confirmation).to_be_hidden()
        expect(panel).to_be_visible()
        expect(reply).to_have_value(REPLY)
        p.keyboard.press("Escape")
        discard.click()
        expect(panel).to_have_count(0)
        expect(profile).to_be_focused()
        open_desk()
        close.click()
        expect(confirmation).to_be_hidden()
        expect(panel).to_have_count(0)
        expect(profile).to_be_focused()
        # No discard gesture ever records the discarded text. Then hold two
        # intentionally saved receipts to verify that they cannot be dismissed.
        exact = ctx.request.get(base+PATH+"/"+ref,headers=auth)
        assert exact.ok and exact.json()["ticket"]["thread"] == []
        assert not outside and not writes
        if width == 390:
            open_desk()
            subject.fill("Synthetic saved request")
            message.fill("Intentionally recorded only in the disposable server.")
            save = panel.get_by_role("button",name="Save support record")
            permit.add(PATH)
            save.click()
            expect(save).to_be_disabled()
            close.click()
            expect(panel).to_contain_text("still in progress")
            expect(confirmation).to_be_hidden()
            p.keyboard.press("Escape")
            expect(panel).to_be_visible()
            assert len(held) == 1 and held[0][1].status == 201
            pending, result = held.pop()
            pending.fulfill(response=result)
            expect(panel).to_contain_text("Synthetic saved request")
            expect(panel).to_contain_text("No message was sent.")
            expect(message).to_have_value("")
            row.get_by_role("button",name="View record").click()
            reply.fill("Intentionally saved fixture reply.")
            reply_path = PATH+"/"+ref+"/replies"
            permit.add(reply_path)
            row.get_by_role("button",name="Save reply").click()
            expect(reply).to_be_disabled()
            p.keyboard.press("Escape")
            expect(panel).to_contain_text("still in progress")
            expect(confirmation).to_be_hidden()
            assert len(held) == 1 and held[0][1].ok
            pending, result = held.pop()
            pending.fulfill(response=result)
            expect(row).to_contain_text("Intentionally saved fixture reply.")
            expect(reply).to_have_value("")
            close.click()
            expect(panel).to_have_count(0)
            assert writes == [("POST",PATH),("POST",reply_path)]
            print(f"{width}px PASS held request and reply receipts stay visible, exactly one write each",flush=True)
        open_desk()
        message.fill(MESSAGE)
        p.keyboard.press("Escape")
        expect(confirmation).to_be_visible()
        tab = ctx.new_page()
        tab.goto(frontend+"/help.html")
        tab.evaluate("localStorage.removeItem('sm-backend')")
        expect(panel).to_have_count(0)
        expect(confirmation).to_be_hidden()
        assert p.evaluate("Object.values(localStorage).every(v=>!v.includes('Unsent fixture reply')&&!v.includes('Fictional description'))")
        assert not outside
        print(f"{width}px PASS Close, Escape, Cancel, Discard, empty close, session clear, no discard write",flush=True)
    finally:
        ctx.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,
                                    args=["--no-sandbox","--disable-dev-shm-usage"])
        for width in (320,390,1440):
            proc = subprocess.Popen(["node","-e",SERVER],cwd=ROOT,stdout=subprocess.PIPE,text=True,
                env={"PATH":os.environ["PATH"],"NODE_USE_ENV_PROXY":"0","OMNI_QUIET_LOG":"1"})
            try:
                fixture = next(json.loads(line[8:]) for line in proc.stdout if line.startswith("FIXTURE "))
                exercise(browser,"http://127.0.0.1:"+str(fixture["port"]),fixture["frontend"],
                         fixture["accounts"]["owner"],width)
            finally:
                proc.terminate()
                proc.wait(timeout=8)
        browser.close()
