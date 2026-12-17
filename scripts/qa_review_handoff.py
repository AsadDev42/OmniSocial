from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import date,timedelta
import json,os
root=Path(__file__).resolve().parents[1];base='http://localhost:8794/'
day=(date.today()+timedelta(days=4)).isoformat()
def setup(b,w,role=None,shared=None):
 c=b.new_context(viewport={'width':w,'height':900},service_workers='block'); calls=[]
 seed={'sm-employees':[{'id':42,'name':'Local QA reviewer','role':'editor','email':'reviewer@example.invalid'}]}
 if role: seed['sm-backend']={'url':base.rstrip('/'),'token':'fake-'+role,'email':role+'@example.invalid'}
 if role=='owner':seed.pop('sm-employees')
 def route(r):
  u=urlparse(r.request.url);m=r.request.method
  if u.netloc!='localhost:8794':return r.abort()
  if not u.path.startswith('/api/'):
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  calls.append((m,u.path))
  if not role:return r.fulfill(status=401,json={'error':'No fixture session'})
  ws={'id':11,'name':'Fixture workspace','role':role}
  if u.path=='/api/workspaces':return r.fulfill(json={'workspaces':[ws]})
  if u.path.endswith('/members'):return r.fulfill(json={'workspace':ws,'role':role,'members':[{'id':1,'email':'owner@example.invalid','role':'owner','status':'active'},{'id':2,'email':'editor@example.invalid','role':'editor','status':'active'}]})
  if u.path=='/api/posts':
   if m=='POST':
    body=r.request.post_data_json
    post={**body,'id':931,'author_id':2,'user_id':2}
    shared['row']=post;shared.setdefault('post_writes',[]).append(body)
    return r.fulfill(json={'id':931,'workspace_id':11,'author_id':2,'user_id':2})
   return r.fulfill(json={'posts':[shared['row']] if 'row' in shared else [],'total':int('row' in shared),'viewer_user_id':2 if role=='editor' else 1})
  if u.path=='/api/posts/931' and m=='PUT':
   patch=r.request.post_data_json
   shared.setdefault('put_writes',[]).append((role,patch))
   if role=='editor' and patch.get('status') in ('ready','posted'):
    return r.fulfill(status=403,json={'error':'Only administrators can approve posts'})
   shared['row'].update(patch);return r.fulfill(json=shared['row'])
  if u.path=='/api/connections': return r.fulfill(json={'connections':[],'role':role,'workspace_id':11})
  if m!='GET': raise AssertionError((m,u.path))
  return r.fulfill(json={'queue':[],'links':[],'posts':[],'audit':[]})
 c.route('**/*',route);c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) if (!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(v));')
 p=c.new_page();p.set_default_timeout(4200);p.goto(base+'#dashboard',wait_until='load')
 def nav(k):
  l=p.locator; navbase='#nav' if w>=761 else '#bottomnav'
  if w>=761 or l(f'{navbase} [data-s="{k}"]').count():l(f'{navbase} [data-s="{k}"]').click()
  else:l('#more-open').click();l(f'#more-sheet [data-args*="{k}"]').click()
 return c,p,nav,calls
def run_local(b,w):
 c,p,nav,calls=setup(b,w)
 l=p.locator;nav('composer')
 l('#p-text').fill('Personal local review fixture')
 l('#p-assignee').select_option('42')
 l('#p-status').select_option('review')
 expect(l('#add-post-btn')).to_have_text('Save for local review')
 expect(l('#p-assignee-hint')).to_contain_text('No reviewer is notified')
 l('#add-post-btn').click()
 expect(l('#toast')).to_contain_text('No reviewer was notified')
 l('#toast').get_by_role('button',name='Open post').click()
 expect(l('#p-text')).to_have_value('Personal local review fixture')
 l('#cancel-edit').click()
 nav('queue')
 if w==390:l("#s-queue button[data-act=toggleQueueFilter]").click()
 l('#q-chips').get_by_role('button',name='Review',exact=False).click()
 card=l('#posts .item').filter(has_text='Personal local review fixture')
 expect(card).to_be_visible();expect(card).to_contain_text('In review');expect(card.locator('.assignee')).to_have_text('Local QA reviewer');expect(card).to_contain_text('No reviewer was notified')
 print(w,'local current actions',card.get_by_role('button').all_text_contents(),'network calls',calls,flush=True)
 nav('composer');l('#p-text').fill('Keep this unrelated draft');nav('queue')
 card.get_by_role('button',name='Edit',exact=True).click()
 expect(l('#p-text')).to_have_value('Personal local review fixture')
 expect(l('#p-assignee')).to_have_value('42');l('#p-text').fill('Do not keep this test edit')
 l('#cancel-edit').click();l('#ask-ok').click();expect(l('#p-text')).to_have_value('Keep this unrelated draft')
 p.reload(wait_until='load');expect(l('#p-text')).to_have_value('Keep this unrelated draft')
 nav('queue');expect(card).to_contain_text('Personal local review fixture')
 print(w,'PASS local Review filter, exact assignee, reopen/cancel different draft, reload. No server calls.',flush=True)
 c.close()
