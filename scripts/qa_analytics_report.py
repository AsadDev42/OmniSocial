"""Analytics from app navigation to a scoped file. Only synthetic local records; no provider traffic."""
import csv
import io
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = 'localhost:8797'


def observation(platform, account, day, followers, source='manual'):
    return dict(platform=platform, account=account, date=f'2026-12-{day:02}',
                followers=followers, reach=0 if day == 14 else None,
                posts_count=None, engagement=None, source=source)


RECORDS = [
    observation('Instagram', '@studio', 9, 12),
    observation('Instagram', '@studio', 14, 17),
    observation('Instagram', '@studio_north', 13, 200, 'api'),
    observation('Instagram', '', 14, 500),
    observation('Threads', '@studio', 14, 90),
    observation('Threads', '@old', 1, 70),
]


def download(page):
    with page.expect_download() as result:
        page.locator('[data-act=exportAnalyticsCSV]').click()
    raw = Path(result.value.path()).read_bytes()
    return list(csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))))


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND'])
    for w, theme in [(320, 'dark'), (390, 'light'), (1440, 'dark')]:
        context = browser.new_context(viewport={'width': w, 'height': 920}, color_scheme=theme,
                                      is_mobile=w < 400, has_touch=w < 400,
                                      accept_downloads=True)
        failures = []

        def serve(route):
            url = urlsplit(route.request.url)
            path = ROOT / (url.path.lstrip('/') or 'index.html')
            if url.netloc != HOST or not path.is_file() or url.path.startswith('/api/'):
                failures.append(route.request.url)
                return route.abort()
            return route.fulfill(path=path)

        context.route('**/*', serve)
        context.add_init_script('if(window===window.top&&!localStorage.getItem("sm-stats"))'
                                'localStorage.setItem("sm-stats",'+json.dumps(json.dumps(RECORDS))+');')
        page = context.new_page()
        page.set_default_timeout(5000)
        page.on('pageerror', lambda error: failures.append(str(error)))
        page.clock.set_fixed_time(datetime(2026, 12, 15, 12, tzinfo=timezone.utc))
        page.goto('http://' + HOST + '/#dashboard')
        l = page.locator
        if w < 400:
            l('#more-open').click()
            l('[data-more-section="analytics"]').click()
        else:
            l('#nav [data-s="analytics"]').click()
        expect(l('#s-analytics')).to_be_visible()
        assert page.url.endswith('#analytics')
        expect(l('#an-detail')).to_contain_text('Provider record')
        expect(l('#an-detail')).to_contain_text('Manual record')
        l('[data-range="7"]').click()
        l('#an-cards .an-card').filter(has_text='Instagram — @studio').filter(has_not_text='north').click()
        rows = download(page)
        assert [(r['platform'], r['account'], r['followers'], r['reach']) for r in rows] == [
            ('Instagram', "'@studio", '17', '0'), ('Instagram', "'@studio", '12', '')], rows
        el = l('#a-scope')
        expect(el).to_have_value('Instagram|studio')
        expect(l('#an-totals .n').first).to_have_text('17')
        expect(l('#stats .item')).to_have_count(2)
        expect(l('#an-detail')).to_contain_text('2026-12-14')
        expect(l('#an-detail')).to_contain_text('Manual record')
        assert el.bounding_box()['y'] < l('#an-totals').bounding_box()['y']
        page.get_by_role('link', name='View records').click()
        expect(l('#an-history-title')).to_be_focused()
        page.get_by_role('link', name='Record metrics').click()
        expect(l('#record-metrics-title')).to_be_focused()
        expect(l('#a-account')).to_have_value('@studio')
        l('#a-followers').fill('24')
        el.select_option('Instagram|studio_north')
        page.get_by_role('link', name='Record metrics').click()
        expect(l('#a-account')).to_have_value('@studio')
        expect(l('#a-followers')).to_have_value('24')
        l('[data-act=addStat]').click()
        expect(l('#toast')).to_contain_text('outside')
        expect(l('#an-evidence')).to_contain_text('1 provider record')
        assert [(r['followers'],r['source']) for r in download(page)] == [('200','api')]
        el.select_option('Instagram|')
        expect(l('#an-totals .n').first).to_have_text('500')
        assert [r['account'] for r in download(page)] == ['']
        el.select_option('Threads|old')
        expect(l('[data-act=exportAnalyticsCSV]')).to_be_disabled()
        expect(l('#an-detail')).to_contain_text('outside')
        l('#a-filter').select_option('Instagram')
        expect(el).to_have_value('')
        expect(l('#an-totals .n').first).to_have_text('224')
        el.select_option('Instagram|studio')
        l('#a-search').fill('north')
        expect(l('[data-act=exportAnalyticsCSV]')).to_be_disabled()
        expect(l('#stats .item')).to_have_count(0)
        expect(l('#an-detail')).not_to_contain_text('200 followers')
        l('#a-search').fill('')
        expect(l('#stats .item')).to_have_count(3)
        l('#a-sort').select_option('followers')
        assert [r['followers'] for r in download(page)] == ['24', '17', '12']
        l('[data-act=refreshLiveAnalytics]').click()
        expect(l('#analytics-refresh-message')).to_contain_text('Sign in')
        page.reload()
        el.select_option('Instagram|studio')
        expect(l('#an-totals .n').first).to_have_text('24')
        el.select_option('Threads|studio')
        l('#stats [data-act=delStat]').click()
        expect(l('[data-act=exportAnalyticsCSV]')).to_be_disabled()
        expect(l('#stats .item')).to_have_count(0)
        l('#toast').get_by_role('button', name='Undo').click()
        expect(el).to_have_value('Threads|studio')
        assert [r['followers'] for r in download(page)] == ['90']
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not failures, failures
        print(w, theme, 'PASS report, exact CSV, source, blank vs zero, aggregate, stale, no matches, entry, reload, no provider requests')
        context.close()
    browser.close()
