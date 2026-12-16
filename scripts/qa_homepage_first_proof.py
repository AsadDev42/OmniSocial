"""Homepage entry: the real Calendar example is visible before the first scroll."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "omni-home-proof.test"
BASE = f"http://{HOST}/OmniSocial/"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width, touch, theme in ((320, True, "dark"), (390, True, "light"), (1440, False, "dark")):
        context = browser.new_context(viewport={"width": width, "height": 900}, has_touch=touch,
                                      is_mobile=touch, color_scheme=theme, reduced_motion="reduce",
                                      service_workers="block")
        errors = []

        def serve(route):
            url = urlsplit(route.request.url)
            if (url.netloc != HOST or route.request.method != "GET" or
                    not url.path.startswith("/OmniSocial/") or url.path.startswith("/OmniSocial/api/")):
                errors.append(route.request.url)
                return route.abort()
            asset = (ROOT / url.path.removeprefix("/OmniSocial/")).resolve()
            if asset.is_relative_to(ROOT) and asset.is_dir():
                asset /= "index.html"
            return route.fulfill(path=asset) if asset.is_relative_to(ROOT) and asset.is_file() else route.fulfill(status=404)

        context.route("**/*", serve)
        page = context.new_page()
        page.set_default_timeout(5000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(BASE + "website/")

        def hit(control):
            if touch:
                control.tap()
            else:
                control.focus()
                expect(control).to_be_focused()
                page.keyboard.press("Enter")

        hero = page.locator(".home-intro")
        expect(hero.get_by_role("heading", level=1)).to_have_text("Plan your social week. See what’s ready.")
        expect(hero.locator(".intro-copy .row").get_by_role("link")).to_have_count(1)
        expect(hero.locator(".intro-copy .row").get_by_role("link", name="Try a draft")).to_be_visible()
        expect(page.locator("header").get_by_role("link", name="Open OmniSocial")).to_have_attribute("href", "../index.html")
        expect(hero).to_contain_text("never publishes automatically")
        screenshot = hero.locator("#tour-calendar img")
        y = screenshot.evaluate("""async (img) => {
            await img.decode();
            const rect = img.getBoundingClientRect(), style = getComputedStyle(img);
            if (img.currentSrc.endsWith('/calendar-mobile.webp')) {
                // The existing mobile screenshot has Monday 14's title at y=574.
                const scaledHeight = img.naturalHeight * rect.width / img.naturalWidth;
                const off = Math.max(0, scaledHeight - rect.height) * parseFloat(style.objectPosition.split(' ')[1]) / 100;
                const textY = rect.top + 574 * rect.width / img.naturalWidth - off;
                if (textY < rect.top || textY > rect.bottom) throw Error('The crop hid the example post');
                return Math.round(textY);
            }
            // Monday's title starts near (297, 505) in the original desktop screenshot.
            const scale = rect.width / img.naturalWidth;
            const window = img.closest('picture').getBoundingClientRect();
            const textX = rect.left + 297 * scale, textY = rect.top + 505 * scale;
            if (scale <= 0.58 || textX < window.left || textX > window.right ||
                textY < window.top || textY > window.bottom)
                throw Error('Desktop proof omitted or shrank the actual calendar item');
            return Math.round(textY);
        }""")
        assert y < 700, (width, "actual post below useful opening view", y)
        assert page.locator("#try-form").bounding_box()["y"] < page.locator(".home-workflows").bounding_box()["y"]
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert hero.locator(".home-motion-word").first.evaluate("e=>getComputedStyle(e).animationName") == "none"
        assert hero.locator("[data-home-marker]").evaluate("e=>getComputedStyle(e,'::after').animationName") == "none"
        proof = hero.locator("#tour-calendar")
        expect(proof).to_contain_text("Example data")
        evidence_dir = os.getenv("OMNI_HOME_SCREENSHOTS")
        if evidence_dir:
            page.screenshot(path=Path(evidence_dir) / f"omni58-home-after-{width}.png", animations="disabled")
        hit(proof.get_by_role("button", name="Enlarge", exact=False))
        dialog = page.get_by_role("dialog")
        expect(dialog).to_be_visible()
        expected_source = "calendar-mobile.webp" if touch else "calendar.webp"
        assert dialog.locator("img").get_attribute("src").endswith(expected_source)
        if touch:
            hit(dialog.get_by_role("button", name="Close"))
        else:
            page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        selector = hero.get_by_role("group", name="Choose a product screenshot")
        hit(selector.get_by_role("button", name="Compose", exact=True))
        expect(hero.locator("#tour-compose")).to_be_visible()
        hit(selector.get_by_role("button", name="Outreach", exact=True))
        expect(hero.locator("#tour-outreach")).to_be_visible()
        hit(hero.get_by_role("link", name="Try a draft", exact=True))
        expect(page).to_have_url(BASE + "website/#try-form")
        page.locator("#try-platform").select_option("Threads")
        page.locator("#try-text").fill("Proof test: write here, continue in the real planner.")
        expect(page.locator("#try-card")).to_contain_text("Proof test: write here")
        hit(page.get_by_role("button", name="Continue in OmniSocial", exact=True))
        expect(page).to_have_url(BASE + "index.html#composer")
        hit(page.get_by_role("button", name="Use local planner", exact=True))
        expect(page.locator("#p-platform")).to_have_value("Threads")
        expect(page.locator("#p-text")).to_have_value("Proof test: write here, continue in the real planner.")
        assert not errors, errors
        print(f"{width}px {theme}: authentic Monday item y={y}; full screenshot, reduced motion and exact draft transfer passed", flush=True)
        context.close()
    browser.close()
