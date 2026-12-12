from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlparse
from pathlib import Path
import json,os
root=Path(__file__).resolve().parents[1]; URL='http://localhost:8810/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  c=b.new_context(viewport={'width':w,'height':930},service_workers='block'); c.add_init_script('if(!localStorage.getItem("sm-backend")) localStorage.setItem("sm-backend",'+repr(json.dumps(dict(url=URL.rstrip('/'),token='fixture',email='editor@example.invalid')))+');')
  writes=[]; calls=[]
  def route(r):
   u=urlparse(r.request.url); m=r.request.method
   if u.netloc!='localhost:8810':return r.abort()
   if not u.path.startswith('/api/'):
    f=root/(u.path.strip('/') or 'index.html'); return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
   calls.append((m,u.path))
   if m=='POST':
    writes.append((u.path,r.request.post_data_json));return r.fulfill(json={'id':909,'workspace_id':11})
   ws={'id':11,'name':'Synthetic studio','role':'editor'}
   out={'workspaces':[ws]} if u.path=='/api/workspaces' else {'workspace':ws,'role':'editor','members':[]} if u.path.endswith('/members') else {'connections':[],'posts':[]}
   return r.fulfill(json=out)
  c.route('**/*',route); p=c.new_page();p.set_default_timeout(5000);p.goto(URL+'#composer',wait_until='load'); l=p.locator
  l('#p-text').fill('Synthetic editor caption')
  li=l('#cross-chips [data-cross="LinkedIn Profile"]');li.click()
  l('#p-workspace').select_option('11')
  expect(li).to_be_disabled()
  expect(l('#cross-hint')).to_contain_text('Team posts use one account at a time')
  l('#p-status').select_option('ready'); l('#p-date').fill('2026-12-31');l('#p-time').fill('16:00')
  l('#add-post-btn').click()
  expect(l('#p-error')).to_contain_text('Only an admin or owner can mark it ready')
  assert not writes
  l('#p-status').select_option('review');l('#add-post-btn').click()
  expect(l('#ask-msg')).to_contain_text('No side posts will be saved')
  l('#ask-cancel').click();assert not writes
  expect(li).to_have_attribute('aria-pressed','true')
  l('#add-post-btn').click();l('#ask-ok').click()
  expect(l('#toast')).to_contain_text('Team post saved')
  assert len(writes)==1 and writes[0][0]=='/api/posts' and writes[0][1]['status']=='review' and writes[0][1]['workspace_id']==11
  print(w,'fixture; editor Ready rejected, Review POST /api/posts main only:',writes[0][1]['platform'],'toast',l('#toast').inner_text(),'cross remained selected?',li.get_attribute('aria-pressed'),'all API calls:',calls)
  c.close()
