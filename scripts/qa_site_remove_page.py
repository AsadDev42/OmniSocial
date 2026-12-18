"""Remove exactly one local page, while keeping versions and other drafts intact."""
import json
import os
from zipfile import ZipFile
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

BASE = "http://sites-remove-page.test/"
def draft(id, title, slug):
    return {"id":id,"title":title,"slug":slug,
            "blocks":[{"id":"hero","type":"hero","heading":slug+" content"}]}

def exercise(browser,width):
    seed={"sm-sites":[
        {"id":"a","name":"Studio","kind":"website","pages":[
           draft("home","Home","home"),draft("remove","Same title","page-2"),draft("keep","Same title","page-3")]},
        {"id":"b","name":"Offer","kind":"funnel","pages":[
           draft("first","Opt-in","step-1"),draft("last","Offer","step-2")]}
    ]}
    ctx,a,act,_,_,traffic,writes=browser_fixture(browser,BASE,width,seed)
    try:
        a.goto(BASE+"#sites")
        l=a.locator
        if l("#entry-manual").is_visible():act(l("#entry-manual"))
        picker,projects,remove=l("#site-page-select"),l("#site-project-select"),l("#site-remove-page")
        raw=lambda: a.evaluate("localStorage.getItem('sm-sites')")
        expect(remove).to_have_text("Remove page")
        act(l("#site-publish-btn"))
        picker.select_option("remove")
        before=raw()
        act(remove)
        expect(l("#ask-msg")).to_contain_text("/page-2")
        expect(l("#ask-cancel")).to_be_focused()
        act(l("#ask-cancel"))
        assert raw()==before
        expect(picker).to_have_value("remove")

        # A stale confirmation cannot replay against a more recent tab's project.
        act(remove)
        b=ctx.new_page()
        b.goto(BASE+"#sites")
        b.locator("#site-page-select").select_option("keep")
        b.locator("#se-page-title").fill("Newer sibling")
        changed=raw()
        assert changed!=before
        act(l("#ask-ok"))
        expect(l("#toast")).to_contain_text("another tab")
        assert raw()==changed
        a.reload()
        expect(picker).to_have_value("remove")

        # Failed writes do not change the selection or pretend success.
        a.evaluate("""() => {
            window.originalSet = Storage.prototype.setItem;
            Storage.prototype.setItem = function(k,v){
                if (k==="sm-sites") throw new DOMException("Fixture", "QuotaExceededError");
                return window.originalSet.call(this,k,v);
            };
        }""")
        act(remove)
        act(l("#ask-ok"))
        expect(l("#toast")).to_contain_text("was not removed")
        assert raw()==changed
        expect(picker).to_have_value("remove")
        a.evaluate("() => { Storage.prototype.setItem=window.originalSet; }")

        act(remove)
        act(l("#ask-ok"))
        expect(picker).to_have_value("keep")
        expect(picker).to_be_focused()
        expect(l("#se-page-title")).to_have_value("Newer sibling")
        saved=json.loads(raw())
        assert [p["id"] for p in saved[0]["pages"]]==["home","keep"]
        assert saved[0]["versions"][0]["snapshot"]["pages"][1]["id"]=="remove"
        assert [p["id"] for p in saved[1]["pages"]]==["first","last"]
        a.reload()
        expect(picker).to_have_value("keep")
        with a.expect_download() as event:
            act(l("#site-download-project"))
        with ZipFile(event.value.path()) as archive:
            assert set(archive.namelist())=={"index.html","page-3.html","README.txt"}
            assert "page-2.html" not in archive.read("index.html").decode()
        act(l("#site-add-page"))
        current=json.loads(raw())[0]["pages"]
        assert [p["slug"] for p in current]==["home","page-3","page-4"]
        act(l("[data-ver-restore]").first)
        restored=json.loads(raw())[0]["pages"]
        assert [p["id"] for p in restored]==["home","remove","keep"]

        projects.select_option("b")
        picker.select_option("last")
        expect(remove).to_have_text("Remove step")
        act(remove)
        expect(l("#ask-msg")).to_contain_text("/step-2")
        act(l("#ask-ok"))
        expect(picker).to_have_value("first")
        expect(remove).to_be_disabled()
        a.reload()
        expect(projects).to_have_value("b")
        expect(picker).to_have_value("first")
        expect(remove).to_be_disabled()
        assert a.evaluate("document.documentElement.scrollWidth===innerWidth")
        assert not traffic and not writes
    finally:
        ctx.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390,1440):
        exercise(browser,width)
        print(width,"PASS exact page/step, cancel, stale and failed writes, ZIP, unique slug and version restore",flush=True)
    browser.close()
