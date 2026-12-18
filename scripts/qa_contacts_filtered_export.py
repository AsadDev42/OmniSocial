"""Check actual Contacts CSV download scope with only synthetic browser records."""
import csv
import io
import json
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

BASE = "http://127.0.0.1:8937/"

def trial(browser, width):
    chosen = {"id":"chosen","name":"Studio Match","email":"chosen@example.invalid","stage":"qualified"}
    hidden_stage = {"id":"hidden-stage","name":"Studio Hidden","email":"excluded-stage@example.invalid",
                    "phone":"+1 202 555 0123","stage":"opted_out","optedOut":True}
    hidden_query = {"id":"hidden-query","name":"Outside Query","email":"excluded-query@example.invalid","stage":"qualified"}
    seed = {"sm-onboard-manual":1,"sm-contacts":[chosen,hidden_stage,hidden_query]}
    ctx, page, act, _, _, traffic, writes = browser_fixture(browser, BASE, width, seed)
    downloads = []
    page.on("download", lambda d: downloads.append(d.suggested_filename))
    try:
        page.goto(BASE+"#contacts")
        if page.locator("#entry-manual").is_visible():
            act(page.locator("#entry-manual"))
            page.goto(BASE+"#contacts")
        export = page.locator("#crm-export-btn")
        scope = page.locator("#crm-export-scope")
        stage = page.get_by_label("Filter contacts by stage")
        search = page.get_by_role("searchbox", name="Search contacts")
        act(page.locator("#crm-data-tools summary"))
        search.fill("studio")
        stage.select_option("qualified")
        expect(export).to_have_text("Export matching contacts")
        expect(scope).to_have_text("1 contact in CSV")
        raw = page.evaluate("localStorage.getItem('sm-contacts')")
        def download():
            with page.expect_download() as result:
                act(export)
            data = Path(result.value.path()).read_text(encoding="utf-8")
            return data, list(csv.DictReader(io.StringIO(data)))
        for view in ["list","pipeline"]:
            act(page.locator("#crm-view-"+view))
            data, rows = download()
            assert len(rows)==1 and "chosen@example.invalid" in data, rows
            assert "excluded-stage@example.invalid" not in data and "excluded-query@example.invalid" not in data and "555 0123" not in data
            assert page.evaluate("localStorage.getItem('sm-contacts')") == raw
        search.fill("nothing matches")
        expect(export).to_be_disabled()
        expect(scope).to_have_text("No contacts to export")
        assert len(downloads)==2
        search.fill("studio")
        other = ctx.new_page()
        other.goto(BASE+"#contacts")
        other.evaluate("""row=>{const v=JSON.parse(localStorage.getItem('sm-contacts'));v.push(row);
          localStorage.setItem('sm-contacts',JSON.stringify(v));}""",
          {"id":"new","name":"Studio Added","email":"new@example.invalid","stage":"qualified"})
        act(export)
        expect(page.locator("#toast")).to_contain_text("Contacts changed")
        expect(scope).to_have_text("2 contacts in CSV")
        assert len(downloads)==2
        data, rows = download()
        assert len(rows)==2 and "new@example.invalid" in data
        stage.select_option("")
        search.fill("")
        expect(export).to_have_text("Export all contacts")
        data, rows = download()
        assert len(rows)==4 and "excluded-stage@example.invalid" in data and "excluded-query@example.invalid" in data
        assert not traffic and not writes, (traffic,writes)
        print(width,"PASS search + stage, List/Pipeline, CSV bytes, empty, stale tab, intentional all")
    finally:
        ctx.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390,1440):
        trial(browser,width)
    browser.close()
