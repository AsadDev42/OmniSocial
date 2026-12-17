"""Full Accounts → empty WhatsApp Inbox using real loopback OmniSocial and fictional intake."""
import argparse
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HANDLE = "15550000123"
NODE = r"""
const assert=require('node:assert/strict');
const {openDb}=require('./backend/src/db'), {createApp}=require('./backend/src/app'), {signToken}=require('./backend/src/auth');
const key=require('node:crypto').randomBytes(32).toString('hex'), db=openDb(':memory:');
db.exec(`
  INSERT INTO users(id,email,password_hash,name) VALUES
    (1,'owner@example.invalid','fictional','Fixture Owner'),(2,'admin@example.invalid','fictional','Fixture Admin'),
    (3,'editor@example.invalid','fictional','Fixture Editor'),(4,'viewer@example.invalid','fictional','Fixture Viewer');
  INSERT INTO workspaces(id,owner_id,name) VALUES (1,1,'Bound fictional studio'),(2,1,'Unbound fictional studio');
  INSERT INTO workspace_members(workspace_id,user_id,email,role,status)
    SELECT 1,id,email,CASE id WHEN 1 THEN 'owner' WHEN 2 THEN 'admin' WHEN 3 THEN 'editor' ELSE 'viewer' END,'active' FROM users;
  INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES (2,1,'owner@example.invalid','owner','active');
  INSERT INTO social_connections(workspace_id,platform,handle,status,provider)
    VALUES (1,'WhatsApp Business','15550000123','connected','upload-post');
`);
let inbound=false;
const app=createApp(db,{jwtSecret:key,env:{},fetchImpl:async()=>{throw Error('No external access in this fixture');},
  whatsappInboxEnv:{OMNI_WHATSAPP_WORKSPACE_ID:'1',OMNI_WHATSAPP_INSTALLATION_ID:'fictional-inbox',
    OMNI_WHATSAPP_SERVICE_URL:'https://direct-fixture.example.invalid',OMNI_WHATSAPP_SERVICE_KEY:key},
  whatsappInboxFetch:async(url,req)=>{
    assert.equal(new URL(url).origin,'https://direct-fixture.example.invalid');
    assert.equal(req.method,'GET');assert.equal(req.body,undefined);
    const pathname=new URL(url).pathname;
    if(pathname==='/internal/omni-inbox/conversations')return Response.json({conversations:inbound
      ?[{id:'first-fixture',displayName:'First fictional message',unreadCount:1,lastMessageAt:new Date().toISOString()}]:[]});
    return Response.json({}, {status:404});
  }});
const server=app.listen(0,'127.0.0.1',()=>console.log('READY '+JSON.stringify({port:server.address().port,
  sessions:Object.fromEntries(['owner','admin','editor','viewer'].map((role,i)=>[role,signToken({sub:i+1,tv:0},key)]))})));
require('node:readline').createInterface({input:process.stdin}).on('line',text=>{
  if(text==='seed'){inbound=true;console.log('SEEDED');}
});
"""


def line(server, prefix):
    for row in server.stdout:
        if row.startswith(prefix):
            return row[len(prefix):].strip()
    raise AssertionError("Local fixture stopped before " + prefix)


