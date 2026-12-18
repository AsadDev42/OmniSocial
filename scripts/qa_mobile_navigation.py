from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import json,os
root=Path(__file__).resolve().parents[1];URL='http://localhost:8836/'
seed={'sm-accounts-list':[dict(name='Instagram — Twin account',user=h,url='https://example.invalid/'+h[1:],color='#123456') for h in ('@fixture_alpha','@fixture_beta')],'sm-posts':[dict(id=88,platform='Instagram',account='@fixture_alpha',text='Synthetic exact navigation caption',status='draft')]}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (320,390,768,1440):
  c=b.new_context(viewport={'width':w,'height':880},is_mobile=w<761,has_touch=w<1000,service_workers='block');c.set_default_timeout(4500)
  c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+'))if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v))')
  external=[];wa=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc=='localhost:4000' and u.path=='/ready':wa.append(u.path);return r.abort()
   if u.netloc!='localhost:8836':external.append(r.request.url);return r.abort()
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route)
  p=c.new_page();p.goto(URL+'#dashboard');l=p.locator
  mobile=w<761; nav='#bottomnav' if mobile else '#nav'
  def section(s):expect(l('#s-'+s)).to_have_class('section active')
  def hit(el):el.tap() if w<1000 else el.click()
  def go(s):
   target=l(nav+f' [data-s="{s}"]')
   if mobile and not target.is_visible():
    hit(l('#more-open'))
    hit(l(f'#more-sheet [data-more-section="{s}"]'))
    section(s)
    expect(l('#more-open')).to_have_attribute('aria-current','location')
   else:
    hit(target);section(s)
    expect(target).to_have_attribute('aria-current','page')
  def measures():
   return p.evaluate('''()=>{const s=document.querySelector('.app-sidebar'),m=document.querySelector('main'),h=document.querySelector('.app-header'),b=document.querySelector('#cmd-open'),r=e=>e.getBoundingClientRect();
    return {viewport:innerWidth, page:document.documentElement.scrollWidth,main:r(m).width,sidebar:r(s).width,search:r(b).width,searchCenterDelta:(r(b).x+r(b).width/2)-(r(h).x+r(h).width/2),sidebarOverflow:s.scrollHeight-s.clientHeight}}''')
  snap=measures()
  for s in ('composer','queue','whatsapp','dashboard'):
   go(s)
   assert measures()['page']==w, (w,s,measures())
   if s=='whatsapp':
    assert not wa, 'A fresh visit must not probe the companion'
    expect(l('#wa-url')).to_be_hidden()
    hit(l('#wa-companion > summary'))
    expect(l('#wa-url')).to_be_visible()
    assert not wa, 'Opening setup must not probe the companion'
    hit(l('[data-act=checkWhatsApp]'))
    expect(l('#wa-status')).to_contain_text('Service unavailable')
    assert wa==['/ready'],wa
  for s in ('composer','queue'):
   go(s)
  p.go_back(wait_until='load')
  print(w,'after two section switches browser Back:',p.url,'initial widths',snap,flush=True)
  assert p.url.endswith('#composer');section('composer')
  p.go_forward();section('queue')
  # The r333 compact header puts Search on the left beside actual actions.
  # Keep the centered desktop contract and test usable hit geometry on mobile.
  if mobile:
   assert l('#cmd-open').evaluate("""b=>{const r=b.getBoundingClientRect();
    return r.left>=0 && r.right<=innerWidth && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }"""),snap
  else:assert abs(snap['searchCenterDelta'])<=2,snap
  if w==768:assert snap['sidebar']<=180 and snap['main']>=580,snap
  p.goto(URL+'#queue');p.reload();section('queue')
  if mobile:
   more=l('#more-open');hit(more);d=l('#more-sheet');expect(d).to_be_visible()
   expect(more).to_have_attribute('aria-expanded','true')
   p.go_back();section('queue');expect(d).to_be_hidden()
   expect(more).to_have_attribute('aria-expanded','false')
   hit(more);hit(d.get_by_role('button',name='Close'));expect(d).to_be_hidden()
   p.wait_for_function("()=>!history.state?.omniMore")
   hit(more);p.touchscreen.tap(3,5);expect(d).to_be_hidden()
   p.wait_for_function("()=>!history.state?.omniMore")
   go('calendar');expect(d).to_be_hidden()
   expect(more).not_to_have_attribute('aria-current','location')
   hit(more);expect(d.get_by_role('button',name='Calendar')).to_have_count(0)
   hit(d.get_by_role('button',name='Settings'));section('settings')
   assert p.url.endswith('#settings')
  else:
   hit(l('#nav-settings'));section('settings');expect(l('#nav-settings')).to_have_attribute('aria-current','page')
  expect(l('#settings-title')).to_be_focused()
  p.reload();section('settings');expect(l('#settings-title')).to_be_focused()
  assert p.url.endswith('#settings')
  def search(q,select=True):
   hit(l('#cmd-open'));expect(l('#cmd')).to_be_visible();l('#cmd-input').fill(q)
   result=l('#cmd-list [role=option]');expect(result.first).to_be_visible()
   if select:hit(result.first);expect(l('#cmd')).to_be_hidden()
  search('Synthetic exact navigation caption')
  section('composer');expect(l('#p-text')).to_have_value('Synthetic exact navigation caption')
  search('fixture_beta');section('accounts')
  expect(l('#accounts-list') if l('#accounts-list').count() else l('#s-accounts')).to_contain_text('@fixture_beta')
  expect(l('#accounts-list .item')).to_have_count(1)
  expect(l('#accounts-list')).not_to_contain_text('@fixture_alpha')
  assert not external,external
  if mobile:
   p.set_viewport_size({'width':w,'height':620});p.goto(URL+'#settings');section('settings')
   hit(more);expect(d).to_be_visible()
   expect(d).to_have_attribute("aria-describedby","more-location")
   expect(l("#more-location")).to_have_text("Current page: Settings")
   expect(d.get_by_role("button",name="Close",exact=True)).to_be_focused()
   assert l('[data-more-section="settings"]').evaluate("""row => {
    const list=row.closest('#more-list'), a=row.getBoundingClientRect(), b=list.getBoundingClientRect();
    return a.top>=b.top && a.bottom<=b.top+list.clientHeight+1;
   }""")
   p.keyboard.press("Escape");expect(d).to_be_hidden()
   p.wait_for_function("()=>!history.state?.omniMore")
   expect(more).to_be_focused()
   p.go_forward();expect(d).to_be_visible();expect(l("#more-location")).to_have_text("Current page: Settings")
   p.go_back();expect(d).to_be_hidden();section("settings")
   p.goto(URL+'#connect');section('connect');hit(more)
   expect(l("#more-location")).to_have_text("Current page: Connections (in Accounts)")
   expect(d.get_by_role("button",name="Accounts",exact=True)).to_have_attribute("aria-current","location")
   expect(d.get_by_role("button",name="Connections",exact=True)).to_have_count(0)
   hit(d.get_by_role("button",name="Accounts",exact=True));expect(d).to_be_hidden();section('accounts')
   p.go_back();section('connect');expect(d).to_be_hidden()
   p.goto(URL+'#whatsapp');section('whatsapp')
   if not l('#wa-url').is_visible():hit(l('#wa-companion > summary'))
   expect(l('#wa-url')).to_be_visible()
   assert l('[data-act=saveWhatsAppUrl]').evaluate("""e=>{e.scrollIntoView({block:'end',behavior:'instant'});const r=e.getBoundingClientRect();
      return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;}""")
  print(w,'PASS Back/Forward, active state, More dismissal, Settings deep link reload, exact search, compact/centered shell, current menu location, small-screen touch targets',flush=True)
  c.close()
