"""Browser regression for WhatsApp's shared reader, using only local fixtures.

Run: CHROMIUM_PATH=/path/to/chromium python scripts/qa_whatsapp_conversation_ux.py
Without CHROMIUM_PATH, uses Playwright's installed Chromium. No provider traffic.
"""
import mimetypes
import os
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "http://127.0.0.1:8765"


def exercise(browser, width, dark):
    mobile = width < 700
    calls = []
    refreshed = False
    page = browser.new_page(
        viewport={"width": width, "height": 860}, has_touch=mobile,
        color_scheme="dark" if dark else "light", service_workers="block",
    )

    def static(route):
        parts = urlparse(route.request.url)
        if parts.hostname != "127.0.0.1":
            return route.abort()
        source = ROOT / (parts.path.lstrip("/") or "index.html")
        if not source.is_file() or not source.resolve().is_relative_to(ROOT):
            return route.fulfill(status=404)
        return route.fulfill(path=source, content_type=mimetypes.guess_type(source)[0] or "application/octet-stream")

    def api(route):
        name = urlparse(route.request.url).path
        calls.append((route.request.method, name))
        obj = {}
        if name == "/api/workspaces":
            obj = {"workspaces": [{"id": 1, "name": "Current workspace", "role": "owner"},
                                  {"id": 2, "name": "Other workspace", "role": "owner"}]}
        if name.endswith("/whatsapp/inbox"):
            obj = {"conversations": [
                {"id": "test-thread", "displayName": "First fixture thread", "unreadCount": 1},
                {"id": "other-thread", "displayName": "Second fixture thread", "unreadCount": 1},
            ], "assignees": []}
        if name.endswith("/whatsapp/inbox/test-thread"):
            obj = {"messages": [{"id": "test-msg", "conversationId": "test-thread",
                                 "direction": "inbound", "body": "Synthetic inbound only",
                                 "timestamp": "2026-12-18T17:00:00Z"}]}
            if refreshed:
                obj["messages"].append({"id":"updated-msg","conversationId":"test-thread",
                                        "direction":"inbound","body":"New fixture from refresh",
                                        "timestamp":"2026-12-18T17:05:00Z"})
        if name.endswith("/whatsapp/inbox/other-thread"):
            obj = {"messages": [{"id": "other-msg", "conversationId": "other-thread",
                                 "direction": "inbound", "body": "Second synthetic inbound"}]}
        if name.endswith("/meta-inbox/accounts"):
            obj = {"workspace_id": 1, "accounts": []}
        return route.fulfill(json=obj)

    page.route("**/*", static)
    page.route(HOST + "/api/**", api)
    theme = "dark" if dark else "light"
    page.add_init_script(f'''
        localStorage.setItem("sm-onboard-done","1");
        localStorage.setItem("sm-onboard-manual","1");
        localStorage.setItem("sm-theme-version","2");
        localStorage.setItem("sm-theme","{theme}");
        localStorage.setItem("sm-backend",JSON.stringify({{url:"{HOST}",token:"local-fixture-only",email:"fixture@example.invalid"}}));
        localStorage.setItem("sm-workspace-id","1");
    ''')
    page.goto(HOST + "/?fixture=1#inbox", wait_until="domcontentloaded")
    expect(page.locator("#manual-inbox-title")).to_have_text("Inbox")
    expect(page.get_by_role("heading", name="Manual log", exact=True)).to_be_visible()
    expect(page.locator("#in-whatsapp-source summary")).to_be_visible()
    assert not any("/whatsapp/inbox" in p for _, p in calls)
    page.locator("#in-whatsapp-source summary").press("Enter")
    first = page.get_by_role("button", name="First fixture thread", exact=False)
    expect(first).to_be_visible()
    expect(page.locator("#in-whatsapp-source #wa-inbox")).to_have_count(1)
    workspace_link = page.locator("#in-whatsapp-source").get_by_role("link", name="Open WhatsApp workspace")
    workspace_link.press("Enter")
    expect(page.locator("#s-whatsapp")).to_be_visible()
    expect(page.locator("#s-whatsapp #wa-inbox")).to_have_count(1)
    expect(page.locator("#s-inbox #wa-inbox")).to_have_count(0)
    expect(first).to_be_visible()
    page.go_back()
    expect(page.locator("#s-inbox")).to_be_visible()
    page.locator("#in-whatsapp-source summary").press("Enter")
    expect(first).to_be_visible()
    expect(page.locator("#in-whatsapp-source #wa-inbox")).to_have_count(1)
    first.press("Enter")
    expect(page.get_by_text("Synthetic inbound only", exact=True)).to_be_visible()
    if os.environ.get("UX_SCREENSHOTS"):
        page.locator("#wa-inbox").screenshot(path=f"/tmp/omni-ux-{width}-{theme}.png")
    expect(page.locator("#wa-whisper-box")).to_be_hidden()
    expect(page.locator("#wa-saved-replies")).to_be_hidden()
    snippets = page.locator("#wa-reply-tools summary")
    snippets.press("Enter")
    expect(page.locator("#wa-saved-replies")).to_be_visible()
    snippets.press("Enter")
    actions = page.locator("#wa-thread-more summary")
    expect(actions).to_be_visible()
    expect(page.locator("#wa-assign-select")).to_be_hidden()
    actions.press("Enter")
    expect(page.locator("#wa-assign-select")).to_be_visible()
    actions.press("Enter")
    reply = page.locator("#wa-reply-text")
    reply.fill("Unsaved draft, stay with this thread")
    refreshed = True
    page.locator("#wa-inbox-refresh").click()
    expect(page.get_by_text("New fixture from refresh",exact=True)).to_be_visible()
    expect(reply).to_have_value("Unsaved draft, stay with this thread")
    back = page.get_by_role("button", name="Back to conversations")
    if mobile:
        expect(first).to_be_hidden()
        expect(back).to_have_css("min-height","44px")
        assert back.bounding_box()["height"] >= 44, back.evaluate("(e) => ({height:e.getBoundingClientRect().height,minHeight:getComputedStyle(e).minHeight,zoom:getComputedStyle(document.body).zoom})")
        back.press("Enter")
        expect(first).to_be_focused()
        expect(reply).to_be_hidden()
        first.press("Enter")
        expect(reply).to_have_value("Unsaved draft, stay with this thread")
        back.press("Enter")
    else:
        expect(back).to_be_hidden()
        expect(first).to_be_visible()
    second = page.get_by_role("button", name="Second fixture thread", exact=False)
    second.press("Enter")
    expect(page.get_by_text("Switch conversations and discard the unsaved text?", exact=False)).to_be_visible()
    page.locator("#ask-cancel").click()
    if mobile:
        first.press("Enter")
    expect(reply).to_have_value("Unsaved draft, stay with this thread")
    assert not any("other-thread" in p for _, p in calls)
    page.locator("#in-sources-toggle").click()
    expect(page.locator("#s-whatsapp #wa-inbox")).to_have_count(1)
    expect(page.get_by_text("Synthetic inbound only", exact=True)).to_have_count(0)
    page.goto(HOST + "/?fixture=1#comments", wait_until="domcontentloaded")
    expect(page.locator("#comments-title")).to_be_visible()
    expect(page.locator("#s-comments #wa-inbox")).to_have_count(0)
    expect(page.get_by_role("link", name="Connect a comment source")).to_be_visible()
    page.goto(HOST + "/?fixture=1#whatsapp", wait_until="domcontentloaded")
    expect(page.get_by_text("Not available here yet.", exact=False)).to_be_visible()
    expect(page.get_by_role("button",name="First fixture thread",exact=False)).to_be_visible()
    expect(page.locator("#wa-inbox-workspace")).to_have_value("1")
    page.get_by_role("button", name="Open setup instructions").click()
    expect(page.locator("#wa-setup-guide")).to_have_js_property("open", True)
    assert any(p == "/api/workspaces/1/whatsapp/inbox" for _, p in calls)
    assert not any("/workspaces/2/whatsapp/" in p for _, p in calls)
    assert not any(m != "GET" and "whatsapp" in p for m, p in calls)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.close()
    print(f"PASS {width}px {theme}: navigation, draft preservation, setup and scope")


if __name__ == "__main__":
    with sync_playwright() as play:
        browser = play.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                       args=["--no-sandbox", "--disable-dev-shm-usage"])
        for w in (320, 390, 1440):
            for d in (False, True):
                exercise(browser, w, d)
        browser.close()
