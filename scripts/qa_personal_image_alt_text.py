"""Test the editable Personal primary image description without a provider."""
import argparse
from datetime import date, timedelta
from io import BytesIO
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8932/"
HOST = urlsplit(BASE).netloc
CAPTION = "Local photo for the studio update"
WORKING = "A separate unfinished post"
ACCOUNT = "@fictional_alt_studio"
COMMENT = "First comment is independent"
INITIAL = 'A purple cup labelled "Studio" beside a folded white napkin & spoon.'
UPDATED = "Three cream lines on a violet cup, its handle on the left."
WORKING_ALT = "An orange cup against a violet background."


def file(name, color):
    with BytesIO() as out:
        Image.new("RGB", (90, 60), color).save(out, format="PNG")
        return {"name": name, "mimeType": "image/png", "buffer": out.getvalue()}


def make_context(browser, width, *, team=False):
    c = browser.new_context(viewport={"width": width, "height": 930}, is_mobile=width < 500,
                            has_touch=width < 500, service_workers="block",
                            permissions=["clipboard-read", "clipboard-write"], accept_downloads=True)
    rejected = []
    def serve(route):
        u = urlsplit(route.request.url)
        if team and u.netloc == HOST and route.request.method == "GET" and u.path.startswith("/api/"):
            if u.path == "/api/workspaces":
                return route.fulfill(json={
                    "workspaces":[{"id":7,"name":"Fictional scope test workspace","role":"owner"}],
                    "assignment_members":[{"id":19,"workspace_id":7,"is_me":True}],
                })
            if u.path == "/api/connections":
                return route.fulfill(json={
                    "connections":[{"workspace_id":7,"platform":"Instagram","handle":"@fictional_team",
                                    "status":"connected","provider":"direct"}],
                    "workspace_id":7,"role":"owner",
                })
            if u.path == "/api/posts":
                return route.fulfill(json={"posts":[]})
            return route.fulfill(json={})
        if u.netloc != HOST or u.path.startswith("/api/") or route.request.method != "GET":
            rejected.append(route.request.url)
            return route.abort()
        path = ROOT / (u.path.strip("/") or "index.html")
        return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)
    c.route("**/*", serve)
    if team:
        c.add_init_script("""(() => {
          if(location.origin!=='http://localhost:8932'||window!==top)return;
          const fake={url:location.origin,email:'scope-fixture@example.invalid',token:'scope-test-only'};
          localStorage.setItem('sm-backend',JSON.stringify(fake));
          localStorage.setItem('sm-local-owner',fake.url+'|'+fake.email);
        })();""")
    p = c.new_page()
    p.set_default_timeout(12000)
    p.on("dialog", lambda d: d.accept() if d.type == "beforeunload" else d.dismiss())
    return c, p, rejected


def go(page, screen):
    page.goto(BASE + "#" + screen, wait_until="domcontentloaded")
    expect(page.locator("#s-" + screen)).to_be_visible()


def alt(page):
    field = page.locator("#cr-main-alt-text")
    expect(field).to_be_attached()
    if not field.is_visible():
        page.locator("#cr-thread-summary").click()
    expect(field).to_be_visible()
    return field


def attach(page, asset):
    with page.expect_file_chooser() as pending:
        page.get_by_role("button", name="Choose file", exact=True).click()
    pending.value.set_files(asset)
    expect(page.locator("#composer-attachment-state")).to_contain_text("Attachment saved.")


def get(page, key):
    return page.evaluate("key=>JSON.parse(localStorage.getItem(key)||'null')", key)


def card(page):
    return page.locator("#posts .item").filter(has_text=CAPTION)


