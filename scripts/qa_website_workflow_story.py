"""Native scroll, chapter links, real proof and reduced-motion regression."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
BASE="https://workflow-story.test/OmniSocial/"
STEPS=("workflow-draft","workflow-queue","workflow-outreach")


def serve(route):
    req=route.request
    if not req.url.startswith(BASE) or req.method!="GET":
        return route.abort()
    f=(ROOT/urlsplit(req.url).path.removeprefix('/OmniSocial/')).resolve()
    if f.is_dir(): f/="index.html"
    return route.fulfill(path=f) if f.is_relative_to(ROOT) and f.is_file() else route.fulfill(status=404)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox","--disable-dev-shm-usage"])
    for width,reduced,noscript in ((320,False,False),(390,True,False),(1024,False,False),(1440,False,False),(390,True,True)):
        ctx=browser.new_context(viewport={"width":width,"height":820},reduced_motion="reduce" if reduced else "no-preference",
                                java_script_enabled=not noscript,service_workers="block")
        ctx.route("**/*",serve)
        p=ctx.new_page()
        p.goto(BASE+"website/",wait_until="load")
        hero=p.locator(".home-intro")
        expect(hero.get_by_role("heading",level=1)).to_have_text("Plan a week of social posts")
        expect(hero.get_by_role("link",name="Start planning free")).to_be_visible()
        assert hero.locator("#tour-calendar img").evaluate("e => e.naturalWidth > 0")
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if os.environ.get("UX_SCREENSHOTS") and not noscript:
            p.screenshot(path=f"/tmp/omni-story-hero-{width}-{reduced}.png")
        story=p.locator(".workflow-story")
        expect(story.locator(".workflow-proof")).to_have_count(3)
        for step in STEPS:
            anchor=story.locator(f'a[href="#{step}"]')
            if width>=900 or step==STEPS[0] or noscript:
                anchor.press("Enter")
                expect(p).to_have_url(BASE+"website/#"+step)
            chapter=p.locator("#"+step)
            chapter.evaluate("e => e.scrollIntoView({block:'start',behavior:'instant'})")
            expect(chapter.locator("h3")).to_be_visible()
            proof=chapter.locator("img")
            proof.scroll_into_view_if_needed()
            assert proof.evaluate("img=>img.decode().then(()=>img.naturalWidth>0)")
            if not noscript:
                chapter.evaluate("e => e.scrollIntoView({block:'start',behavior:'instant'})")
                expect(anchor).to_have_attribute("aria-current","step")
                if reduced:
                    assert chapter.locator("figure").evaluate("e=>getComputedStyle(e).animationName")== "none"
                else:
                    expect(chapter.locator("figure")).to_have_attribute("data-arrived","")
            else:
                expect(chapter.locator("figure")).to_be_visible()
        if not noscript:
            first=p.locator("#workflow-draft")
            first.evaluate("e => e.scrollIntoView({block:'start',behavior:'instant'})")
            expect(story.locator('a[href="#workflow-draft"]')).to_have_attribute("aria-current","step")
        p.get_by_role("heading",name="Start without an account").scroll_into_view_if_needed()
        expect(p.get_by_role("heading",name="Start without an account")).to_be_visible()
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        expect(p.get_by_role("heading",name="On this device")).to_be_visible()
        expect(p.get_by_role("heading",name="With a connected workspace")).to_be_visible()
        if noscript:
            expect(p.locator("#home-practice")).to_be_hidden()
            expect(p.locator("#try-form button[type=submit]")).to_be_hidden()
            expect(p.locator("#try-form").get_by_role("link",name="open the app")).to_be_visible()
            expect(hero.locator("#tour-calendar img")).to_be_visible()
        ctx.close()
        print(f"PASS {width}px reduced={reduced} no-js={noscript}: hero, native anchors, proof, normal scroll")
    browser.close()
