from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request,urlopen
from datetime import datetime,timezone
import json,os
root=Path(__file__).resolve().parents[1];URL='http://127.0.0.1:'+os.environ.get('QA_SESSION_PORT','8839')+'/'; password='synthetic-fixture-38-only'
def rpc(method,path,data=None,token=None):
 h={'Content-Type':'application/json'}
 if token:h['Authorization']='Bearer '+token
 with urlopen(Request(URL+'api/'+path,method=method,data=json.dumps(data).encode() if data is not None else None,headers=h)) as r:return json.load(r)
def reg(e):return rpc('POST','auth/register',{'email':e,'password':password,'name':'QA Fixture'})['token']
def api_login(e):return rpc('POST','auth/login',{'email':e,'password':password})['token']
def press(el):el.focus();el.press('Enter')
def lgo(p,s):p.goto(URL+'#'+s);expect(p.locator('#s-'+s)).to_have_class('section active')
def browser_login(p,e):
 lgo(p,'library');l=p.locator
 l('#be-url').fill(URL[:-1]);l('#be-email').fill(e);l('#be-pass').fill(password)
 press(l('#s-library [data-act=backendAuth][data-args*=login]'))
 if l('#ask-dialog').is_visible():l('#ask-ok').click()
 expect(l('#be-status')).to_contain_text('Signed in: '+e)
 expect(l('#be-pass')).to_have_value('')
