"""Local Inbox: late results, user-entered text, storage errors and record identity."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import os
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
URL='http://localhost:8929/#inbox'
body="First line\n" + "LongText" * 200 + "\nLast line"
seed={
    'sm-accounts-list': [dict(name='Instagram — Test Alpha',user='@alpha'),
                         dict(name='Instagram — Test Beta',user='@beta')],
    'sm-inbox': [dict(id=i, platform='Instagram', account='@alpha', sender='@fixture',
                      message=body if i==201 else f'Manual fixture {i}', status='new',
                      message_type='dm',received_at='2026-01-02') for i in range(1,402)]
}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                               args=['--no-sandbox','--disable-dev-shm-usage'])
    for w in (320,390,1440):
        context=browser.new_context(viewport={'width':w,'height':750},has_touch=w<760,
                                    reduced_motion='reduce')
        errors=[]
        def serve(r):
            url=urlsplit(r.request.url)
            if url.netloc!='localhost:8929' or url.path.startswith('/api/'):
                errors.append(r.request.url)
                return r.abort()
            f=ROOT/(url.path.strip('/') or 'index.html')
            return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
        context.route('**/*',serve)
        context.add_init_script('if(window===top)for(const [k,v] of Object.entries('+json.dumps(seed)+')) '
                                'if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v))')
        p=context.new_page()
        p.on('pageerror',lambda err:errors.append(str(err)))
        p.set_default_timeout(4500)
        p.goto(URL)
        L=p.locator
        def click(sel):
            if w<760:L(sel).tap()
            else:L(sel).click()
        def layout():
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            small=L('#s-inbox :is(button,a,input,textarea,select):visible').evaluate_all(
                '(es,min)=>es.filter(e=>e.getBoundingClientRect().height<min).map(e=>e.id||e.innerText)',
                44 if w<760 else 40)
            assert not small,small
        last='[data-inbox-id="201"]'
        expect(L('#inbox-list [data-inbox-id]')).to_have_count(200)
        row=L('#inbox-list [data-inbox-id]')
        next_page='#in-pages [data-page-step="1"]'
        previous_page='#in-pages [data-page-step="-1"]'
        expect(L(previous_page)).to_be_disabled()
        click(next_page)
        expect(row).to_have_count(200)
        expect(L('#in-count')).to_contain_text('201–400 of 401')
        expect(L(last)).to_be_focused()
        click(next_page)
        expect(row).to_have_count(1)
        expect(L('[data-inbox-id="401"]')).to_be_focused()
        expect(L(next_page)).to_be_disabled()
        expect(L('#in-count')).to_contain_text('401 of 401')
        click(previous_page)
        expect(row).to_have_count(200)
        click(previous_page)
        expect(row).to_have_count(200)
        expect(L('[data-inbox-id="1"]')).to_be_focused()
        click(next_page);click(next_page)
        L('#in-search').fill('Manual fixture 10')
        expect(row.first).to_have_attribute('data-inbox-id','10')
        expect(L('#in-pages')).to_be_hidden()
        L('#in-search').fill('')
        expect(row).to_have_count(200)
        expect(row.first).to_have_attribute('data-inbox-id','1')
        click(next_page)
        expect(L(last)).to_be_focused()
        click(last)
        expect(L('#in-reader .in-body')).to_have_text(body)
        layout()
        assert p.evaluate("!JSON.stringify(history.state).includes('@fixture')")
        p.go_back();expect(L(last)).to_be_focused()
        p.go_forward();expect(L('#in-reader-title')).to_be_focused()
        click('#in-reader [data-act=editInboxAccount]')
        L('#ask-input').fill('@beta');click('#ask-ok')
        expect(L('#in-reader')).to_contain_text('@beta')
        click('#in-reader [data-act=saveInboxToContacts]')
        assert p.evaluate("""JSON.parse(localStorage['sm-contacts']).some(
          x=>x.handle==='@fixture'&&x.source==='Manual inbox')""")
        click('#in-back')
        expect(L(last)).to_be_focused()
        click('#in-log')
        layout()
        L('#in-platform').select_option('Instagram')
        L('#in-account').select_option('@alpha')
        L('#in-sender').fill('@more')
        L('#in-message').fill('Unsent fixture')
        p.evaluate("""() => {
            window.originalSetter=Storage.prototype.setItem;
            Storage.prototype.setItem=function(k,v){
              if(k==='sm-inbox')throw new DOMException('full','QuotaExceededError');
              window.originalSetter.call(this,k,v);
            };
        }""")
        click('#s-inbox [data-act=addInbox]')
        expect(L('#toast')).to_contain_text('storage is full')
        expect(L('#in-message')).to_have_value('Unsent fixture')
        assert p.evaluate("JSON.parse(localStorage['sm-inbox']).length===401")
        p.evaluate("() => { Storage.prototype.setItem=window.originalSetter; }")
        click('#s-inbox [data-act=addInbox]')
        expect(L('#in-search')).to_be_visible()
        expect(row.first).to_contain_text('Unsent fixture')
        p.reload()
        assert p.evaluate("""() => {
            const records=JSON.parse(localStorage['sm-inbox']);
            return records.length===402&&records[0].message==='Unsent fixture'&&
              records.find(x=>x.id===201).account==='@beta';
        }""")
        assert not errors,errors
        print(w,'PASS bounded paging to record 401, multiline, focus, Back/Forward, account correction, Contacts, full storage and retry',flush=True)
        context.close()
    browser.close()
