"""Homepage preview shortcut and separate WhatsApp capability link."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://home-channel.test/OmniSocial/'

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                         args=['--no-sandbox', '--disable-dev-shm-usage'])
    for width, theme in ((320, 'dark'), (390, 'light'), (1440, 'dark')):
        context = browser.new_context(viewport={'width': width, 'height': 820},
                                      has_touch=width < 700, color_scheme=theme,
                                      reduced_motion='reduce', service_workers='block')
        def serve(route):
            if not route.request.url.startswith(BASE) or route.request.method != 'GET':
                return route.abort()
            path = (ROOT / urlsplit(route.request.url).path.removeprefix('/OmniSocial/')).resolve()
            if path.is_dir():
                path /= 'index.html'
            return route.fulfill(path=path) if path.is_relative_to(ROOT) and path.is_file() else route.fulfill(status=404)

        context.route('**/*', serve)
        page = context.new_page()
        page.goto(BASE + 'website/')
        strip = page.get_by_role('region', name='Preview a post')
        caption = page.locator('#try-text')
        caption.fill('Keep my draft when switching channels.')
        history = page.evaluate('history.length')
        shortcut = strip.get_by_role('button', name='LinkedIn')
        assert shortcut.bounding_box()['height'] >= (44 if width < 700 else 40)
        if width < 700:
            shortcut.tap()
        else:
            shortcut.focus()
            page.keyboard.press('Enter')
        select = page.locator('#try-platform')
        expect(select).to_have_value('LinkedIn Profile')
        expect(select).to_be_focused()
        expect(select).to_be_in_viewport()
        expect(shortcut).to_have_attribute('aria-pressed', 'true')
        expect(caption).to_have_value('Keep my draft when switching channels.')
        assert page.evaluate('history.length') == history
        assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
        expect(strip.get_by_role('button', name='WhatsApp')).to_have_count(0)
        strip.get_by_role('link', name='WhatsApp messaging').click()
        expect(page).to_have_url(BASE + 'website/platforms.html#whatsapp-business')
        expect(page.locator('#whatsapp-business')).to_be_in_viewport()
        expect(page.locator('#whatsapp-business').locator('..')).to_contain_text('Not a feed post.')
        print(f'{width}px {theme}: exact feed preview keeps draft and focus; WhatsApp opens its own guide')
        context.close()
    browser.close()
