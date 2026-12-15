"""Compare exact synthetic account evidence and carry its recipient to an unscheduled draft."""
import csv
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOME = "http://localhost:8981/"
SEED = {
    "sm-accounts-list": [
        {"name": "Instagram — QA Alpha", "user": "@qa_alpha"},
        {"name": "Instagram — QA Beta", "user": "@qa_beta"},
        {"name": "Instagram — QA no record", "user": "@qa_unmeasured"},
    ],
    "sm-posts": [
        {"id": 500,"account":"@qa_alpha","platform":"Instagram","status":"draft","post_type":"reel","text":"Synthetic first studio draft"},
        {"id": 501,"account":"@qa_beta","platform":"Instagram","status":"draft","post_type":"carousel","text":"Synthetic second studio draft"},
        {"id": 502,"account":"@qa_beta","platform":"Instagram","status":"draft","post_type":"story","workspace_id":82,"text":"Do not count a Team fixture"},
    ],
    "sm-stats": [
        {"date":"2025-01-08","platform":"Instagram","account":"@qa_alpha","followers":127,"reach":1500,"source":"manual"},
        {"date":"2025-01-09","platform":"Instagram","account":"@qa_beta","followers":403,"reach":1800,"source":"bulkpublish"},
        {"date":"2025-01-10","platform":"Instagram","account":"@qa_removed","followers":9091,"reach":10000,"source":"manual"},
        {"date":"2025-01-07","platform":"Instagram","account":"","followers":530,"reach":3300,"source":"manual"},
    ],
}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (390,1440):
        ctx = browser.new_context(viewport={"width":width,"height":920},has_touch=width<700,service_workers="block",accept_downloads=True)
        external = []

        def serve(r):
            u=urlsplit(r.request.url)
            if u.netloc!="localhost:8981":
                external.append(u.netloc)
                return r.abort()
            p=ROOT/(u.path.strip("/") or "index.html")
            return r.fulfill(path=p) if p.is_file() else r.fulfill(status=404)

        ctx.route("**/*",serve)
        page=ctx.new_page()
        page.set_default_timeout(8000)
        page.add_init_script(f"""
        if (!sessionStorage.getItem('account-scope-fixture')) {{
          const seed = {json.dumps(SEED)};
          for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, JSON.stringify(value));
          sessionStorage.setItem('account-scope-fixture','true');
        }}
        """)

        def go(section):
            page.evaluate("(section)=>{location.hash=section}",section)
            expect(page.locator("#s-"+section)).to_be_visible()

        page.goto(HOME+"#competitors")
        if page.locator("#entry-manual").is_visible():
            page.locator("#entry-manual").click()
            go("competitors")
        page.locator("#comp-platform").select_option("Instagram")
        page.locator("#comp-name").fill("Synthetic peer studio")
        page.locator("#comp-handle").fill("@peer_fixture")
        page.locator("#comp-followers").fill("92")
        page.locator("#comp-hook").fill("Verified synthetic public hook")
        page.locator("#comp-add-form button[type=submit]").click()

        panel=page.locator("[data-playbook-platform='Instagram']")
        picker=panel.get_by_label("Your Instagram account")
        own=page.locator("#comp-table-wrap tbody tr").first
        expect(own).to_contain_text("Platform total")
        expect(own.locator("td").nth(2)).to_have_text("530")
        expect(own.locator("td").nth(3)).to_contain_text("2 queued")
        expect(picker.locator("option")).to_have_count(4)
        panel.get_by_role("button",name="Draft counter-post for Instagram").click()
        expect(picker).to_be_focused()
        direct=page.locator("[data-comp-draft]").first
        direct.click()
        expect(page.locator("#ask-select")).to_be_visible()
        page.locator("#ask-cancel").click()
        expect(page.locator("#s-competitors")).to_be_visible()
        picker.select_option("@qa_unmeasured")
        expect(own).to_contain_text("@qa_unmeasured")
        expect(own.locator("td").nth(2)).to_have_text("—")
        expect(panel).to_contain_text("No Analytics record for this scope.")

        picker.select_option("@qa_alpha")
        expect(own).to_contain_text("@qa_alpha")
        expect(own.locator("td").nth(2)).to_have_text("127")
        expect(panel).to_contain_text("Manual record · 2025-01-08")
        expect(own.locator("td").nth(4)).to_contain_text("Reel")
        expect(own.locator("td").nth(3)).to_contain_text("1 queued")
        picker.select_option("@qa_beta")
        expect(own).to_contain_text("@qa_beta")
        expect(own.locator("td").nth(2)).to_have_text("403")
        expect(own.locator("td").nth(4)).to_contain_text("Carousel")
        expect(own.locator("td").nth(3)).to_contain_text("1 queued")
        expect(panel).to_contain_text("BulkPublish record · 2025-01-09")
        expect(panel).to_contain_text("1,800")
        with page.expect_download() as download:
            page.locator("#comp-export-csv").click()
        with download.value.path().open(encoding="utf-8-sig") as stream:
            rows=list(csv.DictReader(stream))
        assert rows[0]["account"]=="You (@qa_beta)" and rows[0]["followers"]=="403"
        assert rows[0]["source"]=="BulkPublish record" and rows[0]["checked_at"]=="2025-01-09"
        assert all("9091" not in str(row) for row in rows)

        go("composer")
        page.locator("#p-text").fill("Keep this draft until I confirm")
        go("competitors")
        panel.get_by_role("button",name="Draft counter-post for Instagram").click()
        page.locator("#ask-cancel").click()
        go("composer")
        expect(page.locator("#p-text")).to_have_value("Keep this draft until I confirm")
        go("competitors")
        panel.get_by_role("button",name="Draft counter-post for Instagram").click()
        page.locator("#ask-ok").click()
        expect(page.locator("#p-account")).to_have_value("@qa_beta")
        expect(page.locator("#p-status")).to_have_value("draft")
        expect(page.locator("#p-date")).to_have_value("")
        page.reload()
        expect(page.locator("#p-account")).to_have_value("@qa_beta")
        assert page.evaluate("JSON.parse(localStorage.getItem('sm-posts'))[0].text") == "Synthetic first studio draft"
        assert not external, external
        print(f"{width}px: platform totals, exact account metrics and source in CSV, cancelled and confirmed unscheduled draft, exact recipient after reload",flush=True)
        ctx.close()
    browser.close()
