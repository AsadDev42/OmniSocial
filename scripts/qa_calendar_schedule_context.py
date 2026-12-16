"""Exercise Calendar mode navigation and pending date decisions in Chromium."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://127.0.0.1:8975/"
CLOCK = datetime(2027, 3, 12, 20, tzinfo=timezone.utc)
DATE, PAST, GAP = "2027-03-13", "2027-03-12", "2027-03-14"
ROW = {"id": 341, "platform": "Threads", "account": "@fixture_studio", "status": "ready",
       "date": DATE, "time": "02:30", "timezone": "America/New_York", "text": "Fictional studio coffee"}

def check(browser,width,case):
    mobile=width<760
    ctx=browser.new_context(viewport={"width":width,"height":870}, has_touch=mobile, is_mobile=mobile,
                            timezone_id="America/Los_Angeles", reduced_motion="reduce",service_workers="block")
    outside=[]
    def serve(route):
        u=urlsplit(route.request.url)
        if u.netloc!=urlsplit(BASE).netloc or u.path.startswith("/api/"):
            outside.append(route.request.url)
            return route.abort()
        p=ROOT/(u.path.strip("/") or "index.html")
        return route.fulfill(path=p) if p.is_file() else route.abort()
    ctx.route("**/*",serve)
    seed={"sm-posts":[ROW],"sm-accounts-list":[{"name":"Threads","user":"@fixture_studio"}]}
    ctx.add_init_script("if(top===window)for(const [k,v] of Object.entries("+json.dumps(seed)+"))"
                        "if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(v));")
    p=ctx.new_page()
    p.set_default_timeout(5000)
    p.clock.set_fixed_time(CLOCK)
    p.on("dialog",lambda d:d.accept() if d.type=="beforeunload" else d.dismiss())
    l=p.locator
    def activate(el):
        el.tap() if mobile else el.press("Enter")
    def go(s):
        activate(l(("#bottomnav" if mobile else "#nav")+f' [data-s="{s}"]'))
        expect(l("#s-"+s)).to_be_visible()
    def day(date):
        return l(f'#cal .day[data-date="{date}"] .daybtn')
    def raw(key):
        return p.evaluate("localStorage.getItem("+json.dumps(key)+")")
    def leave(return_visit):
        p.go_back();expect(l("#s-queue")).to_be_visible()
        if return_visit:
            p.go_forward();expect(l("#s-calendar")).to_be_visible()
        if l("#ask-dialog").is_visible():
            activate(l("#ask-ok"))
            expect(l("#toast")).to_contain_text("Calendar changed")
    try:
        p.goto(BASE+"#queue")
        if l("#entry-manual").is_visible():activate(l("#entry-manual"))
        go("calendar")
        title=l("#cal-title")
        if case=="cursor":
            assert p.evaluate("new Date().getDate()")==12
            expect(l("#cal .today")).to_have_attribute("data-date",DATE)
            activate(l("#cal-next"));expect(title).to_contain_text("April 2027")
            activate(l("#cal-view-week"))
            expect(day("2027-04-01")).to_be_visible()  # Red on the old independent offsets.
            expect(title).to_contain_text("March 29 to April 4, 2027")
            activate(l("#cal-next"));expect(title).to_contain_text("April 5 to April 11, 2027")
            activate(l("#cal-view-month"));expect(title).to_contain_text("April 2027")
            activate(l("#cal-view-week"));expect(title).to_contain_text("April 5 to April 11, 2027")
            activate(l("#cal-prev"));activate(l("#cal-prev"))
            expect(title).to_contain_text("March 22 to March 28, 2027")
            activate(l("#cal-view-month"));expect(title).to_contain_text("March 2027")
            activate(l("#cal-view-week"));expect(title).to_contain_text("March 22 to March 28, 2027")
            activate(l("#cal-now"));expect(l("#cal .today")).to_have_attribute("data-date",DATE)
            p.clock.set_fixed_time(datetime(2026,12,31,20,tzinfo=timezone.utc))
            activate(l("#cal-now"))
            expect(title).to_contain_text("December 28, 2026 to January 3, 2027")
            expect(l("#cal .today")).to_have_attribute("data-date","2027-01-01")
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            print(width,"PASS Month/Week share a period; Today returns to Karachi across the year boundary",flush=True)
        elif case=="direct":
            before=raw("sm-composer-draft-v2")
            for back_and_forward in (False,True):
                if not l("#s-calendar").is_visible():go("calendar")
                activate(day(PAST));expect(l("#ask-msg")).to_contain_text("This date has passed")
                expect(l("#ask-cancel")).to_be_focused()
                leave(back_and_forward)
                assert raw("sm-composer-draft-v2")==before, "old Calendar prompt overwrote the draft"
                expect(l("#s-calendar" if back_and_forward else "#s-queue")).to_be_visible()
            activate(day(PAST));activate(l("#ask-cancel"))
            expect(l("#s-calendar")).to_be_visible()
            assert raw("sm-composer-draft-v2")==before
            activate(day(PAST));activate(l("#ask-ok"))
            expect(l("#s-composer")).to_be_visible()
            expect(l("#p-date")).to_have_value(PAST)
            assert json.loads(raw("sm-composer-draft-v2"))["date"]==PAST
            print(width,"PASS old date prompt cannot change the draft after Back or Back/Forward; a fresh confirmation works",flush=True)
        else:
            activate(l("#cal-view-week"))
            original=raw("sm-posts")
            def move(date):
                l('#cal [data-post-id="341"]').drag_to(day(date))
            move(GAP)
            expect(l("#toast")).to_contain_text("This time does not exist in America/New_York")
            assert raw("sm-posts")==original
            for back_and_forward in (False,True):
                if not l("#s-calendar").is_visible():go("calendar")
                move(PAST)
                expect(l("#ask-msg")).to_contain_text("due immediately")
                expect(l("#ask-cancel")).to_be_focused()
                leave(back_and_forward)
                assert raw("sm-posts")==original, "old Calendar move altered a queued post"
            move(PAST);activate(l("#ask-cancel"))
            assert raw("sm-posts")==original
            move(PAST);activate(l("#ask-ok"))
            expect(l("#toast")).to_contain_text("Status stays Ready")
            row=json.loads(raw("sm-posts"))[0]
            assert (row["date"],row["time"],row["timezone"],row["status"])==(PAST,"02:30","America/New_York","ready")
            go("queue");activate(l("#toast").get_by_role("button",name="Undo",exact=True))
            # Saving normalizes the seed's omitted fields, so compare the
            # entire original record payload and its audit history, not JSON shape.
            restored=json.loads(raw("sm-posts"))
            assert len(restored)==1
            assert {key:restored[0][key] for key in ROW}==ROW
            assert not restored[0]["history"]
            print(width,"PASS blocked DST move; stale Ready confirmation rejected; legitimate move and Undo in Queue preserved status and time",flush=True)
        assert not outside,outside
    finally:
        ctx.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                     args=["--no-sandbox","--disable-dev-shm-usage"])
        target=os.environ.get("QA_CAL_CONTEXT_CASE")
        for case,widths in [("cursor",(390,1440)),("direct",(390,1440)),("drag",(1440,))]:
            if not target or target==case:
                for width in widths:check(browser,width,case)
        browser.close()
