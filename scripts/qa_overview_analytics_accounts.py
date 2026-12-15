from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import json,csv,io,os,re
root=Path(__file__).resolve().parents[1];URL='http://localhost:8830/'
def row(d,p,a,fw,reach=None,e=None,n=None):return dict(date=d,platform=p,account=a,followers=fw,reach=reach,engagement=e,posts_count=n,source='manual')
seed=[row('2026-06-02','Instagram','@alpha',13,0),row('2026-06-01','Instagram','@alpha',12,None),row('2026-06-02','Instagram','@beta',27,42,0,0),row('2026-06-02','LinkedIn Page','Équipe, Nord',36,3),row('2026-05-27','Threads','=fixture label',8,3),row('2026-05-26','Instagram','@stale',100,7),row('2026-06-03','Instagram','@alpha',888,2),row('2026-06-03','Instagram','@future',999,2)]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  c=b.new_context(viewport={'width':w,'height':930},is_mobile=w==390,has_touch=w==390,service_workers='block',accept_downloads=True);c.set_default_timeout(5000)
  c.add_init_script('if(!localStorage.getItem("sm-stats"))localStorage.setItem("sm-stats",'+repr(json.dumps(seed))+');')
  external=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!='localhost:8830':external.append(r.request.url);return r.abort()
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route);p=c.new_page();p.clock.set_fixed_time(datetime(2026,6,2,12,tzinfo=timezone.utc));p.goto(URL+'#dashboard');l=p.locator

  chart=l('#dash-chart')
  expect(chart.locator('.col').filter(has_text='@alpha')).to_contain_text('13 followers')
  expect(chart.locator('.col').filter(has_text='@alpha').locator('.v')).to_have_text('+1')
  expect(chart.locator('[role=img]')).to_have_attribute('aria-label', re.compile(r'Instagram — @alpha, 13 followers'))
  chart.get_by_text('View chart data').click()
  expect(chart.get_by_role('row').filter(has_text='@alpha')).to_contain_text('13')
  expect(chart.get_by_role('row').filter(has_text='@beta')).to_contain_text('27')
  expect(chart.get_by_role('row').filter(has_text='@alpha')).to_contain_text('Manual record')
  p.reload()
  expect(chart.locator('.col').filter(has_text='@alpha').locator('.v')).to_have_text('+1')
  p.goto(URL+'#analytics')
  expect(l('#an-cards button').filter(has_text='@alpha').locator('.big')).to_have_text('13')
  exp=l('[data-act=exportAnalyticsCSV]')
  with p.expect_download() as d:
   exp.press('Enter')
  rows=list(csv.DictReader(io.StringIO(Path(d.value.path()).read_text(encoding='utf-8-sig'))))
  assert not any(r['date']>'2026-06-02' for r in rows)
  assert sorted(r['followers'] for r in rows if 'alpha' in r['account'])==['12','13']
  assert sum(r['date']>'2026-06-02' for r in p.evaluate("JSON.parse(localStorage.getItem('sm-stats'))"))==2
  assert not external
  print(w, 'PASS: Overview chart and its data table identify each account consistently with Analytics/CSV', flush=True)
  c.close()
 b.close()
