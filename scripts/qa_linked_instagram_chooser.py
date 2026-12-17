"""Actual Connections UI and API with a fictional local Meta consent redirect."""
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit
import json
import os
import subprocess

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://asaddev42.github.io"
APP = r"""
const {openDb}=require('./backend/src/db');
const {createApp}=require('./backend/src/app');
const crypto=require('node:crypto');
const db=openDb(':memory:');
const upstream=async (raw,opts)=>{
  const u=new URL(raw);
  if(u.hostname!=='graph.facebook.com'||opts.redirect!=='error') throw Error('unexpected fixture request');
  const edge=u.pathname.split('/').slice(2).join('/');
  if(edge==='oauth/access_token' && opts.method==='POST')
    return Response.json({access_token:'fixture-user-token',expires_in:3600});
  if(opts.method!=='GET') throw Error('unexpected provider write');
  if(edge==='me/permissions'&&opts.headers.Authorization==='Bearer fixture-user-token')
    return Response.json({data:['instagram_basic','pages_show_list','instagram_manage_messages','pages_manage_metadata']
      .map(permission=>({permission,status:'granted'}))});
  if(edge==='me/accounts'&&opts.headers.Authorization==='Bearer fixture-user-token')
    return Response.json({data:[
      {id:'7001',name:'Alpha Page',access_token:'fixture-page-alpha',tasks:['MESSAGING'],
        instagram_business_account:{id:'9001',username:'alpha_professional'}},
      {id:'7002',name:'Beta Page',access_token:'fixture-page-beta',tasks:['MESSAGING'],
        instagram_business_account:{id:'9002',username:'beta_professional'}},
    ]});
  if(edge==='me'&&opts.headers.Authorization==='Bearer fixture-page-beta')
    return Response.json({id:'7002',instagram_business_account:{id:'9002',username:'beta_professional'}});
  throw Error('unexpected provider identity request');
};
const app=createApp(db,{jwtSecret:crypto.randomBytes(32).toString('hex'),
  encryptionKey:crypto.randomBytes(32).toString('hex'),fetchImpl:upstream,
  env:{OMNI_OAUTH_INSTAGRAM_CLIENT_ID:'fixture_app_id',OMNI_OAUTH_INSTAGRAM_SECRET:'synthetic_fixture_secret'}});
const site=require('./backend/node_modules/express')();
site.use(require('./backend/node_modules/express').static(process.cwd()));
site.use(app);
const server=site.listen(0,'127.0.0.1',async()=>{
  const base='http://127.0.0.1:'+server.address().port;
  const setup=[];
  for (let i=0;i<4;i++) {
    const email='ig-chooser-'+i+'@example.invalid';
    const r=await fetch(base+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({email,password:'Synthetic-loopback-only!5',name:'Fixture owner'})});
    const {token}=await r.json();
    if(!token) throw Error('Registration fixture failed');
    const workspace=db.prepare('SELECT workspaces.id FROM workspaces JOIN users ON users.id=workspaces.owner_id WHERE users.email=?').get(email).id;
    setup.push({workspace,session:{url:base,email,token}});
  }
  console.log(JSON.stringify({base,setup}));
});
"""
proc=subprocess.Popen(["node","-e",APP],cwd=ROOT,stdout=subprocess.PIPE,encoding="utf-8",
                      env={**os.environ,"OMNI_QUIET_LOG":"1","NODE_USE_ENV_PROXY":"0"})
