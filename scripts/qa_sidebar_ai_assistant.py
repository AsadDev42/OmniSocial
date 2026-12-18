"""Browser checks for the canonical Assistant. Hosted inference is not simulated as live."""
import json
import os
from urllib.parse import urlparse
from playwright.sync_api import expect, sync_playwright
from qa_platform_ui_journeys import offline

BASE = "http://127.0.0.1:8765/"
BROWSER = os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium")


def run(browser, width, dark, mode):
    mobile = width <= 760
    page = browser.new_page(viewport={"width": width, "height": 760}, has_touch=mobile, service_workers="block")
    page.set_default_timeout(8000)
    errors, requests, journal = [], [], []
    drafts, draft_keys = [], []
    page.on("pageerror", lambda error: errors.append(str(error)) if "Service worker is disabled because the context is sandboxed" not in str(error) else None)
    seed = {"sm-onboard-manual": "1", "sm-onboard-done": "1", "sm-theme-version": "2",
            "sm-theme": "dark" if dark else "light"}
    if mode != "local":
        seed["sm-backend"] = json.dumps({"url": BASE.rstrip("/"), "token": "fixture", "email": "assistant@example.invalid"})
        seed["sm-local-owner"] = BASE.rstrip("/") + "|assistant@example.invalid"
        seed["sm-workspace-id"] = "61"
    page.add_init_script(f"if(window===top)for(const [k,v] of Object.entries({json.dumps(seed)}))localStorage.setItem(k,v)")
    thread = {"id": "synthetic", "context": {"assistant": True}, "title": "Fixture conversation"}
    disabled_reason = "Copilot chat is unavailable. The server needs a running local Ollama model."
    reply = "Ready for a calmer launch.\n" + ("w" * 320)

    def fixture(route):
        endpoint = urlparse(route.request.url).path
        if not endpoint.startswith("/api/"):
            return offline(route)
        verb, body = route.request.method, route.request.post_data_json or {}
        requests.append((verb, endpoint, body))
        response, status = {}, 200
        if endpoint == "/api/copilot/assistant":
            if mode == "old":
                status, response = 404, {"error":"Not found"}
            else:
                response = {"chat_mode": "local_ollama"}
        elif endpoint == "/api/copilot/threads":
            response = {"thread": thread} if verb == "POST" else {"threads": [thread] if journal else []}
        elif endpoint == "/api/copilot/threads/synthetic/messages":
            if verb == "GET":
                response = {"messages": journal}
            elif mode == "offline":
                status, response = 503, {"error": disabled_reason, "code": "COPILOT_CHAT_UNAVAILABLE"}
            else:
                assert body == {"content": body["content"], "action": "chat", "save_drafts": False}
                pair = [{"role": "user", "content": body["content"], "metadata": {"action": "chat"}},
                        {"role": "assistant", "id": f"cmsg_{len(journal):016x}", "provider": "ollama", "content": reply, "metadata": {"action": "chat"}}]
                journal.extend(pair)
                response = {"user_message": pair[0], "assistant_message": pair[1]}
        elif endpoint == "/api/connections":
            response = {"workspace_id": 61, "role":"editor", "connections": [{"id": 4, "workspace_id": 61, "platform": "Instagram", "status": "connected", "provider":"bulkpublish", "handle": "fixture"}]}
        elif endpoint == "/api/posts":
            if verb == "POST":
                assert body == {"platform":"Instagram", "text":reply, "workspace_id":61, "status":"draft"}
                key = route.request.headers["idempotency-key"]
                draft_keys.append(key)
                if not drafts:
                    drafts.append({"id":49, "date":"", "time":"", "account":"", "user_id":13, **body})
                    return route.abort()  # server has committed, browser doesn't receive the receipt
                assert draft_keys == [key, key]
                response = drafts[0]
            else:
                response = {"posts": drafts, "total": len(drafts), "viewer_user_id": 13}
        elif endpoint == "/api/workspaces":
            response = {"workspaces": [{"id":61,"name":"Synthetic studio","role":"editor"}],
                        "assignment_members": [{"id":13,"workspace_id":61,"is_me":True,"role":"editor","status":"active"}]}
        return route.fulfill(status=status, json=response)

    page.route("**/*", fixture)
    page.goto(BASE)
    if mode != "local":
        page.wait_for_function("() => window.OmniAppHooks?.getConnections().length > 0")
    if mobile:
        page.locator("#more-open").press("Enter")
        page.locator('[data-more-section="assistant"]').press("Enter")
    else:
        page.locator('#nav [data-s="assistant"]').press("Enter")
    expect(page.locator("#assistant-title")).to_be_focused()
    expect(page.locator("#copilot-open-btn")).to_have_count(0)
    surface = page.locator("#s-assistant")
    field = surface.get_by_role("textbox", name="Message")
    send = surface.get_by_role("button", name="Find a screen" if mode == "local" else "Send", exact=True)
    field.fill("Show me the calendar")
    send.click()
    surface.locator(".assistant-shortcut a").press("Enter")
    expect(page.locator("#s-calendar")).to_be_visible() if mode == "local" else expect(page).to_have_url(BASE + "#calendar")
    page.go_back()
    expect(surface).to_be_visible()
    assert not any(verb == "POST" for verb, path, body in requests if "copilot" in path)
    if mode == "local":
        assert not requests
        expect(page.locator("#sync-line")).to_be_hidden()
        page.locator("#header-profile-btn").press("Enter")
        panel = page.locator("#header-profile-menu")
        expect(panel).to_be_visible()
        expect(panel).not_to_contain_text("Saved on this device")
        page.keyboard.press("Escape")
        expect(surface.get_by_role("link", name="Set up AI chat")).to_be_visible()
        field.fill("Write a caption")
        send.click()
        expect(surface.get_by_role("status")).to_contain_text("Sign in")
        expect(field).to_have_value("Write a caption")
        surface.get_by_role("link", name="Set up AI chat").click()
        expect(page.locator("#s-settings")).to_be_visible()
        page.go_back()
    elif mode == "old":
        expect(surface.locator(".assistant-setup-note")).to_contain_text("Update your workspace server")
        field.fill("Write a caption")
        send.click()
        expect(surface.get_by_role("status")).to_contain_text("Update your workspace server")
        assert not any(path.startswith("/api/copilot/threads") for _, path, _ in requests)
    elif mode == "offline":
        field.fill("Write a caption")
        send.click()
        expect(surface.get_by_role("status")).to_contain_text("running local Ollama model")
        expect(field).to_have_value("Write a caption")
        assert not journal
    else:
        field.fill("Write a caption")
        send.click()
        expect(surface.get_by_role("status")).to_have_text("Reply received.")
        field.fill("Make the first line shorter")
        send.click()
        expect(surface.get_by_role("list", name="Conversation").locator("li")).to_have_count(4)
        page.reload()
        expect(surface.get_by_role("list", name="Conversation").locator("li")).to_have_count(4)
        assert surface.locator(".assistant-page").evaluate("e=>e.scrollWidth<=e.clientWidth")
        page.goto(BASE + "#composer")
        page.locator("#composer-schedule > summary").click()
        page.locator("#p-workspace").select_option("61")
        caption = page.locator("#p-text")
        caption.fill("Existing caption")
        page.locator("#composer-first-comment > summary").click()
        comment = page.locator("#p-comment")
        comment.fill("Existing first comment")
        date = page.locator("#p-date").input_value()
        if mobile:
            page.locator("#more-open").click()
            page.locator('[data-more-section="assistant"]').click()
        else:
            page.locator('#nav [data-s="assistant"]').click()
        surface.get_by_role("button", name="Use text in Compose").last.click()
        page.get_by_role("button", name="Append to caption", exact=True).click()
        expect(caption).to_have_value("Existing caption\n\n" + reply)
        expect(comment).to_have_value("Existing first comment")
        expect(page.locator("#p-date")).to_have_value(date)
        expect(page.locator("#p-status")).to_have_value("draft")
        assert all(not (verb == "POST" and "/api/copilot/" not in route) for verb,route,_ in requests)
        page.go_back()
        expect(surface).to_be_visible()
        field.fill("Save last reply as a draft")
        send.click()
        review = page.get_by_role("dialog", name="Review Team draft")
        expect(review).to_contain_text("Synthetic studio")
        expect(review).to_contain_text("Ready for a calmer launch.")
        review.get_by_role("button",name="Cancel").click()
        assert not draft_keys
        surface.get_by_role("button",name="Save as Team draft").last.click()
        review.get_by_role("combobox",name="Platform").select_option("Instagram")
        button = review.get_by_role("button",name="Save draft",exact=True)
        button.click()
        expect(review.get_by_role("status")).to_contain_text("Retry with the same platform")
        button.click()
        expect(surface.get_by_role("status")).to_contain_text("Draft saved in Synthetic studio")
        expect(review).to_be_hidden()
        surface.get_by_role("button",name="Open Team draft in Queue").click()
        expect(page.locator("#s-queue")).to_be_visible()
        row = page.locator("#posts [data-post-id]").filter(has_text="Ready for a calmer launch.")
        expect(row).to_contain_text("No date")
        expect(row).to_contain_text("Draft")
        expect(page.locator("#q-workspace")).to_have_value("61")
        assert len(drafts) == 1 and len(set(draft_keys)) == 1
        assert all(route.startswith("/api/copilot/") or route == "/api/posts" for verb, route, _ in requests if verb == "POST")
    assert not errors, errors
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        chrome = p.chromium.launch(executable_path=BROWSER, args=["--no-sandbox", "--disable-dev-shm-usage"])
        for width in tuple(map(int, os.getenv("ASSISTANT_QA_WIDTHS","320,390,768,1440").split(","))):
            for dark in ((False,) if os.getenv("ASSISTANT_QA_LIGHT_ONLY") else (False, True)):
                for mode in os.getenv("ASSISTANT_QA_MODES", "local,current,offline,old").split(","):
                    run(chrome, width, dark, mode)
                    print(f"PASS {width}, {'dark' if dark else 'light'}, {mode}", flush=True)
        chrome.close()
