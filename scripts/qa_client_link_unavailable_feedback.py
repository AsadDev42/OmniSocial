"""Real local client links. No delivery, mocks, credentials, or third-party network."""
from datetime import date, timedelta
import json
import os
from pathlib import Path
from secrets import token_urlsafe
import sqlite3
import subprocess
from tempfile import TemporaryDirectory
from urllib.parse import parse_qs, urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SERVER = """
const {createApp}=require('./backend/src/app'),{openDb}=require('./backend/src/db');
const app=createApp(openDb(process.argv[1]),{registrationOpen:true,
  jwtSecret:require('node:crypto').randomBytes(32).toString('hex')});
const server=app.listen(0,'127.0.0.1',()=>console.log(server.address().port));
"""
CAPTION = "Fictional team campaign, the approved opening"
OTHER = "Separate workspace private caption"
BODY = "Could we show the product sooner, before the second sentence?"
UNSENT = "  Keep the exact opening.\nPut the reveal at the end.  "
DAY = (date.today() + timedelta(days=20)).isoformat()

def api(base, path, body=None, token=None):
    headers = {"Content-Type":"application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    return json.load(urlopen(Request(base + path, data=json.dumps(body).encode() if body is not None else None,
                                    headers=headers), timeout=8))


def run(browser, base, db, width):
    touch = width < 761
    emails = {r:f"stage10-{r}-{width}@example.invalid" for r in ("owner", "editor", "other")}
    tokens = {r:api(base,"/api/auth/register",{"email":email,"password":token_urlsafe(18)})["token"]
              for r,email in emails.items()}
    with sqlite3.connect(db) as sql:
        u = {role:sql.execute("select id from users where email=?",(email,)).fetchone()[0] for role,email in emails.items()}
        team, outsider = [sql.execute("select id from workspaces where owner_id=?",(u[r],)).fetchone()[0]
                          for r in ("owner","other")]
        sql.execute("update workspaces set name=? where id=?",("Fictional team",team))
        sql.execute("insert into workspace_members (workspace_id,user_id,email,role,status) values (?,?,?,'editor','active')",
                    (team,u["editor"],emails["editor"]))
        sql.executemany("insert into social_connections (workspace_id,platform,handle,status) values (?,'Instagram','@fictional_studio','connected')",
                        [(team,),(outsider,)])
    post_params = {"platform":"Instagram","account":"@fictional_studio","date":DAY,"time":"11:45","timezone":"UTC",
                   "status":"review","comment":"First comment for this exact fictional version"}
    post = api(base,"/api/posts",dict(post_params,workspace_id=team,text=CAPTION),tokens["editor"])
    api(base,"/api/posts",dict(post_params,workspace_id=outsider,text=OTHER),tokens["other"])
    contexts = []
    external, errors = [], []
    def new(role=None):
        c = browser.new_context(viewport={"width":width,"height":900},has_touch=touch,is_mobile=touch,reduced_motion="reduce")
        contexts.append(c)
        if role:
            seed = {"sm-backend":{"url":base,"token":tokens[role],"email":emails[role]},
                    "sm-accounts-list":[{"name":"Instagram","user":"@fictional_studio"}]}
            c.add_init_script("if (window===top) for (const [k,v] of Object.entries("+json.dumps(seed)+
                              ")) if (localStorage.getItem(k)===null) localStorage.setItem(k,JSON.stringify(v));")
        def serve(route):
            req = route.request
            parsed = urlsplit(req.url)
            if parsed.netloc != urlsplit(base).netloc:
                external.append(req.url)
                return route.abort()
            if parsed.path == "/sw.js":
                return route.fulfill(status=404)
            if parsed.path.startswith("/api/"):
                return route.continue_()
            f = ROOT/(parsed.path.strip("/") or "index.html")
            return route.fulfill(path=f) if f.is_file() else route.fulfill(status=404)
        c.route("**/*",serve)
        p = c.new_page()
        p.set_default_timeout(6500)
        p.on("pageerror",lambda error: errors.append((str(error), error.stack)))
        return p
    def act(c):
        if touch:
            c.tap()
        else:
            c.press("Enter")
    def queue(role):
        p = new(role)
        p.goto(base+"/#queue",wait_until="load")
        if p.locator("#entry-continue").is_visible():
            act(p.locator("#entry-continue"))
        expect(p.locator("#s-queue")).to_be_visible()
        return p
    def share(p, text):
        item = p.locator("#posts .item").filter(has_text=text)
        expect(item).to_have_count(1)
        act(item.get_by_role("button",name="More",exact=True))
        act(item.get_by_role("menuitem",name="Share with client",exact=True))
        expect(p.locator("#ask-msg")).to_contain_text("will not schedule or publish")
        act(p.locator("#ask-ok"))
        dialog = p.locator("#share-created")
        expect(dialog).to_be_visible()
        url = dialog.locator("input").input_value()
        assert parse_qs(urlsplit(url).query)["share"]
        act(dialog.get_by_role("button",name="Done"))
        expect(dialog.locator("input")).to_have_value("")
        with sqlite3.connect(db) as sql:
            return url, sql.execute("select max(id) from share_links").fetchone()[0]
    def feedback_count(id):
        with sqlite3.connect(db) as sql:
            return sql.execute("select count(*) from share_comments where share_id=?",(id,)).fetchone()[0]
    try:
        owner = queue("owner")
        editor = queue("editor")
        owner_link, owner_id = share(owner,CAPTION)
        editor_link, editor_id = share(editor,CAPTION)
        assert owner_link != editor_link and owner_id != editor_id
        outsider = queue("other")
        _, other_id = share(outsider,OTHER)
        act(outsider.locator("#share-refresh-row button"))
        expect(outsider.locator(f'#share-links-list [data-review-link="{other_id}"]')).to_contain_text(OTHER)
        for id in (owner_id,editor_id):
            expect(outsider.locator(f'#share-links-list [data-review-link="{id}"]')).to_have_count(0)
        expect(outsider.locator("#posts")).not_to_contain_text(CAPTION)
        client = new()
        client.goto(owner_link)
        dialog = client.locator("#share-dialog")
        expect(dialog).to_contain_text(CAPTION)
        expect(dialog).to_contain_text("First comment for this exact fictional version")
        expect(dialog).not_to_contain_text(OTHER)
        assert client.evaluate("localStorage.getItem('sm-backend')") is None
        dialog.get_by_role("textbox",name="Comment",exact=True).fill(BODY)
        act(dialog.get_by_role("button",name="Approve"))
        expect(dialog.locator("#share-comments")).to_contain_text(BODY)
        assert feedback_count(owner_id)==1 and feedback_count(editor_id)==0
        with sqlite3.connect(db) as sql:
            assert sql.execute("select status,approved_by from posts where id=?",(post["id"],)).fetchone()==("review",None)
        print(width,"PASS owner and editor links, exact anonymous review, feedback-only and separate workspace/history",flush=True)
        cases = [("revoked",owner_link,owner_id,1),("expired",editor_link,editor_id,0)]
        for kind, url, id, prior in cases:
            client.goto(url)
            expect(dialog).to_contain_text(CAPTION)
            comment = dialog.get_by_role("textbox",name="Comment",exact=True)
            comment.fill(UNSENT)
            if kind == "revoked":
                act(owner.locator("#share-refresh-row button"))
                card = owner.locator(f'#share-links-list [data-review-link="{id}"]')
                act(card.get_by_role("button",name="Revoke"))
                act(owner.locator("#ask-ok"))
                expect(card).to_contain_text("Revoked")
            else:
                with sqlite3.connect(db) as sql:
                    sql.execute("update share_links set expires_at='2000-01-01T00:00:00Z' where id=?",(id,))
            with client.expect_response(lambda response: response.url.endswith("/comment") and response.request.method=="POST") as sent:
                act(dialog.get_by_role("button",name="Request changes"))
            assert sent.value.status==404
            expect(dialog).to_contain_text("This link is no longer available")
            expect(dialog).not_to_contain_text(CAPTION)
            expect(dialog).not_to_contain_text(BODY)
            expect(dialog.get_by_role("button",name="Approve")).to_have_count(0)
            assert feedback_count(id)==prior
            expect(comment).to_be_visible()
            assert comment.input_value() == UNSENT
            expect(comment).to_have_attribute("readonly","")
            expect(dialog).to_contain_text("Your feedback was not sent. Copy it before closing.")
            expect(dialog.get_by_role("button",name="Send comment")).to_have_count(0)
            assert not client.evaluate("(value) => Object.values(localStorage).some(entry=>entry.includes(value))",UNSENT.strip().splitlines()[0])
            print(width,kind,"PASS no write/no retained post; exact pending feedback retained read-only without persistence",flush=True)
            act(dialog.get_by_role("button",name="Close"))
            expect(dialog).to_be_hidden()
            expect(client.locator("#share-comment")).to_have_value("")
            client.reload()
            expect(dialog).to_contain_text("This link is no longer available")
            expect(dialog.get_by_role("textbox",name="Comment",exact=True)).to_have_count(0)
            assert client.locator("#share-comment").input_value()==""
        assert not external and not errors,(external,errors)
    finally:
        for context in contexts:
            context.close()

with TemporaryDirectory(prefix="omni-stage10-client-") as tmp, sync_playwright() as pw:
    db = Path(tmp)/"stage10.sqlite3"
    with subprocess.Popen(["node","-e",SERVER,str(db)],cwd=ROOT,stdout=subprocess.PIPE,text=True,
                          env={**os.environ,"OMNI_QUIET_LOG":"1"}) as server:
        try:
            base = "http://127.0.0.1:" + str(int(server.stdout.readline().strip()))
            browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
            for width in (390,1440):
                run(browser,base,db,width)
            browser.close()
        finally:
            server.terminate()
