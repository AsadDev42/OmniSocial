"""Exercise Gallery → Compose replacement using an isolated browser and a synthetic file."""
import base64
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://localhost:8794/'
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+nZ1sAAAAASUVORK5CYII=')
LINK = 'https://example.invalid/original.png'


def intercept(route):
    url = urlsplit(route.request.url)
    if url.netloc != 'localhost:8794':
        return route.abort()
    file = ROOT / (url.path.strip('/') or 'index.html')
    return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in (390, 1440):
        ctx = browser.new_context(viewport={'width': width, 'height': 900}, is_mobile=width == 390,
                                  has_touch=width == 390, service_workers='block')
        ctx.route('**/*', intercept)
        ctx.add_init_script('localStorage.setItem("sm-onboard-manual", "1")')
        page = ctx.new_page()
        page.set_default_timeout(5000)
        page.goto(ORIGIN + '#composer')
        page.locator('#p-text').fill('Keep this caption')
        page.locator('#p-media').fill(LINK)
        page.goto(ORIGIN + '#library')
        page.locator('#lib-upload-input').set_input_files(dict(name='replacement.png', mimeType='image/png', buffer=PNG))
        use = page.locator('[data-lib-compose]')
        expect(use).to_be_visible()
        use.click()
        expect(page.locator('#ask-dialog')).to_be_visible(timeout=1500)
        page.locator('#ask-cancel').click()
        expect(page.locator('#s-library')).to_have_class('section active')
        expect(page.locator('#p-media')).to_have_value(LINK)
        use.click()
        page.locator('#ask-ok').click()
        expect(page.locator('#s-composer')).to_have_class('section active')
        expect(page.locator('#attached-media')).to_contain_text('replacement.png')
        expect(page.locator('#p-text')).to_have_value('Keep this caption')
        page.reload()
        expect(page.locator('#attached-media')).to_contain_text('replacement.png')
        expect(page.locator('#p-text')).to_have_value('Keep this caption')
        print(width, 'PASS: cancel preserves existing media, confirm replaces it, reload restores replacement', flush=True)
        ctx.close()
    browser.close()
