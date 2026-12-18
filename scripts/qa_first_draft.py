"""Offline browser proof for the visible first-draft and workspace entry actions."""
import os
from playwright.sync_api import expect, sync_playwright
from qa_platform_ui_journeys import offline, URL


def fresh(browser, width, dark, deny_choice=False):
    page = browser.new_page(
        viewport={"width":width,"height":800}, has_touch=width<761,
        service_workers="block",
    )
    page.route("**/*", offline)
    page.add_init_script(f'''
       localStorage.setItem("sm-theme-version","2");
       localStorage.setItem("sm-theme","{'dark' if dark else 'light'}");
    ''')
    if deny_choice:
        page.add_init_script("""const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function(k,v) {
          if (k === 'sm-onboard-manual') throw new DOMException('Test storage denied','QuotaExceededError');
          return set.call(this,k,v);
        };""")
    return page


def first_draft(browser, width, dark):
    page = fresh(browser,width,dark)
    page.goto(URL,wait_until="load")
    expect(page.locator("#entry-title")).to_have_text("Start with a draft")
    expect(page.locator("#entry-start")).to_be_visible()
    page.get_by_role("button",name="Write a draft",exact=True).press("Enter")
    expect(page.locator("#s-composer.active")).to_be_visible()
    expect(page.locator("#p-text")).to_be_focused()
    assert page.evaluate("location.hash === '#composer'")
    caption = page.locator("#p-text")
    caption.fill("Fixture: first caption from visible entry")
    page.wait_for_function("""() => JSON.parse(localStorage.getItem('sm-composer-draft-v2')||'{}').text === 'Fixture: first caption from visible entry'""")
    page.reload(wait_until="load")
    expect(caption).to_have_value("Fixture: first caption from visible entry")
    dashboard = "#bottomnav" if width <=760 else "#nav"
    page.locator(dashboard + ' button[data-s="dashboard"]').click()
    expect(page.locator("#s-dashboard.active")).to_be_visible()
    page.get_by_role("button",name="Continue draft",exact=True).press("Enter")
    expect(caption).to_be_focused()
    expect(caption).to_have_value("Fixture: first caption from visible entry")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.close()


def alternate_paths(browser):
    p = fresh(browser,320,False)
    p.goto(URL,wait_until="load")
    p.get_by_role("button",name="Sign in or create account",exact=True).click()
    expect(p.locator("#settings-title")).to_have_text("Sign in for Overview")
    expect(p.locator("#be-email")).to_be_visible()
    assert p.evaluate("localStorage.getItem('sm-onboard-manual') === null")
    p.locator("#entry-back").press("Enter")
    expect(p.get_by_role("button",name="Write a draft",exact=True)).to_be_visible()
    p.close()

    p = fresh(browser,390,False)
    p.goto(URL+"#calendar",wait_until="load")
    expect(p.locator("#entry-title")).to_have_text("Calendar")
    p.get_by_role("button",name="Plan on this device",exact=True).click()
    expect(p.locator("#s-calendar.active")).to_be_visible()
    p.close()

    p = fresh(browser,390,True)
    p.goto(URL+"#inbox",wait_until="load")
    p.get_by_role("button",name="Open manual inbox",exact=True).click()
    expect(p.locator("#s-inbox.active")).to_be_visible()
    p.close()

    p=fresh(browser,320,False,deny_choice=True)
    p.goto(URL,wait_until="load")
    p.get_by_role("button",name="Write a draft",exact=True).click()
    expect(p.locator("#s-entry.active")).to_be_visible()
    expect(p.get_by_text("Could not save this choice.",exact=False)).to_be_visible()
    assert p.evaluate("localStorage.getItem('sm-onboard-manual') === null")
    p.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                             args=["--no-sandbox","--disable-dev-shm-usage"])
        for w in (320,390,1440):
            for dark in (False,True):
                first_draft(b,w,dark)
                print(f"PASS {w}px {'dark' if dark else 'light'}: first draft, reload, and resume")
        alternate_paths(b)
        print("PASS: shared sign-in and Back, Calendar/Inbox deep links, and denied storage")
        b.close()
