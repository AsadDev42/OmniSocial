"""Keep accounts with the same handle isolated across platforms and existing drafts."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]; base='http://localhost:8997/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  c=b.new_context(viewport={'width':w,'height':900},service_workers='block',is_mobile=w==390,has_touch=w==390);c.set_default_timeout(4500)
  foreign=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!='localhost:8997':foreign.append(u.netloc);return r.abort()
   f=root/(u.path.strip('/') or 'index.html')
   return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route);p=c.new_page();l=p.locator
  def prompt(value=None,text=None):
   dia=l('#ask-dialog');expect(dia).to_be_visible()
   if text:expect(l('#ask-msg')).to_contain_text(text)
   if value is not None:
    if l('#ask-select').is_visible():l('#ask-select').select_option(value)
    else:l('#ask-input').fill(value)
   l('#ask-ok').click()
  username='@qa_same_different_social'
  p.goto(base+'#accounts')
  l('#add-account-btn').click()
  l('#qa-platform').select_option('Instagram')
  l('#qa-handle').fill(username)
  p.get_by_role('button',name='Save account',exact=True).click()
  row=l('#accounts-list .item').filter(has_text=username)
  expect(row).to_have_count(1)
  expect(row.get_by_role('link', name='Open')).to_have_attribute('href','https://www.instagram.com/qa_same_different_social/')
  p.goto(base+'#composer')
  l('#p-platform').select_option('Instagram')
  l('#p-account').select_option(username)
  l('#p-text').fill('IG draft for the exact QA twin account')
  l('#add-post-btn').click()
  expect(l('#toast')).to_contain_text('Added to queue')
  l('#composer-add-account').click()
  prompt('TikTok','platform')
  prompt(username,'Handle')
  expect(l('#p-platform')).to_have_value('TikTok')
  expect(l('#p-account')).to_have_value(username)
  l('#p-text').fill('TikTok draft for the exact QA twin account')
  p.reload();expect(l('#p-platform')).to_have_value('TikTok');expect(l('#p-account')).to_have_value(username)
  l('#add-post-btn').click();expect(l('#toast')).to_contain_text('Added to queue')
  p.goto(base+'#queue')
  for platform,word in [('Instagram','IG'),('TikTok','TikTok')]:
   q=l('#posts .item').filter(has_text=word+' draft for the exact QA twin account')
   expect(q).to_contain_text(platform+' — '+username)
   q.get_by_role('button',name='Edit',exact=True).click()
   expect(l('#p-platform')).to_have_value(platform)
   expect(l('#p-account')).to_have_value(username)
   l('#cancel-edit').click()
   p.goto(base+'#queue')
  p.goto(base+'#accounts')
  expect(row).to_have_count(2)
  r=row.filter(has_text='Instagram')
  r.get_by_role('button',name='Edit',exact=True).click()
  prompt('Identity check','Account name')
  prompt('@qa_renamed_instagram_only','Handle')
  prompt(None,'Exact HTTPS profile URL')
  expect(row).to_have_count(1);expect(row).to_contain_text('TikTok')
  p.reload();expect(row).to_have_count(1)
  p.goto(base+'#queue')
  q=l('#posts .item').filter(has_text='IG draft for the exact QA twin account')
  q.get_by_role('button',name='Edit',exact=True).click()
  expect(l('#p-account')).to_have_value(username)
  expect(l('#p-account option:checked')).to_contain_text('unavailable')
  expect(l('#p-platform')).to_have_value('Instagram')
  assert not foreign,foreign
  print(w,'same handle Instagram/TikTok separately saved and exact destinations persisted; same-platform rename does not reassign existing draft; no network')
  c.close()
