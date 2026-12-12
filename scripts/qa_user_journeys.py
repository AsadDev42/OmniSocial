from playwright.sync_api import sync_playwright, expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import date, timedelta
import json
import os

# Run with Python Playwright and a Chromium installation; no real accounts are used.
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 def new(width,root=root,seed=None):
  c=b.new_context(viewport={'width':width,'height':900},service_workers='block')
  def assets(route):
   url=urlparse(route.request.url)
   if url.netloc!='localhost:8794':return route.abort()
   f=root/(url.path.strip('/') or 'index.html')
   if f.is_file():route.fulfill(path=f)
   else:route.fulfill(status=404,body='')
  c.route('**/*',assets)
  if seed:c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) localStorage.setItem(k,JSON.stringify(v))')
  p=c.new_page()
  p.set_default_timeout(4500)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  return c,p,errors
 for width in [1440,390,320]:
  c,p,errors=new(width)
  p.goto('http://localhost:8794/#composer',wait_until='load')
  expect(p.locator('#p-text')).to_be_visible()
  p.locator('#p-text').fill('Sample publication for handoff')
  p.locator('#p-add-employee').click()
  expect(p.locator('#emp-dialog')).to_be_visible()
  expect(p.locator('#emp-name')).to_be_focused()
  assert p.locator('#emp-dialog').evaluate('(e)=>e.scrollWidth <= e.clientWidth + 1')
  p.locator('#emp-save').click()
  expect(p.locator('#emp-error')).to_be_visible()
  expect(p.locator('#emp-name')).to_have_attribute('aria-invalid','true')
  p.locator('#emp-name').fill('نور عزیز')
  p.locator('#emp-email').fill('editor@example.invalid')
  p.locator('#emp-save').click()
  expect(p.locator('#emp-dialog')).to_be_hidden()
  expect(p.locator('#p-assignee option:checked')).to_have_text('نور عزیز')
  assert p.locator('#p-text').input_value()=='Sample publication for handoff'
  p.reload(wait_until='load')
  expect(p.locator('#p-assignee option:checked')).to_have_text('نور عزیز')
  assert p.locator('#p-text').input_value()=='Sample publication for handoff'
  p.locator('#add-post-btn').click()
  p.goto('http://localhost:8794/#queue')
  expect(p.locator('#posts')).to_contain_text('Sample publication for handoff')
  expect(p.locator('#posts .assignee')).to_have_text('نور عزیز')
  p.goto('http://localhost:8794/#team')
  expect(p.locator('#emp-list')).to_contain_text('editor@example.invalid')
  p.locator('#emp-list [data-act=editEmployee]').click()
  expect(p.locator('#emp-email')).to_have_value('editor@example.invalid')
  p.locator('#emp-email').fill('second@example.invalid')
  p.locator('#emp-name').fill('Temporary name')
  p.keyboard.press('Escape')
  expect(p.locator('#emp-list')).to_contain_text('editor@example.invalid')
  p.locator('#emp-list [data-act=editEmployee]').click()
  p.locator('#emp-email').fill('second@example.invalid')
  p.locator('#emp-save').click()
  expect(p.locator('#emp-list')).to_contain_text('second@example.invalid')
  p.locator('#emp-list [data-act=filterByEmployee]').click()
  expect(p.locator('#posts .assignee')).to_have_text('نور عزیز')
  assert not errors, errors
  print('PASS employee add, validate, handoff, reload, queue, edit and cancel',width,flush=True)
  c.close()
 day=(date.today()+timedelta(days=2)).isoformat()
 outside=(date.today()+timedelta(days=3)).isoformat()
 posts=[dict(id=100+i,text='Same day task '+str(i),platform='Instagram',date=day,status='draft',time='10:00') for i in range(4)]
 posts.append(dict(id=200,text='Caption mentions '+day,platform='Instagram',date=outside,status='draft',time='10:00'))
 seed={'sm-posts':posts,'sm-employees':[dict(id=420,name='Employee One',role='editor'),dict(id=421,name='Employee Two',role='editor')],'sm-assign':{'100':420,'200':420}}
 c,p,errors=new(1440,root,seed)
 p.goto('http://localhost:8794/#queue',wait_until='load')
 p.locator('#q-assignee').select_option('420')
 p.locator('#nav [data-s=calendar]').click()
 p.locator('[data-act=openQueueDay]').click()
 rows=p.locator('#posts .item[data-post-id]')
 assert sorted(rows.evaluate_all('(rows)=>rows.map(e=>e.dataset.postId)'))==['100','101','102','103']
 p.locator('#q-date-clear').click()
 expect(rows).to_have_count(5)
 p.locator('#nav [data-s=calendar]').click()
 p.locator('[data-act=openCalPost][data-post-id="100"]').click()
 expect(p.locator('#p-text')).to_have_value('Same day task 0')
 p.locator('#nav [data-s=calendar]').click()
 p.locator('[data-act=openCalPost][data-post-id="100"]').focus()
 p.keyboard.press('Enter')
 expect(p.locator('#p-text')).to_be_visible()
 expect(p.locator('#p-text')).to_have_value('Same day task 0')
 assert not errors, errors
 print('PASS exact date and clear; existing post opens with mouse and keyboard',flush=True)
 c.close()
 c,p,errors=new(1440,root,{'sm-custom-accounts':[{'name':'Instagram','user':'@qa.omni','url':'','color':'#888888'}]})
 p.goto('http://localhost:8794/#composer',wait_until='load')
 expect(p.locator('#p-account option[value="@qa.omni"]')).to_have_count(1)
 p.reload(wait_until='load')
 expect(p.locator('#p-account option[value="@qa.omni"]')).to_have_count(1)
 assert not errors, errors
 c.close()
 print('PASS saved account available in Composer on fresh load and reload',flush=True)
 for width in (320,390):
  c,p,errors=new(width,root,seed)
  for section in ('queue','accounts'):
   p.goto('http://localhost:8794/#'+section,wait_until='load')
   expect(p.locator('#s-'+section)).to_be_visible()
   assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (width,section)
  assert not errors,errors
  c.close()
  print('PASS Queue and Accounts fit the mobile viewport',width,flush=True)
