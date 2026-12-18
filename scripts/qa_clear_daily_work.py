"""Actual website handoff through a saved manual queue row; no network writes."""
import os
import re
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://omni-daily.test/OmniSocial/"


def journey(browser, width):
    ctx = browser.new_context(
        viewport={"width": width, "height": 850}, has_touch=width < 700,
        service_workers="block", reduced_motion="reduce",
    )
    unauthorized = []
    def serve(route):
        req = route.request
        if not req.url.startswith(BASE) or req.method != "GET":
            unauthorized.append((req.method, urlsplit(req.url).path))
            return route.abort()
        file = (ROOT / urlsplit(req.url).path.removeprefix("/OmniSocial/")).resolve()
        if file.is_dir():
            file /= "index.html"
        return route.fulfill(path=file) if file.is_relative_to(ROOT) and file.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    page = ctx.new_page()
    page.set_default_timeout(5500)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)) if "context is sandboxed and lacks the" not in str(e) else None)
    page.goto(BASE + "website/")
    page.get_by_role("link", name="Try the preview", exact=True).click()
    quote = "The real draft from the website stays attached to this post."
    page.locator("#try-platform").select_option("Instagram")
    page.locator("#try-text").fill(quote)
    expect(page.locator("#try-card")).to_contain_text(quote)
    page.get_by_role("button", name="Continue in OmniSocial").click()
    expect(page.locator("#entry-local-note")).to_contain_text("Continue with your Instagram draft")
    page.locator("#entry-manual").click()
    expect(page.locator("#p-text")).to_have_value(quote)
    page.reload()
    expect(page.locator("#p-text")).to_have_value(quote)
    page.locator("#composer-add-account").click()
    page.locator("#ask-ok").click()
    page.locator("#ask-input").fill("@daily_fixture")
    page.locator("#ask-ok").click()
    expect(page.locator("#p-account")).to_have_value("@daily_fixture")
    expect(page.locator("#p-text")).to_have_value(quote)
    if not page.locator("#p-status").is_visible():
        page.locator("#composer-schedule > summary").click()
    page.locator("#p-status").select_option("ready")
    date = page.locator("#p-date")
    date.fill("2026-12-20")
    page.locator("#p-time").fill("14:00")
    page.locator("#add-post-btn").click()
    expect(page.locator("#toast")).to_contain_text("Added to queue")
    page.goto(BASE+"index.html#queue")
    page.reload()
    post = page.locator("#posts .item").filter(has_text=quote)
    expect(post).to_have_count(1)
    expect(post).to_contain_text("@daily_fixture")
    expect(post).to_contain_text(re.compile("manual|post it yourself|post manually", re.I))
    expect(post).not_to_contain_text(re.compile("provider confirmed|automatic publishing scheduled", re.I))
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    assert not unauthorized, unauthorized
    ctx.close()
    print(f"{width}px: website preview → exact draft reload → add account → ready → manual queue row after reload")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox","--disable-dev-shm-usage"])
    for viewport in (320, 390, 768, 1440):
        journey(browser, viewport)
    browser.close()
