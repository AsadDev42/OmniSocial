"""Public Platforms route using the GitHub Pages base path, with no external calls."""
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree
import os
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
host = "https://asaddev42.github.io"
base = host + "/OmniSocial/"
target = base + "website/platforms.html"
expected = {"Instagram","Facebook Page","Facebook Group","LinkedIn Profile","LinkedIn Page",
            "YouTube","TikTok","X (Twitter)","Threads","Pinterest","Snapchat","WhatsApp Business",
            "Telegram Channel","Discord","Reddit","Google Business Profile","Bluesky","Mastodon","Tumblr",
            "WordPress","Dev.to","Hashnode","Listmonk","Slack","Lemmy","Nostr","Medium","Instagram Standalone",
            "TikTok Business","Farcaster","Dribbble","Twitch","Kick","Whop","VK","MeWe","Moltbook"}

def route(r):
    u = urlsplit(r.request.url)
    if u.netloc != "asaddev42.github.io" or not u.path.startswith("/OmniSocial/"):
        return r.abort()
    p = root / u.path.removeprefix("/OmniSocial/")
    if p.is_dir():
        p /= "index.html"
    return r.fulfill(path=p) if p.is_file() else r.fulfill(status=404)

sitemap = ElementTree.parse(root / "sitemap.xml")
assert target in [x.text for x in sitemap.findall(".//{*}loc")]
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390,861,1440):
        c=b.new_context(viewport={"width":width,"height":930},service_workers="block")
        c.route("**/*",route)
        p=c.new_page()
        p.goto(base+"website/")
        p.locator("main").get_by_role("link",name="Platforms",exact=False).click()
        p.wait_for_url(target)
        expect(p.get_by_role("heading",name="Social platforms")).to_be_visible()
        expect(p.locator('link[rel=canonical]')).to_have_attribute("href",target)
        labels=p.locator("[data-platform]").all_text_contents()
        assert set(labels)==expected and len(labels)==37
        expect(p.locator("main").get_by_role("link",name="Open Social accounts")).to_have_attribute("href","../index.html#accounts")
        expect(p.locator("main").get_by_role("link",name="messaging workspace")).to_have_attribute("href","../index.html#whatsapp")
        img=p.locator('main img[src="platform-accounts.webp"]')
        img.scroll_into_view_if_needed()
        assert img.evaluate("img => img.decode().then(() => img.naturalWidth)") == 870
        for theme in ("dark","light"):
            p.evaluate("theme=>document.documentElement.dataset.theme=theme",theme)
            assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width,theme)
        from urllib.parse import urljoin
        links = {urljoin(target, href).split("#")[0] for href in
                 p.locator("main a, footer a").evaluate_all("(nodes) => nodes.map(a=>a.getAttribute('href'))")
                 if not href.startswith(("https://","#"))}
        for url in links:
            assert p.goto(url).ok, url
        c.close()
        print(f"{width}px: homepage handoff, real product image, 37 destinations, two themes and all local Platforms links",flush=True)
