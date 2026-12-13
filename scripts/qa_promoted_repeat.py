"""Do not recreate a Repeat copy after it leaves Draft."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import json, os
root=Path(__file__).resolve().parents[1]; URL='http://localhost:8822/'
def row(i,days,tz='America/New_York',dt='2026-12-27',**kw):
 return dict(dict(id=i,recycle=days,text=f'Synthetic repeat {i}',variants={'LinkedIn Page':f'Exact variant {i}'},comment='Exact first comment',date=dt,time='02:30',timezone=tz,status='ready',account='qa-company',platform='LinkedIn Page',order=i),**kw)
seed=[row(1,7),row(2,14),row(3,30),row(4,7,workspace_id=22,workspace_name='Synthetic team',server_id=204),row(5,7,server_id=205),row(6,0),row(7,7,dt='2027-03-06')]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  c=b.new_context(viewport={'width':w,'height':920},service_workers='block',is_mobile=w==390,has_touch=w==390);c.set_default_timeout(5000)
  prefs={'sm-posts':[p for p in seed if not p.get('server_id')],'sm-accounts-list':[dict(name='LinkedIn Page — QA',user='qa-company',url='https://www.linkedin.com/company/qa-company',color='#222222')]}
  c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(prefs)+')) if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v))')
  external=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!='localhost:8822':external.append(u.geturl());return r.abort()
   f=root/(u.path.strip('/') or 'index.html')
   return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route);p=c.new_page();p.clock.set_fixed_time(datetime(2026,12,31,12,tzinfo=timezone.utc));p.goto(URL+'#queue',wait_until='load');l=p.locator
  item=lambda i:l(f'#posts .item[data-post-id="{i}"]')
  records=lambda:p.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
  byid=lambda i:next(a for a in records() if a['id']==i)
  children=lambda i:[a for a in records() if a['id']!=i and a['text']==f'Synthetic repeat {i}']
  def mark(i):
   item(i).get_by_role('button',name='Mark as posted').click();expect(l('#ask-msg')).to_contain_text('already been published');l('#ask-ok').click()
  def repeat(i):
   item(i).get_by_role('button',name='More').click();item(i).get_by_role('menuitem',name='Create repeat draft',exact=False).click()
  expect(item(1)).to_contain_text('7 days after you record publication')
  mark(1);expect(l('#toast')).to_contain_text('Repeat saved as a draft for 2027-01-07')
  l('#toast').get_by_role('button',name='Undo').click();assert not children(1) and byid(1)['status']=='ready'
  for i,d in ((1,'2027-01-07'),(2,'2027-01-14'),(3,'2027-01-30')):
   mark(i); child=children(i)[0]
   assert child['date']==d and child['status']=='draft' and all(child[k]==byid(i)[k] for k in ('account','variants','comment','time','timezone','recycle'))
   repeat(i); assert len(children(i))==1
   expect(l('#toast')).to_contain_text('No duplicate')
  repeat(6)
  prior=children(6)[0]
  assert prior['date']=='2027-01-14' and prior['recycle']==0
  item(prior['id']).get_by_role('checkbox',name='Select post').check()
  l('#bulkbar').get_by_role('button',name='Mark ready').click()
  expect(l('#toast')).to_contain_text('1 post marked ready')
  assert byid(prior['id'])['status']=='ready'
  repeat(6)
  expect(l('#toast')).to_contain_text('A matching post already exists')
  assert len(children(6))==1 and children(6)[0]['id']==prior['id']
  p.reload()
  assert len(children(6))==1 and children(6)[0]['status']=='ready'
  p.clock.set_fixed_time(datetime(2027,3,7,12,tzinfo=timezone.utc))
  mark(7); dst=children(7)[0];assert dst['date']=='2027-03-14' and dst['time']=='02:30' and dst['status']=='draft'
  dr=item(dst['id']); dr.get_by_role('checkbox',name='Select post').check()
  l('#bulkbar').get_by_role('button',name='Mark ready').click();expect(l('#toast')).to_contain_text('ambiguous or invalid schedule');expect(dr).to_contain_text('does not exist');assert byid(dst['id'])['status']=='draft'
  l('#bulkbar').get_by_role('button',name='Clear selection').click()
  assert not external
  print(w,'7/14/30 local date rollover, exact fields, duplicate and undo; DST draft safely held before Ready',flush=True)
  c.close()
