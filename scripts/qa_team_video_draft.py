"""Actual Team draft video regression; no provider network, send or production data.

Run: CHROMIUM_PATH=/path/to/chromium python scripts/qa_team_video_draft.py
Use --expect-current-bug to document the pre-fix failure without marking the flow passed.
"""
import argparse
import base64
from hashlib import sha256
import json
import os
import re
from pathlib import Path
import subprocess
from urllib.parse import parse_qs, urljoin, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
# Existing tiny synthetic WebM from the preview smoke fixture; reuse its exact bytes.
CLIP_NAME = "studio-fixture.webm"
CLIP = base64.b64decode(
    "GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAIdEU2bdLpN"
    "u4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1Os"
    "ggIH7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
    "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrX"
    "sYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAb0AAAAAAABZUrmvIrgEA"
    "AAAAAAA/14EBc8WIPf83kMA9pXycgQAitZyDdW5kiIEAhoVWX1ZQOYOBASPjg4QE95DV4JCw"
    "gSC6gRiagQJVsIRVuYEBElTDZ0B/c3OfY8CAZ8iZRaOHRU5DT0RFUkSHjExhdmY2MS43LjEw"
    "M3Nz2mPAi2PFiD3/N5DAPaV8Z8ilRaOHRU5DT0RFUkSHmExhdmM2MS4xOS4xMDEgbGlidnB4"
    "LXZwOWfIoUWjiERVUkFUSU9ORIeTMDA6MDA6MDAuMjUwMDAwMDAwAB9DtnXa54EAo6uBAACA"
    "gkmDQgAB8AF2ADgkHBhKAAAwYAAAEN//+/07/////1HYf///9XwAo5OBAFMAhgBAkpwAUAAA"
    "AyAAAENAo5OBAKcAhgBAkpwATuAAAyAAAENAHFO7a5G7j7OBALeK94EB8YIBqPCBAw=="
)
SERVER=r"""
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const express=require('./backend/node_modules/express');
const {createApp}=require('./backend/src/app'),{openDb}=require('./backend/src/db');
const app=express(), frontend=express(),db=openDb(':memory:');
const mediaDir=fs.mkdtempSync(path.join(os.tmpdir(),'omni-video-'));
const twoOrigins=process.env.OMNI_FIXTURE_TWO_ORIGINS==='1';
let frontendServer, server;
frontend.use(express.static(process.cwd()));
let now=new Date();
app.post('/fixture/advance',(_req,res)=>{now=new Date(now.getTime()+960000);res.sendStatus(204)});
function start(frontendBase) {
if (!twoOrigins) app.use(express.static(process.cwd()));
if (frontendBase) process.env.CORS_ORIGINS=frontendBase;
app.use(createApp(db,{jwtSecret:'offline-team-video-fixture-secret',mediaDir,env:{},now:()=>now,
  fetchImpl(){throw new Error('Provider API forbidden in this test')} }));
server=app.listen(0,'127.0.0.1',async()=>{
 const base='http://127.0.0.1:'+server.address().port;
 try {
  const credentials={name:'Synthetic owner',email:'video-owner@example.invalid',password:'fake-test-video12'};
  const res=await fetch(base+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(credentials)});
  if(!res.ok)throw Error('register failed');
  const {user,token}=await res.json();
  const workspace=db.prepare('SELECT id FROM workspaces WHERE owner_id=?').get(user.id).id;
  db.prepare("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES (?,'Instagram','@synthetic','connected')").run(workspace);
  const otherEmail='unrelated-team@example.invalid';
  const other=await fetch(base+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({...credentials,email:otherEmail})});
  if(!other.ok)throw Error('second fixture registration failed');
  const unrelatedToken=(await other.json()).token;
  process.stdout.write('FIXTURE '+JSON.stringify({base,frontend:frontendBase||base,workspace,unrelatedToken,backend:{url:base,email:credentials.email,token}})+'\n');
 } catch(e){console.error(e.message);process.exit(1)}
});
}
if(twoOrigins) {
 frontendServer=frontend.listen(0,'127.0.0.1',()=>start('http://127.0.0.1:'+frontendServer.address().port));
} else start();
process.on('SIGTERM',()=>{
 if(frontendServer){frontendServer.close();frontendServer.closeAllConnections();}
 server.close(()=>{db.close();fs.rmSync(mediaDir,{recursive:true,force:true});process.exit(0)});
 server.closeAllConnections();
});
"""


