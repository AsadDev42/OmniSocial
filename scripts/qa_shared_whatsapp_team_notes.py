"""WhatsApp Internal notes in two browsers against real loopback API + SQLite."""
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
A = "Team handoff: confirm the timing before replying."
B = "The next internal handoff."
LEGACY = "Legacy browser-only fixture, never migrated"
REPLY = "Keep the customer reply draft separate"
expect.set_options(timeout=15000)
NODE = r"""
const {openDb}=require('./backend/src/db');
const {createApp}=require('./backend/src/app');
const {signToken}=require('./backend/src/auth');
const assert=require('node:assert/strict');
const key=require('node:crypto').randomBytes(32).toString('hex');
const db=openDb(':memory:');
db.exec(`
  INSERT INTO users(id,email,password_hash,name) VALUES (1,'qa-owner@example.invalid','fixture','Owner Fixture'),
    (2,'qa-editor@example.invalid','fixture','Editor Fixture'), (3,'qa-viewer@example.invalid','fixture','Viewer Fixture');
  INSERT INTO workspaces(id,owner_id,name) VALUES (1,1,'Synthetic Studio');
  INSERT INTO workspace_members(workspace_id,user_id,email,role,status)
    SELECT 1,id,email,CASE id WHEN 1 THEN 'owner' WHEN 2 THEN 'editor' ELSE 'viewer' END,'active' FROM users;
`);
const conversations=[{id:'thread-a',displayName:'Synthetic conversation A'}, {id:'thread-b',displayName:'Synthetic conversation B'}];
const app=createApp(db,{
  jwtSecret:key,
  whatsappInboxEnv:{
    OMNI_WHATSAPP_WORKSPACE_ID:'1', OMNI_WHATSAPP_INSTALLATION_ID:'fixture-demo',
    OMNI_WHATSAPP_SERVICE_URL:'https://no-provider.fixture.invalid', OMNI_WHATSAPP_SERVICE_KEY:key
  },
  whatsappInboxFetch:async (url, request)=>{
    assert.equal(request.method,'GET','Nothing should send or change provider state');
    assert.equal(request.body,undefined,'Note text must not leave OmniSocial API');
    const path=new URL(url).pathname;
    if(path==='/internal/omni-inbox/conversations')return Response.json({conversations});
    const id=path.split('/').at(-2);
    if(conversations.some(c=>c.id===id)&&path.endsWith('/messages'))
      return Response.json({messages:[{id:'welcome-'+id,conversationId:id,direction:'inbound',
        kind:'text',body:'Synthetic inbound message',timestamp:'2026-12-16T08:00:00Z'}]});
    return Response.json({}, {status:404});
  }
});
const server=app.listen(0,'127.0.0.1',()=>console.log(JSON.stringify({port:server.address().port,
  sessions:Object.fromEntries(['owner','editor','viewer'].map((name,i)=>[name,signToken({sub:i+1,tv:0},key)]))})));
"""


def context(browser, width, base, role, token, lose_reply=False):
    ctx = browser.new_context(viewport={"width": width, "height": 960}, is_mobile=width < 500, has_touch=width < 500,
                              reduced_motion="reduce", service_workers="block")
    ctx.set_default_timeout(25000)
    writes = []

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != urlsplit(base).netloc:
            return route.abort()
        if url.path.startswith("/api/"):
            if route.request.method != "GET":
                writes.append((route.request.method, url.path, route.request.post_data))
                assert "/notes" in url.path, writes
                if lose_reply and len(writes) == 1:
                    # A save happened, but the client never saw its response.
                    submitted = route.fetch()
                    assert submitted.status == 201
                    return route.fulfill(status=502, json={"error": "Simulated lost response"})
            return route.continue_()
        path = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    seed = {
        "sm-backend": dict(url=base, email=f"qa-{role}@example.invalid", token=token),
        "sm-workspace-id": 1,
        "sm-wa-thread-meta": {"thread-a": {"whisperNotes": [
            {"id": "old", "text": LEGACY, "createdAt": "2026-12-16T07:00:00Z"}]}}
    }
    ctx.add_init_script("for(const [k,v] of Object.entries("+json.dumps(seed)+")) "
                        "if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));")
    page = ctx.new_page()
    page.goto(base+"/index.html#whatsapp", wait_until="domcontentloaded")
    return ctx, page, writes


def open_thread(page, id_):
    page.locator(f'#wa-inbox-list [data-conversation="thread-{id_}"]').click()
    expect(page.locator("#wa-inbox-thread-title")).to_have_text("Synthetic conversation "+id_.upper())
    expect(page.locator("#wa-inbox-thread")).to_contain_text("Synthetic inbound message")
    expect(page.locator("#wa-whisper-input")).not_to_be_disabled()


