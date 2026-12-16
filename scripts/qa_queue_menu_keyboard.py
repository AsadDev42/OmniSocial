"""Check accessible menu actions, arrow keys and ordinary keyboard exit."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import os,json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
 for w in [390,1440]:
  c=b.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,service_workers='block')
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!='localhost:8940':return r.abort()
   f=root/(u.path.strip('/') or 'index.html')
   return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
  c.route('**/*',route);c.add_init_script("localStorage.setItem('sm-posts',"+json.dumps(json.dumps([dict(id=85,platform='Instagram',account='@fixture',text='Pass 40 special draft',status='draft')]))+")")
  p=c.new_page();p.goto('http://localhost:8940/#queue'); l=p.locator
  key=p.keyboard.press; act=lambda:p.evaluate("document.activeElement.textContent.trim()")
  key('Tab');expect(p.get_by_role('link',name='Skip to content')).to_be_focused()
  key('Enter');expect(l('#main')).to_be_focused()
  for step in range(60):
   key('Tab')
   if act()=='More': break
  row=l('#posts .item').filter(has_text='Pass 40 special draft')
  more=row.get_by_role('button',name='More',exact=True);expect(more).to_be_focused()
  # The current focus indicator is an outline, not a decorative shadow.
  focus=more.evaluate('''e=>{
    const style=getComputedStyle(e);
    return {visible:e.matches(':focus-visible'),line:style.outlineStyle,
            width:parseFloat(style.outlineWidth),color:style.outlineColor};
  }''')
  assert focus['visible'] and focus['line']=='solid' and focus['width']>=2,focus
  assert focus['color'] not in ('transparent','rgba(0, 0, 0, 0)'),focus
  key('Enter');menu=row.get_by_role('menu');expect(menu).to_be_visible()
  snap=menu.aria_snapshot()
  assert "menu \"Post actions\"" in snap and "menuitem" in snap and "button " not in snap,snap
  assert menu.get_by_role("menuitem").count()==8
  assert menu.evaluate("e=>[...e.querySelectorAll('[role=menuitem]')].every(b=>b.tabIndex===-1)")
  key('End');expect(menu.get_by_role('menuitem').last).to_be_focused()
  key('Home');expect(menu.get_by_role('menuitem').first).to_be_focused()
  key('ArrowDown');ans=act()
  key('Escape');expect(more).to_be_focused();expect(menu).to_be_hidden()
  key('Tab');next_name=act()
  more.focus();key('Shift+Tab');previous_name=act()
  more.focus();key('Enter');key('Tab');expect(menu).to_be_hidden()
  assert p.evaluate('document.activeElement!==document.body') and act()==next_name
  more.focus();key('Enter');key('Shift+Tab');expect(menu).to_be_hidden()
  assert p.evaluate('document.activeElement!==document.body') and act()==previous_name
  more.focus()
  for step in range(10):
   key('Shift+Tab')
   if act()=='Edit':break
  expect(row.get_by_role('button',name='Edit',exact=True)).to_be_focused()
  key('Enter');expect(l('#p-text')).to_be_focused()
  expect(l('#p-text')).to_have_value('Pass 40 special draft')
  key('Tab')
  print(w,repr(snap),ans,focus,'edit via normal tab order worked',flush=True)
  c.close()
