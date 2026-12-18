"""Two actual Sites tabs using synthetic browser storage only."""
import os
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture
BASE = "http://sites-stale.test/"

def run(browser,width):
    seed={"sm-sites":[{"id":id,"name":name,"pages":[{"id":"home","title":name,"slug":"home","blocks":[]}]}
                      for id,name in (("primary","Fictional studio"),("other","Fictional funnel"))]}
    ctx,a,act,_,_,traffic,writes = browser_fixture(browser,BASE,width,seed)
    try:
        a.goto(BASE+"#sites")
        if a.locator("#entry-manual").is_visible():
            act(a.locator("#entry-manual"))
        expect(a.locator("#se-page-title")).to_have_value("Fictional studio")
        b=ctx.new_page()
        b.goto(BASE+"#sites")
        def raw(): return b.evaluate("localStorage.getItem('sm-sites')")
        act(a.locator("#site-delete-proj"))
        expect(a.locator("#ask-ok")).to_be_visible()
        b.locator("#se-page-title").fill("Newer studio title")
        latest=raw()
        act(a.locator("#ask-ok"))
        assert raw()==latest,"confirming a stale deletion overwrote the newer project data"
        expect(a.locator("#toast")).to_contain_text("another tab")
        expect(a.locator("#site-project-select")).to_have_value("primary")
        expect(a.locator("#se-page-title")).to_have_value("Fictional studio")
        assert a.evaluate("OmniSites.listProjects().length")==2
        a.locator("#se-page-title").fill("Unsaved old-tab draft")
        expect(a.locator("#toast")).to_contain_text("another tab")
        expect(a.locator("#se-page-title")).to_have_value("Unsaved old-tab draft")
        assert raw()==latest
        a.reload()
        expect(a.locator("#se-page-title")).to_have_value("Newer studio title")
        a.locator("#se-page-title").fill("Saved after reloading")
        b.reload()
        expect(b.locator("#se-page-title")).to_have_value("Saved after reloading")
        assert not traffic and not writes
    finally:
        ctx.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390,1440):
        run(browser,width)
        print(width,"PASS exact stale delete, passive listing, edit and reload/retry",flush=True)
    browser.close()
