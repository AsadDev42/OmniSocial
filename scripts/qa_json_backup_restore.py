from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import json,os
root=Path(__file__).resolve().parents[1]; base='http://localhost:8794/'
def setup(b,w,seed=None):
 c=b.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,permissions=['clipboard-read','clipboard-write'],service_workers='block'); requests=[]
 def route(r):
  u=urlparse(r.request.url)
  if u.netloc!='localhost:8794':requests.append(u.netloc);return r.abort()
  f=root/(u.path.strip('/') or 'index.html')
  return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
 c.route('**/*',route)
 if seed:c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) if(!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(v));')
 p=c.new_page();p.set_default_timeout(5000);p.goto(base+'#settings')
 return c,p,requests
from datetime import date,timedelta
png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jGioAAAAASUVORK5CYII='
def act(el):
 el.evaluate("(e)=>e.scrollIntoView({block:'center',behavior:'instant'})")
 try:el.click(timeout=1100)
 except Exception:el.press('Enter')
def get(p,key,d=None):
 return p.evaluate("(k)=>JSON.parse(localStorage.getItem(k)||'null')",key) or d
def upload(p, data):
 L=p.locator
 if not isinstance(data,bytes):data=json.dumps(data).encode()
 L('input[data-act="importData"]').set_input_files(dict(name='fixture.json',mimeType='application/json',buffer=data))
def nav(p,sec):p.evaluate("(s)=>openSection(s)",sec)
def dialog(p,accept):
 L=p.locator;expect(L('#ask-dialog')).to_be_visible()
 msg=L('#ask-msg').inner_text();act(L('#ask-ok' if accept else '#ask-cancel'));return msg
def backup(p):
 with p.expect_download() as download:act(p.get_by_role('button',name='Export backup'))
 return json.loads(Path(download.value.path()).read_text())
