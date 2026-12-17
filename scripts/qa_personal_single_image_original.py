"""Real Compose/Queue byte round trip for one synthetic Personal image; no provider calls."""
import argparse
import base64
from io import BytesIO
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(os.getenv("OMNI_QA_ROOT") or Path(__file__).resolve().parents[1])
CAPTION = "Single image for manual publication"
LIB_CAPTION = "Library original used on a Personal post"
REMOTE_CAPTION = "Unrelated server draft"

SERVER = r"""
const express=require('./backend/node_modules/express');
const {createApp}=require('./backend/src/app');
const {openDb}=require('./backend/src/db');
const db=openDb(':memory:'), app=express();
app.use(express.static(process.cwd()));
app.use(createApp(db,{jwtSecret:'local-qa-only-personal-image',env:{},
  fetchImpl(){throw new Error('Provider requests are forbidden in this fixture');}}));
const server=app.listen(0,'127.0.0.1',async()=>{
  try{
    const base='http://127.0.0.1:'+server.address().port;
    const email='photo-fixture@example.invalid',password='local-image-fixture-641';
    const post=async(route,body,token)=>{
      const r=await fetch(base+route,{method:'POST',headers:{
        'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
        body:JSON.stringify(body)});
      if(!r.ok)throw Error(route+' '+r.status);
      return r.json();
    };
    const account=await post('/api/auth/register',{name:'Local photo fixture',email,password});
    await post('/api/posts',{text:'Unrelated server draft',platform:'Instagram',status:'draft'},account.token);
    console.log('FIXTURE '+JSON.stringify({base,email,password}));
  }catch(e){console.error(e);process.exit(1);}
});
"""
DROP_STORED_RECORD = """asset=>new Promise((done,fail)=>{
  const open=indexedDB.open('omnisocial-media-v1',1);open.onerror=()=>fail(open.error);
  open.onsuccess=()=>{const db=open.result,tx=db.transaction('blobs','readwrite');
    tx.objectStore('blobs').delete(asset);
    tx.oncomplete=()=>{db.close();done();};tx.onerror=()=>{db.close();fail(tx.error);};
  };
})"""

def image(name, colour):
    buf = BytesIO()
    Image.new("RGB", (1440, 960), colour).save(buf, format="JPEG", quality=94)
    return {"name":name,"mimeType":"image/jpeg","buffer":buf.getvalue()}

def stored_post(page,caption):
    return page.evaluate("s=>JSON.parse(localStorage.getItem('sm-posts')||'[]').find(p=>p.text===s)||null",caption)

def card_for(page,caption):
    return page.locator("#posts .item").filter(has_text=caption)

def downloaded(page, locator, *, key=False):
    with page.expect_download() as result:
        (locator.press("Enter") if key else locator.click())
    return result.value.suggested_filename, Path(result.value.path()).read_bytes()

def current_queue(page,base,*captions):
    page.goto(base+"/#queue",wait_until="domcontentloaded")
    page.reload(wait_until="domcontentloaded")
    for caption in captions:
        expect(card_for(page,caption)).to_have_count(1)

def check_original(page,caption,file_data):
    control=card_for(page,caption).get_by_role("button",name="Download original image",exact=True)
    fname,actual=downloaded(page,control,key=True)
    assert fname==file_data["name"] and actual==file_data["buffer"],(fname,len(actual))

def check_preview(page,caption,file_data):
    control=card_for(page,caption).get_by_role("button",name="Download preview",exact=True)
    fname,actual=downloaded(page,control)
    assert fname.endswith("-preview.jpg") and actual!=file_data["buffer"]
    assert Image.open(BytesIO(actual)).size==(720,480)

def check_visible_missing(page,caption,file_data):
    card=card_for(page,caption)
    control=card.get_by_role("button",name="Download original image",exact=True)
    attempts=[]
    record=lambda attempt:attempts.append(attempt)
    page.on("download",record)
    try:
        control.click()
        expect(card.locator("[data-queue-photo-status]")).to_contain_text("Original image unavailable in this browser")
        assert not attempts,"The original action must never download a thumbnail"
    finally:
        page.remove_listener("download",record)
    check_preview(page,caption,file_data)

