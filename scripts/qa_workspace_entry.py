"""Exercise workspace entry against disposable Express/SQLite, never real channels.

From the repo root, with backend dependencies and Python Playwright installed:
  CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_workspace_entry.py
The two channel states are synthetic DB fixtures, not evidence of provider access.
"""
import os
from pathlib import Path
from secrets import token_urlsafe
import sqlite3
import subprocess
import tempfile
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = """
const {createApp} = require('./backend/src/app');
const {openDb} = require('./backend/src/db');
const app = createApp(openDb(process.argv[1]), {
  jwtSecret:require('node:crypto').randomBytes(32).toString('hex'),registrationOpen:true
});
const server=app.listen(0,'127.0.0.1',()=>console.log(server.address().port));
"""


def run(browser, db, base, width, section, label):
    touch = width < 760
    writes, errors, blocked, delayed = [], [], [], []
    context = browser.new_context(viewport={"width": width, "height": 800}, has_touch=touch,
                                  is_mobile=touch, service_workers="block", reduced_motion="reduce")
    hold = False

    def serve(r):
        url = urlsplit(r.request.url)
        if url.netloc != urlsplit(base).netloc:
            if url.path != "/ready":  # Block the separate WhatsApp companion too.
                blocked.append(url.path)
            return r.abort()
        if url.path.startswith("/api/"):
            if r.request.method != "GET":
                writes.append(url.path)
                if url.path not in ("/api/auth/register", "/api/auth/login"):
                    return r.abort()
            if hold and url.path == "/api/connections":
                delayed.append(r)
                return
            return r.continue_()
        file = ROOT / (url.path.strip("/") or "index.html")
        if file.is_dir():
            file /= "index.html"
        return r.fulfill(path=file) if file.is_file() else r.abort()

    context.route("**/*", serve)
    p = context.new_page()
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(7000)
    loc = p.locator
    email = f"entry-{width}@example.invalid"
    password = token_urlsafe(24)

    def activate(el):
        if touch:
            el.tap()
        else:
            el.press("Enter")

    def layout():
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if os.getenv("ENTRY_SHOTS"):
            p.screenshot(path=f"{os.environ['ENTRY_SHOTS']}/{width}-{urlsplit(p.url).fragment}.png")

    def enter():
        p.goto(base + "/#" + section)
        expect(loc("#entry-context")).to_have_text(label)
        for name in ("#entry-start", "#entry-manual"):
            box = loc(name).bounding_box()
            assert box["height"] >= 44 and box["y"] + box["height"] < 725, box
        layout()
        activate(loc("#entry-start"))
        expect(loc("#settings-title")).to_have_text("Sign in for " + label)
        p.reload()
        expect(loc("#settings-title")).to_have_text("Sign in for " + label)
        layout()

    def auth(create):
        loc("#be-url").fill(base)
        loc("#be-email").fill(email)
        loc("#be-pass").fill(password)
        activate(p.get_by_role("button", name="Create account" if create else "Sign in", exact=True))
        expect(loc("#ask-dialog")).to_be_visible()
        activate(loc("#ask-ok"))

    def website_trial(confirmed):
        # Synthetic connection state, real local login and website transfer.
        p.goto(base + "/website/")
        loc("#try-platform").select_option("Instagram")
        loc("#try-text").fill("Studio day")
        activate(loc("#try-form button[type=submit]"))
        p.wait_for_url(base + "/index.html#composer")
        if not confirmed:
            expect(loc("#ask-msg")).to_contain_text("verified connection")
            expect(loc("#ask-details textarea")).to_have_value("Studio day")
            assert p.evaluate("localStorage.getItem('sm-composer-draft-v2')") is None
            activate(loc("#ask-ok"))
            expect(loc("#s-entry")).to_be_visible()
        else:
            expect(loc("#p-text")).to_be_visible()
            expect(loc("#p-text")).to_have_value("Studio day")
            p.reload()
            expect(loc("#p-text")).to_have_value("Studio day")
        p.go_back()
        p.go_back()
        expect(loc("#s-connect")).to_be_visible()

    enter()
    loc("#be-pass").fill(password)
    activate(loc("#entry-back"))
    expect(loc("#entry-context")).to_have_text(label)
    expect(loc("#be-pass")).to_have_value("")
    p.evaluate("""() => {
        const save = Storage.prototype.setItem;
        Storage.prototype.setItem = function(k,v){
          if(k==='sm-onboard-manual'){Storage.prototype.setItem=save;throw Error('full');}
          return save.call(this,k,v);
        };
    }""")
    activate(loc("#entry-manual"))
    expect(loc("#toast")).to_contain_text("Allow browser storage")
    expect(loc("#s-entry")).to_be_visible()
    activate(loc("#entry-manual"))
    expect(loc("#s-" + section)).to_be_visible()
    p.reload()
    expect(loc("#s-" + section)).to_be_visible()
    assert not writes and not p.evaluate("localStorage.getItem('sm-backend')")
    p.evaluate("localStorage.clear()")
    p.reload()
    enter()
    auth(True)
    start_section = section
    if section == "inbox":
        # Manual Inbox belongs to this browser account; it is not provider-gated.
        expect(loc("#s-inbox")).to_be_visible()
        expect(loc("#s-connect")).to_be_hidden()
        expect(p).to_have_url(base + "/#inbox")
        with sqlite3.connect(db) as con:
            count = con.execute("""SELECT COUNT(*) FROM social_connections WHERE workspace_id =
              (SELECT workspace_id FROM workspace_members WHERE email=?)""", (email,)).fetchone()[0]
        assert count == 0
        p.reload()
        expect(loc("#s-inbox")).to_be_visible()
        layout()

        # For the rest of this case, exercise the same account's provider gate.
        # Queue still requires a confirmed connection after sign-in.
        section, label = "queue", "Queue"
        p.goto(base + "/#queue")
        expect(loc("#s-entry")).to_be_visible()
        expect(loc("#s-queue")).to_be_hidden()
        expect(loc("#entry-context")).to_have_text(label)
        expect(loc("#entry-manual")).to_be_hidden()
        activate(loc("#entry-start"))
    expect(loc("#s-connect")).to_be_visible()
    expect(loc("#connect-list")).to_contain_text("No connections yet")
    expect(loc("#s-connect .pagehead .sub")).to_contain_text(label)
    expect(loc("#entry-continue")).to_be_hidden()
    assert p.evaluate("history.state") == {"omniSection": "connect", "omniSetup": section}
    layout()
    with sqlite3.connect(db) as con:
        workspace = con.execute("SELECT workspace_id FROM workspace_members WHERE email=?", (email,)).fetchone()[0]
        con.execute("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES (?,'Instagram','@fixture','pending')", (workspace,))
    p.reload()
    expect(loc("#connect-list")).to_contain_text("Pending verification")
    website_trial(False)
    expect(loc("#entry-continue")).to_be_hidden()
    with sqlite3.connect(db) as con:
        con.execute("UPDATE social_connections SET status='connected' WHERE workspace_id=?", (workspace,))
    p.reload()
    expect(loc("#entry-continue")).to_have_text("Continue to " + label)
    website_trial(True)
    expect(loc("#entry-continue")).to_be_visible()
    activate(loc("#entry-continue"))
    expect(loc("#s-" + section)).to_be_visible()
    assert p.url.endswith("#" + section)
    hold = True
    p.go_back()
    expect(loc("#s-connect")).to_be_visible()
    expect(loc("#entry-continue")).to_be_hidden()
    for _ in range(40):
        if delayed:
            break
        p.wait_for_timeout(50)
    assert delayed
    delayed.pop().abort()
    expect(loc("#connect-list")).to_contain_text("Could not load connections")
    expect(loc("#entry-continue")).to_be_hidden()
    hold = False
    activate(loc("#connect-list").get_by_role("button", name="Try again"))
    expect(loc("#entry-continue")).to_be_visible()
    activate(loc("#entry-continue"))
    p.reload()
    expect(loc("#s-" + section)).to_be_visible()
    p.goto(base + "/#settings")
    expect(loc("#entry-back")).to_be_hidden()
    expect(loc("#settings-title")).to_have_text("Settings")
    with sqlite3.connect(db) as con:
        con.execute("UPDATE social_connections SET status='disconnected' WHERE workspace_id=?", (workspace,))
    p.evaluate("localStorage.clear()")
    p.goto(base + "/#whatsapp")
    p.reload()
    activate(loc("#entry-start"))
    p.reload()
    auth(False)
    expect(loc("#s-whatsapp")).to_be_visible()
    assert p.url.endswith("#whatsapp")
    # Playwright's service-worker block touches existing sandboxed preview frames.
    errors = [e for e in errors if not ("serviceWorker" in e and "sandboxed" in e)]
    assert writes == ["/api/auth/register", "/api/auth/login"] and not errors and not blocked, (writes, errors, blocked)
    context.close()
    inbox_check = ", provider-free Manual Inbox and separate Queue gate" if start_section == "inbox" else ""
    print(width, start_section, "PASS local recovery, sign-up/reload, pending/confirmed fixture website handoff, interrupted lookup/retry, WhatsApp sign-in" + inbox_check, flush=True)


with tempfile.TemporaryDirectory() as tmp:
    db = str(Path(tmp) / "entry.sqlite")
    env = {"PATH": os.environ["PATH"], "OMNI_QUIET_LOG": "1"}
    with subprocess.Popen(["node", "-e", SERVER, db], cwd=ROOT, env=env,
                          stdout=subprocess.PIPE, text=True) as server:
        try:
            base = "http://127.0.0.1:" + str(int(server.stdout.readline()))
            with sync_playwright() as pw:
                b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                       args=["--no-sandbox", "--disable-dev-shm-usage"])
                for size, section, label in ((320, "queue", "Queue"), (390, "inbox", "Inbox"), (1440, "composer", "Compose")):
                    run(b, db, base, size, section, label)
                b.close()
        finally:
            server.terminate()
