"""Analytics UI and real workspace API. Uses fictional accounts and a no-network adapter."""
import csv
import json
import os
import subprocess
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
APP=r"""
const express=require('./backend/node_modules/express');
const {openDb}=require('./backend/src/db');
const {createApp}=require('./backend/src/app');
const {signToken}=require('./backend/src/auth');
const db=openDb(':memory:');
const jwtSecret='abcdefghijklmnopqrstuvwxyz123456'+Date.now();
for(const key of ['ANALYTICS_OWNER_USER_ID','ANALYTICS_API_URL','ANALYTICS_API_KEY']) delete process.env[key];
db.exec("INSERT INTO users(id,email,password_hash,name) VALUES(1,'analytics@example.invalid','fixture','Fixture owner'),(2,'viewer@example.invalid','fixture','Fixture viewer');"
  +"INSERT INTO workspaces(id,name,owner_id) VALUES(1,'First fixture',1),(2,'Second fixture',1);"
  +"INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES (1,1,'analytics@example.invalid','owner','active'),(2,1,'analytics@example.invalid','owner','active'),(2,2,'viewer@example.invalid','viewer','active');"
  +"INSERT INTO social_connections(id,workspace_id,connected_by,status,provider,platform,handle,external_account_id) VALUES(1,1,1,'connected','facebook','Facebook Page','First channel','999001'),(2,2,1,'connected','facebook','Facebook Page','@Second channel','999002')");
const calls=[];
let adapterMode="normal";
const app=createApp(db,{jwtSecret,fetchImpl:async()=>{throw Error('External HTTP intentionally unavailable')},
  adapterResolver:()=>({fetchAccountAnalytics:async ctx=>{
    calls.push([ctx.workspaceId,ctx.connectionId]);
    if(ctx.workspaceId!==2||ctx.connectionId!==2) throw Error('Unintended fixture workspace');
    if(adapterMode==="empty") return [];
    if(adapterMode==="revoked") db.exec("UPDATE workspace_members SET role='viewer' WHERE workspace_id=2 AND user_id=1");
    if(adapterMode==="changed") db.exec("UPDATE social_connections SET external_account_id='999003' WHERE id=2");
    return [{snapshot_date:new Date().toISOString().slice(0,10),followers:777,reach:0}];
  }})});
let pending=[], hold=false;
const wrapper=express();
wrapper.get('/fixture/hold',(req,res)=>{ hold=true; res.json({ok:true}); });
wrapper.get('/fixture/release',(req,res)=>{ hold=false; res.json({count:pending.length}); const waiting=pending;pending=[];waiting.forEach(next=>next()); });
wrapper.get('/fixture/calls',(req,res)=>res.json({calls}));
wrapper.get('/fixture/mode/:mode',(req,res)=>{
  adapterMode=req.params.mode;
  db.exec("UPDATE workspace_members SET role='owner' WHERE workspace_id=2 AND user_id=1");
  db.exec("UPDATE social_connections SET external_account_id='999002' WHERE id=2");
  res.json({ok:true});
});
wrapper.use((req,res,next)=>{
  if(hold && req.path==='/api/analytics/live/channels' && req.query.workspace_id==='2') pending.push(next);
  else next();
});
wrapper.use(app);
const s=wrapper.listen(0,'127.0.0.1',()=>{
  const base='http://127.0.0.1:'+s.address().port;
  console.log(JSON.stringify({base,token:signToken({sub:1,email:'analytics@example.invalid'},jwtSecret),
    viewer:signToken({sub:2,email:'viewer@example.invalid'},jwtSecret)}));
});
"""
proc=subprocess.Popen(["node","-e",APP],cwd=ROOT,stdout=subprocess.PIPE,encoding="utf-8",
                      env=dict(os.environ,OMNI_QUIET_LOG="1",NODE_USE_ENV_PROXY="0"))
