"""Real local Editor, Admin and signed-out review; no emails, provider calls or deployment."""
from datetime import datetime,timedelta,timezone
import json,os
from pathlib import Path
from secrets import token_urlsafe
import sqlite3,subprocess,tempfile
from urllib.parse import parse_qs,urlsplit
from urllib.request import Request,urlopen
from playwright.sync_api import expect,sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SERVER="""
const {createApp}=require('./backend/src/app'),{openDb}=require('./backend/src/db');
const app=createApp(openDb(process.argv[1]),{registrationOpen:true,
  jwtSecret:require('node:crypto').randomBytes(32).toString('hex')});
const server=app.listen(0,'127.0.0.1',()=>console.log(server.address().port));
"""
STAMP=(datetime.now(timezone.utc)+timedelta(days=20)).date().isoformat()
ORIGINAL='Fictional client: original opening'
UPDATED='Fictional client: approved new direction'
PRIVATE='Separate internal item outside the review'
APPROVAL='Original opening approved'
CHANGES='Please shorten the opening'
INLINE='A caption-specific synthetic review note'
INLINE_DRAFT='Unsent caption note kept for copying'
REVOKED_DRAFT='Unsent note from the revoked link'

def api(base,path,data=None,token=None):
 headers={'Content-Type':'application/json'}
 if token:headers['Authorization']='Bearer '+token
 return json.load(urlopen(Request(base+path,data=json.dumps(data).encode() if data is not None else None,headers=headers),timeout=10))

def fixture(base,db,width):
 emails={role:f'fixture-{role}-{width}@example.invalid' for role in ('owner','admin','editor')}
 tokens={role:api(base,'/api/auth/register',{'email':email,'password':token_urlsafe(20)})['token'] for role,email in emails.items()}
 if not all(tokens.values()):raise AssertionError('The real backend did not issue test sessions')
 with sqlite3.connect(db) as con:
  users={role:con.execute('select id from users where email=?',(email,)).fetchone()[0] for role,email in emails.items()}
  ws=con.execute('select id from workspaces where owner_id=?',(users['owner'],)).fetchone()[0]
  con.execute('update workspaces set name=? where id=?',('Fictional review studio',ws))
  con.executemany("insert into workspace_members (workspace_id,user_id,email,role,status) VALUES (?,?,?,?,'active')",
                  [(ws,users[r],emails[r],r) for r in ('admin','editor')])
  con.execute("insert into social_connections (workspace_id,platform,handle,status) VALUES (?,'Instagram','@fixture_studio','connected')",(ws,))
 api(base,'/api/posts',{'workspace_id':ws,'platform':'Instagram','account':'@fixture_studio','text':PRIVATE,'status':'draft'},tokens['editor'])
 return emails,tokens,ws

