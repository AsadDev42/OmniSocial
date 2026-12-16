"""Browser-only edit, conflict, and Personal backup acceptance through Library."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://idea-edit.test/"
TITLE, NEXT = "Reel behind the scenes", "How I light a product shoot"
NOTES, UPDATE = "Capture the setup", "Show the unlit scene first.\n\nCompare both angles."
TWIN = "A different idea"
WIDTHS = tuple(map(int, os.getenv("OMNI_IDEA_WIDTHS", "320 390 1440").split()))


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in WIDTHS:
        context = browser.new_context(viewport={"width": width, "height": 900},
                                      has_touch=width < 500, is_mobile=width < 500,
                                      service_workers="block")
        outside, errors = [], []

        def serve(route):
            u = urlsplit(route.request.url)
            if u.netloc != "idea-edit.test" or u.path.startswith("/api/") or route.request.method != "GET":
                outside.append(u.path)
                return route.abort()
            path = ROOT / (u.path.strip("/") or "index.html")
            return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

        context.route("**/*", serve)
        p = context.new_page()
        p.on("pageerror", lambda err: errors.append(str(err)))
        p.goto(BASE + "#library", wait_until="domcontentloaded", timeout=60000)
        l = p.locator
        if l("#entry-manual").is_visible():
            l("#entry-manual").click()
        expect(l("#s-library")).to_be_visible()

        def capture(title, notes, tab=p):
            tab.locator("#idea-title").fill(title)
            tab.locator("#idea-channel").select_option("Instagram")
            tab.locator("#idea-stage").select_option("in_progress")
            tab.locator("#idea-notes").fill(notes)
            tab.locator("#idea-add-btn").click()
            expect(tab.locator("#ideas-board")).to_contain_text(title)

        def read():
            return p.evaluate("JSON.parse(localStorage.getItem('sm-ideas'))")

        def card(title, tab=p):
            return tab.locator("#ideas-board .idea-card").filter(has_text=title)

        capture(TWIN, "Distinct note")
        capture(TITLE, NOTES)
        before = read()
        original = next(row for row in before if row["title"] == TITLE)
        pending = "New idea, not yet added"
        l("#idea-title").fill(pending)
        l("#idea-notes").fill("This form must not be lost")
        edit = card(TITLE).get_by_role("button", name="Edit " + TITLE, exact=True)
        expect(edit).to_be_visible(timeout=2400)
        if width < 500:
            assert edit.bounding_box()["height"] >= 44
        edit.focus()
        p.keyboard.press("Enter")
        modal = p.get_by_role("dialog", name="Edit idea")
        title = modal.get_by_label("Idea title")
        notes = modal.get_by_label("Notes")
        channel = modal.get_by_label("Channel tag")
        save = modal.get_by_role("button", name="Save changes")
        alert = modal.get_by_role("alert")
        expect(title).to_be_focused()
        expect(title).to_have_value(TITLE)
        expect(notes).to_have_value(NOTES)
        expect(channel).to_have_value("Instagram")
        assert modal.bounding_box()["width"] <= width
        title.fill("Cancelled")
        p.keyboard.press("Escape")
        expect(modal).not_to_be_visible()
        expect(edit).to_be_focused()
        assert read() == before

        edit.click()
        title.fill("   ")
        save.click()
        expect(title).to_be_focused()
        expect(title).to_have_attribute("aria-invalid", "true")
        expect(modal).to_contain_text("Enter an idea title")
        title.fill("  A DIFFERENT   IDEA  ")
        notes.fill("Distinct note")
        save.click()
        expect(modal).to_contain_text("already saved")
        assert read() == before

        # Real second tab changes the same record. It must not lose its new note.
        other = context.new_page()
        other.goto(BASE + "#library", wait_until="domcontentloaded", timeout=60000)
        card(TITLE, other).get_by_role("button", name="Edit " + TITLE, exact=True).click()
        other_dialog = other.get_by_role("dialog", name="Edit idea")
        other_dialog.get_by_label("Notes").fill("Newer from another tab")
        other_dialog.get_by_role("button", name="Save changes").click()
        expect(card(TITLE, other)).to_contain_text("Newer from another tab")
        title.fill(NEXT)
        notes.fill(UPDATE)
        save.click()
        expect(alert).to_contain_text("changed in another tab")
        expect(title).to_have_value(NEXT)
        assert next(row for row in read() if row["id"] == original["id"])["notes"] == "Newer from another tab"
        modal.get_by_role("button", name="Cancel").click()
        expect(edit).to_be_focused()
        expect(l("#idea-title")).to_have_value(pending)
        expect(l("#idea-notes")).to_have_value("This form must not be lost")

        # Search remains unchanged; changed matching rows and new unrelated records stay distinct.
        l("#lib-search").fill(TITLE)
        edit.click()
        title.fill(NEXT)
        channel.select_option("YouTube")
        notes.fill(UPDATE)
        capture("New unrelated idea in another tab", "Keep this record", other)
        unchanged = read()
        p.evaluate("""() => {
          const set=Storage.prototype.setItem;
          window.normalIdeaSet=set;
          Storage.prototype.setItem=function(key,value){
            if(key==='sm-ideas')throw new DOMException("Full","QuotaExceededError");
            return set.call(this,key,value);
          };
        }""")
        save.click()
        expect(alert).to_contain_text("Could not save")
        expect(notes).to_have_value(UPDATE)
        assert read() == unchanged
        p.evaluate("() => { Storage.prototype.setItem=window.normalIdeaSet; }")
        save.click()
        expect(modal).not_to_be_visible()
        expect(l("#lib-search")).to_have_value(TITLE)
        expect(l("#lib-search")).to_be_focused()
        after = read()
        updated = next(row for row in after if row["id"] == original["id"])
        assert updated["title"] == NEXT and updated["notes"] == UPDATE and updated["channel"] == "YouTube"
        assert updated["createdAt"] == original["createdAt"] and updated["stage"] == original["stage"]
        assert updated["updatedAt"] > original["updatedAt"]
        target = next(i for i,row in enumerate(after) if row["id"] == original["id"])
        assert after[:target] == unchanged[:target] and after[target+1:] == unchanged[target+1:]
        assert p.evaluate("!localStorage.getItem('sm-posts') || localStorage.getItem('sm-posts')==='[]'")
        p.reload(wait_until="domcontentloaded", timeout=60000)
        expect(card(NEXT)).to_contain_text("Compare both angles.")
        expect(card(NEXT).locator("[data-idea-stage-select]")).to_have_value("in_progress")
        expect(card(NEXT).get_by_text("YouTube", exact=True)).to_be_visible()

        # Export through Settings, make a deliberate replacement, restore the same recorded data.
        p.goto(BASE + "#settings", wait_until="domcontentloaded")
        with p.expect_download() as dl:
            p.get_by_role("button", name="Export backup", exact=True).click()
        backup = json.loads(dl.value.path().read_bytes())
        assert backup["scope"] == "personal" and backup["ideas"] == after
        p.goto(BASE + "#library", wait_until="domcontentloaded")
        card(NEXT).get_by_role("button", name="Edit " + NEXT, exact=True).click()
        title.fill("Temporary newer label")
        save.click()
        expect(card("Temporary newer label")).to_be_visible()
        p.goto(BASE + "#settings", wait_until="domcontentloaded")
        l('input[data-act="importData"]').set_input_files({
            "name": "ideas.json", "mimeType": "application/json",
            "buffer": json.dumps({"version": 1, "scope": "personal", "ideas": backup["ideas"]}).encode()})
        expect(l("#ask-msg")).to_contain_text("This replaces 3 content ideas")
        l("#ask-ok").click()
        expect(l("#toast")).to_contain_text("Backup restored")
        p.goto(BASE + "#library", wait_until="domcontentloaded")
        expect(card(NEXT)).to_contain_text("Compare both angles.")
        assert read() == after
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not outside and not [e for e in errors if "sandboxed" not in e], (outside, errors)
        print(f"{width}px: Edit, cancel/focus, duplicate, other-tab conflict + merge, quota retention, search, reload, backup restore", flush=True)
        context.close()
    browser.close()
