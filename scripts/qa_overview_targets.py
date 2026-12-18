"""Overview: reach the controls and save a goal, then expand and collapse posting times."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://overview.test/"
PUBLIC = "https://asaddev42.github.io/OmniSocial/"
LIVE = os.getenv("OMNI_OVERVIEW_LIVE") == "1"
if LIVE:
    BASE = PUBLIC

with sync_playwright() as pw:
    config = dict(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    if LIVE and os.getenv("HTTPS_PROXY"):
        config["proxy"] = {"server": os.environ["HTTPS_PROXY"]}
        config["args"].append("--ignore-certificate-errors")
    browser = pw.chromium.launch(**config)
    for width, touch in [(320, True), (390, True), (390, False), (768, True), (1440, False)]:
        context = browser.new_context(viewport={"width": width, "height": 740}, has_touch=touch,
                                      is_mobile=touch, color_scheme="dark" if touch else "light",
                                      reduced_motion="reduce", service_workers="block")
        errors = []

        def serve(route):
            link = route.request.url
            url = urlsplit(link)
            if not link.startswith(BASE) or route.request.method != "GET" or "/api/" in url.path:
                errors.append(url.path)
                return route.abort()
            if LIVE:
                return route.continue_()
            asset = ROOT / (url.path.strip("/") or "index.html")
            return route.fulfill(path=asset) if asset.is_file() else route.fulfill(status=404)

        context.route("**/*", serve)
        p = context.new_page()
        p.set_default_timeout(6000)
        p.on("pageerror", lambda error: errors.append(str(error)))
        p.goto(BASE + "#dashboard")
        p.locator("#entry-manual").click()
        expect(p.locator("#s-composer")).to_be_visible()
        p.goto(BASE + "#dashboard")
        expect(p.locator("#dash-stats")).to_have_count(0)
        expect(p.locator("#s-dashboard .workspace-actions")).to_be_hidden()
        expect(p.locator("#dash-outreach")).to_be_hidden()
        goal = p.get_by_role("spinbutton", name="Weekly posting goal")
        save = p.get_by_role("button", name="Save goal")
        goal_section=p.locator("#overview-streak-card > summary")
        times_section=p.locator(".workspace-times > summary")
        expect(goal).to_be_hidden()
        expect(p.locator("#best-times")).to_be_hidden()
        goal_section.click()
        times_section.click()
        toggle = p.locator("#best-times .more-times")
        rows = p.locator("#best-times > div")
        minimum = 44 if touch or width <= 760 else 40

        def check():
            boxes = [element.bounding_box() for element in (goal, save, toggle)]
            assert all(min(box["width"], box["height"]) >= minimum for box in boxes), (width, boxes)
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if minimum == 44:
                assert goal.evaluate("e=>parseFloat(getComputedStyle(e).fontSize)") >= 16
            return [round(box["height"]) for box in boxes]

        def activate(button):
            if touch:
                button.tap()
            else:
                button.focus()
                expect(button).to_be_focused()
                p.keyboard.press("Enter")

        heights = check()
        if touch:
            goal.tap()
        goal.fill("5")
        if not touch:
            p.keyboard.press("Tab")
            expect(save).to_be_focused()
        activate(save)
        expect(p.locator("#streak-weekly-val")).to_have_text("0 / 5")
        p.reload()
        expect(goal).to_be_hidden()
        goal_section.click()
        times_section.click()
        expect(goal).to_have_value("5")
        expect(p.locator("#streak-progress")).to_have_attribute("max", "5")
        # The catalog expanded after this test was written. Compare the exact
        # visible rows to the current Composer catalog instead of a stale count.
        platforms = p.locator("#p-platform option").all_text_contents()
        assert len(platforms) > 7 and len(platforms) == len(set(platforms)), platforms
        expect(rows.locator("span")).to_have_text(platforms[:7])
        expect(toggle).to_have_text(f"Show {len(platforms) - 7} more platforms")
        activate(toggle)
        expect(rows.locator("span")).to_have_text(platforms)
        expect(toggle).to_have_text("Show fewer")
        check()
        activate(toggle)
        expect(rows.locator("span")).to_have_text(platforms[:7])
        check()
        assert not errors, errors
        print(width, "touch" if touch else "keyboard", heights, f"goal persisted; 7 → {len(platforms)} → 7; no overflow", flush=True)
        context.close()
    browser.close()
