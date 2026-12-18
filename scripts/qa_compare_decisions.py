"""Compare opens with its tradeoffs, not an example image. Exercise its public handoffs."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "omni-compare.test"
BASE = f"http://{HOST}/OmniSocial/"
PROVIDERS = {
    "buffer": "support.buffer.com", "later": "later.com", "hootsuite": "www.hootsuite.com",
    "postly": "postly.ai", "metricool": "help.metricool.com", "highlevel": "help.gohighlevel.com",
}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width, touch, theme in ((320, True, "dark"), (390, True, "light"), (1440, False, "dark")):
        context = browser.new_context(viewport={"width": width, "height": 800}, has_touch=touch,
                                      is_mobile=touch, color_scheme=theme, reduced_motion="reduce",
                                      service_workers="block")
        errors = []

        def serve(route):
            url = urlsplit(route.request.url)
            if url.netloc != HOST or route.request.method != "GET" or not url.path.startswith("/OmniSocial/"):
                errors.append(route.request.url)
                return route.abort()
            asset = (ROOT / url.path.removeprefix("/OmniSocial/")).resolve()
            if asset.is_relative_to(ROOT) and asset.is_dir():
                asset /= "index.html"
            return route.fulfill(path=asset) if asset.is_relative_to(ROOT) and asset.is_file() else route.fulfill(status=404)

        context.route("**/*", serve)
        page = context.new_page()
        page.set_default_timeout(4500)
        page.on("pageerror", lambda error: errors.append(str(error)))

        def hit(control):
            if touch:
                control.tap()
            else:
                control.focus()
                expect(control).to_be_focused()
                page.keyboard.press("Enter")

        page.goto(BASE + "website/")
        nav = page.get_by_role("navigation", name="Website")
        if touch:
            hit(nav.locator(".mobile-menu summary"))
        hit(nav.get_by_role("link", name="Compare", exact=True))
        expect(page).to_have_url(BASE + "website/compare.html")
        expect(nav.get_by_role("link", name="Compare", exact=True, include_hidden=True)).to_have_count(2)
        main = page.locator("main")
        first_decision = main.locator(".task-index dt").first
        image = main.locator("figure.proof-shot img").first
        dy = first_decision.bounding_box()["y"]
        assert dy < 480 and dy < image.bounding_box()["y"], ("decision below first view or proof", width, dy)
        for term in ("Schedule posts", "Handle replies and approvals", "Track competitors", "Publish a site or funnel"):
            expect(main.locator(".task-index")).to_contain_text(term)
        expect(main.locator(".task-index")).to_contain_text("does not retrieve private reach")
        expect(main.locator(".task-index")).to_contain_text("manual log")
        assert image.evaluate("im => im.decode().then(()=>im.naturalWidth)") >= 1000
        assert page.evaluate("document.documentElement.scrollWidth == innerWidth")
        for vendor, host in PROVIDERS.items():
            links = main.locator(f'[data-comparison="{vendor}"] a')
            assert links.count() and all(urlsplit(href).netloc == host for href in links.evaluate_all("els=>els.map(e=>e.href)"))
        expect(main.locator('[data-comparison="later"]')).to_contain_text("Growth adds inbox and approvals")
        hootsuite = main.locator('[data-comparison="hootsuite"]')
        expect(hootsuite).to_contain_text("Standard adds a shared inbox and listening")
        expect(hootsuite).to_contain_text("Advanced or Enterprise")
        expect(main.locator('[data-comparison="metricool"]')).to_contain_text("public metrics")
        check_costs = main.get_by_role("link", name="Compare free plans and trials", exact=True)
        hit(check_costs)
        expect(page).to_have_url(BASE + "website/pricing.html#outside-costs")
        expect(page.get_by_role("heading", name="Free plans and trials")).to_be_in_viewport()
        page.go_back()
        assert page.locator("header a[href='../help.html']").count() == 2
        for link, href in (("Help center", "../help.html"), ("Privacy", "../privacy.html"), ("Terms", "../terms.html")):
            expect(page.locator("footer").get_by_role("link", name=link)).to_have_attribute("href", href)

        for slug, label in (("compare-options", "Other tools"), ("compare-omni", "OmniSocial")):
            hit(main.get_by_role("navigation", name="On this page").get_by_role("link", name=label, exact=True))
            expect(page).to_have_url(BASE + "website/compare.html#" + slug)
            y = main.locator(f"#{slug} h2").bounding_box()["y"]
            assert page.locator("header").bounding_box()["height"] <= y < 800, (width, slug, y)
            page.go_back()
        hit(main.get_by_role("link", name="Platform and provider requirements"))
        expect(page).to_have_url(BASE + "website/platforms.html")
        page.go_back()
        hit(main.get_by_role("link", name="Try the OmniSocial planner"))
        expect(page).to_have_url(BASE + "index.html")
        hit(page.get_by_role("button", name="Plan on this device", exact=True))
        expect(page.get_by_role("heading", name="Overview", exact=True)).to_be_visible()
        assert not errors, errors
        print(f"{width}px {theme}: decisions at y={dy:.0f}; six sources, help, links, and local planner verified", flush=True)
        context.close()
    browser.close()
