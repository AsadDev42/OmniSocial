"""Verify task links and the shared Planner without calling live providers."""
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
import json
import os
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8893/"
ROUTES = ["dashboard", "composer", "queue", "calendar", "outreach", "whatsapp",
          "accounts", "connect", "analytics", "team", "library", "settings"]

def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != "localhost:8893":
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
                                    service_workers="block", reduced_motion="reduce")
            c.route("**/*", serve)
            c.add_init_script('if (!localStorage.getItem("sm-posts")) localStorage.setItem("sm-posts", JSON.stringify('+json.dumps([post(i,k) for i,k in enumerate(["draft","review","ready"],1)] + [dict(post(4,"draft"),text="X"*1000)])+'));')
            page = c.new_page()
            page.clock.set_fixed_time(datetime(2027,1,4,12,tzinfo=timezone.utc))
            errors=[]
            page.on("pageerror",lambda err:errors.append(str(err)))
            page.goto(BASE+"#dashboard")
            for route in ROUTES:
                page.goto(BASE+"#"+route)
                expect(page.locator(".section.active")).to_have_count(1)
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (width,theme,route)
            page.goto(BASE+"#dashboard")
            expect(page.locator("#dash-title")).to_have_text("Overview")
            grid = page.locator(".overview-grid")
            assert grid.evaluate("el => getComputedStyle(el).gridTemplateColumns.split(' ').length") == (2 if grid.bounding_box()["width"] >= 752 else 1)
            expect(page.locator("#s-dashboard [data-outreach-due]")).to_have_count(1)
            new_post = page.locator("#s-dashboard").get_by_role("button",name="New post",exact=True)
            new_post.focus()
            page.keyboard.press("Tab")
            expect(page.get_by_role("button",name="View queue",exact=True)).to_be_focused()
            page.keyboard.press("Enter")
            expect(page.locator("#q-filter")).to_have_value("")
            page.goto(BASE+"#dashboard")
            page.locator('#dash-next [data-post-id="1"]').get_by_role("button",name="Edit",exact=True).click()
            expect(page.locator("#p-text")).to_have_value("Test draft post")
            page.goto(BASE+"#dashboard")
            page.get_by_role("button",name="Ready to publish",exact=False).click()
            expect(page.locator("#q-filter")).to_have_value("ready")
            page.goto(BASE+"#dashboard")
            page.get_by_role("button",name="In review",exact=False).click()
            expect(page.locator("#q-filter")).to_have_value("review")
            page.goto(BASE+"#dashboard")
            page.get_by_role("button",name="Open analytics",exact=True).click()
            expect(page.locator("#s-analytics")).to_be_visible()
            page.goto(BASE+"#dashboard")
            page.get_by_role("button",name="Open drafts",exact=False).click()
            expect(page.locator("#q-filter")).to_have_value("draft")
            expect(page.locator("#posts [data-post-id]")).to_have_count(2)
            expect(page.locator("#posts")).to_contain_text("Test draft post")
            page.locator('#s-queue [data-plan-view="review"]').click()
            expect(page.locator("#q-filter")).to_have_value("review")
            expect(page.locator("#posts [data-post-id]")).to_have_count(1)
            expect(page.locator("#posts")).to_contain_text("Test review post")
            expect(page.locator('#s-queue [data-plan-view="review"]')).to_have_attribute("aria-pressed","true")
            page.locator('#s-queue [data-plan-view="calendar"]').click()
            expect(page.locator("#s-calendar")).to_be_visible()
            if width < 761:
                expect(page.locator('#bottomnav [data-s="queue"]')).to_have_attribute("aria-current","location")
                expect(page.locator("#more-open")).not_to_have_attribute("aria-current","location")
            expect(page.locator('#cal [data-date="2027-01-06"]').first).to_be_visible()
            page.locator('#s-calendar [data-plan-view="queue"]').click()
            expect(page.locator("#q-filter")).to_have_value("")
            expect(page.locator("#posts [data-post-id]")).to_have_count(4)
            page.goto(BASE+"#dashboard")
            page.get_by_role("button",name="Follow-ups due",exact=False).click()
            expect(page.locator("#o-filter")).to_have_value("due")
            shortcut = page.get_by_role("button",name="Go to manual inbox")
            expect(shortcut).to_have_count(1)
            shortcut.click()
            expect(page.locator("#manual-inbox-title")).to_be_focused()
            assert page.url.endswith("#outreach")
            page.locator("#s-outreach").get_by_role("button",name="WhatsApp automation").click()
            expect(page.locator("#s-whatsapp")).to_be_visible()
            expect(page.locator("#wa-url")).to_be_visible()
            page.goto(BASE+"#analytics")
            page.get_by_role("link",name="Record metrics").click()
            expect(page.locator("#record-metrics-title")).to_be_focused()
            assert not errors,errors
            print(f"{width}px {theme}: planner, review, overview routing, outreach, WhatsApp and metrics reached")
            c.close()

    for width in (320,390,768,1024,1440):
        for theme in ("light","dark"):
            c = browser.new_context(viewport={"width":width,"height":900}, color_scheme=theme, service_workers="block")
            c.route("**/*", serve)
            c.add_init_script('localStorage.setItem("sm-posts", "[]");')
            page = c.new_page()
            page.goto(BASE+"#dashboard")
            expect(page.locator("#dash-next")).to_contain_text("No posts yet.")
            expect(page.locator("#dash-next [data-post-id]")).to_have_count(0)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            page.locator("#s-dashboard").get_by_role("button",name="New post",exact=True).click()
            expect(page.locator("#p-text")).to_be_visible()
            c.close()
