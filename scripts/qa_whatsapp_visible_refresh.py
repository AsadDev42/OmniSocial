"""Visible inbox refresh: exercise the actual module with read-only fixture requests."""
from pathlib import Path
import os

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = r"""() => {
    window.workspaceId = 2;
    window.backend = {token:"scope-fixture", url:""};
    window.workspaces = [{id:2,name:"One",role:"owner"},{id:3,name:"Two",role:"owner"}];
    let visible = "visible";
    Object.defineProperty(document,"visibilityState",{get:()=>visible});
    window.view = state => { visible=state; document.dispatchEvent(new Event("visibilitychange")); };
    window.calls = [];
    window.timers = new Map();
    const later = window.setTimeout, cancel = window.clearTimeout;
    let timerId = -1;
    window.setTimeout=(fn,delay,...args)=>{
        if (delay>=20000 && delay<=120000) { timers.set(--timerId, {fn,delay}); return timerId; }
        return later(fn,delay,...args);
    };
    window.clearTimeout=id => id<0 ? timers.delete(id) : cancel(id);
    window.tick=async()=>{
        const [id, timer] = [...timers][0] || [];
        if (!timer) throw new Error("No refresh is scheduled");
        timers.delete(id);
        timer.fn();
        await Promise.resolve();
    };
    window.row = {id:"thread",displayName:"Test conversation",unreadCount:1};
    window.otherRow = {id:"other",displayName:"Other conversation",unreadCount:2};
    window.inbound = [{id:"m1",conversationId:"thread",direction:"inbound",status:"received",
        timestamp:"2026-12-17T09:01:00Z",body:"First inbound message"}];
    window.noteResult = [{id:1,text:"Team note (fixture)",author:"Owner",
        createdAt:"2026-12-17T09:02:00Z",canRemove:true}];
    window.beFetch = async (path, opts) => {
        const method = opts?.method || "GET";
        calls.push({path,method,quiet:!!opts?.quietRead});
        if (method !== "GET") throw new Error("Unexpected write");
        if (window.pause && path.endsWith("team-notes")) {
            window.pause=false;
            await new Promise(resolve=>window.resumeThread=resolve);
        }
        if (window.fault === 401) backend.token = "";
        if (window.fault) throw Object.assign(new Error("Fixture failure"), {status:fault});
        if (path.includes("/3/")) return {conversations:[],assignees:[]};
        if (path.endsWith("team-notes")) {
            if (window.missingThread && path.includes("/thread?")) throw Object.assign(new Error("Missing"),{status:404});
            return {messages:inbound.map(m => path.includes("/other?") ? {...m,conversationId:"other"} : m),teamNotes:noteResult};
        }
        return {conversations:window.addOther ? [row,otherRow] : [row],assignees:[]};
    };
}"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox","--disable-dev-shm-usage"])
    page = browser.new_page(viewport={"width":390,"height":930}, service_workers="block")
    page.route("**/*", lambda route: route.abort())
    html = (ROOT / "index.html").read_text().split('<section id="s-whatsapp" class="section">', 1)[1].split("</section>", 1)[0]
    page.set_content('<span id="nav-whatsapp"></span><main id="s-whatsapp" class="active">' + html + '</main>')
    page.evaluate(FIXTURE)
    page.add_script_tag(path=ROOT / "whatsapp-inbox.js")
    status = page.locator("#wa-inbox-status")
    thread = page.locator("#wa-inbox-thread")
    reply = page.locator("#wa-reply-text")
    note = page.locator("#wa-whisper-input")
    picker = page.locator("#wa-inbox-workspace")
    refresh = page.locator("#wa-inbox-refresh")
    delays = lambda: page.evaluate("[...timers.values()].map(t=>t.delay)")
    count = lambda: page.evaluate("calls.length")
    expect(status).to_contain_text("1 conversation")
    assert delays() == [20000]
    page.get_by_role("button",name="Test conversation",exact=False).click()
    expect(thread).to_contain_text("First inbound message")
    expect(thread).to_contain_text("Team note (fixture)")
    note.fill("Unsaved internal note")
    reply.fill("Unsaved customer reply")
    reply.focus()
    page.evaluate("inbound=[...inbound, {...inbound[0], id:'m2', body:'Second inbound message'}]")
    page.evaluate("tick()")
    expect(thread).to_contain_text("Second inbound message")
    expect(reply).to_be_focused()
    expect(reply).to_have_value("Unsaved customer reply")
    expect(note).to_have_value("Unsaved internal note")
    expect(thread).to_contain_text("Team note (fixture)")
    assert page.evaluate("calls.slice(-2).every(c=>c.quiet)")
    # One in-flight request; repeat refresh no-ops until it completes.
    page.evaluate("pause=true; tick()")
    page.wait_for_function("typeof resumeThread==='function'")
    before = count()
    refresh.click()
    assert count() == before and delays() == []
    # Hidden response is discarded; nothing reschedules until visible again.
    page.evaluate("view('hidden'); inbound=[...inbound,{...inbound[0],id:'m3',body:'Must not paint while hidden'}]; resumeThread(); resumeThread=null")
    expect(thread).not_to_contain_text("Must not paint while hidden")
    assert delays() == []
    page.evaluate("view('visible')")
    assert delays() == [20000]
    page.evaluate("fault=502; tick()")
    page.wait_for_function("[...timers.values()][0]?.delay===40000")
    expect(thread).to_contain_text("Second inbound message")
    expect(reply).to_have_value("Unsaved customer reply")
    page.evaluate("fault=0; pause=true; tick()")
    page.wait_for_function("typeof resumeThread==='function'")
    picker.select_option("3")
    expect(status).to_contain_text("No WhatsApp conversations yet")
    page.evaluate("resumeThread(); resumeThread=null")
    expect(thread).to_be_empty()
    assert delays() == [20000]
    # Bound empty workspace schedules a list-only GET. Access denial stops it.
    page.evaluate("fault=403; tick()")
    expect(status).to_contain_text("don’t have access")
    assert delays() == []
    picker.select_option("2")
    page.evaluate("fault=0")
    refresh.click()
    page.get_by_role("button",name="Test conversation",exact=False).click()
    expect(thread).to_contain_text("First inbound message")
    reply.fill("Copy this unavailable thread reply")
    note.fill("Copy this unavailable thread note")
    page.evaluate("addOther=true; tick()")
    expect(page.get_by_role("button",name="Other conversation",exact=False)).to_be_visible()
    expect(page.locator("#nav-whatsapp")).to_have_text("2 unread")
    page.evaluate("missingThread=true; tick()")
    expect(page.locator("#wa-inbox-thread-state")).to_contain_text("no longer available")
    expect(page.locator('[data-conversation="thread"]')).to_have_count(0)
    expect(page.locator("#nav-whatsapp")).to_have_text("1 unread")
    expect(page.locator('[data-conversation="other"]')).to_be_visible()
    expect(reply).to_have_value("Copy this unavailable thread reply")
    expect(note).to_have_value("Copy this unavailable thread note")
    expect(page.locator("#wa-reply-send-btn")).to_be_disabled()
    assert delays() == []
    page.evaluate("missingThread=false; addOther=false")
    refresh.click()
    page.get_by_role("button",name="Test conversation",exact=False).click()
    expect(thread).to_contain_text("First inbound message")
    page.evaluate("fault=401; tick()")
    expect(status).to_contain_text("Sign in")
    expect(thread).to_be_empty()
    assert delays() == []
    page.locator("#wa-inbox-local-btn").click()
    expect(status).to_contain_text("Nothing is sent")
    assert delays() == []
    assert page.evaluate("calls.every(c=>c.method==='GET')")
    browser.close()
print("PASS: fresh inbound, unsaved edits, focus, request dedupe, visibility, 502 backoff, stale workspace, 401/403 and local fallback (synthetic GET only)")
