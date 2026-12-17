"""Real Compose and review flow, two Team sessions and a guest; synthetic originals only."""
import json
import os
import subprocess
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SERVER=r"""
const express=require('./backend/node_modules/express');
const {openDb}=require('./backend/src/db');
const {createApp}=require('./backend/src/app');
const {signToken}=require('./backend/src/auth');
const db=openDb(':memory:'),host=express();
const jwtSecret=require('node:crypto').randomBytes(32).toString('hex');
const api=createApp(db,{jwtSecret,fetchImpl:async()=>{throw Error('Outbound provider disabled in test');}});
host.use(express.static(process.cwd()));
host.use(api);
for(let i=0;i<2;i++){
  const owner=1+i*2,editor=owner+1,ws=i+1;
  const ownerEmail='owner'+i+'@example.invalid',editorEmail='editor'+i+'@example.invalid';
  db.prepare("INSERT INTO users(id,email,password_hash,name) VALUES(?,?,'fixture',?)").run(owner,ownerEmail,'Fixture manager');
  db.prepare("INSERT INTO users(id,email,password_hash,name) VALUES(?,?,'fixture',?)").run(editor,editorEmail,'Fixture editor');
  db.prepare("INSERT INTO workspaces(id,name,owner_id) VALUES(?,?,?)").run(ws,'Fixture studio '+ws,owner);
  db.prepare("INSERT INTO workspace_members(workspace_id,user_id,email,role,status,accepted_at) VALUES (?,?,?,?,'active',datetime('now'))").run(ws,owner,ownerEmail,'owner');
  db.prepare("INSERT INTO workspace_members(workspace_id,user_id,email,role,status,accepted_at) VALUES (?,?,?,?,'active',datetime('now'))").run(ws,editor,editorEmail,'editor');
  db.prepare("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES (?,'Instagram','@fixture_carousel','connected')").run(ws);
}
const server=host.listen(0,'127.0.0.1',()=>{
  const users=(id,prefix,i)=>({email:prefix+i+'@example.invalid',token:signToken({sub:id},jwtSecret)});
  console.log(JSON.stringify({base:'http://127.0.0.1:'+server.address().port,workspaces:[0,1].map(i=>({
    id:i+1,owner:users(1+i*2,'owner',i),editor:users(2+i*2,'editor',i),
  }))}));
});
"""

def image_fixture(name,col):
    data=BytesIO()
    Image.new('RGB',(16,12),col).save(data,'PNG',compress_level=0)
    return dict(name=name,mimeType='image/png',buffer=data.getvalue())

runner=subprocess.Popen(['node','-e',SERVER],cwd=ROOT,env={**os.environ,'OMNI_QUIET_LOG':'1','NODE_USE_ENV_PROXY':'0'},
                        stdout=subprocess.PIPE,text=True)
