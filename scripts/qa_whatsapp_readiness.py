from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import os
root=Path(__file__).resolve().parents[1];URL='http://localhost:8828/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (320,390,1440):
  c=b.new_context(viewport={'width':w,'height':930},is_mobile=w<768,has_touch=w<768,service_workers='block');c.set_default_timeout(6000)
  calls=[];unexpected=[]; mode=['offline'];errors=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc=='localhost:8828':
    f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
   if u.hostname not in ('localhost','127.0.0.1') or u.path not in ('/ready','/companion/ready') or r.request.method!='GET':unexpected.append(r.request.url);return r.abort()
   calls.append(r.request.url)
   if mode[0]=='offline':return r.abort()
   d={'service':'whatsapp-automation-tool-api','status':'not_ready' if mode[0]=='db' else 'ready','mode':'live' if mode[0]=='live' else 'stub','checks':{'database':'memory','aiMode':'fixture','storeBackend':'fixture'}}
   if mode[0]=='unknown':d={'status':'ready'}
   if mode[0]=='invalid-mode':d['mode']='unknown'
   if mode[0]=='bad-warnings':d['configWarnings']={'unrecognized':True}
   if mode[0]=='qr':d.update(connection_status='qr_required')
   if mode[0]=='provider_unverified':d.update(mode='live',connection_status='disconnected')
   return r.fulfill(status=503 if mode[0]=='db' else 200,json=d,headers={'Access-Control-Allow-Origin':'*'})
  c.route('**/*',route);p=c.new_page();p.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
  p.goto(URL+'#whatsapp');l=p.locator;st=l('#wa-status');field=l('#wa-url');link=l('#wa-open')
  expect(l('#entry-manual')).to_be_visible();l('#entry-manual').click()
  expect(field).to_have_value('http://localhost:4000')
  expect(st).to_contain_text('Status not checked');assert not calls
  l('#wa-companion > summary').click();assert not calls
  l('[data-act=checkWhatsApp]').click()
  if w==390:
   assert field.evaluate('e=>e.getBoundingClientRect().width>=250')
   assert field.evaluate('e=>e.getBoundingClientRect().bottom<=e.closest(".row").querySelector("button").getBoundingClientRect().top')
  expect(st).to_contain_text('Service unavailable')
  expect(link).to_have_attribute('href','http://localhost:4000/')
  expect(link).to_be_hidden()
  l('summary').get_by_text('Set up the WhatsApp tool',exact=True).click()
  expect(link).to_be_visible()
  l('summary').get_by_text('Set up the WhatsApp tool',exact=True).click()
  assert calls==['http://localhost:4000/ready']
  save=l('[data-act=saveWhatsAppUrl]');again=l('[data-act=checkWhatsApp]')
  for bad in ('ftp://localhost:4000','http://example.invalid','https://qa:fake@localhost:4088',
              'https://localhost:4088/companion?view=test','https://localhost:4088/companion#test','http://[::1]:4088'):
   before=len(calls);field.fill(bad);save.click();expect(l('#toast')).to_contain_text('Use an HTTPS base URL');assert len(calls)==before
  mode[0]='db';field.fill('https://localhost:4088/companion/');save.click()
  expect(st).to_contain_text('not ready')
  expect(field).to_have_value('https://localhost:4088/companion')
  expect(link).to_have_attribute('href','https://localhost:4088/companion/')
  assert calls[-1]=='https://localhost:4088/companion/ready'
  mode[0]='stub';again.click();expect(st).to_contain_text('ready in test mode')
  expect(l('#wa-ready-action #wa-open')).to_be_visible()
  expect(l('#wa-facts')).to_contain_text('Sample replies only')
  p.reload();l('#wa-companion > summary').click();expect(field).to_have_value('https://localhost:4088/companion');expect(st).to_contain_text('ready in test mode')
  assert calls[-1]=='https://localhost:4088/companion/ready'
  for invalid in ('unknown','invalid-mode'):
   mode[0]=invalid;again.click();expect(st).to_contain_text('did not return a WhatsApp readiness response');expect(l('#wa-facts')).to_be_empty()
  mode[0]='qr';again.click();expect(st).to_contain_text('ready in test mode');assert 'QR' not in st.inner_text()
  mode[0]='bad-warnings';again.click();expect(st).to_contain_text('ready in test mode')
  mode[0]='provider_unverified';again.click();expect(st).to_contain_text('the number and message delivery are not verified')
  expect(l('#wa-facts')).to_contain_text('Check the reply approval settings in the companion dashboard.')
  mode[0]='offline';again.click();expect(st).to_contain_text('Service unavailable')
  field.fill('');save.click();expect(field).to_have_value('http://localhost:4000');expect(st).to_contain_text('Service unavailable')
  assert calls[-1]=='http://localhost:4000/ready' and not unexpected
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  print(w,'PASS validated service/base path, retry, 503/offline, reload, unverified provider, malformed responses, no horizontal overflow; synthetic GET only',flush=True)
  c.close()
