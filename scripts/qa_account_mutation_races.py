"""Two real local tabs must not erase each other's saved account records."""
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = "http://account-races.test/"
A = "@first_fixture"
B = "@second_fixture"
C = "@newer_fixture"


def route(r):
    url = urlsplit(r.request.url)
    path = ROOT / (url.path.strip("/") or "index.html")
    if url.netloc == "account-races.test" and path.is_file() and r.request.method == "GET":
        return r.fulfill(path=path)
    return r.abort()


def saved(tab):
    return tab.evaluate("""() => ['sm-accounts-list','sm-notes','sm-connected','sm-account-overrides']
        .map(key => localStorage.getItem(key))""")


def add(tab, platform, handle):
    tab.locator("#add-account-btn").click()
    tab.locator("#qa-platform").select_option(platform)
    tab.locator("#qa-handle").fill(handle)
    tab.get_by_role("button", name="Save account", exact=True).click()
    expect(tab.locator("#account-add-dialog")).to_be_hidden()
    expect(row(tab, handle)).to_have_count(1)


def row(tab, handle):
    return tab.locator("#accounts-list .item").filter(has_text=handle)


def open_mutation(tab, name):
    row(tab, A).get_by_role("button", name=name, exact=True).click()
    return tab.locator("#ask-dialog")


def finish_mutation(tab, name):
    if name == "Edit":
        tab.locator("#ask-input").fill("Stale Edit")
        tab.locator("#ask-ok").click()
        expect(tab.locator("#ask-msg")).to_contain_text("Handle")
        tab.locator("#ask-ok").click()
        expect(tab.locator("#ask-msg")).to_contain_text("profile URL")
    tab.locator("#ask-ok").click()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    widths = map(int, os.getenv("ACCOUNT_RACE_WIDTHS", "320,390,1440").split(","))
    mutations = os.getenv("ACCOUNT_RACE_MUTATIONS", "Edit,Delete").split(",")
    for width in widths:
        for mutation in mutations:
            for stale_before_open in (True, False):
                touch = width < 760
                ctx = browser.new_context(viewport={"width": width, "height": 900}, is_mobile=touch, has_touch=touch)
                ctx.route("**/*", route)
                stale = ctx.new_page()
                stale.goto(BASE + "#accounts")
                add(stale, "Instagram", A)
                add(stale, "TikTok", B)
                latest = ctx.new_page()
                latest.goto(BASE + "#accounts")
                if not stale_before_open:
                    expect(open_mutation(stale, mutation)).to_be_visible()
                add(latest, "Threads", C)
                before = saved(latest)
                if stale_before_open:
                    dialog = open_mutation(stale, mutation)
                    # On a fixed build a stale action can be rejected immediately.
                    if dialog.is_visible():
                        finish_mutation(stale, mutation)
                else:
                    finish_mutation(stale, mutation)
                after = saved(stale)
                assert before == after, (mutation, stale_before_open, before, after)
                expect(stale.locator("#toast")).to_contain_text("Reload")
                stale.reload()
                expect(row(stale, A)).to_have_count(1)
                expect(row(stale, B)).to_have_count(1)
                expect(row(stale, C)).to_have_count(1)
                assert stale.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
                ctx.close()
                print(width, mutation, "before open" if stale_before_open else "while open", "PASS")
        if mutations == ["Edit", "Delete"]:
            ctx = browser.new_context(viewport={"width": width, "height": 900})
            ctx.route("**/*", route)
            deleting = ctx.new_page()
            deleting.goto(BASE + "#accounts")
            add(deleting, "Instagram", A)
            add(deleting, "TikTok", B)
            note = row(deleting, B).locator(".note-input")
            note.fill("Earlier note")
            note.press("Tab")
            deleting.evaluate("""() => {
                const notes = JSON.parse(localStorage.getItem('sm-notes'));
                notes['legacy-note-ref'] = 'Legacy note survives';
                localStorage.setItem('sm-notes', JSON.stringify(notes));
            }""")
            deleting.reload()
            second = ctx.new_page()
            second.goto(BASE + "#accounts")
            expect(open_mutation(deleting, "Delete")).to_be_visible()
            other_note = row(second, B).locator(".note-input")
            other_note.fill("Newer note stays with TikTok")
            other_note.press("Tab")
            before = saved(second)
            finish_mutation(deleting, "Delete")
            expect(deleting.locator("#toast")).to_contain_text("Reload")
            assert saved(deleting) == before
            deleting.reload()
            expect(note).to_have_value("Newer note stays with TikTok")
            # The journal must restore the saved list if a later write cannot
            # update its indexed note. Neither browser view nor raw bytes drift.
            expect(open_mutation(deleting, "Delete")).to_be_visible()
            deleting.evaluate("""() => {
                const store = Storage.prototype.setItem;
                Storage.prototype.setItem = function(k,v) {
                    if(k === 'sm-notes') {
                        Storage.prototype.setItem = store;
                        throw new DOMException('Disk full','QuotaExceededError');
                    }
                    return store.call(this,k,v);
                };
            }""")
            finish_mutation(deleting, "Delete")
            expect(deleting.locator("#toast")).to_contain_text("Could not save")
            expect(row(deleting, A)).to_have_count(1)
            assert saved(deleting) == before
            expect(open_mutation(deleting, "Delete")).to_be_visible()
            finish_mutation(deleting, "Delete")
            expect(row(deleting, A)).to_have_count(0)
            expect(note).to_have_value("Newer note stays with TikTok")
            deleting.reload()
            expect(note).to_have_value("Newer note stays with TikTok")
            assert deleting.evaluate("JSON.parse(localStorage.getItem('sm-notes'))['legacy-note-ref']") == "Legacy note survives"
            row(deleting, B).get_by_role("button", name="Connection details for TikTok " + B).click()
            deleting.get_by_role("button", name="Mark locally", exact=True).click()
            deleting.locator("#ask-ok").click()
            expect(deleting.locator("#connect-list")).to_contain_text("Marked locally")
            deleting.get_by_role("button", name="Back to accounts", exact=True).click()
            row(deleting, B).get_by_role("button", name="Edit", exact=True).click()
            deleting.locator("#ask-ok").click()
            renamed = "@renamed_fixture"
            deleting.locator("#ask-input").fill(renamed)
            deleting.locator("#ask-ok").click()
            expect(deleting.locator("#ask-msg")).to_contain_text("profile URL")
            deleting.locator("#ask-ok").click()
            deleting.reload()
            expect(row(deleting, renamed)).to_contain_text("Marked locally")
            assert deleting.evaluate("JSON.parse(localStorage.getItem('sm-connected'))") == {"TikTok|renamed_fixture": True}
            ctx.close()
            print(width, "newer note guarded; failed delete reverted; indexed and nonnumeric notes preserved; local mark follows rename")
    browser.close()
