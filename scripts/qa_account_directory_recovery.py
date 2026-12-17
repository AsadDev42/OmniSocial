"""Real local Accounts quick-add recovery and directory navigation. No social requests."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8893/"
HANDLE = "@studio_fixture"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        touch = width < 760
        ctx = browser.new_context(viewport={"width": width, "height": 900}, is_mobile=touch,
                                  has_touch=touch, service_workers="block", reduced_motion="reduce")
        blocked = []

        def serve(route):
            url = urlsplit(route.request.url)
            path = ROOT / (url.path.strip("/") or "index.html")
            if url.netloc == "localhost:8893" and path.is_file() and route.request.method == "GET":
                return route.fulfill(path=path)
            blocked.append(url.path)
            return route.abort()

        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.set_default_timeout(5000)
        page.goto(BASE + "#accounts")
        loc = page.locator

        def click(name):
            button = page.get_by_role("button", name=name, exact=True)
            button.tap() if touch else button.click()

        def fits():
            assert page.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth")

        dialog = page.get_by_role("dialog", name="Add account")
        expect(loc("#quick-account-form")).to_be_hidden()
        expect(page.get_by_role("button", name="Add account", exact=True)).to_have_count(1)
        loc("#acc-search").fill("unrelated")
        loc("#acc-group").select_option("chat")
        loc("#acc-conn").select_option("connected")
        click("Add account")
        expect(dialog).to_be_visible()
        box = dialog.bounding_box()
        assert box and box['x'] >= 0 and box['x'] + box['width'] <= width
        expect(loc("#qa-platform")).to_be_focused()
        choices = page.locator('#qa-platform option:not([value=""])').evaluate_all("(options) => options.map(o => o.value)")
        shortcuts = page.locator("#s-accounts [data-account-platform]").evaluate_all("(buttons) => buttons.map(b => b.dataset.accountPlatform)")
        assert len(choices) == len(shortcuts) == len(set(choices)) and set(choices) == set(shortcuts)
        loc("#qa-handle").fill("@cancelled")
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        expect(loc("#add-account-btn")).to_be_focused()
        click("Add account")
        expect(loc("#qa-handle")).to_have_value("")
        loc("#qa-platform").select_option("Instagram")
        loc("#qa-handle").fill(HANDLE)
        loc("#qa-url").fill("https://www.instagram.com/other/")
        click("Save account")
        expect(loc("#accounts-list .item")).to_have_count(0)
        expect(loc("#qa-url")).to_be_focused()
        link = "https://www.instagram.com/studio_fixture/"
        loc("#qa-url").fill(link)
        page.evaluate("""() => {
          const write=Storage.prototype.setItem;
          Storage.prototype.setItem=function(key,value){
            if(key==='sm-accounts-list'){
              Storage.prototype.setItem=write;
              throw new DOMException('Disk full','QuotaExceededError');
            }
            return write.call(this,key,value);
          };
        }""")
        click("Save account")
        expect(loc("#qa-save-status")).to_contain_text("Could not save")
        expect(loc("#accounts-list .item")).to_have_count(0)
        expect(loc("#qa-handle")).to_have_value(HANDLE)
        expect(loc("#qa-url")).to_have_value(link)
        fits()
        click("Save account")
        expect(dialog).to_be_hidden()
        expect(loc("#toast")).to_contain_text("not connected")
        expect(page.get_by_role("button", name="Connection details for Instagram " + HANDLE, exact=True)).to_be_focused()
        expect(loc("#accounts-list .item")).to_have_count(1)
        assert loc("#accounts-list .title").inner_text().count("studio_fixture") == 1
        click("Add account")
        loc("#qa-platform").select_option("TikTok")
        loc("#qa-handle").fill(HANDLE)
        click("Save account")
        page.reload()
        expect(loc("#accounts-list .item")).to_have_count(2)
        fits()
        click("Manage connections")
        loc("#conn-search").fill("TikTok")
        loc("#conn-filter").select_option("connected")
        expect(loc("#connect-list .item")).to_have_count(0)
        click("Back to accounts")
        loc("#acc-search").fill("Instagram")
        expect(loc("#accounts-list .item")).to_have_count(1)
        click("Connection details for Instagram " + HANDLE)
        expect(loc("#connect-list .item")).to_have_count(1)
        expect(loc("#connect-list")).to_contain_text("Instagram")
        expect(loc("#connect-list")).not_to_contain_text("TikTok")
        expect(loc("#connect-list")).to_contain_text("Not connected")
        fits()
        click("View all connections")
        expect(loc("#conn-search")).to_have_value("")
        expect(loc("#conn-filter")).to_have_value("")
        expect(loc("#connect-list .item")).to_have_count(2)
        fits()
        page.go_back()
        expect(loc("#connections-title")).to_have_text("Connection details")
        page.go_back()
        expect(loc("#acc-search")).to_have_value("Instagram")
        expect(loc("#accounts-list .item")).to_have_count(1)
        page.go_forward()
        page.reload()
        expect(loc("#connect-list .item")).to_have_count(1)
        expect(loc("#connect-list")).to_contain_text("Instagram")
        expect(loc("#connect-list")).not_to_contain_text("TikTok")
        page.go_forward()
        expect(loc("#connect-list .item")).to_have_count(2)
        click("Back to accounts")
        long_handle = "@" + "a" * 119
        click("Add account")
        loc("#qa-platform").select_option("Instagram")
        loc("#qa-handle").fill(long_handle)
        click("Save account")
        page.reload()
        expect(loc("#accounts-list .item").filter(has_text=long_handle)).to_have_count(1)
        fits()
        click("Connection details for Instagram " + long_handle)
        expect(loc("#connect-list .item")).to_have_count(1)
        fits()
        click("Back to accounts")
        page.evaluate("""localStorage.setItem('sm-accounts-list',JSON.stringify(Array.from(
          {length:100},(_,i)=>({name:'Instagram',user:'@spot_'+i}))))""")
        page.reload()
        click("Add account")
        loc("#qa-platform").select_option("Instagram")
        loc("#qa-handle").fill("@overflow")
        click("Save account")
        expect(loc("#qa-save-status")).to_contain_text("100 accounts")
        expect(loc("#qa-handle")).to_have_value("@overflow")
        page.reload()
        expect(loc("#accounts-list .item")).to_have_count(100)
        page.evaluate("localStorage.setItem('sm-accounts-list','[]')")
        page.reload()
        click("Add account")
        loc("#qa-platform").select_option("Instagram")
        loc("#qa-handle").fill("@stale_editor")
        other = ctx.new_page()
        other.goto(BASE + "#accounts")
        other.locator("#add-account-btn").click()
        other.locator("#qa-platform").select_option("TikTok")
        other.locator("#qa-handle").fill("@other_tab")
        other.get_by_role("button", name="Save account", exact=True).click()
        expect(other.locator("#accounts-list")).to_contain_text("@other_tab")
        other.close()
        click("Save account")
        expect(loc("#qa-save-status")).to_contain_text("changed in another tab")
        expect(loc("#qa-handle")).to_have_value("@stale_editor")
        click("Cancel")
        page.reload()
        expect(loc("#accounts-list .item")).to_have_count(1)
        expect(loc("#accounts-list")).to_contain_text("@other_tab")
        # The stale tab loads first, but does not open its editor until after
        # the other tab has saved. An open-time storage snapshot alone misses this.
        stale = ctx.new_page()
        stale.goto(BASE + "#accounts")
        expect(stale.locator("#accounts-list .item")).to_have_count(1)
        click("Add account")
        loc("#qa-platform").select_option("Threads")
        loc("#qa-handle").fill("@newer_before_open")
        click("Save account")
        exact_saved = loc("#accounts-list .item").filter(has_text="@newer_before_open")
        expect(exact_saved).to_contain_text("Threads")
        preserved = page.evaluate("localStorage.getItem('sm-accounts-list')")
        stale.locator("#add-account-btn").click()
        stale.locator("#qa-platform").select_option("Instagram")
        stale.locator("#qa-handle").fill("@losing_write")
        stale.get_by_role("button", name="Save account", exact=True).click()
        current = stale.evaluate("localStorage.getItem('sm-accounts-list')")
        assert current == preserved, (current, preserved)
        expect(stale.locator("#qa-save-status")).to_contain_text("changed in another tab")
        expect(stale.locator("#qa-handle")).to_have_value("@losing_write")
        stale.close()
        page.reload()
        expect(loc("#accounts-list .item")).to_have_count(2)
        expect(exact_saved).to_have_count(1)
        assert not blocked, blocked
        ctx.close()
        print(width, "PASS: URL guard, denied write and retry, directory reveal, exact channel, Back/Forward/reload")
    browser.close()
