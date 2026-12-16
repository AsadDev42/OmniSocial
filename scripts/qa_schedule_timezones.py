from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlparse
from pathlib import Path
from datetime import datetime,timezone
import json, os
root=Path(__file__).resolve().parents[1];base='http://localhost:8794/'
def route(r):
 u=urlparse(r.request.url);f=root/(u.path.strip('/') or 'index.html')
 if u.netloc!='localhost:8794':return r.abort()
 return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
cases=[
('NY nonexistent gap','2026-03-08','02:30','America/New_York','2026-03-08T07:00:00.000Z'),
('NY repeated overlap','2026-11-01','01:30','America/New_York','2026-11-01T05:30:00.000Z'),
('London nonexistent gap','2026-03-29','01:30','Europe/London','2026-03-29T01:00:00.000Z'),
('London repeated overlap','2026-10-25','01:30','Europe/London','2026-10-25T01:30:00.000Z'),
('Date only shows and saves the default','2026-03-09','','America/New_York','2026-03-09T13:00:00.000Z'),
('Cross-day New York later UTC','2026-06-01','23:30','America/New_York','2026-06-02T03:30:00.000Z'),
('Cross-day Karachi earlier UTC','2026-06-02','05:00','Asia/Karachi','2026-06-02T00:00:00.000Z'),
]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (1440,390):
  c=b.new_context(viewport={'width':w,'height':940},timezone_id='America/Los_Angeles',is_mobile=w==390,has_touch=w==390,service_workers='block')
  c.route('**/*',route)
  p=c.new_page();p.set_default_timeout(4500);p.clock.set_fixed_time(datetime(2026,2,1,12,tzinfo=timezone.utc));p.goto(base+'#composer',wait_until='load');L=p.locator
  # New visitors deliberately start at setup without a hardcoded starter account.
  if L('#entry-manual').is_visible():L('#entry-manual').click()
  p.evaluate("localStorage.setItem('sm-accounts-list',JSON.stringify([{name:'Instagram',user:'@zone_fixture'}]))")
  p.reload()
  L('#p-account').select_option('@zone_fixture')
  for name,day,time,tz,iso in cases:
   L('#p-text').fill(name)
   L('#p-date').fill(day);L('#p-time').fill(time);L('#p-tz').select_option(tz);L('#p-status').select_option('ready')
   expect(L('#p-tz')).to_have_value(tz)
   preview=L('#pv-when').inner_text();hint=L('#tz-hint').inner_text()
   p.reload(wait_until='load');expect(L('#p-date')).to_have_value(day);expect(L('#p-time')).to_have_value(time);expect(L('#p-tz')).to_have_value(tz)
   expect(L('#pv-when')).to_contain_text(tz)
   L('#add-post-btn').click()
   if 'gap' in name or 'overlap' in name:
    expect(L('#p-error')).to_contain_text('does not exist' if 'gap' in name else 'occurs twice')
    expect(L('#p-text')).to_have_value(name)
    assert not p.evaluate("name=>JSON.parse(localStorage.getItem('sm-posts')||'[]').some(x=>x.text===name)",name)
    print(w,'PASS ambiguous or skipped time rejected with draft intact:',name,flush=True)
    continue
   expect(L('#p-text')).to_have_value('')
   expect(L('#ask-dialog')).not_to_be_visible()
   record=p.evaluate("name=>JSON.parse(localStorage.getItem('sm-posts')).find(x=>x.text===name)",name)
   ids=p.evaluate("JSON.parse(localStorage.getItem('sm-posts')).map(x=>x.id)")
   assert len(ids)==len(set(ids)),f"Duplicate ID after frozen-time reload: {ids}"
   assert [record.get('date'),record.get('time',''),record.get('timezone'),record.get('status')]==[day,time or '09:00',tz,'ready']
   due=p.evaluate("record=>new Date(postDueMs(record)).toISOString()",record)
   assert due==iso,(name,due)
   print(w,name,'input/preview',repr(preview),'stored',day,repr(record.get('time')),tz,'UTC instant',due,'hint',hint,flush=True)
  p.goto(base+'#queue');q=L('#posts .item')
  expect(q).to_have_count(3)
  order=q.locator('.text').all_text_contents()
  print(w,'native Date sort group ordering',order,flush=True)
  assert order.index('Cross-day New York later UTC')<order.index('Cross-day Karachi earlier UTC')
  p.clock.set_fixed_time(datetime(2026,6,2,1,tzinfo=timezone.utc));p.reload(wait_until='load')
  NYC=q.filter(has_text='Cross-day New York later UTC');KHI=q.filter(has_text='Cross-day Karachi earlier UTC')
  expect(KHI.locator('.badge.due')).to_have_text('Overdue');expect(NYC.locator('.badge.due')).to_have_count(0)
  print(w,'PASS cross-zone actual overdue when clock moves between absolute UTC instants; queue zones',NYC.locator('.meta').inner_text(),KHI.locator('.meta').inner_text(),flush=True)
  p.goto(base+'#calendar');expect(L('#cal-title')).to_contain_text('Today uses Karachi time');expect(L('#cal .today')).to_have_attribute('data-date','2026-06-02')
  d=L('#cal .day[data-date="2026-06-01"]')
  if w==1440:
   chip=d.locator('[data-act="openCalPost"]');expect(chip).to_contain_text('23:30');expect(chip).to_have_attribute('title','23:30 · America/New_York (UTC−04:00)')
   print(w,'Calendar visible tooltip',chip.get_attribute('title'),'accessible label',chip.get_attribute('aria-label'),flush=True)
   chip.click()
  else:
   d.locator('[data-act="openQueueDay"]:visible').click()
   expect(L('#q-day-scope')).to_contain_text('2026-06-01')
   NYC.get_by_role('button',name='Edit',exact=True).click()
  expect(L('#p-tz')).to_have_value('America/New_York')
  expect(L('#p-date')).to_have_value('2026-06-01');expect(L('#p-time')).to_have_value('23:30')
  print(w,'PASS month uses post-local date; Today uses Karachi date; Calendar/Queue reopen exact NY schedule despite LA browser',flush=True)
  c.close()
  c=b.new_context(viewport={'width':w,'height':940},timezone_id='America/Los_Angeles',is_mobile=w==390,has_touch=w==390,service_workers='block')
  c.route('**/*',route)
  seed={'sm-accounts-list':[dict(name='Instagram',user='@zone_fixture')],'sm-posts':[dict(id=101,platform='Instagram',account='@zone_fixture',status='ready',text='Already occupied absolute slot',date='2026-06-01',time='00:00',timezone='America/New_York')]}
  c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) localStorage.setItem(k,JSON.stringify(v));')
  p=c.new_page();p.clock.set_fixed_time(datetime(2026,6,1,3,10,tzinfo=timezone.utc));p.goto(base+'#composer',wait_until='load')
  L=p.locator
  L('#p-account').select_option('@zone_fixture');L('#p-tz').select_option('Asia/Karachi')
  L('#queue-slot-btn').click()
  expect(L('#p-date')).to_have_value('2026-06-01');expect(L('#p-time')).to_have_value('13:00')
  expect(L('#tz-hint')).to_contain_text('UTC+05:00')
  print(w,'PASS next slot skips occupied absolute instant in another zone',flush=True)
  c.close()
