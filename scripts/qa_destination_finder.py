"""Verify the Platforms directory and its private first-draft handoff.

Local checkout fixtures by default. Set OMNI_FINDER_BASE to the public
/OmniSocial/ root for a read-only Pages smoke in isolated browser profiles.
"""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = "https://asaddev42.github.io/OmniSocial/"
BASE = os.getenv("OMNI_FINDER_BASE", "http://directory.test/OmniSocial/")
SITE = BASE + "website/"
GUIDE = SITE + "platforms.html"
assert BASE in (PUBLIC, "http://directory.test/OmniSocial/")


def serve(route):
    if not route.request.url.startswith(BASE) or route.request.method != "GET":
        return route.abort()
    url = urlsplit(route.request.url)
    if "/api/" in url.path:
        return route.abort()
    if BASE == PUBLIC:
        return route.continue_()
    file = (ROOT / url.path.removeprefix("/OmniSocial/")).resolve()
    if file.is_dir():
        file /= "index.html"
    if file.is_relative_to(ROOT) and file.is_file():
        return route.fulfill(path=file)
    return route.fulfill(status=404)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, theme in ((320, "light"), (390, "dark"), (768, "light"), (1440, "light")):
        context = browser.new_context(viewport={"width": width, "height": 860}, color_scheme=theme,
                                      has_touch=width < 500, reduced_motion="reduce", service_workers="block")
        context.route("**/*", serve)
        page = context.new_page()
        page.set_default_timeout(5000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
        page.goto(SITE + "features.html")
        page.locator("main .next-step a").click()
        page.wait_for_url(GUIDE)
        search = page.get_by_label("Search platforms", exact=True)
        delivery = page.locator("#delivery-filter")
        clear = page.get_by_role("button", name="Clear filters")
        names = page.locator("[data-platform]:visible")
        expect(names).to_have_count(37)
        assert search.bounding_box()["y"] < 360, search.bounding_box()
        assert all(box >= 44 for box in page.locator(".platform-action").evaluate_all(
            "(links) => links.map(a => a.getBoundingClientRect().height)"))
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        if width == 1440:
            page.locator(".platform-row").nth(12).scroll_into_view_if_needed()
        search.fill("   fB ")
        assert names.all_text_contents() == ["Facebook Page", "Facebook Group"]
        expect(names.first).to_be_in_viewport()
        delivery.select_option("manual")
        expect(names).to_have_text(["Facebook Group"])
        search.fill("YouTube")
        expect(page.locator("#destination-count")).to_have_text("No matches")
        expect(page.locator("#no-destinations")).to_be_visible()
        clear.focus()
        page.keyboard.press("Enter")
        expect(search).to_be_focused()
        expect(names).to_have_count(37)
        search.fill("Slack")
        expect(names).to_have_text(["Slack"])
        expect(page.locator(".platform-row:visible")).to_contain_text("incoming webhook")
        expect(page.locator(".platform-action:visible")).to_have_count(0)
        search.fill("Listmonk")
        expect(page.locator(".platform-row:visible")).to_contain_text("campaign draft, not a newsletter send")
        delivery.select_option("catalog")
        search.fill("Twitch")
        expect(names).to_have_text(["Twitch"])
        expect(page.locator(".platform-row:visible")).to_contain_text("No scheduled posting route")
        expect(page.locator(".platform-action:visible")).to_have_count(0)
        search.fill("gbp")
        delivery.select_option("")
        expect(names).to_have_text(["Google Business Profile"])
        clear.click()
        for route, total in (("provider", 11), ("connector", 4), ("manual", 3), ("server", 7), ("catalog", 11), ("messaging", 1)):
            delivery.select_option(route)
            expect(names).to_have_count(total)
        expect(names).to_have_text(["WhatsApp Business"])
        expect(page.locator(".platform-action:visible")).to_have_count(1)
        page.get_by_role("link", name="Messaging workspace").click()
        page.wait_for_url(BASE + "index.html#whatsapp")
        assert not page.evaluate("sessionStorage.getItem('sm-try-caption')")
        page.goto(GUIDE)
        page.get_by_role("link", name="set up delivery").click()
        expect(page.locator("#delivery-setup")).to_be_in_viewport()
        page.get_by_role("link", name="Read the setup and fallback steps").click()
        expect(page.get_by_role("heading", name="Optional publishing setup")).to_be_visible()
        page.goto(GUIDE)
        # Exercise every name, including spaces, parentheses and two LinkedIn account types.
        delivery.select_option("local")
        labels = names.all_text_contents()
        assert len(labels) == len(set(labels)) == 18
        for label in labels:
            delivery.select_option("local")
            search.fill(label)
            expect(names).to_have_text([label])
            page.locator(".platform-action:visible").click()
            expect(page.locator("#try-platform")).to_have_value(label)
            expect(page.locator("#try-card .pv-platform")).to_have_text(label)
            expect(page.locator("#try-platform")).to_be_in_viewport()
            if label == "YouTube":
                expect(page.locator("#try-limit-note")).to_contain_text("description")
            assert not page.evaluate("sessionStorage.getItem('sm-try-caption')")
            if label == "YouTube":
                page.go_back()
                expect(search).to_have_value(label)
                expect(names).to_have_text([label])
            else:
                page.goto(GUIDE)
        search.fill("Facebook Group")
        page.get_by_role("link", name="Preview caption for Facebook Group").click()
        page.locator("#try-text").fill("Synthetic first post for the group")
        page.locator("#try-comment").fill("Synthetic first comment")
        page.locator("#try-media").fill("https://example.test/clip.mp4")
        page.get_by_role("button", name="Continue in OmniSocial").click()
        page.wait_for_url(BASE + "index.html#composer")
        page.locator("#entry-manual").click()
        for key, value in (("platform", "Facebook Group"), ("text", "Synthetic first post for the group"),
                           ("comment", "Synthetic first comment"), ("media", "https://example.test/clip.mp4")):
            expect(page.locator("#p-" + key)).to_have_value(value)
        assert not urlsplit(page.url).query
        assert not page.evaluate("sessionStorage.getItem('sm-try-caption')")
        assert not errors, errors
        print(width, theme, "37 destinations, filters/reset, 18 previews, separate WhatsApp route, setup guide,"
              " exact Facebook Group → Compose", flush=True)
        context.close()

    context = browser.new_context(java_script_enabled=False, viewport={"width": 320, "height": 720})
    context.route("**/*", serve)
    page = context.new_page()
    page.goto(GUIDE)
    expect(page.locator("#platform-finder")).to_be_hidden()
    expect(page.locator("[data-platform]:visible")).to_have_count(37)
    page.get_by_role("link", name="Manual and messaging").click()
    expect(page.locator("#manual-platforms")).to_be_in_viewport()
    setup = page.get_by_role("link", name="Read the setup and fallback steps")
    setup.focus()
    page.keyboard.press("Enter")
    expect(page.get_by_role("heading", name="How publishing works")).to_be_visible()
    print("No JS: all 37 rows, chapter link and setup guide available")
    browser.close()
