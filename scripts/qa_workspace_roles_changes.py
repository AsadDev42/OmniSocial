from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request,urlopen
import json,os
root=Path(__file__).resolve().parents[1]
base='http://127.0.0.1:8830/'
pwtext='synthetic-QA-password-23'
def register(email):
 return json.load(urlopen(Request(base+'api/auth/register',data=json.dumps(dict(name='QA Fixture',email=email,password=pwtext)).encode(),headers={'Content-Type':'application/json'})))
def make(b,w):
 c=b.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,service_workers='block'); calls=[]
 def route(r):
  u=urlparse(r.request.url)
  if u.netloc!='127.0.0.1:8830': return r.abort()
  if u.path.startswith('/api/'):
   calls.append((r.request.method,u.path))
   return r.continue_()
  f=root/(u.path.strip('/') or 'index.html')
  return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
 c.route('**/*',route)
 p=c.new_page();p.set_default_timeout(6000)
 return c,p,calls
def login(p,email):
 p.evaluate("openSettings()")
 p.locator('#be-url').fill(base.rstrip('/'));p.locator('#be-email').fill(email);p.locator('#be-pass').fill(pwtext)
 with p.expect_response(lambda r:r.url.endswith('/api/auth/login')) as rr:
  p.get_by_role('button',name='Sign in',exact=True).click()
  if p.locator("#ask-dialog").is_visible():p.locator("#ask-ok").click()
 assert rr.value.status==200,rr.value.text()
 p.wait_for_function("() => !!JSON.parse(localStorage.getItem('sm-backend')||'{}').token")
 p.evaluate("openSection('team')")
 expect(p.locator('#team-status')).to_contain_text('Your role:')
def toast(p):
 return p.locator('#toast').inner_text()
def row(p,email):
 return p.locator('#team-list .item').filter(has_text=email)
