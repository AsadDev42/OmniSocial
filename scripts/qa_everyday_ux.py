"""Offline task navigation, draft safety, keyboard focus and FAQ filtering."""
from pathlib import Path
from urllib.parse import urlsplit
import os
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
base = 'http://localhost:8954/OmniSocial/'


def serve(route):
    url = urlsplit(route.request.url)
    if not route.request.url.startswith(base) or route.request.method != "GET":
        return route.abort()
    file = root / url.path.removeprefix('/OmniSocial/')
    if file.is_dir():
        file = file / "index.html"
    return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                                 args=['--no-sandbox'])
    for width in [390, 1440]:
        page = browser.new_page(viewport={'width': width, 'height': 844},
                                reduced_motion='reduce')
        page.route("**/*", serve)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(base)
        get = page.locator
        get("#entry-manual").click()
        count = 0
        for name in "composer library contacts outreach competitors campaigns sites settings".split():
            page.goto(base + '#' + name)
            row = get('#s-' + name + '.active .task-links')
            if name == "contacts":
                expect(row).to_have_count(0)
                expect(get("#crm-add-toggle")).to_be_visible()
                expect(get("#crm-search")).to_be_visible()
                continue
            expect(row).to_be_visible()
            if name == "composer":
                get("#p-text").fill("Keep this draft")
                more = row.locator("[aria-expanded]")
                more.click()
                more.press("Escape")
                expect(more).to_be_focused()
                expect(more).to_have_attribute("aria-expanded", "false")
            for button in row.locator("button[aria-label]").all():
                if not button.is_visible():
                    row.locator("[aria-expanded]").click()
                label = button.inner_text()
                button.click()
                info = page.evaluate("""() => {
                    const el = document.activeElement;
                    const r = el.getBoundingClientRect();
                    return [el.classList.contains("task-target"), r.top, el.id || el.tagName];
                }""")
                assert info[0] and 52 <= info[1] < 780, (width, name, label, info)
                count += 1
            if name == "composer":
                expect(get("#p-text")).to_have_value("Keep this draft")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
            print(width, name, count)
        page.goto(base + '#contacts')
        get("#crm-add-toggle").click()
        get("#crm-name").fill("Fixture person")
        get("#crm-phone").fill("+1 (202) 555-0109")
        get('#crm-add-form [type=submit]').click()
        for view in ["list", "pipeline"]:
            get("#crm-view-" + view).click()
            get("#crm-search").fill("2025550109")
            contact = get("[data-crm-select]:visible").first
            contact.click()
            expect(get("#crm-detail-title")).to_be_focused()
            get("#crm-back").click()
            expect(contact).to_be_focused()
            expect(get("#crm-search")).to_have_value("2025550109")
        for task, target in [
            ('Saved media', 'lib-upload-btn'), ('Join a workspace', 'team-accept-ws'),
            ('Record metrics', 'record-metrics-title'), ('Find a provider', 'conn-search'),
            ('Filter messages by date', 'in-from-date'), ('Queue time slots', 'slot-scope'),
            ('Filter calendar by workspace', 'cal-workspace'), ('Publishing status', 'publish-queue'),
            ('WhatsApp service URL', 'wa-url'), ('Find a social account', 'acc-search'),
            ('Suggested posting times', 's-dashboard .workspace-times h2')
        ]:
            page.keyboard.press('Control+k')
            get("#cmd-input").fill(task)
            get('#cmd-list [role=option]').filter(has_text=task).filter(has_text='Task').first.click()
            expect(get('#' + target)).to_be_focused()
            expect(get('#' + target)).to_be_in_viewport()
        page.goto(base + 'website/faq.html')
        get('#faq-search').fill('password')
        expect(get('#faq-answers details:visible')).to_have_count(1)
        get('#faq-search').fill('xyznoresults')
        expect(get('#faq-status')).to_contain_text('No matches')
        get('#faq-search').fill('')
        expect(get('#faq-answers details:visible')).to_have_count(7)
        assert not errors, errors
        print(width, "PASS shortcuts, search, FAQ")
        page.close()
