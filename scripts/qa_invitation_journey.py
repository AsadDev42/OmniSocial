from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request,urlopen
import json,os
root=Path(__file__).resolve().parents[1]
base='http://127.0.0.1:8827/'
pwtext='synthetic-QA-password-23'
def register(email):
 return json.load(urlopen(Request(base+'api/auth/register',data=json.dumps(dict(name='QA Fixture',email=email,password=pwtext)).encode(),headers={'Content-Type':'application/json'})))
def make(b,w):
 c=b.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,service_workers='block'); calls=[]
 def route(r):
  u=urlparse(r.request.url)
  if u.netloc!='127.0.0.1:8827': return r.abort()
  if u.path.startswith('/api/'):
   calls.append((r.request.method,u.path))
   return r.continue_()
  f=root/(u.path.strip('/') or 'index.html')
  return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
 c.route('**/*',route)
 c.grant_permissions(['clipboard-read','clipboard-write'])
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
def invite(p,email,role='editor'):
 p.locator('#team-email').fill(email);p.locator('#team-role').select_option(role)
 with p.expect_response(lambda r:r.url.endswith('/invite')) as rr:
  p.get_by_role('button',name='Create invitation link',exact=True).click()
 return rr.value.status
def row(p,email):
 return p.locator('#team-list .item').filter(has_text=email)
