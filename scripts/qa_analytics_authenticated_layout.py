"""Exercise responsive Analytics with real local auth/SQLite and synced manual records."""
from pathlib import Path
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
    const {user,token}=await result.json();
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
    console.log('FIXTURE '+JSON.stringify({base,email,token,workspace}));
  } catch(error){console.error(error);process.exit(1);}
});
"""

env = {**os.environ, "ANALYTICS_HANDLES": json.dumps([HANDLE, LONG]), "OMNI_QUIET_LOG": "1", "NODE_USE_ENV_PROXY":"0"}
runner = subprocess.Popen(["node","-e",FIXTURE],cwd=ROOT,env=env,stdout=subprocess.PIPE,text=True)
try:
    fixture = next((json.loads(line.removeprefix("FIXTURE ")) for line in runner.stdout if line.startswith("FIXTURE ")),None)
    assert fixture, "The loopback Analytics fixture could not start."
    base = fixture["base"]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage"])
        for width in (320,390,1440):
            for theme in ("dark","light"):
                context = browser.new_context(viewport={"width":width,"height":900},service_workers="block",accept_downloads=True)
                auth = {key:fixture[key] for key in ("email","token")} | {"url":base}
                context.add_init_script("localStorage.setItem('sm-backend',"+json.dumps(json.dumps(auth))+");"
                                        "localStorage.setItem('sm-workspace-id',"+json.dumps(str(fixture["workspace"]))+");"
                                        "localStorage.setItem('sm-theme',"+json.dumps(theme)+");")
                context.route("**/*",lambda route:route.continue_() if urlsplit(route.request.url).netloc==urlsplit(base).netloc else route.abort())
                page=context.new_page()
                page.goto(base+"/#settings")
                download=page.get_by_role("button",name="Download server data",exact=True)
                expect(download).to_have_count(1)
                download.click()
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
                dims=page.evaluate("""() => {
                  const s=document.querySelector('#s-analytics'), cmp=s.querySelector('#an-compare');
                  const width=document.documentElement.clientWidth;
                  const outside=[...s.querySelectorAll('*')].filter(el=>{
                    if(el.closest('#an-compare table')||el.closest('.an-detail .chart'))return false;
                    const r=el.getBoundingClientRect();return r.width&&r.right>width+1;
                  }).slice(0,12).map(el=>[el.tagName,el.id,el.className,Math.round(el.getBoundingClientRect().right)]);
                  return {viewport:width,page:document.documentElement.scrollWidth,comparison:cmp.clientWidth,table:cmp.scrollWidth,outside};
                }""")
                print(width,theme,dims,flush=True)
                assert dims["page"] <= width and not dims["outside"],dims
                comparison = section.get_by_role("region",name="Platform comparison",exact=True)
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
                context.close()
        browser.close()
finally:
    runner.terminate()
    runner.wait(timeout=10)
