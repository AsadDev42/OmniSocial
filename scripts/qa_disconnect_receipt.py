"""Verify an exact Disconnect on disposable SQLite; no OAuth or outbound provider calls."""
from pathlib import Path
from secrets import token_urlsafe
import json, os, sqlite3, subprocess, tempfile
from urllib.parse import urlsplit
from urllib.request import Request,urlopen
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
SERVER="""
const {createApp}=require('./backend/src/app'), {openDb}=require('./backend/src/db');
const db=openDb(process.argv[1]);
const server=createApp(db,{registrationOpen:true,
  jwtSecret:require('node:crypto').randomBytes(32).toString('hex'),
  fetchImpl: async ()=>{throw Error('external provider forbidden in disconnect fixture');}
}).listen(0,'127.0.0.1',()=>console.log(server.address().port));
"""
H="@fictional_disconnect_studio"; S="@fictional_other_studio"; P="Instagram"
def api(base,method,path,data=None,token=None):
  headers={"Content-Type":"application/json"}
  if token:headers["Authorization"]="Bearer "+token
  with urlopen(Request(base+"/api/"+path,data=None if data is None else json.dumps(data).encode(),headers=headers,method=method),timeout=6) as r:
    return json.load(r)

def run(b,base,db,w):
  email=f"stage08-offline-{w}@example.invalid"; pw=token_urlsafe(22)
  reg=api(base,"POST","auth/register",{"email":email,"name":"Fictional owner","password":pw})
  token=reg["token"];uid=reg["user"]["id"]
  ws=api(base,"GET","workspaces",token=token)["workspaces"][0]["id"]
  other=api(base,"POST","workspaces",{"name":"Unrelated workspace"},token)["workspace"]["id"]
  with sqlite3.connect(db) as cx:
    ids=[]
    for workspace,handle,externalid in [(ws,H,"fixture-alpha"),(ws,S,"fixture-beta"),(other,H,"fixture-other-workspace")]:
      ids.append(cx.execute("""INSERT INTO social_connections(workspace_id,provider,platform,handle,status,external_account_id,
        access_token_enc,refresh_token_enc,state_hash,state_expires_at,token_expires_at,scopes)
      VALUES (?,'bulkpublish',?,?,'connected',?,
       'fixture-encrypted-access','fixture-encrypted-refresh','fixture-pending-state',
       '2099-01-01T00:00:00Z','2099-01-02T00:00:00Z','publish')""",(workspace,P,handle,externalid)).lastrowid)
  p0=b.new_context(viewport={"width":w,"height":850},is_mobile=w<500,has_touch=w<500,service_workers="block")
  request_writes=[]; denied=[];external=[]
  drop_reads=False
  hold_delete=False
  hold_read=False
  delayed_deletes,delayed_reads=[],[]
  def serve(r):
    u=urlsplit(r.request.url)
    if u.netloc!=urlsplit(base).netloc:
      if u.path!="/ready":external.append(r.request.url)
      return r.abort()
    if u.path.startswith('/api/'):
      if u.path=="/api/connections" and drop_reads:
        denied.append(r.request.url);return r.abort()
      if u.path=="/api/connections" and hold_read:
        # Snapshot the real backend before releasing the pending DELETE.
        delayed_reads.append((r,r.fetch().json()))
        return
      if r.request.method!="GET":
        request_writes.append((r.request.method,u.path))
        if (r.request.method,u.path) not in {("DELETE",f"/api/connections/{ids[0]}"),("POST","/api/auth/logout")}:return r.abort()
        if r.request.method=="DELETE" and hold_delete:
          delayed_deletes.append(r)
          return
      return r.continue_()
    f=ROOT/(u.path.strip("/") or "index.html")
    return r.fulfill(path=f) if f.is_file() else r.abort()
  p0.route("**/*",serve)
  profile={"sm-accounts-list":[dict(name=f"{P} {h}",user=h) for h in (H,S)],
           "sm-backend":{"url":base,"email":email,"token":token},"sm-workspace-id":ws,"sm-local-owner":base+'|'+email}
  p0.add_init_script("if(top===window)for(const [k,v] of Object.entries("+json.dumps(profile)+"))"
    "if(localStorage.getItem(k)===null)localStorage.setItem(k,k==='sm-local-owner'?v:JSON.stringify(v));")
  p=p0.new_page(); p.set_default_timeout(4500)
  l=p.locator; click=lambda el: el.tap() if w<500 else el.click()
  p.goto(base+"/#connect")
  row=lambda h:l("#connect-list .item").filter(has_text=h)
  expect(row(H).locator(".badge").first).to_have_text("Connected")
  expect(row(S).locator(".badge").first).to_have_text("Connected")
  before=api(base,"GET",f"connections?workspace_id={ws}",token=token)
  assert all("access_token_enc" not in c and "refresh_token_enc" not in c and "state_hash" not in c for c in before["connections"])
  click(row(H).get_by_role("button",name="Disconnect",exact=True));expect(l("#ask-msg")).to_contain_text(H)
  click(l("#ask-cancel"));assert not request_writes
  click(row(H).get_by_role("button",name="Disconnect",exact=True));expect(l("#ask-msg")).to_contain_text(H)
  expect(l("#ask-cancel")).to_be_focused()
  hold_delete=True
  with p.expect_request(lambda req: req.method=="DELETE"):
    click(l("#ask-ok"))
  assert len(delayed_deletes)==1
  def reopen_connections():
    click(l("#s-connect").get_by_role("button",name="Back to accounts",exact=True))
    click(l("#s-accounts").get_by_role("button",name="Manage connections",exact=True))
  # Replace the visible in-memory row with an equivalent fresh representation.
  reopen_connections()
  expect(row(H).locator(".badge").first).to_have_text("Connected")
  hold_read=True
  with p.expect_request(lambda req: req.method=="GET" and urlsplit(req.url).path=="/api/connections"):
    reopen_connections()
  for _ in range(30):
    if delayed_reads:break
    p.wait_for_timeout(40)
  assert delayed_reads and delayed_reads[0][1]["connections"][0]["status"]=="connected",delayed_reads
  drop_reads=True
  delayed_deletes[0].continue_()
  expect(l("#connect-list")).to_contain_text("Could not load connections")
  expect(l("#toast")).to_contain_text(H+" was disconnected.")
  with sqlite3.connect(db) as cx:
    st=lambda id:cx.execute("""SELECT status,access_token_enc IS NULL,refresh_token_enc IS NULL,
      state_hash IS NULL,state_expires_at IS NULL,token_expires_at IS NULL,external_account_id,scopes
      FROM social_connections WHERE id=?""",(id,)).fetchone()
    assert st(ids[0])==("disconnected",1,1,1,1,1,"",""),st(ids[0])
    assert st(ids[1])==("connected",0,0,0,0,0,"fixture-beta","publish"),st(ids[1])
    assert st(ids[2])==("connected",0,0,0,0,0,"fixture-other-workspace","publish"),st(ids[2])
  assert request_writes==[("DELETE",f"/api/connections/{ids[0]}")],request_writes
  assert denied and not external,(denied,external)
  print(w,"PASS actual owner Cancel sends nothing; exact DELETE clears token/pending/identity fields, same-platform sibling and same-handle other workspace untouched; GET redacts",flush=True)
  for old,payload in delayed_reads:
    old.fulfill(json=payload)
  click(l("#s-connect").get_by_role("button",name="Back to accounts",exact=True))
  expect(l("#s-accounts")).to_be_visible()
  account=l("#accounts-list .item").filter(has_text=H).locator(".badge").first
  expect(account).to_have_text("Not connected")
  expect(l("#accounts-list .item").filter(has_text=S).locator(".badge").first).to_have_text("Connected")
  print(w,"PASS real disconnect updates Accounts even if refresh fails and an earlier Connected list returns",flush=True)
  drop_reads=False
  hold_read=False
  p.reload()
  expect(account).to_have_text("Not connected")
  print(w,"PASS Accounts recovers after successful GET on reload; no real provider activity",flush=True)
  click(l("#s-accounts").get_by_role("button",name="Manage connections",exact=True))
  expect(row(S).locator(".badge").first).to_have_text("Connected")
  click(row(S).get_by_role("button",name="Disconnect",exact=True))
  expect(l("#ask-msg")).to_contain_text(S)
  q=p0.new_page();q.goto(base+"/#settings")
  q.get_by_role("button",name="Sign out",exact=True).click()
  expect(q.locator("#toast")).to_contain_text("Signed out")
  expect(l('#s-connect [data-act="addAccountConnect"]')).to_have_text("Mark local account")
  click(l("#ask-ok"))
  expect(l("#toast")).to_contain_text("The account or session changed. Nothing was disconnected.")
  with sqlite3.connect(db) as cx:
    assert cx.execute("SELECT status FROM social_connections WHERE id=?",(ids[1],)).fetchone()==("connected",)
  assert request_writes==[("DELETE",f"/api/connections/{ids[0]}"),("POST","/api/auth/logout")],request_writes
  print(w,"Sign-out race verifies no second DELETE and actual DB connection remains connected",flush=True)
  p0.close()
with tempfile.TemporaryDirectory() as temp:
  db=Path(temp)/"stage08.db"
  with subprocess.Popen(["node","-e",SERVER,str(db)],cwd=ROOT,env={"PATH":os.environ["PATH"],"OMNI_QUIET_LOG":"1"},stdout=subprocess.PIPE,text=True) as server:
    try:
      base="http://127.0.0.1:"+str(int(server.stdout.readline()))
      with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
        for w in (390,1440):run(b,base,db,w)
        b.close()
    finally:
      server.terminate();server.wait(timeout=10)
