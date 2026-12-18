"""Verify exact local campaign draft editing at the UI, without any ad account or outbound request."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8839"
FLOW = ORIGIN + "/#campaigns"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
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
        expect(page.get_by_text("No ad accounts connect", exact=False)).to_be_visible()
        name = page.get_by_label("Campaign name")
        status = page.locator("#campaign-save-status")
        save = page.get_by_role("button", name="Save campaign draft")
        el=page.locator
        old_url="https://old.example.invalid/exact"
        new_url="https://new.example.invalid/campaign"
        for headline, url in [("First exact draft", old_url), ("Second exact draft", "https://second.example.invalid/")]:
            name.fill("Same campaign name")
            page.get_by_label("Daily budget cap").fill("25")
            page.get_by_label("Ad headline").fill(headline)
            page.get_by_label("External landing page").fill(url)
            save.click()
            expect(el("#camp-pane-ads .list")).to_contain_text(headline)
        first=el("#camp-pane-ads .item").filter(has_text="First exact draft")
        second=el("#camp-pane-ads .item").filter(has_text="Second exact draft")
        store=lambda: page.evaluate("JSON.parse(localStorage.getItem('sm-campaigns'))")
        original=store()
        name.fill("Unfinished new campaign")
        first.get_by_role("button",name="Edit draft").click()
        expect(name).to_be_focused()
        target=page.get_by_label("External landing page")
        expect(target).to_have_value(old_url)
        target.fill(new_url)
        page.get_by_role("button",name="Cancel edit").click()
        expect(name).to_have_value("Unfinished new campaign")
        expect(first.get_by_role("button",name="Edit draft")).to_be_focused()
        assert store()==original

        first.get_by_role("button",name="Edit draft").click()
        target.fill(new_url)
        edit=page.get_by_role("button",name="Save changes",exact=True)
        page.evaluate("window.failCampaignWrite = true")
        edit.click()
        expect(status).to_contain_text("wasn’t saved")
        expect(target).to_have_value(new_url)
        assert store()==original
        page.evaluate("window.failCampaignWrite = false")
        edit.click()
        expect(status).to_contain_text("draft updated")
        expect(name).to_have_value("Unfinished new campaign")
        page.reload()
        expect(first).to_contain_text(new_url)
        expect(second).to_contain_text("https://second.example.invalid/")
        result=store()
        assert result[0]==original[0] and result[1]=={**original[1],"destinationUrl":new_url}

        first.get_by_role("button",name="Edit draft").click()
        target.fill("https://stale.example.invalid/")
        other = ctx.new_page()
        other.goto(FLOW)
        sibling=other.locator("#camp-pane-ads .item").filter(has_text="Second exact draft")
        sibling.get_by_role("button",name="Mark for review").click()
        expect(sibling).to_contain_text("Waiting for spend approval")
        other.close()
        edit.click()
        expect(status).to_contain_text("changed in another tab")
        expect(target).to_have_value("https://stale.example.invalid/")
        assert store()[1] == result[1]
        page.reload()
        expect(second.get_by_role("button",name="Edit draft")).to_have_count(0)
        expect(first).to_contain_text(new_url)
        pending = store()
        recall = second.get_by_role("button", name="Return to draft", exact=True)
        expect(recall).to_be_visible(timeout=3500)
        expect(first.get_by_role("button",name="Return to draft")).to_have_count(0)
        name.fill("Keep the unfinished new campaign")
        page.evaluate("window.failCampaignWrite = true")
        recall.click()
        expect(status).to_contain_text("wasn’t saved")
        expect(recall).to_be_visible()
        assert store()==pending
        page.evaluate("window.failCampaignWrite = false")
        recall.click()
        expect(status).to_contain_text("returned to Draft")
        expect(name).to_have_value("Keep the unfinished new campaign")
        reopened = second.get_by_role("button",name="Edit draft")
        expect(reopened).to_be_focused()
        recalled = store()
        assert recalled==[{**pending[0],"status":"draft"},pending[1]]
        reopened.press("Enter")
        target.fill("https://revised.example.invalid/")
        edit.click()
        second.get_by_role("button",name="Mark for review").click()
        expect(second).to_contain_text("Waiting for spend approval")
        page.reload()
        expect(second).to_contain_text("https://revised.example.invalid/")
        assert store()[0]["id"] == original[0]["id"]

        other=ctx.new_page()
        other.goto(FLOW)
        other_second=other.locator("#camp-pane-ads .item").filter(has_text="Second exact draft")
        other_second.get_by_role("button",name="Record local approval").click()
        other.locator("#ask-ok").click()
        expect(other_second).to_contain_text("Approved locally")
        assert not other_second.get_by_role("button",name="Return to draft").count()
        recall.click()
        expect(status).to_contain_text("changed in another tab")
        assert store()[0]["status"]=="approved"
        other_second.get_by_role("button",name="Pause",exact=True).click()
        expect(other_second).to_contain_text("Paused")
        assert not other_second.get_by_role("button",name="Return to draft").count()
        other.close()
        page.reload()
        expect(second).to_contain_text("Paused")
        assert not external,external
        print(width,"exact campaign edit, cancellation/retry, stale tab, reload, review recall and resubmission; no provider requests")
        ctx.close()
    browser.close()
