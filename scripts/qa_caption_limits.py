from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from datetime import date,timedelta
from urllib.parse import urlparse
import json, os
root=Path(__file__).resolve().parents[1]
URL='http://localhost:8808/'
day=(date.today()+timedelta(days=5)).isoformat()
threads='Threads'
xplat='X (Twitter)'
family='👨‍👩‍👧‍👦'
exact='a'*499+'e\u0301'
over=exact+family
commentExact='b'*499+'e\u0301'
commentOver=commentExact+family
seed={'sm-accounts-list':[dict(name=threads+' — QA',user='@qa_threads',url='https://www.threads.net/@qa_threads',color='#123456'),dict(name=xplat+' — QA',user='@qa_x',url='https://x.com/qa_x',color='#123456')]}
def posts(p):return p.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]')")
def chosen(p,s):
    f=p.locator('#platform-chips').get_by_role('button',name=s,exact=True)
    if f.count()==0:
        p.locator('#platform-chips [data-act=toggleAllPlatforms]').click()
    f.click()
    expect(p.locator('#p-platform')).to_have_value(s)
def open_section(p,s):
    p.keyboard.press('Control+k')
    p.locator('#cmd-input').fill(s)
    p.keyboard.press('Enter')
def compose(p,t,c,status):
    chosen(p,threads)
    p.locator('#p-text').fill(t)
    p.locator('#p-comment').fill(c)
    p.locator('#p-date').fill(day)
    p.locator('#p-time').fill('12:00')
    p.locator('#p-status').select_option(status)
def item(p,id):
    return p.locator(f'#posts .item[data-post-id="{id}"]')
def select_row(p,id):
    item(p,id).get_by_role('checkbox').check()
def check_status(p,id,status):
    assert next(o['status'] for o in posts(p) if o['id']==id)==status
