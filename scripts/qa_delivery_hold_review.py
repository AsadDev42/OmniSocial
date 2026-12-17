"""Queue negative delivery verification in a disposable local server; no provider service."""
import argparse
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import tempfile
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = r"""
const {createApp}=require('./backend/src/app');
const {openDb}=require('./backend/src/db');
const {randomBytes}=require('node:crypto');
const db=openDb(process.argv[1]);
const app=createApp(db,{registrationOpen:true,jwtSecret:randomBytes(32).toString('hex'),
  env:{},fetchImpl(){throw Error('Provider access forbidden in this fixture');}});
const server=app.listen(0,'127.0.0.1',()=>console.log('PORT '+server.address().port));
process.on('SIGTERM',()=>{server.close(()=>{db.close();process.exit(0)});server.closeAllConnections()});
"""

def action_inside_card(locator):
    return locator.evaluate("""el => {
        const btn=el.getBoundingClientRect(),card=el.closest('.item').getBoundingClientRect();
        return btn.left>=card.left && btn.right<=card.right+1 && btn.bottom<=card.bottom+1;
    }""")

def run(browser, base, db_path, width, baseline=False):
    outside, writes, contexts = [], [], []
    setup = browser.new_context()
    post_ids, tokens = [], {}
    try:
        for role in ("owner", "editor"):
            email = f"delivery-{role}-{width}@example.invalid"
            response=setup.request.post(base+"/api/auth/register",
                data={"email":email,"name":"Synthetic "+role,"password":"synthetic-test-3920"})
            assert response.ok, response.status
            tokens[role] = (email,response.json()["token"],response.json()["user"]["id"])
        with sqlite3.connect(db_path) as db:
            owner=tokens["owner"][2]
            ws=db.execute("SELECT id FROM workspaces WHERE owner_id = ?",(owner,)).fetchone()[0]
            db.execute("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES (?,?,?,'editor','active')",
                       (ws,tokens["editor"][2],tokens["editor"][0]))
            db.execute("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES (?,'Instagram','@fixture','connected')",(ws,))
            for caption in ("Synthetic delivery test first","Synthetic delivery test second"):
                post=db.execute("""INSERT INTO posts(user_id,author_id,workspace_id,platform,account,text,date,time,timezone,status)
                    VALUES (?,?,?,'Instagram','@fixture',?,'2030-01-01','12:00','UTC','ready')""",(owner,owner,ws,caption)).lastrowid
                hold=db.execute("""INSERT INTO publish_queue(user_id,post_id,due_at,state,detail)
                    VALUES (?,?,'2030-01-01 12:00','failed','delivery-verification-required: response not confirmed')""",(owner,post)).lastrowid
                post_ids.append((caption,post,hold))

        def open_for(role):
            ctx=browser.new_context(viewport={"width":width,"height":930},is_mobile=width<500,
                                    has_touch=width<500,service_workers="block",reduced_motion="reduce")
            contexts.append(ctx)
            email,token,_=tokens[role]
            seed={"sm-backend":{"url":base,"token":token,"email":email},"sm-workspace-id":ws}
            ctx.add_init_script("if(window===top)for(const [k,v] of Object.entries("+json.dumps(seed)+"))"
                                "if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));")
            def route(r):
                u=urlsplit(r.request.url)
                if u.netloc!=urlsplit(base).netloc:
                    outside.append(u.path)
                    return r.abort()
                if u.path.startswith("/api/"):
                    if r.request.method not in ("GET","HEAD"):
                        writes.append((role,u.path,r.request.post_data_json))
                        if not u.path.endswith("/resolve-hold"):
                            return r.abort()
                    return r.continue_()
                f=ROOT/(u.path.lstrip("/") or "index.html")
                return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
            ctx.route("**/*",route)
            page=ctx.new_page();page.set_default_timeout(9000);page.goto(base+"/#queue")
            expect(page.locator("#s-queue")).to_be_visible()
            return page

        def view(page, row):
            page.locator("#posts .item").filter(has_text=row[0]).get_by_role("button",name="Review delivery",exact=True).click()
            panel=page.locator("#publish-queue")
            expect(panel).to_contain_text("Delivery unconfirmed")
            return panel

        wrong=open_for("editor"); first=post_ids[0]; other=post_ids[1]
        expect(view(wrong,first).get_by_role("button",name="Record as not published",exact=True)).to_have_count(0)
        page=open_for("owner"); panel=view(page,first)
        act=panel.get_by_role("button",name="Record as not published",exact=True)
        if baseline:
            expect(act).to_have_count(0)
            assert not writes
            print(f"{width}px: missing operator control reproduced; not an acceptance pass.")
            return
        assert action_inside_card(act)
        assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        act.click()
        expect(page.locator("#ask-msg")).to_contain_text("It will not send or retry")
        page.locator("#ask-cancel").click()
        assert not writes
        # Replace the active attempt after the dialog opens, not by faking a browser response.
        act.click()
        with sqlite3.connect(db_path) as db:
            db.execute("UPDATE publish_queue SET detail='Older resolved attempt' WHERE id=?",(first[2],))
            replacement=db.execute("""INSERT INTO publish_queue(user_id,post_id,due_at,state,detail)
                VALUES (?,?,'2030-01-01 12:00','failed','delivery-verification-required: newer check')""",(owner,first[1])).lastrowid
        with page.expect_response(lambda r:urlsplit(r.url).path.endswith("/resolve-hold")) as conflict:
            page.get_by_role("button",name="Record not published",exact=True).click()
        assert conflict.value.status==409 and conflict.value.json()["code"]=="DELIVERY_HOLD_CHANGED"
        expect(act).to_be_visible()
        act.click()
        expect(page.locator("#ask-msg")).to_contain_text("#"+str(replacement))
        with page.expect_response(lambda r:urlsplit(r.url).path.endswith("/resolve-hold")) as recorded:
            page.get_by_role("button",name="Record not published",exact=True).click()
        assert recorded.value.status==200, recorded.value.status
        expect(panel).to_contain_text("Retry required")
        expect(panel.get_by_role("button",name="Retry publishing",exact=True)).to_be_visible()
        assert outside==[] and writes==[
            ("owner",f"/api/queue/{first[1]}/resolve-hold",{"resolution":"confirmed_not_published","expected_hold_id":first[2]}),
            ("owner",f"/api/queue/{first[1]}/resolve-hold",{"resolution":"confirmed_not_published","expected_hold_id":replacement}),
        ], (outside,writes)
        with sqlite3.connect(db_path) as db:
            assert db.execute("SELECT status FROM posts WHERE id=?",(first[1],)).fetchone()==("ready",)
            state,detail=db.execute("SELECT state,detail FROM publish_queue WHERE id=?",(other[2],)).fetchone()
            assert state=="failed" and detail.startswith("delivery-verification-required:")
        print(f"{width}px: editor denied; cancel has no write; stale attempt refused; exact record remains separate from Retry.")
    finally:
        setup.close()
        for ctx in contexts:
            ctx.close()

if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--expect-baseline",action="store_true",help="Reproduce the missing control without claiming a pass")
    args=parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="omni-delivery-qa-") as tmp:
        db_path=str(Path(tmp)/"scheduled.sqlite")
        app=subprocess.Popen(["node","-e",SERVER,db_path],cwd=ROOT,stdout=subprocess.PIPE,text=True,
                             env={**os.environ,"OMNI_QUIET_LOG":"1","NODE_USE_ENV_PROXY":"0"})
        try:
            port=next(int(line[5:]) for line in app.stdout if line.startswith("PORT "))
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,
                                           args=["--no-sandbox","--disable-dev-shm-usage"])
                for width in (320,390,1440):
                    run(browser,"http://127.0.0.1:"+str(port),db_path,width,args.expect_baseline)
                browser.close()
        finally:
            app.terminate();app.wait(timeout=8)
