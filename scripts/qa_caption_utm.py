"""Visible Compose UTM action and its exact URL through browser reload."""
import os
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
BASE="http://localhost:8897/"
ORIGINAL="Read (https://example.invalid/path?utm_source=old&id=5#note). Next: https://example.invalid/other."
SECOND="Next: https://example.invalid/other."
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (320,390,1440):
        context=browser.new_context(viewport={"width":width,"height":920},has_touch=width<500,is_mobile=width<500,
                                    service_workers="block",reduced_motion="reduce")
        outside=[]
        def serve(route):
            u=urlsplit(route.request.url)
            if u.netloc!=urlsplit(BASE).netloc:
                outside.append(u.path);return route.abort()
            if u.path=="/sw.js":return route.fulfill(status=404)
            file=ROOT/(u.path.lstrip("/") or "index.html")
            return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
        context.route("**/*",serve)
        page=context.new_page();page.set_default_timeout(8000);page.goto(BASE+"#composer")
        page.get_by_role("button",name="Plan on this device",exact=True).click()
        compose=page.locator("#s-composer");expect(compose).to_be_visible()
        edit=page.locator("#p-text");edit.fill(ORIGINAL)
        compose.get_by_text("Caption tools",exact=True).click()
        action=compose.get_by_role("button",name="Open UTM link builder",exact=True)
        expect(action).to_have_count(1)
        action.click()
        expect(compose.locator("#utm-builder-form")).to_have_count(1)
        link=compose.get_by_label("Destination URL",exact=True)
        expect(link).to_be_focused()
        expect(link).to_have_value("https://example.invalid/path?utm_source=old&id=5#note")
        expect(edit).to_have_value(ORIGINAL)
        compose.get_by_label("utm_source",exact=True).fill("Instagram")
        compose.get_by_label("utm_medium",exact=True).fill("Social")
        compose.get_by_label("utm_campaign",exact=True).fill("Winter launch")
        compose.get_by_role("button",name="Insert link",exact=True).click()
        expect(edit).to_have_value("Read (https://example.invalid/path?utm_source=instagram&id=5&utm_medium=social&utm_campaign=winter-launch#note). "+SECOND)
        caption=edit.input_value()
        link=caption.split("(",1)[1].split(")",1)[0];parsed=urlsplit(link)
        assert parsed.fragment=="note" and parse_qs(parsed.query)=={"utm_source":["instagram"],"id":["5"],"utm_medium":["social"],"utm_campaign":["winter-launch"]}
        page.reload();expect(edit).to_have_value(caption)
        assert not outside,outside
        print(f"{width}px: one UTM builder, opening does not change text, exact link survives reload without sending")
        context.close()
    browser.close()
