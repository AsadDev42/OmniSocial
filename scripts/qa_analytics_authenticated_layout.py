"""Exercise responsive Analytics with real local auth/SQLite and synced manual records."""
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile
from urllib.parse import urlsplit
import csv
import json
import os
import subprocess

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HANDLE = "@northstar_creative_collective"
LONG = "Northstar Creative Studio Digital Media and Production"
FIXTURE = r"""
const express = require('./backend/node_modules/express');
const { openDb } = require('./backend/src/db');
const { createApp } = require('./backend/src/app');
const db = openDb(':memory:'), app = express();
app.use(express.static(process.cwd()));
app.use(createApp(db,{jwtSecret:'analytics-layout-ephemeral-fixture'}));
const listener = app.listen(0,'127.0.0.1',async()=>{
  try {
    const base='http://127.0.0.1:'+listener.address().port;
    const email='analytics-layout@example.invalid';
    const result=await fetch(base+'/api/auth/register',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:'Synthetic Analytics',email,password:'analytics-synthetic123'}),
    });
    if(result.status!==201)throw new Error('Synthetic registration failed '+result.status);
    const {user}=await result.json();
    const workspace=db.prepare('SELECT id FROM workspaces WHERE owner_id=?').get(user.id).id;
    const handles=JSON.parse(process.env.ANALYTICS_HANDLES);
    const insert=db.prepare('INSERT INTO stats(user_id,platform,account,date,followers,reach,engagement,posts_count,source) VALUES(?,?,?,?,?,?,?,?,?)');
    for(const [i,platform] of ['Instagram','Facebook Page'].entries()){
      db.prepare("INSERT INTO social_connections(workspace_id,platform,handle,status) VALUES(?,?,?,'connected')").run(workspace,platform,handles[i]);
      for(let day=1;day<=14;day++){
        const date=new Date(Date.now()-day*86400000).toISOString().slice(0,10);
        insert.run(user.id,platform,handles[i],date,960000-i*123000-day*10,1100567,56896,21,'manual');
      }
    }
    console.log('FIXTURE '+JSON.stringify({base,email}));
  } catch(error){console.error(error);process.exit(1);}
});
"""


def read_deck(path):
    ns = {"a": "http://schemas.openxmlformats.org/drawingml/2006/main"}
    with ZipFile(path) as archive:
        assert archive.testzip() is None
        slides = sorted((n for n in archive.namelist() if n.startswith("ppt/slides/slide") and n.endswith(".xml")),
                        key=lambda n: int(Path(n).stem.removeprefix("slide")))
        assert len(slides) > 2, "Expect editable overview and paginated detail slides"
        for rel in (name for name in archive.namelist() if name.endswith(".rels")):
            assert b'TargetMode="External"' not in archive.read(rel)
        roots = [ET.fromstring(archive.read(name)) for name in slides]
    text = lambda root: [x.text or "" for x in root.findall(".//a:t", ns)]
    detail = []
    for root in roots[1:]:
        table = root.find(".//a:tbl", ns)
        assert table is not None, "Each detail slide must have an editable table"
        records = [text(row) for row in table.findall("a:tr", ns)]
        assert records[0] == ["Date","Platform","Account","Followers","Reach","Engagement","Posts","Source"]
        detail.extend(records[1:])
    return text(roots[0]), detail


def read_workbook(path):
    ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with ZipFile(path) as archive:
        assert archive.testzip() is None
        book = ET.fromstring(archive.read("xl/workbook.xml"))
        assert [e.get("name") for e in book.findall("s:sheets/s:sheet",ns)] == ["Overview","Observations"]
        data = ET.fromstring(archive.read("xl/worksheets/sheet2.xml"))
        assert data.find("s:autoFilter",ns).get("ref") == "A1:H15"
        assert data.find("s:sheetViews/s:sheetView/s:pane",ns).get("topLeftCell") == "A2"
        rows = data.findall("s:sheetData/s:row",ns)
        records = []
        for row in rows:
            cells = {}
            for elem in row:
                ref, typ = elem.get("r"), elem.get("t")
                assert elem.find("s:f",ns) is None
                cells[ref[0]] = int(elem.findtext("s:v",namespaces=ns)) if typ=="n" else elem.findtext("s:is/s:t",namespaces=ns)
            records.append([cells.get(col) for col in "ABCDEFGH"])
    assert records[0] == ["Date","Platform","Account","Followers","Reach","Engagement","Posts","Source"]
    return records[1:]

