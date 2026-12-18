"""Exercise Media links search beyond the visible window."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://library-search.test/"
def run(browser, width):
    ctx = browser.new_context(viewport={"width": width, "height": 840}, has_touch=width < 500,
                              is_mobile=width < 500, service_workers="block")
    external = []
    def serve(route):
        u = urlsplit(route.request.url)
        if not route.request.url.startswith(BASE) or u.path.startswith("/api/"):
            external.append(route.request.url)
            return route.abort()
        file = ROOT / (u.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
    ctx.route("**/*", serve)

    ctx.add_init_script('''if (window === top) {
      localStorage.setItem('sm-onboard-manual','1');
      if (!localStorage.getItem('sm-media')) localStorage.setItem('sm-media',JSON.stringify(Array.from({length:200},
        (_,i)=>({name:'Media '+i,url:'https://example.test/video'+i+'.mp4'}))));
    }''')
    p=ctx.new_page()
    p.goto(BASE+'#library')
    l=p.locator
    def act(button):
        button.evaluate("e => e.scrollIntoView({block:'center',behavior:'instant'})")
        button.click(timeout=4500)
    title='Hidden media climax'
    url='https://example.test/late-violet-video.mp4'
    l('#media-name').fill(title)
    l('#media-url').fill(url)
    p.get_by_role('button',name='Save media link',exact=True).click()
    expect(l('#toast')).to_contain_text('Media link saved')
    expect(l('#lib-count')).to_contain_text('Search by name or text')
    expect(l('#media-list .item')).to_have_count(200)
    p.reload()
    l('#lib-search').fill(title)
    expect(l('#lib-count')).to_have_text('1 matching item')
    expect(l('#media-list a')).to_have_attribute('href',url)
    l('#lib-search').fill('late-violet-video')
    expect(l('#media-list .title')).to_have_count(1)
    expect(l('#media-list .title')).to_have_text(title)
    assert l("#media-list .acts").evaluate("e => e.getBoundingClientRect().right <= document.documentElement.clientWidth")
    act(l('#media-list').get_by_role('button',name='Use in Composer',exact=True))
    expect(l('#p-media')).to_have_value(url)
    expect(l('#p-text')).to_have_value('')
    p.reload()
    expect(l('#p-media')).to_have_value(url)
    p.goto(BASE+'#library')
    l('#lib-search').fill(title)
    expect(l('#media-list .title')).to_have_count(1)
    expect(l('#media-list .title')).to_have_text(title)
    act(l('#media-list').get_by_role('button',name='Delete',exact=True))
    expect(l('#media-list')).to_contain_text('No media links match')
    p.get_by_role('button',name='Undo',exact=True).click()
    expect(l('#media-list .title')).to_have_count(1)
    expect(l('#media-list .title')).to_have_text(title)
    assert l("#media-list .acts").evaluate("e => e.getBoundingClientRect().right <= document.documentElement.clientWidth")
    assert p.evaluate("JSON.parse(localStorage.getItem('sm-media'))[0].name")=='Media 0'
    assert all(x==url for x in external),external
    ctx.close()
    print(f'{width}px: saved link 201 search by title and URL, exact Compose handoff, Delete and Undo passed')

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in (320,390,1440): run(browser,width)
    browser.close()
