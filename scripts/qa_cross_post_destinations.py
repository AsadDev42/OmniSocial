from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from datetime import date,timedelta
from urllib.parse import urlparse
import json,os
root=Path(__file__).resolve().parents[1]; URL='http://localhost:8810/'
d=(date.today()+timedelta(days=5)).isoformat(); d2=(date.today()+timedelta(days=6)).isoformat()
ig='Instagram'; li='LinkedIn Profile'; fb='Facebook Group'; wa='WhatsApp Business'; x='X (Twitter)'; th='Threads'
def row(p,h):return dict(name=p+' — '+h,user=h,url='',color='#123456')
seed={'sm-accounts-list':[row(ig,'@qa_primary'),row(li,'@qa_wrong'),row(li,'@qa_intended'),row(wa,'@qa_wa'),row(th,'@qa_threads'),row(x,'@qa_x')],
'sm-account-'+li:'@qa_wrong','sm-employees':[dict(id=68,name='QA Editor',role='editor')]}
base='x'*290+' main caption for cross-post QA'
custom='Different tailored LinkedIn copy'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  ctx=b.new_context(viewport={'width':w,'height':930},service_workers='block',is_mobile=w<500,has_touch=w<500)
  ctx.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+'))if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));')
  blocked=[]
  def assets(r):
   u=urlparse(r.request.url)
   if u.netloc!='localhost:8810':blocked.append(u.geturl());return r.abort()
   f=root/(u.path.strip('/') or 'index.html')
   return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  ctx.route('**/*',assets)
  p=ctx.new_page();p.set_default_timeout(5000);L=p.locator
  p.goto(URL+'#composer',wait_until='load')
  if L("#entry-manual").is_visible(): L("#entry-manual").click()
  def item(s):return L(f'#cross-chips [data-cross="{s}"]')
  def posts():return p.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]')")
  def draft(txt,day,status='ready'):
   L('#p-account').select_option('@qa_primary');L('#p-text').fill(txt)
   if day:L('#p-date').fill(day);L('#p-time').fill('19:40')
   L('#p-status').select_option(status)
  def queue():L('#add-post-btn').click()
  def target(platform):return L('#cross-targets [data-cross-account="'+platform+'"]')
  def assignees():return p.evaluate("JSON.parse(localStorage.getItem('sm-assign')||'{}')")
  draft(base,d)
  if not L('#caption-options').evaluate('el => el.open'):
      L('#caption-options summary').click()
  L('#p-variant-li').fill(custom)
  L('#p-assignee').select_option('68')
  for a in (li,fb,x):item(a).click()
  expect(item(wa)).to_be_disabled()
  expect(item(wa)).to_contain_text('messages only')
  expect(target(li)).to_have_value('')
  expect(target(fb)).to_contain_text('No account available')
  target(li).select_option('@qa_intended');target(x).select_option('@qa_x')
  p.reload(wait_until='load')
  for a in (li,fb,x):expect(item(a)).to_have_attribute('aria-pressed','true')
  expect(target(li)).to_have_value('@qa_intended')
  L('#pv-select').select_option(li)
  expect(L('#pv-route')).to_contain_text('Side destination: LinkedIn Profile @qa_intended')
  expect(L('#pv-body')).to_contain_text(custom)
  queue()
  expect(L('#ask-msg')).to_contain_text('Facebook Group needs an available account')
  expect(L('#ask-msg')).to_contain_text('X (Twitter) caption exceeds the limit')
  expect(L('#ask-cancel')).to_be_focused()
  L('#ask-cancel').click();assert not posts();expect(target(li)).to_have_value('@qa_intended')
  queue();L('#ask-ok').click()
  expect(L('#toast')).to_contain_text('caption exceeds')
  data=posts();audit=L('#toast').inner_text()
  cross={o['platform']:o for o in data}
  assert set(cross)=={ig,li}, (data,audit)
  assert cross[li]['account']=='@qa_intended' and cross[li]['text']==base and cross[li]['variants'][li]==custom
  ass=assignees()
  assert all(o['date']==d and o['time']=='19:40' and o['status']=='ready' and ass[str(o['id'])]==68 for o in cross.values())
  p.reload(wait_until='load')
  assert posts()==data and assignees()==ass
  print(w,'PASS exact secondary account persisted, unrelated target skipped with reason, no guessed account')
  if not L("#caption-options").evaluate("el => el.open"):
      L("#caption-options summary").click()
  draft(base,d);L('#p-variant-li').fill(custom);item(li).click();target(li).select_option('@qa_intended')
  queue();L('#ask-cancel').click();assert len(posts())==2
  expect(target(li)).to_have_value('@qa_intended')
  queue();L('#ask-ok').click()
  expect(L('#ask-msg')).to_contain_text('same post and time')
  L('#ask-cancel').click();assert len(posts())==2
  L('#p-time').fill('21:00')
  queue();L('#ask-ok').click()
  assert len(posts())==4 and sum(a['platform']==li for a in posts())==2
  print(w,'PASS same destination and time rejected; same day at different time is distinct')
  draft('y'*501,d2,'draft');item(th).click();target(th).select_option('@qa_threads')
  p.evaluate("""() => {
    window.oldSet=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(k==='sm-posts')throw new DOMException('Synthetic quota','QuotaExceededError');return window.oldSet.call(this,k,v);};
  }""")
  queue();expect(L('#toast')).to_contain_text('Could not save')
  assert len(posts())==4
  expect(target(th)).to_have_value('@qa_threads')
  p.evaluate('() => { Storage.prototype.setItem=window.oldSet; }')
  queue()
  assert len(posts())==6 and [o for o in posts() if o['platform']==th][0]['status']=='draft'
  print(w,'PASS failed write retained selected recipients; over-limit side Draft stays editable after retry')
  draft('Another cross caption',None,'draft')
  item(li).click();target(li).select_option('@qa_intended');L('#p-status').select_option('posted')
  expect(item(li)).to_be_disabled()
  queue();expect(L('#ask-msg')).to_contain_text('side posts cannot be marked Posted together')
  L('#ask-cancel').click();assert len(posts())==6
  expect(target(li)).to_have_value('@qa_intended')
  queue();L('#ask-ok').click()
  expect(L('#ask-msg')).to_contain_text('Has this post already been published')
  L('#ask-ok').click()
  assert len(posts())==7 and posts()[-1]['status']=='posted' and posts()[-1]['platform']==ig
  assert not blocked,blocked
  print(w,'PASS Posted saves only the confirmed historical primary record, no secondary claim or provider call')
  nav = lambda section: L(('#bottomnav' if w < 500 else '#nav') + f' [data-s="{section}"]').click()
  nav('composer')
  draft('Synthetic Instagram main for Threads round-trip', d2, 'draft')
  item(th).click(); target(th).select_option('@qa_threads')
  customized = 'Threads-only caption with its own text'
  extra = L('#p-variants-extra textarea[data-variant-platform="Threads"]')
  extra.fill(customized)
  L('#pv-select').select_option(th)
  expect(L('#pv-body')).to_contain_text(customized)
  p.reload(wait_until='load')
  expect(extra).to_have_value(customized)
  expect(target(th)).to_have_value('@qa_threads')
  queue()
  saved = [o for o in posts() if o.get('variants',{}).get(th)==customized and o['platform']==th]
  assert len(saved)==1 and saved[0]['account']=='@qa_threads',saved
  nav('queue')
  child = L(f'#posts .item[data-post-id="{saved[0]["id"]}"]')
  expect(child).to_contain_text(customized)
  child.get_by_role('button',name='Edit',exact=True).click()
  expect(extra).to_have_value(customized)
  print(w,'PASS dynamic Threads caption and exact account survive preview, reload, queue and edit')
  ctx.close()
 b.close()
