from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import json, os
root=Path(__file__).resolve().parents[1]; URL='http://localhost:8820/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,role in ((390,'editor'),(1440,'owner')):
  c=b.new_context(viewport={'width':w,'height':930},service_workers='block',is_mobile=w==390,has_touch=w==390);c.set_default_timeout(5000)
  c.add_init_script('if(!localStorage.getItem("sm-backend"))localStorage.setItem("sm-backend",'+repr(json.dumps(dict(url=URL.rstrip('/'),token='fixture',email='qa@example.invalid')))+')')
  c.add_init_script('localStorage.setItem("sm-custom-accounts",'+repr(json.dumps([{'name':'Instagram','user':'@qa','url':'https://www.instagram.com/qa/','color':'#888888'}]))+')')
  ws=dict(id=11,name='Synthetic workspace',role=role)
  labels={101:'Fixture uncertain timeout',102:'Fixture definite failed before delivery',103:'Fixture manual only',104:'Fixture provider confirmed',105:'Fixture failed no longer Ready',106:'Fixture in flight'}
  posts={i:dict(id=i,text=t,status='posted' if i==104 else 'draft' if i==105 else 'ready',workspace_id=11,user_id=5,author_id=5,account='@qa',platform='Instagram',date='2026-12-29',time='16:00',timezone='UTC') for i,t in labels.items()}
  hold='delivery-verification-required: Check BulkPublish and the social account before submitting this post again. provider_post_id: 555'
  rows=[]
  for i,s,desc in [(101,'failed',hold+' (response timeout)'),(102,'failed','Pre-provider validation failed'),(103,'copy_paste','Provider not supported'),(104,'published','Provider confirmed | provider_post_id: 666'),(105,'failed','Old failed attempt'),(106,'queued',hold)]:
   rows.append(dict(post_id=i,state=s,detail=desc,verification_required=i in (101,106),can_retry=i==102 and role=='owner',due_at='2026-12-29 21:00',platform='Instagram',account='@qa',text=labels[i]))
  writes=[];outside=[]
  def route(r):
   u=urlparse(r.request.url); m=r.request.method
   if u.netloc!='localhost:8820':outside.append(u.geturl());return r.abort()
   if not u.path.startswith('/api/'):
    f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
   if m in ['PUT','POST']:
    writes.append((m,u.path,r.request.post_data_json))
    if u.path.endswith('/retry'):
     return r.fulfill(status=403,json={'error':'synthetic denied after permissions changed'})
    n=int(u.path.split('/')[-1]);posts[n].update(r.request.post_data_json);return r.fulfill(json=posts[n])
   if u.path=='/api/connections':
    return r.fulfill(json={'workspace_id':11,'role':role,'connections':[{'workspace_id':11,'id':7,'platform':'Instagram','handle':'@qa','status':'connected','provider':'fixture'}]})
   d={'workspaces':[ws]} if u.path=='/api/workspaces' else {'workspace':ws,'role':role,'members':[]} if u.path.endswith('/members') else {'posts':list(posts.values()),'total':len(posts),'viewer_user_id':5} if u.path=='/api/posts' else {'queue':[x for x in rows if not u.query or x['post_id']==int(u.query.split('=')[1])], 'delivery_holds':[x for x in (101,106) if not u.query or x==int(u.query.split('=')[1])]} if u.path=='/api/queue' else {'connections':[]}
   return r.fulfill(json=d)
  c.route('**/*',route);p=c.new_page();p.clock.set_fixed_time(datetime(2026,12,31,22,tzinfo=timezone.utc));p.goto(URL+'#queue',wait_until='load');l=p.locator
  log=lambda i:l('#publish-queue .item').filter(has_text=labels[i])
  card=lambda i:l('#posts .item').filter(has_text=labels[i])
  retry=lambda i:log(i).get_by_role('button',name='Retry publishing')
  expect(log(101)).to_contain_text('Delivery unconfirmed');expect(log(101)).to_contain_text('Provider post ID: 555');expect(retry(101)).to_have_count(0)
  expect(log(103)).to_contain_text('Manual publishing required');expect(retry(103)).to_have_count(0)
  expect(log(104)).to_contain_text('Published');expect(card(104).locator('.badge.posted')).to_have_text('Posted');expect(retry(104)).to_have_count(0)
  expect(log(104).locator(".delivery-receipt")).to_contain_text("Provider post ID: 666")
  expect(log(101).locator(".delivery-receipt")).to_have_count(0)
  expect(log(106)).to_contain_text('Delivery unconfirmed');expect(retry(106)).to_have_count(0)
  expect(card(101).locator('.badge.due')).to_have_text('Delivery unconfirmed')
  expect(card(106).locator('.badge.due')).to_have_text('Delivery unconfirmed')
  # A timed-out or in-flight attempt must not appear as work ready to retry.
  group=lambda i:card(i).locator("xpath=preceding-sibling::div[contains(@class,'daygroup')][1]")
  expect(group(101)).not_to_contain_text('Overdue')
  expect(group(106)).not_to_contain_text('Overdue')
  expect(group(102)).to_contain_text('Overdue')
  expect(card(101).get_by_role('button',name='Change status')).to_have_count(0)
  expect(retry(105)).to_have_count(0)
  card(101).get_by_role('button',name='Review delivery').click()
  expect(l('#publish-queue').get_by_role('button',name='Show all delivery activity')).to_be_visible()
  expect(log(101)).to_contain_text('Current saved post')
  expect(log(101)).to_contain_text('The saved post may differ from what was submitted')
  expect(log(102)).to_have_count(0)
  l('#publish-queue').get_by_role('button',name='Show all delivery activity').click()
  expect(log(102)).to_be_visible()
  if role=='editor':
   expect(retry(102)).to_have_count(0)
  else:
   retry(102).click()
   expect(l('#ask-msg')).to_contain_text('Queue another publishing attempt')
   expect(l('#ask-cancel')).to_be_focused()
   p.keyboard.press('Enter')
   assert not writes
   retry(102).click();l('#ask-ok').click()
   expect(l('#toast')).to_contain_text('Only an owner or admin can retry a team post')
   assert len(writes)==1 and writes[0][:2]==('POST','/api/queue/102/retry'),writes
   card(101).get_by_role('button',name='Edit').click()
   l('#p-status').select_option('posted')
   l('#add-post-btn').click()
   expect(l('#ask-dialog')).not_to_be_visible()
   expect(l('#p-error')).to_contain_text('Delivery is unconfirmed')
   assert len(writes)==1, writes
  assert not outside
  print(w,role,'PASS exact review, no Retry for held/draft/editor, safe retry confirmation and no held-post update',flush=True)
  c.close()
