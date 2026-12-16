"""Independent Stage 03: local Compose to Queue with explicit preview truth."""
import os
from base64 import b64decode
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://omni-stage03.test/'
MAIN = 'New studio sample, behind the scenes. #Studio'
SIDE = 'Sample studio production case study.'
COMMENT = 'First comment for the studio example.'
PRIMARY = '@qa_studio'
OTHER = '@second_studio'
SIDE_ACCOUNT = '@qa_case_study'
DATE = '2030-01-12'
TIME = '13:25'
# 0.5-second generated VP9 color frame, no real footage or network source.
SAMPLE_VIDEO = (
    'GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAILEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZU'
    'rmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggH17AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxM'
    'YXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAf0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIOvhkgqq8gd6cgQAitZyDdW5k'
    'iIEAhoVWX1ZQOYOBASPjg4QO5rKA4JCwgTC6gSCagQJVsIRVuYEBElTDZ0B/c3OfY8CAZ8iZRaOHRU5DT0RFUkSHjExhdmY2MS43'
    'LjEwM3Nz2mPAi2PFiDr4ZIKqvIHeZ8ilRaOHRU5DT0RFUkSHmExhdmM2MS4xOS4xMDEgbGlidnB4LXZwOWfIoUWjiERVUkFUSU9O'
    'RIeTMDA6MDA6MDAuNTAwMDAwMDAwAB9DtnXI54EAo66BAACAgkmDQgAC8AH2ADgkHBhKAAAwYAAACjP//8REA/////zdsv////+o'
    'BQAAo5OBAPoAhgBAkpwAUAAAAyAAAAz4HFO7a5G7j7OBALeK94EB8YIBqPCBAw=='
)

