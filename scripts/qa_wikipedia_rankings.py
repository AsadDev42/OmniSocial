"""Browser-test the explicit public-source read with network-isolated fixtures."""
import csv
import io
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://omni-wiki.test/OmniSocial/"
WIKI = "https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia.org/all-access/"
DAY = "2026-12-12"
OLD = "2026-12-11"
FIXTURE = [
    {"article": "Main_Page", "rank": 1, "views": 32000},
    {"article": "ORIGINAL_Motion_design", "rank": 4, "views": 52},
    {"article": "=not_a_formula", "rank": 8, "views": 31},
    {"article": "<script>", "rank": 10, "views": 0},
    {"article": "Tied_article", "rank": 10, "views": 0},
    {"article": "Special:Search", "rank": 12, "views": 0},
]


def result(day, articles):
    year, month, dd = day.split("-")
    return {"items": [{"project": "en.wikipedia", "access": "all-access", "year": year,
                       "month": month, "day": dd, "articles": articles}]}


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width, theme in ((320, "dark"), (390, "light"), (1440, "dark")):
        c = browser.new_context(viewport={"width": width, "height": 820}, has_touch=width < 500,
                                color_scheme=theme, service_workers="block", reduced_motion="reduce")
        gets = []
        outside = []
        pending = []
        state = {"kind": "ok"}

        def serve(route):
            request = route.request
            if request.url.startswith(WIKI):
                if request.method == "OPTIONS":
                    return route.fulfill(status=204, headers={
                        "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Api-User-Agent",
                        "Access-Control-Allow-Methods": "GET"})
                gets.append(request)
                day = request.url[len(WIKI):].replace("/", "-")
                kind = state["kind"]
                headers = {"Access-Control-Allow-Origin": "*", "Content-Type": "application/json"}
                if kind == "race" and day == OLD:
                    pending.append((route, headers, day))
                    return
                if kind == "missing":
                    return route.fulfill(status=404, headers=headers, body="{}")
                if kind == "rate":
                    return route.fulfill(status=429, headers=headers, body="{}")
                if kind == "error":
                    return route.abort()
                if kind == "redirect":
                    headers["Location"] = "https://unapproved.invalid"
                    return route.fulfill(status=302, headers=headers, body="{}")
                if kind == "huge":
                    return route.fulfill(status=200, headers=headers, body=" " * 524289)
                if kind == "official":
                    return route.fulfill(status=200, headers=headers, path=os.environ["WIKI_REAL_SNAPSHOT"])
                payload = result(OLD if kind == "wrong" else day, [] if kind == "empty" else FIXTURE)
                return route.fulfill(status=200, headers=headers, body=json.dumps(payload))
            if not request.url.startswith(BASE) or request.method != "GET" or "/api/" in request.url:
                outside.append(request.url)
                return route.abort()
            path = (ROOT / urlsplit(request.url).path.removeprefix("/OmniSocial/")).resolve()
            if path.is_dir():
                path /= "index.html"
            return route.fulfill(path=path) if path.is_relative_to(ROOT) and path.is_file() else route.abort()

        c.route("**/*", serve)
        page = c.new_page()
        page.clock.set_fixed_time(datetime(2026, 12, 16, 12, tzinfo=timezone.utc))
        l = page.locator
        page.goto(BASE + "index.html#competitors")
        entry = l("#entry-manual")
        if entry.is_visible():
            entry.click()
        expect(l("#comp-mounted")).to_be_visible()
        l("#comp-name").fill("Independent competitor note")
        l("#comp-handle").fill("@testindependent")
        l("#comp-add-form").get_by_role("button", name="Add competitor").click()
        expect(l("#comp-list")).to_contain_text("Independent competitor note")
        snapshot = page.evaluate("localStorage.getItem('sm-competitors')")
        l(".comp-sources > summary").click()
        area = l("#comp-wiki")
        expect(area).to_be_visible()
        assert not gets
        area.locator("summary").click()
        date = l("#comp-wiki-date")
        load = area.get_by_role("button", name="Load Wikipedia rankings")
        source = l("#comp-wiki-source")
        rows = l("#comp-wiki-list li")
        notice = l("#comp-wiki-status")
        export = area.get_by_role("button", name="Export Wikipedia CSV")
        date.fill(DAY)
        assert not gets, "Opening the pane or changing the date must not load data."
        expect(export).to_be_hidden()
        load.click()
        expect(rows).to_have_count(4)
        expect(rows.first).to_contain_text("ORIGINAL Motion design")
        expect(rows.first).to_have_attribute("value", "4")
        expect(rows.nth(2)).to_contain_text("<script>")
        expect(rows.last).to_have_attribute("value", "10")
        expect(rows.locator("script")).to_have_count(0)
        expect(notice).to_contain_text(DAY+" UTC")
        expect(notice).to_contain_text("Loaded 2026-12-16 12:00 UTC")
        expect(source).to_have_attribute("href", WIKI+DAY.replace("-", "/"))
        expect(rows.first.locator("a")).to_have_attribute(
            "href", "https://en.wikipedia.org/wiki/ORIGINAL_Motion_design")
        assert len(gets) == 1 and gets[0].method == "GET"
        headers = gets[0].all_headers()
        assert "omnisocial" in headers["api-user-agent"].lower()
        assert not {"authorization", "cookie", "referer"} & headers.keys(), headers
        with page.expect_download() as handle:
            export.click()
        assert handle.value.suggested_filename == "omnisocial-wikipedia-"+DAY+".csv"
        csvrows = list(csv.DictReader(io.StringIO(handle.value.path().read_text(encoding="utf-8-sig"))))
        assert [(r["Rank"], r["Article"], r["Page views"]) for r in csvrows] == [
            ("4", "ORIGINAL_Motion_design", "52"), ("8", "'=not_a_formula", "31"), ("10", "<script>", "0"), ("10", "Tied_article", "0")]
        assert all(r["Date (UTC)"] == DAY and r["Scope"] == "Worldwide" and
                   r["Source URL"] == WIKI+DAY.replace("-", "/") for r in csvrows)

        # Changing the date discards old exportable data before the next request.
        date.fill(OLD)
        expect(rows).to_have_count(0)
        expect(export).to_be_hidden()
        assert len(gets) == 1
        for kind, message in (("missing", "no rankings for this day"),
                              ("empty", "no ranked articles"),
                              ("rate", "limiting requests"),
                              ("error", "could not load"),
                              ("redirect", "could not load"),
                              ("huge", "unexpected response"),
                              ("wrong", "unexpected response")):
            state["kind"] = kind
            date.fill(OLD if kind != "wrong" else DAY)
            load.click()
            expect(notice).to_contain_text(message)
            expect(export).to_be_hidden()
            expect(rows).to_have_count(0)

        # Crossing requests: the abandoned date must not replace a newer result.
        state["kind"] = "race"
        date.fill(OLD)
        load.click()
        expect(load).to_be_disabled()
        date.fill(DAY)
        expect(load).to_be_enabled()
        load.click()
        expect(notice).to_contain_text(DAY+" UTC")
        for route, headers, old in pending:
            try:
                route.fulfill(status=200, headers=headers, body=json.dumps(result(old, FIXTURE)))
            except Exception:
                pass  # A canceled route can already be closed by Chromium.
        expect(notice).to_contain_text(DAY+" UTC")
        expect(source).to_have_attribute("href", WIKI+DAY.replace("-", "/"))
        if width == 1440 and os.getenv("WIKI_REAL_SNAPSHOT"):
            state["kind"] = "official"
            load.click()
            expect(rows).to_have_count(20)
            expect(notice).to_contain_text(DAY+" UTC")
            print("Captured real Wikimedia response renders 20 ranked articles without a live browser request.", flush=True)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.evaluate("localStorage.getItem('sm-competitors')") == snapshot
        assert not outside, outside
        print(width, theme, "explicit Wikimedia request, exact ranks/date/source, isolated CSV, errors/race and unchanged competitor records", flush=True)
        c.close()
    browser.close()
