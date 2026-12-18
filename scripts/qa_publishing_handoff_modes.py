"""Publishing guide entry and exact Queue action with synthetic delivery responses."""
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
import json
import os

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8714"
BASE = ORIGIN + "/OmniSocial/"
GUIDE = BASE + "website/publishing.html"
OWNER = "publishing-handoff@example.invalid"
HANDLE = "@qa_video"
LOCAL = dict(id=921, account=HANDLE, platform="YouTube", post_type="video",
             date="2027-01-08", time="09:00", timezone="UTC", status="ready",
             text="A separate browser description", youtube_title="Local title")
SYNCED = dict(LOCAL, id=922, server_id=73, text="A separate synced description", youtube_title="Synced title")
OTHER = dict(SYNCED, id=923, server_id=74, text="A different synced description", youtube_title="Other title")

INSTAGRAM = {**SYNCED, "id":924, "server_id":75, "platform":"Instagram", "account":"@qa_instagram",
             "post_type":"post", "text":"Synced Instagram caption", "comment":"Synced Instagram first comment"}
INSTAGRAM.pop("youtube_title")

def exercise(browser, width):
    ctx = browser.new_context(
        viewport={"width": width, "height": 850}, is_mobile=width < 500, has_touch=width < 500,
        permissions=["clipboard-read", "clipboard-write"],
    )
    traffic, errors = [], []

    def serve(route):
        req = route.request
        url = urlsplit(req.url)
        if url.netloc != urlsplit(ORIGIN).netloc or req.method != "GET":
            errors.append((req.method, req.url))
            return route.abort()
        path = url.path.removeprefix("/OmniSocial")
        if path == "/sw.js":
            return route.fulfill(status=404)
        if path.startswith("/api/"):
            traffic.append((path, parse_qs(url.query)))
            if path == "/api/connections":
                return route.fulfill(json={"connections": [{"id": 20, "platform": "YouTube", "handle": HANDLE, "status": "connected", "workspace_id": 1}], "workspace_id": 1, "role": "owner"})
            if path == "/api/posts":
                return route.fulfill(json={"posts": [{**SYNCED, "id": 73}, {**OTHER, "id": 74}, {**INSTAGRAM, "id":75}], "total": 3, "viewer_user_id": 4})
            if path == "/api/queue":
                details = [dict(id=70, post_id=73, platform="YouTube", account=HANDLE, state="copy_paste",
                                detail="Use the saved title and description in YouTube Studio."),
                           dict(id=71, post_id=74, platform="YouTube", account=HANDLE, state="failed",
                                detail="Unrelated fixture row")]
                return route.fulfill(json={"queue": details, "channel_holds": [], "delivery_holds": []})
            return route.fulfill(json={"workspaces": [{"id": 1, "name": "Fixture", "role": "owner"}],
                                       "user": {"id": 4, "email": OWNER}})
        asset = (ROOT / path.lstrip("/")).resolve()
        if not asset.is_relative_to(ROOT) or not asset.is_file():
            errors.append(req.url)
            return route.fulfill(status=404)
        return route.fulfill(path=asset)

    ctx.route("**/*", serve)
    page = ctx.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(GUIDE)
        expect(page.locator("#manual-first + .chapter-content")).to_contain_text("Copy title")
        page.get_by_role("link", name="Open Account and sync in Settings", exact=True).click()
        expect(page).to_have_url(BASE + "index.html#settings")
        expect(page.get_by_role("heading", name="Account and sync", exact=True)).to_be_visible()
        expect(page.get_by_label("Backend address", exact=True)).to_be_editable()
        expect(page.locator("#be-url")).to_have_value("")
        assert not traffic, traffic

        seed = {"sm-posts": [LOCAL, SYNCED, OTHER, INSTAGRAM], "sm-backend": {"url": BASE.rstrip("/"), "email": OWNER, "token": "fixture"},
                "sm-accounts-list": [{"name": "YouTube", "user": HANDLE}, {"name":"Instagram", "user":"@qa_instagram"}]}
        page.evaluate("""([data, owner]) => {
            for(const [key, value] of Object.entries(data)) localStorage.setItem(key, JSON.stringify(value));
            localStorage.setItem("sm-local-owner", owner);
            localStorage.setItem("sm-onboard-manual", "1");
        }""", [seed, BASE.rstrip("/") + "|" + OWNER])
        page.goto(GUIDE + "#manual-first")
        instructions = page.locator("#manual-first + .chapter-content")
        review_label = instructions.locator("li").filter(has_text="synced Personal Ready post").locator("b").last
        label = review_label.inner_text()
        queue_link = instructions.get_by_role("link", name="Open Queue", exact=True)
        queue_link.tap() if width < 500 else queue_link.press("Enter")
        expect(page).to_have_url(BASE + "index.html#queue")
        posts = page.locator("#posts .item")
        browser_only = posts.filter(has_text="A separate browser description")
        synced = posts.filter(has_text="A separate synced description")
        expect(browser_only.get_by_role("button", name="Mark as posted", exact=True)).to_be_visible()
        expect(synced.get_by_role("button", name="Mark as posted", exact=True)).to_have_count(0)
        review = synced.get_by_role("button", name=label, exact=True)
        expect(review).to_have_count(1)
        assert label == "Review delivery"
        expect(synced).to_contain_text("Manual publication can’t be recorded for this synced post")
        synced.get_by_role("button", name="Copy title", exact=True).click()
        assert page.evaluate("navigator.clipboard.readText()") == "Synced title"
        synced.get_by_role("button", name="Copy caption", exact=True).click()
        assert page.evaluate("navigator.clipboard.readText()") == "A separate synced description"

        instagram = posts.filter(has_text=INSTAGRAM["text"])
        expect(instagram.get_by_role("button", name="Mark as posted", exact=True)).to_have_count(0)
        expect(instagram.get_by_role("button", name="Review delivery", exact=True)).to_be_visible()
        instagram.get_by_role("button", name="Copy caption", exact=True).click()
        assert page.evaluate("navigator.clipboard.readText()") == INSTAGRAM["text"]
        instagram.get_by_role("button", name="Copy first comment", exact=True).click()
        assert page.evaluate("navigator.clipboard.readText()") == INSTAGRAM["comment"]
        expect(instagram.locator(".badge.ready")).to_have_text("Ready")

        review.tap() if width < 500 else review.press("Enter")
        delivery = page.locator("#publish-queue")
        expect(delivery).to_be_focused()
        expect(delivery).to_contain_text("Use the saved title and description in YouTube Studio.")
        expect(delivery).not_to_contain_text("Unrelated fixture row")
        scoped_reads = [query["post_id"] for path, query in traffic if path == "/api/queue" and "post_id" in query]
        assert scoped_reads == [["73"]], traffic
        expect(synced.locator(".badge.ready")).to_have_text("Ready")
        assert not errors, errors
        print(f"{width}px: guide setup, local vs synced actions, separate title/description and caption/first comment, exact delivery read")
    finally:
        ctx.close()


with sync_playwright() as pw:
    expect.set_options(timeout=12_000)
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                  args=["--no-sandbox", "--disable-dev-shm-usage"])
    try:
        for width in (320, 390, 1440):
            exercise(browser, width)
    finally:
        browser.close()
