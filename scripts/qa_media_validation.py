from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import date,timedelta
from io import BytesIO
from PIL import Image
import re,json,os,base64
base='http://localhost:8794/';root=Path(__file__).resolve().parents[1]
def png(color):
 f=BytesIO();Image.new('RGB',(32,24),color).save(f,format='PNG');return f.getvalue()
good=png('red');other=png('blue')
def assets(r):
 u=urlparse(r.request.url)
 if u.netloc=='media.example.invalid':
  if u.path=='/good.png':return r.fulfill(status=200,body=good,content_type='image/png')
  if u.path=='/missing.png':return r.fulfill(status=404,body='not found')
  return r.abort()
 if u.netloc!='localhost:8794':return r.abort()
 f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
def run(b,w):
 c=b.new_context(viewport={'width':w,'height':900},service_workers='block');c.route('**/*',assets)
 p=c.new_page();p.set_default_timeout(4500);p.goto(base+'#composer',wait_until='load');L=p.locator
 caption='Synthetic media pass 07 '+str(w);L('#p-text').fill(caption);L('#p-comment').fill('#draftsafe')
 acct=L('#p-account').input_value();assert acct
 def attachment(data,name='qa-pass07.png',mime='image/png'):
  L('#p-media-file').set_input_files(dict(name=name,mimeType=mime,buffer=data))
 def kept():
  expect(L('#p-text')).to_have_value(caption)
  expect(L('#p-comment')).to_have_value('#draftsafe')
  expect(L('#p-account')).to_have_value(acct)
 attachment(good);im=L('#pv-body .pv-media-box img');expect(im).to_be_visible()
 p.wait_for_function("() => document.querySelector('#pv-body img')?.naturalWidth===32")
 v=L('#p-media').input_value();expect(L('#draft-state')).to_contain_text('stays in this tab only')
 L('#p-media-file').set_input_files([]);expect(L('#p-media')).to_have_value(v);kept()
 attachment(b'an ordinary note',name='notes.txt',mime='text/plain');expect(L('#toast')).to_contain_text('Choose a supported image or video')
 expect(L('#p-media')).to_have_value(v);kept()
 attachment(good+bytes(1500000),name='oversize.png');expect(L('#toast')).to_contain_text('Files over 1.5 MB')
 expect(L('#p-media')).to_have_value(v);kept()
 attachment(other,name='replacement.png');expect(L('#p-media')).not_to_have_value(v);kept();v=L('#p-media').input_value()
 print(w,'PASS attach supported PNG/cancel (empty selection)/reject text and oversize/replace; image preview 32px, caption comment and exact account unchanged',flush=True)
 expect(L('#p-media')).to_be_hidden()
 expect(L('#attached-media')).to_contain_text('replacement.png')
 # Remove the attachment without changing the rest of the draft.
 print(w,'PASS file name shown, raw bytes hidden, and explicit remove available',flush=True)
 L('#remove-media').click();expect(L('#p-media')).to_be_visible();expect(L('#pv-body .pv-media-box')).to_have_count(0);kept()
 L('#p-media').fill('https://media.example.invalid/good.png')
 expect(L('#pv-body [data-act=loadMediaPreview]')).to_be_visible()
 L('#pv-body [data-act=loadMediaPreview]').click()
 p.wait_for_function("() => document.querySelector('#pv-body img')?.naturalWidth===32")
 print(w,'PASS HTTPS fixture preview on explicit click and input clearing preserves draft',flush=True)
 L('#p-media').fill('https://media.example.invalid/missing.png');L('#pv-body [data-act=loadMediaPreview]').click()
 expect(L('#pv-body [role=status]')).to_contain_text('Could not load the image')
 L('#pv-body').get_by_role('button',name='Retry image preview').click()
 expect(L('#pv-body [role=status]')).to_contain_text('Could not load the image')
 attachment(other,name='working.png')
 expect(L('#attached-media')).to_contain_text('working.png')
 original=L('#p-media').input_value()
 attachment(b'damaged ordinary image file',name='damaged.png')
 expect(L('#toast')).to_contain_text('Could not preview this file')
 expect(L('#p-media')).to_have_value(original)
 kept()
 L('#p-date').fill((date.today()+timedelta(days=4)).isoformat());L('#p-status').select_option('ready')
 L('#add-post-btn').click();p.goto(base+'#queue',wait_until='load')
 card=L('#posts .item').filter(has_text=caption);expect(card).to_be_visible()
 p.reload(wait_until='load')
 expect(card).to_contain_text('Media stored in this browser')
 with p.expect_download() as download:
  card.get_by_role('button',name='Download media').click()
 item=download.value
 assert item.suggested_filename.endswith('.png')
 assert Path(item.path()).read_bytes()==other
 card.get_by_role('button',name='Edit',exact=True).click();expect(L('#p-media')).to_have_value(re.compile('^data:image/png;base64,'))
 p.wait_for_function("() => document.querySelector('#pv-body img')?.naturalWidth===32")
 print(w,'PASS queued PNG survives reload, downloads exact bytes, and previews when reopened',flush=True)
 L('#p-media-file').set_input_files(dict(name='sample.webm',mimeType='video/webm',buffer=base64.b64decode('GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAIdEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggIH7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAb0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIPf83kMA9pXycgQAitZyDdW5kiIEAhoVWX1ZQOYOBASPjg4QE95DV4JCwgSC6gRiagQJVsIRVuYEBElTDZ0B/c3OfY8CAZ8iZRaOHRU5DT0RFUkSHjExhdmY2MS43LjEwM3Nz2mPAi2PFiD3/N5DAPaV8Z8ilRaOHRU5DT0RFUkSHmExhdmM2MS4xOS4xMDEgbGlidnB4LXZwOWfIoUWjiERVUkFUSU9ORIeTMDA6MDA6MDAuMjUwMDAwMDAwAB9DtnXa54EAo6uBAACAgkmDQgAB8AF2ADgkHBhKAAAwYAAAEN//+/07/////1HYf///9XwAo5OBAFMAhgBAkpwAUAAAAyAAAENAo5OBAKcAhgBAkpwATuAAAyAAAENAHFO7a5G7j7OBALeK94EB8YIBqPCBAw==')))
 expect(L('#attached-media')).to_contain_text('sample.webm')
 expect(L('#pv-body video[controls]')).to_be_visible()
 p.wait_for_function("() => document.querySelector('#pv-body video')?.videoWidth>0")
 print(w,'PASS local WebM shows video controls',flush=True)
 c.close()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (1440,390):run(b,w)
 for w in (1440,390):
  c=b.new_context(viewport={'width':w,'height':900},service_workers='block')
  saved=[]
  def app_assets(r):
   u=urlparse(r.request.url)
   if u.netloc=='localhost:8794' and u.path=='/api/workspaces':
    return r.fulfill(json={'workspaces':[{'id':1,'name':'Fixture-only workspace','role':'owner'}]})
   if u.netloc=='localhost:8794' and u.path=='/api/posts':
    if r.request.method=='POST':
     saved.append(r.request.post_data_json)
     return r.fulfill(json={'id':888,'workspace_id':1})
    return r.fulfill(json={'posts':[]})
   if u.netloc=='localhost:8794' and u.path.startswith('/api/'):
    return r.fulfill(json={'connections':[],'role':'owner','workspace_id':1})
   return assets(r)
  c.route('**/*',app_assets)
  seed={'sm-backend':{'url':'http://localhost:8794','token':'local-fixture','email':'owner@example.invalid'}}
  c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) localStorage.setItem(k,JSON.stringify(v));')
  p=c.new_page();p.set_default_timeout(4500);p.goto(base+'#composer',wait_until='load');L=p.locator
  L('#p-text').fill('Personal fixture stays separate')
  L('#p-workspace').select_option('1')
  expect(L('#p-text')).to_have_value('')
  L('#p-text').fill('Shared fixture media only')
  L('#p-media-file').set_input_files(dict(name='fixture.png',mimeType='image/png',buffer=good))
  expect(L('#p-media')).to_have_value(re.compile('^data:'))
  L('#add-post-btn').click()
  expect(L('#p-error')).to_contain_text('stay in this browser')
  assert len(saved)==0
  expect(L('#p-text')).to_have_value('Shared fixture media only')
  expect(L('#p-media')).to_have_value(re.compile('^data:'))
  L('#remove-media').click();L('#p-media').fill('https://media.example.invalid/good.png');L('#add-post-btn').click()
  expect(L('#toast')).to_contain_text('Team post saved')
  assert len(saved)==1 and saved[0]['media']=='https://media.example.invalid/good.png' and saved[0]['workspace_id']==1
  expect(L('#p-text')).to_have_value('Personal fixture stays separate')
  print(w,'PASS team fixture blocks local attachment before API, preserves caption/photo, submits exact HTTPS URL to fake hosted workspace only.',flush=True)
  c.close()