def run(browser,base,db,width):
 print(width,'Creating real local roles',flush=True)
 emails,tokens,ws=fixture(base,db,width)
 contexts=[];outside=[];errors=[]; sandbox_diagnostics=[]; history_reads=[]; history_fail=[]
 def make(role=None, inline_probe=None):
  c=browser.new_context(viewport={'width':width,'height':880},is_mobile=width<761,has_touch=width<761,
                        service_workers='block',reduced_motion='reduce')
  contexts.append(c)
  c.set_default_timeout(7000)
  if role:
   payload={'url':base,'token':tokens[role],'email':emails[role]}
   seed={'sm-backend':payload,'sm-backend-host':base,'sm-accounts-list':[{'name':'Instagram','user':'@fixture_studio'}]}
   c.add_init_script('if(window===top)for(const [k,v] of Object.entries('+json.dumps(seed)+'))if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));')
  def route(r):
   u=urlsplit(r.request.url)
   if u.netloc!=urlsplit(base).netloc:
    outside.append(u.path);return r.abort()
   if u.path.startswith('/api/share-links/') and u.path.endswith('/comments'):
    history_reads.append(u.path)
    if history_fail:
     history_fail.pop()
     return r.fulfill(status=503,json={'error':'Loopback retry setup only'})
   if u.path.startswith('/api/share/') and u.path.endswith('/comments') and r.request.method=='GET' and inline_probe and isinstance(inline_probe[0],str):
    kind=inline_probe.pop(0)
    if kind=='unsupported':
     return r.fulfill(status=404,json={'error':'Not Found'})
    if kind=='delay':
     actual_response=r.fetch()
     assert actual_response.ok
     inline_probe.append((r,actual_response))
     return
   if u.path.startswith('/api/'):
    return r.continue_()
   f=ROOT/(u.path.strip('/') or 'index.html')
   return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route)
  page=c.new_page()
  def record_error(e):
   # The browser harness probes serviceWorker in the isolated sandbox preview.
   # This exact anonymous diagnostic occurs even with standard worker settings.
   # Any application source frame or other browser error still fails the test.
   if (str(e)=="Failed to read the 'serviceWorker' property from 'Navigator': Service worker is disabled because the context is sandboxed and lacks the 'allow-same-origin' flag."
       and (e.stack or '').splitlines()[1:]==['    at <anonymous>:3:15','    at <anonymous>:5:7']):
    sandbox_diagnostics.append(str(e))
   else:errors.append((str(e),e.stack))
  page.on('pageerror',record_error)
  return page

 def act(button):
  if width<761:button.tap()
  else:button.press('Enter')

 def section(page,target):
  page.goto(base+'/#'+target)
  nav=page.locator('#entry-continue')
  if nav.is_visible():act(nav)
  expect(page.locator('#s-'+target)).to_be_visible()

 def status(post_id):
  with sqlite3.connect(db) as con:
   return con.execute('select status,approved_by from posts where id=?',(post_id,)).fetchone()

 def visible_share(page,caption):
  row=page.locator('#posts .item').filter(has_text=caption)
  expect(row).to_have_count(1)
  act(row.get_by_role('button',name='More',exact=True))
  act(row.get_by_role('menuitem',name='Share with client',exact=True))
  expect(page.locator('#ask-msg')).to_contain_text('will not schedule or publish')
  act(page.locator('#ask-ok'))
  dialog=page.locator('#share-created')
  expect(dialog).to_be_visible()
  text=dialog.locator('input')
  expect(text).not_to_have_value('')
  link=text.input_value()
  assert 'share' in parse_qs(urlsplit(link).query)
  act(dialog.get_by_role('button',name='Done'))
  expect(text).to_have_value('')
  return link

 try:
  e=make('editor')
  section(e,'composer')
  expect(e.locator('#p-workspace')).to_contain_text('Fictional review studio')
  e.locator('#p-workspace').select_option(str(ws))
  e.locator('#p-account').select_option('@fixture_studio')
  e.locator('#p-text').fill(ORIGINAL)
  e.locator('#p-date').fill(STAMP)
  e.locator('#p-time').fill('15:00')
  e.locator('#p-status').select_option('review')
  assert e.locator('#p-status option[value=ready]').evaluate('(x)=>x.disabled')
  act(e.locator('#add-post-btn'))
  expect(e.locator('#toast')).to_contain_text('Team post saved')
  with sqlite3.connect(db) as con:
   post_id=con.execute('select id from posts where workspace_id=? and text=?',(ws,ORIGINAL)).fetchone()[0]
  assert status(post_id)==('review',None)
  section(e,'queue')
  expect(e.locator('#posts .item').filter(has_text=ORIGINAL).get_by_role('button',name='Approve',exact=True)).to_have_count(0)

  a=make('admin')
  section(a,'queue')
  if a.locator('#share-refresh-row button').is_visible():act(a.locator('#share-refresh-row button'))
  print(width,'Editor action persisted, Admin can see exact post',flush=True)
  link=visible_share(a,ORIGINAL)
  client=make(inline_probe=["unsupported"])
  with client.expect_response(lambda res:res.url.endswith('/comments') and res.status==404):
   client.goto(link)
  dlg=client.locator('#share-dialog')
  expect(dlg).to_be_visible()
  expect(dlg.get_by_role('button',name='Post note',exact=True)).to_have_count(0)
  expect(dlg).to_contain_text(ORIGINAL)
  expect(dlg).not_to_contain_text(PRIVATE)
  assert not client.evaluate('localStorage.getItem("sm-backend")')
  client.locator('#share-comment').fill(APPROVAL)
  act(dlg.get_by_role('button',name='Approve',exact=True))
  expect(dlg.locator('#share-comments')).to_contain_text(APPROVAL)
  assert status(post_id)==('review',None)

  # Authorized admin decision changes only state; the same client link still works.
  section(a,'queue')
  if a.locator('#share-refresh-row button').is_visible():act(a.locator('#share-refresh-row button'))
  old_row=a.locator('#share-links-list .item').filter(has_text=ORIGINAL)
  expect(old_row).to_contain_text('1 client response, 1 new')
  expect(old_row).not_to_contain_text(APPROVAL)
  assert not history_reads
  old_id=old_row.get_attribute('data-review-link')
  history_fail.append(True)
  act(old_row.get_by_text('Review history',exact=True))
  expect(old_row).to_contain_text('Could not load this review history.')
  expect(old_row).to_contain_text('1 client response, 1 new')
  summary=old_row.locator('[data-review-history] summary')
  retry=old_row.get_by_role('button',name='Try again')
  summary.focus()
  a.keyboard.press('Tab')
  expect(retry).to_be_focused()
  history_fail.append(True)
  a.keyboard.press('Enter')
  expect(old_row).to_contain_text('Could not load this review history.')
  expect(old_row).to_contain_text('1 client response, 1 new')
  assert a.evaluate('document.activeElement.tagName')=='SUMMARY', (
   'Keyboard focus left the review after retry',a.evaluate('document.activeElement.tagName'))
  a.keyboard.press('Tab')
  expect(retry).to_be_focused()
  a.keyboard.press('Enter')
  expect(old_row).to_contain_text(APPROVAL)
  expect(summary).to_be_focused()
  expect(old_row.locator('[data-review-events] time')).to_have_count(1)
  assert old_row.locator('[data-review-events] time').get_attribute('datetime').endswith('Z')
  assert history_reads==[f'/api/share-links/{old_id}/comments']*3,history_reads
  expect(old_row).not_to_contain_text('1 new')
  act(old_row.get_by_text('Review history',exact=True))
  expect(old_row.locator('[data-review-events]')).to_be_empty()
  row=a.locator('#posts .item').filter(has_text=ORIGINAL)
  act(row.get_by_role('button',name='Approve',exact=True))
  act(a.locator('#ask-ok'))
  expect(row.locator('.badge.ready')).to_contain_text('Ready')
  state,approver=status(post_id)
  assert state=='ready' and approver
  client.reload();expect(dlg).to_contain_text('Queue status: Ready')
  expect(dlg).to_contain_text(APPROVAL)
  inline=dlg.locator('#share-inline-panel')
  expect(inline).to_be_visible()
  inline.get_by_role('textbox',name='Inline anchored comment').fill(INLINE)
  act(inline.get_by_role('button',name='Post note',exact=True))
  expect(inline).to_contain_text(INLINE)
  expect(inline.locator('blockquote')).to_contain_text(ORIGINAL)
  act(a.locator('#share-refresh-row button'))
  exact=a.locator(f'#share-links-list [data-review-link="{old_id}"]')
  read_before=len(history_reads)
  expect(exact).not_to_contain_text(INLINE)
  if os.getenv('OMNI_INLINE_HISTORY_BASELINE')=='1':
   expect(exact.locator('[data-review-count]')).to_have_text('1 client response')
   act(exact.get_by_text('Review history',exact=True))
   expect(exact).to_contain_text(APPROVAL)
   expect(exact).not_to_contain_text(INLINE)
   print(width,'BASELINE: guest inline note persisted but authorized Queue count/history omit it',flush=True)
   return
  expect(exact.locator('[data-review-count]')).to_have_text('2 client responses, 1 new')
  assert len(history_reads)==read_before
  act(exact.get_by_text('Review history',exact=True))
  notes=exact.locator('[data-review-inline]')
  expect(notes).to_contain_text(INLINE)
  expect(notes.locator('blockquote')).to_contain_text(ORIGINAL)
  expect(notes.locator('time')).to_have_count(1)
  expect(exact).to_contain_text(APPROVAL)
  expect(exact.locator('[data-review-count]')).to_have_text('2 client responses')
  assert history_reads[read_before:]==[f'/api/share-links/{old_id}/comments']
  assert status(post_id)==('ready',approver)
  act(exact.get_by_text('Review history',exact=True))
  expect(exact.locator('[data-review-events]')).to_be_empty()
  print(width,'PASS guest inline note and date visible in authorized history, counted once, draft/status untouched',flush=True)

  # Capture a real, current /comments response but delay delivery into another tab.
  pending=['delay']
  lagged=make(inline_probe=pending)
  lagged.goto(link,wait_until='domcontentloaded')
  lagged_dialog=lagged.locator('#share-dialog')
  expect(lagged_dialog).to_contain_text(ORIGINAL)
  lagged.wait_for_load_state('domcontentloaded')
  for _ in range(40):
   if pending and isinstance(pending[0],tuple):break
   lagged.wait_for_timeout(25)
  delayed,old_response=pending.pop(0)
  assert any(note['body']==INLINE for note in old_response.json()['comments'])

  # Snapshot was already open in the Client: a later correction cannot acquire its old feedback.
  act(row.get_by_role('button',name='Edit',exact=True))
  a.locator('#p-text').fill(UPDATED);a.locator('#p-status').select_option('review')
  act(a.locator('#add-post-btn'));expect(a.locator('#toast')).to_contain_text('Team post saved')
  assert status(post_id)==('review',None)
  q=make();q.goto(link);old=q.locator('#share-dialog')
  expect(old).to_be_visible()
  print(width,'Old link after edit:',old.locator('#share-sub').inner_text(),flush=True)
  assert 'Post changed' in old.locator('#share-sub').inner_text(),old.locator('#share-body').inner_text()
  expect(old).not_to_contain_text(UPDATED)
  expect(old).not_to_contain_text(APPROVAL)
  expect(old.get_by_role('button',name='Approve',exact=True)).to_have_count(0)
  inline.get_by_role('textbox',name='Inline anchored comment').fill(INLINE_DRAFT)
  client.locator('#share-comment').fill(CHANGES)
  act(dlg.get_by_role('button',name='Request changes',exact=True))
  expect(dlg).to_contain_text('Your feedback was not sent')
  expect(client.locator('#share-comment')).to_have_value(CHANGES)
  expect(client.locator('#share-comment')).to_have_attribute('readonly','')
  expect(dlg.get_by_role('button',name='Post note',exact=True)).to_have_count(0)
  expect(dlg).not_to_contain_text(ORIGINAL)
  expect(dlg).not_to_contain_text(INLINE)
  expect(dlg.get_by_role('textbox',name='Unsent inline note')).to_have_value(INLINE_DRAFT)
  expect(dlg.get_by_role('textbox',name='Unsent inline note')).to_have_attribute('readonly','')
  expect(dlg.get_by_role('button',name='Approve',exact=True)).to_have_count(0)
  expect(dlg.get_by_role('button',name='Close',exact=True)).to_be_focused()
  act(dlg.get_by_role('button',name='Close',exact=True))
  expect(dlg.locator('#share-inline-unsent')).to_have_value('')
  lagged.locator('#share-comment').fill(CHANGES)
  act(lagged_dialog.get_by_role('button',name='Request changes',exact=True))
  expect(lagged_dialog).to_contain_text('Post changed after this link was created.')
  with lagged.expect_event('requestfinished',predicate=lambda req:req.url==delayed.request.url):
   delayed.fulfill(response=old_response)
  lagged.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
  expect(lagged_dialog.locator('#share-inline-panel')).to_have_count(0)
  expect(lagged_dialog).not_to_contain_text(INLINE)
  with sqlite3.connect(db) as con:
   assert con.execute('select count(*) from share_comments c join share_links s on s.id=c.share_id where s.post_id=?',(post_id,)).fetchone()[0]==1
  section(a,'queue')
  if a.locator('#share-refresh-row button').is_visible():act(a.locator('#share-refresh-row button'))
  history=a.locator(f'#share-links-list [data-review-link="{old_id}"]')
  expect(history).to_contain_text('Earlier version')
  act(history.get_by_text('Review history',exact=True))
  expect(history).to_contain_text(APPROVAL)
  expect(history.locator('[data-review-inline]')).to_contain_text(INLINE)
  expect(history).not_to_contain_text(UPDATED)

  current=visible_share(a,UPDATED)
  q.goto(current);expect(old).to_contain_text(UPDATED);expect(old).not_to_contain_text(APPROVAL)
  q.locator('#share-comment').fill(CHANGES)
  act(old.get_by_role('button',name='Request changes',exact=True))
  expect(old).to_contain_text(CHANGES)
  assert status(post_id)==('review',None)
  section(a,'queue');act(a.locator('#share-refresh-row button'));fresh=a.locator('#share-links-list .item').filter(has_text=UPDATED)
  expect(fresh).not_to_contain_text(CHANGES)
  fresh_id=fresh.get_attribute('data-review-link')
  reads_before=len(history_reads)
  act(history.get_by_text('Review history',exact=True))
  expect(history).to_contain_text(APPROVAL)
  act(fresh.get_by_text('Review history',exact=True))
  expect(fresh).to_contain_text(CHANGES)
  expect(history.locator('[data-review-events]')).to_be_empty()
  expect(fresh).not_to_contain_text(APPROVAL)
  expect(fresh).not_to_contain_text(INLINE)
  assert history_reads[reads_before:]==[f'/api/share-links/{old_id}/comments',f'/api/share-links/{fresh_id}/comments']
  assert a.evaluate('[innerWidth,document.documentElement.scrollWidth]')==[width,width]
  act(fresh.get_by_role('button',name='Revoke',exact=True))
  act(a.locator('#ask-ok'))
  expect(fresh).to_contain_text('Revoked')
  revoked_inline=old.locator('#share-inline-panel')
  revoked_inline.get_by_role('textbox',name='Inline anchored comment').fill(REVOKED_DRAFT)
  act(revoked_inline.get_by_role('button',name='Post note',exact=True))
  expect(old).to_contain_text('This link is no longer available')
  expect(old.get_by_role('button',name='Post note',exact=True)).to_have_count(0)
  expect(old.get_by_role('textbox',name='Unsent inline note')).to_have_value(REVOKED_DRAFT)
  expect(old.get_by_role('textbox',name='Unsent inline note')).to_have_attribute('readonly','')
  with sqlite3.connect(db) as con:
   assert con.execute('select count(*) from post_inline_comments where post_id=?',(post_id,)).fetchone()[0]==1
  q.reload();expect(old).to_contain_text('This link is no longer available')
  expect(old).not_to_contain_text(UPDATED)
  expect(old).not_to_contain_text(CHANGES)

  expired=visible_share(a,UPDATED)
  with sqlite3.connect(db) as con:
   con.execute("update share_links set expires_at='2000-01-01T00:00:00Z' where id=(select max(id) from share_links where post_id=?)",(post_id,))
  q.goto(expired);expect(old).to_contain_text('This link is no longer available')
  expect(old).not_to_contain_text(UPDATED)
  expect(old.get_by_role('button',name='Approve',exact=True)).to_have_count(0)
  assert q.evaluate('[innerWidth,document.documentElement.scrollWidth]')==[width,width]

  # Make this operator a viewer after the list was loaded. The real API now
  # denies this exact link, removing its stale content, not the operator's place.
  visible_history=a.locator(f'#share-links-list [data-review-link="{old_id}"]')
  expect(visible_history).to_contain_text('Earlier version')
  with sqlite3.connect(db) as con:
   con.execute('update workspace_members set role=? where workspace_id=? and email=?',
               ('viewer',ws,emails['admin']))
  lost_summary=visible_history.locator('[data-review-history] summary')
  lost_summary.focus()
  with a.expect_response(lambda res:res.url.endswith(f'/api/share-links/{old_id}/comments') and res.status==404):
   a.keyboard.press('Enter')
  unavailable=visible_history.get_by_role('status')
  expect(unavailable).to_contain_text('This review is no longer available to this account')
  expect(unavailable).to_be_focused()
  expect(visible_history.locator('[data-review-history], [data-review-inline], [data-act="revokeShareLink"]')).to_have_count(0)
  expect(visible_history).not_to_contain_text(APPROVAL)
  expect(visible_history).not_to_contain_text(INLINE)
  print(width,'PASS keyboard can retry the same history and focus stays local after loss of access',flush=True)
  assert not outside and not errors,(outside,errors)
  print(width,len(sandbox_diagnostics),'sandbox-only browser diagnostics; no app page errors',flush=True)
  print(width,'PASS real Editor → Admin → anonymous client, history, standard-only legacy fallback, stale inline response cleanup, changed/fresh/revoked/expired links, no outbound network',flush=True)
 finally:
  for c in contexts:c.close()

if __name__=='__main__':
 with tempfile.TemporaryDirectory(prefix='omni-review-version-') as scratch, sync_playwright() as pw:
  database=Path(scratch)/'test.sqlite3'
  with subprocess.Popen(['node','-e',SERVER,str(database)],cwd=ROOT,stdout=subprocess.PIPE,text=True,env={**os.environ,'OMNI_QUIET_LOG':'1'}) as server:
   try:
    port=int(server.stdout.readline().strip())
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
    widths=(390,) if os.getenv('OMNI_INLINE_HISTORY_BASELINE')=='1' else (320,390,1440)
    for w in widths:run(b,'http://127.0.0.1:'+str(port),database,w)
    b.close()
   finally:server.terminate()
