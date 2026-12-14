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
 p=c.new_page();p.set_default_timeout(5000);p.goto(base+'#composer')
 return c,p,requests
def act(el):
 el.evaluate("(e)=>e.scrollIntoView({block:'center',behavior:'instant'})")
 try:el.click(timeout=1100)
 except Exception:el.press('Enter')
def setfault(p,cond):
 p.evaluate("""(cond)=>{window.faultCond=cond;const P=Storage.prototype;
  if(!window.originalStorage){window.originalStorage={set:P.setItem,get:P.getItem,remove:P.removeItem};
    P.setItem=function(k,v){const f=window.faultCond||{};const n=String(k);if(f.all||f.keys?.includes(n)||f.newOnly?.[n]?.some(vv=>String(v).includes(vv)))throw new DOMException('Synthetic only','QuotaExceededError');return originalStorage.set.call(this,k,v);};
    P.removeItem=function(k){const f=window.faultCond||{};if(f.all||f.remove?.includes(String(k)))throw new DOMException('Synthetic only','QuotaExceededError');return originalStorage.remove.call(this,k);};
  } }""",cond)
def local(p,key):return p.evaluate("(k)=>localStorage.getItem(k)",key)
def pstate(p):return json.loads(local(p,'sm-posts') or '[]')
def nav(p,s):p.evaluate("(s)=>openSection(s)",s)
def upload(p,d):
 p.locator('input[data-act="importData"]').set_input_files(dict(name='fixture.json',mimeType='application/json',buffer=json.dumps(d).encode()))
 act(p.locator('#ask-ok'))
