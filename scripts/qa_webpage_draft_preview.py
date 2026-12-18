"""Public webpage handoff: no source traffic, no implicit drafts, no replacing current work."""
import json, os
from pathlib import Path
from urllib.parse import urlencode, urlsplit
from playwright.sync_api import expect, sync_playwright
ROOT=Path(os.environ.get("OMNI_QA_ROOT",Path(__file__).resolve().parents[1]))
BASE="http://localhost:8998/"
SOURCE="https://studio.example/articles/reel-edit?utm_source=guide#chapter-2"
TITLE="The editor’s workflow"
CAP=TITLE+"\n"+SOURCE
DRAFT="sm-composer-draft-v2"
def preview(url=SOURCE,title=TITLE,extra=None):
    query={"web_link":url,"web_title":title,**(extra or {})}
    return BASE+"#composer?"+urlencode(query)
def disk(page,key=DRAFT):
    return page.evaluate("(key)=>localStorage.getItem(key)",key)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (320,390,1440):
        mobile=width<500
        attempted=[];error=[]
        def context():
            c=b.new_context(viewport={"width":width,"height":950},has_touch=mobile,is_mobile=mobile,
                            service_workers="block",reduced_motion="reduce")
            c.grant_permissions(["clipboard-read","clipboard-write"],origin=BASE)
            def route(r):
                u=urlsplit(r.request.url);f=ROOT/(u.path.strip("/") or "index.html")
                if u.netloc!="localhost:8998" or u.path.startswith("/api/") or r.request.method!="GET":
                    attempted.append((r.request.method,u.netloc,u.path));return r.abort()
                assert not u.query and not u.fragment
                if f.is_file():return r.fulfill(path=f)
                if u.path=="/favicon.ico":return r.fulfill(status=404)
                return r.abort()
            c.route("**/*",route)
            return c
        def new(c):
            p=c.new_page();p.set_default_timeout(5500);p.on("pageerror",lambda e:error.append(str(e)));return p

        c=context();p=new(c)
        if os.getenv("EXPECT_BASELINE_NO_WEBPAGE_LINK"):
            p.goto(preview())
            expect(p.locator("#ask-dialog")).to_be_hidden()
            expect(p.locator("#webpage-draft-tool")).to_have_count(0)
            assert not disk(p)
            print(width,"BASELINE no Library web intake; a webpage fragment does not preview or form a draft",flush=True)
            c.close()
            continue
        p.goto(BASE+"#library")
        expect(p.get_by_role("button",name="Plan on this device",exact=True)).to_be_visible()
        p.get_by_role("button",name="Plan on this device",exact=True).click()
        tool=p.locator("#webpage-draft-tool")
        tool.locator("summary").click()
        expect(p.locator("#webpage-copy-value")).to_be_hidden()
        p.get_by_label("Public HTTPS webpage").fill(SOURCE)
        p.get_by_label("Page title (optional)",exact=True).fill(TITLE)
        p.get_by_role("button",name="Create and copy preview link").click()
        expect(p.locator("#toast")).to_contain_text("Preview link copied")
        outgoing=p.locator("#webpage-copy-value").input_value()
        assert p.evaluate("navigator.clipboard.readText()")==outgoing
        assert urlsplit(outgoing).query=="" and urlsplit(outgoing).fragment.startswith("composer?web_link=")
        assert not disk(p)
        p.get_by_label("Page title (optional)",exact=True).fill("Uncopied new title")
        expect(p.locator("#webpage-copy-value")).to_be_hidden()
        p.goto(outgoing)
        ask=p.locator("#ask-dialog")
        expect(ask).to_contain_text("Review this webpage for Compose")
        expect(ask.get_by_label("Webpage title and source")).to_have_value(CAP)
        expect(p.locator("#ask-cancel")).to_be_focused()
        expect(p).to_have_url(BASE+"#composer")
        assert not disk(p) and not disk(p,"sm-posts")
        expect(p.locator("#p-text")).not_to_have_value(CAP)
        p.locator("#ask-cancel").click();expect(ask).to_be_hidden()
        assert not disk(p)
        p.go_back();p.go_forward()
        expect(ask).to_be_hidden()
        p.goto(outgoing)
        expect(ask).to_be_visible()
        p.get_by_role("button",name="Start Personal draft",exact=True).click()
        expect(ask).to_be_hidden()
        expect(p.locator("#p-text")).to_have_value(CAP)
        expect(p.locator("#p-status")).to_have_value("draft")
        expect(p.locator("#p-account")).to_have_value("")
        assert not disk(p,"sm-posts")
        record=json.loads(disk(p))
        assert (record["text"],record["status"],record["workspace"],record["account"],record["date"],record["time"],record["cross"])==(CAP,"draft","","","","",[])
        p.reload()
        expect(ask).to_be_hidden()
        expect(p.locator("#p-text")).to_have_value(CAP)
        p.locator("#add-post-btn").click()
        expect(p.locator("#toast")).to_contain_text("Added to queue")
        p.goto(BASE+"#queue")
        row=p.locator("#posts .item").filter(has_text=TITLE)
        expect(row).to_contain_text("Draft")
        assert json.loads(disk(p,"sm-posts"))[0]["text"]==CAP
        row.get_by_role("button",name="Edit",exact=True).click()
        p.locator("#p-text").fill("Keep this open Queue edit")
        p.goto(preview(title="Another webpage while editing"))
        expect(p.locator("#ask-dialog")).to_contain_text("current draft or edit is still open")
        expect(p.get_by_role("button",name="Start Personal draft",exact=True)).to_have_count(0)
        p.locator("#ask-ok").click()
        expect(p.locator("#p-text")).to_have_value("Keep this open Queue edit")
        assert json.loads(disk(p,"sm-posts"))[0]["text"]==CAP
        print(width,"PASS Library link created/copied (fragment only); explicit review/cancel; exact source and title in local draft, reload and manual Draft Queue save",flush=True)
        p.close();c.close()

        c=context();p=new(c)
        p.goto(preview())
        expect(ask:=p.locator("#ask-dialog")).to_be_visible()
        expect(p.get_by_role("button",name="Plan on this device",exact=True)).to_be_visible()
        assert not disk(p,DRAFT) and not disk(p,"sm-onboard-manual")
        p.get_by_role("button",name="Start Personal draft",exact=True).click()
        expect(ask).to_be_hidden()
        expect(p.locator("#p-text")).to_have_value(CAP)
        assert disk(p,"sm-onboard-manual")=="1"
        p.goto(preview(title="Later webpage"))
        expect(ask).to_contain_text("current draft or edit is still open")
        expect(p.get_by_role("button",name="Start Personal draft",exact=True)).to_have_count(0)
        expect(ask.get_by_label("Webpage title and source")).to_have_value("Later webpage\n"+SOURCE)
        p.get_by_role("button",name="Copy text and link",exact=True).click()
        assert p.evaluate("navigator.clipboard.readText()")=="Later webpage\n"+SOURCE
        p.locator("#ask-ok").click()
        expect(p.locator("#p-text")).to_have_value(CAP)
        c.close()
        print(width,"PASS first-run consent and occupied draft copy fallback; no replacement",flush=True)

        c=context();p=new(c)
        p.goto(preview())
        ask=p.locator("#ask-dialog");expect(ask).to_be_visible()
        other=new(c);other.goto(BASE+"#composer")
        other.get_by_role("button",name="Plan on this device",exact=True).click()
        other.locator("#p-text").fill("Keep another tab's update")
        other.locator("#p-text").press("Tab")
        expect(other.locator("#draft-state")).not_to_be_empty()
        before=disk(other);assert before and "Keep another tab" in before
        p.get_by_role("button",name="Start Personal draft",exact=True).click()
        expect(ask).to_be_visible()
        expect(ask).to_contain_text("browser draft changed")
        assert disk(p)==before
        p.locator("#ask-cancel").click()
        c.close()
        print(width,"PASS new draft in a second real tab prevents stale intake; content still available in review",flush=True)

        c=context();p=new(c)
        for invalid in ("http://studio.example/article","https://user@studio.example/a",
                        "https://127.0.0.1/example","https://private.internal/example",
                        "https://studio.example/example?token=placeholder"):
            p.goto(preview(invalid));expect(p.locator("#toast")).to_contain_text("public HTTPS webpage link")
            assert not disk(p)
            expect(p.locator("#ask-dialog")).to_be_hidden()
        p.goto(preview(extra={"status":"ready"}))
        expect(p.locator("#toast")).to_contain_text("public HTTPS webpage link")
        assert not disk(p) and not disk(p,"sm-posts")
        p.goto(preview())
        expect(p.locator("#ask-dialog")).to_be_visible()
        p.evaluate("""() => {
          const write=Storage.prototype.setItem;
          Storage.prototype.setItem=function(key,value){
            if(key==='sm-composer-draft-v2')throw new DOMException('full','QuotaExceededError');
            return write.call(this,key,value);
          };
        }""")
        p.get_by_role("button",name="Start Personal draft",exact=True).click()
        expect(p.locator("#ask-dialog")).to_contain_text("Could not save the draft")
        assert not disk(p) and not disk(p,"sm-posts")
        expect(p.locator("#ask-dialog").get_by_label("Webpage title and source")).to_have_value(CAP)
        assert p.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth")
        c.close()
        unrelated=[e for e in error if not ("serviceWorker" in e and "sandboxed" in e)]
        assert not attempted and not unrelated,(attempted,unrelated)
        print(width,"PASS malformed/private/access URLs and unexpected Ready rejected; storage failure preserves source and no record; zero external request or API",flush=True)
    b.close()
