"""Real loopback Team invite: new sign-up, same link in two tabs, and closed registration."""
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
FIXTURE=r"""
const express=require('./backend/node_modules/express');
const {openDb}=require('./backend/src/db'),{createApp}=require('./backend/src/app');
const password='invite-test-only-539';
function listen(db, registrationOpen){
  const site=express();
  site.use(express.static(process.cwd()));
  site.use(createApp(db,{jwtSecret:'fixture-team-registration-recovery',registrationOpen}));
  return new Promise(resolve=>{
    const server=site.listen(0,'127.0.0.1',()=>resolve({server,url:'http://127.0.0.1:'+server.address().port}));
  });
}
async function post(base,route,data,token){
  const res=await fetch(base+route,{method:'POST',headers:{
    'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})
  },body:JSON.stringify(data)});
  if(!res.ok)throw Error(route+': '+res.status);
  return res.json();
}
async function workspace(closed){
  const db=openDb(':memory:'), bootstrap=await listen(db,true);
  const owner=await post(bootstrap.url,'/api/auth/register',{email:'owner@example.invalid',name:'Synthetic owner',password});
  const ws=db.prepare('SELECT id FROM workspaces WHERE owner_id=?').get(owner.user.id).id;
  const cases={};
  for(const width of [390,1440]){
    const email='new'+width+'@example.invalid',known='existing'+width+'@example.invalid';
    const issue=mail=>post(bootstrap.url,'/api/workspaces/'+ws+'/invite',
      {email:mail,role:'viewer'},owner.token);
    if(closed)await post(bootstrap.url,'/api/auth/register',{email:known,name:'Existing synthetic member',password});
    const fresh=await issue(email), existing=closed?await issue(known):null;
    cases[width]={email,fresh:fresh.invite_token,known,existing:existing?.invite_token};
  }
  const service=closed?await listen(db,false):bootstrap;
  if(closed)await new Promise(resolve=>bootstrap.server.close(resolve));
  return {base:service.url,ws,cases};
}
Promise.all([workspace(false),workspace(true)]).then(([open,closed])=>{
  console.log('FIXTURE '+JSON.stringify({open,closed,password}));
}).catch(e=>{console.error(e);process.exit(1);});
"""

def link(s, token):
    from urllib.parse import urlencode
    return s["base"]+"/#team?"+urlencode({"invite_ws":s["ws"],"invite_token":token,"be":s["base"]})

def open_auth(page, label):
    page.get_by_role("button",name=label,exact=True).click()
    if page.locator("#ask-dialog").is_visible():
        expect(page.locator("#ask-cancel")).to_be_focused()
        page.locator("#ask-ok").click()
    expect(page.locator("#s-settings")).to_be_visible()

def credentials(page,s,mail,password):
    expect(page.locator("#be-url")).to_have_value(s["base"])
    page.locator("#be-email").fill(mail)
    page.locator("#be-pass").fill(password)

def click_auth(page,action,route,status):
    with page.expect_response(lambda r:r.url.endswith(route) and r.request.method=="POST") as event:
        page.get_by_role("button",name=action,exact=True).click()
        if page.locator("#ask-dialog").is_visible():
            page.locator("#ask-ok").click()
    assert event.value.status==status, (route,event.value.status)

def join(page,status,message):
    with page.expect_response(lambda r:r.url.endswith("/accept")) as event:
        page.get_by_role("button",name="Join workspace",exact=True).click()
    assert event.value.status==status
    expect(page.locator("#toast")).to_contain_text(message)

server=subprocess.Popen(["node","-e",FIXTURE],cwd=ROOT,env={**os.environ,"OMNI_QUIET_LOG":"1","NODE_USE_ENV_PROXY":"0"},stdout=subprocess.PIPE,text=True)
try:
    case=next((json.loads(line[8:]) for line in server.stdout if line.startswith("FIXTURE ")),None)
    assert case
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
        for width in (390,1440):
            for mode in ("open","closed"):
                s=case[mode];row=s["cases"][str(width)]
                c=b.new_context(viewport={"width":width,"height":920},service_workers="block")
                c.route("**/*",lambda r:r.continue_() if urlsplit(r.request.url).netloc==urlsplit(s["base"]).netloc else r.abort())
                p=c.new_page()
                fresh_link=link(s,row["fresh"])
                p.goto(fresh_link)
                expect(p.locator("#team-accept-details")).to_have_attribute("open","")
                assert "invite_token" not in p.url
                open_auth(p,"Sign in or create account")
                credentials(p,s,row["email"],case["password"])
                click_auth(p,"Create account","/api/auth/register",201 if mode=="open" else 403)
                if mode=="open":
                    expect(p.locator("#team-accept-details")).to_be_visible()
                    other=c.new_page()
                    other.goto(fresh_link)
                    expect(other.get_by_role("button",name="Join workspace",exact=True)).to_be_visible()
                    join(p,200,"Workspace joined")
                    join(other,400,"You are already a member")
                    expect(other.locator("#team-status")).to_contain_text("Your role: Viewer")
                    expect(other.locator("#team-accept-token")).to_have_value("")
                    assert not other.evaluate("sessionStorage.getItem('sm-invite-landing-v2')")
                    other.close()
                else:
                    notice=p.locator("#invite-registration-note")
                    expect(notice).to_contain_text("contact the person who invited you")
                    expect(p.locator("#be-pass")).to_have_value("")
                    p.reload()
                    expect(notice).to_be_visible()
                    expect(p.get_by_role("button",name="Retry account creation",exact=True)).to_be_visible()
                    p.goto(s["base"]+"/#team")
                    expect(p.get_by_role("button",name="Sign in to invited account",exact=True)).to_be_visible()
                    expect(p.locator("#team-accept-ws")).to_have_value(str(s["ws"]))
                    p.goto(link(s,row["existing"]))
                    open_auth(p,"Sign in or create account")
                    credentials(p,s,row["known"],case["password"])
                    click_auth(p,"Sign in","/api/auth/login",200)
                    join(p,200,"Workspace joined")
                assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
                print(width,mode,"invite flow passed (real SQLite; no provider or outreach)",flush=True)
                c.close()
        b.close()
finally:
    server.terminate()
    server.wait(timeout=10)