def drawer_sync(page,base,fixture,file_data):
    def sign_in(trust=False):
        page.goto(base+"/#settings",wait_until="domcontentloaded")
        page.locator("#be-url").fill(base)
        page.locator("#be-email").fill(fixture["email"])
        page.locator("#be-pass").fill(fixture["password"])
        page.get_by_role("button",name="Sign in",exact=True).click()
        if trust:
            expect(page.locator("#ask-msg")).to_contain_text(urlsplit(base).netloc)
            page.locator("#ask-ok").click()
        expect(page.locator("#be-status")).to_contain_text(fixture["email"])
    def sign_out():
        page.get_by_role("button",name="Sign out",exact=True).click()
        expect(page.locator("#be-status")).to_contain_text("Personal records remain on this device")
    sign_in(trust=True)
    pull=page.get_by_role("button",name="Download server data",exact=True)
    expect(pull).to_have_count(1)
    pull.press("Enter")
    expect(page.locator("#ask-msg")).to_contain_text("2 original photo references will be removed")
    expect(page.locator("#ask-msg")).to_contain_text("JSON backups do not carry original files")
    expect(page.locator("#ask-cancel")).to_be_focused()
    page.locator("#ask-cancel").press("Enter")
    assert stored_post(page,LIB_CAPTION)["media_items"] and not stored_post(page,REMOTE_CAPTION)
    # Signed-in Queue still requires a verified connection. Use browser-local
    # mode for physical checks instead of fabricating a provider connection.
    sign_out()
    current_queue(page,base,LIB_CAPTION)
    check_original(page,LIB_CAPTION,file_data)
    sign_in()
    pull.click()
    expect(page.locator("#ask-msg")).to_contain_text("1 personal post")
    page.locator("#ask-ok").click()
    expect(page.locator("#toast")).to_contain_text("Server data applied")
    assert not stored_post(page,LIB_CAPTION) and stored_post(page,REMOTE_CAPTION)["server_id"]
    page.reload(wait_until="domcontentloaded")
    assert stored_post(page,REMOTE_CAPTION)["server_id"]
    print("390px Light: confirmed exact replacement warning, Cancel kept original, then deliberate download imported the unrelated DB post",flush=True)

