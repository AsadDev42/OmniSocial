from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import json,os
root=Path(__file__).resolve().parents[1];base='http://localhost:8794/'
date='2027-01-06'
seed=[]
def add(i,d,workspace_id,status='draft'):
 ws=('Alpha workspace' if workspace_id==11 else 'Beta workspace') if workspace_id else ''
 line=f'Synthetic exact record {i}. ' + 'LongCaption'*22+ ' mentions 2027-01-06'
 seed.append(dict(id=i,platform='Instagram',account='@pixel_2tech',date=d,time=f'19:{i%40:02}',status=status,text=line,workspace_id=workspace_id,workspace_name=ws,server_id=(1000+i if workspace_id else None)))
for i in range(101,106):add(i,date,11)
add(201,date,22);add(301,date,None);add(111,'2027-01-07',11)
def route(r):
 u=urlparse(r.request.url);f=root/(u.path.strip('/') or 'index.html')
 if u.netloc!='localhost:8794':return r.abort()
 if u.path.startswith('/api/'):return r.fulfill(status=401,json={'error':'Fixture only'})
 return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (1440,390):
  c=b.new_context(viewport={'width':w,'height':900},timezone_id='America/Los_Angeles',is_mobile=w==390,has_touch=w==390,service_workers='block')
  c.route('**/*',route)
  c.add_init_script('if(!localStorage.getItem("sm-posts"))localStorage.setItem("sm-posts",'+repr(json.dumps(seed))+');')
  p=c.new_page();p.set_default_timeout(5500);p.clock.set_fixed_time(datetime(2026,12,31,12,tzinfo=timezone.utc));p.goto(base+'#calendar',wait_until='load')
  L=p.locator
  def grid(month,n,lead,today=None):
   expect(L('#cal-title')).to_contain_text(month)
   assert L('#cal .head').all_text_contents()==['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
   expect(L('#cal .day[data-date]')).to_have_count(n)
   expect(L('#cal .day.blank')).to_have_count(lead)
   if today:expect(L('#cal .today')).to_have_attribute('data-date',today)
   else:expect(L('#cal .today')).to_have_count(0)
  grid('December 2026',31,1,'2026-12-31')
  L('#cal-next').click();grid('January 2027',31,4)
  L('#cal-prev').click();grid('December 2026',31,1,'2026-12-31')
  L('#cal-prev').click();grid('November 2026',30,6)
  L('#cal-now').click();grid('December 2026',31,1,'2026-12-31')
  p.clock.set_fixed_time(datetime(2026,12,31,20,tzinfo=timezone.utc));L('#cal-now').click();grid('January 2027',31,4,'2027-01-01')
  print(w,'PASS exact month grid and Karachi Today across year boundary for Los Angeles browser',flush=True)
  cell=L('#cal .day[data-date="'+date+'"]')
  main=cell.locator('.month-summary' if w==390 else '.daybtn')
  expect(main).to_have_attribute('aria-label',__import__('re').compile(r'7 posts'))
  L('#cal-workspace').select_option('11');expect(main).to_have_attribute('aria-label',__import__('re').compile(r'5 posts'))
  if w==390:
   expect(cell.locator('.day-post:visible')).to_have_count(0)
   expect(cell.locator('.month-count')).to_have_text('5')
   shape=main.evaluate("""e=>{
      const outer=e.parentElement.getBoundingClientRect(),inner=e.getBoundingClientRect();
      return {left:inner.left-outer.left,right:outer.right-inner.right,wide:inner.width };
   }""")
   assert shape['left']>=0 and shape['right']>=0 and shape['wide']>=44,shape
   assert p.evaluate('innerWidth===document.documentElement.scrollWidth')
   main.click()
  else:
   expect(cell.locator('.day-post:visible')).to_have_count(3)
   more=cell.locator('.day-more')
   expect(more).to_have_text('+2 more')
   assert more.evaluate('e=>e.scrollWidth<=e.clientWidth')
   more.click()
  qitems=L('#posts .item[data-post-id]')
  v=qitems.evaluate_all('(xs)=>xs.map(x=>Number(x.dataset.postId)).sort((a,b)=>a-b)')
  assert v==[101,102,103,104,105],v
  expect(L('#q-workspace')).to_have_value('11')
  expect(L('#q-day-scope')).to_be_visible()
  expect(L('#q-day-scope')).to_contain_text('2027-01-06 · Team: Alpha workspace')
  expect(L('#q-date-clear')).to_be_visible()
  if w==390:qitems.filter(has_text='Synthetic exact record 102.').get_by_role('button',name='View post',exact=True).click()
  else:
   p.goto(base+'#calendar');L('#cal [data-act="openCalPost"][data-post-id="102"]').click()
  expect(L("#readonly-post")).to_be_visible();expect(L("#readonly-post textarea")).to_have_value(next(x["text"] for x in seed if x["id"]==102));p.keyboard.press("Escape");expect(L("#readonly-post")).to_be_hidden()
  p.goto(base+'#calendar'); L('#cal-workspace').select_option('personal')
  if w==390:
   cell.locator('.month-summary').click()
   L('#posts .item[data-post-id="301"]').get_by_role('button',name='Edit',exact=True).click()
  else:L('#cal [data-act="openCalPost"][data-post-id="301"]').click()
  expect(L('#p-text')).to_have_value(next(x['text'] for x in seed if x['id']==301));L('#cancel-edit').click()
  p.goto(base+'#calendar');L('#cal-workspace').select_option('11')
  L('#cal .day[data-date="2027-01-08"] .daybtn').click()
  expect(L('#toast')).to_contain_text('cannot create a post in this workspace')
  assert p.url.endswith('#calendar')
  L('#cal-workspace').select_option('personal')
  L('#cal .day[data-date="2027-01-08"] .daybtn').click()
  expect(L('#p-date')).to_have_value('2027-01-08')
  print(w,'PASS exact scoped counts, readable phone layout, visible Queue context, read-only and personal post reopening',flush=True)
  L('#p-text').fill('Keep original unsaved caption')
  p.goto(base+'#calendar');L('#cal .day[data-date="2027-01-09"] .daybtn').click()
  expect(L('#ask-msg')).to_contain_text('Use 2027-01-09 for your current draft?');L('#ask-cancel').click()
  assert p.url.endswith('#calendar')
  p.goto(base+'#composer');expect(L('#p-date')).to_have_value('2027-01-08');expect(L('#p-text')).to_have_value('Keep original unsaved caption')
  p.goto(base+'#calendar');L('#cal .day[data-date="2027-01-09"] .daybtn').click();L('#ask-ok').click()
  expect(L('#p-date')).to_have_value('2027-01-09');expect(L('#p-text')).to_have_value('Keep original unsaved caption')
  print(w,'PASS blank date Compose and existing draft cancel/explicit retarget with caption intact',flush=True)
  c.close()
