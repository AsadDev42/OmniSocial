"""Queue → select, reorder, save, reopen and download from a second browser with real loopback SQLite/auth."""
import json, os, subprocess
from io import BytesIO
from pathlib import Path
from urllib.parse import urlparse
from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = r"""
const express = require('./backend/node_modules/express');
const {openDb}=require('./backend/src/db');
const {createApp}=require('./backend/src/app');
const app=express(), db=openDb(':memory:');
app.use(express.static(process.cwd()));
app.use(createApp(db,{jwtSecret:'isolated-carousel-fixture-secret'}));
const server=app.listen(0,'127.0.0.1',async()=>{
  try {
    const url='http://127.0.0.1:'+server.address().port;
    const password='not-real-carousel12';
    async function call(path,body,token,method='POST'){
      const res=await fetch(url+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
        ...(body?{body:JSON.stringify(body)}:{})});
      if(!res.ok)throw new Error(path+' '+res.status+' '+await res.text());
      return res.json();
    }
    const ownerEmail='originals-owner@example.invalid';
    const viewerEmail='originals-viewer@example.invalid';
    const editorEmail='originals-editor@example.invalid';
    const owner=await call('/api/auth/register',{name:'Owner',email:ownerEmail,password});
    const editor=await call('/api/auth/register',{name:'Editor',email:editorEmail,password});
    await call('/api/auth/register',{name:'Viewer',email:viewerEmail,password});
    const viewer=await call('/api/auth/login',{email:viewerEmail,password});
    const ownerId=db.prepare('SELECT id FROM users WHERE email=?').get(ownerEmail).id;
    const viewerId=db.prepare('SELECT id FROM users WHERE email=?').get(viewerEmail).id;
    const workspace=db.prepare('SELECT id FROM workspaces WHERE owner_id=?').get(ownerId).id;
    db.prepare("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES (?,?,?,'viewer','active')").run(workspace,viewerId,viewerEmail);
    db.prepare("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES (?,?,?,'editor','active')").run(workspace,editor.user.id,editorEmail);
    db.prepare("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES (?,'Instagram','@synthetic','connected')").run(workspace);
    const post=await call('/api/posts',{workspace_id:workspace,platform:'Instagram',account:'@synthetic',
      text:'Carousel originals browser fixture',status:'draft',post_type:'carousel'},owner.token);
    process.stdout.write('FIXTURE '+JSON.stringify({url,workspace,postId:post.id,owner:{token:owner.token,email:ownerEmail},viewer:{token:viewer.token,email:viewerEmail},editor:{token:editor.token,email:editorEmail}})+'\n');
  } catch(err) { console.error(err); process.exit(1); }
});
"""

def png(name, colour):
    out = BytesIO()
    Image.new('RGB', (64, 48), colour).save(out, 'PNG')
    return dict(name=name, mimeType='image/png', buffer=out.getvalue())

runner = subprocess.Popen(['node', '-e', FIXTURE], cwd=ROOT, env={**os.environ, 'OMNI_QUIET_LOG':'1', 'NODE_USE_ENV_PROXY':'0'},
                          stdout=subprocess.PIPE, text=True)
