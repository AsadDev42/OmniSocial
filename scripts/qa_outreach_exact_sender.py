"""Outreach must record a manually sent message from an explicit, saved account."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import os,json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'], args=['--no-sandbox'])
 for w in [390,1440]:
  for accounts in ([],[{'name':'Instagram — Exact','user':'@fixture_exact'},{'name':'Instagram — Other','user':'@fixture_other'}]):
   c=b.new_context(viewport={'width':w,'height':910},is_mobile=w==390,has_touch=w==390,service_workers='block')
   c.add_init_script('localStorage.setItem("sm-accounts-list",'+json.dumps(json.dumps(accounts))+');')
   traffic=[]
   def route(r):
    u=urlparse(r.request.url)
    if u.netloc!='localhost:8932' or u.path.startswith('/api/'):
     traffic.append(r.request.url);return r.abort()
    f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
   c.route('**/*',route)
   p=c.new_page();p.clock.set_fixed_time(datetime(2026,12,13,10,tzinfo=timezone.utc))
   p.goto('http://localhost:8932/#outreach')
   p.locator('#entry-manual').click()
   senders=p.locator('#o-from');expect(senders).to_have_value('')
   expect(senders.locator('option[value="@pixel_2tech"]')).to_have_count(0)
   p.locator('#o-brand').fill('@fixture_no_guess')
   action=p.locator('[data-act="addOutreach"]')
   if action.is_enabled():action.click()
   assert not p.evaluate("JSON.parse(localStorage.getItem('sm-outreach')||'[]')")
   if not accounts:
    expect(p.get_by_role("button",name="Add a sending account")).to_be_visible()
   if accounts:
    expect(action).to_have_text("Record sent message")
    senders.select_option('@fixture_other')
    expect(action).to_be_enabled();action.click()
    expect(p.locator('#outreach-list')).to_contain_text('@fixture_no_guess')
    expect(p.locator('#toast')).to_contain_text('OmniSocial did not send it')
    rows=p.evaluate("JSON.parse(localStorage.getItem('sm-outreach')||'[]')")
    assert len(rows)==1 and rows[0]['from']=='@fixture_other' and rows[0]['status']=='sent'
    expect(p.locator('#outreach-list')).to_contain_text('2026-12-16')
    p.reload();expect(p.locator('#outreach-list')).to_contain_text('@fixture_other')
   assert not traffic,traffic
   print(w,'no guessed sender or writes without explicit action;' ,'exact account and follow-up persisted' if accounts else 'empty accounts stayed empty',flush=True)
   c.close()
