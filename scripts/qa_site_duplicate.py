"""Local Sites: exact saved page copy, independent variants and safe failure."""
import json
import os
from zipfile import ZipFile
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

BASE = "http://site-copy.test/"
def block(id, heading, kind="hero", **attrs):
    return {"id":id,"type":kind,"heading":heading,"body":"Fictional content",**attrs}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320, 390, 1440):
        source = {"id":"src","title":"Offer","slug":"offer","seoDesc":"Original summary","leads":4,
                  "blocks":[block("hero","Original A"),block("form","Form","form",formAction="https://example.invalid/receive")],
                  "ab":{"active":"B","variantB":[block("hero-b","Original B"),block("form-b","Form B","form",formAction="mailto:dummy@example.invalid")],
                        "notes":{"A":"A note","B":"B note"},"leads":{"A":4,"B":7}}}
        sibling = {"id":"sibling","title":"Offer","slug":"OFFER COPY","mode":"code",
                   "customHtml":'<p><a href="handwritten.html">Custom</a></p>',"customCss":"p{color:inherit}","customJs":"void 0;"}
        seed = {"sm-sites":[{"id":"main","name":"Fixture","kind":"funnel","pages":[source,sibling]}]}
        ctx,p,act,_,_,traffic,writes = browser_fixture(browser,BASE,width,seed)
        try:
            p.goto(BASE+"#sites")
            l = p.locator
            if l("#entry-manual").is_visible(): act(l("#entry-manual"))
            picker = l("#site-page-select")
            duplicate = p.get_by_role("button",name="Duplicate step",exact=True)
            data = lambda: p.evaluate("JSON.parse(localStorage.getItem('sm-sites'))[0]")
            expect(picker).to_have_value("src")
            act(l("#site-publish-btn"))
            before = data()
            p.evaluate("""() => {
              window.siteSet = Storage.prototype.setItem;
              Storage.prototype.setItem = function(k,v) {
                if(k==='sm-sites') throw new DOMException('Fixture quota','QuotaExceededError');
                return window.siteSet.call(this,k,v);
              };
            }""")
            act(duplicate)
            expect(l("#toast")).to_contain_text("Could not duplicate")
            expect(picker).to_have_value("src")
            assert data() == before
            p.evaluate("() => { Storage.prototype.setItem = window.siteSet; }")
            other = ctx.new_page()
            other.goto(BASE+"#sites")
            other.locator("#se-page-title").fill("Newer offer")
            newer = data()
            act(duplicate)
            expect(l("#toast")).to_contain_text("another tab")
            expect(picker).to_have_value("src")
            assert data() == newer
            p.reload()
            expect(l("#se-page-title")).to_have_value("Newer offer")
            act(duplicate)
            now = data()
            original,copy,other_page = now["pages"]
            assert [original,other_page] == newer["pages"]
            assert now["versions"] == before["versions"]
            assert copy["id"] not in {"src","sibling"} and copy["slug"] == "offer-copy-2"
            assert copy["seoDesc"] == "Original summary" and copy["ab"]["active"] == "B"
            assert copy["leads"] == 0 and copy["ab"]["leads"] == {"A":0,"B":0}
            assert copy["ab"]["notes"] == source["ab"]["notes"]
            original_blocks = original["blocks"] + original["ab"]["variantB"]
            copy_blocks = copy["blocks"] + copy["ab"]["variantB"]
            assert len({b["id"] for b in original_blocks+copy_blocks}) == 8
            assert [b["heading"] for b in copy_blocks] == [b["heading"] for b in original_blocks]
            assert all(b["formAction"] == "" for b in copy_blocks if b["type"]=="form")
            expect(picker).to_have_value(copy["id"])
            l("#se-page-title").fill("Edited copy")
            p.reload()
            expect(l("#se-page-title")).to_have_value("Edited copy")
            assert data()["pages"][0]["title"] == "Newer offer"
            with p.expect_download() as download:
                act(l("#site-download-project"))
            with ZipFile(download.value.path()) as z:
                assert set(z.namelist()) == {"index.html","offer-copy-2.html","offer-copy.html","README.txt"}
                assert b"<title>Newer offer" in z.read("index.html")
                assert b"<title>Edited copy" in z.read("offer-copy-2.html")
                assert b"mailto:dummy@example.invalid" not in z.read("offer-copy-2.html")
            picker.select_option("sibling")
            act(duplicate)
            code = data()["pages"][-1]
            for key in ("mode","customHtml","customCss","customJs"): assert code[key] == sibling[key]
            assert p.evaluate("document.documentElement.scrollWidth===innerWidth")
            p.evaluate("""() => {
                const [proj]=JSON.parse(localStorage.getItem('sm-sites'));
                for (let i=proj.pages.length;i<30;i++) proj.pages.push({id:'extra'+i,slug:'extra'+i});
                localStorage.setItem('sm-sites',JSON.stringify([proj]));
            }""")
            p.reload()
            expect(duplicate).to_be_disabled()
            assert len(data()["pages"]) == 30 and not traffic and not writes
        finally:
            ctx.close()
        print(width,"PASS saved copy, conflict protection, independent variants, custom bytes and ZIP",flush=True)
    browser.close()
