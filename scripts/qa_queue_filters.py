from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import json, os
root=Path(__file__).resolve().parents[1];base='http://localhost:8794/'
day='2026-12-20'
def row(id,name,platform='Instagram',status='review',ws=11,repeat=7,when=day):
 return dict(id=id,platform=platform,account='@pixel_2tech',date=when,time='19:30',status=status,text=name,workspace_id=ws,workspace_name={11:'Alpha',22:'Beta'}.get(ws,''),recycle=repeat)
rows=[
row(101,'Orchid Exact in all filters'),
row(102,'Orchid Blank repeat',repeat=0),
row(103,'Orchid Other assignee'),
row(104,'Lily Exact other search'),
row(105,'Orchid Other time',when='2026-12-21'),
row(106,'Orchid Other workspace',ws=22),
row(107,'Orchid Other platform',platform='LinkedIn Profile'),
row(108,'Orchid Other status',status='draft'),
row(109,'Orchid personal editable',ws=None),
row(110,'Orchid personal search check',ws=None,status='draft'),
]
rows += [row(1000+i,f'Paged {i}',platform='TikTok',status='draft',ws=None,repeat=0,when='2026-12-24') for i in range(214)]
seed={'sm-posts':rows,'sm-employees':[dict(id=42,name='Fixture Riley',role='editor'),dict(id=43,name='Fixture Sam',role='viewer')],'sm-assign':{str(x['id']):43 if x['id']==103 else 42 for x in rows if x['id']<111}}
def route(r):
 u=urlparse(r.request.url);f=root/(u.path.strip('/') or 'index.html')
 if u.netloc!='localhost:8794':return r.abort()
 return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (1440,390):
  c=b.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,service_workers='block')
  c.route('**/*',route);c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));')
  p=c.new_page();p.set_default_timeout(5000);p.clock.set_fixed_time(datetime(2026,12,15,12,tzinfo=timezone.utc));p.goto(base+'#calendar',wait_until='load')
  L=p.locator;n='#nav' if w==1440 else '#bottomnav'
  posts=L('#posts .item[data-post-id]')
  def ids():return posts.evaluate_all('(r)=>r.map(e=>+e.dataset.postId)')
  def status(k):L(f'#q-chips [data-args=\'["{k}"]\']').click()
  def open_filter():
   if not L('#q-toolbar').is_visible():L('#q-filter-toggle').click()
  target=L(f'#cal .day[data-date="{day}"]')
  L('#cal-workspace').select_option('11')
  target.locator('[data-act=openQueueDay]:visible').click()
  expect(L('#q-day-scope')).to_contain_text(day+' · Team: Alpha')
  open_filter()
  expect(L('#q-workspace')).to_have_value('11')
  print(w,'Calendar→Queue exact:',ids(),flush=True);assert set(ids())=={101,102,103,104,107,108}
  status('review');L('#q-platform').select_option('Instagram');L('#q-assignee').select_option('42')
  L('#q-recycle-btn').click();L('#q-search').fill('Orchid')
  expect(posts).to_have_count(1);assert ids()==[101]
  assert [chip.strip() for chip in L('#q-chips button').all_text_contents()]==['All2','Ready0','Review1','Draft1','Posted0']
  expect(L('#q-stop-repeating')).to_be_hidden()
  expect(L('#q-filter-toggle')).to_have_text('More filters (4)')
  expect(L('#q-clear-filters')).to_be_visible()
  print(w,'7 combined filters exact',ids(),'global/scope chip counts',L('#q-chips button').all_text_contents(),'summary',L('#q-count').inner_text(),flush=True)
  L('#q-date-clear').click();expect(posts).to_have_count(2);assert set(ids())=={101,105}
  expect(L('#q-workspace')).to_have_value('11');expect(L('#q-assignee')).to_have_value('42')
  expect(L('#q-filter')).to_have_value('review');expect(L('#q-search')).to_have_value('Orchid');expect(L('#q-recycle-btn')).to_have_attribute('aria-pressed','true')
  print(w,'PASS clear date only preserves all additional filters and includes correct next date',flush=True)
  L('#q-search').fill('no such marker')
  expect(L('#posts')).to_contain_text('No results match these filters')
  expect(L('#q-count')).to_have_text('0 matching posts')
  expect(L('#q-chips button[aria-pressed=true] .n')).to_have_text('0')
  print(w,'no-results status chip:',L('#q-chips button[aria-pressed=true]').inner_text(),flush=True)
  L('#q-filter-toggle').click()
  expect(L('#q-count')).to_be_visible()
  expect(L('#q-search')).to_be_visible()
  expect(L('#q-chips')).to_be_visible()
  expect(L('#q-toolbar')).to_be_hidden()
  expect(L('#q-filter-toggle')).to_have_text('More filters (4)')
  open_filter()
  expect(L('#q-workspace')).to_have_value('11')
  expect(L('#q-assignee')).to_have_value('42')
  L('#q-filter-toggle').click()
  L('#q-clear-filters').click();expect(posts).to_have_count(200)
  open_filter()
  L('#q-recycle-btn').click()
  expect(L('#q-stop-repeating')).to_be_visible()
  L('#q-stop-repeating').click()
  expect(p.get_by_role('dialog')).to_contain_text('Stop repeats on 2 local posts?')
  p.get_by_role('dialog').get_by_role('button',name='Cancel').click()
  L('#q-recycle-btn').click()
  expect(posts).to_have_count(200)
  for sel in ['#q-search','#q-filter','#q-workspace','#q-assignee','#q-platform']:expect(L(sel)).to_have_value('')
  expect(L('#q-recycle-btn')).to_have_attribute('aria-pressed','false')
  print(w,'first page count status',L('#q-count').inner_text(),'pager UI',L('#posts .empty').inner_text(),flush=True)
  expect(L('#q-count')).to_have_text('Showing 200 of 224 posts')
  expect(L('#posts .empty')).to_contain_text('Showing 200 of 224 matching posts.')
  L('#q-sort').select_option('new')
  assert ids()==list(range(1213,1013,-1)),(ids()[:4],ids()[-4:])
  L('#posts').get_by_role('button',name='Show 24 more').click();expect(posts).to_have_count(224)
  expect(L('#q-count')).to_have_text('224 posts')
  assert ids()[:214]==list(range(1213,999,-1))
  L('#q-workspace').select_option('personal');L('#q-search').fill('Orchid personal');status('review')
  expect(posts).to_have_count(1);assert ids()==[109]
  card=posts.first
  card.get_by_role('checkbox').check();expect(card.get_by_role('checkbox')).to_be_checked()
  card.get_by_role('button',name='Edit',exact=True).click()
  expect(L('#p-text')).to_have_value('Orchid personal editable')
  L('#cancel-edit').click();L(f'{n} [data-s=queue]').click()
  expect(posts).to_have_count(1);assert ids()==[109]
  expect(posts.first.get_by_role('checkbox')).to_be_checked()
  expect(L('#q-search')).to_have_value('Orchid personal');expect(L('#q-sort')).to_have_value('new')
  print(w,'PASS sort newest, pagination order, and exact selected row/filter return after canceled edit',flush=True)
  c.close()
