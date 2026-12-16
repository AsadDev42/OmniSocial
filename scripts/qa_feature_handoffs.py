"""Check public Features links through the real planner, without provider traffic."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = os.getenv("OMNI_BASE", "http://features.test/OmniSocial/").rstrip("/") + "/"
FEATURES = BASE + "website/features.html"

def serve(route):
    if not route.request.url.startswith(BASE):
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
    for width in (320, 390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 850}, reduced_motion="reduce", service_workers="block")
        ctx.route("**/*", serve)
        p = ctx.new_page()
        p.set_default_timeout(6000)
        assert p.goto(FEATURES).ok
        jobs = p.get_by_role("navigation", name="Feature jobs")
        expect(jobs.get_by_role("link")).to_have_count(5)
        assert jobs.get_by_role("link").first.bounding_box()["y"] < 500
        assert p.locator("main figure").first.bounding_box()["y"] > jobs.bounding_box()["y"]
        assert p.locator("main figure img").first.evaluate("img => img.decode().then(() => img.naturalWidth)") == 1280
        assert p.evaluate("document.documentElement.scrollWidth === innerWidth")
        for name, target in [
            ("Write a post and pick a date", "features"),
            ("Log replies and follow-ups", "replies"),
            ("Share a draft for review", "team-work"),
            ("Make an account report", "reports-proof"),
            ("Build a page or plan a campaign", "campaigns"),
        ]:
            link = jobs.get_by_role("link", name=name)
            link.focus()
            p.keyboard.press("Enter")
            expect(p).to_have_url(FEATURES+"#"+target)
            expect(p.locator("#"+target)).to_be_focused()
            expect(p.get_by_role("heading", name=name, exact=True)).to_be_in_viewport()
        def finish_entry(section):
            target = p.locator("#s-" + section + ":visible")
            local = p.locator("#entry-manual:visible")
            expect(target.or_(local).first).to_be_visible()
            if local.count():
                local.click()
            expect(target).to_be_visible()
        def open_feature(name, section):
            assert p.goto(FEATURES).ok
            p.locator("main").get_by_role("link", name=name, exact=True).click()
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
        jobs.get_by_role("link", name="Make an account report").click()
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
        assert p.goto(FEATURES).ok
        expect(p.locator("main")).to_contain_text("It doesn’t invite them or share the draft.")
        p.get_by_role("link", name="Read the team setup guide", exact=True).click()
        expect(p).to_have_url(BASE + "help.html#team-access")
        expect(p.locator("#team-access")).to_be_visible()
        print(width, "5 keyboard task jumps, 10 exact app routes, Team assignment persists, locally created account report, WhatsApp gate and team setup", flush=True)
        ctx.close()
    browser.close()
