"""Browser check: visible manual work first, optional sources do not read on reveal."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8976"
SEED = {"sm-accounts-list":[{"name":"Instagram — Fixture","user":"@test"}],
        "sm-inbox":[{"id":1,"platform":"Instagram","account":"@test","sender":"@first",
                     "message":"Visible manual fixture","status":"new","message_type":"dm",
                     "received_at":"2026-12-15"},{"id":2,"platform":"Instagram","account":"@test",
                     "sender":"@older","message":"Different fixture","status":"new",
                     "received_at":"2026-12-14"}]}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 843, 1440):
        for theme in ("light", "dark"):
            requests, errors = [], []
            ctx = browser.new_context(viewport={"width":width,"height":850}, has_touch=width < 760,
                                      reduced_motion="reduce")
            def serve(route):
                u = urlsplit(route.request.url)
                if u.netloc != "localhost:8976" or u.path.startswith("/api/"):
                    requests.append(route.request.url)
                    return route.abort()
                asset = ROOT / (u.path.strip("/") or "index.html")
                return route.fulfill(path=asset) if asset.is_file() else route.fulfill(status=404)
            ctx.route("**/*", serve)
            ctx.add_init_script("""if(window===top){for(const [key,value] of Object.entries(""" + json.dumps(SEED) +
                """))if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(value));
                localStorage.setItem('sm-theme-version','2');localStorage.setItem('sm-theme','""" + theme + "');}")
            p = ctx.new_page()
            p.on("pageerror", lambda err: errors.append(err.stack))
            p.set_default_timeout(4000)
            p.goto(ORIGIN + "/#inbox")
            L = p.locator
            if L("#entry-manual").is_visible(): L("#entry-manual").click()
            source, toggle, search = L("#in-sources"), L("#in-sources-toggle"), L("#in-search")
            row = L("#inbox-list [data-inbox-id='1']")
            expect(row).to_contain_text("Visible manual fixture")
            expect(search).to_be_visible()
            expect(source).to_be_visible()
            expect(toggle).to_have_attribute("aria-expanded","true")
            expect(L("#s-inbox .pagehead .btn")).to_have_count(1)
            expect(L("#in-desk")).to_have_css("border-top-width", "0px")
            assert search.bounding_box()["y"] < 440, search.bounding_box()
            toggle.focus()
            p.keyboard.press("Space")
            expect(toggle).to_be_focused()
            expect(toggle).to_have_attribute("aria-expanded","false")
            expect(source).to_be_hidden()
            p.keyboard.press("Space")
            expect(toggle).to_have_attribute("aria-expanded","true")
            expect(source.get_by_text("Facebook and Instagram messages",exact=True)).to_be_visible()
            expect(source.get_by_text("Public YouTube video comments",exact=True)).to_have_count(0)
            wa = source.locator("#in-whatsapp-source")
            link = wa.get_by_role("link",name="Open WhatsApp workspace")
            expect(link).to_have_count(0)
            wa.locator("summary").click()
            expect(link).to_have_attribute("href","#whatsapp")
            expect(link).to_be_visible()
            expect(L('#s-inbox [href="#whatsapp"]')).to_have_count(1)
            expect(L('#s-inbox [href="#analytics"], #s-inbox [href="#accounts"]')).to_have_count(0)
            assert not requests
            assert L("#s-inbox .yt-comments").count()==0
            toggle.click()
            expect(source).to_be_hidden()
            toggle.click()
            search.fill("Visible manual")
            expect(L("#inbox-list [data-inbox-id]")).to_have_count(1)
            row.tap() if width < 760 else row.click()
            expect(L("#in-reader .in-body")).to_have_text("Visible manual fixture")
            expect(source).to_be_hidden()
            expect(toggle).to_be_hidden()
            L("#in-back").click()
            expect(row).to_be_focused()
            expect(search).to_have_value("Visible manual")
            L("#in-log").click()
            expect(toggle).to_be_hidden()
            L("#in-platform").select_option("Instagram")
            L("#in-account").select_option("@test")
            L("#in-sender").fill("@second")
            L("#in-message").fill("New manual message retained")
            L("#in-capture [data-act=addInbox]").click()
            p.reload()
            expect(L("#inbox-list")).to_contain_text("New manual message retained")
            assert p.evaluate("document.documentElement.scrollWidth===innerWidth")
            assert not requests and not errors, (requests,errors)
            print(f"{width} {theme}: separate source choices; search, reader, capture and reload passed", flush=True)
            ctx.close()
    browser.close()
