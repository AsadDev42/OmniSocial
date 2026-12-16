"""Exercise exact Personal restore and the device-file notice on an unqueued draft."""
from datetime import date, timedelta
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit
import json
import os
from PIL import Image
from playwright.sync_api import expect, sync_playwright
ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://localhost:8794/'
FILE_TYPES = 'image/png'

def png(name, color):
    with BytesIO() as stream:
        Image.new('RGB', (120, 80), color).save(stream, format='PNG')
        return dict(name=name, mimeType=FILE_TYPES, buffer=stream.getvalue())

def make_context(browser, width):
    cx = browser.new_context(viewport={'width':width, 'height':900},
        is_mobile=width==390, has_touch=width==390, service_workers='block', accept_downloads=True)
    network = []
    def route(r):
        u = urlsplit(r.request.url)
        if u.netloc != 'localhost:8794':
            network.append(u.netloc)
            return r.abort()
        if u.path == '/fixture-draft-reference.png':
            return r.fulfill(body=png('reference.png','plum')['buffer'],content_type=FILE_TYPES)
        path = ROOT / (u.path.strip('/') or 'index.html')
        if u.path.startswith('/api/'):
            network.append(u.path)
        return r.fulfill(path=path) if path.is_file() else r.fulfill(status=404)
    cx.route('**/*', route)
    p = cx.new_page()
    p.set_default_timeout(6000)
    p.on('dialog', lambda d: d.accept() if d.type=='beforeunload' else d.dismiss())
    return cx, p, network

def go(p, screen):
    p.goto(BASE+'#'+screen)

def enter_local(p):
    go(p, 'composer')
    if p.locator('#entry-manual').is_visible():
        p.locator('#entry-manual').click()
    expect(p.locator('#p-text')).to_be_visible()

def add_account(p, handle):
    p.locator('#composer-add-account').click()
    p.locator('#ask-ok').click()
    p.locator('#ask-input').fill(handle)
    p.locator('#ask-ok').click()
    expect(p.locator('#p-account')).to_have_value(handle)

def compose(p, caption, files):
    l = p.locator
    l('#p-text').fill(caption)
    l('#p-comment').fill('First comment fixture')
    l('#p-type').select_option('carousel')
    l('#p-carousel-files').set_input_files(files)
    expect(l('#carousel-strip [data-slide-select]')).to_have_count(2)
    expect(l('#composer-attachment-state')).to_contain_text('2 attachments saved')
    l('#p-date').fill((date.today()+timedelta(days=8)).isoformat())
    l('#p-time').fill('16:20')
    l('#p-tz').select_option('UTC')
    return l

def persisted(p, name):
    return p.evaluate("(k)=>JSON.parse(localStorage.getItem(k)||'null')", name)

def export_archive(p):
    go(p, 'settings')
    with p.expect_download() as dl:
        p.get_by_role('button',name='Export backup',exact=True).click()
    return Path(dl.value.path()).read_bytes()

def restore(p, archive, confirmed):
    go(p, 'settings')
    p.locator('input[data-act="importData"]').set_input_files(
        dict(name='verified-personal-backup.json',mimeType='application/json',buffer=archive))
    expect(p.locator('#ask-dialog')).to_be_visible()
    msg = p.locator('#ask-msg').inner_text()
    expect(p.locator('#ask-cancel')).to_be_focused()
    p.locator('#ask-ok' if confirmed else '#ask-cancel').click()
    if confirmed: expect(p.locator('#toast')).to_contain_text('Backup restored')
    return msg

def carousel(p, caption):
    q = p.locator('#posts .item').filter(has_text=caption)
    expect(q).to_be_visible()
    block = q.locator('details').filter(has_text='Open carousel media')
    block.locator('summary').click()
    expect(block.locator('ol li')).to_have_count(2)
    return block

def downloads(p, block, files):
    for i, file in enumerate(files, 1):
        expect(block.locator('ol li').nth(i-1)).to_contain_text(file['name'])
        with p.expect_download() as dl:
            block.get_by_role('button',name=f'Download slide {i}',exact=True).click()
        assert Path(dl.value.path()).read_bytes() == file['buffer']

