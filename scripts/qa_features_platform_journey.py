"""Home proof -> Features -> Platforms -> local Instagram preview/draft, no provider."""
from pathlib import Path
from urllib.parse import urljoin, urlsplit
import os
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://omni-features-platforms.test/OmniSocial/"
EXAMPLE = "A frame from the clay collection, ready to plan."

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width, theme in ((320, "dark"), (390, "light"), (1440, "dark")):
        touch = width < 600
        context = browser.new_context(viewport={"width": width, "height": 910},
                                      has_touch=touch, is_mobile=touch, reduced_motion="reduce", color_scheme=theme)
        blocked = []
        def serve(route):
            r = route.request
            if not r.url.startswith(BASE) or r.method != "GET" or "/api/" in r.url:
                blocked.append(r.url)
                return route.abort()
            path = (ROOT / urlsplit(r.url).path.removeprefix("/OmniSocial/")).resolve()
            if path.is_dir():
                path /= "index.html"
            return route.fulfill(path=path) if path.is_relative_to(ROOT) and path.is_file() else route.fulfill(status=404)
        context.route("**/*", serve)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        def hit(target):
            expect(target).to_be_visible()
            if touch:
                target.tap()
            else:
                target.focus()
                expect(target).to_be_focused()
                page.keyboard.press("Enter")
        def assert_links(loc):
            for href in loc.evaluate_all("links => links.map(link => link.getAttribute('href'))"):
                link = urlsplit(urljoin(page.url, href))
                if not link.geturl().startswith(BASE):
                    continue
                path = ROOT / link.path.removeprefix("/OmniSocial/")
                if path.is_dir():
                    path /= "index.html"
                assert path.is_file(), (width, page.url, href)
                # App hash routers are exercised via exact clicks, not raw id existence.
                if link.fragment and path.parent == ROOT / "website" and link.fragment != "try-form":
                    assert f'id="{link.fragment}"' in path.read_text(), (width, page.url, href)
        page.goto(BASE + "website/")
        hit(page.get_by_role("group", name="Choose a product screenshot").get_by_role("button", name="Compose", exact=True))
        hit(page.get_by_role("link", name="See the Compose workflow", exact=True))
        expect(page).to_have_url(BASE + "website/features.html#features")
        expect(page.get_by_role("heading", name="Write a post and pick a date")).to_be_visible()
        assert_links(page.locator("main a[href]"))
        jobs = page.get_by_role("navigation", name="Feature jobs", exact=True)
        if touch:
            hit(jobs.locator("summary"))
        hit(jobs.get_by_role("link", name="Log replies and follow-ups", exact=True))
        expect(page).to_have_url(BASE + "website/features.html#replies")
        expect(page.locator("#replies")).to_contain_text("doesn’t fetch chats")
        expect(page.locator("#replies")).to_contain_text("authorized Meta business number")
        page.go_back()
        expect(page.get_by_role("heading", name="Write a post and pick a date")).to_be_visible()
        expect(page.get_by_role("link", name="Open Compose", exact=True)).to_be_visible()
        desktop_nav = page.get_by_role("navigation", name="Website", exact=True)
        if touch:
            hit(desktop_nav.locator(".mobile-menu summary"))
        hit(desktop_nav.get_by_role("link", name="Platforms", exact=True))
        expect(page).to_have_url(BASE + "website/platforms.html")
        expect(page.get_by_role("heading", name="Social platforms")).to_be_visible()
        assert_links(page.locator("main a[href]"))

        filter_box = page.locator("#delivery-filter")
        search = page.locator("#find-platform")
        count = page.locator("#destination-count")
        expect(count).to_have_text("19 of 19 destinations")
        # Reproduce the old misconception before requiring the fixed option.
        if filter_box.locator('option[value="local"]').count() == 0:
            filter_box.select_option("manual")
            search.fill("Instagram")
            expect(count).to_have_text("No matches")
            raise AssertionError(f"{width}px: old ‘Manual by default’ filter hid local Instagram")
        filter_box.select_option("local")
        expect(count).to_have_text("18 of 19 destinations")
        expect(page.get_by_role("link", name="Messaging workspace", exact=True)).to_be_hidden()
        search.fill("Instagram")
        expect(count).to_have_text("1 of 19 destinations")
        expect(page.locator(".platform-row:visible")).to_contain_text("Manual or verified provider")
        hit(page.get_by_role("link", name="Preview caption for Instagram", exact=True))
        expect(page).to_have_url(BASE + "website/?preview=Instagram#try-form")
        expect(page.locator("#try-platform")).to_have_value("Instagram")
        page.locator("#try-text").fill(EXAMPLE)
        expect(page.locator("#try-card")).to_contain_text(EXAMPLE)
        hit(page.get_by_role("button", name="Continue in OmniSocial"))
        expect(page).to_have_url(BASE + "index.html#composer")
        hit(page.locator("#entry-manual"))
        expect(page.locator("#p-text")).to_have_value(EXAMPLE)
        expect(page.locator("#p-platform")).to_have_value("Instagram")
        hit(page.locator("#composer-add-account"))
        hit(page.locator("#ask-ok"))
        page.locator("#ask-input").fill("@platform_flow_example")
        hit(page.locator("#ask-ok"))
        expect(page.locator("#p-account")).to_have_value("@platform_flow_example")
        expect(page.locator("#toast")).to_contain_text("not connected to a provider")
        hit(page.locator("#add-post-btn"))
        expect(page.locator("#toast")).to_contain_text("Added to queue")
        page.goto(BASE + "index.html#queue")
        page.reload()
        expect(page.locator("#posts")).to_contain_text(EXAMPLE)
        expect(page.locator("#posts")).to_contain_text("@platform_flow_example")

        page.goto(BASE + "website/platforms.html")
        filter_box.select_option("manual")
        expect(count).to_have_text("3 of 19 destinations")
        expect(filter_box.locator("option:checked")).to_have_text("Manual handoff recommended")
        hit(page.get_by_role("button", name="Clear filters", exact=True))
        expect(search).to_be_focused()
        search.fill("WhatsApp")
        expect(count).to_have_text("1 of 19 destinations")
        expect(page.locator(".platform-row:visible")).to_contain_text("Not a feed post")
        expect(page.locator(".platform-row:visible")).to_contain_text("authorized Meta business number")
        expect(page.get_by_role("link", name="Preview caption for WhatsApp Business")).to_have_count(0)
        hit(page.get_by_role("link", name="Messaging workspace", exact=True))
        expect(page).to_have_url(BASE + "index.html#whatsapp")
        assert not blocked and not errors, (blocked, errors)
        print(f"{width}px {theme}: Home proof→Features/back→Platforms local filter→Instagram draft, queue+reload; separate WhatsApp route; no external traffic", flush=True)
        context.close()
    browser.close()
