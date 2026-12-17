"""Exercise Inbox reader → Log → Back, and exact local receipt, without a provider."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
BASE="http://localhost:8796/"
ORIGINAL="The same synthetic message goes to two accounts."
NEW="Another fictional local message.\nKeep the second line."
SEED={"sm-onboard-manual":"1","sm-accounts-list":[
    {"name":"Instagram","user":"@fixture_a"},{"name":"Instagram — fixture_b","user":"@fixture_b"}],
    "sm-inbox":[dict(id=i,platform="Instagram",account=account,sender="@same_fixture",
        message=ORIGINAL,status="new",message_type="dm",received_at="2026-12-01",reply="",reply_confirmed=False)
        for i, account in [(401,"@fixture_a"),(402,"@fixture_b")]]}


def run(browser,width):
    phone=width<760
    c=browser.new_context(viewport={"width":width,"height":900},has_touch=phone,is_mobile=phone,
                          reduced_motion="reduce")
    try:
        blocked,errors=[],[]
        def serve(route):
            u=urlsplit(route.request.url)
            f=ROOT/(u.path.strip("/") or "index.html")
            if u.netloc!=urlsplit(BASE).netloc or route.request.method!="GET" or u.path.startswith("/api/"):
                blocked.append((route.request.method,u.path));return route.abort()
            if u.path=="/sw.js":return route.fulfill(status=404)
            return route.fulfill(path=f) if f.is_file() else route.fulfill(status=404)
        c.route("**/*",serve)
        c.add_init_script("if(window===top)for(const [k,v] of Object.entries("+json.dumps(SEED)+"))"
                          "if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));")
        p=c.new_page()
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.set_default_timeout(6000)
        p.goto(BASE+"#inbox")
        l=p.locator
        raw=lambda: p.evaluate("localStorage.getItem('sm-inbox')")
        before=raw()
        def user_data(rows):
            # An older row can acquire empty server metadata on normal loading.
            fields=("id","platform","account","sender","message","status",
                    "message_type","received_at","reply","reply_confirmed")
            return [tuple(row.get(key) for key in fields) for row in rows]
        def hit(e):
            e.tap() if phone else e.press("Enter")
        def reader(account):
            expect(l("#in-reader")).to_be_visible()
            expect(l("#in-reader .in-meta").first).to_contain_text(account)
        def log(text,sender="@new_fixture"):
            hit(l("#in-log"))
            expect(l("#in-message")).to_be_visible()
            l("#in-platform").select_option("Instagram")
            l("#in-account").select_option("@fixture_a")
            l("#in-sender").fill(sender)
            l("#in-message").fill(text)

        l("#in-account-filter").select_option("Instagram|fixture_b")
        hit(l('#inbox-list [data-inbox-id="402"]'))
        reader("@fixture_b")
        log(NEW)
        hit(l("#in-cancel"))
        if os.getenv("OMNI_INBOX_LOG_BASELINE"):
            expect(l("#in-reader")).to_be_hidden()
            expect(l('#inbox-list [data-inbox-id="402"]')).to_be_visible()
            assert raw()==before
            print(f"{width}px BASELINE: Log → Back replaced the exact original reader",flush=True)
            return
        reader("@fixture_b")
        expect(l("#in-reader-title")).to_be_focused()
        expect(l("#in-account-filter")).to_have_value("Instagram|fixture_b")
        assert raw()==before
        hit(l("#in-log"))
        expect(l("#in-cancel")).to_have_text("Back to message")
        expect(l("#in-message")).to_have_value(NEW)
        l("#in-message").focus()
        p.keyboard.press("Escape")
        reader("@fixture_b")
        expect(l("#in-reader-title")).to_be_focused()
        assert raw()==before
        hit(l("#in-log"))
        expect(l("#in-message")).to_have_value(NEW)
        p.go_back()
        reader("@fixture_b")
        p.go_forward()
        expect(l("#in-message")).to_have_value(NEW)
        state=p.evaluate("JSON.stringify(history.state)")
        assert "new_fixture" not in state and "fictional local message" not in state and "fixture_b" not in state
        hit(l('[data-act="addInbox"]'))
        reader("@fixture_a")
        expect(l("#in-reader")).to_contain_text("Another fictional local message.")
        expect(l("#in-back")).to_have_text("Back to previous message")
        saved=json.loads(raw())
        assert len(saved)==3 and saved[0]["message"]==NEW
        assert user_data(saved[1:])==user_data(json.loads(before))
        assert p.evaluate("history.state.manualInbox")==saved[0]["id"]
        p.reload()
        reader("@fixture_a")
        expect(l("#in-reader")).to_contain_text("Another fictional local message.")
        hit(l("#in-back"))
        reader("@fixture_b")
        expect(l("#in-reader")).to_contain_text(ORIGINAL)
        expect(l("#in-back")).to_have_text("Back to messages")
        hit(l("#in-back"))
        expect(l("#in-reader")).to_be_hidden()
        log("From the inbox list, not a reader")
        expect(l("#in-cancel")).to_have_text("Back to messages")
        hit(l('[data-act="addInbox"]'))
        expect(l("#in-reader")).to_be_hidden()
        expect(l("#inbox-list")).to_contain_text("From the inbox list, not a reader")
        after=json.loads(raw())
        assert len(after)==4 and user_data(after[1:])==user_data(saved)
        assert not blocked and not errors,(blocked,errors)
        print(f"{width}px PASS exact parent on Cancel, Escape and Back; exact saved receipt, reload, and unchanged list intake",flush=True)
    finally:
        c.close()


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,
                               args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (320,390,1440):
        run(browser,width)
    browser.close()
