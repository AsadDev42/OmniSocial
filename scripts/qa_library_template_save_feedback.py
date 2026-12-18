"""Check that failed template writes do not replace the saved caption."""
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

    ctx.add_init_script('''if (window===top) {
      localStorage.setItem('sm-onboard-manual','1');
      if(!localStorage.getItem('sm-custom'))localStorage.setItem('sm-custom',
        JSON.stringify([{kind:'template',name:'Quota regression',content:'New text'}]));
    }''')
    p=ctx.new_page()
    p.goto(BASE+'#composer')
    l=p.locator
    l('#p-text').fill('Existing saved caption')
    l('#p-comment').fill('Preserve first comment')
    expect(l('#draft-state')).to_contain_text('saved',ignore_case=True)
    def offer():
        p.goto(BASE+'#library')
        l('#prompts').get_by_role('button',name='Use in Composer',exact=True).press('Enter')
        expect(l('#ask-dialog')).to_be_visible()
    def draft():
        return p.evaluate("JSON.parse(localStorage.getItem('sm-composer-draft-v2'))")
    before=draft()
    for choice in ('Append to caption','Replace caption'):
        offer()
        p.evaluate('''() => {
          window.beforeSet=Storage.prototype.setItem;
          Storage.prototype.setItem=function(k,v){
            if(k==='sm-composer-draft-v2')throw new DOMException('full','QuotaExceededError');
            return window.beforeSet.call(this,k,v);
          };
        }''')
        l('#ask-dialog').get_by_role('button',name=choice,exact=True).press('Enter')
        expect(l('#toast')).to_contain_text('Template not saved')
        expect(l('#p-text')).to_have_value('Existing saved caption')
        assert draft()==before
        p.evaluate("() => { Storage.prototype.setItem=window.beforeSet; }")
    offer()
    l('#ask-dialog').get_by_role('button',name='Append to caption').press('Enter')
    expect(l('#p-text')).to_have_value('Existing saved caption\n\nNew text')
    p.reload()
    expect(l('#p-text')).to_have_value('Existing saved caption\n\nNew text')
    expect(l('#p-comment')).to_have_value('Preserve first comment')
    assert not external, external
    ctx.close()
    print(f'{width}px: append and replace refused on quota failure, retry saved, first comment retained')

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in (320,390,1440):run(browser,width)
    browser.close()
