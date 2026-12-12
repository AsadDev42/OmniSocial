from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import json,csv,io,os
root=Path(__file__).resolve().parents[1];URL='http://localhost:8830/'
def row(d,p,a,fw,reach=None,e=None,n=None):return dict(date=d,platform=p,account=a,followers=fw,reach=reach,engagement=e,posts_count=n,source='manual')
seed=[row('2026-06-02','Instagram','@alpha',13,0),row('2026-06-01','Instagram','@alpha',12,None),row('2026-06-02','Instagram','@beta',27,42,0,0),row('2026-06-02','LinkedIn Page','Équipe, Nord',36,3),row('2026-05-27','Threads','=fixture label',8,3),row('2026-05-26','Instagram','@stale',100,7),row('2026-06-03','Instagram','@future',88,2)]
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
  c.route('**/*',route);p=c.new_page();p.clock.set_fixed_time(datetime(2026,6,2,12,tzinfo=timezone.utc));p.goto(URL+'#analytics');l=p.locator
  def press(el):el.focus();el.press('Enter')
  exp=l('[data-act=exportAnalyticsCSV]')
  def download():
   with p.expect_download() as d:press(exp)
   raw=Path(d.value.path()).read_bytes();assert raw.startswith(b'\xef\xbb\xbf')
   return d.value.suggested_filename,list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig')))),raw
  press(l('[data-range="7"]'))
  expect(l('#an-cards button').filter(has_text='@stale')).to_contain_text('Record before the selected date range')
  expect(l('#an-totals')).to_contain_text('excluded from totals')
  expect(l('#an-totals')).to_contain_text('84')
  expect(exp).to_have_text('Export CSV (5)')
  name,allrows,raw=download()
  assert name=='omnisocial-analytics-7-days-2026-06-02.csv'
  assert [r['date'] for r in allrows]==sorted((r['date'] for r in allrows),reverse=True)
  assert not any('stale' in r['account'] or 'future' in r['account'] for r in allrows)
  assert any(r['account']=="'@alpha" and r['reach']=='0' for r in allrows)
  assert any(r['account']=="'@alpha" and r['reach']=='' for r in allrows)
  assert any(r["account"]=="'=fixture label" for r in allrows),allrows
  assert any(r['account']=='Équipe, Nord' for r in allrows)
  l('#a-filter').select_option('Instagram');l('#a-search').fill('alpha')
  expect(l('#stats .item')).to_have_count(2)
  expect(exp).to_have_text('Export CSV (2)')
  name,rows,raw=download()
  assert name=='omnisocial-analytics-7-days-instagram-2026-06-02.csv'
  assert [r['followers'] for r in rows]==['13','12']
  assert all(r['account']=="'@alpha" for r in rows)
  expect(l('#toast')).to_contain_text('2 matching records downloaded')
  l('#a-search').fill('definite absent string')
  expect(l('#stats .item')).to_have_count(0)
  expect(exp).to_be_disabled()
  l('#a-search').fill('')
  l('#a-sort').select_option('reach')
  expect(l('#stats .item').first).to_contain_text('@beta')
  assert [r['reach'] for r in download()[1]]==['42','0','']
  press(l('[data-range="30"]'))
  name,rows,_=download();assert len(rows)==4 and '30-days' in name
  assert any('stale' in r['account'] for r in rows)
  assert not external
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  print(w,'PASS CSV matches date range, platform, search, order and count; no export on zero matches; preserved UTF-8, quoting, formula-like text, zero versus blank, and layout',flush=True)
  c.close()
 b.close()
