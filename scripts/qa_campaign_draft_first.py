"""Prove draft-first Campaigns hierarchy, re-entry and offline behavior in Chromium."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8955"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320, 390, 843, 1440):
        for theme in ("light", "dark"):
            ctx = browser.new_context(viewport={"width":width,"height":820},
                                      has_touch=width<760,is_mobile=width<760,
                                      service_workers="block",reduced_motion="reduce")
            outside=[]
            def serve(route):
                u=urlsplit(route.request.url)
                if u.netloc!="localhost:8955" or u.path.startswith("/api/") or route.request.method!="GET":
                    outside.append(route.request.url)
                    return route.abort()
                f=ROOT/(u.path.strip("/") or "index.html")
                return route.fulfill(path=f) if f.is_file() else route.fulfill(status=404)
            ctx.route("**/*",serve)
            ctx.add_init_script(f"localStorage.setItem('sm-theme-version','2'); localStorage.setItem('sm-theme','{theme}');")
            page=ctx.new_page()
            page.set_default_timeout(5500)
            page.goto(BASE+"/#campaigns")
            if page.locator("#entry-manual").is_visible():
                page.locator("#entry-manual").click()
                page.goto(BASE+"/#campaigns")
            el=page.locator
            expect(el("html")).to_have_attribute("data-theme",theme)
            expect(el("#camp-pane-ads")).to_be_visible()
            expect(el("#camp-pane-ads .camp-local-scope")).to_contain_text("Planning only")
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            top=el("#cm-name").bounding_box()["y"]
            assert top<490 and top<el("#camp-pane-ads .mod-kpi-strip").bounding_box()["y"],(width,theme,top)
            assert top<el("#camp-pane-ads .task-links").bounding_box()["y"]
            expect(el("#camp-tab-ads")).to_have_attribute("aria-selected","true")
            name="Offline launch rehearsal"
            el("#cm-name").fill(name)
            el("#cm-budget").fill("12")
            el("#cm-headline").fill("Fixture headline")
            url_input=page.get_by_label("External landing page")
            save=page.get_by_role("button",name="Save campaign draft")
            url_input.fill("https://user:secret@landing.example.invalid/")
            save.click()
            expect(url_input).to_be_focused()
            expect(el("#campaign-destination-error")).to_contain_text("Enter an HTTPS URL")
            assert not page.evaluate("localStorage.getItem('sm-campaigns')")
            long_url="https://landing.example.invalid/" + ("campaign-offer-" * 24) + "?source=omni&format=video"
            url_input.fill(long_url)
            expect(el("#camp-ad-preview")).to_contain_text("landing.example.invalid")
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            el("#camp-tab-ads").press("ArrowRight")
            expect(el("#camp-tab-aidm")).to_be_focused()
            expect(el("#camp-pane-aidm")).to_be_visible()
            el("#camp-tab-aidm").press("ArrowRight")
            expect(el("#camp-tab-mcp")).to_be_focused()
            expect(el("#camp-pane-mcp")).to_be_visible()
            el("#camp-tab-mcp").press("Home")
            expect(el("#camp-tab-ads")).to_be_focused()
            expect(el("#cm-name")).to_have_value(name)
            expect(el("#cm-budget")).to_have_value("12")
            expect(url_input).to_have_value(long_url)
            expect(el("#camp-ad-preview")).to_contain_text("Fixture headline")
            page.get_by_role("button",name="Save campaign draft").click()
            expect(el("#camp-pane-ads .list")).to_contain_text(name)
            expect(el("#cm-name")).to_have_value("")
            page.reload()
            expect(el("#camp-pane-ads .list")).to_contain_text(name)
            expect(el("#camp-pane-ads .list")).to_contain_text("Draft")
            expect(el("#camp-pane-ads .list")).to_contain_text(long_url)
            assert page.evaluate("JSON.parse(localStorage.getItem('sm-campaigns'))[0].destinationUrl") == long_url
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")

            internal = el("#cm-funnel option").nth(1).get_attribute("value")
            el("#cm-name").fill("Internal destination draft")
            el("#cm-budget").fill("9")
            url_input.fill("https://unused.example.invalid/")
            el("#cm-funnel").select_option(internal)
            expect(url_input).to_be_hidden()
            save.click()
            expect(el("#camp-pane-ads .list")).to_contain_text("Internal destination draft")
            record=page.evaluate("JSON.parse(localStorage.getItem('sm-campaigns'))[0]")
            assert record["funnelId"] == internal and not record.get("destinationUrl")
            if width == 390 and theme == "light":
                page.goto(BASE + "/#settings")
                with page.expect_download() as download:
                    page.get_by_role("button", name="Export backup", exact=True).click()
                saved = json.loads(Path(download.value.path()).read_text())
                assert saved["extra"]["sm-campaigns"][1]["destinationUrl"] == long_url
                # Rehearse restoring into an empty local campaign store.
                page.evaluate("localStorage.removeItem('sm-campaigns')")
                page.reload()
                page.locator('input[data-act="importData"]').set_input_files({
                    "name":"campaign-backup.json","mimeType":"application/json",
                    "buffer":json.dumps({"version":1,"scope":"personal",
                                         "extra":{"sm-campaigns":saved["extra"]["sm-campaigns"]}}).encode(),
                })
                expect(el("#ask-msg")).to_contain_text("campaign drafts")
                el("#ask-ok").click()
                expect(el("#toast")).to_contain_text("Backup restored")
                page.goto(BASE + "/#campaigns")
                expect(el("#camp-pane-ads .list")).to_contain_text(long_url)
            assert not outside,outside
            print(width,theme,"draft-first, keyboard modes, retained form, save/reload; zero provider traffic")
            ctx.close()
    browser.close()
