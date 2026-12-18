"""Smoke-test route reachability and reflow in selected installed browser engines.

Example: python scripts/qa_browser_engine_routes.py chromium webkit
All content is replayed from this checkout; no external requests are allowed.
"""
import os,sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

root=Path(__file__).resolve().parents[1]
base="http://127.0.0.1:8829/"
with sync_playwright() as pw:
    engines = sys.argv[1:] or ["chromium"]
    if any(name not in ("chromium", "firefox", "webkit") for name in engines):
        raise SystemExit("Select chromium, firefox or webkit")
    for name in engines:
        options={"executable_path":os.getenv("CHROMIUM_PATH"),"args":["--no-sandbox"]} if name=="chromium" else {}
        browser=getattr(pw,name).launch(timeout=15000, **options)
        for width in (390,1280):
            context=browser.new_context(viewport={"width":width,"height":900},service_workers="block",reduced_motion="reduce")
            other=[]
            def serve(route):
                u=urlsplit(route.request.url)
                if u.netloc!="127.0.0.1:8829" or u.path.startswith("/api/") or route.request.method!="GET":
                    other.append(route.request.url);return route.abort()
                f=(root/(u.path.strip("/") or "index.html")).resolve()
                return route.fulfill(path=f) if f.is_relative_to(root) and f.is_file() else route.abort()
            context.route("**/*",serve)
            context.add_init_script("""localStorage.setItem('sm-onboard-manual','1');""")
            page=context.new_page()
            for section,el in (("accounts","#accounts-title"),("comments","#comments-title"),("whatsapp","#wa-inbox-signin"),("calendar","#s-calendar"),("queue","#s-queue"),("analytics","#s-analytics")):
                page.goto(base+"#"+section,wait_until="domcontentloaded",timeout=12000)
                expect(page.locator(el)).to_be_visible()
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),(name,width,section)
            assert not other,other
            print(name,width,"6 routes with no provider requests or width overflow",flush=True)
            context.close()
        browser.close()
