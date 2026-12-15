"""Verify local ad draft and decisions at the UI, without any ad account or outbound request."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8839"
FLOW = ORIGIN + "/#campaigns"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 930}, service_workers="block")
        external = []

        def route(request):
            url = urlsplit(request.request.url)
            if url.netloc != "localhost:8839":
                external.append(url.netloc)
                return request.abort()
            path = ROOT / (url.path.strip("/") or "index.html")
            return request.fulfill(path=path) if path.is_file() else request.fulfill(status=404)

        ctx.route("**/*", route)
        ctx.add_init_script("""
          const write = Storage.prototype.setItem;
          Storage.prototype.setItem = function(key,value){
            if (key === 'sm-campaigns' && window.failCampaignWrite) {
              throw new DOMException('Fixture storage full','QuotaExceededError');
            }
            return write.call(this,key,value);
          };
        """)
        page = ctx.new_page()
        page.set_default_timeout(6000)
        page.goto(FLOW)
        if page.locator("#entry-manual").is_visible():
            page.locator("#entry-manual").click()
            page.goto(FLOW)
        expect(page.get_by_role("heading", name="New ad campaign draft")).to_be_visible()
        expect(page.get_by_text("This planner does not connect ad accounts", exact=False)).to_be_visible()
        name = page.get_by_label("Campaign name")
        status = page.locator("#campaign-save-status")
        save = page.get_by_role("button", name="Save campaign draft")
        name.fill("Synthetic launch plan")
        page.get_by_label("Daily budget cap").fill("25")
        page.get_by_label("Ad headline").fill("Distinct synthetic headline")
        page.evaluate("window.failCampaignWrite = true")
        save.click()
        expect(status).to_contain_text("wasn’t saved")
        expect(name).to_have_value("Synthetic launch plan")
        expect(page.get_by_label("Ad headline")).to_have_value("Distinct synthetic headline")
        assert page.evaluate("localStorage.getItem('sm-campaigns')") is None

        page.evaluate("window.failCampaignWrite = false")
        save.click()
        expect(status).to_contain_text("Campaign draft saved in this browser")
        page.reload()
        card = page.locator("#camp-pane-ads .item").filter(has_text="Synthetic launch plan")
        expect(card).to_contain_text("Distinct synthetic headline")
        card.get_by_role("button", name="Mark for review").click()
        approval = card.get_by_role("button", name="Record local approval")
        approval.click()
        page.locator("#ask-cancel").click()
        expect(approval).to_be_visible()
        page.evaluate("window.failCampaignWrite = true")
        approval.click()
        page.locator("#ask-ok").click()
        expect(status).to_contain_text("wasn’t saved")
        expect(approval).to_be_visible()
        assert page.evaluate("JSON.parse(localStorage.getItem('sm-campaigns'))[0].status") == "pending_approval"

        page.evaluate("window.failCampaignWrite = false")
        approval.click()
        page.locator("#ask-ok").click()
        expect(status).to_contain_text("Nothing was launched")
        page.reload()
        expect(card.get_by_role("button", name="Pause", exact=True)).to_be_visible()

        other = ctx.new_page()
        other.goto(FLOW)
        other.get_by_label("Campaign name").fill("Newer tab draft")
        other.get_by_label("Daily budget cap").fill("40")
        other.get_by_role("button", name="Save campaign draft").click()
        card.get_by_role("button", name="Pause", exact=True).click()
        expect(status).to_contain_text("changed in another tab")
        assert page.evaluate("JSON.parse(localStorage.getItem('sm-campaigns')).map(x=>x.name)") == ["Newer tab draft", "Synthetic launch plan"]

        page.reload()
        card.get_by_role("button", name="Record results").click()
        for value in ("30", "18", "3"):
            page.locator("#ask-input").fill(value)
            page.locator("#ask-ok").click()
        expect(status).to_contain_text("Campaign results saved")
        page.reload()
        expect(card).to_contain_text("CPL: USD 10.00")
        page.evaluate("window.failCampaignWrite = true")
        card.get_by_role("button", name="Delete", exact=True).click()
        page.locator("#ask-ok").click()
        expect(status).to_contain_text("wasn’t saved")
        expect(card).to_be_visible()
        page.evaluate("window.failCampaignWrite = false")
        card.get_by_role("button", name="Pause", exact=True).click()
        expect(status).to_contain_text("Local campaign plan paused")
        page.reload()
        expect(card).to_contain_text("Paused")
        card.get_by_role("button", name="Delete", exact=True).click()
        page.locator("#ask-ok").click()
        expect(status).to_contain_text("Local campaign deleted")
        page.reload()
        expect(card).to_have_count(0)

        page.evaluate("""() => localStorage.setItem('sm-campaigns',JSON.stringify(
            Array.from({length:200},(_,i)=>({id:'seed'+i,name:'Fixture '+i,status:'draft',channel:'Meta Ads',dailyBudget:5,currency:'USD'}))
        ))""")
        page.reload()
        name.fill("Overflow draft kept")
        page.get_by_label("Daily budget cap").fill("5")
        save.click()
        expect(status).to_contain_text("Campaign limit reached")
        expect(name).to_have_value("Overflow draft kept")
        assert page.evaluate("JSON.parse(localStorage.getItem('sm-campaigns')).length") == 200
        assert not external, external
        print(f"{width}px: failed draft/approval, successful reopen, newer-tab recovery, limit preservation, no external requests")
        ctx.close()
    browser.close()
