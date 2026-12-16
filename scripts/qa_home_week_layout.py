"""Local website: the sample week never leaves a lone, half-width last day."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://week.test/OmniSocial/"


def serve(route):
    if route.request.method != "GET" or not route.request.url.startswith(BASE):
        return route.abort()
    path = (ROOT / urlsplit(route.request.url).path.removeprefix("/OmniSocial/")).resolve()
    if path.is_dir():
        path /= "index.html"
    if path.is_relative_to(ROOT) and path.is_file():
        return route.fulfill(path=path)
    return route.fulfill(status=404)


def check_week(page, expected):
    days = page.locator("#panel-calendar .calmini button")
    expect(days).to_have_count(7)
    rows = days.evaluate_all("""days => {
        const grid = days[0].parentElement.getBoundingClientRect();
        const rows = new Map();
        for (const day of days) {
            const box = day.getBoundingClientRect();
            const top = day.querySelector('b').getBoundingClientRect().top;
            const row = rows.get(box.top) || [];
            if (day.scrollWidth > day.clientWidth || day.scrollHeight > day.clientHeight ||
                box.height < 44 || box.width < 44) throw Error('Clipped day: ' + day.innerText);
            if (row.length && (row[0].top !== top || row.at(-1).right >= box.left))
                throw Error('Row overlaps or dates are misaligned');
            row.push({left:box.left, right:box.right, top});
            rows.set(box.top, row);
        }
        return [...rows.values()].map(row => {
            if (Math.abs(row[0].left - grid.left) > 1 || Math.abs(row.at(-1).right - grid.right) > 1)
                throw Error('Calendar row does not span the preview');
            return row.length;
        });
    }""")
    assert rows == expected, (page.viewport_size, rows)
    days.last.click()
    expect(days.last).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#cal-note")).to_contain_text(days.last.get_attribute("data-day"))


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    # At 981px the page switches to a split layout; the demo becomes narrower.
    for width, rows in ((320, [2, 2, 2, 1]), (390, [2, 2, 2, 1]), (560, [4, 3]),
                        (980, [7]), (981, [4, 3]), (1280, [7]), (1440, [7])):
        ctx = browser.new_context(viewport={"width": width, "height": 844}, reduced_motion="reduce",
                                  color_scheme="light", has_touch=width < 740, service_workers="block")
        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.goto(BASE + "website/")
        note = page.locator("#try-platform-note")
        expect(note.get_by_role("link")).to_have_attribute("target", "_blank")
        expect(note.get_by_role("link")).to_have_attribute("href", "../index.html#whatsapp")
        assert note.evaluate("""n => n.getBoundingClientRect().top >=
            document.querySelector('#try-form button[type=submit]').getBoundingClientRect().bottom""")
        page.get_by_role("tab", name="Calendar").click()
        check_week(page, rows)
        page.locator("#theme-toggle").click()
        expect(page.locator("html")).to_have_attribute("data-theme", "dark")
        page.get_by_role("tab", name="Queue").click()
        page.get_by_role("tab", name="Calendar").click()
        check_week(page, rows)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        print(f"{width}px: {rows} aligned in light and dark; separate messaging path")
        ctx.close()
    browser.close()
