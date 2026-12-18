"""Exercise actual target boxes and activated routes in both sidebar layouts."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import expect,sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HOST='omnisocial.test'

def run(browser,width,touch):
 context=browser.new_context(viewport={'width':width,'height':540},is_mobile=width<=760,has_touch=touch,service_workers='block')
 context.set_default_timeout(4500)
 outside=[]
 def route(r):
  u=urlparse(r.request.url)
  if u.netloc!=HOST or u.path.startswith('/api/'):
   outside.append(r.request.url);return r.abort()
  path=ROOT/(u.path.strip('/') or 'index.html')
  return r.fulfill(path=path) if path.is_file() else r.fulfill(status=404)
 context.route('**/*',route)
 p=context.new_page();l=p.locator
 p.goto('http://'+HOST+'/#calendar')
 if l('#entry-manual').is_visible():l('#entry-manual').click()
 expect(l('#s-calendar')).to_be_visible()
 if not touch:p.keyboard.press('Tab') # Make subsequent focused controls keyboard-visible.
 def hit(el):
  el.tap() if touch else el.click()
 def box(el):return el.bounding_box()
 def fits():assert p.evaluate('[innerWidth,document.documentElement.scrollWidth]')==[width,width]
 def size(el,target):
  b=box(el); assert b['height']>=target and b['width']>=target,(width,touch,el.inner_text(),el.get_attribute('data-s'),b)
 def calendar_geometry():
  # Chromium may report subpixel noise when a previously scrolled rail reloads.
  # Compare at CSS layout precision, including the exact column track definition.
  return l('#s-calendar .cal').evaluate("""e=>{
    const b=e.getBoundingClientRect(), layout=n=>Math.round(n*64)/64;
    return [layout(b.x),layout(b.width),layout(b.height),getComputedStyle(e).gridTemplateColumns];
  }""")
 if width<=760:
  expect(l('#sidebar-toggle')).to_be_hidden()
  for c in l('#bottomnav button').all():size(c,44)
  width_before=calendar_geometry()[1]
  hit(l('#bottomnav [data-s=composer]'));expect(l('#s-composer')).to_be_visible()
  hit(l('#bottomnav [data-s=calendar]'));expect(l('#s-calendar')).to_be_visible()
  assert calendar_geometry()[1]==width_before
  fits()
 else:
  target=44 if touch else 40
  assert p.evaluate("matchMedia('(pointer:coarse)').matches")==touch
  rail=l('.app-sidebar');nav=l('#nav');toggle=l('#sidebar-toggle')
  routes=l('#nav :is(button,summary):visible')
  expect(toggle).to_have_attribute('aria-expanded','true')
  g=calendar_geometry()
  def sizes():
   print(width,touch,'targets',[(box(toggle)['width'],box(toggle)['height']),box(routes.first)['height']],flush=True)
   size(toggle,target)
   expect(routes.first).to_be_visible()
   for b in routes.all():size(b,target)
  sizes()
  logo=l('.app-sidebar .workspace-wordmark:visible')
  a,b=box(logo),box(toggle)
  no_overlap=a['x']+a['width']<=b['x'] or a['y']+a['height']<=b['y']
  assert a['width']==131 and no_overlap,(width,a,b)
  assert box(rail)['width']==(176 if width<=1000 else 240)
  fits()
  if touch:hit(toggle)
  else:
   toggle.focus();toggle.press('Enter')
   expect(toggle).to_be_focused()
   assert toggle.evaluate("e=>e.matches(':focus-visible')")
  expect(toggle).to_have_attribute('aria-expanded','false')
  assert box(rail)['width']==68
  assert box(l('.app-sidebar .workspace-mark-compact:visible'))['width']==26
  sizes();fits()
  hit(toggle)
  expect(toggle).to_have_attribute('aria-expanded','true')
  assert calendar_geometry()==g,(width,touch,g,calendar_geometry())
  hit(l('#nav [data-s=composer]'))
  expect(l('#s-composer')).to_be_visible()
  hit(l('#nav [data-s=calendar]'))
  expect(l('#s-calendar')).to_be_visible()
  assert calendar_geometry()==g
  settings=l('#nav-settings')
  if touch:
   # Scroll the independent rail as a finger would before tapping the last entry.
   nav.evaluate("e=>e.scrollTo(0,e.scrollHeight)")
   hit(settings)
  else:
   # From the first item Tab through actual route order, without scrolling the main page.
   routes.first.focus()
   for _ in range(routes.count()-1):p.keyboard.press('Tab')
   expect(settings).to_be_focused()
   assert settings.evaluate("e=>e.matches(':focus-visible')")
   settings.press('Enter')
  expect(l('#s-settings')).to_be_visible()
  expect(settings).to_have_attribute('aria-current','page')
  assert nav.evaluate("e=>e.scrollTop")>0
  fits()
  p.reload();expect(l('#s-settings')).to_be_visible()
  hit(l('#nav [data-s=calendar]'));expect(l('#s-calendar')).to_be_visible()
  assert calendar_geometry()==g
 assert not outside,outside
 print(width,'coarse' if touch else 'fine','PASS sidebar size, login-free navigation, keyboard or touch, and Calendar layout',flush=True)
 context.close()

if __name__=='__main__':
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
  for width,touch in ((320,True),(390,True),(768,False),(768,True),(1440,False),(1440,True)):
   run(b,width,touch)
  b.close()
