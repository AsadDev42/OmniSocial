"""Map custom Posts CSV headers in the current local importer without scheduling."""
from datetime import datetime, timezone
import csv, io, json, os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
BASE="http://custom-posts-csv.test/"
IG="@fixture_a"
TH="@fixture_b"
ACCOUNTS=[{"name":"Instagram","user":IG},{"name":"Threads","user":TH}]
BASELINE=os.environ.get("OMNI_ASSERT_BASELINE")=="1"

def make_csv(rows):
    buf=io.StringIO()
    csv.writer(buf).writerows(rows)
    return buf.getvalue()

MAPPED=make_csv([
    ["Destination label","Body alternative A","Body alternative B","Publishing user","Day in planner",
     "Time in planner","Region for date","First comment","Status","Workspace ID"],
    ["Instagram","Do not use this caption","Exact chosen caption\nWith a second line",IG,"2027-02-12","09:05",
     "UTC","Keep first comment","ready",""],
    ["Threads","Not this one either","Exact Threads caption",TH,"2027-02-13","15:20",
     "Europe/London","","posted",""],
    ["Instagram","Alternate Team","Team post must be refused",IG,"2027-02-12","10:30","UTC","","draft","4"],
    ["Instagram","Wrong","Bad date","", "2027-99-99","09:00","UTC","","draft",""],
])
STANDARD=make_csv([["platform","text","account","Agency reference"],["Instagram","Canonical caption",IG,"ignore this"]])
OMITTED=make_csv([["Destination label","Body alternative A","Brand alias"],["Threads","Unassigned caption",TH]])
DUPLICATE=make_csv([["channel","platform","text"],["Threads","Instagram","ambiguous recognized heading"]])

