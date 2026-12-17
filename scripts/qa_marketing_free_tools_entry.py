"""Public Resources/Menu → canonical free tools → local campaign link."""
import os
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://visitor-tools.test/OmniSocial/"
WEB = BASE + "website/"
PAGES = sorted((ROOT / "website").glob("*.html"))

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width, theme in ((320, "light"), (861, "dark"), (1440, "light")):
        touch = width == 320
        context = browser.new_context(viewport={"width": width, "height": 820},
                                      is_mobile=touch, has_touch=touch,
                                      color_scheme=theme, reduced_motion="reduce",
                                      permissions=["clipboard-read", "clipboard-write"])
        blocked = []
        def serve(route):
            request = route.request
            if not request.url.startswith(BASE) or request.method != "GET":
                blocked.append(request.url)
                return route.abort()
            path = (ROOT / urlsplit(request.url).path.removeprefix("/OmniSocial/")).resolve()
            if path.is_dir():
                path /= "index.html"
            return route.fulfill(path=path) if path.is_relative_to(ROOT) and path.is_file() else route.fulfill(status=404)
        context.route("**/*", serve)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))

        def activate(target):
            expect(target).to_be_visible()
            if touch:
                target.tap()
            else:
                target.focus()
                expect(target).to_be_focused()
                page.keyboard.press("Enter")

        def find_tools_entry():
            nav = page.get_by_role("navigation", name="Website", exact=True)
            mobile = nav.locator(".mobile-menu summary")
            switch = mobile if mobile.is_visible() else nav.locator(".site-dropdown summary")
            activate(switch)
            link = nav.get_by_role("link", name="Free tools", exact=True)
            expect(link).to_have_count(1)
            expect(link).to_have_attribute("href", "tools/")
            expect(link).to_be_visible()
            bounds = link.bounding_box()
            assert bounds["height"] >= 40, (width, bounds)
            assert 0 <= bounds["x"] and bounds["x"] + bounds["width"] <= width, (width, bounds)
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            return link

        # The same route is present in both responsive representations on every
        # marketing page. Exercise that visible entry point instead of using the URL.
        for file in PAGES:
            page.goto(WEB if file.name == "index.html" else WEB + file.name)
            find_tools_entry()

        page.goto(WEB)
        activate(find_tools_entry())
        expect(page).to_have_url(WEB + "tools/")
        expect(page.locator('link[rel="canonical"]')).to_have_attribute(
            "href", "https://asaddev42.github.io/OmniSocial/website/tools/")
        activate(page.get_by_role("link", name="Build UTM links", exact=True))
        expect(page).to_have_url(WEB + "tools/utm-builder.html")
        page.locator("#utm-url").fill("https://example.test/launch?ref=menu#details")
        page.locator("#utm-source").fill("Instagram")
        page.locator("#utm-medium").fill("Social")
        page.locator("#utm-campaign").fill("Winter Launch")
        page.locator("#utm-content").fill("")
        expect(page.locator("#utm-output")).to_contain_text("utm_campaign=winter_launch")
        result = page.locator("#utm-open-link").get_attribute("href")
        parsed = urlsplit(result)
        assert parsed.netloc == "example.test" and parsed.fragment == "details"
        assert parse_qs(parsed.query) == {
            "ref": ["menu"], "utm_source": ["instagram"], "utm_medium": ["social"],
            "utm_campaign": ["winter_launch"]
        }, result
        activate(page.get_by_role("button", name="Copy UTM URL", exact=True))
        expect(page.locator("#utm-copy-btn")).to_have_text("Copied")
        assert page.evaluate("navigator.clipboard.readText()") == result
        assert not errors and not blocked, (errors, blocked)
        print(f"{width}px: 10 usable marketing menu entries; Home → Free tools → copied exact URL, no destination fetch", flush=True)
        context.close()
    browser.close()
