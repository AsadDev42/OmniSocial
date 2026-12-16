"""A stale Personal Compose save must not overwrite a sibling or resurrect a row."""
import csv
import io
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://localhost:8794/#'


def visit(browser, width):
    ctx = browser.new_context(viewport={'width': width, 'height': 900}, service_workers='block',
                              is_mobile=width < 500, has_touch=width < 500)
    ctx.set_default_timeout(5000)
    traffic = []

    def route(r):
        url = urlsplit(r.request.url)
        if url.netloc != 'localhost:8794' or url.path.startswith('/api/'):
            traffic.append(url.path)
            return r.abort()
        path = ROOT / (url.path.strip('/') or 'index.html')
        return r.fulfill(path=path) if path.is_file() else r.fulfill(status=404)

    ctx.route('**/*', route)
    ctx.add_init_script("""if(!localStorage.getItem('sm-accounts-list'))
        localStorage.setItem('sm-accounts-list',JSON.stringify([
          {name:'Instagram',user:'@synthetic'},{name:'LinkedIn Profile',user:'@synthetic_li'}]))""")
    a = ctx.new_page()
    a.goto(BASE + 'composer')
    loc = a.locator
    if loc('#entry-manual').is_visible():
        loc('#entry-manual').click()
    loc('#p-text').fill('Primary caption')
    loc('#p-date').fill(a.evaluate('karachiDate()'))
    loc('#p-time').fill('23:55')
    loc('#cross-chips [data-cross="LinkedIn Profile"]').click()
    loc('#cross-targets [data-cross-account="LinkedIn Profile"]').select_option(index=1)
    loc('#p-variant-li').fill('Tailored caption')
    loc('#add-post-btn').click()
    expect(loc('#toast')).to_contain_text('1 side post')
    a.goto(BASE + 'queue')
    a.reload()
    b = ctx.new_page()
    b.goto(BASE + 'queue')

    def edit(tab, caption):
        row = tab.locator('#posts .item').filter(has_text=caption)
        row.get_by_role('button', name='Edit', exact=True).click()

    def snapshot():
        return a.evaluate("['sm-posts','sm-assign'].map(k => localStorage.getItem(k))")

    edit(a, 'Primary caption')
    edit(b, 'Tailored caption')
    loc('#p-text').fill('Latest caption A')
    loc('#add-post-btn').click()
    expect(loc('#toast')).to_contain_text('Post updated')
    saved = snapshot()
    assert 'Latest caption A' in saved[0]
    b.locator('#p-variant-li').fill('Latest variant B')
    b.locator('#p-comment').fill('Keep this comment')
    b.locator('#add-post-btn').click()
    assert snapshot() == saved, 'Stale sibling save overwrote the first tab'
    expect(b.locator('#p-error')).to_contain_text('Copy your changes')
    expect(b.locator('#p-variant-li')).to_have_value('Latest variant B')
    expect(b.locator('#p-comment')).to_have_value('Keep this comment')
    copied = b.locator('#p-variant-li').input_value()
    comment = b.locator('#p-comment').input_value()
    b.reload()
    b.goto(BASE + 'queue')
    edit(b, 'Tailored caption')
    b.locator('#p-variant-li').fill(copied)
    b.locator('#p-comment').fill(comment)
    b.locator('#add-post-btn').click()
    expect(b.locator('#toast')).to_contain_text('Post updated')
    b.goto(BASE + 'calendar')
    b.reload()
    for caption in ['Latest caption A', copied]:
        expect(b.locator('#cal .cal-caption').filter(has_text=caption)).to_have_count(1)
    for route_name, verb in [('library', 'Export personal posts CSV'), ('settings', 'Export backup')]:
        b.goto(BASE + route_name)
        with b.expect_download() as download:
            b.get_by_role('button', name=verb, exact=True).press('Enter')
        data = Path(download.value.path()).read_text(encoding='utf-8-sig')
        rows = list(csv.DictReader(io.StringIO(data))) if route_name == 'library' else json.loads(data)['posts']
        assert len(rows) == 2
        ig, li = (next(x for x in rows if x['platform'] == name) for name in ('Instagram', 'LinkedIn Profile'))
        assert ig['text'] == 'Latest caption A' and li['comment'] == comment
        variants = json.loads(li['variants']) if route_name == 'library' else li['variants']
        assert variants['LinkedIn Profile'] == copied
    # A read failure cannot be treated as an empty queue, even if writes work.
    b.goto(BASE + 'queue')
    edit(b, copied)
    b.locator('#p-comment').fill('Offline edit')
    b.evaluate("""() => {
        const read = Storage.prototype.getItem;
        Storage.prototype.getItem = function (key) {
            if (key === 'sm-posts') throw new DOMException('Unavailable', 'SecurityError');
            return read.call(this, key);
        };
    }""")
    saved = snapshot()
    b.locator('#add-post-btn').click()
    expect(b.locator('#p-error')).to_contain_text('restore browser storage access')
    expect(b.locator('#p-comment')).to_have_value('Offline edit')
    assert snapshot() == saved
    b.reload()
    # A fresh local save is also stale if the queue changes during a dialog.
    a.reload()
    a.goto(BASE + 'composer')
    loc('#p-text').fill('Latest caption A')
    loc('#add-post-btn').click()
    expect(loc('#ask-msg')).to_contain_text('already queued')
    b.evaluate("localStorage.setItem('sm-posts','[]')")
    loc('#ask-ok').click()
    expect(loc('#p-error')).to_contain_text('Copy your changes')
    expect(loc('#p-text')).to_have_value('Latest caption A')
    assert snapshot()[0] == '[]' and not traffic
    print(width, 'PASS stale sibling edit blocked, retry reached Calendar/CSV/JSON, stale confirmation blocked')
    ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in (1440, 390, 320):
        visit(browser, width)
    browser.close()
