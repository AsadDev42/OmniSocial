"""Find manual messages from every entry without leaking them into global search."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://localhost:8926/'
SEED = {
    'sm-inbox': [dict(id=i, platform='Instagram', account='@fixture', sender='@synthetic',
                      message='Private fixture '+str(i), status='new', message_type='dm',
                      received_at='2026-01-03') for i in (1, 2)],
    'sm-outreach': [dict(id=3, brand='@fixture_brand', date='2026-01-01',
                         status='sent', **{'from':'@fixture'})],
}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                  args=['--no-sandbox','--disable-dev-shm-usage'])
    # 720 CSS px at device scale 2 is a 1440px desktop reflow proxy, not browser zoom.
    for width, scale in [(320,1),(390,1),(720,2),(768,1),(1440,1)]:
        for theme in ('light','dark'):
            mobile = width <= 760
            c = browser.new_context(viewport={'width':width, 'height':850}, color_scheme=theme,
                                    device_scale_factor=scale, has_touch=mobile,
                                    reduced_motion='reduce')
            traffic, errors = [], []
            def serve(r):
                url = urlsplit(r.request.url)
                if url.netloc != 'localhost:8926' or url.path.startswith('/api/'):
                    traffic.append(r.request.url)
                    return r.abort()
                path = ROOT / (url.path.strip('/') or 'index.html')
                return r.fulfill(path=path) if path.is_file() else r.fulfill(status=404)
            c.route('**/*', serve)
            c.add_init_script('if(window===top) for(const [k,v] of Object.entries('+json.dumps(SEED)+')) '
                              'if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v))')
            p=c.new_page()
            p.on('pageerror',lambda err:errors.append(str(err)))
            p.set_default_timeout(4500)
            p.goto(BASE+'#outreach')
            L=p.locator
            def counts(n):
                for prefix in ('nav-','more-count-'):
                    expect(L('#'+prefix+'inbox')).to_have_text(f'{n} new')
                    expect(L('#'+prefix+'outreach')).to_have_text('1 due')
                summary=L('#more-open').get_attribute('aria-label')
                assert f'{n} new manual' in summary and '1 outreach follow-up due' in summary
            def active():
                expect(p).to_have_url(BASE+'#inbox')
                expect(L('#manual-inbox-title')).to_be_focused()
                expect(L('#s-inbox')).to_be_visible()
                expect(L('#s-outreach')).to_be_hidden()
                expect(L('#nav [data-s=inbox]')).to_have_attribute('aria-current','page')
                expect(L('[data-more-section=inbox]')).to_have_attribute('aria-current','page')
                expect(L('#more-sheet')).to_be_hidden()
                expect(L('[data-act=addInbox]')).to_have_count(1)
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            counts(2)
            if mobile:
                L('#more-open').tap()
                expect(L('#more-count-inbox')).to_be_visible()
                expect(L('#more-count-outreach')).to_be_visible()
                target=L('[data-more-section=inbox]')
                assert target.bounding_box()['height']>=44
                target.tap()
            else:
                target=L('#nav [data-s=inbox]')
                target.focus()
                p.keyboard.press('Enter')
            active()
            L('#in-search').fill('Private fixture 2')
            row=L('#inbox-list [data-inbox-id]')
            expect(row).to_have_count(1)
            expect(L('#in-message')).to_be_hidden()
            row.focus();p.keyboard.press('Enter')
            expect(L('#in-reader-title')).to_be_focused()
            expect(L('#in-reader')).to_contain_text('Private fixture 2')
            counts(2)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert L('#in-search').is_visible()==(width==1440)
            L('#in-reader').get_by_role('button',name='Mark read').click()
            p.go_back()
            expect(row).to_be_focused()
            expect(L('#in-search')).to_have_value('Private fixture 2')
            counts(1)
            p.go_back()
            expect(L('#outreach-list')).to_be_visible()
            p.go_forward()
            active()
            expect(L('#in-search')).to_have_value('Private fixture 2')
            p.reload()
            active()
            counts(1)
            p.goto(BASE+'#outreach')
            p.keyboard.press('Control+k')
            L('#cmd-input').fill('Private fixture')
            expect(L('#cmd-list [role=option]')).to_have_count(0)
            L('#cmd-input').fill('Inbox')
            expect(L('#cmd-list [role=option]')).to_have_count(1)
            p.keyboard.press('Enter')
            active()
            assert not traffic and not errors,(traffic,errors)
            print(width,scale,theme,'PASS navigation, distinct counts, keyboard, history, privacy',flush=True)
            c.close()
    browser.close()
