"""Measure real authenticated Media Studio reads on loopback, never an external provider.

Run CHROMIUM_PATH=/path/to/chromium python3 scripts/qa_media_on_demand.py.
"""
import argparse
import json
import os
from pathlib import Path
from secrets import token_urlsafe
import sqlite3
import subprocess
import tempfile
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = """
const {createApp}=require('./backend/src/app');
const {openDb}=require('./backend/src/db');
const app=createApp(openDb(process.argv[1]), {registrationOpen:true,
  jwtSecret:require('node:crypto').randomBytes(32).toString('hex'),
  env:{MEDIA_STORAGE_DIR:process.env.MEDIA_STORAGE_DIR},
  fetchImpl:async()=>{throw Error('External calls disabled in Media Studio fixture');}});
const server=app.listen(0,'127.0.0.1',()=>console.log(server.address().port));
"""
MEDIA_PATHS = {"/api/media", "/api/media/storage-config"}
PNG = ("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2QAAAAASUVORK5CYII=")


def run(browser, base, db, width, observe, observe_workspace):
    ctx = browser.new_context(viewport={"width": width, "height": 850}, has_touch=width < 760,
                              is_mobile=width < 760, service_workers="block", reduced_motion="reduce")
    email = f"studio-{width}@example.invalid"
    registered = ctx.request.post(base + "/api/auth/register", data={
        "email": email, "password": token_urlsafe(24), "name": "Synthetic studio account",
    })
    assert registered.status == 201, registered.text()
    auth = registered.json()
    with sqlite3.connect(db) as conn:
        ws = conn.execute("SELECT workspace_id FROM workspace_members WHERE email=?", (email,)).fetchone()[0]
        conn.execute("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES (?,'Instagram','@studio-fixture','connected')", (ws,))
        uid = auth["user"]["id"]
        for status, title, read in (("unread", "Fixture unread update", None),
                                    ("read", "Fixture read update", "2026-01-01T00:00:00Z")):
            conn.execute("""INSERT INTO notifications(id,user_id,workspace_id,event_type,title,read_at)
                            VALUES (?,?,?,'approval.requested',?,?)""", (f"studio-{width}-{status}", uid, ws, title, read))
    upload = ctx.request.post(base + "/api/media", headers={"Authorization": "Bearer " + auth["token"]}, data={
        "workspace_id": ws, "filename": "fixture-studio.png", "mime_type": "image/png",
        "source": "upload", "alt_text": "Synthetic owned pixel", "content_base64": PNG,
    })
    assert upload.status == 201, upload.text()
    auth_header = {"Authorization": "Bearer " + auth["token"]}
    other = ctx.request.post(base + "/api/workspaces", headers=auth_header, data={"name": "Synthetic Studio B"})
    assert other.status == 201, other.text()
    other_ws = other.json()["workspace"]["id"]
    with sqlite3.connect(db) as conn:
        conn.execute("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES (?,'Instagram','@studio-b-fixture','connected')", (other_ws,))
    other_upload = ctx.request.post(base + "/api/media", headers=auth_header, data={
        "workspace_id": other_ws, "filename": "fixture-studio-b.png", "mime_type": "image/png",
        "source": "upload", "alt_text": "Second synthetic owned pixel", "content_base64": PNG,
    })
    assert other_upload.status == 201, other_upload.text()
    pause_a, held_a = False, []

    def is_inventory(url, workspace):
        u = urlsplit(url)
        return u.path == "/api/media" and parse_qs(u.query).get("workspace_id") == [str(workspace)]

    def route(r):
        u = urlsplit(r.request.url)
        if u.netloc != urlsplit(base).netloc:
            return r.abort()
        if u.path.startswith("/api/"):
            if r.request.method != "GET":
                raise AssertionError("Unexpected browser write: " + u.path)
            if pause_a and is_inventory(r.request.url, ws):
                held_a.append(r)
                return
            return r.continue_()
        f = ROOT / (u.path.strip("/") or "index.html")
        if f.is_dir():
            f /= "index.html"
        return r.fulfill(path=f) if f.is_file() else r.abort()

    ctx.route("**/*", route)
    p = ctx.new_page()
    authenticated, errors = [], []
    p.on("request", lambda r: authenticated.append(urlsplit(r.url).path)
         if r.headers.get("authorization") else None)
    def log_page_error(error):
        message = str(error)
        if message == ("Failed to read the 'serviceWorker' property from 'Navigator': Service worker is disabled "
                       "because the context is sandboxed and lacks the 'allow-same-origin' flag."):
            return  # The existing sandboxed Sites/Funnels preview cannot register a worker.
        errors.append(message)
    p.on("pageerror", log_page_error)
    p.set_default_timeout(8000)
    ctx.add_init_script("""(function(row){
      if (location.origin!==row.url || sessionStorage.getItem('studioTestInitialized')) return;
      localStorage.setItem('sm-backend', JSON.stringify(row));
      localStorage.setItem('sm-local-owner', row.url+'|'+row.email);
      sessionStorage.setItem('studioTestInitialized','1');
    })(""" + json.dumps({"url": base, "email": email, "token": auth["token"]}) + ");")
    p.goto(base + "/#dashboard")
    expect(p.locator("#s-dashboard")).to_be_visible()
    expect(p.locator("#media-studio-root")).to_be_attached()
    # Allow all initial assets and their asynchronous backend reads to settle.
    p.wait_for_load_state("networkidle")
    hidden = [path for path in authenticated if path in MEDIA_PATHS]
    print(f"{width}px overview: {len(hidden)} authenticated Studio reads {hidden}", flush=True)
    if not observe:
        assert hidden == [], hidden
    assert "i18n-rtl.js" in p.evaluate("Array.from(document.scripts,s=>s.dataset.omniModule)")
    assert "/api/notifications" in authenticated, authenticated
    assert "/api/announcements" in authenticated, authenticated
    expect(p.locator("#header-notif-badge")).to_have_text("1")
    expect(p.locator("#header-notif-btn")).to_have_attribute("aria-label", "Notifications (1 server update)")
    if observe:
        ctx.close()
        return

    def assert_lazy_consumer(action, locator):
        authenticated.clear()
        with p.expect_response(lambda r: urlsplit(r.url).path == "/api/media" and r.request.method == "GET") as receipt:
            action()
        assert receipt.value.status == 200
        expect(locator).to_be_visible()
        p.wait_for_load_state("networkidle")
        found = [path for path in authenticated if path in MEDIA_PATHS]
        assert found.count("/api/media/storage-config") == 1, found
        assert found.count("/api/media") == 1, found
        print(f"{width}px media consumer: two exact reads; owned fixture visible", flush=True)

    assert_lazy_consumer(lambda: p.goto(base + "/#library"), p.locator("#media-studio-root").get_by_text("fixture-studio.png", exact=True))
    assert_lazy_consumer(p.reload, p.locator("#media-studio-root").get_by_text("fixture-studio.png", exact=True))
    p.goto(base + "/#composer")
    expect(p.locator("#ms-compose-picker-btn")).to_be_visible()
    authenticated.clear()
    p.reload()
    expect(p.locator("#ms-compose-picker-btn")).to_be_visible()
    p.wait_for_load_state("networkidle")
    assert not [path for path in authenticated if path in MEDIA_PATHS], authenticated
    assert_lazy_consumer(p.locator("#ms-compose-picker-btn").click,
        p.get_by_role("dialog", name="Media Studio Picker").get_by_text("fixture-studio.png", exact=True))
    p.get_by_role("dialog", name="Media Studio Picker").get_by_role("button", name="Close", exact=True).click()
    expect(p.locator("#ms-compose-picker-btn")).to_be_focused()

    # Delay a real response from A, then use normal Team selection and open B's picker.
    # Both workspaces and images belong to the same fictional authenticated user.
    pause_a = True
    with p.expect_request(lambda r: is_inventory(r.url, ws)):
        p.goto(base + "/#library")
    p.goto(base + "/#team")
    switcher = p.locator("#team-ws-select")
    expect(switcher.locator(f'option[value="{other_ws}"]')).to_have_count(1)
    switcher.select_option(str(other_ws))
    expect(switcher).to_have_value(str(other_ws))
    p.goto(base + "/#composer")
    expect(p.locator("#s-composer")).to_be_visible()
    picker = p.get_by_role("dialog", name="Media Studio Picker")
    authenticated.clear()
    with p.expect_response(lambda r: is_inventory(r.url, other_ws)) as result_b:
        p.locator("#ms-compose-picker-btn").click()
    assert result_b.value.status == 200
    expect(picker.get_by_text("fixture-studio-b.png", exact=True)).to_be_visible()
    assert len(held_a) == 1, held_a
    pause_a = False
    with p.expect_response(lambda r: is_inventory(r.url, ws)) as result_a:
        held_a.pop().continue_()
    assert result_a.value.status == 200
    p.wait_for_load_state("networkidle")
    if observe_workspace:
        expect(picker.get_by_text("fixture-studio.png", exact=True)).to_be_visible()
        print(f"{width}px baseline: late Workspace A inventory replaced Workspace B", flush=True)
    else:
        expect(picker.get_by_text("fixture-studio-b.png", exact=True)).to_be_visible()
        expect(picker.get_by_text("fixture-studio.png", exact=True)).to_have_count(0)
        assert [route for route in authenticated if route in MEDIA_PATHS].count("/api/media") == 1, authenticated
        print(f"{width}px workspace switch: late authentic A response ignored; B retained", flush=True)

    assert not errors, errors
    ctx.close()


def main():
    options = argparse.ArgumentParser()
    options.add_argument("--observe", action="store_true")
    options.add_argument("--observe-workspace", action="store_true")
    args = options.parse_args()
    with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
        db = Path(temp) / "media.sqlite"
        process = subprocess.Popen(["node", "-e", SERVER, str(db)], cwd=ROOT,
            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True,
            env={**os.environ, "MEDIA_STORAGE_DIR": str(Path(temp) / "media")})
        browser = None
        try:
            base = "http://127.0.0.1:" + process.stdout.readline().strip()
            browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
            for width in (390, 1440):
                run(browser, base, db, width, args.observe, args.observe_workspace)
        finally:
            if browser:
                browser.close()
            process.terminate()
            process.wait(timeout=10)


if __name__ == "__main__":
    main()
