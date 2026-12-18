"""Verify the public Features review choices without signing in or sending anything."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://client-feedback.test/OmniSocial/"
FEATURES = BASE + "website/features.html"
HELP = BASE + "help.html"


def exercise(browser, width):
    touch = width == 320
    blocked = []
    ctx = browser.new_context(viewport={"width": width, "height": 900}, has_touch=touch,
                              is_mobile=touch, reduced_motion="reduce", service_workers="block")

    def serve(route):
        req = route.request
        path = urlsplit(req.url).path
        if not req.url.startswith(BASE) or req.method != "GET" or path.startswith("/OmniSocial/api/"):
            blocked.append(req.url)
            return route.abort()
        file = (ROOT / path.removeprefix("/OmniSocial/")).resolve()
        if file.is_dir():
            file /= "index.html"
        return route.fulfill(path=file) if file.is_relative_to(ROOT) and file.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    page = ctx.new_page()

    def activate(control):
        expect(control).to_be_visible()
        if touch:
            control.tap()
        else:
            control.scroll_into_view_if_needed()
            control.focus()
            expect(control).to_be_focused()
            page.keyboard.press("Enter")

    try:
        assert page.goto(FEATURES, wait_until="domcontentloaded").ok
        tasks = page.locator(".workflow-nav details")
        if touch:
            activate(tasks.locator("summary"))
        activate(tasks.get_by_role("link", name="Share a draft for review", exact=True))
        expect(page).to_have_url(FEATURES + "#team-work")
        pane = page.locator("#team-work")
        expect(pane).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
        feedback = pane.get_by_role("link", name="Read the client feedback guide", exact=True)
        invite = pane.get_by_role("link", name="Read the team invitation guide", exact=True)
        expect(feedback).to_have_count(1)
        expect(invite).to_have_count(1)
        expect(pane.get_by_role("link").first).to_have_text("Read the client feedback guide")
        activate(feedback)
        expect(page).to_have_url(HELP + "#client-review")
        expect(page.locator("#client-review")).to_be_in_viewport()
        guide = page.get_by_role("region", name="Get feedback on a post")
        expect(guide).to_contain_text("without signing in")
        expect(guide).to_contain_text("Share with client")
        activate(guide.get_by_role("link", name="Open Queue", exact=True))
        expect(page).to_have_url(BASE + "index.html#queue")
        expect(page.get_by_role("button", name="Sign in or create account", exact=True)).to_be_visible(timeout=12000)
        expect(page.get_by_role("button", name="Plan on this device", exact=True)).to_be_visible()
        page.go_back()
        expect(page).to_have_url(HELP + "#client-review")
        page.go_back()
        expect(page).to_have_url(FEATURES + "#team-work")
        activate(invite)
        expect(page).to_have_url(HELP + "#invite-teammate")
        expect(page.get_by_role("region", name="Invite a teammate by email")).to_contain_text(
            "enter the teammate’s email and role")
        assert not blocked, blocked
        print(f"{width}px: client feedback → exact Queue setup, Back, and separate workspace invite")
    finally:
        ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    try:
        for width in (320, 1440):
            exercise(browser, width)
    finally:
        browser.close()
