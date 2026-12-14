"""Verify contextual Help links on the hosted-project path without deploying."""
from pathlib import Path
import os
from urllib.parse import urlparse
from playwright.sync_api import expect,sync_playwright
ROOT=Path(__file__).resolve().parents[1]; ORIGIN='http://localhost:8936'; BASE='/OmniSocial/'
def serve(route):
 u=urlparse(route.request.url)
 if u.netloc!='localhost:8936':return route.abort()
 f=ROOT/u.path.removeprefix(BASE).strip('/')
 if f.is_dir():f=f/'index.html'
 if f.is_file():return route.fulfill(path=f)
 return route.fulfill(status=404)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for w in (320,390,1440):
  ctx=b.new_context(viewport={'width':w,'height':880},has_touch=w<700,is_mobile=w<700,service_workers='block')
  ctx.route('**/*',serve)
  pg=ctx.new_page(); pg.goto(ORIGIN+BASE+'website/faq.html')
  expect(pg.get_by_role('heading',name='Frequently asked questions')).to_be_visible()
  pg.locator('footer').get_by_role('link',name='Help',exact=True).click()
  expect(pg).to_have_url(ORIGIN+BASE+'help.html')
  expect(pg.get_by_role('heading',name='Your data and backup')).to_be_visible()
  for label,dest in [('Open Composer','composer'),('Queue','queue'),('Brand outreach','outreach'),('Library','library'),('Team','team'),('Settings','settings'),('Open WhatsApp Automation','whatsapp'),('Analytics','analytics')]:
   pg.get_by_role('link',name=label,exact=True).click()
   expect(pg).to_have_url(ORIGIN+BASE+'index.html#'+dest)
   expect(pg.locator('#backend-anchor' if dest=='settings' else '#s-'+dest)).to_be_visible()
   pg.go_back()
   expect(pg.get_by_role('heading',name='Help',exact=True)).to_be_visible()
  print(w,'FAQ and Help direct links landed on exact eight app sections',flush=True)
  ctx.close()
