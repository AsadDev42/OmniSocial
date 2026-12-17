"""Connections button returns to proven Accounts history, not another workspace."""
import json
import os
from pathlib import Path
from urllib.parse import parse_qs,urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
BASE="http://localhost:8997/"
HANDLE="@studio_fixture"
ROWS=[{"name":"Instagram","user":HANDLE},{"name":"LinkedIn Profile","user":HANDLE},
      {"name":"Instagram","user":"@studio_fixture_other"}]
CAPTION="An unsubmitted first caption for the exact studio."
WORKSPACES=[{"id":71,"name":"First workspace","role":"owner"},
            {"id":72,"name":"Second workspace","role":"owner"}]

def setup(browser,width,height,*,hosted=False,no_navigation=False):
    touch=width<760
    ctx=browser.new_context(viewport={"width":width,"height":height},is_mobile=touch,
                            has_touch=touch,service_workers="block",reduced_motion="reduce")
    seed={"sm-onboard-manual":"1","sm-accounts-list":json.dumps(ROWS)}
    if hosted:
        seed["sm-backend"]=json.dumps({"url":BASE.rstrip("/"),"email":"fixture@example.invalid","token":"fixture-read-only"})
        seed["sm-workspace-id"]="71"
    ctx.add_init_script("if(window===top&&location.origin===\"http://localhost:8997\") for(const [k,v] of Object.entries("+json.dumps(seed)+
                        ")) if(localStorage.getItem(k)===null)localStorage.setItem(k,v);")
    if no_navigation:
        ctx.add_init_script('Object.defineProperty(window,"navigation",{value:undefined});')
    traffic=[];errors=[]
    def serve(route):
        req=route.request
        u=urlsplit(req.url)
        if u.netloc!=urlsplit(BASE).netloc or req.method!="GET":
            traffic.append((req.method,req.url));return route.abort()
        if u.path.startswith("/api/"):
            if not hosted:
                traffic.append((req.method,req.url));return route.abort()
            if u.path=="/api/workspaces":
                return route.fulfill(json={"workspaces":WORKSPACES})
            if u.path=="/api/connections":
                scope=int(parse_qs(u.query).get("workspace_id",["71"])[0])
                active={"id":scope*10,"workspace_id":scope,"platform":"Instagram",
                        "handle":HANDLE if scope==71 else "@only_second","status":"connected","provider":"bulkpublish"}
                return route.fulfill(json={"workspace_id":scope,"role":"owner","connections":[active]})
            for w in WORKSPACES:
                if u.path==f'/api/workspaces/{w["id"]}/members':
                    return route.fulfill(json={"workspace":w,"role":"owner","members":[]})
            return route.fulfill(json={"posts":[],"audit":[],"members":[]})
        f=ROOT/(u.path.strip("/") or "index.html")
        return route.fulfill(path=f) if f.is_file() else route.fulfill(status=404)
    ctx.route("**/*",serve)
    p=ctx.new_page()
    def on_error(err):
        # Fixtures disable service workers on an existing opaque-origin preview iframe.
        if not ("serviceWorker" in str(err) and "sandboxed" in str(err)):
            errors.append(str(err))
    p.on("pageerror",on_error)
    p.set_default_timeout(7000)
    return ctx,p,traffic,errors

def hit(el,touch):
    el.tap() if touch else el.click()

def filters(p):
    return [p.locator(x).input_value() for x in ("#acc-search","#acc-group","#acc-conn")]

def select_directory(p,hosted=False):
    expect(p.locator("#s-accounts")).to_be_visible()
    p.locator("#acc-search").fill(HANDLE)
    p.locator("#acc-group").select_option("video")
    p.locator("#acc-conn").select_option("connected" if hosted else "disconnected")

def open_exact(p,touch):
    hit(p.get_by_role("button",name="Connection details for Instagram "+HANDLE,exact=True),touch)
    expect(p.locator("#connections-title")).to_have_text("Connection details")
    expect(p.locator("#s-connect .pagehead .sub")).to_have_text("Instagram · "+HANDLE)
    expect(p.locator("#connect-list .item")).to_have_count(1)

def visible_back(p,touch):
    hit(p.get_by_role("button",name="Back to accounts",exact=True),touch)
    expect(p.locator("#s-accounts")).to_be_visible()
    expect(p.locator("#accounts-title")).to_be_focused()
    expect(p).to_have_url(BASE+"#accounts")

