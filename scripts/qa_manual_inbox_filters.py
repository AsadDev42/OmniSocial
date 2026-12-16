"""Filter the real local Inbox by exact message kind and inclusive received dates."""
import json,os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect,sync_playwright
ROOT=Path(os.environ.get("OMNI_QA_ROOT",Path(__file__).resolve().parents[1]))
HOST="inbox-view-fixture.test"
BASE=f"http://{HOST}/"
def row(i,platform,kind,day,body,status="new"):
    return dict(id=i,platform=platform,account="@same_handle",sender=f"Fixture {i}",
                message_type=kind,received_at=day,message=body,status=status)
seed=[
    row(1,"Instagram","comment","2026-01-02","Collab needs an image"),
    row(2,"Instagram","dm","2026-01-02","Please comment before the review"),
    row(3,"TikTok","comment","2026-01-02","Collab on another platform"),
    row(4,"Instagram","comment","2026-01-04","Closed launch comment","closed"),
    row(5,"Instagram","comment","2026-01-01","Before selected dates","read"),
    row(6,"Instagram","comment","2026-01-05","After selected dates","read"),
    row(7,"Instagram","unknown","2026-01-03","Earlier import without type","read"),
    *[row(i,"YouTube","dm","2026-01-07",f"Later DM {i}","read") for i in range(8,207)]
]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
    for w in (320,390,1440):
        mobile=w<500
        c=browser.new_context(viewport={"width":w,"height":900},has_touch=mobile,is_mobile=mobile,
                              reduced_motion="reduce",service_workers="block")
        outside=[]
        def local(r):
            u=urlsplit(r.request.url);f=ROOT/(u.path.strip("/") or "index.html")
            if u.netloc!=HOST or r.request.method!="GET" or u.path.startswith("/api/"):
                outside.append(u.path);return r.abort()
            return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
        c.route("**/*",local)
        c.add_init_script("if(window===top&&!localStorage.getItem('sm-inbox')) "
                          "localStorage.setItem('sm-inbox',"+json.dumps(json.dumps(seed))+");")
        p=c.new_page();p.set_default_timeout(5500);p.goto(BASE+"#inbox")
        at=p.locator
        search=at("#in-search")
        results=at("#inbox-list [data-inbox-id]")
        inbox_kind=at("#in-kind")
        dates=at("#in-date-range")
        def ids(*values):
            expect(results).to_have_count(len(values))
            assert results.evaluate_all("(rows) => rows.map(row => Number(row.dataset.inboxId))")==list(values)
        if os.getenv("EXPECT_BASELINE_MISSING_INBOX_FILTERS"):
            expect(inbox_kind).to_have_count(0);expect(dates).to_have_count(0)
            search.fill("comment")
            expect(at('#inbox-list [data-inbox-id="2"]')).to_contain_text("DM")
            print(w,"BASELINE no comment-kind or received-date filter; a text search for comment includes a DM",flush=True)
            c.close()
            continue
        assert not outside
        before=p.evaluate("localStorage.getItem('sm-inbox')")
        expect(p.get_by_role("heading",name="Manual inbox")).to_be_visible()
        expect(at("#s-inbox .pagehead .sub")).to_contain_text("Nothing is fetched or sent")
        expect(results).to_have_count(200)
        at('#in-pages [data-page-step="1"]').click()
        expect(at("#in-count")).to_contain_text("201–206 of 206")
        inbox_kind.select_option("comment")
        ids(1,3,4,5,6);expect(at("#in-pages")).to_be_hidden()
        search.fill("comment")
        ids(1,3,4,5,6) # The DM body contains the word but never becomes a comment.
        search.fill("")
        at("#in-account-filter").select_option("Instagram|same_handle")
        ids(1,4,5,6)
        dates.locator("summary").click()
        expect(dates).to_have_attribute("open","")
        start=at("#in-from-date");end=at("#in-to-date")
        start.fill("2026-01-02");ids(1,4,6)
        end.fill("2026-01-04");ids(1,4)
        at("#in-filter").select_option("closed");ids(4)
        at("#in-filter").select_option("");ids(1,4)
        end.fill("2026-01-02");ids(1) # Same-day interval is inclusive.
        end.fill("2026-01-01")
        expect(at("#in-date-error")).to_contain_text("End date must be on or after the start date")
        expect(end).to_have_attribute("aria-invalid","true")
        ids(1) # Keep last valid range; don't silently show a wrong or empty list.
        end.fill("2026-01-04");ids(1,4);expect(at("#in-date-error")).to_be_hidden()
        at('#inbox-list [data-inbox-id="1"]').click()
        expect(at("#in-reader-title")).to_contain_text("Fixture 1")
        expect(at("#in-reader")).to_contain_text("Send replies in the original app")
        p.go_back();ids(1,4)
        clear=p.get_by_role("button",name="Clear filters",exact=True)
        expect(clear).to_have_count(1)
        clear.click();expect(search).to_be_focused()
        expect(results).to_have_count(200)
        expect(inbox_kind).to_have_value("");expect(start).to_have_value("");expect(end).to_have_value("")
        inbox_kind.select_option("unknown");ids(7)
        search.fill("not part of inbox")
        expect(at("#inbox-list")).to_contain_text("No results match these filters")
        expect(clear).to_have_count(1)
        clear.click();expect(results).to_have_count(200)
        assert p.evaluate("localStorage.getItem('sm-inbox')")==before
        assert p.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        visible=at("#s-inbox :is(input,select,button,summary):visible").evaluate_all(
             "(els,min)=>els.filter(e=>e.getBoundingClientRect().height<min).map(e=>e.id||e.textContent)",44 if mobile else 40)
        assert not visible,visible
        assert not outside,outside
        print(w,"PASS exact Comment/DM/Unspecified, two same-handle platforms, inclusive/open date boundaries, invalid interval safety, status/search/paging, Back, Clear filters, no writes/provider",flush=True)
        c.close()
    browser.close()
