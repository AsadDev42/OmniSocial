from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import json,os
root=Path(__file__).resolve().parents[1];base='http://localhost:8794/'
date='2027-01-06'
seed=[]
def add(i,d,workspace_id,status='draft'):
 ws=('Alpha workspace' if workspace_id==11 else 'Beta workspace') if workspace_id else ''
 line=f'Synthetic exact record {i}. ' + 'LongCaption'*22+ ' mentions 2027-01-06'
 seed.append(dict(id=i,platform='Instagram',account='@pixel_2tech',date=d,time=f'19:{i%40:02}',status=status,text=line,workspace_id=workspace_id,workspace_name=ws,server_id=(1000+i if workspace_id else None)))
for i in range(101,106):add(i,date,11)
add(201,date,22);add(301,date,None);add(111,'2027-01-07',11)
def route(r):
 u=urlparse(r.request.url);f=root/(u.path.strip('/') or 'index.html')
 if u.netloc!='localhost:8794':return r.abort()
 if u.path.startswith('/api/'):return r.fulfill(status=401,json={'error':'Fixture only'})
 return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (1440,390):
  c=b.new_context(viewport={'width':w,'height':900},timezone_id='America/Los_Angeles',is_mobile=w==390,has_touch=w==390,service_workers='block')
  workspaces=[dict(id=11,name='Alpha workspace',role='owner'),dict(id=22,name='Beta workspace',role='viewer')]
  reads=[]
  def app_route(r):
   u=urlparse(r.request.url)
   if u.netloc=='localhost:8794' and u.path.startswith('/api/'):
    assert r.request.method=='GET';reads.append(u.path)
    if u.path=='/api/workspaces':return r.fulfill(json={'workspaces':workspaces})
    if u.path.endswith('/members'):return r.fulfill(json={'workspace':workspaces[0],'role':'owner','members':[]})
    if u.path=='/api/posts':
     rows=[{**x,'id':x['server_id'],'user_id':1,'author_id':1} for x in seed if x['workspace_id']]
     return r.fulfill(json={'posts':rows,'total':len(rows),'viewer_user_id':1})
    return r.fulfill(json={'connections':[],'members':[],'audit':[],'workspace_id':11,'role':'owner'})
   return route(r)
  c.route('**/*',app_route)
  values={'sm-posts':seed,'sm-backend':{'url':base.rstrip('/'),'token':'local-test-fixture','email':'owner@example.invalid'}}
  c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(values)+')) if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));')
  p=c.new_page();p.clock.set_fixed_time(datetime(2027,1,1,tzinfo=timezone.utc));p.goto(base+'#calendar',wait_until='load');L=p.locator
  expect(L('#p-workspace option[value="11"]')).to_have_count(1)
  L('#cal-workspace').select_option('11')
  L('#cal .day[data-date="2027-01-08"] .daybtn').click()
  expect(L('#p-date')).to_have_value('2027-01-08')
  print(w,'owner signed-in fixture, filter Alpha allowed, new post opened:',L('#p-workspace option:checked').inner_text(),'caption hint',L('#ws-hint').inner_text(),'CTA',L('#add-post-btn').inner_text(),flush=True)
  expect(L('#p-workspace')).to_have_value('11')
  L('#p-text').fill('Keep Alpha draft')
  p.goto(base+'#calendar');L('#cal-workspace').select_option('22')
  L('#cal .day[data-date="2027-01-09"] .daybtn').click()
  expect(L('#ask-msg')).to_contain_text('Your draft will stay in Alpha workspace')
  L('#ask-ok').click()
  expect(L('#p-workspace')).to_have_value('11')
  expect(L('#p-date')).to_have_value('2027-01-09')
  expect(L('#p-text')).to_have_value('Keep Alpha draft')
  print(w,'PASS calendar carries writable scope forward only for a fresh draft',flush=True)
  c.close()
