from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse,parse_qs
from datetime import date,timedelta
import json,os
root=Path(__file__).resolve().parents[1];base='http://localhost:8794/'
day=(date.today()+timedelta(days=4)).isoformat()
user={'owner':1,'admin':2,'editor':3,'viewer':4}
members=[dict(id=i,user_id=i,email=f'{key}@example.invalid',name=key.title(),status='active',role=key) for key,i in user.items()]
def setup(b,w,role):
 c=b.new_context(viewport={'width':w,'height':900},service_workers='block');calls=[]
 other='viewer' if role in ('owner','admin') else 'owner'
 ws={11:{'id':11,'name':'Workspace A','role':role},22:{'id':22,'name':'Workspace B','role':other}}
 def row(id,key,author,status='review'):
  return dict(id=id,platform='Instagram',account='@pixel_2tech',text=key,workspace_id=11 if id<200 else 22,author_id=author,user_id=author,status=status,date=day,time='16:30')
 posts=[row(101,'A authored by current user',user[role],'draft'),row(102,'A authored by someone else',99,'draft'),row(103,'A review awaiting decision',99),row(202,'B review awaiting decision',99)]
 def route(r):
  u=urlparse(r.request.url);m=r.request.method; q=parse_qs(u.query)
  if u.netloc!='localhost:8794':return r.abort()
  if not u.path.startswith('/api/'):
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  calls.append((m,u.path,u.query))
  assert m=='GET',(m,u.path)
  if u.path=='/api/workspaces':return r.fulfill(json={'workspaces':list(ws.values())})
  if u.path.endswith('/members'):
   key=int(u.path.split('/')[3]); return r.fulfill(json={'workspace':ws[key],'role':ws[key]['role'],'members':members})
  if u.path.endswith('/audit'):
   key=int(u.path.split('/')[3]); return r.fulfill(json={'audit':[dict(action='fixture.audit',actor_email='fixture@example.invalid',target=f'Authorized log {key}',id=8)]})
  if u.path=='/api/posts':return r.fulfill(json={'posts':posts,'total':len(posts),'viewer_user_id':user[role]})
  if u.path=='/api/connections':
   key=int(q.get('workspace_id',[11])[0]);return r.fulfill(json={'connections':[dict(id=77,platform='Instagram',handle='@pixel_2tech',workspace_id=key,provider='bulkpublish',status='connected')], 'role':ws[key]['role'],'workspace_id':key})
  return r.fulfill(json={'queue':[],'links':[],'posts':[],'audit':[]})
 seed={'sm-backend':{'url':base.rstrip('/'),'token':'fixture-'+role,'email':role+'@example.invalid'}}
 c.route('**/*',route);c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) if (!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(v));')
 p=c.new_page();p.set_default_timeout(4500);p.goto(base+'#team',wait_until='load')
 def nav(k):
  l=p.locator; navbase='#nav' if w>=761 else '#bottomnav'
  if w>=761 or l(f'{navbase} [data-s="{k}"]').count():l(f'{navbase} [data-s="{k}"]').click()
  else:l('#more-open').click();l(f'#more-sheet [data-args*="{k}"]').click()
 return c,p,nav,calls,other
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (1440,390):
  for role in ('owner','admin','editor','viewer'):
   c,p,nav,calls,other=setup(b,w,role);L=p.locator
   expect(L('#team-status')).to_contain_text('Your role: '+role.title())
   expect(L('#team-ws-select')).to_have_value('11')
   if role=='owner':
    expect(L('#ws-rename-btn')).to_be_visible();expect(L('#ws-delete-btn')).to_be_visible()
   else:
    expect(L('#ws-rename-btn')).to_be_hidden();expect(L('#ws-delete-btn')).to_be_hidden()
   assert L('#team-list select').count()==(len(members) if role=='owner' else 0)
   assert bool(L('#team-list .item').filter(has_text='admin@example.invalid').get_by_role('button',name='Remove',exact=True).count())==(role=='owner')
   assert any('/11/audit' in path for _,path,_ in calls)==(role in ('owner','admin'))
   nav('compose' if False else 'composer')
   opts=L('#p-workspace option').all_text_contents();assert f'Team: Workspace A ({role})' in opts and f'Team: Workspace B ({other})' in opts
   L('#p-workspace').select_option('11')
   if role=='viewer':
    expect(L('#add-post-btn')).to_be_disabled()
    expect(L('#p-status')).to_be_disabled()
    expect(L('#ws-hint')).to_contain_text('view-only access')
   else:
    expect(L('#add-post-btn')).to_be_enabled()
    assert L('#p-status option[value="ready"]').evaluate('(option)=>option.disabled')==(role=='editor')
    assert L('#p-status option[value="posted"]').evaluate('(option)=>option.disabled')==(role=='editor')
   nav('queue')
   reviewA=L('#posts .item').filter(has_text='A review awaiting decision')
   reviewB=L('#posts .item').filter(has_text='B review awaiting decision')
   expect(reviewA).to_be_visible();expect(reviewB).to_be_visible()
   expect(reviewA.get_by_role('button',name='Approve',exact=True)).to_have_count(int(role in ('owner','admin')))
   expect(reviewB.get_by_role('button',name='Approve',exact=True)).to_have_count(int(other in ('owner','admin')))
   own=L('#posts .item').filter(has_text='A authored by current user');notOwn=L('#posts .item').filter(has_text='A authored by someone else')
   expect(own.get_by_role('button',name='Edit',exact=True)).to_have_count(int(role!='viewer'))
   expect(notOwn.get_by_role('button',name='Edit',exact=True)).to_have_count(int(role in ('owner','admin')))
   if role in ('editor','viewer'):
    expect(notOwn.get_by_role('button',name='Submit for review',exact=True)).to_have_count(0)
    expect(notOwn.get_by_role('button',name='More',exact=True)).to_have_count(0)
    notOwn.get_by_role('button',name='View post',exact=True).click()
    expect(L('#readonly-post')).to_be_visible()
    expect(L('#readonly-post textarea')).to_have_value('A authored by someone else')
    assert L('#readonly-post textarea').evaluate('(field)=>field.readOnly')
    expect(L('#readonly-post button')).to_be_focused()
    p.keyboard.press('Escape')
    expect(L('#readonly-post')).to_be_hidden()
   nav('team');L('#team-ws-select').select_option('22')
   expect(L('#team-status')).to_contain_text('Your role: '+other.title())
   if w>=761:nav('accounts')
   else:
    L('#more-open').click();L('#more-sheet').get_by_role('button',name='Accounts',exact=True).click()
   L('#s-accounts').get_by_role('button',name='Manage connections').click()
   expect(L('#connect-list .item').filter(has_text='@pixel_2tech').locator('.badge')).to_have_text('Connected')
   if other=='viewer':
    expect(L('#connect-list [data-act=connectPlatform]')).to_have_count(0)
    expect(L('#connect-list [data-act=disconnectPlatform]')).to_have_count(0)
    expect(L('#s-connect [data-act=addAccountConnect]')).to_be_hidden()
    expect(L('#connect-summary')).to_contain_text('View only')
   else:
    expect(L('#connect-list [data-act=disconnectPlatform]').first).to_be_visible()
    expect(L('#s-connect [data-act=addAccountConnect]')).to_be_visible()
   print(w,role,'PASS own/peer and cross-workspace permissions; role B:',other,flush=True)
   assert all(m=='GET' for m,_,_ in calls)
   c.close()
