"""Verify the Calendar feed preview from both UI links; optional public release check."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
LIVE = os.getenv("OMNI_GRID_LIVE")
HOME = LIVE or "http://localhost:8981/"
FIRST = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII="
SECOND = FIRST.replace("CAQAA", "CAYAA")
def post(id, account, text, date="", time="", timezone="UTC", **extra):
    return dict(id=id, platform="Instagram", status="ready" if date else "draft", account=account,
                text=text, date=date, time=time, timezone=timezone) | extra

SEED = {
    "sm-accounts-list": [{"name": "Instagram — Alpha", "user": "@qa_alpha"},
                         {"name": "Instagram — Beta", "user": "@qa_beta"},
                         {"name": "TikTok — Alpha", "user": "@qa_alpha"}],
    "sm-posts": [
        post(501, "@qa_alpha", "Scheduled NY carousel", "2027-01-08", "09:30", "America/New_York",
             post_type="carousel", media=FIRST, media_items=[{"kind":"image","src":FIRST},{"kind":"image","src":SECOND}]),
        post(502, "@qa_alpha", "Scheduled UTC", "2027-01-08", "13:00"),
        post(503, "@qa_alpha", "Do not show Stories", post_type="story"),
        post(504, "@qa_beta", "Other brand"),
        post(505, "@qa_alpha", "Other platform", platform="TikTok"),
        post(506, "@qa_alpha", "Recorded post", "2026-12-08", "10:00", status="posted"),
        post(507, "", "No recipient"),
    ]
}

with sync_playwright() as pw:
    launcher = {"executable_path":os.getenv("CHROMIUM_PATH"), "args":["--no-sandbox"]}
    if LIVE:
        launcher["args"].append("--ignore-certificate-errors")
        launcher["proxy"] = {"server":os.environ["HTTPS_PROXY"]}
    browser = pw.chromium.launch(**launcher)
    for width in (320, 390, 1440):
        ctx = browser.new_context(viewport={"width":width,"height":900}, has_touch=width<700, service_workers="block")
        outside, errors = [], []
        def serve(r):
            u = urlsplit(r.request.url)
            if u.netloc != urlsplit(HOME).netloc:
                outside.append(u.netloc)
                return r.abort()
            if LIVE: return r.continue_()
            p = ROOT/(u.path.strip("/") or "index.html")
            return r.fulfill(path=p) if p.is_file() else r.fulfill(status=404)
        ctx.route("**/*", serve)
        page = ctx.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script(f"""if (window === window.top && !sessionStorage.getItem('feed-qa-seeded')) {{
          for (const [key,value] of Object.entries({json.dumps(SEED)})) localStorage.setItem(key, JSON.stringify(value));
          sessionStorage.setItem('feed-qa-seeded','1');
        }}""")
        page.goto(HOME + "#calendar")
        if page.locator("#entry-manual").is_visible():
            page.locator("#entry-manual").click()
            page.evaluate("location.hash='calendar'")
        expect(page.locator("#s-calendar")).to_be_visible()
        before = page.evaluate("localStorage.getItem('sm-posts')")
        toggle = page.locator("#cal-ig-grid-toggle")
        toggle.click()
        panel = page.locator("#cal-ig-grid-panel")
        expect(page.locator("[data-ig-grid-panel]")).to_have_count(1)
        picker = panel.get_by_label("Preview account")
        tiles = panel.locator("[data-ig-tile]")
        expect(tiles).to_have_count(0)
        expect(picker.locator("option")).to_have_count(4)
        picker.select_option(label="Instagram · @qa_alpha")
        expect(picker).to_be_focused()
        expect(tiles).to_have_count(3)
        assert tiles.evaluate_all("(tiles)=>tiles.map(t=>t.dataset.igTile)") == ["post-501","post-502","post-506"]
        expect(tiles.first.locator("img")).to_have_attribute("src", FIRST)
        tiles.first.focus()
        page.keyboard.press("Enter")
        expect(tiles.first).to_be_focused()
        expect(panel.locator("[data-ig-inspector]")).to_contain_text("Scheduled NY carousel")
        panel.get_by_role("button",name="Close",exact=True).click()
        expect(tiles.first).to_be_focused()
        tiles.last.click()
        panel.get_by_role("button",name="View post").click()
        expect(page.locator("#readonly-post")).to_be_visible()
        expect(page.locator("[data-post-caption]")).to_have_value("Recorded post")
        page.locator("#readonly-post button").click()
        picker.select_option(label="Instagram · @qa_beta")
        expect(tiles).to_have_count(1)
        expect(tiles.first).to_have_attribute("data-ig-tile","post-504")
        picker.select_option(label="TikTok · @qa_alpha")
        expect(tiles).to_have_count(1)
        expect(tiles.first).to_have_attribute("data-ig-tile","post-505")
        page.evaluate("location.hash='composer'")
        platform = page.locator("#p-platform")
        expect(platform).to_be_attached()
        page.evaluate("""() => { document.getElementById('p-platform').value='Instagram';
          document.getElementById('p-platform').dispatchEvent(new Event('change',{bubbles:true})); }""")
        page.locator("#p-account").select_option("@qa_beta")
        page.locator("#p-text").fill("Unsaved second brand caption")
        page.locator("#composer-ig-grid-toggle").click()
        expect(page.locator("#s-calendar")).to_be_visible()
        expect(picker.locator("option:checked")).to_have_text("Instagram · @qa_beta")
        expect(tiles).to_have_count(2)
        panel.locator('[data-ig-tile="draft-current"]').click()
        expect(panel.locator("[data-ig-inspector]")).to_contain_text("Unsaved second brand caption")
        panel.get_by_role("button",name="Edit draft").click()
        expect(page.locator("#p-text")).to_have_value("Unsaved second brand caption")
        page.evaluate("location.hash='queue'")
        page.locator("#queue-ig-grid-toggle").click()
        expect(page.locator("#s-calendar")).to_be_visible()
        picker.select_option(label="Instagram · @qa_beta")
        panel.locator('[data-ig-tile="post-504"]').click()
        panel.get_by_role("button",name="Edit in Compose").click()
        expect(page.locator("#p-text")).to_have_value("Other brand")
        expect(page.locator("#p-account")).to_have_value("@qa_beta")
        page.locator("#cancel-edit").click()
        expect(page.locator("#p-text")).to_have_value("Unsaved second brand caption")
        assert page.evaluate("localStorage.getItem('sm-posts')") == before
        page.reload()
        expect(page.locator("#p-text")).to_have_value("Unsaved second brand caption")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        # Existing sandboxed Calendar/Composer preview frames intentionally cannot use service workers.
        unexpected = [error for error in errors if not ("serviceWorker" in error and "sandboxed" in error)]
        assert not outside and not unexpected, (outside,unexpected)
        ctx.close()
        print(f"{width}px: one Calendar grid, account scope, Story exclusion, exact chronological order, cover, keyboard, view/edit, draft reload")
    browser.close()
