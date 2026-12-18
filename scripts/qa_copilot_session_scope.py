"""Legacy Compose assistant must not retain chat on cross-tab sign-out."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8978/"
THREAD = {"id":"fixture-thread","title":"Previous session thread","workspace_id":2,"channel_scope":["Instagram"]}
PRIOR = "A private draft idea from the previous session."
LATE = "A delayed response from the previous session."
WS = {"id":2,"name":"Fixture workspace","role":"owner"}


def exercise(browser,width):
    ctx=browser.new_context(viewport={"width":width,"height":900},has_touch=width<700,service_workers="block")
    ctx.add_init_script("if(top===window&&!localStorage.getItem('fixture-started')){"
        "localStorage.setItem('fixture-started','yes');localStorage.setItem('sm-backend',"+
        json.dumps(json.dumps({"url":BASE.rstrip("/"),"email":"local-fixture@example.invalid","token":"fixture-session"}))+
        ");localStorage.setItem('sm-workspace-id','2')}")
    pending, errors, external=[],[],[]
    def serve(route):
        req=route.request
        url=urlsplit(req.url)
        if url.netloc!="localhost:8978":
            external.append(url.netloc)
            return route.abort()
        if url.path.startswith("/api/"):
            if url.path=="/api/copilot/threads":
                return route.fulfill(json={"threads":[THREAD]})
            if url.path=="/api/copilot/threads/fixture-thread/messages":
                if req.method=="POST":
                    pending.append(route)
                    return
                return route.fulfill(json={"thread":THREAD,"messages":[{"id":"previous","role":"assistant","content":PRIOR}]})
            if url.path=="/api/workspaces":
                return route.fulfill(json={"workspaces":[WS],"assignment_members":[]})
            if url.path=="/api/workspaces/2/members":
                return route.fulfill(json={"workspace":WS,"members":[],"role":"owner","owner_count":1})
            if url.path=="/api/connections":
                return route.fulfill(json={"workspace_id":2,"role":"owner","connections":[
                    {"id":1,"workspace_id":2,"status":"connected","platform":"Instagram","provider":"bulkpublish","handle":"@fixture"}]})
            return route.fulfill(json={"ok":True,"posts":[],"connections":[],"approvals":[],"audit":[]})
        if url.path=="/blank":
            return route.fulfill(content_type="text/html",body="<title>Fixture second tab</title>")
        file=ROOT/(url.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
    ctx.route("**/*",serve)
    page=ctx.new_page()
    page.on("pageerror",lambda err:errors.append(str(err)) if "context is sandboxed and lacks the 'allow-same-origin' flag" not in str(err) else None)
    page.set_default_timeout(5500)
    page.goto(BASE+"#settings")
    expect(page.locator("#be-status")).to_contain_text("Saved server session")
    page.goto(BASE+"#composer")
    section=page.locator("#s-composer")
    expect(section).to_be_visible()
    caption_tools=section.locator("details.composer-tools:not([id])")
    caption_tools.locator("summary").click()
    section.locator("#composer-copilot-btn").click()
    drawer=page.locator("#copilot-drawer")
    expect(drawer).to_contain_text(PRIOR)
    prompt=drawer.locator("#copilot-prompt-input")
    prompt.fill("Only the prior user asked for this draft")
    with page.expect_request(lambda req:req.method=="POST" and "fixture-thread/messages" in req.url):
        drawer.locator("#copilot-composer-form button[type=submit]").click()
    second=ctx.new_page()
    second.goto(BASE+"blank")
    second.evaluate("localStorage.removeItem('sm-backend')")
    expect(drawer).not_to_contain_text(PRIOR)
    expect(drawer).to_contain_text("Sign in to your workspace server")
    expect(prompt).to_have_value("")
    assert len(pending)==1
    pending.pop().fulfill(json={"user_message":{"id":"late-user","role":"user","content":"Old prompt"},
                                "assistant_message":{"id":"late-assistant","role":"assistant","content":LATE}})
    expect(drawer).not_to_contain_text(LATE)
    page.bring_to_front()
    page.keyboard.press("Escape")
    if page.locator("#entry-manual").is_visible():
        page.locator("#entry-manual").click()
    if not caption_tools.evaluate("e=>e.open"):
        caption_tools.locator("summary").click()
    caption_tools.locator("#composer-copilot-btn").click()
    expect(drawer).to_be_visible()
    expect(drawer).not_to_contain_text(PRIOR)
    expect(drawer).not_to_contain_text(LATE)
    assert not errors and not external,(errors,external)
    ctx.close()
    print(width,"old conversation and pending response unavailable after auth changes in another tab",flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                              args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (390,1440):
        exercise(browser,width)
    browser.close()
