"""Exercise the existing Ideas Board as a local capture to Queue-draft workflow."""
from io import BytesIO
from pathlib import Path
import os
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8794/"
TITLE = "Small studio shoot"
NOTES = "Capture the setup.\n\nEnd on the final composition."
CAPTION = TITLE + "\n\n" + NOTES
PREVIOUS = "Unrelated caption that must be preserved"
stream = BytesIO()
Image.new("RGB", (34, 20), "blue").save(stream, format="PNG")
MEDIA = {"name": "existing-cover.png", "mimeType": "image/png", "buffer": stream.getvalue()}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 900}, is_mobile=width < 500,
                                  has_touch=width < 500, service_workers="block")
        external = []

        def serve(route):
            url = urlsplit(route.request.url)
            if url.netloc != urlsplit(BASE).netloc or url.path.startswith("/api/") or route.request.method != "GET":
                external.append(route.request.url)
                return route.abort()
            path = ROOT / (url.path.strip("/") or "index.html")
            return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

        ctx.route("**/*", serve)
        p = ctx.new_page()
        p.on("dialog", lambda d: d.accept() if d.type == "beforeunload" else d.dismiss())
        p.add_init_script("""if(window===window.top && !localStorage.getItem('sm-accounts-list'))
            localStorage.setItem('sm-accounts-list', JSON.stringify([{name:'Instagram',user:'@idea_test'},
              {name:'LinkedIn Profile',user:'@never_select_this'}]));""")
        p.goto(BASE + "#composer")
        l = p.locator
        if l("#entry-manual").is_visible():
            l("#entry-manual").click()
        l("#p-account").select_option("@idea_test")
        l("#p-text").fill(PREVIOUS)
        l("#p-comment").fill("Unrelated first comment")
        l("#p-media-file").set_input_files(MEDIA)
        expect(l("#attached-media")).to_contain_text(MEDIA["name"])
        p.evaluate("openSection('library')")
        title, notes = l("#idea-title"), l("#idea-notes")

        def capture(text, body):
            title.fill(text)
            l("#idea-channel").select_option("LinkedIn Profile")
            notes.fill(body)
            l("#idea-add-btn").click()

        capture(TITLE, NOTES)
        card = l("#ideas-board .idea-card")
        expect(card).to_have_count(1)
        handoff = card.locator("[data-idea-to-post]")
        post_records = lambda: p.evaluate("JSON.parse(localStorage.getItem('sm-posts') || '[]')")
        draft_raw = lambda: p.evaluate("localStorage.getItem('sm-composer-draft-v2')")
        idea_raw = lambda: p.evaluate("localStorage.getItem('sm-ideas')")
        current_draft = draft_raw()
        handoff.click()
        expect(l("#ask-cancel")).to_be_focused(timeout=2500)
        p.keyboard.press("Escape")
        expect(l("#s-library")).to_be_visible()
        expect(handoff).to_be_focused()
        assert draft_raw() == current_draft and post_records() == []
        expect(card.locator("p.desc")).to_have_text(NOTES)
        capture("  SMALL  studio shoot  ", NOTES)
        expect(card).to_have_count(1)
        expect(l("#toast")).to_contain_text("already saved")
        expect(title).to_have_value("  SMALL  studio shoot  ")
        l("#lib-search").fill("final composition")
        expect(card).to_have_count(1)
        card.locator("[data-idea-stage-select]").select_option("ready")
        expect(card.locator("[data-idea-stage-select]")).to_have_value("ready")
        expect(card.locator("[data-idea-stage-select]")).to_be_focused()
        l("#lib-search").fill("")
        original = idea_raw()
        p.evaluate("() => {editId=71}")
        handoff.click()
        expect(l("#toast")).to_contain_text("Finish the open edit")
        assert p.evaluate("editId") == 71
        p.evaluate("() => {editId=null}")
        handoff.focus()
        p.keyboard.press("Enter")
        expect(l("#ask-cancel")).to_be_focused()
        expect(l("#ask-msg")).to_contain_text("LinkedIn Profile")
        p.evaluate("""() => {
            const ideas=JSON.parse(localStorage.getItem('sm-ideas'));
            ideas[0].title='Newer idea'; localStorage.setItem('sm-ideas',JSON.stringify(ideas));
        }""")
        l("#ask-ok").click()
        expect(l("#toast")).to_contain_text("idea changed")
        assert draft_raw() == current_draft and post_records() == []
        p.evaluate("raw=>localStorage.setItem('sm-ideas',raw)", original)
        handoff.click()
        expect(l("#ask-cancel")).to_be_focused()
        p.evaluate("""() => {
            const k='sm-composer-draft-v2', draft=JSON.parse(localStorage.getItem(k));
            draft.text='Newer work in another tab';localStorage.setItem(k,JSON.stringify(draft));
        }""")
        l("#ask-ok").click()
        expect(l("#toast")).to_contain_text("draft changed")
        assert "Newer work in another tab" in draft_raw()
        p.evaluate("raw=>localStorage.setItem('sm-composer-draft-v2',raw)", current_draft)
        handoff.click()
        expect(l("#ask-cancel")).to_be_focused()
        p.evaluate("""() => {
            window.realSet=Storage.prototype.setItem;
            Storage.prototype.setItem=function(k,v) {
              if(k==='sm-composer-draft-v2') throw new DOMException('test','QuotaExceededError');
              return window.realSet.call(this,k,v);
            }
        }""")
        l("#ask-ok").click()
        expect(l("#toast")).to_contain_text("previous caption was kept")
        assert l("#p-text").input_value() == PREVIOUS and draft_raw() == current_draft
        p.evaluate("()=>{Storage.prototype.setItem=window.realSet}")
        handoff.click()
        expect(l("#ask-cancel")).to_be_focused()
        l("#ask-ok").click()
        expect(l("#s-composer")).to_be_visible()
        expect(l("#p-text")).to_be_focused()
        expect(l("#p-text")).to_have_value(CAPTION)
        expect(l("#p-account")).to_have_value("@idea_test")
        expect(l("#p-platform")).to_have_value("Instagram")
        expect(l("#p-status")).to_have_value("draft")
        expect(l("#p-comment")).to_have_value("Unrelated first comment")
        expect(l("#attached-media")).to_contain_text(MEDIA["name"])
        assert post_records() == []
        p.reload()
        expect(l("#p-text")).to_have_value(CAPTION)
        expect(l("#p-account")).to_have_value("@idea_test")
        expect(l("#attached-media")).to_contain_text(MEDIA["name"])
        l("#p-text").fill(CAPTION + "\n\nEdited from the saved idea.")
        l("#add-post-btn").click()
        expect(l("#toast")).to_contain_text("Added to queue")
        posts = post_records()
        assert len(posts) == 1
        assert posts[0]["status"] == "draft" and posts[0]["account"] == "@idea_test"
        assert posts[0]["text"] == CAPTION + "\n\nEdited from the saved idea."
        assert posts[0]["comment"] == "Unrelated first comment" and posts[0]["media"].startswith("data:image/")
        p.evaluate("openSection('queue')")
        expect(l("#posts .item")).to_contain_text("Edited from the saved idea.")
        p.evaluate("openSection('library')")
        expect(card).to_have_count(1)
        assert idea_raw() == original
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not external, external
        print(f"{width}px: capture, stage, duplicate, cancel, stale source/draft, quota, exact reload and explicit Queue Draft", flush=True)
        ctx.close()
    browser.close()
