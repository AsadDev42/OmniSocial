"""Local sample and public result fixtures. No external provider calls."""
import os
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(service_workers="block", viewport={"width": 360, "height": 800})
    page.set_default_timeout(6000)
    page.on("pageerror", lambda e: print(e))
    page.goto(os.getenv("WORKSPACE_URL", "http://127.0.0.1:8080/"))
    if page.locator("#entry-manual").is_visible():
        page.locator("#entry-manual").press("Enter")
    page.evaluate("openSection('comments')")
    ui = page.locator(".listening")
    ui.locator("summary").press("Enter")
    ui.locator("select").first.select_option("paste")
    day = datetime.now(timezone.utc).date().isoformat()
    ui.locator("textarea").fill("\n".join(day+" "+text for text in (
        "Great brand", "Broken brand", "Brand <img src=x>", "Other")))
    ui.locator("input").fill("brand")
    expect(ui.locator("[role=status]")).to_contain_text("Mention spike")
    expect(ui.locator("li")).to_have_count(3)
    assert not ui.locator("img").count()
    ui.locator("select").last.select_option("Negative")
    expect(ui.locator("li")).to_have_count(1)
    ui.get_by_text("Clear analysis").click()
    for selector in ["#ig-public-comments", "#yt-comments-results ol"]:
        page.evaluate("""sel=>{
          const feed=document.querySelector(sel)
          for(let el=feed;el;el=el.parentElement) el.hidden=false
          feed.innerHTML='<li><p>Public sample</p></li>'
        }""", selector)
        expect(ui.locator("li")).to_have_count(1)
        page.locator(selector).evaluate("el=>el.replaceChildren()")
        expect(ui.locator("li")).to_have_count(0)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.evaluate("openSection('dashboard')")
    expect(ui).not_to_have_attribute("open","")
    browser.close()
