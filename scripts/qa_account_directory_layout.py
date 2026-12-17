"""Verify the open directory, unchanged account controls, and exact platform on touch and keyboard."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8994/"
FIXTURES = [
    {"name": "Instagram", "user": "@studio_north", "url": "", "color": "#8b5cf6"},
    {"name": "Google Business Profile", "user": "Studio North & Partners", "url": "", "color": "#8b5cf6"},
    {"name": "WhatsApp Business", "user": "15551234567", "url": "", "color": "#8b5cf6"},
]


def run(browser, width, theme):
    touch = width < 760
    context = browser.new_context(viewport={"width": width, "height": 920}, is_mobile=touch,
                                  has_touch=touch, service_workers="block", reduced_motion="reduce")
    seed = {"sm-accounts-list": json.dumps(FIXTURES), "sm-theme": theme, "sm-theme-version": "2"}
    context.add_init_script("if(window===top)for(const [k,v] of Object.entries(" + json.dumps(seed)
                            + ")) if(localStorage.getItem(k)===null)localStorage.setItem(k,v);")
    external = []

    def route(req):
        url = urlsplit(req.request.url)
        if url.netloc != "localhost:8994":
            external.append(url.netloc)
            return req.abort()
        file = ROOT / (url.path.strip("/") or "index.html")
        return req.fulfill(path=file) if file.is_file() else req.abort()

    context.route("**/*", route)
    p = context.new_page()
    p.set_default_timeout(6000)
    p.goto(BASE + "#accounts")
    loc = p.locator
    expect(loc("html")).to_have_attribute("data-theme", theme)
    expect(loc("#s-accounts")).to_be_visible()
    expect(loc("#accounts-list .item")).to_have_count(3)
    expect(loc("#accounts-list .item").first).to_contain_text("Not connected")
    assert loc("#s-accounts .account-workbench").evaluate("(e) => getComputedStyle(e).borderBlockStartWidth") == "0px"
    assert loc("#accounts-conn-summary").evaluate("(e) => getComputedStyle(e).borderInlineStartWidth") == "0px"
    choice = p.get_by_role("button", name="Add Google Business Profile account", exact=True)
    assert choice.evaluate("(e) => getComputedStyle(e).borderInlineStartWidth") == "0px"
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")

    # Visual and keyboard order must agree: the main action comes first.
    loc("#accounts-title").focus()
    p.keyboard.press("Tab")
    expect(loc("#add-account-btn")).to_be_focused()
    p.keyboard.press("Tab")
    expect(p.get_by_role("button", name="Manage connections", exact=True)).to_be_focused()

    if touch:
        category, status = (loc(sel).bounding_box() for sel in ("#acc-group", "#acc-conn"))
        assert (category["y"] == status["y"]) == (width > 360), (category, status)
        for target in (choice, loc("#accounts-list .item").first.get_by_role("button", name="Connection details for Instagram @studio_north")):
            assert target.bounding_box()["height"] >= 44

    search = loc("#acc-search")
    search.fill("GBP")
    expect(loc("#accounts-list .item")).to_have_count(1)
    expect(loc("#accounts-list")).to_contain_text("Studio North & Partners")
    loc("#acc-group").select_option("chat")
    expect(loc("#accounts-list")).to_contain_text("No matching accounts")
    loc("#acc-group").select_option("")
    search.fill("")
    expect(loc("#accounts-list .item")).to_have_count(3)

    if touch:
        choice.tap()
    else:
        choice.press("Enter")
    dialog = loc("#account-add-dialog")
    expect(dialog).to_be_visible()
    expect(loc("#qa-platform")).to_have_value("Google Business Profile")
    expect(loc("#qa-handle")).to_be_focused()
    loc("#account-add-cancel").click()
    expect(dialog).to_be_hidden()
    expect(choice).to_be_focused()
    expect(loc("#accounts-list .item")).to_have_count(3)

    # The quiet row action still opens the exact same route and title.
    p.get_by_role("button", name="Connection details for Instagram @studio_north", exact=True).click()
    expect(loc("#connections-title")).to_have_text("Connection details")
    expect(loc("#connect-list .item")).to_have_count(1)
    expect(loc("#connect-list")).to_contain_text("@studio_north")
    p.go_back()
    expect(loc("#accounts-list .item")).to_have_count(3)
    assert not external, external
    print(width, theme, "PASS: flat directory, usable controls, exact editor and route, focus return", flush=True)
    context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (320, 390, 1440):
        for theme in ("light", "dark"):
            run(browser, width, theme)
    browser.close()
