"""Test website → existing sign-in / local draft on isolated same-origin HTML."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
BASE="https://omni-website.test/OmniSocial/"


def exercise(browser, width, dark, reduced):
    ctx=browser.new_context(viewport={"width":width,"height":800}, has_touch=width<700,
                            reduced_motion="reduce" if reduced else "no-preference",service_workers="block")
    forbidden=[]
    def serve(route):
        req=route.request
        if not req.url.startswith(BASE) or req.method!="GET":
            forbidden.append((req.method, req.url))
            return route.abort()
        path=(ROOT / urlsplit(req.url).path.removeprefix("/OmniSocial/")).resolve()
        if path.is_dir(): path/="index.html"
        return route.fulfill(path=path) if path.is_relative_to(ROOT) and path.is_file() else route.fulfill(status=404)
    ctx.route("**/*",serve)
    page=ctx.new_page()
    requests=[]
    errors=[]
    page.on("request",lambda req:requests.append(req.url))
    page.on("pageerror",lambda error:errors.append(str(error)) if "context is sandboxed and lacks the 'allow-same-origin' flag" not in str(error) else None)
    theme="dark" if dark else "light"
    page.add_init_script(f'if (window === window.top) {{ localStorage.setItem("sm-theme-version","2");localStorage.setItem("sm-theme","{theme}"); }}')
    page.goto(BASE+"website/",wait_until="load")
    expect(page.get_by_role("heading",name="Plan a week of social posts",exact=True)).to_be_visible()
    assert page.locator("canvas").count()==0
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    home=page.locator(".home-intro")
    expect(home.locator("#tour-calendar img")).to_be_visible()
    expect(home.locator("#tour-calendar img")).to_have_js_property("complete",True)
    assert home.locator("#tour-calendar img").evaluate("(img) => img.naturalWidth > 0")
    assert not home.locator("h1").evaluate("e => e.getAnimations().length")
    expect(page.locator("#home-practice")).not_to_have_attribute("open","")
    expect(page.locator("#try-form").get_by_role("combobox")).to_have_count(1)
    page.locator("#home-practice > summary").press("Enter")
    expect(page.locator("#home-practice")).to_have_attribute("open","")
    state = page.locator("#panel-queue [data-cycle]").first
    previous = state.get_attribute("aria-label")
    state.press("Enter")
    expect(state).not_to_have_attribute("aria-label",previous)
    home.get_by_role("button",name="Compose",exact=True).press("Enter")
    expect(home.locator("#tour-compose")).to_be_visible()
    selected=home.locator("#tour-compose")
    assert selected.evaluate("e=>getComputedStyle(e).animationName") == ("none" if reduced else "product-interaction-in")

    sign=page.locator("header").get_by_role("link",name="Sign in",exact=True)
    expect(sign).to_be_visible()
    assert sign.evaluate("e=>{const r=e.getBoundingClientRect(); return r.left>=0 && r.right<=innerWidth && r.height>=40}")
    sign.click()
    expect(page.locator("#settings-title")).to_have_text("Sign in for Overview")
    expect(page.locator("#be-url")).to_be_focused()
    expect(page.locator("#be-email")).to_be_visible()
    expect(page.locator("#be-signin-btn")).to_be_visible()
    assert page.evaluate("location.hash==='#settings' && !new URL(location.href).searchParams.has('entry')")
    page.locator("#entry-back").press("Enter")
    expect(page.get_by_role("button",name="Write a draft",exact=True)).to_be_visible()

    page.goto(BASE+"website/",wait_until="load")
    page.locator(".home-intro").get_by_role("link",name="Start planning free",exact=True).click()
    page.get_by_role("button",name="Write a draft",exact=True).press("Enter")
    expect(page.locator("#p-text")).to_be_focused()
    if width<700:
        page.locator("#more-open").press("Enter")
        expect(page.locator("#more-sheet")).to_be_visible()
        assert page.locator("#more-list").evaluate("e=>getComputedStyle(e).animationName")==("none" if reduced else "workspace-menu-content-in")
        page.keyboard.press("Escape")
        expect(page.locator("#more-sheet")).to_be_hidden()

    page.goto(BASE+"website/",wait_until="load")
    page.locator(".home-intro").get_by_role("link",name="Try the preview",exact=True).click()
    draft="Website fixture caption, not published"
    page.locator("#try-text").fill(draft)
    page.locator("#try-platform").select_option("TikTok")
    expect(page.locator("#try-card")).to_contain_text(draft)
    page.get_by_role("button",name="Continue in OmniSocial",exact=True).click()
    expect(page.locator("#p-text")).to_have_value(draft)
    expect(page.locator("#p-platform")).to_have_value("TikTok")
    page.reload(wait_until="load")
    expect(page.locator("#p-text")).to_have_value(draft)
    expect(page.locator("#p-platform")).to_have_value("TikTok")
    for path in ("website/pricing.html","website/tools/utm-builder.html"):
        page.goto(BASE+path,wait_until="load")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),path
        page.locator("header").get_by_role("link",name="Sign in",exact=True).click()
        expect(page.locator("#be-url")).to_be_focused()
    page.goto(BASE+"website/#client-example",wait_until="load")
    expect(page.locator("#home-practice")).to_have_attribute("open","")
    client_example=page.locator("#client-example")
    expect(client_example.locator("h3")).to_contain_text("1 of 4")
    client_example.locator(".btn").press("Enter")
    expect(client_example.locator("h3")).to_contain_text("2 of 4")
    assert not any("three-stage.js" in v or "three-stage.css" in v for v in requests),requests
    assert not forbidden,forbidden
    assert not errors,errors
    print(f"PASS {width}px {theme}{' reduced' if reduced else ''}: sign-in and Back, planner, editable preview handoff, motion and no WebGL")
    ctx.close()


if __name__ == "__main__":
  with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
    for width,dark,reduced in ((320,False,False),(390,True,False),(1024,False,False),(1440,True,False),(390,False,True)):
        exercise(browser,width,dark,reduced)
    browser.close()