with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
  for w in (390,1440):
    c=b.new_context(viewport={'width':w,'height':930},service_workers='block',is_mobile=w<500,has_touch=w<500)
    c.set_default_timeout(4000)
    c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+'))localStorage.setItem(k,JSON.stringify(v));')
    reqs=[];errs=[]
    def route(q):
      u=urlparse(q.request.url)
      if u.netloc!='localhost:8808':reqs.append(u.geturl());return q.abort()
      f=root/(u.path.strip('/') or 'index.html')
      if f.is_file():q.fulfill(path=f)
      else:q.fulfill(status=404,body='')
    c.route('**/*',route);p=c.new_page();p.on('pageerror',lambda e:errs.append(str(e)))
    p.goto(URL+'#composer',wait_until='load')
    compose(p,exact,commentExact,'ready')
    expect(p.locator('#p-count')).to_contain_text('500 / 500')
    expect(p.locator('#pv-count')).to_contain_text('500 / 500')
    expect(p.locator('#pv-body .pv-cut')).to_have_count(0)
    p.locator('#add-post-btn').click()
    assert len(posts(p))==1 and posts(p)[0]['status']=='ready' and posts(p)[0]['comment']==commentExact and posts(p)[0]['text']==exact
    print(f'PASS {w}: exact 500 graphemes with combining cluster, and 500-grapheme comment save Ready under OmniSocial rules')
    compose(p,over,'short comment','ready')
    expect(p.locator('#p-count')).to_contain_text('501 / 500')
    expect(p.locator('#pv-count')).to_contain_text('1 over the limit')
    expect(p.locator('#pv-body .pv-cut')).to_have_text(family)
    p.locator('#add-post-btn').click()
    expect(p.locator('#p-error')).to_contain_text('1 characters over')
    expect(p.locator('#p-text')).to_be_focused()
    assert len(posts(p))==1
    p.locator('#p-status').select_option('draft');p.locator('#add-post-btn').click()
    longCaption=next(o['id'] for o in posts(p) if o['text']==over)
    print(f'PASS {w}: 501st grapheme family emoji highlighted intact; Ready blocked; editable draft saved')
    compose(p,'First comment boundary fixture',commentOver,'ready')
    expect(p.locator('#p-count')).not_to_contain_text('Shorten')
    expect(p.locator('#pv-comment')).to_contain_text('Over OmniSocial')
    expect(p.locator('#first-comment-count')).to_contain_text('501 / 500')
    expect(p.locator('#pv-body .pv-comment')).not_to_contain_text(family)
    assert 'first-comment-count' in p.locator('#p-comment').get_attribute('aria-describedby')
    p.locator('#add-post-btn').click()
    expect(p.locator('#p-error')).to_contain_text('The first comment is too long for Threads')
    expect(p.locator('#p-comment')).to_be_focused()
    assert len(posts(p))==2
    p.locator('#p-status').select_option('draft');p.locator('#add-post-btn').click()
    longComment=next(o['id'] for o in posts(p) if o['comment']==commentOver)
    print(f'PASS {w}: overlength first comment blocks Ready and saves Draft; live count and preview both warn')
    open_section(p,'post queue')
    expect(p.locator('#s-queue')).to_be_visible()
    for id,msg in ((longCaption,'The caption is too long'),(longComment,'The first comment is too long')):
      item(p,id).get_by_role('button',name='More actions for this post').click(); item(p,id).get_by_role('menuitem',name='Change status').click()
      check_status(p,id,'review')
      item(p,id).get_by_role('button',name='More actions for this post').click(); item(p,id).get_by_role('menuitem',name='Change status').click()
      expect(p.locator('#toast')).to_contain_text(msg)
      check_status(p,id,'review')
      select_row(p,id)
    p.locator('#bulkbar').get_by_role('button',name='Mark ready').click()
    expect(p.locator('#toast')).to_contain_text('1 over the character limit, 1 first comment too long')
    for id in (longCaption,longComment):
      check_status(p,id,'review');assert next(o for o in posts(p) if o['id']==id)['date']==day
    print(f'PASS {w}: row + bulk reject both over-limit posts; bulk gives exact reasons')
    item(p,longComment).get_by_role('button',name='Edit',exact=True).click()
    expect(p.locator('#p-comment')).to_have_value(commentOver)
    p.locator('#p-comment').fill(commentExact)
    p.locator('#p-status').select_option('ready')
    p.locator('#add-post-btn').click()
    check_status(p,longComment,'ready')
    assert len(posts(p))==3
    print(f'PASS {w}: correcting draft first comment moves the same item to Ready without duplicate')
    chosen(p,xplat)
    p.locator('#p-text').fill('🙂'*141)
    p.locator('#p-date').fill(day);p.locator('#p-time').fill('12:00');p.locator('#p-status').select_option('ready')
    expect(p.locator('#p-count')).to_contain_text('282 / 280')
    expect(p.locator('#pv-body .pv-cut')).to_have_text('🙂')
    p.locator('#add-post-btn').click()
    expect(p.locator('#p-error')).to_contain_text('2 characters over')
    assert not any(o['text']=='🙂'*141 for o in posts(p)),posts(p)
    p.locator('#p-status').select_option('draft');p.locator('#add-post-btn').click()
    assert any(o['text']=='🙂'*141 and o['status']=='draft' for o in posts(p)),posts(p)
    print(f'PASS {w}: X emoji use the weighted limit and overflowing text can remain an editable draft')
    chosen(p,xplat)
    local='a'*256+' https://example.com/'+'a'*40
    p.locator('#p-text').fill(local)
    p.locator('#p-date').fill(day);p.locator('#p-time').fill('12:00');p.locator('#p-status').select_option('ready')
    expect(p.locator('#p-count')).to_contain_text('280 / 280')
    expect(p.locator('#pv-body .pv-cut')).to_have_count(0)
    p.locator('#add-post-btn').click()
    assert len(posts(p))==5 and any(o['text']==local and o['status']=='ready' for o in posts(p)),posts(p)
    print(f'PASS {w}: X caption with long URL correctly fits at 280 and keeps its full URL')
    assert not errs and not reqs,(errs,reqs)
    c.close()
