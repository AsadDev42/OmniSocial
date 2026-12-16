"""Local Team removal: confirm the exact person, keep other assignments, and restore after Undo."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8927/"
SEED = {
    "sm-employees": [
        {"id": 41, "name": "Fixture assignee", "role": "editor"},
        {"id": 42, "name": "Other assignee", "role": "viewer"},
    ],
    "sm-posts": [
        {"id": 81, "text": "Fixture assigned draft", "platform": "Instagram", "status": "draft"},
        {"id": 82, "text": "A different draft", "platform": "Instagram", "status": "draft"},
    ],
    "sm-assign": {"81": 41, "82": 42},
}


def run(browser, width):
    mobile = width < 500
    ctx = browser.new_context(viewport={"width": width, "height": 720 if mobile else 900},
                              is_mobile=mobile, has_touch=mobile, service_workers="block")
    ctx.set_default_timeout(4500)
    traffic = []
    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != "localhost:8927" or url.path.startswith("/api/"):
            traffic.append(route.request.url)
            return route.abort()
        file = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)
    ctx.route("**/*", serve)
    ctx.add_init_script("for(const [k,v] of Object.entries("+json.dumps(SEED)+"))"
                        "if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(v));")
    p = ctx.new_page()
    p.goto(BASE + "#team")
    loc = p.locator
    row = loc('#emp-list [data-employee-id="41"]')
    remove = row.get_by_role("button", name="Remove", exact=True)
    saved = lambda: p.evaluate("['sm-employees','sm-assign','sm-posts'].map(k=>JSON.parse(localStorage.getItem(k)))")
    original = saved()
    def activate(button):
        button.tap() if mobile else button.press("Enter")
    def ask():
        activate(remove)
        expect(loc("#ask-msg")).to_contain_text("Remove Fixture assignee from this device?")
        expect(loc("#ask-msg")).to_contain_text("1 post will be unassigned")
        expect(loc("#ask-msg")).to_contain_text("Workspace access will not change")
        expect(loc("#ask-cancel")).to_be_focused()
        assert saved()[1:] == original[1:]
    ask()
    activate(loc("#ask-cancel"))
    assert saved() == original
    expect(remove).to_be_focused()

    # A second-record save failure cannot leave the assignee or any assignment removed.
    p.evaluate("""() => {
      const setter = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'sm-assign') {
          Storage.prototype.setItem = setter;
          throw new DOMException('Fixture write refused', 'QuotaExceededError');
        }
        return setter.call(this, key, value);
      };
    }""")
    ask()
    activate(loc("#ask-ok"))
    expect(loc("#toast")).to_contain_text("Could not save")
    expect(row).to_be_visible()
    assert saved() == original

    ask()
    expect(loc("#ask-ok")).to_have_text("Remove assignee")
    activate(loc("#ask-ok"))
    expect(row).to_have_count(0)
    expect(loc("#emp-list")).to_contain_text("Other assignee")
    expect(loc("#emp-open")).to_be_focused()
    assert saved()[1] == {"82": 42} and [e["id"] for e in saved()[0]] == [42] and saved()[2] == original[2]
    activate(loc("#toast").get_by_role("button", name="Undo", exact=True))
    expect(row).to_be_visible()
    assert [e["id"] for e in saved()[0]] == [41, 42] and saved()[1:] == original[1:]
    p.reload()
    expect(row).to_contain_text("1 open, 0 posted")
    p.goto(BASE + "#queue")
    expect(loc('#posts [data-post-id="81"]')).to_contain_text("Fixture assignee")
    expect(loc('#posts [data-post-id="82"]')).to_contain_text("Other assignee")

    # Confirming an older dialog must not discard a newer roster edit.
    p.goto(BASE + "#team")
    activate(remove)
    expect(loc("#ask-ok")).to_be_visible()
    second = ctx.new_page()
    second.goto(BASE + "#team")
    second.locator('#emp-list [data-employee-id="42"]').get_by_role("button", name="Edit", exact=True).click()
    second.locator("#emp-name").fill("Other assignee, updated in another tab")
    second.locator("#emp-save").click()
    expect(second.locator("#emp-list")).to_contain_text("Other assignee, updated in another tab")
    newer = saved()
    activate(loc("#ask-ok"))
    expect(loc("#toast")).to_contain_text("Nothing was removed")
    assert saved() == newer
    second.close()

    # Identical roster/assignments are not enough if the persisted session changed.
    p.reload()
    activate(remove)
    expect(loc("#ask-ok")).to_be_visible()
    p.evaluate("""localStorage.setItem('sm-backend',JSON.stringify({
        url:'http://localhost:8927',email:'other-local@example.invalid',token:'synthetic-only'
    }))""")
    activate(loc("#ask-ok"))
    expect(loc("#toast")).to_contain_text("The browser session changed")
    assert saved() == newer
    p.evaluate("localStorage.removeItem('sm-backend')")
    activate(remove)
    activate(loc("#ask-ok"))
    expect(row).to_have_count(0)
    removed = saved()
    p.evaluate("localStorage.setItem('sm-local-owner','other-browser-owner')")
    activate(loc("#toast").get_by_role("button", name="Undo", exact=True))
    expect(loc("#toast")).to_contain_text("Undo was not applied")
    assert saved() == removed
    assert not traffic, traffic
    print(width, "PASS cancel, storage rollback, confirm, Undo, reload, stale confirmation, pinned session/owner and exact assignments", flush=True)
    ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox"])
    for width in (320, 390, 1440):
        run(browser, width)
    browser.close()
