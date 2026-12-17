"""Verify the actual Playbook keeps unmatched posting-rate observations unranked."""
import csv
import json
import os
import re
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOST = "omni-cadence.local.test"
OWNER_DATE = "2026-12-16"
SOURCE_DATE = "2026-01-15"
SOURCE = "https://studio.invalid/posts/archived"
OLD = dict(id="old", name="Old source studio", platform="Instagram", handle="@old_fixture",
           format="Post", cadence=12, evidenceUrl=SOURCE, observedAt=SOURCE_DATE,
           checkedAt=OWNER_DATE, source="Manual public note")
ZERO = dict(id="zero", name="Zero observation studio", platform="Instagram", handle="@zero_fixture",
            format="Post", cadence=0)
HOOK = dict(id="hook", name="Hook example studio", platform="Instagram", handle="@hook_fixture",
            format="Post", topHookNote="Synthetic public hook from the matching format")
SEED = {
    "sm-accounts-list": [{"name": "Instagram — Studio", "user": "@qa_studio"}],
    "sm-posts": [{"id": 500, "account": "@qa_studio", "platform": "Instagram",
                  "status": "draft", "post_type": "post", "text": "Original fixture queue draft"}],
    "sm-stats": [{"platform": "Instagram", "account": "@qa_studio", "date": OWNER_DATE, "followers": 0,
                  "reach": None, "posts_count": 2, "source": "manual"}],
    "sm-competitors": [OLD],
}
CLAIMS = re.compile(r"pace gap|pace is the main gap|matches or beats|by scheduling|logged pace averages", re.I)


def run(browser, width):
    external, errors = [], []
    ctx = browser.new_context(viewport={"width": width, "height": 920},
                              is_mobile=width < 700, has_touch=width < 700,
                              service_workers="block", accept_downloads=True)

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != HOST:
            external.append(url.netloc)
            return route.abort()
        file = ROOT / (url.path.strip("/") or "index.html")
        return route.fulfill(path=file) if file.is_file() else route.fulfill(status=404)

    ctx.route("**/*", serve)
    page = ctx.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(5500)
    page.add_init_script(f"""if (window === window.top && !sessionStorage.getItem('cadence-fixture')) {{
        const seed = {json.dumps(SEED)};
        for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, JSON.stringify(value));
        sessionStorage.setItem('cadence-fixture','set');
    }}""")
    page.goto(f"http://{HOST}/#competitors")
    if page.locator("#entry-manual").is_visible():
        page.locator("#entry-manual").click()
        page.evaluate("location.hash='competitors'")
    expect(page.locator("#s-competitors")).to_be_visible()
    panel = page.locator("[data-playbook-platform='Instagram']")
    table = page.locator("#comp-table-wrap")
    own = table.get_by_role("row").filter(has_text="You (@qa_studio)")
    expect(panel).to_contain_text("7-day posts: 2")
    expect(panel).to_contain_text("Manual record · " + OWNER_DATE)
    expect(panel.get_by_role("link", name=re.compile("public source for Old source"))).to_have_attribute("href", SOURCE)
    expect(table).to_contain_text(SOURCE_DATE)
    expect(table.get_by_role("row").filter(has_text=OLD["name"])).to_contain_text("12/wk")
    expect(panel).not_to_contain_text(CLAIMS)

    def show(peers):
        page.evaluate("""peers => {
            localStorage.setItem('sm-competitors', JSON.stringify(peers));
            window.OmniCompetitors.render();
        }""", peers)

    show([ZERO])
    expect(table.get_by_role("row").filter(has_text=ZERO["name"])).to_contain_text("0/wk")
    expect(panel).not_to_contain_text(CLAIMS)
    show([OLD, ZERO, HOOK])
    expect(panel).not_to_contain_text(CLAIMS)
    expect(panel).to_contain_text("Hook noted (Hook example studio)")
    expect(table.get_by_role("row").filter(has_text=HOOK["name"]).locator("td").nth(3)).to_have_text("—")
    expect(own.locator("td").nth(2)).to_have_text("0")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    with page.expect_download() as downloaded:
        page.locator("#comp-export-csv").click()
    with downloaded.value.path().open(encoding="utf-8-sig") as stream:
        rows = list(csv.DictReader(stream))
    assert rows[0]["cadence_or_volume"] == "2/wk (1 queued)"
    assert [row["cadence_or_volume"] for row in rows[1:]] == ["12/wk", "0/wk", "—"]
    assert rows[1]["observed_at"] == SOURCE_DATE and rows[1]["evidence_url"] == SOURCE
    panel.get_by_role("button", name="Draft counter-post for Instagram").click()
    expect(page.locator("#s-composer")).to_be_visible()
    expect(page.locator("#p-text")).to_have_value(re.compile(r"Angle to beat \(Hook example studio\): Synthetic public hook"))
    expect(page.locator("#p-account")).to_have_value("@qa_studio")
    expect(page.locator("#p-status")).to_have_value("draft")
    expect(page.locator("#p-date")).to_have_value("")
    assert not external and not errors, (external, errors)
    print(f"{width}px: old/unknown/zero cadence stays visible without targets; exact hook draft and CSV persisted")
    ctx.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
    for width in (320, 390, 1440):
        run(browser, width)
    browser.close()
