"""Shared Inbox slow, same-ID replies; all API traffic is intercepted and fictional."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://wa-draft-fixture.test/OmniSocial"
EMAIL = "owner@example.invalid"
DRAFTS = "sm-wa-server-drafts"
NOW = datetime(2026, 12, 18, 10, tzinfo=timezone.utc).isoformat()
BEFORE = os.getenv("QA_WA_DRAFT_BASELINE") == "1"
THREAD = "same-conversation-id"
WSS = [{"id": 2, "name": "Studio A", "role": "owner"}, {"id": 3, "name": "Studio B", "role": "owner"}]


def exercise(browser, width):
    touch = width == 390
    context = browser.new_context(viewport={"width": width, "height": 950}, is_mobile=touch,
                                  has_touch=touch, service_workers="block", reduced_motion="reduce")
    seed = {"sm-backend": json.dumps({"url": BASE, "token": "fixture-only", "email": EMAIL}),
            "sm-local-owner": BASE + "|" + EMAIL, "sm-onboard-manual": "1", "sm-workspace-id": "2"}
    context.add_init_script(f"""if (top === window) for (const [k, v] of Object.entries({json.dumps(seed)}))
        localStorage.setItem(k, v);""")
    notes = []
    writes = []
    held_reads = []
    messages = {ws["id"]: [
        {"id": f"in-{ws['id']}", "conversationId": THREAD, "direction": "inbound", "kind": "text",
         "status": "received", "body": f"Only from Studio {ws['name'][-1]}", "timestamp": NOW}
    ] for ws in WSS}
    hold_read = False

    def api(route, path):
        headers = route.request.headers
        if route.request.method == "GET" and path in ("/api/channels/catalog", "/api/v1/openapi.json"):
            return route.fulfill(json={})  # Public, unrelated schema/catalog reads.
        if headers.get("authorization") != "Bearer fixture-only":
            notes.append(("unscoped", path))
            return route.abort()
        match = re.fullmatch(r"/api/workspaces/(2|3)/whatsapp/inbox(?:(/[^/]+)(/reply)?)?", path)
        if route.request.method != "GET":
            if not match or match.group(2) != "/" + THREAD or not match.group(3) or route.request.method != "POST":
                notes.append(("unexpected write", path))
                return route.abort()
            ws = int(match.group(1))
            data = route.request.post_data_json
            assert ws == 2 and data["mode"] == "text"
            assert data["requestId"] == headers["idempotency-key"]
            writes.append((ws, data, route))
            return
        if path == "/api/workspaces":
            return route.fulfill(json={"workspaces": WSS})
        if not match:
            return route.fulfill(json={})  # Other startup reads are unrelated.
        ws = int(match.group(1))
        if not match.group(2):
            return route.fulfill(json={"conversations": [{"id": THREAD, "displayName": f"Studio {ws-1} contact",
                                        "botMuted": True}], "assignees": []})
        assert match.group(2) == "/" + THREAD and not match.group(3)
        data = {"messages": messages[ws], "meta": {"humanTakeover": True}}
        if ws == 2 and hold_read:
            held_reads.append((route, data))
            return
        return route.fulfill(json=data)

    def serve(route):
        url = urlsplit(route.request.url)
        if not route.request.url.startswith(BASE + "/"):
            notes.append(("unexpected origin", route.request.url))
            return route.abort()
        path = url.path.removeprefix("/OmniSocial")
        if path.startswith("/api/"):
            return api(route, path)
        if route.request.method != "GET":
            notes.append(("unexpected asset write", path))
            return route.abort()
        asset = (ROOT / (path.strip("/") or "index.html")).resolve()
        return route.fulfill(path=asset) if asset.is_relative_to(ROOT) and asset.is_file() else route.fulfill(status=404)

    context.route("**/*", serve)
    p = context.new_page()
    p.set_default_timeout(6000)
    p.clock.set_fixed_time(datetime.fromisoformat(NOW))
    get = p.locator
    picker, reply, thread = get("#wa-inbox-workspace"), get("#wa-reply-text"), get("#wa-inbox-thread")
    send, toast = get("#wa-reply-send-btn"), get("#toast")

    def act(control):
        expect(control).to_be_visible()
        if touch:
            control.tap()
        else:
            control.scroll_into_view_if_needed()
            control.focus()
            expect(control).to_be_focused()
            p.keyboard.press("Enter")

    def contact(ws):
        picker.select_option(str(ws))
        if get("#wa-back-to-list").is_visible():
            act(get("#wa-back-to-list"))
        act(p.get_by_role("button", name=f"Studio {ws-1} contact", exact=False))

    def open_thread(ws):
        contact(ws)
        expect(thread).to_contain_text(f"Only from Studio {chr(63+ws)}")

    def draft(ws):
        key = json.dumps([BASE, EMAIL, str(ws), THREAD], separators=(",", ":"))
        return p.evaluate(f"k => JSON.parse(sessionStorage.getItem('{DRAFTS}') || '{{}}')[k]?.body", key)

    def save_text(text, ws):
        reply.fill(text)  # The draft saves by itself half a second after the last key.
        p.wait_for_timeout(700)
        assert draft(ws) == text

    def submit():
        before = len(writes)
        expect(send).to_be_enabled()
        act(send)
        expect(send).to_have_text("Sending…")
        assert len(writes) == before + 1

    def finish(outcome):
        ws, payload, route = writes[-1]
        receipt = {"id": "wamid-synthetic-" + str(len(writes)), "conversationId": THREAD,
                   "body": payload["body"], "mode": "text", "status": outcome,
                   "timestamp": NOW, "dryRun": outcome == "dry_run"}
        if outcome == "wrong_body":
            receipt.update(body="Does not match", status="accepted")
        else:
            messages[ws].append({**receipt, "direction": "outbound", "kind": "text"})
        with p.expect_response(lambda response: response.url.endswith("/reply")):
            route.fulfill(json=receipt)

    try:
        p.goto(BASE + "/index.html#whatsapp", wait_until="domcontentloaded")
        expect(picker).to_be_visible()
        # Studio A read starts first, but Studio B's same-ID read finishes first.
        hold_read = True
        contact(2)
        expect(get("#wa-inbox-thread-state")).to_have_text("Loading conversation…")
        open_thread(3)
        assert len(held_reads) == 1
        late, data = held_reads.pop()
        hold_read = False
        with p.expect_response(lambda r: f"/2/whatsapp/inbox/{THREAD}?" in r.url):
            late.fulfill(json=data)
        expect(thread).not_to_contain_text("Only from Studio A")
        save_text("Different Studio B draft", 3)

        open_thread(2)
        save_text("Original Studio A draft", 2)
        submit()
        open_thread(3)
        expect(reply).to_have_value("Different Studio B draft")
        save_text("Newer typing in Studio B", 3)
        toast_before = toast.inner_text()
        finish("accepted")
        expect(reply).to_have_value("Newer typing in Studio B")
        expect(toast).to_have_text(toast_before)
        assert draft(3) == "Newer typing in Studio B"
        expect(thread).not_to_contain_text("Original Studio A draft")

        open_thread(2)  # An exact match is in history; sending it twice is not a test.
        expect(send).to_have_text("Send reply")
        expect(thread).to_contain_text("Original Studio A draft")
        expect(thread).to_contain_text("Accepted by WhatsApp (delivery not confirmed)")
        if BEFORE:
            expect(reply).to_have_value("Original Studio A draft")
            assert draft(2) == "Original Studio A draft"
            print(width, "REPRO: accepted original is still an actionable draft after switching back", flush=True)
        else:
            expect(reply).to_have_value("")
            assert draft(2) is None
        p.reload(wait_until="domcontentloaded")
        open_thread(2)
        expect(reply).to_have_value("Original Studio A draft" if BEFORE else "")
        assert len(writes) == 1 and not notes, notes
        if BEFORE:
            return

        # If the source is re-opened but its thread read has not yet finished, don't
        # leave a stale restored editor value after that read becomes authorized.
        save_text("Accepted during source reload", 2)
        submit()
        open_thread(3)
        hold_read = True
        contact(2)
        expect(get("#wa-inbox-thread-state")).to_have_text("Loading conversation…")
        expect(reply).to_have_value("Accepted during source reload")
        finish("accepted")
        expect(reply).to_have_value("")
        assert draft(2) is None
        assert len(held_reads) == 1
        late, data = held_reads.pop()
        hold_read = False
        late.fulfill(json=data)
        expect(send).to_have_text("Send reply")
        expect(reply).to_have_value("")
        open_thread(2)
        expect(thread).to_contain_text("Accepted during source reload")

        # The same text saved again during the pending reply is a new draft revision.
        save_text("Same words, deliberately saved again", 2)
        submit()
        open_thread(3)
        open_thread(2)
        save_text("Same words, deliberately saved again", 2)
        finish("queued")
        expect(send).to_have_text("Send reply")
        expect(reply).to_have_value("Same words, deliberately saved again")
        assert draft(2) == "Same words, deliberately saved again"

        # Don't delete a previous saved draft which differs from the submitted editor.
        save_text("Earlier intentionally saved draft", 2)
        reply.fill("Different submitted reply")
        submit()
        finish("delivered")
        expect(send).to_have_text("Send reply")
        expect(reply).to_have_value("")
        assert draft(2) == "Earlier intentionally saved draft"

        # Identical wording doesn't make a saved template the same as a regular reply.
        template = get("#wa-template-select")
        template.select_option("follow_up_check_in")
        template_body = reply.input_value()
        assert template_body
        save_text(template_body, 2)
        template.select_option("")
        expect(reply).to_have_value(template_body)
        submit()
        finish("accepted")
        expect(send).to_have_text("Send reply")
        expect(reply).to_have_value("")
        open_thread(2)
        expect(template).to_have_value("follow_up_check_in")
        expect(reply).to_have_value(template_body)
        template.select_option("")

        for state in ("dry_run", "failed", "wrong_body"):
            saved = f"Draft must remain on {state}"
            save_text(saved, 2)
            submit()
            open_thread(3)
            finish(state)
            open_thread(2)
            expect(send).to_have_text("Send reply")
            expect(reply).to_have_value(saved)
            assert draft(2) == saved
        assert draft(3) == "Newer typing in Studio B"
        assert len(writes) == 8 and not notes, notes
        print(width, "PASS: stale read ignored; accepted exact draft clears across switch/reload; newer, other and unconfirmed drafts untouched", flush=True)
    finally:
        context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (390, 1440):
        exercise(browser, width)
    browser.close()
