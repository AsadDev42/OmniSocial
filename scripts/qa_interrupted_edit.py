"""Verify that reopening or leaving an unsaved edit is never silent."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import os,json
root=Path(__file__).resolve().parents[1]; host='http://localhost:8978'
def route(r):
 u=urlparse(r.request.url)
 if u.netloc!='localhost:8978':return r.abort()
 f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=['--no-sandbox'])
 for w in (390,1440):
  c=b.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,service_workers='block')
  c.set_default_timeout(4500);c.route('**/*',route)
  p=c.new_page();p.goto(host+'/#composer');l=p.locator
  for caption in ['First recorded post','Second recorded post']:
   l('#p-text').fill(caption)
   l('#p-comment').fill('Saved first comment')
   l('#add-post-btn').click()
   expect(l('#toast')).to_contain_text('Added to queue')
  l('#p-text').fill('Independent unsaved new draft')
  l('#p-comment').fill('Independent comment')
  def queue():p.goto(host+'/#queue')
  def edit(term):l('#posts .item').filter(has_text=term).get_by_role('button',name='Edit',exact=True).click()
  queue();edit('First recorded post')
  l('#p-comment').fill('My unsaved corrections')
  queue();edit('First recorded post')
  expect(l('#p-comment')).to_have_value('My unsaved corrections')
  expect(l('#ask-dialog')).to_be_hidden()
  l('#p-text').fill('');l('#p-comment').fill('My other unsaved comment')
  queue();edit('Second recorded post')
  expect(l('#ask-msg')).to_contain_text('Unsaved changes')
  expect(l('#ask-cancel')).to_be_focused()
  l('#ask-cancel').click()
  p.goto(host+'/#composer')
  expect(l('#p-text')).to_have_value('')
  expect(l('#p-comment')).to_have_value('My other unsaved comment')
  queue();edit('Second recorded post')
  l('#ask-ok').click()
  expect(l('#p-text')).to_have_value('Second recorded post')
  l('#p-comment').fill('Unsaved comment before a hard reload')
  warnings=[]
  def accept_reload(dialog):
   warnings.append(dialog.type)
   dialog.accept()
  p.on('dialog',accept_reload)
  p.reload()
  assert warnings==['beforeunload'],warnings
  expect(l('#p-text')).to_have_value('Independent unsaved new draft')
  expect(l('#p-comment')).to_have_value('Independent comment')
  data=p.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
  assert len(data)==2 and set(x['text'] for x in data)=={'First recorded post','Second recorded post'}
  assert all(x['comment']=='Saved first comment' for x in data)
  print(w,'same post preserves edit; different post requires consent; reload preserves both saved posts and independent new draft',flush=True)
  c.close()
