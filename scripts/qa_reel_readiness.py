"""No provider calls. Verify Compose and both Queue promotion paths."""
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
import os
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8887/"

def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != "localhost:8887":
        return route.abort()
    path = ROOT / (url.path.strip("/") or "index.html")
    return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (390, 1440):
        ctx = browser.new_context(viewport={"width": width, "height": 900}, service_workers="block")
        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.set_default_timeout(5000)
        page.clock.set_fixed_time(datetime(2027, 1, 4, 8, tzinfo=timezone.utc))
        page.goto(BASE + "#composer")
        loc = page.locator
        loc("#composer-add-account").click()
        loc("#ask-select").select_option("Instagram")
        loc("#ask-ok").click()
        loc("#ask-input").fill("@qa_reel")
        loc("#ask-ok").click()
        expect(loc("#p-account")).to_have_value("@qa_reel")
        loc("#p-text").fill("Synthetic Reel")
        loc("#p-type").select_option("reel")
        loc("#p-date").fill("2027-01-06")
        loc("#p-time").fill("18:00")
        loc("#p-status").select_option("ready")
        loc("#add-post-btn").click()
        expect(loc("#p-error")).to_contain_text("needs a video")
        loc("#p-media").fill("https://example.invalid/photo.jpg")
        loc("#add-post-btn").click()
        expect(loc("#p-error")).to_contain_text("needs a video")
        loc("#p-media").fill("")
        loc("#p-status").select_option("draft")
        loc("#add-post-btn").click()
        posts = lambda: page.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
        post = posts()[0]
        assert post["status"] == "draft"
        page.goto(BASE + "#queue")
        page.reload()
        row = loc(f'#posts [data-post-id="{post["id"]}"]')
        expect(row).to_contain_text("Synthetic Reel")
        row.get_by_role("checkbox", name="Select post").check()
        loc("#bulkbar").get_by_role("button", name="Mark ready").click()
        expect(loc("#toast")).to_contain_text("need a video")
        assert posts()[0]["status"] == "draft"
        row.locator('[data-act="cycleStatus"]').click()
        assert posts()[0]["status"] == "review"
        row.locator('[data-act="cycleStatus"]').click()
        expect(loc("#toast")).to_contain_text("needs a video")
        assert posts()[0]["status"] == "review"
        row.locator('[data-act="editPost"]').click()
        loc("#p-media").fill("https://example.invalid/reel.mp4?test=1")
        loc("#p-status").select_option("ready")
        loc("#add-post-btn").click()
        assert posts()[0]["status"] == "ready"
        print(f"{width}px blocks absent/image media via Compose and Queue, saves/reopens draft, accepts direct video link")
        ctx.close()
    browser.close()
