"""Exercise the current Compose media UI on isolated Chromium phone and desktop contexts.

The browser handles file selection, decoding, storage, and downloads. Preview
responses and the Team transport are intercepted fixtures; no providers are called.
"""
import base64
from datetime import date, timedelta
from io import BytesIO
import json
import os
from pathlib import Path
import re
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8794"
MEDIA_HOST = "media.example.invalid"
SOURCE = f"https://{MEDIA_HOST}/good.png"
PERSONAL_ACCOUNT = "@fictional_media_workroom"
TEAM_ACCOUNT = "@fictional_shared_workroom"
TEAM_ID = 1
WIDTHS = (1440, 390)
TIMEOUT = 12000
PNG_DATA = re.compile(r"^data:image/png;base64,")
ATTACHMENT_LIMIT = 100 * 1024 * 1024
SAMPLE_WEBM = base64.b64decode(
    "GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAIdEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggIH7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAb0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIPf83kMA9pXycgQAitZyDdW5kiIEAhoVWX1ZQOYOBASPjg4QE95DV4JCwgSC6gRiagQJVsIRVuYEBElTDZ0B/c3OfY8CAZ8iZRaOHRU5DT0RFUkSHjExhdmY2MS43LjEwM3Nz2mPAi2PFiD3/N5DAPaV8Z8ilRaOHRU5DT0RFUkSHmExhdmM2MS4xOS4xMDEgbGlidnB4LXZwOWfIoUWjiERVUkFUSU9ORIeTMDA6MDA6MDAuMjUwMDAwMDAwAB9DtnXa54EAo6uBAACAgkmDQgAB8AF2ADgkHBhKAAAwYAAAEN//+/07/////1HYf///9XwAo5OBAFMAhgBAkpwAUAAAAyAAAENAo5OBAKcAhgBAkpwATuAAAyAAAENAHFO7a5G7j7OBALeK94EB8YIBqPCBAw=="
)


def png(color):
    with BytesIO() as stream:
        Image.new("RGB", (32, 24), color).save(stream, format="PNG")
        return stream.getvalue()


RED = png("red")
BLUE = png("blue")


def payload(data, name, mime="image/png"):
    return {"name": name, "mimeType": mime, "buffer": data}


def assets(route, preview_reads, unexpected):
    url, method = urlsplit(route.request.url), route.request.method
    if url.hostname == MEDIA_HOST and url.scheme == "https" and method == "GET":
        preview_reads.append(url.path)
        if url.path == "/good.png":
            return route.fulfill(status=200, body=RED, content_type="image/png")
        if url.path == "/missing.png":
            return route.fulfill(status=404, body="Not found")
    if url.netloc != urlsplit(BASE).netloc or method != "GET" or url.path.startswith("/api/"):
        unexpected.append((method, route.request.url))
        return route.abort()
    file = ROOT / (url.path.strip("/") or "index.html")
    return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)


def attach(page, files):
    with page.expect_file_chooser() as chooser:
        page.get_by_role("button", name="Choose file", exact=True).click()
    # An empty result is the file picker returning with no selection.
    chooser.value.set_files(files)


def image_width(page):
    page.wait_for_function("() => document.querySelector('#pv-body img')?.naturalWidth===32")


