from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
from io import BytesIO
from PIL import Image
import json,base64,os
root=Path(__file__).resolve().parents[1];base='http://localhost:8794/'
f=BytesIO();Image.new('RGB',(32,24),'green').save(f,format='PNG');png=f.getvalue();jpeg='data:image/png;base64,'+base64.b64encode(png).decode()
def row(i,text,account='@qa_manual',status='ready',date='2026-12-14',**kw):
 return dict(id=i,platform='X (Twitter)' if i==101 else 'Instagram',date=date,time='08:30',account=account,status=status,text=text,**kw)
postA=row(101,'Base test caption shared with no service',variants={'X (Twitter)':'Exact X caption with link https://example.com/path'},comment='Exact first comment #fixture',media=jpeg,recycle=7)
rows=[postA,
 row(102,'A future manual fixture',account='@qa_other',date='2026-12-20'),
 row(103,'A removed account manual fixture',account='@removed_fixture'),
 row(104,'A missing account manual fixture',account=''),
 row(105,'A plain draft manual fixture',account='@qa_other',status='draft',media='https://example.com/media'),
 row(106,'A plain review manual fixture',account='@qa_other',status='review'),
 row(107,'A second copy needs no markup',account='@qa_other',status='ready'),
]
common=dict()
common['sm-posts']=rows
common['sm-custom-accounts']=[
 dict(name='X (Twitter)',user='@qa_manual',url='https://x.com/qa_manual',color='#888888'),
 dict(name='Instagram',user='@qa_other',url='https://www.instagram.com/qa_other/',color='#555555')]
