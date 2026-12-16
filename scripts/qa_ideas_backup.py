"""Actual Ideas board → Personal backup → restore, with no provider access."""
import json, os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://ideas-backup.test/"
TITLE = "Fictional behind-the-scenes reel"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 880}, service_workers="block")
        traffic = []
        def serve(route):
            url = urlsplit(route.request.url)
            if url.netloc != "ideas-backup.test" or url.path.startswith("/api/") or route.request.method != "GET":
                traffic.append(route.request.url)
                return route.abort()
            path = ROOT / (url.path.strip("/") or "index.html")
            return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)
        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.goto(BASE + "#library")
        page.locator("#entry-manual").click()
        def capture(title, notes):
            page.locator("#idea-title").fill(title)
            page.locator("#idea-channel").select_option("Instagram")
            page.locator("#idea-stage").select_option("in_progress")
            page.locator("#idea-notes").fill(notes)
            page.locator("#idea-add-btn").click()
            expect(page.locator("#ideas-board")).to_contain_text(title)
        def read_ideas(p=page):
            return p.evaluate("JSON.parse(localStorage.getItem('sm-ideas'))")
        def import_file(payload):
            page.locator('input[data-act="importData"]').set_input_files({
                "name": "personal-ideas.json", "mimeType":"application/json",
                "buffer":json.dumps(payload).encode()})
        capture(TITLE,"Show the camera setup, then the finished shot")
        original = read_ideas()
        page.goto(BASE + "#settings")
        with page.expect_download() as raw:
            page.get_by_role("button", name="Export backup", exact=True).click()
        saved = json.loads(Path(raw.value.path()).read_text())
        assert saved["scope"] == "personal" and saved["ideas"] == original
        assert original[0]["channel"] == "Instagram" and original[0]["stage"] == "in_progress"

        page.goto(BASE + "#library")
        capture("Newer local idea to replace","This is intentionally replaced by confirm")
        page.goto(BASE + "#settings")
        minimal = {"version":1,"scope":"personal","ideas":saved["ideas"]}
        unchanged = read_ideas()
        import_file(minimal)
        expect(page.locator("#ask-msg")).to_contain_text("This replaces 2 content ideas")
        page.locator("#ask-cancel").click()
        assert read_ideas() == unchanged
        import_file(minimal)
        page.locator("#ask-ok").click()
        expect(page.locator("#toast")).to_contain_text("Backup restored")
        page.goto(BASE + "#library")
        expect(page.locator("#ideas-board")).to_contain_text(TITLE)
        expect(page.locator("#ideas-board")).not_to_contain_text("Newer local idea to replace")
        assert read_ideas() == original
        page.reload()
        expect(page.locator("#ideas-board")).to_contain_text(TITLE)

        page.goto(BASE + "#settings")
        import_file({"version":1,"ideas":[*original,*original]})
        expect(page.locator("#toast")).to_contain_text("Invalid content ideas")
        assert read_ideas() == original
        other = ctx.new_page()
        other.goto(BASE + "#library")
        other.locator("#idea-title").fill("New idea in another tab")
        other.locator("#idea-add-btn").click()
        expect(other.locator("#ideas-board")).to_contain_text("New idea in another tab")
        foreign = read_ideas(other)
        import_file(minimal)
        expect(page.locator("#toast")).to_contain_text("changed since this tab loaded")
        assert read_ideas() == foreign
        assert not traffic, traffic
        print(width,"Idea fields round-trip; Cancel, duplicate and newer other-tab edits safely retained",flush=True)
        ctx.close()
    browser.close()
