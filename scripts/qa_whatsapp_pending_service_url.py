"""Local fixture: readiness never belongs to the unsaved URL shown in the form."""
import argparse
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8937"
A = "https://localhost:4061/qa-a"
B = "https://localhost:4062/qa-b"
KEY = "sm-whatsapp-url"


def run(browser, width, baseline):
    touch = width < 760
    c = browser.new_context(viewport={"width": width, "height": 900}, has_touch=touch,
                            is_mobile=touch, service_workers="block", reduced_motion="reduce")
    seen, held, unexpected = [], [], []
    holding = False
    cors = {"Access-Control-Allow-Origin": "*"}
    ready = {"service": "whatsapp-automation-tool-api", "status": "ready", "mode": "stub",
             "checks": {"database": "memory", "storeBackend": "fixture", "aiMode": "fixture"}}

    def route(r):
        req = r.request
        u = urlsplit(req.url)
        if u.netloc == "localhost:8937" and req.method == "GET" and not u.path.startswith("/api/"):
            file = ROOT / (u.path.strip("/") or "index.html")
            return r.fulfill(path=file) if file.is_file() else r.abort()
        if req.method == "GET" and req.url in (A + "/ready", B + "/ready"):
            seen.append(req.url)
            if req.url == B + "/ready":
                return r.fulfill(status=503, json={**ready, "status": "not_ready"}, headers=cors)
            if holding:
                held.append(r)
                return
            return r.fulfill(json=ready, headers=cors)
        unexpected.append((req.method, req.url))
        return r.abort()

    c.route("**/*", route)
    p = c.new_page()
    p.set_default_timeout(11000)
    l = p.locator
    p.goto(BASE + "/#whatsapp")
    l("#entry-manual").click()
    l("#wa-companion > summary").click()
    l("#wa-setup-guide > summary").click()
    field, status, link = l("#wa-url"), l("#wa-status"), l("#wa-open")
    save = p.get_by_role("button", name="Save and check", exact=True)
    retry = p.get_by_role("button", name="Check again", exact=True)
    field.fill(A)
    save.click()
    expect(status).to_contain_text("ready in test mode")
    expect(link).to_have_attribute("href", A + "/")
    saved = p.evaluate("key=>localStorage.getItem(key)", KEY)
    field.fill(B)
    if baseline:
        expect(status).to_contain_text("ready in test mode")
        expect(link).to_have_attribute("href", A + "/")
        with p.expect_request(A + "/ready"):
            retry.click()
        expect(status).to_contain_text("ready in test mode")
        assert seen == [A + "/ready", A + "/ready"]
        print(width, "BEFORE: form shows B while the Ready status, link and Check again mean A", flush=True)
        c.close()
        return

    expect(status).to_contain_text("Save and check")
    expect(l("#wa-facts")).to_be_empty()
    expect(link).to_be_hidden()
    expect(retry).to_be_disabled()
    assert p.evaluate("key=>localStorage.getItem(key)", KEY) == saved
    assert seen == [A + "/ready"]

    # A same-tab detour must not replace the dirty address or recheck the old service.
    field.evaluate("(node) => node.blur()")
    p.evaluate("location.hash = 'accounts'")
    expect(l("#s-accounts")).to_be_visible()
    p.evaluate("location.hash = 'whatsapp'")
    expect(l("#s-whatsapp")).to_be_visible()
    expect(field).to_have_value(B)
    expect(status).to_contain_text("Save and check")
    expect(link).to_be_hidden()
    assert seen == [A + "/ready"]

    # Normalizing a trailing slash is still the saved address. It enables Retry
    # but does not silently restore a readiness result or fire a request.
    field.fill(A + "/")
    expect(retry).to_be_enabled()
    expect(status).not_to_contain_text("ready in test mode")
    assert seen == [A + "/ready"]
    holding = True
    with p.expect_request(A + "/ready"):
        retry.click()
    field.fill(B)
    expect(status).to_contain_text("Save and check")
    assert len(held) == 1, held
    with p.expect_response(B + "/ready") as response_b:
        save.click()
    assert response_b.value.status == 503
    expect(status).to_contain_text("not ready")
    expect(field).to_have_value(B)
    expect(link).to_have_attribute("href", B + "/")
    with p.expect_response(A + "/ready"):
        held.pop().fulfill(json=ready, headers=cors)
    p.wait_for_load_state("networkidle")
    expect(status).to_contain_text("not ready")
    expect(link).to_have_attribute("href", B + "/")
    expect(retry).to_be_enabled()
    assert seen == [A + "/ready", A + "/ready", B + "/ready"]
    assert not unexpected, unexpected
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    c.close()
    print(width, "PASS pending address clears old facts/link; normalized restore stays passive; late A cannot override B", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--observe", action="store_true")
    args = parser.parse_args()
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"], args=["--no-sandbox", "--disable-dev-shm-usage"])
        for w in (320, 390, 1440):
            run(b, w, args.observe)
        b.close()
