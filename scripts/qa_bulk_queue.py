from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import json, os
root=Path(__file__).resolve().parents[1]; URL='http://localhost:8818/'
post=lambda i,**kw:dict(dict(id=i,text=f'Unique QA {i:03}',platform='Instagram',account='@pixel_2tech',date='2027-01-03',time='19:00',timezone='UTC',status='draft',order=i),**kw)
seed=[post(i) for i in range(21,222)]+[post(20,text="Fixture synced item",server_id=3020)]+[post(1,text='Fixture select one main fallback',variants={'LinkedIn Page':'Fixture selected Page variant'},platform='LinkedIn Page',account='Pixel2Tech page'),post(2,text='Fixture second selection',account=''),post(3,text='Fixture Team item',workspace_id=11,workspace_name='Synthetic team',server_id=303),post(4,text='Fixture missing date',date=''),post(5,text='Fixture past status',date='2026-12-30'),post(6,text='Fixture long comment',comment='Z'*501,platform='Threads',account='@qa_threads')]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (320,390,1440):
  c=b.new_context(viewport={'width':w,'height':925},service_workers='block',is_mobile=w<500,has_touch=w<500)
  c.grant_permissions(['clipboard-read','clipboard-write']);c.add_init_script('if(!localStorage.getItem("sm-posts"))localStorage.setItem("sm-posts",'+repr(json.dumps(seed))+')')
  ext=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!='localhost:8818':ext.append(u.geturl());return r.abort()
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route);p=c.new_page();p.set_default_timeout(5000);p.clock.set_fixed_time(datetime(2026,12,31,22,tzinfo=timezone.utc));p.goto(URL+'#queue',wait_until='load');l=p.locator
  bar=l('#bulkbar'); toast=l('#toast')
  item=lambda i:l(f'#posts .item[data-post-id="{i}"]')
  pick=lambda i:item(i).get_by_role('checkbox',name='Select post')
  btn=lambda n:bar.get_by_role('button',name=n,exact=True)
  def read(id):return p.evaluate("id=>JSON.parse(localStorage.getItem('sm-posts')).find(p=>p.id===id)",id)
  def search(s):
   if w<500 and not l('#q-search').is_visible():l('#q-filter-toggle').click()
   l('#q-search').fill(s)
  pick(1).focus();p.keyboard.press('Space');expect(pick(1)).to_be_checked()
  expect(l('#q-count')).to_contain_text('Showing 200 of 208')
  l('#posts button[data-act=showMorePosts]').click();expect(item(221)).to_be_visible();pick(221).check()
  search('Page variant');expect(item(221)).to_have_count(0);expect(bar).to_contain_text('including 1 hidden')
  btn('Copy').click(); copy=p.evaluate('navigator.clipboard.readText()')
  assert 'Fixture selected Page variant' in copy and 'Unique QA 221' in copy and 'Fixture select one main fallback' not in copy
  assert 'LinkedIn Page · Pixel2Tech page' in copy
  print(w,'clipboard headers:',copy.splitlines()[0],'; toast:',toast.inner_text(),flush=True)
  overflow=p.evaluate('''() => ({page:document.documentElement.scrollWidth,view:innerWidth,wide:[...document.querySelectorAll("#bulkbar button")].some(b=>b.getBoundingClientRect().right>innerWidth)})''')
  assert overflow['page']==overflow['view'] and not overflow['wide'],overflow
  btn('Deselect hidden posts').click();expect(bar).to_contain_text('1 post selected'); assert 'hidden' not in bar.inner_text()
  expect(pick(1)).to_be_focused()
  print(w,'focus after deselect:',p.evaluate('document.activeElement.tagName + " " + document.activeElement.className'),flush=True)
  btn('Clear selection').click();expect(bar).to_be_hidden();expect(pick(1)).not_to_be_checked()
  search('Fixture');expect(item(3)).to_be_visible()
  for i in (1,2,3,4,5,6,20):pick(i).check()
  btn('Copy').click()
  exact=p.evaluate('navigator.clipboard.readText()')
  assert ('First comment: '+'Z'*501) in exact and 'No account selected' in exact
  btn('Mark ready').click()
  expect(toast).to_contain_text('1 post marked ready')
  for reason in ('missing date','first comment too long','missing or unavailable account','overdue','team post unchanged','synced; update each post individually'):
   expect(toast).to_contain_text(reason)
  assert read(1)['status']=='ready' and all(read(i)['status']=='draft' for i in (2,3,4,5,6,20))
  print(w,'bulk ready preserves overdue and missing destinations:',toast.inner_text(),flush=True)
  pick(1).check();pick(3).check();btn('Move to draft').click();expect(toast).to_contain_text('1 post marked draft'); assert read(1)['status']==read(3)['status']=='draft'
  pick(1).check();pick(2).check();pick(3).check();pick(20).check()
  search('Page variant'); expect(bar).to_contain_text('including 3 hidden');btn('Delete').click()
  expect(l('#ask-msg')).to_contain_text('includes 1 hidden');expect(l('#ask-msg')).to_contain_text('1 team post will stay on the server')
  expect(l('#ask-msg')).to_contain_text('1 synced post will stay unchanged')
  expect(l('#ask-cancel')).to_be_focused()
  expect(l('#ask-msg')).to_contain_text('Delete 2 posts?')
  print(w,'destructive modal default:',p.evaluate('document.activeElement.id'),l('#ask-msg').inner_text(),flush=True)
  p.keyboard.press('Enter');assert all(read(i) for i in (1,2,3));expect(bar).to_contain_text('4 posts selected')
  btn('Delete').click();l('#ask-ok').click();assert not read(1) and not read(2) and read(3) and read(20)
  toast.get_by_role('button',name='Undo').click();assert all(read(i) for i in (1,2,3))
  p.reload(wait_until='load');assert all(read(i) for i in (1,2,3))
  print(w,'PASS fit, selected-page copy, deselect/clear, team excluded, cancel, delete, Undo/reload',ext,flush=True)
  c.close()
