"""Run with Playwright and CHROMIUM_PATH (optional); exercises the actual Contacts page."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://localhost:8830'
CONTACTS = [
    {'id': 'alpha', 'name': 'Alpha Test Lead', 'stage': 'lead'},
    {'id': 'beta', 'name': 'Beta Test Customer', 'stage': 'customer'},
]

def route(request):
    url = urlsplit(request.request.url)
    if url.netloc != 'localhost:8830':
        return request.abort()
    asset = ROOT / (url.path.strip('/') or 'index.html')
    return request.fulfill(path=asset) if asset.is_file() else request.fulfill(status=404)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in (390, 1440):
        ctx = browser.new_context(viewport={'width': width, 'height': 950}, service_workers='block')
        ctx.add_init_script('localStorage.setItem("sm-contacts", ' + json.dumps(json.dumps(CONTACTS)) + ')')
        ctx.add_init_script('localStorage.setItem("sm-onboard-manual", "1")')
        ctx.route('**/*', route)
        page = ctx.new_page()
        page.set_default_timeout(5000)
        page.goto(ORIGIN + '/#contacts')
        detail = page.locator('#crm-detail')
        expect(detail).to_contain_text('Alpha Test Lead', timeout=5000)
        page.get_by_role('combobox', name='Filter contacts by stage').select_option('customer')
        expect(page.locator('#crm-count')).to_have_text('1 of 2 contacts')
        expect(detail).to_contain_text('Beta Test Customer', timeout=1200)
        page.get_by_role('searchbox', name='Search contacts').fill('nothing matches')
        expect(page.locator('#crm-list')).to_contain_text('No matching contacts.')
        expect(detail).not_to_contain_text('Beta Test Customer')
        expect(detail.locator('#crm-note-form')).to_have_count(0)
        page.get_by_role('button', name='Clear filters', exact=True).click()
        expect(page.locator('#crm-count')).to_have_text('2 contacts')
        expect(detail).to_contain_text('Alpha Test Lead')
        assert json.loads(page.evaluate('localStorage.getItem("sm-contacts")')) == CONTACTS
        print(width, 'PASS: stage filter, search empty state and clear filters keep details in scope')
        ctx.close()
    browser.close()
