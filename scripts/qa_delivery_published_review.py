"""Exercise exact Queue publication recording in a signed-in browser; all records and transport are local fixtures."""
import argparse
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = r"""
const express = require('./backend/node_modules/express');
const {openDb} = require('./backend/src/db');
const {createApp} = require('./backend/src/app');
const {signToken} = require('./backend/src/auth');
const {deliveryRevisionDigest} = require('./backend/src/publish-delivery-receipts');
const db = openDb(':memory:');
const jwtSecret = 'synthetic-held-publication-review-fixture';
let providerCalls = 0;
const wrapper = express();
db.exec("INSERT INTO users(id,email,password_hash,name) VALUES (1,'owner@example.invalid','fixture','Fixture owner'),"
  + "(2,'editor@example.invalid','fixture','Fixture editor');"
  + "INSERT INTO workspaces(id,name,owner_id) VALUES(1,'Workspace fixture',1);"
  + "INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES"
  + "(1,1,'owner@example.invalid','owner','active'),(1,2,'editor@example.invalid','editor','active');"
  + "INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES(1,'Instagram','@independent-check','connected')");
const posts = {};
const add = (key,{state='failed',receipt=true,changed=false,sibling=false,personal=false}={}) => {
  const caption = 'Delivery fixture ' + key;
  const id = Number(db.prepare("INSERT INTO posts(user_id,author_id,workspace_id,platform,account,text,date,time,timezone,status)"
    + "VALUES(1,1,?,'Instagram','@independent-check',?,'2026-06-10','12:00','UTC','ready')").run(personal?null:1,caption).lastInsertRowid);
  const held = Number(db.prepare("INSERT INTO publish_queue(user_id,post_id,due_at,state,detail)"
    + "VALUES(1,?,'2026-06-10 12:00',?,'delivery-verification-required: synthetic response was not confirmed')").run(id,state).lastInsertRowid);
  if(receipt) {
    const original = db.prepare('SELECT * FROM posts WHERE id=?').get(id);
    db.prepare('INSERT INTO publish_delivery_receipts(queue_id,revision_sha256) VALUES(?,?)')
      .run(held,deliveryRevisionDigest(original));
  }
  if(changed) db.prepare("UPDATE posts SET text=? WHERE id=?").run(caption+' (edited)',id);
  if(sibling) db.prepare("INSERT INTO publish_queue(user_id,post_id,due_at,state,detail)"
    + "VALUES(1,?,'2026-06-10 12:00','failed','delivery-verification-required: synthetic second hold')").run(id);
  posts[key]={id,held,caption};
};
add('exact'); add('legacy',{receipt:false}); add('changed',{changed:true});
add('running',{state:'queued'}); add('multiple',{sibling:true});
add('stale'); add('lost'); add('personal',{personal:true});
wrapper.get('/fixture/state',(req,res)=>res.json({
  providerCalls,
  rows:db.prepare("SELECT p.id,p.status,p.text,q.id AS hold_id,q.state,q.detail FROM posts p JOIN publish_queue q ON q.post_id=p.id ORDER BY q.id").all(),
}));
wrapper.get('/fixture/role/:value',(req,res)=>{
  if(!['owner','editor'].includes(req.params.value)) return res.sendStatus(400);
  db.prepare("UPDATE workspace_members SET role=? WHERE workspace_id=1 AND user_id=1").run(req.params.value);
  res.json({ok:true});
});
wrapper.use(express.static(process.cwd()));
wrapper.use(createApp(db,{jwtSecret,env:{},fetchImpl:async()=>{providerCalls++;throw Error('Provider access forbidden in this test')}}));
const server=wrapper.listen(0,'127.0.0.1',()=>console.log(JSON.stringify({
  base:'http://127.0.0.1:'+server.address().port,
  owner:signToken({sub:1,email:'owner@example.invalid'},jwtSecret),
  editor:signToken({sub:2,email:'editor@example.invalid'},jwtSecret),
  posts,
})));
"""


