"""Download ZIP as a user, inspect contents, open files with real relative links."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8893/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 930}, service_workers="block", accept_downloads=True)
        packaged = {}
        external = []

        def serve(r):
            u = urlsplit(r.request.url)
            if u.netloc != "localhost:8893":
                external.append(u.netloc)
                return r.abort()
            if u.path in packaged:
                return r.fulfill(body=packaged[u.path], content_type="text/html")
            path = ROOT / (u.path.strip("/") or "index.html")
            return r.fulfill(path=path) if path.is_file() else r.fulfill(status=404)

        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.set_default_timeout(7000)
        page.goto(BASE + "#sites")
        if page.locator("#entry-local button").is_visible():
            page.locator("#entry-local button").click()
        page.locator("#site-new-project summary").click()
        page.get_by_role("button", name="+ New website", exact=True).click()
        page.get_by_label("Project name").fill("QA Export Studio")
        steps = page.get_by_label("Select page or funnel step")
        first, second, third = [steps.locator("option").nth(i).get_attribute("value") for i in range(3)]
        steps.select_option(second)
        page.get_by_label("URL slug").fill("shared")
        steps.select_option(third)
        page.get_by_label("URL slug").fill("shared")
        page.locator("[data-blk-field=formAction]").fill("https://forms.example.invalid/my-studio")
        steps.select_option(first)
        initial = page.evaluate("localStorage.getItem('sm-sites')")

        with page.expect_download() as event:
            page.get_by_role("button", name="Download HTML", exact=True).click()
        single = event.value.path().read_text()
        assert 'href="#services"' not in single and 'aria-label="Project pages"' not in single
        assert 'href="#lead-form"' not in single

        def download(prefix):
            with page.expect_download() as event:
                page.get_by_role("button", name="Download project ZIP").click()
            archive = event.value
            with ZipFile(archive.path()) as bundle:
                assert bundle.testzip() is None
                for filename in bundle.namelist():
                    if filename.endswith(".html"):
                        packaged[prefix + "/" + filename] = bundle.read(filename)
                return archive.suggested_filename, bundle.namelist(), bundle.read("README.txt").decode()

        filename, entries, guide = download("/qa-site")
        assert filename == "qa-export-studio.zip", filename
        assert set(entries) == {"index.html", "shared.html", "shared-2.html", "README.txt"}, entries
        assert "Open index.html" in guide
        assert page.evaluate("localStorage.getItem('sm-sites')") == initial
        exported = ctx.new_page()
        exported.goto(BASE + "qa-site/index.html")
        nav = exported.get_by_role("navigation", name="Project pages")
        expect(nav.get_by_role("link", name="Home")).to_have_attribute("aria-current", "page")
        nav.get_by_role("link", name="Services").click()
        expect(exported).to_have_url(BASE + "qa-site/shared.html")
        expect(nav.get_by_role("link", name="Services")).to_have_attribute("aria-current", "page")
        assert exported.get_by_role("link", name="Get started").get_attribute("href") == "shared-2.html#lead-form"
        exported.get_by_role("link", name="Get started").click()
        expect(exported).to_have_url(BASE + "qa-site/shared-2.html#lead-form")
        expect(exported.locator("form")).to_have_attribute("action", "https://forms.example.invalid/my-studio")
        nav.get_by_role("link", name="Home").click()
        expect(exported).to_have_url(BASE + "qa-site/index.html")

        page.locator("#site-new-project summary").click()
        page.get_by_role("button", name="+ New funnel", exact=True).click()
        page.get_by_role("button", name="Variant B (new)", exact=True).click()
        page.locator("[data-blk-field=heading]").first.fill("Variant B exported heading")
        _, funnel_files, guide = download("/qa-funnel")
        assert set(funnel_files) == {"index.html", "step-2.html", "step-3.html", "README.txt"}
        assert "not an A/B router" in guide
        exported.goto(BASE + "qa-funnel/index.html")
        expect(exported.get_by_role("heading", name="Variant B exported heading")).to_be_visible()
        exported.get_by_role("navigation", name="Project pages").get_by_role("link", name="Step 2: Offer").click()
        expect(exported).to_have_url(BASE + "qa-funnel/step-2.html")
        assert not external, external
        print(f"{width}px: extracted website and funnel links work; same-slug pages and active funnel variant preserved", flush=True)
        ctx.close()
    browser.close()