def setup(b,w,backend=False):
 c=b.new_context(viewport={'width':w,'height':930},is_mobile=w==390,has_touch=w==390,service_workers='block',accept_downloads=True)
 c.grant_permissions(['clipboard-read','clipboard-write'])
 calls=[]
 def route(r):
  u=urlparse(r.request.url);f=root/(u.path.strip('/') or 'index.html')
  if u.netloc!='localhost:8794':return r.abort()
  if u.path.startswith('/api/'):
   calls.append((r.request.method,u.path));assert r.request.method=='GET'
   if not backend:return r.fulfill(status=401,json={})
   return r.fulfill(json={'workspaces':[],'queue':[],'posts':[],'connections':[]})
  return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
 seed=dict(common)
 if backend:seed['sm-backend']={'url':base.rstrip('/'),'token':'synthetic-only','email':'owner@example.invalid'}
 c.route('**/*',route);c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));')
 p=c.new_page();p.set_default_timeout(4500);p.clock.set_fixed_time(datetime(2026,12,15,12,tzinfo=timezone.utc));p.goto(base+'#queue',wait_until='load')
 return c,p,calls
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (1440,390):
  c,p,calls=setup(b,w);L=p.locator
  card=lambda x:L(f'#posts .item[data-post-id="{x}"]')
  navbase='#nav' if w==1440 else '#bottomnav'
  expect(card(101).get_by_role('link',name='Open account')).to_have_attribute('href','https://x.com/qa_manual')
  expect(card(102).get_by_role('link',name='Open account')).to_have_attribute('href','https://www.instagram.com/qa_other/')
  expect(card(105).get_by_role('link',name='Open media link')).to_have_attribute('href','https://example.com/media')
  card(101).get_by_role('button',name='Copy caption',exact=True).click()
  assert p.evaluate('navigator.clipboard.readText()')==postA['variants']['X (Twitter)']
  card(101).get_by_role('button',name='Copy first comment',exact=True).click()
  assert p.evaluate('navigator.clipboard.readText()')==postA['comment']
  with p.expect_download() as out:card(101).get_by_role('button',name='Download media').click()
  assert out.value.path().read_bytes()==png
  print(w,'PASS exact platform/account links, clipboard variant/full comment, media link and local PNG bytes',flush=True)
  def open_mark(id):card(id).get_by_role('button',name='Mark as posted',exact=True).click()
  open_mark(101);expect(L('#ask-msg')).to_contain_text('already been published on X (Twitter) (@qa_manual)')
  expect(L('#ask-msg')).to_contain_text('only records the status in OmniSocial');expect(L('#ask-cancel')).to_be_focused()
  p.keyboard.press('Enter');expect(card(101).locator('.badge.ready')).to_have_text('Ready')
  open_mark(101);L('#ask-ok').click();expect(card(101).locator('.badge.posted')).to_have_text('Posted · recorded locally')
  expect(L('#toast').get_by_role('button',name='Undo')).to_be_visible()
  copies=lambda :p.evaluate("JSON.parse(localStorage.getItem('sm-posts')).filter(p=>p.text==='Base test caption shared with no service'&&p.status==='draft').length")
  assert copies()==1
  L('#toast').get_by_role('button',name='Undo').click();expect(card(101).locator('.badge.ready')).to_have_text('Ready');assert copies()==0
  open_mark(101);L('#ask-ok').click();p.reload(wait_until='load')
  expect(card(101).locator('.badge.posted')).to_have_text('Posted · recorded locally');assert copies()==1
  card(101).get_by_text('History',exact=False).first.click()
  expect(card(101)).to_contain_text('Publication recorded manually')
  print(w,'PASS safe default cancel, explicit confirmation, one repeat, Undo, reload/history; final label only',card(101).locator('.badge.posted').inner_text(),flush=True)
  open_mark(102);expect(L('#toast')).to_contain_text('future date');expect(L('#ask-dialog')).not_to_be_visible();expect(card(102).locator('.badge.ready')).to_have_text('Ready')
  for id in [103,104]:
   expect(card(id).get_by_role('link',name='Open account')).to_have_count(0);expect(card(id)).to_contain_text('No exact profile link saved')
   open_mark(id);expect(L('#ask-dialog')).not_to_be_visible()
   expect(L('#toast')).to_contain_text('Choose an available account in Edit')
   expect(card(id).locator('.badge.ready')).to_have_text('Ready')
  for id in [102,103,104,105,106,107]:card(id).get_by_role('checkbox').check()
  bulk=L('#bulkbar').get_by_role('button',name='Mark posted',exact=True)
  bulk.click()
  expect(L('#ask-msg')).to_contain_text('This only records status in OmniSocial')
  expect(L('#ask-msg')).to_contain_text('Instagram (@qa_other)')
  expect(L('#ask-msg')).to_contain_text('5 posts skipped')
  expect(L('#ask-cancel')).to_be_focused()
  p.keyboard.press('Enter')
  expect(card(107).locator('.badge.ready')).to_have_text('Ready')
  bulk.click();L('#ask-ok').click()
  expect(card(107).locator('.badge.posted')).to_have_text('Posted · recorded locally')
  for id in [102,103,104]:expect(card(id).locator('.badge.ready')).to_have_text('Ready')
  expect(card(105).locator('.badge.draft')).to_have_text('Draft')
  expect(card(106).locator('.badge.review')).to_be_visible()
  L('#toast').get_by_role('button',name='Undo').click()
  expect(card(107).locator('.badge.ready')).to_have_text('Ready')
  print(w,'PASS bulk scope, explicit confirmation, excluded rows and Undo',flush=True)
  assert not calls
  c.close()
  c,p,calls=setup(b,w);L=p.locator
  if w==1440:L('#nav [data-s=accounts]').click()
  else:L('#more-open').click();L('#more-sheet').get_by_role('button',name='Accounts',exact=True).click()
  L('#accounts-list .item').filter(has_text='@qa_manual').get_by_role('button',name='Edit',exact=True).click()
  expect(L('#ask-msg')).to_have_text('Account name');L('#ask-ok').click()
  expect(L('#ask-msg')).to_contain_text('Handle');L('#ask-ok').click()
  expect(L('#ask-msg')).to_contain_text('Exact HTTPS profile URL')
  L('#ask-input').fill('https://x.com/qa_wrong_fixture');L('#ask-ok').click()
  expect(L('#toast')).to_contain_text('profile URL must match')
  L(f'{navbase} [data-s=queue]').click()
  expect(card(101).get_by_role('link',name='Open account')).to_have_attribute('href','https://x.com/qa_manual')
  L(f'{navbase} [data-s=composer]').click()
  L('#p-account').select_option('@qa_other')
  L('#p-text').fill('A future manual fixture');L('#p-date').fill('2026-12-20');L('#p-time').fill('08:30');L('#p-status').select_option('ready');L('#add-post-btn').click()
  expect(L('#ask-msg')).to_contain_text('already queued for the same account')
  L('#ask-cancel').click();expect(L('#p-text')).to_have_value('A future manual fixture')
  assert p.evaluate("JSON.parse(localStorage.getItem('sm-posts')).filter(p=>p.text==='A future manual fixture').length")==1
  print(w,'PASS wrong X profile rejected and same-caption duplicate canceled',flush=True)
  c.close()
  c,p,calls=setup(b,w,True);L=p.locator
  L(f'{navbase} [data-s=dashboard]').click();L(f'{navbase} [data-s=queue]').click()
  print(w,'signed-in unresolved personal never-synced row actions',card(101).get_by_role('button').all_text_contents(),flush=True)
  expect(card(101).get_by_role('button',name='Copy first comment')).to_be_visible()
  expect(card(101).get_by_role('link',name='Open account')).to_have_attribute('href','https://x.com/qa_manual')
  assert all(m=='GET' for m,_ in calls)
  c.close()
