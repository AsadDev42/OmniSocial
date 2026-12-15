import os, struct
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse,unquote
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parents[1];prefix='/OmniSocial/';base='https://asaddev42.github.io'+prefix
def local(path):
 if not path.startswith(prefix):return None
 f=root/unquote(path[len(prefix):])
 return f/'index.html' if f.is_dir() else f
routes=['website/','website/features.html','website/publishing.html','website/platforms.html','website/compare.html','website/automation.html','website/changelog.html','website/pricing.html','website/roadmap.html','website/faq.html','help.html','privacy.html','terms.html']
navpairs=[('Features','website/features.html'),('Publishing guide','website/publishing.html'),('Pricing','website/pricing.html'),('Roadmap','website/roadmap.html'),('FAQ','website/faq.html'),('Help center','help.html')]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w in (390,1440):
  c=b.new_context(viewport={'width':w,'height':880},is_mobile=w==390,has_touch=w==390,service_workers='block');requests=[]
  def route(r):
   u=urlparse(r.request.url)
   if u.netloc!='asaddev42.github.io':requests.append(r.request.url);return r.abort()
   f=local(u.path)
   return r.fulfill(path=f) if f and f.is_file() else r.fulfill(status=404,body='synthetic missing asset')
  c.route('**/*',route)
  p=c.new_page();p.set_default_timeout(7000);L=p.locator
  errs=[]
  p.on('response',lambda r:errs.append((r.status,r.url)) if r.status>=400 else None)
  for target in routes:
   response=p.goto(base+target);assert response.status==200
   heading=p.locator('main h1').inner_text()
   canonical=L('link[rel=canonical]').get_attribute('href')
   assert canonical==base+target,(canonical,target)
   if target.startswith('website/'):
    for meta in ('meta[property="og:image:alt"]','meta[name="twitter:image:alt"]'):
     expect(L(meta)).to_have_attribute('content','OmniSocial: Plan your social posts in one workspace. Free browser workspace with no sign-in required to start.')
    expect(L('meta[property="og:image"]')).to_have_attribute('content',base+'website/og.png')
    expect(L('meta[name="twitter:image"]')).to_have_attribute('content',base+'website/og.png')

   anchors=L('a[href]').evaluate_all("(nodes)=>nodes.map(e=>[e.textContent.trim(),e.href])")
   for label,href in anchors:
    u=urlparse(href)
    if u.netloc=='asaddev42.github.io':
     f=local(u.path)
     assert f and f.is_file(),(target,label,href)
   print(w,target,heading,'scroll',p.evaluate("({w:innerWidth,root:document.documentElement.scrollWidth})"),flush=True)
  p.goto(base+'website/')
  for label,path in navpairs:
   if w==390:
    d=L('.mobile-menu')
    d.locator('summary').click()
    link=d.get_by_role('link',name=label,exact=True)
   else:
    link=L('header').get_by_role('link',name=label,exact=True)
    if label in ('Publishing guide','Roadmap','FAQ','Help center'):
     L('header .site-dropdown summary').click()
   link.click();p.wait_for_url(base+path)
   if path!='help.html':
    assert L('header a[aria-current="page"]').filter(has_text=label).count()>0
   p.goto(base+'website/')
  print(w,'primary header or mobile More links verified',navpairs,flush=True)
  p.goto(base+'website/pricing.html')
  expect(L('main')).to_contain_text('There is no OmniSocial checkout')
  expect(L('main').get_by_role('link',name='Buffer',exact=True)).to_have_attribute('href','https://buffer.com/pricing')
  assert L('button[data-bill]').count()==0
  p.goto(base+'website/faq.html')
  q=p.get_by_text('Does it publish directly?',exact=True);q.click();expect(L('details[open]')).to_contain_text('uses manual publishing')
  p.goto(base+'website/')
  platform=L('#try-platform')
  options=platform.locator('option').evaluate_all("(a)=>a.map(x=>[x.value,x.textContent])")
  threads=next(v for v,t in options if 'Threads' in t)
  platform.select_option(threads)
  assert L('#try-text').is_editable()
  L('#try-text').fill('Synthetic exact pass 39 content');L('#try-comment').fill('Synthetic exact first comment')
  L('#try-media').fill('https://catalog.invalid/media.png')
  L('#try-form').get_by_role('button',name='Continue in OmniSocial').click()
  p.wait_for_url('**/OmniSocial/index.html#composer')
  expect(L('#p-text')).to_have_value('Synthetic exact pass 39 content')
  expect(L('#p-comment')).to_have_value('Synthetic exact first comment')
  expect(L('#p-media')).to_have_value('https://catalog.invalid/media.png')
  assert L('#p-platform').input_value()=='Threads'
  print(w,'try-form same-tab exact platform+caption+comment+media handoff success, no submit/publish; same-origin errors',errs,'external aborted',requests,flush=True)
  c.close()
 b.close()
ns={'sm':'http://www.sitemaps.org/schemas/sitemap/0.9'}
locs=[e.text for e in ET.parse(root/'sitemap.xml').findall('sm:url/sm:loc',ns)]
assert locs==[base+x for x in routes],locs
assert 'Sitemap: '+base+'sitemap.xml' in (root/'robots.txt').read_text()
print('sitemap matches 13 local routes and robots path; app root deliberately noindex',flush=True)
png=(root/'website/og.png').read_bytes()
assert png.startswith(b"\x89PNG\r\n\x1a\n") and struct.unpack(">II",png[16:24])==(1200,630)
og=(root/'website/og.svg').read_text()
assert 'Plan your social posts' in og and 'No sign-in required to start.' in og and 'free social media scheduler' not in og.lower()
