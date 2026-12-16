"""Drive actual device attachment input while delaying real IndexedDB completion."""
import os
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://attachment-qa.test/"
WIDTHS = tuple(map(int, os.getenv("OMNI_ATTACHMENT_WIDTHS", "390 1440").split()))
INIT = """if (window === top) {
  localStorage.setItem("sm-onboard-manual", "1");
  // Tests exercise genuine IndexedDB. The browser's local OPFS capability
  // and the unrelated provider/network path are excluded.
  if (navigator.storage) Object.defineProperty(navigator.storage, "getDirectory", {value:undefined});
  const probe=window.attachmentProbe={hold:"",fail:"",waiting:"",release:null};
  const transaction=IDBDatabase.prototype.transaction;
  const complete=Object.getOwnPropertyDescriptor(IDBTransaction.prototype, "oncomplete");
  IDBDatabase.prototype.transaction=function(store, mode, ...options){
    if (this.name!=="omnisocial-media-v1" || mode!=="readwrite")
      return transaction.call(this,store,mode,...options);
    if (probe.fail===store) {
      probe.fail="";
      throw new DOMException("Fixture write refused","QuotaExceededError");
    }
    const tx=transaction.call(this,store,mode,...options);
    if (probe.hold===store){
      probe.hold="";
      Object.defineProperty(tx,"oncomplete",{set(fn){
        complete.set.call(tx,event=>{
          probe.waiting=store;
          probe.release=()=>{
            probe.waiting="";
            probe.release=null;
            fn.call(tx,event);
          };
        });
      }});
    }
    return tx;
  };
}"""


def image(name, color):
    with BytesIO() as buf:
        Image.new("RGB", (32, 24), color).save(buf, format="PNG")
        return {"name": name, "mimeType": "image/png", "buffer": buf.getvalue()}


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in WIDTHS:
        ctx = browser.new_context(viewport={"width": width, "height": 900}, has_touch=width < 500,
                                  is_mobile=width < 500, service_workers="block")
        external, errors = [], []

        def serve(route):
            url = urlsplit(route.request.url)
            if url.netloc != "attachment-qa.test" or url.path.startswith("/api/") or route.request.method != "GET":
                external.append(route.request.url)
                return route.abort()
            path = ROOT / (url.path.strip("/") or "index.html")
            return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

        ctx.route("**/*", serve)
        ctx.add_init_script(INIT)
        page = ctx.new_page()
        page.on("dialog", lambda dlg: dlg.accept() if dlg.type == "beforeunload" else dlg.dismiss())
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(BASE + "#composer", wait_until="domcontentloaded", timeout=60000)
        l = page.locator
        expect(l("#s-composer")).to_be_visible(timeout=30000)
        file, save, text = l("#p-media-file"), l("#add-post-btn"), l("#p-text")
        status, old_note = l("#composer-attachment-state"), l("#attached-media")
        queued = lambda: page.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]')")
        latest = lambda: page.evaluate("JSON.parse(localStorage.getItem('sm-composer-draft-v2')||'{}').text")
        hold = lambda key: page.evaluate("k=>{window.attachmentProbe.hold=k;}", key)
        fail = lambda key: page.evaluate("k=>{window.attachmentProbe.fail=k;}", key)
        waiting = lambda key: page.wait_for_function("k=>window.attachmentProbe.waiting===k", arg=key, timeout=35000)
        release = lambda: page.evaluate("() => window.attachmentProbe.release()")

        text.fill("A local post draft")
        file.set_input_files(image("prior.png", "blue"))
        expect(old_note).to_contain_text("prior.png", timeout=35000)
        assert not queued()
        hold("blobs")
        file.set_input_files(image("candidate.png", "red"))
        expect(status).to_contain_text("Saving attachment", timeout=3000)
        expect(status).to_have_attribute("role", "status")
        waiting("blobs")
        expect(old_note).to_contain_text("prior.png")
        expect(save).to_be_disabled()
        expect(save).to_contain_text("Saving attachment")
        text.fill("Caption kept through the write")
        assert latest() == "Caption kept through the write"
        page.evaluate("() => addPost()")
        assert not queued()
        expect(status).to_contain_text("Saving attachment")
        hold("drafts")
        release()
        waiting("drafts")
        expect(save).to_be_disabled()
        expect(old_note).to_contain_text("prior.png")
        release()
        expect(old_note).to_contain_text("candidate.png", timeout=30000)
        expect(save).to_be_enabled()

        for stage, name in (("blobs", "full.png"), ("drafts", "reference-failed.png")):
            fail(stage)
            file.set_input_files(image(name, "orange"))
            expect(status).to_contain_text("Could not save", timeout=35000)
            expect(old_note).to_contain_text("candidate.png")
            expect(text).to_have_value("Caption kept through the write")
            expect(save).to_be_enabled()
            assert not queued()

        # Failed multi-file selection must not append a silently incomplete batch.
        l("#p-carousel-files").set_input_files([
            image("valid-slide.png", "green"),
            {"name": "broken.png", "mimeType": "image/png", "buffer": b"not an image"},
        ])
        expect(status).to_contain_text("Could not preview", timeout=35000)
        expect(old_note).to_contain_text("candidate.png")
        assert len(page.evaluate("window.OmniComposerMedia.getItems()")) == 1
        page.reload(wait_until="domcontentloaded", timeout=60000)
        expect(old_note).to_contain_text("candidate.png", timeout=35000)
        expect(text).to_have_value("Caption kept through the write")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        save.click()
        expect(l("#toast")).to_contain_text("Added to queue", timeout=30000)
        row = queued()[0]
        assert row["status"] == "draft" and row["text"] == "Caption kept through the write"
        assert row["media"].startswith("data:image/png;base64,")
        assert not external and not [e for e in errors if "serviceWorker" not in e or "sandboxed" not in e], (external, errors)
        print(f"{width}px: pending original + draft reference, Add guard, typed autosave, two storage faults, failed batch, reload and Queue Draft", flush=True)
        ctx.close()
    browser.close()
