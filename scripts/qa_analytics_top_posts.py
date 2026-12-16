"""Rank actual saved local metrics and open exactly one authorized Queue row."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
ORIGIN="http://localhost:8899"
FILE="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="


def post(i, title, day, reach, saves, clicks, *, platform="Instagram", account="@demo-rank",
         status="posted", evidence="current", **extra):
    history=[{"at":"2026-06-20","what":f"Results recorded: reach {reach}, saves {saves}, clicks {clicks}"}]
    if evidence=="edited":
        history.append({"at":"2026-06-20","what":"Post edited"})
    if evidence=="missing":
        history=[]
    return {"id":i,"text":title,"date":f"2026-06-{day:02d}","time":"10:00",
            "timezone":"Asia/Karachi","status":status,"platform":platform,"account":account,
            "result_reach":reach,"result_saves":saves,"result_clicks":clicks,"history":history,**extra}


SEED=[
    post(201,"Friday studio brief",8,30,10,5,media=FILE),
    post(202,"Release day lead",12,0,0,0,evidence="missing"),
    post(203,"Different platform, same handle",12,500,100,100,platform="Threads"),
    post(204,"Different Instagram account",12,499,101,101,account="@demo-rank-north"),
    post(205,"Later than this report",13,498,103,102),
    post(206,"Earlier than this report",7,497,104,103),
    post(207,"Draft, not posted",12,496,105,104,status="draft"),
    post(208,"Edited after recording",12,495,106,105,evidence="edited"),
    post(209,"Missing source record",12,494,107,106,evidence="missing"),
    post(210,"Explicit zero, not rankable",12,0,0,0),
    post(211,"Other team's old cached row",12,493,108,105,workspace_id=7,workspace_name="Synthetic Team",server_id=12),
]


def nav(page,width,section):
    if width<400 and section=="analytics":
        page.locator("#more-open").click()
        page.locator('[data-more-section="analytics"]').click()
    else:
        page.locator(f'#nav [data-s="{section}"]').click()
    expect(page.locator(f"#s-{section}")).to_be_visible()


def rank_titles(page):
    return page.locator(".an-top-caption").all_inner_texts()


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                              args=["--no-sandbox","--host-resolver-rules=MAP * ~NOTFOUND"])
    for width,theme in [(320,"dark"),(390,"light"),(1440,"dark")]:
        c=browser.new_context(viewport={"width":width,"height":900},color_scheme=theme,
                              is_mobile=width<400,has_touch=width<400)
        c.set_default_timeout(5000)
        errors=[]
        def route(r):
            url=urlsplit(r.request.url)
            path=ROOT/(url.path.lstrip("/") or "index.html")
            if url.netloc!="localhost:8899" or not path.is_file() or url.path.startswith("/api/"):
                errors.append(r.request.url)
                return r.abort()
            return r.fulfill(path=path)
        c.route("**/*",route)
        c.add_init_script("if(window===window.top&&!localStorage.getItem('sm-posts'))"
                          "localStorage.setItem('sm-posts',"+json.dumps(json.dumps(SEED))+");")
        page=c.new_page()
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.clock.set_fixed_time(datetime(2026,6,20,12,tzinfo=timezone.utc))
        page.goto(ORIGIN+"/#queue")
        row=page.locator('#posts [data-post-id="202"]')
        row.get_by_role("button",name="More",exact=True).click()
        row.get_by_role("menuitem",name="Record results (reach, saves, clicks)",exact=True).click()
        for title,value in [("Reach","42"),("Saves","3"),("Clicks","0")]:
            expect(page.locator("#ask-msg")).to_contain_text(title)
            page.locator("#ask-input").fill(value)
            page.locator("#ask-ok").click()
        expect(row).to_contain_text("Result: reach 42, saves 3, clicks 0")
        assert page.evaluate("JSON.parse(localStorage.getItem('sm-posts')).find(p=>p.id===202).result_reach") == 42
        # Confirm normal Queue filters do not obscure or retarget the exact drilldown.
        if not page.locator("#q-search").is_visible():
            page.locator("#q-filter-toggle").click()
        page.locator("#q-search").fill("Friday")
        expect(page.locator('#posts [data-post-id="202"]')).to_have_count(0)
        nav(page,width,"analytics")
        scope=page.locator("#a-scope")
        scope.select_option("Instagram|demo-rank")
        page.get_by_role("button",name="Custom dates",exact=True).click()
        dates=page.get_by_role("dialog",name="Custom dates")
        dates.get_by_label("Report start").fill("2026-06-08")
        dates.get_by_label("Report end").fill("2026-06-12")
        dates.get_by_role("button",name="Apply dates").click()
        top=page.get_by_role("region",name="Top posts",exact=True)
        expect(top).to_contain_text("2026-06-08 to 2026-06-12")
        assert rank_titles(page)==["Release day lead","Friday studio brief"],rank_titles(page)
        expect(top.locator(".an-top-score").first).to_contain_text("42 reach")
        expect(top).to_contain_text("Recorded in Queue")
        assert top.locator("img").count()==1
        assert top.locator(".an-top-item").count()==2
        expect(page.get_by_role("button",name="Export CSV",exact=True)).to_be_disabled()
        metrics=top.get_by_label("Rank by")
        metrics.select_option("result_saves")
        assert rank_titles(page)==["Friday studio brief","Release day lead"],rank_titles(page)
        metrics.select_option("result_clicks")
        assert rank_titles(page)==["Friday studio brief"],rank_titles(page)
        metrics.select_option("result_reach")
        query=page.get_by_role("searchbox",name="Search records")
        query.fill("friday")
        expect(top).to_contain_text("No current positive reach results")
        query.fill("@DEMO-RANK")
        expect(top.locator(".an-top-item")).to_have_count(2)
        if width==1440 and os.getenv("TOP_POSTS_SCREENSHOT"):
            top.screenshot(path=os.environ["TOP_POSTS_SCREENSHOT"])
        link=top.get_by_role("link",name="Open in Queue: Release day lead",exact=True)
        assert link.bounding_box()["height"] >= (44 if width<400 else 40)
        expect(link).to_have_attribute("href","#queue?post=202")
        link.press("Enter")
        expect(page.locator("#q-day-scope")).to_be_focused()
        expect(page.locator('#posts [data-post-id="202"]')).to_have_count(1)
        expect(page.locator('#posts [data-post-id="201"]')).to_have_count(0)
        expect(page.locator("#posts")).to_contain_text("Release day lead")
        assert page.url.endswith("#queue?post=202")
        page.go_back()
        expect(top.locator(".an-top-item")).to_have_count(2)
        expect(scope).to_have_value("Instagram|demo-rank")
        page.go_forward()
        expect(page.locator('#posts [data-post-id="202"]')).to_be_visible()
        page.reload()
        expect(page.locator('#posts [data-post-id="202"]')).to_be_visible()
        assert page.locator("#q-filter-toggle").is_hidden()
        page.get_by_role("button",name="Show all Queue posts",exact=True).click()
        expect(page.locator("#s-queue")).not_to_have_class("section active queue-focused-post")
        expect(page.locator("#q-filter-toggle")).to_contain_text("Filters")
        assert page.url.endswith("#queue")
        page.goto(ORIGIN+"/#queue?post=211")
        expect(page.locator("#posts")).to_contain_text("This Personal post is no longer available here.")
        expect(page.locator("#posts [data-post-id]")).to_have_count(0)
        # Ordinary second-tab data update must not hand an old rendered Queue row through.
        writer=c.new_page()
        writer.goto(ORIGIN+"/#settings")
        writer.evaluate("""() => localStorage.setItem('sm-posts',JSON.stringify(
            JSON.parse(localStorage.getItem('sm-posts')).map(p=>p.id===202?{...p,text:'Edited elsewhere'}:p)))""")
        page.goto(ORIGIN+"/#queue?post=202")
        expect(page.locator("#posts")).to_contain_text("This post changed in another tab.")
        expect(page.locator("#posts [data-post-id]")).to_have_count(0)
        # Model a different sign-in taking browser ownership without touching a server.
        writer.evaluate("""() => localStorage.setItem('sm-backend',JSON.stringify({
            url:location.origin,token:'synthetic-other-session',email:'other@example.invalid'}))""")
        page.goto(ORIGIN+"/#queue?post=201")
        expect(page.locator("#posts")).to_contain_text("Review browser access in Settings")
        expect(page.locator("#posts [data-post-id]")).to_have_count(0)
        writer.close()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors,errors
        print(width,theme,"PASS: real Queue recording, exact ranking and scope, route reload and stale guard; no provider traffic",flush=True)
        c.close()
    browser.close()
