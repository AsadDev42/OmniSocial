"""Import preview and line diagnostics; run against static checkout or deployed Pages."""
import os, json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
LIVE=os.getenv("OMNI_CSV_LIVE")
URL=LIVE or "http://localhost:8981/"
with sync_playwright() as pw:
    opts={"executable_path":os.getenv("CHROMIUM_PATH"),"args":["--no-sandbox"]}
    if LIVE:
        opts["proxy"]={"server":os.environ["HTTPS_PROXY"]}
        opts["args"].append("--ignore-certificate-errors")
    browser=pw.chromium.launch(**opts)
    for w in (390,1440):
        c=browser.new_context(viewport={"width":w,"height":900},service_workers="block")
        outside=[]
        def route(r):
            u=urlsplit(r.request.url)
            if u.netloc!=urlsplit(URL).netloc:
                outside.append(u.netloc)
                return r.abort()
            if LIVE:return r.continue_()
            f=ROOT/(u.path.strip("/") or "index.html")
            return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)
        c.route("**/*",route)
        p=c.new_page()
        p.set_default_timeout(8500)
        p.goto(URL+"#library")
        if p.locator("#entry-manual").is_visible():p.locator("#entry-manual").click()
        expect(p.locator("#s-library")).to_be_visible()
        field=p.locator('input[data-act="importCSV"][data-args*="posts"]')
        sheet=('platform,text,date,time,account,timezone,status,workspace_id\r\n'
          '\r\n'
          'Instagram,"Line one\r\nLine two",2027-01-18,09:30,@fixture,UTC,ready,\r\n'
          'Instagram,bad date,2027-02-30,08:00,@fixture,UTC,draft,\r\n'
          'Instagram,"Line one\nLine two",2027-01-18,09:30,@fixture,UTC,draft,\r\n'
          'Instagram,team row,2027-01-18,10:00,@fixture,UTC,draft,4\r\n'
          'Instagram,offset,2027-01-18T09:30:00+05:00,,@fixture,,draft,\r\n'
          'Instagram,dst row,2027-03-14,02:30,@fixture,America/New_York,draft,\r\n'
          'LinkedIn,not assigned,2027-01-18,15:00,,Europe/London,draft,\r\n'
          'Instagram,one more,2027-01-18,12:00,@fixture,UTC,draft,\r\n'
          'Instagram,ninth result,2027-01-19,13:00,@fixture,UTC,draft,\r\n')
        def put(text):field.set_input_files({"name":"fixtures.csv","mimeType":"text/csv","buffer":text.encode()})
        def stored():return p.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]')")
        put(sheet)
        dialog=p.locator("#ask-dialog")
        expect(dialog).to_be_visible()
        expect(p.locator("#ask-cancel")).to_be_focused()
        rows=dialog.locator(".csv-review-rows li")
        expect(rows.first).to_contain_text("Line 3 · Draft")
        expect(rows.first).to_contain_text("2027-01-18 09:30 · UTC")
        expect(rows.first).to_contain_text("Line one Line two")
        expect(rows.nth(1)).to_contain_text("Line 5 · Not imported")
        expect(rows.nth(1)).to_contain_text("Use a valid date")
        expect(rows.nth(2)).to_contain_text("Line 6 · Duplicate")
        expect(rows.nth(3)).to_contain_text("Team rows cannot be imported")
        expect(rows.nth(4)).to_contain_text("specify the time zone")
        expect(rows.nth(5)).to_contain_text("Time needs review")
        expect(rows.nth(6)).to_contain_text("No account")
        dialog.get_by_role("button",name="Next rows").click()
        expect(rows).to_have_count(1)
        expect(rows.first).to_contain_text("Line 13 · Draft")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not stored()
        p.locator("#ask-cancel").click()
        assert not stored()
        put("platform,text,date\nInstagram,rejected,2027-99-99\n")
        expect(p.locator("#post-csv-review")).to_contain_text("Line 2 · Not imported")
        expect(dialog).not_to_be_visible()
        put(sheet)
        expect(dialog).to_be_visible()
        # Another open tab wins the storage write while this preview is pending.
        other=c.new_page()
        other.goto(URL+"#library")
        newer={"id":903,"platform":"Instagram","text":"Other tab change","status":"draft"}
        other.evaluate("(v)=>localStorage.setItem('sm-posts',JSON.stringify([v]))",newer)
        dialog.get_by_role("button",name="Import drafts").click()
        expect(p.locator("#toast")).to_contain_text("The queue changed")
        assert stored()==[newer]
        other.close()
        p.reload()
        put(sheet)
        dialog.get_by_role("button",name="Import drafts").click()
        expect(p.locator("#toast")).to_contain_text("5 added as personal drafts")
        saved={r["text"]:r for r in stored()}
        assert saved["Line one\nLine two"]["time"]=="09:30"
        assert saved["Line one\nLine two"]["status"]=="draft"
        assert len(saved)==6 and "ninth result" in saved and "team row" not in saved and "offset" not in saved
        p.reload()
        assert len(stored())==6
        put('platform,text,date,time,account,timezone\n'
            'Instagram,"Line one\nLine two",2027-01-18,14:30,@fixture,Asia/Karachi\n'
            'Instagram,"Line one\nLine two",2027-01-18,14:31,@fixture,Asia/Karachi\n'
            'Instagram,"Line one\nLine two",2027-01-18,14:30,@different,Asia/Karachi\n')
        expect(dialog.locator(".csv-review-rows li").first).to_contain_text("Line 2 · Duplicate")
        dialog.get_by_role("button",name="Import drafts").click()
        expect(p.locator("#toast")).to_contain_text("2 added as personal drafts")
        same=[row for row in stored() if row["text"]=="Line one\nLine two"]
        assert {(row["account"],row["time"]) for row in same}=={
          ("@fixture","09:30"),("@fixture","14:31"),("@different","14:30")}
        assert not outside,outside
        print(w,"physical line diagnostics, mixed batch, paging, no writes before acceptance, stale tab protection, drafts survive reload",flush=True)
        c.close()
    browser.close()
