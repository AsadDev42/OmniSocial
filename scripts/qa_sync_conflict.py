from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request,urlopen
import json,base64,os
root=Path(__file__).resolve().parents[1];URL='http://127.0.0.1:'+os.environ.get('QA_SYNC_PORT','8836')+'/';email='fixture34@example.invalid'
def rpc(m,path,body=None,token=None):
 h={'Content-Type':'application/json'}
 if token:h['Authorization']='Bearer '+token
 with urlopen(Request(URL+'api/'+path,method=m,headers=h,data=json.dumps(body).encode() if body is not None else None)) as r:return json.load(r)
token=rpc('POST','auth/register',dict(email=email,name='Fixture',password='synthetic-local-only-34'))['token']
tokenb=rpc('POST','auth/login',dict(email=email,password='synthetic-local-only-34'))['token']
def recs(p):return p.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]')")
def syncdata():return rpc('GET','sync',token=token)
def local(p,k):return p.evaluate('(k)=>JSON.parse(localStorage.getItem(k)||"null")',k)
def press(l):l.focus();l.press('Enter')
def settings(p):p.goto(URL+'#settings')
def command(p,act):return p.locator(f'#s-settings [data-act="{act}"]').first
def pull(p,confirm):
 settings(p);press(command(p,'backendPull'));expect(p.locator('#ask-dialog')).to_be_visible()
 msg=p.locator('#ask-msg').inner_text()
 focus=p.evaluate('document.activeElement.id')
 p.locator('#ask-ok' if confirm else '#ask-cancel').click()
 if confirm:expect(p.locator('#toast')).to_contain_text('Server data applied')
 return msg,focus
def save(p,text):
 p.goto(URL+'#composer');p.locator('#p-text').fill(text);press(p.locator('#add-post-btn'))
 expect(p.locator('#toast')).to_contain_text('Added to queue')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 def session(w,t):
  c=b.new_context(viewport={'width':w,'height':930},is_mobile=w==390,has_touch=w==390,service_workers='block',accept_downloads=True);c.set_default_timeout(5000)
  c.add_init_script('if(!localStorage.getItem("sm-backend"))localStorage.setItem("sm-backend",'+repr(json.dumps(dict(url=URL.rstrip('/'),token=t,email=email)))+');')
  requests=[];external=[]; interleave=[False]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!=urlparse(URL).netloc:external.append(r.request.url);return r.abort()
   if u.path.startswith('/api/') or u.path=='/health':
    if u.path=='/api/sync' and r.request.method=='POST':
     data=r.request.post_data_json;requests.append(data)
     if interleave[0] and 'outreach' in data:
      interleave[0]=False
      rpc('POST','analytics',dict(platform='Instagram',account='fixture beta',date='2026-08-01',followers=7),tokenb)
    return r.continue_()
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route);p=c.new_page();return c,p,requests,external,interleave
 a,A,ar,ax,ai=session(1440,token);bctx,B,br,bx,bi=session(390,tokenb)
 pull(A,True);pull(B,True)
 save(A,'Fixture A saved post');save(B,'Fixture B unique unsynced')
 settings(A);press(command(A,'backendPush'));expect(A.locator('#toast')).to_contain_text('Data uploaded')
 assert 'Fixture A saved post' in [q['text'] for q in syncdata()['posts']]
 settings(B)
 with B.expect_response(lambda r:r.url.endswith('/api/sync') and r.request.method=='POST') as conflict:press(command(B,'backendPush'))
 assert conflict.value.status==409
 expect(B.locator('#be-status')).to_contain_text('Your local work is still here')
 assert [q['text'] for q in recs(B)]==['Fixture B unique unsynced']
 press(B.get_by_role('button',name='Open backup tools'))
 expect(B.locator('#library-backup-title')).to_be_focused()
 with B.expect_download() as export:press(B.get_by_role('button',name='Export backup',exact=True))
 backup=json.loads(Path(export.value.path()).read_text());assert [p['text'] for p in backup['posts']]==['Fixture B unique unsynced']
 B.goto(URL+'#composer');B.locator('#p-text').fill('Fixture B unsaved composer')
 msg,foc=pull(B,False);assert [q['text'] for q in recs(B)]==['Fixture B unique unsynced']
 assert 'Fixture B unsaved composer' in json.dumps(local(B,'sm-composer-draft-v2'))
 msg,foc=pull(B,True)
 assert [q['text'] for q in recs(B)]==['Fixture A saved post']
 assert 'Fixture B unsaved composer' in json.dumps(local(B,'sm-composer-draft-v2'))
 assert foc=='ask-cancel' and '1 local post differs' in msg and 'not a merge' in msg
 assert 'posts' in local(B,'sm-sync-hashes')['map']
 nb=len(br);press(command(B,'backendPush'));expect(B.locator('#toast')).to_contain_text('No local changes to upload');assert len(br)==nb
 print('PASS real 409, B personal backup retained its edit, Cancel default and actionable diff, approved replacement preserved unsaved Composer, no-op avoided rewrites',flush=True)
 n=len(ar);press(command(A,'backendPush'));expect(A.locator('#toast')).to_contain_text('No local changes to upload');assert len(ar)==n
 print('PASS no-op wording and zero POSTs',flush=True)
 save(A,'Fixture A partial new')
 A.goto(URL+'#outreach');A.locator('#o-brand').fill('@fictional_partial34');A.locator('#o-from').select_option('@pixel_2tech');press(A.locator('[data-act=addOutreach]'))
 settings(A);ai[0]=True
 with A.expect_response(lambda r:r.url.endswith('/api/sync') and r.status==409) as part:press(command(A,'backendPush'))
 expect(A.locator('#be-status')).to_contain_text('Part of the sync was saved (posts)')
 server=syncdata();assert any(x['text']=='Fixture A partial new' for x in server['posts']) and not server['outreach']
 assert server['stats'][0]['followers']==7
 assert len(local(A,'sm-outreach'))==1
 print('partial actual: posts saved, outreach and local changes retained; status:',A.locator('#be-status').inner_text(),flush=True)
 pull(A,True)
 A.goto(URL+'#composer');A.locator('#p-text').fill('Fixture local photo')
 png=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lKcAAAAASUVORK5CYII=')
 A.locator('#p-media-file').set_input_files(dict(name='pixel.png',mimeType='image/png',buffer=png))
 A.wait_for_function("document.getElementById('p-media').value.startsWith('data:')")
 press(A.locator('#add-post-btn'));expect(A.locator('#toast')).to_contain_text('Added to queue')
 settings(A);A.locator('#media-name').fill('Fixture library URL');A.locator('#media-url').fill('https://example.invalid/media/path')
 press(A.locator('[data-act=addMediaLink]'))
 press(command(A,'backendPush'));expect(A.locator('#toast')).to_contain_text('Data uploaded')
 expect(A.locator('#be-status')).to_contain_text('Local photos were not uploaded')
 assert next(o for o in recs(A) if o['text']=='Fixture local photo')['media'].startswith('data:')
 server=syncdata();assert next(o for o in server['posts'] if o['text']=='Fixture local photo')['media']==''
 assert any(r['content']=='https://example.invalid/media/path' for r in server['library'])
 warn,f=pull(A,True)
 assert next(o for o in recs(A) if o['text']=='Fixture local photo')['media'].startswith('data:')
 assert 'matching device attachment stays' in warn
 print('PASS device-only photo never uploaded; exact local attachment preserved after download, library URL present on server',flush=True)
 assert not ax and not bx
