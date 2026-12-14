"""Verify that editing a timezone rejects nonexistent DST times without changing the queued post."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
import os

ROOT=Path(__file__).resolve().parents[1]
BASE='http://localhost:8994/'
def route(r):
    u=urlparse(r.request.url)
    if u.netloc!='localhost:8994':return r.abort()
    f=ROOT/(u.path.strip('/') or 'index.html')
    return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    for w in (390,1440):
        c=browser.new_context(viewport={'width':w,'height':900},is_mobile=w==390,has_touch=w==390,timezone_id='America/Los_Angeles',service_workers='block')
        c.route('**/*',route)
        p=c.new_page();p.set_default_timeout(4500);p.clock.set_fixed_time(datetime(2026,12,31,12,tzinfo=timezone.utc))
        L=p.locator;caption='Independent exact DST edit '+str(w)
        p.goto(BASE+'#composer')
        L('#p-text').fill(caption)
        L('#p-account').select_option('@pixel_2tech')
        L('#p-date').fill('2027-03-14')
        L('#p-time').fill('02:30')
        L('#p-tz').select_option('Asia/Karachi')
        L('#p-status').select_option('ready')
        L('#add-post-btn').click()
        expect(L('#toast')).to_contain_text('Added to queue')
        record=lambda:p.evaluate("name=>JSON.parse(localStorage.getItem('sm-posts')).find(x=>x.text===name)",caption)
        before=record()
        assert [before.get(k) for k in ('date','time','timezone','status')]==['2027-03-14','02:30','Asia/Karachi','ready'],before
        p.goto(BASE+'#queue')
        card=L('#posts .item').filter(has_text=caption)
        card.get_by_role('button',name='Edit',exact=True).click()
        L('#p-tz').select_option('America/New_York')
        L('#add-post-btn').click()
        expect(L('#p-error')).to_contain_text('does not exist')
        assert record()==before
        expect(L('#p-time')).to_have_value('02:30')
        expect(L('#p-tz')).to_have_value('America/New_York')
        L('#p-time').fill('03:30')
        L('#add-post-btn').click()
        expect(L('#toast')).to_contain_text('Post updated')
        after=record()
        assert [after.get(k) for k in ('id','date','time','timezone','status')]==[before['id'],'2027-03-14','03:30','America/New_York','ready'],after
        assert p.evaluate("r=>new Date(postDueMs(r)).toISOString()", after)=='2027-03-14T07:30:00.000Z'
        p.goto(BASE+'#queue')
        expect(card).to_contain_text('America/New_York')
        p.reload()
        expect(card).to_contain_text('Ready')
        card.get_by_role('button',name='Edit',exact=True).click()
        for sel,v in [('#p-date','2027-03-14'),('#p-time','03:30'),('#p-tz','America/New_York'),('#p-status','ready')]:
            expect(L(sel)).to_have_value(v)
        p.close();c.close()
        print(w,'DST rejected safe; corrected exact same ID transitioned from Karachi 02:30 to New York 03:30; Ready survived reload',flush=True)
