from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request,urlopen
import atexit, json, os, subprocess
root=Path(__file__).resolve().parents[1]
port = os.getenv('QA_ASSIGNMENT_PORT')
if not port:
 server = subprocess.Popen(['node', '-e', """
 const {createApp}=require('./backend/src/app'), {openDb}=require('./backend/src/db');
 const db=openDb(':memory:');
 db.exec("CREATE TRIGGER fixture_channel AFTER INSERT ON workspaces BEGIN INSERT INTO social_connections(workspace_id,provider,platform,handle,status) VALUES(NEW.id,'bulkpublish','Instagram','@assignment_fixture','connected'); END");
 const app=createApp(db, {registrationOpen:true,
   jwtSecret:require('node:crypto').randomBytes(32).toString('hex')});
 const server=app.listen(0,'127.0.0.1',()=>console.log(server.address().port));
 """], cwd=root, stdout=subprocess.PIPE, text=True)
 def cleanup():
  server.terminate()
  server.wait(timeout=10)
 atexit.register(cleanup)
 port=server.stdout.readline().strip()
 assert port.isdigit(), 'Failed to start the disposable assignment fixture'
URL='http://127.0.0.1:'+port+'/'
def rpc(method,path,data=None,token=None):
 h={'Content-Type':'application/json'}
 if token:h['Authorization']='Bearer '+token
 with urlopen(Request(URL+'api/'+path,method=method,data=json.dumps(data).encode() if data is not None else None,headers=h)) as r:return json.load(r)