def run(browser,width,height):
    touch=width<760
    ctx,p,traffic,errors=setup(browser,width,height)
    p.goto(BASE+"#composer")
    expect(p.locator("#p-account")).to_have_value(HANDLE)
    p.locator("#p-text").fill(CAPTION)
    if touch:
        hit(p.locator("#more-open"),True)
        hit(p.locator('#more-list [data-more-section="accounts"]'),True)
    else:
        hit(p.locator('#nav [data-s="accounts"]'),False)
    select_directory(p)
    expect(p.locator("#accounts-list .item")).to_have_count(2)
    expected=[HANDLE,"video","disconnected"]
    open_exact(p,touch)
    p.reload()
    expect(p.locator("#connections-title")).to_have_text("Connection details")
    before=p.evaluate("history.length")
    # Dispatch twice in one turn, before the navigation can commit.
    p.locator("#connections-back").evaluate("el=>{el.dispatchEvent(new MouseEvent('click',{bubbles:true}));el.dispatchEvent(new MouseEvent('click',{bubbles:true}));}")
    expect(p).to_have_url(BASE+"#accounts")
    expect(p.locator("#accounts-title")).to_be_focused()
    assert filters(p)==expected,(width,filters(p),p.evaluate("history.state"))
    assert p.evaluate("history.length")==before
    expect(p.locator("#accounts-list .item")).to_have_count(2)
    p.go_back()
    expect(p.locator("#s-composer")).to_be_visible()
    expect(p.locator("#p-text")).to_have_value(CAPTION)
    expect(p.locator("#p-account")).to_have_value(HANDLE)
    assert not p.evaluate("localStorage.getItem('sm-posts')")
    p.go_forward()
    assert filters(p)==expected
    p.go_forward()
    expect(p.locator("#connections-title")).to_have_text("Connection details")
    hit(p.get_by_role("button",name="View all connections",exact=True),touch)
    expect(p.locator("#connections-title")).to_have_text("Connections")
    length=p.evaluate("history.length")
    visible_back(p,touch)
    assert p.evaluate("history.length")==length and filters(p)==["","",""]
    p.go_back()
    expect(p.locator("#connections-title")).to_have_text("Connection details")
    assert traffic==errors==[],(traffic,errors)
    ctx.close()

    ctx,p,traffic,errors=setup(browser,width,height)
    p.goto("about:blank");p.goto(BASE+"#connect");p.reload()
    expect(p.locator("#connections-title")).to_have_text("Connections")
    length=p.evaluate("history.length")
    visible_back(p,touch)
    assert p.evaluate("history.length")==length and filters(p)==["","",""]
    # The actual directory link creates a genuine predecessor on this later visit.
    hit(p.get_by_role("button",name="Manage connections",exact=True),touch)
    expect(p.locator("#connections-title")).to_have_text("Connections")
    length=p.evaluate("history.length")
    visible_back(p,touch)
    assert p.evaluate("history.length")==length
    p.go_forward()
    expect(p.locator("#connections-title")).to_have_text("Connections")
    assert traffic==errors==[],(traffic,errors)
    ctx.close()

    ctx,p,traffic,errors=setup(browser,width,height,hosted=True)
    p.goto(BASE+"#accounts")
    expect(p.locator("#nav-accounts")).to_have_text("1 connected")
    select_directory(p,hosted=True)
    expect(p.locator("#accounts-list .item")).to_have_count(1)
    open_exact(p,touch)
    p.reload()
    expect(p.locator("#connections-title")).to_have_text("Connection details")
    visible_back(p,touch)
    assert filters(p)==[HANDLE,"video","connected"]
    p.go_forward()
    expect(p.locator("#connections-title")).to_have_text("Connection details")
    p.goto(BASE+"#team")
    expect(p.locator("#team-ws-select")).to_have_value("71")
    p.locator("#team-ws-select").select_option("72")
    expect(p.locator("#team-ws-name")).to_contain_text("Second workspace")
    p.go_back()
    expect(p.locator("#connections-title")).to_have_text("Connections")
    expect(p.locator("#connect-list")).to_contain_text("@only_second")
    visible_back(p,touch)
    assert filters(p)==["","",""]
    expect(p.locator("#accounts-list")).to_contain_text("@only_second")
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert traffic==errors==[],(traffic,errors)
    print(f"{width}px PASS exact filter/focus return after reload; one Back to original first draft; sibling/direct stay in app; no old workspace search",flush=True)
    ctx.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox","--disable-dev-shm-usage"])
    for w,h in ((320,568),(390,844),(1440,900)):
        run(b,w,h)
    ctx,p,traffic,errors=setup(b,320,568,no_navigation=True)
    p.goto(BASE+"#accounts")
    select_directory(p)
    open_exact(p,True)
    before=p.evaluate("history.length")
    visible_back(p,True)
    assert p.evaluate("history.length")==before and filters(p)==["","",""]
    assert traffic==errors==[],(traffic,errors)
    print("320px PASS without Navigation API: in-app unfiltered fallback replaces the detail entry",flush=True)
    ctx.close()

    ctx,p,traffic,errors=setup(b,320,568)
    p.goto(BASE+"#accounts")
    select_directory(p)
    open_exact(p,True)
    assert p.evaluate("!!history.state?.omniAccountsBack")
    before=p.evaluate("history.length")
    p.evaluate("""Object.defineProperty(window.navigation,'traverseTo',{value:()=>{
        const failed=Promise.reject(new Error('Simulated local traversal refusal'));
        return {committed:failed,finished:failed};
    }});""")
    visible_back(p,True)
    assert p.evaluate("history.length")==before and filters(p)==["","",""]
    assert traffic==errors==[],(traffic,errors)
    print("320px PASS rejected traversal safely replaces only the current entry",flush=True)
    ctx.close()

    ctx,p,traffic,errors=setup(b,320,568)
    p.goto(BASE+"#accounts")
    select_directory(p)
    open_exact(p,True)
    p.evaluate("""Object.defineProperty(window.navigation,'traverseTo',{value:()=>{
        const failed=new Promise((_,reject)=>{window.fixtureRefuseReturn=()=>reject(new Error('Refused after another navigation'));});
        return {committed:failed,finished:failed};
    }});""")
    hit(p.locator("#connections-back"),True)
    expect(p.locator("#connections-back")).to_be_disabled()
    hit(p.locator('#bottomnav [data-s="dashboard"]'),True)
    expect(p.locator("#s-dashboard")).to_be_visible()
    p.evaluate("fixtureRefuseReturn()")
    expect(p.locator("#connections-back")).to_be_enabled()
    expect(p).to_have_url(BASE+"#dashboard")
    expect(p.locator("#s-dashboard")).to_be_visible()
    assert traffic==errors==[],(traffic,errors)
    print("320px PASS later rejection does not replace the Overview the user opened while waiting",flush=True)
    ctx.close()
    b.close()
