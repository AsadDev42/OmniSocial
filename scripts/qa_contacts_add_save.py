"""Browser regression: Add contact does not discard fields or records on failure."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8928"
KEY = "sm-contacts"
BASELINE = os.getenv("QA_BEFORE") == "1"


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (320, 390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 920}, has_touch=width < 600)
        calls = []

        def serve(req):
            url = urlsplit(req.request.url)
            if url.netloc != "localhost:8928" or url.path.startswith("/api/") or req.request.method != "GET":
                calls.append(req.request.url)
                return req.abort()
            path = ROOT / (url.path.strip("/") or "index.html")
            return req.fulfill(path=path) if path.is_file() else req.fulfill(status=404)

        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.set_default_timeout(4500)
        loc = page.locator
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(ORIGIN + "/#contacts")
        loc("#entry-manual").click()
        page.goto(ORIGIN + "/#contacts")

        def raw():
            return page.evaluate("key => localStorage.getItem(key)", KEY)

        def fill(name, handle):
            if not BASELINE and not loc("#crm-add-form").is_visible():
                loc("#crm-add-toggle").click()
            loc("#crm-name").fill(name)
            loc("#crm-handle").fill(handle)
            loc("#crm-deal-value").fill("12.5")
            loc("#crm-tags").fill("fixture tag, another tag")

        save = page.get_by_role("button", name="Save contact", exact=True)
        error = loc("#crm-add-error")
        toast = loc("#toast")
        fill("Fixture existing contact", "@fixture_existing")
        save.click()
        expect(toast).to_contain_text("Contact saved")
        previous = raw()
        page.evaluate("""() => {
          const write = Storage.prototype.setItem;
          Storage.prototype.setItem = function(key, value) {
            if (key === "sm-contacts" && window.rejectContactWrite) {
              throw new DOMException("Fixture denied write", window.rejectContactWrite);
            }
            return write.call(this, key, value);
          };
          window.rejectContactWrite = "QuotaExceededError";
        }""")
        fill("Fixture to retain", "@fixture_retain")
        loc("#crm-channel").select_option("TikTok")
        loc("#crm-utm-source").fill("organic_test")
        save.click()
        assert raw() == previous
        if BASELINE:
            expect(toast).to_contain_text("Contact saved")
            expect(loc("#crm-name")).to_have_value("")
            page.evaluate("window.rejectContactWrite = null")
        else:
            expect(error).to_contain_text("Browser storage is full")
            expect(loc("#crm-name")).to_have_value("Fixture to retain")
            expect(loc("#crm-handle")).to_have_value("@fixture_retain")
            expect(loc("#crm-deal-value")).to_have_value("12.5")
            expect(loc("#crm-tags")).to_have_value("fixture tag, another tag")
            expect(loc("#crm-channel")).to_have_value("TikTok")
            expect(loc("#crm-utm-source")).to_have_value("organic_test")
            expect(loc("#crm-count")).to_have_text("1 contact")
            assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1")
            page.evaluate('window.rejectContactWrite = "SecurityError"')
            save.click()
            expect(error).to_contain_text("allows storage")
            assert raw() == previous
            page.evaluate("window.rejectContactWrite = null")
            save.click()
            expect(error).to_be_hidden()
            expect(loc("#crm-name")).to_have_value("")
            page.reload()
            expect(loc("#crm-count")).to_have_text("2 contacts")
            expect(loc("#crm-list")).to_contain_text("Fixture to retain")

        # An unreadable existing list must not be replaced by a new contact.
        if not BASELINE:
            page.evaluate('localStorage.setItem("sm-contacts", "{")')
            fill("Fixture list unreadable", "@fixture_unreadable")
            save.click()
            expect(error).to_contain_text("couldn’t read")
            expect(loc("#crm-name")).to_have_value("Fixture list unreadable")
            assert raw() == "{"

        # The saved list may reach capacity while the add form is open.
        page.evaluate("""() => localStorage.setItem("sm-contacts", JSON.stringify(
          Array.from({length:2000}, (_,i) => ({id:"c"+i, name:"Fixture "+i, handle:"@full_"+i, channel:"Instagram"}))
        ))""")
        at_limit = raw()
        fill("Fixture at capacity", "@fixture_capacity")
        save.click()
        if BASELINE:
            expect(toast).to_contain_text("Contact saved")
            assert page.evaluate("""() => !JSON.parse(localStorage.getItem("sm-contacts")).some(c => c.id === "c1999")""")
            print(width, "BEFORE: quota failure cleared form with false success; capacity save discarded last existing contact", flush=True)
        else:
            expect(error).to_contain_text("2,000")
            expect(loc("#crm-name")).to_have_value("Fixture at capacity")
            assert raw() == at_limit
            fill("Fixture 1999", "@FULL_1999")
            save.click()
            expect(error).to_be_hidden()
            assert page.evaluate("""() => {
              const list = JSON.parse(localStorage.getItem("sm-contacts"));
              return list.length === 2000 && list.find(c => c.id === "c1999").tags.includes("fixture tag");
            }""")
            print(width, "PASS: quota/blocked/read/full errors retain input and prior records; retry survives reload; full list allows genuine merge", flush=True)

        assert not calls, calls
        assert not errors, errors
        ctx.close()
    browser.close()
