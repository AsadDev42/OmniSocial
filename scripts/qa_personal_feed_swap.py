"""Local-only Calendar feed swap. No server or social account required."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8981/"
MEDIA = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII="
ALPHA = "@qa_alpha"


def draft(n, text, **kw):
    return dict(id=n, platform="Instagram", account=ALPHA, text=text, status="draft",
                date=f"2030-10-{n:02}", time=f"{n:02}:15", timezone="America/New_York") | kw


ROWS = [
    draft(2, "Autumn cover", media=MEDIA, order=42, comment="Details"),
    draft(3, "Next edition", order=7, variants={"Instagram": "New issue"}),
    draft(4, "Story", post_type="story"), draft(5, "Review", status="review"),
    draft(6, "Approved", status="ready"), draft(7, "Synced", server_id=94),
    draft(8, "Other brand", account="@qa_beta"), draft(9, "Other platform", platform="TikTok"),
    draft(10, "No clock", time=""), draft(11, "No date", date=""),
    draft(12, "Past", date="2020-09-01"), draft(13, "Recorded", date="2020-09-01", status="posted"),
    draft(14, "Other time zone", timezone="UTC"),
    draft(15, "Repeated hour", date="2030-11-03", time="01:30"),
    draft(16, "Same time"), draft(17, "Second at same time", date="2030-10-16", time="16:15")
]
SEED = {"sm-accounts-list": [{"name": "Instagram — Alpha", "user": ALPHA},
                              {"name": "Instagram — Beta", "user": "@qa_beta"}], "sm-posts": ROWS}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        context = browser.new_context(viewport={"width": width, "height": 900}, has_touch=width < 700,
                                      is_mobile=width < 700, service_workers="block")
        requests, errors = [], []

        def serve(route):
            u = urlsplit(route.request.url)
            if u.netloc != urlsplit(BASE).netloc or u.path.startswith("/api/") or route.request.method != "GET":
                requests.append((u.netloc, u.path))
                return route.abort()
            f = ROOT / (u.path.strip("/") or "index.html")
            return route.fulfill(path=f) if f.is_file() else route.fulfill(status=404)

        context.route("**/*", serve)
        page = context.new_page()
        page.clock.set_fixed_time(datetime(2030, 10, 1, 4, tzinfo=timezone.utc))
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script(f"""if (window === window.top && !sessionStorage.swapseed) {{
          for (const [key,val] of Object.entries({json.dumps(SEED)})) localStorage.setItem(key, JSON.stringify(val));
          sessionStorage.swapseed="yes";
        }}""")
        page.goto(BASE + "#calendar")
        find = page.locator
        if find("#entry-manual").is_visible():
            find("#entry-manual").click()
            page.evaluate("location.hash='calendar'")
        panel = find("#cal-ig-grid-panel")
        pick = panel.locator("[data-ig-swap-target]")
        action = panel.locator("[data-ig-swap]")
        tile = panel.locator('[data-ig-tile="post-2"]')
        raw = lambda: page.evaluate("localStorage.getItem('sm-posts')")

        def open_grid():
            expect(find("#s-calendar")).to_be_visible()
            find("#cal-ig-grid-toggle").click()
            panel.locator("[data-ig-account]").select_option(label="Instagram · @qa_alpha")
            panel.locator("[data-ig-more]").click()

        def review():
            pick.select_option("3")
            action.focus()
            page.keyboard.press("Enter")
            expect(find("#ask-cancel")).to_be_focused()
            for value in [ALPHA, "Autumn cover", "New issue", "2030-10-02 02:15", "2030-10-03 03:15", "America/New_York"]:
                expect(find("#ask-msg")).to_contain_text(value)

        def order():
            return panel.locator("[data-ig-tile]").evaluate_all(
                "(nodes)=>nodes.map(n=>n.dataset.igTile).filter(x=>['post-2','post-3'].includes(x))")

        open_grid()
        before = raw()
        # A separate Team projection is present only in memory, not in Personal storage.
        page.evaluate("""() => {
          posts.push(...posts.slice(0,2).map(p=>({...p, id:100+p.id, workspace_id:42,
            workspace_name:"QA studio", server_id:100+p.id})));
          renderCal();
        }""")
        find("#cal-workspace").select_option("42")
        panel.locator("[data-ig-account]").select_option(label="Instagram · @qa_alpha")
        panel.locator('[data-ig-tile="post-102"]').click()
        expect(action).to_have_count(0)
        find("#cal-workspace").select_option("personal")
        panel.locator("[data-ig-account]").select_option(label="Instagram · @qa_alpha")
        panel.locator("[data-ig-more]").click()
        page.evaluate("() => { editId=3; }")
        tile.click()
        expect(action).to_have_count(0)
        page.evaluate("() => { editId=null; }")
        tile.click()
        assert order() == ["post-3", "post-2"]
        for n in [5, 6, 7, 10, 11, 12, 13, 14, 15, 16, 17]:
            panel.locator(f'[data-ig-tile="post-{n}"]').click()
            expect(action).to_have_count(0)
        tile.focus()
        page.keyboard.press("Enter")
        expect(pick).to_be_visible(timeout=2500)
        assert pick.locator("option").evaluate_all("os=>os.map(o=>o.value)") == ["", "3"]
        expect(action).to_be_disabled()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        review()
        page.keyboard.press("Escape")
        expect(find("#ask-dialog")).not_to_be_visible()
        assert raw() == before
        review()
        page.evaluate("""() => { window.realSet = Storage.prototype.setItem;
          Storage.prototype.setItem = function(key, value) {
            if(key==='sm-posts') throw new DOMException('Full','QuotaExceededError');
            return realSet.call(this,key,value);
          }; }""")
        find("#ask-ok").click()
        expect(find("#toast")).to_contain_text("Could not save")
        page.evaluate("() => { Storage.prototype.setItem = window.realSet; }")
        assert raw() == before and order() == ["post-3", "post-2"]
        assert page.evaluate("posts.find(p=>p.id===2).time") == "02:15"
        review()
        page.evaluate("""() => { const rows=JSON.parse(localStorage.getItem('sm-posts'));
          rows[1].text="Newer version"; localStorage.setItem("sm-posts", JSON.stringify(rows)); }""")
        newer = raw()
        find("#ask-ok").click()
        expect(find("#toast button")).to_have_count(0)
        assert raw() == newer
        page.evaluate("v=>localStorage.setItem('sm-posts',v)", before)
        review()
        find("#ask-ok").click()
        assert order() == ["post-2", "post-3"]
        changed = json.loads(raw())
        assert changed[2:] == ROWS[2:]
        for a, b in [(0, 1), (1, 0)]:
            expected = dict(ROWS[a], date=ROWS[b]["date"], time=ROWS[b]["time"])
            assert {k: v for k, v in changed[a].items() if k != "history"} == expected
            assert len(changed[a]["history"]) == 1
        find("#toast button").click()
        assert json.loads(raw()) == ROWS and order() == ["post-3", "post-2"]
        review()
        find("#ask-ok").click()
        saved = raw()
        page.evaluate("v=>localStorage.setItem('sm-posts',v)", newer)
        find("#toast button").click()
        expect(find("#toast")).to_contain_text("Reload")
        assert raw() == newer
        page.evaluate("v=>localStorage.setItem('sm-posts',v)", saved)
        page.reload()
        open_grid()
        assert order() == ["post-2", "post-3"] and raw() == saved
        for n, day in [(2, "03"), (3, "02")]:
            expect(find(f'#cal .day[data-date="2030-10-{day}"] [data-post-id="{n}"]')).to_have_count(1)
        page.evaluate("location.hash='queue'")
        for n, day in [(2, "03"), (3, "02")]:
            expect(find(f'#s-queue .item[data-post-id="{n}"] .meta').first).to_contain_text("2030-10-" + day)
        # Move across the eligible series in either direction, without moving other slots.
        series = ROWS + [draft(18, "Third draft", media=MEDIA), draft(19, "Finale", recycle="weekly")]
        page.evaluate("rows=>localStorage.setItem('sm-posts',JSON.stringify(rows))", series)
        page.evaluate("location.hash='calendar'")
        page.reload()
        open_grid()
        tile.focus()
        page.keyboard.press("Enter")
        mode = panel.get_by_label("How to reorder")
        pick.select_option("3")
        expect(mode).not_to_be_visible()
        pick.select_option("19")
        expect(mode).to_be_visible(timeout=2000)
        expect(mode).to_have_value("swap")
        action.click()
        expect(find("#ask-msg")).not_to_contain_text("Third draft")
        page.keyboard.press("Escape")
        mode.focus()
        page.keyboard.press("End")
        expect(mode).to_have_value("shift")
        page.keyboard.press("Tab")
        expect(action).to_be_focused()
        page.keyboard.press("Enter")
        expect(find("#ask-cancel")).to_be_focused()
        for label in ("Autumn cover", "New issue", "Third draft", "Finale"):
            expect(find("#ask-msg")).to_contain_text(label)
        expect(find("#ask-msg")).not_to_contain_text("Approved")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.keyboard.press("Escape")
        assert json.loads(raw()) == series

        def move(destination):
            pick.select_option(destination)
            mode.select_option("shift")
            action.click()
            expect(find("#ask-ok")).to_have_text("Move draft")

        move("19")
        page.evaluate("() => {editId=18;}")
        find("#ask-ok").click()
        assert json.loads(raw()) == series
        page.evaluate("() => {editId=null;}")
        move("19")
        find("#ask-ok").click()
        forward = json.loads(raw())
        for i, old in enumerate(series):
            slots = {2:19, 3:2, 18:3, 19:18}
            if old["id"] not in slots:
                assert forward[i] == old
                continue
            slot = next(r for r in series if r["id"] == slots[old["id"]])
            assert {k:v for k,v in forward[i].items() if k != "history"} == dict(old, date=slot["date"], time=slot["time"])
            assert len(forward[i]["history"]) == 1
        find("#toast button").click()
        assert json.loads(raw()) == series
        move("19")
        find("#ask-ok").click()
        page.reload()
        open_grid()
        def feed_order():
            return panel.locator("[data-ig-tile]").evaluate_all(
                "(nodes)=>nodes.map(n=>n.dataset.igTile).filter(x=>['post-2','post-3','post-18','post-19'].includes(x))")
        assert feed_order() == ["post-2", "post-19", "post-18", "post-3"]
        for n, day in slots.items():
            expect(find(f'#cal .day[data-date="2030-10-{day:02}"] [data-post-id="{n}"]')).to_have_count(1)
        page.evaluate("location.hash='queue'")
        for n, day in slots.items():
            expect(find(f'#s-queue .item[data-post-id="{n}"] .meta').first).to_contain_text(f"2030-10-{day:02}")
        page.evaluate("location.hash='calendar'")
        expect(panel).to_be_visible()
        tile.click()
        move("3")
        find("#ask-ok").click()
        assert feed_order() == ["post-19", "post-18", "post-3", "post-2"]
        assert [{k:v for k,v in row.items() if k!="history"} for row in json.loads(raw())] == series
        print(f"{width}px: keyboard insert, forward and reverse, excluded rows, mid-edit refusal, undo, reload and both views")
        assert not requests and not [e for e in errors if not ("serviceWorker" in e and "sandboxed" in e)], (requests, errors)
        print(f"{width}px: Personal draft scope, Team/active edit excluded, cancel, quota, stale, swap, undo + conflict, reload, Queue & Calendar")
        context.close()
    browser.close()
