"""Real browser UI with a test-only YouTube read contract. No external provider."""
import json
import os
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8792"
OWNER = "fixture-owner@example.invalid"
FIRST, SECOND = "aBc_123-def", "TestZyx_321"
COMMENT = "<b>Literal comment</b>"
API = "/api/comments/youtube"


def response(video):
    return {"source": "youtube_data_api", "scope": "public_top_level_video_comments",
            "video_id": video, "video_url": "https://www.youtube.com/watch?v="+video,
            "fetched_at": "2026-12-15T11:12:13.000Z", "more_available": True,
            "comments": [{"id": "UgFixture_1", "author": "Fixture author <mark>",
                          "text": COMMENT, "published_at": "2026-12-14T19:10:11+05:00", "reply_count": 2}]}


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, theme in ((320, "dark"), (390, "light"), (1440, "dark")):
        touch = width < 500
        c = browser.new_context(viewport={"width": width, "height": 850}, is_mobile=touch, has_touch=touch,
                                color_scheme=theme, reduced_motion="reduce")
        requests, unexpected, pending = [], [], []
        state = {"kind": "ok"}

        def route(r):
            u = urlsplit(r.request.url)
            if u.netloc != urlsplit(BASE).netloc or r.request.method != "GET":
                unexpected.append(r.request.url)
                return r.abort()
            if u.path == API:
                query = parse_qs(u.query)
                headers = r.request.all_headers()
                assert headers.get("authorization") == "Bearer fixture-personal-read"
                assert not {"cookie", "referer"} & headers.keys()
                assert set(query) == {"video_id"} and len(query["video_id"]) == 1
                video = query["video_id"][0]
                requests.append(video)
                assert video in (FIRST, SECOND)
                kind = state["kind"]
                if kind == "hold":
                    pending.append((r, video))
                    return
                if kind == "unavailable":
                    return r.fulfill(status=503, json={"code": "youtube_comments_unavailable"})
                if kind == "disabled":
                    return r.fulfill(status=403, json={"code": "youtube_comments_disabled"})
                if kind == "not-allowed":
                    return r.fulfill(status=404, json={"code": "youtube_video_not_configured"})
                if kind == "expired":
                    return r.fulfill(status=401, json={})
                if kind == "empty":
                    payload = {**response(video), "comments": [], "more_available": False}
                elif kind == "unsafe-link":
                    payload = {**response(video), "video_url": "https://example.invalid/secret"}
                elif kind == "wrong":
                    payload = response(SECOND if video == FIRST else FIRST)
                else:
                    payload = response(video)
                return r.fulfill(json=payload)
            if u.path.startswith("/api/"):
                return r.fulfill(json={"workspaces": [], "connections": [], "blocks": [], "posts": [],
                                       "members": [], "assignment_members": [], "version": 0})
            f = ROOT / (u.path.lstrip("/") or "index.html")
            return r.fulfill(path=f) if f.is_file() else r.fulfill(status=404)

        c.route("**/*", route)
        seed = {
            "sm-backend": json.dumps({"url": BASE, "email": OWNER, "token": "fixture-personal-read"}),
            "sm-local-owner": BASE+"|"+OWNER,
            "sm-onboard-manual": "1",
            "sm-inbox": json.dumps([{"id": 30, "account": "@fixture", "platform": "Instagram",
                                     "sender": "Local copy", "message": "Independent manual record",
                                     "message_type": "comment", "received_at": "2026-12-14", "status": "new"}])
        }
        c.add_init_script("if (window===window.top && !localStorage.getItem('yt-qa-seeded')) { for (const [k,v] of Object.entries(" +
                          json.dumps(seed) + ")) localStorage.setItem(k,v); localStorage.setItem('yt-qa-seeded','1'); }")
        page = c.new_page()
        page.set_default_timeout(5000)
        page.on("pageerror", lambda err: unexpected.append(str(err)))
        page.goto(BASE + "/index.html#inbox")
        l = page.locator
        expect(l("#inbox-list")).to_contain_text("Independent manual record")
        saved = page.evaluate("localStorage.getItem('sm-inbox')")
        disclosure = l(".yt-comments summary")
        form, input = l("#yt-comments-form"), l("#yt-comments-video")
        status, results = l("#yt-comments-status"), l("#yt-comments-results")
        load = form.get_by_role("button", name="Load YouTube comments")

        def hit(control):
            control.tap() if touch else control.press("Enter")

        hit(l("#in-sources-toggle"))
        hit(disclosure)
        expect(form).to_be_visible()
        assert not requests
        for invalid in ("https://www.youtube.com.evil.invalid/watch?v="+FIRST,
                        "http://www.youtube.com/watch?v="+FIRST,
                        "https://www.youtube.com/watch?v="+FIRST+"&v="+SECOND):
            input.fill(invalid)
            hit(load)
            expect(status).to_contain_text("Enter a YouTube watch or Shorts link")
            expect(input).to_be_focused()
            assert not requests
        input.fill("https://youtu.be/"+FIRST+"?si=local-fixture")
        assert not requests
        hit(load)
        expect(results).to_be_visible()
        expect(results).to_contain_text(COMMENT)
        expect(results).to_contain_text("Fixture author <mark>")
        expect(results).to_contain_text("2026-12-14 14:10:11 UTC")
        expect(results).to_contain_text("2 replies")
        expect(results.locator("b,img,mark,button")).to_have_count(0)
        expect(results.locator("a")).to_have_attribute("href", response(FIRST)["video_url"])
        expect(status).to_contain_text("Loaded 2026-12-15 11:12:13 UTC")
        expect(status).to_contain_text("More comments may be available on YouTube")
        assert requests == [FIRST]
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        input.fill(SECOND)
        expect(results).to_be_hidden()
        assert requests == [FIRST]
        for kind, text in (("unavailable", "has not enabled"),
                           ("disabled", "turned off"),
                           ("not-allowed", "allowed read list"),
                           ("wrong", "unexpected comment data"),
                           ("unsafe-link", "unexpected comment data")):
            state["kind"] = kind
            hit(load)
            expect(status).to_contain_text(text)
            expect(results).to_be_hidden()
        state["kind"] = "empty"
        hit(load)
        expect(status).to_contain_text("No public top-level comments returned")
        expect(results).to_be_visible()
        expect(results.locator("li")).to_have_count(0)

        state["kind"] = "hold"
        input.fill(FIRST)
        hit(load)
        expect(load).to_be_disabled()
        input.fill(SECOND)
        expect(load).to_be_enabled()
        state["kind"] = "ok"
        hit(load)
        expect(results.locator("a")).to_have_attribute("href", response(SECOND)["video_url"])
        for req, video in pending:
            req.fulfill(json=response(video))
        pending.clear()
        expect(results.locator("a")).to_have_attribute("href", response(SECOND)["video_url"])
        expect(l("#inbox-list")).to_contain_text("Independent manual record")
        assert page.evaluate("localStorage.getItem('sm-inbox')") == saved

        # A route change clears UI and never fetches. Returning to the view is inert.
        before = len(requests)
        page.goto(BASE + "/index.html#team")
        expect(disclosure).to_be_hidden()
        page.goto(BASE + "/index.html#inbox")
        hit(l("#in-sources-toggle"))
        expect(disclosure).to_be_visible()
        assert len(requests) == before
        hit(disclosure)
        expect(input).to_have_value("")
        input.fill(FIRST)
        state["kind"] = "hold"
        hit(load)
        expect(load).to_be_disabled()
        # Session change from a different tab: no old body may become visible.
        second = c.new_page()
        second.goto(BASE+"/terms.html")
        second.evaluate("localStorage.removeItem('sm-backend')")
        for req, video in pending:
            req.fulfill(json=response(video))
        pending.clear()
        expect(results).to_be_hidden()
        assert page.evaluate("localStorage.getItem('sm-inbox')") == saved
        assert not unexpected, unexpected
        print(width, theme, "explicit safe GET, exact source/timestamps, literal text, isolated manual log, errors, races, route and session clearing", flush=True)
        c.close()

    c = browser.new_context(viewport={"width": 320, "height": 760}, has_touch=True)
    requests.clear()
    c.route("**/*", route)
    c.add_init_script("if(window===window.top)localStorage.setItem('sm-onboard-manual','1')")
    page = c.new_page()
    page.goto(BASE + "/index.html#inbox")
    page.locator("#in-sources-toggle").tap()
    page.locator(".yt-comments summary").tap()
    expect(page.locator("#yt-comments-form")).to_be_hidden()
    expect(page.locator("#yt-comments-access")).to_contain_text("Sign in to your OmniSocial server")
    page.locator("#yt-comments-access a").tap()
    expect(page).to_have_url(BASE+"/index.html#settings")
    assert not requests
    print("Signed out: setup route available, no lookup sent", flush=True)
    c.close()
    browser.close()