def getlink(p):
 out=p.locator('#team-invite-out')
 expect(out).to_contain_text('No email was sent')
 assert 'invite_token' not in out.inner_text()
 p.locator('#team-list').get_by_role('button',name='Copy invitation link',exact=True).click()
 expect(p.locator('#toast')).to_contain_text('Invitation link copied')
 link=p.evaluate('navigator.clipboard.readText()')
 assert link.startswith(base) and 'invite_token=' in link
 return link
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  owner=f'owner{w}@example.invalid'; recipient=f'recipient{w}@example.invalid'; wrong=f'wrong{w}@example.invalid'
  for email in (owner,recipient,wrong):register(email)
  c,p,acalls=make(b,w);p.goto(base+'#team');login(p,owner);expect(p.locator('#team-status')).to_contain_text('owner')
  p.locator('#team-new-ws').fill('Secondary QA '+str(w));p.get_by_role('button',name='Create workspace').click()
  expect(p.locator('#team-ws-name')).to_contain_text('Secondary QA')
  options=p.locator('#team-ws-select option').evaluate_all('(a)=>a.map(e=>e.value)')
  a=p.locator('#team-ws-select').input_value();other=next(x for x in options if x!=a)
  assert invite(p,recipient)==201
  expect(row(p,recipient)).to_contain_text('Invited')
  link1=getlink(p)
  assert invite(p,recipient)==409
  assert getlink(p)==link1
  row(p,recipient).get_by_role('button',name='Replace link').click()
  expect(p.locator('#ask-msg')).to_contain_text('old link will stop working')
  expect(p.locator('#ask-cancel')).to_be_focused()
  p.keyboard.press('Enter')
  assert getlink(p)==link1
  row(p,recipient).get_by_role('button',name='Replace link').click()
  with p.expect_response(lambda r:r.url.endswith('/invite')) as rr:p.locator('#ask-ok').click()
  assert rr.value.status==201
  expect(p.locator('#toast')).to_contain_text('previous link no longer works')
  link2=getlink(p)
  assert link1!=link2
  assert p.locator('#team-list .item').filter(has_text=recipient).count()==1
  print(w,'create, pending duplicate protection and explicit replacement',flush=True)
  p.locator('#team-ws-select').select_option(other)
  expect(row(p,recipient)).to_have_count(0)
  expect(p.locator('#team-invite-out').get_by_role('button',name='Copy invitation link')).to_have_count(0)
  expect(p.locator('#team-invite-out')).not_to_contain_text(recipient)
  p.locator('#team-ws-select').select_option(a)
  expect(row(p,recipient)).to_contain_text('Invited')
  d,q,qcalls=make(b,w);q.goto(link2)
  expect(q.locator('#team-accept-details')).to_have_attribute('open','')
  expect(q.locator('#team-status')).to_contain_text('Sign in')
  expect(q.locator('#team-accept-details').get_by_role('button',name='Sign in or create account')).to_be_visible()
  expect(q.locator('#invite-landing-note')).to_contain_text('contact the person who invited you')
  q.reload();expect(q.locator('#team-accept-ws')).to_have_value(a)
  expect(q.locator('#team-accept-token')).to_have_attribute('type','password')
  assert 'invite_token' not in q.url
  q.locator('#team-accept-details').get_by_role('button',name='Sign in or create account').click()
  expect(q.locator('#ask-msg')).to_contain_text('Only enter your password if you trust this address')
  expect(q.locator('#ask-cancel')).to_be_focused()
  q.keyboard.press('Enter')
  assert not q.locator('#be-url').input_value()
  print(w,'masked incoming invite survives reload without URL token',flush=True)
  q.goto(link2);login(q,wrong)
  expect(q.locator('#team-accept-ws')).to_have_value(a)
  assert q.locator('#team-ws-select option[value="'+a+'"]').count()==0
  with q.expect_response(lambda r:r.url.endswith('/accept')) as rr:q.get_by_role('button',name='Join workspace').click()
  assert rr.value.status==400
  print(w,'wrong account blocked',rr.value.json()['error'],flush=True)
  login(q,recipient);q.goto(link1)
  with q.expect_response(lambda r:r.url.endswith('/accept')) as rr:q.get_by_role('button',name='Join workspace').click()
  assert rr.value.status==400
  assert q.locator('#team-ws-select option[value="'+a+'"]').count()==0
  q.goto(link2)
  with q.expect_response(lambda r:r.url.endswith('/accept')) as rr:q.get_by_role('button',name='Join workspace').click()
  assert rr.value.status==200,rr.value.text()
  expect(q.locator('#team-status')).to_contain_text('Your role: Editor')
  expect(q.locator('#team-ws-select')).to_have_value(a)
  p.get_by_role('button',name='Refresh',exact=True).click()
  expect(row(p,recipient)).to_contain_text('Active')
  expect(p.locator('#team-invite-out').get_by_role('button',name='Copy invitation link')).to_have_count(0)
  expect(q.locator('#team-accept-token')).to_have_value('')
  assert not q.evaluate("sessionStorage.getItem('sm-invite-landing-v2')")
  print(w,'accepted role exact; no stale action after refresh',flush=True)
  p.locator('#team-ws-select').select_option(other);expect(row(p,recipient)).to_have_count(0)
  assert invite(p,recipient,'viewer')==201
  expect(p.locator("#team-invite-out")).not_to_contain_text(link2)
  link3=getlink(p);q.goto(link3)
  with q.expect_response(lambda r:r.url.endswith('/accept')) as rr:q.get_by_role('button',name='Join workspace').click()
  assert rr.value.status==200
  expect(q.locator('#team-status')).to_contain_text('Your role: Viewer');expect(q.locator('#team-ws-select')).to_have_value(other)
  q.goto(link3)
  with q.expect_response(lambda r:r.url.endswith('/accept')) as rr:q.get_by_role('button',name='Join workspace').click()
  assert rr.value.status==400
  print(w,'same email joins separate workspace as viewer; used link rejected',flush=True)
  mail=f'cancel{w}@example.invalid';register(mail)
  assert invite(p,mail)==201
  expect(p.locator('#team-invite-out')).to_contain_text(mail)
  canceled_link=getlink(p)
  dim=p.evaluate('({w:innerWidth,scroll:document.documentElement.scrollWidth})')
  assert dim=={'w':w,'scroll':w},dim
  rv=row(p,mail).get_by_role('button',name='Cancel invitation')
  rv.click();p.locator('#ask-cancel').click();expect(row(p,mail)).to_contain_text('Invited')
  rv.click();p.locator('#ask-ok').click();expect(row(p,mail)).to_have_count(0)
  expect(p.locator('#team-invite-out').get_by_role('button',name='Copy invitation link')).to_have_count(0)
  q.goto(canceled_link);login(q,mail)
  with q.expect_response(lambda r:r.url.endswith('/accept')) as rr:q.get_by_role('button',name='Join workspace').click()
  assert rr.value.status==400
  assert q.locator('#team-ws-select option[value="'+other+'"]').count()==0
  print(w,'cancel confirmation + decline, cancel then join blocked',flush=True)
  c.close();d.close()
 b.close()
