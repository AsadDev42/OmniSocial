"""Responsive workspace header: real Local Queue, controls, and exact focus returns."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://header.test/OmniSocial/"
ACTIONS = ("#omni-locale-btn", "#header-notif-btn", "#header-profile-btn")


def serve(route):
    if not route.request.url.startswith(BASE):
        return route.abort()
    path = urlsplit(route.request.url).path.removeprefix("/OmniSocial/")
    file = (ROOT / path).resolve()
    if file.is_dir():
        file /= "index.html"
    if file.is_relative_to(ROOT) and file.is_file():
        return route.fulfill(path=file)
    return route.fulfill(status=404)


def exercise(browser, width, height, touch, theme, rtl=False):
    with browser.new_context(viewport={"width": width, "height": height},
                             has_touch=touch, is_mobile=touch, reduced_motion="reduce") as context:
        context.route("**/*", serve)
        if theme == "dark":
            context.add_init_script("if (window===top) {localStorage.setItem('sm-theme','dark');"
                                    "localStorage.setItem('sm-theme-version','2')}")
        if rtl:
            context.add_init_script("if (window===top) localStorage.setItem('sm-locale','ar')")
        page = context.new_page()
        external, errors = [], []
        page.on("request", lambda request: external.append(request.url)
                if not request.url.startswith(BASE) else None)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(BASE + "#queue")
        page.locator("#entry-manual").click()
        expect(page.locator("#s-queue")).to_be_visible()
        expect(page.locator("html")).to_have_attribute("data-theme", theme)
        if rtl:
            expect(page.locator("html")).to_have_attribute("dir", "rtl")
        for selector in ACTIONS:
            expect(page.locator(selector)).to_be_visible()

        header, search, toolbar = (page.locator(selector)
                                   for selector in (".app-header", "#cmd-open", ".shell-header-actions"))
        head, query, tools = (element.bounding_box() for element in (header, search, toolbar))
        # The current shell is single-row on phones: left-aligned Search,
        # followed by language, notifications and profile. Check actual bounds,
        # not the retired two-row layout or a fixed center coordinate.
        assert head["height"] <= 66, head
        assert all(0 <= box["x"] and box["x"] + box["width"] <= width + 1
                   for box in (query, tools)), (query, tools)
        assert (query["x"] + query["width"] <= tools["x"] + 1 or
                tools["x"] + tools["width"] <= query["x"] + 1), (query, tools)
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        label = search.locator(".shell-search-label" if search.locator(".shell-search-label").is_visible()
                               else ".shell-search-short")
        assert label.evaluate("node => node.scrollWidth <= node.clientWidth"), label.inner_text()
        assert search.get_attribute("aria-label"), "Search needs a label even when space is tight"
        for selector in ACTIONS:
            button = page.locator(selector)
            state = button.evaluate("""el => {
              const rect=el.getBoundingClientRect(), css=getComputedStyle(el);
              const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
              return [rect.width,rect.height,css.borderTopWidth,css.backgroundColor,el.contains(hit)];
            }""")
            assert min(state[:2]) >= (44 if touch else 40), (selector, state)
            assert state[2:] == ["0px", "rgba(0, 0, 0, 0)", True], (selector, state)

        # Open each control through its normal UI, dismiss without changing any preferences,
        # and verify keyboard users return to the same launcher.
        if not touch:
            page.keyboard.press("Tab")  # Switch browser from the setup click to keyboard modality.
        for selector, target in (
            ("#cmd-open", "#cmd"), ("#omni-locale-btn", "#omni-locale-dialog"),
            ("#header-notif-btn", "#header-notif-menu"),
            ("#header-profile-btn", "#header-profile-menu"),
        ):
            button = page.locator(selector)
            if touch:
                button.tap()
            else:
                button.focus()
                expect(button).to_have_css("outline-style", "solid")
                button.press("Enter")
            popover = page.locator(target)
            expect(popover).to_be_visible()
            if target.startswith("#header-"):
                box = popover.bounding_box()
                assert 0 <= box["x"] < box["x"] + box["width"] <= width, (target, box)
            page.keyboard.press("Escape")
            expect(popover).to_be_hidden()
            expect(button).to_be_focused()

        assert not external and not errors, (external, errors)
        print(f"{width}x{height} {theme}{' RTL' if rtl else ''} "
              f"{'touch' if touch else 'keyboard'}: {head['height']:.0f}px header, non-overlapping "
              "Search, 3 quiet reachable controls, all 4 open/dismiss/focus checks", flush=True)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                         args=["--no-sandbox"])
    for case in ((320, 800, True, "light"), (390, 800, True, "dark"),
                 (521, 800, True, "light"), (601, 800, True, "light"),
                 (720, 320, False, "light"), (761, 800, True, "light"),
                 (843, 800, False, "light"), (843, 800, True, "dark", True),
                 (1025, 800, False, "light"), (1201, 800, True, "dark"),
                 (1440, 800, False, "light")):
        exercise(browser, *case)
    browser.close()
