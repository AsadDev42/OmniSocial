"""Verify new guides through GitHub Pages paths without requesting third parties."""
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree
import os
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
base = "https://asaddev42.github.io/OmniSocial/"
sitemap = {el.text for el in ElementTree.parse(root/"sitemap.xml").findall(".//{*}loc")}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320,390,861,1440):
        c=browser.new_context(viewport={"width":width,"height":930}, service_workers="block")
        outside=[]
        def route(r):
            u=urlsplit(r.request.url)
            if u.netloc!="asaddev42.github.io" or not u.path.startswith("/OmniSocial/"):
                outside.append(r.request.url); return r.abort()
            f=root/u.path.removeprefix("/OmniSocial/")
            if f.is_dir(): f/="index.html"
            return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
        c.route("**/*",route)
        p=c.new_page()
        for title,file,figure in (("MCP and automation","automation.html","mcp-setup-example.webp"),("Changelog","changelog.html","platform-accounts.webp")):
            target=base+"website/"+file
            assert target in sitemap
            assert p.goto(base+"website/").ok
            p.locator("main .site-directory-card").filter(has_text=title).click()
            p.wait_for_url(target)
            expect(p.get_by_role("heading",name=title,exact=True)).to_be_visible()
            expect(p.locator('link[rel=canonical]')).to_have_attribute("href",target)
            p.locator('img[src="'+figure+'"]').scroll_into_view_if_needed()
            p.wait_for_function("f => [...document.images].some(img=>img.getAttribute('src')===f&&img.naturalWidth>0)",arg=figure)
            assert "provider delivery" in p.locator("main").inner_text().lower()
            for theme in ("light","dark"):
                p.evaluate("t=>document.documentElement.dataset.theme=t",theme)
                assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"),(file,width,theme)
        assert not outside, outside
        c.close(); print(f"{width}px: MCP guide and Changelog, home links, images, sitemap, and both themes passed",flush=True)
