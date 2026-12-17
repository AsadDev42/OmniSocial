"""Check public Features links through the real planner, without provider traffic."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = os.getenv("OMNI_BASE", "http://features.test/OmniSocial/").rstrip("/") + "/"
FEATURES = BASE + "website/features.html"

def serve(route):
    if not route.request.url.startswith(BASE) or route.request.method!="GET" or "/api/" in route.request.url:
        return route.abort()
    if os.getenv("OMNI_BASE"):
        return route.continue_()
    path = (ROOT / urlsplit(route.request.url).path.removeprefix("/OmniSocial/")).resolve()
    if path.is_dir():
        path /= "index.html"
    return route.fulfill(path=path) if path.is_relative_to(ROOT) and path.is_file() else route.fulfill(status=404)

with sync_playwright() as pw:
    kwargs = {"proxy": {"server": os.environ["HTTPS_PROXY"]}} if os.getenv("OMNI_BASE") and os.getenv("HTTPS_PROXY") else {}
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox", "--ignore-certificate-errors"], **kwargs)
    for width, theme in ((320,"light"), (390,"dark"), (1440,"light")):
        phone = width < 500
        ctx = browser.new_context(viewport={"width": width, "height": 850}, color_scheme=theme,
                                  is_mobile=phone, has_touch=phone, reduced_motion="reduce", service_workers="block")
        ctx.route("**/*", serve)
        p = ctx.new_page()
        p.set_default_timeout(6000)
        assert p.goto(FEATURES).ok
        jobs = p.get_by_role("navigation", name="Feature jobs")
        panes = p.locator(".workflow-pane:visible")
        summary = jobs.locator("summary")
        expect(jobs.get_by_role("link", include_hidden=True)).to_have_count(5)
        expect(panes).to_have_count(1)
        expect(panes.get_by_role("link", name="Open Compose")).to_be_in_viewport()
        expect(panes.get_by_role("link", name="Open Calendar")).to_be_visible()
        expect(p.locator(".workflow-intro").get_by_role("link", name="Try the post editor")).to_be_in_viewport()
        assert p.locator("main h1").evaluate("h=>!getComputedStyle(h).fontFamily.startsWith('Georgia')")
        assert p.locator("main figure img").first.evaluate("img => img.decode().then(() => img.naturalWidth)") == 1280
        assert p.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert p.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
        jobs_list = [
            ("Write a post and pick a date", "features"),
            ("Log replies and follow-ups", "replies"),
            ("Share a draft for review", "team-work"),
            ("Make an account report", "reports-proof"),
            ("Build a page or plan a campaign", "campaigns"),
        ]

        def pick(name, *, keyboard=True):
            if phone and not jobs.locator("details").evaluate("el => el.open"):
                if keyboard:
                    summary.focus()
                    p.keyboard.press("Enter")
                else:
                    summary.tap()
            link = jobs.get_by_role("link", name=name, exact=True)
            if keyboard:
                link.focus()
                p.keyboard.press("Enter")
            else:
                link.tap()
            expect(panes).to_have_count(1)
            expect(panes.get_by_role("heading", name=name, exact=True)).to_be_visible()
            if phone:
                expect(summary).to_have_text("Choose a task")
                expect(summary).to_have_accessible_name("Choose a task: "+name)
                expect(jobs.locator("a[aria-current=location]")).to_have_text(name)
                expect(summary).to_be_in_viewport()
                assert summary.evaluate("el => el.getBoundingClientRect().height") >= 44
                assert not jobs.locator("details").evaluate("el => el.open")
            else:
                expect(link).to_have_attribute("aria-current", "location")

        for name, target in jobs_list:
            pick(name, keyboard=width!=390)
            expect(p).to_have_url(FEATURES+"#"+target)
            expect(p.locator("#"+target)).to_be_focused()
            expect(panes.get_by_role("heading", name=name, exact=True)).to_be_in_viewport()
        p.go_back()
        expect(p).to_have_url(FEATURES+"#reports-proof")
        expect(p.locator("#reports-proof")).to_be_focused()
        expect(panes).to_have_count(1)
        expect(panes.get_by_role("heading", name="Make an account report")).to_be_visible()
        p.go_forward()
        expect(p).to_have_url(FEATURES+"#campaigns")
        expect(panes.get_by_role("heading", name="Build a page or plan a campaign")).to_be_visible()
        p.reload()
        expect(panes).to_have_count(1)
        expect(panes.get_by_role("heading", name="Build a page or plan a campaign")).to_be_visible()
        # A direct CTA from another page must pick the matching report pane.
        p.goto(FEATURES+"#reports-proof")
        expect(panes.get_by_role("link", name="Open Analytics")).to_be_visible()

        def finish_entry(section):
            target = p.locator("#s-" + section + ":visible")
            local = p.locator("#entry-manual:visible")
            expect(target.or_(local).first).to_be_visible()
            if local.count():
                local.click()
            expect(target).to_be_visible()
        def open_feature(name, section):
            panel={"whatsapp":"replies","team":"team-work","inbox":"replies","contacts":"replies",
                   "outreach":"replies","analytics":"reports-proof","competitors":"reports-proof",
                   "sites":"campaigns","campaigns":"campaigns"}.get(section,"features")
            response = p.goto(FEATURES+"#"+panel)
            assert response is None or response.ok
            panes.get_by_role("link", name=name, exact=True).click()
            expect(p).to_have_url(BASE + "index.html#" + section)
        open_feature("WhatsApp companion", "whatsapp")
        expect(p.locator("#s-entry")).to_be_visible()
        expect(p.locator("#entry-start")).to_be_visible()
        open_feature("Open Team", "team")
        expect(p.locator("#s-team")).to_be_visible()
        expect(p.locator("#local-assignment-scope")).to_contain_text("does not give them online access")
        p.locator("#emp-open").click()
        p.locator("#emp-name").fill("Example teammate")
        p.locator("#emp-save").click()
        expect(p.locator("#emp-list")).to_contain_text("Example teammate")
        p.reload()
        expect(p.locator("#emp-list")).to_contain_text("Example teammate")
        open_feature("Open Compose", "composer")
        finish_entry("composer")
        expect(p.locator("#p-assignee")).to_contain_text("Example teammate")
        p.locator("#p-platform").select_option("Instagram")
        p.locator("#composer-add-account").click()
        p.locator("#ask-ok").click()
        p.locator("#ask-input").fill("@feature_example")
        p.locator("#ask-ok").click()
        expect(p.locator("#p-account")).to_have_value("@feature_example")
        for name, section in [
            ("Open Calendar", "calendar"), ("Inbox", "inbox"), ("Outreach", "outreach"),
            ("Contacts", "contacts"), ("Open Analytics", "analytics"), ("Competitors", "competitors"),
            ("Open Sites & Funnels", "sites"), ("Open Campaigns & AI", "campaigns"),
        ]:
            open_feature(name, section)
            finish_entry(section)
        assert p.goto(FEATURES).ok
        pick("Make an account report")
        p.get_by_role("link", name="Open Analytics", exact=True).click()
        finish_entry("analytics")
        p.locator("#a-platform").select_option("Instagram")
        p.locator("#a-account").select_option("@feature_example")
        p.locator("#a-followers").fill("51")
        p.locator("#a-reach").fill("0")
        p.locator("[data-act=addStat]").click()
        expect(p.locator("#toast")).to_contain_text("Record saved")
        p.get_by_role("button", name="Preview report").click()
        report = p.get_by_role("dialog")
        expect(report).to_be_visible()
        expect(report).to_contain_text("@feature_example")
        expect(report).to_contain_text("Manual")
        expect(report).to_contain_text("51")
        expect(report).to_contain_text("Print / Save as PDF")
        p.keyboard.press("Escape")
        expect(report).to_be_hidden()
        assert p.goto(FEATURES+"#team-work").ok
        expect(panes).to_contain_text("It doesn’t invite them or share the draft.")
        p.get_by_role("link", name="Read the team invitation guide", exact=True).click()
        expect(p).to_have_url(BASE + "help.html#invite-teammate")
        expect(p.locator("#invite-teammate")).to_be_in_viewport()
        expect(p.locator('[aria-labelledby="invite-teammate"]')).to_contain_text("OmniSocial does not send the message.")
        print(width, theme, "5 keyboard/touch task jumps, Back/Forward/reload, 10 app routes, local team and reports, WhatsApp gate", flush=True)
        ctx.close()
    ctx = browser.new_context(java_script_enabled=False,viewport={"width":320,"height":850},
                              reduced_motion="reduce")
    ctx.route("**/*",serve)
    p = ctx.new_page()
    assert p.goto(FEATURES+"#reports-proof").ok
    expect(p.locator(".workflow-pane:visible")).to_have_count(5)
    expect(p.locator("#reports-proof")).to_be_in_viewport()
    p.get_by_role("navigation",name="Feature jobs").get_by_role("link",name="Share a draft for review").click()
    expect(p.locator("#team-work")).to_be_focused()
    expect(p.get_by_role("link",name="Read the team invitation guide")).to_be_visible()
    ctx.close()
    print("No JS: all workflows stay readable and direct anchors work",flush=True)
    browser.close()
