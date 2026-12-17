"""Exercise older WhatsApp thread messages through a local browser and synthetic responses."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(os.getenv("OMNI_FIXTURE_ROOT") or Path(__file__).resolve().parents[1])
fixture = r"""() => {
window.workspaceId = 7;
window.backend = {token:"fixture-session", url:""};
window.workspaces = [{id:7,name:"Workspace test",role:"owner"}];
window.calls = [];
const row = {id:"older-test",displayName:"Fixture contact",lastMessageAt:"2026-12-17T10:00:00.000Z",state:"open",unreadCount:1};
const latest = {id:"new-1",conversationId:row.id,direction:"inbound",kind:"text",body:"Most recent fixture message",timestamp:"2026-12-17T10:00:00.000Z"};
const old = {id:"old-1",conversationId:row.id,direction:"inbound",kind:"text",body:"Older fixture message",timestamp:"2026-12-16T10:00:00.000Z"};
window.beFetch = async (path, options) => {
    const u = new URL(path, "http://fixture.invalid/");
    calls.push({path,method:options?.method || "GET"});
    if (u.pathname === "/api/workspaces/7/whatsapp/inbox") {
        const cursor = "v1.evVg." + "b".repeat(43);
        if (u.searchParams.get("before") === cursor) return {conversations:[row,{...row,id:"older-conversation",displayName:"Earlier fixture contact"}],assignees:[],nextCursor:null};
        return {conversations:[row],assignees:[],nextCursor:cursor};
    }
    if (u.pathname !== "/api/workspaces/7/whatsapp/inbox/" + row.id) throw new Error("Wrong workspace or conversation");
    if (u.searchParams.get("before") === "v1.YWJj.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa") return {messages:[old,latest], nextCursor:null};
    return {messages:[latest], nextCursor:"v1.YWJj.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",teamNotes:[],noteLimit:25};
};
}"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (320,390,1440):
        context = browser.new_context(viewport={"width":width,"height":930},is_mobile=width<768,has_touch=width<768,service_workers="block")
        page = context.new_page()
        page.route("**/*", lambda route: route.abort())
        content = (ROOT / "index.html").read_text()
        html = content.split('<section id="s-whatsapp" class="section">', 1)[1].split('</section>', 1)[0]
        page.set_content('<main id="s-whatsapp" class="active">' + html + '</main>')
        page.evaluate(fixture)
        page.add_script_tag(path=ROOT / "whatsapp-inbox.js")
        page.evaluate("() => window.OmniWhatsAppInbox.enter()")
        page.locator('[data-conversation="older-test"]').click()
        expect(page.get_by_text("Most recent fixture message")).to_have_count(1)
        reply = page.locator("#wa-reply-text")
        expect(reply).to_be_visible();reply.fill("Unsent synthetic reply")
        older = page.get_by_role("button",name="Load older messages",exact=True)
        expect(older).to_be_visible()
        older.click()
        expect(page.get_by_text("Older fixture message")).to_have_count(1)
        expect(page.get_by_text("Most recent fixture message")).to_have_count(1)
        expect(older).to_be_hidden()
        expect(reply).to_have_value("Unsent synthetic reply")
        seen = page.evaluate("calls.length")
        page.locator("#wa-inbox-refresh").click()
        page.wait_for_function(f"calls.length >= {seen + 2}")
        expect(page.get_by_text("Older fixture message")).to_have_count(1)
        expect(reply).to_have_value("Unsent synthetic reply")
        expect(older).to_be_hidden()
        older_list = page.get_by_role("button",name="Load older conversations",exact=True)
        expect(older_list).to_be_visible();older_list.click()
        expect(page.locator('[data-conversation="older-conversation"]')).to_have_count(1)
        expect(page.locator('[data-conversation="older-test"]')).to_have_count(1)
        expect(older_list).to_be_hidden()
        expect(reply).to_have_value("Unsent synthetic reply")
        seen = page.evaluate("calls.length")
        page.locator("#wa-inbox-refresh").click()
        page.wait_for_function(f"calls.length >= {seen + 2}")
        expect(page.locator('[data-conversation="older-conversation"]')).to_have_count(1)
        expect(page.get_by_text("Older fixture message")).to_have_count(1)
        assert not page.evaluate("calls.some(c=>c.method!=='GET')")
        assert page.evaluate("calls.some(c=>c.path.includes('before=v1.YWJj.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'))")
        context.close()
    browser.close()
print("History load keeps selected thread, de-duplicates messages and preserves draft on 320/390/1440. Synthetic GET only.")
