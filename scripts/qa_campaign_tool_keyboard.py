"""Exercise all mounted Campaigns tabs on touch and keyboard, without API traffic."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
BASE="http://campaign-tools.test/"
IDS=["camp-tab-ads","camp-tab-aidm","camp-tab-mcp","cc-camp-tab-plugs",
     "au-tab-rss","au-tab-webhooks","au-tab-shortlinks","copilot-camp-tab"]
PANELS=dict(zip(IDS,["camp-pane-ads","camp-pane-aidm","camp-pane-mcp","cc-camp-pane-plugs",
                    "au-pane-rss","au-pane-webhooks","au-pane-shortlinks","copilot-camp-pane"]))
DRAFT="Unsubmitted local campaign fixture"

def run(browser,width,height,*,native_only=False):
    touch=width<760
    ctx=browser.new_context(viewport={"width":width,"height":height},is_mobile=touch,
                            has_touch=touch,service_workers="block",reduced_motion="reduce")
    outside,errors=[],[]
    def serve(route):
        req=route.request
        u=urlsplit(req.url)
        if u.netloc!="campaign-tools.test" or u.path.startswith("/api/") or req.method!="GET":
            outside.append((req.method,req.url))
            return route.abort()
        if native_only and u.path in ("/channel-connect.js","/automations-ui.js","/copilot-ui.js"):
            return route.fulfill(body="",content_type="application/javascript")
        f=ROOT/(u.path.strip("/") or "index.html")
        return route.fulfill(path=f) if f.is_file() else route.fulfill(status=404)
    ctx.route("**/*",serve)
    ctx.add_init_script("if(window===top)localStorage.setItem('sm-onboard-manual','1');")
    p=ctx.new_page()
    p.on("pageerror",lambda err:errors.append(str(err)))
    p.set_default_timeout(7000)
    p.goto(BASE)
    if touch:
        p.locator("#more-open").tap()
        p.locator('#more-list [data-more-section="campaigns"]').tap()
    else:
        p.locator("#nav-extra-tools summary").click()
        p.locator('#nav [data-s="campaigns"]').click()

    modes=p.get_by_role("tablist",name="Campaigns and AI modules")
    tabs=modes.get_by_role("tab")
    expected=IDS[:3] if native_only else IDS
    expect(tabs).to_have_count(len(expected))
    for key in expected:
        item=p.locator("#"+key)
        expect(item).to_be_visible()
        expect(item).to_have_attribute("aria-controls",PANELS[key])
    order=tabs.evaluate_all("(els)=>els.map(e=>e.id)")
    visual=tabs.evaluate_all("""els=>els.sort((a,b)=>{
        const x=a.getBoundingClientRect(), y=b.getBoundingClientRect();
        return x.top-y.top || x.left-y.left;
    }).map(e=>e.id)""")
    assert modes.evaluate("""strip=>{
        const r=strip.getBoundingClientRect();
        return strip.scrollWidth <= strip.clientWidth+1 &&
            [...strip.querySelectorAll('[role=tab]')].every(tab=>{
                const t=tab.getBoundingClientRect();
                return t.left>=r.left-1 && t.right<=r.right+1 && t.height>=44;
            });
    }"""), f"{width}px: every tool should be readable before scrolling or selecting a tab"
    assert order[:3]==IDS[:3] and set(order)==set(expected) and order==visual,(order,visual)
    expect(p.locator("#camp-pane-ads")).to_be_visible()
    p.locator("#cm-name").fill(DRAFT)
    p.locator("#cm-headline").fill("An unsubmitted headline")

    def tab(key):
        return p.locator("#"+key)
    def check(key):
        el=tab(key)
        expect(el).to_be_focused()
        expect(el).to_have_attribute("aria-selected","true")
        expect(el).to_have_attribute("tabindex","0")
        expect(modes.get_by_role("tab",selected=True)).to_have_count(1)
        expect(modes.locator('button[tabindex="0"]')).to_have_count(1)
        expect(p.locator("#camp-mounted > [role=tabpanel]:visible")).to_have_count(1)
        expect(p.locator("#"+PANELS[key])).to_be_visible()
        if touch:
            assert el.evaluate("""el=>{
              const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();
              return r.left>=p.left-1&&r.right<=p.right+1;
            }"""),key
        expect(p).to_have_url(BASE+"#campaigns")

    def press(key):
        y=p.evaluate("window.scrollY")
        p.keyboard.press(key)
        assert p.evaluate("window.scrollY")==y,(width,key,y)
    tab(order[0]).focus()
    press("End")
    check(order[-1])
    press("ArrowRight")
    check(order[0])
    press("ArrowLeft")
    check(order[-1])
    press("Home")
    check(order[0])

    for key in order[1:]:
        press("ArrowRight")
        check(key)
    for key in reversed(order[:-1]):
        press("ArrowLeft")
        check(key)

    if native_only:
        expect(p.locator("#cm-name")).to_have_value(DRAFT)
        assert outside==errors==[],(outside,errors)
        print(f"{width}px PASS native-only startup keeps one selected panel and working Home/End/Arrow keys",flush=True)
        ctx.close()
        return

    # Real pointer activation of RSS and keyboard transfers back into each native mode.
    for steps,key in enumerate(IDS[:3]):
        rss=tab("au-tab-rss")
        rss.tap() if touch else rss.click()
        expect(p.locator("#au-pane-rss")).to_be_visible()
        expect(p.locator("#camp-mounted > [role=tabpanel]:visible")).to_have_count(1)
        rss.focus()  # Touch browsers do not consistently keep button focus after a tap.
        press("Home")
        for _ in range(steps):
            press("ArrowRight")
        check(key)
        if key==IDS[0]:
            expect(p.locator("#cm-name")).to_have_value(DRAFT)
            expect(p.locator("#cm-headline")).to_have_value("An unsubmitted headline")

    # Keep the lower Studio controls independent from the top-level tab list.
    for _ in range(len(order)):
        if p.evaluate("document.activeElement.id")=="copilot-camp-tab":
            break
        press("ArrowRight")
    check("copilot-camp-tab")
    studio=p.locator("#copilot-camp-pane")
    sub=studio.get_by_role("tablist").first
    first=sub.get_by_role("tab").first
    first.focus()
    first.press("ArrowRight")
    expect(studio).to_be_visible()
    expect(tab(IDS[-1])).to_have_attribute("aria-selected","true")
    expect(p.locator("#camp-mounted > [role=tabpanel]:visible")).to_have_count(1)

    # Pointer moves from the far-end workbench into another existing extension.
    short=tab("au-tab-shortlinks")
    short.tap() if touch else short.click()
    expect(p.locator("#au-pane-shortlinks")).to_be_visible()
    expect(p.locator("#camp-mounted > [role=tabpanel]:visible")).to_have_count(1)
    expect(modes.get_by_role("tab",selected=True)).to_have_count(1)
    assert p.evaluate("document.documentElement.scrollWidth===innerWidth")
    assert outside==errors==[],(outside,errors)
    print(f"{width}px PASS all 8 tabs, Home/End and both arrow directions, pointer RSS/Shortlinks, one panel, all tabs readable without sideways scrolling, draft/hash retained",flush=True)
    ctx.close()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox","--disable-dev-shm-usage"])
    for width,height in ((320,568),(390,844),(1440,900)):
        run(b,width,height)
    run(b,320,568,native_only=True)
    b.close()