try:
    seed=json.loads(runner.stdout.readline())
    base=seed['base']
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'])
        for width,ws in zip((390,1440),seed['workspaces']):
            contexts=[]
            outside=[]
            def visit(role=None,section='queue'):
                context=browser.new_context(viewport={'width':width,'height':920},service_workers='block')
                contexts.append(context)
                if role:
                    context.add_init_script('localStorage.setItem("sm-backend",'+json.dumps(json.dumps({**ws[role], 'url':base}))+');'
                      'localStorage.setItem("sm-workspace-id",'+json.dumps(str(ws['id']))+');')
                def route(handler):
                    if urlsplit(handler.request.url).netloc==urlsplit(base).netloc:return handler.continue_()
                    outside.append(urlsplit(handler.request.url).netloc)
                    return handler.abort()
                context.route('**/*',route)
                page=context.new_page()
                page.set_default_timeout(8000)
                if role:
                    page.goto(base+'/#'+section)
                    expect(page.locator('#s-'+section)).to_be_visible()
                return page

            def open_media(card,page):
                card.get_by_role('button',name='Team carousel media').click()
                dialog=page.get_by_role('dialog',name='Team carousel media')
                expect(dialog).to_be_visible()
                return dialog

            def card(page):
                return page.locator('#posts .item').filter(has_text=caption)

            def request_changes(page,note):
                card(page).get_by_role('button',name='Request changes',exact=True).click()
                page.locator('#ask-input').fill(note)
                with page.expect_response(lambda r:r.url.endswith('/review-decision') and r.request.method=='POST') as saved:
                    page.locator('#ask-ok').click()
                return saved.value

            editor=visit('editor','composer')
            compose=editor.locator('#s-composer')
            editor.locator('#p-workspace').select_option(str(ws['id']))
            editor.locator('#p-platform').select_option('Instagram')
            editor.locator('#p-type').select_option('carousel')
            editor.locator('#p-account').select_option('@fixture_carousel')
            caption='Reviewer attachment replacement '+str(width)
            compose.get_by_role('textbox',name='Caption',exact=True).fill(caption)
            compose.get_by_role('button',name='Save draft and add slides').click()
            dialog=editor.get_by_role('dialog',name='Team carousel media')
            original=image_fixture('first.png','red')
            other=image_fixture('second.png','blue')
            dialog.get_by_label('Add original images').set_input_files([original,other])
            dialog.get_by_role('button',name='Save carousel media').click()
            expect(dialog.get_by_role('status')).to_contain_text('Nothing was published')
            dialog.get_by_role('button',name='Close',exact=True).click()
            card(editor).get_by_role('button',name='Submit for review',exact=True).click()
            expect(card(editor).locator('.badge.review').filter(has_text='In review')).to_be_visible()
            expect(card(editor).get_by_role('button',name='Request changes',exact=True)).to_have_count(0)

            active=visit('owner')
            stale=visit('owner')
            expect(card(stale).get_by_role('button',name='Request changes',exact=True)).to_be_visible()
            card(active).get_by_role('button',name='More',exact=True).click()
            card(active).get_by_role('menuitem',name='Share with client').click()
            expect(active.locator('#ask-msg')).to_contain_text('The Team Carousel slides stay private')
            active.locator('#ask-ok').click()
            share=active.get_by_role('dialog',name='Client review link')
            link=share.get_by_role('textbox',name='Client review link').input_value()
            assert urlsplit(link).netloc==urlsplit(base).netloc
            share.get_by_role('button',name='Done',exact=True).click()
            guest=visit()
            guest.goto(link)
            expect(guest.locator('#share-body')).to_contain_text('Team Carousel slides are not included')
            expect(guest.locator('#share-body')).to_contain_text(caption)
            expect(guest.locator('#share-body')).not_to_contain_text('first.png')

            dialog=open_media(card(active),active)
            expect(dialog.get_by_role('status')).to_have_text('2 saved slides.')
            replacement=image_fixture('first.png','green')
            assert len(original['buffer'])==len(replacement['buffer']) and original['buffer']!=replacement['buffer']
            dialog.get_by_role('button',name='Remove first.png',exact=True).click()
            dialog.get_by_label('Add original images').set_input_files(replacement)
            dialog.get_by_role('button',name='Move up first.png',exact=True).click()
            dialog.get_by_role('button',name='Save carousel media').click()
            expect(dialog.get_by_role('status')).to_contain_text('Nothing was published')
            with active.expect_download() as captured:
                dialog.get_by_role('button',name='Download slide 1',exact=True).click()
            assert Path(captured.value.path()).read_bytes()==replacement['buffer']
            dialog.get_by_role('button',name='Close',exact=True).click()

            stale_result=request_changes(stale,'An old review note must not attach')
            assert stale_result.status==409 and stale_result.json()['code']=='review_refresh_required',stale_result.text()
            guest.locator('#share-name').fill('Local fictional guest')
            guest.locator('#share-comment').fill('Old guest approval must stay unsent')
            with guest.expect_response(lambda r:r.url.endswith('/comment') and r.request.method=='POST') as declined:
                guest.get_by_role('button',name='Approve',exact=True).click()
            assert declined.value.status==409 and declined.value.json()['code']=='review_changed'
            expect(guest.locator('#share-comment')).to_have_value('Old guest approval must stay unsent')
            renewed=request_changes(active,'Use the confirmed new image')
            assert renewed.status==200,renewed.text()
            assert renewed.json()['status']=='draft' and renewed.json()['approved_by'] is None
            expect(card(active)).to_contain_text('Changes requested: Use the confirmed new image')
            expect(card(active)).not_to_contain_text('An old review note must not attach')
            print(f'{width}px PASS Compose original → replace → stale Team and guest refused → current manager requests changes.')
            if width==1440:
                # The reviewer opens the media while their Queue version is current; a real Editor
                # saves different text before the reviewer commits a second, valid image replacement.
                editor.reload()
                card(editor).get_by_role('button',name='Submit for review',exact=True).click()
                expect(card(editor).locator('.badge.review').filter(has_text='In review')).to_be_visible()
                active.reload()
                expect(card(active).get_by_role('button',name='Request changes',exact=True)).to_be_visible()
                dialog=open_media(card(active),active)
                expect(dialog.get_by_role('status')).to_have_text('2 saved slides.')
                changed=editor.request.put(base+'/api/posts/'+str(renewed.json()['id']),
                    headers={'Authorization':'Bearer '+ws['editor']['token']},data={'text':'Separately changed caption'})
                assert changed.status==200,changed.text()
                dialog.get_by_role('button',name='Remove first.png',exact=True).click()
                dialog.get_by_label('Add original images').set_input_files(original)
                dialog.get_by_role('button',name='Move up first.png',exact=True).click()
                dialog.get_by_role('button',name='Save carousel media').click()
                expect(dialog.get_by_role('status')).to_contain_text('Queue changed separately')
                dialog.get_by_role('button',name='Close',exact=True).click()
                outdated=request_changes(active,'Do not adopt an unseen caption')
                assert outdated.status==409 and outdated.json()['code']=='review_refresh_required'
                expect(active.locator('#posts .item').filter(has_text='Separately changed caption')).to_be_visible()
                print('1440px PASS receipt ignored after a separate Editor change; manager must review unseen caption.')
            assert not outside,outside
            for context in contexts: context.close()
        browser.close()
finally:
    runner.terminate()
    runner.wait(timeout=8)
