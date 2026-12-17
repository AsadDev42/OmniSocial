"""Save a basic draft with a visible laptop review shortcut in both themes."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 for w,h in ((1180,820),(1280,720),(1440,900)):
  for scheme in ("light","dark"):
   c=b.new_context(viewport={'width':w,'height':h},service_workers='block',color_scheme=scheme)
   def route(r):
    u=urlparse(r.request.url)
    if u.netloc!='localhost:8939':return r.abort()
    f=root/(u.path.strip('/') or 'index.html')
    return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
   c.route('**/*',route)
   c.add_init_script(f"localStorage.setItem('sm-theme-version','2'); localStorage.setItem('sm-theme','{scheme}');")
   g=c.new_page(); g.set_default_timeout(5000); g.goto('http://localhost:8939/#dashboard')
   if g.locator('#entry-manual').is_visible():
    g.locator('#entry-manual').click()
    g.goto('http://localhost:8939/#dashboard')
   expect(g.locator('html')).to_have_attribute('data-theme',scheme)
   g.get_by_role('button',name='New post',exact=True).click()
   L=g.locator
   L('#p-text').fill('Draft to verify laptop review handoff')
   L('#p-text').scroll_into_view_if_needed()
   def y(s):return round(L(s).first.bounding_box()['y'])
   tasks=L('#s-composer .task-links')
   more=tasks.locator('[aria-expanded]')
   if more.get_attribute('aria-expanded') == 'false':
    more.click()
   jump=tasks.get_by_role('button',name='Jump to Review',exact=True)
   expect(jump).to_be_in_viewport()
   jump.click()
   expect(L('#composer-review-title')).to_be_focused()
   save=L('#add-post-btn')
   box=save.bounding_box(); assert box and box['y']>=0 and box['y']+box['height']<=h, (w,h,scheme,box)
   save.click()
   expect(L('#toast')).to_contain_text('Added to queue')
   records=g.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
   assert len(records)==1 and records[0]['text']=='Draft to verify laptop review handoff' and records[0]['status']=='draft'
   print(w,h,scheme,'jump visible, focused review and exact Draft saved',flush=True)
   for dest,control in (('queue','#q-search'),('calendar','#cal-view-week'),('accounts','#add-account-btn'),('team','#emp-open'),('whatsapp','#wa-inbox-local-btn')):
    g.goto('about:blank');g.goto('http://localhost:8939/#'+dest)
    assert g.evaluate('document.documentElement.scrollWidth===innerWidth'),(dest,w,scheme)
    e=L(control);expect(e).to_be_visible()
    print(dest,y(control), end=' ',flush=True)
   print('',flush=True)
   c.close()