def run(browser, width, failures):
    source, p, network = make_context(browser, width)
    target, q, target_network = make_context(browser, width)
    def check(ok, reason):
        if not ok:
            failures.append(f"{width}px: {reason}")
            print("RED:", failures[-1], flush=True)
    try:
        p.goto(BASE + "#composer", wait_until="domcontentloaded")
        p.get_by_role("button", name="Plan on this device", exact=True).click()
        p.locator("#composer-add-account").click()
        p.locator("#ask-ok").click()
        p.locator("#ask-input").fill(ACCOUNT)
        p.locator("#ask-ok").click()
        expect(p.locator("#p-account")).to_have_value(ACCOUNT)
        expect(p.locator("#cr-main-alt-text")).to_be_hidden()
        p.locator("#p-text").fill(CAPTION)
        p.locator("#p-comment").fill(COMMENT)
        attach(p, file("purple-cup.png", "purple"))
        check(p.locator("#composer-media-field + #composer-primary-alt-field #cr-main-alt-text").is_visible(),
              "No image alt text control where the operator attaches media")
        alt(p).fill(INITIAL)
        image = p.locator("#pv-body .pv-media-box img")
        expect(image).to_be_visible()
        check(image.get_attribute("alt") == INITIAL,
              f"The preview calls the real description {image.get_attribute('alt')!r}")
        assert get(p, "sm-composer-draft-v2")["alt_texts"] == [INITIAL]
        p.locator("#p-platform").select_option("Pinterest")
        expect(alt(p)).to_have_value(INITIAL)
        expect(image).to_have_attribute("alt", INITIAL)
        p.locator("#p-platform").select_option("Instagram")
        expect(p.locator("#p-account")).to_have_value(ACCOUNT)
        expect(alt(p)).to_have_value(INITIAL)

        p.reload(wait_until="domcontentloaded")
        expect(p.locator("#attached-media")).to_contain_text("purple-cup.png")
        textfield = alt(p)
        value = textfield.input_value()
        check(value == INITIAL, f"Unqueued alt text after reloading the same browser is {value!r}")
        if value != INITIAL:
            textfield.fill(INITIAL)  # Continue probing the independent Queue and export paths.
        expect(p.locator("#p-text")).to_have_value(CAPTION)
        expect(p.locator("#p-comment")).to_have_value(COMMENT)
        p.locator("#p-date").fill((date.today() + timedelta(days=7)).isoformat())
        p.locator("#p-time").fill("15:10")
        p.locator("#p-status").select_option("ready")
        p.locator("#add-post-btn").click()
        expect(p.locator("#toast")).to_contain_text("Added to queue")
        go(p, "queue")
        p.reload(wait_until="domcontentloaded")
        row = card(p)
        expect(row).to_have_count(1)
        assert get(p, "sm-posts")[0]["alt_texts"] == [INITIAL]
        queue_image = row.locator("img.q-thumb")
        expect(queue_image).to_be_visible()
        check(queue_image.get_attribute("alt") == INITIAL,
              f"Queue image calls the saved description {queue_image.get_attribute('alt')!r}")
        copy = row.get_by_role("button", name="Copy image alt text", exact=True)
        check(copy.is_visible(), "Queue has no manual copy action for image alt text")
        if copy.is_visible():
            copy.click()
            expect(p.locator("#toast")).to_contain_text("Image alt text copied")
            assert p.evaluate("navigator.clipboard.readText()") == INITIAL
        expect(row).to_contain_text("Manual publishing")
        assert get(p, "sm-posts")[0]["status"] == "ready"

        row.get_by_role("button", name="Edit", exact=True).click()
        expect(alt(p)).to_have_value(INITIAL)
        p.locator("#p-text").fill(CAPTION + " (caption-only edit)")
        p.get_by_role("button", name="Save changes", exact=True).click()
        expect(p.locator("#toast")).to_contain_text("Post updated")
        go(p, "queue")
        after_caption = get(p, "sm-posts")[0]
        assert after_caption["text"] == CAPTION + " (caption-only edit)"
        assert after_caption["alt_texts"] == [INITIAL]
        expect(card(p).locator("img.q-thumb")).to_have_attribute("alt", INITIAL)
        card(p).get_by_role("button", name="Edit", exact=True).click()
        alt(p).fill(UPDATED)
        p.get_by_role("button", name="Save changes", exact=True).click()
        expect(p.locator("#toast")).to_contain_text("Post updated")
        go(p, "queue")
        assert get(p, "sm-posts")[0]["alt_texts"] == [UPDATED]
        go(p, "composer")
        p.locator("#p-text").fill(WORKING)
        attach(p, file("orange-cup.png", "orange"))
        alt(p).fill("Older working description")
        old_tab = source.new_page()
        try:
            go(old_tab, "composer")
            expect(alt(old_tab)).to_have_value("Older working description")
            alt(p).fill(WORKING_ALT)
            alt(old_tab).fill("A stale tab cannot replace the current description")
            expect(old_tab.locator("#draft-conflict")).to_be_visible()
            assert get(p, "sm-composer-draft-v2")["alt_texts"] == [WORKING_ALT]
        finally:
            old_tab.close()
        go(p, "settings")
        with p.expect_download() as exported:
            p.get_by_role("button", name="Export backup", exact=True).click()
        archive = Path(exported.value.path()).read_bytes()
        d = json.loads(archive)
        assert d["scope"] == "personal"
        assert d["posts"][0]["alt_texts"] == [UPDATED]
        draft_alts = d["draft"].get("alt_texts")
        check(draft_alts == [WORKING_ALT], f"Personal backup drops in-progress alt text: {draft_alts!r}")
        assert d["draft"]["mediaDropped"] and not d["draft"]["media"]

        go(q, "settings")
        with q.expect_file_chooser() as choose:
            q.locator("label.importlabel").filter(has_text="Import backup").click()
        choose.value.set_files({"name":"local-alt-backup.json","mimeType":"application/json","buffer":archive})
        expect(q.locator("#ask-cancel")).to_be_focused()
        q.locator("#ask-ok").click()
        expect(q.locator("#toast")).to_contain_text("Backup restored")
        go(q, "composer")
        expect(q.locator("#p-text")).to_have_value(WORKING)
        expect(q.locator("#attached-media")).to_contain_text("was not restored")
        expect(alt(q)).to_have_value(WORKING_ALT)
        expect(alt(q)).not_to_be_editable()
        expect(q.locator("#composer-primary-alt-help")).to_contain_text("Saved description for the missing image")
        check(get(q, "sm-composer-draft-v2").get("alt_texts") == [WORKING_ALT],
              "Restored unqueued draft did not retain the exact description while its file is missing")
        attach(q, file("different-first-attachment.png", "green"))
        expect(alt(q)).to_be_editable()
        expect(alt(q)).to_have_value("")
        expect(q.locator("#pv-body .pv-media-box img")).to_have_attribute("alt", "Attached image preview")
        alt(q).fill("This describes the first newly attached green cup")
        attach(q, file("replacement-blue-cup.png", "blue"))
        expect(alt(q)).to_have_value("")
        expect(q.locator("#pv-body .pv-media-box img")).to_have_attribute("alt", "Attached image preview")
        alt(q).fill("A new description belonging only to the new photo")
        q.locator("#remove-media").click()
        expect(q.locator("#cr-main-alt-text")).to_be_hidden()
        expect(q.locator("#cr-main-alt-text")).to_have_value("")
        expect(q.locator("#pv-body .pv-media-box")).to_have_count(0)
        q.locator("#cr-thread-summary").click()
        expect(q.locator("#cr-thread-delay")).to_be_visible()
        expect(q.locator("#cr-thread-panel #cr-main-alt-text")).to_have_count(0)
        q.locator("#add-post-btn").click()
        expect(q.locator("#toast")).to_contain_text("Added to queue")
        go(q, "queue")
        no_photo = q.locator("#posts .item").filter(has_text=WORKING)
        expect(no_photo).to_have_count(1)
        expect(no_photo.get_by_role("button", name="Copy image alt text", exact=True)).to_have_count(0)
        expect(no_photo.locator("img.q-thumb")).to_have_count(0)
        assert not next(row for row in get(q, "sm-posts") if row["text"] == WORKING).get("alt_texts")
        expect(card(q)).to_have_count(1)
        saved = next(row for row in get(q, "sm-posts") if row["text"] == CAPTION + " (caption-only edit)")
        assert saved["alt_texts"] == [UPDATED] and saved["status"] == "draft"
        assert not saved.get("workspace_id") and not saved.get("server_id")
        restored_alt = card(q).locator("img.q-thumb").get_attribute("alt")
        check(restored_alt == UPDATED, f"Restored saved Queue preview still has generic alt {restored_alt!r}")
        go(q, "composer")
        q.locator("#p-media").fill("https://media.example.invalid/unrequested-preview.png")
        alt(q).fill("A description for the link preview")
        expect(q.get_by_role("button", name="Load image preview from its source", exact=True)).to_be_visible()
        expect(q.locator("#pv-body .pv-media-box img")).to_have_count(0)
        assert not network and not target_network, (network, target_network)
        print(f"{width}px PASS Personal image alt: one field, actual preview/Queue name, same-image platform switch, copy, autosave, stale guard, JSON round trip, and no description after replacement/removal", flush=True)
    finally:
        q.context.close()
        source.close()



