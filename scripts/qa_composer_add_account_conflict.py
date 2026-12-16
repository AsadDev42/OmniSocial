"""Real local Accounts → Compose → Queue recovery when two tabs add accounts."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://composer-add-qa.test/"
CAPTION = "The Compose caption and exact account should survive this account-list conflict."


def add_from_accounts(page, platform, handle):
    page.locator("#add-account-btn").click()
    page.locator("#qa-platform").select_option(platform)
    page.locator("#qa-handle").fill(handle)
    page.get_by_role("button", name="Save account", exact=True).click()
    expect(page.locator("#accounts-list")).to_contain_text(handle)


def saved(page):
    return page.evaluate("localStorage.getItem('sm-accounts-list')")


def pick_tiktok(page):
    page.locator("#ask-select").select_option("TikTok")
    page.locator("#ask-ok").click()
    expect(page.locator("#ask-msg")).to_contain_text("Handle")


def enter_handle(page, handle):
    page.locator("#ask-input").fill(handle)
    page.locator("#ask-ok").click()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in map(int, os.getenv("COMPOSER_RACE_WIDTHS", "320,390,1440").split(",")):
        for stale_before in (True, False):
            ctx = browser.new_context(viewport={"width": width, "height": 900}, is_mobile=width < 760,
                                      has_touch=width < 760, reduced_motion="reduce")
            unexpected = []

            def serve(r):
                url = urlsplit(r.request.url)
                path = ROOT / (url.path.strip("/") or "index.html")
                if url.netloc == "composer-add-qa.test" and path.is_file() and r.request.method == "GET":
                    return r.fulfill(path=path)
                unexpected.append(url.path)
                return r.abort()

            ctx.route("**/*", serve)
            stale = ctx.new_page()
            stale.goto(BASE + "#accounts")
            add_from_accounts(stale, "Instagram", "@original_fixture")
            stale.goto(BASE + "#composer")
            stale.locator("#p-platform").select_option("Instagram")
            stale.locator("#p-account").select_option("@original_fixture")
            stale.locator("#p-text").fill(CAPTION)
            stale.locator("#p-text").press("Tab")
            if not stale_before:
                stale.locator("#composer-add-account").click()
                pick_tiktok(stale)
            newer = ctx.new_page()
            newer.goto(BASE + "#accounts")
            add_from_accounts(newer, "Threads", "@newer_fixture")
            records = saved(newer)
            if stale_before:
                stale.locator("#composer-add-account").click()
                if stale.locator("#ask-dialog").is_visible():
                    pick_tiktok(stale)
                    enter_handle(stale, "@composer_fixture")
            else:
                enter_handle(stale, "@composer_fixture")
            result = saved(stale)
            assert result == records, ("before opening" if stale_before else "during prompt", result, records)
            expect(stale.locator("#toast")).to_contain_text("Account list changed")
            expect(stale.locator("#p-text")).to_have_value(CAPTION)
            expect(stale.locator("#p-account")).to_have_value("@original_fixture")
            stale.reload()
            expect(stale.locator("#p-text")).to_have_value(CAPTION)
            expect(stale.locator("#p-account")).to_have_value("@original_fixture")
            if stale_before:
                stale.evaluate("""() => {
                    const write = Storage.prototype.setItem;
                    Storage.prototype.setItem = function(key, value) {
                        if(key === 'sm-accounts-list') {
                            Storage.prototype.setItem = write;
                            throw new DOMException('Disk full','QuotaExceededError');
                        }
                        return write.call(this,key,value);
                    };
                }""")
                stale.locator("#composer-add-account").click()
                pick_tiktok(stale)
                enter_handle(stale, "@composer_fixture")
                expect(stale.locator("#toast")).to_contain_text("Your draft is still here")
                expect(stale.locator("#p-text")).to_have_value(CAPTION)
                expect(stale.locator("#p-account")).to_have_value("@original_fixture")
                assert saved(stale) == records
            stale.locator("#composer-add-account").click()
            pick_tiktok(stale)
            enter_handle(stale, "@composer_fixture")
            expect(stale.locator("#p-account")).to_have_value("@composer_fixture")
            expect(stale.locator("#p-text")).to_have_value(CAPTION)
            expect(stale.locator("#p-platform")).to_have_value("TikTok")
            stale.locator("#add-post-btn").click()
            expect(stale.locator("#toast")).to_contain_text("Added to queue")
            stale.goto(BASE + "#queue")
            row = stale.locator("#posts .item").filter(has_text=CAPTION)
            expect(row).to_contain_text("TikTok — @composer_fixture")
            row.get_by_role("button", name="Edit", exact=True).click()
            expect(stale.locator("#p-account")).to_have_value("@composer_fixture")
            stale.goto(BASE + "#accounts")
            expect(stale.locator("#accounts-list .item")).to_have_count(3)
            expect(stale.locator("#accounts-list")).to_contain_text("@newer_fixture")
            assert not unexpected, unexpected
            ctx.close()
            print(width, "before opening" if stale_before else "during prompt", "conflict blocks write; exact retry draft survives Queue edit")
    browser.close()
