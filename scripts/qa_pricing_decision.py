"""Exercise the public Price decision and local planner handoff without provider traffic."""
from datetime import datetime, timezone
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "localhost:8762"
BASE = f"http://{HOST}/OmniSocial/"
CAPTION = "Pricing QA: a draft saved locally and copied by hand."

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width, touch, theme in ((320, True, "dark"), (390, True, "light"), (1440, False, "dark")):
        context = browser.new_context(viewport={"width": width, "height": 740},
                                      is_mobile=touch, has_touch=touch, color_scheme=theme,
                                      reduced_motion="reduce",
                                      permissions=["clipboard-read", "clipboard-write"])
        unexpected = []

        def serve(route):
            request = route.request
            url = urlsplit(request.url)
            if (url.netloc != HOST or request.method != "GET" or url.path.startswith("/OmniSocial/api/")
                    or not url.path.startswith("/OmniSocial/")):
                unexpected.append(request.url)
                return route.abort()
            asset = (ROOT / url.path.removeprefix("/OmniSocial/")).resolve()
            if asset.is_relative_to(ROOT) and asset.is_dir():
                asset /= "index.html"
            return route.fulfill(path=asset) if asset.is_relative_to(ROOT) and asset.is_file() else route.fulfill(status=404)

        context.route("**/*", serve)
        page = context.new_page()
        page.set_default_timeout(4500)
        page.clock.set_fixed_time(datetime(2026, 12, 16, 12, tzinfo=timezone.utc))
        page.on("pageerror", lambda error: unexpected.append(str(error)))

        def hit(control):
            if touch:
                control.tap()
            else:
                control.focus()
                expect(control).to_be_focused()
                page.keyboard.press("Enter")

        page.goto(BASE + "website/")
        header = page.get_by_role("navigation", name="Website")
        if touch:
            hit(header.locator(".mobile-menu summary"))
        hit(header.get_by_role("link", name="Compare", exact=True))
        expect(page).to_have_url(BASE + "website/compare.html")
        hit(page.get_by_role("link", name="Try the OmniSocial planner", exact=True))
        expect(page.get_by_role("button", name="Write a draft", exact=True)).to_be_visible()
        expect(page.get_by_role("button", name="Sign in or create account", exact=True)).to_be_visible()
        page.go_back()
        expect(page).to_have_url(BASE + "website/compare.html")
        hit(page.get_by_role("link", name="Compare free plans and trials", exact=True))
        expect(page).to_have_url(BASE + "website/pricing.html#outside-costs")
        # Revisit the pricing introduction without the source fragment on the
        # separate competitor list, just as a visitor can via the site menu.
        page.goto(BASE + "website/pricing.html")
        main = page.locator("main")
        expect(main.get_by_role("heading", level=1)).to_have_text("OmniSocial pricing")
        price = main.get_by_text("$0", exact=True)
        screenshot = main.locator("figure.proof-shot img")
        assert price.bounding_box()["y"] < screenshot.bounding_box()["y"], "Price comes after the screenshot"
        assert price.bounding_box()["y"] < 550, price.bounding_box()
        count = main.locator("#channels")
        prices = main.locator(".amount strong")
        expect(prices).to_have_text(["$0", "$6", "$12"])
        hit(main.get_by_role("button", name="Add channel"))
        expect(prices).to_have_text(["$0", "$12", "$24"])
        hit(main.get_by_role("button", name="Remove channel"))
        hit(main.locator("#yearly"))
        expect(prices).to_have_text(["$0", "$5", "$10"])
        for number, year, month in [
            (10, (600,1200), (60,120)), (11, (640,1240), (64,124)),
            (25, (1200,1800), (120,180)), (26, (1230,1830), (123,183)),
            (50, (1950,2550), (195,255)), (51, (1970,2570), (196,257))
        ]:
            count.fill(str(number))
            for i, total in enumerate(year):
                expect(main.locator(".billing").nth(i+1)).to_contain_text(f"${total:,} yearly")
            hit(main.locator("#monthly"))
            expect(prices).to_have_text(["$0", *[f"${v}" for v in month]])
            hit(main.locator("#yearly"))
        count.fill("0")
        count.blur()
        expect(count).to_have_value("1")
        limits = main.locator("#pricing-connected")
        expect(limits).to_contain_text("your own server")
        expect(limits).to_contain_text("verified provider")
        expect(limits).to_contain_text("free-plan limits")
        assert limits.bounding_box()["y"] + limits.bounding_box()["height"] <= screenshot.bounding_box()["y"]
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        screenshot.scroll_into_view_if_needed()
        expect(screenshot).to_have_js_property("complete", True)
        expect(screenshot).to_have_js_property("naturalWidth", 1280)
        assert screenshot.evaluate("im => im.decode().then(()=>im.naturalWidth)") >= 1000
        evidence_dir = os.getenv("OMNI_PRICING_SCREENSHOTS")
        if evidence_dir:
            page.screenshot(path=Path(evidence_dir) / f"pricing-{width}.png", full_page=True)

        costs = main.locator("#connection-costs")
        assert costs.count() == 1, "Pricing does not disclose the costs of its own optional provider path"
        expect(costs).to_contain_text("These limits are not limits on drafts in the free planner.")
        expect(costs).to_contain_text("10 API requests per day")
        expect(costs).to_contain_text("X posts need credits")
        expect(costs.get_by_role("link", name="BulkPublish Free")).to_have_attribute(
            "href", "https://www.bulkpublish.com/pricing/")
        expect(costs.get_by_role("link", name="Meta’s WhatsApp pricing")).to_have_attribute(
            "href", "https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/")
        expect(costs).to_contain_text("Meta and provider fees may apply")
        competitors = main.locator("#outside-costs")
        expect(competitors).to_contain_text("alternatives, not add-ons")
        expect(competitors.locator('li[data-pricing="buffer"]')).to_contain_text("at a time")
        later = competitors.locator('li[data-pricing="later"]')
        expect(later).to_contain_text("Limited scheduling on Free")
        expect(later).to_contain_text("starts billing after 14 days unless you cancel")
        expect(later.get_by_role("link", name="Later", exact=True)).to_have_attribute(
            "href", "https://help.later.com/en/articles/14681473")
        expect(competitors.locator('li[data-pricing="hootsuite"]')).to_contain_text("starts billing unless you cancel")
        expect(competitors.locator('li[data-pricing="metricool"]')).to_contain_text("per supported network")
        expect(competitors.locator('li[data-pricing="metricool"]')).to_contain_text("can’t be edited or removed")
        for source in (costs, competitors):
            expect(source.locator("time")).to_have_attribute("datetime", "2026-12-16")

        chapters = main.get_by_role("navigation", name="On this page")
        for slug, label in (("manual-workflow", "How to post by hand"),
                            ("connection-costs", "Connection costs"),
                            ("outside-costs", "Free plans and trials")):
            hit(chapters.get_by_role("link", name=label, exact=True))
            expect(page).to_have_url(BASE + "website/pricing.html#" + slug)
            section_top = page.locator(f"#{slug} h2").bounding_box()["y"]
            assert page.locator("header").bounding_box()["height"] <= section_top < 740, (width, slug, section_top)
            page.go_back()
            expect(page).to_have_url(BASE + "website/pricing.html")

        details = limits.get_by_role("link", name="Check publishing requirements")
        hit(details)
        expect(page).to_have_url(BASE + "website/publishing.html#mcp")
        expect(page.get_by_role("heading", name="Optional publishing setup")).to_be_visible()
        page.go_back()
        expect(page).to_have_url(BASE + "website/pricing.html")
        manual_steps = main.locator("#manual-workflow ol li")
        instructions = manual_steps.all_text_contents()
        hit(main.get_by_role("link", name="Open the free planner", exact=True))
        expect(page).to_have_url(BASE + "index.html#dashboard")
        entry = page.get_by_role("button", name="Write a draft", exact=True)
        expect(entry).to_be_visible()
        hit(entry)
        expect(page.locator("#s-composer")).to_be_visible()
        hit(page.locator("#composer-add-account"))
        hit(page.locator("#ask-ok"))
        page.locator("#ask-input").fill("@price_test")
        hit(page.locator("#ask-ok"))
        expect(page.locator("#p-account")).to_have_value("@price_test")
        expect(page.locator("#toast")).to_contain_text("not connected to a provider")
        page.locator("#p-text").fill(CAPTION)
        hit(page.locator("#add-post-btn"))
        expect(page.locator("#toast")).to_contain_text("Added to queue")
        hit(page.locator(("#bottomnav" if touch else "#nav") + ' [data-s="queue"]'))
        page.reload()
        queued = page.locator("#posts .item").filter(has_text=CAPTION)
        expect(queued).to_have_count(1)
        expect(queued).to_contain_text("@price_test")
        hit(queued.get_by_role("button", name="Copy", exact=True))
        assert page.evaluate("navigator.clipboard.readText()") == CAPTION
        expect(queued.locator(".badge.draft")).to_have_text("Draft")
        expect(queued.get_by_role("button", name="Mark as posted", exact=True)).to_have_count(0)
        assert "Ready" in instructions[1] and "Edit" in instructions[1], (
            "Guide skipped Ready/Edit even though an undated Draft cannot be marked as posted", instructions)
        assert "Mark as posted" in instructions[2]
        hit(queued.get_by_role("button", name="Edit", exact=True))
        expect(page.locator("#p-text")).to_have_value(CAPTION)
        # 20:00 Pakistan time is still in the future at the fixture clock.
        if not page.locator("#p-date").is_visible(): hit(page.locator("#composer-schedule-summary"))
        page.locator("#p-date").fill("2026-12-16")
        page.locator("#p-time").fill("20:00")
        page.locator("#p-tz").select_option("Asia/Karachi")
        page.locator("#p-status").select_option("ready")
        hit(page.locator("#add-post-btn"))
        hit(page.locator(("#bottomnav" if touch else "#nav") + ' [data-s="queue"]'))
        expect(queued.locator(".badge.ready")).to_have_text("Ready")
        hit(queued.get_by_role("button", name="Copy caption", exact=True))
        assert page.evaluate("navigator.clipboard.readText()") == CAPTION
        mark = queued.get_by_role("button", name="Mark as posted", exact=True)
        hit(mark)
        expect(page.locator("#toast")).to_contain_text("future time")
        page.clock.set_fixed_time(datetime(2026, 12, 16, 16, tzinfo=timezone.utc))
        hit(mark)
        expect(page.locator("#ask-msg")).to_contain_text("only records the status")
        hit(page.locator("#ask-ok"))
        page.reload()
        expect(queued.locator(".badge.posted")).to_have_text("Posted · recorded locally")
        assert not unexpected, unexpected
        print(f"{width}px {theme}: Compare/Pricing choices, provider disclosure, local Draft → Ready → copy → explicitly recorded status verified", flush=True)
        context.close()
    browser.close()
