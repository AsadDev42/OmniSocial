"""Require a deliberate choice when reloaded media cannot be restored."""
from pathlib import Path
from urllib.parse import urlparse
from datetime import date,timedelta
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright, expect
import os,json
root=Path(__file__).resolve().parents[1];base='http://localhost:8794/'
buf=BytesIO();Image.new('RGB',(32,24),'red').save(buf,format='PNG');img=buf.getvalue()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for width in (390,1440):
  c=b.new_context(viewport=dict(width=width,height=900),is_mobile=width==390,has_touch=width==390,service_workers='block')
  c.set_default_timeout(4000)
  foreign=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!='localhost:8794':foreign.append(u.netloc);return r.abort()
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route)
  p=c.new_page(); p.on('dialog',lambda d:d.accept() if d.type=='beforeunload' else d.dismiss());p.goto(base+'#composer');l=p.locator
  l('#entry-manual').click()
  l('#composer-add-account').click()
  l('#ask-ok').click()
  l('#ask-input').fill('@fictional_media_workroom')
  l('#ask-ok').click()
  expect(l('#p-account')).to_have_value('@fictional_media_workroom')
  for recovery in ('skip','file','link'):
   caption=f'Attachment recovery {width} {recovery}'
   day=(date.today()+timedelta(days=4)).isoformat()
   l('#p-text').fill(caption)
   l('#p-media-file').set_input_files(dict(name='intended.png',mimeType='image/png',buffer=img))
   expect(l('#attached-media')).to_contain_text('intended.png')
   l('#p-date').fill(day)
   l('#p-time').fill('15:00')
   l('#p-status').select_option('ready')
   # Remove the saved attachment reference in this isolated context.
   # With an intact snapshot, IndexedDB recovery now restores the file.
   p.evaluate("""async () => {
     const db = await new Promise((resolve,reject) => {
       const req = indexedDB.open('omnisocial-media-v1',1);
       req.onsuccess = () => resolve(req.result);
       req.onerror = () => reject(req.error);
     });
     await new Promise((resolve,reject) => {
       const tx = db.transaction('drafts','readwrite');
       tx.objectStore('drafts').delete('composer-slides');
       tx.oncomplete = resolve;
       tx.onerror = () => reject(tx.error);
     });
     db.close();
   }""")
   p.reload()
   expect(l('#p-text')).to_have_value(caption)
   expect(l('#p-status')).to_have_value('ready')
   expect(l('#draft-state')).to_contain_text('A local file was not restored')
   if not l('#p-account').input_value():
    l('#p-account').select_option(index=1)
   l('#add-post-btn').click()
   expect(l('#p-error')).to_contain_text('The attachment was not restored')
   expect(l('#p-text')).to_have_value(caption)
   assert not p.evaluate("(caption)=>(JSON.parse(localStorage.getItem('sm-posts'))||[]).some(x=>x.text===caption)",caption)
   if recovery=='skip':
    l('#p-media').fill('invalid-link');l('#p-media').fill('')
    l('#add-post-btn').click()
    expect(l('#p-error')).to_contain_text('The attachment was not restored')
    l('#remove-media').click()
   elif recovery=='file':
    l('#p-media-file').set_input_files(dict(name='replacement.png',mimeType='image/png',buffer=img))
    expect(l('#attached-media')).to_contain_text('replacement.png')
   else:
    l('#p-media').fill('https://assets.example.invalid/replacement.png')
   l('#add-post-btn').click();expect(l('#toast')).to_contain_text('Added to queue')
   records=p.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
   r=next(r for r in records if r['text']==caption)
   assert r['status']=='ready' and r['date']==day
   if recovery=='skip':assert not r['media']
   elif recovery=='file':assert r['media'].startswith('data:image/png;base64,')
   else:assert r['media']=='https://assets.example.invalid/replacement.png'
  assert not foreign, foreign
  print(width,'blocked silent Ready save; explicit skip, reattach and link recovery kept caption, date and status',flush=True)
  c.close()