def run(browser, info, width, expect_bug):
    base = info["base"]
    workspace_id = info["workspace"]
    frontend = info["frontend"]
    hosts = {urlsplit(base).netloc, urlsplit(frontend).netloc}
    signed_in = {"Authorization": "Bearer " + info["backend"]["token"]}
    unrelated = {"Authorization": "Bearer " + info["unrelatedToken"]}
    context = browser.new_context(viewport={"width": width, "height": 920}, is_mobile=width < 700,
                                  has_touch=width < 700, service_workers="block")
    try:
        context.route("**/*", lambda route: route.continue_() if urlsplit(route.request.url).netloc in hosts else route.abort())
        context.add_init_script(f"""if (window === window.top) {{
            localStorage.setItem('sm-backend', {json.dumps(json.dumps(info['backend']))});
            localStorage.setItem('sm-workspace-id', {json.dumps(str(workspace_id))});
        }}""")
        page = context.new_page()
        loc = page.locator
        page.set_default_timeout(8000)
        page.goto(frontend + "/#composer")
        expect(loc("#s-composer")).to_be_visible()
        loc("#p-workspace").select_option(str(workspace_id))
        # This is the user's studio entry point and existing Compose handoff.
        page.evaluate("location.hash = 'library'")
        studio = loc("#media-studio-root")
        expect(studio).to_be_visible()
        with page.expect_response(lambda response: urlsplit(response.url).path == "/api/media"
                                  and response.request.method == "POST") as upload:
            studio.get_by_label("Upload media files to Media Studio").set_input_files(
                dict(name=CLIP_NAME, mimeType="video/webm", buffer=CLIP))
        assert upload.value.status == 201, f"Team upload returned {upload.value.status}"
        asset = upload.value.json()["item"]
        assert (asset["workspace_id"], asset["media_kind"], asset["mime_type"]) == (workspace_id, "video", "video/webm")
        assert sha256(CLIP).hexdigest() == asset["sha256"]
        signed_preview = urljoin(base, asset["url"])
        owner_blob = base + f"/api/media/{asset['id']}/blob"
        assert page.request.get(owner_blob, headers=signed_in).body() == CLIP
        assert page.request.get(owner_blob, headers=unrelated).status in (403, 404)
        assert page.request.get(owner_blob).status in (401, 403, 404)

        studio.locator(f"article[data-media-id={asset['id']}]").get_by_role(
            "button", name="Use in Compose", exact=True).click()
        expect(loc("#s-composer")).to_be_visible()
        expect(loc("#p-workspace")).to_have_value(str(workspace_id))
        loc("#p-type").select_option("reel")
        caption = f"Studio original stays available for workspace {width}"
        loc("#p-text").fill(caption)
        loc("#p-status").select_option("draft")
        with page.expect_response(lambda response: urlsplit(response.url).path == "/api/posts"
                                  and response.request.method == "POST") as save:
            loc("#add-post-btn").click()
        assert save.value.status == 201, f"Team draft save returned {save.value.status}"
        post = save.value.json()
        assert post["workspace_id"] == workspace_id and post["status"] == "draft"
        assert page.request.post(base + "/fixture/advance").status == 204
        expired_preview = page.request.get(signed_preview)
        assert expired_preview.status == 403 and expired_preview.json()["code"] == "SIGNED_URL_EXPIRED"

        if expect_bug:
            old = urljoin(base, post["media"])
            assert set(parse_qs(urlsplit(old).query)) >= {"exp", "sig"}, "The known baseline did not store a signed link"
            expired_post_media = page.request.get(old)
            assert expired_post_media.status == 403 and expired_post_media.json()["code"] == "SIGNED_URL_EXPIRED"
            assert not post.get("team_video_asset_id")
            print(f"{width}px baseline defect reproduced: the saved draft points to an expired link; NOT PASS")
            return

        # The first hard failure on an unpatched build must identify persistence,
        # not a visual change or a missing hosted integration.
        assert post.get("team_video_asset_id") == asset["id"] and not post["media"], (
            "Saved Team draft did not keep an exact stable studio reference; the old signed preview is now expired"
        )
        page.goto(frontend + "/#queue")
        page.reload()
        draft = loc("#posts .item").filter(has_text=caption)
        expect(draft).to_be_visible()
        expect(draft).to_contain_text("Draft")
        expect(draft.get_by_role("button", name="Submit for review", exact=True)).to_have_count(0)
        draft.get_by_role("button", name="More", exact=True).click()
        expect(draft.get_by_role("menuitem", name="Share with client", exact=True)).to_have_count(0)
        page.keyboard.press("Escape")
        draft.get_by_role("button", name="Edit", exact=True).click()
        expect(loc("#p-text")).to_have_value(caption)
        expect(loc("#p-workspace")).to_have_value(str(workspace_id))
        reads = []
        def record_video_reads(request):
            if urlsplit(request.url).path == urlsplit(owner_blob).path:
                reads.append(request)
        page.on("request", record_video_reads)
        with page.expect_response(lambda response: response.url == owner_blob and response.request.method == "GET") as read:
            page.get_by_role("button", name="Preview team video", exact=True).click()
        assert read.value.ok and read.value.body() == CLIP
        assert read.value.header_value("Cache-Control") == "private, no-store"
        assert read.value.request.header_value("Authorization") == signed_in["Authorization"]
        if frontend != base:
            assert read.value.request.header_value("Origin") == frontend
            assert read.value.header_value("Access-Control-Allow-Origin") == frontend
        dialog = page.get_by_role("dialog", name="Team video preview")
        expect(dialog).to_be_visible()
        page.wait_for_function("() => document.querySelector('#team-video-preview video')?.videoWidth > 0")
        expect(dialog.locator("video")).to_have_attribute("src", re.compile(r"^blob:"))
        assert dialog.evaluate("(el) => el.getBoundingClientRect().width <= window.innerWidth")
        dialog.get_by_role("button", name="Close", exact=True).click()
        expect(loc("#composer-team-video-preview")).to_be_focused()
        assert len(reads) == 1 and reads[0].url == owner_blob, "Preview must fetch exactly one authorized unsigned blob"
        assert page.request.get(owner_blob, headers=signed_in).body() == CLIP

        blocked = page.request.put(base + f"/api/posts/{post['id']}", headers=signed_in, data={"status": "ready"})
        assert blocked.status in (400, 409), f"A private draft must not become Ready: HTTP {blocked.status}"
        updated = page.request.get(base + "/api/posts", headers=signed_in).json()["posts"]
        assert any(item["id"] == post["id"] and item["status"] == "draft" for item in updated)
        exported = page.request.get(base + "/api/auth/export", headers=signed_in)
        assert exported.ok
        export_row = next(row for row in exported.json()["posts"] if row["id"] == post["id"])
        assert "team_video_asset_id" not in export_row and not export_row["media"]
        loc("#remove-media").click()
        edited_caption = caption + " (detached)"
        loc("#p-text").fill(edited_caption)
        with page.expect_response(lambda response: urlsplit(response.url).path == f"/api/posts/{post['id']}"
                                  and response.request.method == "PUT") as detach:
            loc("#add-post-btn").click()
        assert detach.value.status == 200, detach.value.status
        assert detach.value.json()["team_video_asset_id"] is None
        assert detach.value.json()["text"] == edited_caption
        print(f"{width}px: exact Team WebM reopens after expiry using an authorized unsigned blob on {len(hosts)} origin(s); no Ready or outbound delivery")
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--expect-current-bug", action="store_true", help="Reproduce the pre-fix expiry explicitly")
    parser.add_argument("--single-origin", action="store_true", help="Use the legacy same-origin baseline")
    parser.add_argument("--width", type=int, action="append", help="Limit viewport widths")
    args = parser.parse_args()
    runner = subprocess.Popen(
        ["node", "-e", SERVER], cwd=ROOT, env={**os.environ, "OMNI_QUIET_LOG": "1", "NODE_USE_ENV_PROXY": "0",
        "OMNI_FIXTURE_TWO_ORIGINS": "0" if args.single_origin or args.expect_current_bug else "1"},
        stdout=subprocess.PIPE, text=True)
    try:
        info = next((json.loads(line[8:]) for line in runner.stdout if line.startswith("FIXTURE ")), None)
        assert info, "Loopback fixture could not start"
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,
                                         args=["--no-sandbox", "--disable-dev-shm-usage"])
            for width in args.width or (320, 390, 1440):
                run(browser, info, width, args.expect_current_bug)
            browser.close()
    finally:
        runner.terminate()
        runner.wait(timeout=8)


if __name__ == "__main__":
    main()
