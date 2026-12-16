"""Verify the meaning of each Queue history entry, not only the active route."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import json,os
root=Path(__file__).resolve().parents[1];base='http://localhost:8891/'
def route(r):
 u=urlparse(r.request.url); p=root/(u.path.strip('/') or 'index.html')
 return r.fulfill(path=p) if u.netloc=='localhost:8891' and p.is_file() else r.abort()
def seed(i,day):
 return dict(id=i,platform='Instagram',account='@pixel_2tech',date='2026-12-'+day,time='19:30',status='draft',text=f'Pass 10 exact synthetic record {i:02d}')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  c=b.new_context(viewport=dict(width=w,height=900),is_mobile=w==390,has_touch=w==390,service_workers='block')
  c.route('**/*',route)
  c.add_init_script('if(!localStorage.getItem("sm-posts"))localStorage.setItem("sm-posts",JSON.stringify('+json.dumps([seed(i,'13') for i in range(1,6)]+[seed(i,'14') for i in range(6,11)])+'));')
  p=c.new_page();p.set_default_timeout(3000);p.clock.set_fixed_time(datetime(2026,12,13,12,tzinfo=timezone.utc))
  l=p.locator
  def queue_scope(date=None):
   expect(l("#s-queue")).to_have_class("section active")
   scope=l("#q-day-scope")
   items=l("#posts .item[data-post-id]")
   if date:
    expect(scope).to_contain_text(date)
    expected=list(range(1,6)) if date.endswith("13") else list(range(6,11))
   else:
    expect(scope).to_be_hidden()
    expected=list(range(1,11))
   expect(items).to_have_count(len(expected))
   assert items.evaluate_all("(xs)=>xs.map(x=>+x.dataset.postId).sort((a,b)=>a-b)")==expected
  def go_calendar():
   if w==390:
    l('#bottomnav [data-s=calendar]').tap()
   else:l('#nav [data-s=calendar]').click()
   expect(l('#s-calendar')).to_have_class('section active')
  def day(d):
   l('#cal .day[data-date="2026-12-'+d+'"] '+('.month-summary' if w==390 else '.day-more')).click()
   expect(l('#q-day-scope')).to_contain_text('2026-12-'+d)
  p.goto(base+'#queue');queue_scope()
  go_calendar();day('13');queue_scope('2026-12-13')
  p.go_back();expect(l("#s-calendar")).to_have_class("section active")
  p.go_back();queue_scope()
  p.go_forward();expect(l("#s-calendar")).to_have_class("section active")
  p.go_forward();queue_scope('2026-12-13')
  go_calendar();day('14');queue_scope('2026-12-14')
  p.go_back();p.go_back();queue_scope('2026-12-13')
  p.go_forward();p.go_forward();queue_scope('2026-12-14')
  p.reload();queue_scope('2026-12-14')
  if w==390:
   l('#more-open').tap();l('[data-more-section=inbox]').tap()
  else:l('#nav [data-s=inbox]').click()
  expect(l('#manual-inbox-title')).to_be_focused()
  l('#s-inbox [href="#whatsapp"]').click()
  expect(l('#s-whatsapp')).to_be_visible()
  p.go_back();expect(l('#manual-inbox-title')).to_be_focused()
  p.go_back();queue_scope('2026-12-14');expect(l('#more-sheet')).to_be_hidden()
  if w==390:
   l('#more-open').tap();expect(l('#more-sheet')).to_be_visible()
   p.go_back();expect(l('#more-sheet')).to_be_hidden()
   queue_scope('2026-12-14')
  l("#q-date-clear").click();queue_scope()
  p.reload();queue_scope()
  p.goto(base+'#calendar');p.reload();expect(l("#s-calendar")).to_have_class("section active")
  p.goto(base+'#settings');p.reload();expect(l("#settings-title")).to_be_focused()
  print(w, "retained exact Queue records across history, reload, menu and clear date; direct Calendar and Settings passed",flush=True)
  c.close()
