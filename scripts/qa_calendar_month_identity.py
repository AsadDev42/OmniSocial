"""Make colliding Calendar entries identifiable without using hidden record IDs to click them."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlsplit
from datetime import datetime, timezone
import os,json
root=Path(__file__).resolve().parents[1]
base='http://localhost:8992/'
def route(r):
 u=urlsplit(r.request.url)
 if u.netloc!='localhost:8992':return r.abort()
 f=root/(u.path.strip('/') or 'index.html')
 return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
rows=[dict(id=i,platform='Instagram',account=h,status='draft',text='Same headline across month routes',comment=c,date=d,time='10:10',timezone='UTC') for i,h,c,d in [
 (2801,'@calendar_left','First exact comment','2027-01-08'),
 (2802,'@calendar_right','Second exact comment','2027-01-08'),
 (2804,'@calendar_left','Same-account exact comment','2027-01-08'),
 (2803,'@calendar_adjacent','Adjacent date exact comment','2027-01-09'),
]]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for w in (390,1440):
  c=b.new_context(viewport={'width':w,'height':900},has_touch=w==390,is_mobile=w==390,service_workers='block')
  c.route('**/*',route);c.add_init_script('localStorage.setItem("sm-posts",'+json.dumps(json.dumps(rows))+')')
  p=c.new_page();p.clock.set_fixed_time(datetime(2027,1,5,12,tzinfo=timezone.utc));p.goto(base+'#calendar')
  L=p.locator
  for item in rows:
   cell=L(f'#cal .day[data-date="{item["date"]}"]')
   if w==390:
    cell.locator('.month-summary').click()
    outside={r['id'] for r in rows if r['date'] != item['date']}
    for i in outside: expect(L(f'#posts .item[data-post-id="{i}"]')).to_have_count(0)
    L(f'#posts .item[data-post-id="{item["id"]}"]').get_by_role('button',name='Edit',exact=True).click()
   else:
    if item['id']==2803:
     cell.get_by_role('button',name='Open Instagram post',exact=False).click()
    else:
     identifier=item['account'] if item['id']==2802 else '#'+str(item['id'])
     chip=cell.get_by_role('button',name=identifier,exact=False)
     expect(chip).to_have_count(1)
     expect(chip.locator('.cal-post-identity')).to_contain_text(identifier)
     assert identifier in chip.get_attribute('title')
     chip.click()
   for selector,val in (('#p-date',item['date']),('#p-time',item['time']),('#p-comment',item['comment']),('#p-text',item['text']),('#p-account',item['account'])):
    expect(L(selector)).to_have_value(val)
   L('#cancel-edit').click()
   p.goto(base+'#calendar')
  print(w,'distinguished same and adjacent day captions, different or repeated accounts, exact saved data',flush=True)
  c.close()
