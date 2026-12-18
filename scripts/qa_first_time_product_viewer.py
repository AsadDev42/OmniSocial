"""Verify the landing-page composer handoff without real accounts or publishing."""
import os
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://omni-handoff.test"


def serve_assets(route):
    url = urlparse(route.request.url)
    if url.netloc != "omni-handoff.test":
        return route.abort()
    path = url.path.removeprefix("/OmniSocial/").strip("/")
    asset = (ROOT / path).resolve()
    if not asset.is_relative_to(ROOT):
        return route.fulfill(status=404, body="")
    if asset.is_dir():
        asset /= "index.html"
    if asset.is_file():
        return route.fulfill(path=asset)
    return route.fulfill(status=404, body="")


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.getenv("CHROMIUM_PATH"),
        headless=True,
        args=["--no-sandbox"],
    )
    for width in (390, 1440):
        context = browser.new_context(viewport={"width": width, "height": 900})
        context.route("**/*", serve_assets)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(f"{ORIGIN}/OmniSocial/website/")
        expect(page.locator("html")).to_have_attribute("lang", "en")
        expect(page.get_by_role("heading", level=1)).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), width

        if width < 520:
            menu = page.locator(".mobile-menu")
            menu.locator("summary").click()
            expect(menu.get_by_role("link", name="Features")).to_be_visible()
            expect(menu.get_by_role("link", name="Help")).to_be_visible()
            expect(page.locator("header").get_by_role("link", name="Sign in")).to_be_visible()
            menu.get_by_role("link", name="Features").click()
            expect(page.get_by_role("heading", name="Plan posts and follow up")).to_be_visible()
            assert urlparse(page.url).path.endswith("/website/features.html")
            page.goto(f"{ORIGIN}/OmniSocial/website/")
        page.locator("#tab-calendar").click()
        expect(page.locator("#panel-calendar")).to_be_visible()
        page.keyboard.press("ArrowRight")
        expect(page.locator("#panel-outreach")).to_be_visible()

        page.locator("#try-platform").select_option("Instagram")
        page.locator("#try-text").fill("A studio update for next week")
        page.locator("#try-media").fill("not a web address")
        page.locator("#try-comment").fill("#studio")
        submit = page.locator("#try-form button[type=submit]")
        submit.click()
        expect(page.locator("#try-count")).to_contain_text("does not look like a web link")
        page.locator("#try-media").fill("example.invalid/clip")
        submit.click()
        expect(page.locator("#entry-manual")).to_be_visible()
        page.locator("#entry-manual").click()
        expect(page.locator("#p-text")).to_be_visible()
        expect(page.locator("#p-text")).to_have_value("A studio update for next week")
        expect(page.locator("#p-comment")).to_have_value("#studio")
        expect(page.locator("#p-media")).to_have_value("https://example.invalid/clip")
        assert urlparse(page.url).query == ""
        before_account = page.locator('#p-account').input_value()
        page.locator('#composer-add-account').click()
        picker = page.locator('#ask-select')
        expect(picker).to_be_focused()
        expect(picker).to_have_value(page.locator('#p-platform').input_value())
        picker.select_option('Tumblr')
        page.keyboard.press('Escape')
        expect(page.locator('#ask-dialog')).to_be_hidden()
        expect(page.locator('#p-account')).to_have_value(before_account)
        expect(page.locator('#p-text')).to_have_value('A studio update for next week')
        page.locator('#composer-add-account').click()
        page.locator('#ask-ok').click()
        expect(picker).to_be_hidden()
        page.locator('#ask-input').fill('@pass43demo')
        page.locator('#ask-ok').click()
        expect(page.locator('#p-account')).to_have_value('@pass43demo')
        expect(page.locator('#toast')).to_contain_text('not connected to a provider')
        page.locator('#add-post-btn').click()
        expect(page.locator('#toast')).to_contain_text('Added to queue')
        page.goto(f"{ORIGIN}/OmniSocial/index.html#queue")
        page.reload()
        if width<500 and not page.locator('#q-search').is_visible(): page.locator('#q-filter-toggle').click()
        page.locator('#q-search').fill('A studio update for next week')
        item=page.locator('#posts .item')
        expect(item).to_have_count(1)
        expect(item).to_contain_text('A studio update for next week')
        expect(item).to_contain_text('@pass43demo')
        page.goto(f"{ORIGIN}/OmniSocial/website/")
        page.locator('.home-intro').get_by_role('link',name='Start planning free',exact=True).first.click()
        expect(page.locator('#s-dashboard')).to_be_visible()
        expect(page.locator('#sync-line')).to_have_attribute('aria-label', 'Local mode. Data stays in this browser.')
        assert not errors, errors
        print(width,'PASS public CTA local mode, preview transfer, exact added unconnected account, draft saved and exact Queue search after reload',flush=True)
        context.close()
