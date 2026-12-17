"""Check actual Queue and Compose selects without a provider or production session."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = "http://localhost:8871/"
HANDLE = "@acme_very_long_account_for_exact_queue"
SEED = {
    "sm-accounts-list": [{"name": p, "user": HANDLE} for p in ("Instagram", "TikTok")],
    "sm-posts": [
        {"id": 88, "platform": "Instagram", "account": HANDLE, "text": "Fictional Instagram caption", "status": "draft"},
        {"id": 89, "platform": "TikTok", "account": HANDLE, "text": "Fictional TikTok caption", "status": "draft"},
    ],
}

def metric(control):
    return control.evaluate("""select => {
      const style = getComputedStyle(select);
      const canvas = document.createElement('canvas').getContext('2d');
      canvas.font = style.font;
      const box = select.getBoundingClientRect();
      const label = select.selectedOptions[0].textContent.trim();
      const axis = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'];
      return {label, height: box.height,
        text: canvas.measureText(label).width,
        inner: box.width - axis.reduce((sum, key) => sum + parseFloat(style[key]), 0),
        arrow: style.backgroundImage, inset: style.backgroundPositionX, native: style.appearance,
        focus: style.outlineStyle};
    }""")

def run(browser, width, theme, forced=False):
    mobile = width < 761
    context = browser.new_context(viewport={"width": width, "height": 900},
                                  is_mobile=mobile, has_touch=mobile, service_workers="block",
                                  reduced_motion="reduce", forced_colors="active" if forced else "none")
    context.set_default_timeout(5000)
    external = []
    def route(r):
        u = urlsplit(r.request.url)
        if u.netloc != urlsplit(URL).netloc:
            external.append(u.netloc)
            return r.abort()
        file = ROOT / (u.path.lstrip("/") or "index.html")
        return r.fulfill(path=file) if file.is_file() else r.fulfill(status=404)
    context.route("**/*", route)
    context.add_init_script("if(window===top){for (const [key,value] of Object.entries(" + json.dumps(SEED) +
                            ")) if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(value));" +
                            "if(!localStorage.getItem('sm-theme'))localStorage.setItem('sm-theme'," +
                            json.dumps(theme) + ");localStorage.setItem('sm-theme-version','2');}")
    page = context.new_page()
    errors = []
    def record(error):
        if (str(error) == "Failed to read the 'serviceWorker' property from 'Navigator': Service worker is disabled because the context is sandboxed and lacks the 'allow-same-origin' flag."
            and (error.stack or "").splitlines()[1:] == ["    at <anonymous>:3:15", "    at <anonymous>:5:7"]):
            return  # Playwright's instrumentation probes the sandboxed preview frame.
        errors.append((str(error), error.stack))
    page.on("pageerror", record)
    nav = "#bottomnav" if mobile else "#nav"
    def hit(control):
        return control.tap() if mobile else control.click()
    def go(section):
        hit(page.locator(nav + ' [data-s="' + section + '"]'))
        expect(page.locator("#s-" + section)).to_have_class("section active")
    def check(control, fit=True):
        value = metric(control)
        assert value["height"] >= (44 if mobile else 40), (width, value)
        if fit:
            assert value["inner"] >= value["text"], (width, theme, value)
        if forced:
            assert value["native"] == "auto" and value["arrow"] == "none", value
        else:
            assert value["native"] == "none" and value["inset"] == "calc(100% - 12px)", value
            assert "%23555559" in value["arrow"] if theme == "light" else "%23b8b8ba" in value["arrow"], value
        return value
    try:
        page.goto(URL + "#dashboard")
        expect(page.locator("html")).to_have_attribute("data-theme",theme)
        go("queue")
        if mobile:
            expect(page.locator("#q-platform")).not_to_be_visible()
            hit(page.get_by_role("button", name="Filters", exact=True))
        queue = page.locator("#s-queue")
        platform = queue.get_by_label("Filter by platform")
        account = queue.get_by_label("Filter by account")
        sort = queue.get_by_label("Sort", exact=True)
        scope = queue.get_by_label("Filter by workspace")
        original = check(platform)
        check(account)
        platform.select_option("Google Business Profile")
        platform_selected = check(platform)
        platform.select_option("")
        sort.focus()
        sort.press("Home")
        sort.press("ArrowDown")
        expect(sort).to_have_value("manual")
        sorted_by = check(sort)
        assert sorted_by["focus"] != "none"
        scope.select_option("personal")
        check(scope)
        chosen = account.locator("option").filter(has_text="Instagram").first
        choice_label = chosen.text_content()
        account.select_option(chosen.get_attribute("value"))
        check(account, fit=False)
        expect(page.locator("#q-count")).to_contain_text(choice_label)
        expect(page.locator("#posts")).to_contain_text("Fictional Instagram caption")
        expect(page.locator("#posts")).not_to_contain_text("Fictional TikTok caption")
        assert page.evaluate("document.documentElement.scrollWidth") == width

        go("composer")
        compose = page.locator("#s-composer").get_by_label("Platform", exact=True)
        compose.select_option("Google Business Profile")
        composing = check(compose)
        assert page.evaluate("document.documentElement.scrollWidth") == width
        assert not external and not errors, (external, errors)
        print(f"{width}px {theme}{' forced colors' if forced else ''}: "
              f"Queue text {original['inner']:.0f}px, selected platform {platform_selected['inner']:.0f}px, "
              f"Compose destination {composing['inner']:.0f}px; fits, focus, exact account, no overflow", flush=True)
    finally:
        context.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                     args=["--no-sandbox", "--disable-dev-shm-usage"])
        for width, theme in ((320, "dark"), (390, "light"), (768, "light"), (1440, "dark")):
            run(browser, width, theme)
        run(browser, 390, "light", forced=True)
        browser.close()
