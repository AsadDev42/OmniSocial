"""Website trial: never silently replace a Personal draft or inherit a second destination."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = os.getenv("OMNI_GUARD_BASE", "http://home-guard.test/OmniSocial/")
KEY = "sm-composer-draft-v2"
TEXT = "A film in progress"
NEW = "https://example.invalid/teaser"
OLD = "https://example.invalid/trailer"
with sync_playwright() as pw:
    opts = {"proxy": {"server": os.environ["HTTPS_PROXY"]}} if BASE.startswith("https://") and os.getenv("HTTPS_PROXY") else {}
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"], **opts)
    for width in (320, 390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 820}, reduced_motion="reduce",
                                  has_touch=width < 500)
        errors = []
        def serve(r):
            if not r.request.url.startswith(BASE) or r.request.method != "GET":
                errors.append("unexpected request " + r.request.url)
                return r.abort()
            if BASE.startswith("https://"):
                return r.continue_()
            file = ROOT / urlsplit(r.request.url).path.removeprefix("/OmniSocial/")
            if file.is_dir():
                file /= "index.html"
            return r.fulfill(path=file) if file.is_file() else r.fulfill(status=404)
        ctx.route("**/*", serve)
        p = ctx.new_page()
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("dialog", lambda d: d.accept() if d.type == "beforeunload" else d.dismiss())
        p.set_default_timeout(4000)
        l = p.locator
        raw = lambda: p.evaluate("k=>localStorage.getItem(k)", KEY)
        def trial(pending=False):
            p.goto(BASE + "website/")
            l("#try-platform").select_option("Threads")
            l("#try-text").fill(TEXT)
            l("#try-comment").fill("New first comment")
            l("#try-media").fill(NEW)
            l("#try-form button[type=submit]").click()
            p.wait_for_url(BASE + "index.html#composer")
            if not pending:
                p.wait_for_function("sessionStorage.getItem('sm-try-caption') === null")

        trial(pending=True)
        expect(l("#entry-manual")).to_be_visible()
        assert raw() is None
        p.reload()
        expect(l("#entry-manual")).to_be_visible()
        assert raw() is None
        l("#entry-manual").click()
        expect(l("#p-text")).to_be_visible()
        expect(l("#p-text")).to_have_value(TEXT)
        expect(l("#p-platform")).to_have_value("Threads")
        assert json.loads(raw())["savedAt"] > 0
        l("#p-platform").select_option("Instagram")
        l("#p-text").fill(TEXT)
        l("#p-media").fill(OLD)
        l("#p-comment").fill("Original first comment")
        l("#p-date").fill("2030-01-10")
        l("#p-time").fill("15:10")
        p.evaluate("() => {window.__setCrossSelection(['Facebook Page'], {'Facebook Page':'@other'}); saveComposerDraft()}")
        initial = raw()
        trial()
        print(width, "saved draft still intact before decision:", initial == raw(),
              "platform:", l("#p-platform").input_value(), "cross:", json.loads(raw())["cross"], flush=True)
        expect(l("#ask-cancel")).to_be_focused(timeout=2300)
        expect(l("#ask-msg")).to_contain_text("Threads")
        p.keyboard.press("Escape")
        assert raw() == initial
        expect(l("#p-platform")).to_have_value("Instagram")
        expect(l("#p-media")).to_have_value(OLD)
        expect(l("#p-comment")).to_have_value("Original first comment")
        expect(l("#p-date")).to_have_value("2030-01-10")
        trial()
        l("#ask-ok").click()
        expect(l("#p-platform")).to_have_value("Threads")
        p.reload()
        expect(l("#p-text")).to_have_value(TEXT)
        expect(l("#p-media")).to_have_value(NEW)
        expect(l("#p-comment")).to_have_value("New first comment")
        expect(l("#p-account")).to_have_value("")
        row = json.loads(raw())
        assert row["status"] == "draft" and row["type"] == "post"
        assert not any(row[k] for k in ("workspace", "assignee", "account", "date", "time", "cross", "crossAccounts", "variants"))
        assert row["recycle"] == "0"
        l("#p-text").fill("")
        l("#p-comment").fill("")
        l("#p-media").fill(OLD)
        media_only = raw()
        trial()
        expect(l("#ask-cancel")).to_be_focused()
        l("#ask-cancel").click()
        assert raw() == media_only
        trial()
        expect(l("#ask-cancel")).to_be_focused()
        other = ctx.new_page()
        other.goto(BASE + "index.html#composer")
        other.locator("#p-text").fill("Newest edit in another tab")
        latest = raw()
        assert latest != media_only
        l("#ask-ok").click()
        expect(l("#ask-msg")).to_contain_text("changed")
        assert raw() == latest
        expect(l("#ask-details textarea")).to_have_value(TEXT+"\n\n"+NEW+"\n\nNew first comment")
        l("#ask-ok").click()
        other.close()
        ctx.add_init_script("""const setter=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){
            if(k==='sm-composer-draft-v2')throw new DOMException('Full','QuotaExceededError');
            return setter.call(this,k,v)};
        """)
        trial()
        expect(l("#ask-cancel")).to_be_focused()
        l("#ask-ok").click()
        expect(l("#ask-msg")).to_contain_text("could not save")
        expect(l("#p-text")).to_have_value("Newest edit in another tab")
        assert raw() == latest
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth && !JSON.parse(localStorage.getItem('sm-posts')||'[]').length")
        assert not errors, errors
        print(width,"cancel/replacement, unassigned Personal reload, media-only, stale tab, quota, no posts",flush=True)
        ctx.close()
    browser.close()
