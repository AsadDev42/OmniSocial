"""Browser regression checks for visible controls and shared design rules."""
from pathlib import Path
from urllib.parse import urlsplit
import os

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
domain = "http://localhost:8874"
app_routes = ["dashboard", "composer", "queue", "calendar", "outreach", "whatsapp",
              "accounts", "analytics", "team", "library", "settings"]
public_routes = ["website/", "website/features.html", "website/publishing.html",
                 "website/pricing.html", "website/roadmap.html", "website/faq.html",
                 "help.html", "privacy.html", "terms.html"]


def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != "localhost:8874":
        return route.abort()
    file = root / url.path.strip("/")
    if file.is_dir():
        file = file / "index.html"
    return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                          args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (320, 390, 768, 1024, 1440):
        for theme in ("light", "dark"):
            context = browser.new_context(viewport={"width": width, "height": 860},
                                          has_touch=width < 761, service_workers="block",
                                          color_scheme=theme)
            context.route("**/*", serve)
            page = context.new_page()
            for path in [*("#" + x for x in app_routes), *public_routes]:
                page.goto(domain + "/" + path)
                assert page.evaluate("document.documentElement.scrollWidth") == width, (width, theme, path)
            page.goto(domain + "/#composer")
            expect(page.locator("#cancel-edit")).to_be_hidden()
            expect(page.locator("#discard-draft")).to_be_hidden()
            caption = page.locator("#p-text")
            expect(caption).to_be_visible()
            caption.scroll_into_view_if_needed()
            assert caption.evaluate("""e => {
                const r = e.getBoundingClientRect();
                return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === e;
            }""")
            caption.fill("Design system test draft")
            expect(caption).to_have_value("Design system test draft")
            tools = page.get_by_text("Caption tools", exact=True)
            tools.click()
            expect(page.get_by_role("button", name="Add UTM parameters")).to_be_visible()
            expect(page.get_by_role("button", name="Suggest opening lines")).to_be_visible()
            expect(page.get_by_role("button", name="Suggest a posting time")).to_be_visible()
            button = page.locator("#add-post-btn")
            radius = button.evaluate("e => getComputedStyle(e).borderRadius")
            color = button.evaluate("e => getComputedStyle(e).backgroundColor")
            assert radius == "8px" and color in ("rgb(23, 23, 25)", "rgb(237, 237, 237)")
            if width < 761:
                search = page.locator("#cmd-open")
                expect(search).to_be_visible()
                assert search.evaluate("e => e.getBoundingClientRect().height") >= 44
                expect(page.get_by_role("navigation", name="Primary navigation")).to_be_visible()
            page.goto(domain + "/website/")
            site_button = page.locator(".hero .btn")
            assert site_button.evaluate("e => getComputedStyle(e).borderRadius") == radius
            assert site_button.evaluate("e => getComputedStyle(e).backgroundColor") == color
            assert page.locator(".skip").evaluate("e => getComputedStyle(e).clipPath") != "none"
            page.keyboard.press("Tab")
            expect(page.locator(".skip")).to_be_focused()
            assert page.locator(".skip").evaluate("e => getComputedStyle(e).clipPath") == "none"
            print(f"{width}px {theme}: 20 routes, caption, action states and shared controls passed", flush=True)
            context.close()
