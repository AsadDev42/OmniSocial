"""Overview must stay navigable with real-length Outreach records and edit in one place."""
import json,os
from datetime import datetime,timezone
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
HOST='omnisocial.test'
sender='@'+('w'*58)
due='@'+('m'*59)
recent='@'+('v'*59)
rows=[
 {'id':1,'brand':due,'from':sender,'date':'2026-12-10','status':'sent','note':'Check original brief'},
 {'id':2,'brand':recent,'from':sender,'date':'2026-12-11','status':'replied','reply':'Reply only in original'},
 {'id':3,'brand':'@fixture_stop','date':'2026-12-10','status':'sent'},
 {'id':4,'brand':"Art & Co's studio",'from':sender,'date':'2026-12-08','status':'followup','statusDate':'2026-12-12'},
]
seed={'sm-outreach':rows,'sm-outreach-opt-outs':[{'brand':'@fixture_stop'}],
      'sm-accounts-list':[{'name':'Instagram — Personal','user':sender}]}
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (320,390,768,1440):
  touch=width<1000
  ctx=browser.new_context(viewport={'width':width,'height':790},is_mobile=width<761,has_touch=touch)
  ctx.set_default_timeout(3500)
  ctx.add_init_script('''if(window===top&&!localStorage.getItem('sm-outreach')){
    for(const [key,value] of Object.entries(%s))localStorage.setItem(key,JSON.stringify(value));
    localStorage.setItem('sm-theme','%s');
  }'''%(json.dumps(seed),'dark' if width in (320,768) else 'light'))
  external=[];errors=[]
  def route(request):
   u=urlparse(request.request.url)
   if u.netloc!=HOST or u.path.startswith('/api/'):
    external.append(request.request.url);return request.abort()
   path=ROOT/(u.path.strip('/') or 'index.html')
   return request.fulfill(path=path) if path.is_file() else request.fulfill(status=404)
  ctx.route('**/*',route)
  page=ctx.new_page()
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.clock.set_fixed_time(datetime(2026,12,16,10,tzinfo=timezone.utc))
  page.goto('http://'+HOST+'/#dashboard')
  loc=page.locator
  nav='#bottomnav' if width<761 else '#nav'
  def hit(el):
   if touch:el.tap()
   else:el.click()
  def go(name):
   el=loc(nav+' [data-s="'+name+'"]')
   hit(el)
   expect(loc('#s-'+name)).to_have_class('section active')
  def check_overview():
   expect(loc('#s-dashboard')).to_have_class('section active')
   expect(loc('#dash-due')).to_contain_text(due)
   expect(loc('#dash-outreach')).to_contain_text(recent)
   shape=page.evaluate('[innerWidth,document.documentElement.scrollWidth]')
   print(width,'viewport and document:',shape,flush=True)
   assert shape==[width,width],shape
   for selector in ('#dash-due','#dash-outreach'):
    expect(loc(selector)).to_contain_text(sender)
    expect(loc(selector+' select, '+selector+' .acts')).to_have_count(0)
    assert loc(selector+' .item').evaluate_all('(els)=>els.every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().height>=44)')
   expect(loc('#dash-due')).to_contain_text('First follow-up · Overdue · 2026-12-13')
   expect(loc('#dash-due')).to_contain_text('Second follow-up · Due today · 2026-12-16')
   expect(loc('#dash-outreach')).to_contain_text('Do not contact')
   expect(loc('#dash-outreach')).to_contain_text('Replied')
  if loc('#entry-manual').is_visible():hit(loc('#entry-manual'))
  check_overview()
  for name in ('composer','dashboard','calendar','dashboard'): go(name)
  for panel,brand in (('#dash-due',due),('#dash-outreach',recent),('#dash-due',"Art & Co's studio")):
   button=loc(panel+' button').filter(has_text=brand)
   if touch:hit(button)
   else:button.press('Enter')
   expect(loc('#s-outreach')).to_have_class('section active')
   expect(loc('#outreach-list .item')).to_have_count(1)
   expect(loc('#outreach-list .item .text')).to_have_text(brand)
   expect(loc('#outreach-list .item .text')).to_be_focused()
   expect(loc('#outreach-list select')).to_be_visible()
   expect(loc('#outreach-list [data-act=editOutreachNote]')).to_be_visible()
   if brand==due:expect(loc('#outreach-list')).to_contain_text(rows[0]['note'])
   if brand==recent:expect(loc('#outreach-list')).to_contain_text(rows[1]['reply'])
   go('dashboard')
  hit(loc('[data-outreach-due]'))
  expect(loc('#o-filter')).to_have_value('due')
  expect(loc('#outreach-list .item')).to_have_count(2)
  expect(loc('#outreach-list')).not_to_contain_text('@fixture_stop')
  go('dashboard');page.reload();check_overview()
  assert page.evaluate('JSON.parse(localStorage.getItem("sm-outreach"))')==rows
  assert page.evaluate('JSON.parse(localStorage.getItem("sm-outreach-opt-outs"))')==seed['sm-outreach-opt-outs']
  assert not errors and not external,(errors,external)
  print(width,'PASS navigation, exact records, View due, no changes on reload',flush=True)
  ctx.close()
 browser.close()
