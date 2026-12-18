"""Local Sites capacity: additions must never evict existing drafts."""
import os
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

BASE = "http://sites-capacity.test/"
def fixture_page(i, blocks=0):
    return {"id": f"page{i}", "title": f"Fictional page {i}", "slug": f"page-{i}",
            "blocks": [{"id": f"block{j}", "type": "hero", "heading": f"Fictional block {j}"}
                       for j in range(blocks)]}

def run(browser, width, mode):
    other = [{"id": f"site{i}", "name": f"Fixture {i}", "pages": [fixture_page(0)]} for i in range(1,100)]
    active = {"id": "active", "name": "Existing studio", "pages": [fixture_page(i, 60 if i == 0 else 0) for i in range(30)]}
    if mode == "bio":
        active = {"id": "existing-bio", "kind": "bio", "name": "Existing bio", "pages": [fixture_page(0)]}
    ctx, p, act, _, _, traffic, writes = browser_fixture(browser, BASE, width, {"sm-sites": [active, *other]})
    try:
        p.goto(BASE+"#sites")
        l = p.locator
        if l("#entry-manual").is_visible():
            act(l("#entry-manual"))
        current = l("#site-project-select")
        page = l("#site-page-select")
        raw = lambda: p.evaluate("localStorage.getItem('sm-sites')")
        before = raw()
        expected_id = active["id"]
        if mode == "bio":
            act(l("#site-new-project summary"))
            act(l("#site-gen-bio-btn"))
            expect(l("#toast")).to_contain_text("Link in Bio")
            payload = p.evaluate("JSON.parse(localStorage.getItem('sm-sites'))")
            assert len(payload) == 100 and payload[0]["id"] == expected_id
            assert any(b["type"] == "bio-links" for b in payload[0]["pages"][0]["blocks"])
        else:
            act(l("#site-new-project summary"))
            for button in ("#site-new-website","#site-new-funnel","#site-gen-bio-btn"):
                act(l(button))
                assert raw() == before, f"{button} changed the saved collection at capacity"
                expect(l("#toast")).to_contain_text("100 projects")
                expect(current).to_have_value(expected_id)
            act(l("#site-new-project summary"))
            act(l("#site-add-page"))
            expect(l("#toast")).to_contain_text("30 pages")
            expect(page).to_have_value("page0")
            act(l('[data-add-block="hero"]'))
            expect(l("#toast")).to_contain_text("60 blocks")
            assert raw() == before
        p.reload()
        expect(current).to_have_value(expected_id)
        expect(current).to_contain_text("Fixture 99")
        if mode != "bio":
            expect(page).to_have_value("page0")
            expect(page).to_contain_text("Fictional page 29")
            expect(l('[data-blk-idx="59"][data-blk-field="heading"]')).to_have_value("Fictional block 59")
            assert raw() == before
        assert not traffic and not writes
    finally:
        ctx.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390,1440):
        for mode in ("limits","bio"):
            run(browser,width,mode)
            print(width,mode,"PASS",flush=True)
    browser.close()
