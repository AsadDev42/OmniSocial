from pathlib import Path
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright,expect
import json, os

root=Path(__file__).resolve().parents[1]
URL='http://localhost:8798'
A='@reconnect_fixture_a'
B='@reconnect_fixture_b'
C='@reconnect_fixture_c'
SETUP_URL='https://provider-setup.example.invalid/fixture'
def acct(h):return dict(name='Instagram — '+h[1:],user=h,url='https://www.instagram.com/'+h[1:]+'/',color='#8b5cf6')
def conn(i,h,ws=1,**kw):return dict(id=i,platform='Instagram',handle=h,provider='bulkpublish',workspace_id=ws,status='connected',**kw)
with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
  def make(w,backend):
    # Keep this fixture under route control without Playwright's worker-blocking
    # init shim, which probes navigator.serviceWorker in opaque preview frames.
    c=b.new_context(viewport={'width':w,'height':930},is_mobile=w<500,has_touch=w<500)
    c.set_default_timeout(4500)
    seed={'sm-accounts-list':[acct(A),acct(B)]}
    if backend:seed.update({'sm-backend':dict(url=URL,email='owner@example.invalid',token='synthetic-fixture-only'),'sm-workspace-id':'1'})
    c.add_init_script('if (window===window.top) { for (const [k,v] of Object.entries('+json.dumps(seed)+')) if(localStorage.getItem(k)===null)localStorage.setItem(k,k==="sm-workspace-id"?v:JSON.stringify(v)); window.open=()=>null; }')
    fixtures={1:[conn(51,A,expiry_state='expiring_soon'),conn(52,B)],2:[conn(71,C,2)]}
    state={'writes':[],'external':[],'held':[],'hold_first':False,'reject_delete':False}
    def route(r):
      u=urlparse(r.request.url);x=u.path;m=r.request.method
      if u.netloc!=urlparse(URL).netloc:
        state['external'].append(r.request.url)
        return r.abort()
      if x=='/sw.js':return r.fulfill(status=404,body='Worker disabled for this fixture')
      def out(data,code=200):r.fulfill(json=data,status=code)
      if x.startswith('/api/'):
        ws=int(parse_qs(u.query).get('workspace_id',[1])[0])
        if x=='/api/workspaces':return out({'workspaces':[dict(id=1,name='Fixture one',role='owner'),dict(id=2,name='Fixture two',role='owner')]})
        if x=='/api/posts':return out({'posts':[],'total':0})
        if x.endswith('/members'):
          ws=int(x.split('/')[3]);return out({'workspace':dict(name='Fixture '+str(ws),id=ws),'role':'owner','members':[]})
        if x.endswith('/audit'):return out({'audit':[]})
        if x=='/api/connections':
          d={'workspace_id':ws,'connections':[dict(g) for g in fixtures[ws]],'role':'owner'}
          if ws==1 and state['hold_first']:state['held'].append((r,d));state['hold_first']=False;return
          return out(d)
        if x=='/api/connections/start':
          body=r.request.post_data_json;state['writes'].append((m,x,body))
          idx=next(row for row in fixtures[body['workspace_id']] if row['handle']==body['handle'])
          idx['pending_reconnect']=True
          return out({'connection_id':idx['id'],'state':'fixture-operation-state','connect_url':SETUP_URL,**body})
        if x=='/api/connections/complete':
          state['writes'].append((m,x,r.request.post_data_json))
          return out({'error':'Fixture verification failed','status':'connected'},409)
        if x.startswith('/api/connections/') and m=='DELETE':
          state['writes'].append((m,x,None))
          if state['reject_delete']:return out({'error':'Is connection par ye karne ki ijazat nahi hai'},403)
          for group in fixtures.values():
            for row in group:
              if str(row['id'])==x.rsplit('/',1)[1]:
                row.update(status='disconnected',pending_reconnect=False,expiry_state='none')
                return out({'ok':True,'connection':row})
        return out({'error':'unexpected fixture route '+x},404)
      if x=='/health':return out({'ok':True})
      f=root/(x.strip('/') or 'index.html')
      if f.is_file():r.fulfill(path=f)
      else:r.fulfill(status=404,body='')
    c.route('**/*',route);p=c.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
    return c,p,state,fixtures,errs
  def row(p,h):return p.locator('#connect-list .item').filter(has_text=h)
  def ask(p,word,value=None,cancel=False):
    expect(p.locator('#ask-msg')).to_contain_text(word)
    if value is not None:p.locator('#ask-input').fill(value)
    p.locator('#ask-cancel' if cancel else '#ask-ok').click()
  def team(p,w):
    if w<500:
      p.locator('#more-open').click();p.get_by_role('button',name='Team',exact=True).click()
    else:p.locator('#nav [data-s=team]').click()
  def connections(p,w):
    if w<500:
      p.locator('#more-open').click();p.get_by_role('button',name='Accounts',exact=True).click()
    else:p.locator('#nav [data-s=accounts]').click()
    p.get_by_role('button',name='Manage connections',exact=True).click()
  for w in (390,1440):
    c,p,state,fixtures,errs=make(w,False)
    p.goto(URL+'/#connect',wait_until='load')
    expect(row(p,A)).to_be_visible()
    expect(row(p,'@pixel_2tech')).to_have_count(0)
    print(f'PASS {w}px local direct #connect renders saved accounts, not starter rows')
    for h in (A,B):
      row(p,h).get_by_role('button',name='Mark locally').click()
      ask(p,'account handle',h)
      ask(p,'does not verify or connect')
      expect(row(p,h)).to_contain_text('Marked locally')
    row(p,A).get_by_role('button',name='Remove local mark').click()
    ask(p,'does not change any provider account',cancel=True)
    expect(row(p,A)).to_contain_text('Marked locally')
    row(p,A).get_by_role('button',name='Remove local mark').click()
    ask(p,'does not change any provider account')
    expect(p.locator('#toast')).to_contain_text('is no longer marked locally')
    p.reload(wait_until='load')
    connections(p,w)
    expect(row(p,A)).to_contain_text('Not connected')
    expect(row(p,B)).to_contain_text('Marked locally')
    assert not state['writes'] and not state['external'] and not errs,(state['writes'],state['external'],errs)
    c.close()
    print(f'PASS {w}px local marks: cancel/confirm exact handle, other account retained, reload, no server writes')
    c,p,state,fixtures,errs=make(w,True)
    p.goto(URL+'/#connect',wait_until='load')
    expect(row(p,A).locator('.badge').first).to_have_text('Connected')
    expect(row(p,A)).to_contain_text('Token expiring')
    expect(row(p,A).get_by_role('button',name='Reconnect',exact=True)).to_be_visible()
    def start():
      row(p,A).get_by_role('button',name='Reconnect',exact=True).click()
      expect(p.locator('#ask-msg')).to_contain_text(A)
    start();ask(p,'approve this exact account',cancel=True)
    expect(row(p,A)).to_contain_text('previous connection is still active')
    expect(row(p,A).locator('.badge').first).to_have_text('Connected')
    assert len(state['writes'])==1 and state['writes'][0][1]=='/api/connections/start'
    print(f'PASS {w}px canceled reconnect left working fixture Connected, skipped Complete; retry remained available')
    expect(row(p,A).get_by_role('button',name='Reconnect',exact=True)).to_be_visible()
    start();ask(p,'approve this exact account')
    expect(p.locator('#toast')).to_contain_text('Could not confirm the connection for')
    expect(row(p,A).locator('.badge').first).to_have_text('Connected')
    expect(row(p,B).locator('.badge').first).to_have_text('Connected')
    assert state['writes'][0][2]['handle']==A
    assert state['writes'][-1]==('POST','/api/connections/complete',{'connection_id':51,'state':'fixture-operation-state'})
    print(f'PASS {w}px rejected reconnect reports exact handle and keeps previous working fixture; no false success')
    row(p,A).get_by_role('button',name='Disconnect',exact=True).click()
    ask(p,'Only this account is affected',cancel=True)
    assert all(x[0]!='DELETE' for x in state['writes'])
    expect(row(p,A).locator('.badge').first).to_have_text('Connected')
    state['reject_delete']=True
    row(p,A).get_by_role('button',name='Disconnect',exact=True).click()
    ask(p,'Only this account is affected')
    expect(p.locator('#toast')).to_contain_text('Could not disconnect')
    expect(row(p,A).locator('.badge').first).to_have_text('Connected')
    expect(p.locator('#toast')).to_contain_text('Ask a workspace owner or admin')
    state['reject_delete']=False
    row(p,A).get_by_role('button',name='Disconnect',exact=True).click()
    ask(p,'Only this account is affected')
    expect(p.locator('#toast')).to_contain_text(A+' was disconnected.')
    expect(row(p,A).locator('.badge').first).to_have_text('Not connected')
    expect(row(p,B).locator('.badge').first).to_have_text('Connected')
    assert [x[1] for x in state['writes'] if x[0]=='DELETE']==['/api/connections/51','/api/connections/51']
    print(f'PASS {w}px cancel, denied and confirmed disconnect only ever target ID 51; ID 52 unaffected; denial has actionable English copy')
    team(p,w)
    expect(p.locator('#team-ws-select')).to_have_value('1')
    state['hold_first']=True
    connections(p,w)
    p.wait_for_timeout(150)
    assert state['held'],'workspace one request was not held'
    team(p,w);p.locator('#team-ws-select').select_option('2')
    expect(p.locator('#team-ws-select')).to_have_value('2')
    connections(p,w)
    expect(row(p,C).locator('.badge').first).to_have_text('Connected')
    for r,d in state['held']:r.fulfill(json=d,status=200)
    p.wait_for_timeout(120)
    expect(row(p,C).locator('.badge').first).to_have_text('Connected')
    expect(row(p,B).locator('.badge').first).to_have_text('Not connected')
    print(f'PASS {w}px delayed workspace-one successful response did not overwrite workspace-two rows')
    assert not state['external'] and not errs,(state['external'],errs)
    c.close()
