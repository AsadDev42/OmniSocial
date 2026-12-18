"""Check the real Queue hierarchy without signing in or contacting providers."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8974"
SHOT = os.getenv("QUEUE_AUDIT_SCREENSHOTS")


def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != "localhost:8974":
        return route.abort()
    file = ROOT / url.path.strip("/")
    if file.is_dir():
        file /= "index.html"
    return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 843, 1024, 1440):
        for theme in ("light", "dark"):
            ctx = browser.new_context(viewport={"width": width, "height": 900}, has_touch=width <= 390,
                                      reduced_motion="reduce", service_workers="block")
            ctx.add_init_script(f"""localStorage.setItem('sm-theme-version','2');
                                     localStorage.setItem('sm-theme','{theme}');""")
            ctx.route("**/*", serve)
            page = ctx.new_page()
            page.goto(ORIGIN + "/#queue")
            page.locator("#entry-manual").click()
            queue = page.locator("#s-queue")
            expect(queue).to_be_visible()
            expect(page.locator("html")).to_have_attribute("data-theme", theme)
            if SHOT and theme == "light":
                page.screenshot(path=f"{SHOT}-{width}.png")
            expect(queue.locator(".workspace-planner-head .btn")).to_have_count(1)
            expect(queue.locator("#posts .btn")).to_have_count(0)
            expect(queue.locator("#posts")).to_contain_text("Choose New post")
            switch = queue.locator(".plan-switch")
            expect(switch).to_have_css("border-top-width", "0px")
            expect(queue.locator("#q-search")).to_be_visible()
            expect(queue.locator("#q-chips")).to_be_visible()
            toggle = page.locator("#q-filter-toggle")
            expect(toggle).to_have_attribute("aria-controls", "q-toolbar")
            expect(toggle).to_have_attribute("aria-expanded", "false")
            expect(queue.locator("#q-toolbar")).to_be_hidden()
            toggle.press("Enter")
            expect(toggle).to_have_attribute("aria-expanded", "true")
            expect(toggle).to_be_focused()
            for id_ in ("q-platform", "q-account"):
                field = page.locator("#" + id_)
                expect(field).to_be_visible()
                assert field.bounding_box()["width"] >= 170, (width, theme, id_, field.bounding_box())
            # Existing controls stay functional, and keyboard scope selection
            # keeps its focus instead of rebuilding the button underneath it.
            page.locator("#q-platform").select_option(label="Instagram")
            expect(page.locator("#q-clear-filters")).to_be_visible()
            page.locator("#q-clear-filters").click()
            expect(page.locator("#q-platform")).to_have_value("")
            ready = page.locator('#q-chips [data-q-status="ready"]')
            ready.focus()
            page.keyboard.press("Space")
            expect(ready).to_have_attribute("aria-pressed", "true")
            expect(ready).to_be_focused()
            expect(ready).to_have_css("outline-width", "2px")
            expect(ready).to_have_css("border-bottom-width", "2px")
            assert page.evaluate("document.documentElement.scrollWidth") == width
            switch.get_by_role("button", name="Calendar").click()
            expect(page.locator("#s-calendar")).to_be_visible()
            expect(page.locator("#s-calendar .plan-switch")).not_to_have_css("border-top-width", "0px")
            page.locator("#s-calendar .plan-switch").get_by_role("button", name="Queue").click()
            expect(queue).to_be_visible()
            queue.get_by_role("button", name="New post", exact=True).click()
            expect(page.locator("#s-composer")).to_be_visible()
            expect(page.locator("#p-text")).to_be_visible()
            print(f"{width} {theme}: Queue hierarchy, filter and keyboard focus, Calendar and Compose", flush=True)
            ctx.close()
    browser.close()
