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
    const owner=await call('/api/auth/register',{name:'Owner',email:ownerEmail,password});
    await call('/api/auth/register',{name:'Viewer',email:viewerEmail,password});
    const viewer=await call('/api/auth/login',{email:viewerEmail,password});
    const ownerId=db.prepare('SELECT id FROM users WHERE email=?').get(ownerEmail).id;
    const viewerId=db.prepare('SELECT id FROM users WHERE email=?').get(viewerEmail).id;
    const workspace=db.prepare('SELECT id FROM workspaces WHERE owner_id=?').get(ownerId).id;
    db.prepare("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES (?,?,?,'viewer','active')").run(workspace,viewerId,viewerEmail);
    db.prepare("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES (?,'Instagram','@synthetic','connected')").run(workspace);
    const post=await call('/api/posts',{workspace_id:workspace,platform:'Instagram',account:'@synthetic',
      text:'Carousel originals browser fixture',status:'draft',post_type:'carousel'},owner.token);
    process.stdout.write('FIXTURE '+JSON.stringify({url,workspace,postId:post.id,owner:{token:owner.token,email:ownerEmail},viewer:{token:viewer.token,email:viewerEmail}})+'\n');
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
        def visit(role, width):
            c = browser.new_context(viewport={'width':width,'height':930}, service_workers='block')
            c.add_init_script('localStorage.setItem("sm-backend",'+json.dumps(json.dumps({**fixture[role],'url':base}))+');'
                              'localStorage.setItem("sm-workspace-id",'+json.dumps(str(fixture['workspace']))+');')
            c.route('**/*',lambda route:route.continue_() if urlparse(route.request.url).netloc==urlparse(base).netloc else route.abort())
            page=c.new_page()
            page.set_default_timeout(8000)
            page.goto(base+'/#queue')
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
        local.close();remote.close();browser.close()
finally:
    runner.terminate()
    runner.wait(timeout=10)
