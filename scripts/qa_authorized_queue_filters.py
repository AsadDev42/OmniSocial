"""Check Queue counts and record identity with authorized loopback workspace data."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request,urlopen
import json,os
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
base='http://127.0.0.1:'+os.getenv('QA_ASSIGNMENT_PORT','8834')+'/'
day=(datetime.now(timezone.utc).date()+timedelta(days=2)).isoformat()
def rpc(method,path,payload=None,token=None):
 h={'Content-Type':'application/json'}
 if token:h['Authorization']='Bearer '+token
 return json.load(urlopen(Request(base+'api/'+path,method=method,headers=h,data=json.dumps(payload).encode() if payload is not None else None)))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for w in (390,1440):
  mail=f'queue19-{w}@example.invalid'
  token=rpc('POST','auth/register',{'email':mail,'name':'Queue Filter','password':'OnlyFixtureQueue-1999'},None)['token']
  first=rpc('GET','workspaces',token=token)['workspaces'][0]['id']
  second=rpc('POST','workspaces',{'name':'Second Workgroup'},token)['workspace']['id']
  for scope,caption,status,plat in [(first,'Needle review team alpha','review','Instagram'),(first,'Needle draft team alpha','draft','Instagram'),(first,'Needle other platform alpha','review','TikTok'),(second,'Needle review team beta','review','Instagram')]:
   rpc('POST','posts',dict(workspace_id=scope,text=caption,platform=plat,account='@queue_audit',status=status,date=day,time='12:00',timezone='UTC'),token)
  personal=[dict(id=991+idx,text=c,platform=p,account='@queue_audit',status=s,date=day,time='12:00',timezone='UTC') for idx,(c,p,s) in enumerate([('Needle personal instagram','Instagram','review'),('Haystack personal TikTok','TikTok','draft')])]
  ctx=b.new_context(viewport={'width':w,'height':925},is_mobile=w==390,has_touch=w==390,service_workers='block')
  init={'sm-backend':dict(url=base[:-1],email=mail,token=token),'sm-posts':personal}
  ctx.add_init_script('for(const [k,v] of Object.entries('+json.dumps(init)+'))if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v))')
  def route(r):
   u=urlsplit(r.request.url)
   if u.netloc!=urlsplit(base).netloc:return r.abort()
   if u.path=='/api/connections':
    # Team data is real loopback; only the provider verification gate is simulated.
    return r.fulfill(json={"workspace_id":first,"role":"owner","connections":[
      {"workspace_id":first,"platform":"Instagram","handle":"@queue_audit","status":"connected","provider":"fixture-only"}
    ]})
   if u.path.startswith('/api/'):return r.continue_()
   f=root/(u.path.strip('/') or 'index.html')
   return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  ctx.route('**/*',route)
  page=ctx.new_page();page.goto(base+'#queue');l=page.locator
  expect(l('#posts .item')).to_have_count(6)
  if not l('#q-workspace').is_visible():l('#q-filter-toggle').click()
  def counts(v):assert [int(x) for x in l('#q-chips .n').all_text_contents()]==v
  def text(v):assert l('#posts .item .text').all_text_contents()==v
  l('#q-workspace').select_option(str(first));l('#q-platform').select_option('Instagram');l('#q-search').fill('Needle')
  counts([2,0,1,1,0]);expect(l('#q-count')).to_have_text('2 matching posts')
  l('#q-chips [data-q-status="review"]').click();counts([2,0,1,1,0]);text(['Needle review team alpha']);expect(l('#q-count')).to_have_text('1 matching post')
  l('#q-workspace').select_option(str(second));counts([1,0,1,0,0]);text(['Needle review team beta'])
  l('#q-workspace').select_option('personal');counts([1,0,1,0,0]);text(['Needle personal instagram'])
  l('#q-search').fill('No match at all');expect(l('#q-count')).to_have_text('0 matching posts');counts([0,0,0,0,0]);expect(l('#posts')).to_contain_text('No results match these filters')
  l('#q-clear-filters').click();counts([6,0,4,2,0]);expect(l('#q-count')).to_have_text('6 posts')
  print(w,'exact own/team records and chip counts matched across search/workspace/platform/status/clear',flush=True)
  ctx.close()
