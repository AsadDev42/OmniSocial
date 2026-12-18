"""App → real local OmniSocial API → injected Meta fixture. No external provider contact; opt-in mode allows synthetic replies only."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import os
import subprocess

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
APP = r"""
const {openDb}=require('./backend/src/db');
const {createApp}=require('./backend/src/app');
const {encryptToken,loadKey}=require('./backend/src/crypto-box');
const crypto=require('node:crypto');
const encryptionKey=crypto.randomBytes(32).toString('hex');
const db=openDb(':memory:');
const enableReplies=process.env.OMNI_QA_REPLY==='1';
const enableComments=process.env.OMNI_QA_COMMENTS==='1';
const replyClock='2026-12-10T00:21:00Z';
const pageToken='fake-only-page-credential-for-loopback';
const pageId='6000321';
const igToken='fake-only-instagram-credential-for-loopback';
const igId='9600321';
const linkedToken='fake-only-linked-insta-page-token';
const linkedPage='6000654';
const linkedIg='9600654';
const linkedParticipants={data:[{id:linkedIg},{id:'9600998',username:'fixture_linked_contact'}]};
const upstream=async (raw,options)=>{
  const at=new URL(raw);
  const end=at.pathname.split('/').slice(2).join('/');
  if (options.method!=='GET') {
    if (!enableReplies || at.origin!=='https://graph.facebook.com' || end!==pageId+'/messages' ||
        options.method!=='POST' || options.headers.Authorization!=='Bearer '+pageToken)
      throw Error('Unexpected provider write');
    const data=JSON.parse(options.body);
    if (data.recipient?.id!=='6000901'||data.messaging_type!=='RESPONSE')
      throw Error('Wrong synthetic recipient or messaging type');
    if (/^Fixture reply accepted (320|390|1440)$/.test(data.message?.text)) {
      return Response.json({recipient_id:'6000901',message_id:'mid.$approved-fixture-only'});
    }
    if (/^Fixture reply unconfirmed (320|390|1440)$/.test(data.message?.text)) throw Error('Fictional transport failure after handoff');
    throw Error('Unexpected fixture reply body');
  }
  if (at.origin==='https://graph.instagram.com' && options.headers.Authorization==='Bearer '+igToken) {
    if(end==='me') return Response.json({id:'9600001',user_id:igId,username:'fixture_page'});
    if(enableComments && end===igId+'/media') return Response.json({data:[
      {id:'178900000001',owner:{id:igId},caption:'Fixture owned Instagram post',media_type:'IMAGE',timestamp:'2026-12-10T00:20:00Z'},
      {id:'178900000002',owner:{id:'9600999'},caption:'Do not show this unowned item',media_type:'IMAGE'}]});
    if(enableComments && end==='178900000001') return Response.json({id:end,owner:{id:igId}});
    if(enableComments && end==='178900000001/comments') {
      await new Promise(resolve=>setTimeout(resolve,220));
      if(at.searchParams.get('after')==='next-comment-page') return Response.json({data:[
        {id:'179900000002',text:'Earlier operator fixture comment',timestamp:'2026-12-09T10:00:00Z',from:{username:'earlier_reviewer'}}]});
      return Response.json({data:[{id:'179900000001',text:'<b>Keep comment text literal</b>',timestamp:'2026-12-10T00:21:00Z',from:{username:'fixture_reviewer'}}],
        paging:{next:'https://graph.instagram.com/fixture',cursors:{after:'next-comment-page'}}});
    }
    if(end===igId+'/conversations'&&at.searchParams.get('platform')==='instagram')
      return Response.json({data:[{id:'ig_thread_fixture_1',updated_time:'2026-12-10T00:20:00Z'}]});
    if(end==='ig_thread_fixture_1'&&at.searchParams.get('fields')==='messages')
      return Response.json({id:end,messages:{data:[{id:'ig_message_fixture_1',created_time:'2026-12-10T00:20:00Z'}]}});
    if(end==='ig_message_fixture_1') return Response.json({id:end,created_time:'2026-12-10T00:20:00Z',
      from:{id:'9600999',username:'fixture_ig_contact'},to:{data:[{id:igId}]},message:'A fixture message via native Instagram Login'});
    throw Error('Unexpected Instagram provider route');
  }
  if (at.origin==='https://graph.facebook.com' && options.headers.Authorization==='Bearer '+linkedToken) {
    if(!at.pathname.startsWith('/v27.0/')) throw Error('Unexpected linked Instagram Graph version');
    if(end==='me') return Response.json({id:linkedPage,instagram_business_account:{id:linkedIg}});
    if(end===linkedPage+'/conversations'&&at.searchParams.get('platform')==='INSTAGRAM')
      return Response.json({data:[{id:'linked_thread_fixture_1',updated_time:'2026-12-10T00:20:00Z',
        participants:linkedParticipants}]});
    if(end==='linked_thread_fixture_1') return Response.json({id:end,participants:linkedParticipants,
      messages:{data:[{id:'linked_message_fixture_1',created_time:'2026-12-10T00:20:00Z'}]}});
    if(end==='linked_message_fixture_1') return Response.json({id:end,created_time:'2026-12-10T00:20:00Z',
      from:{id:'9600998',username:'fixture_linked_contact'},to:{data:[{id:linkedIg}]},
      message:'A fixture message via Instagram Facebook Login'});
    throw Error('Unexpected Facebook-linked Instagram provider route');
  }
  if(at.origin!=='https://graph.facebook.com'||options.headers.Authorization!=='Bearer '+pageToken)
    throw Error('Unexpected provider request');
  if(end==='me') return Response.json({id:pageId});
  if(end===pageId+'/conversations' && at.searchParams.get('platform')==='MESSENGER')
    return Response.json({data:[{id:'thread_fixture_1',updated_time:'2026-12-10T00:20:00Z',
      participants:{data:[{id:pageId,name:'Fixture Page'},{id:'6000901',name:'Fixture contact'}]}}]});
  if(end==='thread_fixture_1') return Response.json({id:end,
    participants:{data:[{id:pageId},{id:'6000901'}]}});
  if(end==='thread_fixture_1/messages') return Response.json({data:[{
    id:'message_fixture_1',message:'A real reader screen with a fixture message',created_time:'2026-12-10T00:20:00Z',
    from:{id:'6000901',name:'Fixture contact'}}]});
  throw Error('Unexpected provider route');
};
const app=createApp(db,{jwtSecret:crypto.randomBytes(32).toString('hex'),encryptionKey,metaInboxFetch:upstream,enableInstagramOwnedComments:enableComments,...(enableReplies?{enableMetaInboxReplies:true,metaInboxReplyJournalKey:crypto.randomBytes(32).toString('hex'),now:()=>new Date(replyClock)}:{})});
const server=app.listen(0,'127.0.0.1',async()=>{
  const base='http://127.0.0.1:'+server.address().port;
  try {
    const seeds=[];
    for(let lane=0;lane<4;lane++) {
    const email='meta-qa-'+lane+'@example.invalid';
    const response=await fetch(base+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({email,password:'Synthetic-loopback-only!5',name:'Fixture owner'})});
    const created=await response.json();
    if(!created.token) throw Error('Fixture registration failed');
    const user=db.prepare('SELECT id FROM users WHERE email=?').get(email);
    const workspace=db.prepare('SELECT id FROM workspaces WHERE owner_id=?').get(user.id);
    db.prepare("INSERT INTO social_connections(workspace_id,platform,handle,provider,status,external_account_id,access_token_enc,scopes,connected_by) VALUES (?,?,?,'facebook','connected',?,?,?,?)")
      .run(workspace.id,'Facebook Page','Fictional Publisher',pageId,encryptToken(pageToken,loadKey(encryptionKey)),
        'pages_manage_metadata pages_read_engagement pages_messaging',user.id);
    db.prepare("INSERT INTO social_connections(workspace_id,platform,handle,provider,status,external_account_id,access_token_enc,scopes,connected_by,token_expires_at) VALUES (?,?,?,'instagram-standalone','connected',?,?,?,?,?)")
      .run(workspace.id,'Instagram','Fictional Instagram',igId,encryptToken(igToken,loadKey(encryptionKey)),
        'instagram_business_basic instagram_business_manage_messages'+(enableComments?' instagram_business_manage_comments':''),user.id,'2031-01-01T00:00:00Z');
    db.prepare("INSERT INTO social_connections(workspace_id,platform,handle,provider,status,external_account_id,access_token_enc,scopes,connected_by,token_expires_at,extra_settings) VALUES (?,?,?,'instagram','connected',?,?,?,?,?,?)")
      .run(workspace.id,'Instagram','Fictional Linked Instagram',linkedIg,encryptToken(linkedToken,loadKey(encryptionKey)),
        'instagram_basic instagram_manage_messages pages_messaging pages_manage_metadata',user.id,'2031-01-01T00:00:00Z',JSON.stringify({meta_page_id:linkedPage,meta_page_messaging:true}));
    seeds.push({base,workspace:workspace.id,session:{url:base,email,token:created.token}});
    }
    console.log(JSON.stringify(seeds));
  } catch(err) { console.error(err.message); process.exit(1); }
});
"""
enable_replies = os.getenv("OMNI_QA_REPLY") == "1"
enable_comments = os.getenv("OMNI_QA_COMMENTS") == "1"
proc = subprocess.Popen(["node","-e",APP],cwd=ROOT,stdout=subprocess.PIPE,encoding="utf-8",
                        env={"PATH":os.environ["PATH"],"OMNI_QUIET_LOG":"1","NODE_USE_ENV_PROXY":"0", "OMNI_QA_REPLY":"1" if enable_replies else "0", "OMNI_QA_COMMENTS":"1" if enable_comments else "0"})
try:
    seeds = json.loads(proc.stdout.readline())
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox","--disable-dev-shm-usage"])
        for lane,width in enumerate((320,390,768,1440) if enable_comments else (320,390,1440)):
            setup = seeds[lane]
            ctx = browser.new_context(viewport={"width":width,"height":930},color_scheme="light" if width in (320,768) else "dark",service_workers="block")
            requests = []

            def route(handler):
                req = handler.request
                u = urlsplit(req.url)
                if u.netloc != urlsplit(setup["base"]).netloc:
                    return handler.abort()
                if u.path.startswith("/api/"):
                    requests.append((req.method,u.path))
                    return handler.continue_() if req.method == "GET" or (enable_replies and req.method == "POST" and "/meta-inbox/" in u.path and u.path.endswith("/reply")) else handler.abort()
                file = ROOT / (u.path.lstrip("/") or "index.html")
                return handler.fulfill(path=file) if file.is_file() and req.method == "GET" else handler.abort()

            ctx.route("**/*",route)
            initial = {"sm-backend":setup["session"],"sm-workspace-id":setup["workspace"]}
            ctx.add_init_script("for (const [k,v] of Object.entries("+json.dumps(initial)+")) localStorage.setItem(k,JSON.stringify(v));")
            page = ctx.new_page()
            page.goto(setup["base"]+"/index.html#inbox")
            expect(page.locator("#s-inbox")).to_be_visible()
            expect(page.locator("#in-sources-toggle")).to_have_attribute("aria-expanded","true")
            page.get_by_text("Facebook and Instagram messages",exact=True).click()
            page.get_by_role("button",name="Check workspace connections").click()
            select = page.get_by_label("Connected receiving account",exact=True)
            expect(select.get_by_role("option",name="Fictional Publisher · Facebook Page")).to_have_count(1)
            select.select_option(label="Fictional Publisher · Facebook Page")
            page.get_by_role("button",name="Fixture contact",exact=False).click()
            expect(page.get_by_text("A real reader screen with a fixture message",exact=True)).to_be_visible()
            if enable_replies:
                box = page.get_by_label("Reply on Facebook",exact=True)
                send = page.locator(".meta-inbox-reader").get_by_role("button",name="Send reply",exact=True)
                expect(box).to_be_visible()
                expect(send).to_be_disabled()
                box.fill(f"Fixture reply accepted {width}")
                replies = page.locator(".meta-inbox-reader .wa-reply-box details")
                replies.locator("summary").click()
                replies.get_by_text("Save current reply",exact=True).click()
                box.fill("")
                expect(send).to_be_disabled()
                replies.get_by_text("Insert reply",exact=True).click()
                expect(box).to_have_value(f"Fixture reply accepted {width}")
                replies.get_by_text("Forget reply",exact=True).click()
                expect(replies.locator("select")).to_be_hidden()
                replies.locator("summary").click()
                # Decluttering the source group must not discard a connected reply in progress.
                source_toggle = page.locator("#in-sources-toggle")
                source_toggle.click()
                expect(box).to_be_hidden()
                source_toggle.click()
                expect(box).to_have_value(f"Fixture reply accepted {width}")
                send.click()
                expect(page.get_by_text("Facebook accepted the reply. Delivery is not confirmed.",exact=True)).to_be_visible()
                expect(box).to_have_value("")
                box.fill(f"Fixture reply unconfirmed {width}")
                send.click()
                expect(page.get_by_text("Send not confirmed.",exact=False)).to_be_visible()
                expect(box).to_have_value(f"Fixture reply unconfirmed {width}")
                expect(send).to_be_disabled()
                page.get_by_role("button",name="Fixture contact",exact=False).click()
                expect(box).to_have_value(f"Fixture reply unconfirmed {width}")
                expect(send).to_be_disabled()
                assert sum(verb=="POST" and path.endswith("/reply") for verb,path in requests)==2
                assert not page.evaluate("JSON.stringify(localStorage).includes('Fixture reply unconfirmed')")
            else:
                expect(page.get_by_label("Reply on Facebook",exact=True)).to_be_hidden()
                expect(page.get_by_text("Read-only. Reply in the original account.",exact=True)).to_be_visible()
            assert not page.evaluate("localStorage.getItem('sm-inbox')?.includes('fixture message')")
            if not enable_replies:
                assert all(verb=="GET" for verb,path in requests if "/meta-inbox/" in path)
                assert sum("/meta-inbox/" in path for _,path in requests)==3
            select.select_option(label="Fictional Instagram · Instagram")
            page.get_by_role("button",name="Instagram conversation",exact=False).click()
            expect(page.get_by_text("A fixture message via native Instagram Login",exact=True)).to_be_visible()
            expect(page.get_by_text("Instagram only returns details",exact=False)).to_be_visible()
            expect(page.get_by_role("button",name="Load older messages")).to_be_hidden()
            expect(page.get_by_label("Reply on Facebook",exact=True)).to_be_hidden()
            if not enable_replies:
                assert sum("/meta-inbox/" in path for _,path in requests)==5
                assert all(verb=="GET" for verb,path in requests if "/meta-inbox/" in path)
            mode = page.get_by_label("Inbox view",exact=True)
            if enable_comments:
                page.goto(setup["base"]+"/index.html#comments")
                expect(page.locator("#s-comments")).to_be_visible()
                page.locator("#s-comments summary").filter(has_text="Instagram comments").click()
                page.get_by_role("button",name="Check workspace connections").click()
                expect(select.get_by_role("option",name="Fictional Publisher · Facebook Page")).to_have_count(0)
                select.select_option(label="Fictional Instagram · Instagram")
                post = page.get_by_role("button",name="Fixture owned Instagram post",exact=False)
                expect(post).to_be_visible()
                expect(page.get_by_text("Do not show this unowned item",exact=True)).to_have_count(0)
                post.focus()
                page.keyboard.press("Enter")
                literal = page.get_by_text("<b>Keep comment text literal</b>",exact=True)
                expect(literal).to_be_visible()
                assert literal.evaluate("el => el.children.length===0")
                assert not page.evaluate("JSON.stringify(localStorage).includes('Keep comment text literal')")
                expect(page.get_by_text("Earlier operator fixture comment",exact=True)).to_have_count(0)
                page.get_by_role("button",name="Load more comments").click()
                expect(page.get_by_text("Earlier operator fixture comment",exact=True)).to_be_visible()
                expect(page.get_by_label("Reply on Facebook",exact=True)).to_be_hidden()
                page.get_by_role("button",name="Back to posts").click()
                expect(post).to_be_focused()
                expect(literal).to_have_count(0)
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                with page.expect_response(lambda res: "/owned-media/" in res.url and res.url.endswith("/comments")) as delayed:
                    post.click()
                    select.select_option("")
                assert delayed.value.ok
                expect(literal).to_have_count(0)
                expect(page.get_by_role("heading",name="Instagram comments")).to_be_hidden()
                select.select_option(label="Fictional Instagram · Instagram")
                expect(post).to_be_visible()
                page.goto(setup["base"]+"/index.html#inbox")
                expect(page.locator("#in-sources-toggle")).to_have_attribute("aria-expanded","true")
                page.get_by_text("Facebook and Instagram messages",exact=True).click()
                page.get_by_role("button",name="Check workspace connections").click()
            else:
                expect(mode).to_be_hidden()
            linked_from=len(requests)
            select.select_option(label="Fictional Linked Instagram · Instagram via Facebook Login")
            page.get_by_role("button",name="fixture_linked_contact",exact=False).click()
            expect(page.get_by_text("A fixture message via Instagram Facebook Login",exact=True)).to_be_visible()
            expect(mode).to_be_hidden()
            expect(page.get_by_text("Read-only. Up to 20 message details",exact=False)).to_be_visible()
            expect(page.get_by_label("Reply on Facebook",exact=True)).to_be_hidden()
            expect(page.get_by_role("button",name="Load older messages")).to_be_hidden()
            assert sum("/meta-inbox/" in path for _,path in requests[linked_from:])==2
            assert all(verb=="GET" for verb,path in requests[linked_from:] if "/meta-inbox/" in path)
            ctx.close()
            print(f"{width}px PASS: actual signed-in UI → real local API → isolated Facebook, Instagram Login and Facebook-linked Instagram; {'Facebook reply only' if enable_replies else 'owned comments and read-only DMs' if enable_comments else 'all read only'}")
        browser.close()
finally:
    proc.terminate()
    proc.wait(timeout=8)
