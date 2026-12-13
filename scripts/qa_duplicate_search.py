"""Search must distinguish drafts with identical prefixes without changing record identity."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import json,os
root=Path(__file__).resolve().parents[1];URL='http://localhost:8836/'
seed={'sm-accounts-list':[dict(name='Instagram — Twin account',user=h,url='https://example.invalid/'+h[1:],color='#123456') for h in ('@fixture_alpha','@fixture_beta')],'sm-posts':[dict(id=88,platform='Instagram',account='@fixture_alpha',text='Synthetic exact navigation caption',status='draft')]}
prefix="Synthetic editorial status update for the upcoming quarterly planning review"
seed["sm-posts"]=[dict(id=880+i,platform="Instagram",account="@fixture_alpha",text=prefix+" "+suffix,status="draft") for i,suffix in enumerate(("version CHERRYTREE","version FIGTREE"))]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  c=b.new_context(viewport={'width':w,'height':880},is_mobile=w<761,has_touch=w<1000,service_workers='block');c.set_default_timeout(4500)
  c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+'))if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v))')
  external=[];wa=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc=='localhost:4000' and u.path=='/ready':wa.append(u.path);return r.abort()
   if u.netloc!='localhost:8836':external.append(r.request.url);return r.abort()
   f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route)
  p=c.new_page();p.goto(URL+'#dashboard');l=p.locator
  def go_search(q):
   l('#cmd-open').click();expect(l('#cmd-input')).to_be_focused();l('#cmd-input').fill(q)
  go_search('synthetic editorial status')
  opts=l('#cmd-list [role=option]')
  expect(opts).to_have_count(2)
  texts=opts.all_inner_texts()
  assert texts[0]!=texts[1],texts
  expect(opts.filter(has_text='CHERRYTREE')).to_contain_text('@fixture_alpha')
  expect(opts.filter(has_text='FIGTREE')).to_contain_text('@fixture_alpha')
  l('#cmd-input').press('Escape');expect(l('#cmd')).to_be_hidden();expect(l('#cmd-open')).to_be_focused()
  go_search('synthetic editorial status');opts.filter(has_text='FIGTREE').click()
  expect(l('#p-text')).to_have_value(prefix+' version FIGTREE');l('#cancel-edit').click()
  go_search('synthetic editorial status');opts.filter(has_text='CHERRYTREE').click()
  expect(l('#p-text')).to_have_value(prefix+' version CHERRYTREE')
  l('#cancel-edit').click()
  go_search('fixture_beta');expect(opts).to_have_count(1);opts.first.click()
  expect(l('#acc-search')).to_have_value('@fixture_beta');expect(l('#acc-search')).to_be_focused();expect(l('#accounts-list .item')).to_have_count(1)
  go_search('fixture_alpha');account=opts.filter(has_text='Account');account.filter(has_text='Twin account').click()
  expect(l('#acc-search')).to_have_value('@fixture_alpha');expect(l('#accounts-list .item')).to_have_count(1)
  go_search('does not exist zf3x');expect(opts).to_have_count(0);assert l('#cmd-input').get_attribute('aria-activedescendant') is None
  l('#cmd-input').press('Enter');expect(l('#cmd')).to_be_visible()
  l('#cmd-input').fill('fixture_beta');expect(opts).to_have_count(1);l('#cmd-input').press('Enter')
  expect(l('#acc-search')).to_have_value('@fixture_beta');expect(l('#accounts-list .item')).to_have_count(1);assert not external,external
  print(w,'duplicate caption prefixes distinguished; both exact drafts, exact account, Escape and no-match passed',flush=True)
