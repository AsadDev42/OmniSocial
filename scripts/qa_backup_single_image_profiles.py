"""Use real Settings export and import between two isolated Chromium profiles.

Only generated photos and fictional records are used; every browser request is
served from the local checkout or refused. No account/provider is connected.
"""
import argparse
import base64
from datetime import date, timedelta
from io import BytesIO
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8929/"
HOST = urlsplit(BASE).netloc
SOURCE_POST = "Source post with an original photo"
SOURCE_DRAFT = "Source working draft stays separate"
TARGET_POST = "Existing unrelated queue draft with an original"
TARGET_TEXT = "Existing unrelated text-only queue draft"
TARGET_DRAFT = "Existing unscheduled target draft"
ACCOUNT = "@fictional_backup_studio"
TARGET_ACCOUNT = "@fictional_existing_studio"
COMMENT = "Exact fictional first comment"
DAY = (date.today() + timedelta(days=7)).isoformat()
HELD_ORIGINAL_LOOKUP = """(() => {
  if (location.origin !== 'http://localhost:8929' || window !== top) return;
  // Still uses real IndexedDB, but makes the final storage read controllable.
  Object.defineProperty(navigator.storage, 'getDirectory', {value: undefined});
  const read = IDBObjectStore.prototype.get;
  const success = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess').set;
  IDBObjectStore.prototype.get = function(key) {
    const request = read.call(this, key);
    if (this.name !== 'blobs' || key !== sessionStorage.getItem('qaHeldOriginal')) return request;
    Object.defineProperty(request, 'onsuccess', {set(handler) {
      success.call(request, event => {
        (window.qaOriginalReads ||= []).push(() => handler.call(request, event));
      });
    }});
    return request;
  };
})();"""


def photo(name, colour):
    with BytesIO() as out:
        im = Image.new("RGB", (1440, 960), colour)
        im.paste((245, 230, 50), (240, 380, 700, 640))
        im.save(out, format="JPEG", quality=94, comment=("Fixture " + name).encode())
        return {"name": name, "mimeType": "image/jpeg", "buffer": out.getvalue()}


def profile(browser, width):
    c = browser.new_context(viewport={"width": width, "height": 920}, is_mobile=width < 500,
                            has_touch=width < 500, service_workers="block", accept_downloads=True)
    outside = []
    def route(r):
        u = urlsplit(r.request.url)
        if u.netloc != HOST or u.path.startswith("/api/") or r.request.method != "GET":
            outside.append(r.request.url)
            return r.abort()
        file = ROOT / (u.path.strip("/") or "index.html")
        return r.fulfill(path=file) if file.is_file() else r.fulfill(status=404)
    c.route("**/*", route)
    p = c.new_page()
    p.set_default_timeout(12000)
    p.on("dialog", lambda d: d.accept() if d.type == "beforeunload" else d.dismiss())
    return c, p, outside


def go(page, screen):
    page.goto(BASE + "#" + screen, wait_until="domcontentloaded")
    expect(page.locator("#s-" + screen)).to_be_visible()


def enter(page, handle):
    page.goto(BASE + "#composer", wait_until="domcontentloaded")
    page.get_by_role("button", name="Plan on this device", exact=True).click()
    page.locator("#composer-add-account").click()
    page.locator("#ask-ok").click()
    page.locator("#ask-input").fill(handle)
    page.locator("#ask-ok").click()
    expect(page.locator("#p-account")).to_have_value(handle)


def post(page, caption, *, file=None, ready=False):
    go(page, "composer")
    p = page.locator
    p("#p-text").fill(caption)
    if file:
        p("#p-comment").fill(COMMENT)
        p("#p-date").fill(DAY)
        p("#p-time").fill("14:25")
        p("#p-tz").select_option("UTC")
        with page.expect_file_chooser() as chooser:
            page.get_by_role("button", name="Choose file", exact=True).click()
        chooser.value.set_files(file)
        expect(p("#composer-attachment-state")).to_contain_text("Attachment saved.")
    p("#p-status").select_option("ready" if ready else "draft")
    p("#add-post-btn").click()
    expect(p("#toast")).to_contain_text("Added to queue")


def card(page, caption):
    return page.locator("#posts .item").filter(has_text=caption)


def downloaded(page, button):
    with page.expect_download() as pending:
        button.click()
    result = pending.value
    return result.suggested_filename, Path(result.path()).read_bytes()


def snapshot(page):
    return page.evaluate("""() => ['sm-posts','sm-composer-draft-v2','sm-accounts-list']
      .map(k => JSON.parse(localStorage.getItem(k)||'null'))""")


def original(page, caption, media):
    name, binary = downloaded(page, card(page, caption).get_by_role(
        "button", name="Download original image", exact=True))
    assert name == media["name"] and binary == media["buffer"], name


def refuse_download(page, action, visible_message, message):
    attempts = []
    def track(download):
        attempts.append(download.suggested_filename)
    page.on("download", track)
    try:
        action.click()
        expect(visible_message).to_contain_text(message)
        assert not attempts, attempts
    finally:
        page.remove_listener("download", track)


