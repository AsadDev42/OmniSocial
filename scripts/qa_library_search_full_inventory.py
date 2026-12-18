"""Exercise Library search beyond the visible window, using browser storage only."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://library-search.test/"
TITLE = "Ridge template 201"
BODY = "One exact late caption. Unique phrase: silver spruce."

def run(browser, width):
    ctx = browser.new_context(viewport={"width": width, "height": 840}, has_touch=width < 500,
                              is_mobile=width < 500, service_workers="block")
    external = []
    def serve(route):
        u = urlsplit(route.request.url)
        if not route.request.url.startswith(BASE) or u.path.startswith("/api/"):
            external.append(route.request.url)
            return route.abort()
        file = ROOT / (u.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
    ctx.route("**/*", serve)
    ctx.add_init_script("""if (window === top) {
      if (!localStorage.getItem('sm-custom')) localStorage.setItem('sm-custom', JSON.stringify(
        Array.from({length: 200}, (_, i) => ({kind:'template', name:'Ridge template '+(i+1),
          content:'Seed '+(i+1)+' referencing Ridge template 201.'}))));
      localStorage.setItem('sm-onboard-manual','1');
    }""")
    p = ctx.new_page()
    p.goto(BASE + "#library")
    l = p.locator
    expect(l("#s-library")).to_be_visible()
    l("#custom-kind").select_option("template")
    l("#custom-name").fill(TITLE)
    l("#custom-content").fill(BODY)
    p.get_by_role("button", name="Save item", exact=True).click()
    expect(l("#toast")).to_contain_text("Item saved")
    assert p.evaluate("JSON.parse(localStorage.getItem('sm-custom')).length") == 201
    rows = l("#prompts .clickrow").filter(has=l('[data-act="editCustomItem"]'))
    search = l("#lib-search")
    exact = rows.filter(has=p.get_by_text(TITLE, exact=True))
    search.fill(TITLE)
    expect(exact).to_be_visible()
    expect(rows.first.locator(".title")).to_have_text(TITLE)
    expect(l("#lib-count")).to_contain_text("200 of 201")
    expect(search).to_be_focused()
    search.fill("no matching fixture here")
    expect(l("#lib-count")).to_have_text("0 matching items")
    expect(rows).to_have_count(0)
    search.fill("silver spruce")
    expect(exact).to_be_visible()
    expect(rows).to_have_count(1)
    exact.get_by_role("button", name="Edit", exact=True).click()
    l("#ask-input").fill("Edited late template")
    l("#ask-ok").click()
    l("#ask-textarea").fill(BODY + "\nRevised second line.")
    l("#ask-ok").click()
    expect(l("#toast")).to_contain_text("Item updated")
    p.reload()
    expect(l("#lib-count")).to_contain_text("Search by name or text")
    search.fill("Edited late template")
    expect(rows).to_have_count(1)
    rows.get_by_role("button", name="Use in Composer", exact=True).click()
    expect(l("#p-text")).to_have_value(BODY + "\nRevised second line.")
    p.goto(BASE + "#library")
    search.fill("Edited late template")
    expect(rows).to_have_count(1)
    rows.get_by_role("button", name="Delete", exact=True).click()
    expect(rows).to_have_count(0)
    p.get_by_role("button", name="Undo", exact=True).click()
    expect(rows).to_have_count(1)
    assert p.evaluate("JSON.parse(localStorage.getItem('sm-custom'))[0].content") == "Seed 1 referencing Ridge template 201."
    search.fill("")
    expect(rows).to_have_count(200)
    assert not external, external
    ctx.close()
    print(f"{width}px: search, exact priority, bounded results, edit, reload, Compose, Delete and Undo passed")

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        run(browser, width)
    browser.close()
