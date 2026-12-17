"""Verify a visitor reaches the correct direct setup without credentials or provider traffic."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://asaddev42.github.io"
BASE_PATH = "/OmniSocial/"
BASE = ORIGIN + BASE_PATH
DIRECT_GUIDE = BASE + "website/publishing.html#direct-connect"
OUTSIDE = []
API = []


def route(request):
    dest = urlsplit(request.request.url)
    if dest.netloc != "asaddev42.github.io" or not dest.path.startswith(BASE_PATH):
        OUTSIDE.append(request.request.url)
        return request.abort()
    key = dest.path.removeprefix(BASE_PATH)
    if key == "api" or key.startswith("api/") or request.request.method != "GET":
        API.append(request.request.url)
        return request.abort()
    file = ROOT / key
    if file.is_dir():
        file /= "index.html"
    return request.fulfill(path=file) if file.is_file() else request.fulfill(status=404)


def link(link_or_summary, touch):
    expect(link_or_summary).to_be_visible()
    if touch:
        link_or_summary.tap()
    else:
        link_or_summary.press("Enter")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 861, 1440):
        touch = width < 760
        context = browser.new_context(viewport={"width": width, "height": 900}, has_touch=touch,
                                      service_workers="block")
        context.route("**/*", route)
        page = context.new_page()
        assert page.goto(BASE + "website/").ok
        nav = page.get_by_role("navigation", name="Website")
        menu = nav.locator(".mobile-menu summary")
        if menu.is_visible():
            link(menu, touch)
        link(nav.get_by_role("link", name="Platforms", exact=True), touch)
        page.wait_for_url(BASE + "website/platforms.html")
        page.get_by_role("combobox", name="Planning or delivery").select_option("server")
        expect(page.locator(".platform-row:visible")).to_have_count(7)
        search = page.get_by_role("searchbox", name="Search platforms")
        search.fill("Slack")
        expect(page.locator(".platform-row:visible")).to_have_count(1)
        result = page.get_by_role("region", name="Additional server routes")
        expect(result.get_by_role("heading", name="Slack", exact=True)).to_be_visible()
        setup = result.get_by_role("link", name="Set up a direct channel")
        link(setup, touch)
        page.wait_for_url(DIRECT_GUIDE)
        direct = page.get_by_role("region", name="Set up a direct channel")
        expect(direct).to_contain_text("owner or admin")
        expect(direct).to_contain_text("WordPress and Listmonk can create drafts")
        expect(direct).to_contain_text("not been verified")
        expect(direct.get_by_role("link", name="Publish by hand")).to_have_attribute("href", "#manual-first")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        link(direct.get_by_role("link", name="Open Connections"), touch)
        page.wait_for_url(BASE + "index.html#connect")
        screen = page.locator("#s-connect.active")
        expect(screen.get_by_role("heading", name="Connections", exact=True)).to_be_visible()
        card = screen.locator('[data-channel-id="slack"]')
        expect(card).to_contain_text("Server needed")
        expect(card.get_by_role("button", name="Connect direct")).to_be_enabled()
        # The section's explicit sign-in control is preferable to opening a credentials form signed out.
        signin = screen.locator("#direct-connect-panel").get_by_role("button", name="Sign in in Settings")
        link(signin, touch)
        expect(page.locator("#s-settings.active").get_by_role("heading", name="Account and sync")).to_be_visible()
        assert page.url == BASE + "index.html#settings"
        page.go_back()
        expect(screen).to_be_visible()
        page.go_back()
        page.wait_for_url(DIRECT_GUIDE)
        expect(direct.get_by_role("heading", name="Set up a direct channel")).to_be_visible()
        assert not OUTSIDE and not API, (OUTSIDE, API)
        print(f"{width}px: Home → Slack → exact guide → Connections → Settings → Back, zero external/API calls")
        context.close()

    nojs = browser.new_context(java_script_enabled=False, viewport={"width": 320, "height": 900},
                               service_workers="block", reduced_motion="reduce")
    nojs.route("**/*", route)
    page = nojs.new_page()
    assert page.goto(BASE + "website/platforms.html").ok
    page.get_by_role("navigation", name="On this page").get_by_role(
        "link", name="Additional server routes").click()
    page.wait_for_url("**#server-platforms")
    page.get_by_role("region", name="Additional server routes").get_by_role(
        "link", name="Set up a direct channel").click()
    page.wait_for_url(DIRECT_GUIDE)
    direct = page.get_by_role("region", name="Set up a direct channel")
    expect(direct.get_by_role("link", name="Open Connections")).to_have_attribute("href", "../index.html#connect")
    direct.get_by_role("link", name="Publish by hand").click()
    page.wait_for_url("**#manual-first")
    expect(page.get_by_role("heading", name="Post from the free planner")).to_be_visible()
    assert not OUTSIDE and not API, (OUTSIDE, API)
    nojs.close()
    browser.close()
print("320px without JavaScript: directory anchor, precise setup guide and manual fallback all work")
