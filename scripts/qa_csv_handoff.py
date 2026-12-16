"""Exercise Library CSV preview → exact saved draft with real browser actions."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8981/"
CSV = "platform,text,date,time,account,timezone,status\n" + "\n".join(
    f"Instagram,caption {i},2027-01-{'99' if i == 2 else '18'},09:30,@fixture,UTC,ready"
    for i in range(9)
) + "\nInstagram,caption 0,2027-01-18,14:30,@fixture,Asia/Karachi,posted"
EXTRA = "platform,text\nInstagram,A different tab draft"
FRESH = "platform,text\nInstagram,An unpersisted row"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                  args=["--no-sandbox", "--disable-dev-shm-usage"])
    for w in map(int, os.getenv("CSV_WIDTHS","320,390,1440").split(",")):
        touch = w <= 760
        context = browser.new_context(viewport={"width":w,"height":900},
                                        is_mobile=touch,has_touch=touch,service_workers="block")
        traffic = []
        def route(req):
            url = urlsplit(req.request.url)
            if url.netloc != "localhost:8981" or url.path.startswith("/api/"):
                traffic.append(req.request.url)
                return req.abort()
            path = ROOT/(url.path.strip("/") or "index.html")
            return req.fulfill(path=path) if path.is_file() else req.fulfill(status=404)
        context.route("**/*",route)
        p = context.new_page()
        p.set_default_timeout(12000)
        p.goto(BASE+"#library")
        L = p.locator
        def use(el):
            el.page.bring_to_front()
            return el.tap() if touch else el.click()
        if L("#entry-manual").is_visible():
            use(L("#entry-manual"))
        p.goto(BASE+"#composer")
        L("#p-text").fill("Separate Personal composer draft")
        p.goto(BASE+"#library")
        review = L("#post-csv-review")
        confirm = L("#ask-dialog")
        open_rows = review.get_by_role("button",name="Open post from line",exact=False)
        def put(page,text):
            page.locator('input[data-act="importCSV"][data-args*="posts"]').set_input_files(
                {"name":"fixture.csv","mimeType":"text/csv","buffer":text.encode()})
        def stored(page=p):
            return page.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]')")
        def import_ok(page=p):
            use(page.locator("#ask-dialog").get_by_role("button",name="Import drafts",exact=True))
        def open_line(line):
            use(review.get_by_role("button",name=f"Open post from line {line}",exact=True))
        def remove(page,caption):
            page.goto(BASE+"#queue")
            card = page.locator("#posts .item").filter(has_text=caption)
            card.get_by_role("button",name="More",exact=True).press("Enter")
            card.get_by_role("menuitem",name="Delete",exact=True).press("Enter")
            expect(card).to_have_count(0)

        put(p,CSV)
        expect(confirm).to_be_visible()
        expect(confirm.get_by_role("button",name="Open post from line",exact=False)).to_have_count(0)
        use(L("#ask-cancel"))
        expect(open_rows).to_have_count(0)
        assert stored() == []
        put(p,CSV); import_ok()
        expect(open_rows).to_have_count(7)
        use(review.get_by_role("button",name="Next rows",exact=True))
        expect(open_rows).to_have_count(1)
        expect(review).to_contain_text("Line 11 · Duplicate")
        open_line(10)
        expect(L("#p-text")).to_have_value("caption 8")
        expect(L("#p-account")).to_have_value("@fixture")
        expect(L("#p-date")).to_have_value("2027-01-18")
        expect(L("#p-time")).to_have_value("09:30")
        expect(L("#p-tz")).to_have_value("UTC")
        expect(L("#p-status")).to_have_value("draft")
        expect(L("#p-workspace")).to_have_value("")
        p.go_back(); expect(p).to_have_url(BASE+"#library")
        expect(open_rows).to_have_count(1)
        p.go_forward(); expect(p).to_have_url(BASE+"#composer")
        expect(L("#p-text")).to_have_value("caption 8")
        p.go_back()
        use(review.get_by_role("button",name="Previous rows",exact=True))
        p.go_forward()
        L("#p-text").fill("unsaved caption change")
        p.go_back()
        open_line(2)
        expect(L("#ask-msg")).to_contain_text("Unsaved changes")
        use(L("#ask-cancel"))
        expect(p).to_have_url(BASE+"#library")
        assert len(stored())==8 and all(x["status"]=="draft" for x in stored())
        p.goto(BASE+"#composer")
        expect(L("#p-text")).to_have_value("unsaved caption change")
        p.go_back()
        open_line(2)
        use(L("#ask-ok"))
        expect(L("#p-text")).to_have_value("caption 0")
        L("#p-text").fill("Edited original caption")
        use(L("#add-post-btn"))
        expect(L("#toast")).to_contain_text("Post updated")
        expect(L("#p-text")).to_have_value("Separate Personal composer draft")
        assert len(stored())==8 and sum(x["text"]=="Edited original caption" for x in stored())==1
        p.go_back()
        # Removing the record in the current tab must not route to an unrelated post.
        p.goto(BASE+"#queue")
        remove(p,"Edited original caption")
        p.goto(BASE+"#library")
        open_line(2)
        expect(p).to_have_url(BASE+"#library")
        expect(L("#toast")).to_contain_text("no longer")
        use(review.get_by_role("button",name="Next rows",exact=True))

        # Open a saved row, then change the queue in a second tab before Save.
        open_line(10)
        other=context.new_page()
        # Inputs and status are altered only in this isolated synthetic browser.
        remove(other,"caption 8")
        expect(L("#p-text")).to_have_value("caption 8")
        L("#p-text").fill("Must not resurrect deleted draft")
        use(L("#add-post-btn"))
        expect(L("#p-error")).to_contain_text("The queue changed")
        assert all(x["text"] not in {"caption 8","Must not resurrect deleted draft"} for x in stored())
        p.go_back()
        open_line(10)
        expect(p).to_have_url(BASE+"#library")
        expect(L("#toast")).to_contain_text("The queue changed")
        p.reload()
        expect(review).to_be_hidden()
        assert len(stored())==6
        # Fresh import preview must not overwrite an already-stale queue.
        other.goto(BASE+"#library")
        put(other,EXTRA); import_ok(other)
        put(p,FRESH)
        expect(L("#toast")).to_contain_text("The queue changed")
        expect(confirm).to_be_hidden()
        assert len(stored())==7
        p.reload()
        put(p,FRESH)
        # Cancelled write after the preview opens, in addition to prior-stale.
        expect(confirm).to_be_visible()
        remove(other,"A different tab draft")
        import_ok()
        expect(L("#toast")).to_contain_text("The queue changed")
        expect(open_rows).to_have_count(0)
        assert len(stored())==6
        assert p.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        assert not traffic,traffic
        print(w,"PASS exact post on page two, cancel, Back/reload, same- and other-tab deletion, no stale import or save, no external traffic",flush=True)
        context.close()
    browser.close()
