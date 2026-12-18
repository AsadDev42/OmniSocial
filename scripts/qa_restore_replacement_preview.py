"""Exercise stale and deliberately confirmed Personal backup replacement."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import os
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
URL="http://localhost:8917/"
BIO={"version":1,"scope":"personal","bio":[{"name":"Older backup bio","url":"https://example.invalid/older","sort":0}]}
DRAFT={"version":1,"scope":"personal","draft":{"platform":"Instagram","text":"Recovered backup draft"}}

def serve(req):
    url=urlsplit(req.request.url)
    if url.netloc!="localhost:8917" or url.path.startswith("/api/"):
        return req.abort()
    file=ROOT/(url.path.strip("/") or "index.html")
    return req.fulfill(path=file) if file.is_file() else req.fulfill(status=404)

def put(page,payload):
    page.locator('input[data-act="importData"]').set_input_files({
        "name":"synthetic-personal.json","mimeType":"application/json","buffer":json.dumps(payload).encode()
    })

def stored(page,key):
    return page.evaluate("k=>JSON.parse(localStorage.getItem(k)||'null')",key)

def add_bio(page,text):
    page.locator("#bio-name").fill(text)
    page.locator("#bio-url").fill("https://example.invalid/"+text.lower().replace(" ","-"))
    page.get_by_role("button",name="Add link",exact=True).click()
    expect(page.locator("#bio-list")).to_contain_text(text)

def save_draft(page,text):
    page.goto(URL+"#composer")
    page.locator("#p-text").fill(text)
    assert stored(page,"sm-composer-draft-v2")["text"]==text

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                               args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (390,1440):
        ctx=browser.new_context(viewport={"width":width,"height":930},is_mobile=width==390,
                                has_touch=width==390,service_workers="block")
        ctx.route("**/*",serve)
        writer=ctx.new_page();writer.goto(URL+"#library")
        writer.get_by_role("button",name="Plan on this device",exact=True).click()
        restore=ctx.new_page();restore.goto(URL+"#settings")
        expect(restore.get_by_role("heading",name="Data backup",exact=True)).to_be_visible()
        toast=restore.locator("#toast")
        modal=restore.locator("#ask-dialog")
        prompt=restore.locator("#ask-msg")
        def submit(id):
            target=restore.locator(id)
            target.tap() if width==390 else target.click()
        # First exercise the already supported rejection while permission is pending.
        put(restore,BIO)
        expect(modal).to_be_visible()
        expect(restore.locator("#ask-cancel")).to_be_focused()
        add_bio(writer,"Saved after preview")
        submit("#ask-ok")
        expect(toast).to_contain_text("changed while")
        assert stored(restore,"sm-bio")[0]["name"]=="Saved after preview"
        # The stale Permissions tab may not accept another already-stale preview.
        add_bio(writer,"Saved before preview")
        current=stored(restore,"sm-bio")
        put(restore,BIO)
        expect(toast).to_contain_text("Reload and review")
        expect(modal).to_be_hidden()
        assert stored(restore,"sm-bio")==current
        # Fresh informed replacement shows both current records and offers a safe cancel.
        save_draft(writer,"Unlisted composer draft")
        restore.reload()
        put(restore,BIO)
        expect(prompt).to_contain_text("This replaces 2 bio links")
        expect(restore.locator("#ask-cancel")).to_be_focused()
        submit("#ask-cancel")
        assert stored(restore,"sm-bio")==current
        put(restore,BIO)
        expect(prompt).to_contain_text("This replaces 2 bio links")
        submit("#ask-ok")
        expect(toast).to_contain_text("Backup restored")
        assert stored(restore,"sm-bio")==BIO["bio"]
        assert stored(restore,"sm-composer-draft-v2")["text"]=="Unlisted composer draft"
        # Both draft conflict timings, including exact preservation after refusal.
        save_draft(writer,"Draft saved before preview")
        put(restore,DRAFT)
        expect(toast).to_contain_text("saved Composer draft changed")
        expect(modal).to_be_hidden()
        assert stored(restore,"sm-composer-draft-v2")["text"]=="Draft saved before preview"
        restore.reload()
        put(restore,DRAFT)
        expect(prompt).to_contain_text("the current Composer draft")
        save_draft(writer,"Draft saved after preview")
        submit("#ask-ok")
        expect(toast).to_contain_text("changed while")
        assert stored(restore,"sm-composer-draft-v2")["text"]=="Draft saved after preview"
        restore.reload()
        put(restore,DRAFT)
        expect(prompt).to_contain_text("the current Composer draft")
        submit("#ask-ok")
        expect(toast).to_contain_text("Backup restored")
        restore.reload()
        assert stored(restore,"sm-composer-draft-v2")["text"]=="Recovered backup draft"
        assert stored(restore,"sm-bio")==BIO["bio"]
        # Assignment-only files were not previously restorable. Do not add a new destructive action.
        put(restore,{"version":1,"assignees":{}})
        expect(toast).to_contain_text("No restorable personal data")
        expect(modal).to_be_hidden()
        print(width,"PASS stale before/after review, exact fresh replacement disclosure, Cancel, draft conflict, partial and reload",flush=True)
        ctx.close()
    browser.close()
