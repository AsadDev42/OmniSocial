"""Trace the public WhatsApp Help to local practice and the live setup boundary."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://whatsapp-help.test/OmniSocial/"
HELP = BASE + "help.html"


def exercise(browser, width):
    touch = width == 320
    unexpected = []
    ctx = browser.new_context(viewport={"width": width, "height": 900}, has_touch=touch,
                              is_mobile=touch, reduced_motion="reduce", service_workers="block")

    def serve(route):
        req = route.request
        path = urlsplit(req.url).path
        if not req.url.startswith(BASE) or req.method != "GET" or path.startswith("/OmniSocial/api/"):
            unexpected.append(req.url)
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
        assert page.goto(BASE + "website/faq.html", wait_until="domcontentloaded").ok
        activate(page.locator("footer").get_by_role("link", name="Help center", exact=True))
        expect(page).to_have_url(HELP)
        activate(page.get_by_role("navigation", name="Other help topics").get_by_role("link", name="WhatsApp", exact=True))
        expect(page).to_have_url(HELP + "#whatsapp")
        guide = page.get_by_role("region", name="WhatsApp messages")
        expect(guide.get_by_role("link", name="Open WhatsApp", exact=True)).to_have_count(1)
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), width
        expect(guide.get_by_role("link", name="Open WhatsApp", exact=True)).to_be_in_viewport()
        words = guide.inner_text()
        activate(guide.get_by_role("link", name="Open WhatsApp", exact=True))
        expect(page).to_have_url(BASE + "index.html#whatsapp")
        expect(page.get_by_role("button", name="Sign in or create account", exact=True)).to_be_visible(timeout=12000)
        activate(page.get_by_role("button", name="Plan on this device", exact=True))
        screen = page.locator("#s-whatsapp.active")
        expect(screen).to_be_visible()
        expect(screen.locator("#wa-inbox-status")).to_contain_text("cannot send messages")
        expect(screen.locator("#wa-inbox-grid")).to_be_hidden()
        assert all(s in words for s in (
            "Use local planner", "Try local practice", "fictional conversations",
            "workspace server", "bound to that workspace", "verified WhatsApp Business number",
            "does not connect the inbox", "A test reply is not proof of delivery",
        )), ("Public Help does not distinguish the actual local and live routes", words)
        practice = screen.get_by_role("button", name="Try local practice", exact=True)
        activate(practice)
        expect(screen.locator("#wa-inbox-title")).to_have_text("Local WhatsApp inbox")
        expect(screen.locator("#wa-inbox-status")).to_contain_text("Nothing is sent to WhatsApp")
        activate(screen.get_by_role("button", name="Exit local practice", exact=True))
        expect(screen.locator("#wa-inbox-grid")).to_be_hidden()
        activate(screen.locator("#wa-companion > summary"))
        expect(screen.locator("#wa-status")).to_contain_text("Status not checked")
        expect(screen.locator("#wa-setup-guide")).to_contain_text("bind the companion installation to the selected workspace")
        activate(screen.get_by_role("button", name="Open sign-in settings", exact=True))
        expect(page).to_have_url(BASE + "index.html#settings")
        expect(page.get_by_label("Backend address", exact=True)).to_be_visible()
        assert not unexpected, unexpected
        print(f"{width}px: public Help → WhatsApp gates → fictional local practice → separate companion setup and sign-in; zero API/outside requests")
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
