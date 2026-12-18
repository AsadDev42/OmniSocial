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
  c=b.new_context(viewport={'width':width,'height':900})
  def assets(route):
   url=urlparse(route.request.url)
   if url.netloc!='localhost:8794':return route.abort()
   f=root/(url.path.strip('/') or 'index.html')
   if f.is_file():route.fulfill(path=f)
   else:route.fulfill(status=404,body='')
  c.route('**/*',assets)
  c.add_init_script("if(window===top)localStorage.setItem('sm-onboard-manual','1')")
  if seed:c.add_init_script('if(window===top)for(const [k,v] of Object.entries('+json.dumps(seed)+')) if(!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(v))')
  p=c.new_page()
  p.set_default_timeout(9000)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  return c,p,errors
 for width in [1440,390,320]:
  c,p,errors=new(width,root,{'sm-accounts-list':[dict(name='Instagram',user='@qa_fixture',url='https://www.instagram.com/qa_fixture/')]})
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
 p.locator('#q-filter-toggle').click()
 p.locator('#q-assignee').select_option('420')
 p.locator('#nav [data-s=calendar]').click()
 p.locator('[data-act=openQueueDay]:visible').click()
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
 for width in (390,1440):
  c,p,errors=new(width,root,{'sm-accounts-list':[dict(name='Instagram',user='@qa_fixture',url='https://www.instagram.com/qa_fixture/')]})
  c.grant_permissions(['clipboard-read','clipboard-write'])
  p.goto('http://localhost:8794/#composer',wait_until='load')
  p.locator('#p-platform').select_option('Instagram',force=True)
  p.locator('#p-account').select_option('@qa_fixture')
  p.locator('#p-text').fill('Manual publishing browser check')
  p.locator('#p-comment').fill('#manualcheck')
  today=p.evaluate("new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())")
  p.locator('#p-date').fill(today)
  p.locator('#p-status').select_option('ready')
  p.locator('#add-post-btn').click()
  if p.locator('#ask-dialog').is_visible():
   p.locator('#ask-ok').click()
  p.goto('http://localhost:8794/#queue')
  card=p.locator('#posts .item').filter(has_text='Manual publishing browser check')
  expect(card.get_by_text('Manual publishing.',exact=False)).to_be_visible()
  expect(card.get_by_role('link',name='Open account')).to_have_attribute('href','https://www.instagram.com/qa_fixture/')
  card.get_by_role('button',name='Copy caption').click()
  assert p.evaluate('navigator.clipboard.readText()')=='Manual publishing browser check'
  card.get_by_role('button',name='Copy first comment').click()
  assert p.evaluate('navigator.clipboard.readText()')=='#manualcheck'
  card.get_by_role('button',name='Mark as posted').click()
  expect(p.locator('#ask-msg')).to_contain_text('This only records the status in OmniSocial.')
  p.locator('#ask-cancel').click()
  expect(card.locator('.badge.ready')).to_have_text('Ready')
  card.get_by_role('button',name='Mark as posted').click()
  p.locator('#ask-ok').click()
  expect(card.locator('.badge.posted')).to_have_text('Posted · recorded locally')
  p.reload(wait_until='load')
  expect(card.locator('.badge.posted')).to_have_text('Posted · recorded locally')
  assert not errors, errors
  c.close()
  print('PASS manual caption and comment handoff, cancel, confirmation and reload',width,flush=True)
 c,p,errors=new(1440,root,{'sm-backend':{'url':'http://localhost:8794','token':'fixture-session','email':'qa@example.invalid'}})
 c.route('**/api/workspaces',lambda r:r.fulfill(json={'workspaces':[dict(id=11,name='Fixture',role='owner')]}))
 c.route('**/api/connections*',lambda r:r.fulfill(json=dict(workspace_id=11,role='owner',connections=[dict(platform='Instagram',workspace_id=11,handle='@example',provider='fixture',status='connected')])))
 c.route('**/api/queue',lambda route:route.fulfill(json={'queue':[
  {'state':'failed','verification_required':True,'platform':'Instagram','account':'@example','text':'Unconfirmed delivery','post_id':1,
   'detail':'delivery-verification-required: Check BulkPublish and the social account. provider_post_id: 555'},
  {'state':'failed','verification_required':False,'can_retry':True,'platform':'Instagram','account':'@example','text':'Definite failure','post_id':2,
   'detail':'Could not look up the channel before publishing.'},
 ]}))
 p.goto('http://localhost:8794/#queue',wait_until='load')
 panel=p.locator('#publish-queue')
 uncertain=panel.locator('.item').filter(has_text='Unconfirmed delivery')
 expect(uncertain.get_by_text('Delivery unconfirmed',exact=True)).to_be_visible()
 expect(uncertain.get_by_text('Provider post ID: 555',exact=False)).to_be_visible()
 expect(uncertain.get_by_role('button',name='Retry publishing')).to_have_count(0)
 expect(panel.locator('.item').filter(has_text='Definite failure').get_by_role('button',name='Retry publishing')).to_be_visible()
 assert not errors, errors
 c.close()
 print('PASS unconfirmed delivery is not shown as posted or offered a retry',flush=True)
 for width in (320,390,1440):
  c,p,errors=new(width,root,{'sm-posts':[{'id':401,'platform':'Instagram','status':'draft',
   'text':'An example caption longer than the result label so this goes past the visible preview. Orchid launch marker.'}]})
  p.goto('http://localhost:8794/#dashboard',wait_until='load')
  search=p.locator('#cmd-open')
  expect(search).to_be_visible()
  if width==1440:
   rect=search.bounding_box()
   main=p.locator('main').bounding_box()
   assert abs((rect['x']+rect['width']/2)-(main['x']+main['width']/2))<=5
   expect(p.locator('#nav [data-s=connect]')).to_be_hidden()
   p.locator('#nav [data-s=whatsapp]').click()
  else:
   p.locator('#more-open').click()
   p.locator('#more-sheet [data-more-section=whatsapp]').click()
   expect(p.locator('#more-open')).to_have_attribute('aria-current','location')
  expect(p.locator('#s-whatsapp')).to_be_visible()
  search.click()
  expect(p.locator('#cmd-input')).to_be_focused()
  p.locator('#cmd-input').fill('marker orchid')
  p.keyboard.press('Enter')
  expect(p.locator('#p-text')).to_have_value('An example caption longer than the result label so this goes past the visible preview. Orchid launch marker.')
  p.keyboard.press('Control+k')
  expect(p.locator('#cmd-input')).to_be_focused()
  p.keyboard.press('Escape')
  expect(p.locator('#cmd')).to_be_hidden()
  if width==1440:
   p.locator('#nav [data-s=accounts]').click()
  else:
   p.locator('#more-open').click()
   expect(p.locator('#bottomnav [data-s=calendar]')).to_be_visible()
   expect(p.locator('#more-sheet').get_by_role('button',name='Settings')).to_be_visible()
   p.locator('#more-sheet').get_by_role('button',name='Accounts',exact=True).click()
  p.locator('#s-accounts').get_by_role('button',name='Manage connections').click()
  expect(p.locator('#s-connect')).to_be_visible()
  expect(p.locator('#nav [data-s=accounts]')).to_have_attribute('aria-current','page')
  p.locator('#s-connect').get_by_role('button',name='Back to accounts').click()
  expect(p.locator('#s-accounts')).to_be_visible()
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),width
  assert not errors,errors
  c.close()
  print('PASS essential navigation, exact search result and Accounts connection handoff',width,flush=True)
 for width in (390,1440):
  c,p,errors=new(width)
  c.route('http://localhost:4000/ready',lambda route:route.fulfill(status=503,headers={'access-control-allow-origin':'*'},
    json={'service':'whatsapp-automation-tool-api','status':'not_ready','mode':'live','checks':{'database':'error'}}))
  p.goto('http://localhost:8794/#composer',wait_until='load')
  expect(p.locator('#p-account option:checked')).to_contain_text('No account selected')
  p.locator('#p-text').fill('First-use post with a saved destination')
  p.locator('#composer-add-account').click()
  def answer(value):
   expect(p.locator('#ask-dialog')).to_be_visible()
   if p.locator('#ask-select').is_visible():p.locator('#ask-select').select_option(value)
   else:p.locator('#ask-input').fill(value)
   p.locator('#ask-ok').click()
  answer('Facebook Page')
  answer('QA test page')
  answer('https://www.facebook.com/qa.test.page')
  expect(p.locator('#p-account')).to_have_value('QA test page')
  expect(p.locator('#p-text')).to_have_value('First-use post with a saved destination')
  p.reload(wait_until='load')
  expect(p.locator('#p-account')).to_have_value('QA test page')
  expect(p.locator('#p-text')).to_have_value('First-use post with a saved destination')
  if width==1440:
   p.locator('#nav [data-s=whatsapp]').click()
  else:
   p.locator('#more-open').click()
   p.locator('#more-sheet [data-more-section=whatsapp]').click()
  expect(p.locator('#wa-status')).to_contain_text('WhatsApp service is not ready')
  expect(p.locator('#wa-open')).to_have_text('Open local dashboard')
  assert not errors,errors
  c.close()
  print('PASS inline account setup preserves draft; unavailable WhatsApp is not labeled live',width,flush=True)
