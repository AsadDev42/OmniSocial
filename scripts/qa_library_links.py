from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import json,os
root=Path(__file__).resolve().parents[1]; base='http://localhost:8794/'
def setup(b,w,seed=None):
 c=b.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,permissions=['clipboard-read','clipboard-write'],service_workers='block'); requests=[]
 def route(r):
  u=urlparse(r.request.url)
  if u.netloc!='localhost:8794':requests.append(u.netloc);return r.abort()
  f=root/(u.path.strip('/') or 'index.html')
  return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
 c.route('**/*',route)
 if seed:c.add_init_script('for(const [k,v] of Object.entries('+json.dumps(seed)+')) if(!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(v));')
 p=c.new_page();p.set_default_timeout(5000);p.goto(base+'#library')
 planner = p.get_by_role('button', name='Plan on this device', exact=True)
 if planner.is_visible(): planner.click()
 expect(p.locator('#s-library')).to_be_visible()
 return c,p,requests
def act(el,w):
 el.evaluate("(e)=>e.scrollIntoView({block:'center',behavior:'instant'})")
 try:el.click(timeout=1100)
 except Exception:el.press('Enter')
def state(p,key):return p.evaluate("(k)=>JSON.parse(localStorage.getItem(k)||'[]')",key)
def clip(p):return p.evaluate('navigator.clipboard.readText()')
def add(p,w,target, name,val):
 L=p.locator;names={'bio':'#bio-name','media':'#media-name','custom':'#custom-name'}
 values={'bio':'#bio-url','media':'#media-url','custom':'#custom-content'}
 acts={'bio':'addBio','media':'addMediaLink','custom':'addCustomItem'}
 section={'bio':'#library-bio-form','media':'#library-media-form','custom':'#library-item-form'}[target]
 if not L(names[target]).is_visible():act(L(section+' > summary'),w)
 L(names[target]).fill(name);L(values[target]).fill(val);act(L(f'[data-act="{acts[target]}"]'),w)
