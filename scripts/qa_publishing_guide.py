"""Follow the public Publishing guide to a real local Ready post and its handoff."""
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8787/OmniSocial/"
GUIDE = BASE + "website/publishing.html"
CAPTION = "Synthetic Publishing guide test, never sent."
COMMENT = "Synthetic first comment."
ACCOUNT = "@publishing_guide_test"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, theme in ((320, "dark"), (390, "light"), (1440, "dark")):
        phone = width < 500
        context = browser.new_context(viewport={"width": width, "height": 740}, is_mobile=phone,
                                      has_touch=phone, color_scheme=theme, reduced_motion="reduce",
                                      permissions=["clipboard-read", "clipboard-write"])
        problems = []

        def serve(route):
            request = route.request
            path = urlsplit(request.url).path
            if not request.url.startswith(BASE) or request.method != "GET" or "/api/" in path:
                problems.append(request.url)
                return route.abort()
            asset = (ROOT / path.removeprefix("/OmniSocial/")).resolve()
            if asset.is_dir():
                asset /= "index.html"
            if not asset.is_relative_to(ROOT) or not asset.is_file():
                problems.append(str(asset))
                return route.fulfill(status=404)
            return route.fulfill(path=asset)

        context.route("**/*", serve)
        page = context.new_page()
        page.on("pageerror", lambda error: problems.append(str(error)))
        page.set_default_timeout(6000)
        page.clock.set_fixed_time(datetime(2026, 12, 16, 12, tzinfo=timezone.utc))
        l = page.locator

        def hit(control):
            control.tap() if phone else control.press("Enter")

        page.goto(BASE + "website/")
        header = page.get_by_role("navigation", name="Website")
        if phone:
            hit(header.locator(".mobile-menu summary"))
        hit(header.get_by_role("link", name="Publishing guide", exact=True))
        expect(page).to_have_url(GUIDE)
        main = l("main")
        chapters = main.get_by_role("navigation", name="On this page")
        for label in ("Publish by hand", "Provider setup"):
            expect(chapters.get_by_role("link", name=label)).to_be_in_viewport()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        shot = main.locator("img[src='screens/queue.webp']")
        assert shot.evaluate("img => img.decode().then(() => img.naturalWidth)") == 1280
        hit(chapters.get_by_role("link", name="Provider setup"))
        expect(page).to_have_url(GUIDE+"#mcp")
        expect(l("#mcp")).to_be_focused()
        expect(l("#mcp")).to_contain_text("configured backend")
        expect(l("#mcp")).to_contain_text("not verified a live publishing account")
        hit(chapters.get_by_role("link", name="Publish by hand"))
        expect(page).to_have_url(GUIDE+"#manual-first")
        expect(l("#manual-first")).to_be_focused()
        expect(main.get_by_role("link", name="Open Compose")).to_be_in_viewport()
        hit(main.get_by_role("link", name="Open Compose"))
        expect(page).to_have_url(BASE+"index.html#composer")
        hit(l("#entry-manual"))
        l("#p-platform").select_option("Instagram")
        hit(l("#composer-add-account"))
        hit(l("#ask-ok"))
        l("#ask-input").fill(ACCOUNT)
        hit(l("#ask-ok"))
        expect(l("#p-account")).to_have_value(ACCOUNT)
        expect(l("#toast")).to_contain_text("not connected to a provider")
        l("#p-text").fill(CAPTION)
        l("#p-comment").fill(COMMENT)
        if width == 390:
            # The documented route for an existing Draft uses Edit, not status cycling.
            hit(l("#add-post-btn"))
            expect(l("#toast")).to_contain_text("Added to queue")
            page.go_back()
            expect(page).to_have_url(GUIDE+"#manual-first")
            hit(main.get_by_role("link", name="Open Queue"))
            expect(page).to_have_url(BASE+"index.html#queue")
            draft = l("#posts .item").filter(has_text=CAPTION)
            expect(draft.get_by_role("button", name="Mark as posted", exact=True)).to_have_count(0)
            hit(draft.get_by_role("button", name="Edit", exact=True))
            expect(l("#p-text")).to_have_value(CAPTION)

        l("#p-date").fill("2026-12-16")
        l("#p-time").fill("20:00")
        l("#p-tz").select_option("Asia/Karachi")
        l("#p-status").select_option("ready")
        hit(l("#add-post-btn"))
        expect(l("#toast")).to_contain_text("Post updated" if width == 390 else "Added to queue")
        page.goto(GUIDE+"#manual-first")
        hit(main.get_by_role("link", name="Open Queue"))
        expect(page).to_have_url(BASE+"index.html#queue")
        page.reload()
        row = l("#posts .item").filter(has_text=CAPTION)
        expect(row).to_have_count(1)
        expect(row.locator(".badge.ready")).to_have_text("Ready")
        expect(row).to_contain_text(ACCOUNT)
        hit(row.get_by_role("button", name="Copy caption", exact=True))
        assert page.evaluate("navigator.clipboard.readText()") == CAPTION
        hit(row.get_by_role("button", name="Copy first comment", exact=True))
        assert page.evaluate("navigator.clipboard.readText()") == COMMENT

        mark = row.get_by_role("button", name="Mark as posted", exact=True)
        hit(mark)
        expect(l("#toast")).to_contain_text("future time")
        expect(row.locator(".badge.ready")).to_have_text("Ready")
        # Simulate the time passing and the user confirming a fictional publication.
        # No real network action occurs.
        page.clock.set_fixed_time(datetime(2026, 12, 16, 16, tzinfo=timezone.utc))
        hit(mark)
        expect(l("#ask-msg")).to_contain_text("already been published on Instagram")
        expect(l("#ask-msg")).to_contain_text("only records the status")
        expect(l("#ask-cancel")).to_be_focused()
        hit(l("#ask-cancel"))
        expect(row.locator(".badge.ready")).to_have_text("Ready")
        hit(mark)
        hit(l("#ask-ok"))
        page.reload()
        expect(row.locator(".badge.posted")).to_have_text("Posted · recorded locally")
        assert not problems, problems
        print(width, theme, "guide anchors, fresh account, Ready, exact clipboard, future guard, local confirmation and reload")
        context.close()
    browser.close()
