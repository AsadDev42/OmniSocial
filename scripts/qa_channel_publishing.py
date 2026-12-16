"""Local browser → real API and SQLite → scheduler; provider transport is a synthetic receipt only."""
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = r"""
const {createApp} = require('./backend/src/app');
const {openDb} = require('./backend/src/db');
const {runOnce,karachiNowString} = require('./backend/src/scheduler');
const {signToken} = require('./backend/src/auth');
const db = openDb(':memory:');
const key = require('node:crypto').randomBytes(32).toString('hex');
db.exec(`INSERT INTO users(email,password_hash) VALUES ('pause@example.invalid','no-login');
  INSERT INTO workspaces(owner_id,name) VALUES (1,'Local fixture');
  INSERT INTO workspace_members(workspace_id,user_id,email,role,status)
    VALUES(1,1,'pause@example.invalid','owner','active')`);
const channels=[];
for(const [index,handle] of ['@queue_fixture_one','@queue_fixture_two'].entries()){
  channels.push({channelId:index+1,platform:'instagram',handle});
  db.prepare("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES (1,'Instagram',?,'connected')").run(handle);
  db.prepare("INSERT INTO posts(workspace_id,user_id,platform,account,text,date,time,status) VALUES (1,1,'Instagram',?,?,?,?,'ready')")
    .run(handle,'Loopback post '+(index+1),...karachiNowString().split(' '));
}
const receipts=[];
let id;
global.fetch=async(url,options)=>{
  if(url!=='http://127.0.0.1/local-fixture')throw new Error('External request blocked');
  const {params}=JSON.parse(options.body);
  if(params.name==='create_post')id=params.arguments.channels[0].channelId;
  if(params.name==='publish_post')receipts.push(id);
  const data=params.name==='list_channels'?channels:{id,status:params.name==='publish_post'?'published':'draft'};
  return new Response(JSON.stringify({result:{content:[{type:'text',text:JSON.stringify(data)}]}}));
};
const app=createApp(db,{jwtSecret:key});
const server=app.listen(0,'127.0.0.1',()=>console.log(JSON.stringify({
  url:'http://127.0.0.1:'+server.address().port,token:signToken({sub:1},key),email:'pause@example.invalid'})));
require('node:readline').createInterface({input:process.stdin}).on('line',async line=>{
  await runOnce(db,{BULKPUBLISH_API_KEY:'local-only',BULKPUBLISH_API_URL:'http://127.0.0.1/local-fixture',
    BULKPUBLISH_OWNER_USER_ID:'1'},new Date(line));
  console.log(JSON.stringify(receipts));
});
"""


def exercise(browser, width):
    proc = subprocess.Popen(["node", "-e", SERVER], cwd=ROOT, text=True, stdin=subprocess.PIPE,
                            stdout=subprocess.PIPE, env={**os.environ, "OMNI_QUIET_LOG": "1"})
    ctx = browser.new_context(viewport={"width": width, "height": 880}, is_mobile=width < 760,
                              has_touch=width < 760, service_workers="block", reduced_motion="reduce")
    try:
        session = json.loads(proc.stdout.readline())
        base = session["url"]
        writes, external = [], []

        def serve(route):
            url = urlsplit(route.request.url)
            if url.netloc != urlsplit(base).netloc:
                external.append(url.path)
                return route.abort()
            if url.path.startswith("/api/"):
                if route.request.method != "GET":
                    writes.append((route.request.method, url.path))
                return route.continue_()
            path = ROOT / (url.path.strip("/") or "index.html")
            return route.fulfill(path=path) if path.is_file() else route.abort()

        def tick(at):
            proc.stdin.write(at.isoformat() + "\n")
            proc.stdin.flush()
            return json.loads(proc.stdout.readline())

        ctx.route("**/*", serve)
        ctx.add_init_script("if(window===top) localStorage.setItem('sm-backend',JSON.stringify(" +
                            json.dumps(session) + "))")
        page = ctx.new_page()
        page.set_default_timeout(15000)
        loc = page.locator

        def action(button):
            if width < 760:
                button.tap()
            else:
                button.press("Enter")

        def details():
            page.goto(base + "/#accounts")
            action(page.get_by_role("button", name="Connection details for Instagram @queue_fixture_one", exact=True))
            expect(loc("#connect-list .item")).to_have_count(1)

        def toggle(verb):
            action(page.get_by_role("button", name=verb + " publishing for Instagram @queue_fixture_one", exact=True))
            expect(loc("#ask-msg")).to_contain_text("@queue_fixture_one")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")

        def queue():
            page.goto(base + "/#queue")
            return loc("#posts .item").filter(has_text="Loopback post 1")

        details()
        toggle("Pause")
        action(loc("#ask-cancel"))
        assert not writes, writes
        toggle("Pause")
        action(loc("#ask-ok"))
        expect(loc("#connect-list")).to_contain_text("OmniSocial publishing is paused")
        page.reload()
        expect(loc("#connect-list")).to_contain_text("OmniSocial publishing is paused")
        expect(queue()).to_contain_text("Publishing paused")
        assert tick(datetime.now(timezone.utc)) == [2]
        details()
        toggle("Resume")
        expect(loc("#ask-msg")).to_contain_text("Only future slots")
        action(loc("#ask-ok"))
        expect(loc("#connect-list")).not_to_contain_text("OmniSocial publishing is paused")
        post = queue()
        expect(post).to_contain_text("Choose a future time in Edit")
        assert tick(datetime.now(timezone.utc)) == [2]
        action(post.get_by_role("button", name="Edit", exact=True))
        future = datetime.now(timezone.utc) + timedelta(days=1)
        loc("#p-date").fill(future.date().isoformat())
        loc("#p-time").fill("14:00")
        loc("#p-status").select_option("ready")
        action(loc("#add-post-btn"))
        expect(loc("#toast")).to_contain_text("Team post saved")
        post = queue()
        expect(post).to_contain_text(future.date().isoformat())
        expect(post).not_to_contain_text("Choose a future time in Edit")
        assert tick(datetime.now(timezone.utc)) == [2]
        assert tick(future + timedelta(days=1)) == [2, 1]
        assert tick(future + timedelta(days=1)) == [2, 1]
        assert writes == [("POST", "/api/connections/1/publishing")]*2 + [("PUT", "/api/posts/1")], writes
        assert not external, external
        print(width, "PASS cancel, pause persisted, only channel 2 ran, resume held old slot, Edit sent channel 1 once to the synthetic transport", flush=True)
    finally:
        ctx.close()
        proc.terminate()
        proc.wait(timeout=10)


with sync_playwright() as pw:
    expect.set_options(timeout=15000)
    browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for w in (320,390,1440):
        exercise(browser,w)
    browser.close()
