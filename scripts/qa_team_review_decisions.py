from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlparse
from pathlib import Path
from datetime import date,timedelta
import json,os
root=Path(__file__).resolve().parents[1]; URL='http://localhost:8812/'
future=(date.today()+timedelta(days=6)).isoformat(); past=(date.today()-timedelta(days=1)).isoformat()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,role in ((390,'owner'),(1440,'admin')):
  c=b.new_context(viewport={'width':w,'height':930},service_workers='block')
  c.add_init_script('if(!localStorage.getItem("sm-backend")) localStorage.setItem("sm-backend",'+repr(json.dumps(dict(url=URL.rstrip('/'),token='fixture',email='owner@example.invalid')))+');')
  rows={i:dict(id=i,platform='Instagram',account='@fictional_workbench',status='review',workspace_id=11,date=d,time='15:00',timezone='UTC',text=t) for i,d,t in [(101,future,'QA target lengthy caption '+('tail '*170)),(102,future,'QA separate untouched row'),(103,'','QA missing schedule'),(104,past,'QA past schedule'),(105,future,'QA missing recipient')]}
  rows[105]['account']=''
  for i,row in rows.items():row['review_decision_version']=format(i,'064x')
  rows[106]={**rows[102],'id':106,'text':'Versionless old server review'}
  rows[106].pop('review_decision_version')
  writes=[]; calls=[]; blocked=[]; fail=[True]; delay=[False]; held=[]
  def route(r):
   u=urlparse(r.request.url); m=r.request.method
   if u.netloc!='localhost:8812':blocked.append(u.geturl());return r.abort()
   if not u.path.startswith('/api/'):
    f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
   calls.append((m,u.path))
   if m=='POST' and u.path.endswith('/review-decision'):
    payload=r.request.post_data_json; n=int(u.path.split('/')[-2]);writes.append((n,payload))
    assert payload['review_decision_version']==rows[n]['review_decision_version']
    if fail[0]:fail[0]=False;return r.fulfill(status=503,json={'error':'Synthetic retryable server failure'})
    rows[n]['status']='ready' if payload['decision']=='approve' else 'draft'
    if payload['decision']=='changes':
     rows[n]['history']=json.dumps([{'at':past,'what':'Changes requested: '+payload['note']}])
    if delay[0]:held.append((r,rows[n].copy()));return
    return r.fulfill(json=rows[n])
   if m=='PUT':
    payload=r.request.post_data_json; n=int(u.path.split('/')[-1]);writes.append((n,payload))
    if fail[0]:fail[0]=False;return r.fulfill(status=503,json={'error':'Synthetic retryable server failure'})
    rows[n].update(payload)
    if delay[0]:held.append((r,rows[n].copy()));return
    return r.fulfill(json=rows[n])
   if u.path=="/api/connections":return r.fulfill(json={"workspace_id":11,"role":role,"connections":[{"workspace_id":11,"platform":"Instagram","handle":"@fictional_workbench","status":"connected","provider":"fixture"}]})
   ws={'id':11,'name':'Synthetic studio','role':role}
   out={'workspaces':[ws]} if u.path=='/api/workspaces' else {'workspace':ws,'role':role,'members':[]} if u.path.endswith('/members') else {'posts':list(rows.values()),'total':len(rows)} if u.path=='/api/posts' else {'connections':[],'queue':[]}
   return r.fulfill(json=out)
  c.route('**/*',route)
  p=c.new_page();p.set_default_timeout(4500);p.goto(URL+'#queue',wait_until='load');l=p.locator
  card=lambda t:l('#posts .item').filter(has_text=t)
  pending=card('QA target lengthy caption'); missing=card('QA missing schedule'); pastcard=card('QA past schedule')
  expect(pending).to_be_visible()
  card('Versionless old server review').get_by_role('button',name='Approve',exact=True).click()
  expect(l('#toast')).to_contain_text('update the server before deciding')
  expect(l('#ask-dialog')).to_be_hidden()
  assert not writes and rows[106]['status']=='review'
  missing.get_by_role('button',name='Approve').click()
  expect(l('#toast')).to_contain_text('choose an account, date and time');assert not writes
  card('QA missing recipient').get_by_role('button',name='Approve').click()
  expect(l('#toast')).to_contain_text('choose an account before approving');assert not writes
  pastcard.get_by_role('button',name='Approve').click()
  expect(l('#ask-msg')).to_contain_text('due immediately')
  l('#ask-cancel').click();assert not writes
  pending.get_by_role('button',name='Review post').click()
  expect(l('#p-text')).to_have_value(rows[101]['text']);expect(l('#p-workspace')).to_have_value('11')
  l('#cancel-edit').click()
  p.goto(URL+'#queue',wait_until='load');expect(pending).to_be_visible()
  mark=pending.get_by_role('button',name='Approve')
  mark.click()
  expect(l('#ask-msg')).to_contain_text('Ready, not Posted')
  expect(l('#ask-cancel')).to_be_focused()
  l('#ask-ok').click()
  expect(l('#toast')).to_contain_text('Could not save the review decision')
  expect(mark).to_be_visible()
  delay[0]=True
  mark.click();l('#ask-ok').click()
  expect(mark).to_have_attribute('aria-busy','true')
  mark.click();expect(l('#ask-dialog')).to_be_hidden()
  p.wait_for_timeout(250)
  assert len(writes)==2 and len(held)==1,writes
  delay[0]=False
  for rr, row in held:rr.fulfill(json=row)
  expect(l('#toast')).to_contain_text('Ready, not Posted')
  expect(pending.locator('.badge.ready')).to_have_text('Ready')
  assert all(rows[n]['status']=='review' for n in (102,103,104,105))
  p.reload(wait_until='load');expect(pending.locator('.badge.ready')).to_have_text('Ready')
  pending.get_by_role('button',name='Edit').click()
  if not l("#p-status").is_visible():l("#composer-schedule-summary").click()
  l('#p-status').select_option('posted');l('#add-post-btn').click()
  expect(l('#p-error')).to_contain_text('future date')
  l('#p-date').fill(past);l('#add-post-btn').click()
  expect(l('#ask-msg')).to_contain_text('already been published')
  l('#ask-cancel').click();assert len(writes)==2
  l('#add-post-btn').click();l('#ask-ok').click()
  expect(l('#toast')).to_contain_text('Team post saved (Posted)')
  assert rows[101]['status']=='posted'
  p.goto(URL+'#queue',wait_until='load')
  second=card('QA separate untouched row')
  second.get_by_role('button',name='Request changes').click()
  l('#ask-input').fill('Please shorten the opening line.')
  l('#ask-cancel').click();assert len(writes)==3
  second.get_by_role('button',name='Request changes').click()
  l('#ask-input').fill('Please shorten the opening line.')
  l('#ask-ok').click()
  expect(second).to_contain_text('Changes requested: Please shorten the opening line.')
  assert rows[102]['status']=='draft' and writes[-1][1]['decision']=='changes'
  p.reload(wait_until='load')
  expect(second).to_contain_text('Changes requested: Please shorten the opening line.')
  assert not blocked,blocked
  print(w,role,'PASS exact review, missing recipient/schedule, cancel, failed/retried single approval, explicit Posted confirmation and durable request changes',flush=True)
  c.close()
