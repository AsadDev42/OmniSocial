"""Overview labels what Compose will open, without treating resumes as new posts."""
from pathlib import Path
from urllib.parse import urlsplit
import os
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://quick-start.test/OmniSocial/"
CAPTION, COMMENT = "A caption started yesterday", "An unfinished first comment"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390):
        ctx = browser.new_context(viewport={"width": width, "height": 820}, has_touch=True,
                                  is_mobile=True, reduced_motion="reduce")
        denied, errors = [], []
        def assets(route):
            req = route.request
            url = urlsplit(req.url)
            if not req.url.startswith(BASE) or req.method != "GET" or "/api/" in url.path:
                denied.append((req.method, req.url))
                return route.abort()
            file = ROOT / url.path.removeprefix("/OmniSocial/")
            if file.is_dir():
                file /= "index.html"
            return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
        ctx.route("**/*", assets)
        page = ctx.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(BASE + "website/")
        l = page.locator
        l(".home-intro").get_by_role("link", name="Start planning free", exact=True).tap()
        l("#entry-manual").tap()
        expect(l("#p-text")).to_be_focused()
        l('#bottomnav [data-s="dashboard"]').tap()
        cta = l('#s-dashboard .workspace-intro [data-act="openNewPost"]')
        raw = lambda: page.evaluate("localStorage.getItem('sm-composer-draft-v2')")
        expect(cta).to_have_text("New post")
        expect(l('#s-dashboard [data-act="openNewPost"]')).to_have_count(1)
        expect(l("#dash-next .first-plan-steps li")).to_have_count(3)
        expect(l("#dash-next").get_by_role("button")).to_have_count(0)
        expect(l("#dash-next").get_by_role("link", name="Walk through a client example")).to_have_attribute("href", "website/index.html#client-example")
        expect(l("#s-dashboard .workspace-next")).to_have_css("background-image", "none")
        assert cta.bounding_box()["height"] >= 44
        cta.tap()
        expect(l("#p-text")).to_be_visible()
        expect(l("#p-text")).to_have_value("")
        expect(l("#p-text")).to_be_focused()
        assert raw() is None
        l("#p-text").fill(CAPTION)
        if not l("#p-comment").is_visible():
            l("#composer-first-comment > summary").tap()
        l("#p-comment").fill(COMMENT)
        saved = raw()
        l('#bottomnav [data-s="dashboard"]').tap()
        expect(cta).to_have_text("Continue draft")
        expect(l('#s-dashboard [data-act="openNewPost"]')).to_have_count(1)
        expect(l("#dash-next .first-plan-steps")).to_contain_text("Finish your draft")
        expect(l("#dash-sub")).not_to_contain_text("first post")
        expect(l("#dash-next")).not_to_contain_text("Select New post")
        page.reload()
        expect(cta).to_have_text("Continue draft")
        assert cta.bounding_box()["height"] >= 44
        cta.tap()
        expect(l("#p-text")).to_have_value(CAPTION)
        expect(l("#p-comment")).to_have_value(COMMENT)
        expect(l("#p-text")).to_be_focused()
        assert raw() == saved
        l("#p-text").fill("")
        l('#bottomnav [data-s="dashboard"]').tap()
        expect(cta).to_have_text("Continue draft")
        cta.tap()
        expect(l("#p-text")).to_have_value("")
        expect(l("#p-comment")).to_have_value(COMMENT)
        l("#discard-draft").tap()
        expect(l("#ask-cancel")).to_be_focused()
        l("#ask-ok").tap()
        l('#bottomnav [data-s="dashboard"]').tap()
        expect(cta).to_have_text("New post")
        assert raw() is None
        assert page.evaluate("!JSON.parse(localStorage.getItem('sm-posts')||'[]').length")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert not denied and not errors, (denied, errors)
        print(width, "fresh New post, existing Continue draft after reload, comment-only resume, explicit discard resets label, no posts added", flush=True)
        ctx.close()
    browser.close()
