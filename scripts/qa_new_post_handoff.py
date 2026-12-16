"""New post must not point Save changes at an existing queued post."""
import json,os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect,sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HOST='omnisocial.test'
ORIGINAL={'id':8021,'platform':'Instagram','account':'@fixture_editor','text':'Original queued caption','status':'draft','comment':'Original first comment','date':'2028-01-23','time':'16:20','timezone':'Europe/London','post_type':'reel','recycle':7}
DRAFT={'platform':'Instagram','account':'@fixture_editor','text':'Separate unscheduled draft','comment':'My separate first comment','status':'draft','savedAt':1797422400000}
BODY='A newly queued caption'
SEED={'sm-accounts-list':[{'name':'Instagram','user':'@fixture_editor'},{'name':'TikTok','user':'@fixture_tiktok'}],'sm-posts':[ORIGINAL]}

def exercise(browser,width):
 touch=width==320
 ctx=browser.new_context(viewport={'width':width,'height':860},is_mobile=touch,has_touch=touch,service_workers='block',reduced_motion='reduce')
 ctx.set_default_timeout(4500)
 traffic=[]
 def route(r):
  u=urlsplit(r.request.url)
  if u.netloc!=HOST or u.path.startswith('/api/'):
   traffic.append(r.request.url);return r.abort()
  f=ROOT/(u.path.strip('/') or 'index.html')
  return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
 ctx.route('**/*',route)
 ctx.add_init_script('if(window===top)for(const [k,v] of Object.entries('+json.dumps(SEED)+'))if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v))')
 p=ctx.new_page();l=p.locator
 p.goto('http://'+HOST+'/#dashboard')
 if l('#entry-manual').is_visible():l('#entry-manual').click()
 caption=l('#p-text')
 draft=lambda:p.evaluate('localStorage.getItem("sm-composer-draft-v2")')
 posts=lambda:p.evaluate('localStorage.getItem("sm-posts")')
 def hit(el):
  if touch:el.tap()
  else:el.press('Enter')
 def go(name):
  hit(l(('#bottomnav' if touch else '#nav')+f' [data-s="{name}"]'))
  expect(l('#s-'+name)).to_be_visible()
 def edit():
  go('queue')
  hit(l('#posts [data-post-id="8021"]').get_by_role('button',name='Edit',exact=True))
  expect(caption).to_have_value(ORIGINAL['text'])
  expect(l('#cancel-edit')).to_be_visible()
  expect(l('#p-date')).to_have_value(ORIGINAL['date'])
  expect(l('#p-time')).to_have_value(ORIGINAL['time'])
  expect(l('#p-tz')).to_have_value(ORIGINAL['timezone'])
  expect(l('#p-type')).to_have_value(ORIGINAL['post_type'])
  expect(l('#p-recycle')).to_have_value(str(ORIGINAL['recycle']))
  expect(l('#add-post-btn')).to_have_text('Save changes')
 guard=l('#ask-dialog')
 def new(section,with_draft=False):
  label='Continue draft' if section=='dashboard' and with_draft else 'New post'
  hit(l('#s-'+section).get_by_role('button',name=label,exact=True))
 # Empty case: do not carry the edited post's destination into the new form.
 go('composer')
 l('#p-platform').select_option('TikTok')
 l('#p-account').select_option('@fixture_tiktok')
 original_zone=l('#p-tz').input_value()
 edit();go('dashboard')
 raw_original=posts()
 new('dashboard')
 assert guard.is_visible(), (width,p.url,l('#add-post-btn').inner_text(),'New post silently reopened the existing edit')
 expect(l('#ask-cancel')).to_be_focused()
 hit(l('#ask-ok'))
 expect(l('#s-composer')).to_be_visible()
 expect(l('#cancel-edit')).to_be_hidden()
 expect(caption).to_have_value('')
 expect(l('#p-platform')).to_have_value('TikTok')
 expect(l('#p-account')).to_have_value('@fixture_tiktok')
 for selector,value in (('#p-date',''),('#p-time',''),('#p-tz',original_zone),('#p-type','post'),('#p-recycle','0')):
  expect(l(selector)).to_have_value(value)
 expect(caption).to_be_focused()
 assert draft() is None and posts()==raw_original
 # Put personal work in the independent Composer draft through real controls.
 l('#p-platform').select_option('Instagram')
 l('#p-account').select_option('@fixture_editor')
 caption.fill(DRAFT['text'])
 l('#p-comment').fill(DRAFT['comment'])
 separate=draft()
 assert json.loads(separate)['comment']==DRAFT['comment']
 for section in ('dashboard','queue','calendar'):
  edit()
  caption.fill('Unsaved edit, not a new post')
  go(section);new(section,with_draft=True)
  expect(guard).to_be_visible()
  expect(l('#ask-msg')).to_contain_text('Your separate draft will open')
  expect(l('#ask-cancel')).to_be_focused()
  hit(l('#ask-cancel'))
  expect(l('#s-'+section)).to_be_visible()
  go('composer')
  expect(caption).to_have_value('Unsaved edit, not a new post')
  expect(l('#add-post-btn')).to_have_text('Save changes')
  go(section);new(section,with_draft=True)
  expect(guard).to_be_visible()
  hit(l('#ask-ok'))
  expect(l('#s-composer')).to_be_visible()
  expect(caption).to_have_value(DRAFT['text'])
  expect(l('#p-comment')).to_have_value(DRAFT['comment'])
  expect(caption).to_be_focused()
  expect(l('#cancel-edit')).to_be_hidden()
  expect(l('#add-post-btn')).to_have_text('Add to queue')
  assert posts()==raw_original and draft()==separate
  assert p.evaluate('[innerWidth,document.documentElement.scrollWidth]')==[width,width]
 caption.fill(BODY)
 hit(l('#add-post-btn'))
 expect(l('#toast')).to_contain_text('Added to queue')
 go('queue');p.reload()
 expect(l('#posts [data-post-id="8021"]')).to_contain_text(ORIGINAL['text'])
 expect(l('#posts .item').filter(has_text=BODY)).to_have_count(1)
 saved=json.loads(posts())
 assert len(saved)==2
 after=next(x for x in saved if x['id']==8021)
 for key in ('comment','date','time','timezone','post_type','recycle','account'):
  assert after[key]==ORIGINAL[key],(key,after[key],ORIGINAL[key])
 created=next(x for x in saved if x['id']!=8021)
 assert created['date']==created['time']=='' and created['post_type']=='post' and created['timezone']==original_zone
 assert not traffic,traffic
 print(width,'PASS New post from Overview, Queue and Calendar, preserves edit on Cancel, restores separate draft without a write, creates a second record, retains original after reload',flush=True)
 ctx.close()

if __name__=='__main__':
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
  for width in (320,1440):exercise(b,width)
  b.close()
