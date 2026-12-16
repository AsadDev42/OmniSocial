"""Use the real multi-account picker, CSV and exact authenticated report formats."""
import csv
import io
import json
import os
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from xml.etree import ElementTree as ET
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
FIXTURE=r"""
const express=require('./backend/node_modules/express');
const {openDb}=require('./backend/src/db');
const {createApp}=require('./backend/src/app');
const db=openDb(':memory:'), app=express();
app.use(express.static(process.cwd()));
app.use(createApp(db,{jwtSecret:'account-subset-fixture',fetchImpl:async()=>{throw Error('Provider must not be called');}}));
const server=app.listen(0,'127.0.0.1',async()=>{
  try{
    const base='http://127.0.0.1:'+server.address().port,email='analytics-subset@example.invalid';
    const result=await fetch(base+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({email,password:'synthetic-pair-login-123'})});
    if(result.status!==201)throw Error('Test registration failed');
    const {user}=await result.json();
    const ws=db.prepare('SELECT id FROM workspaces WHERE owner_id=?').get(user.id);
    db.prepare("INSERT INTO social_connections(workspace_id,provider,platform,handle,status) VALUES(?,'bulkpublish','Instagram','@subset-fixture','connected')").run(ws.id);
    const save=db.prepare("INSERT INTO stats(user_id,date,platform,account,followers,reach,engagement,posts_count,source) VALUES(?,?,?,?,?,?,?,?,'manual')");
    for(const r of [
      ['2026-06-07','Instagram','@subset-fixture',9003,null,null,null],
      ['2026-06-08','Instagram','subset-fixture',10,null,null,null],
      ['2026-06-12','Instagram','@subset-fixture',45,0,5,3],
      ['2026-06-12','Threads','@subset-fixture',20,200,null,5],
      ['2026-06-12','Instagram','@subset-fixture-north',9001,null,null,null],
      ['2026-06-12','Bluesky','@subset-fixture',9002,400,null,null],
      ['2026-06-12','Instagram','',9000,9000,9000,9000],
      ['2026-06-13','Threads','@subset-fixture',9004,null,null,null],
    ])save.run(user.id,...r);
    console.log('FIXTURE '+JSON.stringify({base,email}));
  }catch(error){console.error(error);process.exit(1);}
});
"""
EXPECTED = [
    ("2026-06-12", "Threads", "@subset-fixture", "20", "200"),
    ("2026-06-12", "Instagram", "@subset-fixture", "45", "0"),
    ("2026-06-08", "Instagram", "subset-fixture", "10", ""),
]
FORMATS=[("md","Markdown"),("pptx","PowerPoint"),("xlsx","Excel")]
env={"PATH":os.environ["PATH"],"NODE_USE_ENV_PROXY":"0","NO_PROXY":"127.0.0.1","OMNI_QUIET_LOG":"1"}
proc=subprocess.Popen(["node","-e",FIXTURE],cwd=ROOT,env=env,stdout=subprocess.PIPE,text=True)


