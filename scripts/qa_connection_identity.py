from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import os, json
root=Path(__file__).resolve().parents[1]
def assets(r):
 u=urlparse(r.request.url)
 if u.netloc!='localhost:8794':return r.abort()
 f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
requested=[]
def fixture(r):
 u=urlparse(r.request.url)
 if u.netloc!='localhost:8794':return r.abort()
 fake={"id":1,"role":"owner","name":"Fixture"}
 if u.path=='/api/workspaces':return r.fulfill(json={"workspaces":[fake]})
 if u.path=='/api/connections':return r.fulfill(json={"connections":[dict(id=41,workspace_id=1,platform="Instagram",handle="@verified",status="connected",provider="bulkpublish",connected_at="2026-12-12"),dict(id=42,workspace_id=1,platform="Instagram",handle="@wanted",status="pending",provider="bulkpublish")],"role":"owner","workspace_id":1})
 if u.path=='/api/connections/start':
  requested.append((u.path,r.request.post_data_json))
  return r.fulfill(json={"connection_id":42,"state":"local-test","connect_url":"https://fixture.invalid/authorize","workspace_id":1,"platform":"Instagram","handle":"@wanted","provider":"bulkpublish"})
 if u.path=='/api/connections/complete':
  requested.append((u.path,r.request.post_data_json))
  return r.fulfill(status=409,json={"error":"Provider ne ye account connected confirm nahi kiya. Provider par pehle connect karo, phir yahan dobara try karo.","status":"pending"})
 if u.path.startswith('/api/'): return r.fulfill(json={})
 f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (1440,390):
  c=b.new_context(viewport={'width':w,'height':900},service_workers='block');c.route('**/*',assets)
  c.add_init_script('window.open=(url)=>({opener:null,location:{href:url},closed:false,close(){this.closed=true}})')
  p=c.new_page();p.on('pageerror',lambda e: print('JS error:',e.stack,flush=True));p.set_default_timeout(4000);p.goto('http://localhost:8794/',wait_until='load');L=p.locator
  if w==1440:L('#nav [data-s=accounts]').click()
  else:
   L('#more-open').click();L('#more-sheet').get_by_role('button',name='Accounts',exact=True).click()
  L('#add-account-btn').click();L('#qa-platform').select_option('Instagram')
  L('#qa-handle').fill('@pass03qa')
  p.get_by_role('button',name='Save account',exact=True).click()
  expect(L('#accounts-list')).to_contain_text('@pass03qa')
  L('#add-account-btn').click();L('#qa-platform').select_option('Facebook Group')
  L('#qa-handle').fill('QA Manual Group')
  p.get_by_role('button',name='Save account',exact=True).click()
  L('#s-accounts').get_by_role('button',name='Manage connections').click();expect(L('#s-connect')).to_be_visible()
  row=L('#connect-list .item').filter(has_text='@pass03qa');expect(row).to_contain_text('Not connected')
  row.get_by_role('button',name='Mark locally').click();expect(L('#ask-input')).to_have_value('@pass03qa');L('#ask-ok').click()
  expect(L('#ask-msg')).to_contain_text('does not verify or connect')
  print(w,'local mark dialog',L('#ask-msg').inner_text(),flush=True)
  L('#ask-ok').click();expect(row).to_contain_text('Marked locally')
  print(w,'marked group + row',L('#connect-list .conn-group').first.inner_text(),row.inner_text().replace('\n',' | '),flush=True)
  L('#conn-filter').select_option('connected')
  expect(row).to_have_count(0)
  L('#conn-filter').select_option('local_mark')
  expect(row).to_be_visible()
  expect(row.get_by_role('button',name='Remove local mark')).to_be_visible()
  (L('#nav [data-s=composer]') if w==1440 else L('#bottomnav [data-s=composer]')).click()
  L('#p-account').select_option('@pass03qa');L('#p-text').fill('Synthetic test caption')
  print(w,'composer selected',L('#p-account option:checked').inner_text(),'preview',L('#pv-who').inner_text().replace('\n',' | '),flush=True)
  expect(L('#p-account option:checked')).to_contain_text('marked locally')
  expect(L('.pv-handle')).to_contain_text('marked locally')
  if w==1440:L('#nav [data-s=accounts]').click()
  else:
   L('#more-open').click();L('#more-sheet').get_by_role('button',name='Accounts',exact=True).click()
  L('#s-accounts').get_by_role('button',name='Manage connections').click()
  L('#conn-filter').select_option('')
  fb=L('#connect-list .item').filter(has_text='Facebook Group')
  expect(fb).to_contain_text('Manual only')
  expect(fb.get_by_role('button')).to_have_count(0)
  L('#s-connect').get_by_role('button',name='Sign in to the server').click()
  expect(L('#s-settings')).to_be_visible()
  expect(L('#be-url')).to_be_focused()
  expect(L('#be-url')).to_be_in_viewport()
  print(w,'Accounts, Compose, manual-only, and visible server setup passed')
  c.close()
 c=b.new_context(viewport={'width':1440,'height':900},service_workers='block');c.route('**/*',fixture)
 seed={'sm-backend':{'url':'http://localhost:8794','token':'local-fixture','email':'qa@example.invalid'}}
 c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) localStorage.setItem(k,JSON.stringify(v)); window.open=(url)=>({opener:null,location:{href:url},closed:false,close(){this.closed=true}})')
 p=c.new_page();p.goto('http://localhost:8794/#connect',wait_until='load');L=p.locator
 verified=L('#connect-list .item').filter(has_text='@verified');wanted=L('#connect-list .item').filter(has_text='@wanted')
 expect(verified.locator('.badge')).to_have_text('Connected');expect(wanted.locator('.badge')).to_have_text('Pending verification')
 wanted.get_by_role('button',name='Finish verification').click()
 expect(L('#ask-msg')).to_contain_text('approve this exact account');L('#ask-ok').click()
 expect(L('#toast')).to_contain_text('Connect that exact account in BulkPublish')
 expect(L('#toast')).to_contain_text('@wanted on Instagram')
 expect(wanted.locator('.badge')).to_have_text('Pending verification')
 assert requested[0][1]['handle']=='@wanted' and requested[0][1]['platform']=='Instagram'
 assert p.evaluate("!JSON.parse(localStorage.getItem('sm-connected')||'{}')['Instagram|verified']")
 print('Server-response fixture: expected identity retained; mismatch rejected, with a specific recovery message.')
 c.close()
