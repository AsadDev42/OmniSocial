"""Public visual-system and fresh visitor acceptance, against checkout assets."""
import os
import re
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://press.test/OmniSocial/"
PAGES = sorted((ROOT / "website").glob("*.html"))
assert len(PAGES) == 10

def serve(route):
    url = urlsplit(route.request.url)
    if not route.request.url.startswith(BASE):
        return route.abort()
    file = (ROOT / url.path.removeprefix("/OmniSocial/")).resolve()
    if file.is_dir():
        file /= "index.html"
    return route.fulfill(path=file) if file.is_relative_to(ROOT) and file.is_file() else route.fulfill(status=404)

TOKENS = {
    "paper": "--color-bg", "sheet": "--color-surface", "mat": "--color-surface-raised",
    "ink": "--color-text", "graphite": "--color-text-secondary", "muted": "--color-text-muted",
    "control": "--color-border-control", "accent": "--color-accent-hover",
    "action": "--button-primary-bg", "on-action": "--button-primary-text",
    "display": "--font-sans", "radius": "--radius-control"
}

def channels(color):
    if color.startswith("#"):
        value = color[1:]
        if len(value) == 3:
            value = "".join(c * 2 for c in value)
        return tuple(int(value[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (1,)
    nums = [float(x) for x in re.findall(r"[0-9.]+", color)]
    assert 3 <= len(nums) <= 4, color
    return tuple(x / 255 for x in nums[:3]) + (nums[3] if len(nums) == 4 else 1,)

def luminance(rgb):
    return sum(weight * (value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4)
               for weight, value in zip((.2126, .7152, .0722), rgb))

def ratio(foreground, background):
    r, g, b, alpha = channels(foreground)
    bg = channels(background)[:3]
    fg = tuple(c * alpha + other * (1 - alpha) for c, other in zip((r,g,b), bg))
    high, low = sorted((luminance(fg), luminance(bg)), reverse=True)
    return (high + .05) / (low + .05)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        for theme in ("light", "dark"):
            ctx = browser.new_context(viewport={"width":width,"height":900}, color_scheme=theme, reduced_motion="reduce")
            ctx.route("**/*", serve)
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
            page.goto(BASE + "index.html")
            def token(key):
                return page.locator("html").evaluate("(html, key) => getComputedStyle(html).getPropertyValue(key).trim()", key)
            app = {alias: token(key) for alias, key in TOKENS.items()}
            app_font = page.locator("body").evaluate("body => getComputedStyle(body).fontFamily")
            for file in PAGES:
                slug = "" if file.name == "index.html" else file.name
                assert page.goto(BASE + "website/" + slug).ok, file
                expect(page.locator("html")).to_have_class(re.compile(r"\bsite-press\b"))
                if slug:
                    assert len(page.locator("main .chapter-content").all()) > 0
                assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), (width, theme, slug)
                expect(page.get_by_role("navigation",name="Website").get_by_role("link",name="Open OmniSocial")).to_be_visible()
                assert page.locator("main figure img").first.evaluate("img => img.decode().then(() => img.naturalWidth)") > 300
                for anchor in page.locator(".chapter-index a").all():
                    assert page.locator(anchor.get_attribute("href")).count() == 1
                assert page.locator("main h1").evaluate("h=>getComputedStyle(h).fontFamily") == app_font
                for alias, expected in app.items():
                    actual = token("--press-" + alias)
                    assert actual == expected, (slug, theme, alias, actual, expected)
                masthead = page.locator(".editorial-header")
                assert masthead.evaluate("e=>getComputedStyle(e).borderTopWidth") == "0px"
                primary = page.locator(".intro-copy .btn")
                if slug == "":
                    assert primary.evaluate("e=>getComputedStyle(e).borderRadius") == app["radius"]
                    assert primary.evaluate("e=>e.getBoundingClientRect().height") >= 44
                    primary.focus()
                    assert primary.evaluate("e=>getComputedStyle(e).outlineStyle") == "solid"
            def color(key):
                return page.locator("html").evaluate("(html, key) => getComputedStyle(html).getPropertyValue('--press-'+key).trim()",key)
            combos = [(a, b, ratio(color(a), color(b))) for a,b in (
                ("ink","paper"),("graphite","sheet"),("muted","sheet"),("accent","mat"),("on-action","action"),("control","sheet"),("legend-text","legend"))]
            assert all(n >= (3 if a=="control" else 4.5) for a,b,n in combos), combos
            assert not errors, errors
            print(width, theme, "10 pages; shared system, anchor targets, visible entry, proof images; contrast", [(a,round(n,2)) for a,b,n in combos],flush=True)
            ctx.close()
    for width in (390,1440):
        ctx=browser.new_context(viewport={"width":width,"height":900}, reduced_motion="reduce")
        ctx.route("**/*",serve)
        p=ctx.new_page()
        p.goto(BASE+"website/")
        expect(p.get_by_role("heading",name="From draft to published post")).to_be_visible()
        p.locator("footer").get_by_role("link",name="Help center").click()
        p.get_by_role("link",name="Open Compose").click()
        expect(p.locator("#entry-manual")).to_be_visible()
        p.locator("#entry-manual").click()
        p.locator("#composer-add-account").click()
        p.locator("#ask-ok").click()
        p.locator("#ask-input").fill("@paper_example")
        p.locator("#ask-ok").click()
        expect(p.locator("#p-account")).to_have_value("@paper_example")
        p.locator("#p-text").fill("Planning notes for the next edit")
        p.locator("#add-post-btn").click()
        expect(p.locator("#toast")).to_contain_text("Added to queue")
        p.goto(BASE+"index.html#queue")
        p.reload()
        if width<500 and not p.locator("#q-search").is_visible():
            p.locator("#q-filter-toggle").click()
        p.locator("#q-search").fill("Planning notes for the next edit")
        expect(p.locator("#posts .item")).to_contain_text("@paper_example")
        p.goto(BASE+"help.html")
        p.get_by_role("link",name="Settings",exact=True).first.click()
        expect(p.get_by_role("button",name="Export backup",exact=True)).to_be_visible()
        print(width,"Home→Help→Compose→local Add account→save→Queue reload; Help→Settings→Export backup",flush=True)
        ctx.close()
    ctx = browser.new_context(viewport={"width":1440,"height":900}, color_scheme="dark", reduced_motion="reduce")
    ctx.route("**/*", serve)
    page = ctx.new_page()
    page.goto(BASE + "website/")
    page.emulate_media(media="print")
    assert page.locator("body").evaluate("e=>getComputedStyle(e).backgroundColor") == "rgb(255, 255, 255)"
    assert page.locator("main h1").evaluate("e=>getComputedStyle(e).color") == "rgb(0, 0, 0)"
    page.emulate_media(media="screen", forced_colors="active")
    page.goto(BASE + "website/pricing.html")
    current = page.locator(".desktop-links a[aria-current=page]")
    assert "underline" in current.evaluate("e=>getComputedStyle(e).textDecorationLine")
    current.focus()
    assert current.evaluate("e=>getComputedStyle(e).outlineWidth") == "2px"
    print("Dark print uses app print tokens; forced colors preserve current-page and keyboard focus cues",flush=True)
    ctx.close()
    browser.close()
