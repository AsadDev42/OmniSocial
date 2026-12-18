"""Local Accounts → Analytics acceptance. No provider HTTP or actual credentials."""
import json
import os
import re
import subprocess
import time
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
APP = r"""
const express = require('./backend/node_modules/express');
const {openDb} = require('./backend/src/db');
const {createApp} = require('./backend/src/app');
const {signToken} = require('./backend/src/auth');
const db = openDb(':memory:');
const jwtSecret = 'fixture-only-no-network-' + Date.now();
for (const key of ['ANALYTICS_OWNER_USER_ID','ANALYTICS_API_URL','ANALYTICS_API_KEY']) delete process.env[key];
db.exec("INSERT INTO users(id,email,password_hash,name) VALUES(1,'analytics@example.invalid','fixture','Fixture owner');"
  +"INSERT INTO workspaces(id,name,owner_id) VALUES(1,'Measured fixture',1);"
  +"INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(1,1,'analytics@example.invalid','owner','active');"
  +"INSERT INTO social_connections(id,workspace_id,connected_by,status,provider,platform,handle,external_account_id)"
  +" VALUES(1,1,1,'connected','facebook','Facebook Page','@fixture_measured','999001');");
const calls = [];
const app = createApp(db, {
  jwtSecret,
  fetchImpl: async () => {throw Error('External network is disabled in this fixture');},
  adapterResolver: () => ({fetchAccountAnalytics: async (ctx, days) => {
    calls.push([ctx.workspaceId,ctx.connectionId,days]);
    if (ctx.workspaceId !== 1 || ctx.connectionId !== 1 || days !== 30) throw Error('Unexpected fixture scope');
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - 20);
    const prior = new Date(date);
    prior.setUTCDate(prior.getUTCDate() - 20);
    return [{snapshot_date: prior.toISOString().slice(0,10), followers:770},
      {snapshot_date: date.toISOString().slice(0,10), followers:777, reach:0}];
  }}),
});
const hold = new Set(), waiting = new Map();
const fixture = express();
fixture.get('/fixture/hold/:days', (req,res) => {hold.add(req.params.days);res.json({ok:true});});
fixture.get('/fixture/calls', (_req,res) => res.json(calls));
fixture.get('/fixture/reset', (_req,res) => {
  db.exec('DELETE FROM analytics_channel_snapshots');res.json({ok:true});
});
fixture.get('/fixture/pending/:days', (req,res) => res.json((waiting.get(req.params.days) || []).length));
fixture.get('/fixture/release/:days', (req,res) => {
  const days = req.params.days, queue = waiting.get(days) || [];
  hold.delete(days);waiting.delete(days);
  res.json({count:queue.length});
  for (const release of queue) release(req.query.fail === '1');
});
fixture.use((req,res,next) => {
  const days = req.query.period;
  if (req.path !== '/api/analytics/live/channels' || !hold.has(days)) return next();
  if (!waiting.has(days)) waiting.set(days, []);
  waiting.get(days).push(fail => {if (fail) res.status(503).json({error:'Local fixture failure'}); else next();});
});
fixture.use(app);
const server = fixture.listen(0,'127.0.0.1',() => {
  const base = 'http://127.0.0.1:' + server.address().port;
  console.log(JSON.stringify({base, token:signToken({sub:1,email:'analytics@example.invalid'},jwtSecret)}));
});
"""

def browser_page(browser, base, width, token=None):
    touch = width < 760
    ctx = browser.new_context(viewport={"width":width,"height":910}, is_mobile=touch,
                              has_touch=touch, reduced_motion="reduce", service_workers="block")
    outside, api_requests, page_errors = [], [], []
    def serve(route):
        req = route.request
        url = urlsplit(req.url)
        if url.netloc != urlsplit(base).netloc:
            outside.append(url.netloc)
            return route.abort()
        if url.path.startswith("/api/"):
            api_requests.append((req.method,url.path,parse_qs(url.query)))
            return route.continue_()
        file = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
    ctx.route("**/*", serve)
    if token:
        backend = json.dumps({"url":base,"token":token,"email":"analytics@example.invalid"})
        ctx.add_init_script("if(window===top){localStorage.setItem('sm-backend',JSON.stringify("+backend+"));"
                            "localStorage.setItem('sm-workspace-id','1');}")
    page = ctx.new_page()
    def on_error(error):
        msg = str(error)
        # Composer/site preview iframes are opaque-origin and cannot register a worker.
        if not msg.startswith("Failed to read the 'serviceWorker' property from 'Navigator': Service worker is disabled because the context is sandboxed"):
            page_errors.append(msg)
    page.on("pageerror", on_error)
    page.set_default_timeout(5000)
    page.goto(base+"/#accounts")
    expect(page.locator("#s-accounts")).to_be_visible()
    return ctx, page, outside, api_requests, page_errors

