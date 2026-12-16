"""Check the Personal starter example without renaming anyone's saved tags."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = 'localhost:8794'
BASE = f'http://{HOST}/#'
NAME = 'Digital marketing'
TAGS = '#digitalmarketing #digitalagency #webdesign #seo #socialmediamarketing'
SAVED = [
    {'kind': 'hashtag', 'name': 'Pixel2Tech', 'content': '#pixel2tech #OwnCampaign'},
    {'kind': 'hashtag', 'name': 'Pixel2Tech (custom)', 'content': '#pixel2tech #OwnCopy'},
]
POST = {
    'id': 204, 'platform': 'Instagram', 'account': '@fixture', 'status': 'draft',
    'text': 'Existing caption #pixel2tech', 'comment': '#pixel2tech #HistoricalTags',
}

def visit(browser, width, existing):
    context = browser.new_context(
        viewport={'width': width, 'height': 900}, is_mobile=width < 500,
        has_touch=width < 500, service_workers='block',
        permissions=['clipboard-read', 'clipboard-write'],
    )
    context.set_default_timeout(5000)
    external = []

    def route(req):
        url = urlsplit(req.request.url)
        if url.netloc != HOST or url.path.startswith('/api/'):
            external.append(req.request.url)
            return req.abort()
        path = ROOT / (url.path.strip('/') or 'index.html')
        return req.fulfill(path=path) if path.is_file() else req.fulfill(status=404)

    context.route('**/*', route)
    if existing:
        seed = {'sm-accounts-list': [{'name': 'Instagram', 'user': '@fixture'}],
                'sm-custom': SAVED, 'sm-posts': [POST]}
        context.add_init_script('for (const [k,v] of Object.entries('+json.dumps(seed)+')) '
                                'if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(v));')
    page = context.new_page()
    page.goto(BASE + 'library')
    loc = page.locator
    if loc('#entry-manual').is_visible():
        loc('#entry-manual').click()
    expect(loc('#s-library')).to_be_visible()

    def row(title):
        exact = page.get_by_text(title, exact=True)
        return loc('#tags .item').filter(has=exact)

    def custom():
        return page.evaluate("JSON.parse(localStorage.getItem('sm-custom')||'[]')")

    def backup():
        page.goto(BASE + 'settings')
        with page.expect_download() as downloaded:
            page.get_by_role('button', name='Export backup', exact=True).press('Enter')
        return json.loads(Path(downloaded.value.path()).read_text())

    if not existing:
        old_label = loc('#tags').get_by_text('Pixel2Tech', exact=True)
        expect(old_label).to_have_count(0, timeout=1500)
    starter = row(NAME)
    expect(starter).to_have_count(1)
    expect(starter.locator('.desc')).to_have_text(TAGS)
    starter.locator('[data-act="copyText"]').press('Enter')
    expect(loc('#toast')).to_contain_text('Hashtags copied')
    assert page.evaluate('navigator.clipboard.readText()') == TAGS

    if existing:
        assert custom() == SAVED
        page.reload()
        own = row('Pixel2Tech')
        expect(own.locator('.desc')).to_have_text(SAVED[0]['content'])
        expect(row('Pixel2Tech (custom)').locator('.desc')).to_have_text(SAVED[1]['content'])
        own.get_by_role('button', name='Add to first comment', exact=True).press('Enter')
        expect(loc('#s-composer')).to_be_visible()
        expect(loc('#p-comment')).to_have_value(SAVED[0]['content'])
        page.reload()
        expect(loc('#p-comment')).to_have_value(SAVED[0]['content'])
        current = backup()
        assert current['customItems'] == SAVED
        exported = next(post for post in current['posts'] if post['id'] == POST['id'])
        assert all(exported[k] == v for k, v in POST.items())
        assert page.evaluate("JSON.parse(localStorage.getItem('sm-posts'))") == [POST]
    else:
        assert custom() == []
        page.goto(BASE + 'composer')
        old_chip = loc('#tag-suggest').get_by_role('button', name='Add Pixel2Tech to first comment')
        expect(old_chip).to_have_count(0)
        chip = loc('#tag-suggest').get_by_role('button', name=f'Add {NAME} to first comment', exact=True)
        loc('#p-comment').fill('Keep #seo')
        chip.press('Enter')
        expected = 'Keep #seo #digitalmarketing #digitalagency #webdesign #socialmediamarketing'
        expect(loc('#p-comment')).to_have_value(expected)
        page.reload()
        expect(loc('#p-comment')).to_have_value(expected)
        assert custom() == []
        assert backup()['customItems'] == []
        page.goto(BASE + 'library')
        starter.get_by_role('button', name='Edit', exact=True).press('Enter')
        expect(loc('#ask-input')).to_have_value(NAME + ' (custom)')
        loc('#ask-input').fill('My marketing tags')
        loc('#ask-ok').click()
        expect(loc('#ask-textarea')).to_have_value(TAGS)
        loc('#ask-ok').click()
        own = row('My marketing tags')
        expect(own).to_be_visible()
        page.goto(BASE + 'composer')
        loc('#p-comment').fill('')
        page.goto(BASE + 'library')
        own.get_by_role('button', name='Add to first comment', exact=True).press('Enter')
        expect(loc('#s-composer')).to_be_visible()
        expect(loc('#p-comment')).to_have_value(TAGS)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not external, external
    print(width, 'existing saved tags, post and backup' if existing else
          'fresh generic example, clipboard, Composer and saved copy', 'PASS', flush=True)
    context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in (320, 390, 1440):
        visit(browser, width, False)
        visit(browser, width, True)
    browser.close()