def call(method,path,body,token):
 req=Request(base+'api/'+path,method=method,data=json.dumps(body).encode() if body is not None else None,headers={'Content-Type':'application/json','Authorization':'Bearer '+token})
 return json.load(urlopen(req))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  owner=f'owner{w}@example.invalid'; peer=f'peer{w}@example.invalid'; third=f'third{w}@example.invalid'
  ot,pt,tt=[register(e)['token'] for e in (owner,peer,third)]
  a=call('POST','workspaces',{'name':'Shared Alpha'},ot)['workspace']['id']
  beta=call('POST','workspaces',{'name':'Shared Beta'},ot)['workspace']['id']
  for ws,role,who,token in [(a,'editor',peer,pt),(beta,'viewer',peer,pt),(a,'editor',third,tt)]:
   inv=call('POST',f'workspaces/{ws}/invite',{'email':who,'role':role},ot)
   call('POST',f'workspaces/{ws}/accept',{'token':inv['invite_token']},token)
  def aim(p,ws):
   p.locator('#team-ws-select').select_option(str(ws)); expect(p.locator('#team-ws-name')).to_contain_text(f'workspace {ws})')
  def change(p,who,role):
   ret=row(p,who).get_by_role('combobox');ret.select_option(role)
  def select_role(p,who,role):
   expect(row(p,who).get_by_role('combobox')).to_have_value(role)
  def leave(p):
   p.locator('#ws-leave-btn').click()
  def refresh(p):
   p.get_by_role('button',name='Refresh',exact=True).click()
  c,p,oc=make(b,w);p.goto(base+'#team');login(p,owner)
  d,q,pc=make(b,w);q.goto(base+'#team');login(q,peer);aim(p,a);aim(q,a)
  expect(q.locator('#team-status')).to_contain_text('editor')
  expect(p.locator('#ws-leave-btn')).to_be_disabled()
  expect(row(p,owner).get_by_role('combobox')).to_be_disabled()
  expect(p.locator('#team-status')).to_contain_text('You’re the only owner')
  member=next(m for m in call('GET',f'workspaces/{a}/members',None,ot)['members'] if m['email']==peer)
  assigned=call('POST','posts',{'platform':'Instagram','text':'Alpha assignment','status':'draft','workspace_id':a,'assignee_member_id':member['id']},ot)
  def role_change(who,role,phrase):
   change(p,who,role);expect(p.locator('#ask-msg')).to_contain_text(phrase)
   expect(p.locator('#ask-msg')).to_contain_text('Shared Alpha')
   expect(p.locator('#ask-cancel')).to_be_focused()
  def observe(p):
   p.wait_for_function("() => Date.now()>=nextWorkspaceRecheck && !workspaceRecheckBusy")
   with p.expect_response(lambda r:r.url.endswith('/api/workspaces')):p.evaluate("window.dispatchEvent(new Event('focus'))")
  role_change(peer,'owner','co-owner');p.keyboard.press('Enter');select_role(p,peer,'editor')
  role_change(peer,'admin','from Editor to Admin');p.locator('#ask-ok').click();select_role(p,peer,'admin')
  observe(q);expect(q.locator('#team-status')).to_contain_text('admin')
  role_change(peer,'viewer','assigned posts will be unassigned')
  expect(p.locator('#ask-msg')).to_contain_text('social connections will be disconnected')
  p.keyboard.press('Enter');select_role(p,peer,'admin')
  still=next(x for x in call('GET','posts',None,ot)['posts'] if x['id']==assigned['id'])
  assert still['assignee_member_id']==member['id']
  role_change(peer,'viewer','client share links revoked');p.locator('#ask-ok').click();select_role(p,peer,'viewer')
  updated=next(x for x in call('GET','posts',None,ot)['posts'] if x['id']==assigned['id'])
  assert updated['assignee_member_id'] is None and updated['status']=='draft'
  observe(q);expect(q.locator('#team-status')).to_contain_text('viewer')
  aim(q,beta);expect(q.locator('#team-status')).to_contain_text('viewer');aim(q,a)
  remove=row(p,peer).get_by_role('button',name='Remove',exact=True)
  remove.click();expect(p.locator('#ask-msg')).to_contain_text('Shared Alpha');p.keyboard.press('Enter');select_role(p,peer,'viewer')
  with p.expect_response(lambda r:'/members/' in r.url and r.request.method=='DELETE') as rr:remove.click();p.locator('#ask-ok').click()
  assert rr.value.status==200;expect(row(p,peer)).to_have_count(0)
  observe(q);expect(q.locator(f'#team-ws-select option[value="{a}"]')).to_have_count(0)
  expect(q.locator(f'#team-ws-select option[value="{beta}"]')).to_have_count(1)
  assert q.evaluate("localStorage.getItem('sm-workspace-id')")==q.locator('#team-ws-select').input_value()
  aim(p,a)
  role_change(third,'owner','primary owner and publishing account stay unchanged')
  p.locator('#ask-ok').click();select_role(p,third,'owner')
  expect(row(p,owner)).to_contain_text('Primary owner')
  expect(row(p,third).get_by_role('button',name='Make primary owner')).to_be_visible()
  row(p,third).get_by_role('button',name='Make primary owner').click()
  expect(p.locator('#ask-msg')).to_contain_text('authorized for server publishing')
  expect(p.locator('#ask-cancel')).to_be_focused();p.keyboard.press('Enter')
  expect(row(p,owner)).to_contain_text('Primary owner')
  row(p,third).get_by_role('button',name='Make primary owner').click();p.locator('#ask-ok').click()
  expect(row(p,third)).to_contain_text('Primary owner')
  with p.expect_response(lambda r:r.url.endswith('/leave')) as rr:leave(p);p.locator('#ask-ok').click()
  assert rr.value.status==200
  expect(p.locator(f'#team-ws-select option[value="{a}"]')).to_have_count(0)
  expect(p.locator(f'#team-ws-select option[value="{beta}"]')).to_have_count(1)
  print(w,'PASS owner guard, confirmed role changes and effects, assignment cleanup, focus refresh, exact fallback and explicit primary transfer',flush=True)
  c.close();d.close()
 b.close()