def run(browser, cfg, api, width, theme, baseline=False):
    base, fixtures = cfg["base"], cfg["posts"]
    writes, outside, errors, lost = [], [], [], set()
    contexts = []
    positive = "Record as published"
    negative = "Record as not published"

    def open_for(role):
        c = browser.new_context(viewport={"width":width,"height":930},has_touch=width<400,
            is_mobile=width<400,reduced_motion="reduce",color_scheme=theme)
        contexts.append(c)
        seed = {"sm-backend":{"url":base,"token":cfg[role],"email":role+"@example.invalid"},
                "sm-workspace-id":"1","sm-theme":theme,"sm-theme-version":"2"}
        c.add_init_script("if(window===top)for(const [k,v] of Object.entries("+json.dumps(seed)+"))"
                          "if(!localStorage.getItem(k))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));")
        def serve(route):
            request, url = route.request, urlsplit(route.request.url)
            if url.netloc!=urlsplit(base).netloc:
                outside.append(url.path)
                return route.abort()
            if url.path=="/sw.js":
                return route.fulfill(status=404)
            if url.path.startswith("/api/") and request.method not in ("GET","HEAD","OPTIONS"):
                writes.append((role,url.path,request.post_data_json))
                if not url.path.endswith("/resolve-hold"):
                    return route.abort()
                if url.path in lost:
                    lost.remove(url.path)
                    assert route.fetch(max_retries=0).ok
                    return route.abort("failed")
            return route.continue_()
        c.route("**/*",serve)
        page=c.new_page()
        page.set_default_timeout(8500)
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.goto(base+"/#queue",wait_until="domcontentloaded")
        expect(page.locator("#s-queue")).to_be_visible()
        expect(page.locator("html")).to_have_attribute("data-theme",theme)
        return page

    def read_attempt(page, key):
        record=fixtures[key]
        post=page.locator("#posts .item").filter(has_text=record["caption"])
        with page.expect_response(lambda r: r.url==base+f"/api/queue?post_id={record['id']}") as result:
            post.get_by_role("button",name="Review delivery",exact=True).click()
        panel=page.locator("#publish-queue")
        expect(panel).to_contain_text("Delivery unconfirmed")
        assert result.value.ok
        rows=result.value.json()["queue"]
        assert rows and all(r["post_id"]==record["id"] and "revision_sha256" not in r for r in rows)
        return panel, rows

    def dialog_accept(page):
        expect(page.locator("#ask-cancel")).to_be_focused()
        expect(page.locator("#ask-msg")).to_contain_text("@independent-check")
        expect(page.locator("#ask-msg")).to_contain_text("will not send or retry")
        return page.get_by_role("button",name="Record published",exact=True)

    def verify_write(page, record, status):
        with page.expect_response(lambda r:r.url==base+f"/api/queue/{record['id']}/resolve-hold") as response:
            dialog_accept(page).click()
        assert response.value.status==status,response.value.text()
        assert response.value.request.post_data_json=={
            "resolution":"confirmed_published","expected_hold_id":record["held"]}
        return response.value.json()

    def state(record):
        result=api.get(base+"/fixture/state").json()
        assert result["providerCalls"]==0
        return next(r for r in result["rows"] if r["hold_id"]==record["held"])

    try:
        owner=open_for("owner")
        panel, rows=read_attempt(owner,"exact")
        action=panel.get_by_role("button",name=positive,exact=True)
        expect(panel.get_by_role("button",name=negative,exact=True)).to_be_visible()
        if baseline:
            expect(action).to_have_count(0)
            assert "can_confirm_published" not in rows[0] and not writes
            print(f"{width}px {theme}: exact attempt offers negative only; baseline gap reproduced",flush=True)
            return

        assert rows[0]["can_confirm_published"] is True
        expect(action).to_be_visible()
        assert action.evaluate("""b=>{const brect=b.getBoundingClientRect(),r=b.closest('.item').getBoundingClientRect();
                                    return brect.left>=r.left&&brect.right<=r.right+1}""")
        action.click()
        expect(owner.locator("#ask-msg")).to_contain_text("attempt #"+str(fixtures["exact"]["held"]))
        dialog_accept(owner)
        owner.locator("#ask-cancel").click()
        expect(action).to_be_focused()
        assert not writes

        for key in ("legacy","changed","running","multiple"):
            _panel,bad_rows=read_attempt(owner,key)
            assert all(r.get("can_confirm_published") is False for r in bad_rows)
            expect(action).to_have_count(0)

        editor=open_for("editor")
        edit_panel, edit_rows=read_attempt(editor,"exact")
        expect(edit_panel.get_by_role("button",name=positive,exact=True)).to_have_count(0)
        assert edit_rows[0]["can_confirm_published"] is False

        panel, _=read_attempt(owner,"stale")
        action.click()
        edited=api.put(base+f"/api/posts/{fixtures['stale']['id']}",
            headers={"Authorization":"Bearer "+cfg["owner"]},data={"text":"Changed in a second authorized session"})
        assert edited.ok,edited.text()
        assert verify_write(owner,fixtures["stale"],409)["code"]=="DELIVERY_REVISION_CHANGED"
        expect(panel).to_contain_text("Changed in a second authorized session")
        expect(action).to_have_count(0)
        assert state(fixtures["stale"])["status"]=="ready"

        panel, _=read_attempt(owner,"exact")
        action.click()
        assert api.get(base+"/fixture/role/editor").ok
        verify_write(owner,fixtures["exact"],403)
        expect(action).to_have_count(0)
        assert state(fixtures["exact"])["status"]=="ready"
        assert api.get(base+"/fixture/role/owner").ok
        panel, _=read_attempt(owner,"exact")
        action.click()
        accepted=verify_write(owner,fixtures["exact"],200)
        assert accepted["post_status"]=="posted" and accepted["resolved_holds"]==1 and not accepted["can_retry"]
        expect(panel).to_contain_text("Publication recorded by an operator")
        expect(panel).to_contain_text("No provider verification")
        expect(panel.get_by_role("button",name="Retry publishing",exact=True)).to_have_count(0)
        expect(owner.locator("#posts .item").filter(has_text=fixtures["exact"]["caption"]).locator(".badge.posted")).to_be_visible()
        actual=state(fixtures["exact"])
        assert actual["status"]=="posted" and actual["state"]=="published"

        panel, _=read_attempt(owner,"lost")
        lost.add(f"/api/queue/{fixtures['lost']['id']}/resolve-hold")
        action.click()
        with owner.expect_response(lambda r:r.url==base+f"/api/queue?post_id={fixtures['lost']['id']}") as reread:
            dialog_accept(owner).click()
        assert reread.value.ok
        expect(panel).to_contain_text("Publication recorded by an operator")
        assert state(fixtures["lost"])["status"]=="posted"
        owner.reload(wait_until="domcontentloaded")
        current=owner.locator("#posts .item").filter(has_text=fixtures["lost"]["caption"])
        current.get_by_role("button",name="Check delivery record",exact=True).click()
        expect(panel).to_contain_text("Publication recorded by an operator")

        assert [path for role,path,_ in writes]==[f"/api/queue/{fixtures[k]['id']}/resolve-hold"
            for k in ("stale","exact","exact","lost")],writes
        assert not outside and not errors,(outside,errors)
        assert owner.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print(f"{width}px {theme} PASS exact operator record, cancel, legacy/running/ambiguous, stale edit/role, lost reply and reload; no provider calls",flush=True)
    finally:
        for c in contexts:
            c.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--expect-baseline",action="store_true")
    parser.add_argument("--width",type=int)
    args=parser.parse_args()
    env={"PATH":os.environ["PATH"],"OMNI_QUIET_LOG":"1","NODE_USE_ENV_PROXY":"0","NO_PROXY":"127.0.0.1,localhost"}
    with sync_playwright() as pw:
        api=pw.request.new_context()
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
            args=["--no-sandbox","--disable-dev-shm-usage","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"])
        widths=(args.width,) if args.width else (320,390,768,1440)
        for width in widths:
            for theme in ("light","dark"):
                fixture=subprocess.Popen(["node","-e",FIXTURE],cwd=ROOT,env=env,stdout=subprocess.PIPE,text=True)
                try:
                    cfg=json.loads(fixture.stdout.readline())
                    run(browser,cfg,api,width,theme,args.expect_baseline)
                finally:
                    fixture.terminate()
                    fixture.wait(timeout=8)
        browser.close()
