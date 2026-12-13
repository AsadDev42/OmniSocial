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
  prefs={'sm-backend':dict(url=URL.rstrip('/'),token='fixture',email='owner@example.invalid'),'sm-posts':seed,'sm-accounts-list':[dict(name='LinkedIn Page — QA',user='qa-company',url='https://www.linkedin.com/company/qa-company',color='#222222')]}
  c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(prefs)+')) if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v))')
  external=[]; server_writes=[]; server_posts={204:dict(seed[3],id=204,user_id=7,author_id=7),205:dict(seed[4],id=205,user_id=7,author_id=7)}
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!='localhost:8822':external.append(u.geturl());return r.abort()
   if u.path.startswith('/api/'):
    ws={'id':22,'name':'Synthetic team','role':'owner'}
    team=server_posts[204]
    if r.request.method=='POST':
     action=r.request.post_data_json
     i=int(u.path.split('/')[-2]);src=server_posts[i]
     assert u.path.endswith('/repeat') and i in (204,205)
     server_writes.append((i,action))
     if action['action']=='draft':
      assert action['date']=='2027-01-07'
      child=dict(src,id=i+100,status='draft',date=action['date'],history='[]')
      return r.fulfill(status=201,json={'post':child,'created':True})
     src['recycle']=0
     return r.fulfill(json={'post':src,'changed':True})
    d={'workspaces':[ws]} if u.path=='/api/workspaces' else {'workspace':ws,'role':'owner','members':[]} if u.path.endswith('/members') else {'posts':[team],'total':1,'viewer_user_id':7} if u.path=='/api/posts' else {'connections':[],'queue':[]}
    assert r.request.method=='GET'
    return r.fulfill(json=d)
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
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
  for i,server_id,ws in ((4,204,22),(5,205,None)):
   repeat(i);expect(l('#ask-cancel')).to_be_focused();l('#ask-ok').click()
   expect(l('#toast')).to_contain_text('in this workspace.' if ws else 'in your server queue.')
   copied=children(i)[0]
   assert copied.get('workspace_id')==ws and copied['server_id']==server_id+100 and copied['status']=='draft'

  repeat(6); assert children(6)[0]['date']=='2027-01-14' and children(6)[0]['recycle']==0
  p.clock.set_fixed_time(datetime(2027,3,7,12,tzinfo=timezone.utc))
  mark(7); dst=children(7)[0];assert dst['date']=='2027-03-14' and dst['time']=='02:30' and dst['status']=='draft'
  dr=item(dst['id']); dr.get_by_role('checkbox',name='Select post').check()
  l('#bulkbar').get_by_role('button',name='Mark ready').click();expect(l('#toast')).to_contain_text('ambiguous or invalid schedule');expect(dr).to_contain_text('does not exist');assert byid(dst['id'])['status']=='draft'
  l('#bulkbar').get_by_role('button',name='Clear selection').click()
  if w<500 and not l('#q-recycle-btn').is_visible():l('#q-filter-toggle').click()
  l('#q-recycle-btn').click();l('#q-stop-repeating').click();l('#ask-cancel').click();assert byid(4)['recycle']==7
  l('#q-stop-repeating').click()
  expect(l('#ask-msg')).to_contain_text('Existing drafts and server posts will be kept')
  expect(l('#ask-cancel')).to_be_focused();l('#ask-ok').click()
  assert all(a['recycle']==0 for a in records() if not a.get('server_id') and not a.get('workspace_id'))
  assert all(a['recycle']==7 for a in records() if a.get('server_id'))
  item(4).get_by_role('button',name='More').click()
  item(4).get_by_role('menuitem',name='Stop repeats on this post').click()
  expect(l('#ask-cancel')).to_be_focused();l('#ask-ok').click()
  expect(l('#toast')).to_contain_text('Existing drafts were kept')
  assert byid(4)['recycle']==0 and children(4)[0]['recycle']==7 and byid(5)['recycle']==7
  assert [i for i,a in server_writes]==[204,205,204]

  assert not external
  print(w,'7/14/30 local date rollover, fields, duplicate and undo verified; DST draft safely held on bulk Ready; Team and synced drafts retained their server scopes; Stop all left servers alone and individual stop persisted; external',external,flush=True)
  c.close()
