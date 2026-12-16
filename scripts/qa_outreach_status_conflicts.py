"""Run actual Outreach follow-up/status UI across tabs without sending anything."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://outreach-status-qa.test/"
FIRST, SECOND = "@fictional_orchard", "@fictional_bakery"
A, B = "@fictional_alpha", "@fictional_beta"
JAN1, JAN2, JAN3, JAN4, JAN8 = [f"2027-01-{day:02d}" for day in (1,2,3,4,8)]

def run(browser,width):
    touch = width < 760
    c = browser.new_context(viewport={"width":width,"height":900},is_mobile=touch,has_touch=touch,
                            timezone_id="America/Los_Angeles",reduced_motion="reduce")
    outside, errors = [], []
    def serve(route):
        req = route.request
        path = urlsplit(req.url).path
        if not req.url.startswith(BASE) or path.startswith("/api/") or req.method != "GET":
            outside.append((req.method,req.url))
            return route.abort()
        f = ROOT/(path.strip("/") or "index.html")
        return route.fulfill(path=f) if f.is_file() else route.fulfill(status=404)
    c.route("**/*",serve)
    fixtures={"sm-onboard-manual":"1","sm-accounts-list":json.dumps([{"name":"Instagram","user":handle} for handle in (A,B)])}
    c.add_init_script("if (window===top) for (const [k,v] of Object.entries("+json.dumps(fixtures)+
                      ")) if (localStorage.getItem(k)===null) localStorage.setItem(k,v);")
    c.add_init_script("""if (window===top&&sessionStorage.getItem('stage12-delay-stop')) {
        window.addEventListener('storage',e=>{
            if(e.key==='sm-outreach-opt-outs')e.stopImmediatePropagation();
        },{capture:true});
    }""")
    def page(day):
        p=c.new_page()
        p.on("pageerror",lambda e: errors.append(str(e)))
        p.set_default_timeout(5000)
        time(p,day)
        p.goto(BASE+"#outreach",wait_until="load")
        expect(p.locator("#s-outreach")).to_be_visible()
        return p
    def time(p,day):
        p.clock.set_fixed_time(datetime(2027,1,day,10,tzinfo=timezone.utc))
    def act(control):
        if touch:
            control.tap()
        else:
            control.press("Enter")
    def goto(p):
        p.reload(wait_until="load")
        expect(p.locator("#s-outreach")).to_be_visible()
    def row(p,brand):
        return p.locator("#outreach-list .item").filter(has=p.get_by_text(brand,exact=True))
    def status(p,brand):
        return row(p,brand).get_by_role("combobox",name=brand+" status")
    def data(p):
        return p.evaluate("Object.fromEntries(JSON.parse(localStorage.getItem('sm-outreach')||'[]').map(r=>[r.brand,r]))")
    def record(p,brand,handle,day):
        p.locator("#o-brand").fill(brand)
        p.locator("#o-from").select_option(handle)
        p.locator("#o-date").fill(day)
        act(p.get_by_role("button",name="Record sent message"))
        expect(p.locator("#toast")).to_contain_text("OmniSocial did not send it")
    p=page(4)
    record(p,FIRST,A,JAN1)
    record(p,SECOND,B,JAN2)
    expect(row(p,FIRST)).to_contain_text("First follow-up · Due today · "+JAN4)
    expect(row(p,SECOND)).to_contain_text("First follow-up · Upcoming · 2027-01-05")
    status(p,FIRST).select_option("followup")
    expect(row(p,FIRST)).to_contain_text("Follow-up 1: "+JAN4)
    expect(row(p,FIRST)).to_contain_text("Second follow-up · Upcoming · "+JAN8)
    time(p,8)
    goto(p)
    expect(row(p,FIRST)).to_contain_text("Second follow-up · Due today · "+JAN8)
    status(p,FIRST).select_option("followup2")
    expect(row(p,FIRST)).to_contain_text("Follow-up 2: "+JAN8)
    expect(row(p,FIRST).locator(".due")).to_have_count(0)
    snapshot=data(p)
    assert snapshot[FIRST]["from"]==A and snapshot[SECOND]["from"]==B
    assert snapshot[FIRST]["statusDates"]=={"sent":JAN1,"followup":JAN4,"followup2":JAN8}
    print(width,"PASS two exact senders, first day 3/second day 7, reload and no reminders after Follow-up 2",flush=True)

    q=page(8)
    act(row(q,SECOND).get_by_role("button",name="Change message date"))
    q.locator("#ask-input").fill(JAN3)
    act(q.locator("#ask-ok"))
    expect(row(q,SECOND)).to_contain_text("DM: "+JAN3)
    status(p,FIRST).select_option("replied")
    expect(p.locator("#toast")).to_contain_text("Outreach changed")
    result=data(q)
    assert result[SECOND]["date"]==JAN3 and result[FIRST]["status"]=="followup2"
    expect(status(p,FIRST)).to_have_value("followup2")
    goto(p)
    status(p,FIRST).select_option("replied")
    expect(row(p,FIRST)).to_contain_text("Replied")
    assert data(p)[SECOND]["date"]==JAN3
    print(width,"PASS stale status refused; other sender correction retained; reload permits exact update",flush=True)
    status(p,FIRST).select_option("closed")
    expect(row(p,FIRST)).to_contain_text("Closed")
    goto(q)
    if not touch:
        # Keep the submitting desktop tab's cached stop list stale. The genuine
        # write in the second tab must still block this action using storage bytes.
        p.evaluate("sessionStorage.setItem('stage12-delay-stop','yes')")
        goto(p)
    status(p,FIRST).select_option("followup")
    expect(p.locator("#ask-msg")).to_contain_text("Reopen this record")
    expect(p.locator("#ask-cancel")).to_be_focused()
    act(row(q,FIRST).get_by_role("button",name="Do not contact",exact=True))
    act(q.locator("#ask-ok"))
    expect(row(q,FIRST)).to_contain_text("Do not contact")
    if touch:
        expect(status(p,FIRST)).to_be_disabled()
    else:
        expect(status(p,FIRST)).to_be_enabled()
    act(p.locator("#ask-ok"))
    expect(p.locator("#ask-dialog")).to_be_hidden()
    expect(p.locator("#toast")).to_contain_text("do-not-contact")
    expect(status(p,FIRST)).to_be_disabled()
    keep=data(q)[FIRST]
    assert keep["status"]=="closed" and keep["statusDate"]==JAN8
    print(width,"PASS stop added in the other tab prevents a monitored pending reopen; no status or date write",flush=True)
    goto(p)
    expect(row(p,FIRST).locator(".due")).to_have_count(0)
    expect(status(p,FIRST)).to_be_disabled()
    assert not outside and not errors,(outside,errors)
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    c.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for w in (390,1440):
        run(b,w)
    b.close()
