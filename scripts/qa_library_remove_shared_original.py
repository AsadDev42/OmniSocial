"""Normal Library removal must not delete an original now used by Queue or a saved draft."""
import argparse, os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright
from qa_library_capacity_originals import ROOT, BASE, FIRST, SECOND, CAPTION, FILES, READ_BINARY, image

DRAFT,UNKNOWN_QUEUE,UNKNOWN_DRAFT,UNUSED,NEW=("durable-draft.png","unknown-queue.png","unknown-draft.png","bare-original.png","new-in-other-tab.png")
ADDITIONS={name:image(name,color) for name,color in zip((DRAFT,UNKNOWN_QUEUE,UNKNOWN_DRAFT,UNUSED,NEW),("pink","orange","yellow","black","silver"))}
READ_DRAFT="""asset=>new Promise((done,fail)=>{
    const r=indexedDB.open('omnisocial-media-v1',1);r.onerror=()=>fail(r.error);
    r.onsuccess=()=>{const db=r.result,q=db.transaction('drafts','readonly').objectStore('drafts').get('composer-slides');
        q.onsuccess=()=>{done(q.result?.items?.some(m=>m.assetId===asset)===true);db.close();};
        q.onerror=()=>{fail(q.error);db.close();};
    };
})"""

def run(browser,width,theme,baseline):
    c=browser.new_context(viewport={"width":width,"height":940},accept_downloads=True, has_touch=width<400,is_mobile=width<400)
    errors,outside=[],[]
    def route(handler):
        req=handler.request; u=urlsplit(req.url); file=ROOT/(u.path.lstrip("/") or "index.html")
        if u.netloc!=urlsplit(BASE).netloc or req.method!="GET" or u.path.startswith("/api/"):
            outside.append(req.url);return handler.abort()
        return handler.fulfill(path=file) if file.is_file() and u.path!="/sw.js" else handler.fulfill(status=404)
    c.route("**/*",route)
    c.add_init_script(f"""if(window===top){{
        localStorage.setItem('sm-theme-version','2');localStorage.setItem('sm-theme','{theme}');
        if(!localStorage.getItem('sm-onboard-manual'))localStorage.setItem('sm-onboard-manual','1');
        if(!localStorage.getItem('sm-accounts-list'))localStorage.setItem('sm-accounts-list',
           JSON.stringify([{{name:'Instagram',user:'@fixture_media'}}]));
    }}""")
    def new_tab():
        p=c.new_page();p.set_default_timeout(8500)
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.on("dialog",lambda d:d.accept() if d.type=="beforeunload" else d.dismiss())
        p.goto(BASE+"#library",wait_until="domcontentloaded")
        expect(p.locator("html")).to_have_attribute("data-theme",theme)
        return p
    def card(p,name):
        return p.locator("#lib-media-assets .media-lib-card").filter(has_text=name)
    def remove_entry(p,name):
        card(p,name).get_by_role("button",name="Delete "+name,exact=True).click()
        expect(p.locator("#ask-msg")).to_contain_text("Remove")
        expect(p.locator("#ask-cancel")).to_be_focused()
    def exact_queue_bytes(tab):
        tab.reload(wait_until="domcontentloaded");tab.goto(BASE+"#queue")
        options=tab.locator("#posts .item").filter(has_text=CAPTION).locator("details").filter(has_text="Open carousel media")
        options.locator("summary").click()
        if baseline:
            options.get_by_role("button",name="Download slide 1",exact=True).click()
            expect(tab.locator("#toast")).to_contain_text("The original file isn't saved in this browser")
        else:
            for idx,name in enumerate((FIRST,SECOND),1):
                with tab.expect_download() as result:
                    options.get_by_role("button",name=f"Download slide {idx}",exact=True).click()
                assert Path(result.value.path()).read_bytes()==FILES[name]["buffer"]

    older=new_tab()
    older.locator("#lib-upload-input").set_input_files([FILES[FIRST],FILES[SECOND],*[ADDITIONS[n] for n in (DRAFT,UNKNOWN_QUEUE,UNKNOWN_DRAFT,UNUSED)]])
    expect(older.locator("#lib-media-assets .media-lib-card")).to_have_count(6)
    stored=older.evaluate("JSON.parse(localStorage.getItem('sm-media-library'))")
    refs={m["name"]:m["assetId"] for m in stored}
    other=new_tab()
    for name in (FIRST,SECOND): card(other,name).locator("[data-lib-select]").click()
    other.locator("#lib-carousel-to-compose").click()
    expect(other.locator("#s-composer")).to_be_visible()
    other.locator("#p-text").fill(CAPTION);other.locator("#p-account").select_option("@fixture_media")
    other.locator("#p-status").select_option("draft");other.locator("#add-post-btn").click()
    older.wait_for_function("id=>JSON.parse(localStorage.getItem('sm-posts')||'[]').some(p=>p.media_items?.some(x=>x.assetId===id))",arg=refs[FIRST])
    assert older.evaluate("id=>posts.some(p=>p.media_items?.some(x=>x.assetId===id))",refs[FIRST]) is False

    # Already-open confirmation does not make the older Library list authoritative.
    remove_entry(older,FIRST)
    other.goto(BASE+"#library")
    other.locator("#lib-upload-input").set_input_files(ADDITIONS[NEW])
    expect(card(other,NEW)).to_have_count(1)
    older.locator("#ask-ok").click()
    expect(card(older,FIRST)).to_have_count(0)
    if baseline:
        expect(card(older,NEW)).to_have_count(0)
        assert not older.evaluate(READ_BINARY,refs[FIRST])
        exact_queue_bytes(other)
        print(f"{width}px {theme}: old explicit Remove deleted a newly queued original and an unrelated new Library entry",flush=True)
        c.close();return
    expect(card(older,NEW)).to_have_count(1)
    assert older.evaluate(READ_BINARY,refs[FIRST])
    exact_queue_bytes(other)

    # A second tab saves its unsent media in IndexedDB, never making a Queue post.
    other.goto(BASE+"#library")
    card(other,DRAFT).get_by_role("button",name="Use in Compose",exact=True).click()
    expect(other.locator("#s-composer")).to_be_visible()
    other.locator("#p-text").fill("Keep this unsent draft photo")
    other.wait_for_function(READ_DRAFT,arg=refs[DRAFT])
    remove_entry(older,DRAFT)
    older.locator("#ask-ok").click()
    expect(card(older,DRAFT)).to_have_count(0)
    assert older.evaluate(READ_BINARY,refs[DRAFT])
    other.reload(wait_until="domcontentloaded")
    expect(other.locator("#p-text")).to_have_value("Keep this unsent draft photo")
    with other.expect_download() as result:
        other.locator("#media-download-original").click()
    assert Path(result.value.path()).read_bytes()==ADDITIONS[DRAFT]["buffer"]

    # A reference read failure never counts as proof that the original is unused.
    remove_entry(older,UNKNOWN_QUEUE)
    older.evaluate("""()=>{
       window.fixtureStorageRead=Storage.prototype.getItem;
       Storage.prototype.getItem=function(key){if(key==='sm-posts')throw Error('Queue unavailable in fixture');
           return window.fixtureStorageRead.call(this,key);};
    }""")
    older.locator("#ask-ok").click()
    expect(card(older,UNKNOWN_QUEUE)).to_have_count(0)
    assert older.evaluate(READ_BINARY,refs[UNKNOWN_QUEUE])
    older.evaluate("()=>{Storage.prototype.getItem=window.fixtureStorageRead;}")

    remove_entry(older,UNKNOWN_DRAFT)
    older.evaluate("""()=>{
       window.fixtureIDBRead=IDBObjectStore.prototype.get;
       IDBObjectStore.prototype.get=function(key){if(this.name==='drafts'&&key==='composer-slides')throw Error('Draft unavailable in fixture');
           return window.fixtureIDBRead.call(this,key);};
    }""")
    older.locator("#ask-ok").click()
    expect(card(older,UNKNOWN_DRAFT)).to_have_count(0)
    assert older.evaluate(READ_BINARY,refs[UNKNOWN_DRAFT])
    older.evaluate("()=>{IDBObjectStore.prototype.get=window.fixtureIDBRead;}")

    # Ordinary unreferenced removal still reclaims storage; an older modal cannot redo it.
    remove_entry(older,UNUSED)
    other.goto(BASE+"#library")
    remove_entry(other,UNUSED);other.locator("#ask-ok").click()
    expect(card(other,UNUSED)).to_have_count(0)
    assert not other.evaluate(READ_BINARY,refs[UNUSED])
    older.locator("#ask-ok").click()
    expect(older.locator("#toast")).to_contain_text("The Library item changed")
    expect(card(older,NEW)).to_have_count(1)
    assert not errors and not outside,(errors,outside)
    print(f"{width}px {theme} PASS current Queue and unsent-draft originals, concurrent upload, failed reads keep bytes, ordinary cleanup",flush=True)
    c.close()

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--width",type=int)
    parser.add_argument("--expect-baseline",action="store_true")
    args=parser.parse_args()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage","--host-resolver-rules=MAP * ~NOTFOUND"])
        for width in ((args.width,) if args.width else (320,390,768,1440)):
            for theme in ("light","dark"):
                run(b,width,theme,args.expect_baseline)
        b.close()
