"""Exercise the public visitor journey using checkout assets only."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://visitor.test/OmniSocial/"
PUBLIC = "https://asaddev42.github.io/OmniSocial/"
PAGES = sorted((ROOT / "website").glob("*.html"))
assert len(PAGES) == 10

def serve(route):
    url = urlsplit(route.request.url)
    if not route.request.url.startswith(BASE):
        return route.abort()
    path = (ROOT / url.path.removeprefix("/OmniSocial/")).resolve()
    if path.is_dir():
        path /= "index.html"
    if path.is_relative_to(ROOT) and path.is_file():
        return route.fulfill(path=path)
    return route.fulfill(status=404, body="Not found")

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, theme in ((1440, "dark"), (320, "light"), (390, "dark"), (880, "light")):
        ctx = browser.new_context(viewport={"width": width, "height": 870}, color_scheme=theme,
                                  reduced_motion="reduce")
        ctx.route("**/*", serve)
        page = ctx.new_page()
        # Dark mode is a deliberate preference; OS color scheme never opts in.
        page.add_init_script(f'if (window === window.top) {{ localStorage.setItem("sm-theme-version","2");localStorage.setItem("sm-theme","{theme}"); }}')
        page.set_default_timeout(3000)
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.goto(BASE+"website/")
        image = page.locator(".home-proof img").first
        y = image.bounding_box()["y"]
        # The editorial stack puts the promise and action before the screenshot.
        # The companion first-proof test checks the actual post crop, not just the image box.
        assert 0 <= y < page.viewport_size["height"] * 0.75, (width, y)
        picker = page.locator(".tour-picker")
        picker.get_by_text("Calendar").focus()
        for shot in ("compose", "outreach", "calendar"):
            page.keyboard.press("ArrowRight")
            fig = page.locator("#tour-" + shot)
            expect(fig).to_be_visible()
            page.wait_for_function("id=>{const img=document.getElementById(id).querySelector('img'); return img.complete && img.naturalWidth>0}", arg="tour-"+shot)
            assert fig.locator("img").evaluate("img=>img.decode().then(()=>img.naturalWidth > 300)")
            zoom = fig.get_by_role("button")
            zoom.focus()
            page.keyboard.press("Enter")
            expect(page.get_by_role("dialog")).to_be_visible()
            assert page.locator("dialog img").evaluate("img=>img.src") == fig.locator("img").evaluate("img=>img.currentSrc")
            page.keyboard.press("Escape")
            expect(zoom).to_be_focused()
            picker.locator('button[aria-pressed="true"]').focus()
        page.locator("#home-practice > summary").press("Enter")
        page.locator("[data-show-reminders]").click()
        expect(page.locator("#tab-outreach")).to_be_focused()
        tasks = page.locator("[data-follow]")
        expect(tasks).to_have_count(3)
        for n in (0, 1, 2, 2, 1, 0):
            tasks.nth(n).click()
            remaining = page.locator('[data-follow][aria-pressed="false"]').count()
            expect(page.locator("[data-week-due]")).to_contain_text(f"4 posts, {remaining} follow-up")
            expect(page.locator("[data-outreach-due]")).to_contain_text(f"{remaining} follow-up")
        page.locator("#tab-calendar").click()
        entries = page.locator("#panel-queue [data-when-offset]").evaluate_all(
            "rows=>rows.map(row=>[row.dataset.whenOffset, row.dataset.channel, row.dataset.whenTime])")
        assert len(entries)==4
        expect(page.locator(".calmini button span")).to_have_count(4)
        for offset, channel, time in entries:
            day = page.locator(f'.calmini [data-offset="{offset}"]')
            expect(day.locator("span")).to_have_text(channel+" "+time)
            day.click()
            expect(day).to_have_attribute("aria-pressed","true")
            if offset=="-1":
                expect(page.locator("#cal-note")).to_contain_text("yesterday")
        for file in PAGES:
            uri = BASE+"website/"+("" if file.name=="index.html" else file.name)
            assert page.goto(uri).ok
            expect(page.locator('link[rel="canonical"]')).to_have_attribute("href",uri.replace(BASE, PUBLIC))
            expect(page.locator("main h1")).to_have_count(1)
            expect(page.locator("header .editorial-open")).to_be_visible()
            if file.name != "index.html":
                expect(page.locator("main .next-step a")).to_be_visible()
            menu = page.locator("header .mobile-menu" if width<=980 else "header .site-dropdown")
            summary = menu.locator("summary")
            summary.focus()
            page.keyboard.press("Enter")
            page.keyboard.press("Tab")
            expect(menu.locator("a").first).to_be_focused()
            assert menu.locator(".nav-sheet").evaluate("m=>m.getBoundingClientRect().left>=0 && m.getBoundingClientRect().right<=innerWidth")
            page.keyboard.press("Escape")
            expect(summary).to_be_focused()
            expect(menu.locator(".nav-sheet")).to_be_hidden()
            for _ in range(2):
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,file.name)
                page.locator("#theme-toggle").click()
            expect(page.locator("html")).to_have_attribute("data-theme",theme)
            links = page.locator("a[href]").evaluate_all("links=>links.map(a=>a.href)")
            for href in links:
                if href.startswith(BASE):
                    target = ROOT / urlsplit(href).path.removeprefix("/OmniSocial/")
                    if target.is_dir():
                        target /= "index.html"
                    assert target.is_file(),(file.name,href)
                    anchor = urlsplit(href).fragment
                    if anchor and target.parent.name=="website":
                        assert f'id="{anchor}"' in target.read_text(), (file.name, href)
        page.goto(BASE+"website/")
        assert "WhatsApp Business" not in page.locator("#try-platform option").all_text_contents()
        expect(page.locator("#try-platform-note")).to_contain_text("not feed posts")
        expect(page.locator("#try-platform-note a")).to_have_attribute("href","../index.html#whatsapp")
        page.locator("#try-platform").select_option("Threads")
        page.locator("#try-text").fill("Test draft in this tab")
        page.locator("#try-comment").fill("A first comment")
        page.locator("#try-media").fill("bad link")
        page.locator("#try-form button[type=submit]").click()
        expect(page.locator("#try-count")).to_contain_text("does not look like a web link")
        page.locator("#try-media").fill("example.invalid/clip")
        page.locator("#try-form button[type=submit]").click()
        page.wait_for_url(BASE+"index.html#composer")
        expect(page.locator("#entry-manual")).to_be_visible()
        page.locator("#entry-manual").click()
        expect(page.locator("#p-text")).to_be_visible()
        expect(page.locator("#p-text")).to_have_value("Test draft in this tab")
        expect(page.locator("#p-comment")).to_have_value("A first comment")
        expect(page.locator("#p-media")).to_have_value("https://example.invalid/clip")
        expect(page.locator("#p-platform")).to_have_value("Threads")
        assert not errors, errors
        ctx.close()
        print(f"{width}: first shot y={y:.0f}, three close-ups, keyboard, undo, {len(PAGES)} routes and draft transfer passed", flush=True)
    browser.close()
