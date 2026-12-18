"""Select original photos in Library and follow them across browser-only scheduling."""
import os
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8794/"
NAMES = ["winter-front.png", "winter-end.png", "winter-cover.png"]


def image(name, color):
    stream = BytesIO()
    Image.new("RGB", (63, 37), color).save(stream, format="PNG")
    return dict(name=name, mimeType="image/png", buffer=stream.getvalue())


FILES = {name: image(name, color) for name, color in zip(NAMES, ["red", "gold", "blue"])}
DATE = "2031-08-19"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 930}, has_touch=width < 500,
                                  is_mobile=width < 500, service_workers="block")
        external = []

        def serve(route):
            u = urlsplit(route.request.url)
            if u.netloc != urlsplit(BASE).netloc or u.path.startswith("/api/") or route.request.method != "GET":
                external.append(route.request.url)
                return route.abort()
            p = ROOT / (u.path.strip("/") or "index.html")
            return route.fulfill(path=p) if p.is_file() else route.fulfill(status=404)

        ctx.route("**/*", serve)
        p = ctx.new_page()
        p.clock.set_fixed_time(datetime(2031, 8, 16, 12, tzinfo=timezone.utc))
        p.on("dialog", lambda d: d.accept() if d.type == "beforeunload" else d.dismiss())
        p.add_init_script("""if(window===window.top && !localStorage.getItem('sm-accounts-list'))
          localStorage.setItem('sm-accounts-list', JSON.stringify([
           {name:'Instagram',user:'@media_studio'},
           {name:'Instagram — Alternate',user:'@other_studio'},
           {name:'LinkedIn Profile',user:'@media_editor'}]));""")
        p.goto(BASE + "#composer")
        l = p.locator
        if l("#entry-manual").is_visible():
            l("#entry-manual").click()
        l("#p-account").select_option("@media_studio")
        l("#p-text").fill("Today’s release")
        l("#p-carousel-files").set_input_files([image("previous.png", "green"), image("previous-two.png", "cyan")])
        expect(l("#carousel-strip [data-slide-select]")).to_have_count(2)
        l("#p-date").fill(DATE)
        l("#p-time").fill("12:05")
        l("#p-tz").select_option("UTC")
        l("#cross-chips [data-cross='LinkedIn Profile']").click()
        l("#cross-targets [data-cross-account='LinkedIn Profile']").select_option("@media_editor")
        if not l('#caption-options').evaluate('el => el.open'):
            l('#caption-options summary').click()
        l("#p-variant-li").fill("Channel variant for LinkedIn")
        p.evaluate("openSection('library')")
        l("#media-name").fill("Would replace existing originals")
        l("#media-url").fill("https://example.test/replacement.jpg")
        l('[data-act="addMediaLink"]').press("Enter")
        l("#media-list").get_by_role("button",name="Use in Composer",exact=True).press("Enter")
        expect(l("#toast")).to_contain_text("Keep the current attachments")
        expect(l("#s-library")).to_be_visible()
        expect(l("#carousel-strip [data-slide-select]")).to_have_count(2)
        l("#lib-upload-input").set_input_files(list(FILES.values()))
        expect(l("#lib-media-assets .media-lib-card")).to_have_count(3)
        card = lambda name: l("#lib-media-assets .media-lib-card").filter(has_text=name)
        select = lambda name: card(name).locator("[data-lib-select]")
        selected_order = [NAMES[2], NAMES[0], NAMES[1]]
        expect(select(selected_order[0])).to_be_visible(timeout=2500)
        for name in selected_order:
            select(name).focus()
            p.keyboard.press("Space")
            expect(select(name)).to_have_attribute("aria-pressed", "true")
            expect(select(name)).to_be_focused()
        expect(l("#lib-carousel-order li")).to_have_text(selected_order)
        go = l("#lib-carousel-to-compose")
        p.evaluate("() => { editId=123; }")
        go.click()
        expect(l("#lib-carousel-state")).to_contain_text("Open a new Personal draft")
        p.evaluate("() => { editId=null; }")
        go.click()
        expect(l("#ask-cancel")).to_be_focused()
        assert "previous.png" in l("#carousel-strip [data-slide-select]").nth(0).get_attribute("aria-label")
        l("#ask-cancel").click()
        expect(go).to_be_focused()
        expect(l("#s-library")).to_be_visible()
        assert l("#p-text").input_value() == "Today’s release"

        # Remove a stored original, leaving a thumbnail and metadata in Library.
        # Retain the read record for restoration; the action must not silently use that thumbnail.
        p.evaluate("""async(name)=>{
          const rec=window.OmniComposerMedia.loadLibrary().find(x=>x.name===name);
          const req=indexedDB.open('omnisocial-media-v1',1);
          const db=await new Promise((ok,no)=>{req.onsuccess=()=>ok(req.result);req.onerror=no});
          const tx=db.transaction('blobs','readwrite'),st=tx.objectStore('blobs');
          const get=st.get(rec.assetId);
          await new Promise((ok,no)=>{
            get.onsuccess=()=>{window.savedOriginal=get.result;st.delete(rec.assetId);};
            tx.oncomplete=ok;tx.onerror=no;
          });db.close();
        }""", selected_order[-1])
        go.click()
        expect(l("#lib-carousel-state")).to_contain_text("Original unavailable")
        expect(l("#s-library")).to_be_visible()
        assert "previous-two.png" in l("#carousel-strip [data-slide-select]").nth(1).get_attribute("aria-label")
        p.evaluate("""async()=>{
          const req=indexedDB.open('omnisocial-media-v1',1);
          const db=await new Promise((ok,no)=>{req.onsuccess=()=>ok(req.result);req.onerror=no});
          const tx=db.transaction('blobs','readwrite');tx.objectStore('blobs').put(window.savedOriginal);
          await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=no});db.close();
        }""")
        go.click()
        expect(l("#ask-cancel")).to_be_focused()
        # A persisted local scope change when the dialog is open must stop the whole operation.
        p.evaluate("""()=>{
          const k='sm-composer-draft-v2';window.priorDraft=localStorage.getItem(k);
          const d=JSON.parse(window.priorDraft);d.text='Newer local draft';localStorage.setItem(k,JSON.stringify(d));
        }""")
        l("#ask-ok").click()
        expect(l("#lib-carousel-state")).to_contain_text("draft changed")
        expect(l("#s-library")).to_be_visible()
        assert p.evaluate("JSON.parse(localStorage.getItem('sm-composer-draft-v2')).text") == "Newer local draft"
        p.evaluate("localStorage.setItem('sm-composer-draft-v2',window.priorDraft)")

        go.click()
        l("#ask-ok").click()
        expect(l("#s-composer")).to_be_visible()
        expect(l("#p-type")).to_have_value("carousel")
        expect(l("#p-text")).to_have_value("Today’s release")
        expect(l("#p-account")).to_have_value("@media_studio")
        expect(l("#p-date")).to_have_value(DATE)
        expect(l("#p-time")).to_have_value("12:05")
        slides = l("#carousel-strip [data-slide-select]")
        expect(slides).to_have_count(3)
        for i, name in enumerate(selected_order):
            expect(slides.nth(i)).to_have_attribute("aria-label", f"Preview slide {i+1} of 3: {name}")
        l("#pv-select").select_option("LinkedIn Profile")
        expect(l("#pv-body .pv-name")).to_have_text("@media_editor")
        expect(l("#pv-body .pv-caption")).to_have_text("Channel variant for LinkedIn")
        slides.nth(1).click()
        # Real decoded original on the exact LinkedIn preview, not the lead thumbnail.
        p.wait_for_function("""() => {
          const img=document.querySelector('#pv-body .pv-img');
          if(!img?.currentSrc.startsWith('blob:') || img.naturalWidth!==63 || img.naturalHeight!==37) return false;
          const c=document.createElement('canvas'); c.width=1;c.height=1;
          const ctx=c.getContext('2d');ctx.drawImage(img,0,0,1,1);
          return [...ctx.getImageData(0,0,1,1).data].join(',') === '255,0,0,255';
        }""")
        with p.expect_download() as visual_original:
            l("#media-download-original").click()
        assert Path(visual_original.value.path()).read_bytes() == FILES[selected_order[1]]["buffer"]
        p.reload()
        expect(slides).to_have_count(3)
        expect(l("#p-date")).to_have_value(DATE)
        status = "draft" if width == 320 else "ready"
        l("#p-status").select_option(status)
        l("#add-post-btn").click()
        expect(l("#toast")).to_contain_text("1 side post")
        posts = p.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
        assert len(posts) == 2
        assert all(x["status"] == status and x["date"] == DATE and x["time"] == "12:05"
                   and [m["name"] for m in x["media_items"]] == selected_order for x in posts)
        instagram = next(x for x in posts if x["platform"] == "Instagram")
        p.reload()
        p.evaluate("openSection('queue')")
        panel = l(f"#posts [data-post-id='{instagram['id']}']")
        if status == "ready":
            expect(panel).to_contain_text("Manual publishing")
        panel.locator("summary").filter(has_text="Open carousel media").click()
        for i, name in enumerate(selected_order, 1):
            with p.expect_download() as dl:
                panel.get_by_role("button", name=f"Download slide {i}", exact=True).click()
            assert dl.value.suggested_filename == name
            assert Path(dl.value.path()).read_bytes() == FILES[name]["buffer"]
        p.evaluate("openSection('calendar')")
        expect(l(f"#cal [data-date='{DATE}'] [data-post-id='{instagram['id']}']")).to_have_count(1)
        l("#cal-ig-grid-toggle").click()
        l("#cal-ig-grid-panel [data-ig-account]").select_option(label="Instagram · @media_studio")
        expect(l(f"#cal-ig-grid-panel [data-ig-tile='post-{instagram['id']}'] img")).to_have_attribute("src", instagram["media_items"][0]["src"])
        assert p.evaluate("document.documentElement.scrollWidth") <= width
        if width == 320:
            p.evaluate("openSection('library')")
            select(selected_order[0]).click()
            select(selected_order[1]).click()
            p.evaluate("""()=>{window.originalTx=IDBDatabase.prototype.transaction;
              IDBDatabase.prototype.transaction=function(scope, mode,...args) {
                if(scope==='drafts' && mode==='readwrite') throw new DOMException('fixture', 'QuotaExceededError');
                return window.originalTx.call(this, scope, mode, ...args);
              };
            }""")
            go.click()
            expect(l("#toast")).to_contain_text("could not save the slide order")
            expect(slides).to_have_count(2)
            assert len(p.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")) == 2
            p.evaluate("()=>{IDBDatabase.prototype.transaction=window.originalTx;}")
        assert not external, external
        print(width, "px:", status, "upload → exact order → guard/cancel/missing/stale → decoded destination preview → reload → Queue originals and Calendar lead", flush=True)
        ctx.close()
    browser.close()
