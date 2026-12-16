"""Authenticate to a disposable SQLite workspace and ensure benchmark evidence stays scoped."""
import json
import os
import subprocess
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
NODE=r'''
const express=require('./backend/node_modules/express'),{openDb}=require('./backend/src/db'),{createApp}=require('./backend/src/app');
const db=openDb(':memory:'),app=express();
app.use(express.static(process.cwd()));
app.use(createApp(db,{jwtSecret:'synthetic-team-benchmark-secret'}));
const server=app.listen(0,'127.0.0.1',async()=>{
 try{
  const base='http://127.0.0.1:'+server.address().port;
  async function api(path,body,token){const result=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});if(!result.ok)throw Error(path+' '+result.status);return result.json();}
  const own=await api('/api/auth/register',{name:'Synthetic owner',email:'team-scope@example.invalid',password:'synthetic-scope12345'});
  const other=await api('/api/auth/register',{name:'Different workspace',email:'other-scope@example.invalid',password:'synthetic-other12345'});
  const workspace=id=>db.prepare('SELECT id FROM workspaces WHERE owner_id=?').get(id).id;
  const ws=workspace(own.user.id), otherWs=workspace(other.user.id);
  const link=db.prepare("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES (?,'Instagram',?,'connected')");
  link.run(ws,'@team_owned');link.run(otherWs,'@different_team');
  await api('/api/posts',{workspace_id:ws,platform:'Instagram',account:'@team_owned',text:'Team-only fixture',post_type:'carousel',status:'draft'},own.token);
  await api('/api/posts',{workspace_id:otherWs,platform:'Instagram',account:'@different_team',text:'Different team fixture',post_type:'video',status:'draft'},other.token);
  console.log('SCOPE '+JSON.stringify({base,ws,token:own.token,email:own.user.email}));
 } catch(err){console.error(err);process.exit(1)}
});
'''
proc=subprocess.Popen(["node","-e",NODE],cwd=ROOT,env={**os.environ,"NODE_USE_ENV_PROXY":"0","OMNI_QUIET_LOG":"1"},stdout=subprocess.PIPE,text=True)
try:
    f=next((json.loads(line[6:]) for line in proc.stdout if line.startswith("SCOPE ")),None)
    assert f
    base=f["base"]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
        for width in (390,1440):
            ctx=browser.new_context(viewport={"width":width,"height":920},service_workers="block")
            auth={"url":base,"token":f["token"],"email":f["email"]}
            seed={"sm-backend":auth,"sm-accounts-list":[{"name":"Instagram — Personal","user":"@personal_only"}],
                  "sm-posts":[{"id":9001,"platform":"Instagram","account":"@personal_only","text":"Personal-only draft","status":"draft","post_type":"reel"}],
                  "sm-stats":[{"platform":"Instagram","account":"@team_owned","date":"2025-01-09","followers":9991,"reach":10000,"source":"manual"}]}
            ctx.add_init_script(f"""if (!sessionStorage.getItem('scope-seeded')) {{
               for (const [key,value] of Object.entries({json.dumps(seed)})) localStorage.setItem(key,JSON.stringify(value));
               localStorage.setItem('sm-workspace-id','{f["ws"]}');sessionStorage.setItem('scope-seeded','yes');
            }}""")
            external=[]
            def route(r):
                if urlsplit(r.request.url).netloc!=urlsplit(base).netloc:
                    external.append(r.request.url)
                    return r.abort()
                return r.continue_()
            ctx.route("**/*",route)
            page=ctx.new_page()
            page.set_default_timeout(9000)
            page.goto(base+"/#composer")
            expect(page.locator(f'#p-workspace option[value="{f["ws"]}"]')).to_have_count(1)
            page.locator("#p-workspace").select_option(str(f["ws"]))
            page.goto(base+"/#competitors")
            expect(page.locator("#comp-name")).to_be_visible()
            page.locator("#comp-name").fill("Synthetic peer")
            page.locator("#comp-handle").fill("@synthetic_peer")
            page.locator("#comp-platform").select_option("Instagram")
            page.locator("#comp-hook").fill("Synthetic account hook")
            page.locator("#comp-add-form button[type=submit]").click()
            card=page.locator("[data-playbook-platform='Instagram']")
            expect(card).to_contain_text("@team_owned")
            expect(card).to_contain_text("1 post")
            expect(card).to_contain_text("Carousel")
            expect(card).to_contain_text("Personal Analytics is not included")
            expect(card).not_to_contain_text("9,991")
            expect(card).not_to_contain_text("@personal_only")
            expect(card).not_to_contain_text("@different_team")
            card.get_by_role("button",name="Draft counter-post for Instagram").click()
            expect(page.locator("#p-account")).to_have_value("@team_owned")
            expect(page.locator("#p-workspace")).to_have_value(str(f["ws"]))
            expect(page.locator("#p-status")).to_have_value("draft")
            assert not external,external
            print(f"{width}px: verified owned workspace queue, no Personal Analytics, correct Team draft destination",flush=True)
            ctx.close()
        browser.close()
finally:
    proc.terminate()
    proc.wait(timeout=10)
