from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlparse
from urllib.request import Request,urlopen
from pathlib import Path
from datetime import datetime,timezone
import json,os,re
root=Path(__file__).resolve().parents[1]; URL='http://127.0.0.1:'+os.environ.get('QA_ASSIGNMENT_PORT','8831')+'/'
seed=[]
def add(i,d,s='draft',ws=None,account='@qa_primary',server=None,time=None):
 seed.append(dict(id=i,platform='Instagram',account=account,status=s,date=d,time=time or f'18:{i%60:02}',timezone='UTC',text=f'Exact synthetic January card {i}',workspace_id=ws,workspace_name='Synthetic studio' if ws else '',server_id=server))
for i in range(11,17):add(i,'2027-01-01',ws=11,server=i+100)
add(20,'2027-01-01');add(21,'2027-01-02','ready');add(22,'2026-12-31','posted');add(23,'2027-01-03','draft',account='')
prefs={'sm-queue-slots':['18:11','18:20','19:00'],'sm-posts':[x for x in seed if not x['workspace_id']],'sm-accounts-list':[dict(name='Instagram — QA',user='@qa_primary',url='https://www.instagram.com/qa_primary/',color='#123456')]}
def api(method,path,payload=None,token=None):
 headers={'Content-Type':'application/json'}
 if token:headers['Authorization']='Bearer '+token
 req=Request(URL+'api/'+path,data=json.dumps(payload).encode() if payload is not None else None,method=method,headers=headers)
 with urlopen(req,timeout=5) as res:return json.load(res)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  email=f'week-calendar-{w}@example.invalid'
  token=api('POST','auth/register',{'email':email,'password':'Synthetic-week-calendar-only-16','name':'Week calendar fixture'})['token']
  ws=api('GET','workspaces',token=token)['workspaces'][0]['id']
  for original in seed:
   if original['workspace_id']:
    stored={k:original[k] for k in ('platform','account','status','date','time','timezone','text')}
    api('POST','posts',{**stored,'workspace_id':ws},token)
  profile={**prefs,'sm-backend':{'url':URL.rstrip('/'),'token':token,'email':email}}
  c=b.new_context(viewport={'width':w,'height':930},service_workers='block',timezone_id='America/Los_Angeles',is_mobile=w==390,has_touch=w==390)
  c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(profile)+')) if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v))')
  external=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!=urlparse(URL).netloc:external.append(u.geturl());return r.abort()
   # Seed the connection gate only. All workspace and post data uses the real loopback API.
   if u.path == '/api/connections':
    return r.fulfill(json={'workspace_id':ws,'role':'owner','connections':[
     {'platform':'Instagram','status':'connected','provider':'fixture-only','handle':'@qa_primary'}]})
   if u.path.startswith('/api/'):return r.continue_()
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route)
  p=c.new_page();p.set_default_timeout(4500);p.clock.set_fixed_time(datetime(2026,12,31,22,tzinfo=timezone.utc));p.goto(URL+'#calendar',wait_until='load');l=p.locator
  day=lambda d:l(f'#cal [data-date="{d}"]')
  card=lambda i:l(f'#cal [data-post-id="{i}"]')
  saved=lambda i:p.evaluate("id=>JSON.parse(localStorage.getItem('sm-posts')).find(p=>p.id===id)",i)
  p.get_by_role('button',name='Week',exact=True).click()
  expect(l('#cal-title')).to_contain_text('December 28, 2026 to January 3, 2027')
  expect(l('#cal .today')).to_have_attribute('data-date','2027-01-01')
  assert l('#cal .day[data-date]').evaluate_all('(e)=>e.map(x=>x.dataset.date)')==['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']
  expect(l('#cal-prev')).to_have_text('Previous week');expect(l('#cal-next')).to_have_text('Next week')
  expect(day('2027-01-01').locator('.daybtn')).to_have_attribute('aria-label',re.compile(r'^Friday'))
  if w==390:expect(day('2027-01-01').locator('.week-day-name')).to_be_visible()
  l('#cal-prev').click();expect(l('#cal-title')).to_contain_text('December 21 to December 27, 2026')
  l('#cal-next').click();l('#cal-next').click();expect(l('#cal-title')).to_contain_text('January 4 to January 10, 2027')
  l('#cal-now').click();expect(l('#cal .today')).to_have_attribute('data-date','2027-01-01')
  first=day('2027-01-01');expect(first.locator('.daybtn')).to_contain_text('7 posts')
  l('#cal-workspace').select_option(str(ws));expect(first.locator('.daybtn')).to_contain_text('6 posts')
  expect(first.locator('.day-post')).to_have_count(5);expect(first.locator('.day-more')).to_contain_text('+1 more')
  first_card=first.get_by_role('button',name=re.compile(r'Open Instagram post: Exact synthetic January card 11'))
  expect(first_card).to_have_attribute('draggable','false')
  expect(first_card.locator('.cal-caption')).to_have_text('Exact synthetic January card 11')
  assert first_card.evaluate("""e => e.querySelector('.cal-caption').getBoundingClientRect().bottom
                                  <= e.querySelector('.cal-post-meta').getBoundingClientRect().top""")
  l('#cal-ig-grid-toggle').click()
  feed=l('#cal-ig-grid-panel')
  feed.get_by_label('Preview account').select_option(label='Instagram · @qa_primary')
  tiles=feed.locator('[data-ig-tile]')
  expect(tiles).to_have_count(6)
  assert all(t for t in tiles.evaluate_all("(tiles)=>tiles.map(t=>!t.getAttribute('aria-label').includes('January card 20'))"))
  l('#cal-workspace').select_option('personal')
  expect(tiles).to_have_count(0)
  feed.get_by_label('Preview account').select_option(label='Instagram · @qa_primary')
  expect(tiles).to_have_count(3)
  expect(tiles.filter(has_text='Exact synthetic January card 11')).to_have_count(0)
  l('#cal-ig-grid-toggle').click()
  l('#cal-workspace').select_option(str(ws))
  # Same exact handle: only the active workspace competes for a slot.
  first_card.click()
  expect(l('#p-workspace')).to_have_value(str(ws))
  l('#queue-slot-btn').click()
  expect(l('#p-time')).to_have_value('18:11')  # The post being edited does not block itself.
  expect(l('#p-status')).to_have_value('draft')
  l('#cancel-edit').click()
  p.evaluate("location.hash='composer'")
  l('#p-tz').select_option('UTC')
  l('#p-platform').evaluate("(e)=>{e.value='Instagram';e.dispatchEvent(new Event('change',{bubbles:true}))}")
  l('#p-workspace').select_option(str(ws))
  l('#p-account').select_option('@qa_primary')
  l('#queue-slot-btn').click()
  expect(l('#p-time')).to_have_value('18:20')  # Personal's 18:20 is not a Team conflict.
  l('#p-workspace').select_option('')
  l('#p-account').select_option('@qa_primary')
  l('#queue-slot-btn').click()
  expect(l('#p-time')).to_have_value('18:11')  # Team's 18:11 is not a Personal conflict.
  p.evaluate("""() => localStorage.setItem('sm-account-queue-times', JSON.stringify([
    {platform:'Instagram',account:'@qa_primary',slots:['20:00'],days:[0]}]))""")
  l('#queue-slot-btn').click()
  expect(l('#p-time')).to_have_value('20:00')
  expect(l('#p-date')).to_have_value('2027-01-03')
  l('#p-workspace').select_option(str(ws))
  l('#p-account').select_option('@qa_primary')
  expect(l('#slot-hint')).to_contain_text('Browser default for Team')
  l('#queue-slot-btn').click()
  expect(l('#p-time')).to_have_value('18:20')
  p.evaluate("localStorage.removeItem('sm-account-queue-times')")
  print(w,"PASS exact workspace isolation, current edit exclusion and no Personal override in Team",flush=True)
  expect(l('#p-status')).to_have_value('draft')
  p.evaluate("location.hash='calendar'")
  l('#cal-workspace').select_option(str(ws))
  first.locator('.day-more').click()
  scoped=l('#posts .item[data-post-id]')
  expect(scoped).to_have_count(6)
  for i in range(11,17):
   expect(scoped.filter(has_text=f'Exact synthetic January card {i}')).to_have_count(1)
  expect(scoped.filter(has_text='Exact synthetic January card 20')).to_have_count(0)
  p.goto(URL+'#calendar',wait_until='load')
  if not l('#cal').evaluate('e=>e.classList.contains("week")'):l('#cal-view-week').click()
  l('#cal-workspace').select_option('personal')
  if w==390:card(20).tap()
  else:card(20).focus();p.keyboard.press('Enter')
  expect(l('#p-text')).to_have_value('Exact synthetic January card 20')
  l('#p-date').fill('2027-01-03');l('#add-post-btn').click()
  assert saved(20)['date']=='2027-01-03' and saved(20)['status']=='draft' and saved(20)['account']=='@qa_primary' and saved(20)['time']=='18:20'
  print(w,'PASS scoped overflow and non-drag edit preserved exact account/time/status',flush=True)
  # Next open slot changes date/time only and does not change readiness.
  l('#p-text').fill('Unscheduled new draft')
  l('#queue-slot-btn').click()
  expect(l('#p-status')).to_have_value('draft')
  l('#discard-draft').click();l('#ask-ok').click()
  p.goto(URL+'#calendar',wait_until='load')
  if not l('#cal').evaluate('e=>e.classList.contains("week")'):l('#cal-view-week').click()
  l('#cal-workspace').select_option('personal')
  expect(card(22)).to_have_attribute('draggable','false')
  card(22).click()
  l('#p-date').fill('2026-12-30');l('#add-post-btn').click()
  expect(l('#ask-msg')).to_contain_text('Correct the recorded publication time')
  expect(l('#ask-cancel')).to_be_focused()
  l('#ask-cancel').click()
  assert saved(22)['date']=='2026-12-31' and saved(22)['status']=='posted'
  l('#add-post-btn').click();l('#ask-ok').click()
  expect(l('#toast')).to_contain_text('Post updated')
  assert saved(22)['date']=='2026-12-30' and saved(22)['status']=='posted'
  assert saved(22)['history'][-1]['what']=='Publication date or time corrected'
  print(w,'PASS published history changes only after explicit confirmation',flush=True)
  if w==1440:
   p.goto(URL+'#calendar',wait_until='load')
   if not l('#cal').evaluate('e=>e.classList.contains("week")'):l('#cal-view-week').click()
   l('#cal-workspace').select_option('personal')
   card(21).drag_to(day('2026-12-30').locator('.daybtn'))
   expect(l('#ask-msg')).to_contain_text('due immediately')
   l('#ask-cancel').click()
   assert saved(21)['date']=='2027-01-02' and saved(21)['status']=='ready'
   assert saved(22)['status']=='posted' and saved(22)['date']=='2026-12-30'
   card(23).drag_to(day('2027-01-02').locator('.daybtn'))
   expect(l('#toast')).to_contain_text('Status stays Draft')
   assert saved(23)['date']=='2027-01-02' and saved(23)['status']=='draft' and not saved(23)['account'] and saved(23)['time']=='18:23'
   l('#toast').get_by_role('button',name='Undo').click()
   assert saved(23)['date']=='2027-01-03' and saved(23)['status']=='draft'
   print(w,'PASS drag date keeps Draft and exact metadata; undo and past-Ready cancellation verified',flush=True)
  assert not external,external
  c.close()
