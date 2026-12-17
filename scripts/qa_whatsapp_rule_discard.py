"""Use real WhatsApp Local practice to discard a fictional draft without writing it."""
import argparse
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = "http://omni-rule-discard.test"
ROOT = Path(__file__).resolve().parents[1]
KEY = "sm-wa-local-rule-drafts"


def run(browser, width, observe):
    touch = width < 760
    c = browser.new_context(viewport={"width": width, "height": 900}, has_touch=touch,
                            is_mobile=touch, service_workers="block", reduced_motion="reduce")
    writes = []
    def route(r):
        req = r.request
        u = urlsplit(req.url)
        if req.method != "GET" or u.netloc != "omni-rule-discard.test" or u.path.startswith("/api/"):
            writes.append((req.method, u.netloc, u.path))
            return r.abort()
        asset = ROOT / (u.path.strip("/") or "index.html")
        return r.fulfill(path=asset) if asset.is_file() else r.abort()
    c.route("**/*", route)
    p = c.new_page()
    p.set_default_timeout(10000)
    l = p.locator
    p.goto(BASE + "/#whatsapp")
    l("#entry-manual").click()
    l("#wa-inbox-local-btn").click()
    l("#wa-rule-preview summary").click()
    kind, reply, pause = l("#wa-rule-kind"), l("#wa-rule-text"), l("#wa-rule-paused")
    saved, experiment = "Saved fictional welcome", "Try a different preview only"
    discard = p.get_by_role("button", name="Discard changes", exact=True)
    preview = p.get_by_role("button", name="Preview rule", exact=True)
    expect(discard).to_be_hidden()
    reply.fill(saved)
    l("#wa-rule-save").click()
    baseline = p.evaluate("key=>localStorage.getItem(key)", KEY)
    reply.fill(experiment)
    pause.check()
    kind.select_option("keyword")
    expect(kind).to_have_value("welcome")
    expect(reply).to_have_value(experiment)
    if observe:
        expect(l("#wa-rule-status")).to_have_text("Save this draft before switching rules.")
        expect(discard).to_have_count(0)
        assert p.evaluate("key=>localStorage.getItem(key)", KEY) == baseline
        print(width, "BEFORE: an experiment traps navigation behind Save; no discard control", flush=True)
        c.close()
        return
    expect(l("#wa-rule-status")).to_contain_text("discard your changes")
    expect(discard).to_be_visible()
    if touch:
        assert discard.bounding_box()["height"] >= 44
    discard.click()
    expect(l("#ask-dialog")).to_be_visible()
    expect(l("#ask-cancel")).to_be_focused()
    l("#ask-cancel").click()
    expect(reply).to_have_value(experiment)
    expect(pause).to_be_checked()
    expect(discard).to_be_focused()
    discard.click()
    expect(l("#ask-msg")).to_contain_text("Keep the last saved draft")
    p.get_by_role("button", name="Discard changes", exact=True).last.click()
    expect(l("#ask-dialog")).to_be_hidden()
    expect(reply).to_have_value(saved)
    expect(reply).to_be_focused()
    expect(pause).not_to_be_checked()
    expect(discard).to_be_hidden()
    assert p.evaluate("key=>localStorage.getItem(key)", KEY) == baseline

    kind.select_option("keyword")
    expect(kind).to_have_value("keyword")
    l("#wa-rule-keyword").fill("Fictional match")
    l("#wa-rule-sample").fill("Fictional match within a longer sentence")
    reply.fill(experiment)
    preview.click()
    expect(l("#wa-rule-result")).to_contain_text(experiment)
    discard.click()
    p.get_by_role("button", name="Discard changes", exact=True).last.click()
    expect(l("#wa-rule-result")).to_be_hidden()
    expect(l("#wa-rule-keyword")).to_have_value("")
    expect(l("#wa-rule-sample")).to_have_value("")
    expect(reply).to_have_value("")
    kind.select_option("welcome")
    expect(reply).to_have_value(saved)
    p.reload()
    l("#wa-inbox-local-btn").click()
    l("#wa-rule-preview summary").click()
    expect(reply).to_have_value(saved)
    assert p.evaluate("key=>localStorage.getItem(key)", KEY) == baseline
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not writes, writes
    print(width, "PASS cancel/confirm, exact saved draft, independent rule switch and reload, no write", flush=True)
    c.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--observe", action="store_true")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox", "--disable-dev-shm-usage"])
        for width in (320, 390, 1440):
            run(browser, width, args.observe)
        browser.close()
