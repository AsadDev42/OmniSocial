from playwright.sync_api import sync_playwright,expect
from datetime import datetime
from pathlib import Path
from urllib.parse import urlparse
from zoneinfo import ZoneInfo
import json,os
root=Path(__file__).resolve().parents[1]; base='http://localhost:8794/'
def setup(b,w,seed=None):
 c=b.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,permissions=['clipboard-read','clipboard-write'],service_workers='block'); requests=[]
 def route(r):
  u=urlparse(r.request.url)
  if u.netloc!='localhost:8794':requests.append(u.netloc);return r.abort()
  f=root/(u.path.strip('/') or 'index.html')
  return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
 c.route('**/*',route)
 if seed:c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) if(!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(v));')
 p=c.new_page();p.set_default_timeout(5000);p.goto(base+'#dashboard')
 return c,p,requests
def active(p):
 return p.evaluate("""() => {const e=document.activeElement;return [e.id,e.tagName,e.getAttribute('role'),e.getAttribute('aria-label'),(e.innerText||'').slice(0,100)]}""")
def nav(p,s):p.evaluate("(s)=>openSection(s)",s)
def px(p):
 return p.evaluate("({screen:screen.width,css:innerWidth,root:document.documentElement.scrollWidth,meta:document.querySelector('meta[name=viewport]').content})")
def axnames(target,w,p,cdp):
 nav(p,target);p.wait_for_timeout(60)
 rows=cdp.send('Accessibility.getFullAXTree')['nodes']
 exclude={'StaticText','InlineTextBox','generic','none','text','row','cell','paragraph','listitem','list','complementary','main'}
 critical={'button','link','combobox','textbox','searchbox','spinbutton','checkbox','menuitem','slider','tab','switch','textarea'}
 records=[]
 for x in rows:
  role=x.get('role',{}).get('value');name=x.get('name',{}).get('value')
  if x.get('ignored') or role not in critical or name:continue
  try:
   n=cdp.send('DOM.describeNode',{'backendNodeId':x['backendDOMNodeId']})['node'];attrs=dict(zip(n.get('attributes',[])[::2],n.get('attributes',[])[1::2]))
   records.append((role,n['nodeName'],{k:attrs.get(k) for k in ['id','class','type','data-act','placeholder','aria-label'] if attrs.get(k)}))
  except:continue
 assert not records,(w,target,records)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (320,390,720,1440):
  seed={'sm-posts':[dict(id=85,platform='Instagram',account='@fixture',text='A synthetic keyboard fixture',status='draft')],
        'sm-accounts-list':[dict(name='Instagram — Fixture',user='@fixture')],
        'sm-stats':[dict(platform='Instagram',account='@fixture',followers=12,
                        date=datetime.now(ZoneInfo('Asia/Karachi')).date().isoformat(),source='manual')]}
  c,p,_=setup(b,w,seed);p.emulate_media(reduced_motion='reduce');L=p.locator
  p.goto(base+'#queue');p.keyboard.press('Tab')
  expect(p.get_by_role('link',name='Skip to content')).to_be_focused()
  p.keyboard.press('Enter');expect(L('#main')).to_be_focused()
  assert p.url.endswith('#queue')
  direct=L(('#bottomnav' if w<=760 else '#nav')+' [data-s="composer"]')
  direct.focus();p.keyboard.press('Enter');expect(L('#main')).to_be_focused()
  assert p.url.endswith('#composer')
  nav(p,'dashboard')
  L('#cmd-open').focus();p.keyboard.press('Enter')
  expect(L('#cmd-input')).to_be_focused()
  p.keyboard.press('ArrowDown');p.keyboard.press('ArrowDown')
  expect(L('#cmd-input')).to_have_attribute('aria-activedescendant','cmd-opt-2')
  expect(L('#cmd-opt-2')).to_have_attribute('aria-selected','true')
  assert L('#cmd-list [role=option]:not([tabindex="-1"])').count()==0
  p.keyboard.press('Tab');expect(L('#cmd').get_by_role('button',name='Close search')).to_be_focused()
  p.keyboard.press('Shift+Tab');expect(L('#cmd-input')).to_be_focused()
  p.keyboard.insert_text('zzzz-no-fixture-match')
  expect(L('#cmd-status')).to_have_text('No results')
  assert L('#cmd-input').get_attribute('aria-activedescendant') is None
  p.keyboard.press('Escape');expect(L('#cmd')).not_to_be_visible()
  expect(L('#cmd-open')).to_be_focused()
  p.keyboard.press('Enter');expect(L('#cmd-input')).to_be_focused()
  p.keyboard.insert_text('A synthetic keyboard fixture')
  p.keyboard.press('Enter');expect(L('#p-text')).to_be_focused()
  expect(L('#p-text')).to_have_value('A synthetic keyboard fixture')
  L('#cancel-edit').press('Enter')
  L('#p-text').fill('Synthetic caption')
  L('#discard-draft').focus();p.keyboard.press('Enter')
  expect(L('#ask-cancel')).to_be_focused()
  p.keyboard.press('Control+k');expect(L('#cmd')).not_to_be_visible()
  p.keyboard.press('Escape');expect(L('#discard-draft')).to_be_focused()
  expect(L('#p-text')).to_have_value('Synthetic caption')
  p.evaluate("""() => {window.scrollCalls=[];const prev=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(o){if(o?.behavior)window.scrollCalls.push(o.behavior);return prev.call(this,o);};}""")
  nav(p,'analytics');L('#an-cards .an-card').first.press('Enter')
  assert 'smooth' not in p.evaluate('window.scrollCalls')
  nav(p,'composer')
  for theme in ('dark','light'):
   p.evaluate("(t)=>document.documentElement.dataset.theme=t",theme)
   contrast=L('.pv-avatar').evaluate("""e=>{const s=getComputedStyle(e),lum=v=>v.match(/\\d+/g).slice(0,3).map(Number)
      .map(n=>{const a=n/255;return a<=.04045?a/12.92:((a+.055)/1.055)**2.4;})
      .reduce((z,v,i)=>z+v*[.2126,.7152,.0722][i],0);
      const x=lum(s.color),y=lum(s.backgroundColor);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}""")
   assert contrast>=4.5,(theme,contrast)
  cdp=c.new_cdp_session(p)
  for s in ('composer','queue','settings'):
   axnames(s,w,p,cdp)
   assert px(p)['root']==w,(s,px(p))
  print(w,'PASS keyboard palette and Close/Escape, skip preserves section, modal protection, accessible names, reduced motion and responsive width; 720 is a CSS reflow proxy, not browser zoom',flush=True)
  c.close()
 b.close()
