"""Verify layout, destinations, rich options, and persistence through the actual Compose route."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

BASE = "http://compose-first.test/OmniSocial/"
ROOT = Path(__file__).resolve().parents[1]
CAPTION = "A caption worth saving"
CHOICES = ["Instagram", "LinkedIn Profile", "X (Twitter)", "TikTok", "YouTube", "Threads"]

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, height in [(320, 568), (390, 844), (843, 615), (1440, 900)]:
        for theme in ["light", "dark"]:
            mobile = width < 500
            ctx = b.new_context(viewport=dict(width=width, height=height), is_mobile=mobile,
                                has_touch=mobile, service_workers="block", reduced_motion="reduce")
            def serve(route):
                req = route.request
                u = urlsplit(req.url)
                if not req.url.startswith(BASE) or req.method != "GET" or "/api/" in u.path:
                    return route.abort()
                f = ROOT / u.path.removeprefix("/OmniSocial/")
                if f.is_dir():
                    f /= "index.html"
                return route.fulfill(path=f) if f.is_file() else route.fulfill(status=404)
            ctx.route("**/*", serve)
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(BASE)
            page.evaluate("(theme) => { localStorage.setItem('sm-theme', theme); localStorage.setItem('sm-theme-version', '2'); }", theme)
            page.reload()
            page.locator("#entry-manual").click()
            page.evaluate("location.hash='#composer'")
            loc = page.locator
            caption = loc("#p-text")
            expect(caption).to_be_visible()
            expect(loc("#p-platform")).to_have_value("Instagram")
            p_box = loc("#p-platform").bounding_box()
            c_box = caption.bounding_box()
            bottom = loc("#bottomnav").bounding_box()
            assert p_box["y"] < c_box["y"], (width, theme, p_box, c_box)
            assert c_box["y"] + 20 < (bottom["y"] if bottom else height), (width, theme, c_box, bottom)
            actual_theme = page.locator("html").get_attribute("data-theme")
            assert actual_theme == theme, (theme, actual_theme)
            expect(loc("#s-composer .composer-main")).to_have_css("border-top-width", "0px")
            expect(loc("#s-composer .composer-quick-platforms")).to_have_count(0)
            for destination in CHOICES:
                expect(loc("#p-platform").locator("option", has_text=destination).first).to_be_attached()
            format_bar = loc("#cr-format-bar")
            assert format_bar.bounding_box()["y"] > c_box["y"]
            assert caption.evaluate("el => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.left + 25, r.top + 20) === el; }")
            caption.click(position=dict(x=25, y=20))
            expect(caption).to_be_focused()
            caption.fill(CAPTION)
            loc("#p-platform").select_option("Threads")
            expect(loc("#pv-who")).to_contain_text("Threads")
            expect(loc("#pv-body")).to_contain_text(CAPTION)
            expect(loc("#composer-preview")).to_have_count(1)
            if width < 920:
                assert loc("#composer-preview").bounding_box()["y"] < loc("#composer-media-field").bounding_box()["y"]
            expect(loc("#p-comment")).to_be_hidden()
            expect(loc("#p-date")).to_be_hidden()
            loc("#composer-first-comment summary").click()
            loc("#p-comment").fill("An optional first comment")
            loc("#composer-first-comment summary").click()
            loc("#composer-schedule > summary").click()
            loc("#p-date").fill("2026-12-23")
            loc("#p-time").fill("15:20")
            expect(loc("#composer-schedule-context")).to_contain_text("2026-12-23")
            loc("#composer-schedule > summary").click()
            tools = loc("#s-composer .composer-main > details.composer-tools:not([id])")
            tools.locator("summary").click()
            expect(tools.locator("#composer-copilot-btn")).to_be_visible()
            expect(loc("#s-composer #composer-copilot-btn")).to_have_count(1)
            loc("#composer-copilot-btn").click()
            expect(loc("#copilot-drawer")).to_be_visible()
            page.keyboard.press("Escape")
            expect(loc("#copilot-drawer")).to_be_hidden()
            expect(caption).to_have_value(CAPTION)
            expect(loc("#cr-channel-tabs").get_by_role("tab", name="Threads")).to_be_visible()
            loc("#cr-channel-tabs").get_by_role("tab", name="Threads").click()
            expect(loc("#cr-detached-panel")).to_be_visible()
            page.reload()
            expect(caption).to_have_value(CAPTION)
            expect(loc("#p-platform")).to_have_value("Threads")
            expect(loc("#composer-schedule-context")).to_contain_text("2026-12-23")
            loc("#composer-first-comment summary").click()
            expect(loc("#p-comment")).to_have_value("An optional first comment")
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            assert not errors, errors
            print(width, theme, round(c_box["y"]), "caption in view, full picker, channel controls, local draft reload", flush=True)
            ctx.close()