def record_personal(browser, width, oversized, copy_failures):
    preview_reads, unexpected = [], []
    with browser.new_context(viewport={"width": width, "height": 900},
                             is_mobile=width < 500, has_touch=width < 500,
                             service_workers="block") as context:
        context.route("**/*", lambda route: assets(route, preview_reads, unexpected))
        page = context.new_page()
        page.set_default_timeout(TIMEOUT)
        page.goto(BASE + "/#composer", wait_until="domcontentloaded")
        l = page.locator
        page.get_by_role("button", name="Plan on this device", exact=True).click()
        l("#composer-add-account").click()
        l("#ask-ok").click()  # Current default platform is Instagram.
        l("#ask-input").fill(PERSONAL_ACCOUNT)
        l("#ask-ok").click()
        expect(l("#p-account")).to_have_value(PERSONAL_ACCOUNT)

        caption = f"Synthetic media validation {width}"
        l("#p-text").fill(caption)
        l("#p-comment").fill("#draftsafe")
        media, note = l("#p-media"), l("#attached-media")
        state, preview = l("#composer-attachment-state"), l("#pv-body")

        def kept():
            expect(l("#p-text")).to_have_value(caption)
            expect(l("#p-comment")).to_have_value("#draftsafe")
            expect(l("#p-account")).to_have_value(PERSONAL_ACCOUNT)

        attach(page, payload(RED, "original.png"))
        expect(state).to_contain_text("Attachment saved.")
        expect(state).to_have_attribute("role", "status")
        expect(preview.locator(".pv-media-box img")).to_be_visible()
        image_width(page)
        initial = media.input_value()
        assert PNG_DATA.match(initial)
        expect(note).to_contain_text("saved in this browser")
        expect(l("#draft-state")).to_be_visible()
        before_reload = l("#draft-state").inner_text()
        page.reload(wait_until="domcontentloaded")
        expect(note).to_contain_text("original.png")
        expect(note).to_contain_text("saved in this browser")
        expect(media).to_have_value(initial)
        image_width(page)
        kept()
        with page.expect_download() as pending:
            l("#media-download-original").click()
        assert pending.value.suggested_filename == "original.png"
        assert Path(pending.value.path()).read_bytes() == RED
        # Keep exercising the remaining contract even when the app's live
        # description contradicts the byte-for-byte restore just verified.
        after_reload = l("#draft-state").inner_text()
        if any(phrase in line for line in (before_reload, after_reload)
               for phrase in ("stays in this tab only", "was not restored")):
            message = f"{width}px: same-device reload restored original.png, but #draft-state says: {after_reload!r} (before reload: {before_reload!r})"
            copy_failures.append(message)
            print("PRODUCT FAIL:", message, flush=True)

        # Recreate a browser with an intact draft preview but without the
        # original asset. Only the fictional current asset's index is removed.
        page.evaluate("""async () => {
          const [asset] = window.OmniComposerMedia.getItems();
          const db = await new Promise((resolve, reject) => {
            const req = indexedDB.open('omnisocial-media-v1', 1);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          });
          try {
            await new Promise((resolve, reject) => {
              const tx = db.transaction('blobs', 'readwrite');
              tx.objectStore('blobs').delete(asset.assetId);
              tx.oncomplete = resolve;
              tx.onabort = tx.onerror = () => reject(tx.error);
            });
          } finally { db.close(); }
        }""")
        page.reload(wait_until="domcontentloaded")
        expect(note).to_contain_text("original file unavailable in this browser")
        expect(note).to_contain_text("saved preview only")
        expect(media).to_have_value(initial)
        image_width(page)
        kept()
        downloads = []
        def record_download(item):
            downloads.append(item)
        page.on("download", record_download)
        try:
            l("#media-download-original").click()
            expect(l("#toast")).to_contain_text("The saved preview is not the original")
            assert not downloads
        finally:
            page.remove_listener("download", record_download)
        attach(page, payload(RED, "original.png"))
        expect(state).to_contain_text("Attachment saved.")
        expect(note).to_contain_text("saved in this browser")
        print(f"{width}px PASS missing original stays separate from a usable preview; download refuses and reattachment restores truthful status", flush=True)

        attach(page, [])
        expect(media).to_have_value(initial)
        expect(note).to_contain_text("original.png")
        kept()
        for invalid, reason in (
            (payload(b"An ordinary note", "notes.txt", "text/plain"), "Choose a supported image or video"),
            (str(oversized), "Files over 100 MB"),
        ):
            attach(page, invalid)
            expect(state).to_contain_text(reason)
            expect(media).to_have_value(initial)
            expect(note).to_contain_text("original.png")
            kept()

        attach(page, payload(BLUE, "replacement.png"))
        expect(note).to_contain_text("replacement.png")
        expect(state).to_contain_text("Attachment saved.")
        expect(media).not_to_have_value(initial)
        expect(media).to_be_hidden()
        l("#remove-media").click()
        expect(media).to_be_visible()
        expect(preview.locator(".pv-media-box")).to_have_count(0)
        kept()
        print(f"{width}px PASS local onboarding, PNG preview/reload, cancel, type and size rejection, replace and remove", flush=True)

        get_preview = preview.get_by_role("button", name="Load image preview from its source", exact=True)
        media.fill(SOURCE)
        expect(get_preview).to_be_visible()
        assert not preview_reads, preview_reads
        get_preview.click()
        image_width(page)
        assert preview_reads == ["/good.png"], preview_reads
        media.fill("")
        expect(preview.locator(".pv-media-box")).to_have_count(0)
        kept()

        media.fill(f"https://{MEDIA_HOST}/missing.png")
        get_preview.click()
        expect(preview.get_by_role("status")).to_contain_text("Could not load the image")
        preview.get_by_role("button", name="Retry image preview", exact=True).click()
        expect(preview.get_by_role("status")).to_contain_text("Could not load the image")
        assert preview_reads == ["/good.png", "/missing.png", "/missing.png"], preview_reads

        attach(page, payload(BLUE, "working.png"))
        expect(note).to_contain_text("working.png")
        expect(state).to_contain_text("Attachment saved.")
        original = media.input_value()
        attach(page, payload(b"damaged ordinary image file", "damaged.png"))
        expect(state).to_contain_text("Could not preview this file")
        expect(media).to_have_value(original)
        expect(note).to_contain_text("working.png")
        kept()
        print(f"{width}px PASS explicit HTTPS preview, clear, failure and retry; corrupt image keeps previous file and draft", flush=True)

        day = (date.today() + timedelta(days=4)).isoformat()
        l("#p-date").fill(day)
        l("#p-time").fill("15:00")
        l("#p-status").select_option("ready")
        l("#add-post-btn").click()
        expect(l("#toast")).to_contain_text("Added to queue")
        page.goto(BASE + "/#queue", wait_until="domcontentloaded")
        card = l("#posts .item").filter(has_text=caption)
        expect(card).to_be_visible()
        page.reload(wait_until="domcontentloaded")
        expect(card).to_contain_text(PERSONAL_ACCOUNT)
        expect(card).to_contain_text("#draftsafe")
        expect(card).to_contain_text(day)
        expect(card).to_contain_text("Ready")
        expect(card).to_contain_text("Original files stay in the browser that saved them.")
        with page.expect_download() as pending:
            card.get_by_role("button", name="Download original image", exact=True).click()
        item = pending.value
        assert item.suggested_filename == "working.png"
        assert Path(item.path()).read_bytes() == BLUE

        card.get_by_role("button", name="Edit", exact=True).click()
        expect(media).to_have_value(PNG_DATA)
        image_width(page)
        kept()
        expect(l("#p-date")).to_have_value(day)
        expect(l("#p-status")).to_have_value("ready")
        print(f"{width}px PASS Ready PNG, exact original download and reopened preview after Queue reload", flush=True)

        attach(page, payload(SAMPLE_WEBM, "sample.webm", "video/webm"))
        expect(note).to_contain_text("sample.webm")
        expect(state).to_contain_text("Attachment saved.")
        expect(preview.locator("video[controls]")).to_be_visible()
        page.wait_for_function("() => document.querySelector('#pv-body video')?.videoWidth>0")
        kept()
        assert not unexpected, unexpected
        print(f"{width}px PASS local WebM shows controls and decodes; no outside requests", flush=True)