def open_analytics(page, width):
    # Analytics appears in the same labelled nav or mobile More drawer.
    if width < 760:
        page.locator("#more-open").tap()
        page.locator('#more-list [data-more-section="analytics"]').tap()
    else:
        page.locator('#nav [data-s="analytics"]').click()
    expect(page.locator("#s-analytics")).to_be_visible()

def local_entry(browser, base, width):
    ctx,page,outside,calls,errors = browser_page(browser,base,width)
    expect(page.locator("#accounts-list")).to_contain_text("No accounts yet")
    page.get_by_role("button",name="Add account",exact=True).click()
    page.locator("#qa-platform").select_option("Instagram")
    page.locator("#qa-handle").fill("@fixture_manual")
    page.get_by_role("button",name="Save account",exact=True).click()
    expect(page.locator("#accounts-list")).to_contain_text("@fixture_manual")
    expect(page.locator("#accounts-list")).to_contain_text("Not connected")
    open_analytics(page,width)
    expect(page.locator("#an-first-record")).to_contain_text("Record numbers yourself")
    refresh = page.get_by_role("button",name="Refresh Personal source")
    refresh.click()
    expect(page.locator("#analytics-refresh-message")).to_contain_text("record metrics manually")
    status=page.locator("#analytics-refresh-status")
    expect(status.get_by_role("button",name="Open settings")).to_be_visible()
    expect(status.get_by_role("button",name="Open connections",include_hidden=True)).to_be_hidden()
    expect(page.locator("#live-analytics-panel")).to_contain_text("Sign in")
    page.get_by_role("link",name="Record metrics",exact=True).click()
    page.locator("#a-platform").select_option("Instagram")
    page.locator("#a-account").select_option("@fixture_manual")
    page.locator("#a-followers").fill("23")
    page.locator("#a-reach").fill("0")
    page.locator('[data-act="addStat"]').click()
    row = page.locator("#stats .item")
    expect(row).to_contain_text("@fixture_manual")
    expect(row).to_contain_text("Manual record")
    expect(row).to_contain_text("23 followers, reach 0, engagement —")
    page.reload()
    expect(row).to_contain_text("Manual record")
    expect(page.locator("#live-analytics-panel .la-kpi-val")).to_have_count(0)
    assert calls == outside == errors == [], (calls,outside,errors)
    print(f"{width}px PASS fresh saved Account → Analytics, manual 23/0/unknown, reload, no network reads",flush=True)
    ctx.close()