def check(browser, width, base, sessions):
    ctx, editor, edits = context(browser, width, base, "editor", sessions["editor"], lose_reply=True)
    open_thread(editor, "a")
    L = editor.locator
    expect(L("#wa-whisper-scope")).to_contain_text("Never sent to the customer")
    expect(editor.get_by_text(LEGACY, exact=True)).to_have_count(0)
    old = editor.evaluate("localStorage.getItem('sm-wa-thread-meta')")
    L("#wa-reply-text").fill(REPLY)
    L("#wa-whisper-input").fill(A)
    L("#wa-whisper-input").press("Control+Enter")
    expect(L("#wa-whisper-status")).to_contain_text("Note not confirmed")
    expect(L("#wa-whisper-input")).to_have_value(A)
    expect(L("#wa-reply-text")).to_have_value(REPLY)
    expect(editor.get_by_text(A, exact=True)).to_have_count(0)
    L("#wa-whisper-add-btn").click()
    expect(L("#wa-whisper-status")).to_contain_text("Note saved for this team")
    expect(L("#wa-inbox-thread").get_by_text(A, exact=True)).to_have_count(1)
    expect(L("#wa-reply-text")).to_have_value(REPLY)
    expect(L("#wa-whisper-input")).to_have_value("")
    assert len(edits) == 2 and edits[0] == edits[1], edits
    assert editor.evaluate("localStorage.getItem('sm-wa-thread-meta')") == old
    open_thread(editor, "b")
    expect(editor.get_by_text(A, exact=True)).to_have_count(0)

    manager_ctx, manager, manager_writes = context(browser, width, base, "owner", sessions["owner"])
    open_thread(manager, "b")
    expect(manager.get_by_text(A, exact=True)).to_have_count(0)
    open_thread(manager, "a")
    expect(manager.locator("#wa-inbox-thread")).to_contain_text("Editor Fixture")
    expect(manager.locator("#wa-inbox-thread").get_by_text(A, exact=True)).to_have_count(1)
    remove = manager.get_by_role("button", name="Remove internal note", exact=True)
    remove.click()
    expect(manager.locator("#ask-cancel")).to_be_focused()
    manager.locator("#ask-cancel").click()
    expect(manager.locator("#wa-inbox-thread").get_by_text(A, exact=True)).to_have_count(1)
    assert not manager_writes
    remove.click()
    manager.locator("#ask-ok").click()
    expect(manager.locator("#wa-whisper-status")).to_contain_text("Internal note removed")
    expect(manager.locator("#wa-inbox-thread").get_by_text(A, exact=True)).to_have_count(0)
    manager.locator("#wa-whisper-input").fill(B)
    manager.locator("#wa-whisper-add-btn").click()
    expect(manager.locator("#wa-inbox-thread").get_by_text(B, exact=True)).to_have_count(1)
    assert [method for method, _, _ in manager_writes] == ["DELETE", "POST"], manager_writes

    editor.reload(wait_until="domcontentloaded")
    open_thread(editor, "a")
    expect(L("#wa-inbox-thread").get_by_text(A, exact=True)).to_have_count(0)
    expect(L("#wa-inbox-thread").get_by_text(B, exact=True)).to_have_count(1)
    expect(editor.get_by_role("button", name="Remove internal note", exact=True)).to_have_count(0)
    viewer_ctx, viewer, viewer_writes = context(browser, width, base, "viewer", sessions["viewer"])
    expect(viewer.locator("#wa-inbox-grid")).to_be_hidden()
    expect(viewer.get_by_text(B, exact=True)).to_have_count(0)
    assert not viewer_writes

    # Leave no live notes across fixture passes.
    manager.get_by_role("button", name="Remove internal note", exact=True).click()
    manager.locator("#ask-ok").click()
    expect(manager.locator("#wa-inbox-thread").get_by_text(B, exact=True)).to_have_count(0)
    assert editor.evaluate("document.documentElement.scrollWidth <= innerWidth")
    for c in [ctx, manager_ctx, viewer_ctx]:
        c.close()
    print(width, "PASS shared note handoff, lost response retry, opt-in removal, reload, workspace notes only; no reply", flush=True)


if __name__ == "__main__":
    server = subprocess.Popen(["node", "-e", NODE], stdout=subprocess.PIPE, text=True, cwd=ROOT,
                              env={"PATH": os.environ["PATH"], "OMNI_QUIET_LOG": "1"})
    try:
        fixture = json.loads(server.stdout.readline())
        base = "http://127.0.0.1:" + str(fixture["port"])
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],
                                         args=["--no-sandbox", "--disable-dev-shm-usage"])
            for width in (390, 1440):
                check(browser, width, base, fixture["sessions"])
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)
