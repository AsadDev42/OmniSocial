from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
from datetime import datetime,timezone
import csv,io,json,os
root=Path(__file__).resolve().parents[1];URL='http://localhost:8832/'
key='sm-outreach-opt-outs'
text=" '=fixture QA\nÉquipe, \"quoted\""
base=dict(platform='LinkedIn Page',account='QA Company',date='2026-12-30',time='14:20',timezone='Europe/London',status='draft',comment='  Comment\nline 2 ',post_type='carousel',recycle=7,history=[dict(at='2026-12-15',what='Existing fixture history')],variants={'LinkedIn Page':'Exact alternate'},result_reach=14,result_saves=2,result_clicks=1)
posts=[dict(base,id=1,text=text,media='https://example.invalid/qa.png'),dict(base,id=2,text='Team sensitive synthetic caption',status='ready',workspace_id=11,server_id=85,workspace_name='Synthetic Team'),dict(base,id=3,text='Device media fixture',media='data:image/png;base64,eHl6'),dict(base,id=4,text='Unselected destination fixture',account='',platform='Instagram',status='ready')]
out=[dict(id=4,brand='@fixture_brand',from_account='@pixel_2tech',date='2026-12-01',status='followup2',statusDate='2026-12-08',statusDates=dict(sent='2026-12-01',followup='2026-12-04',followup2='2026-12-08'),website_issue='Équipe\n"example"',note="'=safe literal",reply='No further calls',next_action='None')]
seed={'sm-posts':posts,'sm-outreach':out,key:[dict(brand='@fixture_brand'),dict(brand='@fixture_block_only')]}
def fixture(name,text):return dict(name=name,mimeType='text/csv',buffer=text if isinstance(text,bytes) else text.encode())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  def setup(seed=None):
   c=b.new_context(viewport={'width':w,'height':930},service_workers='block',is_mobile=w==390,has_touch=w==390,accept_downloads=True);c.set_default_timeout(5000)
   def route(r):
    u=urlparse(r.request.url)
    if u.netloc!='localhost:8832':return r.abort()
    f=root/(u.path.strip('/') or 'index.html');return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
   c.route('**/*',route)
   if seed:c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+'))if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));')
   p=c.new_page();p.clock.set_fixed_time(datetime(2026,12,15,12,tzinfo=timezone.utc));p.goto(URL+'#library');
   if p.locator('#entry-manual').is_visible():p.locator('#entry-manual').click()
   expect(p.locator('#s-library')).to_be_visible();return c,p
  def export(p,verb):
   if not p.get_by_role('button',name=verb).is_visible():p.locator('#library-csv > summary').click()
   with p.expect_download() as r:p.get_by_role('button',name=verb).press('Enter')
   f=Path(r.value.path()).read_bytes();assert f.startswith(b'\xef\xbb\xbf');return f
  c,p=setup(seed)
  pcsv=export(p,'Export personal posts CSV')
  expect(p.locator('#toast')).to_contain_text('Team posts were not included')
  expect(p.locator('#toast')).to_contain_text('device attachment omitted')
  assert b'Team sensitive synthetic caption' not in pcsv
  ocsv=export(p,'Export brands CSV');expect(p.locator('#toast')).to_contain_text('1 brand history and 2 do-not-contact entries')
  c.close();c,p=setup();l=p.locator
  def imp(kind,payload,expectation,review=False,accept=True):
   if not l('#library-csv').evaluate('e=>e.open'):l('#library-csv > summary').click()
   l(f'input[data-act=importCSV][data-args*=\"{kind}\"]').set_input_files(fixture(kind+'.csv',payload))
   if review:
    expect(l('#ask-dialog')).to_be_visible()
    expect(l('#ask-cancel')).to_be_focused()
    l('#ask-ok' if accept else '#ask-cancel').click()
   expect(l('#toast')).to_contain_text(expectation)
   if kind=='posts' and review:
    expect(l('#post-csv-review h3')).to_be_focused()
  raw=lambda k:p.evaluate('k=>JSON.parse(localStorage.getItem(k)||"[]")',k)
  imp('posts',pcsv,'No posts were added',review=True,accept=False)
  assert not raw('sm-posts')
  imp('posts',pcsv,'3 added as personal drafts',review=True)
  result={r['text']:r for r in raw('sm-posts')}
  assert set(result)=={r['text'] for r in posts if not r.get('workspace_id')}
  assert all(result[text][k]==base[k] for k in ('platform','account','date','time','timezone','comment','post_type','recycle','variants','result_reach','result_saves','result_clicks'))
  assert result[text]['media']=='https://example.invalid/qa.png' and result[text]['history']!=base['history']
  assert result['Device media fixture']['media']==''
  assert result['Unselected destination fixture']['account']=='' and result['Unselected destination fixture']['status']=='draft'
  assert result['Unselected destination fixture']['history'][0]['what']=='Imported as draft (CSV status: Ready)'
  p.goto(URL+'#queue')
  row=l('#posts .item').filter(has_text='Unselected destination fixture')
  row.get_by_role('button',name='Edit').press('Enter')
  expect(l('#p-account')).to_have_value('')
  l('#composer-schedule > summary').click()
  l('#p-status').select_option('ready')
  l('#add-post-btn').press('Enter')
  expect(l('#p-error')).to_contain_text('Select an available account')
  p.goto(URL+'#library')
  imp('posts',pcsv,'3 duplicates skipped')
  imp('posts','platform,caption,text\nInstagram,duplicate alias header,test\n','Duplicate CSV header')
  imp('posts','platform,text\nInstagram,"unterminated','invalid quotes')
  before=raw('sm-posts')
  l('input[data-act=importCSV][data-args*="posts"]').set_input_files(fixture('custom.csv','foo,bar\nInstagram,custom heading\n'))
  expect(l('#ask-msg')).to_have_text('Match columns in this Posts CSV')
  l('#ask-cancel').press('Enter')
  expect(l('#toast')).to_contain_text('Column mapping canceled')
  assert raw('sm-posts')==before
  imp('posts','platform,text,workspace_id\nInstagram,External team row,44\n','1 Team row not imported')
  imp('posts','platform,text,status,date,time,timezone,account\nInstagram,Fixture false posted,posted,,,UTC,@qa\nInstagram,Fixture future,posted,2028-01-01,12:00,UTC,@qa\nInstagram,DST fixture,ready,2027-03-14,02:30,America/New_York,@qa\n','3 added as personal drafts',review=True)
  r={x['text']:x for x in raw('sm-posts')}
  assert all(r[t]['status']=='draft' for t in ('Fixture false posted','Fixture future','DST fixture'))
  assert r['DST fixture']['time']=='02:30'
  imp('posts','platform,text,date,time,account\nInstagram,same caption,2027-01-05,10:00,@qa\nInstagram,same caption,2027-01-05,11:00,@qa\n','2 added as personal drafts',review=True)
  assert {r['time'] for r in raw('sm-posts') if r['text']=='same caption'}=={'10:00','11:00'}
  imp('outreach',ocsv,'1 added · 2 new do-not-contact entries')
  assert {q['brand'] for q in raw(key)}=={'@fixture_brand','@fixture_block_only'}
  actual=raw('sm-outreach')[0];assert actual['statusDates']==out[0]['statusDates'] and actual['note']==out[0]['note'] and actual['website_issue']==out[0]['website_issue']
  imp('outreach',ocsv,'0 added · 0 new do-not-contact entries · 1 duplicate skipped')
  imp('outreach','brand,date,status,do_not_contact\n@fixture_bad,not-a-date,replied,yes\n','0 added · 1 new do-not-contact entry · 1 invalid row skipped')
  assert '@fixture_bad' in {q['brand'] for q in raw(key)}
  print(w,'PASS personal-only export, preview/cancel, no Ready/Posted restore or account guess, duplicate identity includes time, round-trip literal text, opt-out and history counts',flush=True)
  c.close()
 b.close()