try:
    run=json.loads(proc.stdout.readline())
    base=run["base"]
    with sync_playwright() as pw:
        api=pw.request.new_context()
        for action in ("start","pages/preview","pages"):
            path=f"/api/oauth/connect/instagram/{action}"
            response=api.fetch(base+path,method="OPTIONS", headers={
                "Origin":ORIGIN,"Access-Control-Request-Method":"POST",
                "Access-Control-Request-Headers":"content-type,authorization",
            })
            assert response.status==204,(path,response.status)
            assert response.headers.get("access-control-allow-origin")==ORIGIN
        browser=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],
            args=["--no-sandbox","--disable-dev-shm-usage"])
        for i,(width,theme) in enumerate(((320,"light"),(390,"dark"),(768,"light"),(1440,"dark"))):
            seed=run["setup"][i]
            ctx=browser.new_context(viewport={"width":width,"height":880},color_scheme=theme,service_workers="block")
            requests=[]
            errors=[]
            def route(handler):
                req=handler.request
                url=urlsplit(req.url)
                if url.hostname=="www.facebook.com" and url.path.endswith("/dialog/oauth"):
                    values=parse_qs(url.query)
                    assert "instagram_manage_messages" in values["scope"][0]
                    assert "pages_manage_metadata" in values["scope"][0]
                    redir=values["redirect_uri"][0]
                    assert redir==base+"/api/oauth/connect/instagram/callback"
                    return handler.fulfill(status=302,headers={"location":redir+"?"+urlencode({
                        "code":"fictional_consent","state":values["state"][0],
                    })})
                if url.netloc != urlsplit(base).netloc:
                    errors.append("unexpected external request: "+str(url.hostname))
                    return handler.abort()
                if url.path.startswith("/api/"):
                    requests.append((req.method,url.path,req.post_data_json if req.method=="POST" else None))
                    return handler.continue_()
                path=ROOT/(url.path.lstrip("/") or "index.html")
                return handler.fulfill(path=path) if path.is_file() else handler.fulfill(status=404)

            def active_accounts():
                response=api.get(base+"/api/connections?"+urlencode({"workspace_id":seed["workspace"]}),
                    headers={"Authorization":"Bearer "+seed["session"]["token"]})
                assert response.ok,response.status
                return response.json()["connections"]

            ctx.route("**/*",route)
            initial={"sm-backend":seed["session"],"sm-workspace-id":seed["workspace"],"sm-theme":theme}
            ctx.add_init_script("for(const [k,v] of Object.entries("+json.dumps(initial)+")) localStorage.setItem(k,JSON.stringify(v));")
            page=ctx.new_page()
            page.goto(base+"/index.html#connect")
            panel=page.locator("#oauth-connect-panel")
            expect(panel).to_be_visible()
            panel.get_by_label("Tier-2 Provider").select_option("instagram")
            panel.get_by_label("Also request Instagram messaging permission",exact=False).check()
            with ctx.expect_page() as popup:
                panel.get_by_role("button",name="Start OAuth2 (PKCE)").click()
            chooser=popup.value
            chooser.wait_for_load_state()
            visible=chooser.locator('.facebook-page-chooser[data-provider="instagram"]')
            expect(visible.get_by_text("@beta_professional · Beta Page · ID 9002")).to_be_visible()
            expect(chooser).to_have_url(base+"/index.html#connect")
            assert not chooser.evaluate("JSON.stringify(localStorage).includes('omni_sel_')")
            assert not active_accounts()
            save=visible.get_by_role("button",name="Connect selected Instagram accounts")
            expect(save).to_be_disabled()
            visible.get_by_role("checkbox",name="@beta_professional · Beta Page · ID 9002").focus()
            chooser.keyboard.press("Space")
            expect(save).to_be_enabled()
            with chooser.expect_response(lambda r:r.url.endswith("/api/oauth/connect/instagram/pages") and r.request.method=="POST") as completion:
                save.click()
            expect(chooser.locator("#toast")).to_contain_text("Instagram account connected")
            receipt=completion.value
            assert receipt.status==201 and [(r["platform"],r["external_account_id"]) for r in receipt.json()["connections"]]==[("Instagram","9002")]
            rows=active_accounts()
            assert [(r["platform"],r["handle"],r["status"]) for r in rows]==[("Instagram","@beta_professional","connected")],rows
            actions=[(verb,path,body) for verb,path,body in requests if verb=="POST" and "/api/oauth/connect/instagram/" in path]
            assert [path.rsplit("/",1)[-1] for _,path,_ in actions]==["start","preview","pages"]
            assert actions[0][2]["instagram_messenger"] is True
            assert actions[-1][2]["selected_ids"]==["9002"]
            assert actions[-1][2]["workspace_id"]==seed["workspace"]
            assert not errors,errors
            ctx.close()
            print(f"{width}px {theme} PASS actual Connections → OAuth Start → consent fixture → exact chooser → API persists selected account only")
        browser.close()
finally:
    proc.terminate()
    proc.wait(timeout=8)
