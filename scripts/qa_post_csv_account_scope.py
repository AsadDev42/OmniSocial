"""Real browser Queue → Library CSV → Personal Queue, no provider requests."""
import csv
import io
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://csv-account-scope.test/"
BASELINE = os.environ.get("OMNI_ASSERT_BASELINE") == "1"
IG = "@fixture_blossom"
YT = "@fixture_video"
TEXT = "Opening line\nSecond line"
SEED = {"sm-onboard-manual":"1",
        "sm-accounts-list":json.dumps([{"name":"Instagram","user":IG},{"name":"YouTube","user":YT}])}

def upload_csv():
    out = io.StringIO()
    writer = csv.writer(out)
    writer.writerows([
        ["network","caption","scheduled_date","scheduled_time","handle","status","time_zone","first_comment","post_type","youtube_title","workspace_id"],
        ["Instagram",TEXT,"2027-02-10","09:30",IG.upper(),"ready","UTC","First reply","post","",""],
        ["Instagram",TEXT,"2027-02-10","14:30",IG,"posted","Asia/Karachi","First reply","post","",""],
        ["YouTube","Video for the saved channel","2027-02-11","08:25",YT,"posted","Europe/London","","video","Exact video title",""],
        ["YouTube","Unassigned to the right network","2027-02-11","08:45",IG,"ready","Europe/London","","video","Another title",""],
        ["Threads","No destination account yet","2027-02-12","10:00","","draft","America/New_York","","post","",""],
        ["Instagram","Bad date","2027-02-30","12:00",IG,"ready","UTC","","post","",""],
        ["Instagram","A Team row","2027-02-10","15:15",IG,"draft","UTC","","post","","9"],
        ["Instagram","Too many fields","2027-02-10","15:30",IG,"draft","UTC","","post","","","too many"],
    ])
    return "\ufeff" + out.getvalue()