def team_scope(browser, width):
    context, page, outbound = make_context(browser, width, team=True)
    own_alt = "A description for the Personal test image only"
    shared_alt = "A different description for the fictional Team test"
    shared_caption = "A caption belonging only to the Team fixture"
    try:
        go(page, "composer")
        work = page.locator("#p-workspace")
        expect(work.locator('option[value="7"]')).to_have_count(1)
        page.locator("#p-text").fill("Personal scope text")
        page.locator("#p-media").fill("https://media.example.invalid/personal.png")
        alt(page).fill(own_alt)
        work.select_option("7")
        expect(page.locator("#cr-main-alt-text")).to_be_hidden()
        expect(page.locator("#p-text")).to_have_value("")
        page.locator("#p-text").fill(shared_caption)
        page.locator("#p-media").fill("https://media.example.invalid/shared.png")
        alt(page).fill(shared_alt)
        work.select_option("")
        expect(alt(page)).to_have_value(own_alt)
        expect(page.locator("#p-text")).to_have_value("Personal scope text")
        work.select_option("7")
        expect(alt(page)).to_have_value(shared_alt)
        expect(page.locator("#p-text")).to_have_value(shared_caption)
        go(page, "settings")
        with page.expect_download() as exported:
            page.get_by_role("button", name="Export backup", exact=True).click()
        archive = Path(exported.value.path()).read_bytes()
        assert json.loads(archive)["draft"]["alt_texts"] == [own_alt]
        assert shared_alt.encode() not in archive and shared_caption.encode() not in archive
        assert not outbound, outbound
        print(f"{width}px PASS fictional Team and Personal keep their own descriptions; only Personal enters JSON, with no provider traffic or API writes", flush=True)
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
                team_scope(browser, width)
        finally:
            browser.close()
    assert not failures, "\n".join(failures)


if __name__ == "__main__":
    main()
