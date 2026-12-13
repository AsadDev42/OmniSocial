"""The first Compose action must be reachable without scrolling on a short phone."""
from pathlib import Path
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 for w,h in [(320,568),(390,844)]:
  c=b.new_context(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,service_workers='block')
  def serve(r):
   u=urlparse(r.request.url)
   if u.netloc!='localhost:8837': return r.abort()
   f=ROOT/(u.path.strip('/') or 'index.html')
   return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',serve); g=c.new_page(); g.set_default_timeout(2500)
  def route(dest):
   g.goto('about:blank'); g.goto('http://localhost:8837/#'+dest); expect(g.locator('#s-'+dest)).to_be_visible()
   assert g.evaluate('document.documentElement.scrollWidth===innerWidth'),dest
  route('dashboard')
  g.get_by_role('button',name='New post',exact=True).tap()
  expect(g.locator('#s-composer')).to_be_visible()
  field=g.locator('#p-text')
  caption=field.bounding_box()
  nav=g.locator('#bottomnav').bounding_box()
  assert caption and nav and 0<=caption['y']+20<nav['y'],(w,h,caption,nav)
  field.evaluate("el=>{const r=el.getBoundingClientRect();if(document.elementFromPoint(r.x+25,r.y+20)!==el)throw Error('Caption is covered');}")
  field.tap(position={'x':25,'y':20})
  expect(field).to_be_focused()
  field.fill('Typed before scrolling on a small phone')
  assert g.evaluate("document.querySelector('#p-text').compareDocumentPosition(document.querySelector('#platform-chips')) & Node.DOCUMENT_POSITION_FOLLOWING")
  for dest,selector in [('accounts','#add-account-btn'),('whatsapp','#wa-url')]:
   g.goto('about:blank')
   route(dest)
   actionable=g.locator(selector)
   box=actionable.bounding_box()
   nav=g.locator('#bottomnav').bounding_box()
   assert box and nav and 0<=box['y']+20<nav['y'],(w,h,dest,box,nav)
   assert actionable.evaluate("el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+20));}"),dest
  print(w,h,'caption reachable and focused before scrolling, with keyboard order matching layout; direct account and WhatsApp actions naturally reachable',flush=True)
  c.close()
