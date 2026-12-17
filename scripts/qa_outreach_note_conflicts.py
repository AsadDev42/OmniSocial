"""Two ordinary browser tabs, fictional Outreach rows, no external sends."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://outreach-note.test/"
BRAND = "@fixture_target"
NEAR = "@fixture_target_annex"
DRAFT = ("Fixture issue", "Fixture background", "Asked us to stop", "Keep the stop")
ROWS = [
    dict(id=1, brand=BRAND, **{"from":"@fixture_first"}, date="2027-01-03", status="sent"),
    dict(id=2, brand=NEAR, **{"from":"@fixture_second"}, date="2027-01-02", status="replied",
         reply="A separate reply"),
]
SEED = {"sm-outreach": json.dumps(ROWS), "sm-onboard-manual":"1",
        "sm-accounts-list": json.dumps([dict(name="Instagram",user=x["from"]) for x in ROWS])}

def run(browser,width,baseline):
    touch = width < 760
    ctx = browser.new_context(viewport={"width":width,"height":900}, is_mobile=touch,
                              has_touch=touch, reduced_motion="reduce", service_workers="block")
    outside, errors = [], []
    def serve(route):
        req = route.request
        url = urlsplit(req.url)
        if url.netloc != urlsplit(BASE).netloc or url.path.startswith("/api/") or req.method != "GET":
            outside.append((req.method,req.url))
            return route.abort()
        f = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=f) if f.is_file() else route.fulfill(status=404)
    ctx.route("**/*",serve)
    ctx.add_init_script("if (window===top) for (const [key,value] of Object.entries("+json.dumps(SEED)+
                        ")) if (localStorage.getItem(key)===null) localStorage.setItem(key,value);")
    def page(section):
        p = ctx.new_page()
        p.set_default_timeout(5000)
        p.on("pageerror", lambda err: errors.append(str(err)))
        p.clock.set_fixed_time(datetime(2027,1,6,12,tzinfo=timezone.utc))
        p.goto(BASE+"#"+section)
        expect(p.locator("#s-"+section)).to_be_visible()
        return p
    def hit(el):
        el.tap() if touch else el.click()
    def row(p,brand):
        return p.locator("#outreach-list .item").filter(has=p.get_by_text(brand,exact=True))
    def open_exact(p):
        launch = p.locator("#dash-due button").filter(has=p.get_by_text(BRAND,exact=True))
        expect(launch).to_contain_text("@fixture_first")
        expect(launch).to_contain_text("First follow-up · Due today · 2027-01-06")
        hit(launch)
        expect(p.locator("#outreach-list .item")).to_have_count(1)
        expect(row(p,BRAND)).to_contain_text("@fixture_first")
        expect(row(p,NEAR)).to_have_count(0)
    def note_prompt(p):
        return p.locator("#ask-input")
    def start_note(p, content=DRAFT):
        hit(row(p,BRAND).get_by_role("button",name="Add a note",exact=True))
        for value in content[:-1]:
            expect(note_prompt(p)).to_be_focused()
            note_prompt(p).fill(value)
            hit(p.locator("#ask-ok"))
        expect(p.locator("#ask-msg")).to_have_text("Next step")
        note_prompt(p).fill(content[-1])
    def row_bytes(p):
        return p.evaluate("localStorage.getItem('sm-outreach')")
    def by_brand(raw):
        return {r["brand"]:r for r in json.loads(raw)}
    p = page("dashboard")
    open_exact(p)
    p.go_back()
    expect(p.locator("#s-dashboard")).to_be_visible()
    open_exact(p)
    untouched = row_bytes(p)
    hit(row(p,BRAND).get_by_role("button",name="Add a note",exact=True))
    note_prompt(p).fill("Cancelled issue")
    hit(p.locator("#ask-ok"))
    note_prompt(p).fill("Cancelled note")
    hit(p.locator("#ask-cancel"))
    expect(p.locator("#ask-dialog")).to_be_hidden()
    assert row_bytes(p)==untouched
    start_note(p)
    q = page("outreach")
    hit(row(q,BRAND).get_by_role("button",name="Do not contact",exact=True))
    expect(q.locator("#ask-msg")).to_contain_text(BRAND)
    hit(q.locator("#ask-ok"))
    expect(row(q,BRAND)).to_contain_text("Do not contact")
    expect(row(q,BRAND).get_by_role("combobox")).to_have_value("closed")
    # Also change a different exact brand's saved date during the older note dialog.
    hit(row(q,NEAR).get_by_role("button",name="Change message date",exact=True))
    note_prompt(q).fill("2027-01-01")
    hit(q.locator("#ask-ok"))
    expect(row(q,NEAR)).to_contain_text("DM: 2027-01-01")
    before = row_bytes(q)
    hit(p.locator("#ask-ok"))
    if baseline:
        after = by_brand(row_bytes(q))
        assert after[BRAND]["status"]=="sent" and after[BRAND]["reply"]==DRAFT[2],after
        assert after[NEAR]["date"]=="2027-01-02",after
        print(f"{width}px RED finishing an older note rewrote a newer Closed status and restored the old date of another brand",flush=True)
        ctx.close()
        return
    recovery = p.get_by_role("textbox",name="Unsaved Outreach note")
    expect(recovery).to_be_visible()
    expect(recovery).to_be_focused()
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    expect(recovery).to_have_attribute("readonly","")
    expect(recovery).to_have_value("Website issue: Fixture issue\n\nNote: Fixture background\n\nReply: Asked us to stop\n\nNext step: Keep the stop")
    expect(p.locator("#ask-msg")).to_contain_text("Nothing was saved")
    assert row_bytes(q)==before
    hit(p.locator("#ask-ok"))
    p.reload()
    expect(row(p,BRAND)).to_contain_text("Do not contact")
    expect(row(p,BRAND).get_by_role("combobox")).to_have_value("closed")
    expect(row(p,BRAND).get_by_role("combobox")).to_be_disabled()
    expect(row(p,NEAR)).to_contain_text("DM: 2027-01-01")
    start_note(p)
    hit(p.locator("#ask-ok"))
    expect(row(p,BRAND)).to_contain_text("Reply: Asked us to stop")
    p.reload()
    expect(row(p,BRAND)).to_contain_text("Reply: Asked us to stop")
    expect(row(p,BRAND).get_by_role("combobox")).to_have_value("closed")
    expect(row(p,BRAND).get_by_role("combobox")).to_be_disabled()
    assert by_brand(row_bytes(q))[NEAR] == by_brand(before)[NEAR]
    # A stop-only change can leave every saved Outreach row byte-for-byte unchanged.
    start_note(p,("Another issue","Another note","Another reply","Another step"))
    q.reload()
    exact = row_bytes(q)
    hit(row(q,BRAND).get_by_role("button",name="Manage stop",exact=True))
    hit(q.get_by_role("button",name="Remove stop for "+BRAND,exact=True))
    hit(q.locator("#ask-ok"))
    expect(q.locator("#outreach-opt-outs summary")).to_have_text("Do not contact (0)")
    assert row_bytes(q)==exact
    hit(p.locator("#ask-ok"))
    expect(recovery).to_have_value("Website issue: Another issue\n\nNote: Another note\n\nReply: Another reply\n\nNext step: Another step")
    assert row_bytes(q)==exact
    hit(p.locator("#ask-ok"))
    p.reload()
    expect(row(p,BRAND)).to_contain_text("Reply: Asked us to stop")
    expect(row(p,BRAND).get_by_role("combobox")).to_have_value("closed")
    assert outside == errors == [],(outside,errors)
    print(f"{width}px PASS exact sender/brand after Back, cancel, stale note preserved for copy, stop & unrelated date survive, safe retry, stop-only change and reload",flush=True)
    ctx.close()

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox","--disable-dev-shm-usage"])
    for w in (320,390,1440):
        run(b,w,os.environ.get("OMNI_ASSERT_BASELINE")=="1")
    b.close()
