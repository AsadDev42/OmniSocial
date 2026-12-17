"""Empty Analytics → first manual observations → filtered local CSV."""
import csv
import io
import json
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from qa_queue_day_compose import browser_fixture

BASE = "http://first-analytics.test/"
DATES = ("2026-11-03", "2026-12-03", "2026-12-16")


def enter(browser, width):
    ctx, p, act, _, _, net, writes = browser_fixture(browser, BASE, width, {})
    l = p.locator
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))
    p.goto(BASE + "#analytics")
    if l("#entry-manual").is_visible():
        act(l("#entry-manual"))
    expect(l("#s-analytics")).to_be_visible()
    return ctx, p, act, net, writes, errors


def main(browser, width, *, baseline=False):
    ctx, p, act, net, writes, errors = enter(browser, width)
    l = p.locator
    CTA = l('#s-analytics .pagehead a')
    export = l('[data-act="exportAnalyticsCSV"]')
    receipt = l(".an-date-receipt")
    date_action = receipt.get_by_role("button", name="Go to date range", exact=True)
    stats = lambda: p.evaluate("JSON.parse(localStorage.getItem('sm-stats') || '[]')")
    def visible(selector):
        return l(selector).evaluate("el => {const r=el.getBoundingClientRect();return {top:Math.round(r.top), bottom:Math.round(r.bottom), display:getComputedStyle(el).display, focus:document.activeElement?.id||document.activeElement?.tagName};}")
    def fill(date, number, reach="", engagement="", posts=""):
        l("#a-platform").select_option("TikTok")
        l("#a-account").select_option("__platform_total__")
        for field, value in (("date",date),("followers",number),("reach",reach),("engagement",engagement),("posts",posts)):
            l("#a-"+field).fill(value)
    def add():
        act(l('[data-act="addStat"]'))
    def download(expected_range):
        with p.expect_download() as dl:
            act(export)
        arc = dl.value
        assert expected_range in arc.suggested_filename, arc.suggested_filename
        return list(csv.DictReader(io.StringIO(Path(arc.path()).read_text(encoding="utf-8-sig"))))
    try:
        expect(l("#an-first-record")).to_contain_text("No metrics")
        expect(export).to_be_disabled()
        expect(CTA).to_be_visible()
        print(width,"FIRST screen bounds", visible("#an-first-record"), visible("#record-metrics-title"), flush=True)
        act(CTA)
        expect(l("#record-metrics-title")).to_be_focused()
        assert not stats() and l("#a-account option").count()==2
        fill(DATES[0],"52","0","","0")
        add()
        print(width,"AFTER historic first save",visible("#record-metrics-title"),visible("#an-evidence"),visible("#s-analytics .an-range"),"records shown:",l("#stats").inner_text(),flush=True)
        if baseline:
            expect(l("#toast")).to_contain_text("falls outside this report")
            expect(date_action).to_have_count(0)
        else:
            expect(receipt.get_by_role("status")).to_contain_text(DATES[0] + " is outside this report")
            expect(date_action).to_be_visible(timeout=1500)
            original_range = l('#s-analytics [data-range="30"]')
            expect(original_range).to_have_attribute("aria-pressed", "true")
            if width == 1440:
                # The immediate next Tab after Save is the receipt action.
                expect(l('[data-act="addStat"]')).to_be_focused()
                p.keyboard.press("Tab")
                expect(date_action).to_be_focused()
                p.keyboard.press("Enter")
            else:
                assert date_action.bounding_box()["height"] >= 44
                act(date_action)
            expect(original_range).to_be_focused()
            expect(original_range).to_have_attribute("aria-pressed", "true")
            assert 0 <= original_range.bounding_box()["y"] < 860
        expect(export).to_be_disabled()
        assert stats()[0]["source"]=="manual"
        act(l('#s-analytics [data-range="0"]'))
        expect(export).to_be_enabled()
        expect(date_action).to_have_count(0)
        first = download("all-time")
        assert first == [{"date":DATES[0],"platform":"TikTok","account":"","followers":"52","reach":"0","engagement":"","posts":"0","source":"manual"}], first
        act(CTA)
        fill(DATES[1],"59","","","")
        add()
        expect(l("#toast")).to_contain_text("Record saved")
        expect(date_action).to_have_count(0)
        expect(l('[data-act="addStat"]')).to_be_focused()
        act(CTA)
        fill(DATES[2],"67","","0","0")
        add()
        expect(l("#toast")).to_contain_text("Record saved")
        expect(date_action).to_have_count(0)
        expect(l('[data-act="addStat"]')).to_be_focused()
        expect(l("#an-evidence")).to_contain_text("3 manual records")
        act(l('#s-analytics [data-range="7"]'))
        expect(l("#an-evidence")).to_contain_text("1 manual record")
        recent=download("7-days")
        assert len(recent)==1 and recent[0]["date"]==DATES[2] and recent[0]["reach"]=="" and recent[0]["engagement"]=="0", recent
        act(l('#s-analytics [data-range="30"]'))
        expect(l("#an-evidence")).to_contain_text("2 manual records")
        month=download("30-days")
        assert [row["date"] for row in month]==list(reversed(DATES[1:])), month
        p.reload()
        expect(l("#stats .item")).to_have_count(2)
        act(l('#s-analytics [data-range="0"]'))
        expect(l("#stats .item")).to_have_count(3)
        assert len(stats())==3 and all(row["source"]=="manual" and row["account"]=="" for row in stats())

        if not baseline:
            # A custom period can exclude a record on its later side, not only older ones.
            act(l("#an-custom-dates"))
            dates = l("#an-dates-dialog")
            expect(dates).to_be_visible()
            dates.locator('input[name="report-from"]').fill("2026-11-01")
            dates.locator('input[name="report-to"]').fill("2026-11-30")
            act(dates.get_by_role("button", name="Apply dates"))
            expect(dates).to_be_hidden()
            expect(l("#an-custom-dates")).to_have_attribute("aria-pressed", "true")
            act(CTA)
            fill("2026-12-15", "68")
            add()
            expect(receipt.get_by_role("status")).to_contain_text("2026-12-15 is outside this report")
            act(date_action)
            expect(l("#an-custom-dates")).to_be_focused()
            expect(l("#an-custom-dates")).to_have_attribute("aria-pressed", "true")
            expect(l("#a-search")).to_have_value("")
            month_earlier = download("2026-11-01-to-2026-11-30")
            assert month_earlier==first, month_earlier

            # If dates and search both exclude the saved row, changing dates is not enough.
            l("#a-search").fill("Instagram")
            act(CTA)
            fill("2026-12-14", "66")
            add()
            expect(l("#toast")).to_contain_text("It falls outside this report")
            expect(date_action).to_have_count(0)
            expect(l("#a-search")).to_have_value("Instagram")
            expect(export).to_be_disabled()
            assert len(stats()) == 5 and all(row["source"]=="manual" for row in stats())

            # A still-visible receipt must not reopen Analytics after navigation.
            l("#a-search").clear()
            act(CTA)
            fill("2026-12-13", "65")
            add()
            expect(date_action).to_be_visible()
            p.goto(BASE + "#accounts")
            expect(l("#s-accounts")).to_be_visible()
            expect(date_action).to_have_count(0)
            expect(l("#s-accounts")).to_be_visible()

        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not net and not writes and not errors, (net,writes,errors)
        print(width,"PASS empty through true local entry, first historical and 2 current observations; no invented handle; manual label, zero/unknown, 7/30/all CSV with dates and reload; zero network actions",flush=True)
    finally:
        ctx.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
        for width in (320,390,1440):
            main(b,width,baseline=os.getenv("ANALYTICS_BASELINE")=="1")
        b.close()
