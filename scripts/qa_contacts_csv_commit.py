"""Use the Contacts file control to check local import persistence and recovery."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8928"
BASELINE = os.getenv("QA_BEFORE") == "1"
CSV = b"name,handle,channel,tags,note\nInstagram fixture,@fixture_ig,IG,eligible,This note belongs to Instagram\nTikTok fixture,@fixture_ig,TikTok,separate,This note belongs to TikTok\n"


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (320, 390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 920}, has_touch=width < 600)
        external = []

        def serve(req):
            url = urlsplit(req.request.url)
            if url.netloc != "localhost:8928" or url.path.startswith("/api/") or req.request.method != "GET":
                external.append(req.request.url)
                return req.abort()
            asset = ROOT / (url.path.strip("/") or "index.html")
            return req.fulfill(path=asset) if asset.is_file() else req.fulfill(status=404)

        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(ORIGIN + "/#contacts")
        page.locator("#entry-manual").click()
        page.goto(ORIGIN + "/#contacts")
        loc = page.locator
        status = loc("#crm-import-status")
        count = loc("#crm-count")

        def upload(data=CSV):
            if not BASELINE and not loc("#crm-export-btn").is_visible():
                loc("#crm-data-tools summary").click()
            loc("#crm-import-file").set_input_files({
                "name": "fixture-contacts.csv", "mimeType": "text/csv", "buffer": data,
            })

        def raw():
            return page.evaluate("localStorage.getItem('sm-contacts')")

        if not BASELINE:
            loc("#crm-add-toggle").click()
        loc("#crm-name").fill("Existing Instagram")
        loc("#crm-handle").fill("@fixture_ig")
        page.get_by_role("button", name="Save contact", exact=True).click()
        expect(count).to_have_text("1 contact")
        original = raw()
        old_ig = json.loads(original)[0]
        page.evaluate("""() => {
          const write = Storage.prototype.setItem;
          Storage.prototype.setItem = function(key, value) {
            if (key === "sm-contacts" && window.rejectContactWrite) {
              throw new DOMException("Fixture denied write", window.rejectContactWrite);
            }
            return write.call(this, key, value);
          };
          window.rejectContactWrite = "QuotaExceededError";
        }""")
        upload()
        if BASELINE:
            expect(status).to_have_text("CSV imported: 1 added, 1 merged")
            assert raw() == original
            page.evaluate("window.rejectContactWrite = null")
            page.evaluate('localStorage.setItem("sm-contacts", "{")')
            page.reload()
            upload()
            expect(status).to_have_text("CSV imported: 2 added")
            assert raw() != "{"
            print(width, "BEFORE: denied batch says imported, unreadable storage replaced", flush=True)
        else:
            expect(status).to_contain_text("Browser storage is full")
            expect(count).to_have_text("1 contact")
            assert raw() == original
            assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1")
            page.evaluate('window.rejectContactWrite = "SecurityError"')
            upload()
            expect(status).to_contain_text("allows storage")
            assert raw() == original
            page.evaluate("window.rejectContactWrite = null")
            page.evaluate('localStorage.setItem("sm-contacts", "{")')
            upload()
            expect(status).to_contain_text("couldn’t read")
            assert raw() == "{"

            page.evaluate("value => localStorage.setItem('sm-contacts', value)", original)
            page.evaluate("""() => {
              const read = Storage.prototype.getItem, write = Storage.prototype.setItem;
              // Deterministically advance the storage bytes after the first import read,
              // as if another tab saved a contact before this batch had committed.
              Storage.prototype.getItem = function(key) {
                const old = read.call(this, key);
                if (key === 'sm-contacts' && window.updateDuringImport) {
                  window.updateDuringImport = false;
                  const next = JSON.parse(old);
                  next.push({id:'another-tab', name:'Newer tab contact', handle:'@later'});
                  write.call(this, key, JSON.stringify(next));
                }
                return old;
              };
              // Arm only for the file event, after any unrelated background reads.
              document.querySelector("#crm-import-file").addEventListener("change", () => {
                window.updateDuringImport = true;
              }, {capture:true, once:true});
            }""")
            upload()
            expect(status).to_contain_text("changed while")
            assert [c["id"] for c in json.loads(raw())] == [old_ig["id"], "another-tab"]
            upload()
            expect(status).to_have_text("CSV imported: 1 added, 1 merged")
            page.reload()
            expect(count).to_have_text("3 contacts")
            by_channel = {c["channel"]: c for c in json.loads(raw()) if c["id"] != "another-tab"}
            assert by_channel["Instagram"]["id"] == old_ig["id"]
            assert by_channel["Instagram"]["tags"] == ["eligible"]
            assert len([n for n in by_channel["Instagram"]["timeline"] if n["text"] == "This note belongs to Instagram"]) == 1
            assert by_channel["TikTok"]["timeline"][0]["text"] == "This note belongs to TikTok"

            if width == 390:
                page.evaluate("""() => localStorage.setItem("sm-contacts", JSON.stringify(
                  Array.from({length:2001}, (_,i) => ({id:"overflow"+i, name:"Fixture "+i, handle:"@full_"+i, channel:"Instagram"}))
                ))""")
                overflow = raw()
                upload(b"name,handle,channel,tags\nLast fixture,@full_2000,Instagram,merge_attempt\n")
                expect(status).to_contain_text("more than 2,000")
                assert raw() == overflow
                page.evaluate("""() => localStorage.setItem("sm-contacts",
                  JSON.stringify(JSON.parse(localStorage.getItem("sm-contacts")).slice(0,2000)))""")
                upload(b"name,handle,channel,tags\nNew fixture,@new,Instagram,new\nLast fixture,@full_1999,Instagram,merged\n")
                expect(status).to_have_text("CSV imported: 1 merged, 1 skipped, reached the 2,000-contact limit")
                capped = json.loads(raw())
                assert len(capped) == 2000 and capped[-1]["id"] == "overflow1999"
                assert capped[-1]["tags"] == ["merged"]

            print(width, "PASS: quota/security/read/changed data retained; retry keeps channel scope, persists once, reload" +
                  ("; at/over capacity checked" if width == 390 else ""), flush=True)
        assert not external, external
        assert not errors, errors
        ctx.close()
    browser.close()
