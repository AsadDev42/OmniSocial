"""Order local pages with explicit HTML entry change and stable IDs."""
import json
import os
from zipfile import ZipFile
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

BASE="http://site-page-order.test/"
def pg(i,title,slug):
    return {"id": i,"title": title,"slug":slug,"blocks":[{"id":"hero","type":"hero","heading":slug+" content"}]}

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390,1440):
        custom = '<p>Keep <a href="manual-target.html">this custom link</a></p>'
        code_page = {**pg("next","Next","offer"),"mode":"code","customHtml":custom}
        seed={"sm-sites":[{"id":"offer","kind":"funnel","name":"Fixture",
                   "pages":[pg("start","Start","welcome"),code_page,pg("end","Finish","finish")]}]}
        ctx,p,act,_,_,traffic,writes=browser_fixture(browser,BASE,width,seed)
        try:
            p.goto(BASE+"#sites")
            l=p.locator
            if l("#entry-manual").is_visible():act(l("#entry-manual"))
            picker=l("#site-page-select")
            raw=lambda:p.evaluate("localStorage.getItem('sm-sites')")
            act(l("#site-publish-btn"))
            act(l("#site-page-order summary"))
            first=l("#site-move-earlier");later=l("#site-move-later")
            expect(first).to_be_disabled()
            picker.select_option("end")
            expect(later).to_be_disabled()
            act(first)
            expect(picker).to_have_value("end")
            assert [q["id"] for q in json.loads(raw())[0]["pages"]]==["start","end","next"]
            before=raw()
            p.evaluate("""() => {
                window.originalSiteSet = Storage.prototype.setItem;
                Storage.prototype.setItem = function(k,v){
                    if (k === "sm-sites") throw new DOMException("Fixture quota","QuotaExceededError");
                    return window.originalSiteSet.call(this,k,v);
                };
            }""")
            act(later)
            expect(l("#toast")).to_contain_text("Could not save the page order")
            assert raw()==before
            expect(picker).to_have_value("end")
            p.evaluate("() => { Storage.prototype.setItem = window.originalSiteSet; }")
            act(first)
            expect(l("#ask-msg")).to_contain_text("Finish (/finish)")
            expect(l("#ask-msg")).to_contain_text("index.html")
            act(l("#ask-cancel"))
            assert raw()==before
            act(first)
            a=ctx.new_page();a.goto(BASE+"#sites")
            a.locator("#se-proj-name").fill("Newer fixture name")
            saved=raw()
            act(l("#ask-ok"))
            expect(l("#toast")).to_contain_text("another tab")
            assert raw()==saved
            p.reload()
            expect(picker).to_have_value("end")
            act(l("#site-page-order summary"))
            act(first)
            act(l("#ask-ok"))
            expect(picker).to_have_value("end")
            expect(first).to_be_disabled()
            data=json.loads(raw())[0]
            assert [(q["id"],q["slug"]) for q in data["pages"]]==[("end","finish"),("start","welcome"),("next","offer")]
            assert [q["id"] for q in data["versions"][0]["snapshot"]["pages"]]==["start","next","end"]
            p.reload()
            expect(picker).to_have_value("end")
            with p.expect_download() as download:
                act(l("#site-download-project"))
            with ZipFile(download.value.path()) as z:
                assert set(z.namelist())=={"index.html","welcome.html","offer.html","README.txt"}
                index=z.read("index.html").decode()
                assert "finish content" in index and 'href="welcome.html"' in index
                assert custom in z.read("offer.html").decode()
            assert p.evaluate("document.documentElement.scrollWidth===innerWidth")
            assert not traffic and not writes
        finally:ctx.close()
        print(width,"PASS order, entry confirmation, cancel, stale protection, reload and ZIP",flush=True)
    browser.close()
