"""YouTube Compose title guidance must not rewrite or block a browser draft."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
BASE = "http://youtube-title.test/"
TITLE = "🎞" * 98 + "e\u0301"
FULL = TITLE + "\nDescription stays on another line."
OVER = TITLE + "x\nDescription stays on another line, including the extra text."
assert len(TITLE) == 100 and len(OVER.split("\n", 1)[0]) == 101


with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM_PATH"),
        args=["--no-sandbox", "--disable-dev-shm-usage"],
    )
    for width, theme in ((320, "dark"), (390, "light"), (1440, "dark")):
        context = browser.new_context(
            viewport={"width": width, "height": 900},
            has_touch=width < 500,
            reduced_motion="reduce",
            service_workers="block",
        )
        unexpected = []

        def serve(route):
            url = urlsplit(route.request.url)
            if (url.netloc != "youtube-title.test" or url.path.startswith("/api/")
                    or route.request.method != "GET"):
                unexpected.append(route.request.url)
                return route.abort()
            path = ROOT / (url.path.lstrip("/") or "index.html")
            return route.fulfill(path=path) if path.is_file() else route.fulfill(status=404)

        context.route("**/*", serve)
        seed = json.dumps([
            {"name": "YouTube", "user": "@qa_video"},
            {"name": "Instagram", "user": "@qa_social"},
        ])
        context.add_init_script(f"""if (window === top) {{
          localStorage.setItem('sm-onboard-manual', '1');
          localStorage.setItem('sm-theme', '{theme}');
          if (!localStorage.getItem('sm-accounts-list')) {{
            localStorage.setItem('sm-accounts-list', JSON.stringify({seed}));
          }}
        }}""")
        page = context.new_page()
        page.on("pageerror", lambda error: unexpected.append(str(error)))
        page.set_default_timeout(4500)
        loc = page.locator
        caption = loc("#p-text")
        post_type = loc("#p-type")
        warning = loc("#pv-youtube-title-warning")
        suggestion = loc(".pv-suggested-title")

        page.goto(BASE + "#composer")
        # The side destination uses its own caption, never the primary caption.
        loc("#p-platform").select_option("Instagram")
        loc("#p-account").select_option("@qa_social")
        post_type.select_option("video")
        caption.fill("Main Instagram caption")
        cross_channel = loc('#cross-chips [data-cross="YouTube"]')
        cross_channel.press("Space")
        loc('[data-cross-account="YouTube"]').select_option("@qa_video")
        variant = loc('textarea[data-variant-platform="YouTube"]')
        variant.fill(OVER)
        loc("#pv-select").select_option("YouTube")
        expect(loc("#pv-route")).to_contain_text("YouTube @qa_video")
        expect(warning).to_be_visible()
        expect(variant).to_have_value(OVER)
        expect(caption).to_have_value("Main Instagram caption")
        expect(loc("#p-account")).to_have_value("@qa_social")
        variant.fill(FULL)
        expect(warning).to_be_empty()
        expect(suggestion).to_have_text(TITLE)
        variant.fill("")
        cross_channel.press("Space")

        loc("#p-platform").select_option("YouTube")
        loc("#p-account").select_option("@qa_video")
        post_type.select_option("video")
        caption.fill(FULL)
        expect(loc("#pv-body .pv-specific")).to_contain_text("This preview does not set a YouTube title")
        expect(suggestion).to_have_text(TITLE)
        expect(warning).to_be_empty()

        caption.fill(OVER)
        expect(warning).to_be_visible()
        expect(warning).to_have_attribute("role", "status")
        expect(warning).to_have_attribute("aria-atomic", "true")
        expect(warning).to_contain_text("over 100 characters")
        expect(suggestion).to_have_count(0)
        expect(caption).to_have_value(OVER)
        expect(loc("#pv-body .pv-caption")).to_contain_text(OVER.split("\n", 1)[0])
        expect(loc("#p-count")).to_contain_text("5,000 characters, YouTube")
        warning.scroll_into_view_if_needed()
        expect(warning).to_be_in_viewport()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        contrast = warning.evaluate("""node => {
            function lum(rgb) {
              return rgb.match(/[\\d.]+/g).slice(0, 3).map(Number).map(x => {
                const n = x / 255;
                return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
              }).reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
            }
            const fg = lum(getComputedStyle(node).color);
            const bg = lum(getComputedStyle(node.closest(".previewbox")).backgroundColor);
            return (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05);
        }""")
        assert contrast >= 4.5, contrast

        post_type.select_option("reel")
        expect(warning).to_be_visible()
        for other_type in ("post", "text", "story", "carousel"):
            post_type.select_option(other_type)
            expect(warning).to_be_empty()
            expect(loc("#pv-body .pv-specific")).to_have_count(0)
            expect(caption).to_have_value(OVER)

        post_type.select_option("video")
        loc("#pv-select").select_option("Instagram")
        expect(warning).to_be_empty()
        expect(loc("#pv-body")).to_contain_text("Photo/Reel")
        expect(loc("#p-account")).to_have_value("@qa_video")
        loc("#pv-select").select_option("YouTube")
        expect(warning).to_be_visible()
        caption.fill(FULL)
        expect(warning).to_be_empty()
        expect(suggestion).to_have_text(TITLE)
        caption.fill(OVER)
        expect(warning).to_be_visible()

        page.reload()
        expect(caption).to_have_value(OVER)
        expect(post_type).to_have_value("video")
        expect(warning).to_be_visible()
        loc("#p-status").select_option("draft")
        loc("#add-post-btn").click()
        expect(loc("#p-error")).to_be_empty()
        posts = page.evaluate("JSON.parse(localStorage.getItem('sm-posts')||'[]')")
        assert len(posts) == 1, posts
        row = posts[0]
        assert (row["text"], row["platform"], row["account"], row["post_type"], row["status"]) == (
            OVER, "YouTube", "@qa_video", "video", "draft",
        ), row
        page.goto(BASE + "#queue")
        page.reload()
        card = loc(f'#posts [data-post-id="{row["id"]}"]')
        card.get_by_role("button", name="Edit", exact=True).click()
        expect(caption).to_have_value(OVER)
        expect(warning).to_be_visible()
        assert not unexpected, unexpected
        print(f"PASS {width}px {theme}: 100/101 code points, side variant, title gates, unchanged Queue draft, {contrast:.2f}:1 warning contrast")
        context.close()
    browser.close()
