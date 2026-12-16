from playwright.sync_api import sync_playwright, expect
from pathlib import Path
from urllib.parse import urlsplit
import json, os
root=Path(__file__).resolve().parents[1]
base='http://localhost:8999/'
valid='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jGioAAAAASUVORK5CYII='
media=dict(id='media_spot_001',assetId='asset_spot_001',name='Personal PNG',src=valid,thumbSrc=valid,kind='image',width=1,height=1,size=68,mime='image/png',storage='idb')
data={
 'sm-posts':[dict(id=818,platform='Instagram',account='@spot_test',date='2027-01-03',time='18:00',timezone='UTC',text='Exact caption',status='draft',comment='Exact first comment',variants={'Instagram':'Alternative caption'},media_items=[media,{**media,'id':'media_spot_002','assetId':'asset_spot_002','name':'Second PNG'}],post_type='carousel')],
 'sm-stats':[dict(platform='Instagram',account='@spot_test',date='2026-11-21',followers=20,reach=0,engagement=3,posts_count=2,source='manual')],
 'sm-inbox':[dict(id=819,platform='Instagram',account='@spot_test',sender='@spot_sender',message='Manual incoming',reply='Draft reply',status='read',received_at='2026-11-21',message_type='comment',reply_confirmed=False)],
 'sm-outreach':[dict(id=820,brand='@spot_brand',date='2026-11-21',statusDate='2026-11-24',status='followup',statusDates={'sent':'2026-11-21','followup':'2026-11-24'},note='Keep note',reply='Keep reply',next_action='Keep step',website_issue='Keep issue',**{'from':'@spot_test'})],
 'sm-bio':[dict(name='Original Bio link',url='https://fixture.invalid/one?q=1',sort=0)],
 'sm-media-library':[media], 'sm-accounts-list':[dict(name='Instagram',user='@spot_test')],
}
def serve(req):
 u=urlsplit(req.request.url);f=root/(u.path.strip('/') or 'index.html')
 return req.fulfill(path=f) if u.netloc=='localhost:8999' and f.is_file() else req.abort()
def use(btn):btn.scroll_into_view_if_needed();btn.click()
def export(p):
 with p.expect_download() as dl:use(p.get_by_role('button',name='Export backup',exact=True))
 return json.loads(Path(dl.value.path()).read_bytes())
def upload(p,obj):
 p.locator('input[data-act="importData"]').set_input_files(dict(name='fixture.json',mimeType='application/json',buffer=json.dumps(obj).encode()))
 expect(p.locator('#ask-dialog')).to_be_visible()
def save(p):use(p.locator('#ask-ok'))
def local(p,k):return p.evaluate("(k)=>JSON.parse(localStorage.getItem(k)||'null')",k)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':1440,'height':900},service_workers='block')
 c.route('**/*',serve)
 stale=c.new_page();stale.goto(base+'#settings')
 stale.evaluate("data=>Object.entries(data).forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)))",data)
 stale.reload()
 source=c.new_page();source.goto(base+'#library')
 source.goto(base+'#composer')
 source.locator('#p-text').fill('Latest Personal draft from the other tab')
 expect(source.locator('#p-text')).to_have_value('Latest Personal draft from the other tab')
 source.goto(base+'#library')
 source.locator('#bio-name').fill('Newer Bio link')
 source.locator('#bio-url').fill('https://fixture.invalid/two?q=2')
 use(source.get_by_role('button',name='Add link',exact=True))
 expect(source.locator('#bio-list')).to_contain_text('Newer Bio link')
 assert len(local(stale,'sm-bio'))==2
 old=export(stale)
 expect(stale.locator('#toast')).to_contain_text('Personal backup downloaded')
 assert [x['name'] for x in old['bio']]==['Original Bio link','Newer Bio link']
 assert old['draft']['text']=='Latest Personal draft from the other tab'
 print('PASS stale tab exports both links, including the newer persisted link',flush=True)
 fresh=old
 c1=b.new_context(viewport={'width':1440,'height':900},service_workers='block');c1.route('**/*',serve)
 p=c1.new_page();p.goto(base+'#settings')
 upload(p,fresh);save(p);expect(p.locator('#toast')).to_contain_text('Backup restored')
 p.reload()
 assert local(p,'sm-composer-draft-v2')['text']=='Latest Personal draft from the other tab'
 scopes={'posts':'sm-posts','stats':'sm-stats','inbox':'sm-inbox','outreach':'sm-outreach','bio':'sm-bio'}
 for category,key in scopes.items():
  after=local(p,key)
  before=fresh[category]
  assert len(after)==len(before),(category,before,after)
  for ar,br in zip(after,before):
   assert all(ar.get(k)==v for k,v in br.items()),(category,br,ar)
  print('PASS fresh export→import→reload:',category,flush=True)
 assert local(p,'sm-media-library')==fresh['extra']['sm-media-library']
 print('PASS fresh export→import→reload: media Library metadata, no claim about original file bytes',flush=True)
 # Failure after the second core write: check persisted state rolls back.
 before_bio=local(p,'sm-bio');before_inbox=local(p,'sm-inbox')
 variant={'version':1,'bio':[],'inbox':[]}
 p.evaluate("""() => {
  const original=Storage.prototype.setItem;
  let fail=true;
  Storage.prototype.setItem=function(k,v){
    if(fail&&k==='sm-inbox'){fail=false;throw new DOMException('fixture quota','QuotaExceededError');}
    return original.apply(this,arguments);
  };
 }""")
 upload(p,variant);save(p)
 expect(p.locator('#toast')).to_contain_text('Browser storage is full')
 assert local(p,'sm-bio')==before_bio and local(p,'sm-inbox')==before_inbox
 print('PASS quota rollback: first core category not cleared when second write fails',flush=True)
 # An interrupted multi-category write must not offer a partial file.
 p.evaluate("localStorage.setItem('sm-save-marker','[]')")
 unexpected=[]
 p.on('download',lambda download:unexpected.append(download.suggested_filename))
 use(p.get_by_role('button',name='Export backup',exact=True))
 expect(p.locator('#toast')).to_contain_text('Backup not downloaded')
 assert not unexpected and local(p,'sm-bio')==before_bio
 p.evaluate("localStorage.removeItem('sm-save-marker')")
 assert len(export(p)['bio'])==2
 print('PASS in-flight journal blocks export and clearing it restores the normal safe path',flush=True)
 b.close()
