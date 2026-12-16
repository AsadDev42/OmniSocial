"""Check hosted-mode and dry local WhatsApp copy without connecting a provider."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "127.0.0.1:8769"
BASE = f"http://{HOST}/"
PRICING = "https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/"
WORKSPACE = {"id": 11, "name": "Fixture only", "role": "owner"}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 840},
                                  is_mobile=width < 500, has_touch=width < 500, reduced_motion="reduce")
        denied, errors = [], []
        def route(request):
            url = urlsplit(request.request.url)
            if url.netloc != HOST or request.request.method != "GET":
                denied.append((request.request.method, request.request.url))
                return request.abort()
            if url.path == "/api/workspaces":
                return request.fulfill(json={"workspaces": [WORKSPACE], "assignment_members": []})
            if url.path == "/api/workspaces/11/whatsapp/inbox":
                return request.fulfill(json={"conversations": [{"id": "fixture-message", "displayName": "Dry fixture"}]})
            if url.path.startswith("/api/"):
                return request.fulfill(json={"members": [], "connections": [], "posts": [], "audit": [],
                                             "workspace": WORKSPACE, "workspace_id": 11, "role": "owner"})
            if url.path == "/ready":
                return request.fulfill(json={"ok": True, "testMode": True})
            file = ROOT / (url.path.strip("/") or "index.html")
            return request.fulfill(path=file) if file.is_file() else request.fulfill(status=404)
        ctx.route("**/*", route)
        seed = {
            "sm-backend": json.dumps({"url": BASE.rstrip("/"), "email": "fixture@example.invalid",
                                      "token": "browser-fixture-only"}),
            "sm-whatsapp-url": json.dumps(BASE.rstrip("/")),
        }
        ctx.add_init_script("if (window === top) { for (const [k,v] of Object.entries(" + json.dumps(seed)
                            + ")) if(!localStorage.getItem(k))localStorage.setItem(k,v); }")
        p = ctx.new_page()
        p.on("pageerror", lambda exc: errors.append(str(exc)))
        p.set_default_timeout(5500)
        p.goto(BASE + "#whatsapp")
        info = p.locator("#wa-meter-wrap")
        expect(info).to_be_visible()
        expect(info).to_contain_text("24-hour")
        expect(info).to_contain_text("Meta and provider fees may apply")
        link = info.get_by_role("link", name="Meta pricing", exact=True)
        expect(link).to_have_attribute("href", PRICING)
        expect(info).not_to_contain_text("1,000")
        expect(info).not_to_contain_text("free")
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        p.locator("#wa-inbox-local-btn").click()
        expect(info).to_be_visible()
        expect(info).to_contain_text("Nothing sent")
        expect(link).to_have_count(0)
        p.locator("#wa-inbox-local-btn").click()
        expect(link).to_be_visible()
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not denied and not errors, (denied, errors)
        print(width, "hosted fixture shows Meta fee notice and official link; dry local inbox says Nothing sent; no writes", flush=True)
        ctx.close()
    browser.close()
