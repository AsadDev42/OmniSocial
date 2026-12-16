from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import date,timedelta
import json,re,os
root=Path(__file__).resolve().parents[1];base='http://localhost:8794/'
day=(date.today()+timedelta(days=4)).isoformat()
seed={'sm-custom-accounts':[dict(name='X (Twitter)',user='@qa_x_variant',url='https://x.com/qa_x_variant',color='#222222')],
'sm-posts':[
dict(id=901,platform='LinkedIn Page',account='Pixel2Tech page',status='ready',date=day,text='Seeded Page main',variants={'LinkedIn Profile':'Fixture profile copy distinct', 'LinkedIn Page':'Fixture page copy distinct'}),
dict(id=902,platform='LinkedIn Page',account='Pixel2Tech page',status='ready',date=day,text='Seeded inheritance main',variants={'LinkedIn Profile':'Fixture profile inherited by Page'}),
]}
main='Synthetic primary caption for pass09'
x='a'*250+' https://example.com/'+('segment/'*35)+'end'
li='LinkedIn tailored synthetic caption for pass09'
def assets(r):
 u=urlparse(r.request.url)
 f=root/(u.path.strip('/') or 'index.html')
 if u.netloc!='localhost:8794':return r.abort()
 return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (1440,390):
  c=b.new_context(viewport={'width':w,'height':900},service_workers='block');c.route('**/*',assets);c.grant_permissions(['clipboard-read','clipboard-write'])
  c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) if (!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(v));')
  p=c.new_page();p.set_default_timeout(4200);p.goto(base,wait_until='load');L=p.locator
  n='#nav' if w==1440 else '#bottomnav'
  nav=lambda k:L(f'{n} [data-s="{k}"]').click()
  variant=lambda id,text:L(id).fill(text)
  pv=lambda platform:L('#pv-select').select_option(platform)
  preview=L('#pv-body .pv-card > div:nth-child(2)')
  nav('composer');destination=L('#p-account').input_value(); assert destination
  if not L('#caption-options').evaluate('el => el.open'):
      L('#caption-options summary').click()
  variant('#p-text',main);variant('#p-variant-x',x);variant('#p-variant-li',li);variant('#p-variant-li-page','Page-specific draft caption')
  pv('X (Twitter)');expect(L('#pv-route')).to_contain_text('Preview only. Queue destination: Instagram');expect(preview).to_have_text(x);expect(L('#pv-count')).to_contain_text('274 / 280')
  expect(L('#p-platform')).to_have_value('Instagram');expect(L('#p-account')).to_have_value(destination)
  print(w,'preview-only X text intact with 274 weighted characters; primary destination remains Instagram',flush=True)
  p.reload(wait_until='load');expect(L('#p-variant-x')).to_have_value(x);expect(L('#p-variant-li')).to_have_value(li);expect(L('#p-variant-li-page')).to_have_value('Page-specific draft caption');expect(L('#p-text')).to_have_value(main)
  pv('LinkedIn Page');expect(preview).to_have_text('Page-specific draft caption')
  L('#add-post-btn').click()
  nav('queue')
  ig=L('#posts .item').filter(has_text=main);expect(ig).to_be_visible()
  expect(ig).not_to_contain_text(li); expect(ig).to_contain_text('Instagram')
  ig.get_by_role('button',name='Copy',exact=True).click()
  assert p.evaluate('navigator.clipboard.readText()')==main
  print(w,'PASS switched preview does not affect main destination or queue/copy; all three inputs persisted on reload',flush=True)
  nav('composer')
  L('#p-platform').select_option('X (Twitter)')
  L('#p-account').select_option('@qa_x_variant')
  variant('#p-text','X main only fallback caption')
  variant('#p-variant-x',x)
  L('#p-date').fill(day);L('#p-time').fill('19:30');L('#p-status').select_option('ready');L('#add-post-btn').click()
  nav('queue');card=L('#posts .item').filter(has_text='https://example.com/')
  expect(card).to_be_visible();card.get_by_role('button',name='Copy caption').click()
  assert p.evaluate('navigator.clipboard.readText()')==x
  p.reload(wait_until='load');expect(card).to_be_visible()
  card.get_by_role('button',name='Edit',exact=True).click()
  expect(L('#p-variant-x')).to_have_value(x);expect(L('#p-text')).to_have_value('X main only fallback caption')
  variant('#p-variant-x','');pv('X (Twitter)');expect(preview).to_have_text('X main only fallback caption')
  print(w,'Empty X placeholder:',L('#p-variant-x').get_attribute('placeholder'),flush=True)
  L('#add-post-btn').click()
  nav('queue');fallback=L('#posts .item').filter(has_text='X main only fallback caption')
  expect(fallback).to_be_visible();fallback.get_by_role('button',name='Copy caption').click()
  assert p.evaluate('navigator.clipboard.readText()')=='X main only fallback caption'
  print(w,'PASS weighted X URL preserved exactly through Queue/clipboard/reload/Edit; empty X safely falls back to full main caption',flush=True)
  inherited=L('#posts .item[data-post-id="902"]');expect(inherited).to_contain_text('Fixture profile inherited by Page')
  p.locator('#posts .item[data-post-id="901"] .text').wait_for()
  expect(L('#posts .item[data-post-id="901"] .text')).to_have_text('Fixture page copy distinct')
  L('#posts .item[data-post-id="901"]').get_by_role('button',name='Copy caption').click()
  assert p.evaluate('navigator.clipboard.readText()')=='Fixture page copy distinct'
  L('#posts .item[data-post-id="901"]').get_by_role('button',name='Edit',exact=True).click()
  pv('LinkedIn Page')
  expect(L('#p-variant-li')).to_have_value('Fixture profile copy distinct')
  expect(L('#p-variant-li-page')).to_have_value('Fixture page copy distinct')
  expect(preview).to_have_text('Fixture page copy distinct')
  expect(L('#pv-route')).to_have_text('Queue caption: LinkedIn Page caption.')
  L('#p-text').fill('Page main changed only');L('#add-post-btn').click();nav('queue')
  expect(L('#posts .item[data-post-id="901"] .text')).to_have_text('Fixture page copy distinct')
  L('#posts .item[data-post-id="901"]').get_by_role('button',name='Edit',exact=True).click()
  L('#p-variant-li-page').fill('Updated Page only');L('#add-post-btn').click()
  def stored():
   return p.evaluate("JSON.parse(localStorage.getItem('sm-posts')).find(p=>p.id===901).variants")
  assert stored()=={'LinkedIn Profile':'Fixture profile copy distinct','LinkedIn Page':'Updated Page only'},stored()
  nav('queue');expect(L('#posts .item[data-post-id="901"] .text')).to_have_text('Updated Page only')
  L('#posts .item[data-post-id="901"]').get_by_role('button',name='Edit',exact=True).click()
  L('#p-variant-li-page').fill('')
  expect(preview).to_have_text('Fixture profile copy distinct')
  expect(L('#pv-route')).to_contain_text('(inherited)')
  L('#cancel-edit').click()
  assert stored()['LinkedIn Page']=='Updated Page only'
  nav('queue');L('#posts .item[data-post-id="901"]').get_by_role('button',name='Edit',exact=True).click()
  L('#p-variant-li-page').fill('');L('#add-post-btn').click()
  assert stored()=={'LinkedIn Profile':'Fixture profile copy distinct'},stored()
  nav('queue');expect(L('#posts .item[data-post-id="901"] .text')).to_have_text('Fixture profile copy distinct')
  print(w,'PASS LinkedIn Page preview and queue agree; independent edit, cancel and blank Page inheritance',flush=True)
  c.close()
