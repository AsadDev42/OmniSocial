"""A fictional rule rehearsal must obey the selected local test takeover."""
import argparse
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://omni-local-qa.test"
THREADS = "sm-wa-local-threads"
RULES = "sm-wa-local-rule-drafts"
REPLY = "Fictional business-hour reply"


def run(browser, width, observe):
    touch = width < 760
    ctx = browser.new_context(viewport={"width": width, "height": 900}, is_mobile=touch,
                              has_touch=touch, service_workers="block", reduced_motion="reduce")
    attempted = []

    def serve(route):
        req = route.request
        target = urlsplit(req.url)
        if target.netloc != "omni-local-qa.test" or target.path.startswith("/api/") or req.method != "GET":
            attempted.append((target.netloc, target.path, req.method))
            return route.abort()
        file = ROOT / (target.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.abort()

    ctx.route("**/*", serve)
    p = ctx.new_page()
    p.set_default_timeout(10000)
    loc = p.locator
    p.goto(ORIGIN + "/#whatsapp")
    expect(loc("#s-whatsapp")).to_be_visible()
    expect(loc("#wa-inbox-local-btn")).to_have_text("Try local practice")
    loc("#wa-inbox-local-btn").click()
    rules_panel = loc("#wa-rule-preview")
    rules_panel.locator("summary").click()
    rule_text, result = loc("#wa-rule-text"), loc("#wa-rule-result")
    preview = p.get_by_role("button", name="Preview rule", exact=True)
    takeover = loc("#wa-takeover-btn")
    sample = p.get_by_role("button", name="Sample inquiry", exact=False)
    rule_text.fill(REPLY)
    loc("#wa-rule-save").click()
    expect(loc("#wa-rule-status")).to_contain_text("saved in this browser")
    preview.click()
    expect(result).to_contain_text("nothing sent: " + REPLY)
    takeover.click()
    expect(takeover).to_have_attribute("aria-pressed", "true")
    if observe:
        preview.click()
        expect(result).to_contain_text("nothing sent: " + REPLY)
        print(width, "BEFORE: rule pretends it would respond even with Test takeover active", flush=True)
        ctx.close()
        return
    expect(result).to_be_hidden()
    context_line = loc("#wa-rule-context")
    expect(context_line).to_contain_text("Sample inquiry")
    expect(context_line).to_contain_text("takeover on")
    snapshot = p.evaluate("keys=>keys.map(k=>localStorage.getItem(k))", [THREADS, RULES])
    preview.click()
    expect(result).to_contain_text("human takeover")
    expect(result).not_to_contain_text(REPLY)
    assert p.evaluate("keys=>keys.map(k=>localStorage.getItem(k))", [THREADS, RULES]) == snapshot

    loc("#wa-inbox-new-local").click()
    for value in ("Second fictional conversation " + "x" * 96, "A different test message"):
        loc("#ask-input").fill(value)
        loc("#ask-ok").click()
    second = p.get_by_role("button", name="Second fictional conversation", exact=False)
    expect(second).to_have_attribute("aria-current", "true")
    expect(result).to_be_hidden()
    expect(context_line).to_contain_text("Second fictional conversation")
    expect(context_line).to_contain_text("takeover off")
    preview.click()
    expect(result).to_contain_text(REPLY)
    sample.click()
    expect(result).to_be_hidden()
    expect(context_line).to_contain_text("takeover on")
    preview.click()
    expect(result).to_contain_text("human takeover")
    expect(rule_text).to_have_value(REPLY)

    p.reload()
    loc("#wa-inbox-local-btn").click()
    sample.click()
    rules_panel.locator("summary").click()
    preview.click()
    expect(result).to_contain_text("human takeover")
    takeover.click()
    expect(result).to_be_hidden()
    preview.click()
    expect(result).to_contain_text("nothing sent: " + REPLY)
    loc("#wa-rule-paused").check()
    preview.click()
    expect(result).to_contain_text("This rule is paused")
    expect(result).not_to_contain_text(REPLY)
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")

    # An explicit fictional empty history keeps standalone previews usable.
    p.evaluate("key=>localStorage.setItem(key,'[]')", THREADS)
    p.reload()
    loc("#wa-inbox-local-btn").click()
    rules_panel.locator("summary").click()
    expect(context_line).to_contain_text("Standalone test event")
    preview.click()
    expect(result).to_contain_text("nothing sent: " + REPLY)
    assert not attempted, attempted
    ctx.close()
    print(width, "PASS exact local takeover blocks rule previews; switch, reload, pause, and resume never send", flush=True)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--observe", action="store_true")
    args = cli.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox","--disable-dev-shm-usage"])
        for width in (320, 390, 1440):
            run(browser, width, args.observe)
        browser.close()
