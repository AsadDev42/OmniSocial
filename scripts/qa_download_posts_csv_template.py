"""Download Library's actual CSV bytes and re-import them in an independent browser."""
import csv
import io
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://posts-csv-template.test/"
BASELINE = os.environ.get("OMNI_ASSERT_BASELINE") == "1"
LABEL = "Download posts CSV template"
HEADER = ["platform","text","account","date","time","timezone","status","comment"]
EXAMPLE = "Example draft: replace this caption, then add your own posts."

def setup(browser,width):
    touch = width < 760
    ctx = browser.new_context(viewport={"width":width,"height":900},is_mobile=touch,has_touch=touch,
                              accept_downloads=True,service_workers="block",reduced_motion="reduce")
    outside, errors = [], []
    def serve(route):
        req = route.request
        url = urlsplit(req.url)
        if url.netloc != urlsplit(BASE).netloc or req.method != "GET" or url.path.startswith("/api/"):
            outside.append((req.method,req.url))
            return route.abort()
        file = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
    ctx.route("**/*",serve)
    page = ctx.new_page()
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.set_default_timeout(5000)
    return ctx,page,outside,errors

def run(browser,width):
    touch = width < 760
    ctx,p,outside,errors = setup(browser,width)
    def hit(el):
        el.tap() if touch else el.click()
    def start(page,section):
        page.goto(BASE+"#"+section)
        if page.locator("#entry-manual").is_visible():
            hit(page.locator("#entry-manual"))
        expect(page.locator("#s-"+section)).to_be_visible()
    def posts(page):
        return page.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]')")
    start(p,"queue")
    expect(p.get_by_role("button",name=LABEL,exact=True)).to_have_count(0)
    start(p,"library")
    template = p.get_by_role("button",name=LABEL,exact=True)
    picker = p.locator('input[data-act="importCSV"][data-args*="posts"]')
    expect(picker).to_have_count(1)
    if BASELINE:
        expect(template).to_have_count(0)
        hit(p.get_by_role("button",name="Export personal posts CSV",exact=True))
        expect(p.locator("#toast")).to_contain_text("No personal posts to export")
        print(f"{width}px RED fresh Library offers no Posts CSV template, and the empty Queue cannot export a sample",flush=True)
        ctx.close()
        return
    expect(template).to_have_count(1)
    expect(template).to_be_visible()
    if touch:
        assert template.bounding_box()["height"]>=44
    assert template.evaluate("(button)=>button.previousElementSibling.querySelector('input[type=file]')?.dataset.act==='importCSV'")
    with p.expect_download() as observed:
        hit(template) if touch else template.press("Enter")
    download = observed.value
    assert download.suggested_filename=="omnisocial-posts-template.csv"
    raw = download.path().read_bytes()
    assert raw.startswith(b"\xef\xbb\xbf") and raw.count(b"\r\n")==2
    decoded = list(csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline="")))
    assert decoded==[HEADER,["Instagram",EXAMPLE,"","","","UTC","draft",""]],decoded
    assert all(not cell.startswith(("=","+","-","@","|","\t","\r")) for row in decoded for cell in row)
    assert posts(p)==[] and outside==errors==[],(outside,errors)
    ctx.close()

    ctx,q,outside,errors = setup(browser,width)
    start(q,"library")
    def put():
        q.locator('input[data-act="importCSV"][data-args*="posts"]').set_input_files({
            "name":"omnisocial-posts-template.csv","mimeType":"text/csv","buffer":raw})
    dlg = q.locator("#ask-dialog")
    put()
    expect(q.locator("#ask-cancel")).to_be_focused()
    expect(dlg).to_contain_text("Import 1 personal draft")
    expect(dlg.locator(".csv-review-rows li")).to_have_count(1)
    expect(dlg).to_contain_text("Instagram · No account · No date")
    expect(dlg).to_contain_text(EXAMPLE)
    hit(q.locator("#ask-cancel"))
    expect(dlg).to_be_hidden()
    assert posts(q)==[]
    put()
    hit(dlg.get_by_role("button",name="Import drafts",exact=True))
    expect(q.locator("#toast")).to_contain_text("1 added as personal drafts")
    result = q.locator("#post-csv-review")
    expect(result.get_by_role("button",name="Open post from line 2",exact=True)).to_be_visible()
    hit(result.get_by_role("button",name="Open post from line 2",exact=True))
    expect(q.locator("#p-text")).to_have_value(EXAMPLE)
    expect(q.locator("#p-account")).to_have_value("")
    expect(q.locator("#p-workspace")).to_have_value("")
    expect(q.locator("#p-status")).to_have_value("draft")
    q.go_back()
    expect(q.locator("#s-library")).to_be_visible()
    put()
    expect(result).to_contain_text("Line 2 · Duplicate")
    expect(dlg).to_be_hidden()
    q.goto(BASE+"#queue")
    expect(q.locator("#posts .item")).to_have_count(1)
    q.reload()
    expect(q.locator("#posts .item")).to_have_count(1)
    data=posts(q)
    assert len(data)==1 and all(data[0][k]==v for k,v in {
        "text":EXAMPLE,"status":"draft","account":"","date":"","time":"","timezone":"UTC",
        "platform":"Instagram","workspace_id":None
    }.items()),data
    expect(q.get_by_role("button",name=LABEL,exact=True)).to_have_count(0)
    assert outside==errors==[],(outside,errors)
    assert q.evaluate("document.documentElement.scrollWidth<=innerWidth")
    print(f"{width}px PASS actual downloaded Excel-safe bytes import to one exact unscheduled Personal draft; cancel, duplicate and reload; no external traffic",flush=True)
    ctx.close()

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox","--disable-dev-shm-usage"])
    for width in (320,390,1440):
        run(b,width)
    b.close()