def card(p,target,text):
 sel={'bio':'#bio-list','media':'#media-list','tag':'#tags','prompt':'#prompts'}[target]
 return p.locator(sel+' .item').filter(has_text=text)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  c,p,requests=setup(b,w);L=p.locator
  expect(L('#bio-list')).to_contain_text('No links yet')
  expect(L('#media-list')).to_contain_text('No media links yet')
  expect(L('#bio-name')).to_be_hidden()
  expect(L('#media-name')).to_be_hidden()
  expect(L('#custom-name')).to_be_hidden()
  expect(L('#idea-title')).to_be_hidden()
  assert L('#lib-search').bounding_box()['y']<L('#lib-upload-btn').bounding_box()['y']
  add(p,w,'bio','Alpha','https://alpha.invalid/path?q=1&campaign=2')
  add(p,w,'bio','Beta','https://beta.invalid/one')
  add(p,w,'bio','Duplicate','https://beta.invalid/one/');expect(L('#toast')).to_contain_text('already')
  add(p,w,'bio','Unsupported','ftp://beta.invalid/docs');expect(L('#toast')).to_contain_text('valid link')
  expect(card(p,'bio','Alpha').get_by_role('link')).to_have_attribute('href','https://alpha.invalid/path?q=1&campaign=2')
  act(card(p,'bio','Beta').get_by_role('button',name='Move up'),w)
  act(L('[data-act="copyBio"]'),w)
  expect(L('#toast')).to_contain_text('copied')
  assert clip(p)=='Beta: https://beta.invalid/one\nAlpha: https://alpha.invalid/path?q=1&campaign=2'
  act(card(p,'bio','Alpha').get_by_role('button',name='Delete'),w);expect(card(p,'bio','Alpha')).to_have_count(0)
  act(L('#toast').get_by_role('button',name='Undo'),w)
  p.reload();expect(L('#bio-list .item').first).to_contain_text('Beta')
  expect(card(p,'bio','Alpha')).to_be_visible()
  assert [r['name'] for r in state(p,'sm-bio')]==['Beta','Alpha']
  print(w,'bio exact href, dedupe, ftp reject, reorder clipboard and undo/reload PASS',flush=True)
  builtin=card(p,'prompt','Caption ideas')
  act(builtin.get_by_role('button',name='Edit'),w);expect(L('#ask-dialog')).to_be_visible()
  act(L('#ask-cancel'),w);assert not state(p,'sm-custom')
  act(builtin.get_by_role('button',name='Edit'),w);act(L('#ask-ok'),w)
  expect(L('#ask-textarea')).to_be_visible();act(L('#ask-cancel'),w);assert not state(p,'sm-custom')
  act(L('#library-item-form > summary'),w)
  L('#custom-kind').select_option('prompt')
  prompt='Draft "Alpha" & £9 <literal>'
  add(p,w,'custom','Synthetic prompt',prompt)
  act(card(p,'prompt','Synthetic prompt').locator('[data-act="copyText"]'),w);assert clip(p)==prompt
  L('#custom-kind').select_option('template')
  template='First line\nSecond line <literal>'
  add(p,w,'custom','Synthetic caption',template)
  act(card(p,'prompt','Synthetic caption').get_by_role('button',name='Edit'),w)
  act(L('#ask-ok'),w);expect(L('#ask-textarea')).to_have_value(template);act(L('#ask-ok'),w)
  L('#custom-kind').select_option('hashtag')
  add(p,w,'custom','Synthetic tags','#Alpha #alpha #Beta #BETA')
  act(card(p,'tag','Synthetic tags').get_by_role('button',name='Add to first comment'),w)
  expect(L('#s-composer')).to_have_class('section active')
  expect(L('#p-comment')).to_have_value('#Alpha #Beta')
  expect(L('#p-comment')).to_be_focused()
  L('#p-text').fill('Existing caption');L('#p-comment').fill('First comment #ALPHA')
  label=L('#p-account').input_value()
  p.goto(base+'#library')
  act(card(p,'prompt','Synthetic caption').get_by_role('button',name='Use in Composer'),w)
  act(L('#ask-cancel'),w);expect(L('#p-text')).to_have_value('Existing caption')
  act(card(p,'prompt','Synthetic caption').get_by_role('button',name='Use in Composer'),w)
  expect(L('#ask-cancel')).to_be_focused()
  act(L('#ask-dialog').get_by_role('button',name='Append to caption'),w)
  expect(L('#p-text')).to_have_value('Existing caption\n\n'+template)
  expect(L('#p-comment')).to_have_value('First comment #ALPHA')
  expect(L('#p-account')).to_have_value(label)
  p.reload();expect(L('#p-text')).to_have_value('Existing caption\n\n'+template)
  p.goto(base+'#library')
  act(card(p,'prompt','Synthetic caption').get_by_role('button',name='Use in Composer'),w)
  act(L('#ask-ok'),w);expect(L('#p-text')).to_have_value(template)
  expect(L('#p-comment')).to_have_value('First comment #ALPHA')
  expect(L('#p-account')).to_have_value(label)
  if not L('#p-comment').is_visible():act(L('#composer-first-comment > summary'),w)
  act(L('#tag-suggest button').filter(has_text='Synthetic tags'),w)
  expect(L('#p-comment')).to_have_value('First comment #ALPHA #Beta')
  p.goto(base+'#library')
  add(p,w,'media','Insecure','http://m.invalid/asset.png');expect(L('#toast')).to_contain_text('HTTPS')
  expect(card(p,'media','Insecure')).to_have_count(0)
  broken='https://m.invalid/broken.png?batch=1&cut=2'
  add(p,w,'media','Unverified bookmark',broken)
  expect(card(p,'media','Unverified bookmark').get_by_role('link')).to_have_attribute('href',broken)
  act(card(p,'media','Unverified bookmark').get_by_role('button',name='Use in Composer'),w)
  expect(L('#p-media')).to_have_value(broken)
  p.reload();expect(L('#p-media')).to_have_value(broken)
  p.goto(base+'#library')
  L('#lib-search').fill('nonsense no match');expect(L('#lib-count')).to_have_text('0 matching items')
  add(p,w,'media','Other bookmark','https://m.invalid/recent.jpg')
  expect(card(p,'media','Other bookmark')).not_to_be_visible()
  L('#lib-search').fill('');expect(card(p,'media','Other bookmark')).to_be_visible()
  act(card(p,'media','Other bookmark').get_by_role('button',name='Use in Composer'),w)
  expect(L('#ask-dialog')).to_be_visible();act(L('#ask-cancel'),w);expect(L('#p-media')).to_have_value(broken)
  act(card(p,'media','Other bookmark').get_by_role('button',name='Delete'),w)
  expect(card(p,'media','Other bookmark')).to_have_count(0)
  act(L('#toast').get_by_role('button',name='Undo'),w)
  expect(card(p,'media','Other bookmark')).to_be_visible()
  # A separate tab may save the same Personal draft while the reuse choice is open.
  p.goto(base+'#composer')
  L('#p-text').fill('Do not overwrite this tab')
  p.goto(base+'#library')
  act(card(p,'prompt','Synthetic caption').get_by_role('button',name='Use in Composer'),w)
  other=c.new_page();other.goto(base+'#composer')
  other.locator('#p-text').fill('Newer caption from second tab')
  expect(other.locator('#draft-state')).to_contain_text('saved',ignore_case=True)
  act(L('#ask-dialog').get_by_role('button',name='Append to caption'),w)
  expect(L('#toast')).to_contain_text('saved draft changed')
  expect(L('#p-text')).to_have_value('Do not overwrite this tab')
  assert state(p,'sm-composer-draft-v2')['text']=='Newer caption from second tab'
  other.close()
  # Reopen the existing media in a fresh tab, then edit saved storage while its replacement is open.
  p.goto(base+'#composer');p.reload();expect(L('#p-media')).to_have_value(broken)
  p.goto(base+'#library')
  act(card(p,'media','Other bookmark').get_by_role('button',name='Use in Composer'),w)
  expect(L('#ask-msg')).to_contain_text('Replace it with this link')
  newer=c.new_page();newer.goto(base+'#composer')
  newer.locator('#p-text').fill('Newer caption during media replacement')
  expect(newer.locator('#draft-state')).to_contain_text('saved',ignore_case=True)
  latest=state(newer,'sm-composer-draft-v2')
  act(L('#ask-ok'),w)
  expect(L('#toast')).to_contain_text('saved draft changed')
  assert p.url.endswith('#library')
  expect(L('#p-media')).to_have_value(broken)
  assert state(newer,'sm-composer-draft-v2')==latest
  newer.close()
  p.reload()
  act(card(p,'media','Other bookmark').get_by_role('button',name='Use in Composer'),w)
  expect(L('#ask-msg')).to_contain_text('Replace it with this link')
  p.evaluate("""() => {
    window.draftSet = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k,v) {
      if(k==='sm-composer-draft-v2')throw new DOMException('full','QuotaExceededError');
      return window.draftSet.call(this,k,v);
    };
  }""")
  act(L('#ask-ok'),w)
  expect(L('#toast')).to_contain_text('previous attachment is unchanged')
  expect(L('#p-media')).to_have_value(broken)
  assert state(p,'sm-composer-draft-v2')==latest
  p.evaluate('() => { Storage.prototype.setItem=window.draftSet; }')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.evaluate('document.documentElement.scrollWidth')
  assert not requests, requests
  print(w,'PASS cancel, append/replace/reload, stale draft refusal, multi-line saved caption, explicit first-comment sets, dedupe, exact secure URL, filter retained, media Undo, no network or overflow',flush=True)
  c.close()
 b.close()