def run(browser, width, failures):
    source, p, outside_source = profile(browser, width)
    target, q, outside_target = profile(browser, width)
    try:
        image = photo("studio-original-1440.jpeg", "purple")
        enter(p, ACCOUNT)
        post(p, SOURCE_POST, file=image, ready=True)
        go(p, "queue")
        original(p, SOURCE_POST, image)
        original_row = snapshot(p)[0][0]
        assert original_row["status"] == "ready"
        card(p, SOURCE_POST).get_by_role("button", name="Edit", exact=True).click()
        expect(p.locator("#attached-media")).to_contain_text("saved in this browser")
        assert downloaded(p, p.locator("#media-download-original")) == (image["name"], image["buffer"])
        p.locator("#cancel-edit").click()
        go(p, "composer")
        p.locator("#p-text").fill(SOURCE_DRAFT)
        go(p, "settings")
        expect(p.locator("#backup-note").locator("..")).to_contain_text("Download originals separately")
        name, archive = downloaded(p, p.get_by_role("button", name="Export backup", exact=True))
        assert name.endswith(".json")
        expect(p.locator("#toast")).to_contain_text("saved previews, not original image files")
        backup = json.loads(archive)
        assert backup["scope"] == "personal" and len(backup["posts"]) == 1
        backup_row = backup["posts"][0]
        assert backup_row["media_items"] == original_row["media_items"]
        assert backup_row["media_items"][0]["assetId"] and backup_row["account"] == ACCOUNT
        preview = base64.b64decode(backup_row["media"].split(",", 1)[1])
        assert preview != image["buffer"] and Image.open(BytesIO(preview)).size == (720, 480)
        assert base64.b64encode(image["buffer"]) not in archive
        assert backup["draft"]["text"] == SOURCE_DRAFT
        assert not ({"token", "backendEmail", "backendUrl"} & backup["settings"].keys())
        print(f"{width}px PASS actual Settings export: 720px preview and file reference, no original bytes", flush=True)

        # Same visible JPEG preview, different real file metadata; a preview
        # fingerprint cannot prove these originals belong to the same post.
        unrelated = photo("other-profile-original.jpg", "purple")
        assert unrelated["buffer"] != image["buffer"]
        enter(q, TARGET_ACCOUNT)
        post(q, TARGET_POST, file=unrelated)
        post(q, TARGET_TEXT)
        go(q, "composer")
        q.locator("#p-text").fill(TARGET_DRAFT)
        before = snapshot(q)
        assert {x["text"] for x in before[0]} == {TARGET_POST, TARGET_TEXT}
        assert before[1]["text"] == TARGET_DRAFT and before[2][0]["user"] == TARGET_ACCOUNT
        assert next(x for x in before[0] if x["text"] == TARGET_POST)["media"] == backup_row["media"]
        go(q, "settings")

        def open_preview():
            # Click the actual labelled chooser, not a hidden file input.
            with q.expect_file_chooser() as picker:
                q.locator("label.importlabel").filter(has_text="Import backup").click()
            picker.value.set_files({"name": name, "mimeType": "application/json", "buffer": archive})
            expect(q.locator("#ask-cancel")).to_be_focused()
            prompt = q.locator("#ask-msg")
            expect(prompt).to_contain_text("This replaces 2 personal posts")
            expect(prompt).to_contain_text("the current Composer draft")
            expect(prompt).to_contain_text("Full-resolution files stored on the original device are not included")
            expect(prompt).to_contain_text("queued post returns as draft")
            expect(prompt).to_contain_text("Unlisted categories and sign-in settings stay unchanged")
            return prompt.inner_text()

        review = open_preview()
        assert snapshot(q) == before
        q.locator("#ask-cancel").click()
        expect(q.locator("#ask-dialog")).to_be_hidden()
        assert snapshot(q) == before
        go(q, "queue")
        expect(card(q, TARGET_POST)).to_have_count(1)
        expect(card(q, TARGET_TEXT)).to_have_count(1)
        expect(card(q, SOURCE_POST)).to_have_count(0)
        original(q, TARGET_POST, unrelated)
        print(f"{width}px PASS review and Cancel preserve both unrelated queue entries, their exact attachment and the working draft", flush=True)

        if "Includes 1 saved attachment preview" not in review or "Includes 1 device attachment" in review:
            message = f"{width}px: restore does not describe the only included photo as a saved preview."
            failures.append(message)
            print("COPY FAIL:", message, flush=True)
        go(q, "settings")
        open_preview()
        q.locator("#ask-ok").click()
        expect(q.locator("#toast")).to_contain_text("Backup restored")
        q.reload(wait_until="domcontentloaded")
        go(q, "queue")
        recovered = card(q, SOURCE_POST)
        expect(recovered).to_be_visible()
        expect(card(q, TARGET_POST)).to_have_count(0)
        expect(card(q, TARGET_TEXT)).to_have_count(0)
        restored = snapshot(q)[0][0]
        for key in ("text", "account", "date", "time", "timezone", "comment", "media", "media_items"):
            assert restored[key] == original_row[key], key
        assert restored["status"] == "draft" and not (restored.get("workspace_id") or restored.get("server_id"))
        assert snapshot(q)[1]["text"] == SOURCE_DRAFT
        refuse_download(q, recovered.get_by_role("button", name="Download original image", exact=True),
                        recovered.locator("[data-queue-photo-status]"), "Original image unavailable in this browser")
        preview_name, restored_preview = downloaded(q, recovered.get_by_role("button", name="Download preview", exact=True))
        assert preview_name.endswith("-preview.jpg") and restored_preview == preview
        print(f"{width}px PASS deliberate restore demotes to Draft; caption, time, account and exact preview survive, original is not portable", flush=True)

        recovered.get_by_role("button", name="Edit", exact=True).click()
        expect(q.locator("#p-text")).to_have_value(SOURCE_POST)
        expect(q.locator("#attached-media")).to_contain_text(image["name"])
        q.wait_for_function("() => document.querySelector('#pv-body img')?.naturalWidth === 720")
        refuse_download(q, q.locator("#media-download-original"), q.locator("#toast"), "The saved preview is not the original")
        media_status = q.locator("#attached-media").inner_text()
        if "original file unavailable in this browser" not in media_status:
            message = f"{width}px: after Queue→Edit and a refused original download, Compose says {media_status!r}."
            failures.append(message)
            print("PRODUCT FAIL:", message, flush=True)
        else:
            expect(q.locator("#attached-media")).to_contain_text("saved preview only")
            print(f"{width}px PASS Queue Edit shows only a saved preview; no misleading original download", flush=True)
        go(p, "queue")
        original(p, SOURCE_POST, image)
        assert snapshot(p)[0][0]["status"] == "ready"
        assert not outside_source and not outside_target, (outside_source, outside_target)
    finally:
        target.close()
        source.close()


