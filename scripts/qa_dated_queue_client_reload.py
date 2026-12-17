"""Reload a dated client Queue without broadening to other same-date posts."""
import os
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture, DAY

BASE = "http://127.0.0.1:8937/"
common = dict(platform="Instagram", account="@fictional", date=DAY, status="draft", time="10:00")
posts = [dict(common, id=10+i, text=f"Example A {i}", customer_id="a") for i in range(4)]
posts += [dict(common, id=30, text="Different client", customer_id="b")]
seed = {"sm-posts": posts, "sm-client-groups": [{"id": "a", "name": "Example A"}, {"id": "b", "name": "Example B"}]}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        ctx, p, act, go, open_day, traffic, writes = browser_fixture(browser, BASE, width, seed)
        l = p.locator
        p.goto(BASE + "#calendar")
        l("#au-cal-client-filter").select_option("a")
        l("#cal-platform").select_option("Instagram")
        l("#cal-status").select_option("draft")
        open_day()
        cards = l("#posts .item[data-post-id]")
        expect(cards).to_have_count(4)
        act(l("#nav [data-s=calendar]") if width >= 760 else l("#bottomnav [data-s=calendar]"))
        p.go_back()
        expect(cards).to_have_count(4)
        p.reload()
        expect(cards).to_have_count(4)
        expect(l("#au-queue-client-banner")).to_contain_text("Example A")
        expect(p).to_have_url(BASE + "#queue")
        p.evaluate("""localStorage.setItem('sm-client-groups', JSON.stringify([{id:'b',name:'Example B'}]))""")
        p.reload()
        expect(l("#q-count")).to_have_text("Client filter unavailable")
        expect(cards).to_have_count(0)
        expect(l("#au-queue-client-banner")).to_contain_text("no longer available")
        act(l("#au-queue-client-banner").get_by_role("button",name="Clear client filter"))
        expect(cards).to_have_count(5)
        expect(l("#q-day-scope")).to_contain_text(DAY)
        expect(l("#q-platform")).to_have_value("Instagram")
        expect(l("#q-filter")).to_have_value("draft")
        p.reload()
        expect(cards).to_have_count(5)
        assert not writes and not traffic
        print(width,"PASS dated client Back, reload, missing group, explicit clear preserves day and filters",flush=True)
        ctx.close()
    browser.close()