env = {"PATH": os.environ["PATH"], "ANALYTICS_HANDLES": json.dumps([HANDLE, LONG]), "OMNI_QUIET_LOG": "1", "NODE_USE_ENV_PROXY":"0"}
runner = subprocess.Popen(["node","-e",FIXTURE],cwd=ROOT,env=env,stdout=subprocess.PIPE,text=True)
try:
    fixture = next((json.loads(line.removeprefix("FIXTURE ")) for line in runner.stdout if line.startswith("FIXTURE ")),None)
    assert fixture, "The loopback Analytics fixture could not start."
    base = fixture["base"]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
        for width in (320,390,1440):
            for theme in ("dark","light"):
                context = browser.new_context(viewport={"width":width,"height":900},is_mobile=width<400,
                                              has_touch=width<400,service_workers="block",accept_downloads=True)
                context.add_init_script("if(window===window.top){localStorage.setItem('sm-theme-version','2');"
                                        "localStorage.setItem('sm-theme',"+json.dumps(theme)+");}")
                external = []
                def serve(route):
                    if urlsplit(route.request.url).netloc==urlsplit(base).netloc:
                        route.continue_()
                    else:
                        external.append(route.request.url)
                        route.abort()
                context.route("**/*",serve)
                page=context.new_page()
                page.goto(base+"/#settings")
                page.locator("#be-url").fill(base)
                page.locator("#be-email").fill(fixture["email"])
                page.locator("#be-pass").fill("analytics-synthetic123")
                with page.expect_response(lambda r: r.url.endswith("/api/auth/login") and r.request.method=="POST") as login:
                    page.locator("#be-signin-btn").click()
                    if page.locator("#ask-dialog").is_visible():
                        page.locator("#ask-ok").click()
                assert login.value.ok
                download=page.get_by_role("button",name="Download server data",exact=True)
                expect(download).to_have_count(1)
                with page.expect_response(lambda r: urlsplit(r.url).path=="/api/sync" and r.request.method=="GET") as synced:
                    download.click()
                assert synced.value.ok
                expect(page.locator("#ask-msg")).to_contain_text("28 analytics records")
                page.locator("#ask-ok").click()
                page.wait_for_function("JSON.parse(localStorage.getItem('sm-stats') || '[]').length === 28")
                page.goto(base+"/#analytics")
                section=page.locator("#s-analytics")
                expect(section).to_be_visible()
                expect(page.locator("html")).to_have_attribute("data-theme",theme)
                card=section.locator(".an-card").filter(has_text=LONG)
                expect(card).to_contain_text("Manual record")
                card.press("Space")
                expect(card).to_be_focused()
                expect(section.locator("#an-detail")).to_contain_text(LONG)
                expect(section.locator("#an-evidence")).to_contain_text("14 manual records")
                expect(section.locator("#stats .item")).to_have_count(14)
                chart=section.locator("#an-detail .chart")
                chart.scroll_into_view_if_needed()
                geometry=chart.evaluate("""el=>{
                    const cols=[...el.querySelectorAll('.col')];
                    const labels=cols.map(c=>c.querySelector('.v').getBoundingClientRect());
                    const dates=cols.map(c=>c.querySelector('.k').getBoundingClientRect());
                    return {minCol:Math.min(...cols.map(c=>c.getBoundingClientRect().width)),
                        points:labels.length, splitDates:dates.filter(r=>r.height>30).length,
                        overlapping:labels.slice(1).filter((l,i)=>l.left<labels[i].right-1).length,
                        width:el.clientWidth, contents:el.scrollWidth};
                }""")
                assert geometry["points"]==14 and geometry["minCol"]>=32 and not geometry["splitDates"] and not geometry["overlapping"],geometry
                if width<400:
                    assert geometry["contents"]>geometry["width"],geometry
                    chart.focus()
                    expect(chart).to_be_focused()
                    nudge_chart=chart.evaluate("el=>el.scrollLeft")
                    page.keyboard.press("ArrowRight")
                    page.wait_for_function("n=>document.querySelector('#an-detail .chart').scrollLeft>n",arg=nudge_chart)
                with page.expect_download() as result:
                    section.get_by_role("button",name="Export CSV (14)",exact=True).click()
                with Path(result.value.path()).open(encoding="utf-8-sig",newline="") as file:
                    scoped=list(csv.DictReader(file))
                assert [(row["account"],row["followers"],row["source"]) for row in scoped]==[
                    (LONG,str(960000-123000-day*10),"manual") for day in range(1,15)],scoped
                preview=section.get_by_role("button",name="Preview report")
                preview.press("Enter")
                report=page.get_by_role("dialog",name="Report preview")
                expect(report.get_by_role("button",name="Close")).to_be_focused()
                picker=report.get_by_role("combobox",name="Report format",exact=True)
                page.keyboard.press("Tab")
                expect(picker).to_be_focused()
                assert picker.bounding_box()["height"]>=44
                assert report.get_by_role("button",name="Download",exact=False).count()==1
                action=report.get_by_role("button",name="Download Markdown",exact=True)
                expect(action).to_be_visible()
                assert action.bounding_box()["height"]>=44
                assert report.evaluate("el=>el.scrollWidth<=el.clientWidth")
                with page.expect_download() as md:
                    action.press("Enter")
                assert md.value.suggested_filename.endswith(".md")
                document=Path(md.value.path()).read_text(encoding="utf-8")
                assert "Account: "+LONG in document and "Personal server records only" in document
                assert "Instagram" not in document and fixture["email"] not in document
                assert [line for line in document.splitlines() if " | Facebook Page | " in line]==[
                    "| {date} | {platform} | {account} | {followers} | {reach} | {engagement} | {posts} | {source} |".format(**r)
                    for r in scoped],document
                picker.select_option("pptx")
                deck_button=report.get_by_role("button",name="Download PowerPoint",exact=True)
                expect(deck_button).to_be_visible()
                assert deck_button.bounding_box()["height"]>=44
                with page.expect_download() as deck:
                    deck_button.press("Enter")
                assert deck.value.suggested_filename.endswith(".pptx")
                summary,cells=read_deck(deck.value.path())
                assert any(LONG in text for text in summary)
                assert not any("Instagram" in text or fixture["email"] in text for text in summary)
                assert cells==[[r["date"],r["platform"],r["account"],r["followers"],r["reach"],r["engagement"],
                               r["posts"],"Manual record"] for r in scoped],cells
                picker.focus()
                picker.press("End")
                expect(picker).to_have_value("xlsx")
                sheet_button=report.get_by_role("button",name="Download Excel",exact=True)
                assert sheet_button.bounding_box()["height"]>=44
                with page.expect_download() as sheet:
                    sheet_button.press("Enter")
                assert sheet.value.suggested_filename.endswith(".xlsx")
                cells=read_workbook(sheet.value.path())
                number=lambda r,k:int(r[k]) if r[k] else None
                assert cells==[[r["date"],r["platform"],r["account"],number(r,"followers"),number(r,"reach"),
                                number(r,"engagement"),number(r,"posts"),r["source"]] for r in scoped],cells
                workbook_proof=os.getenv("ANALYTICS_XLSX_PROOF")
                if workbook_proof and width==1440 and theme=="light":
                    sheet.value.save_as(workbook_proof)
                proof=os.getenv("ANALYTICS_PPTX_PROOF")
                if proof and width==1440 and theme=="light":
                    deck.value.save_as(proof)
                page.keyboard.press("Escape")
                expect(preview).to_be_focused()
                card.press("Enter")
                expect(card).to_be_focused()
                expect(section.locator("#stats .item")).to_have_count(28)
                dims=page.evaluate("""() => {
                  const s=document.querySelector('#s-analytics'), cmp=s.querySelector('#an-compare');
                  const width=document.documentElement.clientWidth;
                  const outside=[...s.querySelectorAll('*')].filter(el=>{
                    if(el.closest('#an-compare table')||el.closest('.an-detail .chart'))return false;
                    const r=el.getBoundingClientRect();return r.width&&r.right>width+1;
                  }).slice(0,12).map(el=>[el.tagName,el.id,el.className,Math.round(el.getBoundingClientRect().right)]);
                  return {viewport:width,page:document.documentElement.scrollWidth,comparison:cmp.clientWidth,table:cmp.scrollWidth,outside};
                }""")
                print(width,theme,dims,geometry,"Exact CSV 14/14; 28 after reset",flush=True)
                assert dims["page"] <= width and not dims["outside"],dims
                comparison = section.get_by_role("region",name="Compare accounts",exact=True)
                expect(comparison).to_be_visible()
                expect(section.get_by_text("Scroll sideways if more metrics are offscreen.",exact=True)).to_be_visible()
                if width<400:
                    assert dims["table"]>dims["comparison"],dims
                    section.locator(".an-card").last.focus()
                    page.keyboard.press("Tab")
                    expect(comparison).to_be_focused()
                    page.keyboard.press("ArrowRight")
                    shifted=comparison.evaluate("""el => new Promise(resolve => {
                      let attempts=0;
                      const read=()=> el.scrollLeft || ++attempts >= 30
                        ? resolve(el.scrollLeft) : requestAnimationFrame(read);
                      read();
                    })""")
                    assert shifted > 0, "ArrowRight did not scroll the focused comparison region"
                    assert page.evaluate("window.scrollX") == 0
                section.get_by_role("searchbox",name="Search records").fill("Creative Studio")
                expect(section.locator("#stats .item")).to_have_count(14)
                edit=section.locator('#stats [data-act="editStat"]').first
                rect=edit.bounding_box()
                assert rect and 0<=rect["x"]<rect["x"]+rect["width"]<=width
                edit.click()
                expect(section.locator("#a-account")).to_have_value(LONG)
                section.locator("#a-cancel-edit").click()
                with page.expect_download() as result:
                    section.get_by_role("button",name="Export CSV (14)",exact=True).click()
                with Path(result.value.path()).open(encoding="utf-8-sig",newline="") as file:
                    exported=list(csv.DictReader(file))
                assert len(exported)==14 and all(row["account"]==LONG and row["source"]=="manual" for row in exported),exported
                # Only edit a browser copy. A stale report must not silently switch to the server's rows.
                edit.click()
                section.locator("#a-followers").fill("17")
                section.locator('[data-act="addStat"]').click()
                if page.locator("#ask-dialog").is_visible():
                    page.locator("#ask-ok").click()
                expect(section.locator("#stats .item").first).to_contain_text("17 followers")
                preview.click()
                downloads=[]
                page.on("download",lambda file:downloads.append(file.suggested_filename))
                for ext,control in [("md",action),("pptx",deck_button),("xlsx",sheet_button)]:
                    picker.select_option(ext)
                    with page.expect_response(lambda r:urlsplit(r.url).path=="/api/analytics/export."+ext) as rejected:
                        control.click()
                    assert rejected.value.status==409
                    expect(report.get_by_role("status")).to_contain_text("server records differ")
                assert not downloads and not external,(downloads,external)
                print(width,theme,"PASS Excel, Markdown and PowerPoint match 14 CSV rows; all reject stale preview",flush=True)
                context.close()
        browser.close()
finally:
    runner.terminate()
    runner.wait(timeout=10)
