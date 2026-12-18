"""Exercise Library's quieter first screen, real commands and the exact import handoff."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://library-tools.test/"
CAPTION = "Exact imported personal draft"

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                          args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (320, 390, 1440):
        viewport = {"width":width,"height":900}
        context = browser.new_context(viewport=viewport, has_touch=width<700, service_workers="block")
        denied = []
        def serve(route):
            req = route.request
            url = urlsplit(req.url)
            if url.netloc != "library-tools.test" or req.method != "GET":
                denied.append((req.method, url.netloc))
                return route.abort()
            file = ROOT / (url.path.strip("/") or "index.html")
            return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
        context.route("**/*", serve)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda err:errors.append(str(err)))
        page.goto(BASE+"#library")
        l = page.locator
        if l("#entry-manual").is_visible():
            l("#entry-manual").click()
        expect(l("#s-library")).to_be_visible()
        for selector in ("#library-idea-form","#library-bio-form","#library-item-form","#library-media-form","#library-csv"):
            expect(l(selector)).not_to_have_attribute("open","")
            assert l(selector+" > summary").bounding_box()["height"]>=44
        assert l("#lib-search").bounding_box()["y"]<l("#lib-upload-btn").bounding_box()["y"]
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        def command(label, target):
            l("#cmd-open").click()
            l("#cmd-input").fill(label)
            page.get_by_role("option",name=label,exact=False).first.click()
            expect(l(target)).to_be_visible()
            expect(l(target)).to_be_focused()
        command("Add an idea", "#idea-title")
        l("#idea-title").fill("Fictional content idea")
        l("#idea-add-btn").click()
        expect(l("#ideas-board")).to_contain_text("Fictional content idea")
        command("Create a saved item", "#custom-name")
        command("Save a media link", "#media-name")
        page.goto(BASE+"#sites")
        l("#site-new-project > summary").click()
        l("#site-open-bio-lib").click()
        expect(l("#bio-name")).to_be_visible()
        expect(l("#bio-name")).to_be_focused()
        command("Import and export CSV", "#library-csv > summary")
        expect(l("#library-csv")).to_have_attribute("open","")
        l('input[data-act="importCSV"][data-args*="posts"]').set_input_files(
            {"name":"fixture.csv","mimeType":"text/csv","buffer":f"platform,text\nInstagram,{CAPTION}\n".encode()})
        expect(l("#ask-dialog")).to_be_visible()
        l("#ask-ok").click()
        expect(l("#post-csv-review h3")).to_be_focused()
        l("#post-csv-review").get_by_role("button",name="Open post from line 2").click()
        expect(l("#s-composer")).to_be_visible()
        expect(l("#p-text")).to_have_value(CAPTION)
        expect(l("#p-status")).to_have_value("draft")
        assert not errors and not denied, (errors,denied)
        print(width, "Collapsed Library forms; command and Sites focus; CSV opens exact Personal draft",flush=True)
        context.close()
    browser.close()
