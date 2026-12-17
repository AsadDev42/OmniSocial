"""Settings keeps sign-in, time slots and backup usable without exposing destructive actions."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
base = "http://localhost:8972/"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 843, 1440):
        for theme in ("light", "dark"):
            with browser.new_context(viewport={"width": width, "height": 740}, has_touch=width<721,
                                     service_workers="block", accept_downloads=True, reduced_motion="reduce") as ctx:
                outbound = []
                def serve(req):
                    url = urlsplit(req.request.url)
                    if url.netloc != "localhost:8972" or url.path.startswith("/api/"):
                        outbound.append(req.request.url)
                        return req.abort()
                    file = root / (url.path.strip("/") or "index.html")
                    return req.fulfill(path=file) if file.is_file() else req.fulfill(status=404)
                ctx.route("**/*", serve)
                ctx.add_init_script(f"localStorage.setItem('sm-theme-version','2');localStorage.setItem('sm-theme','{theme}');")
                page = ctx.new_page()
                page.set_default_timeout(5000)
                page.goto(base + "#settings")
                if page.locator("#entry-manual").is_visible():
                    page.locator("#entry-manual").click()
                    page.goto(base + "#settings")
                l = page.locator
                expect(l("#s-settings")).to_be_visible()
                expect(l("html")).to_have_attribute("data-theme", theme)
                assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
                expect(l("#be-signin-btn")).to_be_visible()
                expect(l('[data-act="forgotPassword"]')).to_be_hidden()
                expect(l("#reset-data-btn")).to_be_hidden()
                help = l("#settings-account-help summary")
                help.focus(); help.press("Enter")
                expect(l('[data-act="forgotPassword"]')).to_be_visible()
                expect(help).to_be_focused()
                help.press("Enter")
                expect(l('[data-act="resetWithToken"]')).to_be_hidden()
                assert l("#slot-scope").bounding_box()["y"] < l("#notify-state").bounding_box()["y"]
                l("#slot-times").fill("09:30, 16:30")
                l("#slot-save").click()
                page.reload()
                expect(l("#slot-times")).to_have_value("09:30, 16:30")
                with page.expect_download() as downloaded:
                    page.get_by_role("button",name="Export backup",exact=True).click()
                assert isinstance(json.loads(Path(downloaded.value.path()).read_bytes()), dict)
                l("#settings-data-removal summary").click()
                expect(l("#delete-account-btn")).to_be_hidden()
                l("#reset-data-btn").click()
                expect(l("#ask-msg")).to_contain_text("Export a backup first")
                l("#ask-cancel").click()
                expect(l("#slot-times")).to_have_value("09:30, 16:30")
                assert not outbound, outbound
                print(width, theme, "PASS account help, slots save/reload, backup and safe cancel", flush=True)
    browser.close()
