"""Keep WhatsApp as messages/templates rather than a scheduleable feed."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import os
root=Path(__file__).resolve().parents[1]; app='http://localhost:8973'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for w in [390,1440]:
  c=b.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,service_workers='block');c.set_default_timeout(5000)
  calls=[]; writes=[]
  def route(r):
   u=urlparse(r.request.url)
   if r.request.method!='GET':writes.append(r.request.method);return r.abort()
   if u.netloc=='localhost:4000' and u.path=='/ready':
    calls.append((r.request.method,u.path))
    return r.fulfill(json={'service':'whatsapp-automation-tool-api','status':'ready','mode':'stub','checks':{'database':'memory','aiMode':'fixture','storeBackend':'fixture'}},headers={'Access-Control-Allow-Origin':'*'})
   if u.netloc!='localhost:8973': return r.abort()
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route);p=c.new_page();p.clock.set_fixed_time(datetime(2026,12,13,10,tzinfo=timezone.utc))
  p.goto(app+'/#composer');l=p.locator
  if l('#entry-manual').is_visible(): l('#entry-manual').click()
  l('#p-platform').select_option('WhatsApp Business')
  expect(l('#pv-body')).to_contain_text('not a feed preview')
  expect(l('#p-status option[value=ready]')).to_be_disabled()
  expect(l('#p-status option[value=posted]')).to_be_disabled()
  expect(l('#wa-compose-next').get_by_role('button',name='Open WhatsApp Automation')).to_be_visible()
  l('#p-text').fill('Synthetic WhatsApp template draft, not a social publication')
  l('#add-post-btn').click()
  expect(l('#toast')).to_contain_text('WhatsApp message draft saved. No message was sent.')
  row=p.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
  assert row[0]['platform']=='WhatsApp Business' and row[0]['status']=='draft',row
  p.goto(app+'/#queue')
  item=l('#posts .item').filter(has_text='Synthetic WhatsApp template draft')
  expect(item).to_contain_text('Message draft')
  expect(item).not_to_contain_text('Manual publishing')
  expect(item.get_by_role('button',name='Mark as posted',exact=True)).to_have_count(0)
  item.get_by_role('button',name='Open WhatsApp Automation').click()
  expect(l('#wa-status')).to_contain_text('Status not checked')
  assert not calls, calls
  l('#wa-companion > summary').click()
  assert not calls
  l('[data-act=checkWhatsApp]').click()
  expect(l('#wa-status')).to_contain_text('ready in test mode')
  assert not writes,writes
  assert calls and all(x==('GET','/ready') for x in calls)
  print(w,'WhatsApp persists a draft only and hands off to test-mode companion without sending',flush=True)
  c.close()
