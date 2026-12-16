"""Walk the local Compose and Queue clipboard paths; no provider traffic."""
import json
import os
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://localhost:8808"
TITLE = "🎥 " + "字" * 95 + " e\u0301"
DESCRIPTION = "Description belongs to the video.\nKeep the second line."
MASTODON = "For this server: " + "f" * 500 + " https://example.invalid/last-line"
REPLY = "Follow-up: " + "r" * 500 + " end."
SEED = {
    "sm-accounts-list": [
        {"name": "YouTube — QA", "user": "@video_qa", "url": "https://www.youtube.com/@video_qa", "color": "#123456"},
        {"name": "Mastodon — QA", "user": "@copy_qa@sample.example", "url": "https://sample.example/@copy_qa", "color": "#123456"},
    ],
}
assert len(TITLE) == 100


def pick(page, platform):
    page.locator("#p-platform").select_option(platform)
    page.locator("#p-account").select_option({"YouTube": "@video_qa", "Mastodon": "@copy_qa@sample.example"}[platform])


def open_bundle(page):
    tools = page.get_by_text("Caption tools", exact=True)
    if not tools.locator("..").evaluate("(details) => details.open"):
        tools.click()
    page.get_by_role("button", name="Copy for multiple platforms").click()
    expect(page.locator("#copy-dialog")).to_be_visible()


def sections(text):
    return text.split("\n\n--- ")


def clipboard(page):
    return page.evaluate("navigator.clipboard.readText()")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                   args=["--no-sandbox", "--disable-dev-shm-usage"])
    for width in (320, 390, 1440):
        context = browser.new_context(viewport={"width": width, "height": 930},
                                      is_mobile=width < 500, has_touch=width < 500)
        context.set_default_timeout(5500)
        context.grant_permissions(["clipboard-read", "clipboard-write"], origin=BASE)
        color = "light" if width == 390 else "dark"
        context.add_init_script(f"""if (window === top) {{
            localStorage.setItem('sm-onboard-manual', '1');
            localStorage.setItem('sm-theme', '{color}');
            for (const [key, val] of Object.entries({json.dumps(SEED)}))
                localStorage.setItem(key, JSON.stringify(val));
        }}""")
        external = []
        page_errors = []

        def route(request):
            parsed = urlparse(request.request.url)
            if parsed.netloc != "localhost:8808" or request.request.method != "GET" or parsed.path.startswith("/api/"):
                external.append(parsed.geturl())
                return request.abort()
            path = ROOT / (parsed.path.strip("/") or "index.html")
            if path.is_file() and parsed.path != "/sw.js":
                request.fulfill(path=path)
            else:
                request.fulfill(status=404, body="")

        context.route("**/*", route)
        page = context.new_page()
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        page.goto(BASE + "/#composer", wait_until="load")
        pick(page, "YouTube")
        page.locator("#p-type").select_option("video")
        page.locator("#p-text").fill(DESCRIPTION)
        title_input = page.locator("#p-youtube-title")
        title_input.fill(TITLE)
        open_bundle(page)
        dialog = page.locator("#copy-dialog")
        preview = page.locator("#copy-preview")
        copy_button = dialog.get_by_role("button", name="Copy selected")
        exact_fields = f"YouTube title:\n{TITLE}\n\nDescription:\n{DESCRIPTION}"
        bundle = preview.input_value()
        youtube = next(part for part in sections(bundle) if part.startswith("YouTube"))
        assert exact_fields in youtube and bundle.count(TITLE) == 1, bundle[-500:]
        dialog.locator('input[value="YouTube"]').uncheck()
        assert TITLE not in preview.input_value()
        dialog.locator('input[value="YouTube"]').check()
        copy_button.click()
        expect(dialog).not_to_be_visible()
        assert clipboard(page) == bundle
        expect(page.get_by_role("button", name="Copy for multiple platforms")).to_be_focused()

        title_input.fill(TITLE + "x")
        open_bundle(page)
        expect(dialog.get_by_role("status")).to_contain_text("at most 100 characters")
        expect(copy_button).to_be_disabled()
        assert TITLE not in preview.input_value()
        dialog.locator('input[value="YouTube"]').uncheck()
        expect(copy_button).to_be_enabled()
        assert TITLE not in preview.input_value()
        page.keyboard.press("Escape")
        expect(dialog).not_to_be_visible()
        title_input.fill(TITLE)

        # Clipboard rejection is a test-only condition; the working copy above uses real Chromium.
        page.evaluate("""Object.defineProperty(navigator.clipboard, 'writeText', {
            value: () => Promise.reject(new DOMException('Denied by fixture', 'NotAllowedError')),
            configurable: true
        })""")
        open_bundle(page)
        copy_button.click()
        expect(dialog).to_be_visible()
        expect(dialog.get_by_role("status")).to_contain_text("Copy the selected text manually")
        expect(preview).to_be_focused()
        assert preview.evaluate("(el) => el.selectionStart === 0 && el.selectionEnd === el.value.length")
        page.keyboard.press("Escape")
        page.evaluate("delete navigator.clipboard.writeText")
        page.locator("#add-post-btn").click()
        saved = page.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
        assert len(saved) == 1 and saved[0]["youtube_title"] == TITLE and saved[0]["text"] == DESCRIPTION, saved

        pick(page, "Mastodon")
        page.locator("#p-text").fill(MASTODON)
        expect(page.locator("#p-count")).to_contain_text("OmniSocial")
        expect(page.locator("#pv-count")).to_contain_text("Mastodon server may differ")
        page.locator("#p-status").select_option("ready")
        page.locator("#add-post-btn").click()
        expect(page.locator("#p-error")).to_contain_text("Mastodon server may differ")
        assert len(page.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")) == 1
        page.locator("#p-status").select_option("draft")
        page.locator("#p-comment").fill(REPLY)
        open_bundle(page)
        choice = dialog.locator('label:has(input[value="Mastodon"])')
        expect(choice).to_contain_text("Check your server")
        mast = next(part for part in sections(preview.input_value()) if part.startswith("Mastodon"))
        assert "\n" + MASTODON + "\n\nReply (paste in Mastodon): " + REPLY in mast
        expected = preview.input_value()
        copy_button.click()
        expect(dialog).not_to_be_visible()
        assert clipboard(page) == expected
        page.locator("#add-post-btn").click()
        saved = page.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
        assert len(saved) == 2 and any(row["text"] == MASTODON and row["comment"] == REPLY
                                     and row["status"] == "draft" for row in saved), saved
        page.goto(BASE + "/#queue", wait_until="load")
        for row in saved:
            page.locator(f'#posts [data-post-id="{row["id"]}"]').get_by_role("checkbox").check()
        page.locator("#bulkbar").get_by_role("button", name="Copy", exact=True).click()
        expect(page.locator("#toast")).to_contain_text("2 posts copied")
        result = clipboard(page)
        assert exact_fields in result and result.count(TITLE) == 1 and MASTODON in result and REPLY in result
        assert not external and not page_errors, (external, page_errors)
        print(f"PASS {width}: separate Unicode title, platform filtering, manual-copy recovery, complete Mastodon copy and persisted Queue batch")
        context.close()