def file_rows(path, form):
    if form=="md":
        text=Path(path).read_text(encoding="utf-8")
        lines=[line.split(" | ")[:5] for line in text.splitlines() if line.startswith("| 2026-")]
        assert "Account: 2 selected accounts" in text
        assert all(n not in text for n in ["9000","9001","9002","9003","9004","-north"])
        return [tuple([line[0][2:],*line[1:4],"" if line[4]=="—" else line[4]]) for line in lines]
    with ZipFile(path) as file:
        assert file.testzip() is None
        if form=="pptx":
            ns={"a":"http://schemas.openxmlformats.org/drawingml/2006/main"}
            assert b"2 selected accounts" in file.read("ppt/slides/slide1.xml")
            data=ET.fromstring(file.read("ppt/slides/slide2.xml"))
            out=[]
            for row in data.findall(".//a:tbl/a:tr",ns)[1:]:
                values=["".join(text.text or "" for text in cell.findall(".//a:t",ns))
                        for cell in row.findall("a:tc",ns)[:5]]
                values[4]="" if values[4]=="—" else values[4]
                out.append(tuple(values))
            return out
        ns={"s":"http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
        assert b"2 selected accounts" in file.read("xl/worksheets/sheet1.xml")
        data=ET.fromstring(file.read("xl/worksheets/sheet2.xml"))
        out=[]
        for row in data.findall(".//s:sheetData/s:row",ns)[1:]:
            cells={el.get("r")[0]:"".join(el.itertext()) for el in row}
            out.append(tuple(cells.get(column,"") for column in "ABCDE"))
        return out


try:
    cfg=next((json.loads(line.removeprefix("FIXTURE ")) for line in proc.stdout if line.startswith("FIXTURE ")),None)
    assert cfg,"Local test account did not start"
    base=cfg["base"]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                    args=["--no-sandbox","--disable-dev-shm-usage","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"])
        for width,theme in [(320,"dark"),(390,"light"),(1440,"dark")]:
            ctx=browser.new_context(viewport={"width":width,"height":900},color_scheme=theme,
                                    is_mobile=width<400,has_touch=width<400,accept_downloads=True)
            ctx.set_default_timeout(5000)
            errors=[]
            def serve(route):
                if urlsplit(route.request.url).netloc==urlsplit(base).netloc:
                    return route.continue_()
                errors.append(route.request.url);route.abort()
            ctx.route("**/*",serve)
            page=ctx.new_page()
            page.on("pageerror",lambda error:errors.append(str(error)))
            page.clock.set_fixed_time(datetime(2026,6,15,12,tzinfo=timezone.utc))
            page.goto(base+"/#settings")
            for name,value in [("url",base),("email",cfg["email"]),("pass","synthetic-pair-login-123")]:
                page.locator("#be-"+name).fill(value)
            with page.expect_response(lambda res:res.url.endswith("/api/auth/login")) as login:
                page.locator("#be-signin-btn").click()
                if page.locator("#ask-dialog").is_visible():
                    page.locator("#ask-ok").click()
            assert login.value.ok
            page.get_by_role("button",name="Download server data",exact=True).click()
            expect(page.locator("#ask-msg")).to_contain_text("8 analytics records")
            page.locator("#ask-ok").click()
            page.wait_for_function("JSON.parse(localStorage.getItem('sm-stats')||'[]').length===8")
            page.goto(base+"/#analytics")
            expect(page.locator("#s-analytics")).to_be_visible()
            saved=page.evaluate("localStorage.getItem('sm-stats')")
            page.get_by_role("button",name="Custom dates",exact=True).click()
            dates=page.get_by_role("dialog",name="Custom dates")
            dates.get_by_label("Report start").fill("2026-06-08")
            dates.get_by_label("Report end").fill("2026-06-12")
            dates.get_by_role("button",name="Apply dates").click()
            scope=page.locator("#a-scope")
            scope.select_option("choose-accounts")
            picker=page.get_by_role("dialog",name="Choose report accounts")
            search=picker.get_by_role("searchbox",name="Find accounts")
            # Reopen before the queued close event fires.
            picker.evaluate("""dialog => {
              dialog.close();
              const scope=document.querySelector('#a-scope');
              scope.value='choose-accounts';
              scope.dispatchEvent(new Event('change', {bubbles:true}));
            }""")
            expect(search).to_be_focused()
            assert picker.evaluate("el=>el.scrollWidth<=el.clientWidth")
            search.fill("Instagram")
            ig=picker.get_by_role("checkbox",name="Instagram — @subset-fixture",exact=True)
            ig.press("Space")
            expect(ig).to_be_checked()
            search.fill("Threads")
            th=picker.get_by_role("checkbox",name="Threads — @subset-fixture",exact=True)
            th.check()
            expect(picker.get_by_role("status")).to_have_text("2 of 10 selected")
            search.press("Enter")
            expect(picker).to_be_visible()
            expect(picker.get_by_role("status")).to_have_text("2 of 10 selected")
            search.fill("")
            if width==1440 and os.getenv("MULTI_ACCOUNTS_SCREENSHOT"):
                page.screenshot(path=os.environ["MULTI_ACCOUNTS_SCREENSHOT"])
            picker.get_by_role("button",name="Apply selection").click()
            expect(scope).to_be_focused()
            expect(scope).to_have_value("selected-accounts")
            expect(page.locator("#an-evidence")).to_contain_text("2 selected accounts")
            expect(page.locator("#an-totals .n").first).to_have_text("65")
            expect(page.locator("#an-detail")).to_contain_text("Threads — @subset-fixture")
            expect(page.locator("#an-detail")).to_contain_text("Instagram — @subset-fixture")
            expect(page.locator("#an-detail")).not_to_contain_text("Bluesky")
            expect(page.locator("#stats .item")).to_have_count(3)
            with page.expect_download() as csv_file:
                page.get_by_role("button",name="Export CSV (3)",exact=True).click()
            csv_text=Path(csv_file.value.path()).read_text(encoding="utf-8-sig")
            rows=list(csv.DictReader(io.StringIO(csv_text)))
            assert [(r["date"],r["platform"],r["account"].lstrip("'"),r["followers"],r["reach"])
                    for r in rows]==EXPECTED,rows
            report_button=page.get_by_role("button",name="Preview report",exact=True)
            report_button.click()
            report=page.get_by_role("dialog",name="Report preview")
            expect(report).to_contain_text("2 selected accounts")
            expect(report.locator("article tbody tr")).to_have_count(3)
            format_choice=report.get_by_role("combobox",name="Report format")
            for extension,name in FORMATS:
                format_choice.select_option(extension)
                with page.expect_download() as downloaded:
                    with page.expect_response(lambda r:("/api/analytics/export."+extension+"?") in r.url) as api:
                        report.get_by_role("button",name="Download "+name,exact=True).click()
                assert api.value.ok,api.value.status
                params=parse_qs(urlsplit(api.value.url).query)
                assert json.loads(params["accounts"][0])==[
                    ["Instagram","@subset-fixture"],["Threads","@subset-fixture"]
                ] and "account" not in params and len(params["snapshot"][0])==64,params
                downloaded_rows=file_rows(downloaded.value.path(),extension)
                assert downloaded_rows==EXPECTED,(extension,downloaded_rows)
            page.keyboard.press("Escape")
            # This deliberate subset must remain selected if another filter removes every match.
            platform=page.locator("#a-filter")
            platform.select_option("Bluesky")
            expect(scope).to_have_value("selected-accounts")
            expect(page.get_by_role("button",name="Export CSV",exact=True)).to_be_disabled()
            expect(page.locator("#an-evidence")).to_contain_text("No observations in this report.")
            platform.select_option("Instagram")
            expect(page.locator("#stats .item")).to_have_count(2)
            expect(page.locator("#an-totals .n").first).to_have_text("45")
            platform.select_option("")
            expect(page.locator("#stats .item")).to_have_count(3)
            if width==1440:
                old_requests=[]
                def reject_subset(route):
                    old_requests.append(route.request.url)
                    route.fulfill(status=400,content_type="application/json",body='{"error":"Unsupported account selection"}')
                matcher="**/api/analytics/export.md?*"
                page.route(matcher,reject_subset)
                report_button.click()
                report.get_by_role("button",name="Download Markdown",exact=True).click()
                expect(report.get_by_role("status")).to_contain_text("Choose one account, or use local CSV or Print")
                assert len(old_requests)==1 and "accounts=" in old_requests[0]
                page.keyboard.press("Escape")
                page.unroute(matcher,reject_subset)
            scope.select_option("choose-accounts")
            expect(ig).to_be_checked()
            expect(th).to_be_checked()
            th.uncheck()
            page.keyboard.press("Escape")
            expect(scope).to_have_value("selected-accounts")
            scope.select_option("choose-accounts")
            expect(th).to_be_checked()
            th.uncheck()
            picker.get_by_role("button",name="Apply selection").click()
            expect(scope).to_have_value("Instagram|subset-fixture")
            expect(page.locator("#stats .item")).to_have_count(2)
            report_button.click()
            with page.expect_download():
                with page.expect_response(lambda r:"/api/analytics/export.md?" in r.url) as single:
                    report.get_by_role("button",name="Download Markdown",exact=True).click()
            params=parse_qs(urlsplit(single.value.url).query)
            assert single.value.ok and params["account"]==["@subset-fixture"] and "accounts" not in params
            assert saved==page.evaluate("localStorage.getItem('sm-stats')")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert not errors,errors
            print(width,theme,"PASS: exact picks and filters; CSV, Markdown, editable PowerPoint/Excel; legacy single account",flush=True)
            ctx.close()
        browser.close()
finally:
    proc.terminate()
    proc.wait(timeout=5)
