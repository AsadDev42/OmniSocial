"""Comparison page renders through the public base path without visiting third parties."""
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree
import os
from playwright.sync_api import expect, sync_playwright

root=Path(__file__).resolve().parents[1]
base="https://asaddev42.github.io/OmniSocial/"
target=base+"website/compare.html"
names={"buffer","later","hootsuite","postly","metricool","highlevel"}
domains={"support.buffer.com","later.com","www.hootsuite.com","postly.ai","help.metricool.com","help.gohighlevel.com"}
assert target in [x.text for x in ElementTree.parse(root/"sitemap.xml").findall(".//{*}loc")]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
 for width in (320,390,861,1440):
  c=b.new_context(viewport={"width":width,"height":930},service_workers="block")
  outside=[]
  def route(r):
   u=urlsplit(r.request.url)
   if u.netloc!="asaddev42.github.io" or not u.path.startswith("/OmniSocial/"):
    outside.append(r.request.url);return r.abort()
   p=root/u.path.removeprefix("/OmniSocial/")
   if p.is_dir():p/="index.html"
   return r.fulfill(path=p) if p.is_file() else r.fulfill(status=404)
  c.route("**/*",route);p=c.new_page();p.goto(base+"website/")
  p.locator("main").get_by_role("link",name="Compare",exact=False).click()
  p.wait_for_url(target)
  expect(p.get_by_role("heading",name="Compare social media tools")).to_be_visible()
  expect(p.locator('link[rel=canonical]')).to_have_attribute("href",target)
  assert set(p.locator("[data-comparison]").evaluate_all("(n)=>n.map(e=>e.dataset.comparison)"))==names
  assert {urlsplit(v).netloc for v in p.locator("[data-comparison] a").evaluate_all("(n)=>n.map(a=>a.href)")}==domains
  expect(p.get_by_role("link",name="platform and provider requirements")).to_have_attribute("href","platforms.html")
  for theme in ("dark","light"):
   p.evaluate("theme=>document.documentElement.dataset.theme=theme",theme)
   assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"),(width,theme)
  p.get_by_role("link",name="platform and provider requirements").click()
  p.wait_for_url(base+"website/platforms.html")
  assert not outside,outside
  c.close();print(f"{width}px: Compare entry, all source links, both themes and Platforms handoff",flush=True)
