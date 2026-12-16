"""Public visitor: real task proof, native controls, and local-only progress."""
from datetime import datetime, timezone
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://omni-proof.test/OmniSocial/"

def serve(route):
    request = route.request
    if not request.url.startswith(BASE) or request.method != "GET" or "/api/" in request.url:
        return route.abort()
    path = (ROOT / urlsplit(request.url).path.removeprefix("/OmniSocial/")).resolve()
    if path.is_dir():
        path /= "index.html"
    if path.is_relative_to(ROOT) and path.is_file():
        return route.fulfill(path=path)
    return route.fulfill(status=404)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width, theme in ((320, "dark"), (390, "light"), (1440, "dark")):
        touch = width < 600
        context = browser.new_context(viewport={"width": width, "height": 900}, has_touch=touch,
                                      is_mobile=touch, reduced_motion="reduce", color_scheme=theme)
        attempts = []
        def capture(route):
            if not route.request.url.startswith(BASE) or route.request.method != "GET" or "/api/" in route.request.url:
                attempts.append(route.request.url)
            return serve(route)
        context.route("**/*", capture)
        page = context.new_page()
        page.clock.set_fixed_time(datetime(2026, 12, 16, 10, tzinfo=timezone.utc))
        page.set_default_timeout(5500)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(BASE + "website/")
        tour = page.get_by_role("group", name="Choose a product screenshot")
        def hit(target):
            expect(target).to_be_visible()
            if touch:
                target.tap()
            else:
                target.focus()
                expect(target).to_be_focused()
                page.keyboard.press("Enter")
        def proof(task, name, expected_file):
            hit(tour.get_by_role("button", name=task, exact=True))
            figure = page.locator(".home-intro figure:visible")
            expect(figure).to_have_count(1)
            action = figure.get_by_role("link", name=name, exact=True)
            expect(action).to_be_visible()
            assert action.bounding_box()["height"] >= 44
            photo = figure.locator("img")
            photo.scroll_into_view_if_needed()
            page.wait_for_function("document.querySelector('.home-intro figure:not([hidden]) img').naturalWidth > 0")
            assert photo.evaluate("img => img.currentSrc.split('/').at(-1)") == expected_file
            if touch:
                size = photo.evaluate("img=>img.width/img.naturalWidth")
                assert size > (0.65 if task == "Calendar" else 0.7), (width, task, size)
            zoom = figure.get_by_role("button", name="Enlarge", exact=False)
            hit(zoom)
            modal = page.get_by_role("dialog")
            expect(modal).to_be_visible()
            assert modal.locator("img").get_attribute("src").endswith(expected_file)
            modal.get_by_role("button", name="Close", exact=True).click()
            expect(modal).to_be_hidden()
            expect(zoom).to_be_focused()
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            return action

        suffix = "-mobile.webp" if touch else ".webp"
        hit(proof("Calendar", "Open the calendar", "calendar" + suffix))
        expect(page).to_have_url(BASE + "index.html#calendar")
        hit(page.locator("#entry-manual"))
        expect(page.locator("#s-calendar.active h1")).to_have_text("Calendar")

        page.goto(BASE + "website/")
        hit(proof("Compose", "See the Compose workflow", "composer" + suffix))
        expect(page).to_have_url(BASE + "website/features.html#features")
        expect(page.get_by_role("heading", name="Write a post and pick a date")).to_be_visible()
        expect(page.get_by_role("link", name="Open Compose", exact=True)).to_be_visible()

        page.goto(BASE + "website/")
        hit(proof("Outreach", "Start an outreach log", "outreach" + suffix))
        expect(page).to_have_url(BASE + "index.html#outreach")
        expect(page.locator("#s-outreach.active h1")).to_have_text("Brand outreach")
        expect(page.locator("#outreach-list")).to_contain_text("No brands yet")
        hit(page.get_by_role("button", name="Add a sending account", exact=True))
        expect(page).to_have_url(BASE + "index.html#accounts")
        hit(page.locator("#add-account-btn"))
        page.locator("#qa-platform").select_option("Instagram")
        page.locator("#qa-handle").fill("@proof_test_studio")
        hit(page.get_by_role("button", name="Save account", exact=True))
        expect(page.locator("#accounts-list")).to_contain_text("@proof_test_studio")
        page.go_back()
        expect(page).to_have_url(BASE + "index.html#outreach")
        sender = page.locator("#o-from")
        expect(sender).to_have_value("")
        page.locator("#o-brand").fill("@proof_test_brand")
        page.locator("#o-date").fill("2026-12-13")
        sender.select_option("@proof_test_studio")
        hit(page.get_by_role("button", name="Record sent message", exact=True))
        expect(page.locator("#toast")).to_contain_text("OmniSocial did not send it")
        page.reload()
        record = page.locator("#outreach-list .item")
        expect(record).to_have_count(1)
        expect(record).to_contain_text("@proof_test_brand")
        expect(record).to_contain_text("@proof_test_studio")
        expect(record).to_contain_text("First follow-up · Due today · 2026-12-16")
        assert not attempts and not errors, (attempts, errors)
        print(f"{width}px {theme}: source/zoom/return focus, Calendar, Compose guide, fresh Outreach account and durable no-send record passed", flush=True)
        context.close()

    no_js = browser.new_context(java_script_enabled=False, viewport={"width": 320, "height": 900})
    no_js.route("**/*", serve)
    page = no_js.new_page()
    page.goto(BASE + "website/")
    expect(page.locator(".home-intro figure:visible")).to_have_count(1)
    calendar = page.get_by_role("link", name="Open the calendar")
    expect(calendar).to_have_attribute("href", "../index.html#calendar")
    calendar.click()
    expect(page).to_have_url(BASE + "index.html#calendar")
    no_js.close()

    missing = browser.new_context(viewport={"width":320,"height":900}, has_touch=True, is_mobile=True)
    missing.route("**/*", serve)
    missing.route("**/outreach-mobile.webp", lambda route: route.fulfill(status=404))
    page = missing.new_page()
    page.goto(BASE + "website/")
    page.get_by_role("button", name="Outreach", exact=True).tap()
    photo = page.locator("#tour-outreach img")
    photo.scroll_into_view_if_needed()
    page.wait_for_function("document.querySelector('#tour-outreach img').naturalWidth === 1280")
    expect(page.get_by_role("link", name="Start an outreach log")).to_be_visible()
    print("320px: no-JS Calendar link and missing mobile proof desktop fallback passed", flush=True)
    browser.close()
