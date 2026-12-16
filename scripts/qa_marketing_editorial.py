from playwright.sync_api import sync_playwright,expect
import os
base=os.environ.get('OMNI_MARKETING_BASE','http://127.0.0.1:8841/OmniSocial/website/')
routes=['','features.html','publishing.html','platforms.html','pricing.html','compare.html','automation.html','roadmap.html','faq.html','changelog.html']
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
 for w,theme in ((320,'dark'),(390,'light'),(768,'dark'),(1440,'dark')):
  ctx=b.new_context(viewport={'width':w,'height':950},color_scheme=theme,service_workers='block')
  ctx.route('**/*', lambda r:r.continue_() if r.request.url.startswith(base.rsplit('/website/',1)[0]+'/') else r.abort())
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  for route in routes:
   res=page.goto(base+route)
   assert res.ok,(w,route,res.status)
   expect(page.get_by_role('heading',level=1)).to_have_count(1)
   expect(page.get_by_role('navigation',name='Website').get_by_role('link',name='Open OmniSocial',exact=True)).to_be_visible()
   fig=page.locator('main figure.proof-shot img').first
   fig.scroll_into_view_if_needed()
   assert fig.evaluate('img => img.decode().then(()=>img.naturalWidth)')>300,(w,route)
   for elem in page.locator('main a[href], header a[href], footer a[href]').evaluate_all("ls=>ls.map(e=>e.href).filter(u=>u.startsWith('http://127.0.0.1:8841/'))"):
    assert elem.split('#')[0].startswith(base.rsplit('/website/',1)[0]+'/')
   doc=page.evaluate("({w:document.documentElement.scrollWidth,iw:innerWidth})")
   assert doc['w']==doc['iw'],(w,route,doc)
   if w<=768:
    menu=page.locator('.mobile-menu summary')
    menu.click()
    expect(page.get_by_role('navigation',name='Website').get_by_role('link',name='Compare',exact=True)).to_be_visible()
    menu.click()
   else:
    page.get_by_text('Resources',exact=True).first.click()
    expect(page.get_by_role('navigation',name='Website').get_by_role('link',name='MCP and automation',exact=True)).to_be_visible()
    page.get_by_text('Resources',exact=True).first.click()
  assert not errors,errors
  page.goto(base)
  page.locator('#theme-toggle').click()
  expect(page.locator('html')).to_have_attribute('data-theme','dark' if theme=='light' else 'light')
  page.get_by_role('tab',name='Queue').focus()
  page.keyboard.press('ArrowRight')
  expect(page.get_by_role('tabpanel',name='Calendar')).to_be_visible()
  page.get_by_role('link',name='Try the post editor',exact=True).click()
  page.locator('#try-text').fill('A private synthetic draft carried into Compose.')
  expect(page.locator('#try-card')).to_contain_text('A private synthetic draft')
  page.get_by_role('button',name='Continue in OmniSocial').click()
  expect(page.locator('#entry-manual')).to_be_visible()
  page.locator('#entry-manual').click()
  expect(page.locator('#p-text')).to_be_visible()
  expect(page.locator('#p-text')).to_have_value('A private synthetic draft carried into Compose.')
  print(w,theme,'all 10 pages fit, screenshots load, nav/theme work, keyboard demo and Compose handoff pass',flush=True)
  ctx.close()
 b.close()
