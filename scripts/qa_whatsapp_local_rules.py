"""Local automation rule drafts: real browser storage, no remote or provider calls."""
from pathlib import Path
import os

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = "http://fixture.invalid/"
KEY = "sm-wa-local-rule-drafts"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox","--disable-dev-shm-usage"])
    page = browser.new_page(viewport={"width":390,"height":930}, service_workers="block")
    requests, errors = [], []
    def serve(route):
        requests.append((route.request.url, route.request.method))
        if route.request.url == URL and route.request.method == "GET":
            route.fulfill(status=200,content_type="text/html",body='<main id="s-whatsapp" class="active"><div id="wa-inbox-mount"></div></main>')
        else:
            route.abort()
    page.route("**/*", serve)
    page.on("pageerror", lambda error: errors.append(str(error)))
    def enter():
        page.goto(URL)
        page.evaluate("()=>{window.backend={token:'',url:''}; window.beFetch=async()=>{throw Error('No network allowed')};}")
        page.add_script_tag(path=ROOT / "whatsapp-inbox.js")
        expect(page.locator("#wa-rule-preview")).to_be_hidden()
        page.locator("#wa-inbox-local-btn").click()
        page.get_by_text("Test automation rules", exact=True).click()
    enter()
    kind, text = page.locator("#wa-rule-kind"), page.locator("#wa-rule-text")
    paused = page.locator("#wa-rule-paused")
    status, result = page.locator("#wa-rule-status"), page.locator("#wa-rule-result")
    preview = page.get_by_role("button", name="Preview rule", exact=True)
    save = page.get_by_role("button", name="Save rule draft", exact=True)
    preview.click()
    expect(result).to_contain_text("Write a reply")
    welcome = "<strong>Hello from the studio</strong>"
    text.fill(welcome)
    preview.click()
    expect(result).to_contain_text(welcome)
    expect(result.locator("strong")).to_have_count(0)
    kind.select_option("away")
    expect(kind).to_have_value("welcome")
    expect(status).to_contain_text("Save this draft")
    paused.check()
    save.click()
    expect(status).to_contain_text("saved in this browser")
    preview.click()
    expect(result).to_contain_text("paused")
    expect(result).not_to_contain_text(welcome)

    kind.select_option("away")
    text.fill("We’re closed today")
    save.click()
    preview.click()
    expect(result).to_contain_text("nothing sent: We’re closed today")
    expect(page.locator("#wa-rule-trigger")).to_contain_text("outside")
    kind.select_option("followup")
    text.fill("Checking in about your project")
    save.click()
    preview.click()
    expect(result).to_contain_text("Checking in")
    expect(page.locator("#wa-rule-trigger")).to_contain_text("due")

    kind.select_option("keyword")
    page.locator("#wa-rule-keyword").fill("Price List")
    text.fill("Here is the test pricing reply")
    save.click()
    sample = page.locator("#wa-rule-sample")
    sample.fill("Can we talk tomorrow?")
    preview.click()
    expect(result).to_contain_text("No keyword match")
    sample.fill("Could I see the PRICE LIST?")
    preview.click()
    expect(result).to_contain_text("nothing sent: Here is the test pricing reply")
    assert "Could I see" not in page.evaluate("key=>localStorage.getItem(key)", KEY)
    enter()
    expect(kind).to_have_value("welcome")
    expect(paused).to_be_checked()
    expect(text).to_have_value(welcome)
    paused.uncheck()
    save.click()
    preview.click()
    expect(result).to_contain_text(welcome)
    kind.select_option("keyword")
    expect(paused).not_to_be_checked()
    expect(text).to_have_value("Here is the test pricing reply")
    expect(page.locator("#wa-rule-keyword")).to_have_value("Price List")
    expect(sample).to_have_value("")
    # Stale storage must not overwrite another tab's edits.
    page.evaluate("key=>localStorage.setItem(key,'{}')", KEY)
    text.fill("Unsaved recovery text")
    save.click()
    expect(status).to_contain_text("Couldn’t save safely")
    expect(text).to_have_value("Unsaved recovery text")
    assert page.evaluate("key=>localStorage.getItem(key)", KEY) == "{}"
    # Browser quota must not claim a save or erase the in-progress field.
    enter()
    page.evaluate("""key=>{const prior=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){
      if(k===key) throw new Error('Fixture quota'); return prior.call(this,k,v);
    }}""", KEY)
    text.fill("Retain if saving fails")
    save.click()
    expect(status).to_contain_text("Your text is still here")
    expect(text).to_have_value("Retain if saving fails")
    page.locator("#wa-inbox-local-btn").click()
    expect(page.locator("#wa-rule-preview")).to_be_hidden()
    assert not errors and all(r == (URL, "GET") for r in requests), (errors, requests)
    browser.close()
print("PASS: four fictional rule previews, independent pause, reload, stale/quota recovery, literal text, and no API or message sends")
