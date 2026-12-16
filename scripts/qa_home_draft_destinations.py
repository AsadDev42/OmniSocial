"""Homepage draft destinations and weighted X rendering through the same-tab handoff."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://home-try.test/OmniSocial/"
KEY = "sm-try-caption"
X = "X (Twitter)"
WIDE = "界"
EMOJI = "👩‍💻"
URL = "https://example.com/" + "a" * 110
SAMPLES = [
    (WIDE * 141, 282),
    ("a" * 280, 280),
    (EMOJI * 141, 282),
    ("e\u0301" * 141, 141),
    ("a" * 258 + " " + URL, 282),
]

def route(r):
    if not r.request.url.startswith(BASE):
        return r.abort()
    path = urlsplit(r.request.url).path.removeprefix("/OmniSocial/")
    p = ROOT / path
    if p.is_dir():
        p /= "index.html"
    return r.fulfill(path=p) if p.is_file() else r.fulfill(status=404)

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for w in (320, 390, 1440):
        c = b.new_context(viewport={"width": w, "height": 900}, reduced_motion="reduce")
        c.route("**/*", route)
        p = c.new_page()
        p.on("dialog", lambda d: d.dismiss())
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.goto(BASE + "website/")
        sel = p.locator("#try-platform")
        caption = p.locator("#try-text")
        count = p.locator("#try-count")
        overflow = p.locator("#try-card .pv-cut")
        submit = p.locator("#try-form button[type=submit]")
        sel.select_option(X)
        for text, expected in SAMPLES:
            caption.fill(text)
            expect(count).to_contain_text(f"{expected} / 280 weighted characters")
            if expected > 280:
                expect(count).to_contain_text(f"{expected - 280} over")
                expect(overflow).to_have_text(URL if text.endswith(URL) else text[-len(EMOJI):] if text.endswith(EMOJI) else WIDE)
            else:
                expect(overflow).to_have_count(0)
        # A valid URL consumes 23 weighted characters; fill its remaining space.
        caption.fill("a" * 256 + " " + URL)
        expect(count).to_contain_text("280 / 280 weighted characters")
        expect(overflow).to_have_count(0)
        p.locator("#try-comment").fill("One first comment")
        p.locator("#try-media").fill("https://example.test/clip.mp4")
        before = caption.input_value()

        # Separate messaging must not navigate away, write the feed-draft key
        # or erase any of the three fields currently being edited.
        assert "WhatsApp Business" not in sel.locator("option").all_text_contents()
        link = p.get_by_role("link", name="Open WhatsApp messaging (new tab)")
        expect(link).to_have_attribute("target", "_blank")
        with c.expect_page() as new:
            link.click()
        child = new.value
        child.wait_for_url(BASE + "index.html#whatsapp")
        assert child.evaluate(f"sessionStorage.getItem({KEY!r})") is None
        assert p.url == BASE + "website/"
        assert p.evaluate(f"sessionStorage.getItem({KEY!r})") is None
        child.close()
        expect(caption).to_have_value(before)
        expect(p.locator("#try-comment")).to_have_value("One first comment")
        expect(p.locator("#try-media")).to_have_value("https://example.test/clip.mp4")
        expect(sel).to_have_value(X)

        # A stale/non-post selection should not inject or silently create a draft.
        sel.evaluate("""el => {
          el.add(new Option('WhatsApp Business', 'WhatsApp Business'));
          el.value = 'WhatsApp Business';
        }""")
        submit.click()
        expect(count).to_contain_text("Select a posting platform")
        assert p.url == BASE + "website/"
        assert p.evaluate(f"sessionStorage.getItem({KEY!r})") is None
        expect(caption).to_have_value(before)

        # Validate browser-local composer parity and keep every original field
        # even when a caption exceeds the publishing limit.
        sel.select_option(X)
        caption.fill(WIDE * 140 + EMOJI + " " + URL)
        expected = p.evaluate("(text)=>OmniXText.parseTweet(text).weightedLength", caption.input_value())
        expect(count).to_contain_text(f"{expected} / 280 weighted characters")
        before = caption.input_value()
        submit.click()
        p.wait_for_url(BASE + "index.html#composer")
        expect(p.locator("#entry-manual")).to_be_visible()
        p.locator("#entry-manual").click()
        expect(p.locator("#p-text")).to_be_visible()
        expect(p.locator("#p-text")).to_have_value(before)
        expect(p.locator("#p-platform")).to_have_value(X)
        expect(p.locator("#p-comment")).to_have_value("One first comment")
        expect(p.locator("#p-media")).to_have_value("https://example.test/clip.mp4")
        expect(p.locator("#pv-count")).to_contain_text(f"{expected} / 280")
        assert p.evaluate(f"sessionStorage.getItem({KEY!r})") is None
        assert not urlsplit(p.url).query
        assert not errors, errors
        print(w, "weighted count, exact red overflow, valid URL, separate WhatsApp and private Composer parity passed", flush=True)
        c.close()

    c = b.new_context()
    c.route("**/*", route)
    c.route("**/backend/vendor/x-text.js", lambda r: r.abort())
    p = c.new_page()
    p.goto(BASE + "website/")
    p.locator("#try-platform").select_option(X)
    p.locator("#try-text").fill(WIDE * 141)
    expect(p.locator("#try-count")).to_contain_text("X character count unavailable")
    expect(p.locator("#try-card .pv-cut")).to_have_count(0)
    expect(p.locator("#try-text")).to_have_value(WIDE * 141)
    p.locator("#try-platform").select_option("Threads")
    expect(p.locator("#try-count")).to_contain_text("141 / 500 characters")
    print("Missing parser: no misleading count or cut; caption retained on platform switch", flush=True)
    b.close()
