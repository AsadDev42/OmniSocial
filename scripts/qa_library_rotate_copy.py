"""Real Library photo editor, separate original/copy bytes, and Compose reuse."""
import json
import os
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://photo-rotation.test/"
WIDTHS = tuple(map(int, os.getenv("OMNI_ROTATION_WIDTHS", "390 1440").split()))
ORIGINAL, ROTATED = "product-cover.png", "product-cover-rotated-90.png"


def fixture():
    image = Image.new("RGBA", (12, 8))
    for y in range(image.height):
        for x in range(image.width):
            image.putpixel((x, y), ((220, 20, 20, 255) if y < 4 else (0, 0, 240, 255))
                           if x < 6 else ((25, 240, 25, 255) if y < 4 else (0, 0, 0, 0)))
    out = BytesIO()
    image.save(out, format="PNG")
    return image, out.getvalue()


image, png = fixture()
expected = image.transpose(Image.Transpose.ROTATE_270)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in WIDTHS:
        ctx = browser.new_context(viewport={"width": width, "height": 900},
                                  has_touch=width < 500, is_mobile=width < 500,
                                  service_workers="block")
        errors, outside = [], []

        def serve(route):
            u = urlsplit(route.request.url)
            if u.netloc != "photo-rotation.test" or u.path.startswith("/api/") or route.request.method != "GET":
                outside.append(route.request.url)
                return route.abort()
            path = ROOT / (u.path.strip("/") or "index.html")
            return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

        ctx.route("**/*", serve)
        ctx.add_init_script("""if (window === top) {
          localStorage.setItem("sm-onboard-manual","1");
          if (!localStorage.getItem("sm-accounts-list")) localStorage.setItem("sm-accounts-list",
            JSON.stringify([{name:"Instagram",user:"@fictional_rotator"}]));
        }""")
        p = ctx.new_page()
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("dialog", lambda dialog: dialog.accept() if dialog.type == "beforeunload" else dialog.dismiss())
        p.goto(BASE + "#library", wait_until="domcontentloaded", timeout=60000)
        l = p.locator
        expect(l("#s-library")).to_be_visible(timeout=24000)
        l("#lib-upload-input").set_input_files({"name": ORIGINAL, "mimeType": "image/png", "buffer": png})
        assets = l("#lib-media-assets")
        cards = assets.locator(".media-lib-card")
        row = lambda name: cards.filter(has=p.get_by_text(name, exact=True))
        before = lambda: p.evaluate("localStorage.getItem('sm-media-library')")
        original = row(ORIGINAL)
        expect(original).to_be_visible(timeout=30000)
        original_meta = before()
        action = original.get_by_role("button", name="Rotate photo " + ORIGINAL, exact=True)
        expect(action).to_be_visible(timeout=2600)
        if width < 500:
            assert action.bounding_box()["height"] >= 44
        action.focus()
        p.keyboard.press("Enter")
        dialog = p.get_by_role("dialog", name="Rotate photo")
        state = l("#lib-photo-rotation-status")
        left = dialog.get_by_role("button", name="Rotate left")
        right = dialog.get_by_role("button", name="Rotate right")
        save = dialog.get_by_role("button", name="Save rotated copy")
        expect(dialog.get_by_role("button", name="Cancel")).to_be_focused()
        expect(state).to_contain_text("12 × 8", timeout=30000)
        expect(save).to_be_disabled()
        left.click()
        expect(state).to_contain_text("90° left")
        p.keyboard.press("Escape")
        expect(dialog).not_to_be_visible()
        expect(action).to_be_focused()
        assert before() == original_meta

        action.click()
        expect(right).to_be_enabled(timeout=30000)
        right.click()
        expect(state).to_contain_text("90° right")
        expect(state).to_contain_text("8 × 12")
        assert dialog.bounding_box()["width"] <= width
        p.evaluate("""() => {
          const original = window.rotationNormalSet = Storage.prototype.setItem;
          Storage.prototype.setItem = function(k,v) {
            if (k==="sm-media-library") throw new DOMException("Fixture refuses metadata","QuotaExceededError");
            return original.call(this,k,v);
          };
        }""")
        save.click()
        expect(state).to_contain_text("Could not save", timeout=30000)
        expect(cards).to_have_count(1)
        assert before() == original_meta
        p.evaluate("() => { Storage.prototype.setItem=window.rotationNormalSet; }")
        expect(save).to_be_enabled(timeout=30000)
        save.click()
        expect(dialog).not_to_be_visible(timeout=30000)
        expect(cards).to_have_count(2)
        metadata = json.loads(before())
        source = next(item for item in metadata if item["name"] == ORIGINAL)
        copy = next(item for item in metadata if item["name"] == ROTATED)
        assert source == json.loads(original_meta)[0]
        assert copy["assetId"] != source["assetId"] and copy["id"] != source["id"]
        assert (copy["width"], copy["height"], copy["mime"]) == (8, 12, "image/png")

        p.reload(wait_until="domcontentloaded", timeout=60000)
        expect(cards).to_have_count(2, timeout=30000)

        def download(button):
            with p.expect_download(timeout=30000) as downloaded:
                button.click()
            download_item = downloaded.value
            return download_item.suggested_filename, download_item.path().read_bytes()

        assert download(row(ORIGINAL).get_by_role("button", name="Download original")) == (ORIGINAL, png)
        name, derivative = download(row(ROTATED).get_by_role("button", name="Download original"))
        assert name == ROTATED and derivative != png
        with Image.open(BytesIO(derivative)) as actual:
            assert actual.size == expected.size and actual.convert("RGBA").tobytes() == expected.tobytes()

        p.goto(BASE + "#composer")
        l("#p-text").fill("Keep this caption while attaching the rotated copy.")
        l("#p-account").select_option("@fictional_rotator")
        p.goto(BASE + "#library")
        row(ROTATED).get_by_role("button", name="Use in Compose").click()
        expect(l("#s-composer")).to_be_visible(timeout=30000)
        expect(l("#p-text")).to_have_value("Keep this caption while attaching the rotated copy.")
        expect(l("#p-account")).to_have_value("@fictional_rotator")
        expect(l("#attached-media")).to_contain_text(ROTATED)
        assert download(l("#media-download-original")) == (ROTATED, derivative)
        assert p.evaluate("JSON.parse(localStorage.getItem('sm-posts') || '[]').length") == 0
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if width == 390:
            # Real JPEG EXIF orientation and actual animated PNG. No synthetic
            # metadata can turn a saved thumbnail into an editable original.
            jpeg, animated, wide = BytesIO(), BytesIO(), BytesIO()
            exif = Image.Exif()
            exif[274] = 6
            image.convert("RGB").save(jpeg, format="JPEG", exif=exif)
            image.save(animated, format="PNG", save_all=True,
                       append_images=[Image.new("RGBA", image.size, "white")], duration=100)
            Image.new("RGB", (4097, 2), "red").save(wide, format="PNG")
            assert b"acTL" in animated.getvalue()
            p.goto(BASE + "#library")
            l("#lib-upload-input").set_input_files([
                {"name":"reference.jpg","mimeType":"image/jpeg","buffer":jpeg.getvalue()},
                {"name":"animated.png","mimeType":"image/png","buffer":animated.getvalue()},
                {"name":"too-wide.png","mimeType":"image/png","buffer":wide.getvalue()},
            ])
            expect(row("too-wide.png")).to_be_visible(timeout=30000)
            row("reference.jpg").get_by_role("button", name="Rotate photo reference.jpg").click()
            expect(state).to_contain_text("8 × 12", timeout=30000)
            left.click()
            expect(state).to_contain_text("12 × 8")
            save.click()
            expect(dialog).not_to_be_visible(timeout=30000)
            assert download(row("reference.jpg").get_by_role("button", name="Download original"))[1] == jpeg.getvalue()
            _, jpeg_copy = download(row("reference-rotated-270.png").get_by_role("button", name="Download original"))
            with Image.open(BytesIO(jpeg_copy)) as out:
                assert out.size == (12, 8) and out.format == "PNG"
            for name, reason in [("animated.png", "static PNG or JPEG"), ("too-wide.png", "4,096 pixels per side")]:
                row(name).get_by_role("button", name="Rotate photo " + name, exact=True).click()
                expect(state).to_contain_text(reason, timeout=30000)
                expect(save).to_be_disabled()
                dialog.get_by_role("button", name="Cancel").click()
            p.evaluate("""async () => {
              const asset=JSON.parse(localStorage.getItem("sm-media-library")).find(item=>item.name==="reference.jpg");
              const db=await new Promise((resolve,reject)=>{
                const req=indexedDB.open("omnisocial-media-v1");
                req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
              });
              await new Promise((resolve,reject)=>{
                const tx=db.transaction("blobs","readwrite");
                tx.objectStore("blobs").delete(asset.assetId);
                tx.oncomplete=resolve;tx.onerror=reject;
              });
              db.close();
            }""")
            row("reference.jpg").get_by_role("button", name="Rotate photo reference.jpg").click()
            expect(state).to_contain_text("original isn't saved", timeout=30000)
            expect(save).to_be_disabled()
            dialog.get_by_role("button", name="Cancel").click()
            expect(cards).to_have_count(6)
            print("390px: JPEG EXIF orientation, APNG/dimension refusal and no fallback to a missing original's thumbnail", flush=True)
        assert not outside and not [e for e in errors if not ("serviceWorker" in e and "sandboxed" in e)], (outside, errors)
        print(f"{width}px: original/copy pixels, Cancel/focus, failed metadata retry, reload, and exact copy bytes in Compose", flush=True)
        ctx.close()
    browser.close()
