"""Use actual Compose and Queue over isolated browser data; no external publication."""
from datetime import datetime, timezone
import csv
import io
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://repeat-expiry.test/"
NOW = datetime(2027, 1, 4, 2, 30, tzinfo=timezone.utc)
LAST_DAY = "2027-01-10"  # Jan 3 in New York, seven days later.
caption = "Set a campaign deadline from Compose"


def source(id_, cutoff):
    return dict(id=id_, order=id_, date="2027-01-03", time="10:00", status="ready",
                text=f"Recorded fixture {id_}", account="@repeat_fixture", platform="Instagram",
                timezone="America/New_York", recycle=7, recycle_until=cutoff,
                comment="Keep the original first comment")


def verify(browser, width):
    context = browser.new_context(viewport={"width": width, "height": 950}, is_mobile=width < 500,
                                  has_touch=width < 500, service_workers="block", reduced_motion="reduce")
    context.set_default_timeout(14000)
    context.set_default_navigation_timeout(55000)
    outside, errors = [], []

    def route(request):
        url = urlsplit(request.request.url)
        if url.netloc != "repeat-expiry.test" or url.path.startswith("/api/") or request.request.method != "GET":
            outside.append(request.request.url)
            return request.abort()
        path = ROOT / (url.path.lstrip("/") or "index.html")
        return request.fulfill(path=path) if path.is_file() else request.fulfill(status=404)

    context.route("**/*", route)
    seed = {"sm-accounts-list": [{"name": "Instagram", "user": "@repeat_fixture"}],
            "sm-posts": [source(31, LAST_DAY), source(32, "2027-01-09")]}
    context.add_init_script("if(window===top)for(const [k,v] of Object.entries("+json.dumps(seed)+"))"+
                            "if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));")
    try:
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.clock.set_fixed_time(NOW)
        loc = page.locator
        page.goto(BASE+"#composer", wait_until="domcontentloaded")
        expect(loc("#s-composer")).to_be_visible()
        expect(loc("#repeat-limit-field")).to_be_hidden()
        loc("#p-platform").select_option("Instagram")
        loc("#p-account").select_option("@repeat_fixture")
        loc("#p-text").fill(caption)
        loc("#p-tz").select_option("America/New_York")
        loc("#p-recycle").select_option("7")
        end = page.get_by_label("Repeat through (optional)", exact=True)
        expect(end).to_be_visible()
        end.fill(LAST_DAY)
        page.reload(wait_until="domcontentloaded")
        expect(end).to_have_value(LAST_DAY)
        expect(loc("#p-recycle")).to_have_value("7")
        expect(loc("#p-text")).to_have_value(caption)
        loc("#add-post-btn").click()
        expect(loc("#toast")).to_contain_text("Added to queue")
        page.goto(BASE+"#queue")
        records = lambda: page.evaluate("JSON.parse(localStorage.getItem('sm-posts'))")
        item = lambda id_: loc(f'#posts [data-post-id="{id_}"]')
        children = lambda id_: [p for p in records() if p["id"] != id_ and p["text"] == f"Recorded fixture {id_}"]
        toast = loc("#toast")
        compose_id = next(p["id"] for p in records() if p["text"] == caption)
        assert next(p for p in records() if p["id"] == compose_id)["recycle_until"] == LAST_DAY
        expect(item(compose_id)).to_contain_text("Repeat through "+LAST_DAY+" (America/New_York)")

        def mark(id_):
            item(id_).get_by_role("button", name="Mark as posted", exact=True).click()
            expect(loc("#ask-msg")).to_contain_text("already been published")
            loc("#ask-ok").click()

        mark(31)
        expect(toast).to_contain_text("Repeat saved as a draft for "+LAST_DAY)
        [child] = children(31)
        assert (child["date"],child["recycle_until"],child["status"],child["timezone"],child["comment"]) == (
            LAST_DAY,LAST_DAY,"draft","America/New_York","Keep the original first comment")
        toast.get_by_role("button", name="Undo", exact=True).click()
        assert not children(31) and next(p for p in records() if p["id"]==31)["status"]=="ready"

        mark(32)
        expect(toast).to_contain_text("after the repeat limit")
        assert not children(32) and next(p for p in records() if p["id"]==32)["status"]=="posted"
        item(32).get_by_role("button", name="More", exact=True).click()
        item(32).get_by_role("menuitem", name="Create repeat draft", exact=False).click()
        expect(toast).to_contain_text("No draft was created")
        assert not children(32)
        item(compose_id).get_by_role("button", name="Edit", exact=True).click()
        expect(end).to_have_value(LAST_DAY)
        loc("#p-recycle").select_option("0")
        expect(end).to_be_hidden()
        loc("#add-post-btn").click()
        expect(toast).to_contain_text("Post updated")
        original=next(p for p in records() if p["id"] == compose_id)
        assert original["recycle"] == 0 and not original.get("recycle_until")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        if width == 1440:
            page.goto(BASE+"#library")
            with page.expect_download() as downloading:
                page.get_by_role("button",name="Export personal posts CSV",exact=True).click()
            csv_input=csv.DictReader(io.StringIO(downloading.value.path().read_text(encoding="utf-8-sig")))
            rows=list(csv_input)
            assert {r["text"]:r["recycle_until"] for r in rows} == {
                caption:"","Recorded fixture 31":LAST_DAY,"Recorded fixture 32":"2027-01-09"}
            new_row=next(r.copy() for r in rows if r["text"]=="Recorded fixture 31")
            new_row["text"]="Imported fixture with the same repeat limit"
            csv_blob=io.StringIO()
            writer=csv.DictWriter(csv_blob,fieldnames=csv_input.fieldnames)
            writer.writeheader()
            writer.writerow(new_row)
            loc('input[data-act="importCSV"][data-args*="posts"]').set_input_files(
                {"name":"repeat.csv","mimeType":"text/csv","buffer":csv_blob.getvalue().encode()})
            expect(loc("#ask-msg")).to_contain_text("personal draft")
            loc("#ask-ok").click()
            expect(toast).to_contain_text("added as personal drafts")
            imported=next(p for p in records() if p["text"]==new_row["text"])
            assert (imported["recycle"],imported["recycle_until"],imported["status"])==(7,LAST_DAY,"draft")
            page.goto(BASE+"#settings")
            with page.expect_download() as downloading:
                page.get_by_role("button",name="Export backup",exact=True).click()
            saved=json.loads(downloading.value.path().read_text(encoding="utf-8-sig"))
            assert next(p for p in saved["posts"] if p["id"]==31)["recycle_until"]==LAST_DAY
            page.locator('input[data-act="importData"]').set_input_files({"name":"repeat-fixture.json",
                "mimeType":"application/json","buffer":json.dumps(saved).encode()})
            expect(loc("#ask-msg")).to_contain_text("posts")
            loc("#ask-ok").click()
            expect(toast).to_contain_text("Backup restored")
            assert next(p for p in records() if p["id"]==31)["recycle_until"]==LAST_DAY
        assert not outside and not errors, (outside, errors)
        print(width,"Compose save/reload/edit/clear; exact timezone boundary; undo; limited manual repeat; no external requests",flush=True)
    finally:
        context.close()


with sync_playwright() as pw:
    expect.set_options(timeout=14000)
    browser=pw.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],
                               args=["--no-sandbox","--disable-dev-shm-usage"])
    only=os.getenv("QA_REPEAT_WIDTH")
    for width in (int(only),) if only else (320,390,1440):
        verify(browser,width)
    browser.close()
