"""Real Library and Bio Links on a local fictional browser, no publishing."""
from io import BytesIO
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://media-bio-qa.test/"
FIRST = "First portfolio"
SECOND = "Contact studio"
MATERIAL = "Client kit"
NEWER = "Pricing sheet"
URL0 = "https://portfolio.example.invalid/first?edition=1&sort=recent&campaign="+"x"*140
URL1 = "mailto:studio@example.invalid"
URL2 = "https://portfolio.example.invalid/client-kit"
URL3 = "https://portfolio.example.invalid/pricing-2027"
DRAFT = "Keep this exact launch caption in Compose."

def synthetic_image(name, color, size):
    with BytesIO() as out:
        Image.new("RGB",size,color).save(out,format="PNG")
        return {"name":name,"mimeType":"image/png","buffer":out.getvalue()}
BASE_PHOTO = synthetic_image("orange-source.png","orange",(32,23))
NEXT_PHOTO = synthetic_image("teal-source.png","teal",(31,34))


def run(browser,width):
    touch=width<760
    c=browser.new_context(viewport={"width":width,"height":900},has_touch=touch,is_mobile=touch,reduced_motion="reduce")
    foreign,errors=[],[]
    def serve(route):
        req=route.request
        path=urlsplit(req.url).path
        if not req.url.startswith(BASE) or req.method!="GET" or path.startswith("/api/"):
            foreign.append((req.method,req.url))
            return route.abort()
        f=ROOT/(path.strip("/") or "index.html")
        return route.fulfill(path=f) if f.is_file() else route.fulfill(status=404)
    c.route("**/*",serve)
    c.add_init_script("""if (window===top) {
        localStorage.setItem('sm-onboard-manual','1');
        if (localStorage.getItem('sm-accounts-list')===null) localStorage.setItem('sm-accounts-list',
            JSON.stringify([{name:'Instagram',user:'@fictional_studio'}]));
    }""")
    def page():
        p=c.new_page()
        p.set_default_timeout(6000)
        p.on("pageerror",lambda e:errors.append(str(e)))
        return p
    def act(control):
        if touch:
            control.evaluate("(element)=>element.scrollIntoView({block:'center',inline:'center',behavior:'instant'})")
            control.tap()
        else:
            control.press("Enter")
    def goto(p,section):
        p.goto(BASE+"#"+section,wait_until="load")
        expect(p.locator("#s-"+section)).to_be_visible()
    def focus(p,section):
        p.evaluate("(section)=>{location.hash=section}",section)
        expect(p.locator("#s-"+section)).to_be_visible()
    def names(p):
        return [row["name"] for row in records(p)]
    def records(p):
        return p.evaluate("JSON.parse(localStorage.getItem('sm-bio')||'[]')")
    def bio(p,name):
        return p.locator("#bio-list .item").filter(has=p.get_by_text(name,exact=True))
    def add(p,name,url):
        p.locator("#bio-name").fill(name)
        p.locator("#bio-url").fill(url)
        act(p.get_by_role("button",name="Add link",exact=True))
        expect(bio(p,name)).to_be_visible()
    def download(p,button,info):
        with p.expect_download() as download_info:
            act(button)
        assert download_info.value.suggested_filename==info["name"]
        assert Path(download_info.value.path()).read_bytes()==info["buffer"]
    p=page()
    goto(p,"library")
    p.locator("#lib-upload-input").set_input_files([BASE_PHOTO,NEXT_PHOTO])
    cards=p.locator("#lib-media-assets [data-lib-dl]")
    expect(cards).to_have_count(2)
    p.reload(wait_until="load")
    expect(cards).to_have_count(2)
    def by_name(p,info,action):
        return p.locator("#lib-media-assets .media-lib-card").filter(
            has=p.get_by_text(info["name"],exact=True)).locator("[data-lib-"+action+"]")
    download(p,by_name(p,BASE_PHOTO,"dl"),BASE_PHOTO)
    download(p,by_name(p,NEXT_PHOTO,"dl"),NEXT_PHOTO)
    act(by_name(p,BASE_PHOTO,"compose"))
    expect(p.locator("#s-composer")).to_be_visible()
    expect(p.locator("#attached-media")).to_contain_text(BASE_PHOTO["name"])
    p.locator("#p-text").fill(DRAFT)
    focus(p,"library")
    act(by_name(p,NEXT_PHOTO,"compose"))
    expect(p.locator("#ask-msg")).to_contain_text("Replace the current attachment")
    expect(p.locator("#ask-cancel")).to_be_focused()
    act(p.locator("#ask-cancel"))
    expect(p.locator("#s-library")).to_be_visible()
    expect(p.locator("#attached-media")).to_contain_text(BASE_PHOTO["name"])
    act(by_name(p,NEXT_PHOTO,"compose"))
    act(p.locator("#ask-ok"))
    expect(p.locator("#s-composer")).to_be_visible()
    expect(p.locator("#attached-media")).to_contain_text(NEXT_PHOTO["name"])
    p.reload(wait_until="load")
    expect(p.locator("#attached-media")).to_contain_text(NEXT_PHOTO["name"])
    expect(p.locator("#p-text")).to_have_value(DRAFT)
    download(p,p.locator("#media-download-original"),NEXT_PHOTO)
    focus(p,"library")
    download(p,by_name(p,BASE_PHOTO,"dl"),BASE_PHOTO)
    print(width,"PASS two exact Library originals survive reload, cancel preserves old media, replace persists new bytes and caption",flush=True)

    add(p,FIRST,URL0)
    add(p,SECOND,"Studio@Example.INVALID")
    expect(bio(p,FIRST).get_by_role("link")).to_have_attribute("href",URL0)
    expect(bio(p,FIRST).get_by_role("link")).to_have_attribute("rel","noopener noreferrer")
    assert p.evaluate("[innerWidth,document.documentElement.scrollWidth]")==[width,width]
    if touch:
        for control in bio(p,FIRST).get_by_role("button").all():
            bounds=control.bounding_box()
            assert bounds and bounds["height"]>=44 and bounds["width"]>=44
            assert bounds["x"]>=0 and bounds["x"]+bounds["width"]<=width
    expect(p.locator("#bio-name")).to_be_focused()
    expect(bio(p,SECOND).get_by_role("link")).to_have_attribute("href",URL1)
    act(bio(p,SECOND).get_by_role("button",name="Move up"))
    act(bio(p,FIRST).get_by_role("button",name="Delete"))
    expect(bio(p,FIRST)).to_have_count(0)
    act(p.locator("#toast").get_by_role("button",name="Undo"))
    p.reload(wait_until="load")
    expect(bio(p,FIRST)).to_be_visible()
    assert [(b["name"],b["url"]) for b in records(p)]==[(SECOND,URL1),(FIRST,URL0)]
    print(width,"PASS exact Bio href, mailto normalization, reorder and same-tab Undo/reload",flush=True)

    q=page()
    goto(q,"library")
    act(bio(p,FIRST).get_by_role("button",name="Edit"))
    expect(p.locator("#ask-input")).to_be_focused()
    expect(p.locator("#ask-input")).to_have_value(FIRST)
    p.locator("#ask-input").fill("Edited portfolio")
    act(p.locator("#ask-ok"))
    expect(p.locator("#ask-input")).to_have_value(URL0)
    add(q,MATERIAL,URL2)
    act(p.locator("#ask-ok"))
    expect(p.locator("#ask-dialog")).to_be_hidden()
    expect(p.locator("#toast")).to_contain_text("Bio links changed")
    assert records(q)==[{"name":SECOND,"url":URL1,"sort":0},{"name":FIRST,"url":URL0,"sort":1},{"name":MATERIAL,"url":URL2,"sort":2}]
    print(width,"PASS stale Edit refused; exact original and other tab URL preserved",flush=True)
    p.reload(wait_until="load")
    q.reload(wait_until="load")
    act(bio(p,SECOND).get_by_role("button",name="Delete"))
    expect(bio(p,SECOND)).to_have_count(0)
    q.reload(wait_until="load")
    add(q,NEWER,URL3)
    act(p.locator("#toast").get_by_role("button",name="Undo"))
    expect(p.locator("#toast")).to_contain_text("Bio links changed")
    assert [(r["name"],r["url"]) for r in records(q)]==[(FIRST,URL0),(MATERIAL,URL2),(NEWER,URL3)]
    print(width,"PASS stale Undo refused; exact newer URL preserved",flush=True)
    p.reload(wait_until="load")
    act(bio(p,FIRST).get_by_role("button",name="Edit"))
    p.locator("#ask-input").fill("Old browser owner edit")
    act(p.locator("#ask-ok"))
    q.evaluate("localStorage.setItem('sm-local-owner','fixture-new-browser-owner')")
    act(p.locator("#ask-ok"))
    expect(p.locator("#toast")).to_contain_text("Bio links changed")
    assert FIRST in names(q) and "Old browser owner edit" not in names(q)
    print(width,"PASS open Edit declines owner change without writing",flush=True)
    assert not foreign and not errors,(foreign,errors)
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    c.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (390,1440):
        run(browser,width)
    browser.close()
