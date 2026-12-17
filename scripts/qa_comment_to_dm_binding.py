"""Real browser and loopback API: draft, exact activation, no provider traffic."""
from pathlib import Path
import json
import os
import subprocess
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = r"""
const {createApp} = require('./backend/src/app');
const {openDb} = require('./backend/src/db');
const {signToken} = require('./backend/src/auth');
const {encryptToken} = require('./backend/src/crypto-box');
const db = openDb(':memory:');
const jwtSecret = require('node:crypto').randomBytes(32).toString('hex');
const encryptionKey = require('node:crypto').randomBytes(32);
db.exec("INSERT INTO users(email,password_hash) VALUES ('fixture@example.invalid','local-only');" +
  "INSERT INTO workspaces(owner_id,name) VALUES (1,'Fixture workspace');" +
  "INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(1,1,'fixture@example.invalid','owner','active');");
for (const [i, scopes] of ['instagram_basic,instagram_manage_comments,pages_read_engagement,pages_messaging,instagram_manage_messages','instagram_basic,instagram_manage_comments,pages_read_engagement'].entries()) {
  db.prepare("INSERT INTO social_connections(workspace_id,connected_by,provider,platform,handle,status,external_account_id,access_token_enc,scopes)" +
    "VALUES(1,1,'instagram','Instagram',?,'connected',?,?,?)")
    .run(i === 0 ? '@fixture_eligible' : '@fixture_comments_only','fixture_' + i,encryptToken('fixture only',encryptionKey),scopes);
}
global.fetch = async () => { throw new Error('No provider access in this test'); };
const app = createApp(db,{jwtSecret,encryptionKey: encryptionKey.toString('hex')});
const server = app.listen(0,'127.0.0.1',()=>console.log(JSON.stringify({
  url:'http://127.0.0.1:'+server.address().port,token:signToken({sub:1},jwtSecret),email:'fixture@example.invalid'})));
"""


def exercise(browser, width):
    proc = subprocess.Popen(["node", "-e", SERVER], cwd=ROOT, text=True,
                            stdout=subprocess.PIPE, env={**os.environ, "OMNI_QUIET_LOG": "1"})
    ctx = browser.new_context(viewport={"width": width, "height": 900}, is_mobile=width < 760,
                              has_touch=width < 760, service_workers="block", reduced_motion="reduce")
    try:
        session = json.loads(proc.stdout.readline())
        base = session["url"]
        writes, external = [], []

        def serve(route):
            req = route.request
            url = urlsplit(req.url)
            if url.netloc != urlsplit(base).netloc:
                external.append(url.path)
                return route.abort()
            if url.path.startswith("/api/"):
                if req.method != "GET":
                    writes.append((req.method, url.path, req.post_data_json))
                return route.continue_()
            path = ROOT / (url.path.strip("/") or "index.html")
            return route.fulfill(path=path) if path.is_file() else route.abort()

        ctx.route("**/*", serve)
        ctx.add_init_script("localStorage.setItem('sm-backend',JSON.stringify(" + json.dumps(session) + "))")
        page = ctx.new_page()
        page.goto(base + "/#campaigns")
        page.get_by_role("tab", name="Plugs & Comment-to-DM").click()
        page.locator("#dm-auto-name").fill("Fixture rule")
        page.locator("#dm-auto-kw").fill("guide")
        page.locator("#dm-auto-msg").fill("Fixture message")
        page.get_by_role("button", name="Save paused rule", exact=True).click()
        row = page.locator("#cc-camp-pane-plugs .item").filter(has_text="Fixture rule")
        expect(row).to_contain_text("Paused")
        assert writes[-1][0:2] == ("POST", "/api/automations")
        assert writes[-1][2]["enabled"] is False and "connection_id" not in writes[-1][2]
        picker = row.get_by_role("combobox", name="Meta account for Fixture rule")
        enable = row.get_by_role("button", name="Enable", exact=True)
        expect(enable).to_be_disabled()
        expect(picker.locator("option")).to_have_text(["Choose an account", "@fixture_eligible"])
        picker.select_option("1")
        enable.click()
        expect(page.locator("#ask-cancel")).to_be_focused()
        page.locator("#ask-cancel").click()
        assert len(writes) == 1
        enable.click()
        page.locator("#ask-ok").click()
        expect(row).to_contain_text("Enabled")
        assert writes[-1][0] == "PATCH" and writes[-1][2] == {"enabled": True, "connection_id": 1}
        row.get_by_role("button", name="Pause", exact=True).click()
        expect(row).to_contain_text("Paused")
        assert writes[-1][2] == {"enabled": False}
        assert len(writes) == 3
        assert not external, external
        print(width, "PASS draft, denied incapable account, cancel, exact enable, pause; no provider network")
    finally:
        ctx.close()
        proc.terminate()
        proc.wait(timeout=10)


with sync_playwright() as pw:
    expect.set_options(timeout=8000)
    browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (390, 1440):
        exercise(browser, width)
    browser.close()
