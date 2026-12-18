"""Walk the public tools paths at Pages URLs using local release files."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://asaddev42.github.io/OmniSocial/"
HUB = BASE + "website/tools/"
TOOLS = (
    ("Launch counter", "character-counter.html", "Multi-Platform Character Counter"),
    ("Build UTM links", "utm-builder.html", "UTM Campaign Link Builder & QR"),
    ("Plan posting slots", "best-time-calculator.html", "Best Time to Post Calculator"),
)
locs = [el.text for el in ElementTree.parse(ROOT / "sitemap.xml").findall(".//{*}loc")]
assert len(locs) == len(set(locs))
for target in (HUB, *(HUB + file for _, file, _ in TOOLS)):
    assert target in locs

def serve(route):
    if not route.request.url.startswith(BASE):
        return route.abort()
    path = ROOT / urlsplit(route.request.url).path.removeprefix("/OmniSocial/")
    if path.is_dir():
        path /= "index.html"
    return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

def check_page(page, url, heading, level=1):
    expect(page).to_have_url(url)
    expect(page.get_by_role("heading", name=heading, exact=True, level=level)).to_be_visible()
    expect(page.locator('link[rel=canonical]')).to_have_attribute("href", url)
    assert page.locator('meta[name="robots"][content*="noindex" i]').count() == 0
    for theme in ("light", "dark"):
        page.evaluate("t => document.documentElement.dataset.theme = t", theme)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (url, theme)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 900},
                                  service_workers="block", reduced_motion="reduce")
        ctx.route("**/*", serve)
        p = ctx.new_page()
        assert p.goto(BASE + "website/").ok
        expect(p.get_by_text("Publishing depends on the channel and account connection.", exact=False)).to_be_visible()
        toggle = p.locator(".mobile-menu summary") if width < 861 else p.get_by_text("Resources", exact=True).locator("xpath=self::summary")
        toggle.focus()
        toggle.press("Enter")
        p.get_by_role("link", name="Free tools", exact=True).click()
        check_page(p, HUB, "Free creator tools, zero sign-up")
        for label, file, heading in TOOLS:
            p.get_by_role("link", name=label, exact=True).click()
            check_page(p, HUB + file, heading)
            if file == "best-time-calculator.html":
                cell = p.locator(".bt-heat-cell").last
                cell.click()
                expect(cell).to_have_attribute("aria-pressed", "true")
                with p.expect_download() as download:
                    p.locator("#bt-download-ics").click()
                assert "BEGIN:VCALENDAR" in Path(download.value.path()).read_text()
            p.go_back()
            check_page(p, HUB, "Free creator tools, zero sign-up")
        ctx.close()
        print(f"{width}px: homepage, navigation, hub, all three utilities, canonicals and both themes passed")
