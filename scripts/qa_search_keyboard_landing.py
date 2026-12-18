"""Real Workspace Search navigation from its visible trigger and keyboard shortcut."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(os.environ.get("OMNI_QA_SOURCE_ROOT", Path(__file__).resolve().parents[1])).resolve()
BASE = "http://search-landing.test/"
DRAFT = "Fictional studio search-first draft"
POST = "Fictional existing exact clip"
HANDLE = "@north_search_fixture"
BRAND = "@north_studio_fixture"


def run(browser, width):
    touch = width < 500
    with browser.new_context(viewport={"width": width, "height": 760}, is_mobile=touch,
                             has_touch=touch, reduced_motion="reduce") as context:
        traffic, errors = [], []

        def serve(route):
            request = route.request
            if not request.url.startswith(BASE) or request.method != "GET" or request.url.startswith(BASE + "api/"):
                traffic.append((request.method, request.url))
                return route.abort()
            name = request.url.removeprefix(BASE).split("?", 1)[0] or "index.html"
            file = (ROOT / name).resolve()
            return route.fulfill(path=file) if file.is_relative_to(ROOT) and file.is_file() else route.fulfill(status=404)

        context.route("**/*", serve)
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(6000)
        page.goto(BASE + "#dashboard")
        keys, loc = page.keyboard, page.locator
        cdp = context.new_cdp_session(page)
        cdp.send("Accessibility.enable")

        def tab(selector):
            for _ in range(110):
                if page.evaluate("selector=>document.activeElement.matches(selector)", selector):
                    return
                keys.press("Tab")
            raise AssertionError(("unreachable by Tab", width, selector))

        def ax_heading(selector, title):
            el = loc(selector)
            expect(el).to_be_focused()
            assert el.evaluate("""e=>{
                const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+Math.min(r.width/2,25),r.y+r.height/2);
                return e.contains(hit)&&e.tabIndex===-1;
            }"""), (selector, width)
            document = cdp.send("DOM.getDocument")["root"]["nodeId"]
            node = cdp.send("DOM.querySelector", {"nodeId": document, "selector": selector})["nodeId"]
            ax = cdp.send("Accessibility.getPartialAXTree", {"nodeId": node, "fetchRelatives": False})["nodes"][0]
            assert ax["role"]["value"] == "heading" and ax["name"]["value"] == title, ax
            assert any(p["name"] == "focused" and p["value"]["value"] for p in ax["properties"]), ax

        def search(query, selected=None, header=False, where=None):
            if header:
                tab("#cmd-open")
                keys.press("Enter")
            else:
                keys.press("Control+k")
            expect(loc("#cmd-input")).to_be_focused()
            keys.type(query)
            result = loc('#cmd-list [aria-selected="true"]')
            if where:
                for _ in range(30):
                    if result.locator(".where").inner_text() == where:
                        break
                    keys.press("ArrowDown")
                expect(result.locator(".where")).to_have_text(where)
            expect(result.locator("> span").first).to_contain_text(selected or query)
            keys.press("Enter")
            expect(loc("#cmd")).not_to_be_visible()

        # Lock and setup help are actual destinations, not the hidden Calendar behind them.
        search("Calendar", header=True)
        expect(loc("#s-entry")).to_be_visible()
        expect(loc("#s-calendar")).not_to_be_visible()
        ax_heading("#entry-title", "Calendar")
        for selector in ("#entry-manual", "#entry-start", "#s-entry a"):
            keys.press("Tab")
            expect(loc(selector)).to_be_focused()
        keys.press("Enter")
        expect(page.get_by_role("heading", name="Help", exact=True)).to_be_visible()
        page.go_back()
        expect(loc("#s-entry")).to_be_visible()
        tab("#entry-manual")
        keys.press("Enter")
        expect(loc("#s-calendar")).to_be_visible()

        # The initial repro: the first Tab after Search reaches the task, not Language.
        search("Social accounts", header=True)
        ax_heading("#accounts-title", "Social accounts")
        keys.press("Tab")
        expect(loc("#add-account-btn")).to_be_focused()
        keys.press("Control+k")
        expect(loc("#cmd-input")).to_be_focused()
        keys.press("Escape")
        expect(loc("#add-account-btn")).to_be_focused()
        expect(page).to_have_url(BASE + "#accounts")

        # Ctrl+K with a real in-progress caption preserves it across Back.
        search("Compose a post")
        expect(loc("#s-composer")).to_be_visible()
        tab("#p-text")
        keys.type(DRAFT)
        search("Social accounts")
        ax_heading("#accounts-title", "Social accounts")
        keys.press("Tab")
        expect(loc("#add-account-btn")).to_be_focused()
        page.go_back()
        expect(loc("#p-text")).to_have_value(DRAFT)

        for query, result, selector, title in (
            ("Settings", "Settings", "#settings-title", "Settings"),
            ("Connect accounts", "Connect accounts", "#connections-title", "Connections"),
            ("Manual inbox", "Inbox", "#manual-inbox-title", "Inbox"),
        ):
            search(query, selected=result)
            ax_heading(selector, title)

        # Existing pointer (desktop) and touch (phone) selections do not acquire heading focus.
        action = "tap" if touch else "click"
        getattr(loc("#cmd-open"), action)()
        loc("#cmd-input").fill("Social accounts")
        getattr(loc('#cmd-list [aria-selected="true"]'), action)()
        expect(loc("#accounts-title")).to_be_visible()
        assert loc("#accounts-title").evaluate("e=>document.activeElement!==e")

        # Reopen fictional exact entities without forcing section-heading focus.
        page.evaluate("""payload=>{
            for(const [key,value] of Object.entries(payload))localStorage.setItem(key,JSON.stringify(value));
        }""", {
            "sm-posts": [{"id": 713, "platform": "Instagram", "account": HANDLE, "status": "draft", "text": POST}],
            "sm-accounts-list": [{"name": "Instagram", "user": HANDLE}],
            "sm-outreach": [
                {"id": 53, "brand": BRAND, "date": "2026-01-01", "status": "sent"},
                {"id": 54, "brand": BRAND + "2", "date": "2026-01-01", "status": "sent"},
            ],
        })
        page.reload()
        search(HANDLE, where="Account")
        expect(loc("#acc-search")).to_be_focused()
        expect(loc("#accounts-list .item")).to_have_count(1)
        expect(loc("#accounts-list .item")).to_contain_text(HANDLE)
        search(POST)
        expect(loc("#p-text")).to_be_focused()
        expect(loc("#p-text")).to_have_value(POST)
        expect(loc("#p-account")).to_have_value(HANDLE)
        expect(loc("#p-status")).to_have_value("draft")
        search(BRAND, where="Brand")
        expect(loc("#outreach-list .item")).to_have_count(1)
        expect(loc("#outreach-list .item .text")).to_be_focused()
        expect(loc("#outreach-list .item .text")).to_have_text(BRAND)
        search("Suggested posting times", where="Task")
        expect(loc(".workspace-times")).to_have_attribute("open","")
        expect(loc(".workspace-times > summary")).to_be_focused()
        expect(loc("#best-times")).to_be_visible()
        assert not traffic and not errors, (traffic, errors)
        print(width, "PASS gated Calendar and Help, exact AX headings, direct Add account, Escape, draft Back, existing Settings/Connections/Inbox, pointer and exact results", flush=True)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                         args=["--no-sandbox", "--disable-dev-shm-usage"])
    for viewport_width in (320, 390, 1440):
        run(browser, viewport_width)
    browser.close()