try:
    fixture = next((json.loads(line[8:]) for line in runner.stdout if line.startswith('FIXTURE ')),None)
    assert fixture, 'The isolated Node workspace fixture could not start.'
    base = fixture['url']
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox','--disable-dev-shm-usage'])
        def visit(role, width, route='queue', open_fixture=True):
            c = browser.new_context(viewport={'width':width,'height':930}, service_workers='block')
            c.add_init_script('localStorage.setItem("sm-backend",'+json.dumps(json.dumps({**fixture[role],'url':base}))+');'
                              'localStorage.setItem("sm-workspace-id",'+json.dumps(str(fixture['workspace']))+');')
            c.route('**/*',lambda route:route.continue_() if urlparse(route.request.url).netloc==urlparse(base).netloc else route.abort())
            page=c.new_page()
            page.set_default_timeout(8000)
            page.goto(base+'/#'+route)
            if not open_fixture:
                return c, page
            card = page.locator('#posts .item').filter(has_text='Carousel originals browser fixture')
            expect(card).to_be_visible()
            card.get_by_role('button', name='Team carousel media').click()
            dialog=page.get_by_role('dialog',name='Team carousel media')
            expect(dialog).to_be_visible()
            assert dialog.evaluate('(e) => e.scrollWidth <= e.clientWidth + 1')
            return c,page,dialog,card
        local, first, a, first_card = visit('owner',390)
        expect(a.get_by_role('status')).to_have_text('No saved slides yet.')
        rival, another, stale, _ = visit('owner',768)
        expect(stale.get_by_role('status')).to_have_text('No saved slides yet.')
        assets = [png('opening.png','orange'),png('closing.png','purple')]
        chooser=a.get_by_label('Add original images')
        chooser.set_input_files(assets[0])
        expect(a.get_by_role('button',name='Save carousel media')).to_be_disabled()
        damaged = dict(name='interrupted.png', mimeType='image/png', buffer=assets[1]['buffer'][:40])
        chooser.set_input_files(damaged)
        a.get_by_role('button',name='Save carousel media').click()
        expect(a.get_by_role('status')).to_contain_text('must be a readable PNG or JPEG')
        expect(a.locator('ol li').nth(0)).to_contain_text('opening.png')
        expect(a.get_by_role('button',name='Download slide 1')).to_have_count(0)
        a.get_by_role('button',name='Remove interrupted.png').click()
        chooser.set_input_files(assets[1])
        a.get_by_role('button',name='Preview opening.png',exact=True).press('Enter')
        opening = a.get_by_role('img',name='Slide 1: opening.png')
        expect(opening).to_be_visible()
        assert opening.evaluate("img => img.decode().then(() => img.naturalWidth)") == 64
        a.get_by_role('button',name='Preview closing.png',exact=True).click()
        expect(opening).to_have_count(0)
        expect(a.get_by_role('img',name='Slide 2: closing.png')).to_be_visible()
        a.get_by_role('button',name='Move up closing.png').click()
        expect(a.get_by_role('img',name='Slide 1: closing.png')).to_be_visible()
        expect(a.locator('ol li').nth(0)).to_contain_text('closing.png')
        a.get_by_role('button',name='Save carousel media').click()
        expect(a.get_by_role('status')).to_have_text('Carousel media saved. Nothing was published.')
        stale.get_by_label('Add original images').set_input_files(assets)
        stale.get_by_role('button',name='Save carousel media').click()
        expect(stale.get_by_role('status')).to_contain_text('Your unsaved selection is still here')
        expect(stale.locator('ol li').nth(0)).to_contain_text('opening.png')
        stale.get_by_role('button',name='Reload slides').click()
        expect(another.locator('#ask-msg')).to_contain_text('Discard unsaved changes')
        another.locator('#ask-ok').click()
        expect(stale.locator('ol li').nth(0)).to_contain_text('closing.png')
        rival.close()
        expect(a.get_by_role('button',name='Download slide 1')).to_be_visible()
        a.get_by_role('button',name='Close',exact=True).click()
        expect(first_card.locator('.badge.draft')).to_have_text('Draft')
        first.reload()
        first.locator('#posts .item').filter(has_text='Carousel originals browser fixture').get_by_role('button', name='Team carousel media').click()
        expect(a.get_by_role('status')).to_have_text('2 saved slides.')
        remote, second, b, second_card = visit('viewer',1440)
        expect(b.get_by_role('status')).to_have_text('2 saved slides.')
        expect(b.get_by_role('button',name='Save carousel media')).to_be_hidden()
        expect(b.get_by_label('Add original images')).to_be_hidden()
        with second.expect_response(lambda r: r.url.endswith('/original') and r.request.method == 'GET' and r.ok) as original:
            b.get_by_role('button',name='Preview closing.png',exact=True).click()
        assert original.value.headers['content-type'] == 'image/png'
        archived = b.get_by_role('img',name='Slide 1: closing.png')
        expect(archived).to_be_visible()
        assert archived.evaluate("""async img => {
            await img.decode();
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 1;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, 1, 1);
            return [...ctx.getImageData(0, 0, 1, 1).data];
        }""") == [128, 0, 128, 255]
        b.get_by_role('button',name='Hide preview for closing.png',exact=True).press('Enter')
        expect(archived).to_have_count(0)
        for index, asset in enumerate(reversed(assets),1):
            expect(b.locator('ol li').nth(index-1)).to_contain_text(asset['name'])
            with second.expect_download() as downloaded:
                b.get_by_role('button',name='Download slide '+str(index)).click()
            assert downloaded.value.suggested_filename == asset['name']
            assert Path(downloaded.value.path()).read_bytes() == asset['buffer']
        b.get_by_role('button',name='Close',exact=True).click()
        expect(second_card.locator('.badge.draft')).to_have_text('Draft')
        print('Owner mobile → reject interrupted file, recover, reorder, save, reload; independent Viewer desktop → exact originals in order; stale writer did not overwrite; post stayed Draft.')
        # Exercise the full product entry point, not just a post seeded into Queue.
        for width, role in [(390,'editor'), (1440,'owner')]:
            account, compose = visit(role,width,'composer',False)
            composer = compose.locator('#s-composer')
            expect(composer).to_be_visible()
            if width == 390:
                compose.get_by_role('button',name='Queue',exact=True).click()
                compose.get_by_role('button',name='Filters',exact=True).click()
                compose.locator('#q-chips [data-q-status="ready"]').click()
                compose.get_by_role('button',name='Compose',exact=True).click()
            compose.locator('#p-workspace').select_option(str(fixture['workspace']))
            compose.locator('#p-platform').select_option('Instagram')
            compose.locator('#p-type').select_option('carousel')
            expect(compose.get_by_text('Save a team draft, then add 2–10',exact=False)).to_be_visible()
            expect(compose.locator('#media-add-slides')).to_be_hidden()
            expect(compose.locator('#p-media-file')).to_be_hidden()
            compose.locator('#p-account').select_option('@synthetic')
            expect(compose.locator('#p-account')).to_have_value('@synthetic')
            caption = 'Carousel created in Compose at '+str(width)
            composer.get_by_role('textbox',name='Caption',exact=True).fill(caption)
            composer.get_by_role('button',name='Save draft and add slides').click()
            media = compose.get_by_role('dialog',name='Team carousel media')
            expect(media).to_be_visible()
            expect(compose).to_have_url(base+'/#queue')
            expect(media.get_by_role('status')).to_have_text('No saved slides yet.')
            media.get_by_label('Add original images').set_input_files(assets)
            media.get_by_role('button',name='Save carousel media').click()
            expect(media.get_by_role('status')).to_have_text('Carousel media saved. Nothing was published.')
            media.get_by_role('button',name='Close',exact=True).click()
            card = compose.locator('#posts .item').filter(has_text=caption)
            expect(card).to_have_count(1)
            expect(card.locator('.badge.draft')).to_have_text('Draft')
            card.get_by_role('button',name='Submit for review',exact=True).click()
            expect(card.locator('.badge.review').filter(has_text='In review')).to_be_visible()
            if role == 'owner':
                expect(card.get_by_role('button',name='Approve',exact=True)).to_have_count(0)
                expect(card.get_by_text('Automatic publishing is not available.',exact=False)).to_be_visible()
                card.get_by_role('button',name='More',exact=True).click()
                card.get_by_role('menuitem',name='Share with client').click()
                expect(compose.locator('#ask-msg')).to_contain_text('The Team Carousel slides stay private.')
                compose.locator('#ask-ok').click()
                share = compose.get_by_role('dialog',name='Client review link')
                expect(share).to_be_visible()
                expect(share.get_by_text('Team Carousel slides are not shared.',exact=False)).to_be_visible()
                link = share.get_by_role('textbox',name='Client review link').input_value()
                assert urlparse(link).netloc == urlparse(base).netloc
                share.get_by_role('button',name='Done',exact=True).click()
                guest = browser.new_context(viewport={'width':390,'height':850},service_workers='block')
                guest.route('**/*',lambda route:route.continue_() if urlparse(route.request.url).netloc==urlparse(base).netloc else route.abort())
                client = guest.new_page()
                with client.expect_response(lambda r:'/api/share/' in r.url and r.request.method=='GET' and r.ok) as client_data:
                    client.goto(link)
                payload = client_data.value.json()
                assert payload['carousel_slides_private'] is True and payload['may_change_status'] is False
                assert not any(name in json.dumps(payload) for name in ('opening.png','closing.png','data_base64','references_json'))
                expect(client.locator('#share-body')).to_contain_text('Team Carousel slides are not included')
                expect(client.locator('#share-body')).to_contain_text(caption)
                client.locator('#share-name').fill('Synthetic client')
                client.locator('#share-comment').fill('Caption approved for the demo')
                client.get_by_role('button',name='Approve',exact=True).click()
                expect(client.locator('#share-feedback')).to_have_text('Approval recorded. The queue status is unchanged.')
                expect(client.locator('#share-body')).to_contain_text('In review')
                guest.close()
                card.get_by_role('button',name='Request changes').click()
                compose.locator('#ask-input').fill('Move the closing image first')
                compose.locator('#ask-ok').click()
                expect(card.locator('.badge.draft')).to_have_text('Draft')
                expect(card.get_by_text('Changes requested: Move the closing image first',exact=True)).to_be_visible()
            compose.reload()
            card.get_by_role('button',name='Team carousel media').click()
            expect(media.get_by_role('status')).to_have_text('2 saved slides.')
            media.get_by_role('button',name='Close',exact=True).click()
            # Changing format leaves the regular compose path and picker intact.
            compose.get_by_role('button',name='Compose',exact=True).click()
            compose.locator('#p-workspace').select_option(str(fixture['workspace']))
            compose.locator('#p-type').select_option('post')
            expect(compose.get_by_role('button',name='Add to queue',exact=True)).to_be_visible()
            expect(compose.locator('#p-media-file')).to_be_visible()
            composer.get_by_role('textbox',name='Caption',exact=True).fill('Regular Team post at '+str(width))
            compose.get_by_role('button',name='Add to queue',exact=True).click()
            expect(compose.get_by_role('dialog',name='Team carousel media')).to_have_count(0)
            expect(compose.locator('#toast')).to_contain_text('Team post saved')
            if role == 'owner':
                compose.get_by_role('button',name='Queue',exact=True).click()
                regular = compose.locator('#posts .item').filter(has_text='Regular Team post at '+str(width))
                regular.get_by_role('button',name='Edit',exact=True).click()
                compose.locator('#p-account').select_option('@synthetic')
                compose.locator('#p-date').fill('2090-12-12')
                compose.locator('#p-time').fill('12:30')
                compose.locator('#p-status').select_option('review')
                composer.get_by_role('button',name='Submit for review',exact=True).click()
                expect(compose.locator('#toast')).to_contain_text('Team post saved for review')
                compose.get_by_role('button',name='Queue',exact=True).click()
                regular.get_by_role('button',name='Approve',exact=True).click()
                expect(compose.locator('#ask-msg')).to_contain_text('Ready, not Posted')
                compose.locator('#ask-ok').click()
                expect(regular.locator('.badge.ready')).to_have_text('Ready')
            account.close()
        print('Compose → save exact Team draft → Queue attachment → submit for review; reviewer feedback, regression with regular Team post, no publication.')
        local.close();remote.close();browser.close()
finally:
    runner.terminate()
    runner.wait(timeout=10)