def reg(e):return rpc('POST','auth/register',{'email':e,'password':'Synthetic-fixture-24-unique','name':e.split('@')[0].title()})['token']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  owner=f'owner{w}@example.invalid';active=f'active{w}@example.invalid';viewer=f'viewer{w}@example.invalid'; pending=f'pending{w}@example.invalid'
  a,m,v=map(reg,(owner,active,viewer))
  ws=rpc('GET','workspaces',token=a)['workspaces'][0]['id']
  second=rpc('POST','workspaces',{'name':'Other workspace '+str(w)},a)
  other=next(r['id'] for r in rpc('GET','workspaces',token=a)['workspaces'] if r['id']!=ws)
  invites={}
  for e,role in ((active,'editor'),(viewer,'viewer'),(pending,'editor')):
   inv=rpc('POST',f'workspaces/{ws}/invite',{'email':e,'role':role},a)
   if e!=pending:rpc('POST',f'workspaces/{ws}/accept',{'token':inv['invite_token']},m if e==active else v)
  denied=[]; mutations=[]
  def ctx(t,email):
   c=b.new_context(viewport={'width':w,'height':930},is_mobile=w==390,has_touch=w==390,service_workers='block');c.set_default_timeout(10000)
   c.add_init_script('if(window===top&&!localStorage.getItem("sm-backend"))localStorage.setItem("sm-backend",'+repr(json.dumps(dict(url=URL.rstrip('/'),token=t,email=email)))+');')
   c.add_init_script("if(window===top)localStorage.setItem('sm-workspace-id', '"+str(ws)+"')")
   def route(r):
    u=urlparse(r.request.url)
    if u.netloc!=urlparse(URL).netloc:denied.append(u.geturl());return r.abort()
    if u.path.startswith('/api/'):
     if r.request.method in ['POST','PUT','DELETE']:mutations.append((r.request.method,u.path,r.request.post_data_json))
     return r.continue_()
    f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
   c.route('**/*',route);return c
  c=ctx(a,owner);p=c.new_page();p.goto(URL+'#composer');L=p.locator
  def expose_schedule():
   menu=L('#composer-schedule')
   if menu.get_attribute('open') is None:
    menu.locator('summary').click()
  L('#p-text').fill('QA Personal assignment');expose_schedule();L('#p-add-employee').click()
  expect(L('#emp-form-hint')).to_contain_text('This does not send an invitation')
  L('#emp-name').fill('QA Local Alex');L('#emp-email').fill(active);L('#emp-save').click()
  expect(L('#p-text')).to_have_value('QA Personal assignment')
  aid=L('#p-assignee').input_value();assert aid
  L('#add-post-btn').click();p.goto(URL+'#queue')
  personal=L('#posts .item').filter(has_text='QA Personal assignment');expect(personal).to_contain_text('QA Local Alex')
  p.reload();expect(personal).to_contain_text('QA Local Alex')
  personal.get_by_role('button',name='Edit').click();expect(L('#p-assignee')).to_have_value(aid)
  expose_schedule();L('#p-add-employee').click();L('#emp-name').fill('QA Local Blake');L('#emp-save').click()
  bid=L('#p-assignee').input_value();assert bid!=aid;L('#add-post-btn').click()
  p.goto(URL+'#team');bl=L('#emp-list .item').filter(has_text='QA Local Blake');bl.get_by_role('button',name='View posts').click()
  expect(L('#q-assignee')).to_have_value(bid);expect(personal).to_contain_text('QA Local Blake')
  p.reload();expect(L('#q-assignee')).to_have_value(bid);print(w,'local assignee filter survives reload',flush=True)
  personal.get_by_role('button',name='Edit').click();expose_schedule();L('#p-assignee').select_option('');L('#add-post-btn').click();p.goto(URL+'#queue');expect(personal).to_have_count(0)
  L('#q-clear-filters').click();expect(personal).to_be_visible();expect(personal).not_to_contain_text('QA Local Blake')
  roster=rpc('GET','workspaces',token=a)['assignment_members']
  member_id=next(r['id'] for r in roster if r['workspace_id']==ws and r['name']==active.split('@')[0].title())
  own_id=next(r['id'] for r in roster if r['workspace_id']==ws and r['is_me'])
  p.goto(URL+'#composer');expose_schedule();L('#p-workspace').select_option(str(ws));L('#p-text').fill('QA Shared assignment exact')
  L('#p-assignee').select_option(str(member_id))
  expect(L('#p-assignee-hint')).to_contain_text('Assigned to me')
  labels=' '.join(L('#p-assignee option').all_text_contents())
  assert 'QA Local Alex' not in labels and 'pending' not in labels.lower() and viewer.split('@')[0].title() not in labels
  L('#p-workspace').select_option(str(other));expect(L('#p-assignee')).to_have_value('');expect(L('#p-text')).to_have_value('')
  L('#p-workspace').select_option(str(ws));expect(L('#p-assignee')).to_have_value(str(member_id))
  expect(L('#p-text')).to_have_value('QA Shared assignment exact')
  assert 'QA Shared assignment exact' in p.evaluate("sessionStorage.getItem('sm-verified-team-draft')||''")
  assert 'QA Shared assignment exact' not in p.evaluate("localStorage.getItem('sm-composer-draft-v2')||''")
  p.reload();expect(L('#p-text')).to_have_value('QA Shared assignment exact')
  expect(L('#p-assignee')).to_have_value(str(member_id))
  L('#add-post-btn').click();expect(L('#toast')).to_contain_text('Team post saved')
  assert p.evaluate("sessionStorage.getItem('sm-verified-team-draft')") is None
  p.goto(URL+'#queue');shared=L('#posts .item').filter(has_text='QA Shared assignment exact')
  expect(shared).to_contain_text(active.split('@')[0].title())
  assert any('/api/posts'==u and d.get('text')=='QA Shared assignment exact' and d.get('assignee_member_id')==member_id for _,u,d in mutations)
  for t,e in ((m,active),(a,owner),(v,viewer)):
   z=ctx(t,e);q=z.new_page();q.goto(URL+'#queue');qcard=q.locator('#posts .item').filter(has_text='QA Shared assignment exact')
   expect(qcard).to_be_visible();expect(qcard).to_contain_text(active.split('@')[0].title())
   if e==active:
    q.get_by_role('button',name='Assigned to me',exact=True).click()
    expect(q.locator('#posts .item')).to_have_count(1)
    q.reload();expect(q.locator('#q-assignee')).to_have_value('mine')
    qcard.get_by_role('button',name='Edit').click();expect(q.locator('#p-assignee')).to_be_disabled()
    if not q.locator('#p-comment').is_visible(): q.locator('#composer-first-comment > summary').click()
    q.locator('#p-comment').fill('Assigned editor worked on draft')
    q.locator('#add-post-btn').click();expect(q.locator('#toast')).to_contain_text('Team post saved')
   if e==viewer:
    qcard.get_by_role('button',name='View post').click();expect(q.locator('#readonly-post')).to_be_visible()
   z.close()
  p.reload();expect(shared).to_contain_text('Assigned editor worked on draft')
  shared.get_by_role('button',name='Edit').click();expose_schedule();L('#p-assignee').select_option(str(own_id));L('#add-post-btn').click()
  expect(L('#toast')).to_contain_text('Team post saved');p.goto(URL+'#queue')
  expect(shared).to_contain_text(owner.split('@')[0].title())
  shared.get_by_role('button',name='Edit').click();expose_schedule();L('#p-assignee').select_option('');L('#add-post-btn').click()
  expect(L('#toast')).to_contain_text('Team post saved');p.goto(URL+'#queue')
  expect(shared.locator('.assignee')).to_have_count(0)
  assert not denied,denied
  print(w,'PASS local assignment and reload; shared handoff persisted across sessions, exact My posts, editor edit, viewer read-only, owner reassign and unassign; no outside traffic',flush=True)
  c.close()
