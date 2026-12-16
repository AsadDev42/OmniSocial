"""Find every workspace destination and reopen a titled draft from search."""
from pathlib import Path
from urllib.parse import urlsplit
import os
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
base = 'http://localhost:8873/'
queries = {
    'sites': 'bio link', 'dashboard': 'overview', 'composer': 'new post',
    'queue': 'scheduled posts', 'calendar': 'feed preview', 'library': 'import posts csv',
    'contacts': 'crm', 'outreach': 'follow ups', 'whatsapp': 'whatsapp inbox',
    'inbox': 'manual inbox', 'analytics': 'reports', 'competitors': 'playbook',
    'campaigns': 'ai assistant', 'accounts': 'add account', 'connect': 'connect accounts',
    'team': 'invite teammate', 'settings': 'restore backup',
}

def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != 'localhost:8873' or url.path.startswith('/api/'):
        return route.abort()
    file = root / (url.path.strip('/') or 'index.html')
    return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in (390, 1440):
        page = browser.new_page(viewport={'width': width, 'height': 900})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.route('**/*', serve)
        page.set_default_timeout(10000)
        page.goto(base)
        page.locator('#entry-manual').click()
        page.evaluate("""localStorage.setItem('sm-posts', JSON.stringify([
          {id:101,status:'draft',platform:'YouTube',post_type:'video',text:'Sample description',youtube_title:'Orchid atlas'},
          {id:102,status:'draft',platform:'YouTube',post_type:'video',text:'Sample description',youtube_title:'Other title'}
        ]))""")
        page.reload()
        search = page.locator('#cmd-input')
        page.locator('#cmd-open').click()
        labels = page.locator('#cmd-list .cmd-item').filter(has_text='Section').all_inner_texts()
        assert len(set(labels)) == len(labels) == len(queries), labels
        page.keyboard.press('Escape')
        page.keyboard.press('Control+k')
        search.fill('Inbox')
        expect(page.locator('#cmd-list .cmd-item')).to_have_count(1)
        page.keyboard.press('Escape')
        for route, query in queries.items():
            page.keyboard.press('Control+k')
            search.fill(query)
            expect(page.locator('#cmd-list .cmd-item').first).to_contain_text('Section')
            search.press('Enter')
            expect(page.locator('#s-' + route)).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), route
        page.keyboard.press('Control+k')
        search.fill('atlas orchid')
        expect(page.locator('#cmd-list .cmd-item')).to_have_count(1)
        expect(page.locator('#cmd-list')).to_contain_text('Orchid atlas')
        search.press('Enter')
        expect(page.locator('#p-youtube-title')).to_have_value('Orchid atlas')
        expect(page.locator('#p-text')).to_have_value('Sample description')
        assert not errors, errors
        print(width, 'PASS all 17 destinations and exact YouTube draft')
        page.close()
    browser.close()
