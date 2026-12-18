"""Short-screen keyboard checks in a local checkout. No provider/API traffic."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://keyboard.test/OmniSocial/"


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


def reachable(target):
    # DOM visibility alone misses links behind the bottom bar and outside the scrollport.
    bounds = target.evaluate("""el => {
        const r=el.getBoundingClientRect();
        const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return {top:r.top,bottom:r.bottom,height:innerHeight,hit:el.contains(hit)};
    }""")
    assert bounds["hit"] and 0 <= bounds["top"] < bounds["bottom"] <= bounds["height"], bounds
    return round(bounds["top"])


def exercise(browser, width, height, scale):
    context = browser.new_context(viewport={"width": width, "height": height},
                                  device_scale_factor=scale, reduced_motion="reduce")
    context.route("**/*", serve)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: errors.append("Unexpected request: " + req.url)
            if not req.url.startswith(BASE) else None)
    page.set_default_timeout(4000)
    loc, press = page.locator, page.keyboard.press
    page.goto(BASE + "#dashboard")
    # This suite checks the workspace chrome after opting into the local planner.
    if loc("#entry-manual").is_visible():
        loc("#entry-manual").press("Enter")
        page.goto(BASE + "#dashboard")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    profile = loc("#header-profile-btn")
    profile.focus()
    press("Enter")
    expect(loc("#header-profile-menu")).to_have_css("animation-name", "none")
    press("End")
    last = loc("#header-profile-menu a").last
    expect(last).to_be_focused()
    end_y = reachable(last)
    # A genuine profile-content refresh must not lose a focused link.
    theme = loc("html").get_attribute("data-theme")
    pref = "dark" if theme == "light" else "light"
    page.evaluate("value => { document.documentElement.dataset.theme = value }", pref)
    expected_theme_label = "Switch to light theme" if pref == "dark" else "Switch to dark theme"
    expect(loc('[data-profile-act="theme"]')).to_contain_text(expected_theme_label)
    expect(last).to_be_focused()
    reachable(last)
    page.evaluate("value => { document.documentElement.dataset.theme = value }", theme)
    expect(last).to_be_focused()
    press("Escape")
    expect(profile).to_be_focused()
    press("Enter")
    first = loc('[data-profile-act="settings"]')
    expect(first).to_be_focused()
    first_y = reachable(first)
    press("Escape")
    expect(profile).to_be_focused()

    if width < 761:
        more = loc("#more-open")
        more.focus()
        press("Enter")
        rows = loc("#more-list button:visible")
        support = loc("#more-support")
        for _ in range(rows.count()):
            if support.evaluate("node => node === document.activeElement"):
                break
            press("Tab")
        expect(support).to_be_focused()
        reachable(support)
        press("Enter")
        desk = loc("#support-desk")
        expect(desk).to_be_visible()
        desk.get_by_role("button", name="Close", exact=True).press("Enter")
        page.wait_for_function("()=>!history.state?.omniMore")
        expect(more).to_be_focused()
        press("Enter")
        settings = loc('[data-more-section="settings"]')
        for _ in range(rows.count()):
            if settings.evaluate("node => node === document.activeElement"):
                break
            press("Tab")
        expect(settings).to_be_focused()
        reachable(settings)
        press("Escape")
        page.wait_for_function("()=>!history.state?.omniMore")
        expect(more).to_be_focused()

    search = loc("#cmd-input")
    selected = loc('#cmd-list [aria-selected="true"]')
    loc("#cmd-open").focus()
    press("Control+k")
    for query in (None, "section"):
        for _ in range(12):
            press("ArrowDown")
        assert loc("#cmd-list").evaluate("el=>el.scrollTop") > 0
        reachable(selected)
        if query:
            search.fill(query)
        else:
            press("Escape")
            expect(loc("#cmd-open")).to_be_focused()
            press("Control+k")
        expect(search).to_be_focused()
        expect(search).to_have_css("outline-style", "solid")
        expect(search).to_have_attribute("aria-activedescendant", "cmd-opt-0")
        expect(selected).to_contain_text("Overview")
        search_y = reachable(selected)
    search.fill("settings")
    expect(selected).to_contain_text("Settings")
    press("Enter")
    expect(loc("#settings-title")).to_be_focused()
    page.go_back()
    expect(page.get_by_role("heading", name="Overview", exact=True)).to_be_visible()

    page.goto(BASE + "website/")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    summary = loc(".editorial-header summary:visible").first
    summary.focus()
    press("Enter")
    links = loc(".editorial-header details[open] a")
    assert links.count() > 0
    for _ in range(links.count()):
        press("Tab")
    expect(links.last).to_be_focused()
    reachable(links.last)
    press("Escape")
    expect(summary).to_be_focused()
    zoom = loc("main .zoom-shot:visible").first
    zoom.focus()
    press("Enter")
    close = loc("dialog.product-closeup button")
    expect(close).to_be_focused()
    reachable(close)
    press("Escape")
    expect(zoom).to_be_focused()
    assert not errors, errors
    print(f"{width}x{height} DPR {scale}: profile last/reopened first y={end_y}/{first_y}, "
          f"selected result y={search_y}; keyboard, Back, reduced motion, Press menu/dialog pass", flush=True)
    context.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                         args=["--no-sandbox"])
    # 720x320 DPR 2 is 1440x640 reflow coverage, not browser UI zoom.
    for case in [(320, 280, 1), (390, 320, 1), (720, 320, 2), (1440, 320, 1)]:
        exercise(browser, *case)
    browser.close()
