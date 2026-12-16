"""Verify date, source, exact account, missing data and no storage writes."""
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "localhost:8799"

def row(day, account, followers, source="manual", reach=None, engagement=None, posts=None):
    return dict(date=day, platform="Instagram", account=account,
                followers=followers, source=source, reach=reach,
                engagement=engagement, posts_count=posts)

ROWS = [
    row("2026-12-15", "@studio", 50, reach=0, engagement=3, posts=1),
    row("2026-12-08", "@studio", 999, source="api", reach=999),
    row("2026-12-07", "@other", 765, reach=765),
    row("2026-12-05", "@studio", 40, reach=0, posts=2),
    row("2026-11-15", "@studio", 25, reach=8, posts=0),
    row("2026-12-14", "@partner", 76, source="api"),
    row("2026-12-04", "@partner", 88),
    row("2026-12-16", "@studio", 5000, reach=5000),
]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, scheme in [(320, "dark"), (390, "light"), (1440, "dark")]:
        context = browser.new_context(viewport={"width":width,"height":900},
            is_mobile=width<400, has_touch=width<400, color_scheme=scheme)
        errors = []
        def serve(route):
            u = urlsplit(route.request.url)
            path = ROOT / (u.path.lstrip("/") or "index.html")
            if u.netloc != HOST or not path.is_file():
                errors.append(u.geturl())
                return route.abort()
            return route.fulfill(path=path)
        context.route("**/*", serve)
        context.add_init_script('if(window===window.top&&!localStorage.getItem("sm-stats"))'
                                'localStorage.setItem("sm-stats",'+json.dumps(json.dumps(ROWS))+');')
        page = context.new_page()
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.clock.set_fixed_time(datetime(2026,12,15,12,tzinfo=timezone.utc))
        page.goto(f"http://{HOST}/#analytics")
        if page.locator("#entry-manual").is_visible():
            page.locator("#entry-manual").click()
        scope = page.locator("#a-scope")
        stats = page.evaluate('localStorage.getItem("sm-stats")')
        scope.select_option("Instagram|studio")
        period = page.locator(".an-prior-period")
        expect(period).to_contain_text("previous 30 days")
        expect(period).to_contain_text("2026-12-15 vs 2026-11-15")
        expect(period).to_contain_text("Followers: 50 vs 25")
        page.locator('[data-range="7"]').click()
        expect(period).to_contain_text("2026-12-15 vs 2026-12-05")
        expect(period).to_contain_text("Followers: 50 vs 40 · +10 change")
        expect(period).to_contain_text("Reach: 0 vs 0 · 0 change")
        expect(period).to_contain_text("Engagement: 3 vs — · Change unavailable")
        expect(period).to_contain_text("Posts: 1 vs 2 · −1 change")
        expect(period).not_to_contain_text("999")
        expect(period).not_to_contain_text("765")
        scope.select_option("Instagram|partner")
        expect(period).to_have_count(0)
        expect(page.locator("#an-detail")).to_contain_text("No matching prior-period record from Provider record")
        scope.select_option("Instagram|studio")
        page.locator('[data-range="0"]').click()
        expect(period).to_have_count(0)
        assert stats == page.evaluate('localStorage.getItem("sm-stats")')
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors, errors
        context.close()
        print(f"{width} {scheme}: pass scope, source, 7/30/all, zero, missing, no writes or provider calls")
    browser.close()