def png(name, colour):
    with BytesIO() as data:
        Image.new('RGB', (48,32), colour).save(data, format='PNG')
        return {'name':name, 'mimeType':'image/png', 'buffer':data.getvalue()}

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    for width in (390,1440):
        c = b.new_context(viewport={'width':width,'height':930}, is_mobile=width < 500, has_touch=width < 500, reduced_motion='reduce')
        rejected = []
        def serve(route):
            req = route.request
            if not req.url.startswith(BASE) or req.method != 'GET' or urlsplit(req.url).path.startswith('/api/'):
                rejected.append((req.method,req.url))
                return route.abort()
            file = ROOT/(urlsplit(req.url).path.strip('/') or 'index.html')
            return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
        c.route('**/*',serve)
        c.add_init_script("""if (window===top) {
            localStorage.setItem('sm-onboard-manual','1');
            if (!localStorage.getItem('sm-accounts-list')) localStorage.setItem('sm-accounts-list',JSON.stringify([
             {name:'Instagram',user:'@qa_studio'},{name:'Instagram',user:'@second_studio'},{name:'LinkedIn Profile',user:'@qa_case_study'}
            ]));
        }""")
        p = c.new_page()
        p.on('pageerror', lambda e: rejected.append(str(e)))
        p.set_default_timeout(6000)
        l = p.locator
        nav = '#bottomnav' if width < 500 else '#nav'
        def activate(control):
            if width < 500:
                control.tap()
            else:
                control.press('Enter')
        def tab(name):
            activate(l(f'{nav} [data-s="{name}"]'))
        p.goto(BASE,wait_until='load')
        tab('composer')
        l('#p-account').select_option(PRIMARY)
        expect(l('.pv-caption')).to_have_text('Write a caption to see the preview')
        expect(l('#pv-when')).to_have_text('No date')
        expect(l('.pv-handle')).to_have_text('Preview')
        activate(l('#add-post-btn'))
        expect(l('#p-text')).to_be_focused()
        expect(l('#p-text')).to_have_attribute('aria-invalid','true')
        l('#p-text').fill(MAIN)
        expect(l('#p-text')).not_to_have_attribute('aria-invalid','true')
        l('#p-comment').fill(COMMENT)
        l('#p-date').fill(DATE)
        l('#p-time').fill(TIME)
        l('#p-tz').select_option('Europe/London')
        expect(l('.pv-name')).to_have_text(PRIMARY)
        expect(l('.pv-caption')).to_have_text(MAIN)
        expect(l('.pv-comment')).to_contain_text(COMMENT)
        expect(l('#pv-when')).to_contain_text(DATE)
        expect(l('#pv-when')).to_contain_text(TIME)
        expect(l('#pv-when')).to_contain_text('Europe/London')
        expect(l('#p-status')).to_have_value('draft')
        expect(l('.pv-handle')).to_have_text('Preview')
        l('#p-type').select_option('carousel')
        expect(l('.pv-handle')).to_have_text('Carousel · Preview')
        l('#p-media-file').set_input_files(png('one-real-slide.png','purple'))
        expect(l('.pv-media-box img')).to_be_visible()
        expect(l('.pv-carousel-pill')).to_have_count(0)
        expect(l('.pv-carousel-dots')).to_have_count(0)
        expect(l('[data-pv-slide-step]')).to_have_count(0)
        l('#p-media-file').set_input_files({'name':'invalid.txt','mimeType':'text/plain','buffer':b'Not a media file'})
        expect(l('#s-composer').get_by_role('status').filter(has_text='Choose a supported image or video')).to_contain_text('Your draft and previous media were kept')
        expect(l('#attached-media')).to_contain_text('one-real-slide.png')
        expect(l('.pv-media-box img')).to_be_visible()
        expect(l('.pv-caption')).to_have_text(MAIN)
        local_video = {'name':'studio-clip.webm','mimeType':'video/webm','buffer':b64decode(SAMPLE_VIDEO)}
        l('#p-carousel-files').set_input_files([local_video])
        expect(l('#carousel-strip [data-slide-select]')).to_have_count(2)
        expect(l('#pv-body video[controls]')).to_be_visible()
        p.wait_for_function("() => document.querySelector('#pv-body video')?.videoWidth === 48")
        expect(l('.pv-carousel-pill')).to_have_text('2/2')
        expect(l('.pv-carousel-dots i')).to_have_count(2)
        expect(l('[data-pv-slide-step]')).to_have_count(2)
        l('#p-carousel-files').set_input_files([png('third.png','green')])
        expect(l('#carousel-strip [data-slide-select]')).to_have_count(3)
        expect(l('.pv-carousel-pill')).to_have_text('3/3')
        activate(l('[data-pv-slide-step="-1"]'))
        expect(l('#carousel-strip button[aria-pressed=true]')).to_have_accessible_name('Preview slide 2 of 3: studio-clip.webm')
        expect(l('.pv-carousel-pill')).to_have_text('2/3')
        expect(l('[data-pv-slide-step="-1"]')).to_be_visible()
        if width == 1440:
            expect(l('[data-pv-slide-step="-1"]')).to_be_focused()
            p.keyboard.press('Enter')
            expect(l('.pv-carousel-pill')).to_have_text('1/3')
            expect(l('[data-pv-slide-step="-1"]')).to_be_focused()
            activate(l('[data-pv-slide-step="1"]'))
            expect(l('[data-pv-slide-step="1"]')).to_be_focused()
            p.keyboard.press('Enter')
        else:
            activate(l('[data-pv-slide-step="1"]'))
        expect(l('.pv-carousel-pill')).to_have_text('3/3')
        expect(l('.pv-carousel-dots i')).to_have_count(3)
        activate(l('#carousel-strip [data-slide-select="0"]'))
        expect(l('.pv-carousel-pill')).to_have_text('1/3')
        if not l('#caption-options').evaluate('el => el.open'):
            l('#caption-options summary').click()
        l('#p-variant-li').fill(SIDE)
        l('#pv-select').select_option('LinkedIn Profile')
        expect(l('#pv-route')).to_contain_text('Preview only. Queue destination: Instagram')
        expect(l('.pv-caption')).to_have_text(SIDE)
        expect(l('#p-account')).to_have_value(PRIMARY)
        activate(l('#cross-chips [data-cross="LinkedIn Profile"]'))
        l('#cross-targets [data-cross-account="LinkedIn Profile"]').select_option(SIDE_ACCOUNT)
        expect(l('.pv-name')).to_have_text(SIDE_ACCOUNT)
        expect(l('.pv-handle')).to_contain_text('Profile · Preview')
        expect(l('#pv-route')).to_contain_text('Side destination: LinkedIn Profile ' + SIDE_ACCOUNT)
        l('#p-account').select_option(OTHER)
        l('#pv-select').select_option('Instagram')
        expect(l('.pv-name')).to_have_text(OTHER)
        expect(l('.pv-caption')).to_have_text(MAIN)
        tab('queue')
        tab('composer')
        p.reload(wait_until='load')
        expect(l('#p-text')).to_have_value(MAIN)
        expect(l('#p-account')).to_have_value(OTHER)
        expect(l('#p-comment')).to_have_value(COMMENT)
        expect(l('#p-date')).to_have_value(DATE)
        expect(l('#p-time')).to_have_value(TIME)
        expect(l('#p-tz')).to_have_value('Europe/London')
        expect(l('#p-variant-li')).to_have_value(SIDE)
        expect(l('#carousel-strip [data-slide-select]')).to_have_count(3)
        expect(l('#cross-targets [data-cross-account="LinkedIn Profile"]')).to_have_value(SIDE_ACCOUNT)
        activate(l('#add-post-btn'))
        expect(l('#toast')).to_contain_text('1 side post added')
        tab('queue')
        cards = l('#posts .item')
        expect(cards).to_have_count(2)
        expect(cards.filter(has_text=MAIN)).to_contain_text(OTHER)
        expect(cards.filter(has_text=SIDE)).to_contain_text(SIDE_ACCOUNT)
        expect(cards.filter(has_text=SIDE)).to_contain_text('3 carousel slides')
        p.reload(wait_until='load')
        expect(cards.filter(has_text=MAIN)).to_contain_text('3 carousel slides')
        activate(cards.filter(has_text=MAIN).get_by_role('button',name='Edit',exact=True))
        expect(l('#p-date')).to_have_value(DATE)
        expect(l('#p-time')).to_have_value(TIME)
        expect(l('#p-tz')).to_have_value('Europe/London')
        expect(l('#p-text')).to_have_value(MAIN)
        activate(l('#carousel-strip [data-slide-del="2"]'))
        expect(l('.pv-carousel-pill')).to_have_text('1/2')
        activate(l('#carousel-strip [data-slide-del="1"]'))
        expect(l('.pv-media-box img')).to_be_visible()
        expect(l('.pv-carousel-pill')).to_have_count(0)
        expect(l('[data-pv-slide-step]')).to_have_count(0)
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not rejected, rejected
        print(width,'PASS 1/2/3 real slides and mixed-media navigation; invalid attachment preserves draft; caption, account, variant and schedule survive Queue, reload and edit; no provider/API or network write',flush=True)
        c.close()
    b.close()
