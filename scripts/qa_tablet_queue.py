"""Mixed local Queue actions must fit beside the sidebar on tablets."""
from pathlib import Path
from urllib.parse import urlsplit
import os
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://localhost:8928/'
DATA = [
    dict(id=i, platform='Instagram', account='@fixture_beta', text=caption,
         status=status, date='2027-01-06', time='12:00', timezone='UTC',
         comment='First comment' if i == 5 else '')
    for i, (status, caption) in enumerate([
        ('draft', 'Specific tablet draft'), ('review', 'Waiting for feedback'),
        ('ready', 'Plain ready post'), ('draft', 'X'*1000),
        ('ready', 'Post with a separate first comment')
    ], 1)
]


def check(browser, width, touch, theme):
    ctx = browser.new_context(viewport={'width': width, 'height': 920},
                              is_mobile=touch, has_touch=touch,
                              reduced_motion='reduce', color_scheme=theme)
    ctx.set_default_timeout(4500)
    external = []

    def serve(request):
        url = urlsplit(request.request.url)
        if url.netloc != 'localhost:8928' or url.path.startswith('/api/'):
            external.append(url.netloc)
            return request.abort()
        source = ROOT / (url.path.strip('/') or 'index.html')
        return request.fulfill(path=source) if source.is_file() else request.fulfill(status=404)

    ctx.route('**/*', serve)
    page = ctx.new_page()
    page.goto(BASE+'#queue')
    page.evaluate('rows=>localStorage.setItem("sm-posts",JSON.stringify(rows))', DATA)
    page.reload()
    rows = page.locator('#posts .item[data-post-id]')
    expect(rows).to_have_count(len(DATA))
    snapshot = page.evaluate("localStorage.getItem('sm-posts')")

    def fits():
        doc = page.evaluate('[innerWidth, document.documentElement.scrollWidth,scrollX]')
        assert doc == [width, width, 0], (width, touch, theme, doc)

    fits()
    for row in rows.all():
        expect(row.locator('.main')).to_be_visible()
        assert row.locator('.main').bounding_box()['width'] >= 140
        actions = row.locator('.acts')
        for name in ['movePost', 'copyPost', 'editPost', 'cycleStatus', 'toggleMore']:
            expect(actions.locator('[data-act="'+name+'"]').first).to_be_visible()
        for btn in row.locator('.acts > button, .acts > a').all():
            box = btn.bounding_box()
            assert box and 0 <= box['x'] and box['x']+box['width'] <= width, box
            if 760 < width <= 1024:
                assert min(box['width'], box['height']) >= (44 if touch else 40), box

    def activate(target):
        if touch:
            target.tap()
        else:
            target.click()

    ready = rows.filter(has_text='separate first comment')
    expect(ready.get_by_role('button', name='Copy first comment')).to_be_visible()
    expect(ready.get_by_role('button', name='Mark as posted')).to_be_visible()
    more = ready.get_by_role('button', name='More', exact=True)
    activate(more)
    menu = ready.get_by_role('menu')
    expect(menu).to_be_visible()
    expect(menu.get_by_role('menuitem').first).to_be_focused()
    box = menu.bounding_box()
    assert box and 0 <= box['x'] and box['x']+box['width'] <= width, box
    fits()
    page.keyboard.press('Escape')
    expect(menu).to_be_hidden()
    expect(more).to_be_focused()
    activate(rows.filter(has_text='Specific tablet draft').get_by_role('button', name='Edit'))
    expect(page.locator('#s-composer')).to_be_visible()
    expect(page.locator('#p-text')).to_have_value('Specific tablet draft')
    assert page.evaluate("localStorage.getItem('sm-posts')") == snapshot
    assert not external, external
    ctx.close()
    print(width, 'touch' if touch else 'mouse', theme, 'PASS width, visible controls, More, Escape and exact Edit', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                               args=['--no-sandbox','--disable-dev-shm-usage'])
        for size in (768, 820, 1024, 761, 390, 1440):
            for is_touch, scheme in [(True,'dark'), (False,'light')]:
                check(b, size, is_touch, scheme)
