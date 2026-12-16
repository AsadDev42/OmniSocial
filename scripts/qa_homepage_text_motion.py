"""Coverage of one-shot homepage text motion, without requiring a deployment."""
import os
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("OMNI_MARKETING_BASE", "http://127.0.0.1:8841/OmniSocial/website/")
TITLE = "Plan your social week. See what’s ready."
CHECK = """
  window.motionStarts = [];
  window.featureRevealStarts = 0;
  document.addEventListener('animationstart', event => {
    if (event.animationName.startsWith('home-')) window.motionStarts.push(event.animationName);
    if (event.animationName === 'home-heading-in' && event.target.id === 'features') window.featureRevealStarts++;
  });
"""
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, theme in ((320, "dark"), (390, "light"), (768, "dark"), (1440, "light")):
        ctx = b.new_context(viewport={"width":width,"height":900}, color_scheme=theme, service_workers="block")
        ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE.rsplit("/website/",1)[0]+"/") else route.abort())
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script(CHECK)
        page.goto(BASE)
        title = page.get_by_role("heading", name=TITLE, exact=True)
        expect(title).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        page.wait_for_function("() => motionStarts.filter(n=>n==='home-word-rise').length===7 && motionStarts.includes('home-marker-sweep')")
        page.wait_for_function("() => Array.from(document.querySelectorAll('.home-motion-word')).every(x=>getComputedStyle(x).opacity==='1')")
        heading = page.locator("#features")
        heading.scroll_into_view_if_needed()
        expect(heading).to_have_class("home-revealed")
        page.wait_for_function("() => featureRevealStarts === 1")
        page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
        heading.scroll_into_view_if_needed()
        page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        assert page.evaluate("featureRevealStarts") == 1
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        expect(page.locator(".home-proof img")).to_be_visible()
        if width in (390,1440):
            page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
            page.screenshot(path=f"/tmp/omni-motion-{width}.png")
        assert not errors, errors
        print(f"{width}px {theme}: exact title, seven one-shot word starts, one marker sweep, once-only scroll reveal", flush=True)
        ctx.close()

    for settings in ({"reduced_motion":"reduce"},{"java_script_enabled":False}):
        ctx = b.new_context(viewport={"width":390,"height":900}, service_workers="block", **settings)
        page = ctx.new_page()
        page.goto(BASE)
        expect(page.get_by_role("heading", name=TITLE, exact=True)).to_be_visible()
        expect(page.locator("#try-form")).to_be_visible()
        expect(page.get_by_role("heading",name="What you can do without connecting")).to_be_visible()
        if settings.get("reduced_motion"):
            assert page.locator(".home-motion-word").first.evaluate("el=>getComputedStyle(el).animationName")== "none"
            assert page.locator("[data-home-marker]").evaluate("el=>getComputedStyle(el,'::after').animationName")== "none"
            assert page.locator("[data-home-reveal].home-revealed").count()==0
        page.goto(BASE+"features.html")
        assert page.locator(".home-motion-word,[data-home-reveal]").count()==0
        print(f"{settings}: readable headings and form without motion; detail pages do not use home motion", flush=True)
        ctx.close()
    b.close()
