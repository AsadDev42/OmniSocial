"""Verify that same-handle workspace channels do not replace the chosen Analytics sync target."""
import csv
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
FIXTURE = r"""
const express = require('./backend/node_modules/express');
const {openDb} = require('./backend/src/db');
const {createApp} = require('./backend/src/app');
const {signToken} = require('./backend/src/auth');
const db = openDb(':memory:');
const jwtSecret = 'local-workspace-analytics-selection-fixture';
const calls = [];
db.exec("INSERT INTO users(id,email,password_hash,name) VALUES(1,'channels@example.invalid','fixture','Fixture editor');"
  + "INSERT INTO workspaces(id,name,owner_id) VALUES(1,'Second workspace',1),(2,'First workspace',1);"
  + "INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES"
  + "(1,1,'channels@example.invalid','owner','active'),(2,1,'channels@example.invalid','owner','active');"
  + "INSERT INTO social_connections(id,workspace_id,connected_by,status,provider,platform,handle,external_account_id)"
  + "VALUES(1,1,1,'connected','facebook','Facebook Page','@other-workspace','92001'),"
  + "(2,2,1,'connected','facebook','Facebook Page','@same-handle','92002'),"
  + "(3,2,1,'connected','instagram','Instagram','@same-handle','92003')");
const wrapper = express();
wrapper.get('/fixture/selectable/:state', (req, res) => {
  const state = req.params.state;
  if (state === 'reset') {
    calls.length = 0;
    db.exec("DELETE FROM analytics_channel_snapshots");
  }
  db.prepare("UPDATE social_connections SET status=?,handle=? WHERE id=3")
    .run(state === 'disconnected' ? 'disconnected' : 'connected', state === 'changed' ? '@replacement' : '@same-handle');
  res.json({ok:true});
});
wrapper.get('/fixture/activity', (req, res) => res.json({
  calls,
  saved: db.prepare('SELECT workspace_id,connection_id,followers FROM analytics_channel_snapshots ORDER BY connection_id').all(),
}));
wrapper.use(express.static(process.cwd()));
wrapper.use(createApp(db,{jwtSecret,fetchImpl:async()=>{throw Error('External HTTP forbidden in fixture')},
  adapterResolver:()=>({fetchAccountAnalytics:async ctx=>{
    calls.push([ctx.workspaceId,ctx.connectionId]);
    return [{snapshot_date:new Date().toISOString().slice(0,10),followers:301,reach:0}];
  }})}));
const server=wrapper.listen(0,'127.0.0.1',()=>console.log(JSON.stringify({
  base:'http://127.0.0.1:'+server.address().port,
  token:signToken({sub:1,email:'channels@example.invalid'},jwtSecret),
})));
"""


def has_response(url, workspace, period=None):
    query = parse_qs(urlsplit(url).query)
    return urlsplit(url).path == "/api/analytics/live/channels" and query.get("workspace_id") == [str(workspace)] and (
        period is None or query.get("period") == [str(period)])


