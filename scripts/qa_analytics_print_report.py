"""Exact Analytics report scope, layout and actual Chromium PDF; no provider traffic."""
import csv
import io
import json
import os
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
import subprocess
import tempfile
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = 'localhost:8799'


def snapshot(day, platform, account, followers, reach, source='manual'):
    return dict(date=f'2026-12-{day:02}', platform=platform, account=account,
                followers=followers, reach=reach, engagement=None,
                posts_count=0 if reach == 0 else None, source=source)


FIXTURES = [
    snapshot(14, 'Instagram', '@PaperStudio', 12, 0),
    snapshot(12, 'Instagram', '@PaperStudio', 9, None, 'api'),
    snapshot(13, 'Instagram', '@PaperStudioSecond', 8123, 130),
    snapshot(15, 'Threads', '@PaperStudio', 9569, None),
    snapshot(14, 'Instagram', '', 5000, 2000),
    snapshot(1, 'Instagram', '@PaperStudio', 19, 5),
    snapshot(20, 'Instagram', '@PaperStudio', 9799, 7),
]


def read_pdf(page):
    with tempfile.TemporaryDirectory(prefix='omni-report-pdf-') as folder:
        file = Path(folder) / 'report.pdf'
        page.pdf(path=file, format='A4', prefer_css_page_size=True)
        assert file.read_bytes().startswith(b'%PDF')
        return subprocess.check_output(['pdftotext', '-layout', file, '-'], text=True)


def run(w, theme, browser):
    errors, external = [], []
    ctx = browser.new_context(viewport={'width': w, 'height': 900}, color_scheme=theme,
                              is_mobile=w < 400, has_touch=w < 400,
                              accept_downloads=True)

    def serve(route):
        url = urlsplit(route.request.url)
        target = ROOT / (url.path.lstrip('/') or 'index.html')
        if url.netloc != HOST or url.path.startswith('/api/') or not target.is_file():
            external.append(route.request.url)
            return route.abort()
        return route.fulfill(path=target)

    ctx.route('**/*', serve)
    ctx.add_init_script('if(window===window.top){localStorage.setItem("sm-theme",'+json.dumps(theme)+');'
                        'if(!localStorage.getItem("sm-stats"))localStorage.setItem("sm-stats",'
                        +json.dumps(json.dumps(FIXTURES))+');}')
    page = ctx.new_page()
    page.set_default_timeout(5500)
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.clock.set_fixed_time(datetime(2026, 12, 16, 9, tzinfo=timezone.utc))
    page.goto('http://' + HOST + '/#dashboard')
    if w < 400:
        page.locator('#more-open').click()
        page.locator('[data-more-section="analytics"]').click()
    else:
        page.locator('#nav [data-s="analytics"]').click()
    l = page.locator
    expect(l('#s-analytics')).to_be_visible()
    l('#a-filter').select_option('Instagram')
    l('#a-scope').select_option('Instagram|paperstudio')
    l('[data-range="7"]').click()
    l('#a-sort').select_option('reach')
    with page.expect_download() as exported:
        l('[data-act=exportAnalyticsCSV]').click()
    csv_rows = list(csv.DictReader(io.StringIO(Path(exported.value.path()).read_text(encoding='utf-8-sig'))))
    assert [(r['date'], r['account'], r['reach'],r['source']) for r in csv_rows] == [
        ('2026-12-14', "'@PaperStudio",'0','manual'), ('2026-12-12',"'@PaperStudio",'','api')], csv_rows
    trigger = page.get_by_role('button',name='Preview report')
    trigger.press('Enter')
    report = page.get_by_role('dialog', name='Report preview')
    expect(report.get_by_role('button',name='Close')).to_be_focused()
    expect(report.get_by_role('button',name='Download Markdown')).to_have_count(0)
    expect(report.get_by_role('button',name='Download PowerPoint')).to_have_count(0)
    expect(report.get_by_role('combobox',name='Report format')).to_have_count(0)
    expect(report).to_contain_text('Instagram — @PaperStudio')
    expect(report).to_contain_text('2026-12-10 to 2026-12-16 · Karachi time')
    expect(report).to_contain_text('1 manual record · 1 provider record')
    expect(report).to_contain_text('A dash means not recorded; 0 means zero was recorded.')
    rows=report.locator('tbody tr')
    expect(rows).to_have_count(2)
    assert [r.locator('td').all_text_contents()[3] for r in rows.all()] == ['0','—']
    expect(report).not_to_contain_text('@PaperStudioSecond')
    assert report.bounding_box()['width'] <= w
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    brand=report.get_by_label("Name on the printed report")
    brand.fill("Studio North")
    expect(report.locator(".an-pdf-header p").first).to_have_text("Studio North")
    # The button reaches the native Print API; also inspect Chromium's actual PDF output.
    page.evaluate('window.print = () => { window.printTriggered = true }')
    report.get_by_role('button', name='Print / Save as PDF').press('Enter')
    assert page.evaluate('window.printTriggered === true')
    pdf=read_pdf(page)
    assert all(value in pdf for value in ('Studio North','Social performance report','2026-12-10','2026-12-16',
               '@PaperStudio','Manual record','Provider record','not recorded','was recorded')), pdf
    assert all(value not in pdf for value in ('@PaperStudioSecond','9,569','9,799','5,000',
                                               'Campaigns','Report preview','Record metrics')),pdf
    page.keyboard.press('Escape')
    expect(report).to_have_count(0)
    expect(l('#an-print-copy')).to_have_count(0)
    expect(trigger).to_be_focused()
    l('#a-search').fill('no analytics observation matches this')
    expect(trigger).to_be_disabled()
    l('#a-search').fill('')
    l('#a-scope').select_option('Instagram|')
    trigger.click()
    expect(report).to_contain_text('Platform total (all accounts)')
    expect(report).to_contain_text('5,000')
    expect(report.locator('tbody tr')).to_have_count(1)
    report.get_by_role('button',name='Close').click()
    l('#a-scope').select_option('')
    trigger.click()
    expect(report).to_contain_text('Platform totals are excluded')
    expect(report.locator('.an-pdf-metrics dd').first).to_contain_text('8,135')
    expect(report.locator('tbody tr')).to_have_count(4)
    report.get_by_role('button',name='Close').click()
    if w == 1440:
        history = [dict(snapshot(12,'Instagram','@Pagination',i,None),
                        date=(date(2026,12,14)-timedelta(days=i)).isoformat(),
                        account='@LastObsv' if i==209 else '@Pagination') for i in range(210)]
        page.evaluate("records=>localStorage.setItem('sm-stats',JSON.stringify(records))",history)
        page.reload()
        l('[data-range="0"]').click()
        expect(l('#stats .item')).to_have_count(200)
        trigger.click()
        expect(report.locator('tbody tr')).to_have_count(210)
        full=read_pdf(page)
        assert full.count(chr(12))>2 and '@LastObsv' in full and '210 observations' in full, full[-320:]
        report.get_by_role('button',name='Close').click()
        print(w,'PASS multi-page PDF includes record 210 beyond the screen history cap',flush=True)
    assert not external and not errors,(external,errors)
    print(w,theme,'PASS actual PDF, exact CSV scope, sources, missing vs zero, aggregate, keyboard open/close and no external traffic',flush=True)
    ctx.close()


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    for width, theme in [(320,'dark'),(390,'light'),(1440,'dark')]:
        run(width,theme,browser)
    browser.close()
