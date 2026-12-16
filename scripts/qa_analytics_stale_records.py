"""Analytics writes and exports must refuse a stale tab. No hosted data or external requests."""
import csv
import io
import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HOST='localhost:8868'
BASE='http://'+HOST+'/#analytics'
ACCOUNT='@evidence'
FIXTURE=[
    dict(platform='Instagram',account=ACCOUNT,date='2026-12-14',followers=60,reach=0,
         engagement=None,posts_count=None,source='manual'),
    dict(platform='Instagram',account=ACCOUNT,date='2026-12-13',followers=55,reach=None,
         engagement=None,posts_count=None,source='manual'),
]


def saved(page):
    return page.evaluate("JSON.parse(localStorage.getItem('sm-stats') || '[]')")


def count(page, date, number):
    assert [r['followers'] for r in saved(page) if r['date']==date]==[number],saved(page)


def add(page, day, value):
    l=page.locator
    l('#a-platform').select_option('Instagram')
    l('#a-account').select_option(ACCOUNT)
    l('#a-date').fill(day)
    l('#a-followers').fill(str(value))
    l('#a-reach').fill('0')
    page.get_by_role('button',name='Save',exact=True).click()
    expect(l('#toast')).to_contain_text('Record saved')


def item(page, day):
    return page.locator('#stats .item').filter(has_text=day)


with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox'])
    for w in (320,390,1440):
        ctx=browser.new_context(viewport={'width':w,'height':900},is_mobile=w<400,
                                has_touch=w<400,accept_downloads=True)
        traffic=[]
        def serve(route):
            url=urlsplit(route.request.url)
            target=ROOT/(url.path.lstrip('/') or 'index.html')
            if url.netloc!=HOST or url.path.startswith('/api/') or not target.is_file():
                traffic.append(route.request.url)
                return route.abort()
            return route.fulfill(path=target)
        ctx.route('**/*',serve)
        ctx.add_init_script('if(window===window.top&&!localStorage.getItem("sm-stats"))'
                            'localStorage.setItem("sm-stats",'+json.dumps(json.dumps(FIXTURE))+');')
        a,b=ctx.new_page(),ctx.new_page()
        for page in (a,b):
            page.set_default_timeout(5200)
            page.clock.set_fixed_time(datetime(2026,12,16,9,tzinfo=timezone.utc))
            page.goto(BASE)
            expect(page.locator('#s-analytics')).to_be_visible()
        item(a,'2026-12-14').get_by_role('button',name='Edit').click()
        a.locator('#a-followers').fill('99')
        add(b,'2026-12-15',77)
        a.get_by_role('button',name='Save changes').click()
        warning='Analytics records changed in another tab'
        expect(a.locator('#toast')).to_contain_text(warning)
        count(a,'2026-12-15',77)
        count(a,'2026-12-14',60)
        expect(a.locator('#a-followers')).to_have_value('99')
        if w==320:a.screenshot(path=str(Path(tempfile.gettempdir())/'omni-analytics-stale-save-safe-320.png'))
        downloaded=[]
        a.on('download', lambda event: downloaded.append(event.suggested_filename))
        a.locator('[data-act="exportAnalyticsCSV"]').click()
        expect(a.locator('#toast')).to_contain_text(warning)
        a.get_by_role('button',name='Preview report').click()
        expect(a.locator('#an-pdf-dialog')).to_have_count(0)
        expect(a.locator('#toast')).to_contain_text(warning)
        item(a,'2026-12-13').get_by_role('button',name='Delete').click()
        count(a,'2026-12-13',55)
        assert not downloaded,downloaded

        # A matching-date replacement can become stale while confirmation is open.
        a.reload()
        l=a.locator
        expect(item(a,'2026-12-15')).to_contain_text('77 followers')
        l('#a-platform').select_option('Instagram')
        l('#a-account').select_option(ACCOUNT)
        l('#a-date').fill('2026-12-14')
        l('#a-followers').fill('130')
        a.get_by_role('button',name='Save',exact=True).click()
        expect(l('#ask-msg')).to_contain_text('Replace the record')
        add(b,'2026-12-16',83)
        l('#ask-ok').click()
        expect(l('#toast')).to_contain_text(warning)
        count(a,'2026-12-14',60)
        count(a,'2026-12-16',83)
        expect(l('#a-followers')).to_have_value('130')

        a.reload()
        item(a,'2026-12-13').get_by_role('button',name='Delete').click()
        expect(l('#toast')).to_contain_text('Record deleted')
        b.reload()
        add(b,'2026-12-12',45)
        l('#toast').get_by_role('button',name='Undo').click()
        expect(l('#toast')).to_contain_text(warning)
        assert not any(r['date']=='2026-12-13' for r in saved(a))
        count(a,'2026-12-12',45)

        a.reload()
        a.get_by_role('button',name='Preview report').click()
        expect(l('#an-pdf-dialog')).to_be_visible()
        add(b,'2026-12-11',40)
        expect(l('#an-pdf-dialog')).to_have_count(0)
        expect(l('#an-print-copy')).to_have_count(0)
        expect(l('#toast')).to_contain_text(warning)
        a.reload()
        with a.expect_download() as exported:
            l('[data-act="exportAnalyticsCSV"]').click()
        rows=list(csv.DictReader(io.StringIO(Path(exported.value.path()).read_text(encoding='utf-8-sig'))))
        assert [(r['date'],r['followers'],r['reach']) for r in rows]==[
            ('2026-12-16','83','0'), ('2026-12-15','77','0'), ('2026-12-14','60','0'),
            ('2026-12-12','45','0'), ('2026-12-11','40','0')], rows
        a.get_by_role('button',name='Preview report').click()
        expect(l('#an-pdf-dialog tbody tr')).to_have_count(5)
        a.keyboard.press('Escape')
        expect(l('#an-pdf-dialog')).to_have_count(0)
        assert not traffic,traffic
        assert a.evaluate('document.documentElement.scrollWidth<=innerWidth')
        print(w,'PASS two-tab edit, confirm, delete, undo, CSV/PDF guard, active preview closed, reload five actual dated records and no external traffic',flush=True)
        ctx.close()
    browser.close()
