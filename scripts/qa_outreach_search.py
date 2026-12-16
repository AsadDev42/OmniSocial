"""Select one saved outreach record without broadening to similar names."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://localhost:8958/'
BRAND = '@fixture_brand1'
ROWS = [
    dict(id=7, brand=BRAND, date='2026-01-01', status='sent'),
    dict(id=8, brand=BRAND+'2', date='2026-01-01', status='sent'),
    dict(id=9, brand='@other_fixture', date='2026-01-01', status='closed', note=BRAND)
]
# Place the chosen row beyond the 200-record cap in the unfiltered list.
ROWS += [dict(id=100+i, brand='@other'+str(i), date='2026-01-01', status='sent') for i in range(201)]


def check_aliases(search, choose, locate):
    """Existing labels must find existing routes without duplicate controls."""
    for label, section in [('Competitors','competitors'),('Connections','connect')]:
        results = search(label)
        expect(results).to_have_count(1)
        choose(results)
        expect(locate('#s-'+section)).to_be_visible()


def check(browser, width):
    mobile = width < 761
    c = browser.new_context(viewport=dict(width=width, height=820), is_mobile=mobile,
                            has_touch=mobile, reduced_motion='reduce')
    c.set_default_timeout(3500)
    blocked = []

    def route(r):
        u = urlsplit(r.request.url)
        if u.netloc != 'localhost:8958':
            blocked.append(u.netloc)
            return r.abort()
        path = ROOT / (u.path.strip('/') or 'index.html')
        return r.fulfill(path=path) if path.is_file() else r.fulfill(status=404)

    c.route('**/*', route)
    p = c.new_page()
    p.goto(BASE+'#outreach')
    p.evaluate('rows=>localStorage.setItem("sm-outreach",JSON.stringify(rows))', ROWS)
    p.reload()
    L = p.locator
    raw = 'localStorage.getItem("sm-outreach")'
    before = p.evaluate(raw)
    items = L('#outreach-list .item')
    name = items.locator('.text')
    query = L('#o-search')
    status = L('#o-filter')

    def search(q):
        if mobile:
            L('#cmd-open').tap()
        else:
            p.keyboard.press('Control+k')
        L('#cmd-input').fill(q)
        return L('#cmd-list [role=option]')

    def choose(results):
        if mobile:
            results.first.tap()
        else:
            p.keyboard.press('Enter')
        expect(L('#cmd')).to_be_hidden()

    expect(items).to_have_count(200)
    status.select_option('closed')
    query.fill('other_fixture')
    p.goto(BASE+'#library')
    results = search(BRAND)
    expect(results).to_have_count(2)
    choose(results)
    expect(L('#s-outreach')).to_be_visible()
    expect(status).to_have_value('')
    expect(query).to_have_value(BRAND)
    expect(items).to_have_count(1)
    expect(name).to_have_text(BRAND)
    expect(name).to_be_focused()
    expect(name).to_be_in_viewport()
    expect(name).to_have_attribute('role','heading')
    if not mobile:
        assert name.evaluate('el=>getComputedStyle(el).outlineStyle') != 'none'
        p.keyboard.press('Tab')
        expect(items.locator('select')).to_be_focused()
    assert p.url == BASE+'#outreach'
    assert p.evaluate(raw) == before

    # Back returns to the previous task, not a second copy of Outreach.
    p.go_back()
    expect(L('#s-library')).to_be_visible()
    p.go_forward()
    expect(L('#s-outreach')).to_be_visible()
    query.fill('fixture_brand')
    expect(items).to_have_count(3)  # name, prefix and note
    query.fill('')
    expect(items).to_have_count(200)
    choose(search(BRAND))
    expect(name).to_have_text(BRAND)
    p.reload()
    expect(L('#s-outreach')).to_be_visible()
    expect(items).to_have_count(200)
    assert p.evaluate(raw) == before

    check_aliases(search, choose, L)

    # Simulate a replacement in another tab after the palette was opened.
    p.goto(BASE+'#library')
    results = search(BRAND)
    other = c.new_page()
    other.goto(BASE+'#library')
    other.evaluate('rows=>localStorage.setItem("sm-outreach",JSON.stringify(rows))',
                   [dict(ROWS[0],brand='@replacement'), *ROWS[1:]])
    replacement = other.evaluate(raw)
    choose(results)
    expect(L('#toast')).to_contain_text('Reload')
    expect(L('#s-library')).to_be_visible()
    assert p.evaluate(raw) == replacement
    assert not blocked, blocked
    c.close()
    print(width,'PASS exact result, reset, focus, Back, reload, aliases and stale rejection',flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                               args=['--no-sandbox','--disable-dev-shm-usage'])
        for viewport in (320, 390, 768, 1440):
            check(b, viewport)
