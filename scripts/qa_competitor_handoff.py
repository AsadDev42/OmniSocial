"""Chromium regression for competitors-to-Compose and local evidence boundaries."""
import os
import re
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8981"

def run(browser, width, check):
    calls = []
    context = browser.new_context(viewport={"width": width, "height": 900},
                                  is_mobile=width < 700, has_touch=width < 700, service_workers="block")
    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != "localhost:8981":
            calls.append(route.request.url)
            return route.abort()
        path = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)
    context.route("**/*", serve)
    page = context.new_page()
    page.add_init_script("""if(!sessionStorage.getItem('competitor-fixture')){
      localStorage.setItem('sm-accounts-list', '[]');
      localStorage.setItem('sm-connected', JSON.stringify({'Instagram|fixture-removed':true}));
      localStorage.setItem('sm-posts',JSON.stringify([{id:481,platform:'Instagram',account:'@fixture-removed',text:'Fixture historical queue caption',status:'draft',date:'2025-01-10'}]));
      sessionStorage.setItem('competitor-fixture','1');
    }""")
    def open_section(section):
        page.evaluate("(section)=>{location.hash=section}", section)
        expect(page.locator("#s-"+section)).to_be_visible()
    page.goto(ORIGIN+"/#competitors")
    if page.locator("#entry-manual").is_visible():
        page.locator("#entry-manual").click()
        open_section("competitors")
    expect(page.locator("#comp-name")).to_be_visible()
    if check == "starter":
        page.locator("[data-sug-accept]").first.click()
        expect(page.locator("#comp-playbook")).to_contain_text("examples aren’t observed competitor activity")
        expect(page.locator("[data-playbook-draft]")).to_have_count(0)
        expect(page.locator("#comp-list")).to_contain_text("Not observed")
        expect(page.locator("#comp-list [data-comp-draft]")).to_have_count(1)
        expect(page.locator("#comp-count")).to_have_text("0 tracked · 1 example")
        expect(page.locator("#comp-table-wrap tbody tr")).to_have_count(0)
        with page.expect_download() as downloaded:
            page.locator("#comp-export-csv").click()
        csv = downloaded.value.path().read_text(encoding="utf-8-sig")
        assert "\nstarter_example," in csv
        assert "\ncompetitor," not in csv
    else:
        page.locator("#comp-name").fill("Fixture studio")
        page.locator("#comp-platform").select_option("Instagram")
        page.locator("#comp-handle").fill("@fixture-studio")
        page.locator("#comp-hook").fill("Fixture public opening line")
        page.locator("#comp-add-form button[type=submit]").click()
        action = page.locator("[data-comp-draft]")
        expect(action).to_be_visible()
        if check == "identity":
            expect(page.locator("[data-playbook-platform='Instagram']")).to_contain_text("No saved account")
            expect(page.locator("#comp-table-wrap tbody tr").first.locator("td").last).to_have_text("—")
        elif check == "edit":
            open_section("queue")
            page.get_by_role("button",name="Edit",exact=True).first.click()
            expect(page.locator("#p-text")).to_have_value("Fixture historical queue caption")
            page.locator("#p-text").fill("Fixture queued edit in progress")
            open_section("competitors")
            action.click()
            expect(page.locator("#s-composer")).to_be_visible()
            expect(page.locator("#p-text")).to_have_value("Fixture queued edit in progress")
            expect(page.locator("#cancel-edit")).to_be_visible()
            assert page.evaluate("JSON.parse(localStorage.getItem('sm-posts'))[0].text") == "Fixture historical queue caption"
        elif check == "handoff":
            open_section("composer")
            page.locator("#p-text").fill("Keep this unsaved caption")
            page.locator("#p-comment").evaluate("el=>{el.value='Keep this comment';el.dispatchEvent(new Event('input',{bubbles:true}))}")
            open_section("competitors")
            action.click()
            expect(page.locator("#ask-dialog")).to_be_visible()
            expect(page.locator("#ask-cancel")).to_be_focused()
            page.locator("#ask-cancel").click()
            expect(page.locator("#s-competitors")).to_be_visible()
            open_section("composer")
            expect(page.locator("#p-text")).to_have_value("Keep this unsaved caption")
            expect(page.locator("#p-comment")).to_have_value("Keep this comment")
            open_section("competitors")
            page.locator("[data-playbook-draft]").click()
            page.locator("#ask-ok").click()
            expect(page.locator("#s-composer")).to_be_visible()
            expect(page.locator("#p-text")).to_have_value(re.compile("Fixture public opening line"))
            expect(page.locator("#p-comment")).to_have_value("")
            expect(page.locator("#p-account")).to_have_value("")
            assert page.locator("#p-status").input_value() == "draft"
            page.reload()
            expect(page.locator("#p-text")).to_have_value(re.compile("Fixture public opening line"))
            assert page.evaluate("JSON.parse(localStorage.getItem('sm-posts')).length") == 1
            assert page.evaluate("JSON.parse(localStorage.getItem('sm-posts'))[0].text") == "Fixture historical queue caption"
    assert not calls, calls
    context.close()
    print(width, check, "pass")

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        for check in os.getenv("COMP_CHECKS","starter identity handoff edit").split():
            run(browser, width, check)