def record_team(browser, width):
    saved, preview_reads, unexpected = [], [], []
    seed = {"url": BASE, "token": "local-fixture", "email": "owner@example.invalid"}
    with browser.new_context(viewport={"width": width, "height": 900},
                             is_mobile=width < 500, has_touch=width < 500,
                             service_workers="block") as context:
        def app_assets(route):
            url, method = urlsplit(route.request.url), route.request.method
            if url.netloc == urlsplit(BASE).netloc:
                if method == "GET" and url.path == "/api/workspaces":
                    return route.fulfill(json={
                        "workspaces": [{"id": TEAM_ID, "name": "Fixture-only workspace", "role": "owner"}],
                        "assignment_members": [{"id": 42, "workspace_id": TEAM_ID, "is_me": True}],
                    })
                if method == "GET" and url.path == "/api/connections":
                    return route.fulfill(json={"connections": [{
                        "workspace_id": TEAM_ID, "platform": "Instagram", "handle": TEAM_ACCOUNT,
                        "status": "connected", "provider": "direct",
                    }], "workspace_id": TEAM_ID, "role": "owner"})
                if url.path == "/api/posts" and method == "POST":
                    saved.append(route.request.post_data_json)
                    return route.fulfill(json={"id": 888, "workspace_id": TEAM_ID})
                if method == "GET" and url.path == "/api/posts":
                    return route.fulfill(json={"posts": []})
                if method == "GET" and url.path.startswith("/api/"):
                    return route.fulfill(json={})
            return assets(route, preview_reads, unexpected)

        context.route("**/*", app_assets)
        context.add_init_script("""(() => {
          if (location.origin !== """ + json.dumps(BASE) + """) return;
          const account = """ + json.dumps(seed) + """;
          localStorage.setItem('sm-backend', JSON.stringify(account));
          localStorage.setItem('sm-local-owner', account.url + '|' + account.email);
        })();""")
        page = context.new_page()
        page.set_default_timeout(TIMEOUT)
        page.goto(BASE + "/#composer", wait_until="domcontentloaded")
        l = page.locator
        expect(l("#s-composer")).to_be_visible()
        text, workspace, media = l("#p-text"), l("#p-workspace"), l("#p-media")
        personal, shared = "Personal fixture stays separate", "Shared fixture media only"
        text.fill(personal)
        workspace.select_option(str(TEAM_ID))
        expect(text).to_have_value("")
        text.fill(shared)
        attach(page, payload(RED, "fixture.png"))
        expect(l("#composer-attachment-state")).to_contain_text("Attachment saved.")
        expect(media).to_have_value(PNG_DATA)
        l("#add-post-btn").click()
        expect(l("#p-error")).to_contain_text("Local files stay in this browser")
        expect(text).to_have_value(shared)
        expect(media).to_have_value(PNG_DATA)
        expect(l("#attached-media")).to_contain_text("fixture.png")
        assert not saved, saved

        l("#remove-media").click()
        media.fill(SOURCE)
        l("#add-post-btn").click()
        expect(l("#toast")).to_contain_text("Team post saved")
        assert len(saved) == 1, saved
        assert (saved[0]["workspace_id"], saved[0]["text"], saved[0]["media"], saved[0]["status"]) == (
            TEAM_ID, shared, SOURCE, "draft")
        expect(workspace).to_have_value("")
        expect(text).to_have_value(personal)
        assert not preview_reads and not unexpected, (preview_reads, unexpected)
        print(f"{width}px PASS browser rejects Team device attachment, keeps Personal separate and sends only the exact HTTPS draft to the stub", flush=True)


def main():
    copy_failures = []
    with TemporaryDirectory(prefix="omni-media-validation-") as directory, sync_playwright() as pw:
        oversized = Path(directory) / "oversized.png"
        with oversized.open("wb") as stream:
            stream.write(RED)
            stream.truncate(ATTACHMENT_LIMIT + 1)
        assert oversized.stat().st_size == ATTACHMENT_LIMIT + 1
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                     args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-background-networking"])
        try:
            for width in WIDTHS:
                record_personal(browser, width, oversized, copy_failures)
            for width in WIDTHS:
                record_team(browser, width)
        finally:
            browser.close()
    assert not copy_failures, "Incorrect attachment status: " + "; ".join(copy_failures)


if __name__ == "__main__":
    main()
