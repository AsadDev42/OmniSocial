"""Protect Personal draft updates made from another tab."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import os
root=Path(__file__).resolve().parents[1]
def assets(r):
 u=urlparse(r.request.url)
 if u.netloc!='localhost:8976':return r.abort()
 f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=['--no-sandbox'])
 for width in (390,1440):
  c=b.new_context(viewport={'width':width,'height':900},is_mobile=width==390,has_touch=width==390,service_workers='block')
  c.route('**/*',assets)
  t1=c.new_page();t1.goto('http://localhost:8976/#composer')
  t1.locator('#p-text').fill('Personal caption in work tab')
  t2=c.new_page()
  t2.on('dialog',lambda d:d.accept() if d.type=='beforeunload' else d.dismiss())
  t2.goto('http://localhost:8976/#composer')
  latest=lambda: t2.evaluate("JSON.parse(localStorage.getItem('sm-composer-draft-v2'))")
  comment='Different first comment from stale review tab'
  expect(t2.locator('#p-text')).to_have_value('Personal caption in work tab')
  expect(t2.locator('#draft-conflict')).to_be_hidden()
  t1.locator('#p-text').fill('Newer caption from work tab')
  expect(t2.locator('#draft-state')).to_contain_text('changed in another tab')
  t2.locator('#p-comment').fill(comment)
  assert latest()['text']=='Newer caption from work tab' and not latest()['comment']
  t2.reload()
  expect(t2.locator('#p-comment')).to_have_value(comment)
  expect(t2.locator('#p-text')).to_have_value('Personal caption in work tab')
  t2.locator('#add-post-btn').click()
  expect(t2.locator('#p-error')).to_contain_text('Resolve the draft')
  t2.locator('#keep-tab-draft').click()
  expect(t2.locator('#ask-cancel')).to_be_focused()
  t1.locator('#p-text').fill('Even newer caption while confirming')
  t2.locator('#ask-ok').click()
  expect(t2.locator('#toast')).to_contain_text('The saved draft changed again')
  assert latest()['text']=='Even newer caption while confirming'
  t2.locator('#load-latest-draft').click()
  expect(t2.locator('#p-text')).to_have_value('Even newer caption while confirming')
  expect(t2.locator('#p-comment')).to_have_value('')
  expect(t2.locator('#draft-conflict')).to_be_hidden()
  t1.locator('#p-text').fill('A fourth draft from work tab')
  t2.locator('#p-comment').fill('Explicitly retain this version')
  t2.locator('#keep-tab-draft').click()
  t2.locator('#ask-ok').click()
  assert latest()['text']=='Even newer caption while confirming'
  assert latest()['comment']=='Explicitly retain this version'
  expect(t2.locator('#draft-conflict')).to_be_hidden()
  print(width,'two tabs retain newer storage, preserve unsaved conflict across reload, reject stale confirmation and resolve either version',flush=True)
  c.close()
