"""Calendar dates keep exact filters and a successful draft save opens only its row."""
import json
import os
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture, DAY, OTHER

base = "http://127.0.0.1:8937/"
rows = [dict(id=100+i, platform="Instagram", account="@fixture_studio", date=DAY,
             time=f"10:0{i}", text=f"Selected draft {i}", status="draft") for i in range(4)]
rows += [dict(rows[0], id=301, platform="YouTube", text="Other platform"),
         dict(rows[0], id=302, status="ready", text="Other status"),
         dict(rows[0], id=303, date=OTHER, text="Other date")]
seed={"sm-posts":rows,"sm-accounts-list":[{"name":"Instagram","user":"@fixture_studio"}]}

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=["--no-sandbox"])
    for width in (320,390,1440):
        ctx,p,act,go,open_day,traffic,writes=browser_fixture(browser,base,width,seed)
        l=p.locator
        p.goto(base+"#calendar")
        l("#cal-workspace").select_option("personal")
        l("#cal-platform").select_option("Instagram")
        l("#cal-status").select_option("draft")
        open_day()
        cards=l("#posts .item[data-post-id]")
        exact=lambda: set(cards.evaluate_all("(es)=>es.map(e=>e.dataset.postId)"))=={"100","101","102","103"}
        expect(cards).to_have_count(4); assert exact()
        expect(l("#q-day-scope")).to_contain_text("Instagram · Draft")
        p.reload()
        expect(cards).to_have_count(4); assert exact()
        expect(l("#q-platform")).to_have_value("Instagram")
        expect(l("#q-filter")).to_have_value("draft")
        p.go_back()
        expect(l("#s-calendar")).to_be_visible()
        p.go_forward()
        expect(cards).to_have_count(4); assert exact()
        act(l("#s-queue").get_by_role("button",name="New post",exact=True))
        expect(l("#p-date")).to_have_value(DAY)
        expect(l("#p-status")).to_have_value("draft")
        l("#p-text").fill("Exact saved draft from Calendar")
        l("#p-comment").fill("Remember this first comment")
        act(l("#add-post-btn"))
        before=p.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
        current=next(r for r in before if r["text"]=="Exact saved draft from Calendar")
        assert len(before)==len(rows)+1
        act(l("#toast").get_by_role("button",name="Open in Queue",exact=True))
        expect(p).to_have_url(base+f'#queue?post={current["id"]}')
        expect(cards).to_have_count(1)
        post=l(f'#posts .item[data-post-id="{current["id"]}"]')
        expect(post).to_contain_text("Exact saved draft from Calendar")
        p.reload(); expect(post).to_be_visible()
        act(post.locator('[data-act="editPost"]'))
        expect(l("#p-text")).to_have_value("Exact saved draft from Calendar")
        expect(l("#p-comment")).to_have_value("Remember this first comment")
        assert p.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")==before
        assert not traffic and not writes
        ctx.close()
        print(width,"PASS Calendar filters survive Back/reload; first comment and exact Draft reopen; no sends",flush=True)
    browser.close()
