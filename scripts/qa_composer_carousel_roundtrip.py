"""Local Compose carousel attachments must survive Queue, reload, and Edit."""
import os
from io import BytesIO
from pathlib import Path
from urllib.parse import urlparse

from PIL import Image
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
base = 'http://localhost:8794/'


def image(name, color):
    with BytesIO() as buf:
        Image.new('RGB', (32, 24), color).save(buf, format='PNG')
        return dict(name=name, mimeType='image/png', buffer=buf.getvalue())


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox', '--disable-dev-shm-usage'])
    for width in (320, 390, 1440):
        context = browser.new_context(viewport=dict(width=width, height=930), is_mobile=width < 500, has_touch=width < 500, service_workers='block')
        foreign = []

        def route(request):
            url = urlparse(request.request.url)
            if url.netloc != 'localhost:8794':
                foreign.append(url.geturl())
                return request.abort()
            path = root / (url.path.strip('/') or 'index.html')
            return request.fulfill(path=path) if path.is_file() else request.fulfill(status=404)

        context.route('**/*', route)
        context.add_init_script('''if (!localStorage.getItem('sm-accounts-list')) localStorage.setItem('sm-accounts-list',JSON.stringify([{name:'Instagram',user:'@composer_test'},{name:'LinkedIn Profile',user:'@carousel_test'}]));''')
        page = context.new_page()
        page.set_default_timeout(7000)
        page.goto(base + '#composer', wait_until='load')
        loc = page.locator
        nav = '#bottomnav' if width < 500 else '#nav'
        loc(f'{nav} [data-s="composer"]').click()
        if loc('#entry-manual').is_visible():
            loc('#entry-manual').click()
        caption = f'Sample carousel round-trip at {width}px'
        loc('#p-text').fill(caption)
        loc('#p-type').select_option('carousel')
        loc('#p-carousel-files').set_input_files([image('first.png', 'red'), image('second.png', 'blue')])
        expect(loc('#carousel-strip [data-slide-select]')).to_have_count(2)
        # Add a second destination and an independent caption while reusing the slides.
        loc('#cross-chips [data-cross="LinkedIn Profile"]').click()
        destination = loc('#cross-targets [data-cross-account="LinkedIn Profile"]')
        destination.select_option(index=1)
        side_caption = f'LinkedIn carousel variant {width}px'
        if not loc('#caption-options').evaluate('el => el.open'):
            loc('#caption-options summary').click()
        loc('#p-variant-li').fill(side_caption)
        loc('#add-post-btn').click()
        expect(loc('#toast')).to_contain_text('1 side post')
        rows_before = page.evaluate("caption=>JSON.parse(localStorage.getItem('sm-posts')).filter(post=>post.text===caption)", caption)
        assert len(rows_before) == 2, rows_before
        row_before = next(item for item in rows_before if item['platform'] == 'Instagram')
        side_before = next(item for item in rows_before if item['platform'] == 'LinkedIn Profile')
        assert side_before['media_items'] == row_before['media_items']
        assert side_before['variants']['LinkedIn Profile'] == side_caption
        assert [slide['name'] for slide in row_before['media_items']] == ['first.png', 'second.png']

        page.reload(wait_until='load')
        nav = '#bottomnav' if width < 500 else '#nav'
        loc(f'{nav} [data-s="queue"]').click()
        card = loc(f"#posts .item[data-post-id='{row_before['id']}']")
        side_card = loc(f"#posts .item[data-post-id='{side_before['id']}']")
        expect(side_card).to_contain_text(side_caption)
        expect(side_card).to_contain_text('2 carousel slides')
        expect(card).to_contain_text('2 carousel slides')
        expect(card.get_by_role('button', name='Download media', exact=True)).to_have_count(0)
        assert page.evaluate("id=>JSON.parse(localStorage.getItem('sm-posts')).find(p=>p.id===id).status", row_before['id']) == row_before['status']
        assert page.evaluate('document.documentElement.scrollWidth') <= width
        # Hide both carousel destinations with an old Queue search.
        qfilter = loc('#q-filter-toggle')
        if qfilter.is_visible() and qfilter.get_attribute('aria-expanded') == 'false':
            qfilter.click()
        search = loc('#q-search')
        previous_filter = 'Nothing matches this older search'
        search.fill(previous_filter)
        expect(loc('#posts [data-post-id]')).to_have_count(0)
        page.goto(base+'#dashboard')
        overview_card = loc(f"#dash-next .item[data-post-id='{row_before['id']}']")
        expect(overview_card.get_by_role('button', name='Download media', exact=True)).to_have_count(0)
        open_slides = overview_card.get_by_role('link', name='See Carousel slides in Queue')
        if width < 500:
            open_slides.tap()
        else:
            open_slides.focus()
            page.keyboard.press('Enter')
        expect(card).to_be_visible()  # Fails before the exact handoff: the generic Queue search hides it.
        expect(page).to_have_url(base+'#queue?post='+str(row_before['id']))
        expect(loc('#posts [data-post-id]')).to_have_count(1)
        expect(loc('#q-day-scope')).to_be_focused()
        expect(card.get_by_text('Open carousel media (2)', exact=True)).to_be_visible()
        expect(search).to_have_value(previous_filter)
        assert page.evaluate("caption=>JSON.parse(localStorage.getItem('sm-posts')).filter(post=>post.text===caption)", caption) == rows_before
        page.go_back()
        expect(overview_card).to_be_visible()
        page.go_forward()
        expect(card).to_be_visible()
        loc('#q-day-scope').get_by_role('button',name='Return to Queue',exact=True).click()
        expect(page).to_have_url(base+'#queue')
        expect(search).to_have_value(previous_filter)
        expect(loc('#posts [data-post-id]')).to_have_count(0)
        page.go_back()
        expect(overview_card).to_be_visible()
        open_slides.click()
        page.reload(wait_until='load')
        expect(card).to_be_visible()
        expect(loc('#posts [data-post-id]')).to_have_count(1)
        carousel = card.locator('details').filter(has_text='Open carousel media')
        carousel.locator('summary').press('Enter')
        expect(carousel.locator('ol li')).to_have_count(2)
        for i, (name, colour) in enumerate((('first.png', 'red'), ('second.png', 'blue')), start=1):
            expect(carousel.locator('ol li').nth(i - 1)).to_contain_text(name)
            with page.expect_download() as slide:
                carousel.get_by_role('button', name=f'Download slide {i}', exact=True).click()
            assert slide.value.suggested_filename == name
            assert Path(slide.value.path()).read_bytes() == image(name, colour)['buffer']

        card.get_by_role('button', name='Edit', exact=True).click()
        expect(loc('#carousel-strip [data-slide-select]')).to_have_count(2)
        expect(loc('#carousel-strip [data-slide-select]').nth(0)).to_have_attribute('aria-label', 'Preview slide 1 of 2: first.png')
        expect(loc('#carousel-strip [data-slide-select]').nth(1)).to_have_attribute('aria-label', 'Preview slide 2 of 2: second.png')
        loc('#p-text').fill(caption + ' edited')
        loc('#add-post-btn').click()
        expect(loc('#toast')).to_contain_text('Post updated')
        row_after = page.evaluate("id=>JSON.parse(localStorage.getItem('sm-posts')).find(post=>post.id===id)", row_before['id'])
        assert row_after['text'] == caption + ' edited'
        assert row_after['media_items'] == row_before['media_items'], (row_after, row_before)
        # Editing a queued post must not displace a different unsaved carousel.
        loc(f'{nav} [data-s="composer"]').click()
        loc('#p-text').fill('Independent draft, keep original slide order')
        loc('#p-type').select_option('carousel')
        loc('#p-carousel-files').set_input_files([image('separate-a.png', 'green'), image('separate-b.png', 'white')])
        expect(loc('#carousel-strip [data-slide-select]')).to_have_count(2)
        loc('#carousel-strip [data-slide-select]').nth(1).click()
        loc(f'{nav} [data-s="queue"]').click()
        card.get_by_role('button', name='Edit', exact=True).click()
        expect(loc('#carousel-strip [data-slide-select]').nth(0)).to_have_attribute('aria-label', 'Preview slide 1 of 2: first.png')
        loc('#cancel-edit').click()
        expect(loc('#p-text')).to_have_value('Independent draft, keep original slide order')
        expect(loc('#carousel-strip [data-slide-select]')).to_have_count(2)
        expect(loc('#carousel-strip [data-slide-select]').nth(1)).to_have_attribute('aria-label', 'Preview slide 2 of 2: separate-b.png')
        with page.expect_download() as restored:
            loc('#media-download-original').click()
        assert Path(restored.value.path()).read_bytes() == image('separate-b.png', 'white')['buffer']
        page.reload(wait_until='load')
        expect(loc('#carousel-strip [data-slide-select]')).to_have_count(2)
        expect(loc('#carousel-strip [data-slide-select]').nth(0)).to_have_attribute('aria-label', 'Preview slide 1 of 2: separate-a.png')
        print(width, 'queued Edit/cancel restores the independent carousel and original bytes after reload',flush=True)
        # Reducing one copy to one slide must not leave the old carousel strip or
        # mutate the separate destination's post.
        loc(f'{nav} [data-s="queue"]').click()
        card.get_by_role('button', name='Edit', exact=True).click()
        loc('#carousel-strip [data-slide-del="1"]').click()
        expect(loc('#carousel-strip [data-slide-select]')).to_have_count(0)
        loc('#add-post-btn').click()
        expect(loc('#toast')).to_contain_text('Post updated')
        page.reload(wait_until='load')
        loc(f'{nav} [data-s="composer"]').click()
        expect(loc('#p-text')).to_have_value('Independent draft, keep original slide order')
        expect(loc('#carousel-strip [data-slide-select]').nth(1)).to_have_attribute('aria-label', 'Preview slide 2 of 2: separate-b.png')
        loc(f'{nav} [data-s="queue"]').click()
        expect(card).not_to_contain_text('2 carousel slides')
        expect(card.get_by_text('Open carousel media', exact=False)).to_have_count(0)
        expect(side_card).to_contain_text('2 carousel slides')
        # Supply only an in-memory, fictional signed-in state. The guard must
        # return before contacting any personal sync endpoint.
        page.evaluate("""() => {
          backend.url = location.origin;
          backend.token = 'isolated-demo-session';
          document.querySelector('#be-url').value=location.origin;
        }""")
        page.evaluate("backendPushInner()")
        expect(loc('#toast')).to_contain_text('Sync paused: multi-slide Personal posts')
        page.evaluate("backendPullInner()")
        expect(loc('#toast')).to_contain_text('Sync paused: multi-slide Personal posts')
        assert page.evaluate("() => JSON.parse(localStorage.getItem('sm-posts')).some(p=>p.media_items?.length===2)")
        assert not foreign, foreign
        print(f'{width}px: local Queue carousel count, ordered original downloads match bytes and do not post; both destinations retain media on reload; one-slide edit is isolated', flush=True)
        context.close()
    browser.close()
