"""Fresh browser routes: cancel setup once and distinguish a local inbox from publishing."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8749/"


def run(browser, width):
    mobile = width < 500
    ctx = browser.new_context(viewport={"width": width, "height": 720 if mobile else 900},
                              has_touch=mobile, is_mobile=mobile, service_workers="block",
                              reduced_motion="reduce")
    requests = []

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != "localhost:8749" or url.path.startswith("/api/"):
            requests.append(route.request.url)
            return route.abort()
        file = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    page = ctx.new_page()
    page.set_default_timeout(5500)
    loc = page.locator

    def activate(button):
        button.tap() if mobile else button.press("Enter")

    page.goto(BASE + "#accounts")
    compose = loc(("#bottomnav" if mobile else "#nav") + ' [data-s="composer"]')
    activate(compose)
    expect(loc("#s-entry")).to_be_visible()
    expect(compose).to_have_attribute("aria-description", "Choose local planning or sign in")
    activate(loc("#entry-start"))
    page.reload()
    expect(loc("#settings-title")).to_have_text("Sign in for Compose")
    loc("#be-pass").fill("Local fixture only")
    if mobile:
        activate(loc("#entry-back"))
    else:
        # Two activations in the same tick must not queue a second history step.
        loc("#entry-back").evaluate("button => { button.click(); button.click(); }")
    expect(loc("#entry-title")).to_have_text("Compose")
    expect(loc("#entry-title")).to_be_focused()
    expect(loc("#be-pass")).to_have_value("")
    page.go_back()
    expect(loc("#s-accounts")).to_be_visible()
    assert page.url.endswith("#accounts"), page.url
    page.go_forward()
    expect(loc("#s-entry")).to_be_visible()
    assert page.url.endswith("#composer")

    # An ordinary Settings link gives no setup-return control. An older isolated
    # setup entry has a safe fallback without walking to a different history page.
    page.goto(BASE + "#settings")
    expect(loc("#entry-back")).to_be_hidden()
    page.evaluate("""history.replaceState({omniSection:'settings',omniSetup:'composer'}, '', location.href)""")
    page.reload()
    expect(loc("#settings-title")).to_have_text("Sign in for Compose")
    activate(loc("#entry-back"))
    expect(loc("#entry-title")).to_be_focused()
    assert page.url.endswith("#composer")

    # An unconfirmed signed-out browser can still use its personal Inbox directly.
    page.goto(BASE + "#inbox")
    expect(loc("#entry-description")).to_contain_text("without signing in")
    expect(loc("#entry-description")).to_contain_text("No social connection is needed")
    activate(loc("#entry-manual"))
    expect(loc("#s-inbox")).to_be_visible()
    expect(loc("#toast")).to_contain_text("Manual inbox opened. Replies are not sent from this log.")
    expect(loc("#toast")).not_to_contain_text("publishing")
    page.reload()
    expect(loc("#s-inbox")).to_be_visible()
    assert page.evaluate("!localStorage.getItem('sm-backend')") and not requests, requests
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    print(width, "PASS real Back/Forward after setup cancel, reload/password/focus/fallback, explicit local Inbox", flush=True)
    ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        run(browser, width)
    browser.close()