def run_remote(b,w):
 shared={}
 c,p,nav,calls=setup(b,w,'editor',shared);l=p.locator;nav('composer')
 expect(l('#p-workspace option[value="11"]')).to_have_count(1)
 l('#p-text').fill('Shared editor review fixture');l('#p-comment').fill('#sharedfixture');l('#p-assignee').select_option('42')
 l('#p-date').fill(day);l('#p-time').fill('19:00');l('#p-workspace').select_option('11')
 l('#p-status').select_option('review')
 expect(l('#add-post-btn')).to_have_text('Submit for review')
 expect(l('#p-assignee-hint')).to_contain_text('does not assign or notify a reviewer')
 l('#add-post-btn').click();expect(l('#toast')).to_contain_text('Team post saved for review')
 l('#toast').get_by_role('button',name='Open post').click()
 expect(l('#p-text')).to_have_value('Shared editor review fixture')
 l('#cancel-edit').click()
 assert shared['row']['status']=='review' and shared['row']['workspace_id']==11
 print(w,'team review wire keys',sorted(shared['post_writes'][0].keys()),flush=True)
 nav('queue')
 if w==390:l("#s-queue button[data-act=toggleQueueFilter]").click()
 l('#q-chips').get_by_role('button',name='Review',exact=False).click()
 card=l('#posts .item').filter(has_text='Shared editor review fixture')
 expect(card.locator('.assignee')).to_have_text('Local QA reviewer')
 assert not shared.get('put_writes')
 expect(card).to_contain_text('Waiting for an admin or owner')
 expect(card).to_contain_text('assignee is visible only on this device')
 expect(card.get_by_role('button',name='Change status',exact=True)).to_have_count(0)
 expect(card.get_by_role('button',name='Approve',exact=True)).to_have_count(0)
 assert not shared.get('put_writes')
 nav('composer');l('#p-text').fill('Unrelated editor draft')
 nav('queue');card.get_by_role('button',name='Edit',exact=True).click();expect(l('#p-text')).to_have_value('Shared editor review fixture')
 l('#p-text').fill('Revised shared caption');l('#add-post-btn').click();expect(l('#p-text')).to_have_value('Unrelated editor draft')
 assert shared['row']['text']=='Revised shared caption' and shared['row']['status']=='review'
 c.close()
 o,reviewer,on,owner_calls=setup(b,w,'owner',shared);rl=reviewer.locator
 on('queue');rv=rl('#posts .item').filter(has_text='Revised shared caption')
 if w==390:rl("#s-queue button[data-act=toggleQueueFilter]").click()
 rl('#q-chips').get_by_role('button',name='Review',exact=False).click()
 expect(rv).to_be_visible();expect(rv).to_contain_text('In review')
 expect(rv.locator('.assignee')).to_have_count(0)
 expect(rv.get_by_role('button',name='Approve',exact=True)).to_be_visible()
 rv.get_by_role('button',name='Review post',exact=True).click()
 expect(rl('#p-text')).to_have_value('Revised shared caption')
 assert [entry[1].get('status') for entry in shared['put_writes']]==['review']
 print(w,'PASS hosted review fixture exact post visible in second browser but only author-local assignment; actual access/server not tested.',flush=True)
 o.close()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  run_local(b,w);run_remote(b,w)
