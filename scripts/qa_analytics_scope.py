"""Distinguish named-account KPIs, platform aggregates and future-dated observations."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import json,os,csv,io
root=Path(__file__).resolve().parents[1]; host='http://localhost:8931'
def row(d,a,f,r,source):
 return dict(date=d,platform='Instagram',account=a,followers=f,reach=r,engagement=0 if r is not None else None,posts_count=None,source=source)
seed=[row('2026-12-01','ALPHA',18,None,'manual'),row('2026-12-10','@alpha',19,None,'manual'),row('2026-12-13','@beta',30,0,'manual'),row('2026-12-13','',100,50,'manual'),row('2026-12-14','@alpha',99999,9999,'manual')]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for w in (390,1440):
  c=b.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,service_workers='block',accept_downloads=True)
  ext=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!='localhost:8931' or u.path.startswith('/api/'):ext.append(r.request.url);return r.abort()
   f=root/(u.path.strip('/') or 'index.html')
   return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route);c.add_init_script('localStorage.setItem("sm-stats",'+json.dumps(json.dumps(seed))+')')
  p=c.new_page();p.clock.set_fixed_time(datetime(2026,12,14,12,tzinfo=timezone.utc));p.goto(host+'/#analytics');l=p.locator
  expect(l('#an-cards .an-card').filter(has_text='@alpha')).to_contain_text('99,999')
  p.clock.set_fixed_time(datetime(2026,12,13,12,tzinfo=timezone.utc))
  card=lambda name:l('#an-cards .an-card').filter(has_text=name)
  l('[data-range="7"]').click()
  expect(card('@alpha')).to_contain_text('Reach —')
  expect(card('@beta')).to_contain_text('Reach 0')
  expect(card('@alpha')).to_contain_text('Latest record 2026-12-10 · Manual record')
  expect(card('@alpha')).to_have_count(1)
  expect(l('#an-cards .an-card')).to_have_count(3)
  expect(card('@alpha')).to_contain_text('+1 (5.6%) since the last matching record')
  expect(l('#an-totals')).to_contain_text('Totals use each account’s latest matching record.')
  expect(l('#an-totals')).to_contain_text('49')
  expect(l('#an-totals')).not_to_contain_text('100')
  expect(l('#an-totals')).to_contain_text('Platform totals are excluded to avoid double-counting')
  card('@alpha').click();expect(l('#an-detail')).to_contain_text('Instagram — @alpha');expect(l('#an-detail')).not_to_contain_text('@beta')
  expect(l('#an-detail')).to_contain_text('+1 (5.6%) since the last matching record')
  expect(l('#stats .item')).to_have_count(1)
  expect(l('#an-totals .n').first).to_have_text('19')
  expect(l('[data-act=exportAnalyticsCSV]')).to_have_text('Export CSV (1)')
  aggregate=l('#an-cards .an-card').filter(has_text='Instagram').filter(has_not_text='@')
  expect(aggregate).to_have_count(1)
  expect(aggregate).to_contain_text('100')
  expect(aggregate).to_contain_text('Platform total (all accounts)')
  aggregate.click()
  expect(l('#an-detail')).to_contain_text('Platform total (all accounts)')
  expect(l('#an-totals .n').first).to_have_text('100')
  aggregate.click()
  expect(l('#an-totals .n').first).to_have_text('49')
  l('[data-range="0"]').click()
  expect(card('@alpha')).not_to_contain_text('99,999')
  expect(l('#an-totals')).to_contain_text('Future-dated records are excluded')
  l('#analytics-future summary').filter(has_text='Review future-dated records').click()
  l('#analytics-future').get_by_role('button',name='Edit date').click()
  expect(l('#a-date')).to_have_value('2026-12-14')
  l('#a-cancel-edit').click()
  l('#a-search').fill('alpha')
  expect(l('#stats .item')).to_have_count(2)
  with p.expect_download() as event:l('[data-act=exportAnalyticsCSV]').click()
  records=list(csv.DictReader(io.StringIO(Path(event.value.path()).read_text(encoding='utf-8-sig'))))
  assert [x['date'] for x in records]==['2026-12-10','2026-12-01'] and [x['followers'] for x in records]==['19','18'],records
  assert [x['account'] for x in records]==["'@alpha",'ALPHA'],records
  assert all(x['source']=='manual' and x['reach']=='' for x in records) and not ext
  print(w,'aggregate labeled, summary scope disclosed, future edit accessible without corrupting KPI or CSV, existing missing and zero remain distinct.',flush=True)
  c.close()
