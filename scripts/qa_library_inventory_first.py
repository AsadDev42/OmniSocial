"""Library-first order, real browser uploads and scopes, and tool accessibility."""
import base64
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8981/"
PIXEL = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2QAAAAASUVORK5CYII=")

with sync_playwright() as play:
    browser = play.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 843, 1440):
        for theme in ("light", "dark"):
            ctx = browser.new_context(viewport={"width": width, "height": 760}, has_touch=width < 500,
                                      is_mobile=width < 500, service_workers="block", reduced_motion="reduce")
            requests = []
            def serve(route):
                url = urlsplit(route.request.url)
                if url.netloc != "localhost:8981" or url.path.startswith("/api/"):
                    requests.append(route.request.url)
                    return route.abort()
                file = ROOT / (url.path.strip("/") or "index.html")
                return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
            ctx.route("**/*", serve)
            ctx.add_init_script(f"""if(window===top){{
                localStorage.setItem('sm-theme-version','2');
                localStorage.setItem('sm-theme','{theme}');
            }}""")
            page = ctx.new_page()
            page.set_default_timeout(8500)
            page.goto(ORIGIN + "#library")
            if page.locator("#entry-manual").is_visible():
                page.locator("#entry-manual").click()
                page.goto(ORIGIN + "#library")
            el = page.locator
            root = el("#media-studio-root")
            tool = root.get_by_role("combobox", name="Media Studio tools")
            upload = root.get_by_role("button", name="Upload files", exact=True)
            expect(el("html")).to_have_attribute("data-theme", theme)
            expect(upload).to_be_visible()
            assert upload.bounding_box()["y"] < 430, upload.bounding_box()
            assert el("#ms-lib-search").bounding_box()["y"] < 530
            assert el("#lib-upload-btn").bounding_box()["y"] < el("#lib-search").bounding_box()["y"]
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            options = root.locator("#ms-upload-details")
            expect(root.locator("#ms-lib-alt")).to_be_hidden()
            options.focus()
            options.press("Enter")
            root.locator("#ms-lib-alt").fill("A fictional test image")
            root.locator('input[type="file"]').set_input_files(
                {"name":"studio-pixel.png","mimeType":"image/png","buffer":PIXEL})
            expect(root.get_by_text("studio-pixel.png", exact=True)).to_be_visible()
            expect(root.get_by_role("img", name="A fictional test image", exact=True)).to_be_visible()
            expect(root.locator("#ms-lib-alt")).to_have_value("A fictional test image")
            search = root.get_by_role("searchbox", name="Search Media Library")
            search.fill("not-a-match")
            expect(root.get_by_text("No matching media assets", exact=True)).to_be_visible()
            expect(search).to_be_focused()
            search.fill("")
            expect(root.get_by_text("studio-pixel.png", exact=True)).to_be_visible()
            el("#lib-upload-input").set_input_files(
                {"name":"device-pixel.png","mimeType":"image/png","buffer":PIXEL})
            expect(el("#lib-media-assets").get_by_text("device-pixel.png", exact=True)).to_be_visible()
            expect(root.get_by_text("device-pixel.png", exact=True)).to_have_count(0)
            tool.focus()
            for mode in ("editor", "scrubber", "stock", "library"):
                tool.select_option(mode)
                expect(tool).to_have_value(mode)
                expect(tool).to_be_focused()
            expect(root.get_by_text("studio-pixel.png", exact=True)).to_be_visible()
            expect(el("#lib-search")).to_be_visible()
            expect(el("#ideas-board")).to_be_visible()
            page.reload()
            expect(root.get_by_text("studio-pixel.png", exact=True)).to_be_visible()
            expect(el("#lib-media-assets").get_by_text("device-pixel.png", exact=True)).to_be_visible()
            assert not requests, requests
            print(f"{width}px {theme}: upload-first, independent storage, search, focus and reload", flush=True)
            ctx.close()
    browser.close()
