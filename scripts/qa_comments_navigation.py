"""Independent Comments navigation and zero provider reads on entry."""
import os
from playwright.sync_api import expect,sync_playwright
from qa_queue_day_compose import browser_fixture

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390,1440):
        base="http://comments-navigation.test/"
        ctx,p,act,_,_,traffic,writes=browser_fixture(browser,base,width,{})
        try:
            l=p.locator
            p.goto(base+"#comments")
            expect(l("#comments-title")).to_have_text("Comments")
            expect(l("#s-comments")).to_be_visible()
            expect(l("#s-inbox")).to_be_hidden()
            expect(l("#nav [data-s=comments]")).to_have_attribute("aria-current","page")
            expect(l("#s-comments").get_by_text("Public YouTube video comments",exact=True)).to_be_visible()
            expect(l("#s-comments").locator("summary").filter(has_text="Instagram comments")).to_be_visible()
            expect(l("#s-comments").get_by_text("Read-only",exact=False).first).to_be_visible()
            p.reload()
            expect(l("#s-comments")).to_be_visible()
            if width<760:
                act(l("#more-open"))
                expect(l('[data-more-section="comments"]')).to_be_visible()
                act(l('[data-more-section="inbox"]'))
            else: act(l('#nav [data-s="inbox"]'))
            if l("#entry-manual").is_visible(): act(l("#entry-manual"))
            expect(l("#s-inbox")).to_be_visible()
            expect(l("#s-inbox .yt-comments")).to_have_count(0)
            expect(l('#s-inbox [href="#comments"]')).to_have_count(0)
            toggle=l("#in-sources-toggle")
            expect(toggle).to_have_attribute("aria-expanded","true")
            act(toggle)
            expect(l("#in-sources")).to_be_hidden()
            act(toggle)
            expect(l("#s-inbox").get_by_text("Facebook and Instagram messages",exact=True)).to_be_visible()
            expect(l("#s-inbox").get_by_text("Instagram comments",exact=True)).to_be_hidden()
            expect(l('#s-inbox [href="#analytics"],#s-inbox [href="#accounts"]')).to_have_count(0)
            for section in ("analytics", "accounts"):
                expect(l(f'#nav [data-s="{section}"]')).to_have_count(1)
                expect(l(f'#more-list [data-more-section="{section}"]')).to_have_count(1)
            expect(l('#nav [data-s="whatsapp"]')).to_have_count(1)
            assert p.evaluate("document.documentElement.scrollWidth===innerWidth")
            p.goto(base+"#whatsapp")
            expect(l("#wa-inbox-status")).to_contain_text("Sign in to see workspace conversations")
            expect(l("#wa-inbox-signin")).to_be_visible()
            assert not traffic and not writes
            print(width,"PASS separate Comments, Inbox and WhatsApp routes; no provider activity",flush=True)
        finally:
            ctx.close()
    browser.close()
