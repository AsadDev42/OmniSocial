"""Verify task links and the shared Planner without calling live providers."""
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
import json
import os
import re
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://workspace.test/"
ROUTES = ["dashboard", "composer", "queue", "calendar", "library", "contacts",
          "inbox", "outreach", "whatsapp", "analytics", "competitors", "campaigns",
          "sites", "accounts", "connect", "team", "settings"]

def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != "workspace.test":
        return route.abort()
    path = ROOT / (url.path.strip("/") or "index.html")
    return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

def post(id, status):
    return dict(id=id, text=f"Test {status} post", status=status, platform="Instagram",
                account="@pixel_2tech", type="post", date="2027-01-06", time="12:00",
                timezone="UTC", media="", comment="", recycle=0, variants={})

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                               args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (320,390,768,1024,1440):
        for theme in ("light","dark"):
            c = browser.new_context(viewport={"width":width,"height":920},color_scheme=theme,
                                    reduced_motion="reduce")
            c.route("**/*", serve)
            records = [post(1,"draft"), post(2,"review"), dict(post(3,"ready"),time="11:00"),
                       dict(post(4,"draft"),text="X"*1000,date="",time="")]
            c.add_init_script('if (window === top && !localStorage.getItem("sm-posts")) localStorage.setItem("sm-posts", JSON.stringify('+json.dumps(records)+'));')
            c.add_init_script("""if (window === top && !localStorage.getItem('sm-outreach'))
                localStorage.setItem('sm-outreach', JSON.stringify([
                  {id:1,brand:'@fixture_studio',from:'@fixture',date:'2026-12-15',status:'sent'}
                ]));""")
            page = c.new_page()
            page.set_default_timeout(5000)
            page.clock.set_fixed_time(datetime(2027,1,4,12,tzinfo=timezone.utc))
            errors=[]
            page.on("pageerror",lambda err:errors.append(str(err)))
            page.goto(BASE+"#dashboard")
            for route in ROUTES:
                page.goto(BASE+"#"+route)
                expect(page.locator(".section.active")).to_have_count(1)
                expect(page.locator(f"#s-{route}")).to_have_class(re.compile(r"\bactive\b"))
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (width,theme,route)
            page.goto(BASE+"#dashboard")
            expect(page.locator("#dash-title")).to_have_text("Overview")
            grid = page.locator(".overview-grid")
            # The active shadcn.css container breakpoint is 39rem, not the older 47rem.
            breakpoint_px = 39 * page.evaluate("parseFloat(getComputedStyle(document.documentElement).fontSize)")
            assert grid.evaluate("el => getComputedStyle(el).gridTemplateColumns.split(' ').length") == (2 if grid.bounding_box()["width"] >= breakpoint_px else 1)
            expect(page.locator("#s-dashboard [data-outreach-due]")).to_have_count(1)
            new_post = page.locator("#s-dashboard").get_by_role("button",name="New post",exact=True)
            new_post.focus()
            page.keyboard.press("Tab")
            expect(page.get_by_role("button",name="View queue",exact=True)).to_be_focused()
            page.keyboard.press("Enter")
            expect(page.locator("#q-filter")).to_have_value("")
            page.goto(BASE+"#dashboard")
            expect(page.locator("#dash-next [data-post-id]").first).to_contain_text("Test ready post")
            expect(page.locator("#dash-next [data-post-id]").first).to_contain_text("Post manually")
            expect(page.locator("#dash-next [data-post-id]").nth(1)).to_contain_text("Test review post")
            expect(page.locator("#dash-next [data-post-id]").nth(1)).to_contain_text("Awaiting review")
            expect(page.locator("#dash-next button[data-act=editPost]")).to_have_count(0)
            page.locator('#dash-next [data-post-id="1"]').get_by_role("link",name="Open post in Queue",exact=True).click()
            expect(page).to_have_url(BASE+"#queue?post=1")
            expect(page.locator("#posts [data-post-id]")).to_have_count(1)
            page.locator('#posts [data-post-id="1"]').get_by_role("button",name="Edit",exact=True).click()
            expect(page.locator("#p-text")).to_have_value("Test draft post")
            page.goto(BASE+"#dashboard")
            expect(page.locator("#dash-stats")).to_have_count(0)
            expect(page.locator("#s-dashboard [data-queue-view=ready]")).to_contain_text("Marked ready")
            page.get_by_role("button",name="Marked ready",exact=False).click()
            expect(page.locator("#q-filter")).to_have_value("ready")
            page.goto(BASE+"#dashboard")
            page.get_by_role("button",name="In review",exact=False).click()
            expect(page.locator("#q-filter")).to_have_value("review")
            page.goto(BASE+"#dashboard")
            page.locator("#s-dashboard").get_by_role("button",name="Record metrics",exact=True).click()
            expect(page.locator("#s-analytics")).to_be_visible()
            expect(page.locator("#record-metrics-title")).to_be_focused()
            page.goto(BASE+"#dashboard")
            page.get_by_role("button",name="Open drafts",exact=False).click()
            expect(page.locator("#q-filter")).to_have_value("draft")
            expect(page.locator("#posts [data-post-id]")).to_have_count(2)
            expect(page.locator("#posts")).to_contain_text("Test draft post")
            if not page.locator("#q-chips").is_visible():
                page.locator("#q-filter-toggle").click()
            page.locator('#q-chips [data-q-status="review"]').click()
            expect(page.locator("#q-filter")).to_have_value("review")
            expect(page.locator("#posts [data-post-id]")).to_have_count(1)
            expect(page.locator("#posts")).to_contain_text("Test review post")
            expect(page.locator('#q-chips [data-q-status="review"]')).to_have_attribute("aria-pressed","true")
            expect(page.locator('#s-queue [data-plan-view="queue"]')).to_have_attribute("aria-pressed","true")
            page.locator('#s-queue [data-plan-view="calendar"]').click()
            expect(page.locator("#s-calendar")).to_be_visible()
            if width < 761:
                expect(page.locator('#bottomnav [data-s="calendar"]')).to_have_attribute("aria-current","page")
                expect(page.locator('#bottomnav [data-s="queue"]')).not_to_have_attribute("aria-current","page")
                expect(page.locator("#more-open")).not_to_have_attribute("aria-current","location")
            expect(page.locator('#cal [data-date="2027-01-06"]').first).to_be_visible()
            page.locator('#s-calendar [data-plan-view="queue"]').click()
            expect(page.locator("#q-filter")).to_have_value("")
            expect(page.locator("#posts [data-post-id]")).to_have_count(4)
            page.goto(BASE+"#dashboard")
            page.locator("#s-dashboard [data-outreach-due]").click()
            expect(page.locator("#o-filter")).to_have_value("due")
            expect(page.locator("#s-outreach .workspace-context-links")).to_have_count(0)
            def via_navigation(route):
                if width<761:
                    page.locator("#more-open").click()
                    page.locator(f'#more-list [data-more-section="{route}"]').click()
                else:
                    page.locator(f'#nav [data-s="{route}"]').click()
            via_navigation("inbox")
            expect(page.locator("#manual-inbox-title")).to_be_focused()
            expect(page).to_have_url(BASE+"#inbox")
            expect(page.locator("#s-outreach")).to_be_hidden()
            page.go_back()
            via_navigation("whatsapp")
            expect(page.locator("#s-whatsapp")).to_be_visible()
            expect(page.locator("#wa-url")).to_be_hidden()
            page.locator("#wa-companion > summary").click()
            expect(page.locator("#wa-url")).to_be_visible()
            page.goto(BASE+"#analytics")
            page.get_by_role("link",name="Record metrics").click()
            expect(page.locator("#record-metrics-title")).to_be_focused()
            assert not errors,errors
            print(f"{width}px {theme}: 17 routes; planner, review, outreach, Inbox, WhatsApp and metrics reached", flush=True)
            c.close()

    for width in (320,390,768,1024,1440):
        for theme in ("light","dark"):
            c = browser.new_context(viewport={"width":width,"height":900}, color_scheme=theme, service_workers="block")
            c.route("**/*", serve)
            c.add_init_script('if (window === top) localStorage.setItem("sm-posts", "[]");')
            page = c.new_page()
            page.goto(BASE+"#dashboard")
            expect(page.locator("#entry-manual")).to_be_visible()
            page.locator("#entry-manual").click()
            expect(page.locator("#s-composer")).to_be_visible()
            page.goto(BASE+"#dashboard")
            expect(page.locator("#s-dashboard")).to_be_visible()
            expect(page.locator("#dash-next")).to_contain_text("No posts yet.")
            expect(page.locator("#dash-next [data-post-id]")).to_have_count(0)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            page.locator("#s-dashboard").get_by_role("button",name="New post",exact=True).click()
            expect(page.locator("#p-text")).to_be_visible()
            print(f"{width}px {theme}: first-run gate to empty Overview to New post", flush=True)
            c.close()