def run(browser, cfg, api, width, theme):
    base = cfg["base"]
    assert api.get(base+"/fixture/selectable/reset").ok
    context = browser.new_context(viewport={"width": width, "height": 930},
        color_scheme=theme, is_mobile=width<400, has_touch=width<400, accept_downloads=True)
    outside = []
    def serve(route):
        if urlsplit(route.request.url).netloc != urlsplit(base).netloc:
            outside.append(route.request.url)
            return route.abort()
        if urlsplit(route.request.url).path == "/sw.js":
            return route.fulfill(status=404)
        return route.continue_()
    context.route("**/*", serve)
    context.add_init_script("""if(window===window.top){
        localStorage.setItem('sm-theme-version','2');localStorage.setItem('sm-theme',""" + json.dumps(theme) + """);
        if(!localStorage.getItem('sm-workspace-id'))localStorage.setItem('sm-workspace-id','2');
        if(!localStorage.getItem('sm-backend'))localStorage.setItem('sm-backend',JSON.stringify(""" + json.dumps({
            "url": base, "token": cfg["token"], "email": "channels@example.invalid",
        }) + """));
    }""")
    page = context.new_page()
    page.set_default_timeout(8500)
    page.on("pageerror", lambda error: outside.append(str(error)))
    page.goto(base+"/#analytics", wait_until="domcontentloaded")
    expect(page.locator("html")).to_have_attribute("data-theme", theme)
    panel = page.get_by_role("region", name="Workspace channel analytics")
    selector = panel.get_by_role("combobox",name="Select connected channel to sync live metrics")
    sync = panel.get_by_role("button",name="Sync channel now")
    reload_saved = panel.get_by_role("button",name="Reload saved workspace metrics")
    expect(reload_saved).to_be_enabled()
    expect(selector.get_by_role("option",name="Facebook Page (@same-handle)")).to_have_count(1)
    expect(selector.get_by_role("option",name="Instagram (@same-handle)")).to_have_count(1)
    initial_selection = selector.input_value()
    initial_disabled = sync.is_disabled()
    selector.select_option("3")
    expect(selector).to_have_value("3")
    with page.expect_response(lambda res: has_response(res.url, 2, 7)) as period:
        panel.get_by_role("button",name="7d",exact=True).click()
    assert period.value.ok
    expect(reload_saved).to_be_enabled()
    actual = selector.input_value()
    assert actual == "3", f"period redraw changed the selected Instagram connection from 3 to {actual!r}"
    assert initial_selection == "" and initial_disabled, (initial_selection, initial_disabled)
    with page.expect_response(lambda res: has_response(res.url, 2, 7)) as refresh:
        reload_saved.click()
    assert refresh.value.ok
    expect(reload_saved).to_be_enabled()
    expect(selector).to_have_value("3")
    assert api.get(base+"/fixture/activity").json()=={"calls":[],"saved":[]}

    with page.expect_response(lambda res: res.request.method=="POST" and res.url.endswith("/api/analytics/live/channels/3/sync")) as result:
        sync.click()
    assert result.value.ok and result.value.request.post_data_json=={"workspace_id":2,"period":7}
    confirmed=result.value.json()
    assert confirmed["connection_id"]==3 and confirmed["workspace_id"]==2 and confirmed["snapshots_saved"]==1
    expect(panel.locator(".la-kpi").filter(has_text="Followers").locator(".la-kpi-val")).to_have_text("301")
    expect(sync).to_be_enabled()
    expect(selector).to_have_value("3")
    assert api.get(base+"/fixture/activity").json()=={
        "calls":[[2,3]], "saved":[{"workspace_id":2,"connection_id":3,"followers":301}]
    }

    # A different picker choice is not a provider call or a narrower CSV.
    selector.select_option("2")
    with page.expect_download() as finished:
        panel.get_by_role("button",name="Download workspace CSV").click()
    with open(finished.value.path(),encoding="utf-8-sig",newline="") as handle:
        rows=list(csv.DictReader(handle))
    assert len(rows)==1 and rows[0]["workspace_id"]=="2" and rows[0]["platform"]=="instagram" and rows[0]["followers"]=="301", rows
    assert rows[0]["reach"]=="0" and rows[0]["profile_views"]==""
    selector.select_option("3")

    def refresh_connections(state):
        assert api.get(base+"/fixture/selectable/"+state).ok
        with page.expect_response(lambda res: urlsplit(res.url).path=="/api/connections"
                and parse_qs(urlsplit(res.url).query).get("workspace_id")==["2"]):
            page.evaluate("location.hash = 'connect'")
        page.evaluate("location.hash = 'analytics'")
        expect(panel).to_be_visible()
        expect(reload_saved).to_be_enabled()

    # A same-row rebind (different account label) must not inherit the selection.
    refresh_connections("changed")
    expect(selector.get_by_role("option",name="Instagram (@replacement)")).to_have_count(1)
    expect(selector).to_have_value("")
    expect(sync).to_be_disabled()
    selector.select_option("3")
    expect(sync).to_be_enabled()
    refresh_connections("disconnected")
    expect(selector.get_by_role("option",name="Instagram (@replacement)")).to_have_count(0)
    expect(selector).to_have_value("")
    expect(sync).to_be_disabled()
    assert api.get(base+"/fixture/activity").json()["calls"]==[[2,3]]
    selector.select_option("2")
    expect(sync).to_be_enabled()
    refresh_connections("connected")

    # Switch Team in the actual UI; two-account Analytics comes back unselected.
    for workspace in (1,2):
        page.evaluate("location.hash = 'team'")
        with page.expect_response(lambda res: urlsplit(res.url).path == "/api/connections"
                and parse_qs(urlsplit(res.url).query).get("workspace_id") == [str(workspace)]):
            page.locator("#team-ws-select").select_option(str(workspace))
        page.evaluate("location.hash = 'analytics'")
        expect(panel).to_be_visible()
        expect(reload_saved).to_be_enabled()
        with page.expect_response(lambda res: has_response(res.url, workspace)) as refresh:
            reload_saved.click()
        assert refresh.value.ok
        expect(reload_saved).to_be_enabled()
        if workspace==1:
            expect(selector).to_have_value("1")
            expect(panel.locator(".la-kpi").filter(has_text="Followers").locator(".la-kpi-val")).to_have_text("—")
        else:
            expect(selector).to_have_value("")
            expect(sync).to_be_disabled()
    selector.select_option("3")
    page.reload(wait_until="domcontentloaded")
    expect(reload_saved).to_be_enabled()
    expect(selector.get_by_role("option",name="Instagram (@same-handle)")).to_have_count(1)
    expect(selector).to_have_value("")
    expect(sync).to_be_disabled()
    assert api.get(base+"/fixture/activity").json()["calls"]==[[2,3]]
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not outside, outside
    context.close()
    print(f"{width}px {theme} PASS exact channel and date redraw/reload, saved CSV, rebind/disconnect, workspace switch and page reload",flush=True)


if __name__ == "__main__":
    env = {"PATH":os.environ["PATH"], "OMNI_QUIET_LOG":"1", "NODE_USE_ENV_PROXY":"0",
           "NO_PROXY":"127.0.0.1,localhost"}
    with sync_playwright() as pw:
        api=pw.request.new_context()
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
            args=["--no-sandbox","--disable-dev-shm-usage","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"])
        widths = (int(os.environ["QA_ONLY_WIDTH"]),) if os.getenv("QA_ONLY_WIDTH") else (320,390,768,1440)
        for width in widths:
            for theme in ("light","dark"):
                server = subprocess.Popen(["node","-e",FIXTURE],cwd=ROOT,env=env,stdout=subprocess.PIPE,text=True)
                try:
                    fixture=json.loads(server.stdout.readline())
                    run(browser,fixture,api,width,theme)
                finally:
                    server.terminate()
                    server.wait(timeout=8)
        browser.close()
