from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import json, os
root=Path(__file__).resolve().parents[1]; base='http://localhost:8794/'
def setup(b,w,seed=None):
 c=b.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,permissions=['clipboard-read','clipboard-write']); requests=[]
 def route(r):
  u=urlparse(r.request.url)
  if u.netloc!='localhost:8794':requests.append(u.netloc);return r.abort()
  f=root/(u.path.strip('/') or 'index.html')
  return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
 c.route('**/*',route)
 if seed:c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) if(!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(v));')
 p=c.new_page();p.set_default_timeout(5000);p.goto(base+'#inbox')
 expect(p.locator('#entry-context')).to_have_text('Inbox')
 p.locator('#entry-manual').click()
 return c,p,requests
def add(p,msg,sender=None,account=None):
 L=p.locator
 L('#in-platform').select_option('Instagram')
 if account is not None:L('#in-account').select_option(account)
 if sender is not None:L('#in-sender').fill(sender)
 L('#in-message').fill(msg)
 L("#s-inbox [data-act=addInbox]").evaluate("(el)=>el.scrollIntoView({block:'center',behavior:'instant'})")
 L('#s-inbox [data-act=addInbox]').click()
def row(p,msg):return p.locator('#inbox-list .item').filter(has_text=msg)
def read(p):return p.evaluate("JSON.parse(localStorage.getItem('sm-inbox')||'[]')")
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  c,p,_=setup(b,w);L=p.locator
  expect(L('#manual-inbox-title')).to_be_focused()
  expect(L('#s-inbox')).to_be_visible()
  expect(L('#inbox-list')).to_contain_text('empty')
  L('#in-platform').select_option('Instagram')
  expect(L('#in-account')).to_have_value('')
  add(p,'  ');expect(L('#toast')).to_contain_text('Enter the message')
  add(p,'Unknown recipient and sender','', '')
  expect(L('#toast')).to_contain_text('Choose the exact receiving account')
  expect(L('#in-account option')).to_have_count(1)
  assert not read(p)
  c.close()
  seed={'sm-accounts-list':[dict(name='Instagram — Synthetic Alpha',user='@alpha'),dict(name='Instagram — Synthetic Beta',user='@beta')]}
  c,p,requests=setup(b,w,seed);L=p.locator
  add(p,'Unknown sender','', '@alpha');expect(L('#toast')).to_contain_text('Enter the sender')
  assert not read(p)
  add(p,'Same synthetic incoming text','@same','@alpha')
  L('#in-type').select_option('comment')
  add(p,'Same synthetic incoming text','@same','@beta')
  assert len(read(p))==2 and {(x['account'],x['message_type']) for x in read(p)}=={('@alpha','dm'),('@beta','comment')}
  assert p.evaluate('document.documentElement.scrollWidth')==w
  a=row(p,'@alpha');bb=row(p,'@beta');expect(a).to_be_visible();expect(bb).to_be_visible()
  expect(a).to_contain_text('DM');expect(bb).to_contain_text('Comment')
  L('#in-account-filter').select_option('Instagram|beta');expect(a).to_have_count(0);expect(bb).to_be_visible()
  L('#in-account-filter').select_option('')
  L('#in-search').fill('zzz-missing');expect(L('#inbox-list')).to_contain_text('No results')
  L('#in-search').fill('')
  a.get_by_role('button',name='Mark read').click();expect(a.locator('.badge')).to_have_text('Read')
  a.get_by_role('button',name='Close',exact=True).click();expect(a.locator('.badge')).to_have_text('Closed')
  L('#in-filter').select_option('replied');expect(a).to_have_count(0)
  L('#in-filter').select_option('')
  text='Hello exact amount: £49 — see Friday?'
  bb.get_by_role('button',name='Write reply draft').click();L('#ask-input').fill(text);L('#ask-ok').click()
  expect(L('#toast')).to_contain_text('Reply draft saved. Nothing was sent.')
  expect(bb.locator('.badge')).to_have_text('Reply draft saved')
  bb.get_by_role('button',name='Copy reply').click()
  assert p.evaluate('navigator.clipboard.readText()')==text
  expect(bb.locator('.badge')).to_have_text('Reply draft saved')
  bb.get_by_role('button',name='Record as sent').click()
  expect(L('#ask-msg')).to_contain_text('Instagram (@beta)')
  expect(L('#ask-cancel')).to_be_focused();p.keyboard.press('Enter')
  expect(bb.locator('.badge')).to_have_text('Reply draft saved')
  bb.get_by_role('button',name='Close',exact=True).click()
  L('#in-filter').select_option('closed')
  bb.get_by_role('button',name='Record as sent').click();L('#ask-ok').click()
  expect(bb.locator('.badge')).to_have_text('Closed')
  expect(bb).to_contain_text('Reply recorded as sent')
  p.reload()
  L('#in-filter').select_option('closed')
  expect(bb.locator('.badge')).to_have_text('Closed')
  bb.get_by_role('button',name='Reopen').click();expect(bb).to_have_count(0)
  L('#in-filter').select_option('replied')
  expect(bb.locator('.badge')).to_have_text('Reply recorded')
  L('#in-filter').select_option('')
  expect(bb).to_contain_text('Reply recorded as sent')
  assert next(x for x in read(p) if x['account']=='@beta')['reply_confirmed']
  a.get_by_role('button',name='Change account').click();L('#ask-input').fill('@notSavedAnywhere');L('#ask-ok').click()
  expect(L('#toast')).to_contain_text('Choose an existing receiving account')
  expect(a).to_be_visible()
  p.reload();expect(bb).to_contain_text(text);expect(bb.locator('.badge')).to_have_text('Reply recorded')
  bb.get_by_role('button',name='Delete').click();expect(bb).to_have_count(0)
  L('#toast').get_by_role('button',name='Undo').click();expect(bb).to_be_visible()
  p.reload();expect(bb).to_be_visible()
  assert not requests
  p.goto(base+'#outreach')
  expect(L('#s-outreach [data-act=addInbox]')).to_have_count(0)
  expect(L('#s-inbox')).to_be_hidden()
  p.get_by_role('button',name='Go to manual inbox',exact=True).click()
  expect(p).to_have_url(base+'#inbox')
  expect(L('#manual-inbox-title')).to_be_focused()
  p.reload()
  expect(L('#manual-inbox-title')).to_be_focused()
  p.get_by_role('link',name='Go to workspace WhatsApp conversations').click()
  expect(p).to_have_url(base+'#whatsapp')
  expect(L('#wa-inbox-title')).to_be_visible()
  p.get_by_role('button',name='Go to Manual inbox',exact=True).click()
  expect(p).to_have_url(base+'#inbox')
  expect(L('#manual-inbox-title')).to_be_focused()
  p.go_back()
  expect(L('#wa-inbox-title')).to_be_visible()
  p.go_back()
  expect(L('#manual-inbox-title')).to_be_focused()
  # Only the existing loopback companion status probe may be attempted; all external requests are blocked above.
  assert set(requests) <= {'localhost:4000'}, requests
  print(w,'PASS account and sender required, DM/comment, isolated account filters, readable mobile actions, draft/copy/closed record and explicit reopen, reload and Undo',flush=True)
  c.close()
 b.close()
