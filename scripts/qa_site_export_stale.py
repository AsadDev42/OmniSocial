"""An older tab cannot export a replaced page edit or order."""
import os
from zipfile import ZipFile
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

BASE="http://sites-export-stale.test/"
def pg(id,slug):
    return {"id":id,"title":slug,"slug":slug,"blocks":[{"id":"hero","type":"hero","heading":slug+" original"}]}

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390,1440):
        seed={"sm-sites":[{"id":"site","name":"Fixture","pages":[pg("first","home"),pg("second","offer")]}]}
        ctx,a,act,_,_,traffic,writes=browser_fixture(browser,BASE,width,seed)
        try:
            a.goto(BASE+"#sites")
            l=a.locator
            if l("#entry-manual").is_visible():act(l("#entry-manual"))
            if width != 320:
                l("#site-page-select").select_option("second")
                l("#site-page-select").select_option("first")
            b=ctx.new_page(); b.goto(BASE+"#sites")
            b.locator('[data-blk-idx="0"][data-blk-field="heading"]').fill("Newer saved homepage")
            b.locator("#site-page-select").select_option("second")
            b.locator("#site-page-order summary").click()
            b.locator("#site-move-earlier").click()
            b.locator("#ask-ok").click()
            expect(b.locator("#toast")).to_contain_text("Order saved")
            current=a.evaluate("localStorage.getItem('sm-sites')")
            created=[]
            a.on("download",lambda d:created.append(d.suggested_filename))
            for selector in ("#site-download-btn","#site-download-project"):
                act(l(selector))
                expect(l("#toast")).to_contain_text("Reload before downloading")
                assert not created,created
                expect(l("#site-page-select")).to_have_value("first")
                expect(l('[data-blk-idx="0"][data-blk-field="heading"]')).to_have_value("home original")
                assert a.evaluate("localStorage.getItem('sm-sites')")==current
            a.reload()
            expect(l("#site-page-select")).to_have_value("second" if width == 320 else "first")
            with a.expect_download() as event:act(l("#site-download-project"))
            with ZipFile(event.value.path()) as z:
                assert "offer original" in z.read("index.html").decode()
                assert "Newer saved homepage" in z.read("home.html").decode()
            assert not traffic and not writes
        finally:ctx.close()
        print(width,"PASS stale HTML and ZIP fail closed; reload exports newer order and exact content",flush=True)
    browser.close()