def run(browser,width):
    touch = width < 760
    ctx = browser.new_context(viewport={"width":width,"height":900}, is_mobile=touch,
                              has_touch=touch, reduced_motion="reduce", service_workers="block")
    outside, errors = [], []
    def serve(route):
        req = route.request
        u = urlsplit(req.url)
        if u.netloc != urlsplit(BASE).netloc or u.path.startswith("/api/") or req.method != "GET":
            outside.append((req.method,req.url))
            return route.abort()
        file = ROOT / (u.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
    ctx.route("**/*",serve)
    ctx.add_init_script("if(window===top) for(const [key,value] of Object.entries("+json.dumps(SEED)+
                        ")) if(localStorage.getItem(key)===null)localStorage.setItem(key,value);")
    p = ctx.new_page()
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.set_default_timeout(6500)
    p.goto(BASE+"#queue")
    def hit(el):
        el.tap() if touch else el.click()
    def go(name):
        if touch:
            direct = p.locator('#bottomnav [data-s="'+name+'"]')
            if direct.is_visible():
                hit(direct)
            else:
                hit(p.locator("#more-open"))
                hit(p.locator('#more-list [data-more-section="'+name+'"]'))
        else:
            hit(p.locator('#nav [data-s="'+name+'"]'))
        expect(p.locator("#s-"+name)).to_be_visible()
    def put(text):
        p.locator('input[data-act="importCSV"][data-args*="posts"]').set_input_files(
            {"name":"fictional.csv","mimeType":"text/csv","buffer":text.encode()})
    def saved():
        return p.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]')")
    expect(p.locator("#s-queue")).to_be_visible()
    expect(p.locator("#posts .item")).to_have_count(0)
    go("library")
    put('platform,text\nInstagram,"unclosed caption\n')
    expect(p.locator("#toast")).to_contain_text("Nothing was imported")
    assert saved()==[]
    put(upload_csv())
    dlg = p.locator("#ask-dialog")
    expect(dlg).to_be_visible()
    expect(p.locator("#ask-cancel")).to_be_focused()
    expect(p.locator("#ask-msg")).to_contain_text("Import 4 personal drafts")
    rows = dlg.locator(".csv-review-rows li")
    expect(rows).to_have_count(8)
    expect(rows.nth(0)).to_contain_text("Line 2 · Draft")
    expect(rows.nth(0)).to_contain_text(IG.upper())
    expect(rows.nth(0)).not_to_contain_text("Account unavailable")
    expect(rows.nth(1)).to_contain_text("Line 4 · Duplicate")
    expect(rows.nth(2)).to_contain_text("Line 6 · Draft")
    expect(rows.nth(2)).to_contain_text("YouTube title: Exact video title")
    expect(rows.nth(2)).not_to_contain_text("Account unavailable")
    expect(rows.nth(3)).to_contain_text("Line 7 · Draft")
    expect(rows.nth(3)).to_contain_text("YouTube · "+IG)
    if BASELINE:
        expect(rows.nth(3)).not_to_contain_text("Account unavailable")
    else:
        expect(rows.nth(3)).to_contain_text("Account unavailable on YouTube")
        expect(rows.nth(3)).to_contain_text("choose another in Compose")
        expect(p.locator("#ask-msg")).to_contain_text("1 record has an unavailable account")
    expect(rows.nth(4)).to_contain_text("No account")
    expect(rows.nth(5)).to_contain_text("Use a valid date")
    expect(rows.nth(6)).to_contain_text("Team rows cannot be imported")
    expect(rows.nth(7)).to_contain_text("more fields than the header")
    assert saved()==[]
    hit(p.locator("#ask-cancel"))
    expect(dlg).to_be_hidden()
    expect(p.locator("#post-csv-review").get_by_role("button",name="Open post from line",exact=False)).to_have_count(0)
    assert saved()==[]
    put(upload_csv())
    hit(dlg.get_by_role("button",name="Import drafts",exact=True))
    expect(p.locator("#toast")).to_contain_text("4 added as personal drafts")
    review = p.locator("#post-csv-review")
    expect(review.get_by_role("button",name="Open post from line",exact=False)).to_have_count(4)
    hit(review.get_by_role("button",name="Open post from line 7",exact=True))
    expect(p.locator("#p-platform")).to_have_value("YouTube")
    expect(p.locator("#p-account")).to_have_value(IG)
    expect(p.locator("#p-account option:checked")).to_contain_text("unavailable")
    expect(p.locator("#p-workspace")).to_have_value("")
    expect(p.locator("#p-status")).to_have_value("draft")
    if BASELINE:
        print(f"{width}px RED CSV report omitted an unavailable YouTube account shown by the exact saved Composer draft",flush=True)
    p.go_back()
    expect(p.locator("#s-library")).to_be_visible()
    go("queue")
    expect(p.locator("#posts .item")).to_have_count(4)
    p.reload()
    expect(p.locator("#posts .item")).to_have_count(4)
    all_rows = {r["text"]:r for r in saved()}
    assert all(r["status"]=="draft" and not r.get("workspace_id") for r in all_rows.values()),all_rows
    assert all_rows[TEXT]["date"]=="2027-02-10" and all_rows[TEXT]["time"]=="09:30",all_rows
    assert all_rows[TEXT]["timezone"]=="UTC" and all_rows[TEXT]["comment"]=="First reply",all_rows
    assert all_rows[TEXT]["account"]==IG.upper(),all_rows
    assert all_rows["Video for the saved channel"]["account"]==YT
    assert all_rows["Video for the saved channel"]["timezone"]=="Europe/London"
    assert all_rows["Video for the saved channel"]["youtube_title"]=="Exact video title"
    assert all_rows["Unassigned to the right network"]["account"]==IG
    assert all_rows["No destination account yet"]["account"]==""
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert outside==errors==[],(outside,errors)
    print(f"{width}px PASS actual Queue → CSV → four exact Personal drafts, malformed/duplicate/Team exclusions, safe cancel/retry and reload",flush=True)
    ctx.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox","--disable-dev-shm-usage"])
    for w in (320,390,1440):
        run(b,w)
    b.close()
