from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import date,timedelta
import json,base64,os,re
root=Path(__file__).resolve().parents[1]
base='http://localhost:8794/'
today=date.today(); da=(today+timedelta(days=2)).isoformat(); db=(today+timedelta(days=4)).isoformat()
POST=dict(id=777,platform='Instagram',text='Existing and unrelated saved post',account='@pixel_2tech',date=da,time='10:00',status='draft')
seed={'sm-posts':[POST],'sm-custom-accounts':[{'name':'Instagram','user':'@qa_pass05','url':'https://www.instagram.com/qa_pass05/','color':'#888888'}]}
def assets(r):
 u=urlparse(r.request.url)
 if u.netloc!='localhost:8794':return r.abort()
 f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
def context(b,w):
 c=b.new_context(viewport={'width':w,'height':900},service_workers='block');c.route('**/*',assets)
 c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) if (!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(v));')
 p=c.new_page();p.set_default_timeout(4500)
 p.goto(base,wait_until='load')
 return c,p
def main(c,p,w):
 L=p.locator; navbase='#nav' if w>=761 else '#bottomnav'
 def nav(key):
  if w>=761 or L(f'{navbase} [data-s="{key}"]').count():L(f'{navbase} [data-s="{key}"]').click()
  else:L('#more-open').click();L(f'#more-sheet [data-args*="{key}"]').click()
 def open_edit():
  nav('queue')
  L('#posts .item[data-post-id="777"] [data-act="editPost"]').click()
  expect(L('#p-text')).to_have_value(POST['text'])
 def draft():
  for id,val in expected.items():expect(L(id)).to_have_value(val)
  for v in ['TikTok','LinkedIn Profile']:expect(L('#cross-chips').locator(f'[data-cross="{v}"]')).to_have_attribute('aria-pressed','true')
 nav('composer')
 expected={'#p-account':'@qa_pass05','#p-text':'Unsaved launch caption QA',' #p-comment'.strip():'#qa first comment','#p-media':'https://example.invalid/asset.jpg','#p-date':da,'#p-time':'13:45','#p-tz':'Europe/London','#p-status':'review','#p-type':'reel','#p-recycle':'14','#p-variant-x':'Short QA version','#p-variant-li':'Professional QA version'}
 if not L('#caption-options').evaluate('el => el.open'):
     L('#caption-options summary').click()
 for id,v in expected.items():
  if L(id).evaluate('(e) => e.tagName')=='SELECT':L(id).select_option(v)
  else:L(id).fill(v)
 for v in ['TikTok','LinkedIn Profile']:L('#cross-chips').locator(f'[data-cross="{v}"]').click()
 nav('queue');nav('composer');draft()
 p.reload(wait_until='load');draft();print(w,'PASS all fields + cross after route and reload',flush=True)
 open_edit();L('#p-text').fill('Edit canceled content');L('#p-comment').fill('temporary note')
 L('#cancel-edit').click();L('#ask-ok').click();draft();print(w,'PASS explicit cancel restores all stashed fields',flush=True)
 open_edit();L('#p-account').select_option('@asadf_creations');L('#p-text').fill('Edit storage-failure QA')
 p.evaluate('() => { window.pass05OriginalSet = Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ if(k==="sm-posts") throw new DOMException("Synthetic quota", "QuotaExceededError"); return window.pass05OriginalSet.call(this,k,v); }; }')
 L('#add-post-btn').click()
 expect(L('#toast')).to_contain_text('Could not save')
 expect(L('#p-text')).to_have_value('Edit storage-failure QA')
 expect(L('#p-account')).to_have_value('@asadf_creations')
 assert p.evaluate('JSON.parse(localStorage.getItem("sm-posts"))[0].text')==POST['text']
 L('#cancel-edit').click();L('#ask-ok').click();draft();print(w,'PASS failed local post update retains edit in place and restores unrelated draft only after Cancel',flush=True)
 p.evaluate('() => { Storage.prototype.setItem=window.pass05OriginalSet; }')
 open_edit();L('#p-text').fill('Edit committed by QA');L('#add-post-btn').click()
 draft()
 nav('queue');expect(L('#posts .item[data-post-id="777"]')).to_contain_text('Edit committed by QA')
 nav('composer');draft()
 print(w,'PASS successful saved post edit restores complete unrelated draft',flush=True)
 nav('calendar')
 selector=f'#cal .day[data-date="{db}"] [data-act="calDay"]'
 if not L(selector).count():
  L('#cal-next').click()
 L(selector).click()
 expect(L('#ask-msg')).to_contain_text('for your current draft')
 L('#ask-cancel').click();expect(L('#s-calendar')).to_be_visible()
 expect(L('#p-date')).to_have_value(da)
 L(selector).click();L('#ask-ok').click()
 expect(L('#s-composer')).to_be_visible()
 expect(L('#p-text')).to_have_value(expected['#p-text'])
 expect(L('#p-date')).to_have_value(db)
 p.reload(wait_until='load');expect(L('#p-date')).to_have_value(db)
 L('#discard-draft').click();L('#ask-cancel').click()
 expect(L('#p-text')).to_have_value(expected['#p-text'])
 L('#discard-draft').click();L('#ask-ok').click()
 expect(L('#p-text')).to_have_value('')
 expect(L('#discard-draft')).to_be_hidden()
 p.reload(wait_until='load')
 expect(L('#p-text')).to_have_value('')
 assert p.evaluate('JSON.parse(localStorage.getItem("sm-posts"))[0].text')=='Edit committed by QA'
 print(w,'PASS Calendar date requires confirmation, and discard does not alter queued posts',flush=True)
 c.close()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (1440,390):
  c,p=context(b,w)
  main(c,p,w)
  c,p=context(b,w);L=p.locator
  p.goto(base+'#composer',wait_until='load')
  L('#p-text').fill('Saved launch caption')
  expect(L('#draft-state')).to_contain_text('Draft saved')
  p.evaluate("""() => {
    window.qaSet=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k==='sm-composer-draft-v2')throw new DOMException('Synthetic quota','QuotaExceededError');
      return window.qaSet.call(this,k,v);
    };
  }""")
  L('#p-text').fill('Not saved yet')
  expect(L('#draft-state')).to_contain_text('could not be saved')
  expect(L('#p-text')).to_have_value('Not saved yet')
  assert p.evaluate('JSON.parse(localStorage.getItem("sm-composer-draft-v2")).text')=='Saved launch caption'
  p.evaluate('() => { Storage.prototype.setItem=window.qaSet; }')
  L('#p-text').fill('Saved after storage recovered')
  expect(L('#draft-state')).to_contain_text('Draft saved')
  p.reload(wait_until='load')
  expect(L('#p-text')).to_have_value('Saved after storage recovered')
  png=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWZQAAAAASUVORK5CYII=')
  L('#p-media-file').set_input_files(dict(name='qa-pass05.png',mimeType='image/png',buffer=png))
  expect(L('#p-media')).to_have_value(re.compile(r'^data:image/png;base64,'))
  expect(L('#draft-state')).to_contain_text('stays in this tab')
  p.goto(base+'#queue',wait_until='load')
  L('#posts .item[data-post-id="777"] [data-act="editPost"]').click()
  L('#cancel-edit').click()
  expect(L('#p-media')).to_have_value(re.compile(r'^data:image/png;base64,'))
  expect(L('#draft-state')).to_contain_text('stays in this tab')
  c.close()
  print(w,'PASS quota errors preserve last saved draft, and edit/cancel preserves local attachment in this tab',flush=True)