def post(title,id=9):return dict(id=id,platform='Instagram',account='@fixture',text=title,status='draft')
def toast(p):return p.locator('#toast')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  seed={'sm-posts':[post('Original draft queue')],'sm-accounts-list':[dict(name='Instagram — Fixture',user='@fixture')],
        'sm-posts-test':True,'sm-employees':[dict(id=23,name='Test assignee',role='editor')],
        'sm-bio':[dict(name='Old bio',url='https://old.invalid/',sort=0)],'sm-queue-slots':['09:00'],'sm-theme':'light'}
  c,p,_=setup(b,w,seed);L=p.locator
  L('#p-platform').select_option('Instagram');L('#p-account').select_option('@fixture');L('#p-text').fill('Persisted older draft')
  p.wait_for_timeout(700);assert 'Persisted older draft' in local(p,'sm-composer-draft-v2')
  setfault(p,{'keys':['sm-composer-draft-v2','sm-posts']})
  L('#p-text').fill('Unsaved latest caption')
  expect(L('#draft-state')).to_contain_text('could not be saved')
  expect(L('#nav-composer')).to_have_text('Draft not saved')
  act(L('#add-post-btn'));expect(toast(p)).to_contain_text('Could not save')
  assert len(pstate(p))==1 and L('#p-text').input_value()=='Unsaved latest caption'
  p.reload();expect(L('#p-text')).to_have_value('Persisted older draft')
  L('#p-text').fill('Post with assignment failure');L('#p-assignee').select_option('23');p.wait_for_timeout(500)
  setfault(p,{'keys':['sm-assign']})
  act(L('#add-post-btn'));expect(toast(p)).to_contain_text('Could not save')
  assert 'Post with assignment failure' not in str(pstate(p))
  expect(L('#p-text')).to_have_value('Post with assignment failure')
  assert local(p,'sm-save-marker') is None
  setfault(p,{});act(L('#add-post-btn'));expect(toast(p)).to_contain_text('Added to queue')
  new=next(x for x in pstate(p) if x['text']=='Post with assignment failure')
  assert json.loads(local(p,'sm-assign'))[str(new['id'])]==23
  nav(p,'queue');target=L('#posts .item').filter(has_text='Original draft queue')
  act(target.get_by_role('button',name='More',exact=True))
  setfault(p,{'keys':['sm-posts']});act(target.get_by_role('menuitem',name='Delete',exact=True))
  expect(toast(p)).to_contain_text('Could not save');expect(target).to_be_visible()
  setfault(p,{})
  act(target.get_by_role('button',name='More',exact=True));act(target.get_by_role('menuitem',name='Delete',exact=True))
  expect(target).to_have_count(0);assert len(pstate(p))==1
  setfault(p,{'keys':['sm-posts']});act(toast(p).get_by_role('button',name='Undo'))
  expect(toast(p)).to_contain_text('Could not restore the post')
  expect(toast(p).get_by_role('button',name='Retry undo')).to_be_visible()
  expect(target).to_have_count(0);assert len(pstate(p))==1
  setfault(p,{})
  nav(p,'composer');L('#p-text').fill('Independent later write');act(L('#add-post-btn'))
  expect(toast(p)).to_contain_text('Added to queue')
  assert {r['text'] for r in pstate(p)}=={'Independent later write','Post with assignment failure'}
  nav(p,'library');setfault(p,{'keys':['sm-queue-slots','sm-theme']})
  L('#slot-times').fill('11:30');act(L('#slot-save'));expect(toast(p)).to_contain_text('Could not save')
  old_theme=local(p,'sm-theme');before=L('html').get_attribute('data-theme')
  if w==390:act(L('#more-open'));act(L('#more-sheet [data-act=closeAndTheme]'))
  else:act(L('#theme-toggle'))
  assert L('html').get_attribute('data-theme')!=before
  expect(toast(p)).to_contain_text('for this tab only');assert local(p,'sm-theme')==old_theme
  setfault(p,{'newOnly':{'sm-bio':['New bio']}})
  rewrite={'version':1,'posts':[post('New imported data')],'bio':[dict(name='New bio',url='https://new.invalid/')]}
  upload(p,rewrite);expect(toast(p)).to_contain_text('Could not save')
  assert len(pstate(p))==2 and 'Old bio' in local(p,'sm-bio') and local(p,'sm-save-marker') is None
  setfault(p,{'keys':['sm-save-marker']})
  upload(p,rewrite);expect(toast(p)).to_contain_text('Could not save')
  assert len(pstate(p))==2 and 'Old bio' in local(p,'sm-bio') and local(p,'sm-save-marker') is None
  setfault(p,{'keys':['sm-queue-slots']})
  upload(p,{'version':1,'bio':[dict(name='New bio',url='https://new.invalid/')],'extra':{'sm-queue-slots':['15:00']}})
  expect(toast(p)).to_contain_text('Some preferences could not be saved')
  assert 'New bio' in local(p,'sm-bio') and json.loads(local(p,'sm-queue-slots'))==['09:00']
  setfault(p,{})
  p.evaluate("""()=>{localStorage.setItem('sm-save-marker','1');
    for(const [key,value] of Object.entries({'sm-posts':[{'id':9,'platform':'Instagram','account':'@fixture','text':'Recovered queue','status':'draft'}],
      'sm-employees':[{'id':41,'name':'Recovered assignee','role':'editor'}],'sm-assign':{'9':41}}))localStorage.setItem(key+'-tmp',JSON.stringify(value));}""")
  p.reload()
  expect(L('#storage-notice')).to_contain_text('Recovered an interrupted save')
  assert pstate(p)[0]['text']=='Recovered queue' and json.loads(local(p,'sm-assign'))=={'9':41}
  assert json.loads(local(p,'sm-employees'))[0]['name']=='Recovered assignee'
  assert all(local(p,key) is None for key in ('sm-save-marker','sm-posts-tmp','sm-employees-tmp','sm-assign-tmp'))
  setfault(p,{'newOnly':{'sm-posts':['Recovered queue'],'sm-bio':['Interrupted second write']}})
  upload(p,{'version':1,'posts':[post('New staged version',10)],
    'bio':[dict(name='Interrupted second write',url='https://failure.invalid/')],
    'employees':[dict(id=44,name='Staged employee',role='editor')],'assignees':{'10':44}})
  expect(L('#storage-notice')).to_contain_text('An interrupted save could not finish')
  assert local(p,'sm-save-marker') is not None
  p.reload();expect(L('#storage-notice')).to_contain_text('Recovered an interrupted save')
  assert pstate(p)[0]['text']=='New staged version' and json.loads(local(p,'sm-assign'))=={'10':44}
  assert json.loads(local(p,'sm-employees'))[0]['name']=='Staged employee'
  assert local(p,'sm-save-marker') is None
  # Invalid primary data is not silently wiped by a newly saved post.
  p.evaluate("localStorage.setItem('sm-posts','{broken primary json')")
  p.reload();expect(L('#storage-notice')).to_contain_text('could not be read')
  nav(p,'composer');L('#p-text').fill('Do not overwrite corrupt storage');act(L('#add-post-btn'))
  expect(toast(p)).to_contain_text('Could not save');assert local(p,'sm-posts')=='{broken primary json'
  print(w,'PASS draft warning and failed queue/assignment, retryable Undo without ghost row, one-tab preferences, rollback/marker failure, partial preferences, journal recovery all categories, corrupt JSON kept intact',flush=True)
  c.close()
  c,p,_=setup(b,w);p.add_init_script("""(()=>{Storage.prototype.getItem=function(){throw new DOMException('Synthetic','SecurityError')};
    Storage.prototype.setItem=function(){throw new DOMException('Synthetic','SecurityError')};})()""")
  p.reload();expect(p.locator('#storage-notice')).to_contain_text('Browser storage is unavailable')
  p.locator('#p-text').fill('Volatile draft');expect(p.locator('#draft-state')).to_contain_text('could not be saved')
  print(w,'PASS blocked browser storage still loads and warns against reload',flush=True)
  c.close()
 b.close()