def check_stale_lookup(browser, width):
    context, page, outside = profile(browser, width)
    context.add_init_script(HELD_ORIGINAL_LOOKUP)
    try:
        old = photo("previous-queue-original.jpeg", "purple")
        replacement = photo("new-edit-original.jpeg", "orange")
        enter(page, ACCOUNT)
        post(page, SOURCE_POST, file=old)
        existing = snapshot(page)[0][0]
        ref = existing["media_items"][0]["assetId"]
        assert existing["media_items"][0]["storage"] == "idb"
        go(page, "composer")
        page.locator("#p-text").fill(SOURCE_DRAFT)

        def open_while_checking():
            go(page, "queue")
            page.evaluate("id => {window.qaOriginalReads=[];sessionStorage.setItem('qaHeldOriginal',id);}", ref)
            card(page, SOURCE_POST).get_by_role("button", name="Edit", exact=True).click()
            page.wait_for_function("window.qaOriginalReads?.length > 0")
            expect(page.locator("#attached-media")).to_contain_text("checking the original in this browser")
            expect(page.locator("#media-download-original")).to_be_hidden()
            expect(page.locator("#p-text")).to_have_value(SOURCE_POST)

        def release_exact_read():
            count = page.evaluate("""async () => {
              const readers=window.qaOriginalReads.splice(0);
              sessionStorage.removeItem('qaHeldOriginal');
              for(const send of readers) send();
              await new Promise(done => setTimeout(done, 0));
              return readers.length;
            }""")
            assert count > 0

        open_while_checking()
        with page.expect_file_chooser() as chooser:
            page.get_by_role("button", name="Choose file", exact=True).click()
        chooser.value.set_files(replacement)
        expect(page.locator("#composer-attachment-state")).to_contain_text("Attachment saved.")
        expect(page.locator("#attached-media")).to_contain_text(replacement["name"])
        release_exact_read()
        expect(page.locator("#attached-media")).to_contain_text(replacement["name"])
        expect(page.locator("#attached-media")).not_to_contain_text(old["name"])
        assert downloaded(page, page.locator("#media-download-original")) == (replacement["name"], replacement["buffer"])

        page.locator("#cancel-edit").click()
        page.get_by_role("button", name="Discard changes", exact=True).click()
        expect(page.locator("#p-text")).to_have_value(SOURCE_DRAFT)
        open_while_checking()
        page.locator("#cancel-edit").click()
        expect(page.locator("#p-text")).to_have_value(SOURCE_DRAFT)
        release_exact_read()
        expect(page.locator("#attached-media")).not_to_contain_text(old["name"])
        expect(page.locator("#media-download-original")).to_be_hidden()
        expect(page.locator("#p-text")).to_have_value(SOURCE_DRAFT)
        go(page, "queue")
        original(page, SOURCE_POST, old)
        assert not outside, outside
        print(f"{width}px PASS delayed exact file read hides download until verified and cannot repaint a replacement or a different draft", flush=True)
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--width", action="append", type=int)
    args = parser.parse_args()
    failures = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                     args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-background-networking"])
        try:
            for width in args.width or (390, 1440):
                run(browser, width, failures)
                check_stale_lookup(browser, width)
        finally:
            browser.close()
    assert not failures, "\n".join(failures)


if __name__ == "__main__":
    main()