def workspace_entry(browser, api, conf, width, baseline):
    base = conf["base"]
    assert api.get(base+"/fixture/reset").ok
    ctx,page,outside,calls,errors = browser_page(browser,base,width,conf["token"])
    owner = page.locator("#accounts-list .item").filter(has_text="@fixture_measured")
    expect(owner).to_contain_text("Connected")
    owner.get_by_role("button",name=re.compile("Connection details")).click()
    expect(page.locator("#connections-title")).to_have_text("Connection details")
    expect(page.locator("#connect-list")).to_contain_text("@fixture_measured")
    page.get_by_role("button",name="Back to accounts",exact=True).click()
    open_analytics(page,width)
    panel = page.locator("#live-analytics-panel")
    follower_kpi = panel.locator(".la-kpi").filter(has_text="Followers")
    follows = follower_kpi.locator(".la-kpi-val")
    delta = follower_kpi.locator(".la-delta")
    reach = panel.locator(".la-kpi").filter(has_text="Reach").locator(".la-kpi-val")
    picker = panel.get_by_label("Select connected channel to sync live metrics")
    expect(picker).to_have_value("1")
    expect(picker.locator("option")).to_have_text("Facebook Page (@fixture_measured)")
    download = panel.get_by_role("button",name="Download workspace CSV")
    if not baseline:
        expect(follows).to_have_text("—")
        expect(download).to_be_disabled()
    with page.expect_response(lambda r:r.url.endswith("/api/analytics/live/channels/1/sync") and r.request.method=="POST") as saved:
        panel.get_by_role("button",name="Sync channel now").click()
    assert saved.value.status == 200 and saved.value.json()["snapshots_saved"] == 2
    assert saved.value.request.post_data_json == {"workspace_id":1,"period":30}
    expect(follows).to_have_text("777")
    expect(reach).to_have_text("0")
    expect(delta).to_have_text(re.compile(r"^\+7"))
    expect(download).to_be_enabled()
    expect(page.locator("#an-first-record")).to_be_visible()
    assert not page.evaluate("localStorage.getItem('sm-stats')"), "Workspace figures must not enter Personal reports"

    def start(period):
        assert api.get(base+f"/fixture/hold/{period}").ok
        with page.expect_request(lambda r:"/api/analytics/live/channels?" in r.url and f"period={period}" in r.url):
            panel.get_by_role("button",name=f"{period}d",exact=True).click()
        expect(panel.get_by_role("button",name=f"{period}d",exact=True)).to_have_attribute("aria-pressed","true")
        expect(download).to_be_disabled()
    def release(period,fail=False):
        for _ in range(25):
            if api.get(base+f"/fixture/pending/{period}").json() == 1:
                break
            time.sleep(.02)
        with page.expect_response(lambda r:"/api/analytics/live/channels?" in r.url and f"period={period}" in r.url):
            count = api.get(base+f"/fixture/release/{period}" + ("?fail=1" if fail else "")).json()["count"]
            assert count == 1,(period,count)

    start(7)
    if baseline:
        expect(follows).to_have_text("777")
        expect(reach).to_have_text("0")
        print(f"{width}px RED 7d selected but old 30d figures 777/0 still rendered during the delayed authorized read",flush=True)
        release(7)
        ctx.close()
        return
    expect(panel.get_by_role("status")).to_contain_text("Loading 7-day workspace metrics")
    expect(follows).to_have_text("—")
    expect(reach).to_have_text("—")
    expect(delta).to_have_text("No prior period")
    start(90)
    expect(panel.get_by_role("status")).to_contain_text("Loading 90-day workspace metrics")
    expect(follows).to_have_text("—")
    release(90)
    expect(follows).to_have_text("777")
    expect(reach).to_have_text("0")
    expect(download).to_be_enabled()
    release(7)
    expect(panel.get_by_role("button",name="90d",exact=True)).to_have_attribute("aria-pressed","true")
    expect(follows).to_have_text("777")
    start(7)
    expect(follows).to_have_text("—")
    release(7,fail=True)
    expect(panel.get_by_role("alert").filter(has_text="channel analytics")).to_contain_text("Choose Reload saved workspace metrics")
    expect(follows).to_have_text("—")
    expect(reach).to_have_text("—")
    expect(download).to_be_disabled()
    with page.expect_response(lambda r:"/api/analytics/live/channels?" in r.url and "period=7" in r.url):
        panel.get_by_role("button",name="Reload saved workspace metrics").click()
    expect(panel.get_by_role("alert").filter(has_text="channel analytics")).to_have_count(0)
    expect(follows).to_have_text("—")
    expect(download).to_be_disabled()
    assert outside == errors == [],(outside,errors)
    assert [path for method,path,_ in calls if method=="POST" and path.startswith("/api/analytics/")] == [
        "/api/analytics/live/channels/1/sync"]
    print(f"{width}px PASS exact workspace source and rapid 30→7→90, late 7 ignored, failed 7 and retry never reuse 90",flush=True)
    ctx.close()

if __name__ == "__main__":
    proc = subprocess.Popen(["node","-e",APP],cwd=ROOT,stdout=subprocess.PIPE,text=True,
                            env=dict(os.environ,OMNI_QUIET_LOG="1",NODE_USE_ENV_PROXY="0"))
    try:
        conf = json.loads(proc.stdout.readline())
        with sync_playwright() as pw:
            api = pw.request.new_context()
            browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],
                                         args=["--no-sandbox","--disable-dev-shm-usage"])
            baseline = os.environ.get("OMNI_ASSERT_BASELINE") == "1"
            for width in (320,390,1440):
                local_entry(browser,conf["base"],width)
                workspace_entry(browser,api,conf,width,baseline)
            assert api.get(conf["base"]+"/fixture/calls").json() == [[1,1,30]] * 3
            browser.close()
    finally:
        proc.terminate()
        proc.wait(timeout=8)