today=date.today().isoformat();future=(date.today()+timedelta(days=10)).isoformat()
def post(id,text,**extra):return dict(id=id,platform='Instagram',account='@fixture',date=future,time='11:30',status='ready',timezone='America/New_York',text=text,**extra)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  seed={'sm-posts':[post(111,'Personal ready with device file',media=png,comment='Caption comment',variants={'Instagram':'Alternative caption'}),
                   post(112,'Confidential fictional team cache',workspace_id=22,server_id=49,workspace_name='Fixture private team'),
                   post(113,'Personal remote identity',server_id=59)],
   'sm-stats':[dict(platform='Instagram',account='@fixture',date=today,followers=5,reach=0,engagement=0,posts_count=0,source='manual')],
   'sm-accounts-list':[dict(name='Instagram — Fixture brand',user='@fixture')],
   'sm-bio':[dict(name='Exact link',url='https://backup.invalid/offer?q=2',sort=0)],
   'sm-media':[dict(name='Quiet bookmark',url='https://backup.invalid/unavailable.png')],
   'sm-custom':[dict(kind='prompt',name='Fixture prompt',content='Read exact note')],
   'sm-inbox':[dict(id=61,platform='Instagram',account='@fixture',sender='@someone',message='Manual reply thread',reply='Draft response',message_type='comment',reply_confirmed=False,status='read',received_at=today)],
   'sm-employees':[dict(id=99,name='Fixture assigned person',email='fixture@example.invalid',role='editor')],
   'sm-assign':{'111':99},
   'sm-outreach-opt-outs':[{'brand':'NoContactFixture'}],
   'sm-queue-slots':['11:30','17:15'],'sm-tz':'America/New_York'}
  c,p,requests=setup(b,w,seed);L=p.locator
  nav(p,'composer');L('#p-text').fill('Unsaved source caption draft');expect(L('#p-text')).to_have_value('Unsaved source caption draft')
  p.wait_for_timeout(600);assert 'Unsaved source caption draft' in str(get(p,'sm-composer-draft-v2',''))
  nav(p,'settings');d=backup(p)
  assert len(d['posts'])==2 and all('server_id' not in x and 'workspace_id' not in x for x in d['posts'])
  assert 'Confidential fictional team cache' not in json.dumps(d)
  assert d['draft']['text']=='Unsaved source caption draft' and d['draft']['status']=='draft'
  assert d['posts'][0]['media']==png and d['inbox'][0]['message_type']=='comment'
  assert d['extra']['sm-accounts-list'][0]['user']=='@fixture'
  assert not {'backendUrl','backendEmail'}&d['settings'].keys()
  assert not requests
  c.close()
  c,p,requests=setup(b,w,{'sm-bio':[dict(name='Prior target link',url='https://target.invalid/',sort=0)],'sm-outreach-opt-outs':[dict(brand='PriorOptOut')],'sm-accounts-list':[dict(name='Instagram — Prior account',user='@prior')]})
  L=p.locator;nav(p,'composer');L('#p-text').fill('Unsaved target should survive');p.wait_for_timeout(700);nav(p,'settings')
  assert 'Unsaved target' in str(get(p,'sm-composer-draft-v2',''))
  prior=get(p,'sm-bio')
  for bad,label in [(b'{','JSON could not be read'),({'version':99,'bio':[]},'requires a newer'),({'version':1},'No restorable personal data'),({'version':1,'connected':[]},'Invalid backup category'),({'version':1,'posts':[{}]},'No valid personal posts')]:
   upload(p,bad);expect(L('#toast')).to_contain_text(label)
   assert get(p,'sm-bio')==prior and 'Unsaved target' in str(get(p,'sm-composer-draft-v2',''))
  expect(L('#backup-note').locator('..')).to_contain_text('full-resolution files stored on this device are excluded')
  expect(L('#backup-note').locator('..')).to_contain_text('open its post in Queue and choose Team carousel media')
  browser_only=post(811,'Device-only carousel originals',post_type='carousel',media_items=[
   dict(id='one',name='First',src=png,assetId='original_first',storage='idb',kind='image'),
   dict(id='two',name='Second',src=png,assetId='original_second',storage='opfs',kind='image')])
  upload(p,{'version':1,'posts':[browser_only]})
  assert 'Full-resolution files stored on the original device are not included' in dialog(p,False)
  assert not any(row['id']==811 for row in get(p,'sm-posts',[]))
  upload(p,{'version':1,'bio':[]});dialog(p,False)
  assert get(p,'sm-bio')==prior and 'Unsaved target' in str(get(p,'sm-composer-draft-v2',''))
  upload(p,{'version':1,'outreachOptOuts':[{'brand':'SecondOptOut'}]});msg=dialog(p,True)
  assert get(p,'sm-bio')==prior and 'do-not-contact' in msg
  assert 'Unsaved target' in str(get(p,'sm-composer-draft-v2',''))
  d['posts'].append(seed['sm-posts'][1]);d['posts'].append(d['posts'][0])
  d['settings'].update(backendUrl='https://legacy.invalid',backendEmail='legacy@fixture.invalid')
  upload(p,d);msg=dialog(p,True)
  expect(L('#toast')).to_contain_text('Backup restored')
  assert all(x in msg for x in ('employee','embedded media item','Team post','as drafts','duplicate','current Composer draft'))
  rows=get(p,'sm-posts')
  assert len(rows)==2 and len({r['id'] for r in rows})==2
  assert all(not x.get('server_id') and x['status']=='draft' and not x.get('workspace_id') for x in rows)
  assert rows[0]['media']==png and rows[0]['variants']=={'Instagram':'Alternative caption'}
  assert get(p,'sm-inbox')[0]['message_type']=='comment' and get(p,'sm-inbox')[0]['reply']=='Draft response'
  assert get(p,'sm-assign')['111']==99
  assert len(get(p,'sm-outreach-opt-outs'))==3
  assert 'legacy.invalid' not in str(get(p,'sm-backend',{}))
  p.reload()
  assert get(p,'sm-accounts-list')[0]['user']=='@fixture' and get(p,'sm-tz')=='America/New_York'
  assert get(p,'sm-queue-slots')==['11:30','17:15'] and get(p,'sm-stats')[0]['reach']==0
  nav(p,'composer');expect(L('#p-text')).to_have_value('Unsaved source caption draft')
  nav(p,'queue');expect(L('#posts').get_by_text('Confidential fictional team cache')).to_have_count(0)
  nav(p,'settings');upload(p,{'version':1,'extra':{'sm-accounts-list':[]}});dialog(p,True)
  expect(L('#toast')).to_contain_text('Backup restored')
  assert p.evaluate('JSON.parse(localStorage.getItem("sm-accounts-list"))')==[]
  assert 'Unsaved source' in str(get(p,'sm-composer-draft-v2',''))
  assert not requests
  print(w,'PASS exact personal/media/draft/employee/settings restore, no team or server identity, duplicate collapse, no ready restore, partial and malformed preserve data, settings do not point to legacy server',flush=True)
  c.close()
 b.close()