def run(browser,width):
    touch=width<760
    ctx=browser.new_context(viewport={"width":width,"height":890},is_mobile=touch,has_touch=touch,
                            reduced_motion="reduce",service_workers="block")
    outside,errors=[],[]
    def route(handler):
        req=handler.request
        u=urlsplit(req.url)
        if u.netloc!=urlsplit(BASE).netloc or req.method!="GET" or u.path.startswith("/api/"):
            outside.append((req.method,req.url))
            return handler.abort()
        f=ROOT/(u.path.strip("/") or "index.html")
        return handler.fulfill(path=f) if f.is_file() else handler.fulfill(status=404)
    ctx.route("**/*",route)
    ctx.add_init_script("if(window===top&&!localStorage.getItem('sm-accounts-list')){"
                        "localStorage.setItem('sm-accounts-list',JSON.stringify("+json.dumps(ACCOUNTS)+"));"
                        "localStorage.setItem('sm-onboard-manual','1');}")
    p=ctx.new_page()
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.set_default_timeout(7000)
    p.clock.set_fixed_time(datetime(2027,2,10,12,tzinfo=timezone.utc))
    p.goto(BASE+"#queue")
    p.goto(BASE+"#library")
    expect(p.locator("#s-library")).to_be_visible()
    dlg=p.locator("#ask-dialog")
    msg=p.locator("#ask-msg")
    outcome=p.locator("#post-csv-review")
    def hit(el):
        el.tap() if touch else el.click()
    def put(contents):
        p.locator('input[data-act="importCSV"][data-args*="posts"]').set_input_files(
            {"name":"fixture.csv","mimeType":"text/csv","buffer":contents.encode()})
    def saved():
        return p.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]')")
    def field(name):
        return dlg.get_by_role("combobox",name=name,exact=True)
    def map_full():
        expect(msg).to_have_text("Match columns in this Posts CSV")
        for name, index in {"Platform":0,"Caption":2,"Account":3,"Date":4,"Time":5,"Time zone":6}.items():
            field(name).select_option(str(index))
    def next_step():
        hit(dlg.get_by_role("button",name="Review drafts",exact=True))
    put(MAPPED)
    if BASELINE:
        expect(p.locator("#toast")).to_contain_text("Missing CSV columns: platform, text")
        expect(dlg).to_be_hidden()
        assert saved()==[]
        print(f"{width}px RED custom headings stop import instead of offering a choice",flush=True)
        ctx.close()
        return
    expect(msg).to_have_text("Match columns in this Posts CSV")
    expect(p.locator("#ask-cancel")).to_be_focused()
    expect(field("Platform")).to_have_value("")
    expect(field("Caption")).to_have_value("")
    expect(field("Account")).to_have_value("")
    if touch:
        assert field("Platform").bounding_box()["height"]>=44
    expect(field("Caption").get_by_role("option",name="Column 2: Body alternative A",exact=True)).to_have_count(1)
    expect(field("Caption").get_by_role("option",name="Column 3: Body alternative B",exact=True)).to_have_count(1)
    expect(field("Account").get_by_role("option",name="Do not import",exact=True)).to_have_count(1)
    expect(field("Platform").get_by_role("option",name="Column 8: First comment",exact=True)).to_have_count(0)
    expect(field("Platform").get_by_role("option",name="Column 9: Status",exact=True)).to_have_count(0)
    expect(field("Platform").get_by_role("option",name="Column 10: Workspace ID",exact=True)).to_have_count(0)
    next_step()
    expect(dlg.get_by_role("alert")).to_contain_text("Choose a column for Platform")
    expect(field("Platform")).to_be_focused()
    field("Platform").select_option("0")
    field("Caption").select_option("0")
    next_step()
    expect(dlg.get_by_role("alert")).to_contain_text("Use a different column for Caption")
    assert saved()==[]
    hit(p.locator("#ask-cancel"))
    expect(dlg).to_be_hidden()
    assert saved()==[]

    put(STANDARD)
    expect(msg).to_contain_text("Import 1 personal draft")
    expect(dlg).not_to_contain_text("Match columns")
    hit(p.locator("#ask-cancel"))
    put(DUPLICATE)
    expect(p.locator("#toast")).to_contain_text("Duplicate CSV header")
    expect(dlg).to_be_hidden()

    put(MAPPED); map_full(); next_step()
    expect(msg).to_contain_text("Import 2 personal drafts")
    rows=dlg.locator(".csv-review-rows li")
    expect(rows.nth(0)).to_contain_text("Exact chosen caption")
    expect(rows.nth(1)).to_contain_text("Threads · "+TH)
    expect(rows.nth(2)).to_contain_text("Team rows cannot be imported into Personal.")
    expect(rows.nth(3)).to_contain_text("Use a valid date")
    expect(dlg).not_to_contain_text("Do not use this caption")
    assert saved()==[]
    hit(p.locator("#ask-cancel"))
    expect(outcome).to_be_visible()
    expect(outcome.get_by_role("button",name="Open post from line",exact=False)).to_have_count(0)
    assert saved()==[]

    put(MAPPED); map_full()
    p.go_back()
    expect(p.locator("#s-queue")).to_be_visible()
    next_step()
    expect(p.locator("#toast")).to_contain_text("Library or browser account changed")
    assert saved()==[]
    p.goto(BASE+"#library")
    put(MAPPED); map_full()
    p.go_back()
    expect(p.locator("#s-queue")).to_be_visible()
    p.go_forward()
    expect(p.locator("#s-library")).to_be_visible()
    next_step()
    expect(p.locator("#toast")).to_contain_text("Library or browser account changed")
    assert saved()==[]
    put(MAPPED); map_full(); next_step()
    hit(dlg.get_by_role("button",name="Import drafts",exact=True))
    expect(p.locator("#toast")).to_contain_text("2 added as personal drafts")
    hit(outcome.get_by_role("button",name="Open post from line 2",exact=True))
    expect(p.locator("#p-text")).to_have_value("Exact chosen caption\nWith a second line")
    expect(p.locator("#p-account")).to_have_value(IG)
    expect(p.locator("#p-date")).to_have_value("2027-02-12")
    expect(p.locator("#p-time")).to_have_value("09:05")
    expect(p.locator("#p-tz")).to_have_value("UTC")
    expect(p.locator("#p-comment")).to_have_value("Keep first comment")
    expect(p.locator("#p-status")).to_have_value("draft")
    expect(p.locator("#p-workspace")).to_have_value("")
    p.go_back()
    expect(p.locator("#s-library")).to_be_visible()
    put(OMITTED)
    expect(msg).to_have_text("Match columns in this Posts CSV")
    field("Platform").select_option("0")
    field("Caption").select_option("1")
    expect(field("Account")).to_have_value("")
    expect(field("Time zone")).to_have_value("")
    next_step()
    expect(dlg).to_contain_text("Threads · No account · No date")
    hit(dlg.get_by_role("button",name="Import drafts",exact=True))
    p.goto(BASE+"#queue"); p.reload()
    expect(p.locator("#posts .item")).to_have_count(3)
    result={r["text"]:r for r in saved()}
    assert set(result)=={"Exact chosen caption\nWith a second line","Exact Threads caption","Unassigned caption"}
    for row in result.values():
        assert row["status"]=="draft" and not row.get("workspace_id")
    second=result["Exact Threads caption"]
    assert (second["account"],second["timezone"],second["date"],second["time"])==(TH,"Europe/London","2027-02-13","15:20")
    third=result["Unassigned caption"]
    assert (third["account"],third["timezone"],third["date"],third["time"])==("","Asia/Karachi","","")
    assert outside==errors==[],(outside,errors)
    print(f"{width}px PASS custom column choice, duplicate source refused, canonical direct, Team exclusion, cancel/Back, exact saved drafts and optional omission",flush=True)
    ctx.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox","--disable-dev-shm-usage"])
    for w in (320,390,1440):
        run(b,w)
    b.close()
