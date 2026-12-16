"""Restore from Settings; a second browser tab writes newer local records."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import os
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
origin = "http://localhost:8849"

def route(r):
    u = urlsplit(r.request.url)
    p = root / (u.path.strip("/") or "index.html")
    return r.fulfill(path=p) if u.netloc == "localhost:8849" and p.is_file() else r.abort()

def upload(page, payload):
    page.locator('input[data-act="importData"]').set_input_files(
        {"name":"synthetic-backup.json","mimeType":"application/json","buffer":json.dumps(payload).encode()})
    expect(page.locator("#ask-dialog")).to_be_visible()

def stored(page, key):
    return page.evaluate("key => JSON.parse(localStorage.getItem(key))", key)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390,1440):
        ctx = browser.new_context(viewport={"width":width,"height":960}, service_workers="block")
        ctx.route("**/*", route)
        other = ctx.new_page()
        other.goto(origin)
        other.evaluate("""() => {
          localStorage.setItem('sm-contacts', JSON.stringify([{id:'old',name:'Original synthetic contact'}]));
          localStorage.setItem('sm-bio', JSON.stringify([{name:'Prior synthetic link',url:'https://example.invalid/prior',sort:0}]));
        }""")
        p = ctx.new_page()
        p.goto(origin + "/#settings")
        expect(p.get_by_role("heading",name="Data backup")).to_be_visible()
        incoming = {"version":1,"extra":{"sm-contacts":[{"id":"imported","name":"Restore synthetic contact"}]}}
        upload(p,incoming)
        other.evaluate("""() => localStorage.setItem('sm-contacts', JSON.stringify([{id:'newer',name:'Newer synthetic contact'}]))""")
        p.locator("#ask-ok").click()
        assert stored(p,"sm-contacts")[0]["id"] == "newer", "Overwrote Contacts changed while the confirmation was open"
        expect(p.locator("#toast")).to_contain_text("changed while")
        other.evaluate("""() => localStorage.setItem('sm-bio', JSON.stringify([{name:'Newer untouched link',url:'https://example.invalid/newer',sort:0}]))""")
        p.reload()  # Confirm from a fresh view of the newer saved Contacts.
        upload(p,incoming)
        expect(p.locator("#ask-msg")).to_contain_text("This replaces 1 Contact")
        p.locator("#ask-ok").click()
        expect(p.locator("#toast")).to_contain_text("Backup restored")
        assert stored(p,"sm-contacts")[0]["id"] == "imported"
        assert stored(p,"sm-bio")[0]["name"] == "Newer untouched link", "Overwrote an unlisted backup category"
        p.reload()
        assert stored(p,"sm-contacts")[0]["id"] == "imported"
        print(f"{width}px: confirm names Contacts, rejects a concurrent write, and leaves unlisted data untouched", flush=True)
        ctx.close()
