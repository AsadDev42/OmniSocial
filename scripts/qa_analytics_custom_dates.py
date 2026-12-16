"""Analytics custom current and comparison periods against disposable signed-in data."""
import csv
import io
import json
import os
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = r"""
const express=require('./backend/node_modules/express');
const {openDb}=require('./backend/src/db');
const {createApp}=require('./backend/src/app');
const db=openDb(':memory:'), app=express();
app.use(express.static(process.cwd()));
app.use(createApp(db,{jwtSecret:'analytics-dates-local-test',fetchImpl:async()=>{throw Error('Provider request disallowed');}}));
const server=app.listen(0,'127.0.0.1',async()=>{
  try {
    const base='http://127.0.0.1:'+server.address().port,email='scoped-dates@example.invalid';
    const reply=await fetch(base+'/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({email,password:'local-analytics-dates-123'})});
    if(reply.status!==201)throw Error('Test registration failed');
    const {user}=await reply.json();
    const workspace=db.prepare('SELECT id FROM workspaces WHERE owner_id=?').get(user.id);
    db.prepare("INSERT INTO social_connections(workspace_id,provider,platform,handle,status) VALUES(?,'bulkpublish','Instagram','@demo-dates','connected')").run(workspace.id);
    const save=db.prepare('INSERT INTO stats(user_id,date,platform,account,followers,reach,engagement,posts_count,source) VALUES(?,?,?,?,?,?,?,?,?)');
    const add=(day,followers,opts={})=>save.run(user.id,'2026-06-'+String(day).padStart(2,'0'),
      opts.platform??'Instagram',opts.account??'@demo-dates',followers,opts.reach??null,
      opts.engagement??null,opts.posts??null,opts.source??'manual');
    add(1,9001,{reach:9001});  // outside the earlier comparison
    add(3,19,{reach:8,posts:2});
    add(5,9005,{source:'api',reach:9005}); // wrong source in the earlier range
    add(8,28,{posts:1});
    add(12,45,{reach:0,engagement:4,posts:3});
    add(13,9013,{reach:9013}); // after the custom reporting date
    add(12,9901,{account:'@demo-dates-neighbor'});
    add(12,9902,{platform:'Threads'});
    add(12,9903,{account:''});
    add(4,9904,{account:'@demo-dates-neighbor'});
    console.log('FIXTURE '+JSON.stringify({base,email}));
  } catch(err){console.error(err);process.exit(1);}
});
"""
env = {"PATH":os.environ["PATH"], "NODE_USE_ENV_PROXY":"0", "NO_PROXY":"127.0.0.1", "OMNI_QUIET_LOG":"1"}
fixture = subprocess.Popen(["node","-e",FIXTURE], cwd=ROOT, env=env, stdout=subprocess.PIPE, text=True)
try:
    config = next((json.loads(line.removeprefix("FIXTURE ")) for line in fixture.stdout if line.startswith("FIXTURE ")),None)
    assert config, "Local API did not start"
    base = config["base"]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                     args=["--no-sandbox","--disable-dev-shm-usage","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"])
        for width, theme in [(320,"dark"),(390,"light"),(1440,"dark")]:
            context = browser.new_context(viewport={"width":width,"height":900}, color_scheme=theme,
                                          is_mobile=width<400, has_touch=width<400,
                                          accept_downloads=True)
            context.set_default_timeout(5000)
            external = []
            def serve(route):
                if urlsplit(route.request.url).netloc == urlsplit(base).netloc:
                    return route.continue_()
                external.append(route.request.url)
                route.abort()
            context.route("**/*",serve)
            page = context.new_page()
            page.on("pageerror",lambda error:external.append(str(error)))
            page.clock.set_fixed_time(datetime(2026,6,20,12,tzinfo=timezone.utc))
            page.goto(base+"/#settings")
            page.locator("#be-url").fill(base)
            page.locator("#be-email").fill(config["email"])
            page.locator("#be-pass").fill("local-analytics-dates-123")
            with page.expect_response(lambda r:r.url.endswith("/api/auth/login") and r.request.method=="POST") as auth:
                page.locator("#be-signin-btn").click()
                if page.locator("#ask-dialog").is_visible():
                    page.locator("#ask-ok").click()
            assert auth.value.ok
            with page.expect_response(lambda r:urlsplit(r.url).path=="/api/sync" and r.request.method=="GET") as sync:
                page.get_by_role("button",name="Download server data",exact=True).click()
            assert sync.value.ok
            expect(page.locator("#ask-msg")).to_contain_text("10 analytics records")
            page.locator("#ask-ok").click()
            page.wait_for_function("JSON.parse(localStorage.getItem('sm-stats')||'[]').length===10")
            page.goto(base+"/#analytics")
            stored = page.evaluate("localStorage.getItem('sm-stats')")
            scope = page.locator("#a-scope")
            scope.select_option("Instagram|demo-dates")
            totals,detail = page.locator("#an-totals .n").first, page.locator("#an-detail")
            expect(totals).to_have_text("9,013")
            button = page.get_by_role("button",name="Custom dates",exact=True)
            expect(button).to_have_attribute("aria-pressed","false")
            button.press("Enter")
            dialog = page.get_by_role("dialog",name="Custom dates")
            report_start,report_end = dialog.get_by_label("Report start"),dialog.get_by_label("Report end")
            compare_start,compare_end = dialog.get_by_label("Comparison start"),dialog.get_by_label("Comparison end")
            expect(report_start).to_be_focused()
            assert all(x.bounding_box()["height"]>=44 for x in [report_start,report_end,compare_start,compare_end])
            assert dialog.evaluate("x=>x.scrollWidth<=x.clientWidth")
            if width==1440 and os.getenv("ANALYTICS_DATES_SCREENSHOT"):
                page.screenshot(path=os.environ["ANALYTICS_DATES_SCREENSHOT"])
            apply_button=dialog.get_by_role("button",name="Apply dates")
            report_start.fill("2026-06-08")
            report_end.fill("2026-06-21")
            apply_button.click()
            expect(dialog.get_by_role("alert")).to_have_text("Choose a report end date no later than today.")
            expect(report_end).to_be_focused()
            report_end.fill("2026-06-12")
            compare_start.fill("2026-06-02")
            apply_button.click()
            expect(dialog.get_by_role("alert")).to_have_text("Enter both comparison dates or leave both blank.")
            compare_end.fill("2026-06-08")
            apply_button.click()
            expect(dialog.get_by_role("alert")).to_have_text("Comparison must end before the report starts.")
            expect(compare_end).to_be_focused()
            expect(totals).to_have_text("9,013")
            compare_end.fill("2026-06-05")
            apply_button.click()
            expect(button).to_be_focused()
            expect(button).to_have_attribute("aria-pressed","true")
            expect(page.locator("#an-evidence")).to_contain_text("2026-06-08 to 2026-06-12")
            expect(totals).to_have_text("45")
            expect(detail.locator(".chart .v")).to_have_text(["28","45"])
            expect(detail.locator(".an-prior-period")).to_contain_text("Compare with 2026-06-02 to 2026-06-05")
            expect(detail).to_contain_text("2026-06-12 vs 2026-06-03 · Manual record")
            expect(detail).to_contain_text("Followers: 45 vs 19 · +26 change")
            expect(detail).to_contain_text("Reach: 0 vs 8")
            expect(detail).not_to_contain_text("9,005")
            with page.expect_download() as downloaded:
                page.get_by_role("button",name="Export CSV (2)",exact=True).click()
            assert "2026-06-08-to-2026-06-12" in downloaded.value.suggested_filename
            data = Path(downloaded.value.path()).read_text(encoding="utf-8-sig")
            rows = list(csv.DictReader(io.StringIO(data)))
            assert [(r["date"],r["platform"],r["account"],r["followers"],r["reach"]) for r in rows]==[
                ("2026-06-12","Instagram","'@demo-dates","45","0"),
                ("2026-06-08","Instagram","'@demo-dates","28",""),
            ],rows
            page.get_by_role("button",name="Preview report",exact=True).click()
            report=page.get_by_role("dialog",name="Report preview")
            expect(report).to_contain_text("2026-06-08 to 2026-06-12")
            expect(report).to_contain_text("2 observations")
            expect(report).not_to_contain_text("2026-06-03")
            expect(report.locator("article tbody tr")).to_have_count(2)
            with page.expect_download() as md:
                with page.expect_response(lambda r:"/api/analytics/export.md?" in r.url) as api:
                    report.get_by_role("button",name="Download Markdown",exact=True).click()
            assert api.value.ok
            assert md.value.suggested_filename=="omnisocial-analytics-2026-06-08-to-2026-06-12.md"
            query=parse_qs(urlsplit(api.value.url).query)
            assert {k:query[k] for k in ("from","to","platform","account")}=={
                "from":["2026-06-08"],"to":["2026-06-12"],"platform":["Instagram"],"account":["@demo-dates"]
            },query
            assert len(query["snapshot"][0])==64
            document=Path(md.value.path()).read_text(encoding="utf-8")
            assert document.split("\n").count("| 2026-06-12 | Instagram | @demo-dates | 45 | 0 | 4 | 3 | manual |")==1
            assert "| 2026-06-08 | Instagram | @demo-dates | 28 |" in document
            assert not any(needle in document for needle in ["2026-06-03","2026-06-13","Threads","neighbor",config["email"]])
            page.keyboard.press("Escape")
            scope.select_option("")
            expect(page.locator("#an-evidence")).to_contain_text("Choose one account or platform total")
            scope.select_option("Instagram|demo-dates")
            button.click()
            expect(report_start).to_have_value("2026-06-08")
            expect(compare_end).to_have_value("2026-06-05")
            report_end.fill("2026-06-10")
            page.keyboard.press("Escape")
            expect(button).to_be_focused()
            expect(totals).to_have_text("45")
            button.click()
            report_start.fill("2026-06-16")
            report_end.fill("2026-06-16")
            compare_start.fill("")
            compare_end.fill("")
            apply_button.click()
            expect(page.get_by_role("button",name="Export CSV",exact=True)).to_be_disabled()
            expect(page.locator("#an-evidence")).to_contain_text("No observations in this report.")
            page.locator('[data-range="30"]').click()
            expect(button).to_have_attribute("aria-pressed","false")
            expect(totals).to_have_text("9,013")
            assert stored==page.evaluate("localStorage.getItem('sm-stats')")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert not external,external
            print(width,theme,"PASS: historical totals and two-file parity, window and source boundaries, validation/cancel/focus, no writes or external requests",flush=True)
            context.close()
        browser.close()
finally:
    fixture.terminate()
    fixture.wait(timeout=5)
