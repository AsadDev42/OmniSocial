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

def luminance(color):
    rr, gg, bb = (int(color[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return sum(weight * (value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4)
               for weight, value in zip((.2126, .7152, .0722), (rr, gg, bb)))

def ratio(a, b):
    high, low = sorted((luminance(a), luminance(b)), reverse=True)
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
                assert page.locator("main h1").evaluate("h=>getComputedStyle(h).fontFamily").startswith("Georgia")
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
    browser.close()
