"""Local Chromium checks for a manual citation. No account, scraping or provider."""

import csv
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = "http://localhost:8912/"
PROFILE = "https://studio.invalid/public"
POST = "https://studio.invalid/post/42?x=2&ref=qa,1"
DAY = "2024-02-29"


def run(browser, width):
    mobile = width < 700
    context = browser.new_context(viewport={"width": width, "height": 900},
                                  is_mobile=mobile, has_touch=mobile)
    external, errors = [], []

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != "localhost:8912":
            external.append(url.netloc)
            return route.abort()
        file = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)

    context.route("**/*", serve)
    page = context.new_page()
    page.set_default_timeout(4500)
    page.on("pageerror", lambda error: errors.append(str(error)))
    loc = page.locator

    def visit(section):
        if loc("#more-open").is_visible():
            loc("#more-open").click()
            loc(f'[data-more-section="{section}"]').click()
        else:
            loc("#nav-settings" if section == "settings" else '[data-s="competitors"]').click()
        expect(loc("#s-" + section)).to_be_visible()

    def stored():
        return page.evaluate("JSON.parse(localStorage.getItem('sm-competitors') || '[]')")

    page.add_init_script("""{
        const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function(k,v) {
            if (k === 'sm-competitors' && window.blockSave) throw new DOMException('Full', 'QuotaExceededError');
            return set.call(this,k,v);
        };
    }""")
    page.goto(URL)
    if loc("#entry-manual").is_visible():
        loc("#entry-manual").click()
    visit("competitors")
    form = loc("#comp-add-form")
    src = form.get_by_label("Public source URL")
    date = form.get_by_label("Observed on")
    expect(src).to_be_visible()
    loc("#comp-name").fill("Peer studio")
    loc("#comp-handle").fill("@synthetic")
    loc("#comp-platform").select_option("Instagram")
    loc("#comp-url").fill(PROFILE)
    loc("#comp-followers").fill("0")
    loc("#comp-hook").fill("Synthetic studio observation")
    add = form.get_by_role("button", name="Add competitor")
    for bad in ("http://insecure.invalid", "https://name:pw@studio.invalid/", "https://"):
        src.fill(bad)
        add.click()
        expect(src).to_be_focused()
        expect(src).to_have_attribute("aria-invalid", "true")
        assert not stored()
    src.fill(POST)
    add.click()
    expect(date).to_be_focused()
    date.fill("2999-01-01")
    add.click()
    expect(date).to_have_attribute("aria-invalid", "true")
    assert not stored()
    date.fill(DAY)
    page.evaluate("window.blockSave = true")
    add.click()
    expect(loc("#toast")).to_contain_text("not saved")
    expect(src).to_have_value(POST)
    assert not stored()
    page.evaluate("window.blockSave = false")
    add.click()
    assert len(stored()) == 1
    page.reload()
    expect(loc("#s-competitors")).to_be_visible()

    def assert_citation():
        row = stored()[0]
        assert row["url"] == PROFILE and row["observedAt"] == DAY and row["evidenceUrl"] == POST
        for area in ("#comp-playbook", "#comp-list", "#comp-table-wrap"):
            link = loc(area).locator("a[data-comp-evidence]")
            expect(link).to_have_count(1)
            expect(link).to_have_attribute("href", POST)
            expect(link).to_have_attribute("rel", "noopener noreferrer")
            expect(loc(area)).to_contain_text(DAY)
        expect(loc("#comp-list .item").filter(has_text="Peer studio").locator("a").filter(has_text="Open public profile")).to_have_attribute("href", PROFILE)
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")

    assert_citation()
    loc("[data-comp-edit]").click()
    edit = loc("[data-comp-edit-form]")
    source_edit = edit.get_by_label("Public source URL")
    expect(source_edit).to_have_value(POST)
    source_edit.fill("")
    edit.get_by_role("button", name="Save notes").click()
    expect(source_edit).to_be_focused()
    assert stored()[0]["evidenceUrl"] == POST
    source_edit.fill(POST)
    edit.get_by_label("Hook note").fill("Edited without moving the observation")
    edit.get_by_label("Followers").fill("41")
    page.evaluate("window.blockSave = true")
    edit.get_by_role("button", name="Save notes").click()
    expect(loc("#toast")).to_contain_text("not saved")
    assert stored()[0]["followers"] == 0
    page.evaluate("window.blockSave = false")
    edit.get_by_role("button", name="Save notes").click()
    page.reload()
    assert_citation()
    with page.expect_download() as export:
        loc("#comp-export-csv").click()
    with export.value.path().open(encoding="utf-8-sig") as stream:
        own, peer = list(csv.DictReader(stream))
    assert not own["observed_at"] and not own["evidence_url"]
    assert peer["followers"] == "41" and peer["evidence_url"] == POST
    assert peer["observed_at"] == DAY and peer["public_url"] == PROFILE
    visit("settings")
    with page.expect_download() as backup:
        page.get_by_role("button", name="Export backup").click()
    payload = json.loads(backup.value.path().read_text())
    assert payload["extra"]["sm-competitors"] == stored()
    source = payload["extra"]["sm-competitors"]
    source.extend([
        dict(id="old", name="Legacy", handle="@legacy", url=PROFILE, checkedAt="2023-01-01"),
        dict(id="bad", name="Bad link", handle="@bad", evidenceUrl="http://unsafe.invalid", observedAt=DAY),
        dict(id="bad-day", name="Bad date", handle="@date", evidenceUrl=POST, observedAt="2023-02-29"),
        dict(id="starter", name="Starter", starter=True, evidenceUrl=POST, observedAt=DAY),
    ])
    page.evaluate("localStorage.removeItem('sm-competitors')")
    page.reload()
    loc('input[data-act="importData"]').set_input_files(
        dict(name="evidence.json", mimeType="application/json", buffer=json.dumps(payload).encode()))
    loc("#ask-ok").click()
    expect(loc("#toast")).to_contain_text("Backup restored")
    visit("competitors")
    page.reload()
    assert_citation()
    expect(loc("#comp-count")).to_have_text("4 tracked · 1 example")
    expect(loc("#comp-list")).to_contain_text("Not observed")
    loc("#comp-playbook summary").click()
    expect(loc("#comp-playbook a[data-comp-evidence]")).to_be_visible()
    if width == 1440:
        page.evaluate("""() => {
            const peers = Array.from({length: 200}, (_, n) => ({id: 'pin'+n, name: 'Synthetic '+n, handle: '@test'+n}));
            localStorage.setItem('sm-competitors', JSON.stringify(peers));
        }""")
        page.reload()
        loc("#comp-name").fill("Too many")
        loc("#comp-handle").fill("@overflow")
        add.click()
        expect(loc("#toast")).to_contain_text("200")
        expect(loc("#comp-name")).to_have_value("Too many")
        assert [r["id"] for r in stored()] == [f"pin{n}" for n in range(200)]
    assert not external and not errors, (external, errors)
    print(f"{width}px: navigation, field errors, storage failure/retry, edit, reload, Playbook, comparison, CSV, JSON restore and legacy citations passed")
    context.close()


with sync_playwright() as pw:
    chromium = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"])
    for size in (390, 1440, 320):
        run(chromium, size)
    chromium.close()