def run(browser, server, base, tokens, width, role, observe, seed_inbound=False):
    touch = width < 760
    ctx = browser.new_context(viewport={"width": width, "height": 900}, has_touch=touch,
                              is_mobile=touch, reduced_motion="reduce", service_workers="block")
    inbox_reads, blocked = [], []

    def serve(r):
        u = urlsplit(r.request.url)
        if r.request.method != "GET" or u.netloc != urlsplit(base).netloc:
            blocked.append((r.request.method, u.path))
            return r.abort()
        if u.path.startswith("/api/"):
            if u.path.endswith("/whatsapp/inbox"):
                inbox_reads.append(u.path)
            return r.continue_()
        asset = ROOT / (u.path.strip("/") or "index.html")
        return r.fulfill(path=asset) if asset.is_file() else r.abort()

    ctx.route("**/*", serve)
    seed = {"sm-backend": {"url": base, "email": role + "@example.invalid", "token": tokens[role]},
            "sm-workspace-id": 1}
    ctx.add_init_script("for(const [k,v] of Object.entries(" + json.dumps(seed) + "))"
                        "if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));")
    p = ctx.new_page()
    p.set_default_timeout(12000)
    l = p.locator
    if role in ("owner", "admin"):
        p.goto(base + "/#accounts")
        p.get_by_role("button", name="Connection details for WhatsApp Business " + HANDLE, exact=True).click()
        expect(l("#connections-title")).to_have_text("Connection details")
        p.get_by_role("button", name="Open WhatsApp", exact=True).click()
    else:
        p.goto(base + "/#whatsapp")
    empty = l("#wa-inbox-empty")
    setup = p.get_by_role("button", name="Review workspace setup", exact=True)
    refresh = p.get_by_role("button", name="Refresh", exact=True)
    if role == "viewer":
        expect(l("#wa-inbox-status")).to_contain_text("don’t have access")
        expect(empty).to_be_hidden()
        expect(setup).to_be_hidden()
    else:
        expect(empty).to_be_visible()
        expect(empty).to_contain_text("No WhatsApp conversations yet")
        expect(refresh).to_be_visible()
        assert inbox_reads == ["/api/workspaces/1/whatsapp/inbox"], inbox_reads
        if observe:
            expect(empty.get_by_role("button",name="Refresh inbox")).to_be_visible()
            expect(setup).to_be_hidden()
            print(width, role, "BEFORE: exact account reaches only a duplicate Refresh, no visible setup action", flush=True)
            ctx.close()
            return
        expect(empty.get_by_role("button", name="Refresh inbox")).to_have_count(0)
        if role in ("owner", "admin"):
            expect(empty).to_contain_text("doesn’t verify your WhatsApp number")
            expect(setup).to_be_visible()
            if touch:
                assert setup.bounding_box()["height"] >= 44
            reads = len(inbox_reads)
            setup.click() if touch else setup.press("Enter")
            expect(l("#wa-setup-guide > summary")).to_be_focused()
            expect(l("#wa-status")).to_contain_text("Status not checked")
            assert len(inbox_reads) == reads
            if role == "owner" and width == 390:
                l("#wa-inbox-workspace").select_option("2")
                expect(empty).to_be_hidden()
                expect(l("#wa-inbox-status")).to_contain_text("isn’t connected to this workspace")
                expect(setup).to_be_visible()
                l("#wa-inbox-workspace").select_option("1")
                expect(empty).to_be_visible()
                expect(setup).to_be_visible()
        else:
            expect(empty).to_contain_text("Ask a workspace owner")
            expect(setup).to_be_hidden()
            p.evaluate("localStorage.setItem('sm-wa-local-threads','[]')")
            l("#wa-inbox-local-btn").click()
            expect(empty).to_contain_text("No local test conversations")
            expect(empty.get_by_role("button", name="+ Add test conversation")).to_be_visible()
            expect(setup).to_be_hidden()

        if seed_inbound:
            server.stdin.write("seed\n")
            server.stdin.flush()
            line(server, "SEEDED")
            with p.expect_response(lambda r: r.url.endswith("/api/workspaces/1/whatsapp/inbox")):
                refresh.click()
            expect(empty).to_be_hidden()
            first = p.get_by_role("button", name="First fictional message", exact=False)
            expect(first).to_be_visible()
            l("#wa-inbox-search").fill("nothing matches this")
            expect(l("#wa-inbox-list")).to_contain_text("No conversations match your filter or search")
            expect(p.get_by_role("button",name="Clear filters",exact=True)).to_be_visible()
            expect(empty).to_be_hidden()
            expect(setup).to_be_hidden()
            p.get_by_role("button",name="Clear filters",exact=True).click()
            expect(first).to_be_visible()

    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not blocked, blocked
    print(width, role, "PASS: exact empty state, role-specific setup and passive guide; no provider traffic", flush=True)
    ctx.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--observe", action="store_true")
    args = cli.parse_args()
    with subprocess.Popen(["node", "-e", NODE], cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          text=True, env={"PATH": os.environ["PATH"], "OMNI_QUIET_LOG": "1"}) as server:
        try:
            ready = json.loads(line(server, "READY "))
            base = f"http://127.0.0.1:{ready['port']}"
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],
                                              args=["--no-sandbox", "--disable-dev-shm-usage"])
                suite = [(320, "owner"), (390, "owner"), (1440, "owner")] if args.observe else [
                    (320, "owner"), (390, "owner"), (390, "admin"), (390, "editor"), (1440, "viewer"), (1440, "owner")]
                for width, role in suite:
                    run(browser, server, base, ready["sessions"], width, role, args.observe,
                        seed_inbound=not args.observe and width==1440 and role=="owner")
                browser.close()
        finally:
            server.terminate()