def inspect(p,caption):
 l=p.locator;out={}
 for s,sel in [('dashboard','#dash-next'),('calendar','#cal'),('queue','#posts')]:
  lgo(p,s)
  x=l(sel)
  out[s]=caption in x.inner_text() or any(caption in (y or '') for y in x.locator('[aria-label]').evaluate_all('(es)=>es.map(x=>x.getAttribute("aria-label"))'))
 l('#cmd-open').click();l('#cmd-input').fill(caption);out['search']=l('#cmd-list [role=option]').count()>0;l('#cmd').get_by_role('button',name='Close search').click()
 lgo(p,'composer');out['composer']=caption in l('#p-text').input_value()
 return out
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  owner=f'accountowner{w}@example.invalid'; other=f'accountother{w}@example.invalid'; cap='Synthetic private team fixture '+str(w)
  ta=reg(owner);tb=reg(other);ws=rpc('GET','workspaces',token=ta)['workspaces'][0]['id']
  rpc('POST','posts',dict(workspace_id=ws,platform='Instagram',account='@qa',date='2026-12-15',time='13:00',timezone='UTC',status='draft',text=cap),ta)
  cc=b.new_context(viewport={'width':w,'height':920},is_mobile=w==390,has_touch=w==390,service_workers='block',accept_downloads=True);cc.set_default_timeout(6000)
  external=[];writes=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!=urlparse(URL).netloc:external.append(u.geturl());return r.abort()
   if u.path.startswith('/api/') or u.path=='/health':
    if r.request.method!='GET':writes.append(u.path)
    return r.continue_()
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  cc.route('**/*',route);p=cc.new_page();p.clock.set_fixed_time(datetime(2026,12,15,12,tzinfo=timezone.utc));p.goto(URL)
  l=p.locator
  p.evaluate("localStorage.setItem('sm-posts',JSON.stringify([{id:101,platform:'Instagram',account:'@local',text:'Device-only Personal fixture',status:'draft'}]))")
  p.reload()
  browser_login(p,owner);lgo(p,'queue');card=l('#posts').get_by_text(cap,exact=True);expect(card).to_be_visible()
  pending='Synthetic unsent Team draft '+str(w)
  lgo(p,'composer');l('#p-workspace').select_option(str(ws));l('#p-text').fill(pending)
  assert pending in p.evaluate("sessionStorage.getItem('sm-verified-team-draft')||''")
  assert pending not in p.evaluate("localStorage.getItem('sm-composer-draft-v2')||''")
  p.reload();expect(l('#p-text')).to_have_value(pending)
  lgo(p,'library');press(l('[data-act=backendLogout]'))
  expect(l('#ask-msg')).to_contain_text('discard this unsaved workspace draft')
  expect(l('#ask-cancel')).to_be_focused()
  l('#ask-ok').click();expect(l('#be-status')).to_contain_text('Signed out')
  assert p.evaluate("sessionStorage.getItem('sm-verified-team-draft')") is None
  p.reload();lgo(p,'composer');expect(l('#p-text')).not_to_have_value(pending)
  browser_login(p,owner);lgo(p,'queue');expect(card).to_be_visible()
  box=l('#posts .item').filter(has_text=cap)
  press(box.get_by_role('button',name='Edit',exact=True));expect(l('#p-text')).to_have_value(cap)
  extra=cc.new_page();lgo(extra,'queue');expect(extra.locator('#posts').get_by_text(cap,exact=True)).to_be_visible()
  lgo(p,'library');press(l('[data-act=backendLogout]'));expect(l('#be-status')).to_contain_text('Signed out')
  expect(extra.locator('#posts')).not_to_contain_text(cap)
  expect(extra.locator('#posts')).to_contain_text('Device-only Personal fixture')
  extra.close()
  signedout=inspect(p,cap)
  assert not any(signedout.values()),signedout
  assert cap not in p.evaluate("localStorage.getItem('sm-posts')||''")
  assert 'Device-only Personal fixture' in p.evaluate("localStorage.getItem('sm-posts')||''")
  p.reload();assert not any(inspect(p,cap).values())
  # A legacy browser cache is scrubbed on startup.
  p.evaluate("(text)=>localStorage.setItem('sm-posts',JSON.stringify([{id:9,text,workspace_id:32,workspace_name:'Old workspace',platform:'Instagram',status:'draft'}]))",cap)
  p.reload();assert cap not in p.evaluate("localStorage.getItem('sm-posts')||''")
  assert not any(inspect(p,cap).values())
  lgo(p,'library')
  with p.expect_download() as d:press(l('[data-act=exportData]').first)
  assert cap not in Path(d.value.path()).read_text()
  browser_login(p,other);lgo(p,'queue')
  expect(l('#posts').get_by_text(cap,exact=True)).to_have_count(0)
  switched=inspect(p,cap);assert not any(switched.values()),switched
  browser_login(p,owner);lgo(p,'queue');expect(card).to_be_visible()
  fresh=inspect(p,cap)
  lgo(p,'queue');press(box.get_by_role('button',name='Edit',exact=True))
  if l("#ask-dialog").is_visible():l("#ask-ok").click()
  expect(l('#p-text')).to_have_value(cap)
  rpc('POST','auth/logout',{},api_login(owner))  # same legitimate user revokes own sessions
  lgo(p,'team');expect(l('#be-status')).to_contain_text('session expired')
  expired=inspect(p,cap)
  print(w,"raw observed",signedout,switched,expired,flush=True)
  assert not any(expired.values()), expired
  assert fresh['queue'] and fresh['search'], fresh
  print(w,'signed out:',signedout,'switched fresh other account (after merge):',switched,'legitimate owner reentry:',fresh,'revoked/expired:',expired,flush=True)
  lgo(p,'library');l('#be-email').fill(f'recovery-absent{w}@example.invalid')
  with p.expect_response(lambda r:r.url.endswith('/api/auth/forgot-password')) as fr:press(l('[data-act=forgotPassword]'))
  assert fr.value.status==503 and fr.value.json()['email_sent']==False
  expect(l('#be-status')).to_contain_text('No reset message was sent')
  expect(l('#be-status')).not_to_contain_text('AUTH_WEBHOOK_URL')
  press(l('[data-act=resetWithToken]'));l('#ask-input').fill('fixture-invalid-password-reset-token');l('#ask-ok').click()
  expect(l('#ask-msg')).to_contain_text('new password');l('#ask-input').fill('valid-fixture-recovery-38')
  with p.expect_response(lambda r:r.url.endswith('/api/auth/reset-password')) as rr:l('#ask-ok').click()
  assert rr.value.status==400;expect(l('#toast')).to_contain_text('invalid or has expired')
  print(w,'PASS sign-out, reload and legacy cache cleanup, valid account switch, renewed authorized server access, revoked session, and safe recovery messaging',flush=True)
  assert not external
  cc.close()
