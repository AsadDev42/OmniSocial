"""Count real manual Queue recording days, not planned dates or account snapshots."""
import csv
import io
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
ORIGIN="http://localhost:8907"
MARK="Publication recorded manually"


def post(id, schedule, account="@activity-demo", platform="Instagram", marks=(), status="posted", tail=(), **extra):
    return dict(id=id,text=f"Activity evidence {id}",date=f"2026-06-{schedule:02d}",time="10:00",
                status=status,platform=platform,account=account,timezone="Asia/Karachi",
                history=[dict(at=f"2026-06-{day:02d}",what=MARK) for day in marks]+list(tail),**extra)


def note(day,what):
    return dict(at=f"2026-06-{day:02d}",what=what)


SEED={
    "sm-accounts-list":[{"name":"Instagram","user":"@activity-demo"}],
    "sm-posts":[
        post(301,8,status="ready"),
        post(302,13,marks=[20,21],tail=[note(22,"Results recorded: reach 10, saves 0, clicks 0")]),
        post(303,13,marks=[21],tail=[note(22,"Future repeat drafts stopped")]),
        post(304,14,marks=[21],platform="Threads"),
        post(305,16,marks=[22],account="@activity-demo-neighbor"),
        post(306,15,marks=[21],platform="Bluesky"),
        post(307,21),
        post(308,21,marks=[21],tail=[note(22,"Post edited")]),
        post(309,21,marks=[21],status="draft"),
        post(310,21,marks=[21],server_id=28),
        post(311,21,marks=[21],server_id=29,workspace_id=876,workspace_name="Synthetic workspace"),
        post(312,21,marks=[21],platform="WhatsApp Business"),
        post(313,21,marks=[21],account=""),
        post(314,21,marks=[19]),
        post(315,21,marks=[21],tail=[note(22,"Status Posted to Draft")]),
    ],
    "sm-stats":[
        dict(date="2026-06-22",platform="Instagram",account="@activity-demo",followers=32,
             reach=0,engagement=None,posts_count=777,source="manual"),
        dict(date="2026-06-22",platform="Threads",account="@activity-demo",followers=25,
             reach=None,engagement=None,posts_count=888,source="manual"),
    ],
}


def set_period(page,start,end):
    page.get_by_role("button",name="Custom dates",exact=True).click()
    picker=page.get_by_role("dialog",name="Custom dates")
    picker.get_by_label("Report start").fill(start)
    picker.get_by_label("Report end").fill(end)
    picker.get_by_role("button",name="Apply dates").click()


def activity_rows(panel):
    return [r.locator("th,td").all_inner_texts() for r in panel.locator("tbody tr").all()]


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
        args=["--no-sandbox","--host-resolver-rules=MAP * ~NOTFOUND"])
    for width,theme in [(320,"dark"),(390,"light"),(1440,"dark")]:
        ctx=browser.new_context(viewport={"width":width,"height":900},
                                color_scheme=theme,is_mobile=width<400,has_touch=width<400,
                                accept_downloads=True)
        errors=[]
        def serve(route):
            url=urlsplit(route.request.url)
            path=ROOT/(url.path.lstrip("/") or "index.html")
            if url.netloc!="localhost:8907" or not path.is_file() or url.path.startswith("/api/"):
                errors.append(route.request.url);return route.abort()
            return route.fulfill(path=path)
        ctx.route("**/*",serve)
        ctx.add_init_script("if(window===window.top)for(const [key,value] of Object.entries("
                            +json.dumps(SEED)+"))if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(value));")
        page=ctx.new_page();page.set_default_timeout(5000)
        page.on("pageerror",lambda error:errors.append(str(error)))
        # UTC June 21 is already June 22 in Karachi.
        page.clock.set_fixed_time(datetime(2026,6,21,21,30,tzinfo=timezone.utc))
        page.goto(ORIGIN+"/#queue")
        post_row=page.locator('#posts [data-post-id="301"]')
        post_row.get_by_role("button",name="Mark as posted",exact=True).click()
        expect(page.locator("#ask-msg")).to_contain_text("This only records the status in OmniSocial.")
        page.locator("#ask-ok").click()
        expect(post_row).to_contain_text("Posted · recorded locally")
        saved=page.evaluate("localStorage.getItem('sm-posts')")
        actual=next(r for r in json.loads(saved) if r["id"]==301)
        assert actual["date"]=="2026-06-08" and actual["history"][-1]=={"at":"2026-06-22","what":MARK},actual
        if width<400:
            page.locator("#more-open").click()
            page.locator('[data-more-section="analytics"]').click()
        else:
            page.locator('#nav [data-s="analytics"]').click()
        activity=page.get_by_role("region",name="Recorded posting activity",exact=True)
        expect(activity).to_be_visible()
        scope=page.locator("#a-scope")
        scope.select_option("Bluesky|activity-demo")
        assert activity_rows(activity)==[["2026-06-21","1"]]
        expect(page.get_by_role("button",name="Export CSV",exact=True)).to_be_disabled()
        scope.select_option("choose-accounts")
        picker=page.get_by_role("dialog",name="Choose report accounts")
        bluesky=picker.get_by_role("checkbox",name="Bluesky — @activity-demo",exact=True)
        expect(bluesky).to_be_checked()
        bluesky.uncheck()
        picker.get_by_role("checkbox",name="Instagram — @activity-demo",exact=True).check()
        picker.get_by_role("checkbox",name="Threads — @activity-demo",exact=True).check()
        picker.get_by_role("button",name="Apply selection").click()
        set_period(page,"2026-06-20","2026-06-22")
        expect(activity).to_contain_text("4 recorded posts")
        expect(activity).to_contain_text("Not a provider publication count")
        assert activity.locator("thead th").all_text_contents()==["Day recorded","Instagram","Threads"]
        assert activity_rows(activity)==[["2026-06-22","1","—"],["2026-06-21","2","1"]],activity_rows(activity)
        expect(activity.locator('[aria-label="No saved recording"]')).to_have_count(1)
        scroll=activity.get_by_role("region",name="Manual posting activity by network")
        scroll.focus()
        expect(scroll).to_be_focused()
        assert scroll.evaluate("node=>node.getBoundingClientRect().right<=innerWidth")
        if width==1440 and os.getenv("RECORDED_ACTIVITY_SCREENSHOT"):
            activity.screenshot(path=os.environ["RECORDED_ACTIVITY_SCREENSHOT"])
        with page.expect_download() as d:
            page.get_by_role("button",name="Export CSV (2)",exact=True).click()
        rows=list(csv.DictReader(io.StringIO(Path(d.value.path()).read_text(encoding="utf-8-sig"))))
        assert {(r["platform"],r["posts"],r["reach"]) for r in rows}=={
            ("Instagram","777","0"),("Threads","888","")},rows
        expect(page.locator("#an-totals")).to_contain_text("1,665")
        page.locator("#a-search").fill("2026-06-21")
        expect(activity).to_contain_text("3 recorded posts")
        assert activity_rows(activity)==[["2026-06-21","2","1"]],activity_rows(activity)
        page.locator("#a-search").fill("")
        expect(activity).to_contain_text("4 recorded posts")
        set_period(page,"2026-06-08","2026-06-08")
        expect(activity).to_contain_text("No matching manual recordings")
        expect(activity.locator("tbody tr")).to_have_count(0)
        assert page.evaluate("localStorage.getItem('sm-posts')")==saved
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors,errors
        print(width,theme,"PASS: actual local Mark as posted used Karachi day; subset/network/date/search exact; unknown cells and snapshot CSV untouched",flush=True)
        ctx.close()
    browser.close()
