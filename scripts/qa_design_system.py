"""Browser regression checks for visible controls and shared design rules."""
from pathlib import Path
from urllib.parse import urlsplit
import os

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
domain = "http://localhost:8874"
app_routes = ["dashboard", "composer", "queue", "calendar", "outreach", "whatsapp",
              "accounts", "connect", "analytics", "team", "library", "settings",
              "contacts", "inbox", "competitors", "campaigns", "sites"]
public_routes = ["website/", "website/features.html", "website/publishing.html",
                 "website/pricing.html", "website/roadmap.html", "website/faq.html",
                 "website/compare.html", "website/platforms.html", "website/automation.html",
                 "website/changelog.html", "help.html", "privacy.html", "terms.html", "404.html"]


def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != "localhost:8874":
        return route.abort()
    file = root / url.path.strip("/")
    if file.is_dir():
        file = file / "index.html"
    return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                          args=["--no-sandbox", "--disable-dev-shm-usage"])
    legacy = browser.new_context(color_scheme="dark", service_workers="block")
    legacy.route("**/*", serve)
    check = legacy.new_page()
    check.goto(domain + "/website/")
    expect(check.locator("html")).to_have_attribute("data-theme", "light")
    check.evaluate("localStorage.setItem('sm-theme','dark')")
    check.goto(domain + "/#dashboard")
    expect(check.locator("html")).to_have_attribute("data-theme", "light")
    check.locator("#entry-manual").click()
    expect(check.locator("#dash-stats")).to_have_count(0)
    check.locator("#header-profile-btn").press("Enter")
    check.get_by_role("menuitem", name="Switch to dark theme").click()
    expect(check.locator("html")).to_have_attribute("data-theme", "dark")
    check.goto(domain + "/website/")
    expect(check.locator("html")).to_have_attribute("data-theme", "dark")
    check.goto(domain + "/#dashboard")
    check.locator("#header-profile-btn").press("Enter")
    check.get_by_role("menuitem", name="Switch to light theme").click()
    expect(check.locator("html")).to_have_attribute("data-theme", "light")
    legacy.close()
    for width in (320, 390, 768, 1024, 1440):
        for theme in ("light", "dark"):
            context = browser.new_context(viewport={"width": width, "height": 860},
                                          has_touch=width < 761, service_workers="block",
                                          color_scheme=theme)
            context.add_init_script(f"""localStorage.setItem("sm-theme-version","2"); localStorage.setItem("sm-theme","{theme}");""")
            context.route("**/*", serve)
            page = context.new_page()
            page.goto(domain + "/#queue")
            # A clean browser must choose how to work before Queue is available.
            expect(page.locator("#s-entry")).to_be_visible()
            expect(page.locator("#s-queue")).to_be_hidden()
            page.get_by_role("button", name="Plan on this device", exact=True).click()
            expect(page).to_have_url(domain + "/#queue")
            expect(page.locator("#s-entry")).to_be_hidden()
            expect(page.locator("#s-queue")).to_be_visible()
            for path in [*("#" + x for x in app_routes), *public_routes]:
                page.goto(domain + "/" + path)
                assert page.evaluate("document.documentElement.scrollWidth") == width, (width, theme, path)
            page.goto(domain + "/#queue")
            filter_button = page.locator("#q-filter-toggle")
            expect(filter_button).to_be_visible()
            expect(page.locator("#q-toolbar")).to_be_hidden()
            expect(page.locator("#q-search")).to_be_visible()
            expect(page.locator("#q-chips")).to_be_visible()
            ready_chip = page.locator('#q-chips [data-q-status="ready"]')
            ready_chip.focus()
            page.keyboard.press("Space")
            expect(ready_chip).to_be_focused()
            expect(ready_chip).to_have_attribute("aria-pressed", "true")
            assert ready_chip.evaluate("e => e.matches(':focus-visible')")
            expect(ready_chip).to_have_css("outline-style", "solid")
            expect(ready_chip).to_have_css("outline-width", "2px")
            page.goto(domain + "/#dashboard")
            page.get_by_role("button", name="New post", exact=True).click()
            expect(page.locator("#s-composer")).to_be_visible()
            if width < 761:
                page.locator("#more-open").click()
                sheet = page.locator("#more-sheet")
                for group, destination in (("Daily work", "Library"), ("Conversations", "Inbox"),
                                           ("Growth", "Analytics"), ("Workspace", "Team")):
                    section = sheet.get_by_role("group", name=group, exact=True)
                    expect(section.get_by_role("button", name=destination, exact=True)).to_be_visible()
                sheet.get_by_role("button", name="Close", exact=True).click()
                expect(sheet).to_be_hidden()
                page.locator("#cmd-open").click()
                expect(page.locator("#cmd-input")).to_be_focused()
                page.keyboard.press("Escape")
                expect(page.locator("#cmd")).to_be_hidden()
            page.goto(domain + "/#composer")
            expect(page.locator("#cancel-edit")).to_be_hidden()
            expect(page.locator("#discard-draft")).to_be_hidden()
            caption = page.locator("#p-text")
            expect(caption).to_be_visible()
            caption.scroll_into_view_if_needed()
            assert caption.evaluate("""e => {
                const r = e.getBoundingClientRect();
                return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === e;
            }""")
            caption.fill("Design system test draft")
            expect(caption).to_have_value("Design system test draft")
            tools = page.get_by_text("Caption tools", exact=True)
            tools.click()
            expect(page.get_by_role("button", name="Open UTM link builder", exact=True)).to_be_visible()
            expect(page.get_by_role("button", name="Suggest opening lines")).to_be_visible()
            page.locator("#composer-schedule > summary").click()
            expect(page.get_by_role("button", name="Suggest a posting time")).to_be_visible()
            button = page.locator("#add-post-btn")
            radius = button.evaluate("e => getComputedStyle(e).borderRadius")
            radius_token = button.evaluate("e => getComputedStyle(e).getPropertyValue('--button-radius').trim()")
            color = button.evaluate("e => getComputedStyle(e).backgroundColor")
            assert radius_token and radius == "8px" and color == "rgb(105, 56, 220)"
            if width < 761:
                search = page.locator("#cmd-open")
                expect(search).to_be_visible()
                assert search.evaluate("e => e.getBoundingClientRect().height") >= 44
                expect(page.get_by_role("navigation", name="Primary navigation")).to_be_visible()
            page.goto(domain + "/website/")
            page.mouse.move(0, 0)
            # Visible input boundaries and selected tabs must not rely on decorative lines.
            contrast = page.evaluate("""() => {
                const nums = css => css.match(/[0-9.]+/g).map(Number);
                const lum = color => color.slice(0,3).map(c => {
                    c /= 255;
                    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
                }).reduce((sum,c,i) => sum + c * [.2126,.7152,.0722][i], 0);
                const contrast = (a,b) => {
                    const x = lum(a), y = lum(b);
                    return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
                };
                const body = nums(getComputedStyle(document.body).backgroundColor);
                const fields = ['#try-platform','#try-text','#try-media'].map(sel => {
                    const style = getComputedStyle(document.querySelector(sel));
                    const border = nums(style.borderTopColor), fill = nums(style.backgroundColor);
                    const alpha = border[3] ?? 1;
                    const rendered = border.slice(0,3).map((channel,i) => channel * alpha + fill[i] * (1-alpha));
                    return contrast(rendered,body);
                });
                const tab = document.querySelector('.demo-tab[aria-selected=true]');
                const tabStyle = getComputedStyle(tab);
                const selected = getComputedStyle(tab,'::after');
                return {fields, selected: contrast(nums(selected.backgroundColor), nums(tabStyle.backgroundColor))};
            }""")
            assert min(contrast["fields"]) >= 3 and contrast["selected"] >= 3, (width, theme, contrast)
            preview_jump = page.get_by_role("link", name="Try the preview", exact=True)
            expect(preview_jump).to_have_attribute("href", "#try-form")
            site_button = page.locator(".home-intro").get_by_role("link", name="Start planning free", exact=True)
            expect(site_button).to_be_visible()
            expect(site_button).to_have_attribute("href", "../index.html")
            assert site_button.evaluate("e => getComputedStyle(e).getPropertyValue('--button-radius').trim()") == radius_token
            expect(site_button).to_have_css("border-radius", radius)
            expect(site_button).to_have_css("background-color", color)
            assert page.locator(".skip").evaluate("e => getComputedStyle(e).clipPath") != "none"
            page.keyboard.press("Tab")
            expect(page.locator(".skip")).to_be_focused()
            assert page.locator(".skip").evaluate("e => getComputedStyle(e).clipPath") == "none"
            print(f"{width}px {theme}: {len(app_routes)+len(public_routes)} routes, caption, action states and shared controls passed", flush=True)
            context.close()