try:
    conf=json.loads(proc.stdout.readline())
    base=conf["base"]
    with sync_playwright() as pw:
        api=pw.request.new_context()
        authorization={"Authorization":"Bearer "+conf["token"]}
        for url,method,status in (
            ("/api/analytics/summary?days=7","GET",204), ("/api/analytics/refresh","POST",204),
            ("/api/analytics/live/channels?workspace_id=2","GET",204),
            ("/api/analytics/live/channels/2/sync","POST",204),
            ("/api/analytics/github/repos?workspace_id=2","GET",204),
            ("/api/analytics/live/channels/2/sync","GET",405),
            ("/api/analytics/live/channels/not-an-id/sync","POST",404),
        ):
            response=api.fetch(base+url,method="OPTIONS",headers={
                "Origin":"https://asaddev42.github.io","Access-Control-Request-Method":method,
                "Access-Control-Request-Headers":"authorization,content-type",
            })
            assert response.status==status,(url,method,response.status)
        assert api.post(base+"/api/analytics/live/channels/2/sync",
            headers=authorization,data={"workspace_id":1,"period":30}).status==404
        assert api.post(base+"/api/analytics/live/channels/2/sync",
            headers={"Authorization":"Bearer "+conf["viewer"]},data={"workspace_id":2,"period":30}).status==403
        assert not api.get(base+"/fixture/calls").json()["calls"]
        sync_path=base+"/api/analytics/live/channels/2/sync"
        scoped={"workspace_id":2,"period":30}
        for mode,status,reason in (("empty",200,"no_snapshots"),("revoked",403,"ANALYTICS_ACCESS_CHANGED"),("changed",409,"ANALYTICS_CONNECTION_CHANGED")):
            assert api.get(base+"/fixture/mode/"+mode).ok
            res=api.post(sync_path,headers=authorization,data=scoped)
            assert res.status==status and (res.json().get("code") or res.json().get("status"))==reason,res.text()
            if mode=="empty": assert not res.json()["synced"] and not res.json()["snapshots"]
            assert api.get(base+"/fixture/mode/normal").ok
            assert api.get(base+"/api/analytics/live/channels?workspace_id=2",headers=authorization).json()["metrics"]["followers"]["current"] is None


        b=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox","--disable-dev-shm-usage"])
        for width in (390,1440):
            ctx=b.new_context(viewport={"width":width,"height":930},service_workers="block")
            seen=[]
            outside=[]
            def route(handler):
                req=handler.request
                u=urlsplit(req.url)
                if u.netloc!=urlsplit(base).netloc:
                    outside.append(req.url)
                    return handler.abort()
                if u.path.startswith("/api/"):
                    seen.append((req.method,u.path,parse_qs(u.query),req.post_data_json if req.method=="POST" else None))
                    return handler.continue_()
                f=ROOT/(u.path.lstrip("/") or "index.html")
                return handler.fulfill(path=f) if f.is_file() else handler.fulfill(status=404)
            ctx.route("**/*",route)
            ctx.add_init_script("localStorage.setItem('sm-backend',JSON.stringify("+json.dumps({
                "url":base,"token":conf["token"],"email":"analytics@example.invalid",
            })+")); localStorage.setItem('sm-workspace-id','2');")
            page=ctx.new_page()
            page.goto(base+"/index.html#analytics")
            panel=page.locator("#live-analytics-panel")
            expect(panel).to_be_visible()
            select=panel.get_by_label("Select connected channel to sync live metrics")
            expect(select.get_by_role("option",name="Facebook Page (@Second channel)",exact=True)).to_have_count(1)
            expect(select.get_by_role("option",name="Facebook Page (First channel)",exact=True)).to_have_count(0)
            with page.expect_response(lambda r:r.url.endswith("/api/analytics/live/channels/2/sync") and r.request.method=="POST") as sync:
                panel.get_by_role("button",name="Sync channel now").click()
            post=sync.value
            assert post.status==200,post.text()
            assert post.request.post_data_json=={"workspace_id":2,"period":30},post.request.post_data_json
            assert post.json()["workspace_id"]==2 and post.json()["connection_id"]==2
            assert post.json()["snapshots_saved"]==1 and post.json()["snapshots"][0]["followers"]==777
            follows=panel.locator(".la-kpi").filter(has_text="Followers").locator(".la-kpi-val")
            expect(follows).to_have_text("777")
            download_csv = panel.get_by_role("button",name="Download workspace CSV")
            prev_export_requests = sum("/api/analytics/" in p for _,p,_,_ in seen)
            with page.expect_download() as download:
                download_csv.click()
            exported = download.value
            assert exported.suggested_filename.startswith("omnisocial-workspace-2-")
            with open(exported.path(),encoding="utf-8-sig",newline="") as fh:
                records=list(csv.DictReader(fh))
            assert len(records)==1,records
            assert records[0]["workspace_id"]=="2" and records[0]["followers"]=="777" and records[0]["reach"]=="0",records
            assert records[0]["account_handle"]=="'@Second channel" and records[0]["profile_views"]=="" and records[0]["source_scope"]=="saved_workspace_channel",records
            assert prev_export_requests == sum("/api/analytics/" in p for _,p,_,_ in seen)
            first=api.get(base+"/api/analytics/live/channels?workspace_id=1",headers=authorization)
            second=api.get(base+"/api/analytics/live/channels?workspace_id=2",headers=authorization)
            assert first.json()["metrics"]["followers"]["current"] is None,first.json()
            assert second.json()["metrics"]["followers"]["current"]==777,second.json()
            assert any(method=="GET" and path=="/api/analytics/live/channels" and qs.get("workspace_id")==["2"]
                       for method,path,qs,_ in seen)
            with page.expect_response(lambda r:"/api/analytics/summary" in r.url):
                page.get_by_role("button",name="Refresh Personal source").click()
            expect(page.locator("#analytics-refresh-message")).to_contain_text("No live analytics source")
            assert not any(path=="/api/analytics/refresh" for _,path,_,_ in seen)
            assert not outside,outside

            api.get(base+"/fixture/hold")
            with page.expect_request(lambda r:"/api/analytics/live/channels?workspace_id=2" in r.url):
                panel.get_by_role("button",name="Reload saved workspace metrics").click()
            # Use the actual Team workspace selector, then return using ordinary navigation.
            page.evaluate("location.hash='team'")
            page.locator("#team-ws-select").select_option("1")
            page.evaluate("location.hash='analytics'")
            expect(select.get_by_role("option",name="Facebook Page (First channel)",exact=True)).to_have_count(1)
            expect(follows).to_have_text("—")
            with page.expect_response(lambda r:"/api/analytics/live/channels?workspace_id=2" in r.url):
                released=api.get(base+"/fixture/release")
                assert released.json()["count"]>=1,released.json()
            expect(follows).to_have_text("—")
            expect(download_csv).to_be_disabled()
            expect(select.get_by_role("option",name="Facebook Page (First channel)",exact=True)).to_have_count(1)
            assert not outside,outside
            ctx.close()
            print(f"{width}px PASS exact workspace sync, isolated CSV, and late workspace result ignored")
        b.close()
        assert api.get(base+"/fixture/calls").json()["calls"]==[[2,2]]*5
finally:
    proc.terminate()
    proc.wait(timeout=8)
