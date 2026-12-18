from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json,csv,io,os,threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
root=Path(__file__).resolve().parents[1]
prefix='/OmniSocial'
class Fixture(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):
  super().__init__(*args,directory=str(root),**kwargs)
 def translate_path(self,path):
  request=urlsplit(path).path
  if not request.startswith(prefix+'/'):
   return str(root/'__missing__')
  return super().translate_path(request[len(prefix):])
 def log_message(self,*args):
  pass
server=ThreadingHTTPServer(('127.0.0.1',0),Fixture)
threading.Thread(target=server.serve_forever,daemon=True).start()
URL='http://127.0.0.1:'+str(server.server_address[1])+prefix+'/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
 for w in (390,1440):
  c=b.new_context(viewport={'width':w,'height':930},is_mobile=w==390,has_touch=w==390,accept_downloads=True);c.set_default_timeout(5500)
  p=c.new_page();L=p.locator;errs=[];failed=[]
  p.on('pageerror',lambda e:errs.append(str(e)))
  p.on('response',lambda r:failed.append((r.status,r.url)) if r.status>=400 else None)
  p.goto(URL+'website/');expect(L('h1')).to_be_visible()
  L('.home-intro').get_by_role('link',name='Start planning free').first.click()
  assert p.url.startswith(URL+'index.html');L('#entry-manual').click();expect(L('#s-dashboard')).to_be_visible()
  p.goto(URL+'#accounts');L('#add-account-btn').click();L('#qa-platform').select_option('Instagram')
  L('#qa-handle').fill('@qa_release');p.get_by_role('button',name='Save account',exact=True).click()
  expect(L('#accounts-list')).to_contain_text('@qa_release')
  p.wait_for_function('()=>navigator.serviceWorker.controller !== null')
  files=p.evaluate('''async()=>{const storage=await caches.keys();const result=[];for(const k of storage){const c=await caches.open(k);result.push([k,(await c.keys()).map(r=>r.url)])}return result}''')
  assert len(files)==1 and any(s.endswith('/OmniSocial/backend/vendor/post-clock.js') for s in files[0][1]);assert all('/OmniSocial/' in s for s in files[0][1])
  p.goto(URL+'#composer');L('#p-text').fill('Pass40 local newly written draft '+str(w));p.reload()
  expect(L('#p-text')).to_have_value('Pass40 local newly written draft '+str(w))
  L('#add-post-btn').press('Enter');expect(L('#toast')).to_contain_text('Added to queue')
  p.goto(URL+'#queue');card=L('#posts .item').filter(has_text='Pass40 local newly written draft')
  expect(card).to_be_visible();card.get_by_role('button',name='Edit',exact=True).press('Enter')
  L('#p-text').fill('Pass40 local exact edited caption '+str(w));L('#add-post-btn').press('Enter');expect(L('#toast')).to_contain_text('Post updated')
  p.goto(URL+'#queue');p.reload();expect(L('#posts .item').filter(has_text='Pass40 local exact edited caption')).to_have_count(1)
  p.goto(URL+'#analytics')
  for platform,followers in [('Instagram','13'),('LinkedIn Page','21')]:
   L('#a-platform').select_option(platform)
   L('#a-account').select_option('__platform_total__')
   L('#a-followers').fill(followers)
   L('[data-act=addStat]').press('Enter')
   expect(L('#toast')).to_contain_text('saved')
  L('#a-filter').select_option('Instagram');expect(L('#stats .item')).to_have_count(1)
  with p.expect_download() as d:L('[data-act=exportAnalyticsCSV]').press('Enter')
  rows=list(csv.DictReader(io.StringIO(Path(d.value.path()).read_text(encoding='utf-8-sig'))))
  assert len(rows)==1 and rows[0]['platform']=='Instagram' and rows[0]['followers']=='13'
  L('#a-search').fill('unmatched');expect(L('[data-act=exportAnalyticsCSV]')).to_be_disabled()
  p.goto(URL+'#settings')
  with p.expect_download() as d:L('#s-settings [data-act=exportData]:visible').press('Enter')
  backup=json.loads(Path(d.value.path()).read_text(encoding='utf-8'));assert len(backup['posts'])==1 and 'exact edited' in backup['posts'][0]['text']
  assert not errs and not failed,(errs,failed)
  c.set_offline(True)
  p.goto(URL+'#queue');expect(L('#posts .item').filter(has_text='Pass40 local exact edited caption')).to_be_visible()
  p.goto(URL+'website/');expect(L('h1')).to_be_visible()
  print(w,'mount /OmniSocial/, cache',files[0][0],len(files[0][1]),'files; online+offline, draft reload/edit, exact CSV 1/1, personal backup, page errors',errs,'HTTP failures',failed,flush=True)
  c.close()
server.shutdown()
server.server_close()
