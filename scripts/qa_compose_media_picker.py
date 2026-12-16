"""Compose → Media library: distinguish adding a slide from replacing all media."""
from io import BytesIO
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://composer-picker.test/"
CAPTION = "Recurring studio carousel"


def image(name, color):
    with BytesIO() as out:
        Image.new("RGB", (50, 30), color).save(out, format="PNG")
        return {"name": name, "mimeType": "image/png", "buffer": out.getvalue()}


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        context = browser.new_context(viewport={"width": width, "height": 900},
                                      has_touch=width < 500, reduced_motion="reduce")
        errors = []
        def serve(route):
            if not route.request.url.startswith(BASE) or route.request.method != "GET":
                errors.append(route.request.url)
                return route.abort()
            file = ROOT / (urlsplit(route.request.url).path.strip("/") or "index.html")
            return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
        context.route("**/*", serve)
        context.add_init_script("""if (window === top) { localStorage.setItem('sm-onboard-manual','1');
          if (!localStorage.getItem('sm-accounts-list')) localStorage.setItem('sm-accounts-list',
            JSON.stringify([{name:'Instagram',user:'@also'},{name:'Instagram',user:'@studio'}])); }""")
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("dialog", lambda dialog: dialog.accept() if dialog.type == "beforeunload" else dialog.dismiss())
        page.set_default_timeout(5000)
        l = page.locator
        key = "sm-composer-draft-v2"
        raw = lambda: page.evaluate("(key)=>localStorage.getItem(key)", key)
        def activate(control):
            if width < 500:
                control.tap()
            else:
                control.press("Enter")

        page.goto(BASE + "#library")
        l("#lib-upload-input").set_input_files(image("candidate.png", "red"))
        expect(l("#lib-media-assets")).to_contain_text("candidate.png")
        page.goto(BASE + "#composer")
        l("#p-account").select_option("@studio")
        l("#p-text").fill(CAPTION)
        l("#p-date").fill("2030-09-20")
        l("#p-time").fill("14:35")
        toggle = l("#media-pick-lib")
        activate(toggle)
        expect(toggle).to_have_attribute("aria-expanded", "true")
        tray = l("#media-lib-tray")
        replace = tray.locator("[data-lib-use]")
        add = tray.locator("[data-lib-add]")
        expect(replace).to_have_text("Attach")
        expect(add).to_be_hidden()
        activate(replace)
        expect(l("#attached-media")).to_contain_text("candidate.png")
        expect(l("#ask-dialog")).to_be_hidden()
        activate(l("#remove-media"))
        expect(replace).to_have_text("Attach")
        l("#p-carousel-files").set_input_files([image("old-one.png", "blue"), image("old-two.png", "green")])
        expect(l("#carousel-strip [data-slide-select]")).to_have_count(2)
        original = raw()
        activate(replace)
        print(width, "Replacement prompted?", l("#ask-dialog").is_visible(), "original raw kept?", raw() == original,
              "slide count:", l("#carousel-strip [data-slide-select]").count(), flush=True)
        expect(l("#ask-cancel")).to_be_focused()
        expect(l("#ask-msg")).to_contain_text("candidate.png")
        expect(l("#ask-msg")).to_contain_text("2 slides")
        expect(l("#ask-ok")).to_have_text("Replace media")
        assert raw() == original
        page.keyboard.press("Escape")
        expect(replace).to_be_focused()
        expect(l("#carousel-strip [data-slide-select]")).to_have_count(2)
        assert raw() == original
        expect(replace).to_have_text("Replace media")
        expect(add).to_be_visible()
        if width < 500:
            for control in (replace, add):
                box = control.bounding_box()
                assert box and box["height"] >= 44 and box["width"] >= 44, box
        activate(add)
        expect(l("#carousel-strip [data-slide-select]")).to_have_count(3)
        expect(l("#carousel-strip button[aria-pressed=true]")).to_have_accessible_name("Preview slide 3 of 3: candidate.png")
        activate(replace)
        expect(l("#ask-cancel")).to_be_focused()
        expect(l("#ask-msg")).to_contain_text("3 slides")
        activate(l("#ask-ok"))
        expect(l("#carousel-strip")).to_be_hidden()
        expect(l("#attached-media")).to_contain_text("candidate.png")
        saved = json.loads(raw())
        for name in ("text", "platform", "account", "date", "time", "workspace", "status", "type", "cross"):
            assert saved[name] == json.loads(original)[name], name
        page.reload()
        page.evaluate("window.OmniComposerMedia.draftReady")
        expect(l("#p-text")).to_have_value(CAPTION)
        expect(l("#p-account")).to_have_value("@studio")
        expect(l("#attached-media")).to_contain_text("candidate.png")
        expect(l("#carousel-strip")).to_be_hidden()
        assert page.evaluate("!JSON.parse(localStorage.getItem('sm-posts')||'[]').length")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        activate(toggle)
        expect(replace).to_have_text("Replace media")
        activate(replace)
        expect(l("#ask-cancel")).to_be_focused()
        other = context.new_page()
        other.goto(BASE + "#composer")
        other.locator("#p-text").fill("Copy updated in the other tab")
        newest = raw()
        assert newest != original
        activate(l("#ask-ok"))
        expect(l("#toast")).to_contain_text("No attachments changed")
        assert raw() == newest
        expect(l("#attached-media")).to_contain_text("candidate.png")
        other.close()
        assert not errors, errors
        print(width, "Cancel keeps carousel; Add appends; Replace uses one file; same account/caption/schedule after reload", flush=True)
        context.close()
    browser.close()
