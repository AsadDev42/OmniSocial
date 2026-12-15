from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import json,os
root=Path(__file__).resolve().parents[1]; base='http://localhost:8794/'
def setup(b,w,seed=None):
 c=b.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,timezone_id='America/Los_Angeles',permissions=['clipboard-read','clipboard-write'],service_workers='block'); requests=[]
 def route(r):
  u=urlparse(r.request.url)
  if u.netloc!='localhost:8794':requests.append(u.netloc);return r.abort()
  f=root/(u.path.strip('/') or 'index.html')
  return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
 c.route('**/*',route)
 if seed:c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) if(!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(v));')
 p=c.new_page();p.set_default_timeout(5000);p.goto(base+'#analytics')
 if p.locator('#entry-manual').is_visible():
  p.locator('#entry-manual').click();p.goto(base+'#analytics')
 expect(p.locator('#s-analytics')).to_be_visible()
 return c,p,requests
from datetime import datetime,timezone
def action(el):
 el.evaluate("(e)=>e.scrollIntoView({block:'center',behavior:'instant'})")
 try:el.click(timeout=1100)
 except Exception:el.press('Enter')
def get(p):return p.evaluate("JSON.parse(localStorage.getItem('sm-stats')||'[]')")
def form(p,account,date,fw,r='',e='',posts=''):
 L=p.locator;L('#a-platform').select_option('Instagram');L('#a-account').select_option(account);L('#a-date').fill(date)
 for i,v in [('followers',fw),('reach',r),('engagement',e),('posts',posts)]:L('#a-'+i).fill(v)
def save(p):action(p.locator('[data-act="addStat"]'))
def row(p,*keys):
 r=p.locator('#stats .item')
 for k in keys:r=r.filter(has_text=k)
 return r
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  c,p,_=setup(b,w);L=p.locator
  L('#a-platform').select_option('Instagram')
  expect(L('#a-account')).to_have_value('')
  assert '@pixel_2tech' not in L('#a-account option').all_text_contents()
  L('#a-followers').fill('2');save(p)
  expect(L('#toast')).to_contain_text('Choose an account');assert not get(p)
  c.close()
  seed={'sm-accounts-list':[dict(name='Instagram — Synthetic Alpha',user='@alpha'),dict(name='Instagram — Synthetic Beta',user='@beta')]}
  c,p,requests=setup(b,w,seed);L=p.locator
  p.clock.set_fixed_time(datetime(2026,6,2,0,10,tzinfo=timezone.utc));p.reload()
  expect(L('#a-date')).to_have_value('2026-06-02')
  expect(L('#a-date')).to_have_attribute('max','2026-06-02')
  form(p,'@alpha','2026-06-02','-1');save(p);expect(L('#toast')).to_contain_text('Enter a follower count');assert not get(p)
  form(p,'@alpha','2026-06-03','1');save(p);expect(L('#toast')).to_contain_text('today’s date')
  form(p,'@alpha','2026-06-02','0');save(p)
  assert get(p)[0]['followers']==0 and get(p)[0]['reach'] is None
  expect(row(p,'@alpha')).to_contain_text('reach —, engagement —, posts —')
  form(p,'@beta','2026-06-02','1,200','220','20','0');save(p);assert get(p)[1]['followers']==1200
  expect(row(p,'@beta')).to_contain_text('posts 0')
  form(p,'@beta','2026-06-02','1230');save(p);expect(L('#ask-dialog')).to_be_visible()
  expect(L('#ask-msg')).to_contain_text('Instagram (@beta) on 2026-06-02')
  action(L('#ask-cancel'));assert get(p)[1]['followers']==1200
  form(p,'@beta','2026-06-02','1230','220','20','0');save(p);action(L('#ask-ok'));assert get(p)[1]['followers']==1230
  form(p,'@beta','2026-05-15','1100','80','11','2');save(p)
  assert '2026-06-02' in L('#stats .item').first.inner_text()
  action(L('[data-range="7"]'));expect(row(p,'2026-05-15')).to_have_count(0)
  expect(L('#an-totals')).to_contain_text('latest 7-day snapshots')
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'),p.evaluate('document.documentElement.scrollWidth')
  action(row(p,'2026-06-02','@beta').get_by_role('button',name='Edit'))
  expect(L('#a-account')).to_have_value('@beta');expect(L('#a-posts')).to_have_value('0')
  save(p);expect(L('#ask-dialog')).not_to_be_visible()
  action(row(p,'2026-06-02','@beta').get_by_role('button',name='Edit'))
  action(L('#a-cancel-edit'));expect(L('#a-followers')).to_have_value('')
  action(row(p,'2026-06-02','@beta').get_by_role('button',name='Edit'))
  L('#a-date').fill('2026-06-01');save(p)
  assert not [x for x in get(p) if x['date']=='2026-06-02' and x['account']=='@beta']
  p.reload();expect(row(p,'2026-06-01','@beta')).to_contain_text('posts 0')
  expect(row(p,'2026-06-02','@alpha')).to_contain_text('reach —, engagement —, posts —')
  action(row(p,'2026-06-01','@beta').get_by_role('button',name='Delete'));expect(row(p,'2026-06-01','@beta')).to_have_count(0)
  action(L('#toast').get_by_role('button',name='Undo'));expect(row(p,'2026-06-01','@beta')).to_be_visible()
  action(row(p,'2026-06-01','@beta').get_by_role('button',name='Delete'))
  action(L('[data-range="7"]'))
  action(L('#an-cards .an-card').filter(has_text='Instagram — @beta'))
  action(L('#an-detail').get_by_role('button',name='Add record'))
  expect(L('#a-account')).to_have_value('@beta')
  assert not requests
  print(w,'PASS explicit account, named handoff, optional blank vs zero, validation, duplicate cancel, range/sort, edit/cancel, reload/delete/undo and layout',flush=True)
  c.close()
 b.close()
