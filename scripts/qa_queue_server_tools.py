"""Verify the Queue's shared sign-in guidance with no server/provider calls."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
base = "http://localhost:8989"

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 843, 1440):
        for theme in ("light", "dark"):
            with b.new_context(viewport={"width":width, "height":850}, has_touch=width<600,
                               service_workers="block", reduced_motion="reduce") as ctx:
                blocked = []
                def route(req):
                    url = urlsplit(req.request.url)
                    if url.netloc!="localhost:8989" or url.path.startswith("/api/"):
                        blocked.append((req.request.method,url.path))
                        return req.abort()
                    f = root / (url.path.strip("/") or "index.html")
                    return req.fulfill(path=f) if f.is_file() else req.fulfill(status=404)
                ctx.route("**/*", route)
                ctx.add_init_script(f"localStorage.setItem('sm-theme-version','2'); localStorage.setItem('sm-theme','{theme}');")
                page = ctx.new_page()
                page.set_default_timeout(5000)
                page.goto(base + "/#queue")
                if page.locator("#entry-manual").is_visible():
                    page.locator("#entry-manual").click()
                    page.goto(base + "/#queue")
                queue = page.locator("#s-queue")
                expect(queue).to_be_visible()
                expect(page.locator("html")).to_have_attribute("data-theme",theme)
                access = queue.locator("#queue-server-access")
                expect(access).to_contain_text("plan and post manually")
                signin = queue.get_by_role("button",name="Sign in to the server",exact=True)
                expect(signin).to_have_count(1)
                expect(queue.get_by_role("heading",name="Client share links",exact=True)).to_be_visible()
                expect(queue.get_by_role("heading",name="Publishing status",exact=True)).to_be_visible()
                expect(queue.locator("#share-links-list")).to_contain_text("Sign in to view review history")
                expect(queue.locator("#publish-queue")).to_contain_text("post from the social platform directly")
                expect(queue.locator("#share-refresh-row")).to_be_hidden()
                assert queue.locator("#publish-queue .empty").count()==0
                assert queue.locator("#share-links-list .empty").count()==0
                assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
                signin.press("Enter")
                expect(page.locator("#be-url")).to_be_focused()
                page.go_back()
                expect(queue).to_be_visible()
                expect(signin).to_have_count(1)
                page.reload()
                expect(signin).to_have_count(1)
                assert not blocked,blocked
                print(width,theme,"one sign-in, distinct review and publishing help, return/reload, zero API or external traffic",flush=True)
    b.close()
