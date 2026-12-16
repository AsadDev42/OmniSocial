"""Find the same saved Analytics account with or without @, without refetching it."""
import csv
import io
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://localhost:8896"


def record(day, platform, account, followers, reach=None):
    return dict(date=f"2026-06-{day:02d}", platform=platform, account=account,
                followers=followers, reach=reach, engagement=None, posts_count=None, source="manual")


SEED = [
    record(8, "Instagram", "@ÉditFixture", 700),
    record(9, "Instagram", "ÉditFixture", 10),
    record(14, "Instagram", "@ÉditFixture", 17),
    record(15, "Instagram", "ÉDITFIXTURE", 20, 0),
    record(15, "Instagram", "@ÉditFixture_North", 200),
    record(15, "Instagram", "", 500),
    record(15, "Threads", "@ÉditFixture", 90),
]
WEEK = [("2026-06-15", "20", "0"), ("2026-06-14", "17", ""), ("2026-06-09", "10", "")]


def csv_rows(page):
    with page.expect_download() as downloaded:
        page.locator('[data-act="exportAnalyticsCSV"]').click()
    raw = Path(downloaded.value.path()).read_text(encoding="utf-8-sig")
    return list(csv.DictReader(io.StringIO(raw)))


def check_report(page, period_rows):
    rows = csv_rows(page)
    actual = [(row["date"], row["followers"], row["reach"]) for row in rows]
    total = page.locator("#an-totals .n").first.inner_text()
    chart = page.locator("#an-detail .chart .v").all_inner_texts()
    print(f"{page.viewport_size['width']} report: total={total}, chart={chart}, CSV={actual}", flush=True)
    assert actual == period_rows, actual
    assert total == "20" and chart == [row[1] for row in reversed(period_rows)], (total, chart)
    assert all(row["platform"] == "Instagram"
               and row["account"].lstrip("'@").casefold() == "éditfixture" for row in rows), rows


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                 args=["--no-sandbox", "--host-resolver-rules=MAP * ~NOTFOUND"])
    for width, theme in [(320, "dark"), (390, "light"), (1440, "dark")]:
        context = browser.new_context(viewport={"width": width, "height": 910},
                                      color_scheme=theme, accept_downloads=True,
                                      is_mobile=width < 400, has_touch=width < 400)
        errors = []

        def serve(route):
            url = urlsplit(route.request.url)
            path = ROOT / (url.path.lstrip("/") or "index.html")
            if url.netloc != "localhost:8896" or not path.is_file() or url.path.startswith("/api/"):
                errors.append(route.request.url)
                return route.abort()
            return route.fulfill(path=path)

        context.route("**/*", serve)
        context.add_init_script("if(window===window.top&&!localStorage.getItem('sm-stats'))"
                                "localStorage.setItem('sm-stats',"
                                + json.dumps(json.dumps(SEED)) + ");")
        page = context.new_page()
        page.set_default_timeout(5000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.clock.set_fixed_time(datetime(2026, 6, 15, 12, tzinfo=timezone.utc))
        page.goto(ORIGIN + "/#dashboard")
        if width < 400:
            page.locator("#more-open").click()
            page.locator('[data-more-section="analytics"]').click()
        else:
            page.locator('#nav [data-s="analytics"]').click()
        expect(page.locator("#s-analytics")).to_be_visible()
        page.locator('[data-range="7"]').click()
        page.locator("#a-scope").select_option("Instagram|éditfixture")
        check_report(page, WEEK)
        search = page.locator("#a-search")
        search.fill("not a matching account")
        expect(page.locator("#stats .item")).to_have_count(0)
        search.fill("@EDITFIXTURE")
        expect(page.locator("#an-evidence")).to_contain_text("Manual record", ignore_case=True)
        check_report(page, WEEK)
        search.fill("not a matching account")
        expect(page.locator("#stats .item")).to_have_count(0)
        search.fill("＠éditfixture")
        expect(page.locator("#an-evidence")).to_contain_text("Manual record", ignore_case=True)
        check_report(page, WEEK)
        page.locator('[data-range="30"]').click()
        check_report(page, WEEK + [("2026-06-08", "700", "")])
        search.fill("@")
        # Prefix stripping must not turn an incomplete search into "show everything."
        expect(page.locator("#stats .item")).to_have_count(2)
        expect(page.locator("#an-totals .n").first).to_have_text("17")
        assert not errors, errors
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        context.close()
    browser.close()
