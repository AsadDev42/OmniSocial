from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import os,csv,json
root=Path(__file__).resolve().parents[1]; URL='http://localhost:8826/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  c=b.new_context(viewport={'width':w,'height':930},is_mobile=w==390,has_touch=w==390,timezone_id='America/Los_Angeles',service_workers='block',accept_downloads=True);c.set_default_timeout(5000)
  ext=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!='localhost:8826':ext.append(u.geturl());return r.abort()
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route);p=c.new_page();l=p.locator
  clock=lambda d:p.clock.set_fixed_time(datetime.fromisoformat(d).replace(tzinfo=timezone.utc))
  clock('2026-12-31T20:00:00');p.goto(URL+'#outreach')
  expect(l('#o-date')).to_have_value('2027-01-01')
  brand='@fixture_moon_qa'
  def add(name,acct=None):
   l('#o-brand').fill(name)
   if acct:l('#o-from').select_option(acct)
   l('#s-outreach [data-act=addOutreach]').click()
  add(brand,'@pixel_2tech')
  item=l('#outreach-list .item').filter(has_text=brand);expect(item).to_contain_text('DM: 2027-01-01')
  expect(item.locator('.due')).to_have_count(0)
  expect(item).to_contain_text('First follow-up · Upcoming · 2027-01-04')
  assert 'opt' not in item.get_by_role('combobox').inner_text().lower()
  add('@FIXTURE_MOON_QA','@asadf_creations')
  expect(l('#toast')).to_contain_text('already on the list');expect(item).to_have_count(1)
  clock('2027-01-03T18:59:00');p.reload();expect(item.locator('.due')).to_have_count(0)
  clock('2027-01-03T19:00:00');p.reload();expect(item.locator('.due')).to_have_text('First follow-up · Due today · 2027-01-04')
  l('#o-filter').select_option('due');expect(item).to_be_visible()
  clock('2027-01-05T20:00:00');p.reload();expect(item.locator('.due')).to_have_text('First follow-up · Overdue · 2027-01-04')
  status=item.get_by_role('combobox');status.select_option('followup')
  expect(item).to_contain_text('Follow-up 1: 2027-01-06')
  clock('2027-01-07T20:00:00');p.reload();expect(item.locator('.due')).to_have_count(0)
  expect(item).to_contain_text('Second follow-up · Upcoming · 2027-01-10')
  clock('2027-01-09T20:00:00');p.reload();expect(item.locator('.due')).to_have_text('Second follow-up · Due today · 2027-01-10')
  status.select_option('followup2');expect(item).to_contain_text('Follow-up 2: 2027-01-10');expect(item.locator('.due')).to_have_count(0)
  status.select_option('replied');expect(item.locator('.due')).to_have_count(0)
  item.get_by_role('button',name='Add a note').focus();p.keyboard.press('Enter')
  for s in ('Synthetic site issue','Fixture note','Requested no further contact','Stop all follow-ups'):
   l('#ask-input').fill(s);l('#ask-ok').click()
  status.select_option('closed');expect(item).to_contain_text('Closed');expect(item.locator('.due')).to_have_count(0)
  status.select_option('followup');expect(l('#ask-msg')).to_contain_text('Reopen this record')
  expect(l('#ask-cancel')).to_be_focused();p.keyboard.press('Enter')
  expect(status).to_have_value('closed')
  item.get_by_role('button',name='Do not contact',exact=True).focus();p.keyboard.press('Enter')
  expect(l('#ask-msg')).to_contain_text('across all sending accounts')
  expect(l('#ask-cancel')).to_be_focused();p.locator('#ask-ok').click()
  expect(item).to_contain_text('Do not contact');expect(status).to_be_disabled()
  p.reload();expect(item).to_contain_text('Do not contact')
  item.get_by_role('button',name='Delete').focus();p.keyboard.press('Enter');expect(item).to_have_count(0)
  l('#toast').get_by_role('button',name='Undo').click();expect(item).to_contain_text('Requested no further contact')
  item.get_by_role('button',name='Delete').focus();p.keyboard.press('Enter')
  add('@FIXTURE_MOON_QA','@asadf_creations')
  expect(l('#toast')).to_contain_text('on the do-not-contact list');expect(item).to_have_count(0)
  p.goto(URL+'#library')
  with p.expect_download() as d:l('[data-act=exportCSV]').filter(has_text='Export brands CSV').click()
  csv_path=d.value.path();rows=list(csv.DictReader(csv_path.read_text(encoding='utf-8-sig').splitlines()))
  assert len(rows)==1 and rows[0]['brand'].lstrip("'")==brand and rows[0]['do_not_contact']=='yes' and rows[0]['block_only']=='yes'
  saved=csv_path.read_bytes()
  z=b.new_context(viewport={'width':w,'height':930},service_workers='block');z.route('**/*',route)
  q=z.new_page();q.goto(URL+'#library')
  q.locator('input[data-args*="outreach"]').set_input_files({'name':'opt-outs.csv','mimeType':'text/csv','buffer':saved})
  expect(q.locator('#toast')).to_contain_text('0 added')
  q.goto(URL+'#outreach');expect(q.locator('#outreach-opt-outs summary')).to_have_text('Do not contact (1)')
  expect(q.locator('#outreach-list .item')).to_have_count(0)
  z.close()
  p.goto(URL+'#outreach')
  l('#outreach-opt-outs summary').click()
  l('#outreach-opt-outs').get_by_role('button',name='Remove stop for '+brand).click()
  expect(l('#ask-cancel')).to_be_focused();p.keyboard.press('Enter')
  expect(l('#outreach-opt-outs summary')).to_have_text('Do not contact (1)')
  l('#outreach-opt-outs').get_by_role('button',name='Remove stop for '+brand).click();l('#ask-ok').click()
  expect(l('#outreach-opt-outs summary')).to_have_text('Do not contact (0)')
  assert not ext
  print(w,'PASS exact Karachi follow-up dates, confirmed reopen, durable opt-out across accounts/delete, CSV round trip, explicit restoration; no external traffic',flush=True)
  c.close()
