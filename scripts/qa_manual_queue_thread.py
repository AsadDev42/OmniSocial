"""Verify exact Personal thread handoff in Chromium without a provider."""
import json
import os
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

BASE = "http://127.0.0.1:8937/"
CAPTION = "Common opening line"
MEDIA = "https://thread-fixture.example.invalid/photo.jpg"

def trial(browser, width):
    own = dict(id=31, platform="Bluesky", account="@thread-one.example", text=CAPTION, status="draft",
               thread_items=[dict(text="One after the opening"), dict(text="Media part", media=MEDIA, alt_text="Yellow studio light")])
    other = dict(id=32, platform="Threads", account="@thread_two", text=CAPTION, status="draft")
    seed = {"sm-onboard-manual": 1, "sm-posts": [own, other],
            "sm-accounts-list": [dict(name=row["platform"], user=row["account"]) for row in [own, other]]}
    ctx, page, act, _, _, traffic, writes = browser_fixture(browser, BASE, width, seed)
    ctx.add_init_script("""window.copied=[]; Object.defineProperty(navigator,'clipboard',
      {value:{writeText:async value=>{if(window.rejectClipboard)throw new Error('Clipboard blocked');window.copied.push(value);}}});""")
    try:
        page.goto(BASE+"#queue")
        if page.locator("#entry-manual").is_visible():
            act(page.locator("#entry-manual"))
            page.goto(BASE+"#queue")
        own_card = page.locator('#posts [data-post-id="31"]')
        other_card = page.locator('#posts [data-post-id="32"]')
        thread = own_card.get_by_role("button", name="Open thread (3 parts)")
        expect(other_card.get_by_role("button", name="Open thread")).to_have_count(0)
        act(own_card.get_by_role("button", name="Edit", exact=True))
        act(page.locator("#cr-thread-summary"))
        act(page.locator("#cr-thread-panel").get_by_role("button", name="Move down", exact=True).first)
        expect(page.get_by_label("Thread item 2 text")).to_have_value("Media part")
        act(page.locator("#add-post-btn"))
        page.goto(BASE+"#queue")
        page.reload()
        before = page.evaluate("localStorage.getItem('sm-posts')")
        rows = json.loads(before)
        assert next(p for p in rows if p["id"] == 31)["thread_items"][0]["media"] == MEDIA
        act(thread)
        modal = page.get_by_role("dialog", name="Manual thread")
        expect(modal).to_be_visible()
        expect(modal.get_by_role("button", name="Close")).to_be_focused()
        expect(modal).to_contain_text("Bluesky · @thread-one.example")
        expect(modal.get_by_label("Part 1 text", exact=True)).to_have_value(CAPTION)
        expect(modal.get_by_label("Part 2 text", exact=True)).to_have_value("Media part")
        expect(modal.get_by_label("Part 2 media URL", exact=True)).to_have_value(MEDIA)
        expect(modal.get_by_label("Part 2 alt text", exact=True)).to_have_value("Yellow studio light")
        expect(modal.get_by_label("Part 3 text", exact=True)).to_have_value("One after the opening")
        assert modal.evaluate("el=>el.scrollWidth<=el.clientWidth")
        for name in ["Copy Part 2 media URL", "Copy Part 2 alt text", "Copy Part 3 text"]:
            act(modal.get_by_role("button", name=name, exact=True))
        assert page.evaluate("window.copied") == [MEDIA, "Yellow studio light", "One after the opening"]
        expect(modal.get_by_text("Copied.", exact=True)).to_be_visible()
        page.evaluate("window.rejectClipboard=true")
        act(modal.get_by_role("button", name="Copy Part 3 text", exact=True))
        expect(modal.get_by_text("Could not copy. Copy the selected text manually.")).to_be_visible()
        expect(modal.get_by_label("Part 3 text", exact=True)).to_be_focused()
        assert modal.get_by_label("Part 3 text", exact=True).evaluate("t=>t.selectionEnd===t.value.length")
        assert page.evaluate("localStorage.getItem('sm-posts')") == before
        page.keyboard.press("Escape")
        expect(modal).to_have_count(0)
        expect(thread).to_be_focused()
        act(thread)
        other_tab = ctx.new_page()
        other_tab.goto(BASE+"#queue")
        other_tab.evaluate("""()=>{const rows=JSON.parse(localStorage.getItem('sm-posts'));
          rows.find(p=>p.id===31).thread_items[1].text='New version from second tab';
          localStorage.setItem('sm-posts',JSON.stringify(rows));}""")
        expect(modal).to_have_count(0)
        assert page.evaluate("window.copied") == [MEDIA, "Yellow studio light", "One after the opening"]
        page.reload()
        act(thread)
        expect(modal.get_by_label("Part 3 text", exact=True)).to_have_value("New version from second tab")
        assert not traffic and not writes, (traffic, writes)
        print(width, "PASS saved order, exact account, independent copy, no mutations, Escape/focus, no outbound requests, stale tab")
    finally:
        ctx.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390,1440):
        trial(browser,width)
    browser.close()
