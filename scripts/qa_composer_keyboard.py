from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import json, os
r=Path(__file__).resolve().parents[1]
url='http://localhost:8799/'
seed={'sm-accounts-list':[{'name':'TikTok — QA A','user':'@qa_keyboard_a','url':'https://www.tiktok.com/@qa_keyboard_a','color':'#123456'},{'name':'TikTok — QA B','user':'@qa_keyboard_b','url':'https://www.tiktok.com/@qa_keyboard_b','color':'#123456'}],
      'sm-employees':[{'id':501,'name':'QA Assignee','role':'editor'}]}
def active(p):return p.evaluate("document.activeElement.id||document.activeElement.textContent.trim().slice(0,70)||document.activeElement.tagName")
def tabs(p,selector,limit=115,reverse=False):
    for _ in range(limit):
        if p.evaluate("(s)=>document.activeElement.matches(s)",selector):return
        p.keyboard.press('Shift+Tab' if reverse else 'Tab')
    raise AssertionError((selector,active(p)))
def hit(p,s,reverse=False,key='Enter'):
    tabs(p,s,reverse=reverse);p.keyboard.press(key)
def type_at(p,s,text):
    tabs(p,s);p.keyboard.insert_text(text)
def value(p,id):return p.locator(id).input_value()
def storage(p,k):return p.evaluate('(key)=>JSON.parse(localStorage.getItem(key)||"null")',k)
with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
  for w in (390,1440):
    c=b.new_context(viewport={'width':w,'height':900},service_workers='block',is_mobile=w<500,has_touch=w<500)
    c.set_default_timeout(3500);reqs=[];errs=[]
    c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+'))if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v))')
    def route(x):
        u=urlparse(x.request.url)
        if u.netloc!='localhost:8799':reqs.append(u.geturl());return x.abort()
        f=r/(u.path[1:] or 'index.html')
        if f.is_file():x.fulfill(path=f)
        else:x.fulfill(status=404,body='')
    c.route('**/*',route);p=c.new_page();p.on('pageerror',lambda e:errs.append(str(e)))
    p.goto(url,wait_until='load')
    nav='#bottomnav' if w<500 else '#nav'
    hit(p,nav+' [data-s=composer]')
    expect(p.locator('#s-composer')).to_be_visible()
    focusNav=active(p);p.keyboard.press('Tab');focusNavNext=active(p)
    print(f'{w} NAV focus after Enter: {focusNav}; first Tab: {focusNavNext}')
    hit(p,'#cmd-open')
    expect(p.locator('#cmd-input')).to_be_focused()
    p.keyboard.press('Escape')
    expect(p.locator('#cmd-open')).to_be_focused()
    p.keyboard.press('Control+k')
    expect(p.locator('#cmd-input')).to_be_focused()
    p.keyboard.insert_text('compose')
    p.keyboard.press('Enter')
    expect(p.locator('#s-composer')).to_be_visible()
    afterSearch=active(p);p.keyboard.press('Tab');nextSearch=active(p)
    print(f'{w} SEARCH focus after selecting Composer: {afterSearch}; first Tab: {nextSearch}')
    expect(p.get_by_role('group',name='Platform',exact=True)).to_have_count(1)
    expect(p.get_by_role('combobox',name='Account for this post',exact=True)).to_have_count(1)
    expect(p.get_by_role('textbox',name='Caption',exact=True)).to_have_count(1)
    hit(p,'#platform-chips [data-act=toggleAllPlatforms]')
    focusAll=p.evaluate('document.activeElement.tagName')
    assert p.evaluate('document.activeElement.matches("#platform-chips [data-act=pickPlatform]")'),focusAll
    p.keyboard.press('Tab');firstAfterAll=active(p)
    hit(p,'#platform-chips [data-act=pickPlatform][data-args*="TikTok"]',key='Space')
    assert value(p,'#p-platform')=='TikTok',value(p,'#p-platform')
    focusPlat=p.evaluate('document.activeElement.tagName')
    expect(p.locator('#platform-chips [data-act=pickPlatform][data-args*="TikTok"]')).to_be_focused()
    p.keyboard.press('Tab');firstAfterPlat=active(p)
    print(f'PASS {w}: expanding and selecting a platform keep logical focus')
    hit(p,'#cross-chips [data-cross="Instagram"]',key='Space')
    expect(p.locator('#cross-chips [data-cross="Instagram"]')).to_be_focused()
    expect(p.locator('#cross-chips [data-cross="Instagram"]')).to_have_attribute('aria-pressed','true')
    p.keyboard.press('Space') # remove cross-post selection before verifying one queued record
    expect(p.locator('#cross-chips [data-cross="Instagram"]')).to_be_focused()
    tabs(p,'#p-account')
    p.keyboard.press('Shift+Tab')
    assert p.evaluate('document.activeElement.closest("#platform-chips")!==null')
    p.keyboard.press('Tab')
    expect(p.locator('#p-account')).to_be_focused()
    p.keyboard.press('End')
    assert value(p,'#p-account')=='@qa_keyboard_b',value(p,'#p-account')
    hit(p,'#add-post-btn')
    expect(p.locator('#p-text')).to_be_focused()
    expect(p.locator('#p-error')).to_contain_text('Enter a caption')
    expect(p.locator('#p-text')).to_have_attribute('aria-invalid','true')
    assert not storage(p,'sm-posts'),storage(p,'sm-posts')
    p.keyboard.insert_text('Keyboard-only fixture caption')
    tabs(p,'#p-type');p.keyboard.press('End')
    assert value(p,'#p-type')=='text',value(p,'#p-type')
    tabs(p,'#p-tz');p.keyboard.press('End')
    assert value(p,'#p-tz')=='UTC',value(p,'#p-tz')
    tabs(p,'#p-status')
    # Chromium headless's native single-select type-ahead varies by build.
    # Test the actual keyboard journey with deterministic option navigation.
    p.keyboard.press('Home')
    p.keyboard.press('ArrowDown')
    p.keyboard.press('ArrowDown')
    assert value(p,'#p-status')=='ready',value(p,'#p-status')
    tabs(p,'#p-assignee');p.keyboard.press('End')
    assert value(p,'#p-assignee')=='501',value(p,'#p-assignee')
    type_at(p,'#p-comment','Keyboard-only first comment')
    tabs(p,'#p-recycle');p.keyboard.press('End')
    assert value(p,'#p-recycle')=='30',value(p,'#p-recycle')
    hit(p,'#add-post-btn',reverse=True)
    expect(p.locator('#p-date')).to_be_focused()
    expect(p.locator('#p-date')).to_have_attribute('aria-invalid','true')
    expect(p.locator('#p-error')).to_contain_text('Choose a date')
    desc=p.locator('#p-date').get_attribute('aria-describedby') or ''
    assert 'p-error' in desc.split(),desc
    assert not storage(p,'sm-posts')
    print(f'PASS {w}: native keyboard controls and invalid caption/date focus work without queuing; date field describes its inline error')
    hit(p,'#queue-slot-btn')
    assert value(p,'#p-date') and value(p,'#p-time')
    assert p.locator('#p-date').get_attribute('aria-invalid') is None
    assert 'p-error' not in (p.locator('#p-date').get_attribute('aria-describedby') or '').split()
    hit(p,'#add-post-btn',reverse=True)
    expect(p.locator('#p-error')).to_be_empty()
    post=storage(p,'sm-posts')[0]
    assert post['text']=='Keyboard-only fixture caption' and post['status']=='ready' and post['account']=='@qa_keyboard_b' and post['post_type']=='text' and post['timezone']=='UTC' and post['comment']=='Keyboard-only first comment' and post['recycle']==30,post
    assert p.locator('#p-date').get_attribute('aria-invalid') is None
    print(f'PASS {w}: queued exactly one Ready post with account, timezone, type, comment, repeat; invalid state cleared upon correction')
    type_at(p,'#p-text','Discard draft keyboard fixture')
    hit(p,'#discard-draft')
    expect(p.locator('#ask-dialog')).to_be_visible()
    first=active(p)
    p.keyboard.press('Escape')
    expect(p.locator('#ask-dialog')).to_be_hidden()
    expect(p.locator('#discard-draft')).to_be_focused()
    expect(p.locator('#p-text')).to_have_value('Discard draft keyboard fixture')
    hit(p,'#discard-draft')
    assert first=='ask-cancel',first
    hit(p,'#ask-ok',reverse=True)
    expect(p.locator('#p-text')).to_be_focused()
    expect(p.locator('#p-text')).to_have_value('')
    assert storage(p,'sm-composer-draft-v2') is None
    assert len(storage(p,'sm-posts'))==1
    print(f'PASS {w}: Escape canceled discard, focus returned, confirmed discard kept queued post; Cancel receives initial focus')
    p.keyboard.press('Control+k')
    p.keyboard.insert_text('Keyboard-only fixture caption')
    expect(p.locator('#cmd-list')).to_contain_text('Keyboard-only fixture caption')
    p.keyboard.press('Enter')
    expect(p.locator('#p-text')).to_be_focused()
    expect(p.locator('#p-text')).to_have_value('Keyboard-only fixture caption')
    p.keyboard.press('End');p.keyboard.insert_text(' edited but not saved')
    hit(p,'#cancel-edit')
    hit(p,'#ask-ok')
    expect(p.locator('#p-text')).to_have_value('')
    assert storage(p,'sm-posts')[0]['text']=='Keyboard-only fixture caption'
    print(f'{w} cancel edit focus: {p.evaluate("document.activeElement.tagName")} / {active(p)}')
    expect(p.locator('#p-text')).to_be_focused()
    assert not errs,errs
    assert not reqs,reqs
    c.close()
