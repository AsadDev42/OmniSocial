"""Do not queue nonexistent local times or WhatsApp messages as feed posts."""
import os,json
from pathlib import Path
from datetime import datetime,timezone
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
url='http://localhost:8912'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 for w in (390,1440):
  c=b.new_context(viewport={'width':w,'height':900},service_workers='block',is_mobile=w==390,has_touch=w==390)
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!='localhost:8912':return r.abort()
   f=root/(u.path.strip('/') or 'index.html')
   return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  accounts=[dict(name='Instagram — '+name,user='@'+name,url='',color='#123456') for name in ('bulk_left','bulk_right')]
  c.add_init_script('if(!localStorage.getItem("sm-accounts-list"))localStorage.setItem("sm-accounts-list",'+json.dumps(json.dumps(accounts))+')')
  c.route('**/*',route);p=c.new_page();p.clock.set_fixed_time(datetime(2026,12,13,10,tzinfo=timezone.utc));p.goto(url+'/#composer')
  if p.locator('#entry-manual').is_visible():p.locator('#entry-manual').click()
  p.locator('#composer-schedule > summary').click()
  p.locator('#p-tz').select_option('America/New_York')
  account='@bulk_right'
  p.locator('#p-account').select_option(account)
  invalid='2027-03-14 02:30 | Instagram | DST gap test'
  repeated='2027-11-07 01:30 | Instagram | DST overlap test'
  valid='2027-03-14 03:30 | Instagram | Valid control time'
  wa='2027-03-14 03:30 | WhatsApp Business | WhatsApp queue test'
  no_account='2027-03-14 04:30 | TikTok | No saved destination'
  wrong_account='2027-03-14 04:30 | Instagram | Account: @unknown | No guessed account'
  explicit='2027-03-14 05:30 | Instagram | Account: @bulk_left | Exact other saved destination'
  expect(p.locator('#bulk-text')).to_be_hidden()
  p.locator('#composer-bulk > summary').click()
  p.locator('#bulk-text').fill('\n'.join([invalid,repeated,valid,wa,no_account,wrong_account,explicit]))
  p.locator('[data-act=bulkAdd]').click()
  expect(p.locator('#bulk-skipped')).to_contain_text('does not exist')
  expect(p.locator('#bulk-skipped')).to_contain_text('occurs twice')
  expect(p.locator('#bulk-skipped')).to_contain_text('Open WhatsApp Automation')
  expect(p.locator('#bulk-skipped')).to_contain_text('choose a saved TikTok account')
  expect(p.locator('#bulk-skipped')).to_contain_text('choose a saved Instagram account')
  expect(p.locator('#bulk-text')).to_have_value('\n'.join([invalid,repeated,wa,no_account,wrong_account]))
  rows=p.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
  assert len(rows)==2 and rows[1]["account"]=="@bulk_left" and rows[1]["text"]=="Exact other saved destination"
  assert [rows[0][k] for k in ('platform','account','date','time','timezone','status','text')]==['Instagram',account,'2027-03-14','03:30','America/New_York','ready','Valid control time']
  p.locator('#bulk-text').fill(invalid.replace('02:30','04:30'))
  p.locator('[data-act=bulkAdd]').click()
  expect(p.locator('#bulk-text')).to_have_value('')
  p.goto(url+'/#queue');expect(p.locator('#posts .item')).to_have_count(3)
  print(w,'nonexistent and repeated local times and WhatsApp skipped; retry kept exact chosen account and saved valid Ready rows',flush=True)
  c.close()
