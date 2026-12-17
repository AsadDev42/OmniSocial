"""Originals attached to Queue must survive a full Personal Library."""
import argparse, json, os
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
BASE="http://localhost:8909/"
CAPTION="Carousel keeping exact originals"
FIRST,SECOND,SPARE,EXTRA,DIRECT,SLOW=("first-original.png","next-original.png","unused-original.png","new-upload.png","direct-attachment.png","deferred-upload.png")
def image(name,color):
    with BytesIO() as stream:
        Image.new("RGB",(65,48),color).save(stream,format="PNG")
        return dict(name=name,mimeType="image/png",buffer=stream.getvalue())
FILES={n:image(n,c) for n,c in zip((FIRST,SECOND,SPARE,EXTRA,DIRECT,SLOW),("red","blue","gold","purple","green","cyan"))}
READ_BINARY="""key=>new Promise((done,fail)=>{
    const request=indexedDB.open('omnisocial-media-v1',1);
    request.onerror=()=>fail(request.error);
    request.onsuccess=()=>{const db=request.result, tx=db.transaction('blobs','readonly');
        const row=tx.objectStore('blobs').get(key);
        row.onsuccess=()=>{done(Boolean(row.result));db.close();};
        row.onerror=()=>{fail(row.error);db.close();};
    };
})"""
BINARY_IDS = """()=>new Promise((done,fail)=>{
    const request=indexedDB.open('omnisocial-media-v1',1);
    request.onerror=()=>fail(request.error);
    request.onsuccess=()=>{
        const db=request.result, row=db.transaction('blobs','readonly').objectStore('blobs').getAllKeys();
        row.onsuccess=()=>{done(row.result.sort());db.close();};
        row.onerror=()=>{fail(row.error);db.close();};
    };
})"""
def run(browser,width,theme,baseline):
    ctx=browser.new_context(viewport={"width":width,"height":930},is_mobile=width<400,has_touch=width<400,accept_downloads=True,color_scheme=theme)
    outside,errors=[],[]
    def serve(route):
        req=route.request; u=urlsplit(req.url); path=ROOT/(u.path.lstrip("/") or "index.html")
        if u.netloc!=urlsplit(BASE).netloc or req.method!="GET" or u.path.startswith("/api/"):
            outside.append(req.url); return route.abort()
        return route.fulfill(path=path) if path.is_file() and u.path!="/sw.js" else route.fulfill(status=404)
    ctx.route("**/*",serve)
    ctx.add_init_script(f"""if(window===top){{
        localStorage.setItem('sm-theme-version','2');localStorage.setItem('sm-theme','{theme}');
        if(!localStorage.getItem('sm-onboard-manual'))localStorage.setItem('sm-onboard-manual','1');
        if(!localStorage.getItem('sm-accounts-list'))localStorage.setItem('sm-accounts-list',
            JSON.stringify([{{name:'Instagram',user:'@fixture_media'}}]));
    }}""")
    p=ctx.new_page();p.set_default_timeout(9000)
    p.on("pageerror",lambda err:errors.append(str(err)))
    p.goto(BASE+"#library",wait_until="domcontentloaded")
    expect(p.locator("#s-library")).to_be_visible()
    expect(p.locator("html")).to_have_attribute("data-theme",theme)
    cards=p.locator("#lib-media-assets .media-lib-card")
    upload=p.locator("#lib-upload-input")
    toast=p.locator("#toast")
    library=lambda:p.evaluate("localStorage.getItem('sm-media-library')")
    upload.set_input_files([FILES[n] for n in (FIRST,SECOND,SPARE)])
    expect(cards).to_have_count(3)
    first_id,spare_id=p.evaluate("""names=>names.map(n=>JSON.parse(localStorage.getItem('sm-media-library')).find(r=>r.name===n).assetId)""",[FIRST,SPARE])
    assert p.evaluate(READ_BINARY,first_id) and p.evaluate(READ_BINARY,spare_id)
    for name in (FIRST,SECOND):
        cards.filter(has_text=name).locator("[data-lib-select]").click()
    p.locator("#lib-carousel-to-compose").click()
    expect(p.locator("#s-composer")).to_be_visible()
    expect(p.locator("#carousel-strip [data-slide-select]")).to_have_count(2)
    p.locator("#p-text").fill(CAPTION)
    p.locator("#p-account").select_option("@fixture_media")
    p.locator("#p-status").select_option("draft")
    p.locator("#add-post-btn").click()
    saved=p.evaluate("caption=>JSON.parse(localStorage.getItem('sm-posts')||'[]').find(r=>r.text===caption)",CAPTION)
    assert saved and saved["media_items"][0]["assetId"]==first_id,saved
    p.goto(BASE+"#queue")
    carousel=p.locator("#posts .item").filter(has_text=CAPTION).locator("details").filter(has_text="Open carousel media")
    def show_slides():
        expect(carousel.locator("summary")).to_be_visible()
        if not carousel.evaluate("el=>el.open"): carousel.locator("summary").click()
    def download_originals():
        show_slides()
        for index,name in enumerate((FIRST,SECOND),1):
            with p.expect_download() as result:
                carousel.get_by_role("button",name=f"Download slide {index}",exact=True).click()
            assert result.value.suggested_filename==name
            assert Path(result.value.path()).read_bytes()==FILES[name]["buffer"]
    download_originals()
    # Fill metadata only so the pre-existing originals were made by actual Upload and Compose.
    original_library=p.evaluate("""first=>{
        const key='sm-media-library', real=JSON.parse(localStorage.getItem(key)), old=real.find(r=>r.name===first);
        const fillers=Array.from({length:37},(_,i)=>({id:'fixture-media-'+i,kind:'image',name:'Fixture filler '+i,src:old.src}));
        const value=JSON.stringify([...fillers,...real.filter(r=>r.name!==first),old]);localStorage.setItem(key,value);return value;
    }""",FIRST)
    p.goto(BASE+"#library")
    expect(cards).to_have_count(40)
    p.evaluate("""()=>{
        const write=IDBObjectStore.prototype.put;
        window.fixtureBlobWrites=[];
        IDBObjectStore.prototype.put=function(row,...args){
            if(this.name==='blobs')window.fixtureBlobWrites.push(row.name);
            return write.call(this,row,...args);
        };
    }""")
    upload.set_input_files(FILES[EXTRA])
    if baseline:
        expect(toast).to_contain_text("Saved 1 file")
        expect(cards.filter(has_text=FIRST)).to_have_count(0)
        p.wait_for_function("async id=>!(await ("+READ_BINARY+")(id))",arg=first_id)
        p.reload(wait_until="domcontentloaded");p.goto(BASE+"#queue")
        show_slides()
        carousel.get_by_role("button",name="Download slide 1",exact=True).click()
        expect(toast).to_contain_text("The original file isn't saved in this browser")
        assert not outside and not errors,(outside,errors)
        print(f"{width}px {theme}: full upload silently removed the linked original; failed Queue download reproduced after reload",flush=True)
        ctx.close();return
    expect(toast).to_contain_text("The Library is full")
    assert library()==original_library and p.evaluate(READ_BINARY,first_id)
    assert p.evaluate("window.fixtureBlobWrites")==[]

    # Direct attachment still works, but adding that attachment to a full Library does not evict.
    p.goto(BASE+"#composer")
    p.locator("#p-text").fill("Keep an independent direct attachment")
    p.locator("#p-carousel-files").set_input_files(FILES[DIRECT])
    expect(p.locator("#attached-media")).to_contain_text(DIRECT)
    media=p.locator("#p-media").input_value()
    p.locator("#media-save-lib").click()
    expect(toast).to_contain_text("The Library is full")
    expect(p.locator("#p-text")).to_have_value("Keep an independent direct attachment")
    expect(p.locator("#p-media")).to_have_value(media)
    assert library()==original_library

    # Free one slot explicitly; a two-file batch still fails as a unit.
    p.goto(BASE+"#library")
    cards.filter(has_text=SPARE).get_by_role("button",name="Delete "+SPARE).click()
    p.locator("#ask-ok").click()
    expect(cards).to_have_count(39)
    assert not p.evaluate(READ_BINARY,spare_id) and p.evaluate(READ_BINARY,first_id)
    before_batch=library()
    observed_writes=p.evaluate("window.fixtureBlobWrites")
    upload.set_input_files([FILES[EXTRA],FILES[DIRECT]])
    expect(toast).to_contain_text("room for 1 more item")
    assert library()==before_batch and p.evaluate("window.fixtureBlobWrites")==observed_writes

    # Separate tab claims the only slot while this upload awaits image decoding.
    p.evaluate("""name=>{
        const decode=window.createImageBitmap.bind(window);
        window.createImageBitmap=(input,...args)=>input.name===name
            ? new Promise(resolve=>window.finishCapacityTest=()=>resolve(decode(input,...args)))
            : decode(input,...args);
    }""",SLOW)
    upload.set_input_files(FILES[SLOW])
    p.wait_for_function("typeof window.finishCapacityTest==='function'")
    other=ctx.new_page()
    other.on("pageerror",lambda error:errors.append(str(error)))
    other.goto(BASE+"#library",wait_until="domcontentloaded")
    other.locator("#lib-upload-input").set_input_files(FILES[EXTRA])
    expect(other.locator("#toast")).to_contain_text("Saved 1 file")
    other_cards=other.locator("#lib-media-assets .media-lib-card")
    expect(other_cards).to_have_count(40)
    expect(other_cards.filter(has_text=EXTRA)).to_have_count(1)
    expect(other_cards.filter(has_text=FIRST)).to_have_count(1)
    accepted_library=library()
    accepted_binary_ids=p.evaluate(BINARY_IDS)
    p.evaluate("window.finishCapacityTest()")
    expect(toast).to_contain_text("The Library is full")
    assert library()==accepted_library
    p.wait_for_function("async ids=>JSON.stringify(await ("+BINARY_IDS+")())===ids",
                        arg=json.dumps(accepted_binary_ids,separators=(",",":")))
    assert p.evaluate("window.fixtureBlobWrites").count(SLOW)==1
    assert p.evaluate(READ_BINARY,first_id)
    other.close()
    p.reload(wait_until="domcontentloaded");p.goto(BASE+"#queue")
    download_originals()

    # The already existing explicit removal guard must retain an original referenced by Queue.
    p.goto(BASE+"#library")
    cards.filter(has_text=FIRST).get_by_role("button",name="Delete "+FIRST).click()
    p.locator("#ask-ok").click()
    expect(cards.filter(has_text=FIRST)).to_have_count(0)
    assert p.evaluate(READ_BINARY,first_id)
    p.reload(wait_until="domcontentloaded");p.goto(BASE+"#queue")
    download_originals()
    assert p.evaluate("id=>JSON.parse(localStorage.getItem('sm-posts')).find(x=>x.id===id)",saved["id"])==saved
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth") and not outside and not errors,(outside,errors)
    print(f"{width}px {theme}: both full-Library actions, direct attachment, two-tab last slot, explicit removal and exact original downloads pass",flush=True)
    ctx.close()

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--expect-baseline",action="store_true")
    parser.add_argument("--width",type=int)
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox",
            "--disable-dev-shm-usage","--host-resolver-rules=MAP * ~NOTFOUND"])
        for width in ((args.width,) if args.width else (320,390,768,1440)):
            for theme in ("light","dark"):
                run(browser,width,theme,args.expect_baseline)
        browser.close()
