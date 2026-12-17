"""Test the screenshot's Calendar List: one filter, stable search, unboxed results."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
base = "http://localhost:8957/"
records = [
    dict(id=731, platform="Instagram", account="@fixture_ig", status="draft", date="2026-01-08", time="09:00", text="Fictional morning studio"),
    dict(id=732, platform="Instagram", account="@fixture_ig", status="ready", date="2026-01-09", time="09:00", text="Fictional evening studio"),
    dict(id=733, platform="Threads", account="@fixture_th", status="posted", date="2026-01-09", time="09:30", text="Fictional posted sample"),
]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 871, 1440):
        for theme in ("light", "dark"):
            with browser.new_context(viewport={"width":width,"height":720}, has_touch=width<761,
                                     service_workers="block", reduced_motion="reduce") as ctx:
                requests=[]
                def serve(req):
                    u=urlsplit(req.request.url)
                    if u.netloc!="localhost:8957" or u.path.startswith("/api/"):
                        requests.append(req.request.url)
                        return req.abort()
                    path=root/(u.path.lstrip("/") or "index.html")
                    return req.fulfill(path=path) if path.is_file() else req.fulfill(status=404)
                ctx.route("**/*",serve)
                ctx.add_init_script(f"""localStorage.setItem('sm-theme-version','2');
                    localStorage.setItem('sm-theme','{theme}');
                    if(!localStorage.getItem('sm-posts'))localStorage.setItem('sm-posts',{json.dumps(json.dumps(records))});""")
                p=ctx.new_page();p.set_default_timeout(5000)
                p.goto(base+"#calendar")
                if p.locator("#entry-manual").is_visible():
                    p.locator("#entry-manual").click()
                    p.goto(base+"#calendar")
                l=p.locator
                expect(l("html")).to_have_attribute("data-theme",theme)
                l("#cal-view-list").click()
                expect(l("#cal-list-panel")).to_be_visible()
                assert l("#cal-list-panel").evaluate("e=>getComputedStyle(e).borderTopWidth==='0px'")
                assert p.evaluate("document.documentElement.scrollWidth===innerWidth")
                expect(l(".au-list-chips")).to_have_count(0)
                expect(l("#cal-summary")).to_be_hidden()
                expect(l("#cal-prev")).to_be_hidden()
                expect(l("#cal-export-ics")).to_be_visible()
                count=l(".au-list-count")
                expect(count).to_have_text("3 posts")
                query=p.get_by_role("searchbox",name="Filter calendar list")
                query.press_sequentially("morning")
                expect(query).to_be_focused()
                expect(query).to_have_value("morning")
                expect(count).to_have_text("1 post")
                expect(l(".au-cal-list")).to_contain_text("Fictional morning studio")
                query.fill("")
                l("#cal-platform").select_option("Threads")
                expect(count).to_have_text("1 post")
                expect(l(".au-cal-list")).to_contain_text("Fictional posted sample")
                expect(l(".au-cal-list").get_by_role("button",name="Locked")).to_have_attribute("aria-disabled","true")
                l("#cal-platform").select_option("Instagram")
                l("#cal-status").select_option("ready")
                expect(count).to_have_text("1 post")
                expect(l(".au-cal-list")).to_contain_text("Fictional evening studio")
                l("#cal-status").select_option("")
                p.get_by_role("combobox",name="Sort calendar list").select_option("date_desc")
                expect(l(".au-cal-list-row").first).to_contain_text("Fictional evening studio")
                # Rescheduling rerenders the rows; focus follows the same post.
                moved = l('.au-cal-list-row[data-post-id="731"]')
                move = moved.get_by_role("button",name="Reschedule")
                move.click()
                l("#au-resched-date").fill("2027-02-02")
                l("#au-resched-time").fill("12:00")
                p.get_by_role("button",name="Move post",exact=True).click()
                expect(moved).to_contain_text("2027-02-02")
                expect(moved).to_contain_text("12:00")
                expect(move).to_be_focused()
                query.fill("another browser-only search")
                p.reload()
                expect(l("#cal-list-panel")).to_be_visible()
                expect(l("#cal-view-list")).to_have_attribute("aria-pressed","true")
                expect(query).to_have_value("")
                expect(l("#cal-platform")).to_have_value("")
                expect(l("#cal-status")).to_have_value("")
                expect(count).to_have_text("3 posts")
                expect(moved).to_contain_text("2027-02-02")
                l("#cal-view-month").click()
                expect(l("#cal")).to_be_visible()
                expect(l("#cal-prev")).to_be_visible()
                expect(l("#cal-list-panel")).to_be_hidden()
                expect(l("#cal-summary")).to_be_visible()
                l("#cal-view-week").click()
                expect(l("#cal")).to_be_visible()
                l("#cal-view-day").click()
                expect(l("#cal-day-panel")).to_be_visible()
                # Returning explicitly to a date grid clears the remembered List preference.
                l("#cal-view-month").click()
                p.reload()
                expect(l("#cal")).to_be_visible()
                expect(l("#cal-list-panel")).to_be_hidden()
                expect(l("#cal-view-month")).to_have_attribute("aria-pressed","true")
                assert not requests,requests
                print(width,theme,"PASS flat list; typed search, exact filters, sort, and grid/day return",flush=True)
    browser.close()
