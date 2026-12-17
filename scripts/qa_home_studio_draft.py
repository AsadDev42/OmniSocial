"""Exercise actual WebGL spotlight links without replacing the primary draft."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://studio-draft.test/OmniSocial/"
OUTSIDE = []


def serve(route):
    req = route.request
    if not req.url.startswith(BASE) or req.method != "GET":
        OUTSIDE.append(req.url)
        return route.abort()
    path = (ROOT / urlsplit(req.url).path.removeprefix("/OmniSocial/")).resolve()
    if path.is_dir():
        path /= "index.html"
    return route.fulfill(path=path) if path.is_relative_to(ROOT) and path.is_file() else route.fulfill(status=404)


with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM_PATH"),
        args=["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader",
              "--enable-unsafe-swiftshader", "--force-webgl"],
    )
    for width in (1280, 390):
        touch = width < 700
        ctx = browser.new_context(viewport={"width": width, "height": 850}, reduced_motion="reduce",
                                  has_touch=touch, is_mobile=touch, service_workers="block")
        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.set_default_timeout(15000)
        assert page.goto(BASE + "website/", wait_until="domcontentloaded").ok
        stage = page.locator("#studio-3d")
        expect(stage).to_have_attribute("data-webgl-ready", "true", timeout=15000)
        stage_cta = stage.locator("#studio-3d-cta")
        select = page.locator("#try-platform")
        values = {"#try-text": "Draft text must stay through channel preview.",
                  "#try-media": "https://example.test/cover.jpg", "#try-comment": "Draft first comment"}
        for field, value in values.items():
            page.locator(field).fill(value)
        history = page.evaluate("history.length")
        start = page.url
        for index, channel in ((6, "TikTok"), (7, "X (Twitter)"), (12, "Telegram Channel"), (15, "Google Business Profile")):
            chip = stage.locator(f'[data-stage-channel="{index}"]')
            chip.tap() if touch else chip.press("Enter")
            expect(chip).to_have_attribute("aria-pressed", "true")
            stage_cta.tap() if touch else stage_cta.press("Enter")
            expect(select).to_have_value(channel)
            expect(select).to_be_focused()
            for field, value in values.items():
                expect(page.locator(field)).to_have_value(value)
            assert page.evaluate("history.length") == history and page.url == start
        whatsapp = stage.locator('[data-stage-channel="11"]')
        whatsapp.tap() if touch else whatsapp.press("Enter")
        expect(stage_cta).to_have_attribute("href", "../index.html#whatsapp")
        assert not OUTSIDE, OUTSIDE
        print(f"{width}px: actual 3D spotlight switches four feed previews in place; all three fields retained, focus restored and WhatsApp separate")
        ctx.close()
    browser.close()
