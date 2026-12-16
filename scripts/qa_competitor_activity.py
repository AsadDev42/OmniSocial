"""A creator's local plans are not their complete posting history."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "studio.local.test"


def run(browser, width):
    mobile = width < 700
    context = browser.new_context(viewport={"width": width, "height": 900},
                                  is_mobile=mobile, has_touch=mobile)
    external, errors = [], []

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != HOST:
            external.append(url.netloc)
            return route.abort()
        file = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)

    context.route("**/*", serve)
    page = context.new_page()
    page.set_default_timeout(5000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""if (window === window.top && !localStorage.getItem('sm-accounts-list')) {
        localStorage.setItem('sm-accounts-list', JSON.stringify([
            {name:'Instagram — Studio', user:'@qa_studio'},
            {name:'Instagram — New', user:'@qa_new'}
        ]));
    }""")
    loc = page.locator

    def visit(section):
        if loc("#more-open").is_visible():
            loc("#more-open").click()
            loc(f'[data-more-section="{section}"]').click()
        else:
            loc(f'[data-s="{section}"]').click()
        expect(loc("#s-" + section)).to_be_visible()

    page.goto(f"http://{HOST}/")
    if loc("#entry-manual").is_visible():
        loc("#entry-manual").click()
    visit("analytics")
    loc("#a-platform").select_option("Instagram")
    loc("#a-account").select_option("@qa_studio")
    day = loc("#a-date").input_value()
    loc("#a-followers").fill("205")
    loc("#a-reach").fill("1000")
    loc("#a-engagement").fill("0")
    loc("#a-posts").fill("7")
    loc('[data-act="addStat"]').click()
    expect(loc("#stats")).to_contain_text("posts 7")
    visit("competitors")
    loc("#comp-name").fill("Example studio")
    loc("#comp-platform").select_option("Instagram")
    loc("#comp-handle").fill("@qa_example")
    loc("#comp-cadence").fill("5")
    loc("#comp-add-form button[type=submit]").click()
    panel = loc("[data-playbook-platform='Instagram']")
    picker = panel.get_by_label("Your Instagram account")
    for after_reload in (False, True):
        if after_reload:
            page.reload()
        picker.select_option("@qa_studio")
        expect(panel).to_contain_text("Manual record · " + day)
        expect(panel).to_contain_text("7-day posts: 7")
        expect(panel).to_contain_text("No posts in this queue")
        expect(panel).not_to_contain_text("Empty channel")
        expect(panel).not_to_contain_text("your first")
        expect(panel).to_contain_text("Engagement by reach: 0%")
        expect(panel.locator(".mod-badge")).to_have_count(0)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        picker.select_option("@qa_new")
        expect(panel).to_contain_text("No Analytics record for this scope.")
        expect(panel).not_to_contain_text("7-day posts: 7")
        expect(panel).not_to_contain_text("Active channel")

    picker.select_option("@qa_studio")
    panel.get_by_role("button", name="Draft counter-post for Instagram").click()
    expect(loc("#p-account")).to_have_value("@qa_studio")
    expect(loc("#p-status")).to_have_value("draft")
    expect(loc("#p-date")).to_have_value("")
    assert not external and not errors, (external, errors)
    print(f"{width}px: manual Analytics, empty queue, zero engagement, missing record, reload and draft passed")
    context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        run(browser, width)
    browser.close()
