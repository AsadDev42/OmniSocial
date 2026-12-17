"""Browser test of workspace inbox guidance, with fictional read-only API results."""
from pathlib import Path
import os

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WORKSPACES = r"""() => {
window.workspaceId = 2;
window.backend = {token:"fixture-session", url:""};
window.workspaces = [{id:2,name:"Bound fixture",role:"owner"},
                     {id:3,name:"Unbound fixture",role:"owner"},
                     {id:4,name:"Editor fixture",role:"editor"},
                     {id:5,name:"Viewer fixture",role:"viewer"}];
window.calls = [];
window.failure = {};
window.beFetch = async (path, options) => {
    calls.push({path, method:options?.method || "GET"});
    const ws = Number(path.match(/workspaces\/(\d+)\/whatsapp\/inbox$/)?.[1]);
    if (!ws) throw new Error("Unexpected request");
    if (window.delay === ws) {
        window.delay = null;
        await new Promise(resolve => window.releaseInbox = resolve);
    }
    if (failure[ws]) throw Object.assign(new Error("Fixture"), failure[ws]);
    if (ws === 3 || ws === 4) throw Object.assign(new Error("Fixture"), {status:503,code:"whatsapp_unavailable"});
    if (ws === 5) throw Object.assign(new Error("Fixture"), {status:403,code:"whatsapp_forbidden"});
    return {conversations:[], assignees:[]};
};
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-dev-shm-usage"])
    page = browser.new_page(viewport={"width":390,"height":930}, is_mobile=True, has_touch=True, service_workers="block")
    page.route("**/*", lambda route: route.abort())
    html = (ROOT / "index.html").read_text()
    section = html.split('<section id="s-whatsapp" class="section">', 1)[1].split('</section>', 1)[0]
    page.set_content('<main id="s-whatsapp" class="active">' + section + '</main>')
    page.evaluate(WORKSPACES)
    page.add_script_tag(path=ROOT / "whatsapp-inbox.js")
    page.evaluate("() => window.OmniWhatsAppInbox.enter()")
    status = page.locator("#wa-inbox-status")
    picker = page.locator("#wa-inbox-workspace")
    setup = page.locator("#wa-inbox-setup-btn")
    retry = page.locator("#wa-inbox-retry-btn")
    local = page.locator("#wa-inbox-local-btn")
    empty = page.locator("#wa-inbox-empty")
    expect(status).to_contain_text("No WhatsApp conversations yet")
    expect(empty).to_contain_text("doesn’t verify your WhatsApp number")
    empty_setup = empty.get_by_role("button", name="Review workspace setup", exact=True)
    expect(empty_setup).to_be_visible()
    expect(setup).to_be_hidden()
    expect(picker).to_have_value("2")
    picker.select_option("3")
    expect(status).to_contain_text("isn’t connected to this workspace")
    expect(empty).to_be_hidden()
    expect(setup).to_be_visible()
    expect(retry).to_be_hidden()
    before = page.evaluate("calls.length")
    setup.press("Enter")
    expect(page.locator("#wa-companion")).to_have_attribute("open", "")
    expect(page.locator("#wa-setup-guide")).to_have_attribute("open", "")
    expect(page.locator("#wa-setup-guide summary")).to_be_focused()
    assert page.evaluate("calls.length") == before
    picker.select_option("4")
    expect(status).to_contain_text("isn’t connected to this workspace")
    expect(page.locator("#wa-inbox-error-text")).to_contain_text("Ask a workspace owner")
    expect(setup).to_be_hidden()
    picker.select_option("5")
    expect(status).to_contain_text("don’t have access")
    expect(setup).to_be_hidden()
    expect(retry).to_be_hidden()
    # A known downstream failure has a Retry but not an owner setup action.
    page.evaluate("failure[2]={status:502,code:'whatsapp_unreachable'}")
    picker.select_option("2")
    expect(status).to_contain_text("WhatsApp service didn’t return the inbox")
    expect(retry).to_be_visible()
    expect(setup).to_be_hidden()
    page.evaluate("delete failure[2]")
    retry.click()
    expect(empty).to_be_visible()
    # A delayed failure from another workspace or old session must not change the current surface.
    page.evaluate("delay=3")
    picker.select_option("3")
    page.wait_for_function("typeof releaseInbox === 'function'")
    picker.select_option("2")
    expect(empty).to_be_visible()
    page.evaluate("releaseInbox(); releaseInbox=null")
    expect(setup).to_be_hidden()
    expect(empty_setup).to_be_visible()
    page.evaluate("delay=3")
    picker.select_option("3")
    page.wait_for_function("typeof releaseInbox === 'function'")
    page.evaluate("async()=>{backend.token=''; await OmniWhatsAppInbox.enter(); releaseInbox()}")
    expect(status).to_contain_text("Sign in")
    expect(setup).to_be_hidden()
    expect(empty).to_be_hidden()
    local.click()
    expect(status).to_contain_text("Nothing is sent")
    expect(empty).to_be_hidden()
    expect(page.get_by_role("button", name="Sample inquiry (Brand lead)", exact=False)).to_be_visible()
    assert not page.evaluate("calls.some(c=>c.method!=='GET')")
    browser.close()
print("PASS: workspace readiness, unbound owner/admin guidance, editor/viewer boundaries, retry, stale workspace/session, and browser-only previews")