def add_bio(p,name):
    go(p,'library')
    p.locator('#bio-name').fill(name)
    p.locator('#bio-url').fill('https://fixture.invalid/retained')
    p.get_by_role('button',name='Add link',exact=True).click()
    expect(p.locator('#bio-list')).to_contain_text(name)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'])
    for width in (390,1440):
        display = f'Personal carousel backup {width}'
        files = [png('coral-first.png','coral'), png('violet-second.png','purple')]
        source, p, src_net = make_context(browser,width)
        enter_local(p)
        add_account(p,'@fixture_carousel')
        l = compose(p, display, files)
        l('#p-status').select_option('ready')
        l('#add-post-btn').click()
        expect(l('#toast')).to_contain_text('Added to queue')
        original_row = next(r for r in persisted(p,'sm-posts') if r['text']==display)
        go(p,'queue')
        downloads(p, carousel(p,display), files)
        archive = export_archive(p)
        j = json.loads(archive)
        assert j['scope']=='personal'
        assert len(j['posts'])==1 and j['posts'][0]['account']=='@fixture_carousel'
        assert [s['name'] for s in j['posts'][0]['media_items']]==[f['name'] for f in files]
        assert not {'backendUrl','backendEmail','token'} & j['settings'].keys()
        other, q, tgt_net = make_context(browser,width)
        enter_local(q)
        add_bio(q,'Target link before restore')
        previous = persisted(q,'sm-bio')
        canceled = restore(q,archive,False)
        assert 'replaces 1 bio link' in canceled and persisted(q,'sm-bio')==previous
        message = restore(q,archive,True)
        assert 'Full-resolution files stored on the original device are not included' in message
        assert 'queued post returns as draft' in message
        assert 'Composer draft’s device files' not in message
        q.reload()
        go(q,'queue')
        block = carousel(q,display)
        new_rows = persisted(q,'sm-posts')
        assert len(new_rows)==1
        for k in ['id','text','account','date','time','timezone','comment','media','media_items']:
            assert original_row[k]==new_rows[0][k], k
        assert new_rows[0]['status']=='draft' and new_rows[0]['server_id'] is None
        unsaved = []
        q.on('download',lambda d:unsaved.append(d.suggested_filename))
        block.get_by_role('button',name='Download slide 1',exact=True).click()
        expect(q.locator('#toast')).to_contain_text('The saved preview is not the original')
        assert not unsaved and persisted(p,'sm-posts')[0]['status']=='ready'
        assert not src_net and not tgt_net,(src_net,tgt_net)
        source.close(); other.close()
        print(width,'PASS actual Queue export/cancel/restore/reload preserves captions, time, account, order; restores as Draft; original downloads byte-for-byte before transfer and unavailable honest after transfer',flush=True)

        source,p,src_net=make_context(browser,width)
        enter_local(p); add_account(p,'@draft_backup')
        caption=f'Unqueued draft with two files {width}'
        l = compose(p,caption,files)
        p.reload()
        expect(l('#p-text')).to_have_value(caption)
        expect(l('#carousel-strip [data-slide-select]')).to_have_count(2)
        archive=export_archive(p); j=json.loads(archive)
        warning='This backup excludes the Composer draft’s device files. Reattach them in Compose.'
        expect(p.locator('#toast')).to_contain_text(warning)
        assert j['posts']==[] and j['draft']['text']==caption and j['draft']['mediaDropped'] is True
        other,q,tgt_net=make_context(browser,width)
        enter_local(q)
        msg=restore(q,archive,True)
        assert warning in msg
        expect(q.locator('#toast')).to_contain_text(warning)
        q.reload();go(q,'composer')
        expect(q.locator('#p-text')).to_have_value(caption)
        expect(q.locator('#p-account')).to_have_value('@draft_backup')
        expect(q.locator('#p-comment')).to_have_value('First comment fixture')
        expect(q.locator('#p-date')).to_have_value(j['draft']['date'])
        expect(q.locator('#p-time')).to_have_value('16:20')
        expect(q.locator('#p-tz')).to_have_value('UTC')
        expect(q.locator('#draft-state')).to_contain_text('A local file was not restored')
        q.locator('#add-post-btn').click()
        expect(q.locator('#p-error')).to_contain_text('The attachment was not restored')
        assert not src_net and not tgt_net
        print(width, 'PASS Composer draft original files explicitly excluded at export, before restore and after restore; exact text, account and time reloaded; existing reattach guard prevents accidental save', flush=True)
        if width==390:
            link=BASE+'fixture-draft-reference.png'
            q.locator('#p-media').fill(link)
            expect(q.locator('#p-media')).to_have_value(link)
            link_only=export_archive(q)
            assert json.loads(link_only)['draft']['media']==link
            link_warning='Only the saved media link transfers with the Composer draft, not its slide set.'
            expect(q.locator('#toast')).to_contain_text(link_warning)
            fresh,r,link_net=make_context(browser,width)
            enter_local(r)
            assert link_warning in restore(r,link_only,True)
            r.reload();go(r,'composer')
            expect(r.locator('#p-text')).to_have_value(caption)
            expect(r.locator('#p-media')).to_have_value(link)
            expect(r.locator('#carousel-strip [data-slide-select]')).to_have_count(0)
            assert not link_net and not tgt_net
            fresh.close()
            print(width, 'PASS linked Carousel draft transfers and reloads one exact link, with a clear warning that its slide set is excluded',flush=True)
        source.close();other.close()
    browser.close()