def run(browser,fixture,width,theme,baseline=False):
    base=fixture["base"]
    c=browser.new_context(viewport={"width":width,"height":900},
          is_mobile=width<700,has_touch=width<700,
          accept_downloads=True)
    same_host=urlsplit(base).netloc
    unexpected,errors=[],[]
    def route(handler):
        u=urlsplit(handler.request.url)
        if u.netloc!=same_host:
            unexpected.append(u.netloc)
            return handler.abort()
        if u.path=="/sw.js":return handler.fulfill(status=404)
        return handler.continue_()
    c.route("**/*",route)
    c.add_init_script("""(theme=>{
      if(window!==window.top)return;
      localStorage.setItem('sm-theme-version','2');localStorage.setItem('sm-theme',theme);
      if(!localStorage.getItem('sm-onboard-manual'))localStorage.setItem('sm-onboard-manual','1');
      if(!localStorage.getItem('sm-accounts-list'))localStorage.setItem('sm-accounts-list',
         JSON.stringify([{name:'Instagram',user:'@fixture_photo'}]));
    })("""+json.dumps(theme)+");")
    p=c.new_page();p.set_default_timeout(7500)
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("dialog",lambda d:d.accept() if d.type=="beforeunload" else d.dismiss())
    p.goto(base+"/#composer",wait_until="domcontentloaded")
    expect(p.locator("html")).to_have_attribute("data-theme",theme)
    p.locator("#p-text").fill(CAPTION)
    p.locator("#p-account").select_option("@fixture_photo")
    p.locator("#p-status").select_option("draft")
    photo=image("original-1440.jpeg","purple")
    p.locator("#p-media-file").set_input_files(photo)
    _,original=downloaded(p,p.locator("#media-download-original"))
    assert original==photo["buffer"]
    p.locator("#add-post-btn").click()
    current_queue(p,base,CAPTION)
    card=card_for(p,CAPTION)
    if baseline:
        _,actual=downloaded(p,card.get_by_role("button",name="Download media",exact=True))
        assert actual!=photo["buffer"] and Image.open(BytesIO(actual)).size==(720,480)
        assert not stored_post(p,CAPTION).get("media_items")
        print(f"{width}px {theme} RED: known 1440px exact upload became only a 720px Queue preview",flush=True)
        c.close()
        return
    assert p.evaluate("document.scrollingElement.scrollWidth===innerWidth")
    expect(card.get_by_role("button",name="Download original image",exact=True)).to_have_count(1)
    expect(card.get_by_role("button",name="Download preview",exact=True)).to_have_count(1)
    check_original(p,CAPTION,photo)
    check_preview(p,CAPTION,photo)
    rec=stored_post(p,CAPTION)["media_items"][0]
    assert rec["storage"] in ("opfs","idb") and rec["mime"]=="image/jpeg" and rec["size"]==len(photo["buffer"])
    assert len(stored_post(p,CAPTION)["media_items"])==1 and stored_post(p,CAPTION)["post_type"]=="post"
    # Real Edit flow: active asset and saved ID must be independent of the text.
    card.get_by_role("button",name="Edit",exact=True).click()
    _,from_edit=downloaded(p,p.locator("#media-download-original"))
    assert from_edit==photo["buffer"]
    revised=CAPTION+" updated"
    p.locator("#p-text").fill(revised)
    p.get_by_role("button",name="Save changes",exact=True).click()
    current_queue(p,base,revised)
    check_original(p,revised,photo)
    assert stored_post(p,revised)["media_items"][0]["assetId"]==rec["assetId"]
    p.evaluate(DROP_STORED_RECORD,rec["assetId"])
    current_queue(p,base,revised)
    check_visible_missing(p,revised,photo)
    # An original used by Queue survives ordinary removal of its Library entry.
    library=image("saved-library-original.jpg","orange")
    p.goto(base+"/#library",wait_until="domcontentloaded")
    p.locator("#lib-upload-input").set_input_files(library)
    tile=p.locator("#lib-media-assets .media-lib-card").filter(has_text=library["name"])
    tile.get_by_role("button",name="Use in Compose",exact=True).click()
    p.locator("#p-text").fill(LIB_CAPTION)
    p.locator("#p-account").select_option("@fixture_photo")
    p.locator("#p-status").select_option("draft")
    p.locator("#add-post-btn").click()
    current_queue(p,base,revised,LIB_CAPTION)
    check_original(p,LIB_CAPTION,library)
    p.goto(base+"/#library",wait_until="domcontentloaded")
    tile.get_by_role("button",name="Delete "+library["name"],exact=True).click()
    p.locator("#ask-ok").click()
    expect(tile).to_have_count(0)
    current_queue(p,base,LIB_CAPTION)
    check_original(p,LIB_CAPTION,library)
    # It is deliberate that JSON only carries the reference and the smaller preview.
    if width==390 and theme=="light":
        p.goto(base+"/#settings",wait_until="domcontentloaded")
        fname,backup=downloaded(p,p.get_by_role("button",name="Export backup",exact=True))
        assert fname.endswith(".json")
        expect(p.locator("#toast")).to_contain_text("not original image files")
        backed=next(row for row in json.loads(backup)["posts"] if row["text"]==LIB_CAPTION)
        assert backed["media_items"][0]["assetId"]==stored_post(p,LIB_CAPTION)["media_items"][0]["assetId"]
        raw_preview=base64.b64decode(backed["media"].split(",",1)[1])
        assert raw_preview!=library["buffer"] and Image.open(BytesIO(raw_preview)).size==(720,480)
        drawer_sync(p,base,fixture,library)
    assert not errors and not unexpected,(errors,unexpected)
    print(f"{width}px {theme} PASS exact direct and Library originals, Edit, honest missing state and named preview",flush=True)
    c.close()

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--width",action="append",type=int)
    parser.add_argument("--theme",action="append",choices=("light","dark"))
    parser.add_argument("--baseline",action="store_true")
    args=parser.parse_args()
    runner=subprocess.Popen(
      ["node","-e",SERVER],cwd=ROOT,env={**os.environ,"OMNI_QUIET_LOG":"1","NODE_USE_ENV_PROXY":"0","NO_PROXY":"*","no_proxy":"*"},
      stdout=subprocess.PIPE,text=True,
    )
    try:
        fixture=next((json.loads(line[8:]) for line in runner.stdout if line.startswith("FIXTURE ")),None)
        assert fixture,"The local SQLite fixture did not start"
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
              args=["--no-sandbox","--disable-dev-shm-usage"])
            for width in args.width or (320,390,768,1440):
                for theme in args.theme or ("light","dark"):
                    run(browser,fixture,width,theme,args.baseline)
            browser.close()
    finally:
        runner.terminate()
        runner.wait(timeout=8)

if __name__=="__main__":
    main()
